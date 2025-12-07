<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];
$data = json_decode(file_get_contents("php://input"));

// Validate Token
$headers = apache_request_headers();
$user_id = null;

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

if ($method === 'POST') {
    if (!isset($data->chat_id)) {
        http_response_code(400);
        echo json_encode(["message" => "Chat ID is required"]);
        exit();
    }

    $chat_id = $data->chat_id;

    // Check if user is Creator or Connected User
    $stmt = $conn->prepare("
        SELECT c.creator_user_id, con.user_id_2, con.connection_id 
        FROM chats c 
        LEFT JOIN connections con ON c.chat_id = con.chat_id 
        WHERE c.chat_id = ?
    ");
    $stmt->execute([$chat_id]);
    $chatInfo = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$chatInfo) {
        http_response_code(404);
        echo json_encode(["message" => "Chat not found"]);
        exit();
    }

    $isCreator = ($chatInfo['creator_user_id'] == $user_id);
    $isConnectedUser = ($chatInfo['user_id_2'] == $user_id);

    if (!$isCreator && !$isConnectedUser) {
        http_response_code(403);
        echo json_encode(["message" => "You do not have permission to perform this action"]);
        exit();
    }

    // Perform Disconnect
    // Reset connection details
    try {
        $updateStmt = $conn->prepare("
            UPDATE connections 
            SET user_id_2 = NULL, 
                connection_status = 'pending', 
                otp = NULL, 
                otp_status = 'not_generated', 
                permission = 0 
            WHERE chat_id = ?
        ");
        
        if ($updateStmt->execute([$chat_id])) {
            echo json_encode(["message" => $isCreator ? "User removed successfully" : "You have left the chat"]);
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Failed to disconnect user"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["message" => "Database error: " . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
}
?>
