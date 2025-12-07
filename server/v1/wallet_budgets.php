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

// Parse request path
$path = $_GET['path'] ?? '';

// Route handling
if ($method === 'GET' && $path === 'budgets') {
    getBudgets($user_id, $conn);
} elseif ($method === 'POST' && $path === 'budgets') {
    setBudget($user_id, $conn);
} elseif ($method === 'DELETE' && $path === 'budgets') {
    deleteBudget($user_id, $conn);
} elseif ($method === 'GET' && $path === 'goals') {
    getGoals($user_id, $conn);
} elseif ($method === 'POST' && $path === 'goals') {
    createGoal($user_id, $conn);
} elseif ($method === 'PUT' && $path === 'goals') {
    updateGoal($user_id, $conn);
} elseif ($method === 'DELETE' && $path === 'goals') {
    deleteGoal($user_id, $conn);
} else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint not found']);
}

/**
 * Get all budgets for user
 */
function getBudgets($user_id, $conn) {
    try {
        $stmt = $conn->prepare("
            SELECT * FROM wallet_budgets 
            WHERE user_id = ? 
            ORDER BY category
        ");
        $stmt->execute([$user_id]);
        $budgets = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Calculate current spending for each budget
        $first_day = date('Y-m-01 00:00:00');
        $last_day = date('Y-m-t 23:59:59');

        foreach ($budgets as &$budget) {
            $stmt = $conn->prepare("
                SELECT SUM(amount) as spent 
                FROM wallet_transactions 
                WHERE user_id = ? 
                AND category = ? 
                AND type = 'expense'
                AND transaction_date BETWEEN ? AND ?
            ");
            $stmt->execute([$user_id, $budget['category'], $first_day, $last_day]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            $budget['spent'] = floatval($result['spent'] ?? 0);
            $budget['budget_limit'] = floatval($budget['budget_limit']);
            $budget['percentage'] = $budget['budget_limit'] > 0 
                ? min(100, ($budget['spent'] / $budget['budget_limit']) * 100) 
                : 0;
        }

        echo json_encode(['budgets' => $budgets]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Set or update budget
 */
function setBudget($user_id, $conn) {
    $data = json_decode(file_get_contents('php://input'), true);
    $category = $data['category'] ?? '';
    $budget_limit = floatval($data['budget_limit'] ?? 0);
    $period = $data['period'] ?? 'monthly';

    if (empty($category) || $budget_limit <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid data']);
        return;
    }

    try {
        $stmt = $conn->prepare("
            INSERT INTO wallet_budgets (user_id, category, budget_limit, period) 
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
                budget_limit = VALUES(budget_limit),
                period = VALUES(period)
        ");
        $stmt->execute([$user_id, $category, $budget_limit, $period]);

        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Delete budget
 */
function deleteBudget($user_id, $conn) {
    $category = $_GET['category'] ?? '';

    if (empty($category)) {
        http_response_code(400);
        echo json_encode(['error' => 'Category required']);
        return;
    }

    try {
        $stmt = $conn->prepare("DELETE FROM wallet_budgets WHERE user_id = ? AND category = ?");
        $stmt->execute([$user_id, $category]);
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Get all savings goals
 */
function getGoals($user_id, $conn) {
    try {
        $stmt = $conn->prepare("
            SELECT * FROM wallet_savings_goals 
            WHERE user_id = ? 
            ORDER BY is_completed ASC, deadline ASC
        ");
        $stmt->execute([$user_id]);
        $goals = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($goals as &$goal) {
            $goal['target_amount'] = floatval($goal['target_amount']);
            $goal['current_amount'] = floatval($goal['current_amount']);
            $goal['progress'] = $goal['target_amount'] > 0 
                ? min(100, ($goal['current_amount'] / $goal['target_amount']) * 100) 
                : 0;
        }

        echo json_encode(['goals' => $goals]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Create savings goal
 */
function createGoal($user_id, $conn) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $goal_name = $data['goal_name'] ?? '';
    $target_amount = floatval($data['target_amount'] ?? 0);
    $deadline = $data['deadline'] ?? null;
    $icon = $data['icon'] ?? '🎯';
    $color = $data['color'] ?? '#3b82f6';

    if (empty($goal_name) || $target_amount <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid data']);
        return;
    }

    try {
        $stmt = $conn->prepare("
            INSERT INTO wallet_savings_goals 
            (user_id, goal_name, target_amount, deadline, icon, color) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$user_id, $goal_name, $target_amount, $deadline, $icon, $color]);
        
        echo json_encode([
            'success' => true,
            'goal_id' => $conn->lastInsertId()
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Update goal progress
 */
function updateGoal($user_id, $conn) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $goal_id = intval($data['goal_id'] ?? 0);
    $current_amount = floatval($data['current_amount'] ?? 0);

    if ($goal_id <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid goal ID']);
        return;
    }

    try {
        // Check if goal is completed
        $stmt = $conn->prepare("SELECT target_amount FROM wallet_savings_goals WHERE id = ? AND user_id = ?");
        $stmt->execute([$goal_id, $user_id]);
        $goal = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$goal) {
            http_response_code(404);
            echo json_encode(['error' => 'Goal not found']);
            return;
        }

        $is_completed = $current_amount >= floatval($goal['target_amount']);

        $stmt = $conn->prepare("
            UPDATE wallet_savings_goals 
            SET current_amount = ?, is_completed = ? 
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([$current_amount, $is_completed, $goal_id, $user_id]);
        
        echo json_encode(['success' => true, 'is_completed' => $is_completed]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

/**
 * Delete goal
 */
function deleteGoal($user_id, $conn) {
    $goal_id = intval($_GET['id'] ?? 0);

    if ($goal_id <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid goal ID']);
        return;
    }

    try {
        $stmt = $conn->prepare("DELETE FROM wallet_savings_goals WHERE id = ? AND user_id = ?");
        $stmt->execute([$goal_id, $user_id]);
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
