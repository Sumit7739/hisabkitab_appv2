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

// POST - Add Guest Member
if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!isset($data->group_id) || !isset($data->name)) {
        http_response_code(400);
        echo json_encode(["message" => "Group ID and Name are required"]);
        exit();
    }
    
    try {
        // Verify user is a member of the group (or creator?)
        // Let's allow any member to add a guest for flexibility
        $stmt = $conn->prepare("SELECT * FROM group_members WHERE group_id = ? AND user_id = ?");
        $stmt->execute([$data->group_id, $user_id]);
        if ($stmt->rowCount() === 0) {
            http_response_code(403);
            echo json_encode(["message" => "You are not a member of this group"]);
            exit();
        }
        
        // Create Ghost User
        // We append (Guest) to name to distinguish, or rely on is_guest flag
        $ghostName = $data->name . " (Guest)";
        $ghostEmail = "guest_" . uniqid() . "_" . time() . "@hisabkitab.local";
        $ghostPass = password_hash(bin2hex(random_bytes(8)), PASSWORD_BCRYPT);
        
        $conn->beginTransaction();
        
        // Insert into users
        // Note: This requires the 'is_guest' and 'created_by' columns to be added to the users table
        $stmt = $conn->prepare("INSERT INTO users (name, email, password, role, is_guest, created_by) VALUES (?, ?, ?, 'user', 1, ?)");
        $stmt->execute([$ghostName, $ghostEmail, $ghostPass, $user_id]);
        $ghostId = $conn->lastInsertId();
        
        // Add to group
        $stmt = $conn->prepare("INSERT INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, NOW())");
        $stmt->execute([$data->group_id, $ghostId]);
        
        $conn->commit();
        
        echo json_encode([
            "message" => "Guest member added successfully",
            "guest" => [
                "user_id" => $ghostId,
                "name" => $ghostName,
                "is_guest" => 1
            ]
        ]);
        
    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error adding guest: " . $e->getMessage()]);
    }
}
?>
