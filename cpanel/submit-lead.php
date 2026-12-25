<?php
declare(strict_types=1);

/**
 * Lead / quote API hosted on cPanel (replaces Vercel /api/submit-lead).
 * Config: ~/private/submit-lead-config.php
 */

header('Content-Type: application/json; charset=utf-8');

// Keep the browser request bounded even if mail or DNS stalls.
@set_time_limit(25);
ignore_user_abort(true);

$configPath = dirname(__DIR__, 2) . '/private/submit-lead-config.php';
if (!is_readable($configPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'API not configured']);
    exit;
}

$config = require $configPath;

$allowedOrigins = $config['allowed_origins'] ?? [
    'https://www.alimentosconvenientes.com.mx',
    'https://alimentosconvenientes.com.mx',
];
$notificationEmails = $config['notification_emails'] ?? [
    'fhassey@alimentosconvenientes.com.mx',
    'oluna@alimentosconvenientes.com.mx',
];
// Must be a real Google Workspace mailbox: anti-spam smarthost callout-rejects unknown senders (e.g. noreply@).
$emailFrom = $config['email_from'] ?? 'San Patric Leads <oluna@alimentosconvenientes.com.mx>';
$sitePublicUrl = rtrim($config['site_public_url'] ?? 'https://www.alimentosconvenientes.com.mx', '/');
$ghlWebhook = trim((string) ($config['ghl_webhook_url'] ?? ''));
$ghlLandingWebhook = trim((string) ($config['ghl_landing_webhook_url'] ?? ''));
$skipGhl = !empty($config['skip_ghl']);

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
} elseif ($origin === '') {
    // Same-origin browser navigations / non-CORS posts
} else {
    // Allow same-site www/apex mismatch only if listed; otherwise no ACAO
}

header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

