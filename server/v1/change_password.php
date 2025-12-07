<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];
$user_id = null;

// Validate Token
$headers = apache_request_headers();
if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
    $stmt = $conn->prepare("SELECT user_id, password FROM users WHERE token = ?");
    $stmt->execute([$token]);
    if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $user_id = $row['user_id'];
        $current_password_hash = $row['password'];
    }
}

if (!$user_id) {
    http_response_code(401);
    echo json_encode(["message" => "Unauthorized"]);
    exit();
}

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->current_password) || !isset($data->new_password)) {
        http_response_code(400);
        echo json_encode(["message" => "Incomplete data"]);
        exit();
    }

    // Verify current password
    if (!password_verify($data->current_password, $current_password_hash)) {
        http_response_code(400);
        echo json_encode(["message" => "Incorrect current password"]);
        exit();
    }

    // Hash new password
    $new_password_hash = password_hash($data->new_password, PASSWORD_BCRYPT);

    // Update password
    $stmt = $conn->prepare("UPDATE users SET password = ? WHERE user_id = ?");
    if ($stmt->execute([$new_password_hash, $user_id])) {
        echo json_encode(["message" => "Password updated successfully"]);
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Failed to update password"]);
    }
}
?>
