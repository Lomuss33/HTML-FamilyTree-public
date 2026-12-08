import assert from "node:assert/strict";
import test from "node:test";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { checkHygiene } from "../scripts/check-repo-hygiene.mjs";
import { encryptFamily, jsonText } from "../scripts/lib/family-crypto.mjs";
import { DEMO_PASSWORD } from "../scripts/lib/edition.mjs";
import { createProject, PASSWORD } from "./helpers/project.mjs";

test("tracked backups, archives, keys, env files and private paths fail the check", async t => {
  const { paths } = await createProject(t);
  const forbidden = ["data/family.enc.json.pre-recovery.bak", "backup.tar.gpg", "family.tar.gz", "certs/server.key",
    "certs/cert.pem", ".env", ".env.production", "export.ged", "private/family.json", "photos/grandma.jpg",
    "data/family.private.json", "family-private-draft.json"];
  const { problems } = await checkHygiene({ root: paths.root, files: forbidden, env: {} });
  assert.equal(problems.length, forbidden.length);
  const clean = await checkHygiene({ root: paths.root, files: ["data/family.template.json", "README.md"], env: {} });
  assert.deepEqual(clean.problems, []);
});

test("a private key or AWS access key inside a tracked text file fails the check", async t => {
  const { paths } = await createProject(t);
  await writeFile(path.join(paths.root, "notes.md"), "-----BEGIN " + "PRIVATE KEY-----\nfictional\n");
  await writeFile(path.join(paths.root, "config.json"), JSON.stringify({ key: "AKIA" + "ABCDEFGHIJKLMNOP" }));
  const { problems } = await checkHygiene({ root: paths.root, files: ["notes.md", "config.json"], env: {} });
  assert.equal(problems.length, 2);
});

test("the public template edition accepts only the fictional template data", async t => {
  const template = JSON.parse(await readFile(new URL("../data/family.template.json", import.meta.url), "utf8"));
  const { paths } = await createProject(t, { nodes: template });
  const env = { FAMILY_TREE_EDITION: "public-template" };
  // createProject encrypted the template with the test password, not the demo password.
  let result = await checkHygiene({ root: paths.root, files: [], env });
  assert.match(result.problems.join("\n"), /encrypted with the demo password/);
  await writeFile(paths.encrypted, jsonText(await encryptFamily(template, DEMO_PASSWORD, { iterations: 100000 })));
  result = await checkHygiene({ root: paths.root, files: [], env });
  assert.deepEqual(result.problems, []);
  // Real-looking data encrypted with the demo password is still rejected.
  const altered = structuredClone(template);
  altered[0].data["first name"] = "Not the template";
  await writeFile(paths.encrypted, jsonText(await encryptFamily(altered, DEMO_PASSWORD, { iterations: 100000 })));
  result = await checkHygiene({ root: paths.root, files: [], env });
  assert.match(result.problems.join("\n"), /does not contain exactly the fictional template/);
  assert.equal(PASSWORD === DEMO_PASSWORD, false);
});
