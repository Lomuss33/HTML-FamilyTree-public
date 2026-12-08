import { createVisualSuggestionEditor } from "./suggestions/visual-editor.js";
import { buildTextSuggestionRequest, submitSuggestionRequest, getSuggestionsApiUrl } from "./suggestions/submission-api.js";
import { createAdminReviewWorkspace } from "./admin/review-workspace.js";
import { createLocalApiClient, LocalApiError, hashPayloadText } from "./editor/local-api.js";
import { activeCardForm, hasCardDraft, applyCardDraft } from "./editor/card-draft.js";
import { cloneNodes, sameNodes, normalizeEditorExport, DETAIL_FIELDS } from "./viewer/editor-state.js";
import { createCanonicalCardHtml, escapeHtml } from "./viewer/card-format.js";
import { t, setLang, getLang, translateDom } from "./viewer/i18n.js";
import { createViewerShell, icon } from "./viewer/shell.js";
import { UNION_STATUSES } from "./viewer/family-model.js";
import { planView, normalizeView, isGhost, DEFAULT_VIEW, PRESETS, matchPreset, countPlan, primaryCopies } from "./viewer/tree-view.js";
import { rememberPassword, recallPassword, forgetDevice } from "./viewer/device-memory.js";

const PAYLOAD_URL = "./data/family.enc.json";
const element = id => document.getElementById(id);
const lockScreen = element("lock-screen");
const treeShell = element("tree-shell");
const unlockForm = element("unlock-form");
const passwordInput = element("password");
const unlockButton = element("unlock-button");
const statusMessage = element("status-message");
const clearSessionButton = element("clear-session");
const chartRoot = element("family-chart");
const treeStatus = element("tree-status");
const editButton = element("edit-button");
const discardButton = element("discard-button");
const saveButton = element("save-button");
const exportDraftButton = element("export-draft-button");
const suggestButton = element("suggest-button");
const guestSuggestButton = element("guest-suggest-button");
const suggestionDialog = element("suggestion-dialog");
const suggestionForm = element("suggestion-form");
const suggestionCancelButton = element("suggestion-cancel");
const suggestionCloseButton = element("suggestion-close");
const suggestionSubmitButton = element("suggestion-submit");
const suggestionStatus = element("suggestion-status");
const suggestionSimpleTab = element("suggestion-simple-tab");
const suggestionVisualTab = element("suggestion-visual-tab");
const suggestionSimplePanel = element("suggestion-simple-panel");
const suggestionVisualPanel = element("suggestion-visual-panel");
const visualSuggestionRoot = element("visual-suggestion-root");
const adminReviewButton = element("admin-review-button");
const adminPendingCount = element("admin-pending-count");
const adminDialog = element("admin-dialog");
// Loopback, or this machine reached over the owner's tailnet (npm run dev -- --tailnet).
// GitHub Pages never matches, so the published site stays view-only.
const isLocalRuntime = ["http:", "https:"].includes(location.protocol)
  && (["localhost", "127.0.0.1"].includes(location.hostname) || location.hostname.endsWith(".ts.net")
    || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/.test(location.hostname));
const rememberCheckbox = element("remember-device");
const MANUAL_LOCK_KEY = "family-manual-lock";
const TREE_VIEW_KEY = "family-tree-view";
const localApi = createLocalApiClient();
const suggestionsConfigured = Boolean(getSuggestionsApiUrl());

const visualSuggestionEditor = createVisualSuggestionEditor({
  root: visualSuggestionRoot, getFamilyChart: () => window.f3, onRequestClose: closeSuggestionDialog
});

// Long-card edits, one step each: { id, field, before, after }. Undo walks back; Save or Discard clears it.
const editHistory = [];
const state = {
  currentNodes: [], savedNodes: [], currentPassword: null,
  isEditing: false, isSaving: false, localSaveAvailable: false, localSaveChecked: false,
  localSnapshot: null, needsPreparation: false, pendingSave: null, generation: 0,
  editor: null, openEditorOnRender: false, chart: null,
  // What the tree shows: side (both/father/mother), generations up and down, side branches, or everyone.
  view: (() => { try { return normalizeView(JSON.parse(localStorage.getItem(TREE_VIEW_KEY) ?? "null")); } catch { return normalizeView(null); } })(),
  plan: null,
  // Role tabs on the cards: relative to the selected person, or to "me".
  roleView: (() => { try { return localStorage.getItem("family-role-view") === "me" ? "me" : "selected"; } catch { return "selected"; } })()
};
const viewer = createViewerShell({
  inlineEdit: { available: inlineEditAvailable, apply: (id, field, value) => applyFieldEdit(id, field, value),
    history: async () => (await localApi.history(state.currentPassword)).entries ?? [],
    restore: restoreVersionBefore },
  // "Me" changed (Tko gleda?): redraw the tree so "Ti" and the role tabs follow.
  onMeChange: () => { if (state.chart && !state.isEditing) state.chart.updateTree({ tree_position: "inherit", transition_time: 0 }); },
  onHighlight: highlightInTree,
  onShowInTree: focusPersonInTree,
  // The chart measures its box when drawn; re-fit once it is actually visible.
  onEnterTree: () => {
    if (!state.chart || state.isEditing) return;
    state.chart.updateTree({ tree_position: "inherit", transition_time: 0 });
    fitFamily(state.mainId, { reservePeek: document.body.dataset.sheet === "peek", instant: true });
  },
  onLanguageChange: () => { syncLanguagePills(); syncToolbar(); if (state.chart) syncTreeBand(); },
  onSuggest: () => openSuggestionDialog(),
  canSuggest: () => suggestionsConfigured,
  onLock: () => clearSession(),
  getPassword: () => state.lastPassword ?? null
});
const adminReviewWorkspace = createAdminReviewWorkspace({
  root: adminDialog, openButton: adminReviewButton, countBadge: adminPendingCount,
  getCanonicalNodes: () => cloneNodes(state.savedNodes),
  isCanonicalDirty: () => hasUnsavedChanges() || state.needsPreparation || state.isSaving || Boolean(state.pendingSave),
  getFamilyChart: () => window.f3
});

let encryptedPayloadPromise;
let discoveryPromise;
let suggestionDialogReturnFocusTarget = null;

window.addEventListener("DOMContentLoaded", () => {
  // Remove plaintext left by the previous edition. New sessions exist only in memory.
  try { sessionStorage.removeItem("family-tree-session-v1"); } catch { /* Storage can be disabled. */ }
  translateDom();
  syncLanguagePills();
  // boot.js kept the page hidden until it was in the right language: show it now.
  delete document.documentElement.dataset.booting;
  document.getElementById("lock-langs").addEventListener("click", event => {
    const button = event.target.closest("[data-lang]");
    if (!button) return;
    setLang(button.dataset.lang); translateDom(); syncLanguagePills(); viewer.refreshLanguage(); syncToolbar();
  });
  setupViewControls();
  setupFocusBar();
  // Card sizes differ between the phone and desktop layouts: redraw when the layout switches.
  for (const query of ["(max-width: 899px), (max-height: 559px)", "(max-width: 599px), (max-height: 559px)"]) window.matchMedia(query).addEventListener("change", () => {
    if (state.chart && !state.isEditing && !state.isSaving) { renderTree(); requestAnimationFrame(() => fitFamily(state.mainId, { instant: true, reservePeek: (document.body.dataset.sheet ?? "closed") !== "closed" })); }
  });
  // Map-style tree controls.
  document.getElementById("tree-fabs").addEventListener("click", event => {
    const fab = event.target.closest("[data-fab]")?.dataset.fab;
    if (!fab || !state.chart || state.isEditing) return;
    const listener = state.chart.svg.__zoomObj ? state.chart.svg : state.chart.svg.parentNode;
    if (fab === "fit") {
      // Whole tree on screen, above the short card; our own framing (the chart's measures the wrong box).
      const all = state.chart.store.getTree().data.map(d => d.data.id).filter(id => !isGhost(id));
      fitIds(all, state.mainId, { minZoom: 0.05, reservePeek: (document.body.dataset.sheet ?? "closed") !== "closed" });
    }
    if ((fab === "in" || fab === "out") && listener?.__zoomObj) {
      listener.__zoomObj.scaleBy(window.d3.select(listener).transition().duration(250), fab === "in" ? 1.3 : 1 / 1.3);
    }
    if (fab === "me") { if (viewer.me) viewer.openPerson(viewer.me); else viewer.toast(t("pickMeFirst")); }
  });
  // Offline support (not under automated browsers, whose request routing a worker would bypass).
  if ("serviceWorker" in navigator && window.isSecureContext && !navigator.webdriver) {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* offline mode is optional */ });
  }
  window.addEventListener("offline", () => viewer.toast(t("offline")));
  window.addEventListener("online", () => viewer.toast(t("online")));
  unlockForm.addEventListener("submit", handleUnlock);
  clearSessionButton.addEventListener("click", clearSession);
  editButton.addEventListener("click", enterEditMode);
  document.getElementById("edit-bar").addEventListener("click", event => {
    const action = event.target.closest("[data-edit-bar]")?.dataset.editBar;
    if (action === "undo") undoLastEdit();
    if (action === "save") void saveChanges();
    if (action === "discard") discardChanges();
  });
  discardButton.addEventListener("click", discardChanges);
  saveButton.addEventListener("click", saveChanges);
  exportDraftButton.addEventListener("click", exportDraft);
  for (const type of ["input", "change"]) chartRoot.addEventListener(type, event => {
    if (!event.target.closest("form.f3-form")) return;
    adminReviewWorkspace.onCanonicalDirtyChanged();
    syncToolbar(hasCardDraft(chartRoot) ? "Card changes are pending. Submit the card or Save the tree to keep them." : "");
  });
  chartRoot.addEventListener("click", guardCardNavigation, true);
  new MutationObserver(() => { for (const form of chartRoot.querySelectorAll("form.f3-form:not([data-localized])")) localizeEditorForm(form); })
    .observe(chartRoot, { childList: true, subtree: true });
  // After panning hid the short card, a tap on empty tree space brings it back.
  chartRoot.addEventListener("click", event => { if (!state.isEditing && !event.target.closest(".card_cont")) viewer.restoreAfterPan(); });
  suggestButton.addEventListener("click", openSuggestionDialog);
  guestSuggestButton.addEventListener("click", openSuggestionDialog);
  suggestionForm.addEventListener("submit", submitSuggestion);
  suggestionCancelButton.addEventListener("click", closeSuggestionDialog);
  suggestionCloseButton.addEventListener("click", closeSuggestionDialog);
  suggestionSimpleTab.addEventListener("click", () => setSuggestionMode("simple"));
  suggestionVisualTab.addEventListener("click", () => setSuggestionMode("visual"));
  suggestionSimpleTab.parentElement.addEventListener("keydown", handleSuggestionTabKeys);
  suggestionDialog.addEventListener("close", finalizeSuggestionDialogClose);
  suggestionDialog.addEventListener("cancel", event => {
    if (suggestionSubmitButton.disabled || !visualSuggestionEditor.requestDiscard()) event.preventDefault();
  });
  guestSuggestButton.classList.toggle("is-hidden", !suggestionsConfigured);
  document.querySelector(".unlock-divider").classList.toggle("is-hidden", !suggestionsConfigured);
  window.addEventListener("beforeunload", event => {
    if (hasUnsavedChanges() || state.isSaving || state.pendingSave) {
      event.preventDefault(); event.returnValue = "";
    }
  });
  // Optional sign-in must never delay binding the family unlock controls.
  void adminReviewWorkspace.initialize();
  discoveryPromise = detectLocalSaveSupport();
  syncToolbar();
  void autoUnlock();
});

