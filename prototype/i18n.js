// UI text: Croatian first, English second, German third.
export const LANGS = ["hr", "en", "de"];

const dict = {
  hr: {
    appTitle: "Obiteljsko stablo", prototype: "Prototip · izmišljena obitelj",
    password: "Obiteljska lozinka", passwordHint: "Prototip: upiši bilo što", unlock: "Otključaj", unlocking: "Otključavam…",
    rememberDevice: "Zapamti ovaj uređaj", rememberHint: "Sljedeći put otvara se odmah, bez lozinke.",
    navTree: "Stablo", navSearch: "Traži", navPeople: "Osobe", navMe: "Ja",
    modeFamily: "Obitelj", modeAncestors: "Preci", modeDescendants: "Potomci",
    zoomIn: "Povećaj", zoomOut: "Smanji", center: "Centriraj", goMe: "Do mene",
    searchPlaceholder: "Ime, prezime, mjesto, zanimanje…", searchEmpty: "Nema rezultata za „{q}”.", recent: "Nedavno gledano",
    searchHelp: "Pretraga ne mari za kvačice: „simic” pronalazi „Šimić”.",
    groupSurname: "Prezime", groupGeneration: "Generacija", groupPlace: "Mjesto", generation: "{n}. generacija", unknownPlace: "Nepoznato mjesto",
    soon: "Uskoro", today: "Danas", onThisDay: "Na današnji dan", birthdayIn: "rođendan za {n} d.", birthdayToday: "danas slavi rođendan! 🎉",
    turns: "puni {n}", yearsAgo: "prije {n} god.", nothingSoon: "Nema rođendana u sljedećih 30 dana.",
    whoAmI: "Tko sam ja u stablu?", whoAmIHint: "Svaki profil tada pokazuje kako ste u rodu.",
    language: "Jezik", textSize: "Veličina teksta", textNormal: "Normalno", textLarge: "Veliko",
    theme: "Izgled", themeAuto: "Automatski", themeLight: "Svijetlo", themeDark: "Tamno",
    device: "Ovaj uređaj", deviceRemembered: "Uređaj je zapamćen 30 dana.", deviceNotRemembered: "Uređaj nije zapamćen.",
    forgetDevice: "Zaboravi uređaj", lockNow: "Zaključaj sada",
    aboutTitle: "O prototipu", aboutText: "Ovo je probna verzija s izmišljenom obitelji. Ništa se ne sprema osim postavki na ovom uređaju.",
    you: "Ti", showInTree: "U stablu", share: "Podijeli", suggest: "Predloži ispravak", edit: "Uredi",
    linkCopied: "Poveznica kopirana.", suggestToast: "U pravoj verziji ovdje se otvara obrazac za prijedlog.",
    editToast: "Uređivanje unutar profila dolazi u 3. fazi.", lockedToast: "Zaključano.", forgotToast: "Uređaj je zaboravljen.",
    howRelated: "Kako smo u rodu?", sideFather: "po ocu", sideMother: "po majci", notRelated: "Nismo pronašli vezu u stablu.",
    born: "Rođenje", died: "Smrt", occupation: "Zanimanje", livesIn: "Živi u", lived: "Živio/la u", birthName: "rođ. {n}",
    story: "Priča", lifePath: "Životni put", family: "Obitelj", photos: "Fotografije ({n}/5)",
    parents: "Roditelji", partners: "Partner", siblings: "Braća i sestre", children: "Djeca",
    ageAlive: "{n} god.", ageDead: "u {n}. godini", approx: "oko",
    ev_birth: "Rođen/a", ev_death: "Umro/la", ev_marriage: "Vjenčanje s {n}", ev_residence: "Preseljenje/prebivalište",
    ev_move: "Preselio/la se", ev_occupation: "Posao: {v}", ev_education: "Školovanje: {v}", ev_child: "Rođenje djeteta: {n}",
    close: "Zatvori", openProfile: "Cijeli profil", keyboardHint: "Tipke: / traži · ←↑→↓ kretanje · Esc zatvori",
    storyDot: "ima priču", deceased: "preminuo/la"
  },
  en: {
    appTitle: "Family Tree", prototype: "Prototype · fictional family",
    password: "Family password", passwordHint: "Prototype: type anything", unlock: "Unlock", unlocking: "Unlocking…",
    rememberDevice: "Remember this device", rememberHint: "Next time it opens instantly, no password.",
    navTree: "Tree", navSearch: "Search", navPeople: "People", navMe: "Me",
    modeFamily: "Family", modeAncestors: "Ancestors", modeDescendants: "Descendants",
    zoomIn: "Zoom in", zoomOut: "Zoom out", center: "Center", goMe: "Go to me",
    searchPlaceholder: "Name, surname, place, occupation…", searchEmpty: "No results for “{q}”.", recent: "Recently viewed",
    searchHelp: "Search ignores accents: “simic” finds “Šimić”.",
    groupSurname: "Surname", groupGeneration: "Generation", groupPlace: "Place", generation: "Generation {n}", unknownPlace: "Unknown place",
    soon: "Coming up", today: "Today", onThisDay: "On this day", birthdayIn: "birthday in {n} d", birthdayToday: "birthday today! 🎉",
    turns: "turns {n}", yearsAgo: "{n} years ago", nothingSoon: "No birthdays in the next 30 days.",
    whoAmI: "Who am I in the tree?", whoAmIHint: "Every profile then shows how you are related.",
    language: "Language", textSize: "Text size", textNormal: "Normal", textLarge: "Large",
    theme: "Appearance", themeAuto: "Automatic", themeLight: "Light", themeDark: "Dark",
    device: "This device", deviceRemembered: "This device is remembered for 30 days.", deviceNotRemembered: "This device is not remembered.",
    forgetDevice: "Forget device", lockNow: "Lock now",
    aboutTitle: "About this prototype", aboutText: "A trial version with a fictional family. Nothing is saved except settings on this device.",
    you: "You", showInTree: "In tree", share: "Share", suggest: "Suggest a fix", edit: "Edit",
    linkCopied: "Link copied.", suggestToast: "In the real app this opens the suggestion form.",
    editToast: "Inline profile editing arrives in phase 3.", lockedToast: "Locked.", forgotToast: "Device forgotten.",
    howRelated: "How are we related?", sideFather: "father's side", sideMother: "mother's side", notRelated: "No connection found in the tree.",
    born: "Born", died: "Died", occupation: "Occupation", livesIn: "Lives in", lived: "Lived in", birthName: "née {n}",
    story: "Story", lifePath: "Life", family: "Family", photos: "Photos ({n}/5)",
    parents: "Parents", partners: "Partner", siblings: "Siblings", children: "Children",
    ageAlive: "{n} yrs", ageDead: "aged {n}", approx: "c.",
    ev_birth: "Born", ev_death: "Died", ev_marriage: "Married {n}", ev_residence: "Residence",
    ev_move: "Moved", ev_occupation: "Work: {v}", ev_education: "Education: {v}", ev_child: "Child born: {n}",
    close: "Close", openProfile: "Full profile", keyboardHint: "Keys: / search · ←↑→↓ move · Esc close",
    storyDot: "has a story", deceased: "deceased"
  },
  de: {
    appTitle: "Stammbaum", prototype: "Prototyp · erfundene Familie",
    password: "Familienpasswort", passwordHint: "Prototyp: beliebige Eingabe", unlock: "Entsperren", unlocking: "Entsperre…",
    rememberDevice: "Dieses Gerät merken", rememberHint: "Beim nächsten Mal öffnet es sofort, ohne Passwort.",
    navTree: "Baum", navSearch: "Suche", navPeople: "Personen", navMe: "Ich",
    modeFamily: "Familie", modeAncestors: "Vorfahren", modeDescendants: "Nachkommen",
    zoomIn: "Vergrößern", zoomOut: "Verkleinern", center: "Zentrieren", goMe: "Zu mir",
    searchPlaceholder: "Name, Nachname, Ort, Beruf…", searchEmpty: "Keine Treffer für „{q}“.", recent: "Zuletzt angesehen",
    searchHelp: "Die Suche ignoriert Akzente: „simic“ findet „Šimić“.",
    groupSurname: "Nachname", groupGeneration: "Generation", groupPlace: "Ort", generation: "{n}. Generation", unknownPlace: "Unbekannter Ort",
    soon: "Demnächst", today: "Heute", onThisDay: "An diesem Tag", birthdayIn: "Geburtstag in {n} T.", birthdayToday: "hat heute Geburtstag! 🎉",
    turns: "wird {n}", yearsAgo: "vor {n} Jahren", nothingSoon: "Keine Geburtstage in den nächsten 30 Tagen.",
    whoAmI: "Wer bin ich im Baum?", whoAmIHint: "Jedes Profil zeigt dann, wie ihr verwandt seid.",
    language: "Sprache", textSize: "Textgröße", textNormal: "Normal", textLarge: "Groß",
    theme: "Darstellung", themeAuto: "Automatisch", themeLight: "Hell", themeDark: "Dunkel",
    device: "Dieses Gerät", deviceRemembered: "Dieses Gerät ist 30 Tage gemerkt.", deviceNotRemembered: "Dieses Gerät ist nicht gemerkt.",
    forgetDevice: "Gerät vergessen", lockNow: "Jetzt sperren",
    aboutTitle: "Über den Prototyp", aboutText: "Testversion mit einer erfundenen Familie. Gespeichert werden nur Einstellungen auf diesem Gerät.",
    you: "Du", showInTree: "Im Baum", share: "Teilen", suggest: "Korrektur vorschlagen", edit: "Bearbeiten",
    linkCopied: "Link kopiert.", suggestToast: "In der echten App öffnet sich hier das Vorschlagsformular.",
    editToast: "Bearbeiten im Profil kommt in Phase 3.", lockedToast: "Gesperrt.", forgotToast: "Gerät vergessen.",
    howRelated: "Wie sind wir verwandt?", sideFather: "väterlicherseits", sideMother: "mütterlicherseits", notRelated: "Keine Verbindung im Baum gefunden.",
    born: "Geboren", died: "Gestorben", occupation: "Beruf", livesIn: "Wohnt in", lived: "Wohnte in", birthName: "geb. {n}",
    story: "Geschichte", lifePath: "Lebenslauf", family: "Familie", photos: "Fotos ({n}/5)",
    parents: "Eltern", partners: "Partner", siblings: "Geschwister", children: "Kinder",
    ageAlive: "{n} J.", ageDead: "mit {n} J.", approx: "ca.",
    ev_birth: "Geboren", ev_death: "Gestorben", ev_marriage: "Heirat mit {n}", ev_residence: "Wohnort",
    ev_move: "Umzug", ev_occupation: "Beruf: {v}", ev_education: "Ausbildung: {v}", ev_child: "Kind geboren: {n}",
    close: "Schließen", openProfile: "Ganzes Profil", keyboardHint: "Tasten: / Suche · ←↑→↓ bewegen · Esc schließen",
    storyDot: "hat eine Geschichte", deceased: "verstorben"
  }
};

let current = "hr";
export function setLang(lang) { current = LANGS.includes(lang) ? lang : "hr"; document.documentElement.lang = current; }
export function getLang() { return current; }
export function t(key, vars = {}) {
  const text = dict[current][key] ?? dict.hr[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
}
/** Localized value: plain strings pass through, {hr,en,de} objects pick the current language. */
export function lv(value) {
  if (value == null) return "";
  return typeof value === "string" ? value : value[current] ?? value.hr ?? "";
}

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
};
export function parseDate(text) {
  if (!text) return null;
  const approx = text.startsWith("~");
  const [y, m, d] = text.replace("~", "").split("-").map(Number);
  return { y, m: m || null, d: d || null, approx };
}
export function formatDate(text) {
  const date = parseDate(text);
  if (!date) return "";
  let out;
  if (!date.m) out = String(date.y) + (current === "hr" ? "." : "");
  else if (current === "hr") out = `${date.d}. ${date.m}. ${date.y}.`;
  else if (current === "de") out = `${String(date.d).padStart(2, "0")}.${String(date.m).padStart(2, "0")}.${date.y}`;
  else out = `${date.d} ${MONTHS.en[date.m - 1]} ${date.y}`;
  return date.approx ? t("approx") + " " + out : out;
}
