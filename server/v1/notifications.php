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
        // Fetch unread notifications OR notifications read within the last 2 minutes
        $stmt = $conn->prepare("
            SELECT * FROM notifications 
            WHERE user_id = ? 
            AND (is_read = FALSE OR read_at > DATE_SUB(NOW(), INTERVAL 2 MINUTE))
            ORDER BY created_at DESC 
            LIMIT 50
        ");
        $stmt->execute([$user_id]);
        $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Count unread
        $stmtCount = $conn->prepare("SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = FALSE");
        $stmtCount->execute([$user_id]);
        $unreadCount = $stmtCount->fetch(PDO::FETCH_ASSOC)['count'];

        echo json_encode([
            "notifications" => $notifications,
            "unread_count" => $unreadCount
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching notifications: " . $e->getMessage()]);
    }
} elseif ($method === 'PUT') {
    // Mark as read
    $data = json_decode(file_get_contents("php://input"));
    $notif_id = $data->id ?? null;

    try {
        if ($notif_id) {
            // Only update if not already read (to preserve original read time)
            $stmt = $conn->prepare("UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE id = ? AND user_id = ? AND is_read = FALSE");
            $stmt->execute([$notif_id, $user_id]);
        } else {
            // Mark all as read
            $stmt = $conn->prepare("UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = ? AND is_read = FALSE");
            $stmt->execute([$user_id]);
        }
        echo json_encode(["message" => "Notifications updated"]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error updating notifications: " . $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    $notif_id = $_GET['id'] ?? null;

    try {
        if ($notif_id) {
            $stmt = $conn->prepare("DELETE FROM notifications WHERE id = ? AND user_id = ?");
            $stmt->execute([$notif_id, $user_id]);
        } else {
            // Delete ALL notifications for user
            $stmt = $conn->prepare("DELETE FROM notifications WHERE user_id = ?");
            $stmt->execute([$user_id]);
        }
        echo json_encode(["message" => "Notification(s) deleted"]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting notifications: " . $e->getMessage()]);
    }
}
?>
