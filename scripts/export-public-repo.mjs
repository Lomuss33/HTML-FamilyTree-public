// Stages a clean public copy of the engine for a brand-new public repository,
// with no private data and no Git history:
//
//   npm run export:public -- [--out ../HTML-FamilyTree-public] [--repo owner/name]
//
// --repo defaults to the GitHub "origin" remote of the --out folder, if any, so
// re-exports keep the public repository's own links and badges.
//
// Only Git-tracked files are copied, minus the private instance's data, release
// receipt, production endpoints and personal working notes. The data files are
// regenerated from the fictional template (encrypted with the published demo
// password), and the result must pass a leak scan and the public-template
// hygiene check before it is considered ready. Reports name files and counts
// only, never private values.
import { execFile } from "node:child_process";
import { copyFile, mkdir, readFile, readdir, rm, writeFile, lstat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { FamilyWorkflowError, REPOSITORY_ROOT, fileExists, parseArgs, safeErrorMessage } from "./lib/project-paths.mjs";
import { DEFAULT_ITERATIONS, decryptFamily, encryptFamily, jsonText } from "./lib/family-crypto.mjs";
import { DEMO_PASSWORD, EDITION_FILE, PUBLIC_TEMPLATE } from "./lib/edition.mjs";
import { buildPublicAnchorArtifacts } from "./generate-public-anchors.mjs";
import { validateFamilyData } from "./validate-family-data.mjs";
import { checkHygiene, trackedFiles } from "./check-repo-hygiene.mjs";

const run = promisify(execFile);

// Regenerated from the fictional template, never copied.
const GENERATED = new Set([
  "data/family.enc.json", "data/family.anchors.public.json",
  "api/generated/public-anchor-allowlist.json", "api/generated/canonical-revision.json", EDITION_FILE
]);
// Private-instance material and personal working notes.
const EXCLUDED = [
  /^config\/(?:production|publication|local)(?:\.[^/]*)?\.json$/,
  /^AGENTS\.md$/,
  /^docs\/personal-edition-/,
  /^docs\/stabilization-verification\.md$/,
  /^private\//, /^dist/, /^test-results\//
];
const TEXT_FILE = /\.(?:m?js|json|html|css|md|ya?ml|txt|webmanifest|svg|ps1|toml)$/i;

export async function exportPublicRepo({ root = REPOSITORY_ROOT, out, repo, files } = {}) {
  root = path.resolve(root);
  out = path.resolve(out ?? path.join(root, "..", path.basename(root) + "-public"));
  if (repo !== undefined && !/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repo)) throw new FamilyWorkflowError("INVALID_ARGUMENT", "--repo must look like owner/name.");
  const relative = path.relative(root, out);
  if (!relative || !relative.startsWith("..") || path.relative(out, root).split(path.sep)[0] !== "..") {
    throw new FamilyWorkflowError("UNSAFE_PATH", "The staging folder must be outside this repository and must not contain it.");
  }
  repo ??= await originRepo(out);
  // Keep the existing demo file when it still holds the same template, so a
  // re-export does not churn a new random salt into every commit.
  const previousDemo = await readFile(path.join(out, "data/family.enc.json"), "utf8").then(JSON.parse, () => null);
  await prepareStaging(out);

  files ??= await trackedFiles(root);
  const copied = [];
  for (const file of files) {
    if (GENERATED.has(file) || EXCLUDED.some(pattern => pattern.test(file))) continue;
    const source = path.join(root, file);
    if (!await fileExists(source) || !(await lstat(source)).isFile()) continue;
    const target = path.join(out, file);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
    copied.push(file);
  }
  await rewriteForPublicRepo(out, repo);

  const template = JSON.parse(await readFile(path.join(root, "data/family.template.json"), "utf8"));
  validateFamilyData(template);
  const artifacts = buildPublicAnchorArtifacts(template);
  const generated = {
    "data/family.enc.json": await reuseDemo(previousDemo, template) ?? await encryptFamily(template, DEMO_PASSWORD),
    "data/family.anchors.public.json": artifacts.catalog,
    "api/generated/public-anchor-allowlist.json": artifacts.allowlist,
    "api/generated/canonical-revision.json": artifacts.revision,
    [EDITION_FILE]: { edition: PUBLIC_TEMPLATE }
  };
  for (const [file, value] of Object.entries(generated)) {
    await mkdir(path.dirname(path.join(out, file)), { recursive: true });
    await writeFile(path.join(out, file), jsonText(value));
  }
  const staged = [...copied, ...Object.keys(generated)].sort();

  const leaks = await scanForLeaks(root, out, staged);
  const hygiene = await checkHygiene({ root: out, files: staged, env: {} });
  return { out, files: staged.length, leaks, problems: hygiene.problems, edition: hygiene.edition };
}

async function originRepo(out) {
  const url = await run("git", ["-C", out, "remote", "get-url", "origin"]).then(result => result.stdout.trim(), () => "");
  const match = /github\.com[/:]([A-Za-z0-9-]+\/[A-Za-z0-9._-]+?)(?:\.git)?$/.exec(url);
  return match ? match[1] : undefined;
}

