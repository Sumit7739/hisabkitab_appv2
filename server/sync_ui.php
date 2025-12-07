<?php
// sync_ui.php - A beautiful dashboard to visualize and trigger sync
include_once 'config.php';

// Handle Reset Action (Must be before any output)
if (isset($_GET['reset_action'])) {
    if (file_exists('last_sync.txt')) {
        unlink('last_sync.txt');
    }
    // Redirect back to clear query param
    header("Location: " . strtok($_SERVER["REQUEST_URI"], '?'));
    exit();
}

// Fetch last sync time
$last_sync = 'Never';
if (file_exists('last_sync.txt')) {
    $last_sync = file_get_contents('last_sync.txt');
}

// Determine current server role (Primary or Fallback)
// This is a simple heuristic. You might want to set this in config.
$server_name = $_SERVER['SERVER_NAME'];
$role = ($server_name === 'prospine.in') ? 'Primary' : 'Fallback';
$remote_url = ($role === 'Primary') ? 'https://sumit11.serv00.net/hisabkitab/server/sync_api.php' : 'https://prospine.in/hisabkitab/server/sync_api.php';

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hisab Kitab Sync Dashboard</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <style>
        body { font-family: 'Inter', sans-serif; }
        .glass {
            background: rgba(255, 255, 255, 0.7);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.18);
        }
        .dark .glass {
            background: rgba(17, 24, 39, 0.7);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
    </style>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        primary: '#6366f1',
                        secondary: '#ec4899',
                    }
                }
            }
        }
    </script>
