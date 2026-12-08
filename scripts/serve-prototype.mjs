// Serves the fictional UI prototype (prototype/) for design review.
// Loopback HTTP always; with --tailnet also HTTPS on this machine's Tailscale IP only.
// The prototype contains fictional data only and is never part of the published site.
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { projectPaths, parseArgs, REPOSITORY_ROOT } from "./lib/project-paths.mjs";
import { detectTailnet, tailnetCertificate } from "./lib/tailnet.mjs";

const root = path.join(REPOSITORY_ROOT, "prototype");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
const files = new Set(["index.html", "app.js", "data.js", "family.js", "i18n.js", "styles.css"]);

async function handler(request, response) {
  const name = decodeURIComponent((request.url ?? "/").split(/[?#]/)[0]).replace(/^\/+/, "") || "index.html";
  if (!["GET", "HEAD"].includes(request.method) || !files.has(name)) {
    response.writeHead(404, { "Content-Type": "text/plain" });
    return response.end("Not found");
  }
  const body = await readFile(path.join(root, name));
  response.writeHead(200, { "Content-Type": types[path.extname(name)], "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" });
  response.end(request.method === "HEAD" ? undefined : body);
}
const safe = (request, response) => handler(request, response).catch(() => { response.writeHead(500); response.end(); });

const options = parseArgs(process.argv.slice(2));
const port = Number(options.port ?? 4174);
http.createServer(safe).listen(port, "127.0.0.1", () => console.log("Prototype: http://127.0.0.1:" + port));
if (options.tailnet) {
  const tailnet = await detectTailnet();
  const tlsPort = Number(options["tailnet-port"] ?? 4444);
  const tls = await tailnetCertificate(projectPaths(REPOSITORY_ROOT), tailnet, { certFile: options["tls-cert"], keyFile: options["tls-key"] });
  https.createServer({ key: tls.key, cert: tls.cert }, safe).listen(tlsPort, tailnet.ip, () =>
    console.log("Prototype on tailnet: https://" + tailnet.dnsName + ":" + tlsPort + (tls.trusted ? "" : " (self-signed)")));
}
