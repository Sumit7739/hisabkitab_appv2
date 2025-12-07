<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];
$data = json_decode(file_get_contents("php://input"));

if ($method === 'POST') {
    if (!isset($data->email) || !isset($data->otp) || !isset($data->new_password)) {
        http_response_code(400);
        echo json_encode(["message" => "Incomplete data"]);
        exit();
    }

    $email = $data->email;
    $otp = $data->otp;
    $new_password = $data->new_password;

    // Verify OTP
    $stmt = $conn->prepare("SELECT user_id FROM users WHERE email = ? AND otp = ?");
    $stmt->execute([$email, $otp]);

    if ($stmt->rowCount() > 0) {
        // Hash new password
        $hashed_password = password_hash($new_password, PASSWORD_BCRYPT);

        // Update password and clear OTP
        $updateStmt = $conn->prepare("UPDATE users SET password = ?, otp = NULL WHERE email = ?");
        
        if ($updateStmt->execute([$hashed_password, $email])) {
            echo json_encode(["message" => "Password updated successfully"]);
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Failed to update password"]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["message" => "Invalid OTP"]);
    }
}
?>
