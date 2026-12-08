// Which people the tree shows, and how family-chart is asked to lay them out.
//
// family-chart draws an "hourglass" around one main person: their ancestors above, their descendants
// below. That is the "direct line" view. Everything wider (aunts, cousins, in-law families, the whole
// tree) is drawn as a forest instead: several top ancestors hang under one invisible ghost person, each
// padded down with invisible ghosts so it sits in its own generation row. A child reachable through two
// lines (a couple who are both in the tree) keeps its descendants under one copy only.

export const GHOST = "__tv_";
export const isGhost = id => typeof id === "string" && id.startsWith(GHOST);
export const DEFAULT_VIEW = Object.freeze({ side: "both", up: 2, down: 2, branches: false, all: false });

export function normalizeView(value) {
  const v = value && typeof value === "object" ? value : {};
  const count = (n, fallback) => (Number.isInteger(n) && n >= 0 && n <= 30 ? n : fallback);
  return {
    side: ["both", "father", "mother"].includes(v.side) ? v.side : DEFAULT_VIEW.side,
    up: count(v.up, DEFAULT_VIEW.up), down: count(v.down, DEFAULT_VIEW.down),
    branches: Boolean(v.branches), all: Boolean(v.all)
  };
}

/** Deepest generation reachable from `id` along `key` ("parents" or "children"), cycle-safe. */
function depthAlong(byId, id, key, first = null) {
  let level = first ?? [id], depth = 0;
  const seen = new Set([id]);
  if (first) { level = first.filter(x => byId.has(x)); if (level.length) depth = 1; level.forEach(x => seen.add(x)); }
  while (level.length) {
    const next = [];
    for (const x of level) for (const y of byId.get(x)?.rels?.[key] ?? []) if (byId.has(y) && !seen.has(y)) { seen.add(y); next.push(y); }
    if (!next.length) break;
    depth++; level = next;
  }
  return depth;
}

/**
 * @param nodes  the family's nodes (never modified)
 * @param focusId  the person the view is about
 * @param view  { side, up, down, branches, all }
 * @param editing  the editor needs the real data, untouched: always the plain hourglass then
 * @param anchorId  whose line keeps shared children in the forest views (default: the focus). "Everyone" passes "me",
 *                  so the whole-tree map stays the same whoever is tapped.
 * @returns { data, mainId, ancestry, progeny, siblings, maxUp, maxDown }
 */
