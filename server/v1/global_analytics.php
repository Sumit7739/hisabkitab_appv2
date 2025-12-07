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
        // 1. WALLET ANALYTICS (Optional - table may not exist)
        $wallet = ['total_income' => 0, 'total_expenses' => 0, 'total_wallet_transactions' => 0, 'balance' => 0];
        $wallet_categories = [];
        
        try {
            // Get wallet balance including initial balance
            $balanceStmt = $conn->prepare("
                SELECT initial_balance 
                FROM wallet_balance 
                WHERE user_id = ?
            ");
            $balanceStmt->execute([$user_id]);
            $balanceRow = $balanceStmt->fetch(PDO::FETCH_ASSOC);
            $initial_balance = floatval($balanceRow['initial_balance'] ?? 0);

            $walletStmt = $conn->prepare("
                SELECT 
                    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
                    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
                    COUNT(*) as total_wallet_transactions
                FROM wallet_transactions
                WHERE user_id = ?
            ");
            $walletStmt->execute([$user_id]);
            $wallet = $walletStmt->fetch(PDO::FETCH_ASSOC);
            $wallet['balance'] = $initial_balance + $wallet['total_income'] - $wallet['total_expenses'];
            $wallet['initial_balance'] = $initial_balance;

            // Wallet by category
            $walletCategoryStmt = $conn->prepare("
                SELECT category, SUM(amount) as total
                FROM wallet_transactions
                WHERE user_id = ? AND type = 'expense'
                GROUP BY category
                ORDER BY total DESC
                LIMIT 10
            ");
            $walletCategoryStmt->execute([$user_id]);
            $wallet_categories = $walletCategoryStmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            // Wallet tables don't exist yet - use defaults
        }

        // 2. CHATS ANALYTICS
        $chatsStmt = $conn->prepare("
            SELECT 
                COUNT(DISTINCT c.chat_id) as total_chats,
                COUNT(DISTINCT t.transaction_id) as total_chat_transactions,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) as total_credits,
                COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as total_debits
            FROM chats c
            LEFT JOIN transactions t ON c.chat_id = t.chat_id
            WHERE c.creator_user_id = ?
        ");
        $chatsStmt->execute([$user_id]);
        $chats = $chatsStmt->fetch(PDO::FETCH_ASSOC);
        $chats['net_balance'] = $chats['total_credits'] - $chats['total_debits'];

        // 3. GROUPS ANALYTICS
        $groupsStmt = $conn->prepare("
            SELECT 
                COUNT(DISTINCT g.group_id) as total_groups,
                COUNT(DISTINCT gm2.user_id) as total_group_members
            FROM group_members gm
            LEFT JOIN groups g ON gm.group_id = g.group_id
            LEFT JOIN group_members gm2 ON g.group_id = gm2.group_id
            WHERE gm.user_id = ?
        ");
        $groupsStmt->execute([$user_id]);
        $groups = $groupsStmt->fetch(PDO::FETCH_ASSOC);

        // Group transactions
        $groupTxnStmt = $conn->prepare("
            SELECT 
                COUNT(DISTINCT t.transaction_id) as total_transactions,
                COALESCE(SUM(t.amount), 0) as total_spent
            FROM transactions t
            JOIN group_members gm ON t.group_id = gm.group_id
            WHERE gm.user_id = ?
        ");
        $groupTxnStmt->execute([$user_id]);
        $groupTxns = $groupTxnStmt->fetch(PDO::FETCH_ASSOC);
        $groups['total_transactions'] = $groupTxns['total_transactions'];
        $groups['total_spent'] = $groupTxns['total_spent'];

        // 4. MONTHLY TRENDS (Last 6 months) - Optional
        $monthly_trends = [];
        try {
            $monthlyStmt = $conn->prepare("
                SELECT 
                    DATE_FORMAT(transaction_date, '%Y-%m') as month,
                    SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
                    SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
                FROM wallet_transactions
                WHERE user_id = ? AND transaction_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
                GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
                ORDER BY month DESC
                LIMIT 6
            ");
            $monthlyStmt->execute([$user_id]);
            $monthly_trends = $monthlyStmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            // Wallet table doesn't exist
        }

        // 5. RECENT ACTIVITY (All sources combined)
        $recentStmt = $conn->prepare("
            (SELECT 'chat' as source, c.chat_name as title, t.amount, t.transaction_type as sub_type, t.transaction_date as date
             FROM transactions t
             JOIN chats c ON t.chat_id = c.chat_id
             WHERE c.creator_user_id = ?)
            UNION ALL
            (SELECT 'group' as source, g.name as title, t.amount, 'expense' as sub_type, t.transaction_date as date
             FROM transactions t
             JOIN groups g ON t.group_id = g.group_id
             JOIN group_members gm ON g.group_id = gm.group_id
             WHERE gm.user_id = ?)
            ORDER BY date DESC
            LIMIT 20
        ");
        $recentStmt->execute([$user_id, $user_id]);
        $recent_activity = $recentStmt->fetchAll(PDO::FETCH_ASSOC);

        // 6. BUDGETS STATUS - Optional
        $budgets = ['total_budgets' => 0, 'active_budgets' => 0, 'total_budget_amount' => 0, 'total_spent' => 0];
        try {
            $budgetsStmt = $conn->prepare("
                SELECT 
                    COUNT(*) as total_budgets,
                    SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_budgets,
                    SUM(amount) as total_budget_amount,
                    SUM(spent) as total_spent
                FROM wallet_budgets
                WHERE user_id = ?
            ");
            $budgetsStmt->execute([$user_id]);
            $budgets = $budgetsStmt->fetch(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            // Budget table doesn't exist
        }

        // 7. TOP SPENDING CATEGORIES (Across all sources) - Optional
        $top_categories = [];
        try {
            $topCategoriesStmt = $conn->prepare("
                SELECT category, SUM(amount) as total
                FROM wallet_transactions
                WHERE user_id = ? AND type = 'expense'
                GROUP BY category
                ORDER BY total DESC
                LIMIT 5
            ");
            $topCategoriesStmt->execute([$user_id]);
            $top_categories = $topCategoriesStmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            // Wallet table doesn't exist
        }

        // 8. OVERALL SUMMARY
        $total_income = $wallet['total_income'] + $chats['total_credits'];
        $total_expenses = $wallet['total_expenses'] + $chats['total_debits'] + $groups['total_spent'];
        $net_worth = $total_income - $total_expenses;

        // DEBT CALCULATIONS
        // People who owe me
        $stmt = $conn->prepare("
            SELECT COALESCE(SUM(balance), 0) as total_owed_to_me
            FROM (
                SELECT 
                    c.chat_id,
                    COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) - 
                    COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as balance
                FROM chats c
                LEFT JOIN transactions t ON c.chat_id = t.chat_id
                WHERE c.creator_user_id = ?
                GROUP BY c.chat_id
                HAVING balance > 0
            ) as positive_balances
        ");
        $stmt->execute([$user_id]);
        $total_owed_to_me = $stmt->fetchColumn() ?: 0;

        // People I owe
        $stmt = $conn->prepare("
            SELECT COALESCE(SUM(ABS(balance)), 0) as total_i_owe
            FROM (
                SELECT 
                    c.chat_id,
                    COALESCE(SUM(CASE WHEN t.transaction_type = 'credit' THEN t.amount ELSE 0 END), 0) - 
                    COALESCE(SUM(CASE WHEN t.transaction_type = 'debit' THEN t.amount ELSE 0 END), 0) as balance
                FROM chats c
                LEFT JOIN transactions t ON c.chat_id = t.chat_id
                WHERE c.creator_user_id = ?
                GROUP BY c.chat_id
                HAVING balance < 0
            ) as negative_balances
        ");
        $stmt->execute([$user_id]);
        $total_i_owe = $stmt->fetchColumn() ?: 0;

        echo json_encode([
            "wallet" => $wallet,
            "wallet_categories" => $wallet_categories,
            "chats" => $chats,
            "groups" => $groups,
            "budgets" => $budgets,
            "monthly_trends" => array_reverse($monthly_trends),
            "recent_activity" => $recent_activity,
            "top_categories" => $top_categories,
            "summary" => [
                "total_income" => $total_income,
                "total_expenses" => $total_expenses,
                "net_worth" => $net_worth,
                "total_transactions" => $wallet['total_wallet_transactions'] + $chats['total_chat_transactions'] + $groups['total_transactions'],
                "total_owed_to_me" => $total_owed_to_me,
                "total_i_owe" => $total_i_owe
            ]
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching analytics: " . $e->getMessage()]);
    }
}
?>