function syncLanguagePills() {
  for (const button of document.querySelectorAll("#lock-langs [data-lang]")) button.setAttribute("aria-pressed", String(button.dataset.lang === getLang()));
  document.title = t("appTitle");
}

// A remembered device opens straight away, except right after a manual Lock in this tab.
async function autoUnlock() {
  try { await tryAutoUnlock(); } finally { delete document.documentElement.dataset.boot; }
}
async function tryAutoUnlock() {
  let manual = false;
  try { manual = sessionStorage.getItem(MANUAL_LOCK_KEY) === "1"; } catch { /* optional */ }
  if (manual) return;
  const remembered = await recallPassword();
  if (!remembered || state.currentNodes.length) return;
  const ok = await unlockWith(remembered.password, { remember: false, silentFailure: true });
  if (!ok) await forgetDevice();
}

async function loadPayload() {
  const response = await fetch(PAYLOAD_URL, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("The encrypted tree could not be loaded.");
  const text = await response.text();
  if (text.length > 3 * 1024 * 1024) throw new Error("The encrypted tree is too large.");
  const payload = JSON.parse(text);
  if (payload.version !== 1 || payload.kdf !== "PBKDF2" || payload.hash !== "SHA-256"
    || !Number.isInteger(payload.iterations) || payload.iterations < 100000 || payload.iterations > 2000000
    || typeof payload.salt !== "string" || typeof payload.iv !== "string" || typeof payload.ciphertext !== "string"
    || fromBase64(payload.salt).length !== 16 || fromBase64(payload.iv).length !== 12) {
    throw new Error("The encrypted tree format is invalid.");
  }
  return { payload, payloadDigest: await hashPayloadText(text) };
}

async function detectLocalSaveSupport() {
  try {
    if (isLocalRuntime) {
      await localApi.discover();
      state.localSaveAvailable = true;
    }
  } catch { state.localSaveAvailable = false; }
  finally { state.localSaveChecked = true; syncToolbar(); }
}

async function handleUnlock(event) {
  event.preventDefault();
  const password = passwordInput.value;
  if (!password || unlockButton.disabled) return;
  try { sessionStorage.removeItem(MANUAL_LOCK_KEY); } catch { /* optional */ }
  await unlockWith(password, { remember: rememberCheckbox.checked });
}

async function unlockWith(password, { remember = false, silentFailure = false } = {}) {
  const generation = ++state.generation;
  unlockButton.disabled = true;
  setStatus(t("unlocking"));
  try {
    await discoveryPromise;
    // Refresh the served edition after a maintenance command, before loading it.
    if (state.localSaveAvailable) await localApi.discover();
    const loaded = await getEncryptedPayload();
    let nodes = await decryptNodes(loaded.payload, password);
    let snapshot = null;
    if (state.localSaveAvailable) {
      snapshot = await localApi.open(password, loaded.payloadDigest);
      nodes = snapshot.nodes;
    }
    if (generation !== state.generation) return false;
    state.currentPassword = isLocalRuntime && snapshot ? password : null;
    state.lastPassword = password;
    state.localSnapshot = snapshot;
    state.needsPreparation = snapshot?.needsPreparation === true;
    state.currentNodes = normalizeEditorExport(nodes);
    state.savedNodes = cloneNodes(state.currentNodes);
    state.isEditing = false;
    passwordInput.value = "";
    if (remember) void rememberPassword(password).catch(() => {});
    showTree();
    viewer.setNodes(state.currentNodes);
    viewer.show();
    renderTree();
    setStatus("");
    syncToolbar();
    return true;
  } catch (error) {
    if (generation !== state.generation) return false;
    encryptedPayloadPromise = null;
    const guidance = {
      STALE_SNAPSHOT: "The tree changed. Reload this page and unlock again.",
      SOURCE_DIVERGED: "The local source needs review. Run the preparation command before editing.",
      RECOVERY_REQUIRED: "Local recovery is required before editing.",
      WRITER_BUSY: "Another local operation is running. Try unlocking again after it finishes.",
      INVALID_TOKEN: "The local server restarted. Reload this page and unlock again."
    };
    setStatus(silentFailure ? "" : guidance[error.code] ?? t("unlockFailed"), !silentFailure);
    return false;
  } finally {
    if (generation === state.generation) unlockButton.disabled = false;
  }
}

async function decryptNodes(payload, password) {
  const passwordKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({
    name: "PBKDF2", salt: fromBase64(payload.salt), iterations: payload.iterations, hash: payload.hash
  }, passwordKey, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(payload.iv) }, key, fromBase64(payload.ciphertext));
  const nodes = JSON.parse(new TextDecoder().decode(decrypted));
  if (!Array.isArray(nodes) || !nodes.length) throw new Error("The decrypted tree is invalid.");
  return nodes;
}

function renderTree() {
  chartRoot.replaceChildren();
  state.editor = null;
  // The chart mutates its input while navigating: it gets a planned copy, never the saved snapshot.
  const plan = state.plan = makePlan();
  const chart = window.f3.createChart("#family-chart", plan.data)
    .setTransitionTime(300)
    .setShowSiblingsOfMain(plan.siblings).setSingleParentEmptyCard(false).setOrientationVertical()
    .setCardXSpacing(compactCards() ? 180 : 238).setCardYSpacing(compactCards() ? 118 : 150)
    .setAncestryDepth(plan.ancestry).setProgenyDepth(plan.progeny);
  const card = chart.setCardHtml().setStyle("rect").setMiniTree(true)
    .setCardDim(compactCards() ? { width: 160, height: 70 } : { width: 212, height: 84 })
    .setCardInnerHtmlCreator(datum => isGhost(datum.data.id) ? "" : createCanonicalCardHtml(datum, { meId: viewer.me, meLabel: t("you"), pathIds: new Set(viewer.pathIds),
      roles: roleSource(), noGenderLabel: t("genderMissing") }))
    .setOnHoverPathToMain();
  if (state.isEditing && !state.isSaving && !state.pendingSave && state.localSaveAvailable) {
    const editor = chart.editTree().fixed(true)
      .setFields(editorFields())
      .setCardClickOpen(card).setEditFirst(true)
      .setOnFormCreation(({ cont, form_creator }) => addUnionFields(cont, form_creator))
      .setOnChange(() => {
        state.currentNodes = normalizeEditorExport(editor.exportData());
        adminReviewWorkspace.onCanonicalDirtyChanged();
        viewer.setNodes(state.currentNodes);
        syncToolbar(t("status_draft"));
      }).setEdit();
    state.editor = editor;
  } else {
    // Viewing: a tap centers the person and opens their profile card.
    card.setOnCardClick((event, datum) => {
      if (isGhost(datum.data.id)) return;
      state.mainId = datum.data.id;
      viewer.openPerson(datum.data.id, { fromTree: true });
      applyPlan();
      fitFamily(datum.data.id, { reservePeek: true });
    });
  }
  chart.updateMainId(plan.mainId);
  // Cards are rebuilt on every redraw: put the marks and the coloured family lines back each time.
  chart.setAfterUpdate(() => { markGhosts(); markSelected(); markRelations(); syncTreeBand(); buildGenerationRail(); if (state.highlightIds) markCards(state.highlightIds, state.highlightFocus); });
  state.chart = chart;
  chart.updateTree({ initial: true });
  const zoomListener = chart.svg.__zoomObj ? chart.svg : chart.svg.parentNode;
  zoomListener?.__zoomObj?.on("zoom.autohide", event => { if (event.sourceEvent) viewer.hideForPan(); });
  zoomListener?.__zoomObj?.on("zoom.genrail", () => placeGenerationRail());
  markCards(state.highlightIds, state.highlightFocus);
  if (state.editor && state.openEditorOnRender) {
    state.openEditorOnRender = false; state.editor.openFormWithId();
  }
}

/** Core fields first, then every optional profile field, all labelled in the current language. */
function editorFields() {
  const core = [["first name", "f_first"], ["last name", "f_last"], ["birthday", "f_birthday"], ["avatar", "f_photoUrl"]];
  return [...core, ...DETAIL_FIELDS].map(([id, key, type = "text"]) => ({ id, type, label: t(key) }));
}

/** Per partner: status, wedding date and place. Names ending in "__ref__<partner id>" are mirrored to the partner on save. */
function addUnionFields(cont, formCreator) {
  if (!formCreator || "new_rel" in formCreator) return;
  const form = cont.querySelector("form");
  const data = state.chart?.store?.getData?.() ?? [];
  const person = data.find(d => d.id === formCreator.datum_id);
  if (!form || !person?.rels?.spouses?.length) return;
  const fields = person.rels.spouses.map(spouseId => {
    const spouse = data.find(d => d.id === spouseId);
    if (!spouse) return "";
    const value = field => escapeHtml(person.data[field + "__ref__" + spouseId] ?? spouse.data[field + "__ref__" + person.id] ?? "");
    const status = person.data["union status__ref__" + spouseId] ?? spouse.data["union status__ref__" + person.id] ?? "";
    const name = escapeHtml([spouse.data["first name"], spouse.data["last name"]].filter(Boolean).join(" "));
    return `<fieldset class="union-fields"><legend>${escapeHtml(t("unionWith"))} ${name}</legend>
      <label class="f3-form-field"><span>${escapeHtml(t("unionStatus"))}</span><select name="union status__ref__${escapeHtml(spouseId)}">
        ${["", ...UNION_STATUSES].map(s => `<option value="${s}"${s === status ? " selected" : ""}>${escapeHtml(t(s ? "union_" + s : "union_unknown"))}</option>`).join("")}</select></label>
      <label class="f3-form-field"><span>${escapeHtml(t("unionDate"))}</span><input name="union date__ref__${escapeHtml(spouseId)}" value="${value("union date")}" placeholder="${escapeHtml(t("datePlaceholder"))}"></label>
      <label class="f3-form-field"><span>${escapeHtml(t("unionPlace"))}</span><input name="union place__ref__${escapeHtml(spouseId)}" value="${value("union place")}"></label>
    </fieldset>`;
  }).join("");
  const buttons = form.querySelector(".f3-form-buttons") ?? form.querySelector('button[type="submit"]')?.parentElement;
  const holder = document.createElement("div");
  holder.innerHTML = fields;
  if (buttons && buttons !== form) buttons.before(...holder.children); else form.append(...holder.children);
}

