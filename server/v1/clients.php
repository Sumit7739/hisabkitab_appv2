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

if ($method === 'GET') {
    // Fetch clients for the logged-in user
    $query = "SELECT id, name, policy_number, phone_number, policy_type, next_premium FROM clients WHERE user_id = ? ORDER BY created_at DESC";
    $stmt = $conn->prepare($query);
    $stmt->execute([$user_id]);
    $clients = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM clients WHERE user_id = ?";
    $countStmt = $conn->prepare($countQuery);
    $countStmt->execute([$user_id]);
    $count = $countStmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "clients" => $clients,
        "total_clients" => $count['total']
    ]);
} 
elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));

    if (!isset($data->name) || !isset($data->policy_number) || !isset($data->policy_type)) {
        http_response_code(400);
        echo json_encode(["message" => "Name, Policy Number, and Policy Type are required!"]);
        exit();
    }

    // Check duplicate policy
    $checkStmt = $conn->prepare("SELECT id FROM clients WHERE policy_number = ?");
    $checkStmt->execute([$data->policy_number]);
    if ($checkStmt->rowCount() > 0) {
        http_response_code(409);
        echo json_encode(["message" => "Policy Number already exists!"]);
        exit();
    }

    $query = "INSERT INTO clients (
        name, phone_number, policy_number, policy_type, last_payment_date, next_premium, notes, 
        opening_date, premium_amount, dob, sb, maturity_date, table_no, amount_paid, user_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    $stmt = $conn->prepare($query);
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
        $user_id
    ];

    if ($stmt->execute($params)) {
        echo json_encode(["message" => "Client added successfully!", "id" => $conn->lastInsertId()]);
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error adding client."]);
    }
}
?>
