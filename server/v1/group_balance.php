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

// GET - Calculate balances for a group
if ($method === 'GET' && isset($_GET['group_id'])) {
    $group_id = $_GET['group_id'];
    
    try {
        // Verify user is a member
        $stmt = $conn->prepare("SELECT * FROM group_members WHERE group_id = ? AND user_id = ?");
        $stmt->execute([$group_id, $user_id]);
        if ($stmt->rowCount() === 0) {
            http_response_code(403);
            echo json_encode(["message" => "You are not a member of this group"]);
            exit();
        }
        
        // Get all members
        $stmt = $conn->prepare("
            SELECT gm.user_id, u.name 
            FROM group_members gm 
            JOIN users u ON gm.user_id = u.user_id 
            WHERE gm.group_id = ?
        ");
        $stmt->execute([$group_id]);
        $members = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $balances = [];
        
        foreach ($members as $member) {
            $member_id = $member['user_id'];
            
            // Calculate what this member paid for others
            $stmt = $conn->prepare("
                SELECT COALESCE(SUM(ts.amount), 0) as total_owed_to_member
                FROM transaction_splits ts
                JOIN transactions t ON ts.transaction_id = t.transaction_id
                WHERE t.group_id = ? AND t.user_id = ?
            ");
            $stmt->execute([$group_id, $member_id]);
            $owed_to = $stmt->fetch(PDO::FETCH_ASSOC)['total_owed_to_member'];
            
            // Calculate what this member owes to others
            $stmt = $conn->prepare("
                SELECT COALESCE(SUM(ts.amount), 0) as total_member_owes
                FROM transaction_splits ts
                JOIN transactions t ON ts.transaction_id = t.transaction_id
                WHERE t.group_id = ? AND ts.user_id = ?
            ");
            $stmt->execute([$group_id, $member_id]);
            $owes = $stmt->fetch(PDO::FETCH_ASSOC)['total_member_owes'];
            
            // Net balance
            $net_balance = $owed_to - $owes;
            
            // Get detailed breakdown - who owes this member
            $stmt = $conn->prepare("
                SELECT ts.user_id, u.name, SUM(ts.amount) as amount
                FROM transaction_splits ts
                JOIN transactions t ON ts.transaction_id = t.transaction_id
                JOIN users u ON ts.user_id = u.user_id
                WHERE t.group_id = ? AND t.user_id = ?
                GROUP BY ts.user_id, u.name
            ");
            $stmt->execute([$group_id, $member_id]);
            $owed_by = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get detailed breakdown - whom this member owes
            $stmt = $conn->prepare("
                SELECT t.user_id, u.name, SUM(ts.amount) as amount
                FROM transaction_splits ts
                JOIN transactions t ON ts.transaction_id = t.transaction_id
                JOIN users u ON t.user_id = u.user_id
                WHERE t.group_id = ? AND ts.user_id = ?
                GROUP BY t.user_id, u.name
            ");
            $stmt->execute([$group_id, $member_id]);
            $owes_to = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $balances[] = [
                "user_id" => $member_id,
                "name" => $member['name'],
                "net_balance" => $net_balance,
                "total_owed_to_me" => $owed_to,
                "total_i_owe" => $owes,
                "owed_by" => $owed_by,
                "owes_to" => $owes_to
            ];
        }
        
        echo json_encode([
            "balances" => $balances
        ]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error calculating balances: " . $e->getMessage()]);
    }
}
?>
