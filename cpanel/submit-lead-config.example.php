<?php

return [
    'allowed_origins' => [
        'https://www.alimentosconvenientes.com.mx',
        'https://alimentosconvenientes.com.mx',
    ],
    'notification_emails' => [
        'fhassey@alimentosconvenientes.com.mx',
        'oluna@alimentosconvenientes.com.mx',
    ],
    // Use an address that exists in Google Workspace (callout rejects noreply@ if missing).
    'email_from' => 'San Patric Leads <oluna@alimentosconvenientes.com.mx>',
    'site_public_url' => 'https://www.alimentosconvenientes.com.mx',
    // Optional GoHighLevel webhooks (best-effort; email still sends if these fail)
    'ghl_webhook_url' => '',
    'ghl_landing_webhook_url' => '',
    'skip_ghl' => true,
    // One-shot mail-fix-once.php only
    'mail_fix_secret' => '',
];
