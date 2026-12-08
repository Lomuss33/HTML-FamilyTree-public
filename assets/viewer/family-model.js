// Read-only helpers over decrypted family-chart nodes: lookups, generations,
// search, kinship terms and dates. Nodes are never mutated.
import { getLang, parseDate } from "./i18n.js";

// Optional detail fields. Missing fields are simply not shown.
export const DETAIL_FIELDS = ["birth place", "death date", "death place", "burial place", "residence", "occupation",
  "education", "maiden name", "nickname", "story", "phone", "email", "address"];

export function createFamilyModel(nodes) {
  const byId = new Map();
  for (const node of nodes) {
    const data = node.data ?? {};
    byId.set(node.id, {
      id: node.id, data, living: node.living !== false,
      given: String(data["first name"] ?? "").trim(), surname: String(data["last name"] ?? "").trim(),
      gender: data.gender === "F" ? "F" : data.gender === "M" ? "M" : "",
      parents: [...(node.rels?.parents ?? [])], children: [...(node.rels?.children ?? [])], spouses: [...(node.rels?.spouses ?? [])]
    });
  }
  for (const person of byId.values()) for (const key of ["parents", "children", "spouses"]) person[key] = person[key].filter(id => byId.has(id));
  const get = id => byId.get(id);
  const birthYear = id => parseDate(get(id)?.data.birthday)?.y ?? 9999;
  const byBirth = (a, b) => birthYear(a) - birthYear(b);
  for (const person of byId.values()) person.children.sort(byBirth);

  function siblings(id) {
    const set = new Set();
    for (const parentId of get(id).parents) for (const child of get(parentId).children) if (child !== id) set.add(child);
    return [...set].sort(byBirth);
  }
  function parentsOrdered(id) {
    return [...get(id).parents].sort((a, b) => (get(a).gender === "F" ? 1 : 0) - (get(b).gender === "F" ? 1 : 0));
  }
  // Generations: walk parent -1 / child +1 / spouse 0, then shift so the oldest is 1.
  const generation = new Map();
  for (const start of byId.keys()) {
    if (generation.has(start)) continue;
    const component = [start];
    generation.set(start, 0);
    for (let i = 0; i < component.length; i++) {
      const person = get(component[i]), level = generation.get(component[i]);
      for (const [next, delta] of [...person.parents.map(p => [p, -1]), ...person.children.map(c => [c, 1]), ...person.spouses.map(s => [s, 0])]) {
        if (!generation.has(next)) { generation.set(next, level + delta); component.push(next); }
      }
    }
    const min = Math.min(...component.map(id => generation.get(id)));
    for (const id of component) generation.set(id, generation.get(id) - min + 1);
  }
  return { byId, get, all: [...byId.values()], siblings, parentsOrdered, byBirth, generation,
    generationCount: Math.max(0, ...generation.values()) };
}

/** Blood relatives by group (id lists) for the short profile's counts and tree highlighting. */
export function familyGroups(model, id) {
  const person = model.get(id);
  if (!person) return null;
  const walk = (start, key) => {
    const seen = new Set(), queue = [...model.get(start)[key]];
    while (queue.length) { const next = queue.shift(); if (seen.has(next) || next === start) continue; seen.add(next); queue.push(...model.get(next)[key]); }
    return [...seen];
  };
  const childrenOf = ids => [...new Set(ids.flatMap(x => model.get(x).children))];
  const siblings = model.siblings(id);
  const auntsUncles = [...new Set(person.parents.flatMap(p => model.siblings(p)))];
  const grandchildren = childrenOf(person.children);
  return {
    siblings, children: [...person.children], grandchildren, greatGrandchildren: childrenOf(grandchildren),
    auntsUncles, cousins: childrenOf(auntsUncles), niecesNephews: childrenOf(siblings),
    ancestors: walk(id, "parents"), descendants: walk(id, "children")
  };
}

