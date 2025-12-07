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

// POST - Add group transaction with splits
if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"));
    
    // Validate input
    if (!isset($data->group_id) || !isset($data->amount) || !isset($data->paid_by) || !isset($data->split_among)) {
        http_response_code(400);
        echo json_encode(["message" => "Missing required fields"]);
        exit();
    }
    
    if ($data->amount <= 0) {
        http_response_code(400);
        echo json_encode(["message" => "Amount must be greater than 0"]);
        exit();
    }
    
    if (count($data->split_among) === 0) {
        http_response_code(400);
        echo json_encode(["message" => "Must select at least one person to split with"]);
        exit();
    }
    
    try {
        // Verify user is a member of the group
        $stmt = $conn->prepare("SELECT * FROM group_members WHERE group_id = ? AND user_id = ?");
        $stmt->execute([$data->group_id, $user_id]);
        if ($stmt->rowCount() === 0) {
            http_response_code(403);
            echo json_encode(["message" => "You are not a member of this group"]);
            exit();
        }
        
        // Start transaction
        $conn->beginTransaction();
        
        // Calculate split amount
        $splitCount = count($data->split_among);
        $amountPerPerson = $data->amount / $splitCount;
        
        // Insert main transaction
        $stmt = $conn->prepare("
            INSERT INTO transactions 
            (group_id, user_id, amount, description, transaction_type, transaction_date) 
            VALUES (?, ?, ?, ?, 'debit', NOW())
        ");
        
        // Temporary: Prepend category to description until migration is applied
        $finalDescription = ($data->category ?? 'General') . ': ' . ($data->description ?? '');
        
        $stmt->execute([
            $data->group_id,
            $data->paid_by,
            $data->amount,
            $finalDescription
        ]);
        $transaction_id = $conn->lastInsertId();
        
        // Insert splits for each person (except if they are the payer and included in split)
        $splits = [];
        foreach ($data->split_among as $split_user_id) {
            if ($split_user_id != $data->paid_by) {
                // This person owes the payer
                $stmt = $conn->prepare("
                    INSERT INTO transaction_splits (transaction_id, user_id, amount) 
                    VALUES (?, ?, ?)
                ");
                $stmt->execute([$transaction_id, $split_user_id, $amountPerPerson]);
                
                $splits[] = [
                    "user_id" => $split_user_id,
                    "amount" => $amountPerPerson
                ];
            }
        }
        
        $conn->commit();
        
        echo json_encode([
            "message" => "Transaction added successfully",
            "transaction_id" => $transaction_id,
            "amount_per_person" => $amountPerPerson,
            "splits" => $splits
        ]);
        
    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error adding transaction: " . $e->getMessage()]);
    }
}

// DELETE - Delete transaction (only by creator or group admin)
elseif ($method === 'DELETE' && isset($_GET['id'])) {
    $transaction_id = $_GET['id'];
    
    try {
        // Check if user created this transaction
        $stmt = $conn->prepare("SELECT user_id, group_id FROM transactions WHERE transaction_id = ?");
        $stmt->execute([$transaction_id]);
        $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$transaction) {
            http_response_code(404);
            echo json_encode(["message" => "Transaction not found"]);
            exit();
        }
        
        // Check if user is the creator or group creator
        $stmt = $conn->prepare("SELECT created_by FROM groups WHERE group_id = ?");
        $stmt->execute([$transaction['group_id']]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($transaction['user_id'] != $user_id && $group['created_by'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "You can only delete your own transactions"]);
            exit();
        }
        
        // Delete splits first, then transaction
        $conn->beginTransaction();
        
        $stmt = $conn->prepare("DELETE FROM transaction_splits WHERE transaction_id = ?");
        $stmt->execute([$transaction_id]);
        
        $stmt = $conn->prepare("DELETE FROM transactions WHERE transaction_id = ?");
        $stmt->execute([$transaction_id]);
        
        $conn->commit();
        
        echo json_encode(["message" => "Transaction deleted successfully"]);
        
    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Error deleting transaction: " . $e->getMessage()]);
    }
}
?>
