import path from "node:path";
import { readFile } from "node:fs/promises";

// A repository is either a maintainer's private instance (real, encrypted tree)
// or the public template edition: the open-source engine with only the fictional
// demo family, encrypted with a published demo password so the site runs out of
// the box. The marker file is written by scripts/export-public-repo.mjs.
export const EDITION_FILE = "config/edition.json";
export const PUBLIC_TEMPLATE = "public-template";
export const PRIVATE_INSTANCE = "private-instance";
export const DEMO_PASSWORD = "family-tree-demo";

export async function readEdition(root, env = process.env) {
  if (env.FAMILY_TREE_EDITION) return checked(env.FAMILY_TREE_EDITION);
  let value;
  try { value = JSON.parse(await readFile(path.join(root, EDITION_FILE), "utf8")); }
  catch (error) {
    if (error.code === "ENOENT") return PRIVATE_INSTANCE;
    throw new Error(EDITION_FILE + " is not valid JSON.");
  }
  return checked(value?.edition);
}

function checked(edition) {
  if (edition !== PUBLIC_TEMPLATE && edition !== PRIVATE_INSTANCE) throw new Error("Unknown edition in " + EDITION_FILE + ".");
  return edition;
}
