# Home server (Proxmox + Tailscale)

Free hosting on your own hardware. A small container serves the released site
and stores guest suggestions; Tailscale publishes it. No cloud account, no
open router port, no costs.

```text
relatives (internet) ──https──▶ Tailscale Funnel ──▶ familie container :8080
                                                     site + POST /api/suggestions
you (tailnet only)   ──https──▶ Tailscale Serve :8443 ─▶ familie container :8081
                                                     review API (administrator key)
```

What lives where:

| Place | Contents |
|---|---|
| Your PC | `private/family.json` (the only readable copy), the editor, `npm run deploy:home` |
| `familie` container | The released site (tree encrypted), suggestions (90 days), secrets in `/etc/familie/server.env` |
| Tailscale | Forwards encrypted traffic only; it cannot read it |

## One-time setup

### 1. Create the container. Where: the Proxmox host shell (`pve-1` › Shell)

Download both scripts from the public repository, read them, then run:

```bash
mkdir -p /root/familie && cd /root/familie
curl -fsSLO https://raw.githubusercontent.com/Lomuss33/HTML-FamilyTree-public/main/deploy/proxmox/create-familie-lxc.sh
curl -fsSLO https://raw.githubusercontent.com/Lomuss33/HTML-FamilyTree-public/main/deploy/proxmox/familie-setup.sh
less create-familie-lxc.sh familie-setup.sh
bash create-familie-lxc.sh
```

If your container disk storage is not `local-lvm` (see `pvesm status`), run
`STORAGE=<name> bash create-familie-lxc.sh` instead.

Why: it creates an unprivileged Debian container (1 CPU, 512 MB RAM, 4 GB
disk) that starts on boot, blocks incoming LAN traffic, and installs Node.js
24 LTS, Tailscale, the service, automatic security updates and 7-day log
retention. It prints the container number (CTID) at the end.

### 2. Join your tailnet. Where: the Proxmox host shell

```bash
pct exec <CTID> -- tailscale up --ssh --hostname familie
```

Open the printed link and sign in. `--ssh` lets your PC deploy to it with
Tailscale SSH, without passwords or keys.

### 3. Turn on the addresses. Where: the Proxmox host shell

```bash
pct exec <CTID> -- familie-setup.sh publish
pct exec <CTID> -- familie-setup.sh show-secrets
```

If Tailscale says Funnel or HTTPS is not enabled, open the link it prints and
allow it (admin console › Access controls / DNS › HTTPS certificates).
`show-secrets` prints the **guest access code** (give it to relatives with the
link) and your **administrator key** (keep it in your password manager).

### 4. Point the site at it. Where: your PC, in this repository

`publish` prints three values. They must match `config/production.json`
(`suggestionsApiUrl`, `adminApiUrl`, `adminAuth: {"mode": "key"}`). If they
already match, just run `npm run deploy:home`. If not, update the config, then:

```bash
FAMILY_TREE_PASSWORD='…' npm run release:prepare
npm run deploy:home
```

`deploy:home` connects as `root@familie` with Tailscale SSH. If it is refused,
allow it in the Tailscale admin console › Access controls (an `ssh` rule for
your user to `autogroup:self` with `root` in `users`; the default policy has it).

### 5. Proxmox backups

Datacenter › Backup › your job › Retention: keep backups of this container
no longer than 90 days, so deleted suggestions do not live on in old backups.

## Every release

```bash
FAMILY_TREE_PASSWORD='…' npm run release:prepare   # after saving changes
npm run deploy:home                                 # copies the verified release
```

`deploy:home` refuses to send anything that is not the release you verified
with the password, and refuses if the server's address differs from the
config. The previous version stays as `/opt/familie/app.old` for rollback.

## Reviewing suggestions

Open the site on a device in your tailnet, unlock the tree, press **Review**
and enter the administrator key. The key stays in that browser tab only.
From outside your tailnet the review service is unreachable.

On the container (from the Proxmox host shell, `pct exec <CTID> -- …`):

```bash
cd /opt/familie/app
DATA_DIR=/var/lib/familie node server/suggestions-cli.mjs count
DATA_DIR=/var/lib/familie node server/suggestions-cli.mjs erase --id <id> --yes   # an erasure request
DATA_DIR=/var/lib/familie node server/suggestions-cli.mjs erase --all --yes       # empty the inbox
```

## Privacy facts

- Suggestions are deleted automatically 90 days after they arrive (checked hourly).
- The server writes no access logs and never stores visitor IP addresses, so
  the limits are global: at most 30 accepted suggestions and 200 attempts per
  hour. Wrong access codes do not use up the relatives' quota. System logs are
  kept 7 days.
- The family tree itself stays encrypted end to end: the server only ever
  holds the encrypted file. Its strength is the family password, so use a
  long passphrase before real data goes in.
- When the container is off, the site is offline. Nothing else is affected.

## Updates

Debian security updates install automatically. Node.js comes from nodejs.org,
so update it a few times a year with `pct exec <CTID> -- familie-setup.sh install`
(keeps your secrets and the deployed site).
