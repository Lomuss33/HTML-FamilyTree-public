// Runs before the first paint (a plain blocking script in <head>): applies the saved language,
// theme and text size so the page never flashes in the wrong language or colours, and when this
// device remembers the password it shows a quiet loading screen instead of the lock screen.
(function () {
  var root = document.documentElement;
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function json(key) { try { var v = read("family-" + key); return v === null ? null : JSON.parse(v); } catch (e) { return null; } }
  var lang = read("family-lang");
  if (["hr", "en", "de"].indexOf(lang) < 0) lang = "hr";
  root.lang = lang;
  // Light, dark or automatic (data-theme, absent for automatic) and a style (data-palette, absent for
  // Vivid) are separate choices. data-scheme is the light or dark that results, which the styles' dark
  // versions in app.css key on. Each style's background, light and dark, colours the status bar.
  var backgrounds = { vivid: ["#ffffff", "#000000"], vintage: ["#f7f3ea", "#15171d"], vaporwave: ["#f4f1fb", "#0d0b1a"] };
  var deviceDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function paint() {
    var mode = root.dataset.theme, bg = backgrounds[root.dataset.palette] || backgrounds.vivid;
    var dark = mode === "dark" || (mode !== "light" && !!(deviceDark && deviceDark.matches));
    root.dataset.scheme = dark ? "dark" : "light";
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].content = bg[(mode ? dark : metas[i].media.indexOf("dark") >= 0) ? 1 : 0];
  }
  window.familyPaint = paint;
  var mode = json("theme"), style = json("look");
  if (mode === "light" || mode === "dark") root.dataset.theme = mode;
  if (style === "vintage" || style === "vaporwave") root.dataset.palette = style;
  paint();
  if (deviceDark) {
    if (deviceDark.addEventListener) deviceDark.addEventListener("change", paint);
    else if (deviceDark.addListener) deviceDark.addListener(paint);
  }
  var text = json("text");
  if (text) root.dataset.text = text;
  var tips = json("tips");
  if (tips) root.dataset.tips = tips;
  document.title = { hr: "Obiteljsko stablo", en: "Family tree", de: "Familienbaum" }[lang];
  // Hidden until app.js has translated the page; a safety timer reveals it whatever happens.
  root.dataset.booting = "1";
  var manual = false;
  try { manual = sessionStorage.getItem("family-manual-lock") === "1"; } catch (e) { /* optional */ }
  var until = Number(read("family-remembered-until") || 0);
  if (!manual && until > Date.now()) root.dataset.boot = "unlocking";
  setTimeout(function () { delete root.dataset.booting; }, 2500);
  setTimeout(function () { delete root.dataset.boot; }, 20000);
})();