function clientIp(): string
{
    $forwarded = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    if (is_string($forwarded) && $forwarded !== '') {
        return trim(explode(',', $forwarded)[0]);
    }
    return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

function isRateLimited(string $ip): bool
{
    $dir = dirname(__DIR__, 2) . '/private/rate-limit';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    $file = $dir . '/' . hash('sha256', $ip) . '.json';
    $now = time();
    $window = 60;
    $max = 8;
    $data = ['startedAt' => $now, 'count' => 0];
    if (is_readable($file)) {
        $decoded = json_decode((string) file_get_contents($file), true);
        if (is_array($decoded)) {
            $data = $decoded;
        }
    }
    if (($now - (int) ($data['startedAt'] ?? 0)) > $window) {
        $data = ['startedAt' => $now, 'count' => 1];
        file_put_contents($file, json_encode($data));
        return false;
    }
    $data['count'] = (int) ($data['count'] ?? 0) + 1;
    file_put_contents($file, json_encode($data));
    return $data['count'] > $max;
}

function stripHtml(string $value): string
{
    return trim(preg_replace('/<[^>]*>/', '', $value) ?? '');
}

function escapeHtml($value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function sanitizePayload($payload): ?array
{
    if (!is_array($payload)) {
        return null;
    }
    $required = ['contactName', 'companyName', 'email', 'phone', 'businessType', 'state', 'locality', 'message'];
    foreach ($required as $key) {
        if (!isset($payload[$key]) || !is_string($payload[$key]) || trim($payload[$key]) === '') {
            return null;
        }
    }
    if (!isset($payload['categories']) || !is_array($payload['categories'])) {
        return null;
    }

    $quoteItems = null;
    if (isset($payload['quoteItems']) && is_array($payload['quoteItems'])) {
        $quoteItems = [];
        foreach (array_slice($payload['quoteItems'], 0, 100) as $item) {
            if (!is_array($item)) {
                continue;
            }
            $qty = isset($item['quantity']) && is_numeric($item['quantity']) ? (int) $item['quantity'] : 1;
            $quoteItems[] = [
                'productId' => substr(stripHtml((string) ($item['productId'] ?? '')), 0, 80),
                'productSlug' => substr(stripHtml((string) ($item['productSlug'] ?? '')), 0, 120),
                'productName' => substr(stripHtml((string) ($item['productName'] ?? '')), 0, 200),
                'sku' => isset($item['sku']) ? substr(stripHtml((string) $item['sku']), 0, 80) : null,
                'productDescription' => isset($item['productDescription']) ? substr(stripHtml((string) $item['productDescription']), 0, 500) : null,
                'longDescription' => isset($item['longDescription']) ? substr(stripHtml((string) $item['longDescription']), 0, 2000) : null,
                'packaging' => isset($item['packaging']) ? substr(stripHtml((string) $item['packaging']), 0, 300) : null,
                'technicalInfo' => isset($item['technicalInfo']) ? substr(stripHtml((string) $item['technicalInfo']), 0, 2000) : null,
                'inventoryUnit' => 'unidad',
                'quantity' => max(1, min(9999, $qty)),
                'notes' => isset($item['notes']) ? substr(stripHtml((string) $item['notes']), 0, 300) : null,
            ];
        }
    }

    $categories = [];
    foreach ($payload['categories'] as $c) {
        $clean = substr(stripHtml((string) $c), 0, 80);
        if ($clean !== '') {
            $categories[] = $clean;
        }
    }

    return [
        'contactName' => substr(stripHtml($payload['contactName']), 0, 100),
        'companyName' => substr(stripHtml($payload['companyName']), 0, 150),
        'email' => substr(stripHtml($payload['email']), 0, 254),
        'phone' => substr(stripHtml($payload['phone']), 0, 30),
        'businessType' => substr(stripHtml($payload['businessType']), 0, 80),
        'state' => substr(stripHtml($payload['state']), 0, 80),
        'locality' => substr(stripHtml($payload['locality']), 0, 120),
        'message' => substr(stripHtml($payload['message']), 0, 2000),
        'categories' => $categories,
        'branchCount' => isset($payload['branchCount']) && is_numeric($payload['branchCount']) ? (int) $payload['branchCount'] : 1,
        'leadSource' => isset($payload['leadSource']) ? substr(stripHtml((string) $payload['leadSource']), 0, 80) : null,
        'quoteItems' => $quoteItems,
    ];
}

function buildQuoteMeta(): array
{
    $tz = new DateTimeZone('America/Mexico_City');
    $now = new DateTime('now', $tz);
    $deadline = (clone $now)->modify('+7 days');
    $quoteNumber = sprintf('SC-%s-%06d', $now->format('Y'), $now->getTimestamp() % 1000000);
    $fmt = new IntlDateFormatter('es_MX', IntlDateFormatter::LONG, IntlDateFormatter::NONE, $tz);
    return [
        'quoteNumber' => $quoteNumber,
        'requestDate' => $fmt->format($now),
        'validityLabel' => '7 días naturales',
        'deadlineDate' => $fmt->format($deadline),
        'subject' => 'Cotización - Sitio Web - No. ' . $quoteNumber,
        'replyToEmail' => 'info@alimentosconvenientes.com.mx',
    ];
}

function resolveSku(array $item): string
{
    if (!empty($item['sku'])) {
        return (string) $item['sku'];
    }
    if (!empty($item['productId']) && preg_match('/[-_]([\w-]+)$/', (string) $item['productId'], $m)) {
        if (strpos($m[1], 'local') !== 0) {
            return $m[1];
        }
    }
    return (string) ($item['productId'] ?? '—');
}

function renderSpecs(array $item): string
{
    $lines = [];
    if (!empty($item['packaging'])) {
        $lines[] = 'Presentación: ' . $item['packaging'];
    }
    $tech = $item['technicalInfo'] ?? $item['longDescription'] ?? $item['productDescription'] ?? '';
    if (is_string($tech) && trim($tech) !== '') {
        foreach (preg_split("/\r\n|\n|\r/", trim($tech)) as $line) {
            if (trim($line) !== '') {
                $lines[] = trim($line);
            }
        }
    }
    if (!empty($item['notes'])) {
        $lines[] = 'Notas: ' . $item['notes'];
    }
    if (!$lines) {
        return 'Conforme a ficha técnica del catálogo San Patric.';
    }
    return implode('<br />', array_map(static function ($line) {
        return '• ' . escapeHtml($line);
    }, $lines));
}

function renderInfoRow(string $label, string $value): string
{
    return '<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#475569;width:38%;">'
        . escapeHtml($label) . '</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">'
        . escapeHtml($value) . '</td></tr>';
}

function buildContactEmail(array $payload, string $title, string $intro): array
{
    $interest = $payload['categories'][0] ?? '—';
    $subject = $title . ' — ' . $payload['companyName'];
    $html = '<div style="font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;max-width:640px;">'
        . '<h1 style="margin:0 0 8px;font-size:20px;color:#500021;">' . escapeHtml($title) . '</h1>'
        . '<p style="margin:0 0 20px;color:#64748b;font-size:14px;">' . escapeHtml($intro) . '</p>'
        . '<table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">'
        . renderInfoRow('Nombre', $payload['contactName'])
        . renderInfoRow('Negocio', $payload['companyName'])
        . renderInfoRow('Correo', $payload['email'])
        . renderInfoRow('Teléfono', $payload['phone'])
        . renderInfoRow('Tipo de negocio', $payload['businessType'])
        . renderInfoRow('Categoría / interés', $interest)
        . renderInfoRow('Estado', $payload['state'])
        . renderInfoRow('Localidad', $payload['locality'])
        . renderInfoRow('Mensaje', $payload['message'])
        . '</table></div>';
    return ['subject' => $subject, 'html' => $html];
}

function buildLandingEmail(array $payload): array
{
    return buildContactEmail(
        $payload,
        'Nuevo lead — Landing HORECA',
        'Solicitud recibida desde la landing de Alimentos Convenientes San Patric.'
    );
}

function buildQuoteEmail(array $applicant, array $items, array $meta, string $logoUrl): string
{
    $brandPrimary = '#b12455';
    $brandSecondary = '#500021';
    $rows = '';
    if (!$items) {
        $rows = '<tr><td colspan="5" style="padding:16px;text-align:center;color:#64748b;">Sin productos en el carrito.</td></tr>';
    } else {
        $i = 1;
        foreach ($items as $item) {
            $rows .= '<tr>'
                . '<td style="padding:10px 12px;border:1px solid #e2e8f0;text-align:center;">' . $i . '</td>'
                . '<td style="padding:10px 12px;border:1px solid #e2e8f0;">' . escapeHtml(resolveSku($item)) . '</td>'
                . '<td style="padding:10px 12px;border:1px solid #e2e8f0;">' . escapeHtml($item['productName'] ?? '') . '</td>'
                . '<td style="padding:10px 12px;border:1px solid #e2e8f0;text-align:center;">' . escapeHtml((string) ($item['quantity'] ?? 1)) . '</td>'
                . '<td style="padding:10px 12px;border:1px solid #e2e8f0;font-size:13px;line-height:1.5;">' . renderSpecs($item) . '</td>'
                . '</tr>';
            $i++;
        }
    }

    $messageBlock = !empty($applicant['message'])
        ? '<p style="margin:16px 0 0;font-size:14px;line-height:1.6;color:#334155;"><strong>Mensaje del solicitante:</strong> ' . escapeHtml($applicant['message']) . '</p>'
        : '';

    return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8" /><title>Solicitud de Cotización '
        . escapeHtml($meta['quoteNumber']) . '</title></head><body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">'
        . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:920px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">'
        . '<tr><td style="padding:28px 32px 20px;border-bottom:3px solid ' . $brandPrimary . ';">'
        . '<table width="100%"><tr><td style="width:55%;"><img src="' . escapeHtml($logoUrl) . '" alt="San Patric" width="186" style="display:block;width:186px;max-width:100%;height:auto;border:0;" /></td>'
        . '<td style="text-align:right;"><div style="font-size:28px;font-weight:700;color:' . $brandSecondary . ';">SOLICITUD DE COTIZACIÓN</div>'
        . '<div style="margin-top:10px;font-size:14px;color:#334155;">No. ' . escapeHtml($meta['quoteNumber']) . '</div>'
        . '<div style="margin-top:4px;font-size:14px;color:#334155;">Fecha de solicitud: ' . escapeHtml($meta['requestDate']) . '</div>'
        . '<div style="margin-top:4px;font-size:14px;color:#334155;">Vigencia: ' . escapeHtml($meta['validityLabel']) . '</div></td></tr></table></td></tr>'
        . '<tr><td style="padding:24px 32px 8px;"><div style="font-size:18px;font-weight:700;color:' . $brandPrimary . ';">Solicitud de cotización - Sitio Web</div>'
        . '<p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#334155;">Por favor, envíen su mejor cotización para los productos y cantidades solicitados.</p></td></tr>'
        . '<tr><td style="padding:8px 32px 24px;"><table width="100%"><tr>'
        . '<td style="width:50%;vertical-align:top;padding-right:16px;"><div style="font-size:16px;font-weight:700;color:' . $brandSecondary . ';margin-bottom:12px;">Datos del solicitante</div>'
        . '<div style="font-size:14px;line-height:1.8;color:#334155;">'
        . '<div><strong>Nombre:</strong> ' . escapeHtml($applicant['contactName']) . '</div>'
        . '<div><strong>Empresa:</strong> ' . escapeHtml($applicant['companyName']) . '</div>'
        . '<div><strong>Correo:</strong> ' . escapeHtml($applicant['email']) . '</div>'
        . '<div><strong>Teléfono:</strong> ' . escapeHtml($applicant['phone']) . '</div>'
        . '<div><strong>Estado:</strong> ' . escapeHtml($applicant['state']) . '</div>'
        . '<div><strong>Localidad:</strong> ' . escapeHtml($applicant['locality']) . '</div>'
        . '</div></td>'
        . '<td style="width:50%;vertical-align:top;padding-left:16px;"><div style="font-size:16px;font-weight:700;color:' . $brandSecondary . ';margin-bottom:12px;">Información de entrega</div>'
        . '<div style="font-size:14px;line-height:1.8;color:#334155;">'
        . '<div><strong>Dirección:</strong> A convenir</div>'
        . '<div><strong>Fecha requerida:</strong> A convenir</div>'
        . '<div><strong>Método:</strong> A convenir</div>'
        . '</div></td></tr></table></td></tr>'
        . '<tr><td style="padding:0 32px 24px;"><table width="100%" style="border-collapse:collapse;"><thead><tr>'
        . '<th style="padding:10px 12px;border:1px solid ' . $brandPrimary . ';background:' . $brandPrimary . ';color:#fff;font-size:13px;">No.</th>'
        . '<th style="padding:10px 12px;border:1px solid ' . $brandPrimary . ';background:' . $brandPrimary . ';color:#fff;font-size:13px;">SKU</th>'
        . '<th style="padding:10px 12px;border:1px solid ' . $brandPrimary . ';background:' . $brandPrimary . ';color:#fff;font-size:13px;">Producto</th>'
        . '<th style="padding:10px 12px;border:1px solid ' . $brandPrimary . ';background:' . $brandPrimary . ';color:#fff;font-size:13px;">Cantidad</th>'
        . '<th style="padding:10px 12px;border:1px solid ' . $brandPrimary . ';background:' . $brandPrimary . ';color:#fff;font-size:13px;">Especificaciones</th>'
        . '</tr></thead><tbody>' . $rows . '</tbody></table></td></tr>'
        . '<tr><td style="padding:0 32px 24px;"><div style="font-size:16px;font-weight:700;color:' . $brandSecondary . ';margin-bottom:10px;">Instrucciones</div>'
        . '<ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.7;color:#334155;">'
        . '<li>Enviar cotización detallada por producto.</li>'
        . '<li>Confirmar disponibilidad y tiempos de entrega.</li>'
        . '<li>Incluir ficha técnica cuando aplique.</li>'
        . '</ul>' . $messageBlock . '</td></tr>'
        . '<tr><td style="padding:20px 32px 28px;border-top:1px solid #e2e8f0;background:#fafafa;">'
        . '<div style="font-size:15px;font-weight:700;color:' . $brandSecondary . ';">Fecha límite</div>'
        . '<div style="margin-top:8px;font-size:18px;font-weight:700;color:' . $brandPrimary . ';">' . escapeHtml($meta['deadlineDate']) . '</div>'
        . '</td></tr></table></body></html>';
}

function encodeMailSubject(string $subject): string
{
    // Anti-spam smarthost rejects raw UTF-8 subjects ("invalid characters").
    if (function_exists('mb_encode_mimeheader')) {
        return mb_encode_mimeheader($subject, 'UTF-8', 'B', "\r\n");
    }
    return '=?UTF-8?B?' . base64_encode($subject) . '?=';
}

function extractEmailAddress(string $from): string
{
    if (preg_match('/<([^>]+)>/', $from, $m)) {
        return strtolower(trim($m[1]));
    }
    return strtolower(trim($from));
}

function smtpRead($fp): string
{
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
}

/**
 * Deliver via recipient MX (Google) so cPanel does not trap same-domain mail in empty local mailboxes.
 */
function sendMailViaMx(array $to, string $subject, string $html, string $from, string $replyTo): bool
{
    $fromEmail = extractEmailAddress($from);
    if ($fromEmail === '' || !filter_var($fromEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $recipients = [];
    foreach ($to as $rcpt) {
        $rcpt = trim((string) $rcpt);
        if ($rcpt !== '' && filter_var($rcpt, FILTER_VALIDATE_EMAIL)) {
            $recipients[] = $rcpt;
        }
    }
    if (!$recipients) {
        return false;
    }

    $domain = substr(strrchr($recipients[0], '@') ?: '', 1);
    if ($domain === '') {
        return false;
    }

    $mxHosts = [];
    if (getmxrr($domain, $hosts, $weights)) {
        array_multisort($weights, $hosts);
        $mxHosts = $hosts;
    }
    if (!$mxHosts) {
        $mxHosts = ['aspmx.l.google.com', 'alt1.aspmx.l.google.com'];
    }
    // Shared hosting often blocks outbound SMTP; do not walk every MX for minutes.
    $mxHosts = array_slice($mxHosts, 0, 2);
    $deadline = microtime(true) + 8;

    $msgid = sprintf('<%s@%s>', bin2hex(random_bytes(12)), $domain);
    $headers = [
        'Date: ' . date('r'),
        'From: ' . $from,
        'To: ' . implode(', ', $recipients),
        'Subject: ' . encodeMailSubject($subject),
        'Message-ID: ' . $msgid,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ];
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    $payload = implode("\r\n", $headers) . "\r\n\r\n" . $html;

    foreach ($mxHosts as $host) {
        foreach ([25, 587] as $port) {
            if (microtime(true) >= $deadline) {
                return false;
            }
            $errno = 0;
            $errstr = '';
            $fp = @fsockopen($host, $port, $errno, $errstr, 3);
            if (!$fp) {
                continue;
            }
            stream_set_timeout($fp, 4);

            $banner = smtpRead($fp);
            if (strpos($banner, '220') !== 0) {
                fclose($fp);
                continue;
            }

            fwrite($fp, "EHLO alimentosconvenientes.com.mx\r\n");
            $ehlo = smtpRead($fp);
            if (strpos($ehlo, '250') === false) {
                fwrite($fp, "HELO alimentosconvenientes.com.mx\r\n");
                smtpRead($fp);
            }

            // STARTTLS when advertised (common on 587)
            if ($port === 587 && stripos($ehlo, 'STARTTLS') !== false) {
                fwrite($fp, "STARTTLS\r\n");
                $tls = smtpRead($fp);
                if (strpos($tls, '220') === 0) {
                    if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                        fclose($fp);
                        continue;
                    }
                    fwrite($fp, "EHLO alimentosconvenientes.com.mx\r\n");
                    smtpRead($fp);
                }
            }

            fwrite($fp, 'MAIL FROM:<' . $fromEmail . ">\r\n");
            if (strpos(smtpRead($fp), '250') !== 0) {
                fclose($fp);
                continue;
            }

            $rcptOk = true;
            foreach ($recipients as $rcpt) {
                fwrite($fp, 'RCPT TO:<' . $rcpt . ">\r\n");
                $resp = smtpRead($fp);
                if (strpos($resp, '250') !== 0 && strpos($resp, '251') !== 0) {
                    $rcptOk = false;
                    break;
                }
            }
            if (!$rcptOk) {
                fclose($fp);
                continue;
            }

            fwrite($fp, "DATA\r\n");
            if (strpos(smtpRead($fp), '354') !== 0) {
                fclose($fp);
                continue;
            }

            // Dot-stuff lines that start with '.'
            $safe = preg_replace('/^\./m', '..', $payload) ?? $payload;
            fwrite($fp, $safe . "\r\n.\r\n");
            $end = smtpRead($fp);
            fwrite($fp, "QUIT\r\n");
            fclose($fp);

            if (strpos($end, '250') === 0) {
                return true;
            }
        }
    }

    return false;
}

function sendMailLocal(array $to, string $subject, string $html, string $from, string $replyTo): bool
{
    $fromEmail = extractEmailAddress($from);
    $encodedSubject = encodeMailSubject($subject);
    // RFC 5322 / anti-spam smarthost: no line may exceed 998 octets.
    $body = quoted_printable_encode(str_replace(["\r\n", "\r"], "\n", $html));
    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: quoted-printable',
        'From: ' . $from,
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@alimentosconvenientes.com.mx>',
        'Date: ' . date('r'),
    ];
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }

    $headerStr = implode("\r\n", $headers);
    $envelope = $fromEmail !== '' ? '-f' . $fromEmail : '';
    $recipients = [];
    foreach ($to as $recipient) {
        $recipient = trim((string) $recipient);
        if ($recipient !== '' && filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            $recipients[] = $recipient;
        }
    }
    if (!$recipients) {
        return false;
    }

    // One handoff to the local MTA is faster than waiting on each inbox in sequence.
    $ok = $envelope !== ''
        ? @mail(implode(', ', $recipients), $encodedSubject, $body, $headerStr, $envelope)
        : @mail(implode(', ', $recipients), $encodedSubject, $body, $headerStr);

    if ($ok) {
        return true;
    }

    // Fallback if local MTA rejects: try recipient public MX (often blocked on shared hosting).
    return sendMailViaMx($to, $subject, $html, $from, $replyTo);
}

function postJson(string $url, array $payload): bool
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 12,
    ]);
    curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return $code >= 200 && $code < 300;
}

