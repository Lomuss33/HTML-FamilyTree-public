// Home server for the family tree: runs on your own machine (for example a
// small Proxmox container) with Node.js built-ins only. Two listeners, both on
// 127.0.0.1, published by Tailscale:
//
//   public (default 8080) -> Tailscale Funnel, the internet address
//     GET  the released static site (the tree stays encrypted in the browser)
//     POST /api/suggestions  guest suggestions (access code, consent, rate limit)
//
//   review (default 8081) -> Tailscale Serve, your tailnet only
//     GET/PATCH /admin/suggestions[/{id}]  needs the administrator key
//
// No access logs and no IP addresses are written. Suggestions are files in
// DATA_DIR and are deleted automatically when their retention period ends.
// The maintainer editing tools are never part of this server.
import http from "node:http";
import path from "node:path";
import { createHash, timingSafeEqual } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHandler as createSubmitHandler } from "../api/src/submit-suggestion.mjs";
import { createAdminSuggestionsHandler } from "../api/src/admin-suggestions.mjs";
import { createFileStore } from "./file-store.mjs";

const MIME = new Map([
  [".html", "text/html; charset=utf-8"], [".js", "text/javascript; charset=utf-8"], [".mjs", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"], [".json", "application/json; charset=utf-8"], [".svg", "image/svg+xml"],
  [".png", "image/png"], [".webmanifest", "application/manifest+json"], [".woff2", "font/woff2"], [".txt", "text/plain; charset=utf-8"]
]);
const MAX_BODY_BYTES = 64 * 1024;
const ADMIN_CLIENT_ID = "home-server";
const ADMIN_ROUTE = /^\/admin\/suggestions(?:\/([^/]+))?$/;

export async function createFamilyServer({
  siteDir, dataDir, appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  accessCode, adminKey, publicOrigin, retentionDays = 90,
  rateLimit = {}, maxStored = 2000,
  logger = quietLogger(), now = () => Date.now()
}) {
  if (typeof adminKey !== "string" || adminKey.length < 32) throw new Error("ADMIN_KEY must be at least 32 characters.");
  if (typeof publicOrigin !== "string" || new URL(publicOrigin).origin !== publicOrigin) throw new Error("PUBLIC_ORIGIN must be an origin such as https://familie.example.ts.net");
  const site = await loadSite(siteDir);
  const store = createFileStore({ directory: path.join(dataDir, "suggestions"), now });
  const readJson = async relative => JSON.parse(await readFile(path.join(appDir, relative), "utf8"));
  const allowlist = await readJson("api/generated/public-anchor-allowlist.json");
  const revision = await readJson("api/generated/canonical-revision.json");

  const submit = createSubmitHandler({
    accessCode, retentionDays, anchorAllowlist: allowlist, logger, now: () => new Date(now()),
    putSuggestion: item => store.put(item)
  });
  const review = createAdminSuggestionsHandler({
    expectedClientId: ADMIN_CLIENT_ID, revision, store, logger, now: () => new Date(now())
  });
  const adminDigest = digest(adminKey);
  // Global limits, so no visitor IP address is ever needed or stored:
  //   max          accepted suggestions per window (stops inbox flooding)
  //   maxAttempts  all submission attempts per window (stops guessing the access
  //                code). Only rejected attempts count toward it beyond "max", so
  //                a stranger sending junk cannot use up the relatives' quota.
  const limits = { max: 30, maxAttempts: 200, windowMs: 60 * 60 * 1000, ...rateLimit };
  let window = { start: now(), accepted: 0, attempts: 0 };

  async function handlePublic(request, response) {
    const pathname = safePath(request.url);
    if (pathname === null) return sendJson(response, 400, { error: "Invalid request" });
    if (pathname === "/api/suggestions") {
      if (request.method === "OPTIONS") return send(response, 204, "", { Allow: "POST, OPTIONS" });
      if (request.method !== "POST") return sendJson(response, 405, { error: "Method not allowed" });
      if (request.headers.origin && request.headers.origin !== publicOrigin) return sendJson(response, 403, { error: "Forbidden" });
      if (now() - window.start >= limits.windowMs) window = { start: now(), accepted: 0, attempts: 0 };
      if (window.accepted >= limits.max || window.attempts >= limits.maxAttempts) {
        return sendJson(response, 429, { error: "Too many suggestions right now. Try again later." }, { "Retry-After": String(Math.ceil((window.start + limits.windowMs - now()) / 1000)) });
      }
      if (await store.count() >= maxStored) return sendJson(response, 503, { error: "The suggestion inbox is full. Try again later." });
      window.attempts += 1;
      const body = await readBody(request);
      if (body === null) return sendJson(response, 413, { error: "Payload too large" });
      const result = await submit({ body, isBase64Encoded: false, requestContext: { requestId: "home" } });
      if (result.statusCode >= 200 && result.statusCode < 300) window.accepted += 1;
      return sendLambda(response, result);
    }
    if (pathname.startsWith("/api/") || pathname.startsWith("/admin/")) return sendJson(response, 404, { error: "Not found" });
    if (!["GET", "HEAD"].includes(request.method)) return sendJson(response, 405, { error: "Method not allowed" });
    const file = site.get(pathname === "/" ? "/index.html" : pathname);
    if (!file) return send(response, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
    if (request.headers["if-none-match"] === file.etag) return send(response, 304, "", { ETag: file.etag, "Cache-Control": "no-cache" });
    response.writeHead(200, {
      ...securityHeaders(), "Content-Type": file.type, "Content-Length": file.body.length, ETag: file.etag,
      // Always revalidate: a release must reach every relative on the next visit.
      "Cache-Control": "no-cache"
    });
    response.end(request.method === "HEAD" ? undefined : file.body);
  }

  async function handleReview(request, response) {
    const cors = { "Access-Control-Allow-Origin": publicOrigin, Vary: "Origin" };
    const pathname = safePath(request.url);
    const match = pathname === null ? null : ADMIN_ROUTE.exec(pathname);
    if (!match) return sendJson(response, 404, { error: "Not found" }, cors);
    if (request.headers.origin && request.headers.origin !== publicOrigin) return sendJson(response, 403, { error: "Forbidden" });
    if (request.method === "OPTIONS") {
      return send(response, 204, "", { ...cors, "Access-Control-Allow-Methods": "GET, PATCH",
        "Access-Control-Allow-Headers": "authorization, content-type, accept", "Access-Control-Max-Age": "600" });
    }
    const key = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1] ?? "";
    if (!key || !timingSafeEqual(digest(key), adminDigest)) return sendJson(response, 401, { error: "Authentication required" }, cors);
    const id = match[1];
    let routeKey;
    if (request.method === "GET") routeKey = id ? "GET /admin/suggestions/{id}" : "GET /admin/suggestions";
    else if (request.method === "PATCH" && id) routeKey = "PATCH /admin/suggestions/{id}";
    else return sendJson(response, 405, { error: "Method not allowed" }, cors);
    const body = request.method === "PATCH" ? await readBody(request) : undefined;
    if (body === null) return sendJson(response, 413, { error: "Payload too large" }, cors);
    const query = Object.fromEntries(new URL(request.url, "http://localhost").searchParams);
    return sendLambda(response, await review({
      routeKey, body, isBase64Encoded: false,
      pathParameters: id ? { id: decodeURIComponent(id) } : undefined,
      queryStringParameters: Object.keys(query).length ? query : undefined,
      requestContext: { requestId: "home", authorizer: { jwt: { claims: { sub: "home-admin", token_use: "access", client_id: ADMIN_CLIENT_ID } } } }
    }), cors);
  }

  const wrap = handler => (request, response) => {
    handler(request, response).catch(() => {
      logger.error("home_server_request_failed");
      if (!response.headersSent) sendJson(response, 500, { error: "Request failed" });
      else response.destroy();
    });
  };
  const publicServer = http.createServer(wrap(handlePublic));
  const reviewServer = http.createServer(wrap(handleReview));
  for (const server of [publicServer, reviewServer]) { server.headersTimeout = 10000; server.requestTimeout = 15000; }
  return { publicServer, reviewServer, store };
}

async function loadSite(siteDir) {
  const files = new Map();
  async function walk(directory, prefix) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(full, prefix + entry.name + "/");
      else if (entry.isFile()) {
        const body = await readFile(full);
        files.set("/" + prefix + entry.name, {
          body, type: MIME.get(path.extname(entry.name)) ?? "application/octet-stream",
          etag: '"' + createHash("sha256").update(body).digest("base64url").slice(0, 32) + '"'
        });
      }
    }
  }
  if (!(await stat(siteDir)).isDirectory()) throw new Error("SITE_DIR is not a directory.");
  await walk(siteDir, "");
  if (!files.has("/index.html")) throw new Error("SITE_DIR has no index.html. Deploy a built release first.");
  return files;
}

