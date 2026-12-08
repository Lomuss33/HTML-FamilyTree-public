import { people, DEFAULT_ME } from "./data.js";
import { t, lv, setLang, getLang, LANGS, formatDate, parseDate } from "./i18n.js";
import { createFamily, fullName, lifeYears, age, relationship, searchPeople, upcomingBirthdays, onThisDay } from "./family.js";

const family = createFamily(people);
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const desktop = window.matchMedia("(min-width: 900px)");

// ---------- Settings (per-device conveniences only) ----------
const store = {
  get(key, fallback) { try { const v = localStorage.getItem("proto-" + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("proto-" + key, JSON.stringify(value)); } catch { /* storage may be blocked */ } },
  remove(key) { try { localStorage.removeItem("proto-" + key); } catch { /* ignore */ } }
};
const state = {
  lang: store.get("lang", "hr"), me: store.get("me", DEFAULT_ME), text: store.get("text", "normal"), theme: store.get("theme", "auto"),
  view: "tree", mode: "family", focus: null, selected: null, sheet: "closed", recent: store.get("recent", []),
  group: "surname", tx: 0, ty: 0, scale: 1, query: ""
};
if (!family.get(state.me)) state.me = DEFAULT_ME;
state.focus = state.selected = state.me;

// ---------- Icons ----------
const ICONS = {
  tree: '<path d="M12 3v6m0 0H6v4m6-4h6v4M6 13v2m12-2v2M4 17h4v4H4zm12 0h4v4h-4zM10 3h4v4h-4z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.3c3 .1 5.5 2.6 5.5 5.7"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  home: '<path d="m3 11 9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  share: '<path d="M12 3v12m0-12-4 4m4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  pen: '<path d="m4 20 4-1 11-11-3-3L5 16zM14 6l3 3"/>', flag: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', chevron: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>', cake: '<path d="M4 21h16v-8H4zm0-4c2 1 3-1 4 0s2 1 4 0 2-1 4 0 3 1 4 0M12 9v4m0-4c-1 0-1.5-1-1-2l1-2 1 2c.5 1 0 2-1 2"/>'
};
const icon = (name, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function hue(text) { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
function avatar(person) {
  const h = hue(person.id);
  const initials = (person.given[0] + person.surname[0]).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},55%,62%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},50%,42%)"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><text x="40" y="51" font-family="system-ui,sans-serif" font-size="30" font-weight="600" fill="#fff" text-anchor="middle">${initials}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
function photoTile(caption, index) {
  const h = hue(caption + index);
  return `background:linear-gradient(135deg,hsl(${h},35%,58%),hsl(${(h + 50) % 360},40%,32%))`;
}

// ---------- Static text ----------
function translateStatic() {
  document.title = t("appTitle");
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-ph]")) el.placeholder = t(el.dataset.i18nPh);
  for (const el of document.querySelectorAll("[data-i18n-label]")) { el.setAttribute("aria-label", t(el.dataset.i18nLabel)); el.title = t(el.dataset.i18nLabel); }
  for (const el of document.querySelectorAll("[data-icon]")) el.innerHTML = icon(el.dataset.icon);
}
function applySettings() {
  setLang(state.lang);
  document.documentElement.dataset.text = state.text;
  if (state.theme === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = state.theme;
}

// ---------- Lock ----------
const REMEMBER_DAYS = 30;
function remembered() { return store.get("remember-until", 0) > Date.now(); }
function showLock() {
  $("#lock").hidden = false; $("#app").hidden = true;
  renderLangPills($("#lock-langs"));
  setTimeout(() => $("#lock-password").focus(), 50);
}
function unlock(event) {
  event.preventDefault();
  const button = $("#lock-submit");
  button.disabled = true; button.textContent = t("unlocking");
  setTimeout(() => {
    if ($("#lock-remember").checked) store.set("remember-until", Date.now() + REMEMBER_DAYS * 86400000);
    button.disabled = false; button.textContent = t("unlock");
    $("#lock-password").value = "";
    startApp();
  }, 350);
}

// ---------- Tree layout ----------
const MODES = { family: [2, 2, true], ancestors: [4, 0, false], descendants: [1, 4, false] };
function buildRows(focusId) {
  const [up, down, withSiblings] = MODES[state.mode];
  const rows = [];
  let level = [focusId];
  for (let k = 1; k <= up; k++) {
    const groups = level.map(id => family.parentsOrdered(id)).filter(group => group.length);
    if (!groups.length) break;
    rows.unshift({ level: -k, groups });
    level = groups.flat();
  }
  const focus = family.get(focusId);
  const siblings = withSiblings ? family.siblings(focusId) : [];
  const birthYear = id => parseDate(family.event(family.get(id), "birth")?.date)?.y ?? 0;
  const older = siblings.filter(id => birthYear(id) <= birthYear(focusId));
  const younger = siblings.filter(id => !older.includes(id));
  const center = [];
  if (older.length) center.push(older);
  center.push([focusId, ...focus.partners.filter(id => family.get(id))]);
  if (younger.length) center.push(younger);
  rows.push({ level: 0, groups: center });
  let parents = [focusId];
  for (let k = 1; k <= down; k++) {
    const groups = parents.map(id => family.get(id).children.flatMap(child => [child, ...family.get(child).partners.filter(p => family.get(p))])).filter(g => g.length);
    if (!groups.length) break;
    rows.push({ level: k, groups });
    parents = parents.flatMap(id => family.get(id).children);
  }
  return rows;
}

function cardHtml(id, level) {
  const person = family.get(id);
  const rel = id === state.me ? t("you") : relationship(family, state.me, id)?.label ?? "";
  const dead = Boolean(family.event(person, "death"));
  const classes = ["card", id === state.focus && "is-focus", id === state.selected && "is-selected", dead && "is-deceased", person.gender === "F" ? "is-f" : "is-m"].filter(Boolean).join(" ");
  return `<button class="${classes}" data-id="${esc(id)}" data-level="${level}" aria-label="${esc(fullName(person) + ", " + lifeYears(family, person) + ", " + rel)}">
    <img class="card-av" alt="" src="${avatar(person)}">
    <span class="card-text"><span class="card-name">${esc(person.given)} <b>${esc(person.surname)}</b></span>
    <span class="card-years">${dead ? "† " : ""}${esc(lifeYears(family, person))}</span>
    <span class="card-rel">${esc(rel)}</span></span>
    ${person.story ? `<span class="card-dot" title="${esc(t("storyDot"))}"></span>` : ""}
  </button>`;
}

function renderTree() {
  const rows = buildRows(state.focus);
  $("#rows").innerHTML = rows.map(row => `<div class="row" data-level="${row.level}">${row.groups.map(group =>
    `<div class="group">${group.map(id => cardHtml(id, row.level)).join("")}</div>`).join("")}</div>`).join("");
  $("#tree-title").textContent = fullName(family.get(state.focus));
  for (const button of document.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
  drawLinks();
}

function canvasBox(el) {
  const r = el.getBoundingClientRect(), c = $("#canvas").getBoundingClientRect();
  return { x: (r.left - c.left) / state.scale, y: (r.top - c.top) / state.scale, w: r.width / state.scale, h: r.height / state.scale };
}
function drawLinks() {
  const rowsEl = $("#rows");
  const svg = $("#links");
  svg.setAttribute("width", rowsEl.offsetWidth); svg.setAttribute("height", rowsEl.offsetHeight);
  const cards = new Map();
  for (const el of rowsEl.querySelectorAll(".card")) cards.set(el.dataset.id + "@" + el.dataset.level, el);
  const paths = [];
  for (const el of rowsEl.querySelectorAll(".card")) {
    const level = Number(el.dataset.level);
    const person = family.get(el.dataset.id);
    const parentEls = person.parents.map(p => cards.get(p + "@" + (level - 1))).filter(Boolean);
    if (parentEls.length) {
      const boxes = parentEls.map(canvasBox);
      const px = boxes.reduce((sum, b) => sum + b.x + b.w / 2, 0) / boxes.length;
      const py = Math.max(...boxes.map(b => b.y + b.h));
      const child = canvasBox(el);
      const cx = child.x + child.w / 2, cy = child.y, my = py + (cy - py) / 2;
      paths.push(`<path class="link" d="M${px} ${py} V${my} H${cx} V${cy}"/>`);
    }
    for (const partnerId of person.partners) {
      const other = cards.get(partnerId + "@" + level);
      if (!other || partnerId < person.id) continue;
      const a = canvasBox(el), b = canvasBox(other);
      const [l, r] = a.x < b.x ? [a, b] : [b, a];
      const y = l.y + l.h / 2;
      paths.push(`<path class="link partner" d="M${l.x + l.w} ${y} H${r.x}"/>`);
    }
  }
  svg.innerHTML = paths.join("");
}

// ---------- Pan & zoom ----------
function applyTransform(animate = false) {
  const canvas = $("#canvas");
  canvas.classList.toggle("is-animating", animate);
  canvas.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.scale})`;
  if (animate) setTimeout(() => canvas.classList.remove("is-animating"), 420);
}
function focusPoint() {
  const vp = $("#viewport").getBoundingClientRect();
  const sheetOpen = !desktop.matches && state.sheet !== "closed";
  return { x: vp.width / 2, y: sheetOpen ? vp.height * 0.3 : vp.height * 0.45 };
}
function centerOn(id, animate = true) {
  const el = $(`#rows .card[data-id="${CSS.escape(id)}"][data-level="0"]`) ?? $(`#rows .card[data-id="${CSS.escape(id)}"]`);
  if (!el) return;
  const box = { x: el.offsetLeft, y: 0 };
  const b = canvasBox(el);
  box.x = b.x + b.w / 2; box.y = b.y + b.h / 2;
  const p = focusPoint();
  state.tx = p.x - box.x * state.scale; state.ty = p.y - box.y * state.scale;
  applyTransform(animate);
}
function zoomBy(factor, around) {
  const vp = $("#viewport").getBoundingClientRect();
  const at = around ?? { x: vp.width / 2, y: vp.height / 2 };
  const next = Math.min(2.2, Math.max(0.3, state.scale * factor));
  state.tx = at.x - (at.x - state.tx) * (next / state.scale);
  state.ty = at.y - (at.y - state.ty) * (next / state.scale);
  state.scale = next;
  applyTransform(true);
}

