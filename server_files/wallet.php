<?php
/**
 * Wallet API Endpoints
 * 
 * Endpoints:
 * - GET  /api/wallet/balance - Get user's wallet balance
 * - POST /api/wallet/initialize - Set initial balance
 * - GET  /api/wallet/transactions - Get transaction history
 * - POST /api/wallet/transaction - Add new transaction
 * - DELETE /api/wallet/transaction/:id - Delete transaction
 */

require_once 'config.php';
require_once 'auth.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Get authenticated user
$user = authenticate();
if (!$user) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

$user_id = $user['id'];
$method = $_SERVER['REQUEST_METHOD'];
$request_uri = $_SERVER['REQUEST_URI'];

// Parse the request to determine action
$is_delete_transaction = ($method === 'DELETE' && isset($_GET['id']));
$is_get_transactions = ($method === 'GET' && !$is_delete_transaction && $user_id);
$is_get_balance = ($method === 'GET' && !isset($_GET['limit']));
$is_post_transaction = ($method === 'POST');

// Route handling
if ($method === 'GET' && !isset($_GET['id']) && !isset($_GET['limit'])) {
    // GET /wallet.php - Get balance
    getBalance($user_id);
} elseif ($method === 'GET' && isset($_GET['limit'])) {
    // GET /wallet.php?limit=20 - Get transactions
    getTransactions($user_id);
} elseif ($method === 'POST') {
    // POST /wallet.php - Add transaction or initialize
    $data = json_decode(file_get_contents('php://input'), true);
    if (isset($data['initial_balance'])) {
        initializeBalance($user_id);
    } else {
        addTransaction($user_id);
    }
} elseif ($method === 'DELETE' && isset($_GET['id'])) {
    // DELETE /wallet.php?id=123 - Delete transaction
    $transaction_id = $_GET['id'];
    deleteTransaction($user_id, $transaction_id);
} else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint not found']);
}

/**
 * Get wallet balance and monthly summary
 */
