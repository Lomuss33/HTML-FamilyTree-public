import assert from "node:assert/strict";
import test from "node:test";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createProject } from "./helpers/project.mjs";
import { applyContentSecurityPolicy, buildSite, connectSourceDirective, validateSiteDirectory } from "../scripts/lib/publication.mjs";

const SERVICES = {
  suggestionsApiUrl: "https://api.example.test/suggestions",
  adminApiUrl: "https://api.example.test/admin/suggestions",
  adminAuth: {
    clientId: "fictional-client",
    domain: "https://sign-in.example.test",
    redirectUri: "https://family.example.test/",
    logoutUri: "https://family.example.test/"
  }
};
const csp = html => html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];

test("the source page never allows arbitrary HTTPS connections", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(csp(html), /connect-src 'self';/);
  assert.doesNotMatch(csp(html), /connect-src[^;]*https:/);
});

test("connect-src lists exactly the configured service origins, once each", () => {
  assert.equal(connectSourceDirective({}), "connect-src 'self';");
  assert.equal(connectSourceDirective(SERVICES), "connect-src 'self' https://api.example.test https://sign-in.example.test;");
  assert.throws(() => applyContentSecurityPolicy(Buffer.from("<meta>"), SERVICES), /exactly one strict connect-src/);
});

test("a build without services allows only the page itself", async t => {
  const { paths } = await createProject(t, { site: true });
  await buildSite(paths);
  const policy = csp(await readFile(path.join(paths.dist, "index.html"), "utf8"));
  assert.match(policy, /connect-src 'self';/);
  assert.match(policy, /img-src 'self' https:;/);
});

test("a build with services allows exactly those origins, and tampering fails validation", async t => {
  const { paths } = await createProject(t, { site: true });
  await buildSite(paths, { runtimeConfig: SERVICES });
  const file = path.join(paths.dist, "index.html");
  const html = await readFile(file, "utf8");
  assert.match(csp(html), /connect-src 'self' https:\/\/api\.example\.test https:\/\/sign-in\.example\.test;/);
  await writeFile(file, html.replace("https://sign-in.example.test;", "https:;"));
  await assert.rejects(validateSiteDirectory(paths, paths.dist, SERVICES), /connect-src must list exactly/);
});
