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

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->name) || !isset($data->email) || !isset($data->phone)) {
        http_response_code(400);
        echo json_encode(["message" => "Incomplete data"]);
        exit();
    }

    $name = $data->name;
    $email = $data->email;
    $phone = $data->phone;

    // Update user details
    $stmt = $conn->prepare("UPDATE users SET name = ?, email = ?, phone = ? WHERE user_id = ?");
    
    try {
        if ($stmt->execute([$name, $email, $phone, $user_id])) {
            // Fetch updated user data to return
            $userStmt = $conn->prepare("SELECT user_id, name, email, phone, role FROM users WHERE user_id = ?");
            $userStmt->execute([$user_id]);
            $updatedUser = $userStmt->fetch(PDO::FETCH_ASSOC);

            echo json_encode([
                "message" => "Profile updated successfully",
                "user" => $updatedUser
            ]);
        } else {
            throw new Exception("Failed to update profile");
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Failed to update profile. Email or phone might already be in use."]);
    }
}
?>
