#!/usr/bin/env bash

# ==============================================================================
# ProfitZoneBD - Automated Daily Database Backup Script
# Suitable for Linux VPS Crontab:
# E.g., run every night at 3:00 AM:
# 0 3 * * * /var/www/z-profitzonebd/scripts/backup-cron.sh >> /var/www/z-profitzonebd/backups/cron.log 2>&1
# ==============================================================================

set -e

# Resolve script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${PROJECT_DIR}"

TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")
echo "[${TIMESTAMP}] 🚀 Starting scheduled database backup..."

# Ensure Node and dependencies are loaded
if [ -f "$HOME/.nvm/nvm.sh" ]; then
  # Load NVM if installed
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
fi

# Run the TypeScript backup script using tsx
npx tsx scripts/backup.ts

# Retention: Delete backups older than 14 days
BACKUPS_DIR="${PROJECT_DIR}/backups"
if [ -d "${BACKUPS_DIR}" ]; then
  DELETED_COUNT=$(find "${BACKUPS_DIR}" -name "backup-*.json" -type f -mtime +14 -delete -print | wc -l)
  if [ "$DELETED_COUNT" -gt 0 ]; then
    echo "[$(date +"%Y-%m-%d %H:%M:%S")] 🧹 Cleaned up ${DELETED_COUNT} old backup file(s) (>14 days)."
  fi
fi

echo "[$(date +"%Y-%m-%d %H:%M:%S")] ✅ Scheduled database backup completed successfully."