/** family-chart's form has fixed English words; translate them and fold optional fields away. */
function localizeEditorForm(form) {
  if (form.dataset.localized) return;
  form.dataset.localized = "1";
  const words = { Cancel: "cancel", Submit: "formSave", Delete: "formDelete", "Remove Relation": "formRemoveRel",
    "Cancel Remove Relation": "formRemoveRelCancel", Male: "g_Male", Female: "g_Female" };
  for (const node of form.querySelectorAll("button, label")) {
    for (const child of node.childNodes) {
      const key = child.nodeType === Node.TEXT_NODE && words[child.textContent.trim()];
      if (key) child.textContent = " " + t(key) + " ";
    }
  }
  form.querySelector(".f3-add-relative-btn")?.setAttribute("title", t("formAddRelative"));
  form.querySelector(".f3-edit-btn")?.setAttribute("title", t("formToggleEdit"));
  for (const input of form.querySelectorAll('input[name="birthday"], input[name="death date"]')) input.placeholder = t("datePlaceholder");
  for (const input of form.querySelectorAll('input[name="phone"]')) { input.type = "tel"; input.autocomplete = "off"; }
  for (const input of form.querySelectorAll('input[name="email"]')) { input.type = "email"; input.autocomplete = "off"; }
  const detailInputs = DETAIL_FIELDS.map(([id]) => form.querySelector(`[name="${CSS.escape(id)}"]`)?.closest(".f3-form-field")).filter(Boolean);
  if (detailInputs.length) {
    const filled = detailInputs.filter(field => field.querySelector("input, textarea")?.value.trim()).length;
    const more = document.createElement("details");
    more.className = "form-more";
    more.open = filled > 0;
    more.innerHTML = `<summary>${escapeHtml(t("formMore"))} <span>${filled}/${detailInputs.length}</span></summary>`;
    detailInputs[0].before(more);
    more.append(...detailInputs);
  }
}

/** Move the chart's main person (from search, profile or links). Editing keeps its own focus. */
function focusPersonInTree(id) {
  if (!state.chart || state.isEditing || !state.currentNodes.some(node => node.id === id)) return;
  state.mainId = id;
  applyPlan();
  fitFamily(id, { reservePeek: true });
}

const isPhone = () => window.matchMedia("(max-width: 899px), (max-height: 559px)").matches;
/** Small tree cards only where space is tight; tablets get the large ones. */
const compactCards = () => window.matchMedia("(max-width: 599px), (max-height: 559px)").matches;
/** Short landscape: the card is a right-hand panel (see shell.js). */
const sidePanel = () => window.matchMedia("(max-height: 559px) and (min-width: 600px) and (orientation: landscape)").matches && !document.documentElement.dataset.rot;

/** The person plus parents, partners, children and siblings. */
/** The person with their parents, partners and children: what a tap frames (siblings are not needed). */
function familyIdsOf(id, tree) {
  const main = primaryNode(id) ?? tree.data.find(d => d.data.id === id) ?? tree.data[0];
  const rels = main.data.rels ?? {};
  return { main, ids: new Set([main.data.id, ...(rels.parents ?? []), ...(rels.spouses ?? []), ...(rels.children ?? [])]) };
}

/** Zoom so the person and their close family fit above the phone's short card. */
function fitFamily(id, options = {}) {
  const tree = state.chart?.store?.getTree?.();
  if (!tree?.data?.length) return;
  const { main, ids } = familyIdsOf(id, tree);
  // Smart floor, in on-screen name size: up to 4 people names stay at least 11px; each doubling of the
  // family allows 0.8px smaller, never below 9px. If the family is still too wide at that size,
  // the person stays centred and the farthest relatives sit just off-screen.
  const namePx = parseFloat(getComputedStyle(chartRoot.querySelector(".personal-tree-card strong") ?? chartRoot).fontSize) || 13;
  const targetPx = Math.min(11, Math.max(9, 11 - 0.8 * Math.log2(Math.max(1, ids.size / 4))));
  fitIds(ids, main.data.id, { minZoom: targetPx / namePx, keepZoom: true, ...options });
}

/**
 * Pan and zoom so every listed person is visible in the part of the tree not
 * covered by the phone's short card. Big groups zoom out, small ones stay
 * readable; if they cannot all fit, the focused person stays centered.
 */
function fitIds(ids, focusId, { reservePeek = false, instant = false, minZoom = 0.32, keepZoom = false } = {}) {
  const chart = state.chart;
  const tree = chart?.store?.getTree?.();
  if (!tree?.data?.length || !chart.svg) return;
  const wanted = new Set(ids);
  // One copy per person: a second copy far away (married into another shown family) must not stretch the frame.
  const primary = primaryMap();
  const shown = tree.data.filter(d => wanted.has(d.data.id) && primary.get(d.data.id) === d && Number.isFinite(d.x) && Number.isFinite(d.y));
  const focus = primary.get(focusId) ?? shown[0] ?? tree.data[0];
  if (!shown.length) shown.push(focus);
  const phone = isPhone();
  const cardW = compactCards() ? 160 : 212, cardH = compactCards() ? 70 : 84;
  const xs = shown.map(d => d.x), ys = shown.map(d => d.y);
  const box = { x0: Math.min(...xs) - cardW / 2, x1: Math.max(...xs) + cardW / 2, y0: Math.min(...ys) - cardH / 2, y1: Math.max(...ys) + cardH / 2 };
  const rect = chart.svg.getBoundingClientRect();
  const side = reservePeek && sidePanel() ? document.querySelector("#profile-sheet")?.getBoundingClientRect().width ?? 0 : 0;
  const peek = side ? 0 : reservePeek && phone ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--peek")) || 0 : 0;
  const pad = phone ? 14 : 40;
  // Turned phone: the short card covers the right (90°) or left (270°) edge of the tree instead of the bottom.
  const rot = document.documentElement.dataset.rot;
  // The generation strip takes the left edge (its real width; 0 when hidden).
  const railEl = document.getElementById("gen-rail");
  const rail = railEl?.childElementCount ? railEl.offsetWidth : 0;
  const width = Math.max(120, rect.width - (rot ? peek : 0) - side - rail - pad * 2), height = Math.max(120, rect.height - (rot ? 0 : peek) - pad * 2);
  const centerX = rot === "270" ? peek + pad + width / 2 : rot === "90" || side ? rail + pad + width / 2 : rail / 2 + rect.width / 2;
  const centerY = pad + height / 2;
  const listener = chart.svg.__zoomObj ? chart.svg : chart.svg.parentNode;
  const fitK = Math.min(width / (box.x1 - box.x0), height / (box.y1 - box.y0));
  let k = Math.min(fitK, phone ? 1 : 1.1);
  // keepZoom: never zoom out unless someone would be off-screen, and then only as far as needed;
  // a zoom that is already closer and still shows everyone is left as it is.
  const current = listener?.__zoom?.k;
  if (keepZoom && current && current <= fitK) k = Math.max(current, k);
  k = Math.max(k, Math.min(minZoom, phone ? 1 : 1.1));
  // Too big to fit: aim at the middle of the family, but only so far that the person stays fully on screen.
  const toward = (mid, at, span, card) => { const reach = Math.max(0, (span / k - card) / 2 - 6); return Math.min(at + reach, Math.max(at - reach, mid)); };
  const cx = k * (box.x1 - box.x0) <= width ? (box.x0 + box.x1) / 2 : toward((box.x0 + box.x1) / 2, focus.x, width, cardW * 1.1);
  const cy = k * (box.y1 - box.y0) <= height ? (box.y0 + box.y1) / 2 : toward((box.y0 + box.y1) / 2, focus.y, height, cardH * 1.1);
  const t = { k, x: centerX / k - cx, y: centerY / k - cy };
  if (!listener?.__zoomObj || !window.d3) return;
  window.d3.select(listener).interrupt().transition().duration(instant ? 0 : 450).delay(instant ? 0 : 60)
    .call(listener.__zoomObj.transform, window.d3.zoomIdentity.scale(t.k).translate(t.x, t.y));
}

/** The person the view is about: the selected one, else "me", else the first person. */
function viewFocus() {
  const has = id => id && state.currentNodes.some(node => node.id === id);
  return has(state.mainId) ? state.mainId : has(viewer.me) ? viewer.me : state.currentNodes[0]?.id;
}
function makePlan() {
  // "Everyone" is a map: its layout follows "me" (or the first person), never the tapped person, so it does not reshuffle.
  const anchorId = state.view.all ? (viewer.me ?? state.currentNodes[0]?.id) : null;
  return planView(state.currentNodes, viewFocus(), state.view, { editing: state.isEditing, anchorId });
}
/** Re-plan after the focus or the view changed, and let the chart animate to it. */
function applyPlan({ instant = false } = {}) {
  const chart = state.chart;
  if (!chart || state.isEditing) return;
  const plan = state.plan = makePlan();
  chart.setAncestryDepth(plan.ancestry).setProgenyDepth(plan.progeny).setShowSiblingsOfMain(plan.siblings);
  chart.updateData(plan.data);
  chart.updateMainId(plan.mainId);
  chart.updateTree({ tree_position: "inherit", ...(instant ? { transition_time: 0 } : {}) });
}
/** Which drawn copy stands for each person (see primaryCopies), from the chart's current layout. */
function primaryMap() {
  const data = state.chart?.store?.getTree?.()?.data ?? [];
  if (state.primaryCache?.data !== data) state.primaryCache = { data, map: primaryCopies(data, state.plan?.secondary) };
  return state.primaryCache.map;
}
const primaryNode = id => primaryMap().get(id);
/** Ghost helpers of the forest views stay invisible; a person drawn twice (married into two drawn families) gets a quiet outline on the extra copy. */
function markGhosts() {
  const primary = primaryMap();
  const live = new Set(state.chart?.store?.getTree?.()?.data ?? []);
  for (const cont of chartRoot.querySelectorAll("div.card_cont")) {
    const d = cont.__data__, id = d?.data?.id;
    const dup = !isGhost(id) && live.has(d) && primary.get(id) !== d;
    cont.classList.toggle("is-ghost", isGhost(id));
    cont.classList.toggle("is-dup", dup);
    if (dup) cont.title = t("dupHint"); else if (cont.title) cont.removeAttribute("title");
  }
}

