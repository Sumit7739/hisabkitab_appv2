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
        // INCOME SOURCES
        // 1. Wallet Income
        $walletIncome = [];
        try {
            $stmt = $conn->prepare("
                SELECT 
                    category,
                    SUM(amount) as total,
                    COUNT(*) as count,
                    DATE_FORMAT(transaction_date, '%Y-%m') as month
                FROM wallet_transactions
                WHERE user_id = ? AND type = 'income'
                GROUP BY category, DATE_FORMAT(transaction_date, '%Y-%m')
                ORDER BY month DESC, total DESC
            ");
            $stmt->execute([$user_id]);
            $walletIncome = $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {}

        // 2. Chat Credits (money received)
        $stmt = $conn->prepare("
            SELECT 
                c.chat_name as source,
                t.amount,
                t.description,
                t.transaction_date,
                DATE_FORMAT(t.transaction_date, '%Y-%m') as month
            FROM transactions t
            JOIN chats c ON t.chat_id = c.chat_id
            WHERE c.creator_user_id = ? AND t.transaction_type = 'credit'
            ORDER BY t.transaction_date DESC
        ");
        $stmt->execute([$user_id]);
        $chatCredits = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 3. Group Settlements Received (settlements where I was paid)
        $stmt = $conn->prepare("
            SELECT 
                g.name as source,
                t.amount,
                t.description,
                t.transaction_date,
                DATE_FORMAT(t.transaction_date, '%Y-%m') as month
            FROM transactions t
            JOIN groups g ON t.group_id = g.group_id
            WHERE t.group_id IS NOT NULL AND t.user_id = ? AND t.description LIKE '%Settlement%'
            ORDER BY t.transaction_date DESC
        ");
        $stmt->execute([$user_id]);
        $groupSettlements = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // DAILY INCOME BREAKDOWN - Current Month Only
        $dailyIncome = [];
        
        // Get wallet income by day (current month)
        $walletByDay = [];
        try {
            $stmt = $conn->prepare("
                SELECT 
                    DATE(transaction_date) as day,
                    DATE_FORMAT(transaction_date, '%d %b') as day_label,
                    SUM(amount) as total
                FROM wallet_transactions
                WHERE user_id = ? AND type = 'income' 
                    AND YEAR(transaction_date) = YEAR(CURDATE()) 
                    AND MONTH(transaction_date) = MONTH(CURDATE())
                GROUP BY DATE(transaction_date), DATE_FORMAT(transaction_date, '%d %b')
            ");
            $stmt->execute([$user_id]);
            $walletByDay = $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {}
        
        // Get chat credits by day (current month)
        $stmt = $conn->prepare("
            SELECT 
                DATE(t.transaction_date) as day,
                DATE_FORMAT(t.transaction_date, '%d %b') as day_label,
                SUM(t.amount) as total
            FROM transactions t
            JOIN chats c ON t.chat_id = c.chat_id
            WHERE c.creator_user_id = ? AND t.transaction_type = 'credit'
                AND YEAR(t.transaction_date) = YEAR(CURDATE()) 
                AND MONTH(t.transaction_date) = MONTH(CURDATE())
            GROUP BY DATE(t.transaction_date), DATE_FORMAT(t.transaction_date, '%d %b')
        ");
        $stmt->execute([$user_id]);
        $chatByDay = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Combine all days
        $allDays = [];
        foreach ($walletByDay as $item) {
            if (!isset($allDays[$item['day']])) {
                $allDays[$item['day']] = ['day' => $item['day'], 'day_label' => $item['day_label'], 'total' => 0, 'count' => 0];
            }
            $allDays[$item['day']]['total'] += $item['total'];
            $allDays[$item['day']]['count']++;
        }
        
        foreach ($chatByDay as $item) {
            if (!isset($allDays[$item['day']])) {
                $allDays[$item['day']] = ['day' => $item['day'], 'day_label' => $item['day_label'], 'total' => 0, 'count' => 0];
            }
            $allDays[$item['day']]['total'] += $item['total'];
            $allDays[$item['day']]['count']++;
        }
        
        $dailyIncome = array_values($allDays);
        usort($dailyIncome, function($a, $b) {
            return strcmp($a['day'], $b['day']);
        });

        // CATEGORY BREAKDOWN
        $categoryBreakdown = [];
        foreach ($walletIncome as $item) {
            if (!isset($categoryBreakdown[$item['category']])) {
                $categoryBreakdown[$item['category']] = [
                    'category' => $item['category'],
                    'total' => 0,
                    'count' => 0
                ];
            }
            $categoryBreakdown[$item['category']]['total'] += $item['total'];
            $categoryBreakdown[$item['category']]['count'] += $item['count'];
        }
        $categoryBreakdown = array_values($categoryBreakdown);
        usort($categoryBreakdown, function($a, $b) {
            return $b['total'] - $a['total'];
        });

        // TOTAL CALCULATIONS
        $totalWalletIncome = array_sum(array_column($walletIncome, 'total'));
        $totalChatCredits = array_sum(array_column($chatCredits, 'amount'));
        $totalSettlements = array_sum(array_column($groupSettlements, 'amount'));
        $totalIncome = $totalWalletIncome + $totalChatCredits + $totalSettlements;

        // RECENT INCOME TRANSACTIONS
        $recentIncome = array_merge(
            array_map(function($item) {
                return [
                    'source' => 'Wallet',
                    'category' => $item['category'],
                    'amount' => $item['total'],
                    'date' => $item['month'] . '-01',
                    'type' => 'wallet'
                ];
            }, array_slice($walletIncome, 0, 10)),
            array_map(function($item) {
                return [
                    'source' => $item['source'],
                    'category' => $item['description'],
                    'amount' => $item['amount'],
                    'date' => $item['transaction_date'],
                    'type' => 'chat'
                ];
            }, array_slice($chatCredits, 0, 10))
        );
        
        usort($recentIncome, function($a, $b) {
            return strtotime($b['date']) - strtotime($a['date']);
        });
        $recentIncome = array_slice($recentIncome, 0, 20);

        echo json_encode([
            "summary" => [
                "total_income" => $totalIncome,
                "wallet_income" => $totalWalletIncome,
                "chat_credits" => $totalChatCredits,
                "settlements" => $totalSettlements,
                "transaction_count" => count($walletIncome) + count($chatCredits) + count($groupSettlements)
            ],
            "daily_income" => $dailyIncome,
            "category_breakdown" => $categoryBreakdown,
            "recent_transactions" => $recentIncome,
            "wallet_income" => $walletIncome,
            "chat_credits" => $chatCredits,
            "group_settlements" => $groupSettlements
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching income analytics: " . $e->getMessage()]);
    }
}
?>
