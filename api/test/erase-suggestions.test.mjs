import assert from "node:assert/strict";
import test from "node:test";
import { eraseSuggestions, parseOptions } from "../tools/erase-suggestions.mjs";

const command = name => class { constructor(input) { this.name = name; this.input = input; } };
const commands = {
  ScanCommand: command("scan"), DeleteCommand: command("delete"),
  BatchWriteCommand: command("batch"), GetCommand: command("get")
};

function fakeTable(ids) {
  const items = new Map(ids.map(id => [id, { id, submitter: { name: "Fictional" } }]));
  const sent = [];
  return {
    items, sent,
    async send(request) {
      sent.push(request.name);
      if (request.name === "get") return { Item: items.has(request.input.Key.id) ? { id: request.input.Key.id } : undefined };
      if (request.name === "delete") { items.delete(request.input.Key.id); return {}; }
      if (request.name === "scan") return { Items: [...items.keys()].map(id => ({ id })) };
      if (request.name === "batch") {
        for (const entry of request.input.RequestItems.t) items.delete(entry.DeleteRequest.Key.id);
        return { UnprocessedItems: {} };
      }
      throw new Error("unexpected");
    }
  };
}

test("options require a table and exactly one of --all or --id", () => {
  assert.throws(() => parseOptions(["--all"]), /--table/);
  assert.throws(() => parseOptions(["--table", "t"]), /exactly one/);
  assert.throws(() => parseOptions(["--table", "t", "--all", "--id", "x"]), /exactly one/);
  assert.equal(parseOptions(["--table", "t", "--all"]).region, process.env.AWS_REGION ?? "eu-north-1");
});

test("dry run counts but never deletes", async () => {
  const table = fakeTable(["a", "b", "c"]);
  assert.deepEqual(await eraseSuggestions({ table: "t", all: true }, table, commands), { matched: 3, deleted: 0, dryRun: true });
  assert.equal(table.items.size, 3);
  assert.equal(table.sent.includes("batch"), false);
});

test("--all --yes deletes every suggestion in batches", async () => {
  const table = fakeTable(Array.from({ length: 60 }, (_, index) => "id-" + index));
  assert.deepEqual(await eraseSuggestions({ table: "t", all: true, yes: true }, table, commands), { matched: 60, deleted: 60, dryRun: false });
  assert.equal(table.items.size, 0);
  assert.equal(table.sent.filter(name => name === "batch").length, 3);
});

test("--id --yes erases one suggestion for an erasure request", async () => {
  const table = fakeTable(["keep", "erase-me"]);
  assert.deepEqual(await eraseSuggestions({ table: "t", id: "erase-me", yes: true }, table, commands), { matched: 1, deleted: 1, dryRun: false });
  assert.deepEqual([...table.items.keys()], ["keep"]);
  assert.deepEqual(await eraseSuggestions({ table: "t", id: "missing", yes: true }, table, commands), { matched: 0, deleted: 0, dryRun: false });
});
