<?php
declare(strict_types=1);

/**
 * One-shot ops tool: fix local→remote mail routing and probe delivery.
 * Delete after use. Protected by shared secret query param.
 */

header('Content-Type: application/json; charset=utf-8');

$expected = getenv('MAIL_FIX_SECRET') ?: '';
$configPath = dirname(__DIR__, 2) . '/private/submit-lead-config.php';
$config = is_readable($configPath) ? require $configPath : [];
$secret = (string) ($config['mail_fix_secret'] ?? $expected);
$provided = (string) ($_GET['key'] ?? '');

if ($secret === '' || $provided === '' || !hash_equals($secret, $provided)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'unauthorized']);
    exit;
}

$domain = 'alimentosconvenientes.com.mx';
$fromEmail = 'noreply@' . $domain;
$testTo = $config['notification_emails'] ?? [
    'fhassey@' . $domain,
    'oluna@' . $domain,
];
$marker = 'MAILFIX-' . gmdate('Ymd\\THis') . '-' . bin2hex(random_bytes(3));

function runCmd(string $cmd): array
{
    $out = [];
    $code = 0;
    exec($cmd . ' 2>&1', $out, $code);
    return ['code' => $code, 'out' => implode("\n", $out)];
}

function extractEmail(string $from): string
{
    if (preg_match('/<([^>]+)>/', $from, $m)) {
        return trim($m[1]);
    }
    return trim($from);
}

function smtpSend(string $host, int $port, string $from, array $to, string $subject, string $html, string $replyTo = ''): array
{
    $errno = 0;
    $errstr = '';
    $fp = @fsockopen($host, $port, $errno, $errstr, 20);
    if (!$fp) {
        return ['ok' => false, 'stage' => 'connect', 'error' => "$errstr ($errno)"];
    }
    stream_set_timeout($fp, 20);

    $read = static function () use ($fp): string {
        $data = '';
        while (!feof($fp)) {
            $line = fgets($fp, 515);
            if ($line === false) {
                break;
            }
            $data .= $line;
            if (isset($line[3]) && $line[3] === ' ') {
                break;
            }
        }
        return $data;
    };
    $write = static function (string $cmd) use ($fp): void {
        fwrite($fp, $cmd . "\r\n");
    };

    $banner = $read();
    if (strpos($banner, '220') !== 0) {
        fclose($fp);
        return ['ok' => false, 'stage' => 'banner', 'error' => trim($banner)];
    }

    $write('EHLO alimentosconvenientes.com.mx');
    $ehlo = $read();
    if (strpos($ehlo, '250') === false) {
        $write('HELO alimentosconvenientes.com.mx');
        $ehlo = $read();
    }

    $write('MAIL FROM:<' . $from . '>');
    $mailFrom = $read();
    if (strpos($mailFrom, '250') !== 0) {
        fclose($fp);
        return ['ok' => false, 'stage' => 'mail_from', 'error' => trim($mailFrom)];
    }

    foreach ($to as $rcpt) {
        $write('RCPT TO:<' . $rcpt . '>');
        $rcptResp = $read();
        if (strpos($rcptResp, '250') !== 0 && strpos($rcptResp, '251') !== 0) {
            fclose($fp);
            return ['ok' => false, 'stage' => 'rcpt', 'rcpt' => $rcpt, 'error' => trim($rcptResp)];
        }
    }

    $write('DATA');
    $dataResp = $read();
    if (strpos($dataResp, '354') !== 0) {
        fclose($fp);
        return ['ok' => false, 'stage' => 'data', 'error' => trim($dataResp)];
    }

    $msgid = sprintf('<%s@%s>', bin2hex(random_bytes(12)), 'alimentosconvenientes.com.mx');
    $headers = [
        'Date: ' . gmdate('D, d M Y H:i:s O'),
        'From: San Patric Leads <' . $from . '>',
        'To: ' . implode(', ', $to),
        'Subject: ' . $subject,
        'Message-ID: ' . $msgid,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
    ];
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }

    $body = implode("\r\n", $headers) . "\r\n\r\n" . $html . "\r\n.";
    $write($body);
    $end = $read();
    $write('QUIT');
    fclose($fp);

    return [
        'ok' => strpos($end, '250') === 0,
        'stage' => 'done',
        'response' => trim($end),
        'message_id' => $msgid,
        'host' => $host,
        'port' => $port,
    ];
}

$results = [
    'marker' => $marker,
    'domain' => $domain,
];

// 1) Prefer remote MX for this domain (cPanel CLI, runs on-box — bypasses login challenge)
$results['uapi_mx_check'] = runCmd('uapi --output=json Email list_mxs domain=' . escapeshellarg($domain));
$results['uapi_always_accept_off'] = runCmd(
    'uapi --output=json Email set_always_accept domain=' . escapeshellarg($domain) . ' alwaysaccept=0'
);
$results['uapi_hold_outgoing'] = runCmd(
    'uapi --output=json EmailMux set_auto_discover domain=' . escapeshellarg($domain)
);

// Common cPanel remote routing toggle
$results['uapi_set_mx_type_remote'] = runCmd(
    'uapi --output=json DomainInfo set_mx_check domain=' . escapeshellarg($domain) . ' mxcheck=secondary'
);
$results['uapi_set_mx_type_auto'] = runCmd(
    'uapi --output=json DomainInfo set_mx_check domain=' . escapeshellarg($domain) . ' mxcheck=auto'
);

// 2) Probe local mail()
$subjectLocal = "[$marker] mail() local probe";
$html = '<p>Probe ' . htmlspecialchars($marker, ENT_QUOTES, 'UTF-8') . '</p>';
$headers = implode("\r\n", [
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'From: San Patric Leads <' . $fromEmail . '>',
    'Reply-To: diag@example.com',
]);
$localOk = true;
$localDetails = [];
foreach ($testTo as $rcpt) {
    $ok = @mail($rcpt, $subjectLocal, $html, $headers, '-f' . $fromEmail);
    $localDetails[] = ['to' => $rcpt, 'ok' => (bool) $ok];
    $localOk = $localOk && $ok;
}
$results['mail_local'] = ['ok' => $localOk, 'details' => $localDetails];

// 3) Direct SMTP to Google MX (bypasses local Exim delivery trap)
$smtpHosts = ['aspmx.l.google.com', 'alt1.aspmx.l.google.com'];
$smtpResults = [];
foreach ($smtpHosts as $host) {
    foreach ([25, 587] as $port) {
        $smtpResults[] = smtpSend(
            $host,
            $port,
            $fromEmail,
            array_values($testTo),
            "[$marker] SMTP direct Google MX :$port",
            $html,
            'diag@example.com'
        );
        if (!empty($smtpResults[array_key_last($smtpResults)]['ok'])) {
            break 2;
        }
    }
}
$results['smtp_direct'] = $smtpResults;

echo json_encode(['ok' => true, 'results' => $results], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
