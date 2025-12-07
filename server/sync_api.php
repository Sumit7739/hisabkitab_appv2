include_once 'config.php';
header("Content-Type: application/json; charset=UTF-8");

// Security: Simple Secret Key
$SYNC_SECRET = 'HisabKitabSyncSecretKey2025';

$authHeader = '';
if (isset($_SERVER['HTTP_X_SYNC_SECRET'])) {
    $authHeader = $_SERVER['HTTP_X_SYNC_SECRET'];
} elseif (function_exists('apache_request_headers')) {
    $headers = apache_request_headers();
    if (isset($headers['X-Sync-Secret'])) {
        $authHeader = $headers['X-Sync-Secret'];
    }
}

if ($authHeader !== $SYNC_SECRET) {
    http_response_code(403);
    echo json_encode(["message" => "Forbidden"]);
    exit();
}

$action = $_GET['action'] ?? '';
$table = $_GET['table'] ?? '';

// Allowed tables
$allowed_tables = ['users', 'chats', 'connections', 'transactions', 'clients'];

if (!in_array($table, $allowed_tables)) {
    http_response_code(400);
    echo json_encode(["message" => "Invalid table"]);
    exit();
}

if ($action === 'pull') {
    // Fetch data modified after last_sync timestamp
    $last_sync = $_GET['last_sync'] ?? '1970-01-01 00:00:00';
    
    // Determine the timestamp column (usually created_at or updated_at if available)
    // For simplicity, we'll use created_at or transaction_date. 
    // Ideally, every table should have an updated_at column.
    // If not, we might miss updates. We'll assume 'created_at' for now or specific columns.
    
    $time_col = 'created_at';
    if ($table === 'transactions') $time_col = 'transaction_date'; // or created_at if it exists
    // Note: If you have an updated_at column, use that!
    
    try {
        // Check if column exists to avoid errors
        // Fix: Use query() instead of prepare() for SHOW COLUMNS to avoid placeholder issues
        $stmt = $conn->query("SHOW COLUMNS FROM `$table` LIKE '$time_col'");
        if ($stmt->rowCount() == 0) {
             $time_col = 'id'; // Fallback
        }

        $query = "SELECT * FROM `$table` WHERE `$time_col` > :last_sync";
        $stmt = $conn->prepare($query);
        $stmt->execute([':last_sync' => $last_sync]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode(["data" => $rows]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => $e->getMessage()]);
    }

} elseif ($action === 'push') {
    // Receive data and upsert
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!is_array($data)) {
        echo json_encode(["message" => "No data"]);
        exit();
    }

    $count = 0;
    try {
        $conn->beginTransaction();
        
        foreach ($data as $row) {
            // Construct UPSERT (INSERT ON DUPLICATE KEY UPDATE) query
            $keys = array_keys($row);
            $fields = implode("`, `", $keys);
            $placeholders = implode(", ", array_fill(0, count($keys), "?"));
            
            $update_clause = [];
            foreach ($keys as $key) {
                // Skip primary key from update if it's auto-increment, but usually we want to keep IDs synced
                $update_clause[] = "`$key` = VALUES(`$key`)";
            }
            $update_sql = implode(", ", $update_clause);
            
            $sql = "INSERT INTO `$table` (`$fields`) VALUES ($placeholders) ON DUPLICATE KEY UPDATE $update_sql";
            
            $stmt = $conn->prepare($sql);
            $stmt->execute(array_values($row));
            $count++;
        }
        
        $conn->commit();
        echo json_encode(["message" => "Synced $count rows"]);
    } catch (Exception $e) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => $e->getMessage()]);
    }
}
?>
