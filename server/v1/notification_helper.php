<?php
function sendNotification($conn, $user_id, $type, $title, $message, $related_id = null) {
    try {
        $stmt = $conn->prepare("INSERT INTO notifications (user_id, type, title, message, related_id) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$user_id, $type, $title, $message, $related_id]);
        return true;
    } catch (Exception $e) {
        // Log error but don't fail the request
        error_log("Failed to send notification: " . $e->getMessage());
        return false;
    }
}
?>
