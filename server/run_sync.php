<?php
// Run this script via Cron (e.g., every 5-10 minutes)
// php run_sync.php

include_once 'config.php';

// Configuration
// If this script is on Primary, put Fallback URL here.
// If on Fallback, put Primary URL here.
$REMOTE_URL = 'https://sumit11.serv00.net/hisabkitab/server/sync_api.php'; 
// $REMOTE_URL = 'https://prospine.in/hisabkitab/server/sync_api.php';

$SYNC_SECRET = 'HisabKitabSyncSecretKey2025';
$LAST_SYNC_FILE = 'last_sync.txt';

$tables = ['users', 'chats', 'connections', 'transactions', 'clients'];

// 1. Get Last Sync Time
$last_sync = '1970-01-01 00:00:00';
if (file_exists($LAST_SYNC_FILE)) {
    $last_sync = file_get_contents($LAST_SYNC_FILE);
}

$current_sync_start = date('Y-m-d H:i:s');

echo "Starting Sync at $current_sync_start (Last Sync: $last_sync)\n";

function call_api($url, $method, $data = null) {
    global $SYNC_SECRET;
    $curl = curl_init();
    
    $headers = [
        "Content-Type: application/json",
        "X-Sync-Secret: $SYNC_SECRET"
    ];

    $options = [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => 30
    ];

    if ($method === 'POST') {
        $options[CURLOPT_POST] = true;
        $options[CURLOPT_POSTFIELDS] = json_encode($data);
    }

    curl_setopt_array($curl, $options);
    $response = curl_exec($curl);
    $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $error = curl_error($curl);
    curl_close($curl);

    if ($error) {
        throw new Exception("CURL Error: $error");
    }
    if ($httpCode >= 400) {
        throw new Exception("API Error ($httpCode): $response");
    }

    return json_decode($response, true);
}

foreach ($tables as $table) {
    echo "Syncing table: $table...\n";
    
    // --- STEP 1: PULL (Remote -> Local) ---
    try {
        echo "  Pulling updates from remote...\n";
        $response = call_api("$REMOTE_URL?action=pull&table=$table&last_sync=" . urlencode($last_sync), 'GET');
        
        if (!empty($response['data'])) {
            $rows = $response['data'];
            echo "    Received " . count($rows) . " rows. Updating local DB...\n";
            
            // Upsert into Local DB
            $conn->beginTransaction();
            foreach ($rows as $row) {
                $keys = array_keys($row);
                $fields = implode("`, `", $keys);
                $placeholders = implode(", ", array_fill(0, count($keys), "?"));
                
                $update_clause = [];
                foreach ($keys as $key) {
                    $update_clause[] = "`$key` = VALUES(`$key`)";
                }
                $update_sql = implode(", ", $update_clause);
                
                $sql = "INSERT INTO `$table` (`$fields`) VALUES ($placeholders) ON DUPLICATE KEY UPDATE $update_sql";
                $stmt = $conn->prepare($sql);
                $stmt->execute(array_values($row));
            }
            $conn->commit();
            echo "    Local update complete.\n";
        } else {
            echo "    No updates from remote.\n";
        }
    } catch (Exception $e) {
        if ($conn->inTransaction()) $conn->rollBack();
        echo "    ERROR Pulling: " . $e->getMessage() . "\n";
    }

    // --- STEP 2: PUSH (Local -> Remote) ---
    try {
        echo "  Pushing local updates to remote...\n";
        
        // Determine timestamp column
        $time_col = 'created_at';
        if ($table === 'transactions') $time_col = 'transaction_date';
        
        // Check if column exists
        // Fix: Use query() instead of prepare() for SHOW COLUMNS
        $stmt = $conn->query("SHOW COLUMNS FROM `$table` LIKE '$time_col'");
        if ($stmt->rowCount() > 0) {
             $query = "SELECT * FROM `$table` WHERE `$time_col` > :last_sync";
             $stmt = $conn->prepare($query);
             $stmt->execute([':last_sync' => $last_sync]);
             $local_rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
             
             if (!empty($local_rows)) {
                 echo "    Sending " . count($local_rows) . " rows to remote...\n";
                 $push_response = call_api("$REMOTE_URL?action=push&table=$table", 'POST', $local_rows);
                 echo "    Remote response: " . json_encode($push_response) . "\n";
                 echo "    Push complete.\n";
             } else {
                 echo "    No local updates to push.\n";
             }
        } else {
            echo "    Skipping push (no timestamp column '$time_col').\n";
        }

    } catch (Exception $e) {
        echo "    ERROR Pushing: " . $e->getMessage() . "\n";
    }
}

// Update Last Sync Time
file_put_contents($LAST_SYNC_FILE, $current_sync_start);
echo "Sync completed.\n";
?>