async function reuseDemo(previous, template) {
  if (previous?.iterations !== DEFAULT_ITERATIONS) return null;
  try { return jsonText(await decryptFamily(previous, DEMO_PASSWORD)) === jsonText(template) ? previous : null; }
  catch { return null; }
}

async function prepareStaging(out) {
  if (!await fileExists(out)) { await mkdir(out, { recursive: true }); return; }
  const entries = await readdir(out);
  if (entries.length === 0) return;
  // Re-export only into a folder this script made (it keeps its .git, if any).
  let edition = null;
  try { edition = JSON.parse(await readFile(path.join(out, EDITION_FILE), "utf8")).edition; } catch { /* not ours */ }
  if (edition !== PUBLIC_TEMPLATE) throw new FamilyWorkflowError("OUTPUT_EXISTS", "The staging folder is not empty and was not made by this export. Choose another --out.");
  for (const entry of entries) if (entry !== ".git") await rm(path.join(out, entry), { recursive: true, force: true });
}

async function rewriteForPublicRepo(out, repo) {
  const readme = path.join(out, "README.md");
  if (await fileExists(readme)) {
    let text = await readFile(readme, "utf8");
    // The private instance's live site needs its family password; it is not a demo.
    text = text.replace(/^\[Live site\]\([^)]*\)[^\n]*·\n/m, "");
    text = repo ? text.replaceAll(/github\.com\/[A-Za-z0-9-]+\/HTML-FamilyTree(?=[/)])/g, "github.com/" + repo)
      : text.replace(/^\[!\[Verify\]\([^\n]*\n/m, "");
    await writeFile(readme, text);
  }
  const changelog = path.join(out, "CHANGELOG.md");
  if (await fileExists(changelog)) {
    // Compare links point into the private history, which the public repository does not have.
    const text = await readFile(changelog, "utf8");
    await writeFile(changelog, text.replace(/^\[[^\]\n]+\]: https:\/\/github\.com\/[^\n]*\n?/gm, "").replace(/\n+$/, "\n"));
  }
}

/** Fails on private names, ids, production endpoints, the Git email or home path. */
async function scanForLeaks(root, out, staged) {
  const needles = new Set();
  // Surnames can be ordinary words, so they count only as complete string values.
  const quoted = new Set();
  const canonical = path.join(root, "private/family.json");
  if (await fileExists(canonical)) {
    for (const person of JSON.parse(await readFile(canonical, "utf8"))) {
      const first = String(person.data?.["first name"] ?? "").trim(), last = String(person.data?.["last name"] ?? "").trim();
      if (first && last) needles.add(first + " " + last);
      if (last.length >= 4) quoted.add(last);
      if (typeof person.id === "string" && person.id.length >= 8) needles.add(person.id);
    }
  }
  const production = path.join(root, "config/production.json");
  if (await fileExists(production)) {
    const walk = value => {
      if (typeof value === "string" && value.length >= 8) {
        try { needles.add(new URL(value).host); } catch { needles.add(value); }
      } else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    walk(JSON.parse(await readFile(production, "utf8")));
  }
  const email = await run("git", ["config", "user.email"], { cwd: root }).then(result => result.stdout.trim(), () => "");
  if (email) needles.add(email);
  needles.add(os.homedir());
  for (const value of [...needles]) if (/^(?:example|localhost)/i.test(value) || value.endsWith(".invalid")) needles.delete(value);

  const leaks = [];
  for (const file of staged.filter(name => TEXT_FILE.test(name))) {
    const text = (await readFile(path.join(out, file), "utf8")).normalize("NFC");
    const count = [...needles].filter(needle => text.includes(needle.normalize("NFC"))).length
      + [...quoted].filter(value => [`"${value}"`, `'${value}'`, `>${value}<`].some(form => text.includes(form.normalize("NFC")))).length;
    if (count) leaks.push({ file, matches: count });
  }
  return leaks;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const result = await exportPublicRepo({ out: options.out, repo: options.repo });
    if (result.leaks.length || result.problems.length) {
      console.error("Public export is NOT clean. Do not publish " + result.out + " until this is fixed:");
      for (const leak of result.leaks) console.error("- private value(s) found in " + leak.file + " (" + leak.matches + ")");
      for (const problem of result.problems) console.error("- " + problem);
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify({ ok: true, out: result.out, files: result.files, edition: result.edition }, null, 2));
      const existing = await fileExists(path.join(result.out, ".git"));
      console.log("Inspect the folder, then: cd \"" + result.out + "\" && " + (existing ? "git add -A && git commit" : "git init && git add -A && git commit -m \"Initial public release\""));
    }
  } catch (error) {
    console.error(error.code ?? "EXPORT_FAILED", safeErrorMessage(error, error?.message));
    process.exitCode = 1;
  }
}