export function planView(nodes, focusId, view, { editing = false, anchorId = null } = {}) {
  const data = structuredClone(nodes);
  const byId = new Map(data.map(n => [n.id, n]));
  const focus = byId.get(focusId) ?? data[0];
  const parentsOf = id => (byId.get(id)?.rels?.parents ?? []).filter(p => byId.has(p));
  const genderOf = id => byId.get(id)?.data?.gender;
  const sideParents = id => {
    const parents = parentsOf(id);
    if (view.side === "both") return parents;
    const want = view.side === "mother" ? "F" : "M";
    return parents.filter(p => genderOf(p) === want);
  };
  const maxUp = depthAlong(byId, focus.id, "parents", editing ? null : sideParents(focus.id));
  const maxDown = depthAlong(byId, focus.id, "children");
  const up = Math.min(view.up, maxUp), down = Math.min(view.down, maxDown);
  const base = { maxUp, maxDown };

  if (editing || (!view.all && !view.branches)) {
    if (!editing && view.side !== "both") focus.rels.parents = sideParents(focus.id);
    const hasParents = parentsOf(focus.id).length > 0 && (editing || focus.rels.parents.length > 0);
    return { ...base, data, mainId: focus.id, ancestry: up, progeny: down, siblings: up >= 1 && hasParents, secondary: new Set() };
  }

  // ---- Forest: pick the top people, then hang them under one ghost. ----
  let roots;
  if (view.all) {
    // Everyone without parents in the tree, except people who only married in (their partner has parents).
    roots = data.filter(n => !parentsOf(n.id).length && !(n.rels.spouses ?? []).some(s => parentsOf(s).length)).map(n => n.id);
  } else {
    let level = up >= 1 ? sideParents(focus.id) : [focus.id];
    if (!level.length) level = [focus.id];
    const done = [], seen = new Set(level);
    for (let step = 1; step < up && level.length; step++) {
      const next = [];
      for (const id of level) {
        const parents = parentsOf(id).filter(p => !seen.has(p));
        if (parents.length) parents.forEach(p => { seen.add(p); next.push(p); }); else done.push(id);
      }
      level = next;
    }
    roots = [...done, ...level];
  }
  // A couple at the top is drawn once: keep the man (the chart puts his wife beside him).
  const kept = [];
  for (const id of roots.sort((a, b) => (genderOf(a) === "M" ? 0 : 1) - (genderOf(b) === "M" ? 0 : 1))) {
    if (!kept.some(k => (byId.get(k).rels.spouses ?? []).includes(id))) kept.push(id);
  }

  // Generation of every person, counted from the focus (parents +1, children -1, partners equal).
  const gen = new Map();
  const walk = start => {
    gen.set(start, 0);
    const queue = [start];
    while (queue.length) {
      const id = queue.shift(), g = gen.get(id), rels = byId.get(id).rels ?? {};
      for (const [list, dg] of [[rels.parents, 1], [rels.children, -1], [rels.spouses, 0]]) {
        for (const other of list ?? []) if (byId.has(other) && !gen.has(other)) { gen.set(other, g + dg); queue.push(other); }
      }
    }
  };
  walk(focus.id);
  for (const n of data) if (!gen.has(n.id)) walk(n.id);

  // Line of the focus first, then bigger families first: they keep the shared children.
  const anchor = byId.has(anchorId) ? anchorId : focus.id;
  const lineage = new Set([anchor]);
  for (let level = [anchor]; level.length;) {
    level = level.flatMap(parentsOf).filter(p => !lineage.has(p));
    level.forEach(p => lineage.add(p));
  }
  const size = id => { let n = 0; const seen = new Set(), stack = [id]; while (stack.length) { const x = stack.pop(); if (seen.has(x)) continue; seen.add(x); n++; stack.push(...(byId.get(x).rels.children ?? []).filter(c => byId.has(c))); } return n; };
  kept.sort((a, b) => (lineage.has(b) - lineage.has(a)) || size(b) - size(a));

  // Each child is drawn under the first parent that reaches it (older generations first).
  const claimed = new Set(kept), visited = new Set();
  // People drawn under their own parents whose children already hang under their partner elsewhere: that copy is the extra one.
  const secondary = new Set();
  const buckets = new Map();
  const put = (id, order) => { const g = gen.get(id); if (!buckets.has(g)) buckets.set(g, []); buckets.get(g).push([order, id]); };
  kept.forEach((id, i) => put(id, i));
  const lowest = Math.min(...gen.values());
  for (let g = Math.max(...gen.values()); g >= lowest; g--) {
    const bucket = buckets.get(g);
    if (!bucket) continue;
    bucket.sort((a, b) => (lineage.has(b[1]) - lineage.has(a[1])) || a[0] - b[0]);
    for (let i = 0; i < bucket.length; i++) {
      const [order, id] = bucket[i];
      if (visited.has(id)) continue;
      visited.add(id);
      const node = byId.get(id);
      const mine = (node.rels.children ?? []).filter(c => byId.has(c));
      const own = mine.filter(c => !claimed.has(c));
      if (own.length < mine.length) secondary.add(id);
      own.forEach(c => claimed.add(c));
      node.rels.children = own;
      for (const c of own) { if (gen.get(c) >= g) { gen.set(c, g - 1); } put(c, order); }
    }
  }
  // People never reached keep their links but are not drawn below anyone.
  for (const n of data) if (!visited.has(n.id) && !claimed.has(n.id)) n.rels.children = (n.rels.children ?? []).filter(c => !claimed.has(c));

  // The ghost top, with a padding chain so each top person lands in their own generation row.
  const top = Math.max(...kept.map(id => gen.get(id)));
  const ghost = id => ({ id, rels: { parents: [], children: [], spouses: [] }, data: { gender: "M", "first name": "", "last name": "" } });
  const root = ghost(GHOST + "root");
  data.push(root);
  let pads = 0;
  for (const id of kept) {
    let holder = root;
    for (let k = top - gen.get(id); k > 0; k--) {
      const pad = ghost(GHOST + "pad" + (++pads));
      pad.rels.parents = [holder.id]; holder.rels.children.push(pad.id); data.push(pad); holder = pad;
    }
    holder.rels.children.push(id);
  }
  const progeny = view.all ? undefined : top + 1 + down;
  return { ...base, data, mainId: root.id, ancestry: 0, progeny, siblings: false, secondary };
}

