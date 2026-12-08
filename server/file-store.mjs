// Suggestion storage for the home server: one JSON file per suggestion in a
// private directory (0700, files 0600). It implements the same small store
// contract as the DynamoDB stores in api/src, so the existing, tested request
// handlers run unchanged. Expired suggestions (expiresAt, seconds) are deleted
// by purgeExpired() and are never returned before that.
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createFileStore({ directory, now = () => Date.now() }) {
  if (typeof directory !== "string" || !path.isAbsolute(directory)) throw new Error("The suggestion directory must be an absolute path.");
  let queue = Promise.resolve();
  // Writes are serialized so a review can never interleave with another write.
  const exclusive = task => {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  };
  const fileFor = id => {
    if (typeof id !== "string" || !ID_PATTERN.test(id)) throw new Error("Invalid suggestion id.");
    return path.join(directory, id.toLowerCase() + ".json");
  };
  const expired = item => Number.isFinite(item?.expiresAt) && item.expiresAt * 1000 <= now();

  async function ensureDirectory() {
    await mkdir(directory, { recursive: true, mode: 0o700 });
  }

  async function readItem(file) {
    try {
      const item = JSON.parse(await readFile(file, "utf8"));
      return item && typeof item === "object" && !Array.isArray(item) && !expired(item) ? item : null;
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }

  async function writeItem(item) {
    await ensureDirectory();
    const target = fileFor(item.id);
    const temporary = path.join(directory, ".tmp-" + randomUUID());
    await writeFile(temporary, JSON.stringify(item) + "\n", { mode: 0o600, flag: "wx" });
    try { await rename(temporary, target); }
    catch (error) { await rm(temporary, { force: true }); throw error; }
  }

  async function all() {
    await ensureDirectory();
    const names = (await readdir(directory)).filter(name => name.endsWith(".json") && ID_PATTERN.test(name.slice(0, -5)));
    const items = await Promise.all(names.map(name => readItem(path.join(directory, name))));
    return items.filter(Boolean);
  }

  return {
    async put(item) {
      return exclusive(async () => {
        if (await readItem(fileFor(item.id))) throw new Error("A suggestion with this id already exists.");
        await writeItem(item);
      });
    },

    async get(id) {
      return readItem(fileFor(id));
    },

    async query({ status, type, limit, exclusiveStartKey }) {
      const items = (await all())
        .filter(item => item.status === status && (!type || item.type === type))
        .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)) || String(left.id).localeCompare(String(right.id)));
      let start = 0;
      if (exclusiveStartKey) {
        const index = items.findIndex(item => item.id === exclusiveStartKey.id);
        start = index === -1 ? items.length : index + 1;
      }
      const page = items.slice(start, start + limit);
      const more = start + limit < items.length;
      const last = page.at(-1);
      return { items: page, lastEvaluatedKey: more && last ? { id: last.id, status: last.status, createdAt: last.createdAt } : undefined };
    },

    async update({ id, expectedStatus, expectedUpdatedAt, status, updatedAt, review }) {
      return exclusive(async () => {
        const current = await readItem(fileFor(id));
        if (!current || current.status !== expectedStatus) return null;
        if ((typeof expectedUpdatedAt === "string" && expectedUpdatedAt) ? current.updatedAt !== expectedUpdatedAt : current.updatedAt !== undefined) return null;
        const updated = { ...current, status, updatedAt, review };
        await writeItem(updated);
        return updated;
      });
    },

    async remove(id) {
      return exclusive(async () => {
        const file = fileFor(id);
        const existed = Boolean(await readItem(file));
        await rm(file, { force: true });
        return existed;
      });
    },

    async count() {
      return (await all()).length;
    },

    async ids() {
      return (await all()).map(item => item.id).sort();
    },

    /** Deletes suggestions whose retention period has ended. Returns the number removed. */
    async purgeExpired() {
      return exclusive(async () => {
        await ensureDirectory();
        let removed = 0;
        for (const name of await readdir(directory)) {
          const file = path.join(directory, name);
          if (name.startsWith(".tmp-")) { await rm(file, { force: true }); continue; }
          if (!name.endsWith(".json")) continue;
          let item;
          try { item = JSON.parse(await readFile(file, "utf8")); } catch { continue; }
          if (expired(item)) { await rm(file, { force: true }); removed += 1; }
        }
        return removed;
      });
    }
  };
}
