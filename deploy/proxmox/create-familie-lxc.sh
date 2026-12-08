#!/usr/bin/env bash
# Creates the "familie" container for the family tree home server.
#
# WHERE: the Proxmox host shell (pve-1 web UI > pve-1 > Shell, or SSH), as root.
# WHY:   a small, unprivileged, isolated container: if anything in it were ever
#        compromised, it cannot reach the rest of your homelab or your files.
#
# Usage (copy this file and familie-setup.sh to the host first, same folder):
#   bash create-familie-lxc.sh
# Optional overrides: CTID=123 STORAGE=local-lvm TEMPLATE_STORAGE=local BRIDGE=vmbr0 bash create-familie-lxc.sh
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CTID="${CTID:-$(pvesh get /cluster/nextid)}"
STORAGE="${STORAGE:-local-lvm}"
TEMPLATE_STORAGE="${TEMPLATE_STORAGE:-local}"
BRIDGE="${BRIDGE:-vmbr0}"

[ -f "$HERE/familie-setup.sh" ] || { echo "Put familie-setup.sh next to this script first." >&2; exit 1; }
if pct list | awk 'NR>1 {print $NF}' | grep -qx familie; then
  echo "A container named 'familie' already exists. Remove or rename it first." >&2; exit 1
fi

echo "==> Finding the newest Debian template"
pveam update >/dev/null
TEMPLATE="$(pveam available --section system | awk '{print $2}' | grep -E '^debian-13-standard_.*_amd64\.tar\.(zst|gz|xz)$' | sort -V | tail -1 || true)"
[ -n "$TEMPLATE" ] || TEMPLATE="$(pveam available --section system | awk '{print $2}' | grep -E '^debian-12-standard_.*_amd64\.tar\.(zst|gz|xz)$' | sort -V | tail -1)"
pveam list "$TEMPLATE_STORAGE" | grep -q "$TEMPLATE" || pveam download "$TEMPLATE_STORAGE" "$TEMPLATE"

echo "==> Creating container $CTID (unprivileged, 1 CPU, 512 MB RAM, 4 GB disk)"
pct create "$CTID" "$TEMPLATE_STORAGE:vztmpl/$TEMPLATE" \
  --hostname familie --unprivileged 1 --features nesting=1 \
  --cores 1 --memory 512 --swap 256 --rootfs "$STORAGE:4" \
  --net0 "name=eth0,bridge=$BRIDGE,ip=dhcp,firewall=1" \
  --onboot 1 --ostype debian --description "Family tree home server (public via Tailscale Funnel)"

echo "==> Allowing the Tailscale network device inside the container"
cat >> "/etc/pve/lxc/$CTID.conf" <<'EOF'
lxc.cgroup2.devices.allow: c 10:200 rwm
lxc.mount.entry: /dev/net/tun dev/net/tun none bind,create=file
EOF

echo "==> Blocking all incoming LAN traffic to the container (Tailscale only needs outgoing)"
cat > "/etc/pve/firewall/$CTID.fw" <<'EOF'
[OPTIONS]
enable: 1
policy_in: DROP
EOF

pct start "$CTID"
echo "==> Waiting for the network"
for _ in $(seq 1 30); do pct exec "$CTID" -- getent hosts deb.debian.org >/dev/null 2>&1 && break; sleep 2; done

pct push "$CTID" "$HERE/familie-setup.sh" /usr/local/sbin/familie-setup.sh --perms 0755
pct exec "$CTID" -- /usr/local/sbin/familie-setup.sh install

cat <<EOF

Container $CTID is ready. Next, still on this host shell:

  pct exec $CTID -- tailscale up --ssh --hostname familie
      (opens a login link: sign in with your Tailscale account)
  pct exec $CTID -- familie-setup.sh publish
      (turns on the public address and the private review address)
  pct exec $CTID -- familie-setup.sh show-secrets
      (the guest access code and your administrator key)

Proxmox backups of this container: keep them no longer than 90 days
(Datacenter > Backup > job > Retention), so deleted suggestions do not live on.
EOF
