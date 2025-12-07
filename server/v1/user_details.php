<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];
$admin_id = null;
$admin_role = null;

// Validate Token and Check Admin Role
$headers = apache_request_headers();
if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
    $stmt = $conn->prepare("SELECT user_id, role FROM users WHERE token = ?");
    $stmt->execute([$token]);
    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $admin_id = $row['user_id'];
        $admin_role = $row['role'];
    }
}

if (!$admin_id || $admin_role !== 'admin') {
    http_response_code(403);
    echo json_encode(["message" => "Access denied. Admin only."]);
    exit();
}

if ($method === 'GET' && isset($_GET['id'])) {
    $user_id = $_GET['id'];
    
    try {
        // Get user basic info
        $userStmt = $conn->prepare("
            SELECT user_id, name, email, phone, role, is_guest, created_at, updated_at 
            FROM users 
            WHERE user_id = ?
        ");
        $userStmt->execute([$user_id]);
        $user = $userStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$user) {
            http_response_code(404);
            echo json_encode(["message" => "User not found"]);
            exit();
        }
        
        // Get chats created by user
        $chatsStmt = $conn->prepare("
            SELECT 
                c.chat_id,
                c.chat_name,
                c.phone_number,
                c.created_at,
                c.updated_at,
                COUNT(DISTINCT t.transaction_id) as transaction_count,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) as total_credits,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as total_debits
            FROM chats c
            LEFT JOIN transactions t ON c.chat_id = t.chat_id
            WHERE c.creator_user_id = ?
            GROUP BY c.chat_id, c.chat_name, c.phone_number, c.created_at, c.updated_at
            ORDER BY c.updated_at DESC
        ");
        $chatsStmt->execute([$user_id]);
        $chats = $chatsStmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get recent transactions
        $transactionsStmt = $conn->prepare("
            SELECT 
                t.transaction_id,
                t.amount,
                t.transaction_type,
                t.description,
                t.transaction_date,
                c.chat_name
            FROM transactions t
            JOIN chats c ON t.chat_id = c.chat_id
            WHERE c.creator_user_id = ?
            ORDER BY t.transaction_date DESC
            LIMIT 20
        ");
        $transactionsStmt->execute([$user_id]);
        $recent_transactions = $transactionsStmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get activity summary
        $summaryStmt = $conn->prepare("
            SELECT 
                COUNT(DISTINCT c.chat_id) as total_chats,
                COUNT(DISTINCT t.transaction_id) as total_transactions,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) as total_credits,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as total_debits,
                COUNT(DISTINCT n.id) as total_notifications
            FROM users u
            LEFT JOIN chats c ON u.user_id = c.creator_user_id
            LEFT JOIN transactions t ON c.chat_id = t.chat_id
            LEFT JOIN notifications n ON u.user_id = n.user_id
            WHERE u.user_id = ?
        ");
        $summaryStmt->execute([$user_id]);
        $summary = $summaryStmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            "user" => $user,
            "chats" => $chats,
            "recent_transactions" => $recent_transactions,
            "summary" => $summary
        ]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching user details: " . $e->getMessage()]);
    }
}
?>
