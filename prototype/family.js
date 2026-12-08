// Family graph helpers: lookups, kinship terms, search and dates.
import { getLang, parseDate } from "./i18n.js";

export function createFamily(people) {
  const byId = new Map(people.map(person => [person.id, { ...person, children: [] }]));
  for (const person of byId.values()) {
    person.parents = person.parents.filter(id => byId.has(id));
    for (const parentId of person.parents) byId.get(parentId).children.push(person.id);
  }
  const get = id => byId.get(id);
  const event = (person, type) => person.events?.find(item => item.type === type);
  const birthKey = id => parseDate(event(get(id), "birth")?.date)?.y ?? 9999;
  const byBirth = (a, b) => birthKey(a) - birthKey(b);
  for (const person of byId.values()) person.children.sort(byBirth);

  function siblings(id) {
    const person = get(id);
    const set = new Set();
    for (const parentId of person.parents) for (const child of get(parentId).children) if (child !== id) set.add(child);
    return [...set].sort(byBirth);
  }
  function parentsOrdered(id) {
    return [...get(id).parents].sort((a, b) => (get(a).gender === "M" ? 0 : 1) - (get(b).gender === "M" ? 0 : 1));
  }

  // Generation numbers: walk the graph (parent -1, child +1, partner same), then shift so the oldest is 1.
  const generation = new Map();
  for (const start of byId.keys()) {
    if (generation.has(start)) continue;
    const component = [start];
    generation.set(start, 0);
    for (let i = 0; i < component.length; i++) {
      const id = component[i], level = generation.get(id), person = get(id);
      const links = [...person.parents.map(p => [p, -1]), ...person.children.map(c => [c, 1]), ...person.partners.filter(get).map(p => [p, 0])];
      for (const [next, delta] of links) if (!generation.has(next)) { generation.set(next, level + delta); component.push(next); }
    }
    const min = Math.min(...component.map(id => generation.get(id)));
    for (const id of component) generation.set(id, generation.get(id) - min + 1);
  }

  return { byId, get, event, siblings, parentsOrdered, byBirth, generation, all: [...byId.values()] };
}

