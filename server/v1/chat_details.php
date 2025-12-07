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

if ($method === 'GET' && isset($_GET['id'])) {
    $chat_id = $_GET['id'];
    
    // 1. Fetch Chat & Connection Details
    // We need to know WHICH connection is relevant. 
    // In the original code, it joins chats and connections.
    // Assuming 1-on-1 chat for now as per schema.
    $query = "
        SELECT 
            c.chat_id,
            c.chat_name, 
            c.phone_number, 
            c.email, 
            c.creator_user_id,
            c.created_at,
            con.connection_id,
            con.permission,
            con.user_id_2,
            con.otp,
            con.otp_status,
            con.connection_status
        FROM 
            chats c
        LEFT JOIN 
            connections con ON c.chat_id = con.chat_id
        WHERE 
            c.chat_id = ?
    ";
    $stmt = $conn->prepare($query);
    $stmt->execute([$chat_id]);
    $chatData = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$chatData) {
        http_response_code(404);
        echo json_encode(["message" => "Chat not found"]);
        exit();
    }

    // 2. Fetch Creator Details
    $creator = null;
    if ($chatData['creator_user_id']) {
        $stmt = $conn->prepare("SELECT name, phone, email FROM users WHERE user_id = ?");
        $stmt->execute([$chatData['creator_user_id']]);
        $creator = $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // 3. Fetch Connected User Details
    $connectedUser = null;
    if ($chatData['user_id_2']) {
        $stmt = $conn->prepare("SELECT name, phone, email FROM users WHERE user_id = ?");
        $stmt->execute([$chatData['user_id_2']]);
        $connectedUser = $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // 4. Fetch Transactions (keep existing functionality)
    $stmt = $conn->prepare("SELECT * FROM transactions WHERE chat_id = ? ORDER BY transaction_date ASC");
    $stmt->execute([$chat_id]);
    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "chat" => $chatData,
        "creator" => $creator,
        "connected_user" => $connectedUser,
        "transactions" => $transactions
    ]);
}

elseif ($method === 'PUT' && isset($_GET['id'])) {
    $chat_id = $_GET['id'];
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->chat_name)) {
        http_response_code(400);
        echo json_encode(["message" => "Chat name is required"]);
        exit();
    }

    $phone_number = isset($data->phone_number) ? $data->phone_number : '';

    try {
        $stmt = $conn->prepare("UPDATE chats SET chat_name = ?, phone_number = ? WHERE chat_id = ?");
        if ($stmt->execute([$data->chat_name, $phone_number, $chat_id])) {
            echo json_encode(["message" => "Chat updated successfully"]);
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Failed to update chat"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error: " . $e->getMessage()]);
    }
}

elseif ($method === 'DELETE' && isset($_GET['id'])) {
    $chat_id = $_GET['id'];

    try {
        $conn->beginTransaction();

        // Delete transactions first
        $stmt = $conn->prepare("DELETE FROM transactions WHERE chat_id = ?");
        $stmt->execute([$chat_id]);

        // Delete chat
        $stmt = $conn->prepare("DELETE FROM chats WHERE chat_id = ?");
        $stmt->execute([$chat_id]);

        $conn->commit();
        echo json_encode(["message" => "Chat deleted successfully"]);
    } catch (PDOException $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error: " . $e->getMessage()]);
    }
}
?>
