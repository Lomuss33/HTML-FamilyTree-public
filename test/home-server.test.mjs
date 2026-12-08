import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createFamilyServer } from "../server/family-server.mjs";
import { createFileStore } from "../server/file-store.mjs";
import { runSuggestionsCommand } from "../server/suggestions-cli.mjs";
import { createKeyAuthClient } from "../assets/admin/key-auth-client.js";
import { validateRuntimeConfig } from "../scripts/lib/publication.mjs";
import { REPOSITORY_ROOT } from "../scripts/lib/project-paths.mjs";

const ORIGIN = "https://familie.fictional-tailnet.ts.net";
const ADMIN_KEY = "k".repeat(40);
const CODE = "fictional-access-code";

async function start(t, options = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), "family-home-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const siteDir = path.join(root, "site");
  await mkdir(path.join(siteDir, "assets"), { recursive: true });
  await writeFile(path.join(siteDir, "index.html"), "<!doctype html><title>Fictional</title>");
  await writeFile(path.join(siteDir, "assets/app.js"), "console.log(1);");
  const dataDir = path.join(root, "data");
  const created = await createFamilyServer({ siteDir, dataDir, appDir: REPOSITORY_ROOT, accessCode: CODE, adminKey: ADMIN_KEY,
    publicOrigin: ORIGIN, ...options });
  const listen = server => new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve("http://127.0.0.1:" + server.address().port)));
  const publicUrl = await listen(created.publicServer);
  const reviewUrl = await listen(created.reviewServer);
  t.after(() => { created.publicServer.close(); created.reviewServer.close(); });
  return { ...created, publicUrl, reviewUrl, dataDir };
}

const suggestion = (extra = {}) => JSON.stringify({ schemaVersion: 1, type: "text", privacyConsent: true, accessCode: CODE,
  submitterName: "Fictional Guest", email: "", relationship: "", message: "A fictional correction.", ...extra });
const post = (url, body, headers = {}) => fetch(url + "/api/suggestions", { method: "POST", body, headers: { "Content-Type": "application/json", Origin: ORIGIN, ...headers } });
const admin = (url, route = "", init = {}) => fetch(url + "/admin/suggestions" + route, { ...init, headers: { Authorization: "Bearer " + ADMIN_KEY, ...init.headers } });

test("serves only the released site with revalidation and safe headers", async t => {
  const { publicUrl } = await start(t);
  const page = await fetch(publicUrl + "/");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-type"), /text\/html/);
  assert.equal(page.headers.get("cache-control"), "no-cache");
  assert.equal(page.headers.get("x-frame-options"), "DENY");
  assert.equal((await fetch(publicUrl + "/", { headers: { "If-None-Match": page.headers.get("etag") } })).status, 304);
  assert.equal((await fetch(publicUrl + "/assets/app.js")).status, 200);
  // Raw request: fetch() would normalize the dot segments before sending.
  const raw = await new Promise((resolve, reject) => http.get(publicUrl + "/", { path: "/assets/%2e%2e/%2e%2e/package.json" }, response => { response.resume(); resolve(response.statusCode); }).on("error", reject));
  assert.equal(raw, 400);
  assert.equal((await fetch(publicUrl + "/private/family.json")).status, 404);
  assert.equal((await fetch(publicUrl + "/admin/suggestions", { headers: { Authorization: "Bearer " + ADMIN_KEY } })).status, 404);
  assert.equal((await fetch(publicUrl + "/api/save", { method: "POST", body: "{}" })).status, 404);
});

test("guest suggestions need the access code, consent and the site origin, and are stored privately", async t => {
  const { publicUrl, dataDir } = await start(t);
  assert.equal((await post(publicUrl, suggestion({ accessCode: "wrong" }))).status, 403);
  assert.equal((await post(publicUrl, suggestion({ privacyConsent: false }))).status, 400);
  assert.equal((await post(publicUrl, suggestion(), { Origin: "https://elsewhere.example" })).status, 403);
  assert.equal((await post(publicUrl, "x".repeat(70 * 1024))).status, 413);
  const created = await post(publicUrl, suggestion());
  assert.equal(created.status, 201);
  const { id } = await created.json();
  const directory = path.join(dataDir, "suggestions");
  // Unix permissions only: the server runs on Linux; Windows has no POSIX modes.
  if (process.platform !== "win32") {
    assert.equal((await stat(directory)).mode & 0o777, 0o700);
    assert.equal((await stat(path.join(directory, id + ".json"))).mode & 0o777, 0o600);
  }
});

