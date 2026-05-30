#!/usr/bin/env bash
# =============================================================================
# mitoDO — Server Hardening Script
# Run once on a fresh Linux (Ubuntu/Debian) server as root
# Usage: sudo bash setup-server.sh [your_ssh_port]
# =============================================================================
set -euo pipefail

SSH_PORT="${1:-2222}"
APP_USER="mitodo"

echo "╔══════════════════════════════════════════════════╗"
echo "║       mitoDO Server Hardening Setup              ║"
echo "╚══════════════════════════════════════════════════╝"

# ── 1. System updates ──────────────────────────────────────────────────────
echo "[1/6] Updating system packages..."
apt-get update -qq && apt-get upgrade -y -qq
apt-get install -y -qq ufw fail2ban unattended-upgrades

# ── 2. Create unprivileged app user ───────────────────────────────────────
echo "[2/6] Creating app user '$APP_USER'..."
if ! id "$APP_USER" &>/dev/null; then
    useradd --system --shell /usr/sbin/nologin --home /opt/mitodo --create-home "$APP_USER"
    echo "      Created user: $APP_USER"
else
    echo "      User already exists, skipping."
fi

# ── 3. SSH Hardening ──────────────────────────────────────────────────────
echo "[3/6] Hardening SSH (new port: $SSH_PORT)..."

SSHD_CONFIG="/etc/ssh/sshd_config"
cp "$SSHD_CONFIG" "${SSHD_CONFIG}.bak.$(date +%F)"

# Apply settings safely — add if missing, replace if exists
set_sshd() {
    local key="$1" val="$2"
    if grep -qE "^#?${key}" "$SSHD_CONFIG"; then
        sed -i "s|^#\?${key}.*|${key} ${val}|" "$SSHD_CONFIG"
    else
        echo "${key} ${val}" >> "$SSHD_CONFIG"
    fi
}

set_sshd "Port"                    "$SSH_PORT"
set_sshd "PermitRootLogin"         "no"
set_sshd "PasswordAuthentication"  "no"
set_sshd "PubkeyAuthentication"    "yes"
set_sshd "X11Forwarding"           "no"
set_sshd "AllowTcpForwarding"      "no"
set_sshd "MaxAuthTries"            "3"
set_sshd "LoginGraceTime"          "30"
set_sshd "ClientAliveInterval"     "300"
set_sshd "ClientAliveCountMax"     "2"
set_sshd "Protocol"                "2"

sshd -t && systemctl restart sshd
echo "      SSH hardened. New port: $SSH_PORT"
echo "      ⚠️  Make sure your SSH key is in ~/.ssh/authorized_keys before closing this session!"

# ── 4. UFW Firewall ────────────────────────────────────────────────────────
echo "[4/6] Configuring UFW firewall..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing

# Only allow what the app needs
ufw allow "$SSH_PORT/tcp"    comment "SSH"
ufw allow 80/tcp             comment "HTTP"
ufw allow 443/tcp            comment "HTTPS"

ufw --force enable
ufw status verbose
echo "      Firewall configured. Open ports: $SSH_PORT, 80, 443"

# ── 5. Fail2Ban (SSH brute-force blocker) ──────────────────────────────────
echo "[5/6] Configuring fail2ban..."

cat > /etc/fail2ban/jail.local << EOF
[DEFAULT]
bantime  = 3600
findtime = 600
maxretry = 5
backend  = systemd

[sshd]
enabled  = true
port     = $SSH_PORT
filter   = sshd
maxretry = 3
bantime  = 86400
EOF

systemctl enable fail2ban --now
systemctl restart fail2ban
echo "      fail2ban active: 3 failed SSH attempts = 24h ban"

# ── 6. Automatic security updates ─────────────────────────────────────────
echo "[6/6] Enabling unattended security upgrades..."

cat > /etc/apt/apt.conf.d/20auto-upgrades << EOF
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF

systemctl enable unattended-upgrades --now

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  ✅ Hardening complete!                          ║"
echo "║                                                  ║"
echo "║  SSH port : $SSH_PORT                               ║"
echo "║  Firewall : ufw (80, 443, $SSH_PORT open)           ║"
echo "║  Fail2ban : active                               ║"
echo "║  Auto-upd : active                               ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "NEXT STEPS:"
echo "  1. Add your SSH public key:  ssh-copy-id -p $SSH_PORT user@your-server"
echo "  2. Install nginx:            apt-get install nginx"
echo "  3. Install certbot:          apt-get install certbot python3-certbot-nginx"
echo "  4. Copy nginx config:        cp nginx/mitodo.conf /etc/nginx/sites-available/"
echo "  5. Get SSL cert:             certbot --nginx -d yourdomain.com"
echo "  6. Set up backup cron:       crontab -e  # see scripts/backup.sh"
