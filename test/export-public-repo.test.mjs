import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { exportPublicRepo } from "../scripts/export-public-repo.mjs";
import { decryptFamily } from "../scripts/lib/family-crypto.mjs";
import { DEMO_PASSWORD } from "../scripts/lib/edition.mjs";
import { PUBLIC_FILES } from "../scripts/lib/publication.mjs";
import { createProject } from "./helpers/project.mjs";

async function listFiles(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(path.join(directory, prefix), { withFileTypes: true })) {
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(directory, relative)); else files.push(relative);
  }
  return files;
}

async function privateProject(t) {
  const { paths, nodes } = await createProject(t, { site: true });
  const write = async (file, text) => { await mkdir(path.dirname(path.join(paths.root, file)), { recursive: true }); await writeFile(path.join(paths.root, file), text); };
  await write("README.md", "# Tree\n\n[![Verify](https://github.com/Someone/HTML-FamilyTree/actions/workflows/verify.yml/badge.svg)](https://github.com/Someone/HTML-FamilyTree/actions)\n\n[Live site](https://someone.github.io/HTML-FamilyTree/) (family password required) ·\n[Changelog](CHANGELOG.md)\n");
  await write("CHANGELOG.md", "# Changelog\n\n## 1.0.0\n\n- Fictional entry.\n\n[1.0.0]: https://github.com/Someone/HTML-FamilyTree/commit/abc\n");
  await write("config/production.json", JSON.stringify({ suggestionsApiUrl: "https://fictional-api-id.execute-api.eu-north-1.amazonaws.com/suggestions" }));
  await write("config/publication.json", "{}");
  await write("AGENTS.md", "personal agent notes");
  await write("docs/personal-edition-notes.md", "personal working notes");
  await write("docs/guide.md", "A public guide.");
  const files = (await listFiles(paths.root)).filter(file => !file.startsWith("private/") && !file.startsWith("dist"));
  const out = await mkdtemp(path.join(os.tmpdir(), "family-export-"));
  t.after(() => rm(out, { recursive: true, force: true }));
  return { paths, nodes, files, out, write };
}

test("the export contains only engine files and fictional demo data", async t => {
  const { paths, files, out } = await privateProject(t);
  const result = await exportPublicRepo({ root: paths.root, out, repo: "someone/family-tree-engine", files });
  assert.deepEqual(result.leaks, []);
  assert.deepEqual(result.problems, []);
  assert.equal(result.edition, "public-template");
  const exported = await listFiles(out);
  for (const excluded of ["config/production.json", "config/publication.json", "AGENTS.md", "docs/personal-edition-notes.md"]) {
    assert.equal(exported.includes(excluded), false, excluded + " must not be exported");
  }
  assert.equal(exported.some(file => file.startsWith("private/")), false);
  for (const file of PUBLIC_FILES) assert.ok(exported.includes(file), file + " is needed to run the site");
  const template = JSON.parse(await readFile(path.join(paths.root, "data/family.template.json"), "utf8"));
  const encrypted = JSON.parse(await readFile(path.join(out, "data/family.enc.json"), "utf8"));
  assert.equal(encrypted.iterations, 600000);
  assert.deepEqual(await decryptFamily(encrypted, DEMO_PASSWORD), template);
  assert.deepEqual(JSON.parse(await readFile(path.join(out, "data/family.anchors.public.json"), "utf8")).anchors, []);
  const readme = await readFile(path.join(out, "README.md"), "utf8");
  assert.doesNotMatch(readme, /Live site|Someone\/HTML-FamilyTree/);
  assert.match(readme, /github\.com\/someone\/family-tree-engine\/actions/);
  assert.doesNotMatch(await readFile(path.join(out, "CHANGELOG.md"), "utf8"), /github\.com/);
});

test("a private name or production endpoint in any exported file is reported", async t => {
  const { paths, nodes, files, out, write } = await privateProject(t);
  const fullName = nodes[1].data["first name"] + " " + nodes[1].data["last name"];
  await write("docs/guide.md", "Mentions " + fullName + " and fictional-api-id.execute-api.eu-north-1.amazonaws.com");
  const result = await exportPublicRepo({ root: paths.root, out, files });
  assert.deepEqual(result.leaks, [{ file: "docs/guide.md", matches: 2 }]);
  assert.equal(JSON.stringify(result).includes(fullName), false, "reports never contain the value");
});

test("the export refuses folders it did not create and paths inside the repository", async t => {
  const { paths, files, out } = await privateProject(t);
  await writeFile(path.join(out, "keep.txt"), "someone else's file");
  await assert.rejects(exportPublicRepo({ root: paths.root, out, files }), /not empty and was not made by this export/);
  await assert.rejects(exportPublicRepo({ root: paths.root, out: path.join(paths.root, "public"), files }), /outside this repository/);
  await rm(path.join(out, "keep.txt"));
  await exportPublicRepo({ root: paths.root, out, files });
  await assert.doesNotReject(exportPublicRepo({ root: paths.root, out, files }), "re-export into its own folder");
});