test("a global rate limit stops floods without recording visitor addresses", async t => {
  const { publicUrl } = await start(t, { rateLimit: { max: 2, windowMs: 60_000 } });
  // Junk from strangers does not use up the relatives' quota.
  for (let i = 0; i < 5; i += 1) assert.equal((await post(publicUrl, suggestion({ accessCode: "wrong" }))).status, 403);
  assert.equal((await post(publicUrl, suggestion())).status, 201);
  assert.equal((await post(publicUrl, suggestion())).status, 201);
  const limited = await post(publicUrl, suggestion());
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
});

test("guessing the access code is capped by a global attempt limit", async t => {
  let clock = Date.parse("2026-01-01T00:00:00Z");
  const { publicUrl } = await start(t, { rateLimit: { maxAttempts: 3, windowMs: 60_000 }, now: () => clock });
  for (let i = 0; i < 3; i += 1) assert.equal((await post(publicUrl, suggestion({ accessCode: "guess-" + i }))).status, 403);
  assert.equal((await post(publicUrl, suggestion())).status, 429);
  clock += 60_000;
  assert.equal((await post(publicUrl, suggestion())).status, 201);
});

test("the review API needs the administrator key and the site origin, and reuses the review handler", async t => {
  const { publicUrl, reviewUrl } = await start(t);
  const { id } = await (await post(publicUrl, suggestion())).json();
  assert.equal((await fetch(reviewUrl + "/admin/suggestions")).status, 401);
  assert.equal((await admin(reviewUrl, "", { headers: { Authorization: "Bearer " + "x".repeat(40) } })).status, 401);
  assert.equal((await admin(reviewUrl, "", { headers: { Origin: "https://elsewhere.example" } })).status, 403);
  const preflight = await fetch(reviewUrl + "/admin/suggestions/" + id, { method: "OPTIONS", headers: { Origin: ORIGIN } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), ORIGIN);
  const list = await (await admin(reviewUrl, "?status=pending")).json();
  assert.deepEqual(list.items.map(item => item.id), [id]);
  const reviewed = await admin(reviewUrl, "/" + id, { method: "PATCH", headers: { "Content-Type": "application/json", Origin: ORIGIN },
    body: JSON.stringify({ status: "rejected", reviewerNote: "" }) });
  assert.equal(reviewed.status, 200);
  assert.equal(reviewed.headers.get("access-control-allow-origin"), ORIGIN);
  assert.equal((await reviewed.json()).suggestion.status, "rejected");
  assert.equal((await (await admin(reviewUrl, "?status=pending")).json()).items.length, 0);
});

test("expired suggestions are hidden and purged; the CLI erases on request only", async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "family-store-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  let clock = Date.parse("2026-01-01T00:00:00Z");
  const store = createFileStore({ directory: path.join(directory, "suggestions"), now: () => clock });
  const id = "11111111-1111-4111-8111-111111111111", other = "22222222-2222-4222-8222-222222222222";
  await store.put({ id, status: "pending", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", expiresAt: clock / 1000 + 60 });
  await store.put({ id: other, status: "pending", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", expiresAt: clock / 1000 + 100 * 365 * 86400 });
  clock += 120_000;
  assert.equal(await store.get(id), null);
  assert.equal(await store.purgeExpired(), 1);
  assert.deepEqual(await readdir(path.join(directory, "suggestions")), [other + ".json"]);
  const lines = [];
  await runSuggestionsCommand(["erase", "--all"], { dataDir: directory, print: line => lines.push(line) });
  assert.match(lines.at(-1), /dryRun/);
  await runSuggestionsCommand(["erase", "--id", other, "--yes"], { dataDir: directory, print: line => lines.push(line) });
  assert.deepEqual(JSON.parse(lines.at(-1)), { matched: 1, deleted: 1 });
  assert.equal(lines.join("\n").includes("Fictional"), false);
});

test("key sign-in keeps the administrator key in this tab only", async () => {
  const values = new Map();
  const sessionStore = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  let typed = "short";
  const client = createKeyAuthClient({ readKey: () => typed, sessionStore });
  await assert.rejects(client.beginLogin(), /administrator key/);
  typed = ADMIN_KEY;
  await client.beginLogin();
  assert.equal(client.getAccessToken(), ADMIN_KEY);
  assert.ok(client.getSession());
  client.beginLogout();
  assert.equal(client.getSession(), null);
});

test("runtime config accepts the home-server key mode and nothing extra", () => {
  const config = validateRuntimeConfig({ suggestionsApiUrl: ORIGIN + "/api/suggestions", adminApiUrl: ORIGIN + ":8443/admin/suggestions",
    adminAuth: { mode: "key" }, privacyContactEmail: "contact@fictional-family.de" }, { environment: "production" });
  assert.deepEqual(config.adminAuth, { mode: "key" });
  assert.throws(() => validateRuntimeConfig({ adminApiUrl: ORIGIN + ":8443/admin/suggestions", adminAuth: { mode: "key", secret: "x" } }), /sign-in configuration/);
});
