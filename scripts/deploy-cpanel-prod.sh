#!/usr/bin/env bash
set -euo pipefail

# Deploy dist/ to production cPanel via SSH (expect for password auth).
# Usage:
#   CPANEL_HOST=65.99.205.72 CPANEL_USER=alimen19 CPANEL_PASS='...' ./scripts/deploy-cpanel-prod.sh

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOST="${CPANEL_HOST:?Set CPANEL_HOST}"
USER="${CPANEL_USER:?Set CPANEL_USER}"
PASS="${CPANEL_PASS:?Set CPANEL_PASS}"
MAIL_FROM="${MAIL_FROM:-San Patric Leads <noreply@alimentosconvenientes.com.mx>}"

run_ssh() {
  expect <<EOF
set timeout 120
spawn ssh -o StrictHostKeyChecking=no -o ConnectTimeout=20 ${USER}@${HOST} "$1"
expect {
  "password:" { send "${PASS}\r"; exp_continue }
  "Password:" { send "${PASS}\r"; exp_continue }
  eof
}
catch wait result
exit [lindex \$result 3]
EOF
}

run_scp() {
  local src="$1"
  local dest="$2"
  expect <<EOF
set timeout 120
spawn scp -o StrictHostKeyChecking=no ${src} ${USER}@${HOST}:${dest}
expect {
  "password:" { send "${PASS}\r"; exp_continue }
  "Password:" { send "${PASS}\r"; exp_continue }
  eof
}
catch wait result
exit [lindex \$result 3]
EOF
}

echo "==> Checking remote account..."
run_ssh 'hostname; ls -la ~/public_html | head -8'

BACKUP_NAME="backup-site-$(date +%Y%m%d-%H%M%S)"
echo "==> Backing up public_html to ~/${BACKUP_NAME}..."
run_ssh "cp -a ~/public_html ~/${BACKUP_NAME}"

RELAY_SECRET="$(openssl rand -hex 32)"

echo "==> Uploading site..."
expect <<EOF
set timeout 600
spawn rsync -avz --delete --exclude .DS_Store --exclude api/ -e "ssh -o StrictHostKeyChecking=no" ${ROOT}/dist/ ${USER}@${HOST}:~/public_html/
expect {
  "password:" { send "${PASS}\r"; exp_continue }
  "Password:" { send "${PASS}\r"; exp_continue }
  eof
}
EOF

echo "==> Installing mail relay..."
run_ssh 'mkdir -p ~/private ~/public_html/api && chmod 700 ~/private'

cat > /tmp/mail-relay-config.php <<EOFPHP
<?php

return [
    'secret' => '${RELAY_SECRET}',
    'default_from' => '${MAIL_FROM}',
    'allowed_recipients' => [
        'fhassey@alimentosconvenientes.com.mx',
        'oluna@alimentosconvenientes.com.mx',
    ],
];
EOFPHP

run_scp /tmp/mail-relay-config.php '~/private/mail-relay-config.php'
run_scp "${ROOT}/cpanel/mail-relay.php" '~/public_html/api/mail-relay.php'
run_scp "${ROOT}/cpanel/api.htaccess" '~/public_html/api/.htaccess'
run_ssh 'chmod 644 ~/private/mail-relay-config.php'

rm -f /tmp/mail-relay-config.php

echo "==> Remote verification..."
run_ssh 'test -f ~/public_html/index.html && test -f ~/public_html/horeca/index.html && test -f ~/public_html/api/mail-relay.php && echo OK'

echo ""
echo "Deploy complete. Backup: ~/${BACKUP_NAME}"
echo ""
echo "Update Vercel production env:"
echo "  MAIL_RELAY_URL=https://www.alimentosconvenientes.com.mx/api/mail-relay.php"
echo "  MAIL_RELAY_SECRET=${RELAY_SECRET}"
echo "  EMAIL_FROM=${MAIL_FROM}"
