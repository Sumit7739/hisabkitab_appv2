<?php
include_once '../config.php';
header("Content-Type: application/json; charset=UTF-8");
$method = $_SERVER['REQUEST_METHOD'];
$data = json_decode(file_get_contents("php://input"));

if ($method === 'POST' && isset($_GET['action'])) {
    
    // LOGIN
    if ($_GET['action'] === 'login') {
        // Accept email OR phone
        $identifier = isset($data->email) ? $data->email : (isset($data->phone) ? $data->phone : null);
        
        if (!$identifier || !isset($data->password)) {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
            exit();
        }

        // Check both email and phone columns
        $query = "SELECT user_id, name, email, phone, password, role FROM users WHERE email = ? OR phone = ? LIMIT 0,1";
        $stmt = $conn->prepare($query);
        $stmt->bindParam(1, $identifier);
        $stmt->bindParam(2, $identifier);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (password_verify($data->password, $row['password'])) {
                $token = bin2hex(random_bytes(32));
                
                $update = "UPDATE users SET token = :token WHERE user_id = :id";
                $upStmt = $conn->prepare($update);
                $upStmt->bindParam(':token', $token);
                $upStmt->bindParam(':id', $row['user_id']);
                $upStmt->execute();

                http_response_code(200);
                echo json_encode([
                    "message" => "Login successful.",
                    "token" => $token,
                    "user" => [
                        "id" => $row['user_id'],
                        "name" => $row['name'],
                        "email" => $row['email'],
                        "phone" => $row['phone'],
                        "role" => $row['role']
                    ]
                ]);
            } else {
                http_response_code(401);
                echo json_encode(["message" => "Invalid password."]);
            }
        } else {
            http_response_code(401);
            echo json_encode(["message" => "User not found."]);
        }
    }

    // REGISTER
    elseif ($_GET['action'] === 'register') {
        if (!isset($data->name) || !isset($data->email) || !isset($data->password)) {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
            exit();
        }

        $query = "INSERT INTO users SET name=:name, email=:email, password=:password, phone=:phone, role='user'";
        $stmt = $conn->prepare($query);

        $password_hash = password_hash($data->password, PASSWORD_BCRYPT);
        $phone = isset($data->phone) ? $data->phone : '';

        $stmt->bindParam(":name", $data->name);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":password", $password_hash);
        $stmt->bindParam(":phone", $phone);

        try {
            if ($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["message" => "User was created."]);
            }
        } catch (PDOException $e) {
            http_response_code(503);
            echo json_encode(["message" => "Unable to create user. " . $e->getMessage()]);
        }
    }
}
?>
