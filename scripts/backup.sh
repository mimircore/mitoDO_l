#!/usr/bin/env bash
# =============================================================================
# mitoDO — Automated Backup Script (Rule 3-2-1)
# Backs up the SQLite database + logs with rotation
#
# Usage:
#   bash backup.sh [backup_dir]
#
# Cron (run daily at 03:00, keep on local + remote):
#   0 3 * * * /opt/mitodo/scripts/backup.sh >> /var/log/mitodo-backup.log 2>&1
# =============================================================================
set -euo pipefail

# ── Configuration ──────────────────────────────────────────────────────────
APP_DIR="${APP_DIR:-/opt/mitodo/backend}"
BACKUP_BASE="${1:-/var/backups/mitodo}"
DB_FILE="$APP_DIR/mitodo.db"
LOGS_DIR="$APP_DIR/logs"
KEEP_LOCAL_DAYS=30   # how many days of local backups to keep
DATE=$(date +%Y-%m-%d_%H-%M-%S)
BACKUP_DIR="$BACKUP_BASE/$DATE"

# Optional: Rclone remote (set RCLONE_REMOTE=myremote:bucket to enable)
# Install: curl https://rclone.org/install.sh | bash
# Setup:   rclone config
RCLONE_REMOTE="${RCLONE_REMOTE:-}"

# ── Helper ─────────────────────────────────────────────────────────────────
log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

log "═══ mitoDO Backup started ═══"

# ── 1. Create backup directory ─────────────────────────────────────────────
mkdir -p "$BACKUP_DIR"

# ── 2. SQLite online backup (safe even while app is running) ───────────────
if [ -f "$DB_FILE" ]; then
    log "Backing up database..."
    # sqlite3 .backup is crash-safe — reads with a shared lock
    sqlite3 "$DB_FILE" ".backup '$BACKUP_DIR/mitodo.db'"
    log "  DB size: $(du -sh "$BACKUP_DIR/mitodo.db" | cut -f1)"
else
    log "WARNING: Database file not found at $DB_FILE — skipping"
fi

# ── 3. Archive logs ────────────────────────────────────────────────────────
if [ -d "$LOGS_DIR" ]; then
    log "Archiving logs..."
    tar -czf "$BACKUP_DIR/logs.tar.gz" -C "$(dirname "$LOGS_DIR")" "$(basename "$LOGS_DIR")" 2>/dev/null || true
fi

# ── 4. Create a compressed archive of the whole backup ────────────────────
log "Compressing backup..."
ARCHIVE="$BACKUP_BASE/mitodo-$DATE.tar.gz"
tar -czf "$ARCHIVE" -C "$BACKUP_BASE" "$DATE"
rm -rf "$BACKUP_DIR"
log "  Archive: $ARCHIVE ($(du -sh "$ARCHIVE" | cut -f1))"

# ── 5. Verify archive integrity ────────────────────────────────────────────
if tar -tzf "$ARCHIVE" > /dev/null 2>&1; then
    log "  ✅ Archive integrity OK"
else
    log "  ❌ Archive corrupted! Backup failed."
    exit 1
fi

# ── 6. Upload to remote (if rclone configured) ─────────────────────────────
if [ -n "$RCLONE_REMOTE" ]; then
    if command -v rclone &>/dev/null; then
        log "Uploading to remote: $RCLONE_REMOTE"
        rclone copy "$ARCHIVE" "$RCLONE_REMOTE" --log-level INFO
        log "  ✅ Remote upload complete"
    else
        log "WARNING: RCLONE_REMOTE set but rclone not installed"
    fi
fi

# ── 7. Local rotation — delete backups older than KEEP_LOCAL_DAYS ──────────
log "Rotating old backups (keeping last $KEEP_LOCAL_DAYS days)..."
find "$BACKUP_BASE" -name "mitodo-*.tar.gz" -mtime "+$KEEP_LOCAL_DAYS" -delete
REMAINING=$(find "$BACKUP_BASE" -name "mitodo-*.tar.gz" | wc -l)
log "  Remaining local backups: $REMAINING"

log "═══ Backup complete ═══"