/** The chart's own "main" is the layout root in the wider views: the selected person keeps the selected look. */
function markSelected() {
  // Focus: everyone with a role to the selected person stays vivid; the rest of the tree steps back.
  const roles = state.mainId ? viewer.rolesFor(state.mainId) : null;
  const focus = Boolean(roles && !state.highlightIds && !state.isEditing);
  for (const card of chartRoot.querySelectorAll(".card_cont > .card")) {
    const id = card.parentNode.__data__?.data?.id;
    card.classList.toggle("card-main", id === state.mainId && primaryNode(id) === card.parentNode.__data__);
    card.classList.toggle("is-faded", focus && id !== state.mainId && id !== viewer.me && !roles.has(id));
  }
}

function roleSource() {
  if (state.roleView === "me" && viewer.me) return viewer.rolesFor(viewer.me);
  return state.mainId ? viewer.rolesFor(state.mainId) : null;
}

/** Generation strip: one block per row of the tree at its left edge, the row's name counted from the selected
 *  person ("Djedovi i bake", "Roditelji", "Ivan", "Djeca"...) and the birth years in that row. Older rows orange,
 *  younger green, the selected person's row ink. A faint band in the same colour runs behind each row across the
 *  tree. Labels never get cut: each block shows the longest version that fits its height at the current zoom.
 *  Tapping a block frames that whole generation. Built after each redraw, moved on every zoom or pan. */
let railRows = [], railStep = 150;
function buildGenerationRail() {
  const rail = document.getElementById("gen-rail"), bands = document.getElementById("gen-bands");
  const tree = state.chart?.store?.getTree?.();
  const clear = () => { rail?.replaceChildren(); bands?.replaceChildren(); railRows = []; };
  if (!rail || !bands || !tree?.data?.length || state.isEditing) { clear(); return; }
  // Counted from the selected person; before anyone is chosen, from "me"; only then from the chart's own root.
  const focusId = viewFocus();
  const main = tree.data.find(d => d.data.id === focusId) ?? tree.data.find(d => d.data.main);
  const rows = new Map();
  for (const d of tree.data) {
    if (isGhost(d.data?.id)) continue;
    const y = Math.round(d.y);
    if (!rows.has(y)) rows.set(y, new Map());
    if (d.data?.id) rows.get(y).set(d.data.id, d.data);
  }
  const ys = [...rows.keys()].sort((a, b) => a - b);
  railStep = ys.length > 1 ? Math.min(...ys.slice(1).map((y, i) => y - ys[i])) : (compactCards() ? 118 : 150);
  const isMe = main?.data?.id && main.data.id === viewer.me;
  const given = String(main?.data?.data?.["first name"] ?? "").trim();
  const SHORT = { gen_up1: "gen_s_up1", gen_up2: "gen_s_up2", gen_up3: "gen_s_up3", gen_down1: "gen_s_down1", gen_down2: "gen_s_down2", gen_down3: "gen_s_down3" };
  railRows = ys.map(y => {
    const offset = Math.round(((main?.y ?? y) - y) / railStep);  // +1 = one generation older
    const tone = offset > 0 ? "up" : offset < 0 ? "down" : "same";
    const key = offset >= 3 ? "gen_up3" : offset <= -3 ? "gen_down3" : offset ? "gen_" + (offset > 0 ? "up" : "down") + Math.abs(offset) : "";
    const full = offset === 0 ? (isMe ? t("you") : given || t("gen_same0")) : t(key);
    const short = offset === 0 ? full : t(SHORT[key]);
    const people = [...rows.get(y).values()];
    const years = people.map(p => Number(String(p.data?.birthday ?? "").match(/\b(1[5-9]\d\d|20\d\d)\b/)?.[1])).filter(Boolean);
    const lo = Math.min(...years), hi = Math.max(...years);
    const range = years.length ? (lo === hi ? String(lo) : `${lo}–${hi}`) : "";
    const seg = document.createElement("button");
    seg.type = "button";
    seg.className = "gen-seg is-" + tone;
    const step = String(Math.max(-4, Math.min(4, offset)));
    seg.dataset.gen = step;
    seg.innerHTML = '<span class="gs-full"></span><span class="gs-short"></span><span class="gs-years"></span>';
    seg.querySelector(".gs-full").textContent = full;
    seg.querySelector(".gs-short").textContent = short;
    seg.querySelector(".gs-years").textContent = range;
    seg.setAttribute("aria-label", [full, range, t("peopleCount", { n: people.length })].filter(Boolean).join(", "));
    seg.title = seg.getAttribute("aria-label");
    const band = document.createElement("div");
    band.className = "gen-band is-" + tone;
    band.dataset.gen = step;
    return { y, seg, band, step, ids: people.map(p => p.id), label: full, len: null };
  });
  rail.replaceChildren(...railRows.map(r => r.seg));
  bands.replaceChildren(...railRows.map(r => r.band));
  // Measure each text once (vertical text: its height is its length); placing then only compares numbers.
  rail.dataset.measure = "";
  for (const row of railRows) {
    const [f, sh, yr] = row.seg.children;
    row.len = { full: f.offsetHeight, short: sh.offsetHeight, years: yr.textContent ? yr.offsetHeight : 0 };
  }
  delete rail.dataset.measure;
  railRows.forEach((row, i) => {
    row.seg.addEventListener("click", () => focusGeneration(row));
    row.seg.addEventListener("pointerenter", () => row.band.classList.add("is-hot"));
    row.seg.addEventListener("pointerleave", () => row.band.classList.remove("is-hot"));
    row.seg.style.setProperty("--i", i);
  });
  placeGenerationRail();
}
function placeGenerationRail() {
  if (!railRows.length || !state.chart?.svg) return;
  const listener = state.chart.svg.__zoomObj ? state.chart.svg : state.chart.svg.parentNode;
  const z = listener?.__zoom;
  if (!z) return;
  const pitch = railStep * z.k;
  const gap = Math.min(4, pitch * .06);
  // Per row, the longest version that fits: name and years, name, short name, or just the colour. A version may
  // shrink a little (to 85%, or 70% as a last resort); then every row uses the same size so the strip reads evenly.
  const room = pitch - gap - 14;
  let scale = 1;
  for (const row of railRows) {
    const top = z.applyY(row.y) - pitch / 2;
    for (const el of [row.seg, row.band]) { el.style.top = Math.round(top + (el === row.seg ? gap / 2 : 0)) + "px"; el.style.height = Math.round(pitch - (el === row.seg ? gap : 0)) + "px"; }
    const { full, short, years } = row.len;
    const options = [["full-years", years ? full + years + 10 : Infinity], ["full", full], ["short", short]];
    const pick = options.find(([, need]) => need * .85 <= room) ?? options.find(([, need]) => need * .7 <= room);
    row.seg.dataset.level = pick ? pick[0] : "none";
    if (pick) scale = Math.min(scale, room / pick[1]);
  }
  railRows[0].seg.parentElement.style.setProperty("--gs-scale", scale.toFixed(3));
}
/** Tap a generation on the strip: frame everyone in that row and let their cards pulse once. */
function focusGeneration(row) {
  if (!row.ids.length) return;
  fitIds(row.ids, row.ids.includes(state.mainId) ? state.mainId : row.ids[0], { reservePeek: document.body.dataset.sheet === "peek" });
  viewer.toast(`${row.label}: ${t("peopleCount", { n: row.ids.length })}`);
  const wanted = new Set(row.ids);
  for (const cont of chartRoot.querySelectorAll("div.card_cont")) {
    const card = cont.querySelector(".card");
    if (!card || !wanted.has(cont.__data__?.data?.id)) continue;
    card.dataset.gen = row.step;
    card.classList.remove("gen-pulse"); void card.offsetWidth; card.classList.add("gen-pulse");
  }
}

/** The band under the focus: what the tree shows and whose roles name the cards. */
function syncTreeBand() {
  const viewGroup = document.getElementById("role-view");
  if (!viewGroup) return;
  const node = state.currentNodes.find(n => n.id === state.mainId);
  viewGroup.hidden = !(viewer.me && state.mainId && viewer.me !== state.mainId);
  for (const b of viewGroup.querySelectorAll("[data-role-view]")) b.setAttribute("aria-pressed", String(b.dataset.roleView === state.roleView));
  const name = String(node?.data?.["first name"] ?? "").trim();
  viewGroup.querySelector('[data-role-view="selected"]').textContent = name || t("roleSelected");
  syncViewControls();
  syncFocusChip();
}