export const fullName = person => [person.given, person.surname].filter(Boolean).join(" ") || "?";
export const initials = person => ((person.given[0] ?? "") + (person.surname[0] ?? "")).toUpperCase() || "?";
export function hue(text) { let h = 0; for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
export const isDeceased = person => person.living === false || Boolean(person.data["death date"]);
export function lifeYears(person) {
  const birth = parseDate(person.data.birthday), death = parseDate(person.data["death date"]);
  const fmt = date => (date?.approx ? "~" : "") + (date?.y ?? "?");
  if (!birth && !death) return "";
  return death ? `${fmt(birth)} – ${fmt(death)}` : fmt(birth);
}
export function age(person, today = new Date()) {
  const birth = parseDate(person.data.birthday);
  if (!birth) return null;
  const death = parseDate(person.data["death date"]);
  const end = death ? { y: death.y, m: death.m ?? 12, d: death.d ?? 31 } : { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
  let years = end.y - birth.y;
  if (birth.m && (end.m < birth.m || (end.m === birth.m && end.d < (birth.d ?? 1)))) years--;
  return years >= 0 && years < 130 ? { years, deceased: Boolean(death) } : null;
}

// ---------- Search ----------
// "Đ" is typed as "dj" or just "d", so search text carries both spellings.
export function normalize(text, dj = "dj") {
  return String(text ?? "").toLowerCase().replace(/đ/g, dj).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
}
export function searchPeople(model, query) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const results = [];
  for (const person of model.all) {
    const d = person.data;
    const both = text => normalize(text) + (/đ/i.test(text) ? " " + normalize(text, "d") : "");
    const names = both([person.given, person.surname, d["maiden name"], d.nickname].filter(Boolean).join(" "));
    const extra = both([d.birthday, d["death date"], d["birth place"], d["death place"], d["burial place"], d.residence,
      d.occupation, d.education, d.story].filter(Boolean).join(" "));
    let score = 0;
    for (const term of terms) {
      if (names.split(" ").some(word => word.startsWith(term))) score += 3;
      else if (names.includes(term)) score += 2;
      else if (extra.includes(term)) score += 1;
      else { score = 0; break; }
    }
    if (score) results.push({ person, score });
  }
  return results.sort((a, b) => b.score - a.score || fullName(a.person).localeCompare(fullName(b.person), getLang())).map(r => r.person);
}

// ---------- Kinship ----------
function ancestorDepths(model, id) {
  const out = new Map([[id, { depth: 0, via: null }]]);
  const queue = [id];
  while (queue.length) {
    const current = queue.shift();
    const { depth, via } = out.get(current);
    for (const parentId of model.get(current).parents) {
      if (out.has(parentId)) continue;
      out.set(parentId, { depth: depth + 1, via: via ?? parentId });
      queue.push(parentId);
    }
  }
  return out;
}
function bloodRelation(model, fromId, toId) {
  const a = ancestorDepths(model, fromId), b = ancestorDepths(model, toId);
  let best = null;
  for (const [ancestor, info] of a) {
    const other = b.get(ancestor);
    if (!other) continue;
    const total = info.depth + other.depth;
    if (!best || total < best.up + best.down || (total === best.up + best.down && info.depth < best.up)) best = { up: info.depth, down: other.depth, via: info.via, viaTo: other.via };
  }
  if (!best) return null;
  best.side = best.via ? (model.get(best.via).gender === "F" ? "mother" : "father") : null;
  // Cousins: is the linking aunt/uncle a man or a woman (hr: stričević / ujčević / tetić).
  best.toSide = best.viaTo ? (model.get(best.viaTo).gender === "F" ? "mother" : "father") : null;
  // Siblings sharing only one parent are half-siblings.
  if (best.up === 1 && best.down === 1) {
    const a1 = model.get(fromId).parents, b1 = model.get(toId).parents;
    best.half = a1.length === 2 && b1.length === 2 && a1.filter(id => b1.includes(id)).length === 1;
  }
  return best;
}

const TERMS = {
  hr: {
    self: ["ti", "ti"], parent: ["otac", "majka"], grand: ["djed", "baka"], great: ["pradjed", "prabaka"], great2: ["čukundjed", "čukunbaka"],
    child: ["sin", "kći"], grandchild: ["unuk", "unuka"], greatgrandchild: ["praunuk", "praunuka"], sibling: ["brat", "sestra"],
    uncleF: ["stric", "tetka"], uncleM: ["ujak", "tetka"], greatUncle: ["prastric", "pratetka"], greatUncleM: ["praujak", "pratetka"],
    nephew: ["nećak", "nećakinja"], nephewB: ["sinovac", "sinovica"], nephewS: ["sestrić", "sestrična"], grandnephew: ["pranećak", "pranećakinja"],
    cousin: ["bratić", "sestrična"], cousinF: ["stričević", "stričevka"], cousinM: ["ujčević", "ujčevka"], cousinT: ["tetkić", "tetkana"], distant: ["rođak", "rođakinja"],
    halfSibling: ["polubrat", "polusestra"], stepParent: ["očuh", "maćeha"], stepChild: ["pastorak", "pastorka"],
    spouse: ["suprug", "supruga"], exSpouse: ["bivši suprug", "bivša supruga"], fiance: ["zaručnik", "zaručnica"], partner: ["partner", "partnerica"], lateSpouse: ["pokojni suprug", "pokojna supruga"], parentInLawW: ["punac", "punica"], parentInLawH: ["svekar", "svekrva"], childSpouse: ["zet", "snaha"],
    siblingInLaw: ["šogor", "šogorica"], siblingSpouse: ["zet", "snaha"], wifeSibling: ["šurjak", "svastika"], husbandSibling: ["djever", "zaova"],
    wifeSisterHusband: ["pašanac", "pašanac"], husbandBrotherWife: ["jetrva", "jetrva"], coSiblingInLaw: ["šogor", "šogorica"],
    auntHusband: ["tetak", "tetak"], uncleWifeF: ["strina", "strina"], uncleWifeM: ["ujna", "ujna"],
    affinal: ["rod po braku", "rod po braku"]
  },
  en: {
    self: ["you", "you"], parent: ["father", "mother"], grand: ["grandfather", "grandmother"], great: ["great-grandfather", "great-grandmother"],
    great2: ["great-great-grandfather", "great-great-grandmother"], child: ["son", "daughter"], grandchild: ["grandson", "granddaughter"],
    greatgrandchild: ["great-grandson", "great-granddaughter"], sibling: ["brother", "sister"], uncleF: ["uncle", "aunt"], uncleM: ["uncle", "aunt"],
    greatUncle: ["great-uncle", "great-aunt"], greatUncleM: ["great-uncle", "great-aunt"], nephew: ["nephew", "niece"],
    grandnephew: ["grandnephew", "grandniece"], nephewB: ["nephew", "niece"], nephewS: ["nephew", "niece"], cousin: ["cousin", "cousin"], cousinF: ["cousin", "cousin"], cousinM: ["cousin", "cousin"],
    cousinT: ["cousin", "cousin"], distant: ["relative", "relative"], spouse: ["husband", "wife"], exSpouse: ["ex-husband", "ex-wife"], fiance: ["fiancé", "fiancée"], partner: ["partner", "partner"], lateSpouse: ["late husband", "late wife"],
    halfSibling: ["half-brother", "half-sister"], stepParent: ["stepfather", "stepmother"], stepChild: ["stepson", "stepdaughter"],
    parentInLawW: ["father-in-law", "mother-in-law"], parentInLawH: ["father-in-law", "mother-in-law"], childSpouse: ["son-in-law", "daughter-in-law"],
    siblingInLaw: ["brother-in-law", "sister-in-law"], siblingSpouse: ["brother-in-law", "sister-in-law"], wifeSibling: ["brother-in-law", "sister-in-law"],
    husbandSibling: ["brother-in-law", "sister-in-law"], wifeSisterHusband: ["brother-in-law", "brother-in-law"],
    husbandBrotherWife: ["sister-in-law", "sister-in-law"], coSiblingInLaw: ["brother-in-law", "sister-in-law"], auntHusband: ["uncle", "uncle"],
    uncleWifeF: ["aunt", "aunt"], uncleWifeM: ["aunt", "aunt"], affinal: ["relative by marriage", "relative by marriage"]
  },
  de: {
    self: ["du", "du"], parent: ["Vater", "Mutter"], grand: ["Großvater", "Großmutter"], great: ["Urgroßvater", "Urgroßmutter"],
    great2: ["Ururgroßvater", "Ururgroßmutter"], child: ["Sohn", "Tochter"], grandchild: ["Enkel", "Enkelin"], greatgrandchild: ["Urenkel", "Urenkelin"],
    sibling: ["Bruder", "Schwester"], uncleF: ["Onkel", "Tante"], uncleM: ["Onkel", "Tante"], greatUncle: ["Großonkel", "Großtante"],
    greatUncleM: ["Großonkel", "Großtante"], nephew: ["Neffe", "Nichte"], nephewB: ["Neffe", "Nichte"], nephewS: ["Neffe", "Nichte"], grandnephew: ["Großneffe", "Großnichte"], cousin: ["Cousin", "Cousine"],
    cousinF: ["Cousin", "Cousine"], cousinM: ["Cousin", "Cousine"], cousinT: ["Cousin", "Cousine"],
    distant: ["Verwandter", "Verwandte"], spouse: ["Ehemann", "Ehefrau"], exSpouse: ["Ex-Mann", "Ex-Frau"], fiance: ["Verlobter", "Verlobte"], partner: ["Partner", "Partnerin"], lateSpouse: ["verstorbener Ehemann", "verstorbene Ehefrau"], halfSibling: ["Halbbruder", "Halbschwester"],
    stepParent: ["Stiefvater", "Stiefmutter"], stepChild: ["Stiefsohn", "Stieftochter"], parentInLawW: ["Schwiegervater", "Schwiegermutter"],
    parentInLawH: ["Schwiegervater", "Schwiegermutter"], childSpouse: ["Schwiegersohn", "Schwiegertochter"], siblingInLaw: ["Schwager", "Schwägerin"],
    siblingSpouse: ["Schwager", "Schwägerin"], wifeSibling: ["Schwager", "Schwägerin"], husbandSibling: ["Schwager", "Schwägerin"],
    wifeSisterHusband: ["Schwager", "Schwager"], husbandBrotherWife: ["Schwägerin", "Schwägerin"], coSiblingInLaw: ["Schwager", "Schwägerin"],
    auntHusband: ["Onkel", "Onkel"], uncleWifeF: ["Tante", "Tante"], uncleWifeM: ["Tante", "Tante"], affinal: ["angeheiratet", "angeheiratet"]
  }
};
// No gender recorded: show both words ("brat/sestra") so it still reads right and is clearly incomplete.
const term = (key, gender) => {
  const [m, f] = TERMS[getLang()][key];
  return gender === "F" ? f : gender === "M" ? m : m === f ? m : m + "/" + f;
};
function bloodKey({ up, down, side, toSide, half }) {
  const maternal = side === "mother";
  if (up === 0 && down === 0) return "self";
  if (down === 0) return ["", "parent", "grand", "great", "great2"][up] ?? "great2";
  if (up === 0) return ["", "child", "grandchild", "greatgrandchild"][down] ?? "greatgrandchild";
  if (up === 1 && down === 1) return half ? "halfSibling" : "sibling";
  if (up === 2 && down === 1) return maternal ? "uncleM" : "uncleF";
  if (up === 3 && down === 1) return maternal ? "greatUncleM" : "greatUncle";
  // Brother's children: sinovac / sinovica; sister's children: sestrić / sestrična.
  if (up === 1 && down === 2) return toSide === "mother" ? "nephewS" : toSide === "father" ? "nephewB" : "nephew";
  if (up === 1 && down === 3) return "grandnephew";
  // First cousins, named after the linking aunt or uncle: stričević (father's brother), ujčević (mother's brother), tetić (an aunt).
  if (up === 2 && down === 2) return toSide === "mother" ? "cousinT" : maternal ? "cousinM" : "cousinF";
  return "distant";
}
/** Family-list group for a kinship key; the tree colours follow the direction (up, down, side) and marriage. */
const GROUP_OF = {
  parent: "parents", spouse: "partners", exSpouse: "partners", fiance: "partners", partner: "partners", lateSpouse: "partners", child: "children", sibling: "siblings", halfSibling: "siblings",
  grand: "grand", great: "grand", great2: "grand", grandchild: "grandkids", greatgrandchild: "grandkids",
  uncleF: "aunts", uncleM: "aunts", greatUncle: "aunts", greatUncleM: "aunts", auntHusband: "aunts", uncleWifeF: "aunts", uncleWifeM: "aunts",
  nephew: "nephews", nephewB: "nephews", nephewS: "nephews", grandnephew: "nephews",
  cousin: "cousins", cousinF: "cousins", cousinM: "cousins", cousinT: "cousins",
  stepParent: "inlaw", stepChild: "inlaw", parentInLawW: "inlaw", parentInLawH: "inlaw", childSpouse: "inlaw", siblingInLaw: "inlaw",
  siblingSpouse: "inlaw", wifeSibling: "inlaw", husbandSibling: "inlaw", wifeSisterHusband: "inlaw", husbandBrotherWife: "inlaw", coSiblingInLaw: "inlaw"
};
const KIND_OF_GROUP = { parents: "parent", partners: "partner", children: "child", siblings: "sibling",
  grand: "up", aunts: "up", grandkids: "down", nephews: "down", cousins: "side", inlaw: "inlaw" };
export const roleGroup = key => GROUP_OF[key] ?? null;
export const roleKind = key => KIND_OF_GROUP[GROUP_OF[key]] ?? null;
/** { label, side, path } for how `toId` relates to `fromId`, or null when unknown. */
export function relationship(model, fromId, toId) {
  const target = model.get(toId), me = model.get(fromId);
  if (!target || !me) return null;
  const path = findPath(model, fromId, toId);
  const done = (key, kin, side = null) => ({ key, label: term(key, target.gender), side, path, kin });
  const blood = bloodRelation(model, fromId, toId);
  if (blood) return done(bloodKey(blood), kinOf(blood), blood.up >= 2 ? blood.side : null);
  if (me.spouses.includes(toId)) {
    const { status } = union(model, fromId, toId);
    const key = status === "divorced" ? "exSpouse" : status === "engaged" ? "fiance" : status === "partners" ? "partner"
      : target.data["death date"] ? "lateSpouse" : "spouse";
    return done(key, "close");
  }
  // Married to my blood relative.
  for (const spouseId of target.spouses) {
    const rel = bloodRelation(model, fromId, spouseId);
    if (!rel) continue;
    let key = "affinal";
    if (rel.up === 1 && rel.down === 0) key = "stepParent";
    else if (rel.up === 0 && rel.down === 1) key = "childSpouse";
    else if (rel.up === 1 && rel.down === 1) key = "siblingSpouse";
    else if (rel.up === 2 && rel.down === 1) key = model.get(spouseId).gender === "F" ? "auntHusband" : rel.side === "mother" ? "uncleWifeM" : "uncleWifeF";
    return done(key, "inlaw", rel.up >= 2 ? rel.side : null);
  }
  // My partner's blood relative.
  for (const spouseId of me.spouses) {
    const rel = bloodRelation(model, spouseId, toId);
    if (!rel) continue;
    let key = "affinal";
    if (rel.up === 1 && rel.down === 0) key = me.gender === "F" ? "parentInLawH" : "parentInLawW";
    else if (rel.up === 0 && rel.down === 1) key = "stepChild";
    else if (rel.up === 1 && rel.down === 1) key = me.gender === "F" ? "husbandSibling" : me.gender === "M" ? "wifeSibling" : "siblingInLaw";
    return done(key, "inlaw");
  }
  // Married to my partner's brother or sister: pašanac / jetrva.
  for (const spouseId of me.spouses) for (const otherId of target.spouses) {
    const rel = bloodRelation(model, spouseId, otherId);
    if (rel?.up !== 1 || rel.down !== 1) continue;
    const key = me.gender === "M" && target.gender === "M" ? "wifeSisterHusband" : me.gender === "F" && target.gender === "F" ? "husbandBrotherWife" : "coSiblingInLaw";
    return done(key, "inlaw");
  }
  return path ? done("affinal", "inlaw") : null;
}
/** A couple's status, wedding date and place. Stored on both partners as "union status__ref__<partner id>" etc.,
 *  which the chart's edit form mirrors to the partner automatically. */
export const UNION_STATUSES = ["married", "engaged", "partners", "divorced"];
export function union(model, aId, bId) {
  const a = model.get(aId)?.data ?? {}, b = model.get(bId)?.data ?? {};
  const read = field => String(a[field + "__ref__" + bId] ?? b[field + "__ref__" + aId] ?? "").trim();
  const status = read("union status");
  return { status: UNION_STATUSES.includes(status) ? status : "", date: read("union date"), place: read("union place") };
}
// Broad kinship circles used to group the People list for newcomers.
export const KIN_ORDER = ["self", "close", "lineage", "extended", "cousins", "inlaw", "none"];
function kinOf({ up, down }) {
  if (!up && !down) return "self";
  if (up <= 1 && down <= 1) return "close";
  if (!up || !down) return "lineage";
  if (up === 1 || down === 1) return "extended";
  return "cousins";
}
function findPath(model, fromId, toId) {
  const previous = new Map([[fromId, null]]);
  const queue = [fromId];
  while (queue.length) {
    const id = queue.shift();
    if (id === toId) break;
    const person = model.get(id);
    for (const next of [...person.parents, ...person.children, ...person.spouses]) if (!previous.has(next)) { previous.set(next, id); queue.push(next); }
  }
  if (!previous.has(toId)) return null;
  const path = [];
  for (let id = toId; id; id = previous.get(id)) path.unshift(id);
  return path;
}

// ---------- Dates ----------
export function upcomingBirthdays(model, today = new Date(), days = 30) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const out = [];
  for (const person of model.all) {
    if (isDeceased(person)) continue;
    const birth = parseDate(person.data.birthday);
    if (!birth?.m || !birth.d) continue;
    let next = new Date(start.getFullYear(), birth.m - 1, birth.d);
    if (next < start) next = new Date(start.getFullYear() + 1, birth.m - 1, birth.d);
    const inDays = Math.round((next - start) / 86400000);
    if (inDays <= days) out.push({ person, inDays, turns: next.getFullYear() - birth.y });
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}
// Croatian Catholic name days (imendani) for common names, as month-day. Names not listed simply have no imendan.
const NAME_DAYS = {
  "01-21": "agneza janja", "02-03": "blaz", "02-14": "valentin valentina", "02-24": "matija",
  "03-19": "josip jozo joso josipa jose josko", "04-23": "juraj jure jurica juro duro durdica", "04-25": "marko marka",
  "05-03": "filip", "05-12": "leopold", "05-22": "rita", "06-13": "ante antun anto antonija tonci toni tonka antonio",
  "06-15": "vid", "06-24": "ivan ivana ivo ivica ivanka ivka", "06-29": "petar pero pere petra pavao pavo pave paula pavla",
  "07-03": "toma", "07-11": "benedikt", "07-20": "ilija margareta", "07-22": "magdalena manda mande magda",
  "07-24": "kristina", "07-25": "jakov jakob jaksa", "07-26": "ana anica ankica ane", "07-29": "marta", "07-31": "ignacije ignac",
  "08-08": "dominik dinko", "08-10": "lovro lovre", "08-11": "klara", "08-15": "marija mara marica maja mare mira",
  "08-16": "roko", "08-18": "jelena helena lena", "08-24": "bartol bartul", "08-27": "monika", "08-28": "augustin",
  "09-03": "grgur grga", "09-21": "mate matej mato matea", "09-29": "mihael miho mijo mihovil mihaela mihaljo gabrijel gabrijela rafael",
  "10-02": "andela andelko andelka", "10-04": "franjo frane frano franka franciska", "10-18": "luka", "10-28": "simun sime simon",
  "11-04": "karlo", "11-11": "martin", "11-17": "elizabeta jelisava", "11-22": "cecilija", "11-25": "katarina kata kate katica kaja",
  "11-30": "andrija andrej andrea", "12-04": "barbara barica", "12-06": "nikola niko nika nikolina", "12-13": "lucija luce",
  "12-26": "stjepan stipe stipo stjepo stjepko stipan stjepana", "12-29": "david"
};
const NAME_DAY_OF = new Map(Object.entries(NAME_DAYS).flatMap(([md, names]) => names.split(" ").map(n => [n, md])));
export function nameDay(person) {
  const first = normalize(String(person.given ?? "").split(/[\s-]+/)[0] ?? "", "d");
  const md = NAME_DAY_OF.get(first);
  return md ? { m: Number(md.slice(0, 2)), d: Number(md.slice(3)) } : null;
}
/** Everything coming up in the next `days`: birthdays, imendani, death and wedding anniversaries, sorted by date. */
export function upcomingEvents(model, today = new Date(), days = 30) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const inDaysOf = (m, d) => {
    let next = new Date(start.getFullYear(), m - 1, d);
    if (next < start) next = new Date(start.getFullYear() + 1, m - 1, d);
    return { inDays: Math.round((next - start) / 86400000), year: next.getFullYear() };
  };
  const out = [];
  const seenCouples = new Set();
  for (const person of model.all) {
    const alive = !isDeceased(person);
    const birth = parseDate(person.data.birthday);
    if (alive && birth?.m && birth.d) { const { inDays, year } = inDaysOf(birth.m, birth.d); if (inDays <= days) out.push({ type: "birthday", person, inDays, years: birth.y ? year - birth.y : null }); }
    const nd = alive && nameDay(person);
    if (nd) { const { inDays } = inDaysOf(nd.m, nd.d); if (inDays <= days) out.push({ type: "nameday", person, inDays }); }
    const death = parseDate(person.data["death date"]);
    if (death?.m && death.d && !death.approx) { const { inDays, year } = inDaysOf(death.m, death.d); if (inDays <= days) out.push({ type: "memorial", person, inDays, years: death.y ? year - death.y : null }); }
    for (const spouseId of person.spouses) {
      const key = [person.id, spouseId].sort().join("|");
      if (seenCouples.has(key)) continue;
      seenCouples.add(key);
      const u = union(model, person.id, spouseId), wed = parseDate(u.date);
      if (u.status === "divorced" || !wed?.m || !wed.d) continue;
      const { inDays, year } = inDaysOf(wed.m, wed.d);
      if (inDays <= days) out.push({ type: "wedding", person, partner: model.get(spouseId), inDays, years: wed.y ? year - wed.y : null });
    }
  }
  const order = { birthday: 0, nameday: 1, wedding: 2, memorial: 3 };
  return out.sort((a, b) => a.inDays - b.inDays || order[a.type] - order[b.type]);
}
/** Yearly events for a calendar file (.ics): every birthday and imendan of the living, wedding and memorial days. */
export function calendarEvents(model) {
  const out = [];
  const seen = new Set();
  for (const person of model.all) {
    const alive = !isDeceased(person);
    const birth = parseDate(person.data.birthday);
    if (alive && birth?.m && birth.d) out.push({ type: "birthday", person, m: birth.m, d: birth.d, y: birth.y });
    const nd = alive && nameDay(person);
    if (nd) out.push({ type: "nameday", person, m: nd.m, d: nd.d });
    const death = parseDate(person.data["death date"]);
    if (death?.m && death.d && !death.approx) out.push({ type: "memorial", person, m: death.m, d: death.d, y: death.y });
    for (const spouseId of person.spouses) {
      const key = [person.id, spouseId].sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const u = union(model, person.id, spouseId), wed = parseDate(u.date);
      if (u.status !== "divorced" && wed?.m && wed.d) out.push({ type: "wedding", person, partner: model.get(spouseId), m: wed.m, d: wed.d, y: wed.y });
    }
  }
  return out;
}
/** Deceased relatives with a known burial place, grouped by cemetery (for Svi sveti). */
export function gravesByPlace(model) {
  const groups = new Map();
  for (const person of model.all) {
    const place = String(person.data["burial place"] ?? "").trim();
    if (!place || !isDeceased(person)) continue;
    if (!groups.has(place)) groups.set(place, []);
    groups.get(place).push(person);
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
}
export function onThisDay(model, today = new Date()) {
  const m = today.getMonth() + 1, d = today.getDate();
  const out = [];
  for (const person of model.all) {
    const death = parseDate(person.data["death date"]);
    if (death?.m === m && death?.d === d && !death.approx) out.push({ person, type: "death", years: today.getFullYear() - death.y });
  }
  return out;
}
