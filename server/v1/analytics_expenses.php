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
        // EXPENSE SOURCES
        // 1. Wallet Expenses
        $walletExpenses = [];
        try {
            $stmt = $conn->prepare("
                SELECT 
                    category,
                    SUM(amount) as total,
                    COUNT(*) as count,
                    AVG(amount) as average,
                    DATE_FORMAT(transaction_date, '%Y-%m') as month,
                    DATE_FORMAT(transaction_date, '%b %Y') as month_label
                FROM wallet_transactions
                WHERE user_id = ? AND type = 'expense'
                GROUP BY category, DATE_FORMAT(transaction_date, '%Y-%m'), DATE_FORMAT(transaction_date, '%b %Y')
                ORDER BY month DESC, total DESC
            ");
            $stmt->execute([$user_id]);
            $walletExpenses = $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {}

        // 2. Chat Debits (money paid)
        $stmt = $conn->prepare("
            SELECT 
                c.chat_name as source,
                t.amount,
                t.description,
                t.transaction_date,
                DATE_FORMAT(t.transaction_date, '%Y-%m') as month,
                DATE_FORMAT(t.transaction_date, '%b %Y') as month_label
            FROM transactions t
            JOIN chats c ON t.chat_id = c.chat_id
            WHERE c.creator_user_id = ? AND t.transaction_type = 'debit'
            ORDER BY t.transaction_date DESC
        ");
        $stmt->execute([$user_id]);
        $chatDebits = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 3. Group Expenses (what I paid)
        $stmt = $conn->prepare("
            SELECT 
                g.name as source,
                t.amount,
                t.description,
                t.transaction_date,
                DATE_FORMAT(t.transaction_date, '%Y-%m') as month,
                DATE_FORMAT(t.transaction_date, '%b %Y') as month_label
            FROM transactions t
            JOIN groups g ON t.group_id = g.group_id
            WHERE t.user_id = ? AND t.group_id IS NOT NULL
            ORDER BY t.transaction_date DESC
        ");
        $stmt->execute([$user_id]);
        $groupExpenses = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // MONTHLY EXPENSE BREAKDOWN
        $monthlyExpenses = [];
        $allExpenses = [];
        
        // Combine all expenses
        foreach ($walletExpenses as $exp) {
            $month = $exp['month'];
            if (!isset($allExpenses[$month])) {
                $allExpenses[$month] = ['month' => $month, 'month_label' => $exp['month_label'], 'total' => 0, 'count' => 0];
            }
            $allExpenses[$month]['total'] += $exp['total'];
            $allExpenses[$month]['count'] += $exp['count'];
        }
        
        foreach ($chatDebits as $exp) {
            $month = $exp['month'];
            if (!isset($allExpenses[$month])) {
                $allExpenses[$month] = ['month' => $month, 'month_label' => $exp['month_label'], 'total' => 0, 'count' => 0];
            }
            $allExpenses[$month]['total'] += $exp['amount'];
            $allExpenses[$month]['count']++;
        }
        
        foreach ($groupExpenses as $exp) {
            $month = $exp['month'];
            if (!isset($allExpenses[$month])) {
                $allExpenses[$month] = ['month' => $month, 'month_label' => $exp['month_label'], 'total' => 0, 'count' => 0];
            }
            $allExpenses[$month]['total'] += $exp['amount'];
            $allExpenses[$month]['count']++;
        }
        
        $monthlyExpenses = array_values($allExpenses);
        usort($monthlyExpenses, function($a, $b) {
            return strcmp($a['month'], $b['month']);
        });
        $monthlyExpenses = array_slice($monthlyExpenses, -12); // Last 12 months

        // CATEGORY BREAKDOWN
        $categoryBreakdown = [];
        foreach ($walletExpenses as $item) {
            if (!isset($categoryBreakdown[$item['category']])) {
                $categoryBreakdown[$item['category']] = [
                    'category' => $item['category'],
                    'total' => 0,
                    'count' => 0,
                    'average' => 0
                ];
            }
            $categoryBreakdown[$item['category']]['total'] += $item['total'];
            $categoryBreakdown[$item['category']]['count'] += $item['count'];
        }
        
        foreach ($categoryBreakdown as $cat => $data) {
            $categoryBreakdown[$cat]['average'] = $data['total'] / $data['count'];
        }
        
        $categoryBreakdown = array_values($categoryBreakdown);
        usort($categoryBreakdown, function($a, $b) {
            return $b['total'] - $a['total'];
        });

        // TOTAL CALCULATIONS
        $totalWalletExpenses = array_sum(array_column($walletExpenses, 'total'));
        $totalChatDebits = array_sum(array_column($chatDebits, 'amount'));
        $totalGroupExpenses = array_sum(array_column($groupExpenses, 'amount'));
        $totalExpenses = $totalWalletExpenses + $totalChatDebits + $totalGroupExpenses;

        // SPENDING HABITS
        $totalTransactions = count($walletExpenses) + count($chatDebits) + count($groupExpenses);
        $avgPerTransaction = $totalTransactions > 0 ? $totalExpenses / $totalTransactions : 0;
        // DAILY EXPENSE BREAKDOWN - Current Month with Details
        $dailyExpenses = [];
        
        // Get all expenses for current month with source labels
        $allTransactions = [];
        
        // Wallet expenses
        try {
            $stmt = $conn->prepare("
                SELECT 
                    DATE(transaction_date) as day,
                    DATE_FORMAT(transaction_date, '%d %b') as day_label,
                    amount,
                    category as description,
                    'Wallet' as source,
                    'wallet' as type
                FROM wallet_transactions
                WHERE user_id = ? AND type = 'expense' 
                    AND YEAR(transaction_date) = YEAR(CURDATE()) 
                    AND MONTH(transaction_date) = MONTH(CURDATE())
                ORDER BY transaction_date DESC
            ");
            $stmt->execute([$user_id]);
            $allTransactions = array_merge($allTransactions, $stmt->fetchAll(PDO::FETCH_ASSOC));
        } catch (Exception $e) {}
        
        // Chat debits
        $stmt = $conn->prepare("
            SELECT 
                DATE(t.transaction_date) as day,
                DATE_FORMAT(t.transaction_date, '%d %b') as day_label,
                t.amount,
                t.description,
                c.chat_name as source,
                'chat' as type
            FROM transactions t
            JOIN chats c ON t.chat_id = c.chat_id
            WHERE c.creator_user_id = ? AND t.transaction_type = 'debit'
                AND YEAR(t.transaction_date) = YEAR(CURDATE()) 
                AND MONTH(t.transaction_date) = MONTH(CURDATE())
            ORDER BY t.transaction_date DESC
        ");
        $stmt->execute([$user_id]);
        $allTransactions = array_merge($allTransactions, $stmt->fetchAll(PDO::FETCH_ASSOC));
        
        // Group expenses
        $stmt = $conn->prepare("
            SELECT 
                DATE(t.transaction_date) as day,
                DATE_FORMAT(t.transaction_date, '%d %b') as day_label,
                t.amount,
                t.description,
                g.name as source,
                'group' as type
            FROM transactions t
            JOIN groups g ON t.group_id = g.group_id
            WHERE t.user_id = ? AND t.group_id IS NOT NULL
                AND YEAR(t.transaction_date) = YEAR(CURDATE()) 
                AND MONTH(t.transaction_date) = MONTH(CURDATE())
            ORDER BY t.transaction_date DESC
        ");
        $stmt->execute([$user_id]);
        $allTransactions = array_merge($allTransactions, $stmt->fetchAll(PDO::FETCH_ASSOC));
        
        // Group by day and aggregate
        $dailyExpenses = [];
        foreach ($allTransactions as $txn) {
            $day = $txn['day'];
            if (!isset($dailyExpenses[$day])) {
                $dailyExpenses[$day] = [
                    'day' => $day,
                    'day_label' => $txn['day_label'],
                    'total' => 0,
                    'count' => 0,
                    'transactions' => []
                ];
            }
            $dailyExpenses[$day]['total'] += $txn['amount'];
            $dailyExpenses[$day]['count']++;
            $dailyExpenses[$day]['transactions'][] = [
                'amount' => $txn['amount'],
                'description' => $txn['description'],
                'source' => $txn['source'],
                'type' => $txn['type']
            ];
        }
        
        $dailyExpenses = array_values($dailyExpenses);
        usort($dailyExpenses, function($a, $b) {
            return strcmp($b['day'], $a['day']); // Descending order (newest first)
        });
        
        // Calculate daily average over all time
        $stmt = $conn->prepare("
            SELECT MIN(transaction_date) as first_date
            FROM (
                SELECT transaction_date FROM wallet_transactions WHERE user_id = ? AND type = 'expense'
                UNION ALL
                SELECT transaction_date FROM transactions t JOIN chats c ON t.chat_id = c.chat_id WHERE c.creator_user_id = ?
                UNION ALL
                SELECT transaction_date FROM transactions WHERE group_id IS NOT NULL AND user_id = ?
            ) as all_txns
        ");
        $stmt->execute([$user_id, $user_id, $user_id]);
        $firstDate = $stmt->fetch(PDO::FETCH_ASSOC)['first_date'];
        $daysSinceFirst = $firstDate ? max(1, (strtotime('now') - strtotime($firstDate)) / 86400) : 1;
        $avgPerDay = $totalExpenses / $daysSinceFirst;

        echo json_encode([
            "summary" => [
                "total_expenses" => $totalExpenses,
                "wallet_expenses" => $totalWalletExpenses,
                "chat_debits" => $totalChatDebits,
                "group_expenses" => $totalGroupExpenses,
                "transaction_count" => $totalTransactions,
                "avg_per_transaction" => $avgPerTransaction,
                "avg_per_day" => $avgPerDay
            ],
            "monthly_expenses" => $monthlyExpenses,
            "daily_expenses" => $dailyExpenses,
            "category_breakdown" => $categoryBreakdown,
            "wallet_expenses" => $walletExpenses,
            "chat_debits" => $chatDebits,
            "group_expenses" => $groupExpenses
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching expense analytics: " . $e->getMessage()]);
    }
}
?>
