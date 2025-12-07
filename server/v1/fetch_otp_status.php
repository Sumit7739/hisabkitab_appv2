<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $connection_id = isset($_GET['connection_id']) ? $_GET['connection_id'] : null;

    if (!$connection_id) {
        http_response_code(400);
        echo json_encode(["message" => "Missing connection_id"]);
        exit();
    }

    try {
        $stmt = $conn->prepare("SELECT otp, otp_status, connection_status FROM connections WHERE connection_id = ?");
        $stmt->execute([$connection_id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($row) {
            echo json_encode([
                "success" => true,
                "otp" => $row['otp'],
                "otp_status" => $row['otp_status'],
                "connection_status" => $row['connection_status']
            ]);
        } else {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Connection not found"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Error: " . $e->getMessage()]);
    }
}
?>
