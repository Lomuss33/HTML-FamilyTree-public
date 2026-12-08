import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { DEFAULT_ITERATIONS, decryptFamily, encryptFamily, jsonText } from "../scripts/lib/family-crypto.mjs";
import { createFamilyWorkflow } from "../scripts/lib/family-workflow.mjs";
import { writeFile } from "node:fs/promises";
import { createProject, fixture, PASSWORD } from "./helpers/project.mjs";

test("new envelopes use 600,000 PBKDF2-SHA-256 iterations and round-trip", async () => {
  assert.equal(DEFAULT_ITERATIONS, 600000);
  const nodes = await fixture("valid-simple.json");
  const envelope = await encryptFamily(nodes, PASSWORD);
  assert.equal(envelope.iterations, 600000);
  assert.deepEqual(await decryptFamily(envelope, PASSWORD), nodes);
  await assert.rejects(decryptFamily(envelope, "wrong-fictional-password"), /could not be verified/);
});

test("older 250,000-iteration envelopes still decrypt", async () => {
  const nodes = await fixture("valid-simple.json");
  const legacy = await encryptFamily(nodes, PASSWORD, { iterations: 250000 });
  assert.equal(legacy.iterations, 250000);
  assert.deepEqual(await decryptFamily(legacy, PASSWORD), nodes);
});

test("a save upgrades an older envelope to the recommended work factor", async t => {
  const { paths, nodes } = await createProject(t);
  await writeFile(paths.encrypted, jsonText(await encryptFamily(nodes, PASSWORD, { iterations: 250000 })));
  const workflow = createFamilyWorkflow(paths);
  const snapshot = await workflow.snapshot();
  const result = await workflow.save({ nodes, password: PASSWORD, operation: "save",
    expectedRevision: snapshot.privateRevision, snapshotId: snapshot.snapshotId, operationId: randomUUID() });
  assert.equal(result.ok, true);
  const envelope = JSON.parse(await readFile(paths.encrypted, "utf8"));
  assert.equal(envelope.iterations, 600000);
  assert.deepEqual(await decryptFamily(envelope, PASSWORD), nodes);
});

test("the browser reads the work factor from the envelope instead of assuming one", async () => {
  const app = await readFile(new URL("../assets/app.js", import.meta.url), "utf8");
  assert.match(app, /iterations: payload\.iterations/);
  assert.doesNotMatch(app, /iterations: *\d{5,}/);
});
