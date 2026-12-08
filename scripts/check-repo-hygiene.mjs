// Leak prevention for CI and local use: `npm run check:hygiene`.
//
// Always: no secrets, archives, backups, genealogy exports or private family
// files may be tracked by Git.
// Public template edition (config/edition.json): the published data must be the
// fictional template only. The public catalog must be empty and the encrypted
// tree must decrypt, with the published demo password, to exactly the template.
// Reports name files and counts only, never their contents.
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { REPOSITORY_ROOT } from "./lib/project-paths.mjs";
import { DEMO_PASSWORD, PUBLIC_TEMPLATE, readEdition } from "./lib/edition.mjs";
import { decryptFamily } from "./lib/family-crypto.mjs";
import { buildPublicAnchorArtifacts } from "./generate-public-anchors.mjs";
import { stableStringify, validateFamilyData } from "./validate-family-data.mjs";

const run = promisify(execFile);

const FORBIDDEN_FILE = /(?:\.(?:bak|gpg|pgp|pem|key|crt|p12|pfx|tar|tgz|ged|gedcom|heic)|\.tar\.[a-z0-9]+)$/i;
const FORBIDDEN_NAME = /^(?:\.env(?:\..*)?|family\.private\.json|family-private-draft.*\.json)$/i;
const FORBIDDEN_PATH = /^(?:private\/|data\/backups\/|avatars\/|photos\/)/i;
const SECRET_CONTENT = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a private key"],
  [/\bAKIA[0-9A-Z]{16}\b/, "an AWS access key id"]
];
const TEXT_FILE = /\.(?:m?js|json|html|css|md|ya?ml|txt|webmanifest|svg|ps1|toml)$/i;

export async function trackedFiles(root) {
  const { stdout } = await run("git", ["ls-files", "--cached", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  return stdout.split("\0").filter(Boolean).map(file => file.replaceAll("\\", "/"));
}

export async function checkHygiene({ root = REPOSITORY_ROOT, env = process.env, files } = {}) {
  const problems = [];
  files ??= await trackedFiles(root);
  for (const file of files) {
    if (FORBIDDEN_FILE.test(file) || FORBIDDEN_NAME.test(path.posix.basename(file)) || FORBIDDEN_PATH.test(file)) {
      problems.push("Tracked file is not allowed in Git: " + file);
      continue;
    }
    if (!TEXT_FILE.test(file) || file.startsWith("assets/vendor/") || file.endsWith("package-lock.json")) continue;
    let text;
    try { text = await readFile(path.join(root, file), "utf8"); } catch { continue; }
    for (const [pattern, label] of SECRET_CONTENT) if (pattern.test(text)) problems.push("Tracked file contains " + label + ": " + file);
  }

  const edition = await readEdition(root, env);
  if (edition === PUBLIC_TEMPLATE) problems.push(...await checkTemplateData(root));
  return { edition, trackedFiles: files.length, problems };
}

async function checkTemplateData(root) {
  const problems = [];
  const read = async relative => JSON.parse(await readFile(path.join(root, relative), "utf8"));
  let template;
  try {
    template = await read("data/family.template.json");
    validateFamilyData(template);
  } catch { return ["The fictional template is missing or invalid."]; }
  const expected = buildPublicAnchorArtifacts(template);
  const actual = {
    catalog: await read("data/family.anchors.public.json").catch(() => null),
    allowlist: await read("api/generated/public-anchor-allowlist.json").catch(() => null),
    revision: await read("api/generated/canonical-revision.json").catch(() => null)
  };
  if (expected.catalog.anchors.length !== 0 || actual.catalog?.anchors?.length !== 0) {
    problems.push("Public template edition: the public anchor catalog must be empty.");
  }
  for (const key of ["catalog", "allowlist", "revision"]) {
    if (stableStringify(actual[key]) !== stableStringify(expected[key])) {
      problems.push("Public template edition: " + key + " is not generated from the fictional template.");
    }
  }
  try {
    const decrypted = await decryptFamily(await read("data/family.enc.json"), DEMO_PASSWORD);
    if (stableStringify(decrypted) !== stableStringify(template)) {
      problems.push("Public template edition: data/family.enc.json does not contain exactly the fictional template.");
    }
  } catch {
    problems.push("Public template edition: data/family.enc.json must be the fictional template encrypted with the demo password.");
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const result = await checkHygiene();
    if (result.problems.length) {
      console.error("Repository hygiene check failed (" + result.problems.length + "):\n" + result.problems.map(p => "- " + p).join("\n"));
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify({ ok: true, edition: result.edition, trackedFiles: result.trackedFiles }, null, 2));
    }
  } catch (error) {
    console.error("HYGIENE_CHECK_FAILED", error?.message ?? "The hygiene check could not run.");
    process.exitCode = 1;
  }
}
