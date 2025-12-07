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

if ($method === 'GET') {
    try {
        // PEOPLE WHO OWE ME (from chats)
        $stmt = $conn->prepare("
            SELECT 
                c.chat_name as person,
                c.phone_number,
                c.chat_id,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) as total_credits,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as total_debits,
                COUNT(t.transaction_id) as transaction_count,
                MAX(t.transaction_date) as last_transaction_date
            FROM chats c
            LEFT JOIN transactions t ON c.chat_id = t.chat_id
            WHERE c.creator_user_id = ?
            GROUP BY c.chat_id, c.chat_name, c.phone_number
            HAVING (COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0)) > 0
            ORDER BY (COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0)) DESC
        ");
        $stmt->execute([$user_id]);
        $peopleWhoOweMe = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        foreach ($peopleWhoOweMe as &$person) {
            $person['amount_owed'] = $person['total_credits'] - $person['total_debits'];
        }

        // PEOPLE I OWE (from chats)
        $stmt = $conn->prepare("
            SELECT 
                c.chat_name as person,
                c.phone_number,
                c.chat_id,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) as total_credits,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as total_debits,
                COUNT(t.transaction_id) as transaction_count,
                MAX(t.transaction_date) as last_transaction_date
            FROM chats c
            LEFT JOIN transactions t ON c.chat_id = t.chat_id
            WHERE c.creator_user_id = ?
            GROUP BY c.chat_id, c.chat_name, c.phone_number
            HAVING (COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0)) > 0
            ORDER BY (COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0)) DESC
        ");
        $stmt->execute([$user_id]);
        $peopleIOwe = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        foreach ($peopleIOwe as &$person) {
            $person['amount_owed'] = $person['total_debits'] - $person['total_credits'];
        }

        // GROUP DEBTS
        $stmt = $conn->prepare("
            SELECT 
                g.group_id,
                g.name as group_name,
                COALESCE(SUM(CASE WHEN t.user_id = ? THEN t.amount ELSE 0 END), 0) as i_paid,
                COALESCE(SUM(ts.amount), 0) as my_share
            FROM groups g
            JOIN group_members gm ON g.group_id = gm.group_id
            LEFT JOIN transactions t ON g.group_id = t.group_id
            LEFT JOIN transaction_splits ts ON t.transaction_id = ts.transaction_id AND ts.user_id = ?
            WHERE gm.user_id = ?
            GROUP BY g.group_id, g.name
        ");
        $stmt->execute([$user_id, $user_id, $user_id]);
        $groupDebts = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $groupsIOwe = [];
        $groupsOweMe = [];
        
        foreach ($groupDebts as $group) {
            $balance = $group['i_paid'] - $group['my_share'];
            if ($balance > 0) {
                $groupsOweMe[] = [
                    'group_id' => $group['group_id'],
                    'group_name' => $group['group_name'],
                    'amount_owed' => $balance
                ];
            } elseif ($balance < 0) {
                $groupsIOwe[] = [
                    'group_id' => $group['group_id'],
                    'group_name' => $group['group_name'],
                    'amount_owed' => abs($balance)
                ];
            }
        }

        // DEBT TRENDS (Current Month - Daily)
        $stmt = $conn->prepare("
            SELECT 
                DATE(t.transaction_date) as day,
                DATE_FORMAT(t.transaction_date, '%d %b') as day_label,
                SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END) as credits,
                SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END) as debits
            FROM transactions t
            JOIN chats c ON t.chat_id = c.chat_id
            WHERE c.creator_user_id = ? 
                AND YEAR(t.transaction_date) = YEAR(CURDATE()) 
                AND MONTH(t.transaction_date) = MONTH(CURDATE())
            GROUP BY DATE(t.transaction_date), DATE_FORMAT(t.transaction_date, '%d %b')
            ORDER BY day ASC
        ");
        $stmt->execute([$user_id]);
        $debtTrends = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        foreach ($debtTrends as &$trend) {
            $trend['net_change'] = $trend['credits'] - $trend['debits'];
        }

        // TOTALS
        $totalOwedToMe = array_sum(array_column($peopleWhoOweMe, 'amount_owed')) + array_sum(array_column($groupsOweMe, 'amount_owed'));
        $totalIOwe = array_sum(array_column($peopleIOwe, 'amount_owed')) + array_sum(array_column($groupsIOwe, 'amount_owed'));
        $netPosition = $totalOwedToMe - $totalIOwe;

        // TREND ANALYSIS
        $isIncreasing = false;
        $isDecreasing = false;
        if (count($debtTrends) >= 2) {
            $recent = end($debtTrends)['net_change'];
            $previous = prev($debtTrends)['net_change'];
            $isIncreasing = $recent > $previous;
            $isDecreasing = $recent < $previous;
        }

        echo json_encode([
            "summary" => [
                "total_owed_to_me" => $totalOwedToMe,
                "total_i_owe" => $totalIOwe,
                "net_position" => $netPosition,
                "people_count" => count($peopleWhoOweMe) + count($peopleIOwe),
                "is_increasing" => $isIncreasing,
                "is_decreasing" => $isDecreasing
            ],
            "people_who_owe_me" => $peopleWhoOweMe,
            "people_i_owe" => $peopleIOwe,
            "groups_owe_me" => $groupsOweMe,
            "groups_i_owe" => $groupsIOwe,
            "debt_trends" => $debtTrends
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching debt analytics: " . $e->getMessage()]);
    }
}
?>
