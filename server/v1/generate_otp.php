<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->connection_id)) {
        http_response_code(400);
        echo json_encode(["message" => "Missing connection_id"]);
        exit();
    }

    $otp = rand(100000, 999999);
    $otp_status = 'OTP Generated';

    try {
        $stmt = $conn->prepare("UPDATE connections SET otp = ?, otp_status = ? WHERE connection_id = ?");
        if ($stmt->execute([$otp, $otp_status, $data->connection_id])) {
            echo json_encode(["success" => true, "otp" => $otp]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Failed to generate OTP"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Error: " . $e->getMessage()]);
    }
}
?>
