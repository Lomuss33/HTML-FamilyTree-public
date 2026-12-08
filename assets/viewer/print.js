// Printing: a wall tree (one big page, scaled to fit A3 landscape) and a family book (one page per person).
// Both are built into #print-view and printed with the browser's own dialog ("Save as PDF" works too).
import { t, getLang, formatDate } from "./i18n.js";
import { fullName, lifeYears, isDeceased, relationship, union } from "./family-model.js";
import { escapeHtml as esc, safeAvatarUrl } from "./card-format.js";

const photo = (person, cls) => {
  const url = safeAvatarUrl(person.data.avatar);
  return url ? `<img class="${cls}" alt="" referrerpolicy="no-referrer" src="${esc(url)}">` : "";
};
const surnames = model => [...new Set(model.all.map(p => p.surname).filter(Boolean))].slice(0, 4).join(" · ");
const printedOn = () => new Date().toLocaleDateString(getLang(), { day: "numeric", month: "long", year: "numeric" });

/** People who start a line: no parents, and not married to someone who has parents. */
function founders(model) {
  const out = [];
  for (const person of model.all) {
    if (person.parents.length) continue;
    if (person.spouses.some(id => model.get(id)?.parents.length)) continue;
    if (person.spouses.some(id => out.includes(id))) continue;
    out.push(person.id);
  }
  // Largest family first.
  const size = id => { const seen = new Set(); const walk = x => { if (seen.has(x)) return; seen.add(x); model.get(x).children.forEach(walk); }; walk(id); return seen.size; };
  return out.sort((a, b) => size(b) - size(a));
}

function wallTree(model) {
  const expanded = new Set();
  const box = person => `<div class="pt-p pt-${person.gender || "x"}">${photo(person, "pt-ph")}<b>${esc(fullName(person))}</b>${lifeYears(person) ? `<small>${isDeceased(person) ? "† " : ""}${esc(lifeYears(person))}</small>` : ""}</div>`;
  const node = id => {
    const person = model.get(id);
    const spouses = person.spouses.map(s => model.get(s)).filter(Boolean);
    const couple = `<div class="pt-couple">${box(person)}${spouses.map(s => `<span class="pt-amp">⚭</span>${box(s)}`).join("")}</div>`;
    const kids = person.children.filter(c => model.get(c));
    // A couple's children are drawn once; if this couple appears again (married into another line), point back.
    const key = [id, ...person.spouses].sort().join("|");
    if (!kids.length) return `<li>${couple}</li>`;
    if (expanded.has(key)) return `<li>${couple}<p class="pt-see">${esc(t("printSeeAbove"))}</p></li>`;
    expanded.add(key);
    return `<li>${couple}<ul>${kids.map(node).join("")}</ul></li>`;
  };
  return `<section class="print-wall">
    <header class="pw-head"><h1>${esc(t("printWallTitle"))}</h1><p>${esc(surnames(model))} · ${esc(printedOn())}</p></header>
    ${founders(model).map(id => `<ul class="pt">${node(id)}</ul>`).join("")}
  </section>`;
}

function familyBook(model) {
  const order = [...model.all].sort((a, b) => (model.generation.get(a.id) ?? 0) - (model.generation.get(b.id) ?? 0)
    || fullName(a).localeCompare(fullName(b), getLang()));
  const row = (label, value) => value ? `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>` : "";
  const page = person => {
    const d = person.data;
    const rel = id => relationship(model, person.id, id)?.label ?? "";
    const family = [...model.parentsOrdered(person.id), ...person.spouses, ...person.children, ...model.siblings(person.id)]
      .filter((id, i, all) => all.indexOf(id) === i && model.get(id))
      .map(id => {
        const u = person.spouses.includes(id) ? union(model, person.id, id) : null;
        const wed = u?.date ? " · " + t("weddingShort") + " " + formatDate(u.date) + (u.place ? ", " + u.place : "") : "";
        const role = rel(id);
        return `<li><b>${esc(role.charAt(0).toUpperCase() + role.slice(1))}</b> ${esc(fullName(model.get(id)))}${lifeYears(model.get(id)) ? ` (${esc(lifeYears(model.get(id)))})` : ""}${esc(wed)}</li>`;
      }).join("");
    return `<article class="pb-page">
      <header>${photo(person, "pb-ph")}<div><h2>${esc(fullName(person))}</h2>
        <p>${esc([lifeYears(person), d["maiden name"] ? t("f_maiden") + ": " + d["maiden name"] : "", d.nickname ? "„" + d.nickname + "“" : ""].filter(Boolean).join(" · "))}</p></div></header>
      <table>${row(t("f_born"), [d.birthday ? formatDate(d.birthday) : "", d["birth place"]].filter(Boolean).join(", "))}
        ${row(t("f_died"), [d["death date"] ? formatDate(d["death date"]) : "", d["death place"]].filter(Boolean).join(", "))}
        ${row(t("f_burial"), d["burial place"])}${row(t("f_residence"), d.residence)}${row(t("f_occupation"), d.occupation)}${row(t("f_education"), d.education)}</table>
      ${family ? `<h3>${esc(t("family"))}</h3><ul class="pb-family">${family}</ul>` : ""}
      ${d.story ? `<h3>${esc(t("story"))}</h3><p class="pb-story">${esc(d.story)}</p>` : ""}
    </article>`;
  };
  return `<section class="print-book">
    <article class="pb-page pb-cover"><h1>${esc(t("printBookTitle"))}</h1><p>${esc(surnames(model))}</p><p>${esc(t("printPeople", { n: model.all.length }))} · ${esc(printedOn())}</p></article>
    ${order.map(page).join("")}
  </section>`;
}

/** Build the chosen print and open the browser's print dialog; the page returns to normal afterwards. */
export function printFamily(model, kind) {
  const view = document.getElementById("print-view");
  if (!view || !model) return;
  view.innerHTML = kind === "book" ? familyBook(model) : wallTree(model);
  document.body.dataset.print = kind;
  if (kind !== "book") {
    // Scale the whole tree to the width of an A3 landscape page (400 mm printable ≈ 1512 px).
    const wall = view.querySelector(".print-wall");
    view.hidden = false;
    // Fill the page: as large as fits both the width and the height, never more than 2.5× (small families).
    const width = Math.max(wall.scrollWidth, 1), height = Math.max(wall.scrollHeight, 1);
    wall.style.zoom = String(Math.min(2.5, 1500 / width, 1030 / height));
  }
  const done = () => { delete document.body.dataset.print; view.innerHTML = ""; view.hidden = true; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  // Let images load before the dialog opens.
  setTimeout(() => window.print(), 300);
}
