<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];
$user_id = null;
$user_role = null;

// Validate Token and Check Admin Role
$headers = apache_request_headers();
if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
    $stmt = $conn->prepare("SELECT user_id, role FROM users WHERE token = ?");
    $stmt->execute([$token]);
    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $user_id = $row['user_id'];
        $user_role = $row['role'];
    }
}

if (!$user_id || $user_role !== 'admin') {
    http_response_code(403);
    echo json_encode(["message" => "Access denied. Admin only."]);
    exit();
}

if ($method === 'GET') {
    try {
        // Fetch all users with their statistics
        $query = "
            SELECT 
                u.user_id,
                u.name,
                u.email,
                u.phone,
                u.role,
                u.is_guest,
                u.created_at,
                u.updated_at,
                COUNT(DISTINCT c.chat_id) as total_chats,
                COUNT(DISTINCT t.transaction_id) as total_transactions,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) as total_credits,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as total_debits
            FROM users u
            LEFT JOIN chats c ON u.user_id = c.creator_user_id
            LEFT JOIN transactions t ON c.chat_id = t.chat_id
            GROUP BY u.user_id, u.name, u.email, u.phone, u.role, u.is_guest, u.created_at, u.updated_at
            ORDER BY u.created_at DESC
        ";
        
        $stmt = $conn->prepare($query);
        $stmt->execute();
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total count
        $countStmt = $conn->prepare("SELECT COUNT(*) as total FROM users");
        $countStmt->execute();
        $count = $countStmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            "users" => $users,
            "total_users" => $count['total']
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching users: " . $e->getMessage()]);
    }
}
?>