if (isRateLimited(clientIp())) {
    http_response_code(429);
    echo json_encode(['success' => false, 'message' => 'Too many requests']);
    exit;
}

$raw = file_get_contents('php://input') ?: '';
$body = json_decode($raw, true);
if (!is_array($body)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid JSON']);
    exit;
}

$source = $body['source'] ?? '';
$payload = $body['payload'] ?? null;
$website = $body['website'] ?? '';

if (is_string($website) && trim($website) !== '') {
    echo json_encode(['success' => true]);
    exit;
}

if ($source !== 'contact' && $source !== 'landing-horeca') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid source']);
    exit;
}

$sanitized = sanitizePayload($payload);
if ($sanitized === null) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid payload']);
    exit;
}

$meta = buildQuoteMeta();
$quoteItems = $sanitized['quoteItems'] ?? [];
$shouldSendQuoteEmail = $source !== 'landing-horeca' && is_array($quoteItems) && count($quoteItems) > 0;

$enriched = $sanitized;
$enriched['quoteNumber'] = $meta['quoteNumber'];
$enriched['quoteSubject'] = $meta['subject'];
$enriched['quoteDeadline'] = $meta['deadlineDate'];

$ghlSent = false;
$webhookUrl = $source === 'landing-horeca'
    ? ($ghlLandingWebhook !== '' ? $ghlLandingWebhook : $ghlWebhook)
    : $ghlWebhook;

