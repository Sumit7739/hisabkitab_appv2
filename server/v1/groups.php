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

// GET - Fetch all groups user is part of
if ($method === 'GET') {
    try {
        $query = "
            SELECT 
                g.group_id,
                g.name as group_name,
                g.created_by,
                g.created_at,
                u.name as creator_name,
                COUNT(DISTINCT gm.user_id) as member_count,
                COUNT(DISTINCT t.transaction_id) as transaction_count,
                COALESCE((
                    SELECT SUM(amount) 
                    FROM transactions t2 
                    WHERE t2.group_id = g.group_id AND t2.user_id = ?
                ), 0) as total_credits,
                COALESCE((
                    SELECT SUM(ts.amount) 
                    FROM transaction_splits ts 
                    JOIN transactions t3 ON ts.transaction_id = t3.transaction_id 
                    WHERE t3.group_id = g.group_id AND ts.user_id = ?
                ), 0) as total_debits
            FROM groups g
            INNER JOIN group_members gm ON g.group_id = gm.group_id
            LEFT JOIN users u ON g.created_by = u.user_id
            LEFT JOIN transactions t ON g.group_id = t.group_id
            WHERE gm.user_id = ?
            GROUP BY g.group_id, g.name, g.created_by, g.created_at, u.name
            ORDER BY g.created_at DESC
        ";
        
        $stmt = $conn->prepare($query);
        $stmt->execute([$user_id, $user_id, $user_id]);
        $groups = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            "groups" => $groups,
            "total_groups" => count($groups)
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching groups: " . $e->getMessage()]);
    }
}

// POST - Create new group
elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!isset($data->name) || empty(trim($data->name))) {
        http_response_code(400);
        echo json_encode(["message" => "Group name is required"]);
        exit();
    }
    
    try {
        // Start transaction
        $conn->beginTransaction();
        
        // Create group
        $stmt = $conn->prepare("INSERT INTO groups (name, created_by) VALUES (?, ?)");
        $stmt->execute([trim($data->name), $user_id]);
        $group_id = $conn->lastInsertId();
        
        // Add creator as first member
        $stmt = $conn->prepare("INSERT INTO group_members (group_id, user_id) VALUES (?, ?)");
        $stmt->execute([$group_id, $user_id]);
        
        $conn->commit();
        
        echo json_encode([
            "message" => "Group created successfully",
            "group_id" => $group_id
        ]);
    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error creating group: " . $e->getMessage()]);
    }
}

// DELETE - Delete group (creator only)
elseif ($method === 'DELETE' && isset($_GET['id'])) {
    $group_id = $_GET['id'];
    
    try {
        // Check if user is the creator
        $stmt = $conn->prepare("SELECT created_by FROM groups WHERE group_id = ?");
        $stmt->execute([$group_id]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$group) {
            http_response_code(404);
            echo json_encode(["message" => "Group not found"]);
            exit();
        }
        
        if ($group['created_by'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "Only group creator can delete the group"]);
            exit();
        }
        
        // Start transaction for safe deletion
        $conn->beginTransaction();
        
        try {
            // 1. Get all transaction IDs for this group
            $txnStmt = $conn->prepare("SELECT transaction_id FROM transactions WHERE group_id = ?");
            $txnStmt->execute([$group_id]);
            $transactionIds = $txnStmt->fetchAll(PDO::FETCH_COLUMN);
            
            // 2. Delete transaction splits for these transactions
            if (!empty($transactionIds)) {
                $placeholders = implode(',', array_fill(0, count($transactionIds), '?'));
                $splitStmt = $conn->prepare("DELETE FROM transaction_splits WHERE transaction_id IN ($placeholders)");
                $splitStmt->execute($transactionIds);
            }
            
            // 3. Delete transactions
            $stmt = $conn->prepare("DELETE FROM transactions WHERE group_id = ?");
            $stmt->execute([$group_id]);
            
            // 4. Delete group members
            $stmt = $conn->prepare("DELETE FROM group_members WHERE group_id = ?");
            $stmt->execute([$group_id]);
            
            // 5. Delete group invites (if table exists)
            try {
                $stmt = $conn->prepare("DELETE FROM group_invites WHERE group_id = ?");
                $stmt->execute([$group_id]);
            } catch (Exception $e) {
                // group_invites table doesn't exist - skip
            }
            
            // 6. Finally, delete the group
            $stmt = $conn->prepare("DELETE FROM groups WHERE group_id = ?");
            $stmt->execute([$group_id]);
            
            $conn->commit();
            
            echo json_encode(["message" => "Group deleted successfully"]);
        } catch (Exception $e) {
            $conn->rollBack();
            throw $e;
        }
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting group: " . $e->getMessage()]);
    }
}
?>