function getBalance($user_id) {
    global $pdo;
    
    try {
        // Get or create balance record
        $stmt = $pdo->prepare("
            SELECT current_balance, initial_balance, last_updated 
            FROM wallet_balance 
            WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $balance = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$balance) {
            // Create default balance record
            $stmt = $pdo->prepare("
                INSERT INTO wallet_balance (user_id, current_balance, initial_balance) 
                VALUES (?, 0.00, 0.00)
            ");
            $stmt->execute([$user_id]);
            $balance = [
                'current_balance' => 0.00,
                'initial_balance' => 0.00,
                'last_updated' => date('Y-m-d H:i:s')
            ];
        }
        
        // Get current month's income and expense
        $first_day = date('Y-m-01 00:00:00');
        $last_day = date('Y-m-t 23:59:59');
        
        $stmt = $pdo->prepare("
            SELECT 
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as month_income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as month_expense
            FROM wallet_transactions 
            WHERE user_id = ? AND transaction_date BETWEEN ? AND ?
        ");
        $stmt->execute([$user_id, $first_day, $last_day]);
        $monthly = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'current_balance' => floatval($balance['current_balance']),
            'initial_balance' => floatval($balance['initial_balance']),
            'month_income' => floatval($monthly['month_income'] ?? 0),
            'month_expense' => floatval($monthly['month_expense'] ?? 0),
            'last_updated' => $balance['last_updated']
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Initialize wallet with starting balance
 */
function initializeBalance($user_id) {
    global $pdo;
    
    $data = json_decode(file_get_contents('php://input'), true);
    $initial_balance = floatval($data['initial_balance'] ?? 0);
    
    if ($initial_balance < 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Initial balance cannot be negative']);
        return;
    }
    
    try {
        $pdo->beginTransaction();
        
        // Update or insert balance
        $stmt = $pdo->prepare("
            INSERT INTO wallet_balance (user_id, current_balance, initial_balance) 
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE 
                initial_balance = VALUES(initial_balance),
                current_balance = VALUES(current_balance)
        ");
        $stmt->execute([$user_id, $initial_balance, $initial_balance]);
        
        $pdo->commit();
        
        echo json_encode([
            'success' => true,
            'current_balance' => $initial_balance,
            'initial_balance' => $initial_balance
        ]);
    } catch (PDOException $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Get transaction history
 */
function getTransactions($user_id) {
    global $pdo;
    
    $limit = intval($_GET['limit'] ?? 50);
    $offset = intval($_GET['offset'] ?? 0);
    $type = $_GET['type'] ?? null; // 'income' or 'expense'
    $category = $_GET['category'] ?? null;
    
    try {
        // Build query
        $where = "user_id = ?";
        $params = [$user_id];
        
        if ($type) {
            $where .= " AND type = ?";
            $params[] = $type;
        }
        
        if ($category) {
            $where .= " AND category = ?";
            $params[] = $category;
        }
        
        // Get total count
        $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM wallet_transactions WHERE $where");
        $stmt->execute($params);
        $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Get transactions
        $stmt = $pdo->prepare("
            SELECT id, amount, type, category, description, transaction_date, created_at 
            FROM wallet_transactions 
            WHERE $where 
            ORDER BY transaction_date DESC, created_at DESC 
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Convert amounts to float
        foreach ($transactions as &$txn) {
            $txn['amount'] = floatval($txn['amount']);
        }
        
        echo json_encode([
            'transactions' => $transactions,
            'total' => intval($total),
            'limit' => $limit,
            'offset' => $offset
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Add new transaction
 */
function addTransaction($user_id) {
    global $pdo;
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $amount = floatval($data['amount'] ?? 0);
    $type = $data['type'] ?? '';
    $category = $data['category'] ?? '';
    $description = $data['description'] ?? '';
    $transaction_date = $data['transaction_date'] ?? date('Y-m-d H:i:s');
    
    // Validation
    if ($amount <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Amount must be greater than 0']);
        return;
    }
    
    if (!in_array($type, ['income', 'expense'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Type must be income or expense']);
        return;
    }
    
    if (empty($category)) {
        http_response_code(400);
        echo json_encode(['error' => 'Category is required']);
        return;
    }
    
    try {
        $pdo->beginTransaction();
        
        // Insert transaction
        $stmt = $pdo->prepare("
            INSERT INTO wallet_transactions (user_id, amount, type, category, description, transaction_date) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$user_id, $amount, $type, $category, $description, $transaction_date]);
        $transaction_id = $pdo->lastInsertId();
        
        // Update balance
        $balance_change = ($type === 'income') ? $amount : -$amount;
        
        $stmt = $pdo->prepare("
            INSERT INTO wallet_balance (user_id, current_balance, initial_balance) 
            VALUES (?, ?, 0.00)
            ON DUPLICATE KEY UPDATE 
                current_balance = current_balance + ?
        ");
        $stmt->execute([$user_id, $balance_change, $balance_change]);
        
        // Get updated balance
        $stmt = $pdo->prepare("SELECT current_balance FROM wallet_balance WHERE user_id = ?");
        $stmt->execute([$user_id]);
        $new_balance = $stmt->fetch(PDO::FETCH_ASSOC)['current_balance'];
        
        $pdo->commit();
        
        echo json_encode([
            'success' => true,
            'transaction_id' => intval($transaction_id),
            'new_balance' => floatval($new_balance)
        ]);
    } catch (PDOException $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Delete transaction
 */
function deleteTransaction($user_id, $transaction_id) {
    global $pdo;
    
    try {
        $pdo->beginTransaction();
        
        // Get transaction details
        $stmt = $pdo->prepare("
            SELECT amount, type 
            FROM wallet_transactions 
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([$transaction_id, $user_id]);
        $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$transaction) {
            http_response_code(404);
            echo json_encode(['error' => 'Transaction not found']);
            $pdo->rollBack();
            return;
        }
        
        // Delete transaction
        $stmt = $pdo->prepare("DELETE FROM wallet_transactions WHERE id = ? AND user_id = ?");
        $stmt->execute([$transaction_id, $user_id]);
        
        // Reverse balance change
        $balance_change = ($transaction['type'] === 'income') ? -$transaction['amount'] : $transaction['amount'];
        
        $stmt = $pdo->prepare("
            UPDATE wallet_balance 
            SET current_balance = current_balance + ? 
            WHERE user_id = ?
        ");
        $stmt->execute([$balance_change, $user_id]);
        
        $pdo->commit();
        
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