if (!$skipGhl && $webhookUrl !== '') {
    $ghlSent = postJson($webhookUrl, $enriched);
}

$emailSent = false;
$logoUrl = $sitePublicUrl . '/assets/images/sp_logo_color.png';

if ($source === 'landing-horeca') {
    $landing = buildLandingEmail($sanitized);
    $emailSent = sendMailLocal(
        $notificationEmails,
        $landing['subject'],
        $landing['html'],
        $emailFrom,
        $sanitized['email']
    );
} elseif ($shouldSendQuoteEmail) {
    $html = buildQuoteEmail($sanitized, $quoteItems, $meta, $logoUrl);
    $emailSent = sendMailLocal(
        $notificationEmails,
        $meta['subject'],
        $html,
        $emailFrom,
        $sanitized['email']
    );
} else {
    // Contact / consulta without cart products
    $consulta = buildContactEmail(
        $sanitized,
        'Nueva consulta — Sitio Web',
        'Consulta recibida desde el formulario de contacto de Alimentos Convenientes San Patric.'
    );
    $emailSent = sendMailLocal(
        $notificationEmails,
        $consulta['subject'],
        $consulta['html'],
        $emailFrom,
        $sanitized['email']
    );
}

if (!$emailSent && !$ghlSent) {
    http_response_code(502);
    echo json_encode(['success' => false, 'message' => 'Email delivery failed']);
    exit;
}

if (!$ghlSent && !$emailSent) {
    http_response_code(503);
    echo json_encode(['success' => false, 'message' => 'Email delivery unavailable']);
    exit;
}

echo json_encode([
    'success' => true,
    'quoteNumber' => $meta['quoteNumber'],
    'emailSent' => $emailSent,
    'ghlSent' => $ghlSent,
]);
