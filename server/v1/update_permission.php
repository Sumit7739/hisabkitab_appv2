<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->connection_id) || !isset($data->permission)) {
        http_response_code(400);
        echo json_encode(["message" => "Missing required fields"]);
        exit();
    }

    try {
        $stmt = $conn->prepare("UPDATE connections SET permission = ? WHERE connection_id = ?");
        if ($stmt->execute([$data->permission, $data->connection_id])) {
            echo json_encode(["status" => "success", "message" => "Permission updated"]);
        } else {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Failed to update permission"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => "Error: " . $e->getMessage()]);
    }
}
?>
