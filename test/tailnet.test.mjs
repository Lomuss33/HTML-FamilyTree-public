import assert from "node:assert/strict";
import test from "node:test";
import http from "node:http";
import https from "node:https";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { X509Certificate } from "node:crypto";
import { createLocalServer } from "../scripts/local-server.mjs";
import { parseTailnetStatus, tailnetCertificate, tailnetHosts } from "../scripts/lib/tailnet.mjs";
import { createProject } from "./helpers/project.mjs";

const run = promisify(execFile);
const tailnet = { dnsName: "family-pc.example.ts.net", shortName: "family-pc", ip: "100.64.0.7" };
const haveOpenssl = await run("openssl", ["version"]).then(() => true, () => false);
const noTailscale = async (command, args, options) => {
  if (command === "tailscale") throw new Error("tailscale cert unavailable");
  return run(command, args, options);
};

test("tailnet status parsing accepts only a DNS name and a Tailscale IPv4 address", () => {
  assert.deepEqual(parseTailnetStatus({ Self: { DNSName: "Family-PC.example.ts.net.", TailscaleIPs: ["fd7a::1", "100.64.0.7"] } }), tailnet);
  for (const Self of [{ DNSName: "", TailscaleIPs: ["100.64.0.7"] }, { DNSName: "pc.example.ts.net.", TailscaleIPs: ["192.168.0.2"] }, {}]) {
    assert.throws(() => parseTailnetStatus({ Self }), { code: "TAILNET_UNAVAILABLE" });
  }
  assert.deepEqual(tailnetHosts(tailnet, 4443), ["family-pc.example.ts.net:4443", "family-pc:4443", "100.64.0.7:4443"]);
});

test("self-signed fallback covers the tailnet names and is reused", { skip: !haveOpenssl && "openssl unavailable" }, async t => {
  const { paths } = await createProject(t, { site: true });
  const logger = { warn() {} };
  const first = await tailnetCertificate(paths, tailnet, { exec: noTailscale, logger });
  assert.equal(first.trusted, false);
  const certificate = new X509Certificate(first.cert);
  assert.ok(certificate.checkHost(tailnet.dnsName));
  assert.ok(certificate.checkIP(tailnet.ip));
  const second = await tailnetCertificate(paths, tailnet, { exec: noTailscale, logger });
  assert.deepEqual(second.cert, first.cert);
  await assert.rejects(tailnetCertificate(paths, tailnet, { certFile: "only-one.crt" }), { code: "TLS_FILES_INCOMPLETE" });
});

test("tailnet hosts work only over TLS and keep exact Origin checks", { skip: !haveOpenssl && "openssl unavailable" }, async t => {
  const { paths } = await createProject(t, { site: true });
  const tls = await tailnetCertificate(paths, tailnet, { exec: noTailscale, logger: { warn() {} } });
  // Port is fixed after listen; hosts are configured for that exact port.
  const probe = https.createServer();
  await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));

  const app = await createLocalServer({ root: paths.root, logger: { error() {} }, remoteHosts: tailnetHosts(tailnet, port) });
  const secure = https.createServer({ key: tls.key, cert: tls.cert }, app.listener);
  await new Promise(resolve => app.server.listen(0, "127.0.0.1", resolve));
  await new Promise(resolve => secure.listen(port, "127.0.0.1", resolve));
  t.after(async () => {
    for (const server of [app.server, secure]) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  });

  const request = (target, requestPath, { host, method = "GET", headers = {}, body } = {}) => new Promise((resolve, reject) => {
    const client = target === "tls" ? https : http;
    const options = { hostname: "127.0.0.1", port: target === "tls" ? port : app.server.address().port, path: requestPath, method,
      headers: { Host: host, ...headers }, rejectUnauthorized: false };
    const outgoing = client.request(options, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    outgoing.on("error", reject);
    outgoing.end(body);
  });

  const name = tailnet.dnsName + ":" + port;
  assert.equal((await request("tls", "/", { host: name })).status, 200);
  assert.equal((await request("tls", "/", { host: tailnet.ip + ":" + port })).status, 200);
  assert.equal((await request("tls", "/", { host: "evil.example:" + port })).status, 403);
  assert.equal((await request("tls", "/", { host: "localhost:" + port })).status, 403, "loopback names are not valid on the TLS listener");
  assert.equal((await request("plain", "/", { host: name })).status, 403, "tailnet names are not valid over plain HTTP");
  assert.equal((await request("plain", "/", { host: "127.0.0.1:" + app.server.address().port })).status, 200);

  const status = JSON.parse((await request("tls", "/api/status", { host: name })).body);
  const headers = { "Content-Type": "application/json", "X-Family-Local-Token": status.csrfToken };
  const body = JSON.stringify({ password: "wrong password", payloadDigest: status.payloadDigest });
  const insecureOrigin = await request("tls", "/api/session", { host: name, method: "POST", body, headers: { ...headers, Origin: "http://" + name } });
  assert.equal(insecureOrigin.status, 403);
  assert.equal(JSON.parse(insecureOrigin.body).code, "INVALID_ORIGIN");
  const exactOrigin = await request("tls", "/api/session", { host: name, method: "POST", body, headers: { ...headers, Origin: "https://" + name } });
  assert.notEqual(JSON.parse(exactOrigin.body).code, "INVALID_ORIGIN");
  assert.notEqual(JSON.parse(exactOrigin.body).code, "INVALID_HOST");
});