function safePath(url) {
  let pathname;
  try { pathname = decodeURIComponent(String(url ?? "/").split("?")[0]); } catch { return null; }
  if (!pathname.startsWith("/") || pathname.includes("\\") || pathname.includes("\0")
    || pathname.split("/").some(part => part === ".." || part === ".")) return null;
  return pathname;
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    if (Number(request.headers["content-length"]) > MAX_BODY_BYTES) { request.resume(); return resolve(null); }
    const chunks = [];
    let size = 0;
    request.on("data", chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) { request.removeAllListeners("data"); request.resume(); resolve(null); }
      else chunks.push(chunk);
    });
    request.once("end", () => { if (size <= MAX_BODY_BYTES) resolve(Buffer.concat(chunks).toString("utf8")); });
    request.once("error", reject);
  });
}

function digest(value) {
  return createHash("sha256").update(String(value), "utf8").digest();
}

function securityHeaders() {
  return {
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'", "Cross-Origin-Opener-Policy": "same-origin",
    "Strict-Transport-Security": "max-age=31536000", "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
  };
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, { ...securityHeaders(), ...headers });
  response.end(body);
}

function sendJson(response, status, payload, headers = {}) {
  send(response, status, JSON.stringify(payload), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
}

function sendLambda(response, result, headers = {}) {
  send(response, result.statusCode, result.body ?? "", { ...result.headers, ...headers });
}

/** The request handlers log only fixed categories and request ids; keep even those short. */
function quietLogger() {
  return { info() {}, error: (...args) => console.error(typeof args[0] === "string" ? args[0] : "home_server_error") };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const env = process.env;
  try {
    const appDir = env.APP_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const { publicServer, reviewServer, store } = await createFamilyServer({
      appDir, siteDir: env.SITE_DIR ?? path.join(appDir, "site"), dataDir: env.DATA_DIR ?? "/var/lib/familie",
      accessCode: env.SUBMISSION_ACCESS_CODE, adminKey: env.ADMIN_KEY, publicOrigin: env.PUBLIC_ORIGIN,
      retentionDays: Number(env.SUGGESTION_RETENTION_DAYS ?? 90)
    });
    const purge = async () => {
      try { const removed = await store.purgeExpired(); if (removed) console.log("Deleted " + removed + " expired suggestion(s)."); }
      catch { console.error("home_server_purge_failed"); }
    };
    await purge();
    setInterval(purge, 60 * 60 * 1000).unref();
    const publicPort = Number(env.PUBLIC_PORT ?? 8080), reviewPort = Number(env.REVIEW_PORT ?? 8081);
    publicServer.listen(publicPort, "127.0.0.1", () => console.log("Family site on 127.0.0.1:" + publicPort + " (publish with Tailscale Funnel)"));
    reviewServer.listen(reviewPort, "127.0.0.1", () => console.log("Review API on 127.0.0.1:" + reviewPort + " (publish with Tailscale Serve, tailnet only)"));
  } catch (error) {
    console.error("HOME_SERVER_START_FAILED", error instanceof Error ? error.message : "Startup failed.");
    process.exitCode = 1;
  }
}