/* ---------- What the tree shows: one-tap views, and the detailed controls behind "Customize" ---------- */
function setView(patch, { refit = true } = {}) {
  state.view = normalizeView({ ...state.view, all: false, ...patch });
  try { localStorage.setItem(TREE_VIEW_KEY, JSON.stringify(state.view)); } catch { /* optional */ }
  if (!state.chart || state.isEditing) { syncViewControls(); return; }
  applyPlan();
  if (!refit) return;
  const reservePeek = (document.body.dataset.sheet ?? "closed") !== "closed";
  const ids = state.chart.store.getTree().data.map(d => d.data.id).filter(id => !isGhost(id));
  // Fit what is shown, but never smaller than readable: big views stay centred on the focus and are explored by panning
  // (the "whole tree on screen" button still zooms all the way out). Phones keep the family around the focus.
  if (isPhone()) fitFamily(viewFocus(), { reservePeek });
  else {
    const namePx = parseFloat(getComputedStyle(chartRoot.querySelector(".personal-tree-card strong") ?? chartRoot).fontSize) || 13;
    fitIds(ids, viewFocus(), { minZoom: 9.5 / namePx, reservePeek });
  }
}
const upWord = n => n === 0 ? t("tvUp0") : n === 1 ? t("gen_up1") : n === 2 ? t("gen_up2") : n === 3 ? t("tvUp3") : t("tvGensN", { n });
const downWord = n => n === 0 ? t("tvDown0") : n === 1 ? t("gen_down1") : n === 2 ? t("gen_down2") : n === 3 ? t("tvDown3") : t("tvGensN", { n });
// How many people each one-tap view would show, per focus and data (cheap to recompute, but not on every redraw).
let presetCounts = { key: "", counts: new Map() };
function countsFor(focusId) {
  const key = focusId + "|" + state.currentNodes.length + "|" + (state.savedNodes === state.currentNodes ? "s" : "c") + "|" + viewer.me;
  if (presetCounts.key !== key || presetCounts.nodes !== state.currentNodes) {
    const counts = new Map(PRESETS.map(p => [p.key, countPlan(planView(state.currentNodes, focusId, p.view))]));
    presetCounts = { key, nodes: state.currentNodes, counts };
  }
  return presetCounts.counts;
}
function syncViewControls() {
  const box = document.getElementById("tv");
  if (!box || !state.currentNodes.length) return;
  const v = state.view, plan = state.plan;
  const focusId = viewFocus();
  const byId = new Map(state.currentNodes.map(n => [n.id, n]));
  const parents = (byId.get(focusId)?.rels?.parents ?? []).map(id => byId.get(id)).filter(Boolean);
  const maxUp = plan?.maxUp ?? 0, maxDown = plan?.maxDown ?? 0;
  const active = matchPreset(v, maxUp, maxDown);
  const counts = countsFor(focusId);
  // One-tap views: icon, name and how many people each shows; the current one is filled with its colour.
  const presets = document.getElementById("tv-presets");
  if (!presets.childElementCount) presets.innerHTML = PRESETS.map(p => `<button type="button" class="tv-preset" data-preset="${p.key}" style="--tone:var(--c-${p.tone})">${icon(p.icon)}<span class="tvp-name"></span><small class="tvp-n"></small></button>`).join("");
  for (const b of presets.children) {
    const key = b.dataset.preset, n = counts.get(key) ?? 0;
    b.querySelector(".tvp-name").textContent = t("tvP_" + key);
    b.querySelector(".tvp-n").textContent = String(n);
    b.setAttribute("aria-pressed", String(active?.key === key));
    // Nothing above or below this person: the button would show nothing new.
    b.disabled = (key === "ancestors" && maxUp === 0) || (key === "descendants" && maxDown === 0);
    b.title = `${t("tvP_" + key + "_d")} · ${t("tvPeopleN", { n })} · [${PRESETS.findIndex(p => p.key === key) + 1}]`;
    b.setAttribute("aria-label", `${t("tvP_" + key)}: ${b.title}`);
  }
  const custom = document.getElementById("tv-custom");
  custom.dataset.on = String(!active);
  custom.title = active ? t("tvCustomize") : `${t("tvCustomize")} · ${t("tvCustomOn")}`;
  // Narrow screens: one dropdown that names the current view.
  const menu = document.getElementById("tv-menu");
  menu.querySelector(".tv-menu-ic").innerHTML = icon(active ? PRESETS.find(p => p.key === active.key).icon : "sliders");
  menu.style.setProperty("--tone", active ? `var(--c-${PRESETS.find(p => p.key === active.key).tone})` : "var(--c-blue)");
  menu.querySelector(".tv-menu-name").textContent = active ? t("tvP_" + active.key) : t("tvCustomOn");
  menu.title = `${t("tvPresets")}: ${menu.querySelector(".tv-menu-name").textContent}`;
  const list = document.getElementById("tv-list");
  list.innerHTML = PRESETS.map(p => {
    const n = counts.get(p.key) ?? 0, on = active?.key === p.key;
    const off = (p.key === "ancestors" && maxUp === 0) || (p.key === "descendants" && maxDown === 0);
    return `<li><button type="button" data-preset="${p.key}" style="--tone:var(--c-${p.tone})" aria-pressed="${on}"${off ? " disabled" : ""}>${icon(p.icon)}<span><strong>${escapeHtml(t("tvP_" + p.key))}</strong><small>${escapeHtml(t("tvP_" + p.key + "_d"))}</small></span><em>${n}</em>${on ? icon("check") : ""}</button></li>`;
  }).join("");
  // The detailed controls.
  box.dataset.all = String(v.all);
  for (const b of box.querySelectorAll("[data-side]")) {
    const side = b.dataset.side;
    b.setAttribute("aria-pressed", String(side === v.side));
    if (side === "both") continue;
    const parent = parents.find(p => (p.data?.gender === "F") === (side === "mother"));
    const given = String(parent?.data?.["first name"] ?? "").trim();
    const word = escapeHtml(t(side === "mother" ? "tbSideMother" : "tbSideFather"));
    b.innerHTML = b.closest(".tv-inline") ? word : `<span>${word}</span>${given ? `<small>${escapeHtml(given)}</small>` : ""}`;
    if (given) b.title = `${t(side === "mother" ? "treeSideMother" : "treeSideFather")} · ${given}`;
    b.disabled = !parent;
  }
  const up = Math.min(v.up, maxUp), down = Math.min(v.down, maxDown);
  for (const [key, value, max, word] of [["up", up, maxUp, upWord], ["down", down, maxDown, downWord]]) {
    for (const stepper of box.querySelectorAll(`[data-step="${key}"]`)) {
      // Short word on the control ("Djedovi"), the full one in the tooltip; nothing after a zero.
      const short = value === 0 ? "" : value <= 3 ? t(`gen_s_${key}${value}`) : t("tvGensN", { n: value });
      stepper.querySelector("output").innerHTML = `${icon(key)}<b>${value}</b>${short ? `<small>${escapeHtml(short)}</small>` : ""}`;
      stepper.querySelector('[data-d="-1"]').disabled = value <= 0 || v.all;
      stepper.querySelector('[data-d="1"]').disabled = value >= max || v.all;
      stepper.title = `${t(key === "up" ? "tvUp" : "tvDown")}: ${word(value)} (${t("tvMaxN", { n: max })})`;
    }
  }
  for (const b of box.querySelectorAll("[data-branches]")) b.setAttribute("aria-pressed", String((b.dataset.branches === "1") === v.branches));
  const toggle = box.querySelector("[data-branches-toggle]");
  toggle.setAttribute("aria-pressed", String(v.branches && !v.all));
  toggle.title = `${t("tvBranches")}: ${v.branches ? t("tvCousins") : t("tvLine")} · ${t("tvP_cousins_d")}`;
  for (const b of box.querySelectorAll(".tv-inline [data-side], .tv-inline [data-branches-toggle]")) if (v.all) b.disabled = true; else if (!b.dataset.side || b.dataset.side === "both") b.disabled = false;
  const total = state.currentNodes.length;
  const shown = new Set((state.chart?.store?.getTree?.()?.data ?? []).map(d => d.data.id).filter(id => !isGhost(id))).size;
  document.getElementById("tv-count").textContent = shown ? t("tvShown", { n: shown, total }) : "";
}
/** The popover: from the dropdown it lists the views first ("menu"); from the sliders button only the fine controls. */
function openViewPanel(open, anchor = null) {
  const panel = document.getElementById("tv-panel");
  const buttons = [document.getElementById("tv-custom"), document.getElementById("tv-menu")];
  if (!open && panel.hidden) return;
  panel.hidden = !open;
  for (const b of buttons) b.setAttribute("aria-expanded", String(open && b === anchor));
  if (!open) return;
  panel.dataset.mode = anchor?.id === "tv-menu" ? "menu" : "custom";
  const bar = panel.offsetParent;
  if (bar && anchor) {
    const left = anchor.getBoundingClientRect().right - bar.getBoundingClientRect().left - panel.offsetWidth;
    panel.style.left = Math.max(0, Math.min(left, bar.clientWidth - panel.offsetWidth)) + "px";
  }
  (panel.querySelector('[aria-pressed="true"]:not(:disabled)') ?? panel.querySelector("button:not(:disabled)"))?.focus({ preventScroll: true });
}
function setupViewControls() {
  const box = document.getElementById("tv");
  const panel = document.getElementById("tv-panel");
  let lastAnchor = null;
  for (const id of ["tv-custom", "tv-menu"]) document.getElementById(id).addEventListener("click", event => {
    const anchor = event.currentTarget, same = !panel.hidden && anchor.getAttribute("aria-expanded") === "true";
    lastAnchor = anchor; openViewPanel(!same, anchor);
  });
  const closePanel = () => { if (panel.hidden) return; openViewPanel(false); lastAnchor?.focus(); };
  document.getElementById("tv-close").addEventListener("click", closePanel);
  document.addEventListener("pointerdown", event => { if (!event.target.closest("#tv-panel, #tv-custom, #tv-menu")) openViewPanel(false); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closePanel(); });
  document.getElementById("nav-lock")?.addEventListener("click", () => clearSession());
  box.addEventListener("click", event => {
    if (state.isSaving || state.isEditing) return;
    const preset = event.target.closest("[data-preset]"), side = event.target.closest("[data-side]"), step = event.target.closest("[data-d]");
    const branch = event.target.closest("[data-branches]"), role = event.target.closest("[data-role-view]");
    if (event.target.closest("[data-branches-toggle]")) {
      setView({ branches: !state.view.branches });
    } else if (preset && !preset.disabled) {
      const p = PRESETS.find(x => x.key === preset.dataset.preset);
      if (preset.closest("#tv-list")) openViewPanel(false);
      setView({ ...p.view });
      viewer.toast(`${t("tvP_" + p.key)}: ${t("tvPeopleN", { n: countsFor(viewFocus()).get(p.key) ?? 0 })}`);
    } else if (event.target.closest("#tv-reset")) setView({ ...DEFAULT_VIEW });
    else if (role) {
      state.roleView = role.dataset.roleView; try { localStorage.setItem("family-role-view", state.roleView); } catch { /* optional */ }
      if (state.chart) { state.chart.updateTree({ tree_position: "inherit", transition_time: 0 }); syncTreeBand(); }
    } else if (side && !side.disabled) setView({ side: side.dataset.side });
    else if (branch) setView({ branches: branch.dataset.branches === "1" });
    else if (step && !step.disabled) {
      const key = step.closest("[data-step]").dataset.step, plan = state.plan;
      const current = Math.min(state.view[key], key === "up" ? plan?.maxUp ?? 0 : plan?.maxDown ?? 0);
      setView({ [key]: Math.max(0, current + Number(step.dataset.d)) });
    }
  });
}

