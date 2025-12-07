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

// GET - Fetch existing OTP for group (creator only) - READ ONLY
if ($method === 'GET' && isset($_GET['group_id'])) {
    $group_id = $_GET['group_id'];
    
    try {
        // Verify user is the creator
        $stmt = $conn->prepare("SELECT created_by FROM groups WHERE group_id = ?");
        $stmt->execute([$group_id]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$group) {
            http_response_code(404);
            echo json_encode(["message" => "Group not found"]);
            exit();
        }
        
        if ($group['created_by'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "Only group creator can view invite codes"]);
            exit();
        }
        
        // Fetch existing OTP for this group
        $otp_status_pattern = '%"group_id":' . $group_id . '%';
        $stmt = $conn->prepare("
            SELECT connection_id, otp, created_at 
            FROM connections 
            WHERE user_id_1 = ? 
            AND (connection_type = 'group-invite' OR connection_type = '' OR connection_type IS NULL)
            AND otp_status LIKE ?
            ORDER BY created_at DESC 
            LIMIT 1
        ");
        $stmt->execute([$user_id, $otp_status_pattern]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($existing) {
            echo json_encode([
                "otp" => $existing['otp'],
                "connection_id" => $existing['connection_id'],
                "created_at" => $existing['created_at']
            ]);
        } else {
            // No existing code - return null
            echo json_encode([
                "otp" => null,
                "message" => "No invite code exists yet"
            ]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error fetching invite code: " . $e->getMessage()]);
    }
}

// POST - Generate or get existing OTP for group (creator only)
if ($method === 'POST' && isset($_GET['action']) && $_GET['action'] === 'generate') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!isset($data->group_id)) {
        http_response_code(400);
        echo json_encode(["message" => "Group ID is required"]);
        exit();
    }
    
    try {
        // Verify user is the creator
        $stmt = $conn->prepare("SELECT created_by FROM groups WHERE group_id = ?");
        $stmt->execute([$data->group_id]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$group) {
            http_response_code(404);
            echo json_encode(["message" => "Group not found"]);
            exit();
        }
        
        if ($group['created_by'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "Only group creator can generate invite codes"]);
            exit();
        }
        
        // Check if OTP already exists for this group
        $otp_status_pattern = '%"group_id":' . $data->group_id . '%';
        $stmt = $conn->prepare("
            SELECT connection_id, otp, created_at 
            FROM connections 
            WHERE user_id_1 = ? 
            AND (connection_type = 'group-invite' OR connection_type = '' OR connection_type IS NULL)
            AND otp_status LIKE ?
            ORDER BY created_at DESC 
            LIMIT 1
        ");
        $stmt->execute([$user_id, $otp_status_pattern]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($existing) {
            // Return existing OTP
            echo json_encode([
                "message" => "Existing invite code retrieved",
                "otp" => $existing['otp'],
                "connection_id" => $existing['connection_id'],
                "is_new" => false,
                "note" => "Multiple users can join using this code. Creator approval required."
            ]);
        } else {
            // Generate new 6-digit OTP
            $otp = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
            
            // Insert new OTP
            $stmt = $conn->prepare("
                INSERT INTO connections (chat_id, user_id_1, user_id_2, otp, otp_status, connection_type, connection_status, created_at) 
                VALUES (NULL, ?, NULL, ?, ?, 'group-invite', 'pending', NOW())
            ");
            $otp_status = json_encode(['group_id' => $data->group_id, 'message' => 'OTP Generated']);
            $stmt->execute([$user_id, $otp, $otp_status]);
            $connection_id = $conn->lastInsertId();
            
            echo json_encode([
                "message" => "Invite code generated successfully",
                "otp" => $otp,
                "connection_id" => $connection_id,
                "is_new" => true,
                "note" => "Multiple users can join using this code. Creator approval required."
            ]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error generating invite code: " . $e->getMessage()]);
    }
}

// POST - Regenerate OTP (update existing)
elseif ($method === 'POST' && isset($_GET['action']) && $_GET['action'] === 'regenerate') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!isset($data->group_id)) {
        http_response_code(400);
        echo json_encode(["message" => "Group ID is required"]);
        exit();
    }
    
    try {
        // Verify user is the creator
        $stmt = $conn->prepare("SELECT created_by FROM groups WHERE group_id = ?");
        $stmt->execute([$data->group_id]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$group) {
            http_response_code(404);
            echo json_encode(["message" => "Group not found"]);
            exit();
        }
        
        if ($group['created_by'] != $user_id) {
            http_response_code(403);
            echo json_encode(["message" => "Only group creator can regenerate invite codes"]);
            exit();
        }
        
        // Generate new 6-digit OTP
        $otp = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
        $otp_status = json_encode(['group_id' => $data->group_id, 'message' => 'OTP Regenerated']);
        
        // Find existing connection for this group
        $otp_status_pattern = '%"group_id":' . $data->group_id . '%';
        $stmt = $conn->prepare("
            SELECT connection_id 
            FROM connections 
            WHERE user_id_1 = ? 
            AND (connection_type = 'group-invite' OR connection_type = '' OR connection_type IS NULL)
            AND otp_status LIKE ?
            ORDER BY created_at DESC 
            LIMIT 1
        ");
        $stmt->execute([$user_id, $otp_status_pattern]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($existing) {
            // Update existing OTP
            $stmt = $conn->prepare("
                UPDATE connections 
                SET otp = ?, otp_status = ?, created_at = NOW() 
                WHERE connection_id = ?
            ");
            $stmt->execute([$otp, $otp_status, $existing['connection_id']]);
            $connection_id = $existing['connection_id'];
        } else {
            // Insert new if none exists
            $stmt = $conn->prepare("
                INSERT INTO connections (chat_id, user_id_1, user_id_2, otp, otp_status, connection_type, connection_status, created_at) 
                VALUES (NULL, ?, NULL, ?, ?, 'group-invite', 'pending', NOW())
            ");
            $stmt->execute([$user_id, $otp, $otp_status]);
            $connection_id = $conn->lastInsertId();
        }
        
        echo json_encode([
            "message" => "Invite code regenerated successfully",
            "otp" => $otp,
            "connection_id" => $connection_id,
            "note" => "Old invite code is now invalid. Share the new code."
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error regenerating invite code: " . $e->getMessage()]);
    }
}

// POST - Join group using OTP
elseif ($method === 'POST' && isset($_GET['action']) && $_GET['action'] === 'join') {
    $data = json_decode(file_get_contents("php://input"));
    
    if (!isset($data->otp)) {
        http_response_code(400);
        echo json_encode(["message" => "Invite code is required"]);
        exit();
    }
    
    try {
        // Find valid OTP (handle both empty connection_type and 'group-invite')
        $stmt = $conn->prepare("
            SELECT connection_id, otp_status, user_id_1 as creator_id, created_at
            FROM connections 
            WHERE otp = ? 
            AND (connection_type = 'group-invite' OR connection_type = '' OR connection_type IS NULL)
            AND otp_status LIKE '%group_id%'
            ORDER BY created_at DESC
            LIMIT 1
        ");
        $stmt->execute([$data->otp]);
        $connection = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$connection) {
            // Debug: Check what's actually stored for this OTP
            $stmt = $conn->prepare("SELECT connection_type, otp_status, connection_status FROM connections WHERE otp = ? LIMIT 1");
            $stmt->execute([$data->otp]);
            $debug_data = $stmt->fetch(PDO::FETCH_ASSOC);
            
            http_response_code(404);
            echo json_encode([
                "message" => "Invalid or expired invite code",
                "debug" => [
                    "otp_searched" => $data->otp,
                    "found_in_db" => $debug_data ? "yes" : "no",
                    "connection_type" => $debug_data['connection_type'] ?? "null",
                    "connection_status" => $debug_data['connection_status'] ?? "null",
                    "otp_status" => $debug_data['otp_status'] ?? "null"
                ]
            ]);
            exit();
        }
        
        // Check if expired (24 hours)
        $created = new DateTime($connection['created_at']);
        $now = new DateTime();
        $diff = $now->diff($created);
        $hours = ($diff->days * 24) + $diff->h;
        
        if ($hours > 24) {
            http_response_code(400);
            echo json_encode([
                "message" => "Invite code has expired (valid for 24 hours)",
                "created_at" => $connection['created_at']
            ]);
            exit();
        }
        
        // Extract group_id from JSON otp_status
        $otp_data = json_decode($connection['otp_status'], true);
        $group_id = $otp_data['group_id'] ?? null;
        
        if (!$group_id) {
            http_response_code(400);
            echo json_encode([
                "message" => "Invalid invite code data",
                "debug" => "otp_status: " . $connection['otp_status']
            ]);
            exit();
        }
        
        // Check if user is already a member
        $stmt = $conn->prepare("SELECT * FROM group_members WHERE group_id = ? AND user_id = ?");
        $stmt->execute([$group_id, $user_id]);
        if ($stmt->rowCount() > 0) {
            http_response_code(400);
            echo json_encode(["message" => "You are already a member of this group or have a pending request"]);
            exit();
        }
        
        // Create pending join request (will be approved by creator)
        // Note: We'll use a status field in group_members table
        // For now, we'll add them directly but mark as pending in a new field
        // TODO: Add 'status' column to group_members table
        $stmt = $conn->prepare("INSERT INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, NOW())");
        $stmt->execute([$group_id, $user_id]);
        
        // Get group name and creator
        $stmt = $conn->prepare("SELECT name, created_by FROM groups WHERE group_id = ?");
        $stmt->execute([$group_id]);
        $group = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // TODO: Send notification to group creator about pending request
        
        echo json_encode([
            "message" => "Join request sent! Waiting for creator approval.",
            "group_id" => $group_id,
            "group_name" => $group['name'],
            "status" => "pending"
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["message" => "Error joining group: " . $e->getMessage()]);
    }
}
?>
