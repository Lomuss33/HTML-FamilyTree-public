// Viewer shell: navigation, home dashboard, search, people list, settings and
// the person profile (bottom sheet on phones, side panel on desktop).
// It only reads decrypted nodes handed over by app.js and keeps them in memory.
import { t, getLang, setLang, LANGS, translateDom, formatDate, parseDate } from "./i18n.js";
import { createFamilyModel, fullName, initials, hue, lifeYears, age, isDeceased, relationship, roleKind, roleGroup, union, searchPeople,
  upcomingBirthdays, onThisDay, upcomingEvents, gravesByPlace, calendarEvents, familyGroups, KIN_ORDER, normalize } from "./family-model.js";
import { escapeHtml as esc, safeAvatarUrl } from "./card-format.js";
import { rememberPassword, forgetDevice, rememberedUntil } from "./device-memory.js";
import { printFamily } from "./print.js";

const SEC_ICONS = { family: "people", path: "tree", personal: "me", life: "cake", timeline: "clock", work: "briefcase", contact: "phone", story: "book", notes: "pencil" };
const BAR_TONES = ["orange", "blue", "pink", "green", "purple", "teal", "yellow", "red"];
// Two separate choices in "Ja": light, dark or automatic, and a style that has both a light and a
// dark version. Vivid is the plain default; the others are palettes in app.css (keep in step with boot.js).
const MODES = ["auto", "light", "dark"];
const LOOKS = ["vivid", "vintage", "vaporwave"];
const capital = value => value[0].toUpperCase() + value.slice(1);
const desktop = window.matchMedia("(min-width: 900px) and (min-height: 560px)");
// Short landscape screens (phone turned with "everything turns", small laptop windows):
// the bar moves to a left rail and the card becomes a right-hand panel.
const sideMQ = window.matchMedia("(max-height: 559px) and (min-width: 600px) and (orientation: landscape)");
const sideMode = () => sideMQ.matches && !document.documentElement.dataset.rot;
const store = {
  get(key, fallback) { try { const v = localStorage.getItem("family-" + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("family-" + key, JSON.stringify(value)); } catch { /* storage may be blocked */ } }
};
// Icons: Lucide (https://lucide.dev, ISC License, Copyright (c) Lucide Contributors), one 24px grid, one stroke weight.
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sunMoon: '<path d="M12 8a2.83 2.83 0 0 0 4 4 4 4 0 1 1-4-4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  tree: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  me: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>', chevron: '<path d="m9 18 6-6-6-6"/>', back: '<path d="m15 18-6-6 6-6"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  target: '<path d="M2 12h3M19 12h3M12 2v3M12 19v3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  up: '<path d="M5 3h14M18 13l-6-6-6 6M12 7v14"/>', down: '<path d="M12 17V3M6 11l6 6 6-6M19 21H5"/>',
  branches: '<circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9M12 12v3"/>',
  sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect x="2" y="6" width="20" height="14" rx="2"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  az: '<path d="m3 16 4 4 4-4M7 20V4M20 8h-5M15 10V6.5a2.5 2.5 0 0 1 5 0V10M15 14h5l-5 6h5"/>',
  layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  sparkle: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0zM20 3v4M22 5h-4M4 17v2M5 18H3"/>'
};
/** The app mark: a small, softly shaded tree (layered leafy crown, trunk with roots, a few fruits for the family).
 *  Transparent background; each copy gets its own gradient ids so hidden copies never break visible ones. */
let logoCount = 0;
export const brandLogo = () => { const id = "lg" + (++logoCount);
  return `<svg class="brand-logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}w" x1="0" x2="1"><stop offset="0" stop-color="#6b4226"/><stop offset=".55" stop-color="#9a6a3f"/><stop offset="1" stop-color="#5a361e"/></linearGradient><radialGradient id="${id}d" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#3f9a4a"/><stop offset="1" stop-color="#1d5e2c"/></radialGradient><radialGradient id="${id}m" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#5fc35a"/><stop offset="1" stop-color="#2c8340"/></radialGradient><radialGradient id="${id}l" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#9be36f"/><stop offset=".6" stop-color="#55b84f"/><stop offset="1" stop-color="#3a9a45"/></radialGradient><radialGradient id="${id}f" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#ffb08a"/><stop offset=".5" stop-color="#ef5a3c"/><stop offset="1" stop-color="#b8321f"/></radialGradient></defs><ellipse cx="32" cy="59.6" rx="15" ry="2.6" fill="#000" opacity=".18"/><path fill="url(#${id}w)" d="M27.2 60.4c1.6-1.4 2.4-4.2 2.6-8.6.2-4.4-.1-8.6-.9-12.2-1.9-2.4-4.6-4-7.8-4.9 3.6-.2 6.6.9 8.6 2.8.2-2.6-.3-5-1.2-7.3h6.8c-.9 2.3-1.4 4.7-1.2 7.3 2-1.9 5-3 8.6-2.8-3.2.9-5.9 2.5-7.8 4.9-.8 3.6-1.1 7.8-.9 12.2.2 4.4 1 7.2 2.6 8.6 1.6.3 3 .5 4.2 1.1H23c1.2-.6 2.6-.8 4.2-1.1z"/><path d="M33.3 40.5c.5 5.5.4 12 1.4 17.6" stroke="#4a2a16" stroke-width=".8" fill="none" opacity=".5" stroke-linecap="round"/><g fill="url(#${id}d)"><circle cx="17.5" cy="28" r="10"/><circle cx="46.5" cy="28" r="10"/><circle cx="32" cy="14" r="12"/><circle cx="23" cy="34.5" r="7.5"/><circle cx="41" cy="34.5" r="7.5"/></g><g fill="url(#${id}m)"><circle cx="21" cy="22" r="10.5"/><circle cx="43" cy="22" r="10.5"/><circle cx="32" cy="29" r="10"/><circle cx="14.6" cy="31" r="6"/><circle cx="49.4" cy="31" r="6"/></g><g fill="url(#${id}l)"><circle cx="26.5" cy="14.5" r="9"/><circle cx="39" cy="16" r="8.5"/><circle cx="20.5" cy="26.5" r="6.5"/><circle cx="33" cy="23.5" r="8"/><circle cx="44.5" cy="27.5" r="6"/></g><g fill="#fff" opacity=".28"><ellipse cx="23.5" cy="10.5" rx="4.2" ry="2.4" transform="rotate(-25 23.5 10.5)"/><ellipse cx="36.5" cy="12.4" rx="2.8" ry="1.6" transform="rotate(-20 36.5 12.4)"/><ellipse cx="17.8" cy="22.6" rx="2.4" ry="1.4" transform="rotate(-35 17.8 22.6)"/></g><g fill="url(#${id}f)"><circle cx="24.6" cy="20.4" r="2.1"/><circle cx="40.8" cy="23.6" r="2.1"/><circle cx="31.6" cy="31.6" r="2.1"/><circle cx="17.2" cy="31.4" r="1.8"/><circle cx="46.8" cy="32.2" r="1.8"/></g><g fill="#fff" opacity=".75"><circle cx="24" cy="19.7" r=".6"/><circle cx="40.2" cy="22.9" r=".6"/><circle cx="31" cy="30.9" r=".6"/><circle cx="16.7" cy="30.8" r=".5"/><circle cx="46.3" cy="31.6" r=".5"/></g></svg>`; };
export const icon = name => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

export function avatarHtml(person, cls = "av") {
  const url = safeAvatarUrl(person.data.avatar);
  if (url) return `<img class="${cls}" alt="" referrerpolicy="no-referrer" src="${esc(url)}">`;
  return `<span class="${cls} av-initials" style="--h:${hue(person.id)}" aria-hidden="true">${esc(initials(person))}</span>`;
}

let roleCache = { model: null, lang: "", map: new Map() };
const ROLE_ORDER = ["parent", "partner", "child", "sibling", "up", "down", "side", "inlaw"];
function computeRoles(model, id) {
  const out = new Map();
  if (!model?.get(id)) return out;
  // Breadth-first over parents, children and partners, four steps covers first cousins and the aunts' partners.
  const seen = new Map([[id, 0]]), queue = [id];
  while (queue.length) {
    const current = queue.shift(), depth = seen.get(current);
    if (depth >= 4) continue;
    const person = model.get(current);
    for (const next of [...person.parents, ...person.children, ...person.spouses]) if (!seen.has(next)) { seen.set(next, depth + 1); queue.push(next); }
  }
  const found = [];
  for (const other of seen.keys()) {
    if (other === id) continue;
    const rel = relationship(model, id, other), kind = rel && roleKind(rel.key);
    if (kind) found.push([other, { kind, group: roleGroup(rel.key), label: rel.label, key: rel.key }]);
  }
  found.sort((a, b) => ROLE_ORDER.indexOf(a[1].kind) - ROLE_ORDER.indexOf(b[1].kind));
  for (const [other, role] of found) out.set(other, role);
  return out;
}
function cachedRoles(model, id) {
  if (roleCache.model !== model || roleCache.lang !== getLang()) roleCache = { model, lang: getLang(), map: new Map() };
  if (!roleCache.map.has(id)) roleCache.map.set(id, computeRoles(model, id));
  return roleCache.map.get(id);
}

const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

