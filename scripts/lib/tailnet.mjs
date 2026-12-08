// Opt-in tailnet access for the local editor (npm run dev -- --tailnet).
// Browsers expose Web Crypto only in secure contexts, so the tailnet listener is
// always HTTPS. Certificates stay in the ignored private/tls directory.
import { execFile } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { X509Certificate } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { FamilyWorkflowError, fileExists } from "./project-paths.mjs";

const run = promisify(execFile);
const TAILSCALE_IPV4 = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/;
const DNS_NAME = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** Reads this machine's tailnet DNS name and IPv4 address from the Tailscale CLI. */
export async function detectTailnet({ exec = run } = {}) {
  let status;
  try {
    const { stdout } = await exec("tailscale", ["status", "--self", "--peers=false", "--json"], { timeout: 10000 });
    status = JSON.parse(stdout);
  } catch {
    throw new FamilyWorkflowError("TAILNET_UNAVAILABLE", "Tailscale is not installed, running, or connected.");
  }
  return parseTailnetStatus(status);
}

export function parseTailnetStatus(status) {
  const dnsName = String(status?.Self?.DNSName ?? "").replace(/\.$/, "").toLowerCase();
  const ip = (status?.Self?.TailscaleIPs ?? []).find(value => TAILSCALE_IPV4.test(value));
  if (!DNS_NAME.test(dnsName) || !ip) throw new FamilyWorkflowError("TAILNET_UNAVAILABLE", "Tailscale did not report a tailnet name and IPv4 address.");
  return { dnsName, shortName: dnsName.split(".")[0], ip };
}

/** Exact Host header values the tailnet listener accepts. */
export function tailnetHosts({ dnsName, shortName, ip }, port) {
  return [dnsName, shortName, ip].map(name => name + ":" + port);
}

/**
 * Returns { key, cert, trusted } using, in order: explicit files, a Tailscale
 * (Let's Encrypt) certificate, or a reusable self-signed certificate.
 */
export async function tailnetCertificate(paths, tailnet, { certFile, keyFile, exec = run, logger = console } = {}) {
  if (certFile || keyFile) {
    if (!certFile || !keyFile) throw new FamilyWorkflowError("TLS_FILES_INCOMPLETE", "Pass both --tls-cert and --tls-key.");
    return { cert: await readFile(certFile), key: await readFile(keyFile), trusted: true, source: "files" };
  }
  const directory = path.join(paths.privateDir, "tls");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const tsCert = path.join(directory, tailnet.dnsName + ".crt");
  const tsKey = path.join(directory, tailnet.dnsName + ".key");
  try {
    await exec("tailscale", ["cert", "--cert-file", tsCert, "--key-file", tsKey, tailnet.dnsName], { timeout: 60000 });
    return { cert: await readFile(tsCert), key: await readFile(tsKey), trusted: true, source: "tailscale" };
  } catch {
    logger.warn?.("Tailscale certificate unavailable (enable HTTPS in the tailnet and run `sudo tailscale set --operator=$USER` once). Using a self-signed certificate.");
  }
  const selfCert = path.join(directory, "self-signed.crt");
  const selfKey = path.join(directory, "self-signed.key");
  if (!(await usableSelfSigned(selfCert, selfKey, tailnet))) {
    const names = `DNS:${tailnet.dnsName},DNS:${tailnet.shortName},IP:${tailnet.ip}`;
    try {
      await exec("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "90", "-keyout", selfKey, "-out", selfCert,
        "-subj", "/CN=" + tailnet.dnsName, "-addext", "subjectAltName=" + names], { timeout: 60000 });
    } catch {
      throw new FamilyWorkflowError("TLS_UNAVAILABLE", "No certificate could be created. Install OpenSSL or pass --tls-cert and --tls-key.");
    }
  }
  return { cert: await readFile(selfCert), key: await readFile(selfKey), trusted: false, source: "self-signed" };
}

async function usableSelfSigned(certFile, keyFile, tailnet) {
  if (!(await fileExists(certFile)) || !(await fileExists(keyFile))) return false;
  try {
    const certificate = new X509Certificate(await readFile(certFile));
    const renewBy = Date.now() + 7 * 24 * 60 * 60 * 1000;
    return new Date(certificate.validTo).getTime() > renewBy
      && certificate.checkHost(tailnet.dnsName) !== undefined && certificate.checkIP(tailnet.ip) !== undefined;
  } catch { return false; }
}

// Opt-in home-network access (npm run dev -- --lan): HTTPS on this machine's
// private LAN IPv4 addresses only, with a reusable self-signed certificate.
const PRIVATE_LAN_IPV4 = /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/;

/** Private IPv4 addresses on physical interfaces (skips loopback, Docker bridges and Tailscale). */
export function detectLan(interfaces = os.networkInterfaces()) {
  const ips = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    if (/^(lo|docker|br-|veth|virbr|tailscale|tun|wg)/.test(name)) continue;
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal && PRIVATE_LAN_IPV4.test(entry.address)) ips.push(entry.address);
    }
  }
  if (!ips.length) throw new FamilyWorkflowError("LAN_UNAVAILABLE", "No private home-network IPv4 address was found.");
  return { ips, hostname: os.hostname().toLowerCase() };
}

export function lanHosts({ ips }, port) {
  return ips.map(ip => ip + ":" + port);
}

export async function lanCertificate(paths, lan, { exec = run } = {}) {
  const directory = path.join(paths.privateDir, "tls");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const certFile = path.join(directory, "lan-self-signed.crt");
  const keyFile = path.join(directory, "lan-self-signed.key");
  let usable = false;
  if (await fileExists(certFile) && await fileExists(keyFile)) {
    try {
      const certificate = new X509Certificate(await readFile(certFile));
      usable = new Date(certificate.validTo).getTime() > Date.now() + 7 * 24 * 60 * 60 * 1000
        && lan.ips.every(ip => certificate.checkIP(ip) !== undefined);
    } catch { usable = false; }
  }
  if (!usable) {
    try {
      await exec("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "90", "-keyout", keyFile, "-out", certFile,
        "-subj", "/CN=family-tree-lan", "-addext", "subjectAltName=" + lan.ips.map(ip => "IP:" + ip).join(",")], { timeout: 60000 });
    } catch {
      throw new FamilyWorkflowError("TLS_UNAVAILABLE", "No certificate could be created. Install OpenSSL.");
    }
  }
  return { cert: await readFile(certFile), key: await readFile(keyFile) };
}