/** One-tap views, named by what people want to see. Their numbers are upper bounds: the plan clamps them to what exists. */
export const PRESETS = Object.freeze([
  { key: "family", icon: "people", tone: "blue", view: { side: "both", up: 2, down: 2, branches: false, all: false } },
  { key: "ancestors", icon: "up", tone: "orange", view: { side: "both", up: 30, down: 0, branches: false, all: false } },
  { key: "descendants", icon: "down", tone: "green", view: { side: "both", up: 0, down: 30, branches: false, all: false } },
  { key: "cousins", icon: "branches", tone: "purple", view: { side: "both", up: 2, down: 1, branches: true, all: false } },
  { key: "everyone", icon: "tree", tone: "teal", view: { side: "both", up: 2, down: 2, branches: false, all: true } }
]);

/** The preset this view is, if any (generations count as equal once both reach what exists). */
export function matchPreset(view, maxUp = 30, maxDown = 30) {
  return PRESETS.find(({ view: p }) => {
    if (p.all || view.all) return p.all === view.all;
    return p.side === view.side && p.branches === view.branches
      && Math.min(p.up, maxUp) === Math.min(view.up, maxUp) && Math.min(p.down, maxDown) === Math.min(view.down, maxDown);
  }) ?? null;
}

/** How many different real people a plan draws (cards, partners beside them, siblings of the focus). */
export function countPlan(plan) {
  const byId = new Map(plan.data.map(n => [n.id, n]));
  const shown = new Set();
  const add = id => { if (byId.has(id) && !isGhost(id)) shown.add(id); };
  const down = (id, depth, seen = new Set()) => {
    if (seen.has(id)) return; seen.add(id);
    add(id); (byId.get(id).rels.spouses ?? []).forEach(add);
    if (plan.progeny !== undefined && depth >= plan.progeny) return;
    for (const c of byId.get(id).rels.children ?? []) if (byId.has(c)) down(c, depth + 1, seen);
  };
  down(plan.mainId, 0);
  if (plan.ancestry > 0) {
    let level = [plan.mainId];
    for (let depth = 0; depth < plan.ancestry && level.length; depth++) {
      level = level.flatMap(id => (byId.get(id).rels.parents ?? []).filter(p => byId.has(p)));
      level.forEach(add);
    }
  }
  if (plan.siblings) {
    const parents = byId.get(plan.mainId).rels.parents ?? [];
    for (const n of plan.data) if (n.id !== plan.mainId && (n.rels.parents ?? []).some(p => parents.includes(p))) add(n.id);
  }
  return shown.size;
}

/**
 * The copy of a person to treat as "the" person when they are drawn more than once (married into two shown families):
 * their own line's card, not the extra card in the family whose children hang elsewhere.
 */
export function primaryCopies(treeData, secondary = new Set()) {
  const groups = new Map();
  for (const d of treeData) { const id = d.data?.id; if (!groups.has(id)) groups.set(id, []); groups.get(id).push(d); }
  const primary = new Map();
  for (const [id, copies] of groups) {
    primary.set(id, copies.length === 1 ? copies[0]
      : copies.find(d => !d.added && !secondary.has(id))
        ?? copies.find(d => d.added && !(d.spouse && !d.spouse.added && secondary.has(d.spouse.data?.id)))
        ?? copies[0]);
  }
  return primary;
}
