<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];
$user_id = null;

// Validate Token
$headers = apache_request_headers();
if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
    $stmt = $conn->prepare("SELECT user_id FROM users WHERE token = ?");
    $stmt->execute([$token]);
    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $user_id = $row['user_id'];
    }
}

if (!$user_id) {
    http_response_code(401);
    echo json_encode(["message" => "Unauthorized"]);
    exit();
}

// Route handling
if ($method === 'GET' && !isset($_GET['id']) && !isset($_GET['limit'])) {
    // GET /wallet.php - Get balance
    getBalance($user_id, $conn);
} elseif ($method === 'GET' && isset($_GET['limit'])) {
    // GET /wallet.php?limit=20 - Get transactions
    getTransactions($user_id, $conn);
} elseif ($method === 'POST') {
    // POST /wallet.php - Add transaction or initialize
    $data = json_decode(file_get_contents('php://input'), true);
    if (isset($data['initial_balance'])) {
        initializeBalance($user_id, $conn);
    } else {
        addTransaction($user_id, $conn);
    }
} elseif ($method === 'DELETE' && isset($_GET['id'])) {
    // DELETE /wallet.php?id=123 - Delete transaction
    $transaction_id = $_GET['id'];
    deleteTransaction($user_id, $transaction_id, $conn);
} else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint not found']);
}

/**
 * Get wallet balance and monthly summary
 */
function getBalance($user_id, $conn) {
    try {
        // Get or create balance record
        $stmt = $conn->prepare("
            SELECT current_balance, initial_balance, last_updated 
            FROM wallet_balance 
            WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $balance = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$balance) {
            // Create default balance record
            $stmt = $conn->prepare("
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
        
        // Calculate actual current balance from initial + all transactions
        $stmt = $conn->prepare("
            SELECT 
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense
            FROM wallet_transactions 
            WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $totals = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $total_income = floatval($totals['total_income'] ?? 0);
        $total_expense = floatval($totals['total_expense'] ?? 0);
        $actual_balance = floatval($balance['initial_balance']) + $total_income - $total_expense;
        
        // Update current_balance in database to match calculation
        $stmt = $conn->prepare("UPDATE wallet_balance SET current_balance = ? WHERE user_id = ?");
        $stmt->execute([$actual_balance, $user_id]);
        
        // Get current month's income and expense
        $first_day = date('Y-m-01 00:00:00');
        $last_day = date('Y-m-t 23:59:59');
        
        $stmt = $conn->prepare("
            SELECT 
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as month_income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as month_expense
            FROM wallet_transactions 
            WHERE user_id = ? AND transaction_date BETWEEN ? AND ?
        ");
        $stmt->execute([$user_id, $first_day, $last_day]);
        $monthly = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'current_balance' => $actual_balance,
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
function initializeBalance($user_id, $conn) {
    $data = json_decode(file_get_contents('php://input'), true);
    $initial_balance = floatval($data['initial_balance'] ?? 0);
    
    if ($initial_balance < 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Initial balance cannot be negative']);
        return;
    }
    
    try {
        $conn->beginTransaction();
        
        // Update or insert balance
        $stmt = $conn->prepare("
            INSERT INTO wallet_balance (user_id, current_balance, initial_balance) 
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE 
                initial_balance = VALUES(initial_balance),
                current_balance = VALUES(current_balance)
        ");
        $stmt->execute([$user_id, $initial_balance, $initial_balance]);
        
        $conn->commit();
        
        echo json_encode([
            'success' => true,
            'current_balance' => $initial_balance,
            'initial_balance' => $initial_balance
        ]);
    } catch (PDOException $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Get transaction history
 */
function getTransactions($user_id, $conn) {
    $limit = intval($_GET['limit'] ?? 50);
    $offset = intval($_GET['offset'] ?? 0);
    $type = $_GET['type'] ?? null;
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
        $stmt = $conn->prepare("SELECT COUNT(*) as total FROM wallet_transactions WHERE $where");
        $stmt->execute($params);
        $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Get transactions
        $stmt = $conn->prepare("
            SELECT id, amount, type, category, description, transaction_date, created_at 
            FROM wallet_transactions 
            WHERE $where 
            ORDER BY id DESC 
            LIMIT $limit OFFSET $offset
        ");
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
function addTransaction($user_id, $conn) {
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
        $conn->beginTransaction();
        
        // Insert transaction
        $stmt = $conn->prepare("
            INSERT INTO wallet_transactions (user_id, amount, type, category, description, transaction_date) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$user_id, $amount, $type, $category, $description, $transaction_date]);
        $transaction_id = $conn->lastInsertId();
        
        // Recalculate balance from initial + all transactions
        $stmt = $conn->prepare("
            SELECT initial_balance FROM wallet_balance WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $balance_row = $stmt->fetch(PDO::FETCH_ASSOC);
        $initial_balance = floatval($balance_row['initial_balance'] ?? 0);
        
        $stmt = $conn->prepare("
            SELECT 
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense
            FROM wallet_transactions 
            WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $totals = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $new_balance = $initial_balance + floatval($totals['total_income'] ?? 0) - floatval($totals['total_expense'] ?? 0);
        
        // Update current balance
        $stmt = $conn->prepare("
            INSERT INTO wallet_balance (user_id, current_balance, initial_balance) 
            VALUES (?, ?, 0.00)
            ON DUPLICATE KEY UPDATE current_balance = ?
        ");
        $stmt->execute([$user_id, $new_balance, $new_balance]);
        
        $conn->commit();
        
        echo json_encode([
            'success' => true,
            'transaction_id' => intval($transaction_id),
            'new_balance' => $new_balance
        ]);
    } catch (PDOException $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Delete transaction
 */
function deleteTransaction($user_id, $transaction_id, $conn) {
    try {
        $conn->beginTransaction();
        
        // Get transaction details (just to verify it exists and belongs to user)
        $stmt = $conn->prepare("
            SELECT id FROM wallet_transactions 
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([$transaction_id, $user_id]);
        $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$transaction) {
            http_response_code(404);
            echo json_encode(['error' => 'Transaction not found']);
            $conn->rollBack();
            return;
        }
        
        // Delete transaction
        $stmt = $conn->prepare("DELETE FROM wallet_transactions WHERE id = ? AND user_id = ?");
        $stmt->execute([$transaction_id, $user_id]);
        
        // Recalculate balance from initial + remaining transactions
        $stmt = $conn->prepare("
            SELECT initial_balance FROM wallet_balance WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $balance_row = $stmt->fetch(PDO::FETCH_ASSOC);
        $initial_balance = floatval($balance_row['initial_balance'] ?? 0);
        
        $stmt = $conn->prepare("
            SELECT 
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense
            FROM wallet_transactions 
            WHERE user_id = ?
        ");
        $stmt->execute([$user_id]);
        $totals = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $new_balance = $initial_balance + floatval($totals['total_income'] ?? 0) - floatval($totals['total_expense'] ?? 0);
        
        // Update current balance
        $stmt = $conn->prepare("UPDATE wallet_balance SET current_balance = ? WHERE user_id = ?");
        $stmt->execute([$new_balance, $user_id]);
        
        $conn->commit();
        
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
