#!/usr/bin/env bash
# Setup helper INSIDE the "familie" container. create-familie-lxc.sh copies it
# to /usr/local/sbin and runs "install"; you run the other steps from the
# Proxmox host with: pct exec <CTID> -- familie-setup.sh <step>
#
#   install       Node.js 24 LTS (official build, checksum verified), Tailscale,
#                 a locked-down service user, the systemd service, automatic
#                 security updates, 7-day log retention, generated secrets.
#                 Safe to run again: it updates Node.js and keeps your secrets.
#   publish       After "tailscale up": public address via Funnel (port 443),
#                 review API via Serve on port 8443, reachable in your tailnet only.
#   show-secrets  Prints the guest access code and the administrator key.
#   status        Service and Tailscale state.
set -euo pipefail
ENV_FILE=/etc/familie/server.env

install_all() {
  export DEBIAN_FRONTEND=noninteractive
  echo "==> System updates and tools"
  apt-get update -qq
  apt-get -y -qq upgrade
  apt-get -y -qq install curl ca-certificates xz-utils openssl unattended-upgrades
  cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

  echo "==> Node.js 24 LTS from nodejs.org (checksum verified)"
  local base=https://nodejs.org/dist/latest-v24.x work file
  work="$(mktemp -d)"
  curl -fsSL "$base/SHASUMS256.txt" -o "$work/SHASUMS256.txt"
  file="$(awk '/node-v24\.[0-9.]+-linux-x64\.tar\.xz$/ {print $2}' "$work/SHASUMS256.txt")"
  curl -fsSL "$base/$file" -o "$work/$file"
  (cd "$work" && grep " $file\$" SHASUMS256.txt | sha256sum -c --quiet -)
  rm -rf /opt/node && mkdir -p /opt/node
  tar -xJf "$work/$file" -C /opt/node --strip-components=1
  ln -sf /opt/node/bin/node /usr/local/bin/node
  rm -rf "$work"

  echo "==> Tailscale"
  command -v tailscale >/dev/null || curl -fsSL https://tailscale.com/install.sh | sh
  systemctl enable --now tailscaled

  echo "==> Service user, folders and secrets"
  id familie >/dev/null 2>&1 || useradd --system --home-dir /var/lib/familie --shell /usr/sbin/nologin familie
  install -d -m 0700 -o familie -g familie /var/lib/familie
  install -d -m 0755 /opt/familie
  install -d -m 0700 /etc/familie
  if [ ! -f "$ENV_FILE" ]; then
    umask 077
    cat > "$ENV_FILE" <<EOF
# Secrets for the family tree home server. Keep this file private.
SUBMISSION_ACCESS_CODE=familie-$(openssl rand -hex 5)
ADMIN_KEY=$(openssl rand -base64 48 | tr '+/' '-_' | tr -d '=\n')
SUGGESTION_RETENTION_DAYS=90
PUBLIC_ORIGIN=
EOF
  fi

  echo "==> systemd service"
  cat > /etc/systemd/system/familie.service <<'EOF'
[Unit]
Description=Family tree home server
After=network-online.target
Wants=network-online.target
ConditionPathExists=/opt/familie/app/server/family-server.mjs

[Service]
User=familie
Group=familie
EnvironmentFile=/etc/familie/server.env
Environment=APP_DIR=/opt/familie/app DATA_DIR=/var/lib/familie NODE_ENV=production
ExecStart=/usr/local/bin/node /opt/familie/app/server/family-server.mjs
Restart=on-failure
RestartSec=5
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/familie

[Install]
WantedBy=multi-user.target
EOF
  systemctl daemon-reload
  systemctl enable familie >/dev/null

  echo "==> Logs: keep at most 7 days (they never contain visitor IP addresses)"
  mkdir -p /etc/systemd/journald.conf.d
  printf '[Journal]\nMaxRetentionSec=7day\n' > /etc/systemd/journald.conf.d/familie.conf
  systemctl restart systemd-journald
  if [ -f /opt/familie/app/server/family-server.mjs ]; then systemctl restart familie; fi
  echo "Install finished."
}

publish() {
  local dns origin
  dns="$(tailscale status --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const n=JSON.parse(s).Self?.DNSName||"";console.log(n.replace(/\.$/,""))})')"
  [ -n "$dns" ] || { echo "Run 'tailscale up --ssh --hostname familie' first." >&2; exit 1; }
  origin="https://$dns"
  sed -i "s#^PUBLIC_ORIGIN=.*#PUBLIC_ORIGIN=$origin#" "$ENV_FILE"
  echo "==> Public site (Tailscale Funnel): $origin/"
  tailscale funnel --bg 8080
  echo "==> Review API, tailnet only (Tailscale Serve): $origin:8443/admin/suggestions"
  tailscale serve --bg --https=8443 http://127.0.0.1:8081
  if [ -f /opt/familie/app/server/family-server.mjs ]; then systemctl restart familie
  else echo "Now deploy the site from your PC: npm run deploy:home"; fi
  cat <<EOF

Put these into config/production.json on your PC (then run release:prepare):
  "suggestionsApiUrl": "$origin/api/suggestions",
  "adminApiUrl": "$origin:8443/admin/suggestions",
  "adminAuth": { "mode": "key" }
EOF
}

case "${1:-}" in
  install) install_all ;;
  publish) publish ;;
  show-secrets) grep -E '^(SUBMISSION_ACCESS_CODE|ADMIN_KEY)=' "$ENV_FILE" ;;
  status) systemctl --no-pager status familie || true; tailscale funnel status || true; tailscale serve status || true ;;
  *) echo "Usage: familie-setup.sh install|publish|show-secrets|status" >&2; exit 2 ;;
esac