let suppressClick = false;
function setupPanZoom() {
  const vp = $("#viewport");
  const pointers = new Map();
  let start = null;
  vp.addEventListener("pointerdown", event => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const rect = vp.getBoundingClientRect();
    if (pointers.size === 1) start = { x: event.clientX, y: event.clientY, tx: state.tx, ty: state.ty, dragging: false };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      start = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y), scale: state.scale, tx: state.tx, ty: state.ty,
        mx: (a.x + b.x) / 2 - rect.left, my: (a.y + b.y) / 2 - rect.top };
    }
  });
  vp.addEventListener("pointermove", event => {
    if (!pointers.has(event.pointerId) || !start) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (start.pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const rect = vp.getBoundingClientRect();
      const scale = Math.min(2.2, Math.max(0.3, start.scale * Math.hypot(a.x - b.x, a.y - b.y) / start.d));
      const mx = (a.x + b.x) / 2 - rect.left, my = (a.y + b.y) / 2 - rect.top;
      state.tx = mx - (start.mx - start.tx) * (scale / start.scale);
      state.ty = my - (start.my - start.ty) * (scale / start.scale);
      state.scale = scale; suppressClick = true;
      applyTransform();
      return;
    }
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.dragging && Math.hypot(dx, dy) > 6) { start.dragging = true; vp.setPointerCapture(event.pointerId); vp.classList.add("is-dragging"); }
    if (start.dragging) { state.tx = start.tx + dx; state.ty = start.ty + dy; suppressClick = true; applyTransform(); }
  });
  const end = event => {
    pointers.delete(event.pointerId);
    vp.classList.remove("is-dragging");
    if (pointers.size === 1) { const [p] = [...pointers.values()]; start = { x: p.x, y: p.y, tx: state.tx, ty: state.ty, dragging: true }; }
    else if (!pointers.size) { start = null; setTimeout(() => { suppressClick = false; }, 0); }
  };
  vp.addEventListener("pointerup", end);
  vp.addEventListener("pointercancel", end);
  vp.addEventListener("wheel", event => {
    event.preventDefault();
    const rect = vp.getBoundingClientRect();
    if (event.ctrlKey || event.metaKey) zoomBy(Math.exp(-event.deltaY * 0.01), { x: event.clientX - rect.left, y: event.clientY - rect.top });
    else { state.tx -= event.deltaX; state.ty -= event.deltaY; applyTransform(); }
  }, { passive: false });
  $("#rows").addEventListener("click", event => {
    const card = event.target.closest(".card");
    if (!card || suppressClick) return;
    openPerson(card.dataset.id, { fromTree: true });
  });
  $("#rows").addEventListener("dblclick", event => { if (event.target.closest(".card")) setSheet("full"); });
}

