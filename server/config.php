<?php
declare(strict_types=1);

// CORS Headers - CRITICAL for frontend access
header("Access-Control-Allow-Origin: *");
// header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Handle Preflight OPTIONS Request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// ini_set('display_errors', '1');
// ini_set('display_startup_errors', '1');
// error_reporting(E_ALL);

date_default_timezone_set('Asia/Kolkata');

// Database Configuration
$DB_DSN  = 'mysql:host=127.0.0.1;dbname=u861850327_hisabkitab;charset=utf8mb4';
$DB_USER = 'u861850327_hisabkitam'; 
$DB_PASS = 'Bhkkbsdk@1';

$options = [
  PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
  PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
  $conn = new PDO($DB_DSN, $DB_USER, $DB_PASS, $options);
} catch (Throwable $e) {
  // Return JSON error so frontend can handle it gracefully
  http_response_code(500);
  echo json_encode(["error" => "Database connection error: " . $e->getMessage()]);
  exit();
}
?>
