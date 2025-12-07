<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");
$method = $_SERVER['REQUEST_METHOD'];
$user_id = null;

// Validate Token
$headers = apache_request_headers();
if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
    $stmt = $conn->prepare("SELECT user_id, role FROM users WHERE token = ?");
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

// GET Client Details
if ($method === 'GET' && isset($_GET['id'])) {
    $client_id = $_GET['id'];
    $stmt = $conn->prepare("SELECT * FROM clients WHERE id = ? AND user_id = ?");
    $stmt->execute([$client_id, $user_id]);
    $client = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($client) {
        echo json_encode(["client" => $client]);
    } else {
        http_response_code(404);
        echo json_encode(["message" => "Client not found"]);
    }
} 
// UPDATE Client Details
elseif ($method === 'PUT' && isset($_GET['id'])) {
    $client_id = $_GET['id'];
    $data = json_decode(file_get_contents("php://input"));

    $stmt = $conn->prepare("
        UPDATE clients 
        SET name=?, phone_number=?, policy_number=?, policy_type=?, last_payment_date=?, next_premium=?, notes=?, 
            opening_date=?, premium_amount=?, dob=?, sb=?, maturity_date=?, table_no=?, amount_paid=? 
        WHERE id=? AND user_id=?
    ");
    
    $params = [
        $data->name,
        $data->phone_number ?? null,
        $data->policy_number,
        $data->policy_type,
        $data->last_payment_date ?? null,
        $data->next_premium ?? null,
        $data->notes ?? null,
        $data->opening_date ?? null,
        $data->premium_amount ?? null,
        $data->dob ?? null,
        $data->sb ?? null,
        $data->maturity_date ?? null,
        $data->table_no ?? null,
        $data->amount_paid ?? null,
        $client_id,
        $user_id
    ];

    if ($stmt->execute($params)) {
        echo json_encode(["message" => "Client updated successfully!"]);
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error updating client."]);
    }
}
// DELETE Client
elseif ($method === 'DELETE' && isset($_GET['id'])) {
    $client_id = $_GET['id'];
    
    $stmt = $conn->prepare("DELETE FROM clients WHERE id = ? AND user_id = ?");
    
    if ($stmt->execute([$client_id, $user_id])) {
        echo json_encode(["message" => "Client deleted successfully!"]);
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting client."]);
    }
}
?>
