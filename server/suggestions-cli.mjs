// Maintenance commands for the suggestion inbox on the home server. Prints
// counts and ids only, never names, emails or messages.
//
//   node server/suggestions-cli.mjs count
//   node server/suggestions-cli.mjs list
//   node server/suggestions-cli.mjs erase --id <suggestion-id> [--yes]   (GDPR erasure request)
//   node server/suggestions-cli.mjs erase --all [--yes]                  (empty the inbox)
//   node server/suggestions-cli.mjs purge                                 (delete expired now)
//
// DATA_DIR defaults to /var/lib/familie. Without --yes nothing is deleted.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createFileStore } from "./file-store.mjs";

export async function runSuggestionsCommand(argv, { dataDir = process.env.DATA_DIR ?? "/var/lib/familie", print = console.log } = {}) {
  const [command, ...rest] = argv;
  const flags = new Set(rest.filter(arg => arg.startsWith("--")));
  const idIndex = rest.indexOf("--id");
  const id = idIndex === -1 ? undefined : rest[idIndex + 1];
  const store = createFileStore({ directory: path.join(path.resolve(dataDir), "suggestions") });
  if (command === "count") return print(JSON.stringify({ suggestions: await store.count() }));
  if (command === "list") return print(JSON.stringify({ ids: await store.ids() }, null, 2));
  if (command === "purge") return print(JSON.stringify({ deletedExpired: await store.purgeExpired() }));
  if (command === "erase") {
    if (Boolean(id) === flags.has("--all")) throw new Error("Pass exactly one of --id <suggestion-id> or --all.");
    const ids = id ? [id] : await store.ids();
    if (id && !(await store.get(id))) return print(JSON.stringify({ matched: 0, deleted: 0 }));
    if (!flags.has("--yes")) return print(JSON.stringify({ matched: ids.length, deleted: 0, dryRun: true }) + "\nDry run: add --yes to delete.");
    let deleted = 0;
    for (const value of ids) if (await store.remove(value)) deleted += 1;
    return print(JSON.stringify({ matched: ids.length, deleted }));
  }
  throw new Error("Use one of: count, list, erase --id <id> | --all [--yes], purge.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runSuggestionsCommand(process.argv.slice(2)).catch(error => {
    console.error("SUGGESTIONS_COMMAND_FAILED", error instanceof Error ? error.message : "The command failed.");
    process.exitCode = 1;
  });
}
