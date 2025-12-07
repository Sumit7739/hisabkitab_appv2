<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");
$method = $_SERVER['REQUEST_METHOD'];
$user_id = null;

// Validate Token
$headers = apache_request_headers();
if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
    $stmt = $conn->prepare("SELECT user_id, role, phone FROM users WHERE token = ?");
    $stmt->execute([$token]);
    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $user_id = $row['user_id'];
        $user_role = $row['role'];
        $user_phone = $row['phone'];
    }
}

if (!$user_id) {
    http_response_code(401);
    echo json_encode(["message" => "Unauthorized"]);
    exit();
}

if ($method === 'GET') {
    try {
        // 1. Fetch chats where user is creator OR connected
        // Logic from original d/index.php
        $query = "
            SELECT 
                c.chat_id, 
                c.chat_name, 
                c.phone_number, 
                c.created_at, 
                IFNULL(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) AS total_debit, 
                IFNULL(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) AS total_credit
            FROM 
                chats c
            LEFT JOIN 
                transactions t ON c.chat_id = t.chat_id
            LEFT JOIN 
                connections con ON c.chat_id = con.chat_id
            WHERE 
                c.creator_user_id = ? 
                OR con.user_id_1 = ? 
                OR con.user_id_2 = ?
            GROUP BY 
                c.chat_id 
            ORDER BY 
                c.created_at DESC
        ";
        
        $stmt = $conn->prepare($query);
        $stmt->execute([$user_id, $user_id, $user_id]);
        $chats = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 2. Fetch chats by phone number match (if any)
        if ($user_phone) {
            $phoneQuery = "
                SELECT 
                    c.chat_id, 
                    c.chat_name, 
                    c.phone_number, 
                    c.created_at, 
                    IFNULL(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) AS total_debit, 
                    IFNULL(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) AS total_credit
                FROM 
                    chats c
                LEFT JOIN 
                    transactions t ON c.chat_id = t.chat_id
                WHERE 
                    c.phone_number = ?
                GROUP BY 
                    c.chat_id 
                ORDER BY 
                    c.created_at DESC
            ";
            $stmtPhone = $conn->prepare($phoneQuery);
            $stmtPhone->execute([$user_phone]);
            $phoneChats = $stmtPhone->fetchAll(PDO::FETCH_ASSOC);
            
            // Merge and deduplicate
            // Using chat_id as key to deduplicate
            $chatMap = [];
            foreach ($chats as $chat) {
                $chatMap[$chat['chat_id']] = $chat;
            }
            foreach ($phoneChats as $chat) {
                $chatMap[$chat['chat_id']] = $chat;
            }
            $chats = array_values($chatMap);
        }

        // Calculate balance for each chat
        foreach ($chats as &$chat) {
            $chat['balance'] = ($chat['total_credit'] ?? 0) - ($chat['total_debit'] ?? 0);
        }

        echo json_encode(["chats" => $chats]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching chats: " . $e->getMessage()]);
    }
} 
elseif ($method === 'POST') {
    // Create new chat
    $data = json_decode(file_get_contents("php://input"));
    
    if (empty($data->name)) {
        http_response_code(400);
        echo json_encode(["message" => "Name is required"]);
        exit();
    }

    try {
        $conn->beginTransaction();

        // Insert into chats
        $stmt = $conn->prepare("INSERT INTO chats (chat_name, phone_number, creator_user_id) VALUES (?, ?, ?)");
        $stmt->execute([$data->name, $data->phone ?? null, $user_id]);
        $chat_id = $conn->lastInsertId();

        // Determine connection type
        $connection_type = ($user_role === 'admin') ? 'admin-user' : 'user-user';

        // Insert into connections
        $stmt = $conn->prepare("INSERT INTO connections (user_id_1, connection_type, chat_id, connection_status) VALUES (?, ?, ?, 'pending')");
        $stmt->execute([$user_id, $connection_type, $chat_id]);

        $conn->commit();
        echo json_encode(["message" => "Chat created successfully", "chat_id" => $chat_id]);

    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error creating chat: " . $e->getMessage()]);
    }
}
elseif ($method === 'DELETE') {
    $chat_id = $_GET['id'] ?? null;

    if (!$chat_id) {
        http_response_code(400);
        echo json_encode(["message" => "Chat ID is required"]);
        exit();
    }

    try {
        // Verify ownership
        $stmt = $conn->prepare("SELECT creator_user_id FROM chats WHERE chat_id = ?");
        $stmt->execute([$chat_id]);
        $chat = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$chat) {
            http_response_code(404);
            echo json_encode(["message" => "Chat not found"]);
            exit();
        }

        if ($chat['creator_user_id'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "You are not authorized to delete this chat"]);
            exit();
        }

        $conn->beginTransaction();

        // Delete transactions
        $stmt = $conn->prepare("DELETE FROM transactions WHERE chat_id = ?");
        $stmt->execute([$chat_id]);

        // Delete connections
        $stmt = $conn->prepare("DELETE FROM connections WHERE chat_id = ?");
        $stmt->execute([$chat_id]);

        // Delete chat
        $stmt = $conn->prepare("DELETE FROM chats WHERE chat_id = ?");
        $stmt->execute([$chat_id]);

        $conn->commit();
        echo json_encode(["message" => "Chat deleted successfully"]);

    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error deleting chat: " . $e->getMessage()]);
    }
}
?>
