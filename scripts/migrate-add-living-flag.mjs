// Adds the required explicit `living` flag to an older family tree.
//
//   npm run migrate:living                          dry run: counts only, writes nothing
//   npm run migrate:living -- --input a.json --output b.json
//                                                   migrate a copy; the private source is untouched
//   npm run migrate:living -- --write               migrate private/family.json (verified backup first)
//
// Defaults: a person with a death date becomes `living: false`, everyone else
// `living: true`. Living people are never public anchors, so any such opt-in is
// switched off. Output is limited to counts; names and values are never printed.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import { FamilyWorkflowError, assertSafePath, fileExists, parseArgs, projectPaths, readJson, safeErrorMessage } from "./lib/project-paths.mjs";
import { migrateFamily, normalizeLegacyFamily } from "./lib/migrate-family.mjs";
import { buildPublicAnchorArtifacts } from "./generate-public-anchors.mjs";
import { jsonText } from "./lib/family-crypto.mjs";
import { withWriterLock } from "./lib/file-transaction.mjs";

export async function migrateLivingFlags(args = process.argv.slice(2)) {
  const options = parseArgs(args);
  const supported = new Set(["root", "write", "input", "output"]);
  if (Object.keys(options).some(key => !supported.has(key))) {
    throw new FamilyWorkflowError("INVALID_ARGUMENT", "Use --write, or --input <file> --output <file>, or no option for a dry run.");
  }
  if (options.input || options.output) return migrateCopy(options);

  const paths = projectPaths(options.root);
  if (options.write !== true) {
    const summary = await migrateFamily(paths, { dryRun: true });
    return { dryRun: true, personCount: summary.personCount, livingFlags: summary.livingFlags, sourceChanged: summary.sourceChanged };
  }

  const summary = await migrateFamily(paths);
  // The public catalog and backend allowlist are derived from the source and
  // hold no secret, so they are refreshed right away. Living people drop out of
  // them. The encrypted tree is refreshed by the next prepare (password needed).
  const refreshed = await withWriterLock(paths, async () => {
    const nodes = await readJson(paths.canonical);
    const artifacts = buildPublicAnchorArtifacts(nodes);
    for (const [key, value] of Object.entries({ catalog: artifacts.catalog, allowlist: artifacts.allowlist, revision: artifacts.revision })) {
      await atomicWrite(paths, paths[key], jsonText(value));
    }
    return artifacts.catalog.anchors.length;
  });
  return { dryRun: false, personCount: summary.personCount, livingFlags: summary.livingFlags,
    sourceChanged: summary.sourceChanged, backupCreated: summary.backupCreated ?? false, publicAnchors: refreshed,
    next: "Re-encrypt: FAMILY_TREE_PASSWORD=... npm run prepare -- --approve-publication (or --rotate-password)" };
}

async function migrateCopy(options) {
  if (typeof options.input !== "string" || typeof options.output !== "string") {
    throw new FamilyWorkflowError("INVALID_ARGUMENT", "Copy mode needs both --input <file> and --output <file>.");
  }
  const input = path.resolve(options.input), output = path.resolve(options.output);
  const canonical = projectPaths(options.root).canonical;
  if (output === canonical || output === input) {
    throw new FamilyWorkflowError("UNSAFE_PATH", "Copy mode never overwrites its input or the private source. Use --write for that.");
  }
  if (await fileExists(output)) throw new FamilyWorkflowError("OUTPUT_EXISTS", "The output file already exists. Choose a new name.");
  const { nodes, flags } = normalizeLegacyFamily(JSON.parse(await readFile(input, "utf8")));
  await writeFile(output, jsonText(nodes), { mode: 0o600, flag: "wx" });
  return { dryRun: false, copy: true, personCount: nodes.length, livingFlags: flags };
}

async function atomicWrite(paths, target, text) {
  await assertSafePath(paths.root, target);
  const temporary = target + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temporary, text, { mode: 0o600, flag: "wx" });
    await rename(temporary, target);
  } finally {
    if (await fileExists(temporary)) await unlink(temporary);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    console.log(JSON.stringify(await migrateLivingFlags(), null, 2));
  } catch (error) {
    console.error(error.code ?? "MIGRATION_FAILED", safeErrorMessage(error));
    process.exitCode = 1;
  }
}
