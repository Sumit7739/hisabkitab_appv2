<?php
include_once '../config.php';
include_once 'notification_helper.php';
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

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->otp)) {
        http_response_code(400);
        echo json_encode(["message" => "OTP is required"]);
        exit();
    }

    $otp = $data->otp;

    try {
        // Query to fetch connection based on the OTP provided
        $stmt = $conn->prepare("SELECT otp, otp_status, chat_id, connection_id, connection_status FROM connections WHERE otp = ?");
        $stmt->execute([$otp]);
        $connectionData = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$connectionData) {
            http_response_code(400);
            echo json_encode(["message" => "Invalid OTP"]);
            exit();
        }

        // Check if connection is already completed
        if ($connectionData['connection_status'] === 'completed') {
            http_response_code(400);
            echo json_encode(["message" => "Connection already completed"]);
            exit();
        }

        // Update the connection status, set OTP to null, and assign user_id_2
        $updateQuery = "UPDATE connections SET connection_status = 'connected', otp = NULL, otp_status = NULL, user_id_2 = ? WHERE connection_id = ?";
        $stmt = $conn->prepare($updateQuery);
        
        if ($stmt->execute([$user_id, $connectionData['connection_id']])) {
            // Notify Creator
            $stmt = $conn->prepare("SELECT creator_user_id, chat_name FROM chats WHERE chat_id = ?");
            $stmt->execute([$connectionData['chat_id']]);
            $chat = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($chat) {
                // Get joiner name
                $stmt = $conn->prepare("SELECT name FROM users WHERE user_id = ?");
                $stmt->execute([$user_id]);
                $joiner = $stmt->fetch(PDO::FETCH_ASSOC);
                $joiner_name = $joiner['name'] ?? 'A user';

                $title = "New Connection";
                $message = "$joiner_name joined your chat '{$chat['chat_name']}'";
                sendNotification($conn, $chat['creator_user_id'], 'connection', $title, $message, $connectionData['chat_id']);
            }

            echo json_encode(["success" => true, "message" => "Connection successfully completed", "chat_id" => $connectionData['chat_id']]);
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Error updating connection"]);
        }

    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error: " . $e->getMessage()]);
    }
}
?>