export function createViewerShell({ inlineEdit, onMeChange, onHighlight, onShowInTree, onEnterTree, onLanguageChange, onSuggest, canSuggest, onLock, getPassword }) {
  const $ = selector => document.querySelector(selector);
  const app = $("#viewer-app"), sheet = $("#profile-sheet"), profile = $("#profile-body");
  const state = { model: null, view: "home", selected: null, sheet: "closed", group: store.get("peopleGroup", ""), peopleQuery: "",
    me: store.get("me", null), meHistory: store.get("meHistory", []), recent: store.get("recent", []), text: store.get("text", "normal"), theme: MODES.includes(store.get("theme", "auto")) ? store.get("theme", "auto") : "auto", look: LOOKS.includes(store.get("look", "vivid")) ? store.get("look", "vivid") : "vivid", rotate: store.get("rotate", "tree"), meetOffset: 0, homeOpen: store.get("homeOpen", []), homeOpenWide: store.get("homeOpenWide", ["graves", "meet", "recent", "facts"]), meOpen: store.get("meOpen", ["me-display"]),
    tips: store.get("tips", "on"), guide: store.get("guide", {}) };
  const tipsOn = () => state.tips !== "off";
  const markGuide = key => { if (state.guide[key]) return; state.guide = { ...state.guide, [key]: true }; store.set("guide", state.guide); };

  // One heading language everywhere: a coloured bar, icon and title, an optional
  // count or action on the right, and a one-line explanation for newcomers.
  const head = (title, { ic, count, tip, action = "" } = {}) =>
    `<h3 class="sh">${ic ? icon(ic) : ""}<span>${esc(title)}</span>${count != null ? `<small>${esc(count)}</small>` : ""}${action}</h3>${tip ? `<p class="tip">${esc(tip)}</p>` : ""}`;
  const block = (tone, inner, cls = "", id = "") => `<section class="card-block${cls ? " " + cls : ""}"${id ? ` id="${id}"` : ""} style="--tone:var(--c-${tone})">${inner}</section>`;
  const pageHead = (ic, tone, title, tip) => `<header class="page-head" style="--tone:var(--c-${tone})">
    <div><h1>${esc(title)}</h1><p class="tip">${esc(tip)}</p></div>
    <button class="ph-help" data-help aria-label="${esc(t("helpBtn"))}">${icon("help")}<span>${esc(t("helpBtn"))}</span></button></header>`;

  // Experimental: when a phone is turned sideways, keep the bars and cards
  // where they physically are and turn only the tree, so it gets the wide view.
  const sideways = window.matchMedia("(orientation: landscape) and (max-height: 559px) and (pointer: coarse)");
  function applyRotation() {
    const root = document.documentElement;
    const angle = (((screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360;
    const on = state.rotate === "tree" && sideways.matches && !app.classList.contains("is-hidden") && (angle === 90 || angle === 270);
    const before = root.dataset.rot;
    if (on) {
      root.dataset.rot = String(angle);
      root.style.setProperty("--app-w", innerWidth + "px");
      root.style.setProperty("--app-h", innerHeight + "px");
    } else delete root.dataset.rot;
    if (before !== root.dataset.rot || on) requestAnimationFrame(() => { if (state.view === "tree") onEnterTree?.(); });
  }
  sideways.addEventListener("change", applyRotation);
  screen.orientation?.addEventListener?.("change", applyRotation);
  window.addEventListener("resize", () => { if (document.documentElement.dataset.rot || sideways.matches) applyRotation(); });

  // Install as an app: keep the browser's prompt for the button in "Me".
  window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); state.installPrompt = event; if (state.view === "me") void renderMe(); });
  window.addEventListener("appinstalled", () => { state.installPrompt = null; if (state.view === "me") void renderMe(); });
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  function applyDisplay() {
    applyRotation();
    document.documentElement.dataset.text = state.text;
    document.documentElement.dataset.tips = state.tips;
    // Light, dark or automatic (no attribute), and a style other than Vivid as a palette; boot.js
    // then works out the actual scheme and colours the phone's status bar to match.
    const root = document.documentElement;
    if (state.theme === "light" || state.theme === "dark") root.dataset.theme = state.theme; else delete root.dataset.theme;
    if (state.look !== "vivid") root.dataset.palette = state.look; else delete root.dataset.palette;
    window.familyPaint?.();
  }
  applyDisplay();
  for (const el of document.querySelectorAll("[data-icon]")) el.innerHTML = icon(el.dataset.icon);
  for (const el of document.querySelectorAll("[data-logo]")) el.innerHTML = brandLogo();

  // ---------- Views ----------
  function setView(view) {
    const treeChanged = (state.view === "tree") !== (view === "tree");
    state.view = view;
    // The card's "show in tree" action only makes sense outside the tree.
    if (treeChanged && state.selected && state.model?.get(state.selected)) renderProfile();
    for (const el of document.querySelectorAll(".viewer-views > .view")) {
      const active = el.dataset.view === view;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-hidden", String(!active));
      el.inert = !active;
    }
    for (const el of document.querySelectorAll("[data-nav]")) el.setAttribute("aria-current", el.dataset.nav === view ? "page" : "false");
    document.body.dataset.view = view;
    const typingIn = document.activeElement;
    if (typingIn?.matches?.("input, textarea") && !typingIn.closest(".view.is-active, dialog[open]")) typingIn.blur();
    if (!desktop.matches && view !== "tree") setSheet("closed");
    // Desktop: outside the tree the person panel only shows after tapping someone; a new page starts without it.
    delete document.body.dataset.panel;
    if (view === "home") renderHome();
    // Touch screens: no automatic keyboard and caret; the field focuses when tapped.
    if (view === "search") { renderSearch(); if (finePointer.matches) setTimeout(() => $("#viewer-search").focus(), 40); }
    if (view === "people") renderPeople();
    if (view === "me") void renderMe();
    if (view === "tree") { requestAnimationFrame(() => onEnterTree?.()); showTreeTip(); }
  }
  // First visit to the tree: one line on how to use it, until dismissed.
  // The same panel opens again from the "?" button: how to move, what the colours mean.
  function showTreeTip(force = false) {
    const stage = $(".tree-stage");
    if (!stage || stage.querySelector(".tree-tip")) return;
    if (!force && (!tipsOn() || store.get("treeTipSeen", false))) return;
    const swatch = (cls, label) => `<li><i class="lg ${cls}"></i>${esc(label)}</li>`;
    stage.insertAdjacentHTML("beforeend", `<div class="tree-tip" role="note"><p class="tt-line">${icon("sparkle")}<span>${esc(t(matchMedia("(pointer: fine)").matches ? "treeTipMouse" : "treeTip"))}</span></p>
      <ul class="legend">${swatch("lg-m", t("lg_male"))}${swatch("lg-f", t("lg_female"))}${swatch("lg-sel", t("lg_selected"))}${swatch("lg-me", t("lg_me"))}${swatch("lg-path", t("lg_path"))}${swatch("lg-mark", t("lg_marked"))}${swatch("lg-rp", t("parents"))}${swatch("lg-ru", t("lg_up"))}${swatch("lg-rc", t("children"))}${swatch("lg-rd", t("lg_down"))}${swatch("lg-rb", t("siblings"))}${swatch("lg-rx", t("kin_cousins"))}${swatch("lg-rs", t("partners"))}${swatch("lg-ri", t("kin_inlaw"))}${swatch("lg-fade", t("lg_fade"))}${swatch("lg-rail", t("lg_rail"))}</ul>
      <div class="tt-foot"><p class="tt-modes">${esc(t("lg_modes"))}</p><button class="text-action" data-tree-tip>${esc(t("gotIt"))}</button></div></div>`);
  }
  function hideTreeTip() { store.set("treeTipSeen", true); $(".tree-tip")?.remove(); }

  function personRow(person, extra = "") {
    const rel = relLabel(person.id);
    const place = person.data["birth place"] ?? "";
    return `<li><button class="person-row" data-open="${esc(person.id)}"${person.id === state.selected ? ' aria-current="true"' : ""}>${avatarHtml(person)}
      <span><strong>${esc(fullName(person))}</strong><small>${esc([lifeYears(person), place].filter(Boolean).join(" · "))}</small>${extra ? `<small class="row-extra">${extra}</small>` : ""}</span>
      ${rel ? `<em>${esc(rel)}</em>` : ""}${icon("chevron")}</button></li>`;
  }
  function relLabel(id) {
    if (!state.me || !state.model.get(state.me)) return "";
    return id === state.me ? t("you") : relationship(state.model, state.me, id)?.label ?? "";
  }

  const WIDE_HOME = window.matchMedia("(min-width: 900px) and (min-height: 560px)");
  const wideHome = () => WIDE_HOME.matches;
  function renderHome() {
    const model = state.model;
    const me = state.me && model.get(state.me);
    const soon = upcomingBirthdays(model);
    const events = upcomingEvents(model);
    const now = new Date();
    // Svi sveti: from 1 October to Dušni dan (2 November), list the graves to visit.
    const graves = (now.getMonth() === 9 || (now.getMonth() === 10 && now.getDate() <= 2)) ? gravesByPlace(model) : [];
    const recent = state.recent.map(id => model.get(id)).filter(Boolean).slice(0, 4);
    const surnames = new Map();
    for (const p of model.all) if (p.surname) surnames.set(p.surname, (surnames.get(p.surname) ?? 0) + 1);
    const places = new Set(model.all.flatMap(p => [p.data["birth place"], p.data.residence]).filter(Boolean).map(x => String(x).trim()));
    const tile = (n, label, group, tone) => !n ? "" : `<button class="stat-tile" style="--tone:var(--c-${tone})" data-people-group="${group}"><b>${n}</b><span>${esc(label)}</span></button>`;

    // Close family of the chosen "me", as tappable square tiles.
    let family = "";
    if (me) {
      const role = (ids, key) => ids.map(id => [id, t(key)]);
      const members = [...role(model.parentsOrdered(me.id), "r_parents"), ...role(me.spouses, "r_partner"),
        ...role(me.children, "r_children"), ...role(model.siblings(me.id), "r_siblings")];
      family = members.length ? block("pink", head(t("myFamily"), { ic: "people", count: members.length, tip: t("tip_family") })
        + `<div class="fam-strip">${members.map(([id, label]) => { const p = model.get(id);
          return `<button class="fam-tile" data-open="${esc(id)}"${id === state.selected ? ' aria-current="true"' : ""}>${avatarHtml(p, "av av-tile")}<strong>${esc(p.given || fullName(p))}</strong><small>${esc(relLabel(id) || label)}</small></button>`; }).join("")}</div>`, "fam-block") : "";
    }

    // First steps for newcomers: ticks itself off as they use the app.
    const steps = [["me", Boolean(me), "me"], ["open", state.recent.length > 0, "tree"], ["search", Boolean(state.guide.search), "search"], ["settings", Boolean(state.guide.settings), "me"]];
    const doneCount = steps.filter(([, done]) => done).length;
    const guide = tipsOn() && !state.guide.hidden ? block("green", head(t("guideTitle"), { ic: "sparkle", count: t("stepsDone", { d: doneCount, n: steps.length }),
      action: `<button class="text-action sh-action" data-guide-hide>${esc(t("hideGuide"))}</button>` })
      + `<div class="guide-bar" style="--w:${Math.round(doneCount / steps.length * 100)}%"><i></i></div>`
      + (doneCount === steps.length ? `<p class="guide-done">${esc(t("guideDone"))}</p>`
        : `<ol class="guide">${steps.map(([key, done, go], i) => `<li class="${done ? "is-done" : ""}"><button data-go="${go}"><b>${done ? "✓" : i + 1}</b><span>${esc(t("guide_" + key))}</span>${done ? "" : icon("chevron")}</button></li>`).join("")}</ol>`), "guide-card") : "";

    // The app's areas, each with a sentence on what it is for (newcomer mode).
    const areas = tipsOn() ? block("blue", head(t("areasTitle"), { ic: "target" })
      + `<ul class="areas">${[["tree", "green", t("navTree"), t("area_tree_d")], ["people", "purple", t("navPeople"), t("area_people_d", { n: model.all.length })],
        ["search", "blue", t("navSearch"), t("area_search_d")], ["me", "pink", t("meTitle"), t("area_me_d")]]
        .map(([go, tone, title, text]) => `<li><button class="area" data-go="${go}" style="--tone:var(--c-${tone})"><span class="area-ic">${icon(go)}</span><span><strong>${esc(title)}</strong><small>${esc(text)}</small></span>${icon("chevron")}</button></li>`).join("")}</ul>`) : "";

    // A different relative every day; "Another" steps through the rest.
    // "Meet a relative": people related to you first (everyone when nobody is chosen as "me").
    const related = model.all.filter(p => p.id !== state.me && relLabel(p.id));
    const pool = related.length ? related : model.all.filter(p => p.id !== state.me);
    const dayIndex = Math.floor(Date.now() / 864e5);
    const meet = pool.length ? pool[(dayIndex + state.meetOffset) % pool.length] : null;
    const meetFacts = meet ? [lifeYears(meet), meet.data["birth place"], meet.data.occupation].filter(Boolean).join(" · ") : "";
    const meetGroups = meet ? familyGroups(model, meet.id) : null;

    const missing = [
      ["missingBirthdays", model.all.filter(p => !p.data.birthday).length],
      ["missingPlaces", model.all.filter(p => !p.data["birth place"]).length],
      ["missingPhotos", model.all.filter(p => !safeAvatarUrl(p.data.avatar)).length],
      ["missingGender", model.all.filter(p => !p.gender).length]
    ];

    // The home page stays short: greeting, search, what is coming up and the close family are always shown;
    // everything else folds into one-line rows ("tap to open"), remembered per device.
    const whenText = ev => ev.inDays === 0 ? t("today") : ev.inDays === 1 ? t("tomorrow") : t("inDays", { n: ev.inDays });
    const whatText = ev => ev.type === "birthday" ? t("ev_birthday") + (ev.years ? " · " + t("turns", { n: ev.years }) : "")
      : ev.type === "nameday" ? t("ev_nameday")
      : ev.type === "wedding" ? t("ev_wedding", { p: ev.partner?.given ?? "" }) + (ev.years ? " · " + t("ev_years", { n: ev.years }) : "")
      : t("ev_memorial") + (ev.years ? " · " + t("ev_years", { n: ev.years }) : "");
    // One row per person and day: "za 6 dana rođendan · puni 6 · imendan" instead of two rows.
    const evRow = group => { const ev = group[0];
      return `<li class="ev ev-${ev.type}${ev.inDays === 0 ? " is-today" : ""}">${personRow(ev.person, `<b class="ev-when">${esc(whenText(ev))}</b> ${esc(group.map(whatText).join(" · "))}`).replace(/^<li>|<\/li>$/g, "")}</li>`; };
    const dayGroups = [];
    for (const ev of events) {
      const same = dayGroups.find(g => g[0].person.id === ev.person.id && g[0].inDays === ev.inDays);
      if (same) same.push(ev); else dayGroups.push([ev]);
    }
    const SHOWN = 3;
    const next = block("orange", head(t("homeNext"), { ic: "cake", count: dayGroups.length || null,
        action: events.length ? `<button class="text-action sh-action" data-ics>${icon("download")}<span>${esc(t("icsExport"))}</span></button>` : "" })
      + (dayGroups.length ? `<ul class="list cal">${dayGroups.slice(0, SHOWN).map(evRow).join("")}</ul>`
        + (dayGroups.length > SHOWN ? `<details class="more-dates"><summary>${esc(t("homeAllDates", { n: Math.min(dayGroups.length, 12) - SHOWN }))}${icon("chevron")}</summary><ul class="list cal">${dayGroups.slice(SHOWN, 12).map(evRow).join("")}</ul></details>` : "")
        : `<p class="hint">${esc(t("nothingSoon"))}</p>`), "home-next");

    const openKeys = wideHome() ? state.homeOpenWide : state.homeOpen;
    const fold = (key, tone, ic, title, summary, body) => foldRow(key, tone, ic, title, summary, body, openKeys.includes(key));
    const graveCount = graves.reduce((n, [, people]) => n + people.length, 0);
    const [graveFold, meetFold, recentFold, factsFold, areasFold] = [
      graves.length ? fold("graves", "purple", "flag", t("allSaints"), t("homeGraves", { n: graveCount, p: graves.map(([place]) => place).slice(0, 3).join(", ") }),
        `<p class="tip">${esc(t("tip_allSaints"))}</p>` + graves.map(([place, people]) => `<h4>${esc(place)}</h4><ul class="list">${people.map(p => personRow(p, esc(lifeYears(p)))).join("")}</ul>`).join("")) : "",
      meet ? fold("meet", "purple", "sparkle", t("meetTitle"), t("meetSummary", { n: meet.given || fullName(meet) }), meetBody(meet)) : "",
      recent.length ? fold("recent", "cyan", "refresh", t("recent"), recent.map(p => p.given || fullName(p)).join(", "),
        `<ul class="list">${recent.map(p => personRow(p)).join("")}</ul>`) : "",
      fold("facts", "blue", "people", t("homeFacts"), t("homeFactsLine", { n: model.all.length, g: model.generationCount, s: surnames.size }),
        `<div class="stat-tiles">${tile(model.all.length, t("homeStatsPeople"), "", "blue")}${tile(model.generationCount, t("homeStatsGen"), "generation", "green")}${tile(surnames.size, t("homeStatsSurnames"), "surname", "orange")}${tile(places.size, t("homeStatsPlaces"), "place", "purple")}</div>`
        + funFacts(model)
        + (surnames.size ? `<h4>${esc(t("surnamesTitle"))}</h4><ul class="bars">${[...surnames].sort((a, b) => b[1] - a[1])
          .map(([name, n], i) => `<li><button class="bar-row" style="--tone:var(--c-${BAR_TONES[i % BAR_TONES.length]});--w:${Math.round(n / Math.max(...surnames.values()) * 100)}%" data-search="${esc(name)}"><span>${esc(name)}</span><i></i><b>${n}</b></button></li>`).join("")}</ul>` : "")),
      areas ? fold("areas", "blue", "target", t("areasTitle"), t("homeAreasLine"), areas.replace(/^<section[^>]*>|<\/section>$/g, "").replace(/<h3 class="sh">[\s\S]*?<\/h3>/, "")) : ""
    ];

    // Phone: one column in reading order. Desktop: greeting and search on one line, then two columns.
    $("#view-home").innerHTML = `<div class="page home">
      <div class="home-top">
        <header class="home-hero">
          ${me ? avatarHtml(me, "av av-lg") : ""}
          <div><h1>${greeting(me)}</h1>
          ${me ? `<button class="text-action who-switch" data-go="me">${esc(t("notYou", { n: me.given }))}</button>` : ""}
          ${soon[0]?.inDays === 0 ? `<p class="hero-note">${icon("cake")} ${esc(t("birthdayToday"))}: ${esc(fullName(soon[0].person))}</p>` : ""}</div>
        </header>
        <button class="search-launch" data-go="search">${icon("search")}<span>${esc(t("searchPlaceholder"))}</span></button>
      </div>
      ${guide}
      ${me ? "" : block("pink", head(t("whoAreYou"), { ic: "me", tip: t("whoAreYouHint") }) + mePicker(), "who-card")}
      <div class="home-col home-col-a">${next}<h3 class="folds-title">${esc(t("homeMore"))}</h3>${meetFold}${recentFold}</div>
      <div class="home-col home-col-b">${family}${factsFold}${graveFold}${areasFold}</div>
    </div>`;
  }
  // Each style greets in its own voice: Vivid casually, Vintage formally by the time of day, and
  // Vaporwave like it is 1986. The first name gets its own span so a style can colour it.
  function greeting(me) {
    if (!me) return esc(t("hello"));
    const hour = new Date().getHours();
    const key = state.look === "vintage" ? (hour >= 5 && hour < 11 ? "greetMorning" : hour >= 11 && hour < 18 ? "greetDay" : "greetEvening")
      : state.look === "vaporwave" ? "greetHey" : "helloName";
    return esc(t(key, { n: "\u0001" })).replace("\u0001", `<span class="hero-name">${esc(me.given)}</span>`);
  }
  /** "Meet a relative": who they are, how you are related (a chain of people), a story, and what to do next. */
  function meetBody(meet) {
    const model = state.model;
    const years = age(meet);
    const facts = [years ? (years.deceased ? `${lifeYears(meet)} · ${t("ageDead", { n: years.years })}` : `${t("fs_bornIn", { y: lifeYears(meet) })} · ${t("ageAlive", { n: years.years })}`) : lifeYears(meet),
      meet.data["birth place"], meet.data.residence && meet.data.residence !== meet.data["birth place"] ? meet.data.residence : "", meet.data.occupation].filter(Boolean);
    const path = state.me ? relationship(model, state.me, meet.id)?.path ?? [] : [];
    const chain = path.length > 1 ? `<h4>${esc(t("meetHow"))}</h4><div class="meet-path">${path.map(id => { const p = model.get(id);
      const me = id === state.me;
      return `<button class="mp-step${me ? " is-me" : ""}${id === meet.id ? " is-them" : ""}" data-open="${esc(id)}"><b>${esc(me ? t("you") : p.given || fullName(p))}</b>${me ? "" : `<small>${esc(relLabel(id))}</small>`}</button>`; })
      .join(`<span class="mp-arrow" aria-hidden="true">${icon("chevron")}</span>`)}</div>` : "";
    const story = String(meet.data.story ?? "").trim();
    return `<p class="meet-why">${esc(t("meetWhy"))}</p>
      <div class="meet-card">${avatarHtml(meet, "av av-tile")}<div><strong>${esc(fullName(meet))}</strong>${relLabel(meet.id) ? `<em>${esc(relLabel(meet.id))}</em>` : ""}
        ${facts.length ? `<small>${esc(facts.join(" · "))}</small>` : ""}</div></div>
      ${chain}
      ${story ? `<p class="meet-story">${esc(story.slice(0, 260))}${story.length > 260 ? "…" : ""}</p>` : ""}
      <div class="meet-actions"><button class="meet-btn" data-open="${esc(meet.id)}">${icon("tree")}<span>${esc(t("meetOpen"))}</span></button>
        <button class="meet-btn" data-meet-next>${icon("refresh")}<span>${esc(t("meetNext"))}</span></button></div>`;
  }

  /** Fun facts about the family (records, not missing data): each tappable to the person. */
  function funFacts(model) {
    const who = p => `<button class="ff-who" data-open="${esc(p.id)}">${esc(fullName(p))}</button>`;
    const born = p => parseDate(p.data.birthday);
    const order = (a, b) => (a.y - b.y) || ((a.m ?? 0) - (b.m ?? 0)) || ((a.d ?? 0) - (b.d ?? 0));
    const living = model.all.filter(p => !isDeceased(p));
    const rows = [];
    const add = (ic, tone, label, value, detail) => rows.push(`<li class="ff" style="--tone:var(--c-${tone})"><span class="ff-ic">${icon(ic)}</span><span class="ff-l">${esc(label)}</span><span class="ff-v">${value}${detail ? `<small>${esc(detail)}</small>` : ""}</span></li>`);
    const oldest = living.filter(born).sort((a, b) => order(born(a), born(b)))[0];
    if (oldest && age(oldest)) add("cake", "orange", t("fs_oldest"), who(oldest), t("ageAlive", { n: age(oldest).years }));
    const youngest = living.filter(born).sort((a, b) => order(born(b), born(a)))[0];
    if (youngest && youngest !== oldest) add("sparkle", "green", t("fs_youngest"), who(youngest), t("fs_bornIn", { y: born(youngest).y }));
    const longest = model.all.filter(p => isDeceased(p) && age(p)).sort((a, b) => age(b).years - age(a).years)[0];
    if (longest) add("clock", "purple", t("fs_longest"), who(longest), t("ageAlive", { n: age(longest).years }));
    const parent = [...model.all].sort((a, b) => b.children.length - a.children.length)[0];
    if (parent?.children.length >= 2) {
      const partner = parent.spouses.map(id => model.get(id)).find(s => s && parent.children.every(c => s.children.includes(c)));
      add("people", "pink", t("fs_kids"), who(parent) + (partner ? ` ${esc(t("and"))} ${who(partner)}` : ""), t("fs_kidsN", { n: parent.children.length }));
    }
    const names = new Map();
    for (const p of model.all) if (p.given) names.set(p.given, (names.get(p.given) ?? 0) + 1);
    const [topName, nameCount] = [...names].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (nameCount > 1) add("me", "blue", t("fs_name"), `<button class="ff-who" data-search="${esc(topName)}">${esc(topName)}</button>`, t("fs_times", { n: nameCount }));
    const months = new Array(13).fill(0);
    for (const p of model.all) if (born(p)?.m) months[born(p).m]++;
    const month = months.indexOf(Math.max(...months));
    if (months[month] > 1) add("cake", "teal", t("fs_month"), `<b>${esc(new Date(2000, month - 1, 1).toLocaleDateString(getLang(), { month: "long" }))}</b>`, t("fs_bdays", { n: months[month] }));
    const first = model.all.filter(born).sort((a, b) => order(born(a), born(b)))[0];
    if (first && first !== oldest) add("flag", "orange", t("fs_first"), who(first), t("fs_bornIn", { y: born(first).y }));
    let marriage = null;
    for (const p of model.all) for (const id of p.spouses) {
      if (id < p.id) continue;
      const u = union(model, p.id, id), d = parseDate(u.date);
      if (!d || u.status === "divorced" || isDeceased(p) || isDeceased(model.get(id))) continue;
      if (!marriage || order(d, marriage.d) < 0) marriage = { a: p, b: model.get(id), d };
    }
    if (marriage) add("people", "purple", t("fs_marriage"), `${who(marriage.a)} ${esc(t("and"))} ${who(marriage.b)}`, t("fs_since", { y: marriage.d.y, n: new Date().getFullYear() - marriage.d.y }));
    return rows.length ? `<ul class="fun-facts">${rows.join("")}</ul>` : "";
  }

  /** A themed person picker instead of the browser's own dropdown: a button that opens a searchable list. */
  function mePicker() {
    const me = state.me && state.model.get(state.me);
    return `<button class="me-pick" data-me-pick>${me ? avatarHtml(me, "av av-m") : `<span class="me-pick-ic">${icon("me")}</span>`}
      <span><strong>${esc(me ? fullName(me) : t("choose"))}</strong>${me && lifeYears(me) ? `<small>${esc(lifeYears(me))}</small>` : ""}</span>${icon("chevron")}</button>`;
  }
  function openMePicker() {
    document.getElementById("me-pick-dialog")?.remove();
    const dialog = document.createElement("dialog");
    dialog.id = "me-pick-dialog"; dialog.className = "pick-dialog";
    dialog.setAttribute("aria-labelledby", "me-pick-title");
    const people = [...state.model.all].sort((a, b) => fullName(a).localeCompare(fullName(b), getLang()));
    dialog.innerHTML = `<header><h2 id="me-pick-title">${esc(t("whoAreYou"))}</h2><button class="pick-close" data-pick-close aria-label="${esc(t("close"))}">${icon("close")}</button></header>
      <label class="pick-search">${icon("search")}<input type="search" placeholder="${esc(t("searchPlaceholder"))}" autocomplete="off"></label>
      <ul class="pick-list">${people.map(p => `<li><button data-pick="${esc(p.id)}"${p.id === state.me ? ' aria-current="true"' : ""} data-text="${esc(normalize(fullName(p) + " " + lifeYears(p)) + " " + normalize(fullName(p), "d"))}">${avatarHtml(p, "av av-m")}<span><strong>${esc(fullName(p))}</strong>${lifeYears(p) ? `<small>${esc(lifeYears(p))}</small>` : ""}</span>${p.id === state.me ? icon("check") : ""}</button></li>`).join("")}</ul>`;
    document.body.append(dialog);
    const input = dialog.querySelector("input");
    input.addEventListener("input", () => {
      const q = normalize(input.value).trim();
      for (const b of dialog.querySelectorAll("[data-pick]")) b.parentElement.hidden = Boolean(q) && !b.dataset.text.includes(q);
    });
    dialog.addEventListener("click", event => {
      const pick = event.target.closest("[data-pick]");
      if (pick) { dialog.close(); setMe(pick.dataset.pick); return; }
      if (event.target.closest("[data-pick-close]") || event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => dialog.remove());
    dialog.showModal();
    if (finePointer.matches) input.focus(); else dialog.querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
  }
  function completenessBars() {
    const all = state.model.all;
    const missing = [["missingBirthdays", all.filter(p => !p.data.birthday).length], ["missingPlaces", all.filter(p => !p.data["birth place"]).length],
      ["missingPhotos", all.filter(p => !safeAvatarUrl(p.data.avatar)).length], ["missingGender", all.filter(p => !p.gender).length]];
    return `<ul class="bars">${missing.map(([key, n], i) => { const pct = all.length ? Math.round((1 - n / all.length) * 100) : 100;
      return `<li><div class="bar-row" style="--tone:var(--c-${["green", "blue", "pink", "purple"][i]});--w:${pct}%" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span>${esc(t(key + "Label"))}</span><i></i><b>${pct}%</b></div></li>`; }).join("")}</ul>`;
  }
  /** A section that opens on tap: icon, title and a one-line summary (hidden once open). Used on Početna and Ja. */
  function foldRow(key, tone, ic, title, summary, body, open, id = "") {
    return `<details class="fold fold-${key}" data-fold="${key}"${id ? ` id="${id}"` : ""} style="--tone:var(--c-${tone})"${open ? " open" : ""}>
      <summary><span class="fold-ic">${icon(ic)}</span><span class="fold-text"><strong>${esc(title)}</strong>${summary ? `<small>${esc(summary)}</small>` : ""}</span>${icon("chevron")}</summary>
      <div class="fold-body">${body}</div></details>`;
  }
  function meOptions() {
    return [...state.model.all].sort((a, b) => fullName(a).localeCompare(fullName(b), getLang()))
      .map(p => `<option value="${esc(p.id)}" ${p.id === state.me ? "selected" : ""}>${esc(fullName(p))}${lifeYears(p) ? ` (${esc(lifeYears(p))})` : ""}</option>`).join("");
  }
  // Most common values of a field, for "browse by category".
  function topValues(pick, limit = 12) {
    const counts = new Map();
    for (const p of state.model.all) for (const v of pick(p)) { const key = String(v ?? "").trim(); if (key) counts.set(key, (counts.get(key) ?? 0) + 1); }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], getLang())).slice(0, limit);
  }

  function renderSearch() {
    $("#search-head").innerHTML = pageHead("search", "blue", t("navSearch"), t("ph_search"));
    const query = $("#viewer-search").value;
    $("#search-clear").hidden = !query;
    const list = $("#viewer-search-results");
    if (query.trim().length >= 2) markGuide("search");
    if (!query.trim()) {
      const recent = state.recent.map(id => state.model.get(id)).filter(Boolean).slice(0, 6);
      const cats = [["searchBySurname", "orange", topValues(p => [p.surname, p.data["maiden name"]])],
        ["searchByPlace", "purple", topValues(p => [...new Set([p.data["birth place"], p.data.residence])])],
        ["searchByJob", "teal", topValues(p => [p.data.occupation])]].filter(([, , values]) => values.length);
      // A few real examples to tap, so nobody has to guess what can be typed.
      const pick = list => list.find(Boolean);
      const sample = state.model.all.find(p => p.id === state.me) ?? state.model.all[0];
      const year = pick(state.model.all.map(p => String(p.data.birthday ?? "").match(/\b(1[89]\d\d|20\d\d)\b/)?.[1]));
      const examples = [...new Set([sample?.given, topValues(p => [p.surname])[0]?.[0], pick(state.model.all.map(p => p.data["birth place"] || p.data.residence)), year].filter(Boolean))].slice(0, 4);
      list.innerHTML = (examples.length ? `<li class="search-try"><span>${esc(t("searchTry"))}</span>${examples.map(v => `<button class="q" data-search="${esc(v)}"><span>${esc(v)}</span></button>`).join("")}</li>` : "")
        + (recent.length ? `<li class="list-head" style="--tone:var(--c-cyan)">${esc(t("recent"))}</li>${recent.map(p => personRow(p)).join("")}` : "")
        + (cats.length ? `<li class="browse-title">${esc(t("browseTitle"))}</li>` : "")
        + cats.map(([key, tone, values]) => `<li class="list-head" style="--tone:var(--c-${tone})">${esc(t(key))} <span>${values.length}</span></li>
          <li class="qgrid-wrap"><div class="qgrid" style="--tone:var(--c-${tone})">${values.map(([v, n]) => `<button class="q" data-search="${esc(v)}"><span>${esc(v)}</span><b>${n}</b></button>`).join("")}</div></li>`).join("")
        + `<li class="hint tip">${esc(t("searchHelp"))}</li>`;
      return;
    }
    const results = searchPeople(state.model, query);
    list.innerHTML = results.length ? `<li class="list-head" style="--tone:var(--c-blue)">${esc(t("peopleCount", { n: results.length }))}</li>` + results.map(p => personRow(p, matchReason(p, query))).join("")
      : `<li class="hint">${esc(t("searchEmpty", { q: query }))}</li>`;
  }

  // Why a search result matched when it was not by name, e.g. "Birth place: Đakovo".
  const MATCH_FIELDS = [["maiden name", "f_maiden"], ["nickname", "f_nick"], ["birth place", "f_birthPlace"], ["residence", "f_residence"], ["occupation", "f_occupation"],
    ["education", "f_education"], ["death place", "f_deathPlace"], ["burial place", "f_burial"], ["birthday", "f_born"], ["death date", "f_died"], ["story", "story"]];
  function matchReason(person, query) {
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
    const both = text => normalize(text) + " " + normalize(text, "d");
    const names = both([person.given, person.surname].join(" "));
    for (const term of terms) {
      if (names.split(" ").some(w => w.startsWith(term)) || names.includes(term)) continue;
      for (const [field, key] of MATCH_FIELDS) {
        const raw = person.data[field];
        if (!raw || !both(raw).includes(term)) continue;
        const v = field === "story" ? "…" + String(raw).slice(Math.max(0, normalize(raw).indexOf(term) - 12), normalize(raw).indexOf(term) + 28) + "…"
          : field === "birthday" || field === "death date" ? formatDate(raw) : String(raw);
        return esc(t("matchIn", { f: t(key), v }));
      }
    }
    return "";
  }

  // ---------- Osobe: everyone in one place, five ways to group them, one quick filter ----------
  const PP_VIEWS = ["kin", "surname", "generation", "birthday", "place"];
  // Kinship groups, closest first, in the tree's relation colours (above you warm, below you green, by marriage purple).
  const PP_KIN = [["self", "me"], ["partners", "partner"], ["parents", "parent"], ["children", "child"], ["siblings", "sibling"], ["grand", "up"],
    ["grandkids", "down"], ["aunts", "up"], ["nephews", "down"], ["cousins", "side"], ["distant", "side"], ["inlaw", "inlaw"], ["none", "none"]];
  const MONTH_TONES = ["cyan", "blue", "teal", "green", "green", "yellow", "orange", "orange", "red", "red", "purple", "blue"];
  const peopleScroller = document.querySelector('.view-page[data-view="people"]');
  const capital = text => text.charAt(0).toLocaleUpperCase(getLang()) + text.slice(1);
  // How everyone relates to "me", worked out once per family, person and language (typing in the filter re-renders often).
  let ppRelCache = {};
  function ppRelations() {
    const c = ppRelCache;
    if (c.model !== state.model || c.me !== state.me || c.lang !== getLang()) {
      const map = new Map();
      if (state.me && state.model.get(state.me)) for (const p of state.model.all) if (p.id !== state.me) map.set(p.id, relationship(state.model, state.me, p.id));
      ppRelCache = { model: state.model, me: state.me, lang: getLang(), map };
    }
    return ppRelCache.map;
  }
  const ppKinGroup = rel => !rel ? "none" : roleGroup(rel.key) ?? (rel.kin === "inlaw" ? "inlaw" : "distant");

  /** The groups for one view: [{ key, label, sub, short, tone, gen, rows: [person] }], in display order. */
  function peopleGroups(view, meSet) {
    const model = state.model, lang = getLang();
    const year = p => parseDate(p.data.birthday)?.y;
    const byName = (a, b) => fullName(a).localeCompare(fullName(b), lang);
    const byYear = (a, b) => (year(a) ?? 9999) - (year(b) ?? 9999) || byName(a, b);
    const span = people => { const ys = people.map(year).filter(Boolean); if (!ys.length) return "";
      const lo = Math.min(...ys), hi = Math.max(...ys); return lo === hi ? String(lo) : `${lo} – ${hi}`; };
    const cycle = i => `var(--c-${BAR_TONES[i % BAR_TONES.length]})`;
    const buckets = new Map(), add = (key, person) => { if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(person); };

    if (view === "kin") {
      const rels = ppRelations();
      for (const p of model.all) add(p.id === state.me ? "self" : ppKinGroup(rels.get(p.id)), p);
      return PP_KIN.filter(([key]) => buckets.has(key)).map(([key, kind]) => ({ key, label: t("pk_" + key), tone: `var(--rel-${kind})`,
        rows: buckets.get(key).sort(byYear) }));
    }
    if (view === "surname") {
      // Anyone who changed their surname is listed under both: the family they married into and the one they were born into.
      for (const p of model.all) {
        add(p.surname, p);
        const born = String(p.data["maiden name"] ?? "").trim();
        if (born && normalize(born) !== normalize(p.surname)) add(born, p);
      }
      return [...buckets.keys()].sort((a, b) => (!a) - (!b) || a.localeCompare(b, lang)).map((key, i) => {
        const rows = buckets.get(key).sort(byYear);
        return { key, label: key || t("ppNoSurname"), sub: span(rows), tone: key ? cycle(i) : "var(--c-gray)", rows };
      });
    }
    if (view === "generation") {
      for (const p of model.all) add(model.generation.get(p.id) ?? 0, p);
      const mine = meSet ? model.generation.get(state.me) : null;
      return [...buckets.keys()].sort((a, b) => a - b).map((g, i) => {
        const rows = buckets.get(g).sort(byYear), off = mine == null ? null : mine - g, far = Math.abs(off ?? 0);
        const label = off == null ? t("generation", { n: g }) : off === 0 ? t("gen_me")
          : far <= 3 ? t((off > 0 ? "pg_u" : "pg_d") + far) : t(off > 0 ? "pg_uN" : "pg_dN", { n: far });
        return { key: g, label, short: off == null ? String(g) : off === 0 ? t("you") : far <= 3 ? t((off > 0 ? "gen_up" : "gen_down") + far) : (off > 0 ? "+" : "−") + far,
          sub: span(rows), gen: off == null ? null : Math.max(-4, Math.min(4, off)), tone: off == null ? cycle(i) : "var(--g)", rows };
      });
    }
    if (view === "birthday") {
      const month = new Date().getMonth();
      const date = p => parseDate(p.data.birthday);
      for (const p of model.all) { const d = date(p); add(d?.m ? d.m - 1 : "none", p); }
      const long = new Intl.DateTimeFormat(lang, { month: "long" }), short = new Intl.DateTimeFormat(lang, { month: "short" });
      const groups = [...buckets.keys()].filter(k => k !== "none").sort((a, b) => (a - month + 12) % 12 - (b - month + 12) % 12).map(m => ({
        key: m, label: capital(long.format(new Date(2000, m, 1))), short: capital(short.format(new Date(2000, m, 1)).replace(/\.$/, "")),
        sub: m === month ? t("ppThisMonth") : m === (month + 1) % 12 ? t("ppNextMonth") : "", tone: `var(--c-${MONTH_TONES[m]})`,
        rows: buckets.get(m).sort((a, b) => (date(a).d ?? 99) - (date(b).d ?? 99) || isDeceased(a) - isDeceased(b) || byName(a, b)) }));
      if (buckets.has("none")) groups.push({ key: "none", label: t("ppNoDate"), short: "?", tone: "var(--c-gray)", rows: buckets.get("none").sort(byName) });
      return groups;
    }
    // Birthplace: spelling and case do not split a place; the most common places come first.
    const names = new Map();
    for (const p of model.all) { const raw = String(p.data["birth place"] ?? "").trim(), key = normalize(raw);
      if (key && !names.has(key)) names.set(key, raw); add(key, p); }
    return [...buckets.keys()].sort((a, b) => (!a) - (!b) || buckets.get(b).length - buckets.get(a).length || a.localeCompare(b, lang)).map((key, i) => {
      const rows = buckets.get(key).sort(byYear);
      return { key, label: key ? names.get(key) : t("unknownPlace"), sub: span(rows), tone: key ? cycle(i) : "var(--c-gray)", rows };
    });
  }

  /** One person: photo, name and their relation to "me"; the second line shows what matters for this view. */
  function peopleRow(person, view, soon, rels) {
    const dead = isDeceased(person), born = parseDate(person.data.birthday), years = age(person);
    const maiden = String(person.data["maiden name"] ?? "").trim();
    const isMe = person.id === state.me;
    const r = rels.get(person.id);
    const rel = isMe ? { label: t("you"), kind: "me" } : r ? { label: r.label, kind: roleKind(r.key) ?? (r.kin === "inlaw" ? "inlaw" : "side") } : null;
    const next = soon.get(person.id);
    const parts = [];
    if (view === "birthday" && born?.m) {
      parts.push(esc(born.d ? new Intl.DateTimeFormat(getLang(), { day: "numeric", month: "short" }).format(new Date(2000, born.m - 1, born.d))
        : capital(new Intl.DateTimeFormat(getLang(), { month: "long" }).format(new Date(2000, born.m - 1, 1)))));
      if (dead) parts.push(esc(lifeYears(person)));
      else if (born.y && next) parts.push(esc(t("turns", { n: next.turns })));
      else if (years) parts.push(esc(t("ageAlive", { n: years.years })));
    } else {
      if (lifeYears(person)) parts.push(esc(lifeYears(person)));
      if (years && !dead) parts.push(esc(t("ageAlive", { n: years.years })));
      if (view !== "place" && person.data["birth place"]) parts.push(esc(person.data["birth place"]));
    }
    if (maiden && normalize(maiden) !== normalize(person.surname)) parts.push(esc(t("ppBorn", { s: maiden })));
    // A birthday in the next two weeks stands out in every view.
    const badge = next && next.inDays <= 14
      ? `<span class="pp-soon">${icon("cake")}${esc(next.inDays === 0 ? t("today") : t("inDays", { n: next.inDays }))}</span>` : "";
    return `<li><button class="pp-row${isMe ? " is-me" : ""}${dead ? " is-dead" : ""}" data-open="${esc(person.id)}"${person.id === state.selected ? ' aria-current="true"' : ""}>${avatarHtml(person)}<span class="pp-main"><strong>${esc(fullName(person))}</strong><small>${badge}${parts.join(" · ")}</small></span>${rel ? `<em class="pp-rel" style="--rk:var(--rel-${rel.kind})">${esc(rel.label)}</em>` : ""}</button></li>`;
  }

  function renderPeople() {
    const model = state.model;
    if (!model) return;
    const meSet = Boolean(state.me && model.get(state.me));
    const view = PP_VIEWS.includes(state.group) ? state.group : meSet ? "kin" : "surname";
    for (const b of document.querySelectorAll(".pp-views [data-group]")) b.setAttribute("aria-pressed", String(b.dataset.group === view));
    const query = state.peopleQuery.trim();
    const shown = query ? new Set(searchPeople(model, query).map(p => p.id)) : null;
    $("#pp-count").textContent = shown ? t("ppOf", { n: shown.size, t: model.all.length }) : String(model.all.length);
    $("#pp-clear").hidden = !state.peopleQuery;
    $("#pp-tip").textContent = t("ppTip_" + view);
    const jump = $("#pp-jump"), list = $("#pp-groups");
    state.ppGroups = [];
    if (view === "kin" && !meSet) {
      jump.innerHTML = "";
      list.innerHTML = `<div class="pp-ask"><p>${esc(t("kinNeedsMe"))}</p>${mePicker()}</div>`;
      return;
    }
    const groups = peopleGroups(view, meSet).map(g => ({ ...g, rows: shown ? g.rows.filter(p => shown.has(p.id)) : g.rows })).filter(g => g.rows.length);
    state.ppGroups = groups.map(g => ({ label: g.label, ids: [...new Set(g.rows.map(p => p.id))] }));
    const soon = new Map(upcomingBirthdays(model, new Date(), 31).map(b => [b.person.id, b]));
    const rels = ppRelations();
    const paint = g => `style="--tone:${g.tone}"${g.gen != null ? ` data-gen="${g.gen}"` : ""}`;
    jump.innerHTML = groups.length >= 4 ? groups.map((g, i) => `<button type="button" data-jump="pg-${i}" ${paint(g)}><span>${esc(g.short ?? g.label)}</span><b>${g.rows.length}</b></button>`).join("") : "";
    if (!groups.length) {
      list.innerHTML = `<div class="pp-empty"><p>${esc(t("ppNone", { q: query }))}</p><button type="button" class="pill-button" data-pp-clear style="--tone:var(--c-blue)">${icon("close")}<span>${esc(t("searchClear"))}</span></button></div>`;
      return;
    }
    list.innerHTML = groups.map((g, i) => {
      // "You" gets a way to change who you are; every other group can be marked in the tree.
      const action = g.key === "self" && view === "kin"
        ? `<button type="button" class="pp-gact" data-me-pick>${icon("pencil")}<span>${esc(t("ppChange"))}</span></button>`
        : `<button type="button" class="pp-gact" data-pp-tree="${i}" title="${esc(t("showInTree"))}">${icon("tree")}<span>${esc(t("showInTree"))}</span></button>`;
      return `<section class="pp-group${g.rows.length > 12 ? " is-long" : ""}" id="pg-${i}" ${paint(g)}>
        <header class="pp-gh"><h2><span>${esc(g.label)}</span>${g.sub ? `<small>${esc(g.sub)}</small>` : ""}</h2><b class="pp-gn">${g.rows.length}</b>${action}</header>
        <ul class="pp-list">${g.rows.map(p => peopleRow(p, view, soon, rels)).join("")}</ul></section>`;
    }).join("");
    requestAnimationFrame(spyPeople);
  }
  function showGroupInTree(index) {
    const group = state.ppGroups?.[index];
    if (!group?.ids.length) return;
    const focus = [state.selected, state.me].find(id => id && group.ids.includes(id)) ?? group.ids[0];
    setView("tree");
    requestAnimationFrame(() => onHighlight?.(group.ids, focus));
    toast(t("ppMarked", { w: group.label, n: group.ids.length }));
  }
  function clearPeopleFilter() {
    const field = $("#pp-filter");
    field.value = ""; state.peopleQuery = "";
    renderPeople();
    if (finePointer.matches) field.focus();
  }
  // Phones: the "jump to" strip follows the scroll and keeps the current group lit and in view.
  let spyFrame = 0;
  function spyPeople() {
    spyFrame = 0;
    const strip = $("#pp-jump"), list = $("#pp-groups");
    if (!strip.firstElementChild || state.view !== "people") return;
    let current = null;
    if (list.clientWidth < 680) {
      const line = strip.getBoundingClientRect().bottom + 4;
      for (const group of list.children) { if (group.getBoundingClientRect().top > line) break; current = group.id; }
      current ??= list.firstElementChild?.id;
    }
    for (const b of strip.children) {
      const on = b.dataset.jump === current;
      if (on === (b.getAttribute("aria-current") === "true")) continue;
      if (!on) { b.removeAttribute("aria-current"); continue; }
      b.setAttribute("aria-current", "true");
      if (b.offsetLeft < strip.scrollLeft || b.offsetLeft + b.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: b.offsetLeft - 32 });
    }
  }
  peopleScroller.addEventListener("scroll", () => { spyFrame ||= requestAnimationFrame(spyPeople); }, { passive: true });
  const ppFilter = $("#pp-filter");
  ppFilter.addEventListener("input", () => { state.peopleQuery = ppFilter.value; renderPeople(); });
  ppFilter.addEventListener("keydown", event => {
    if (event.key === "Escape" && ppFilter.value) { event.preventDefault(); event.stopPropagation(); clearPeopleFilter(); }
    if (event.key === "Enter") { event.preventDefault(); ppFilter.blur(); }
  });
  $("#pp-clear").addEventListener("click", clearPeopleFilter);
  // Scrolling the results hides the phone keyboard.
  $("#pp-groups").addEventListener("touchmove", () => { if (document.activeElement === ppFilter) ppFilter.blur(); }, { passive: true });

  /** "Tko gleda?": one tap switches between the people who recently used this device. */
  function whoIsWatching() {
    const recent = [...new Set([state.me, ...state.meHistory])].filter(id => id && state.model.get(id));
    if (recent.length < 2) return "";
    return `<div class="who-watch"><b>${esc(t("whoWatching"))}</b><div class="who-chips">${recent.map(id => { const p = state.model.get(id);
      return `<button class="who-chip" data-switch-me="${esc(id)}" aria-pressed="${id === state.me}">${avatarHtml(p, "av av-m")}<span>${esc(p.given || fullName(p))}</span></button>`; }).join("")}</div></div>`;
  }
  function setMe(id) {
    state.me = id || null;
    store.set("me", state.me);
    if (state.me) { state.meHistory = [state.me, ...state.meHistory.filter(x => x !== state.me)].slice(0, 6); store.set("meHistory", state.meHistory); }
    renderProfile();
    onMeChange?.();
    if (state.view === "home") renderHome(); else if (state.view === "people") renderPeople(); else if (state.view === "me") void renderMe();
  }

  async function renderMe() {
    markGuide("settings");
    const seg = (name, values, current) => `<div class="segmented" role="group">${values.map(([value, label]) =>
      `<button class="seg" data-set="${name}" data-value="${value}" aria-pressed="${current === value}">${esc(label)}</button>`).join("")}</div>`;
    const setting = (title, tip, control) => `<div class="set"><div class="set-l"><b>${esc(title)}</b>${tip ? `<p class="tip">${esc(tip)}</p>` : ""}</div>${control}</div>`;
    const until = await rememberedUntil();
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const fold = (key, tone, ic, title, summary, body, id) => foldRow(key, tone, ic, title, summary, body, state.meOpen.includes(key) || (key === "me-help" && state.scrollHelp), id);
    const langName = { hr: "Hrvatski", en: "English", de: "Deutsch" }[getLang()];
    const themeName = t("look" + capital(state.look)) + " · " + t("theme" + capital(state.theme));
    // Each style as a cell with a miniature of the app in that style, as it looks right now (light or
    // dark): its typeface, two person cards in its card design, and its colours. The chosen one fills.
    const lookPicker = `<div class="theme-grid" role="group" aria-label="${esc(t("look"))}">${LOOKS.map(value =>
      `<button class="th-opt" data-set="look" data-value="${value}" aria-pressed="${state.look === value}">`
      + `<span class="th-mock" aria-hidden="true"><b>Aa</b><span class="th-cards"><i></i><i></i></span><span class="th-dots"><i></i><i></i><i></i></span></span>`
      + `<span class="th-t"><b>${esc(t("look" + capital(value)))}</b><small>${esc(t("look" + capital(value) + "_d"))}</small></span></button>`).join("")}</div>`;
    const modeSwitch = `<div class="segmented mode-seg" role="group" aria-label="${esc(t("theme"))}">${MODES.map(value =>
      `<button class="seg" data-set="theme" data-value="${value}" aria-pressed="${state.theme === value}">${icon({ auto: "sunMoon", light: "sun", dark: "moon" }[value])}<span>${esc(t("theme" + capital(value)))}</span></button>`).join("")}</div>`;
    const untilText = until ? t("deviceRemembered", { d: new Date(until).toLocaleDateString(getLang()).replace(/\.$/, "") }) : t("deviceNotRemembered");
    const editor = inlineEdit?.available();
    $("#view-me").innerHTML = `<div class="page me-page">
      ${pageHead("me", "pink", t("meTitle"), t("ph_me"))}
      ${block("pink", head(t("cat_you"), { ic: "me" }) + whoIsWatching() + setting(t("settingsMe"), t("whoAreYouHint"), mePicker()))}
      <div class="folds">
      ${fold("me-display", "blue", "sparkle", t("cat_display"), [langName, t(state.text === "large" ? "textLarge" : "textNormal"), themeName].join(" · "),
        setting(t("language"), t("tip_lang"), seg("lang", [["hr", "Hrvatski"], ["en", "English"], ["de", "Deutsch"]], getLang()))
        + setting(t("textSize"), t("tip_text"), seg("text", [["normal", t("textNormal")], ["large", t("textLarge")]], state.text))
        + setting(t("theme"), t("tip_theme"), modeSwitch)
        + setting(t("look"), t("tip_look"), lookPicker)
        + (touch ? setting(t("rotateTitle"), t("tip_rotate"), seg("rotate", [["tree", t("rotateTree")], ["all", t("rotateAll")]], state.rotate)) : "")
        + setting(t("tips"), t("tip_tips"), seg("tips", [["on", t("tipsOn")], ["off", t("tipsOff")]], state.tips)))}
      ${fold("me-print", "teal", "download", t("printTitle"), t("printWall") + " · " + t("printBook"),
        `<p class="tip">${esc(t("tip_print"))}</p><div class="actions print-actions"><button class="pill-button" data-print="wall">${icon("tree")}<span>${esc(t("printWall"))}</span></button>
           <button class="pill-button" data-print="book">${icon("book")}<span>${esc(t("printBook"))}</span></button></div>`)}
      ${editor ? fold("me-data", "orange", "clock", t("me_dataTitle"), t("completeness") + " · " + t("historyTitle"),
        `<h4>${esc(t("completeness"))}</h4><p class="tip">${esc(t("tip_complete"))}</p>${completenessBars()}
         <h4>${esc(t("historyTitle"))}</h4><p class="tip">${esc(t("tip_history"))}</p>
         <div id="history-body"><button class="pill-button" data-history="load">${icon("clock")}<span>${esc(t("historyShow"))}</span></button></div>`, "history") : ""}
      ${fold("me-app", "green", "lock", t("cat_app"), untilText,
        setting(t("appSection"), t("tip_install"), standalone() ? `<p>${esc(t("installed"))}</p>`
          : state.installPrompt ? `<div class="actions"><button class="pill-button primary" data-install>${icon("download")}<span>${esc(t("install"))}</span></button></div>`
          : `<p class="hint">${esc(t(/iPhone|iPad|iPod/.test(navigator.userAgent) ? "installIos" : "installOther"))}</p>`)
        + setting(t("device"), t("tip_device"), `<p>${esc(untilText)}</p>
          <div class="actions">${until ? `<button class="pill-button" data-device="forget">${esc(t("forgetDevice"))}</button>`
            : getPassword() ? `<button class="pill-button" data-device="remember">${esc(t("rememberNow"))}</button>` : ""}
          <button class="pill-button" data-device="lock">${icon("lock")}<span>${esc(t("lock"))}</span></button></div>`))}
      ${fold("me-help", "purple", "help", t("cat_help"), t("me_helpLine"),
        `<dl class="faq">${["read", "rel", "swipe", "count", "fix", "safe", "install"].map(k => `<details><summary>${esc(t(`faq_${k}_q`))}</summary><p>${esc(t(`faq_${k}_a`))}</p></details>`).join("")}</dl>`
        + `<div class="actions"><button class="pill-button" data-guide-reset>${icon("refresh")}<span>${esc(t("restartGuide"))}</span></button></div>`
        + `<p class="hint only-desktop">${esc(t("keyboardHint"))}</p>`, "help")}
      </div>
    </div>`;
    if (state.scrollHelp) { state.scrollHelp = false; const help = document.getElementById("help"); help?.scrollIntoView({ block: "start" }); help?.querySelector("details")?.setAttribute("open", ""); }
  }

  // ---------- Profile ----------
  function renderProfile() {
    const model = state.model;
    const person = model.get(state.selected);
    if (!person) { profile.innerHTML = ""; return; }
    const d = person.data;
    const years = age(person);
    const meSet = Boolean(state.me && model.get(state.me));
    const rel = meSet && person.id !== state.me ? relationship(model, state.me, person.id) : null;
    const relText = person.id === state.me ? t("you") : rel?.label
      ? rel.label + (rel.side ? " · " + t(rel.side === "father" ? "sideFather" : "sideMother") : "") : "";
    const ageText = years ? (isDeceased(person) ? "† " : "") + t(years.deceased ? "ageDead" : "ageAlive", { n: years.years })
      : isDeceased(person) ? "† " + lifeYears(person) : "";

    // Short card: name · relation · age and one strip of counts.
    const groups4 = familyGroups(model, person.id);
    state.groups = groups4;
    const stats = ["siblings", "children", "grandchildren", "ancestors", "auntsUncles", "cousins", "niecesNephews", "greatGrandchildren"]
      .filter(key => groups4[key].length).slice(0, 4)
      .map(key => `<button class="stat" data-highlight="${key}" aria-pressed="${state.highlight === key}"><b>${groups4[key].length}</b><span>${esc(t("c_" + key))}</span></button>`);

    // Full card: every field has a row; unknown values show a dash.
    const value = v => (v ?? "") !== "" ? esc(v) : `<span class="dash">—</span>`;
    // Editing on this device (local app, unlocked): every stored field can be tapped and changed in place.
    const editable = Boolean(inlineEdit?.available());
    const row = (label, v, empty = false, key = "") => `<div class="row${empty ? " is-empty" : ""}${editable && key ? " is-editable" : ""}"${editable && key ? ` data-edit="${esc(key)}"` : ""}><dt>${esc(label)}</dt><dd>${v}</dd></div>`;
    const field = (label, v, html, key) => row(label, (v ?? "") !== "" ? (html ?? esc(v)) : value(""), (v ?? "") === "", key);
    // Every section is listed in the card's overview, so the long card can be scanned and jumped through.
    const overview = [];
    const sec = (key, title, tone, count, body) => {
      if (body === null) return "";
      overview.push([key, title, tone, count]);
      return `<section class="sec" data-sec="${key}" style="--tone:var(--c-${tone})"><h3>${icon(SEC_ICONS[key])}<span>${esc(title)}</span>${count != null ? `<small>${esc(count)}</small>` : ""}</h3>${body}</section>`;
    };
    // Viewers see only what is known (no rows of dashes, no empty sections); editors see every field to fill in.
    // Only filled fields are listed. Editors get one row of "+ field" buttons for the empty ones (tap to type it in place).
    const addChips = list => list.length ? `<div class="add-fields"><span>${esc(t("addField"))}</span>${list.map(([k, label]) =>
      `<button class="add-field" data-add="${k}" data-label="${label}">${icon("plus")}<span>${label}</span></button>`).join("")}</div>` : "";
    const section = (key, title, tone, rows) => {
      const filled = rows.filter(r => !r.includes("is-empty"));
      const empty = editable ? rows.filter(r => r.includes("is-empty")).map(r => [r.match(/data-edit="([^"]+)"/)?.[1], r.match(/<dt>(.*?)<\/dt>/)?.[1]]).filter(([k]) => k) : [];
      if (!filled.length && !empty.length) return sec(key, title, tone, null, null);
      return sec(key, title, tone, null, (filled.length ? `<dl>${filled.join("")}</dl>` : "") + addChips(empty));
    };
    const member = (id, role, tone) => { const p = model.get(id);
      return `<li><button class="mrow"${tone ? ` style="--tone:var(--c-${tone})"` : ""} data-open="${esc(id)}">${avatarHtml(p, "av av-m")}<span><strong>${esc(fullName(p))}</strong><small>${role ? `<em class="m-role">${esc(role)}</em>` : ""}${role && lifeYears(p) ? " · " : ""}${esc(lifeYears(p))}</small></span>${icon("chevron")}</button></li>`; };
    const soon = upcomingBirthdays(model, new Date(), 366).find(entry => entry.person.id === person.id);
    const parents = model.parentsOrdered(person.id), siblings = model.siblings(person.id);
    const showPath = rel?.path && rel.path.length > 2;
    const roleOf = id => relationship(model, person.id, id)?.label ?? "";
    // Partner rows also say when and where they married: "supruga · vjenčani 12. 6. 1985., Mostar".
    const partnerRole = id => { const u = union(model, person.id, id);
      const wed = u.date || u.place ? [t("weddingShort"), u.date ? formatDate(u.date) : "", u.place].filter(Boolean).join(" ") : "";
      return [roleOf(id), wed].filter(Boolean).join(" · "); };
    // Wider family from the same role map the tree uses: grandparents and grandchildren, aunts, uncles, cousins, nephews, in-laws.
    const roles = cachedRoles(model, person.id);
    const wider = group => [...roles].filter(([, role]) => role.group === group).map(([id]) => id);
    // Same colours as the tree: older generations orange, younger green, same generation red, by marriage purple.
    const groups = [["parents", "orange", parents], ["partners", "purple", person.spouses], ["children", "green", person.children], ["siblings", "red", siblings],
      ["g_grand", "orange", wider("grand")], ["g_aunts", "orange", wider("aunts")], ["kin_cousins", "red", wider("cousins")],
      ["g_nephews", "green", wider("nephews")], ["g_grandkids", "green", wider("grandkids")], ["kin_inlaw", "purple", wider("inlaw")]];
    const familyItems = groups.flatMap(([, , ids]) => ids);
    const gen = model.generation.get(person.id);

    // Life events with dates, built from this person and their close family.
    const born = parseDate(d.birthday);
    const events = [];
    const add = (raw, label, who) => { const date = parseDate(raw); if (date) events.push({ date, raw, label, who }); };
    add(d.birthday, t("tl_birth"));
    for (const id of person.children) add(model.get(id).data.birthday, t("tl_child"), id);
    for (const id of groups4.grandchildren) add(model.get(id).data.birthday, t("tl_grandchild"), id);
    for (const id of parents) add(model.get(id).data["death date"], t("tl_parentDeath"), id);
    for (const id of person.spouses) add(model.get(id).data["death date"], t("tl_partnerDeath"), id);
    add(d["death date"], t("tl_death"));
    const key = x => x.y * 400 + (x.m ?? 0) * 32 + (x.d ?? 0);
    events.sort((a, b) => key(a.date) - key(b.date));
    const timeline = events.length ? `<ol class="tl">${events.map(e => {
      const at = born && e.label !== t("tl_birth") && e.date.y >= born.y ? t("atAge", { n: e.date.y - born.y }) : "";
      return `<li class="${e.who ? "" : "tl-self"}"><time>${esc(formatDate(e.raw))}</time><span>${esc(e.label)}${e.who
        ? ` <button class="plain" data-open="${esc(e.who)}">${esc(model.get(e.who).given || fullName(model.get(e.who)))}</button>` : ""}${at ? ` <small>${esc(at)}</small>` : ""}</span></li>`; }).join("")}</ol>`
      : `<p class="dash-text">${esc(t("tl_none"))}</p>`;

    const quick = [
      d.phone ? `<a class="qa" style="--tone:var(--c-green)" href="tel:${esc(String(d.phone).replace(/[^+\d]/g, ""))}">${icon("phone")}<span>${esc(t("call"))}</span></a>` : "",
      d.email ? `<a class="qa" style="--tone:var(--c-blue)" href="mailto:${esc(d.email)}">${icon("mail")}<span>${esc(t("f_email"))}</span></a>` : "",
      state.view !== "tree" ? `<button class="qa" style="--tone:var(--c-teal)" data-action="tree">${icon("tree")}<span>${esc(t("showInTree"))}</span></button>` : "",
      canSuggest() ? `<button class="qa" style="--tone:var(--c-orange)" data-action="suggest">${icon("flag")}<span>${esc(t("suggest"))}</span></button>` : ""
    ].filter(Boolean);

    let html = `
      <div class="p-peek" style="--gender:var(--${person.gender === "F" ? "female" : person.gender === "M" ? "male" : "c-gray"})">
        <header class="p-head">
          <span class="p-avatar">${avatarHtml(person, "av av-head")}</span>
          <div class="p-name">
            <h2 data-action="expand">${esc(fullName(person))}</h2>
            <p class="p-meta">${relText ? `<span class="rel-text" style="--rk:var(--rel-${person.id === state.me ? "me" : roleKind(rel?.key) || "none"})">${esc(relText)}</span>` : meSet ? "" : `<button class="rel-ask" data-go="me">${esc(t("whoShort"))}</button>`}${ageText ? `<span>${esc(ageText)}</span>` : ""}</p>
            <p class="p-sub">${esc([lifeYears(person), d["birth place"], gen ? t("genN", { n: gen }) : ""].filter(Boolean).join(" · "))}</p>
          </div>
          <button class="p-share" data-action="share" aria-label="${esc(t("share"))}" title="${esc(t("share"))}">${icon("share")}</button>
          <button class="sheet-close" data-action="close" aria-label="${esc(t("close"))}">${icon("close")}</button>
        </header>
        ${stats.length ? `<div class="stats" style="--n:${stats.length}">${stats.join("")}</div>` : ""}
      </div>
      <div class="p-more">
        ${quick.length ? `<div class="qa-row" style="--n:${quick.length}">${quick.join("")}</div>` : ""}
        @@OVERVIEW@@
        ${sec("family", t("family"), "pink", familyItems.length,
          // Grouped by role, in the same colours as the tree: parents orange, partner purple, children green.
          familyItems.length ? (() => {
            // Close family is always listed; the wider family folds under one row so the card stays short.
            // Tapping a group heading marks those people in the tree.
            state.groupIds = Object.fromEntries(groups.map(([key, , ids]) => [key, ids]));
            const list = part => part.filter(([, , ids]) => ids.length).map(([key, tone, ids]) =>
              `<li class="mgroup" style="--tone:var(--c-${tone})"><button class="mg-mark" data-mark-group="${key}" aria-pressed="${state.highlight === "g:" + key}"><span>${esc(t(key))}</span><b>${ids.length}</b></button></li>`
              + ids.map(id => member(id, key === "partners" ? partnerRole(id) : roleOf(id), tone)).join("")).join("");
            const close = groups.slice(0, 4), wide = groups.slice(4).filter(([, , ids]) => ids.length);
            const wideCount = wide.reduce((n, [, , ids]) => n + ids.length, 0);
            return `<ul class="mlist">${list(close)}</ul>` + (wide.length ? `<details class="wider-family"${state.widerOpen ? " open" : ""}><summary><span>${esc(t("widerFamily"))}</span><small>${esc(wide.map(([key]) => t(key)).join(" · "))}</small><b>${wideCount}</b>${icon("chevron")}</summary><ul class="mlist">${list(wide)}</ul></details>` : "");
          })() : `<p class="dash-text">${esc(t("noOne"))}</p>`)}
        ${showPath ? sec("path", t("howRelated"), "teal", null, `<p class="path">${rel.path.map(id =>
          `<button class="plain" data-open="${esc(id)}">${esc(id === state.me ? t("you") : model.get(id).given || fullName(model.get(id)))}</button>`).join(`<span class="arrow">→</span>`)}</p>`) : ""}
        ${section("personal", t("sec_personal"), "blue", [
          field(t("f_first"), person.given, null, "first name"), field(t("f_last"), person.surname, null, "last name"), field(t("f_maiden"), d["maiden name"], null, "maiden name"),
          field(t("f_nick"), d.nickname, null, "nickname"), field(t("f_gender"), person.gender ? t("g_" + person.gender) : "", null, "gender")])}
        ${section("life", t("sec_life"), "green", [
          field(t("f_born"), d.birthday ? formatDate(d.birthday) : "", null, "birthday"), field(t("f_birthPlace"), d["birth place"], null, "birth place"),
          ...(isDeceased(person) ? [] : [field(t("f_nextBday"), soon ? (soon.inDays === 0 ? t("today") : t("inDays", { n: soon.inDays })) + " · " + t("turns", { n: soon.turns }) : "")]),
          field(t("f_residence"), d.residence, null, "residence"),
          field(t("f_died"), d["death date"] ? formatDate(d["death date"]) : "", null, "death date"), field(t("f_deathPlace"), d["death place"], null, "death place"), field(t("f_burial"), d["burial place"], null, "burial place")])}
        ${sec("timeline", t("lifePath"), "orange", events.length, timeline)}
        ${section("work", t("sec_work"), "purple", [field(t("f_occupation"), d.occupation, null, "occupation"), field(t("f_education"), d.education, null, "education")])}
        ${section("contact", t("sec_contact"), "cyan", [
          field(t("f_phone"), d.phone, d.phone ? `<a href="tel:${esc(String(d.phone).replace(/[^+\d]/g, ""))}">${esc(d.phone)}</a>` : "", "phone"),
          field(t("f_email"), d.email, d.email ? `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>` : "", "email"), field(t("f_address"), d.address, null, "address")])}
        ${!d.story ? "" : sec("story", t("story"), "yellow", null, `<div class="${editable ? "is-editable" : ""}"${editable ? ' data-edit="story"' : ""}><p class="story">${esc(d.story)}</p></div>`)}
        ${!d.notes ? "" : sec("notes", t("sec_notes"), "gray", null, `<div class="${editable ? "is-editable" : ""}"${editable ? ' data-edit="notes"' : ""}><p class="story">${esc(d.notes)}</p></div>`)}
        ${editable && (!d.story || !d.notes) ? `<section class="sec sec-adds">${addChips([!d.story && ["story", esc(t("story"))], !d.notes && ["notes", esc(t("sec_notes"))]].filter(Boolean))}</section>` : ""}
        <p class="missing-hint">${esc(t(editable ? "editHint" : "missingHint"))}</p>
      </div>`;
    profile.innerHTML = html.replace("@@OVERVIEW@@", `<nav class="sec-index" aria-label="${esc(t("cardContents"))}"><span class="ci-label">${esc(t("cardContents"))}</span>${overview.map(([key, title, tone, count]) =>
      `<button class="si" data-jump="${key}" style="--tone:var(--c-${tone})">${icon(SEC_ICONS[key])}<span>${esc(title)}</span>${count ? `<b>${esc(count)}</b>` : ""}</button>`).join("")}</nav>`);
    // Edge strips: the person a swipe leads to waits on the side they slide in from
    // (partner on the right, next sibling on the left): their role written vertically in their tree colour.
    // Drag from a strip to swipe, or tap it to go straight there.
    for (const el of sheet.querySelectorAll(".swipe-edge:not(.is-committing)")) el.remove();
    sheet.classList.remove("edge-l", "edge-r");
    for (const [kind, side] of [["partner", "right"], ["sibling", "left"]]) {
      const target = swipeTarget(kind);
      if (!target) continue;
      const p = model.get(target.id);
      const role = relationship(model, person.id, target.id)?.label ?? "";
      sheet.classList.add(side === "left" ? "edge-l" : "edge-r");
      sheet.insertAdjacentHTML("beforeend", `<button class="swipe-edge" data-side="${side}" data-open="${esc(target.id)}"
        style="--edge:var(--${p.gender === "F" ? "female" : p.gender === "M" ? "male" : "c-gray"})" aria-label="${esc([fullName(p), role].filter(Boolean).join(", "))}">
        <span class="se-label"><b>${esc(role || p.given || fullName(p))}</b>${target.position ? `<small>${esc(target.position)}</small>` : ""}</span>
        <span class="se-card">${avatarHtml(p, "av av-se")}<span class="se-text"><b>${esc(fullName(p))}</b><small>${esc([role, target.position].filter(Boolean).join(" · "))}</small><em></em></span></span></button>`);
    }
    profile.scrollTop = 0;
    if (state.sheet !== "full") measurePeek();
  }
  // The peek shows exactly the compact block (head, facts, family row) and no more.
  function measurePeek() {
    if (desktop.matches) return;
    const block = profile.querySelector(".p-peek");
    if (!block) return;
    const height = Math.ceil(sheet.querySelector(".sheet-grab").offsetHeight + block.offsetHeight + 2);
    document.documentElement.style.setProperty("--peek", Math.min(height, Math.round(innerHeight * 0.3)) + "px");
  }

  function setSheet(next, { fromHistory = false } = {}) {
    const was = state.sheet;
    state.sheet = next;
    sheet.dataset.state = next;
    document.body.dataset.sheet = next;
    sheet.style.transform = "";
    if (next === "peek") measurePeek();
    if (desktop.matches || fromHistory) return;
    // The phone's Back button collapses the full card instead of leaving the page.
    if (next === "full" && was !== "full" && !state.historyEntry) {
      try { history.pushState({ familySheet: "full" }, "", location.href); state.historyEntry = true; } catch { /* ignore */ }
    } else if (next !== "full" && state.historyEntry) {
      state.historyEntry = false; state.ignorePop = true;
      try { history.back(); } catch { state.ignorePop = false; }
    }
  }
  window.addEventListener("popstate", () => {
    if (state.ignorePop) {
      state.ignorePop = false;
      if (state.selected) try { history.replaceState(null, "", "#/osoba/" + encodeURIComponent(state.selected)); } catch { /* ignore */ }
      return;
    }
    if (state.historyEntry) { state.historyEntry = false; if (state.sheet === "full") setSheet("peek", { fromHistory: true }); }
  });

  /** Select a person. fromTree: the chart already centered them. */
  function openPerson(id, { fromTree = false, sheetState } = {}) {
    if (!state.model?.get(id)) return;
    const again = fromTree && id === state.selected && state.sheet === "peek";
    state.selected = id;
    state.highlight = null; state.panHidden = false;
    onHighlight?.(null);
    state.recent = [id, ...state.recent.filter(r => r !== id)].slice(0, 8);
    store.set("recent", state.recent);
    renderProfile();
    // Lists keep showing who is open beside them.
    for (const el of document.querySelectorAll(".view-page [data-open]")) { if (el.dataset.open === id) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current"); }
    if ($(".tree-tip")) hideTreeTip();
    if (!fromTree) onShowInTree(id, { quiet: true });
    if (!desktop.matches) setSheet(sheetState ?? (again ? "full" : "peek"));
    else {
      // Reopening the panel next to the tree narrows it: re-frame once the width has changed.
      const wasClosed = document.body.dataset.panel === "closed";
      document.body.dataset.panel = "open";
      if (wasClosed && state.view === "tree") requestAnimationFrame(() => onEnterTree?.());
    }
    try { history.replaceState(null, "", "#/osoba/" + encodeURIComponent(id)); } catch { /* ignore */ }
  }

  async function share() {
    const url = location.href.split("#")[0] + "#/osoba/" + encodeURIComponent(state.selected);
    try {
      if (navigator.share) return await navigator.share({ title: fullName(state.model.get(state.selected)), url });
      await navigator.clipboard.writeText(url); toast(t("linkCopied"));
    } catch { /* cancelled */ }
  }
  let toastTimer;
  /** All family days as a yearly-repeating calendar file for the phone's own calendar app. */
  function downloadCalendar() {
    const pad = n => String(n).padStart(2, "0");
    const escIcs = v => String(v).replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Family tree//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:" + escIcs(t("calendarTitle"))];
    for (const ev of calendarEvents(state.model)) {
      const name = fullName(ev.person);
      const title = ev.type === "birthday" ? t("ics_birthday", { n: name }) : ev.type === "nameday" ? t("ics_nameday", { n: name })
        : ev.type === "wedding" ? t("ics_wedding", { n: name, p: fullName(ev.partner) }) : t("ics_memorial", { n: name });
      // Start in the first year known (or 2000), repeat yearly; all-day event.
      const year = ev.y && ev.y > 1600 ? ev.y : 2000;
      const day = `${year}${pad(ev.m)}${pad(ev.d)}`;
      const next = new Date(Date.UTC(year, ev.m - 1, ev.d + 1));
      lines.push("BEGIN:VEVENT", `UID:${ev.type}-${ev.person.id}${ev.partner ? "-" + ev.partner.id : ""}@family-tree`, "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + day, `DTEND;VALUE=DATE:${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`,
        "RRULE:FREQ=YEARLY", "SUMMARY:" + escIcs(title), "TRANSP:TRANSPARENT",
        ...(ev.type === "memorial" ? [] : ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + escIcs(title), "TRIGGER:-PT15H", "END:VALARM"]),
        "END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    const url = URL.createObjectURL(new Blob([lines.join("\r\n") + "\r\n"], { type: "text/calendar" }));
    const link = document.createElement("a");
    link.href = url; link.download = "obiteljski-kalendar.ics"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(t("icsDone"));
  }

  /** Change history: each save with what changed; "Vrati" loads the tree as it was before that save, as unsaved changes. */
  const FIELD_LABELS = { "first name": "f_first", "last name": "f_last", birthday: "f_birthday", avatar: "f_photoUrl", gender: "f_gender",
    nickname: "f_nick", "maiden name": "f_maiden", "birth place": "f_birthPlace", "death date": "f_deathDate", "death place": "f_deathPlace",
    "burial place": "f_burial", residence: "f_residence", occupation: "f_occupation", education: "f_education", phone: "f_phone", email: "f_email",
    address: "f_address", story: "story", notes: "sec_notes", parents: "parents", children: "children", spouses: "partners" };
  const fieldLabel = key => key.startsWith("union status") ? t("unionStatus") : key.startsWith("union date") ? t("unionDate")
    : key.startsWith("union place") ? t("unionPlace") : FIELD_LABELS[key] ? t(FIELD_LABELS[key]) : key;
  const short = v => (v.length > 40 ? v.slice(0, 40) + "…" : v) || "—";
  async function runHistory(button) {
    const body = $("#history-body");
    if (!body) return;
    if (button.dataset.history === "restore") {
      if (!confirm(t("historyConfirm"))) return;
      try { await inlineEdit.restore(button.dataset.op); toast(t("historyRestored")); }
      catch { toast(t("historyFailed")); }
      return;
    }
    body.innerHTML = `<p class="hint">${esc(t("historyLoading"))}</p>`;
    let entries;
    try { entries = await inlineEdit.history(); } catch { body.innerHTML = `<p class="hint">${esc(t("historyFailed"))}</p>`; return; }
    if (!entries.length) { body.innerHTML = `<p class="hint">${esc(t("historyEmpty"))}</p>`; return; }
    const when = iso => new Date(iso).toLocaleString(getLang(), { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
    body.innerHTML = `<ol class="history">${entries.map(entry => `<li>
      <div class="h-head"><b>${esc(when(entry.savedAt))}</b><span>${esc(t("historyCount", { n: entry.changeCount }))}</span></div>
      <ul>${entry.changes.slice(0, 6).map(c => `<li><strong>${esc(c.name)}</strong>: ${c.kind === "added" ? esc(t("historyAdded")) : c.kind === "removed" ? esc(t("historyRemoved"))
        : c.kind === "rel" ? esc(fieldLabel(c.field) + " · " + t("historyRelChanged")) : `${esc(fieldLabel(c.field))} <s>${esc(short(c.before))}</s> → ${esc(short(c.after))}`}</li>`).join("")}
        ${entry.changeCount > 6 ? `<li class="more">+${entry.changeCount - 6}</li>` : ""}</ul>
      <button class="text-action" data-history="restore" data-op="${esc(entry.operationId)}">${icon("refresh")}<span>${esc(t("historyRestore"))}</span></button>
    </li>`).join("")}</ol>`;
  }

  /** Turn one field of the long card into an input; Enter or leaving the field keeps it, Escape cancels. */
  function openFieldEditor(host) {
    if (host.querySelector(".inline-edit")) return;
    const key = host.dataset.edit, person = state.model.get(state.selected);
    if (!person) return;
    const current = String(person.data[key] ?? "");
    const long = key === "story" || key === "notes";
    const target = host.matches(".row") ? host.querySelector("dd") : host;
    const control = key === "gender"
      ? `<select class="inline-input">${["M", "F"].map(g => `<option value="${g}"${current === g ? " selected" : ""}>${esc(t("g_" + g))}</option>`).join("")}</select>`
      : long ? `<textarea class="inline-input" rows="5">${esc(current)}</textarea>`
      : `<input class="inline-input" value="${esc(current)}"${["birthday", "death date"].includes(key) ? ` placeholder="${esc(t("datePlaceholder"))}"` : ""}${key === "phone" ? ' type="tel"' : key === "email" ? ' type="email"' : ""} enterkeyhint="done">`;
    target.innerHTML = `<div class="inline-edit">${control}<button type="button" class="inline-ok" aria-label="${esc(t("formSave"))}">✓</button></div>`;
    const input = target.querySelector(".inline-input");
    let done = false;
    const finish = keep => {
      if (done) return; done = true;
      const changed = keep && inlineEdit.apply(person.id, key, input.value);
      if (changed) toast(t("editedToast"));
      else renderProfile();
    };
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") { event.preventDefault(); finish(false); }
      if (event.key === "Enter" && !long) { event.preventDefault(); finish(true); }
    });
    input.addEventListener("blur", () => setTimeout(() => finish(true), 120));
    if (key === "gender") input.addEventListener("change", () => finish(true));
    target.querySelector(".inline-ok").addEventListener("pointerdown", event => { event.preventDefault(); finish(true); });
    input.focus();
    if (input.setSelectionRange && !long && input.type !== "email") input.setSelectionRange(input.value.length, input.value.length);
  }

  function toast(message) {
    const el = $("#viewer-toast");
    el.textContent = message; el.classList.add("is-shown");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-shown"), 2600);
  }

  // ---------- Events ----------
  function openFromEvent(event) {
    const go = event.target.closest("[data-go]");
    if (go) { setView(go.dataset.go); return true; }
    const open = event.target.closest("[data-open]");
    if (!open) return false;
    const inSheet = sheet.contains(open);
    // Phone: a person opens in the tree with the card below. Desktop: the page stays and the card opens beside it.
    if (!inSheet && state.view !== "tree" && !desktop.matches) setView("tree");
    openPerson(open.dataset.open, { sheetState: inSheet && state.sheet === "full" ? "full" : undefined });
    return true;
  }
  // Long card editing: tap a field to change it (only on the local app, unlocked).
  profile.addEventListener("click", event => {
    const add = inlineEdit?.available() && event.target.closest("[data-add]");
    if (add) {
      // Turn the "+ field" button into a field being typed, right where it belongs.
      const key = add.dataset.add, bar = add.closest(".add-fields"), long = key === "story" || key === "notes";
      const row = document.createElement("div");
      row.className = long ? "is-editable" : "row is-editable";
      row.dataset.edit = key;
      if (long) bar.before(row);
      else {
        let list = bar.parentElement.querySelector("dl");
        if (!list) { list = document.createElement("dl"); bar.before(list); }
        row.innerHTML = "<dt></dt><dd></dd>";
        row.querySelector("dt").textContent = add.dataset.label;
        list.append(row);
      }
      add.remove();
      if (!bar.querySelector(".add-field")) bar.remove();
      openFieldEditor(row);
      return;
    }
    const host = inlineEdit?.available() && !event.target.closest("a, button, .inline-edit") && event.target.closest("[data-edit]");
    if (host) openFieldEditor(host);
  });
  app.addEventListener("click", event => {
    if (openFromEvent(event)) return;
    const nav = event.target.closest("[data-nav]");
    if (nav) { if (nav.dataset.nav !== state.view && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(5); return setView(nav.dataset.nav); }
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "close") {
      setSheet("closed"); onHighlight?.(null);
      if (desktop.matches && state.view === "tree") { document.body.dataset.panel = "closed"; requestAnimationFrame(() => onEnterTree?.()); }
      else delete document.body.dataset.panel;
    }
    const markGroup = event.target.closest("[data-mark-group]");
    if (markGroup) {
      const key = markGroup.dataset.markGroup, ids = state.groupIds?.[key] ?? [];
      state.highlight = state.highlight === "g:" + key ? null : "g:" + key;
      for (const el of profile.querySelectorAll("[data-mark-group]")) el.setAttribute("aria-pressed", String("g:" + el.dataset.markGroup === state.highlight));
      onHighlight?.(state.highlight ? ids : null, state.selected);
      toast(state.highlight ? t("markedInTree", { n: ids.length, w: t(key) }) : t("markCleared"));
      return;
    }
    const stat = event.target.closest("[data-highlight]");
    if (stat) {
      const key = stat.dataset.highlight;
      state.highlight = state.highlight === key ? null : key;
      for (const el of profile.querySelectorAll("[data-highlight]")) el.setAttribute("aria-pressed", String(el.dataset.highlight === state.highlight));
      onHighlight?.(state.highlight ? state.groups[key] : null, state.selected);
      toast(state.highlight ? t("markedInTree", { n: state.groups[key].length, w: t("c_" + key) }) : t("markCleared"));
    }
    if (action === "expand") setSheet(state.sheet === "full" ? "peek" : "full");
    if (action === "share") share();
    if (action === "suggest") onSuggest();
    if (action === "tree") { setView("tree"); onShowInTree(state.selected); if (!desktop.matches) setSheet("peek"); }
    const peopleGroup = event.target.closest("[data-people-group]");
    if (peopleGroup) { if (peopleGroup.dataset.peopleGroup) { state.group = peopleGroup.dataset.peopleGroup; store.set("peopleGroup", state.group); } setView("people"); peopleScroller.scrollTop = 0; return; }
    if (event.target.closest("[data-meet-next]")) { state.meetOffset++; renderHome(); return; }
    if (event.target.closest("[data-me-pick]")) { openMePicker(); return; }
    const searchChip = event.target.closest("[data-search]");
    if (searchChip) { setView("search"); const input = $("#viewer-search"); input.value = searchChip.dataset.search; renderSearch(); return; }
    if (event.target.closest("[data-guide-hide]")) { markGuide("hidden"); renderHome(); return; }
    if (event.target.closest("[data-guide-reset]")) { state.guide = {}; store.set("guide", {}); store.set("treeTipSeen", false); state.tips = "on"; store.set("tips", "on"); applyDisplay(); setView("home"); return; }
    if (event.target.closest("[data-tree-tip]")) { hideTreeTip(); return; }
    if (event.target.closest('[data-fab="help"]')) { if ($(".tree-tip")) hideTreeTip(); else showTreeTip(true); return; }
    if (event.target.closest("[data-help]")) { state.scrollHelp = true; if (state.view === "me") void renderMe(); else setView("me"); return; }
    const jump = event.target.closest("[data-jump]");
    if (jump) { const target = sheet.contains(jump) ? profile.querySelector(`[data-sec="${jump.dataset.jump}"]`) : document.getElementById(jump.dataset.jump);
      target?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
    const group = event.target.closest("[data-group]");
    if (group) { state.group = group.dataset.group; store.set("peopleGroup", state.group); renderPeople(); peopleScroller.scrollTop = 0; return; }
    const ppTree = event.target.closest("[data-pp-tree]");
    if (ppTree) { showGroupInTree(Number(ppTree.dataset.ppTree)); return; }
    if (event.target.closest("[data-pp-clear]")) { clearPeopleFilter(); return; }
    const set = event.target.closest("[data-set]");
    if (set) {
      const { set: name, value } = set.dataset;
      if (name === "lang") { setLang(value); refreshLanguage(); void renderMe(); }
      else {
        const change = () => { state[name] = value; store.set(name, value); applyDisplay(); return renderMe(); };
        // A new look cross-fades in (where the browser can) instead of snapping.
        const changed = state[name] !== value;
        const fade = (name === "theme" || name === "look") && changed && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (fade) document.startViewTransition(change); else void change();
        // Each style says hello in its own voice, by name when we know who is watching.
        if (name === "look" && changed) {
          const me = state.me && state.model?.get(state.me), line = t("lookHi_" + value);
          toast(me ? `${me.given}, ${line}` : line[0].toUpperCase() + line.slice(1));
        }
      }
    }
    if (event.target.closest("[data-install]") && state.installPrompt) {
      const prompt = state.installPrompt; state.installPrompt = null;
      void prompt.prompt().then(() => prompt.userChoice).finally(() => void renderMe());
    }
    if (event.target.closest("[data-ics]")) { downloadCalendar(); return; }
    const printKind = event.target.closest("[data-print]")?.dataset.print;
    if (printKind) { printFamily(state.model, printKind); return; }
    const historyAction = event.target.closest("[data-history]");
    if (historyAction) { void runHistory(historyAction); return; }
    const switchMe = event.target.closest("[data-switch-me]")?.dataset.switchMe;
    if (switchMe) { setMe(switchMe); toast(t("nowWatching", { n: state.model.get(switchMe)?.given ?? "" })); return; }
    const device = event.target.closest("[data-device]")?.dataset.device;
    if (device === "forget") void forgetDevice().then(() => { toast(t("forgot")); void renderMe(); });
    if (device === "remember" && getPassword()) void rememberPassword(getPassword()).then(() => { toast(t("rememberedToast")); void renderMe(); });
    if (device === "lock") onLock();
  });
  app.addEventListener("change", event => {
    if (!event.target.matches("[data-me-select]")) return;
    setMe(event.target.value);
  });
  $("#viewer-search").addEventListener("input", renderSearch);
  // The ✕ in the search field: clears the text and keeps the field ready for typing.
  $("#search-clear").addEventListener("click", () => { const field = $("#viewer-search"); field.value = ""; renderSearch(); field.focus(); });
  // Hide the keyboard and caret once the person is done typing: Enter, scrolling or tapping a result.
  const dropTyping = () => { const field = $("#viewer-search"); if (document.activeElement === field) field.blur(); };
  $("#viewer-search").addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); dropTyping(); } });
  $("#viewer-search-results").addEventListener("touchmove", dropTyping, { passive: true });
  $("#viewer-search-results").addEventListener("click", dropTyping);
  // Remember which home sections are open, so the page looks the same next time.
  const rememberFold = event => {
    const key = event.target.dataset?.fold;
    if (!key) return;
    const field = key.startsWith("me-") ? "meOpen" : wideHome() ? "homeOpenWide" : "homeOpen";
    state[field] = event.target.open ? [...new Set([...state[field], key])] : state[field].filter(k => k !== key);
    store.set(field, state[field]);
  };
  $("#view-home").addEventListener("toggle", rememberFold, true);
  profile.addEventListener("toggle", event => { if (event.target.matches?.(".wider-family")) state.widerOpen = event.target.open; }, true);
  $("#view-me").addEventListener("toggle", rememberFold, true);
  // Crossing between phone and desktop layout redraws the home page with that layout's open sections.
  WIDE_HOME.addEventListener?.("change", () => { if (state.view === "home" && state.model) renderHome(); });

  // Gestures on the short card: drag up/down to open/close, swipe sideways
  // to step through siblings. Taps on buttons keep working as clicks.
  // Gestures on the short card. Up/down opens and closes it. Sideways shows a
  // live preview of where the swipe leads; it only happens if you let go past
  // the threshold, so dragging back cancels. Left = partner, right = next sibling.
  const SWIPE_ARM = 80;
  let drag = null, suppressUntil = 0;
  const preview = document.createElement("div");
  preview.className = "swipe-preview";
  preview.setAttribute("aria-hidden", "true");
  sheet.append(preview);
  // In "tree turns with the phone" mode the sheet is drawn rotated; convert finger movement into sheet directions.
  function sheetDelta(dX, dY) {
    const rot = document.documentElement.dataset.rot;
    if (rot === "90") return { dx: -dY, dy: dX };
    if (rot === "270") return { dx: dY, dy: -dX };
    return { dx: dX, dy: dY };
  }
  const currentOffset = () => { try { return new DOMMatrix(getComputedStyle(sheet).transform).m42; } catch { return 0; } };
  // One fixed order for a family's children (the parents' child lists, already
  // sorted by birth), so every sibling sees the same ring and swiping walks it.
  function siblingRing(id) {
    const ring = [];
    for (const parentId of state.model.parentsOrdered(id)) for (const childId of state.model.get(parentId).children) if (!ring.includes(childId)) ring.push(childId);
    return ring.length ? ring : [id];
  }
  function swipeTarget(kind) {
    const person = state.model?.get(state.selected);
    if (!person) return null;
    const ring = kind === "partner" ? [person.id, ...person.spouses] : siblingRing(person.id);
    if (ring.length < 2) return null;
    const index = ring.indexOf(person.id), next = ring[(index + 1) % ring.length];
    return { id: next, kind, position: kind === "sibling" ? `${(index + 1) % ring.length + 1}/${ring.length}` : "" };
  }
  function showPreview(dx) {
    const kind = dx < 0 ? "partner" : "sibling";
    const target = swipeTarget(kind);
    const armed = Boolean(target) && Math.abs(dx) > SWIPE_ARM;
    preview.dataset.side = dx < 0 ? "right" : "left";
    preview.classList.toggle("is-armed", armed);
    preview.style.opacity = String(Math.min(1, Math.abs(dx) / SWIPE_ARM));
    if (!target) {
      preview.innerHTML = `<span class="sp-none">${esc(t(kind === "partner" ? "noPartnerSwipe" : "noSiblingSwipe"))}</span>`;
    } else {
      preview.style.opacity = "0";
      const edge = sheet.querySelector(`.swipe-edge[data-side="${dx < 0 ? "right" : "left"}"]:not(.is-committing)`);
      if (edge) {
        edge.classList.toggle("is-armed", armed);
        const em = edge.querySelector(".se-text em"), text = t(armed ? "swipeRelease" : "swipeFurther");
        if (em.textContent !== text) em.textContent = text;
      }
    }
    if (armed && !drag.armed && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8);
    drag.armed = armed;
    drag.target = armed ? target : null;
  }
  // The strip on the pulled side follows the finger and opens into a preview card;
  // the current card slides back and fades. Without a target the card only rubber-bands.
  function pullEdges(dx) {
    const side = dx < 0 ? "right" : "left";
    const peek = profile.querySelector(".p-peek");
    let active = null;
    for (const edge of sheet.querySelectorAll(".swipe-edge:not(.is-committing)")) {
      const on = edge.dataset.side === side;
      edge.classList.toggle("is-other", !on);
      if (on) active = edge; else { edge.style.width = ""; edge.style.removeProperty("--p"); edge.classList.remove("is-armed"); }
    }
    const progress = Math.min(1.25, Math.abs(dx) / SWIPE_ARM);
    if (active) {
      active.style.width = `${Math.round(30 + Math.min(Math.abs(dx) * 1.6, sheet.clientWidth * 0.82))}px`;
      active.style.setProperty("--p", progress.toFixed(3));
    }
    if (peek) {
      const p = Math.min(1, progress);
      peek.style.transition = "none";
      peek.style.transform = active ? `translateX(${(dx * 0.35).toFixed(1)}px) scale(${(1 - p * 0.035).toFixed(4)})` : `translateX(${(Math.sign(dx) * Math.min(40, Math.abs(dx) * 0.2)).toFixed(1)}px)`;
      peek.style.opacity = active ? String(1 - p * 0.6) : "1";
    }
  }
  function releaseEdges() {
    for (const edge of sheet.querySelectorAll(".swipe-edge:not(.is-committing)")) {
      edge.style.width = ""; edge.style.removeProperty("--p"); edge.classList.remove("is-armed", "is-other");
    }
  }
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Commit: the coloured strip sweeps over the whole card, the new person renders
  // underneath, then the colour lifts away while the new card glides in from that side.
  function commitSwipe(edge) {
    const id = edge.dataset.open, side = edge.dataset.side;
    if (!id || state.committing) return;
    if (calm()) { openPerson(id, { sheetState: state.sheet }); return; }
    state.committing = true;
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(10);
    edge.classList.remove("is-other");
    edge.classList.add("is-armed", "is-committing");
    edge.style.setProperty("--p", "1.25");
    profile.style.transition = "transform .26s cubic-bezier(.4, 0, .2, 1), opacity .2s ease";
    profile.style.transform = `translateX(${side === "right" ? -36 : 36}px)`;
    profile.style.opacity = "0";
    setTimeout(() => {
      openPerson(id, { sheetState: state.sheet });
      profile.style.transition = profile.style.transform = profile.style.opacity = "";
      sheet.dataset.from = side;
      sheet.classList.remove("just-swiped");
      void sheet.offsetWidth; // restart the entrance animations
      sheet.classList.add("just-swiped");
      requestAnimationFrame(() => edge.classList.add("is-leaving"));
      setTimeout(() => { edge.remove(); state.committing = false; }, 520);
      setTimeout(() => sheet.classList.remove("just-swiped"), 760);
    }, 250);
  }
  sheet.addEventListener("click", event => {
    const edge = event.target.closest(".swipe-edge");
    if (!edge) return;
    event.stopPropagation();
    commitSwipe(edge);
  });
  function hidePreview() { preview.style.opacity = "0"; preview.classList.remove("is-armed"); }

  sheet.addEventListener("pointerdown", event => {
    if (desktop.matches || state.sheet === "closed" || !event.target.closest(".sheet-grab, .p-peek, .swipe-edge")) return;
    drag = { x: event.clientX, y: event.clientY, base: currentOffset(), t: performance.now(), axis: null,
      onGrab: Boolean(event.target.closest(".sheet-grab")), id: event.pointerId, armed: false, target: null };
  });
  window.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { dx, dy } = sheetDelta(event.clientX - drag.x, event.clientY - drag.y);
    if (!drag.axis && Math.hypot(dx, dy) > 8) {
      drag.axis = Math.abs(dx) > Math.abs(dy) * 1.2 && (state.sheet === "peek" || sideMode()) ? "x" : "y";
      // The side panel only swipes sideways; vertical moves are normal scrolling.
      if (drag.axis === "y" && sideMode()) { drag = null; return; }
      if (drag.axis === "y") sheet.classList.add("is-dragging");
    }
    if (drag.axis === "y") sheet.style.transform = `translateY(${Math.max(0, drag.base + dy)}px)`;
    if (drag.axis === "x") {
      sheet.classList.add("is-swiping");
      pullEdges(dx);
      showPreview(dx);
    }
  });
  function endDrag(event, cancelled = false) {
    if (!drag || event.pointerId !== drag.id) return;
    const { axis, onGrab, target } = drag;
    const { dx, dy } = sheetDelta(event.clientX - drag.x, event.clientY - drag.y);
    const velocity = dy / Math.max(1, performance.now() - drag.t);
    drag = null;
    sheet.classList.remove("is-dragging", "is-swiping");
    const peek = profile.querySelector(".p-peek");
    const edge = target && !cancelled && axis === "x" ? sheet.querySelector(`.swipe-edge[data-side="${dx < 0 ? "right" : "left"}"]:not(.is-committing)`) : null;
    if (peek && !edge) { peek.style.transition = ""; peek.style.transform = ""; peek.style.opacity = ""; }
    if (!edge) releaseEdges();
    hidePreview();
    if (cancelled) return setSheet(state.sheet);
    if (!axis) { if (onGrab) setSheet(state.sheet === "full" ? "peek" : "full"); return; }
    suppressUntil = performance.now() + 400;
    if (axis === "y") {
      if (dy < -50 || velocity < -0.5) setSheet("full");
      else if (dy > 50 || velocity > 0.5) { if (state.sheet === "full") setSheet("peek"); else { setSheet("closed"); onHighlight?.(null); } }
      else setSheet(state.sheet);
      return;
    }
    if (edge) commitSwipe(edge);
    else if (target) openPerson(target.id, { sheetState: state.sheet });
  }
  // Full card: when its content is scrolled to the top, pulling down moves the
  // whole card. It needs a firm pull or a flick, and springs back otherwise.
  // Touch events (not pointer events) so normal scrolling keeps working.
  let pull = null;
  profile.addEventListener("touchstart", event => {
    if (desktop.matches || sideMode() || state.sheet !== "full" || event.touches.length !== 1) return;
    if (event.target.closest(".p-peek")) return; // the header already drags via pointer events
    const touch = event.touches[0];
    pull = { x: touch.clientX, y: touch.clientY, t: performance.now(), atTop: profile.scrollTop <= 0, mode: null, dy: 0 };
  }, { passive: true });
  profile.addEventListener("touchmove", event => {
    if (!pull) return;
    const touch = event.touches[0];
    const { dx, dy } = sheetDelta(touch.clientX - pull.x, touch.clientY - pull.y);
    if (!pull.mode && Math.hypot(dx, dy) > 6) pull.mode = pull.atTop && dy > 0 && dy > Math.abs(dx) ? "sheet" : "scroll";
    if (pull.mode !== "sheet") return;
    event.preventDefault();
    pull.dy = dy;
    // Resistance: the card follows the finger a little slower than the finger moves.
    sheet.classList.add("is-dragging");
    sheet.style.transform = `translateY(${Math.max(0, dy * 0.8)}px)`;
  }, { passive: false });
  function endPull() {
    if (!pull) return;
    const { mode, dy, t } = pull;
    pull = null;
    if (mode !== "sheet") return;
    sheet.classList.remove("is-dragging");
    const velocity = dy / Math.max(1, performance.now() - t);
    suppressUntil = performance.now() + 400;
    if (dy > 140 || (dy > 50 && velocity > 0.7)) setSheet("peek"); else setSheet("full");
  }
  profile.addEventListener("touchend", endPull);
  profile.addEventListener("touchcancel", () => { if (pull?.mode === "sheet") { sheet.classList.remove("is-dragging"); setSheet("full"); } pull = null; });
  window.addEventListener("pointerup", event => endDrag(event));
  window.addEventListener("pointercancel", event => endDrag(event, true));
  sheet.addEventListener("click", event => {
    if (performance.now() < suppressUntil) { event.stopPropagation(); event.preventDefault(); }
  }, true);
  document.addEventListener("keydown", event => {
    if (app.classList.contains("is-hidden")) return;
    if (document.querySelector("dialog[open]")) return;
    const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (event.key === "Escape") {
      if (typing) return document.activeElement.blur();
      if (!desktop.matches && state.sheet !== "closed") return setSheet(state.sheet === "full" ? "peek" : "closed");
      if (state.view !== "tree") return setView("tree");
    }
    if (event.key === "/" && !typing && state.view !== "tree") { event.preventDefault(); if (state.view === "people") $("#pp-filter").focus(); else setView("search"); }
    // Walk the family with the keyboard while the tree is open.
    if (!typing && state.view === "tree" && state.selected && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const person = state.model.get(state.selected);
      const ring = siblingRing(person.id), index = ring.indexOf(person.id);
      const next = { ArrowUp: state.model.parentsOrdered(person.id)[0], ArrowDown: person.children[0],
        ArrowRight: ring.length > 1 ? ring[(index + 1) % ring.length] : null, ArrowLeft: ring.length > 1 ? ring[(index - 1 + ring.length) % ring.length] : null,
        p: person.spouses[0], P: person.spouses[0] }[event.key];
      if (next) { event.preventDefault(); openPerson(next, { sheetState: state.sheet === "full" ? "full" : undefined }); }
    }
  });
  desktop.addEventListener("change", () => setSheet(desktop.matches ? "full" : "closed"));

  function refreshLanguage() {
    translateDom();
    onLanguageChange?.();
    if (!state.model) return;
    renderProfile();
    if (state.view === "home") renderHome();
    if (state.view === "search") renderSearch();
    if (state.view === "people") renderPeople();
  }

  return {
    /** Called after unlock and after every save with the current nodes. */
    setNodes(nodes) {
      state.model = createFamilyModel(nodes);
      if (state.me && !state.model.get(state.me)) state.me = null;
      if (!state.model.get(state.selected)) state.selected = state.me ?? state.model.all[0]?.id ?? null;
      renderProfile();
      if (state.view === "home") renderHome();
      if (state.view === "people") renderPeople();
    },
    show() {
      app.classList.remove("is-hidden");
      applyRotation();
      setSheet(desktop.matches ? "full" : "closed");
      const match = location.hash.match(/^#\/osoba\/(.+)$/);
      const linked = match && decodeURIComponent(match[1]);
      if (linked && state.model.get(linked)) { setView("tree"); openPerson(linked); }
      else if (location.hash === "#/trazi") setView("search");
      else if (location.hash === "#/stablo") setView("tree");
      else setView("home");
    },
    hide() { app.classList.add("is-hidden"); delete document.documentElement.dataset.rot; state.model = null; profile.innerHTML = ""; setSheet("closed"); },
    openPerson, setView, refreshLanguage, toast,
    /** The tree is being panned or zoomed by hand: get the short card out of the way. */
    hideForPan() { if (!desktop.matches && !sideMode() && state.sheet === "peek") { state.panHidden = true; setSheet("closed"); } },
    /** A tap on empty tree space brings the card back. */
    restoreAfterPan() { if (!state.panHidden || !state.selected) return false; state.panHidden = false; setSheet("peek"); return true; },
    get view() { return state.view; },
    get me() { return state.me; },
    /** Parents, partners and children of a person with their role word, for the tree cards. */
    /** Everyone within four steps of `id` with a named role (brother, tetka, stričević, svekrva...), cached per person and language. */
    rolesFor(id) { return cachedRoles(state.model, id); },
    /** Name, avatar and relation to "me" for the tree's focus chip and finder. */
    describe(id) {
      const person = state.model?.get(id);
      if (!person) return null;
      const rel = state.me && id !== state.me && state.model.get(state.me) ? relationship(state.model, state.me, id) : null;
      return { id, name: fullName(person), given: person.given, gender: person.gender, avatar: avatarHtml(person, "av tb-av"), years: lifeYears(person), isMe: id === state.me,
        rel: id === state.me ? t("you") : rel ? rel.label + (rel.side ? " · " + t(rel.side === "father" ? "sideFather" : "sideMother") : "") : "" };
    },
    find(query) { return state.model ? searchPeople(state.model, query).slice(0, 8).map(person => person.id) : []; },
    get recent() { return state.recent ?? []; },
    /** Full chain from "me" to the selected person, for the tree's lines. */
    get path() {
      if (!state.me || !state.selected || state.me === state.selected || !state.model?.get(state.me)) return [];
      return relationship(state.model, state.me, state.selected)?.path ?? [];
    },
    /** People between "me" and the selected person (both ends excluded), for the tree. */
    get pathIds() {
      if (!state.me || !state.selected || state.me === state.selected || !state.model?.get(state.me)) return [];
      return (relationship(state.model, state.me, state.selected)?.path ?? []).slice(1, -1);
    }
  };
}