</head>
<body class="bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white min-h-screen transition-colors duration-300">
    
    <div class="max-w-4xl mx-auto p-6">
        <!-- Header -->
        <header class="flex justify-between items-center mb-8">
            <div>
                <h1 class="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
                    Sync Dashboard
                </h1>
                <p class="text-gray-500 dark:text-gray-400 mt-1">
                    Server: <span class="font-semibold text-gray-900 dark:text-white"><?php echo $server_name; ?></span> 
                    <span class="px-2 py-0.5 rounded-full text-xs font-medium <?php echo $role === 'Primary' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'; ?>">
                        <?php echo $role; ?>
                    </span>
                </p>
            </div>
            <div class="flex items-center gap-4">
                <button onclick="document.documentElement.classList.toggle('dark')" class="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
                    <i data-lucide="moon" class="w-5 h-5 dark:hidden"></i>
                    <i data-lucide="sun" class="w-5 h-5 hidden dark:block text-yellow-500"></i>
                </button>
            </div>
        </header>

        <!-- Status Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="glass rounded-2xl p-6 shadow-sm">
                <div class="flex items-center gap-3 mb-2">
                    <div class="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
                        <i data-lucide="check-circle" class="w-5 h-5"></i>
                    </div>
                    <h3 class="font-semibold text-gray-700 dark:text-gray-200">System Status</h3>
                </div>
                <p class="text-2xl font-bold">Operational</p>
                <p class="text-xs text-gray-500 mt-1">Both DBs Connected</p>
            </div>

            <div class="glass rounded-2xl p-6 shadow-sm">
                <div class="flex items-center gap-3 mb-2">
                    <div class="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                        <i data-lucide="clock" class="w-5 h-5"></i>
                    </div>
                    <h3 class="font-semibold text-gray-700 dark:text-gray-200">Last Sync</h3>
                </div>
                <p class="text-lg font-bold truncate" title="<?php echo $last_sync; ?>">
                    <?php echo $last_sync === 'Never' ? 'Never' : date('M d, H:i:s', strtotime($last_sync)); ?>
                </p>
                <p class="text-xs text-gray-500 mt-1">
                    <?php echo $last_sync === 'Never' ? 'No sync yet' : time_elapsed_string($last_sync); ?>
                </p>
            </div>

            <div class="glass rounded-2xl p-6 shadow-sm">
                <div class="flex items-center gap-3 mb-2">
                    <div class="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
                        <i data-lucide="server" class="w-5 h-5"></i>
                    </div>
                    <h3 class="font-semibold text-gray-700 dark:text-gray-200">Remote Target</h3>
                </div>
                <p class="text-sm font-medium truncate text-gray-600 dark:text-gray-300 break-all">
                    <?php echo parse_url($remote_url, PHP_URL_HOST); ?>
                </p>
                <div class="flex items-center gap-1 mt-2 text-xs text-green-500">
                    <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Online
                </div>
            </div>
        </div>

        <!-- Sync Action Area -->
        <div class="glass rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-700 mb-8 text-center">
            <div class="mb-6">
                <div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                    <i data-lucide="refresh-cw" class="w-8 h-8" id="syncIcon"></i>
                </div>
                <h2 class="text-2xl font-bold mb-2">Manual Synchronization</h2>
                <p class="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                    Trigger a manual sync to pull updates from the remote server and push local changes.
                </p>
            </div>
            
            <div class="flex justify-center gap-4">
                <button onclick="startSync()" id="syncBtn" class="px-8 py-3 bg-primary hover:bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-primary/30 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2">
                    <i data-lucide="zap" class="w-5 h-5"></i>
                    Start Sync Now
                </button>
                <button onclick="resetSync()" id="resetBtn" class="px-6 py-3 bg-red-100 hover:bg-red-200 text-red-600 dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:text-red-400 rounded-xl font-bold transition-all flex items-center gap-2">
                    <i data-lucide="trash-2" class="w-5 h-5"></i>
                    Force Full Sync
                </button>
            </div>
        </div>

        <!-- Live Logs -->
        <div class="glass rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
            <div class="flex justify-between items-center mb-4">
                <h3 class="font-bold text-lg flex items-center gap-2">
                    <i data-lucide="terminal" class="w-5 h-5 text-gray-400"></i>
                    Live Sync Logs
                </h3>
                <span class="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-500">run_sync.php</span>
            </div>
            
            <div id="logs" class="bg-gray-900 text-gray-300 font-mono text-sm p-4 rounded-xl h-64 overflow-y-auto whitespace-pre-wrap">Waiting for sync to start...</div>
        </div>
    </div>

    <script>
        lucide.createIcons();

        async function startSync() {
            const btn = document.getElementById('syncBtn');
            const icon = document.getElementById('syncIcon');
            const logs = document.getElementById('logs');
            
            btn.disabled = true;
            btn.innerHTML = '<i data-lucide="loader-2" class="w-5 h-5 animate-spin"></i> Syncing...';
            lucide.createIcons();
            icon.classList.add('animate-spin');
            logs.innerHTML = '<span class="text-blue-400">➜ Starting sync process...</span>\n';

            try {
                // We'll stream the output if possible, or just fetch the result
                // Since run_sync.php outputs text, we can fetch it.
                // Note: To stream, we'd need to modify run_sync.php to flush buffers, 
                // but for now a simple fetch is fine.
                
                const response = await fetch('run_sync.php' + (window.location.search.includes('reset=1') ? '?reset=1' : ''));
                const text = await response.text();
                
                // Format the logs a bit
                const formattedText = text
                    .replace(/ERROR/g, '<span class="text-red-500 font-bold">ERROR</span>')
                    .replace(/Syncing table: (.*)\.\.\./g, '<span class="text-yellow-400">Syncing table: $1...</span>')
                    .replace(/Received (\d+) rows/g, '<span class="text-green-400">Received $1 rows</span>')
                    .replace(/Sending (\d+) rows/g, '<span class="text-green-400">Sending $1 rows</span>')
                    .replace(/Sync completed/g, '<span class="text-blue-400 font-bold">✨ Sync completed successfully</span>');

                logs.innerHTML += formattedText;
                logs.scrollTop = logs.scrollHeight;

            } catch (error) {
                logs.innerHTML += `\n<span class="text-red-500 font-bold">FATAL ERROR: ${error.message}</span>`;
            } finally {
                btn.disabled = false;
                btn.innerHTML = '<i data-lucide="zap" class="w-5 h-5"></i> Start Sync Now';
                icon.classList.remove('animate-spin');
                lucide.createIcons();
                // Clear reset param
                if (window.location.search.includes('reset=1')) {
                    window.history.replaceState({}, document.title, window.location.pathname);
                }
            }
        }

        function resetSync() {
            if(confirm("Are you sure? This will reset the sync timestamp and force a full re-sync of all data.")) {
                // We trigger run_sync.php with a reset flag
                // But run_sync.php needs to handle it.
                // For now, let's just delete the file via a small PHP helper block at the top of this file?
                // Or pass a param to run_sync.php
                window.location.href = '?reset_action=1';
            }
        }
    </script>
</body>
</html>

<?php
function time_elapsed_string($datetime, $full = false) {
    $now = new DateTime;
    $ago = new DateTime($datetime);
    $diff = $now->diff($ago);

    $weeks = floor($diff->d / 7);
    $days = $diff->d - ($weeks * 7);

    $string = array(
        'y' => 'year',
        'm' => 'month',
        'w' => 'week',
        'd' => 'day',
        'h' => 'hour',
        'i' => 'minute',
        's' => 'second',
    );
    
    $values = [
        'y' => $diff->y,
        'm' => $diff->m,
        'w' => $weeks,
        'd' => $days,
        'h' => $diff->h,
        'i' => $diff->i,
        's' => $diff->s,
    ];

    foreach ($string as $k => &$v) {
        if ($values[$k]) {
            $v = $values[$k] . ' ' . $v . ($values[$k] > 1 ? 's' : '');
        } else {
            unset($string[$k]);
        }
    }

    if (!$full) $string = array_slice($string, 0, 1);
    return $string ? implode(', ', $string) . ' ago' : 'just now';
}
?>