/* ---------- Focus bar: who the tree is about, a way back, and a finder ---------- */
const focusHistory = [];
let lastFocus = null, goingBack = false;
const $id = id => document.getElementById(id);
function syncFocusChip() {
  const chip = $id("tb-chip"), back = $id("tb-back");
  if (!chip) return;
  const id = state.mainId ?? viewer.me ?? null;
  if (id !== lastFocus) {
    if (lastFocus && id && !goingBack) { focusHistory.push(lastFocus); if (focusHistory.length > 40) focusHistory.shift(); }
    lastFocus = id; goingBack = false;
  }
  while (focusHistory.length && focusHistory.at(-1) === id) focusHistory.pop();
  back.hidden = !focusHistory.length;
  if (focusHistory.length) {
    const prev = viewer.describe(focusHistory.at(-1));
    back.setAttribute("aria-label", t("tbBackTo", { name: prev?.name ?? "" })); back.title = back.getAttribute("aria-label") + " · [⌫]";
  }
  // The search field never repeats who is selected (the card and the panel already say it).
  chip.setAttribute("aria-label", t("tbFindPlaceholder"));
  chip.title = t("tbFindPlaceholder") + " · [/]";
}
function finderIds(query) {
  if (query) return viewer.find(query);
  const focus = state.mainId ?? viewer.me;
  const rels = state.currentNodes.find(n => n.id === focus)?.rels ?? {};
  const pool = [viewer.me, ...focusHistory.slice().reverse(), ...viewer.recent, ...(rels.parents ?? []), ...(rels.spouses ?? []), ...(rels.children ?? [])];
  return [...new Set(pool.filter(Boolean))].filter(id => id !== focus && viewer.describe(id)).slice(0, 7);
}
function renderFinder() {
  const query = $id("tb-find-input").value.trim();
  const ids = finderIds(query);
  $id("tb-find-head").textContent = query ? (ids.length ? "" : t("tbNoMatch")) : (ids.length ? t("tbSuggested") : t("tbFindHint"));
  $id("tb-find-list").innerHTML = ids.map((id, i) => {
    const d = viewer.describe(id);
    const sub = [d.rel, d.years].filter(Boolean).join(" · ");
    return `<li><button type="button" data-find="${escapeHtml(id)}"${i === 0 && query ? ' class="is-first"' : ""}>${d.avatar}<span><strong>${escapeHtml(d.name)}</strong>${sub ? `<small>${escapeHtml(sub)}</small>` : ""}</span>${icon("chevron")}</button></li>`;
  }).join("");
}
function openFinder() {
  const box = $id("tb-find"), bar = document.querySelector(".view-tree .tree-toolbar");
  // Hangs straight from the band, under the search cell.
  box.style.top = (bar.offsetTop + bar.offsetHeight) + "px";
  box.hidden = false; $id("tb-chip").setAttribute("aria-expanded", "true");
  $id("tb-find-input").value = ""; renderFinder();
  requestAnimationFrame(() => $id("tb-find-input").focus());
}
function closeFinder({ restoreFocus = false } = {}) {
  const box = $id("tb-find");
  if (box.hidden) return;
  box.hidden = true; $id("tb-chip").setAttribute("aria-expanded", "false");
  if (restoreFocus) $id("tb-chip").focus();
}
function pickFromFinder(id) {
  closeFinder();
  if (!id) return;
  if (id === state.mainId) { fitFamily(id, { reservePeek: true }); return; }
  viewer.openPerson(id);
}
function setupFocusBar() {
  $id("tb-chip").addEventListener("click", () => ($id("tb-find").hidden ? openFinder() : closeFinder()));
  $id("tb-back").addEventListener("click", () => {
    const prev = focusHistory.pop();
    if (!prev) return;
    goingBack = true; viewer.openPerson(prev);
  });
  $id("tb-find-input").addEventListener("input", renderFinder);
  $id("tb-find-input").addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); pickFromFinder($id("tb-find-list").querySelector("[data-find]")?.dataset.find); }
    else if (event.key === "Escape") closeFinder({ restoreFocus: true });
    else if (event.key === "ArrowDown") { event.preventDefault(); $id("tb-find-list").querySelector("button")?.focus(); }
  });
  $id("tb-find-list").addEventListener("keydown", event => {
    const items = [...$id("tb-find-list").querySelectorAll("button")], i = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown" && i >= 0) { event.preventDefault(); items[Math.min(items.length - 1, i + 1)].focus(); }
    if (event.key === "ArrowUp" && i >= 0) { event.preventDefault(); (i ? items[i - 1] : $id("tb-find-input")).focus(); }
    if (event.key === "Escape") closeFinder({ restoreFocus: true });
  });
  $id("tb-find-list").addEventListener("click", event => pickFromFinder(event.target.closest("[data-find]")?.dataset.find));
  $id("tb-find-close").addEventListener("click", () => closeFinder({ restoreFocus: true }));
  // Keyboard: "/" finds someone, 1–5 pick a view, Backspace goes back. Never while typing or editing.
  document.addEventListener("keydown", event => {
    if (viewer.view !== "tree" || state.isEditing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable], dialog")) return;
    if (event.key === "/") { event.preventDefault(); openFinder(); }
    else if (/^[1-5]$/.test(event.key)) document.querySelectorAll("#tv-presets [data-preset]")[Number(event.key) - 1]?.click();
    else if (event.key === "Backspace" && focusHistory.length) { event.preventDefault(); $id("tb-back").click(); }
  });
  document.addEventListener("pointerdown", event => {
    if (!event.target.closest("#tb-find, #tb-chip")) closeFinder();
  });
}

/** Colour the selected person's lines: to parents, partner and children, and dashed along the path to "me". */
/* Lines between people are drawn by us, not by the chart: every connection is split into straight
   segments (parents' trunk, the bus across, the drop to each child). A segment shared by several
   relatives carries each colour as its own lane, side by side and touching, so colours never sit on
   top of each other and no background shows between them. The chart's own lines stay hidden. */
const SVG_NS = "http://www.w3.org/2000/svg";
const LINE_WIDTH = { parent: 3.4, partner: 3.4, child: 3.4, sibling: 3, up: 2.8, down: 2.8, side: 2.8, inlaw: 2.6, "": 1.8 };
const LINE_ORDER = ["parent", "partner", "child", "sibling", "up", "down", "side", "inlaw", ""];

function lineStyle(kind, { own = false, far = false, path = false } = {}) {
  // "On the path to you" only shows on otherwise uncoloured lines, so it only splits lanes there.
  if (kind) path = false;
  const width = LINE_WIDTH[kind] + (own ? .6 : 0) + (path && !kind ? 1 : 0);
  return { key: [kind, own, far, path].join("|"), kind, own, far, path, width };
}

function markRelations() {
  // Colour lines from the same person the cards are coloured from ("Uloge prema": selected person or me).
  const main = state.roleView === "me" && viewer.me ? viewer.me : state.mainId;
  const path = viewer.path;
  const steps = new Set(path.slice(1).map((id, i) => [path[i], id].sort().join("|")));
  const onPath = (a, b) => steps.has([a, b].sort().join("|"));
  const roles = main ? viewer.rolesFor(main) : new Map();
  const kindOf = id => roles.get(id)?.kind ?? "";
  const known = id => id === main || roles.has(id);
  const svgLinks = chartRoot.querySelector("svg.main_svg .links_view");
  if (!svgLinks) return;
  const idOf = node => node?.data?.id;
  const spouses = [], groups = new Map();
  const seen = new Set();
  // Links leaving the tree still sit in the DOM while they fade; only draw the ones between people now in the tree.
  const live = new Set(state.chart?.store.getTree()?.data ?? []);
  const inTree = node => (Array.isArray(node) ? node : [node]).every(n => !n || live.has(n));
  for (const link of svgLinks.querySelectorAll("path.link")) {
    const data = link.__data__;
    if (!data || seen.has(data.id) || !inTree(data.source) || !inTree(data.target)) continue;
    if ([data.source, data.target].flat().some(n => isGhost(idOf(n)))) continue;
    seen.add(data.id);
    if (data.spouse) {
      const ids = [idOf(data.source), idOf(data.target)];
      let kind = "";
      const own = Boolean(main && ids.includes(main));
      if (own) kind = "partner";
      else if (ids.every(known)) kind = ids.map(kindOf).find(k => k && k !== "inlaw") ?? "inlaw";
      const pathLink = onPath(ids[0], ids[1]);
      spouses.push({ a: data.d[0], b: data.d[1], style: lineStyle(kind, { own, path: pathLink, far: Boolean(main) && !kind && !pathLink }) });
      continue;
    }
    const childNode = data.is_ancestry ? data.source : data.target;
    const parentNodes = (data.is_ancestry ? data.target : data.source).filter(Boolean);
    const child = idOf(childNode), parents = [...new Set(parentNodes.map(idOf))];
    let kind = "", own = false;
    if (child === main) { kind = "parent"; own = true; }
    else if (main && parents.includes(main)) { kind = "child"; own = true; }
    else if (known(child) && parents.some(known)) {
      // Up the line (parent to grandparent) stays orange; otherwise the colour of the relative the line leads to.
      const k = kindOf(child);
      kind = (k === "parent" || k === "up") && parents.some(p => ["up", "parent"].includes(kindOf(p))) ? "up" : k;
    }
    const pathLink = parents.some(parent => onPath(parent, child));
    const pts = data.d;
    const [cx, cy] = pts[0], hy = pts[1][1], [px, py] = pts[5];
    const key = [...parents].sort().join("|") + "@" + Math.round(py);
    if (!groups.has(key)) groups.set(key, { px, py, hy, kids: [] });
    groups.get(key).kids.push({ cx, cy, style: lineStyle(kind, { own, path: pathLink, far: Boolean(main) && !kind && !pathLink }) });
  }
  drawKinLines(svgLinks, groups, spouses);
}

