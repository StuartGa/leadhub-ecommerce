<?php
declare(strict_types=1);

$configPath = dirname(__DIR__, 2) . '/private/mail-relay-config.php';
if (!is_readable($configPath)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => 'Relay not configured']);
    exit;
}

$config = require $configPath;
$secret = (string) ($config['secret'] ?? '');
$defaultFrom = (string) ($config['default_from'] ?? '');
$allowedRecipients = $config['allowed_recipients'] ?? [];

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$payload = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($payload)) {
    $payload = [];
}

$providedSecret = '';
$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if (preg_match('/^Bearer (.+)$/', $authHeader, $matches)) {
    $providedSecret = $matches[1];
} elseif (!empty($_SERVER['HTTP_X_MAIL_RELAY_KEY'])) {
    $providedSecret = (string) $_SERVER['HTTP_X_MAIL_RELAY_KEY'];
} elseif (isset($_GET['key'])) {
    $providedSecret = (string) $_GET['key'];
} elseif (isset($payload['secret'])) {
    $providedSecret = (string) $payload['secret'];
}

if ($secret === '' || $providedSecret === '' || !hash_equals($secret, $providedSecret)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$to = $payload['to'] ?? null;
$subject = trim((string) ($payload['subject'] ?? ''));
$html = (string) ($payload['html'] ?? '');
$from = trim((string) ($payload['from'] ?? $defaultFrom));
$replyTo = trim((string) ($payload['replyTo'] ?? ''));

if (!is_array($to) || count($to) === 0 || $subject === '' || $html === '' || $from === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

$normalizedTo = [];
foreach ($to as $email) {
    $email = trim((string) $email);
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid recipient']);
        exit;
    }
    if (is_array($allowedRecipients) && count($allowedRecipients) > 0 && !in_array($email, $allowedRecipients, true)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Recipient not allowed']);
        exit;
    }
    $normalizedTo[] = $email;
}

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'From: ' . $from,
];

if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
    $headers[] = 'Reply-To: ' . $replyTo;
}

$sentAll = true;
foreach ($normalizedTo as $recipient) {
    $ok = mail($recipient, $subject, $html, implode("\r\n", $headers));
    if (!$ok) {
        $sentAll = false;
    }
}

if (!$sentAll) {
    http_response_code(502);
    echo json_encode(['success' => false, 'message' => 'Mail delivery failed']);
    exit;
}

echo json_encode(['success' => true, 'provider' => 'cpanel-mail']);
