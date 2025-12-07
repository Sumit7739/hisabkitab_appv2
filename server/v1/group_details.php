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

// GET - Fetch group details with members and transactions
if ($method === 'GET' && isset($_GET['id'])) {
    $group_id = $_GET['id'];
    
    try {
        // Check if user is a member
        $stmt = $conn->prepare("SELECT * FROM group_members WHERE group_id = ? AND user_id = ?");
        $stmt->execute([$group_id, $user_id]);
        if ($stmt->rowCount() === 0) {
            http_response_code(403);
            echo json_encode(["message" => "You are not a member of this group"]);
            exit();
        }
        
        // Get group info
        $stmt = $conn->prepare("
            SELECT g.*, u.name as creator_name 
            FROM groups g 
            LEFT JOIN users u ON g.created_by = u.user_id 
            WHERE g.group_id = ?
        ");
        $stmt->execute([$group_id]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$group) {
            http_response_code(404);
            echo json_encode(["message" => "Group not found"]);
            exit();
        }
        
        // Get all members
        $stmt = $conn->prepare("
            SELECT gm.user_id, u.name, u.is_guest, gm.joined_at 
            FROM group_members gm 
            JOIN users u ON gm.user_id = u.user_id 
            WHERE gm.group_id = ?
            ORDER BY gm.joined_at ASC
        ");
        $stmt->execute([$group_id]);
        $members = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get all transactions with split details
        $stmt = $conn->prepare("
            SELECT 
                t.transaction_id,
                t.user_id as paid_by,
                t.amount,
                t.description,
                t.transaction_type,
                t.transaction_date,
                u.name as paid_by_name
            FROM transactions t
            JOIN users u ON t.user_id = u.user_id
            WHERE t.group_id = ?
            ORDER BY t.transaction_date DESC, t.transaction_id DESC
        ");
        $stmt->execute([$group_id]);
        $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get split details for each transaction
        foreach ($transactions as &$transaction) {
            $stmt = $conn->prepare("
                SELECT ts.user_id, ts.amount, u.name 
                FROM transaction_splits ts
                JOIN users u ON ts.user_id = u.user_id
                WHERE ts.transaction_id = ?
            ");
            $stmt->execute([$transaction['transaction_id']]);
            $transaction['splits'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        }
        
        echo json_encode([
            "group" => $group,
            "members" => $members,
            "transactions" => $transactions
        ]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching group details: " . $e->getMessage()]);
    }
}
?>