// ---------- Navigation between people ----------
function refocus(id, { animate = true } = {}) {
  const before = $(`#rows .card[data-id="${CSS.escape(id)}"]`);
  const prev = before?.getBoundingClientRect();
  state.focus = id;
  renderTree();
  const now = $(`#rows .card[data-id="${CSS.escape(id)}"][data-level="0"]`);
  if (prev && now && animate) {
    // Keep the tapped card under the finger, then glide it to the center.
    const vp = $("#viewport").getBoundingClientRect();
    const b = canvasBox(now);
    state.tx = prev.left - vp.left - b.x * state.scale; state.ty = prev.top - vp.top - b.y * state.scale;
    applyTransform();
    requestAnimationFrame(() => requestAnimationFrame(() => centerOn(id, true)));
  } else centerOn(id, animate);
  history.replaceState(null, "", "#/osoba/" + id);
}
function openPerson(id, { fromTree = false, sheet = "peek" } = {}) {
  const wasFocus = id === state.focus;
  state.selected = id;
  state.recent = [id, ...state.recent.filter(r => r !== id)].slice(0, 8);
  store.set("recent", state.recent);
  if (state.view !== "tree") setView("tree");
  // Tapping the already-centered card again opens the full profile.
  if (!desktop.matches) setSheet(fromTree ? (wasFocus && state.sheet === "peek" ? "full" : "peek") : sheet);
  renderProfile();
  if (!wasFocus || !fromTree) refocus(id);
  else for (const el of document.querySelectorAll("#rows .card")) el.classList.toggle("is-selected", el.dataset.id === id);
}