function drawKinLines(svgLinks, groups, spouses) {
  let layer = svgLinks.parentNode.querySelector("g.kin-lines");
  if (!layer) {
    layer = document.createElementNS(SVG_NS, "g");
    layer.setAttribute("class", "kin-lines");
    svgLinks.after(layer);
  }
  const frag = document.createDocumentFragment();
  const segment = (x1, y1, x2, y2, style) => {
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", x1); line.setAttribute("y1", y1); line.setAttribute("x2", x2); line.setAttribute("y2", y2);
    line.setAttribute("stroke-width", style.width);
    line.setAttribute("class", `kl kl-${style.kind || "none"}${style.far ? " kl-far" : ""}${style.path ? " kl-path" : ""}`);
    frag.append(line);
  };
  // Lanes of one cable, packed edge to edge around a centre line.
  const pack = (styles, centre) => {
    const total = styles.reduce((sum, s) => sum + s.width, 0);
    let at = centre - total / 2;
    return styles.map(s => { const mid = at + s.width / 2; at += s.width; return mid; });
  };
  const rank = s => LINE_ORDER.indexOf(s.kind) * 10 + (s.own ? 0 : 1) + (s.far ? 5 : 0);
  const unique = list => [...new Map(list.map(s => [s.key, s])).values()];

  for (const g of groups.values()) {
    const dir = Math.sign(g.hy - g.py) || 1; // +1: children below the parents.
    const near = 1;
    const left = g.kids.filter(k => k.cx < g.px - near), right = g.kids.filter(k => k.cx > g.px + near), under = g.kids.filter(k => Math.abs(k.cx - g.px) <= near);
    const reach = (list, s) => Math.max(...list.filter(k => k.style.key === s.key).map(k => Math.abs(k.cx - g.px)), 0);
    const all = unique(g.kids.map(k => k.style));
    // Trunk order (left to right): lanes going only left, then both ways / straight down, then only right.
    // Within a side, the lane reaching farthest sits outermost on the trunk and innermost on the bus, so lanes never cross.
    const side = s => { const l = left.some(k => k.style.key === s.key), r = right.some(k => k.style.key === s.key); return l && !r ? 0 : r && !l ? 2 : 1; };
    const trunk = all.sort((a, b) => side(a) - side(b)
      || (side(a) === 0 ? reach(left, b) - reach(left, a) : side(a) === 2 ? reach(right, a) - reach(right, b) : rank(a) - rank(b)));
    const trunkX = new Map(trunk.map((s, i) => [s.key, pack(trunk, g.px)[i]]));
    const busLanes = (list, outward) => {
      const styles = unique(list.map(k => k.style));
      // Top (nearest the parents) is the lane whose trunk position is outermost on that side.
      styles.sort((a, b) => outward * (trunkX.get(b.key) - trunkX.get(a.key)));
      const ys = pack(styles, g.hy);
      return new Map(styles.map((s, i) => [s.key, dir > 0 ? ys[i] : ys[styles.length - 1 - i]]));
    };
    const leftY = busLanes(left, 1), rightY = busLanes(right, -1);
    // Trunk lanes: from the parents down to the lowest bus lane they turn into (or to the child straight below).
    for (const s of trunk) {
      const x = trunkX.get(s.key);
      const ends = [leftY.get(s.key), rightY.get(s.key)].filter(y => y !== undefined).map(y => y + dir * s.width / 2);
      const straight = under.filter(k => k.style.key === s.key).map(k => k.cy);
      const end = dir > 0 ? Math.max(...ends, ...straight) : Math.min(...ends, ...straight);
      segment(x, g.py, x, end, s);
    }
    // Bus lanes and drops.
    for (const [list, ys, sign] of [[left, leftY, -1], [right, rightY, 1]]) {
      for (const [key, y] of ys) {
        const s = list.find(k => k.style.key === key).style;
        const far = reach(list, s);
        const x0 = trunkX.get(key) - sign * s.width / 2;
        segment(x0, y, g.px + sign * far + sign * s.width / 2, y, s);
      }
      for (const kid of list) segment(kid.cx, ys.get(kid.style.key) - dir * kid.style.width / 2, kid.cx, kid.cy, kid.style);
    }
  }
  for (const sp of spouses) segment(sp.a[0], sp.a[1], sp.b[0], sp.b[1], sp.style);
  // Strong colours on top of faint ones where unrelated lines cross.
  const faint = line => line.classList.contains("kl-none") || line.classList.contains("kl-far");
  const lines = [...frag.children];
  layer.replaceChildren(...lines.filter(faint), ...lines.filter(line => !faint(line)));
  layer.classList.remove("is-in"); void layer.getBoundingClientRect(); layer.classList.add("is-in");
}

/** Mark tree cards: highlighted people glow, everyone else dims. null clears. */
function markCards(ids, focusId = null) {
  const wanted = ids ? new Set(ids) : null;
  for (const cont of chartRoot.querySelectorAll("div.card_cont")) {
    const inner = cont.querySelector(".card-inner");
    const id = cont.__data__?.data?.id;
    inner?.classList.toggle("is-highlight", Boolean(wanted?.has(id)));
    inner?.classList.toggle("is-dimmed", Boolean(wanted && !wanted.has(id) && id !== focusId));
  }
}

/** From the short card's counts: show those relatives in the tree (or clear with null). */
function highlightInTree(ids, focusId) {
  state.highlightIds = ids ? [...ids] : null;
  if (!state.chart || state.isEditing) return;
  if (!ids) { markCards(null); return; }
  const rendered = new Set(state.chart.store.getTree().data.map(d => d.data.id));
  if (!state.view.all && ids.some(id => !rendered.has(id))) {
    // Some of them are outside this view: show everyone.
    setView({ all: true }, { refit: false });
    viewer.toast(t("highlightAll"));
  }
  state.highlightFocus = focusId;
  markCards(state.highlightIds, focusId);
  fitIds([...ids, focusId], focusId, { reservePeek: true });
}

function showTree() {
  document.body.classList.add("is-tree-mode");
  lockScreen.classList.add("is-hidden");
  treeShell.classList.remove("is-hidden");
  adminReviewWorkspace.onFamilyUnlocked();
}

function clearSession() {
  if (state.isSaving) return;
  if ((hasUnsavedChanges() || state.pendingSave) && !confirm(
    state.pendingSave ? "The last save response is uncertain. Check the save or download your draft before locking. Lock anyway?"
      : "Discard your unsaved draft and lock the tree?"
  )) return;
  ++state.generation;
  adminReviewWorkspace.onFamilyLocked();
  try { sessionStorage.setItem(MANUAL_LOCK_KEY, "1"); } catch { /* optional */ }
  viewer.hide();
  state.chart = null; state.mainId = null; state.lastPassword = null;
  state.currentNodes = []; state.savedNodes = []; state.currentPassword = null;
  state.localSnapshot = null; state.needsPreparation = false; state.pendingSave = null;
  state.isEditing = false; state.editor = null; state.openEditorOnRender = false;
  encryptedPayloadPromise = null;
  chartRoot.replaceChildren();
  if (suggestionDialog.open) suggestionDialog.close();
  document.body.classList.remove("is-tree-mode");
  treeShell.classList.add("is-hidden");
  lockScreen.classList.remove("is-hidden");
  setStatus(t("locked"));
  syncToolbar(); passwordInput.focus();
}

function enterEditMode() {
  if (!state.localSaveAvailable || !state.currentPassword || state.pendingSave || state.isSaving) return;
  state.isEditing = true; state.openEditorOnRender = true;
  renderTree(); syncToolbar();
}

function discardChanges() {
  if (state.pendingSave || state.isSaving) return;
  if (hasUnsavedChanges() && !confirm("Discard all unsaved changes to this tree?")) return;
  state.currentNodes = cloneNodes(state.savedNodes);
  state.isEditing = false;
  editHistory.length = 0;
  renderTree(); adminReviewWorkspace.onCanonicalDirtyChanged();
  viewer.setNodes(state.currentNodes);
  syncToolbar(t("status_discarded"));
}

async function saveChanges() {
  if (state.isSaving || !state.currentPassword || !state.localSnapshot || !state.localSaveAvailable) return;
  if (!state.pendingSave && !captureCardDraft()) return;
  const generation = state.generation;
  const request = state.pendingSave ?? {
    nodes: cloneNodes(state.currentNodes), password: state.currentPassword,
    expectedRevision: state.localSnapshot.privateRevision, snapshotId: state.localSnapshot.snapshotId,
    operationId: crypto.randomUUID()
  };
  state.pendingSave = request;
  state.isSaving = true;
  renderTree(); syncToolbar(t("status_saving"));
  try {
    let result;
    // A receipt resolves a response lost after the disk commit without creating a second operation.
    try {
      const prior = await localApi.receipt(request.operationId);
      if (prior.state === "committed") result = prior.result;
      else if (["rolled-back", "aborted"].includes(prior.state)) {
        state.pendingSave = null;
        throw new Error("The previous save was rolled back. Your draft is kept; try Save again.");
      } else if (["preparing", "prepared", "replacing"].includes(prior.state)) {
        throw new LocalApiError("SAVE_IN_PROGRESS", "The original save is still running. Your draft is kept. Click Check save again.");
      } else if (prior.state === "recovery-required") {
        throw new LocalApiError("RECOVERY_REQUIRED", "The interrupted save needs local recovery.");
      }
    } catch (error) { if (error.status !== 404) throw error; }
    if (!result) result = await localApi.save(request);
    if (generation !== state.generation) return;
    if (result.code === "PUBLICATION_REVIEW") {
      if (!confirm(publicationMessage(result.publicationDiff))) {
        state.pendingSave = null;
        syncToolbar("Public label changes were cancelled. Your draft is kept.");
        return;
      }
      request.publicationApprovalToken = result.approvalToken;
      result = await localApi.save(request);
    }
    if (result.ok !== true) {
      state.pendingSave = null;
      throw new Error("Publication review expired. Save again to review the current labels.");
    }
    state.savedNodes = cloneNodes(request.nodes);
    state.currentNodes = cloneNodes(request.nodes);
    state.localSnapshot = result;
    state.needsPreparation = false;
    state.pendingSave = null; state.isEditing = false;
    editHistory.length = 0;
    encryptedPayloadPromise = null;
    viewer.setNodes(state.currentNodes);
    adminReviewWorkspace.onCanonicalSaved();
    if (result.siteRefreshRequired) state.localSaveAvailable = false;
    syncToolbar(result.siteRefreshRequired
      ? "Files saved. Restart the local app to rebuild the viewer before editing again."
      : t("status_saved"));
    viewer.toast(t("status_saved"));
  } catch (error) {
    if (generation !== state.generation) return;
    if (!["TRANSPORT_ERROR", "SAVE_IN_PROGRESS", "WRITER_BUSY"].includes(error.code)) state.pendingSave = null;
    const guidance = {
      STALE_SNAPSHOT: "A newer tree was saved elsewhere. Download your draft, then lock and unlock to load it.",
      INVALID_TOKEN: "The local server restarted. Download your draft, then reload and unlock.",
      INVALID_FAMILY: "Some relationships are invalid. Your draft is kept; correct them before saving.",
      RECOVERY_REQUIRED: "Save recovery needs attention. Your draft is kept; use the local recovery command.",
      WRITER_BUSY: "Another save is running. Your draft is kept. Click Check save when it finishes.",
      TRANSPORT_ERROR: "The response was interrupted. Your draft is kept. Click Check save to recover the result."
    };
    syncToolbar(guidance[error.code] ?? error.message ?? "Save failed. Your draft is kept.");
  } finally {
    if (generation === state.generation) {
      state.isSaving = false;
      renderTree();
      // Keep the outcome message while updating button state.
      syncToolbar(treeStatus.textContent);
    }
  }
}

function publicationMessage(diff) {
  const label = anchor => [anchor.displayLabel, anchor.lifespanLabel, anchor.branchLabel].filter(Boolean).join(" · ");
  return ["These labels will be visible to visitors before unlocking:",
    ...diff.added.map(value => "Add: " + label(value)),
    ...diff.removed.map(value => "Remove: " + label(value)),
    ...diff.changed.map(value => "Change: " + label(value.before) + " → " + label(value.after)),
    "", "Approve these public label changes and save?"
  ].join("\n");
}

