<?php
include_once '../config.php';
header("Content-Type: text/plain");

$sql = "
ALTER TABLE users ADD COLUMN is_guest TINYINT(1) DEFAULT 0;
ALTER TABLE users ADD COLUMN created_by INT NULL;
";

try {
    $conn->exec($sql);
    echo "Migration successful!";
} catch (PDOException $e) {
    echo "Migration failed: " . $e->getMessage();
}
?>