// ---------- Profile ----------
function chips(ids) {
  return `<div class="chips">${ids.map(id => {
    const p = family.get(id);
    return `<button class="chip" data-open="${esc(id)}"><img alt="" src="${avatar(p)}"><span>${esc(p.given)}</span><small>${esc(id === state.me ? t("you") : relationship(family, state.me, id)?.label ?? "")}</small></button>`;
  }).join("")}</div>`;
}
function timeline(person) {
  const items = person.events.map(e => ({ ...e }));
  for (const childId of person.children) {
    const birth = family.event(family.get(childId), "birth");
    if (birth) items.push({ type: "child", date: birth.date, place: birth.place, child: childId });
  }
  items.sort((a, b) => (a.date ?? "").replace("~", "").localeCompare((b.date ?? "").replace("~", "")));
  return items.map(e => {
    const label = e.type === "marriage" ? t("ev_marriage", { n: e.with ? fullName(family.get(e.with)) : "" })
      : e.type === "child" ? t("ev_child", { n: family.get(e.child).given })
      : t("ev_" + e.type, { v: lv(e.value) });
    return `<li class="tl-${e.type}"><time>${esc(formatDate(e.date))}</time><span>${esc(label)}</span>${e.place ? `<small>${esc(e.place)}</small>` : ""}</li>`;
  }).join("");
}
function renderProfile() {
  const person = family.get(state.selected);
  const birth = family.event(person, "birth"), death = family.event(person, "death");
  const lastResidence = [...person.events].reverse().find(e => ["residence", "move"].includes(e.type));
  const job = [...person.events].reverse().find(e => e.type === "occupation");
  const years = age(family, person);
  const rel = person.id === state.me ? null : relationship(family, state.me, person.id);
  const parents = family.parentsOrdered(person.id), siblings = family.siblings(person.id);
  const partners = person.partners.filter(id => family.get(id));
  const photos = person.photos ?? [];
  const pathHtml = rel?.path ? `<ol class="path">${rel.path.map(id => `<li><button data-open="${esc(id)}">${esc(id === state.me ? t("you") : family.get(id).given)}</button></li>`).join("")}</ol>` : "";
  const facts = [
    birth && [t("born"), formatDate(birth.date), birth.place],
    death && [t("died"), formatDate(death.date), death.place],
    job && [t("occupation"), lv(job.value), job.place],
    lastResidence && [death ? t("lived") : t("livesIn"), lastResidence.place, ""]
  ].filter(Boolean);

  $("#profile").innerHTML = `
    <header class="p-head">
      <img class="p-av" alt="" src="${avatar(person)}">
      <div class="p-title">
        <h2>${esc(fullName(person))}</h2>
        <p class="p-sub">${[person.birthName && t("birthName", { n: person.birthName }), person.nickname && `„${person.nickname}”`].filter(Boolean).map(esc).join(" · ")}</p>
        <p class="p-years">${death ? "† " : ""}${esc(lifeYears(family, person))}${years ? " · " + esc(t(years.deceased ? "ageDead" : "ageAlive", { n: years.years })) : ""}</p>
        ${person.id === state.me ? `<span class="rel-pill">${esc(t("you"))}</span>` : rel?.label ? `<span class="rel-pill">${esc(rel.label)}${rel.side ? ` · ${esc(t(rel.side === "father" ? "sideFather" : "sideMother"))}` : ""}</span>` : ""}
      </div>
      <button class="icon-button sheet-close" data-action="close-sheet" aria-label="${esc(t("close"))}">${icon("close")}</button>
    </header>
    <div class="p-actions">
      <button class="pill-button primary only-mobile" data-action="expand">${esc(t("openProfile"))}</button>
      <button class="pill-button" data-action="share">${icon("share")}<span>${esc(t("share"))}</span></button>
      <button class="pill-button" data-action="suggest">${icon("flag")}<span>${esc(t("suggest"))}</span></button>
      <button class="pill-button" data-action="edit">${icon("pen")}<span>${esc(t("edit"))}</span></button>
    </div>
    <div class="p-more">
      ${rel?.path && person.id !== state.me ? `<section class="p-card"><h3>${esc(t("howRelated"))}</h3><p class="rel-big">${esc(rel.label ?? "")}</p>${pathHtml}</section>` : ""}
      ${facts.length ? `<section class="p-card facts">${facts.map(([k, v, place]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${place ? `<small>${esc(place)}</small>` : ""}</dd></div>`).join("")}</section>` : ""}
      ${person.story ? `<section class="p-card"><h3>${esc(t("story"))}</h3><p class="story">${esc(person.story)}</p></section>` : ""}
      <section class="p-card"><h3>${esc(t("family"))}</h3>
        ${parents.length ? `<h4>${esc(t("parents"))}</h4>${chips(parents)}` : ""}
        ${partners.length ? `<h4>${esc(t("partners"))}</h4>${chips(partners)}` : ""}
        ${siblings.length ? `<h4>${esc(t("siblings"))}</h4>${chips(siblings)}` : ""}
        ${person.children.length ? `<h4>${esc(t("children"))}</h4>${chips(person.children)}` : ""}
      </section>
      ${photos.length ? `<section class="p-card"><h3>${esc(t("photos", { n: photos.length }))}</h3><div class="gallery">${photos.map((caption, i) =>
        `<button class="photo" data-photo="${i}" style="${photoTile(caption, i)}">${icon("camera")}<span>${esc(caption)}</span></button>`).join("")}</div></section>` : ""}
      <section class="p-card"><h3>${esc(t("lifePath"))}</h3><ol class="timeline">${timeline(person)}</ol></section>
    </div>`;
  $("#profile").scrollTop = 0;
}

// ---------- Bottom sheet (phone) ----------
function setSheet(next) {
  state.sheet = next;
  $("#sheet").dataset.state = next;
  document.body.dataset.sheet = next;
  $("#sheet").style.transform = "";
}
function setupSheet() {
  const sheet = $("#sheet");
  let drag = null;
  // Drag by the handle or the profile header (not its buttons).
  sheet.addEventListener("pointerdown", event => {
    if (desktop.matches || !event.target.closest(".sheet-grab, .p-head") || event.target.closest("button")) return;
    drag = { y: event.clientY, base: sheet.getBoundingClientRect().top, moved: false, t: performance.now() };
    sheet.setPointerCapture(event.pointerId);
    sheet.classList.add("is-dragging");
  });
  sheet.addEventListener("pointermove", event => {
    if (!drag) return;
    const dy = event.clientY - drag.y;
    if (Math.abs(dy) > 4) drag.moved = true;
    const top = Math.max(48, drag.base + dy);
    sheet.style.transform = `translateY(${top - sheet.offsetTop}px)`;
  });
  sheet.addEventListener("pointerup", event => {
    if (!drag) return;
    const dy = event.clientY - drag.y;
    const velocity = dy / Math.max(1, performance.now() - drag.t);
    sheet.classList.remove("is-dragging");
    if (!drag.moved) setSheet(state.sheet === "full" ? "peek" : "full");
    else if (dy < -50 || velocity < -0.5) setSheet("full");
    else if (dy > 50 || velocity > 0.5) setSheet(state.sheet === "full" ? "peek" : "closed");
    else setSheet(state.sheet);
    drag = null;
  });
  sheet.addEventListener("click", event => {
    const open = event.target.closest("[data-open]");
    if (open) return openPerson(open.dataset.open, { sheet: state.sheet === "closed" ? "peek" : state.sheet });
    const photo = event.target.closest("[data-photo]");
    if (photo) return openLightbox(Number(photo.dataset.photo));
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "close-sheet") setSheet("closed");
    if (action === "expand") setSheet("full");
    if (action === "share") share();
    if (action === "suggest") toast(t("suggestToast"));
    if (action === "edit") toast(t("editToast"));
  });
}

// ---------- Views ----------
function setView(view) {
  state.view = view;
  for (const el of document.querySelectorAll(".view")) el.hidden = el.dataset.view !== view;
  for (const el of document.querySelectorAll("[data-nav]")) el.setAttribute("aria-current", el.dataset.nav === view ? "page" : "false");
  document.body.dataset.view = view;
  if (view !== "tree" && !desktop.matches) setSheet("closed");
  if (view === "search") { renderSearch(); setTimeout(() => $("#search-input").focus(), 30); }
  if (view === "people") renderPeople();
  if (view === "me") renderMe();
  if (view === "tree") requestAnimationFrame(() => { drawLinks(); centerOn(state.focus, false); });
}
function personRow(person, extra = "") {
  const rel = person.id === state.me ? t("you") : relationship(family, state.me, person.id)?.label ?? "";
  const place = family.event(person, "birth")?.place ?? "";
  return `<li><button class="person-row" data-open="${esc(person.id)}"><img alt="" src="${avatar(person)}">
    <span><strong>${esc(fullName(person))}</strong><small>${esc([lifeYears(family, person), place].filter(Boolean).join(" · "))}</small>${extra ? `<small class="row-extra">${extra}</small>` : ""}</span>
    <em>${esc(rel)}</em>${icon("chevron")}</button></li>`;
}
function renderSearch() {
  const query = $("#search-input").value;
  const list = $("#search-results");
  if (!query.trim()) {
    const recent = state.recent.map(id => family.get(id)).filter(Boolean);
    list.innerHTML = (recent.length ? `<li class="list-head">${esc(t("recent"))}</li>${recent.map(p => personRow(p)).join("")}` : "")
      + `<li class="hint">${esc(t("searchHelp"))}</li>`;
    return;
  }
  const results = searchPeople(family, query, lv);
  list.innerHTML = results.length ? results.map(p => personRow(p)).join("") : `<li class="hint">${esc(t("searchEmpty", { q: query }))}</li>`;
}
function renderPeople() {
  const today = new Date();
  const soon = upcomingBirthdays(family, today);
  const day = onThisDay(family, today);
  $("#soon").innerHTML = `<h3>${icon("cake")} ${esc(t("soon"))}</h3>
    ${soon.length ? `<ul class="list">${soon.map(({ person, inDays, turns }) => personRow(person,
      `${esc(inDays === 0 ? t("birthdayToday") : t("birthdayIn", { n: inDays }))} · ${esc(t("turns", { n: turns }))}`)).join("")}</ul>` : `<p class="hint">${esc(t("nothingSoon"))}</p>`}
    ${day.length ? `<h4>${esc(t("onThisDay"))}</h4><ul class="list">${day.map(({ person, event, years }) => personRow(person,
      `${esc(t("ev_" + event.type, { n: event.with ? family.get(event.with).given : "", v: lv(event.value) }))} · ${esc(t("yearsAgo", { n: years }))}`)).join("")}</ul>` : ""}`;
  for (const button of document.querySelectorAll("[data-group]")) button.setAttribute("aria-pressed", String(button.dataset.group === state.group));
  const groups = new Map();
  for (const person of family.all) {
    const key = state.group === "surname" ? person.surname : state.group === "generation" ? family.generation.get(person.id)
      : family.event(person, "birth")?.place ?? t("unknownPlace");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(person);
  }
  const keys = [...groups.keys()].sort((a, b) => typeof a === "number" ? a - b : String(a).localeCompare(String(b), getLang()));
  $("#people-list").innerHTML = keys.map(key => `<li class="list-head">${esc(state.group === "generation" ? t("generation", { n: key }) : key)} <span>${groups.get(key).length}</span></li>`
    + groups.get(key).sort((a, b) => a.given.localeCompare(b.given, getLang())).map(p => personRow(p)).join("")).join("");
}
function renderLangPills(container) {
  container.innerHTML = LANGS.map(lang => `<button class="seg" data-lang="${lang}" aria-pressed="${lang === state.lang}">${lang.toUpperCase()}</button>`).join("");
}
function renderMe() {
  const options = [...family.all].sort((a, b) => fullName(a).localeCompare(fullName(b), getLang()))
    .map(p => `<option value="${esc(p.id)}" ${p.id === state.me ? "selected" : ""}>${esc(fullName(p))} (${esc(lifeYears(family, p))})</option>`).join("");
  const seg = (name, values) => `<div class="segmented" role="group">${values.map(([value, label]) =>
    `<button class="seg" data-set="${name}" data-value="${value}" aria-pressed="${state[name] === value}">${esc(label)}</button>`).join("")}</div>`;
  $("#me-content").innerHTML = `
    <section class="p-card"><h3>${esc(t("whoAmI"))}</h3><select id="me-select">${options}</select><p class="hint">${esc(t("whoAmIHint"))}</p></section>
    <section class="p-card"><h3>${esc(t("language"))}</h3>${seg("lang", [["hr", "Hrvatski"], ["en", "English"], ["de", "Deutsch"]])}</section>
    <section class="p-card"><h3>${esc(t("textSize"))}</h3>${seg("text", [["normal", t("textNormal")], ["large", t("textLarge")]])}</section>
    <section class="p-card"><h3>${esc(t("theme"))}</h3>${seg("theme", [["auto", t("themeAuto")], ["light", t("themeLight")], ["dark", t("themeDark")]])}</section>
    <section class="p-card"><h3>${esc(t("device"))}</h3><p>${esc(remembered() ? t("deviceRemembered") : t("deviceNotRemembered"))}</p>
      <div class="p-actions">${remembered() ? `<button class="pill-button" data-me="forget">${esc(t("forgetDevice"))}</button>` : ""}
      <button class="pill-button" data-me="lock">${icon("lock")}<span>${esc(t("lockNow"))}</span></button></div></section>
    <section class="p-card"><h3>${esc(t("aboutTitle"))}</h3><p>${esc(t("aboutText"))}</p><p class="hint only-desktop">${esc(t("keyboardHint"))}</p></section>`;
}
function rerenderAll() {
  applySettings();
  translateStatic();
  renderTree();
  renderProfile();
  if (state.view !== "tree") setView(state.view);
  requestAnimationFrame(() => centerOn(state.focus, false));
}

// ---------- Misc ----------
let toastTimer;
function toast(message) {
  const el = $("#toast");
  el.textContent = message; el.classList.add("is-shown");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-shown"), 2600);
}
async function share() {
  const url = location.href.split("#")[0] + "#/osoba/" + state.selected;
  const title = fullName(family.get(state.selected));
  try {
    if (navigator.share) return await navigator.share({ title, url });
    await navigator.clipboard.writeText(url); toast(t("linkCopied"));
  } catch { /* cancelled */ }
}
let lightboxIndex = 0;
function openLightbox(index) {
  const photos = family.get(state.selected).photos ?? [];
  if (!photos.length) return;
  lightboxIndex = (index + photos.length) % photos.length;
  const caption = photos[lightboxIndex];
  const box = $("#lightbox");
  box.hidden = false;
  box.innerHTML = `<div class="lb-photo" style="${photoTile(caption, lightboxIndex)}">${icon("camera", "icon lb-icon")}</div>
    <p class="lb-caption">${esc(caption)} <span>${lightboxIndex + 1}/${photos.length}</span></p>
    <button class="icon-button lb-close" data-lb="close" aria-label="${esc(t("close"))}">${icon("close")}</button>
    ${photos.length > 1 ? `<button class="icon-button lb-prev" data-lb="prev">${icon("left")}</button><button class="icon-button lb-next" data-lb="next">${icon("right")}</button>` : ""}`;
}

function setupEvents() {
  $("#nav").addEventListener("click", event => { const b = event.target.closest("[data-nav]"); if (b) setView(b.dataset.nav); });
  $("#search-input").addEventListener("input", renderSearch);
  for (const id of ["#search-results", "#people-list", "#soon"]) $(id).addEventListener("click", event => {
    const b = event.target.closest("[data-open]"); if (b) openPerson(b.dataset.open);
  });
  $("#modes").addEventListener("click", event => {
    const b = event.target.closest("[data-mode]"); if (!b) return;
    state.mode = b.dataset.mode; renderTree(); centerOn(state.focus, true);
  });
  $("#people-groups").addEventListener("click", event => { const b = event.target.closest("[data-group]"); if (b) { state.group = b.dataset.group; renderPeople(); } });
  $("#tree-controls").addEventListener("click", event => {
    const action = event.target.closest("[data-tree]")?.dataset.tree;
    if (action === "in") zoomBy(1.25);
    if (action === "out") zoomBy(0.8);
    if (action === "center") centerOn(state.focus, true);
    if (action === "me") openPerson(state.me);
  });
  $("#me-content").addEventListener("click", event => {
    const set = event.target.closest("[data-set]");
    if (set) { state[set.dataset.set] = set.dataset.value; store.set(set.dataset.set, set.dataset.value); rerenderAll(); return; }
    const action = event.target.closest("[data-me]")?.dataset.me;
    if (action === "forget") { store.remove("remember-until"); toast(t("forgotToast")); renderMe(); }
    if (action === "lock") { store.remove("remember-until"); showLock(); }
  });
  $("#me-content").addEventListener("change", event => {
    if (event.target.id !== "me-select") return;
    state.me = event.target.value; store.set("me", state.me);
    renderTree(); renderProfile(); renderMe();
  });
  $("#lightbox").addEventListener("click", event => {
    const action = event.target.closest("[data-lb]")?.dataset.lb;
    if (action === "prev") openLightbox(lightboxIndex - 1);
    else if (action === "next") openLightbox(lightboxIndex + 1);
    else if (action === "close" || event.target.id === "lightbox") $("#lightbox").hidden = true;
  });
  document.addEventListener("keydown", event => {
    if ($("#app").hidden) return;
    const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if (event.key === "Escape") {
      if (!$("#lightbox").hidden) { $("#lightbox").hidden = true; return; }
      if (typing) { document.activeElement.blur(); return; }
      if (state.view !== "tree") return setView("tree");
      if (!desktop.matches) setSheet(state.sheet === "full" ? "peek" : "closed");
      return;
    }
    if (!$("#lightbox").hidden && ["ArrowLeft", "ArrowRight"].includes(event.key)) { openLightbox(lightboxIndex + (event.key === "ArrowLeft" ? -1 : 1)); return; }
    if (typing) return;
    if (event.key === "/") { event.preventDefault(); setView("search"); return; }
    if (state.view !== "tree") return;
    const person = family.get(state.focus);
    const siblings = [...family.siblings(state.focus), state.focus].sort(family.byBirth);
    const index = siblings.indexOf(state.focus);
    const target = { ArrowUp: family.parentsOrdered(state.focus)[0], ArrowDown: person.children[0],
      ArrowLeft: siblings[index - 1], ArrowRight: siblings[index + 1] }[event.key];
    if (target) { event.preventDefault(); openPerson(target, { sheet: state.sheet === "closed" ? "closed" : state.sheet }); }
    if (event.key === "Enter") setSheet("full");
  });
  window.addEventListener("resize", () => { drawLinks(); centerOn(state.focus, false); });
  desktop.addEventListener("change", () => { setSheet(desktop.matches ? "full" : "peek"); setView(state.view); });
  window.addEventListener("hashchange", routeFromHash);
}
function routeFromHash() {
  const match = location.hash.match(/^#\/osoba\/([\w-]+)/);
  if (match && family.get(match[1]) && match[1] !== state.selected) openPerson(match[1]);
}

let started = false;
function startApp() {
  $("#lock").hidden = true; $("#app").hidden = false;
  if (!started) {
    started = true;
    setupPanZoom(); setupSheet(); setupEvents();
    state.scale = desktop.matches ? 1 : 0.9;
  }
  rerenderAll();
  setView("tree");
  setSheet(desktop.matches ? "full" : "closed");
  const match = location.hash.match(/^#\/osoba\/([\w-]+)/);
  if (match && family.get(match[1])) openPerson(match[1]);
  else requestAnimationFrame(() => centerOn(state.focus, false));
}

$("#lock-form").addEventListener("submit", unlock);
$("#lock-langs").addEventListener("click", event => {
  const b = event.target.closest("[data-lang]"); if (!b) return;
  state.lang = b.dataset.lang; store.set("lang", state.lang); applySettings(); translateStatic(); renderLangPills($("#lock-langs"));
});
applySettings();
translateStatic();
if (remembered()) startApp(); else showLock();
