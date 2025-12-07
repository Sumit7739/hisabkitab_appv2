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

    if (empty($data->chat_id) || empty($data->amount) || empty($data->transaction_type)) {
        http_response_code(400);
        echo json_encode(["message" => "Missing required fields"]);
        exit();
    }

    try {
        // Use provided date or default to NOW()
        $transaction_date = isset($data->transaction_date) ? $data->transaction_date : date('Y-m-d H:i:s');

        // Check Permissions
        $stmt = $conn->prepare("SELECT creator_user_id FROM chats WHERE chat_id = ?");
        $stmt->execute([$data->chat_id]);
        $chat = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$chat) {
            http_response_code(404);
            echo json_encode(["message" => "Chat not found"]);
            exit();
        }

        if ($chat['creator_user_id'] != $user_id) {
            // User is not creator, check if they are the connected user with permission
            $stmt = $conn->prepare("SELECT permission FROM connections WHERE chat_id = ? AND user_id_2 = ?");
            $stmt->execute([$data->chat_id, $user_id]);
            $connection = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$connection) {
                http_response_code(403);
                echo json_encode(["message" => "You are not a participant of this chat"]);
                exit();
            }

            if ($connection['permission'] != 1) {
                http_response_code(403);
                echo json_encode(["message" => "You do not have permission to add entries"]);
                exit();
            }
        }

        $stmt = $conn->prepare("
            INSERT INTO transactions (chat_id, user_id, amount, transaction_type, description, transaction_date) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data->chat_id,
            $user_id,
            $data->amount,
            $data->transaction_type,
            $data->description ?? '',
            $transaction_date
        ]);
        
        $transaction_id = $conn->lastInsertId();

        // Send Notification to the other party
        // Find the other user in the chat
        $other_user_id = null;
        if ($chat['creator_user_id'] == $user_id) {
            // I am creator, notify connected user
            $stmt = $conn->prepare("SELECT user_id_2 FROM connections WHERE chat_id = ?");
            $stmt->execute([$data->chat_id]);
            $conn_row = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($conn_row) $other_user_id = $conn_row['user_id_2'];
        } else {
            // I am connected user, notify creator
            $other_user_id = $chat['creator_user_id'];
        }

        if ($other_user_id) {
            $type = 'transaction';
            $title = 'New Transaction';
            $amount = number_format($data->amount, 2);
            // If I gave credit, it means "You Gave". So other person "Got".
            // If I gave debit, it means "You Got". So other person "Gave".
            // Let's keep it simple: "User added a transaction of X"
            
            // Get sender name
            $stmt = $conn->prepare("SELECT name FROM users WHERE user_id = ?");
            $stmt->execute([$user_id]);
            $sender = $stmt->fetch(PDO::FETCH_ASSOC);
            $sender_name = $sender['name'] ?? 'Someone';

            $message = "$sender_name added a transaction of ₹$amount";
            
            sendNotification($conn, $other_user_id, $type, $title, $message, $data->chat_id);
        }

        echo json_encode(["message" => "Transaction added successfully", "transaction_id" => $transaction_id]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error adding transaction: " . $e->getMessage()]);
    }
} 
elseif ($method === 'DELETE') {
    $transaction_id = $_GET['id'] ?? null;

    if (!$transaction_id) {
        http_response_code(400);
        echo json_encode(["message" => "Transaction ID is required"]);
        exit();
    }

    try {
        // Check permissions: User must be the creator of the transaction
        $stmt = $conn->prepare("SELECT user_id FROM transactions WHERE transaction_id = ?");
        $stmt->execute([$transaction_id]);
        $transaction = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$transaction) {
            http_response_code(404);
            echo json_encode(["message" => "Transaction not found"]);
            exit();
        }

        if ($transaction['user_id'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "You can only delete your own transactions"]);
            exit();
        }

        $stmt = $conn->prepare("DELETE FROM transactions WHERE transaction_id = ?");
        $stmt->execute([$transaction_id]);

        echo json_encode(["message" => "Transaction deleted successfully"]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting transaction: " . $e->getMessage()]);
    }
}
?>