export const fullName = person => `${person.given} ${person.surname}`;
export function lifeYears(family, person) {
  const birth = parseDate(family.event(person, "birth")?.date);
  const death = parseDate(family.event(person, "death")?.date);
  if (!birth && !death) return "";
  const fmt = date => (date?.approx ? "~" : "") + (date?.y ?? "?");
  return death ? `${fmt(birth)} – ${fmt(death)}` : `${fmt(birth)}`;
}
export function age(family, person, today = new Date()) {
  const birth = parseDate(family.event(person, "birth")?.date);
  if (!birth) return null;
  const deathDate = parseDate(family.event(person, "death")?.date);
  const end = deathDate ? { y: deathDate.y, m: deathDate.m ?? 12, d: deathDate.d ?? 31 } : { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
  let years = end.y - birth.y;
  if (birth.m && (end.m < birth.m || (end.m === birth.m && end.d < (birth.d ?? 1)))) years--;
  return { years, deceased: Boolean(deathDate) };
}

// ---------- Search ----------
export function normalize(text) {
  return String(text ?? "").toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
}
export function searchPeople(family, query, lv) {
  const q = normalize(query).trim();
  if (!q) return [];
  const terms = q.split(/\s+/);
  const results = [];
  for (const person of family.all) {
    const names = normalize([person.given, person.surname, person.birthName, person.nickname].filter(Boolean).join(" "));
    const extra = normalize(person.events.map(e => [e.place, lv(e.value)].join(" ")).join(" "));
    let score = 0;
    for (const term of terms) {
      if (names.split(" ").some(word => word.startsWith(term))) score += 3;
      else if (names.includes(term)) score += 2;
      else if (extra.includes(term)) score += 1;
      else { score = 0; break; }
    }
    if (score) results.push({ person, score });
  }
  return results.sort((a, b) => b.score - a.score || a.person.given.localeCompare(b.person.given)).map(r => r.person);
}

// ---------- Kinship ----------
function ancestorDepths(family, id) {
  // depth and the first parent stepped through from `id` (for father/mother side).
  const out = new Map([[id, { depth: 0, via: null }]]);
  const queue = [id];
  while (queue.length) {
    const current = queue.shift();
    const { depth, via } = out.get(current);
    for (const parentId of family.get(current).parents) {
      if (out.has(parentId)) continue;
      out.set(parentId, { depth: depth + 1, via: via ?? parentId });
      queue.push(parentId);
    }
  }
  return out;
}

function bloodRelation(family, fromId, toId) {
  const a = ancestorDepths(family, fromId);
  const b = ancestorDepths(family, toId);
  let best = null;
  for (const [ancestor, info] of a) {
    const other = b.get(ancestor);
    if (!other) continue;
    const total = info.depth + other.depth;
    if (!best || total < best.up + best.down || (total === best.up + best.down && info.depth < best.up)) {
      best = { up: info.depth, down: other.depth, via: info.via, ancestor };
    }
  }
  if (!best) return null;
  best.side = best.via ? (family.get(best.via).gender === "M" ? "father" : "mother") : null;
  return best;
}

const TERMS = {
  hr: {
    self: ["ti", "ti"], parent: ["otac", "majka"], grand: ["djed", "baka"], great: ["pradjed", "prabaka"], great2: ["čukundjed", "čukunbaka"],
    child: ["sin", "kći"], grandchild: ["unuk", "unuka"], greatgrandchild: ["praunuk", "praunuka"],
    sibling: ["brat", "sestra"], uncleF: ["stric", "teta"], uncleM: ["ujak", "teta"], greatUncle: ["prastric", "prateta"], greatUncleM: ["praujak", "prateta"],
    nephew: ["nećak", "nećakinja"], grandnephew: ["pranećak", "pranećakinja"], cousin: ["bratić", "sestrična"],
    distant: ["rođak", "rođakinja"], spouse: ["suprug", "supruga"], partner: ["partner", "partnerica"],
    inlawParentOfWife: ["punac", "punica"], inlawParentOfHusband: ["svekar", "svekrva"], childSpouse: ["zet", "snaha"],
    siblingInLaw: ["šogor", "šogorica"], auntHusband: ["tetak", "tetak"], uncleWifeF: ["strina", "strina"], uncleWifeM: ["ujna", "ujna"],
    affinal: ["rod po braku", "rod po braku"]
  },
  en: {
    self: ["you", "you"], parent: ["father", "mother"], grand: ["grandfather", "grandmother"], great: ["great-grandfather", "great-grandmother"],
    great2: ["great-great-grandfather", "great-great-grandmother"], child: ["son", "daughter"], grandchild: ["grandson", "granddaughter"],
    greatgrandchild: ["great-grandson", "great-granddaughter"], sibling: ["brother", "sister"], uncleF: ["uncle", "aunt"], uncleM: ["uncle", "aunt"],
    greatUncle: ["great-uncle", "great-aunt"], greatUncleM: ["great-uncle", "great-aunt"], nephew: ["nephew", "niece"],
    grandnephew: ["grandnephew", "grandniece"], cousin: ["cousin", "cousin"], distant: ["relative", "relative"],
    spouse: ["husband", "wife"], partner: ["partner", "partner"], inlawParentOfWife: ["father-in-law", "mother-in-law"],
    inlawParentOfHusband: ["father-in-law", "mother-in-law"], childSpouse: ["son-in-law", "daughter-in-law"],
    siblingInLaw: ["brother-in-law", "sister-in-law"], auntHusband: ["uncle (by marriage)", "uncle"], uncleWifeF: ["aunt (by marriage)", "aunt (by marriage)"],
    uncleWifeM: ["aunt (by marriage)", "aunt (by marriage)"], affinal: ["relative by marriage", "relative by marriage"]
  },
  de: {
    self: ["du", "du"], parent: ["Vater", "Mutter"], grand: ["Großvater", "Großmutter"], great: ["Urgroßvater", "Urgroßmutter"],
    great2: ["Ururgroßvater", "Ururgroßmutter"], child: ["Sohn", "Tochter"], grandchild: ["Enkel", "Enkelin"], greatgrandchild: ["Urenkel", "Urenkelin"],
    sibling: ["Bruder", "Schwester"], uncleF: ["Onkel", "Tante"], uncleM: ["Onkel", "Tante"], greatUncle: ["Großonkel", "Großtante"],
    greatUncleM: ["Großonkel", "Großtante"], nephew: ["Neffe", "Nichte"], grandnephew: ["Großneffe", "Großnichte"], cousin: ["Cousin", "Cousine"],
    distant: ["Verwandter", "Verwandte"], spouse: ["Ehemann", "Ehefrau"], partner: ["Partner", "Partnerin"],
    inlawParentOfWife: ["Schwiegervater", "Schwiegermutter"], inlawParentOfHusband: ["Schwiegervater", "Schwiegermutter"],
    childSpouse: ["Schwiegersohn", "Schwiegertochter"], siblingInLaw: ["Schwager", "Schwägerin"], auntHusband: ["angeheirateter Onkel", "Onkel"],
    uncleWifeF: ["angeheiratete Tante", "angeheiratete Tante"], uncleWifeM: ["angeheiratete Tante", "angeheiratete Tante"],
    affinal: ["angeheiratet", "angeheiratet"]
  }
};
const term = (key, gender) => TERMS[getLang()][key][gender === "F" ? 1 : 0];

function bloodTerm(rel, gender) {
  const { up, down, side } = rel;
  const maternal = side === "mother";
  if (up === 0 && down === 0) return term("self", gender);
  if (down === 0) return term(["", "parent", "grand", "great", "great2"][up] ?? "great2", gender);
  if (up === 0) return term(["", "child", "grandchild", "greatgrandchild"][down] ?? "greatgrandchild", gender);
  if (up === 1 && down === 1) return term("sibling", gender);
  if (up === 2 && down === 1) return term(maternal ? "uncleM" : "uncleF", gender);
  if (up === 3 && down === 1) return term(maternal ? "greatUncleM" : "greatUncle", gender);
  if (up === 1 && down === 2) return term("nephew", gender);
  if (up === 1 && down === 3) return term("grandnephew", gender);
  if (up === 2 && down === 2) return term("cousin", gender);
  return term("distant", gender);
}

/** Returns { label, side, path } describing how `toId` relates to `fromId`. */
export function relationship(family, fromId, toId) {
  const target = family.get(toId);
  const me = family.get(fromId);
  if (!target || !me) return null;
  const path = findPath(family, fromId, toId);
  const blood = bloodRelation(family, fromId, toId);
  if (blood) return { label: bloodTerm(blood, target.gender), side: blood.up >= 2 ? blood.side : null, path, blood: true };

  const married = (a, b) => family.get(a).events.some(e => e.type === "marriage" && e.with === b) || family.get(b).events.some(e => e.type === "marriage" && e.with === a);
  if (me.partners.includes(toId)) return { label: term(married(fromId, toId) ? "spouse" : "partner", target.gender), path };
  // Target is the partner of my blood relative.
  for (const partnerId of target.partners) {
    const rel = bloodRelation(family, fromId, partnerId);
    if (!rel) continue;
    let key = "affinal";
    if (rel.up === 0 && rel.down === 1) key = "childSpouse";
    else if (rel.up === 1 && rel.down === 1) key = "siblingInLaw";
    else if (rel.up === 2 && rel.down === 1) key = family.get(partnerId).gender === "F" ? "auntHusband" : rel.side === "mother" ? "uncleWifeM" : "uncleWifeF";
    return { label: term(key, target.gender), side: rel.up >= 2 ? rel.side : null, path };
  }
  // Target is a blood relative of my partner.
  for (const partnerId of me.partners) {
    const rel = bloodRelation(family, partnerId, toId);
    if (!rel) continue;
    let key = "affinal";
    if (rel.up === 1 && rel.down === 0) key = me.gender === "F" ? "inlawParentOfHusband" : "inlawParentOfWife";
    else if (rel.up === 1 && rel.down === 1) key = "siblingInLaw";
    return { label: term(key, target.gender), path };
  }
  return path ? { label: term("affinal", target.gender), path } : { label: null, path: null };
}

function findPath(family, fromId, toId) {
  const previous = new Map([[fromId, null]]);
  const queue = [fromId];
  while (queue.length) {
    const id = queue.shift();
    if (id === toId) break;
    const person = family.get(id);
    for (const next of [...person.parents, ...person.children, ...person.partners]) {
      if (!previous.has(next) && family.get(next)) { previous.set(next, id); queue.push(next); }
    }
  }
  if (!previous.has(toId)) return null;
  const path = [];
  for (let id = toId; id; id = previous.get(id)) path.unshift(id);
  return path;
}

// ---------- Dates for "coming up" ----------
export function upcomingBirthdays(family, today = new Date(), days = 30) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const out = [];
  for (const person of family.all) {
    if (family.event(person, "death")) continue;
    const birth = parseDate(family.event(person, "birth")?.date);
    if (!birth?.m || !birth.d) continue;
    let next = new Date(start.getFullYear(), birth.m - 1, birth.d);
    if (next < start) next = new Date(start.getFullYear() + 1, birth.m - 1, birth.d);
    const inDays = Math.round((next - start) / 86400000);
    if (inDays <= days) out.push({ person, inDays, turns: next.getFullYear() - birth.y });
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}
export function onThisDay(family, today = new Date()) {
  const m = today.getMonth() + 1, d = today.getDate();
  const out = [];
  for (const person of family.all) for (const item of person.events) {
    const date = parseDate(item.date);
    if (date?.m === m && date?.d === d && !date.approx && item.type !== "birth") out.push({ person, event: item, years: today.getFullYear() - date.y });
  }
  return out;
}