function exportDraft() {
  if (!captureCardDraft()) return;
  if (!hasUnsavedChanges() && !state.pendingSave) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(state.currentNodes, null, 2) + "\n"], { type: "application/json" }));
  const link = document.createElement("a"); link.href = url; link.download = "family-private-draft.json"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  syncToolbar("Private draft downloaded. Store it securely; it contains unencrypted family data.");
}

function syncToolbar(message = "") {
  const inTree = !treeShell.classList.contains("is-hidden");
  const dirty = hasUnsavedChanges();
  const canEdit = state.localSaveAvailable && Boolean(state.currentPassword);
  const pending = Boolean(state.pendingSave);
  editButton.classList.toggle("is-hidden", !inTree || !canEdit || state.isEditing || pending);
  discardButton.classList.toggle("is-hidden", !inTree || !canEdit || !state.isEditing);
  saveButton.classList.toggle("is-hidden", !inTree || !canEdit || (!state.isEditing && !state.needsPreparation && !pending && !dirty));
  syncEditBar();
  exportDraftButton.classList.toggle("is-hidden", !inTree || (!dirty && !pending));
  suggestButton.classList.toggle("is-hidden", !inTree || !suggestionsConfigured);
  adminReviewButton.classList.toggle("is-hidden", !inTree || !adminReviewWorkspace.configured);
  editButton.disabled = state.isSaving || pending;
  discardButton.disabled = state.isSaving || pending;
  saveButton.disabled = state.isSaving || (!dirty && !state.needsPreparation && !pending);
  saveButton.textContent = state.isSaving ? t("saving") : pending ? t("checkSave") : t("save");
  clearSessionButton.disabled = state.isSaving;
  const navLock = document.getElementById("nav-lock");
  if (navLock) navLock.disabled = state.isSaving;
  exportDraftButton.disabled = state.isSaving;
  // Routine hints stay in the DOM for assistive tech but are not shown over the tree.
  document.body.classList.toggle("is-editing", Boolean(state.isEditing));
  treeStatus.dataset.idle = String(!message && inTree && !state.needsPreparation && !state.isEditing);
  if (message) { treeStatus.textContent = message; return; }
  if (!inTree) { treeStatus.textContent = ""; return; }
  treeStatus.textContent = state.needsPreparation
    ? t("status_prepare")
    : !canEdit
      ? (isLocalRuntime ? t("status_readonly") : t("status_private"))
      : state.isEditing
        ? t("status_editing")
        : t("status_ready");
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message; statusMessage.classList.toggle("is-error", isError);
}
function fromBase64(value) { return Uint8Array.from(atob(value), character => character.charCodeAt(0)); }
// ---------- Editing in the long card, with undo ----------
function inlineEditAvailable() {
  return state.localSaveAvailable && Boolean(state.currentPassword) && !state.isSaving && !state.pendingSave;
}
function applyFieldEdit(id, field, value, { record = true } = {}) {
  if (!inlineEditAvailable()) return false;
  const node = state.currentNodes.find(n => n.id === id);
  if (!node) return false;
  const before = String(node.data[field] ?? "");
  const after = String(value ?? "").trim();
  if (before === after || (field === "gender" && !["M", "F"].includes(after))) return false;
  const write = data => { if (after) data[field] = after; else delete data[field]; };
  write(node.data);
  // The chart (and its editor) keep their own copy: change it too, or the next export would undo this.
  const live = state.chart?.store?.getData?.().find(d => d.id === id);
  if (live) write(live.data);
  if (record) editHistory.push({ id, field, before, after });
  viewer.setNodes(state.currentNodes);
  adminReviewWorkspace.onCanonicalDirtyChanged();
  if (state.chart) state.chart.updateTree({ tree_position: "inherit", transition_time: 0 });
  syncToolbar(); syncEditBar();
  return true;
}
/** Load the tree as it was before one save; it stays an unsaved draft until Save. */
async function restoreVersionBefore(operationId) {
  if (!inlineEditAvailable()) throw new Error("Editing is unavailable.");
  const { nodes } = await localApi.versionBefore(state.currentPassword, operationId);
  if (!Array.isArray(nodes) || !nodes.length) throw new Error("The saved version is empty.");
  state.currentNodes = cloneNodes(nodes);
  editHistory.length = 0;
  if (state.mainId && !state.currentNodes.some(node => node.id === state.mainId)) state.mainId = null;
  renderTree();
  viewer.setNodes(state.currentNodes);
  adminReviewWorkspace.onCanonicalDirtyChanged();
  syncToolbar(); syncEditBar();
}

function undoLastEdit() {
  const last = editHistory.pop();
  if (!last) return;
  applyFieldEdit(last.id, last.field, last.before, { record: false });
  viewer.toast(t("undoneToast"));
}
function syncEditBar() {
  const bar = document.getElementById("edit-bar");
  if (!bar) return;
  bar.hidden = !inlineEditAvailable() || !hasUnsavedChanges() || state.isEditing;
  bar.querySelector("[data-edit-count]").textContent = t("editCount", { n: editHistory.length || 1 });
  bar.querySelector('[data-edit-bar="undo"]').disabled = !editHistory.length;
}

function hasUnsavedChanges() { return !sameNodes(state.currentNodes, state.savedNodes) || hasCardDraft(chartRoot); }

function captureCardDraft() {
  try {
    if (!applyCardDraft(chartRoot, state.editor)) {
      syncToolbar("Finish the current card before saving or downloading the tree.");
      return false;
    }
    if (state.editor) state.currentNodes = normalizeEditorExport(state.editor.exportData());
    return true;
  } catch {
    syncToolbar("The current card could not be applied. Its fields are kept; check them before saving.");
    return false;
  }
}

function guardCardNavigation(event) {
  if (!hasCardDraft(chartRoot)) return;
  const form = activeCardForm(chartRoot);
  const close = event.target.closest(".f3-cancel-btn,.f3-close-btn");
  const navigate = !form.contains(event.target) && event.target.closest(".card,button");
  if (!close && !navigate) return;
  if (!confirm("Discard the unfinished changes to this card?")) {
    event.preventDefault(); event.stopImmediatePropagation();
    return;
  }
  form.reset();
  queueMicrotask(() => { adminReviewWorkspace.onCanonicalDirtyChanged(); syncToolbar(); });
}
function getEncryptedPayload() {
  if (!encryptedPayloadPromise) encryptedPayloadPromise = loadPayload().catch(error => {
    encryptedPayloadPromise = null; throw error;
  });
  return encryptedPayloadPromise;
}

function openSuggestionDialog(event) {
  const opener = event?.currentTarget;
  suggestionDialogReturnFocusTarget = opener instanceof HTMLElement
    ? opener
    : document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  suggestionForm.reset();
  setSuggestionStatus("");
  setSuggestionMode("simple", { focus: false });
  renderPrivacyNotices();
  suggestionDialog.showModal();
  document.getElementById("suggestion-name").focus();
}

function closeSuggestionDialog() {
  if (!suggestionSubmitButton.disabled && visualSuggestionEditor.requestDiscard()) {
    suggestionDialog.close();
  }
}

function finalizeSuggestionDialogClose() {
  suggestionForm.reset();
  setSuggestionStatus("");
  visualSuggestionEditor.reset();
  setSuggestionMode("simple", { focus: false });
  const returnFocusTarget = suggestionDialogReturnFocusTarget;
  suggestionDialogReturnFocusTarget = null;

  if (returnFocusTarget?.isConnected && !returnFocusTarget.classList.contains("is-hidden")) {
    returnFocusTarget.focus();
  }
}

function setSuggestionMode(mode, { focus = true } = {}) {
  const isVisual = mode === "visual";
  suggestionSimpleTab.classList.toggle("is-active", !isVisual);
  suggestionVisualTab.classList.toggle("is-active", isVisual);
  suggestionSimpleTab.setAttribute("aria-selected", String(!isVisual));
  suggestionVisualTab.setAttribute("aria-selected", String(isVisual));
  suggestionSimpleTab.tabIndex = isVisual ? -1 : 0;
  suggestionVisualTab.tabIndex = isVisual ? 0 : -1;
  suggestionSimplePanel.hidden = isVisual;
  suggestionVisualPanel.hidden = !isVisual;
  suggestionDialog.classList.toggle("is-visual-mode", isVisual);

  if (isVisual) {
    void visualSuggestionEditor.activate();
    if (focus) suggestionVisualTab.focus();
  } else if (focus) {
    document.getElementById("suggestion-name").focus();
  }
}

function handleSuggestionTabKeys(event) {
  if (!new Set(["ArrowLeft", "ArrowRight", "Home", "End"]).has(event.key)) return;
  event.preventDefault();
  const visual = event.key === "ArrowRight" || event.key === "End";
  setSuggestionMode(visual ? "visual" : "simple");
  (visual ? suggestionVisualTab : suggestionSimpleTab).focus();
}

/** Fills the guest privacy notices with the configured retention and contact (GDPR Art. 13). */
function renderPrivacyNotices() {
  const config = window.FAMILY_TREE_CONFIG ?? {};
  const days = Number.isInteger(config.suggestionRetentionDays) ? config.suggestionRetentionDays : 90;
  const email = typeof config.privacyContactEmail === "string" ? config.privacyContactEmail : "";
  for (const element of document.querySelectorAll("[data-privacy-text]")) element.textContent = t("pnText", { days });
  for (const element of document.querySelectorAll("[data-privacy-contact]")) {
    if (!email) { element.textContent = t("pnContactNone"); continue; }
    const link = document.createElement("a");
    link.href = "mailto:" + email;
    link.textContent = email;
    element.replaceChildren(t("pnContact") + " ", link, ".");
  }
}

async function submitSuggestion(event) {
  event.preventDefault();
  if (!suggestionForm.checkValidity()) {
    // Nothing is sent without the required fields and the explicit consent box.
    if (!document.getElementById("suggestion-consent").checked) setSuggestionStatus(t("pnConsentNeeded"), true);
    suggestionForm.reportValidity();
    return;
  }
  const formData = new FormData(suggestionForm);
  const payload = buildTextSuggestionRequest(Object.fromEntries(formData.entries()));
  suggestionSubmitButton.disabled = true;
  setSuggestionStatus("Sending suggestion...");

  try {
    const result = await submitSuggestionRequest(payload);
    suggestionForm.reset();
    setSuggestionStatus(`Thank you. Your suggestion was sent for review. Reference ID: ${result.id}`);
  } catch (error) {
    document.getElementById("suggestion-code").value = "";
    setSuggestionStatus(error.message || "Unable to send the suggestion. Try again later.", true);
  } finally {
    suggestionSubmitButton.disabled = false;
  }
}

function setSuggestionStatus(message, isError = false) {
  suggestionStatus.textContent = message;
  suggestionStatus.classList.toggle("is-error", isError);
}
