export const cloneNodes = value => structuredClone(value);
export const sameNodes = (left, right) => JSON.stringify(left) === JSON.stringify(right);

/** Optional profile fields the editor offers beyond the four core ones. */
export const DETAIL_FIELDS = Object.freeze([
  ["nickname", "f_nick"], ["maiden name", "f_maiden"], ["birth place", "f_birthPlace"],
  ["death date", "f_deathDate"], ["death place", "f_deathPlace"], ["burial place", "f_burial"],
  ["residence", "f_residence"], ["occupation", "f_occupation"], ["education", "f_education"],
  ["phone", "f_phone"], ["email", "f_email"], ["address", "f_address"],
  ["story", "story", "textarea"], ["notes", "sec_notes", "textarea"]
]);
const DETAIL_IDS = new Set(DETAIL_FIELDS.map(([id]) => id));

export function normalizeEditorExport(nodes) {
  return nodes.map(source => {
    const node = cloneNodes(source);
    for (const field of ["_new_rel_data", "main", "to_add", "unknown"]) delete node[field];
    // The form submits every field; an untouched optional one must not become "".
    if (node.data && typeof node.data === "object") {
      for (const key of Object.keys(node.data)) {
        if ((DETAIL_IDS.has(key) || key.includes("__ref__")) && typeof node.data[key] === "string" && !node.data[key].trim()) delete node.data[key];
      }
    }
    // Every saved person carries an explicit living flag. A death date always
    // means deceased; a new person without one starts as living (the safe default:
    // living people are never eligible for any public output).
    const deathDate = typeof node.data?.["death date"] === "string" ? node.data["death date"].trim() : "";
    if (deathDate) node.living = false;
    else if (typeof node.living !== "boolean") node.living = true;
    if (!node.rels || typeof node.rels !== "object" || Array.isArray(node.rels)) {
      throw new Error("The relationship object is malformed.");
    }
    for (const relation of ["parents", "children", "spouses"]) {
      if (!Object.hasOwn(node.rels, relation)) node.rels[relation] = [];
      else if (!Array.isArray(node.rels[relation])) throw new Error("A relationship collection is malformed.");
    }
    return node;
  });
}
