#!/usr/bin/env bash
# Weekly/full-site backup wrapper for Alimentos Convenientes (cPanel FTP).
#
# Required env (or export before calling):
#   CPANEL_HOST  CPANEL_USER  CPANEL_PASS
#
# Optional:
#   BACKUP_DIR=./backups/cpanel
#   KEEP=8
#   INCLUDE_PRIVATE=1
#
# Example (manual):
#   CPANEL_HOST=65.99.205.72 CPANEL_USER=alimen19 CPANEL_PASS='...' ./scripts/backup-cpanel-site.sh
#
# Example (macOS launchd weekly — see scripts/com.alimentos.site-backup.plist.example)

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

: "${CPANEL_HOST:?Set CPANEL_HOST}"
: "${CPANEL_USER:?Set CPANEL_USER}"
: "${CPANEL_PASS:?Set CPANEL_PASS}"

export BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups/cpanel}"
export KEEP="${KEEP:-8}"
export INCLUDE_PRIVATE="${INCLUDE_PRIVATE:-1}"

mkdir -p "$BACKUP_DIR"
LOG="$BACKUP_DIR/backup.log"

{
  echo "===== $(date '+%Y-%m-%d %H:%M:%S') ====="
  python3 -u "$ROOT/scripts/backup-cpanel-site.py"
  echo
} 2>&1 | tee -a "$LOG"
