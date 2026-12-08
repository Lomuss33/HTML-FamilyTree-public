import assert from "node:assert/strict";
import test from "node:test";
import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { validateFamilyData } from "../scripts/validate-family-data.mjs";
import { buildPublicAnchorArtifacts } from "../scripts/generate-public-anchors.mjs";
import { normalizeLegacyFamily } from "../scripts/lib/migrate-family.mjs";
import { jsonText } from "../scripts/lib/family-crypto.mjs";
import { REPOSITORY_ROOT } from "../scripts/lib/project-paths.mjs";
import { normalizeEditorExport } from "../assets/viewer/editor-state.js";
import { createProject, fixture, hashes } from "./helpers/project.mjs";

const run = promisify(execFile);
const migrate = (root, args = []) => run(process.execPath,
  [path.join(REPOSITORY_ROOT, "scripts/migrate-add-living-flag.mjs"), "--root", root, ...args], { cwd: root });
const withoutLiving = nodes => nodes.map(({ living, ...rest }) => rest);

test("every person needs an explicit boolean living flag", async () => {
  const family = await fixture("valid-simple.json");
  delete family[0].living;
  assert.throws(() => validateFamilyData(family), /must define living as true or false/);
  family[0].living = "yes";
  assert.throws(() => validateFamilyData(family), /must define living as true or false/);
  family[0].living = true;
  assert.doesNotThrow(() => validateFamilyData(family));
});

test("a death date contradicts living: true", async () => {
  const family = await fixture("valid-simple.json");
  family[0].data["death date"] = "1990";
  assert.throws(() => validateFamilyData(family), /has a death date but is marked as living/);
  family[0].living = false;
  assert.doesNotThrow(() => validateFamilyData(family));
});

test("living people can never become public anchors", async () => {
  const family = await fixture("valid-simple.json");
  family[0].privacy = { publicAnchor: true, publicLabel: "Fictional label" };
  assert.throws(() => validateFamilyData(family), /may not be a public anchor/);
  assert.throws(() => buildPublicAnchorArtifacts(family), /may not be a public anchor/);
  family[0].living = false;
  assert.equal(buildPublicAnchorArtifacts(family).catalog.anchors.length, 1);
});

test("the normalizer defaults living from the death date and disables living anchors", async () => {
  const family = withoutLiving(await fixture("valid-public-anchor.json"));
  family[1].data["death date"] = "2001";
  const { nodes, flags } = normalizeLegacyFamily(family);
  assert.deepEqual(nodes.map(node => node.living), [true, false]);
  assert.deepEqual(Object.keys(nodes[0]).slice(0, 2), ["id", "living"]);
  assert.equal(nodes[0].privacy.publicAnchor, false);
  assert.equal(nodes[0].privacy.publicLabel, "");
  assert.deepEqual(flags, { markedLiving: 1, markedDeceased: 1, anchorsDisabled: 1 });
  assert.equal(buildPublicAnchorArtifacts(nodes).catalog.anchors.length, 0);
  assert.deepEqual(normalizeLegacyFamily(nodes).nodes, nodes, "already migrated trees are unchanged");
});

test("the editor export always records living, and a death date means deceased", () => {
  const nodes = normalizeEditorExport([
    { id: "a", data: { gender: "M" }, rels: {} },
    { id: "b", living: true, data: { gender: "F", "death date": "1999" }, rels: {} },
    { id: "c", living: false, data: { gender: "F" }, rels: {} }
  ]);
  assert.deepEqual(nodes.map(node => node.living), [true, false, false]);
});

test("migrate:living dry run and copy mode never touch the private source", async t => {
  const { paths, nodes } = await createProject(t);
  await writeFile(paths.canonical, jsonText(withoutLiving(nodes)));
  const before = await hashes(paths);
  const dry = JSON.parse((await migrate(paths.root)).stdout);
  assert.equal(dry.dryRun, true);
  assert.deepEqual(dry.livingFlags, { markedLiving: 2, markedDeceased: 0, anchorsDisabled: 1 });
  const output = path.join(paths.root, "private/copy.json");
  const copy = JSON.parse((await migrate(paths.root, ["--input", paths.canonical, "--output", output])).stdout);
  assert.equal(copy.copy, true);
  assert.deepEqual(await hashes(paths), before);
  assert.equal(JSON.parse(await readFile(output, "utf8")).every(node => typeof node.living === "boolean"), true);
  await assert.rejects(migrate(paths.root, ["--input", paths.canonical, "--output", paths.canonical]), error => error.code === 1);
});

test("migrate:living --write backs up, migrates and empties the public catalog without printing names", async t => {
  const { paths, nodes } = await createProject(t);
  await writeFile(paths.canonical, jsonText(withoutLiving(nodes)));
  const { stdout } = await migrate(paths.root, ["--write"]);
  const result = JSON.parse(stdout);
  assert.equal(result.backupCreated, true);
  assert.equal(result.publicAnchors, 0);
  for (const person of nodes) {
    for (const value of [person.data["first name"], person.data["last name"]].filter(Boolean)) {
      assert.equal(stdout.includes(value), false, "output must not contain names");
    }
  }
  const migrated = JSON.parse(await readFile(paths.canonical, "utf8"));
  assert.doesNotThrow(() => validateFamilyData(migrated));
  assert.deepEqual(JSON.parse(await readFile(paths.catalog, "utf8")).anchors, []);
  assert.deepEqual(JSON.parse(await readFile(paths.allowlist, "utf8")).anchorIds, []);
});
