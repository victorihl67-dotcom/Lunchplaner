import { INGREDIENTS, RECIPES, STORES, PANTRY_OPTIONS, DEFAULT_PANTRY, DEVICES, DEFAULT_DEVICES, deviceCheck } from "./data.js";
import * as sync from "./sync.js";
import { matchIngredient, extractIngredients, ingredientSuggestions, fridgeAnalysis, costOf, compareStores, budgetPlan, fmtAmount, euro } from "./planner.js";

export const VERSION = "1.7.0";
const KEY = "lunchplaner:v1";

// ---------- Zustand ----------
const defaults = {
  fridge: [], // {name, id|null}
  fridgeOpts: { days: 3, persons: 1, diet: "all", store: "aldi" },
  budgetOpts: { days: 5, persons: 1, budget: 30, diet: "all", store: "aldi", goal: "budget", seed: 1 },
  settings: { apiKey: "", pantry: [...DEFAULT_PANTRY], devices: [...DEFAULT_DEVICES] },
  checked: {},
  favorites: [], // {key, kind: "recipe", id} oder {key, kind: "ai", meal}
  favChecked: {},
  view: "home",
};
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s) return structuredClone(defaults);
    return { ...structuredClone(defaults), ...s,
      fridgeOpts: { ...defaults.fridgeOpts, ...s.fridgeOpts },
      budgetOpts: { ...defaults.budgetOpts, ...s.budgetOpts },
      settings: migrateSettings({ ...defaults.settings, ...s.settings }) };
  } catch { return structuredClone(defaults); }
}
function migrateSettings(st) {
  // Version 1.0 hatte nur einen Schalter "Grundvorrat ja/nein"
  if ("staples" in st) {
    if (st.staples === false) st.pantry = [];
    st.staples = undefined;
  }
  return st;
}
// Was mit dem Profil synchronisiert wird (ohne API-Key und aktuelle Ansicht)
const syncData = () => ({ ...state, view: undefined, settings: { ...state.settings, apiKey: undefined } });
const save = () => {
  localStorage.setItem(KEY, JSON.stringify(state));
  sync.schedulePush(syncData);
};
function applyRemote(data) {
  const apiKey = state.settings.apiKey;
  localStorage.setItem(KEY, JSON.stringify({ ...data, view: state.view, settings: { ...data.settings, apiKey } }));
  location.reload();
}

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), ms);
}

// ---------- Navigation ----------
function go(view) {
  state.view = view;
  save();
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
  $$(".tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.go === view));
  window.scrollTo({ top: 0 });
  if (view === "fridge") updateAiHint();
}
$$("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));

// ---------- Installation ----------
const isStandalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ua = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);

function showOS(os) {
  $$("[data-os]").forEach((b) => b.classList.toggle("active", b.dataset.os === os));
  $$("[data-os-steps]").forEach((d) => d.classList.toggle("active", d.dataset.osSteps === os));
}
$$("[data-os]").forEach((b) => b.addEventListener("click", () => showOS(b.dataset.os)));
showOS(isIOS ? "ios" : isAndroid ? "android" : "desktop");
if (isStandalone) {
  $("#install-card").classList.add("hidden");
  $("#installed-card").classList.remove("hidden");
}

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $("#install-btn").classList.remove("hidden");
});
$("#install-btn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $("#install-btn").classList.add("hidden");
});
window.addEventListener("appinstalled", () => toast("Installiert! Du findest die App jetzt auf dem Homebildschirm."));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// ---------- Gemeinsame Formular-Teile ----------
const DIETS = { all: "Alles", veg: "Vegetarisch", vegan: "Vegan", nofish: "Kein Fisch" };
$$(".diet-select").forEach((s) => (s.innerHTML = Object.entries(DIETS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")));
$$(".store-select").forEach((s) => (s.innerHTML = Object.entries(STORES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")));
$("#ing-list").innerHTML = ingredientSuggestions().map((i) => `<option value="${esc(i.name)}">`).join("");

$$(".stepper").forEach((st) => {
  const input = $(`#${st.dataset.target}`);
  const [minus, plus] = $$("button", st);
  const clamp = (v) => Math.min(+input.max, Math.max(+input.min, v));
  minus.addEventListener("click", () => { input.value = clamp(+input.value - 1); input.dispatchEvent(new Event("change")); });
  plus.addEventListener("click", () => { input.value = clamp(+input.value + 1); input.dispatchEvent(new Event("change")); });
});

function bindOpts(prefix, opts, fields) {
  for (const f of fields) {
    const el = $(`#${prefix}-${f}`);
    el.value = opts[f];
    el.addEventListener("change", () => {
      opts[f] = el.type === "number" ? Math.max(+el.min || 0, +el.value || 0) : el.value;
      save();
    });
  }
}
bindOpts("f", state.fridgeOpts, ["days", "persons", "diet", "store"]);
bindOpts("b", state.budgetOpts, ["days", "persons", "budget", "diet", "store", "goal"]);

// ---------- Kühlschrank: Zutaten ----------
function addItems(names, source = "manual") {
  let added = 0;
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    const id = matchIngredient(name);
    const exists = state.fridge.some((x) => (id && x.id === id) || x.name.toLowerCase() === name.toLowerCase());
    if (exists) continue;
    state.fridge.push({ name: id && source === "manual" ? INGREDIENTS[id].name : name, id });
    added++;
  }
  save();
  renderChips();
  return added;
}

function renderChips() {
  const el = $("#chips");
  el.innerHTML = state.fridge.map((x, i) =>
    `<span class="chip ${x.id ? "" : "unknown"}" title="${x.id ? "" : "Nicht in der Rezeptsammlung, wird nur bei „Mit KI planen“ berücksichtigt"}">${esc(x.name)}<button aria-label="${esc(x.name)} entfernen" data-rm="${i}">×</button></span>`
  ).join("") || `<p class="muted small">Noch nichts eingetragen.</p>`;
  $("#clear-fridge").classList.toggle("hidden", state.fridge.length === 0);
}
$("#chips").addEventListener("click", (e) => {
  const i = e.target.dataset.rm;
  if (i === undefined) return;
  state.fridge.splice(+i, 1);
  save();
  renderChips();
});
$("#clear-fridge").addEventListener("click", () => {
  state.fridge = [];
  save();
  renderChips();
  $("#fridge-results").innerHTML = "";
});
$("#add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#add-input");
  addItems(input.value.split(/[,;\n]| und /i));
  input.value = "";
});

const syncClearX = () => $("#add-clear").classList.toggle("hidden", !$("#add-input").value);
$("#add-input").addEventListener("input", syncClearX);
$("#add-form").addEventListener("submit", () => setTimeout(syncClearX));
$("#add-clear").addEventListener("click", () => {
  if (rec) rec.abort();
  $("#add-input").value = "";
  syncClearX();
  $("#add-input").focus();
});

// ---------- Kühlschrank: Spracheingabe ----------
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
const micStatus = (html) => {
  const el = $("#mic-status");
  el.innerHTML = html || "";
  el.classList.toggle("hidden", !html);
};
const KEYBOARD_TIP = "Tipp: Tipp ins Eingabefeld und nutze das 🎤 auf deiner Tastatur, das funktioniert auf jedem Handy.";
$("#mic-btn").addEventListener("click", () => {
  if (rec) { rec.stop(); return; }
  const iosApp = /iP(hone|ad|od)/.test(navigator.userAgent) && (navigator.standalone || matchMedia("(display-mode: standalone)").matches);
  if (iosApp) {
    micStatus("In der Homebildschirm-App erlaubt Apple keine Spracherkennung. Nutze stattdessen das 🎤 unten auf deiner Tastatur und sag z. B. „Eier, Paprika und Nudeln“, dann tipp auf ＋.");
    $("#add-input").focus();
    return;
  }
  if (!Speech) {
    micStatus(`Dein Browser kann hier keine Sprache erkennen. ${KEYBOARD_TIP}`);
    $("#add-input").focus();
    return;
  }
  const btn = $("#mic-btn");
  const input = $("#add-input");
  let finalText = "";
  rec = new Speech();
  rec.lang = "de-DE";
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  rec.onstart = () => {
    btn.classList.add("listening");
    micStatus("Ich höre zu … sag z. B. „Eier, Paprika und Nudeln“. Nochmal tippen zum Beenden.");
  };
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += " " + t; else interim += t;
    }
    input.value = (finalText + " " + interim).trim();
    syncClearX();
  };
  rec.onerror = (e) => {
    const msg = {
      "not-allowed": "Mikrofon nicht erlaubt. Erlaube den Zugriff in den Einstellungen deines Browsers.",
      "service-not-allowed": "Spracherkennung ist hier gesperrt (passiert oft in der Homebildschirm-App auf dem iPhone).",
      "no-speech": "Ich habe nichts gehört. Versuch es nochmal etwas lauter.",
      "audio-capture": "Kein Mikrofon gefunden.",
      "network": "Für die Spracherkennung braucht dein Gerät Internet.",
    }[e.error];
    if (e.error !== "aborted") micStatus(`${msg || "Spracherkennung hat nicht geklappt."} ${e.error === "no-speech" ? "" : KEYBOARD_TIP}`);
    finalText = finalText || "";
  };
  rec.onend = () => {
    btn.classList.remove("listening");
    rec = null;
    const text = (finalText || input.value).trim();
    syncClearX();
    if (!text) return;
    const names = extractIngredients(text);
    const n = addItems(names);
    input.value = "";
    syncClearX();
    micStatus(names.length
      ? `Verstanden: „${esc(text)}“ → ${n} neu hinzugefügt. Falsches einfach mit × entfernen.`
      : `Verstanden: „${esc(text)}“, aber keine Lebensmittel erkannt. Versuch es nochmal.`);
  };
  try { rec.start(); } catch { rec = null; micStatus(`Spracherkennung ließ sich nicht starten. ${KEYBOARD_TIP}`); }
});

// ---------- Kühlschrank: Foto ----------
async function handlePhoto(file) {
  if (!file) return;
  const status = $("#photo-status");
  if (!state.settings.apiKey) {
    status.innerHTML = `Für die Foto-Erkennung brauchst du einen API-Key. <a href="#" data-goto-settings>Jetzt eintragen</a>, oder tippe die Zutaten einfach unten ein.`;
    return;
  }
  status.innerHTML = `<span class="spinner"></span> Foto wird analysiert …`;
  try {
    const { resizeImage, analyzeFridgePhoto } = await import("./ai.js");
    const b64 = await resizeImage(file);
    const items = await analyzeFridgePhoto(state.settings.apiKey, b64);
    const names = items.map((x) => (x.id !== "andere" && INGREDIENTS[x.id] ? INGREDIENTS[x.id].name : x.name));
    const n = addItems(names, "photo");
    status.textContent = items.length
      ? `${items.length} Lebensmittel erkannt, ${n} neu hinzugefügt. Prüf die Liste und ergänze, was fehlt.`
      : "Auf dem Foto wurde nichts Essbares erkannt. Versuch es mit mehr Licht oder näher dran.";
  } catch (e) {
    const { friendlyError } = await import("./ai.js").catch(() => ({ friendlyError: (x) => x.message }));
    status.textContent = "Fehler: " + friendlyError(e);
  }
}
$("#photo-camera").addEventListener("change", (e) => { handlePhoto(e.target.files[0]); e.target.value = ""; });
$("#photo-file").addEventListener("change", (e) => { handlePhoto(e.target.files[0]); e.target.value = ""; });
document.addEventListener("click", (e) => {
  if (e.target.matches("[data-goto-settings]")) { e.preventDefault(); go("settings"); $("#api-key").focus(); }
});

function updateAiHint() {
  $("#fridge-ai-hint").innerHTML = state.settings.apiKey
    ? "„Mit KI planen“ erfindet passende Gerichte frei, auch mit Zutaten, die nicht in der eingebauten Sammlung sind (kostet ein paar Cent)."
    : `„Mit KI planen“ braucht einen API-Key (<a href="#" data-goto-settings>Einstellungen</a>). Ohne Key nutzt die App die eingebaute Rezeptsammlung.`;
}

// ---------- Rendering-Helfer ----------
function ingList(recipe, persons, haveSet) {
  return Object.entries(recipe.ing).map(([id, amt]) => {
    const ing = INGREDIENTS[id];
    const have = haveSet?.has(id) || state.settings.pantry.includes(id);
    const note = haveSet ? (have ? " ✓" : recipe.opt.has(id) ? " <span class='muted'>(optional)</span>" : " <span class='muted'>(kaufen)</span>") : "";
    return `<li>${fmtAmount(amt * persons, ing.unit)} ${esc(ing.name)}${note}</li>`;
  }).join("");
}

function pantryNote() {
  const n = state.settings.pantry.length;
  return n ? `Dein Grundvorrat (${n} Sachen, siehe Einstellungen) ist als vorhanden angenommen.` : "";
}

function recipeCard(r, { persons, haveSet, label, extra = "" }) {
  const dev = deviceCheck(r, state.settings.devices);
  const devTag = dev.via && dev.via !== "herd" ? ` · ${DEVICES[dev.via].emoji} ${DEVICES[dev.via].name.split(" /")[0]}` : "";
  return `<details class="recipe">
    <summary>
      ${favBtn("recipe:" + r.id)}
      <span class="emoji">${r.emoji}</span>
      <span>${label ? `<span class="day-label">${label}</span><br>` : ""}<span class="title">${esc(r.name)}</span>
      <br><span class="meta">⏱ ${r.time} Min${r.veg ? " · 🌱" : ""}${devTag}</span>${extra}</span>
    </summary>
    <div class="body">
      <b>Zutaten (${persons} ${persons === 1 ? "Person" : "Personen"})</b>
      <ul>${ingList(r, persons, haveSet)}</ul>
      <b>Zubereitung</b>
      <ol>${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      ${dev.tip ? `<p class="tip">💡 ${esc(dev.tip)}</p>` : ""}
    </div>
  </details>`;
}

function shoppingList(items, listKey) {
  const checked = (state.checked[listKey] ||= {});
  const total = items.reduce((s, i) => s + i.price, 0);
  return `<ul class="shop" data-list="${listKey}">
    ${items.map((i) => `<li class="${checked[i.id] ? "done" : ""}">
      <input type="checkbox" data-item="${i.id}" ${checked[i.id] ? "checked" : ""} aria-label="${esc(i.name)} abhaken">
      <span class="name">${esc(i.name)}<span class="qty">${i.packs}× ${fmtAmount(i.pack, i.unit)} (brauchst ${fmtAmount(i.amount, i.unit)})</span></span>
      <span class="price">${euro(i.price)}</span>
    </li>`).join("")}
  </ul>
  <div class="total"><span>Geschätzt gesamt</span><span>${euro(total)}</span></div>`;
}
function compareCard(compare, storeId, note = "") {
  if (!compare.length || compare.every((c) => c.total === 0)) return "";
  const cheapest = compare[0];
  const sel = compare.find((c) => c.id === storeId);
  const diff = sel && sel.id !== cheapest.id ? sel.total - cheapest.total : 0;
  return `<div class="card"><h3>🏪 Gleicher Einkauf in anderen Läden</h3><table class="compare">
    ${compare.map((c) => `<tr class="${c.id === storeId ? "sel" : ""}"><td>${c.name}${c.id === storeId ? " (gewählt)" : ""}${c.id === cheapest.id ? " 🏆" : ""}</td><td>${euro(c.total)}</td></tr>`).join("")}
  </table><p class="muted small">${diff > 0.05 ? `Bei ${cheapest.name} sparst du etwa ${euro(diff)}. ` : ""}Schätzwerte. Discounter (Aldi, Lidl) sind bei Eigenmarken fast immer am günstigsten.${note}</p></div>`;
}
document.addEventListener("change", (e) => {
  const cb = e.target;
  if (!cb.matches(".shop[data-list] input[type=checkbox]")) return;
  const key = cb.closest(".shop").dataset.list;
  (state.checked[key] ||= {})[cb.dataset.item] = cb.checked;
  cb.closest("li").classList.toggle("done", cb.checked);
  save();
});

// ---------- Favoriten ----------
let lastAiMeals = [];
const isFav = (key) => state.favorites.some((f) => f.key === key);
function favBtn(key, aiIndex) {
  const on = isFav(key);
  return `<button class="fav ${on ? "on" : ""}" data-fav="${esc(key)}" ${aiIndex !== undefined ? `data-ai="${aiIndex}"` : ""} aria-label="${on ? "Aus Favoriten entfernen" : "Zu Favoriten"}">${on ? "♥" : "♡"}</button>`;
}
function toggleFav(key, aiIndex) {
  if (isFav(key)) {
    state.favorites = state.favorites.filter((f) => f.key !== key);
    delete state.favChecked[key];
    toast("Aus den Favoriten entfernt.");
  } else if (key.startsWith("recipe:")) {
    state.favorites.unshift({ key, kind: "recipe", id: key.slice(7) });
    toast("❤️ Auf der Startseite angepinnt.");
  } else {
    const meal = lastAiMeals[aiIndex];
    if (!meal) return;
    state.favorites.unshift({ key, kind: "ai", meal });
    toast("❤️ Auf der Startseite angepinnt.");
  }
  save();
  $$(`[data-fav="${CSS.escape(key)}"]`).forEach((b) => {
    const on = isFav(key);
    b.classList.toggle("on", on);
    b.textContent = on ? "♥" : "♡";
  });
  renderFavorites();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-fav]");
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  toggleFav(b.dataset.fav, b.dataset.ai !== undefined ? +b.dataset.ai : undefined);
});

function favInfo(f) {
  if (f.kind === "recipe") {
    const r = RECIPES.find((x) => x.id === f.id);
    return r && { name: r.name, emoji: r.emoji, time: r.time, recipe: r };
  }
  return { name: f.meal.name, emoji: f.meal.emoji || "🍽️", time: f.meal.minutes, meal: f.meal };
}

function renderFavorites() {
  const box = $("#favorites");
  const items = state.favorites.map((f) => ({ f, info: favInfo(f) })).filter((x) => x.info);
  box.classList.toggle("hidden", !items.length);
  $("#fav-list").innerHTML = items.map(({ f, info }) => `
    <button class="fav-card" data-open-fav="${esc(f.key)}">
      <span class="emoji">${esc(info.emoji)}</span>
      <span class="fav-name">${esc(info.name)}</span>
      <span class="meta">⏱ ${+info.time || "?"} Min</span>
    </button>`).join("");
}

let favPersons = 1;
function openFav(key) {
  const f = state.favorites.find((x) => x.key === key);
  const info = f && favInfo(f);
  if (!info) return;
  favPersons = favPersons || state.budgetOpts.persons || 1;
  const checked = (state.favChecked[key] ||= {});
  let items = [];
  let steps = [];
  let tip = "";
  if (info.recipe) {
    const r = info.recipe;
    const pantry = new Set(state.settings.pantry);
    items = Object.entries(r.ing).map(([id, amt]) => {
      const ing = INGREDIENTS[id];
      const opt = r.opt.has(id);
      return { id, label: ing.name, qty: fmtAmount(amt * favPersons, ing.unit) + (opt ? " · optional" : ""), pantry: pantry.has(id) };
    }).sort((a, b) => a.pantry - b.pantry);
    steps = r.steps;
    tip = deviceCheck(r, state.settings.devices).tip || "";
  } else {
    const m = info.meal;
    items = [...m.missing.map((x) => ({ id: "m:" + x, label: x, qty: "kaufen" })), ...m.uses.map((x) => ({ id: "u:" + x, label: x, qty: "hattest du da" }))];
    steps = m.steps;
  }
  $("#fav-dialog-body").innerHTML = `
    <div class="dlg-head">
      <span class="emoji big">${esc(info.emoji)}</span>
      <div><h3>${esc(info.name)}</h3><span class="meta">⏱ ${+info.time || "?"} Min</span></div>
    </div>
    ${info.recipe ? `<label class="dlg-persons">Personen
      <div class="stepper"><button type="button" data-p="-1">−</button><input value="${favPersons}" readonly><button type="button" data-p="1">+</button></div></label>` : ""}
    <h4>🧾 Einkaufsliste</h4>
    <ul class="shop" data-fav-list="${esc(key)}">
      ${items.map((i) => `<li class="${checked[i.id] || i.pantry ? "done" : ""}">
        <input type="checkbox" data-fitem="${esc(i.id)}" ${checked[i.id] || i.pantry ? "checked" : ""}>
        <span class="name">${esc(i.label)}<span class="qty">${esc(i.qty)}${i.pantry ? " · im Grundvorrat" : ""}</span></span>
      </li>`).join("")}
    </ul>
    <button class="link" data-reset-fav="${esc(key)}">Häkchen zurücksetzen</button>
    <h4>👩‍🍳 Zubereitung</h4>
    <ol class="steps">${steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
    ${tip ? `<p class="tip">💡 ${esc(tip)}</p>` : ""}
    <div class="actions">
      <button class="btn danger" data-fav="${esc(key)}" data-close-after>♥ Aus Favoriten entfernen</button>
      <button class="btn primary" data-close-dlg>Schließen</button>
    </div>`;
  const dlg = $("#fav-dialog");
  dlg.dataset.key = key;
  if (!dlg.open) dlg.showModal();
}
document.addEventListener("click", (e) => {
  const open = e.target.closest("[data-open-fav]");
  if (open) { favPersons = 0; openFav(open.dataset.openFav); return; }
  const dlg = $("#fav-dialog");
  if (e.target.closest("[data-close-dlg]") || e.target.closest("[data-close-after]") || e.target === dlg) { dlg.close(); return; }
  const p = e.target.closest("[data-p]");
  if (p) { favPersons = Math.min(8, Math.max(1, favPersons + +p.dataset.p)); openFav(dlg.dataset.key); return; }
  const reset = e.target.closest("[data-reset-fav]");
  if (reset) { state.favChecked[reset.dataset.resetFav] = {}; save(); openFav(reset.dataset.resetFav); }
}, true);
document.addEventListener("change", (e) => {
  const cb = e.target.closest("[data-fitem]");
  if (!cb) return;
  const key = cb.closest("[data-fav-list]").dataset.favList;
  (state.favChecked[key] ||= {})[cb.dataset.fitem] = cb.checked;
  cb.closest("li").classList.toggle("done", cb.checked);
  save();
});

// ---------- Kühlschrank: Auswertung ----------
$("#fridge-go").addEventListener("click", () => {
  const known = state.fridge.filter((x) => x.id).map((x) => x.id);
  const out = $("#fridge-results");
  if (!known.length) {
    out.innerHTML = `<div class="card warn">Trag erst ein paar Zutaten ein oder mach ein Foto.${state.fridge.length ? " Deine Einträge sind nicht in der Rezeptsammlung, probier „Mit KI planen“." : ""}</div>`;
    return;
  }
  const o = state.fridgeOpts;
  const res = fridgeAnalysis({ have: known, days: o.days, persons: o.persons, diet: o.diet, pantry: state.settings.pantry, devices: state.settings.devices, storeId: o.store });
  const haveSet = new Set(known);
  state.checked.fridge = {};
  save();

  let html = "";
  html += `<h3 class="section-title">✅ Sofort kochbar (${res.readyNow.length})</h3>`;
  html += res.readyNow.length
    ? res.readyNow.slice(0, 6).map((s) => recipeCard(s.recipe, { persons: o.persons, haveSet })).join("")
    : `<p class="muted">Mit dem, was da ist, geht noch kein ganzes Gericht. Schau bei „Fast kochbar“.</p>`;

  if (res.almost.length) {
    html += `<h3 class="section-title">🛒 Fast kochbar (1–2 Zutaten fehlen)</h3>`;
    html += res.almost.slice(0, 6).map((s) => recipeCard(s.recipe, {
      persons: o.persons, haveSet,
      extra: `<br>${s.missing.map((id) => `<span class="tag miss">+ ${esc(INGREDIENTS[id].name)}</span>`).join("")}`,
    })).join("");
  }

  html += `<h3 class="section-title">📅 Dein Plan für ${o.days} ${o.days === 1 ? "Tag" : "Tage"}</h3>`;
  html += res.plan.map((r, i) => recipeCard(r, { persons: o.persons, haveSet, label: `Tag ${i + 1}` })).join("");

  const store = STORES[o.store].name;
  if (res.shopping.items.length) {
    html += `<div class="card ok"><div class="summary">
      <div><b>${euro(res.shopping.total)}</b><span>geschätzt bei ${store}</span></div>
      <div><b>${res.shopping.items.length}</b><span>${res.shopping.items.length === 1 ? "Artikel" : "Artikel"} zu kaufen</span></div>
      <div><b>${euro(res.perMeal)}</b><span>pro Portion</span></div>
    </div></div>`;
    html += `<div class="card"><h3>🧾 Einkaufsliste für ${store}</h3>${shoppingList(res.shopping.items, "fridge")}
      <p class="muted small">Nur was dir für den Plan fehlt. Ganze Packungen gerechnet, Reste bleiben für später. ${pantryNote()}</p></div>`;
    html += compareCard(res.compare, o.store);
  } else {
    html += `<div class="card ok"><h3>🧾 Einkaufsliste</h3><p>Nichts! Du hast alles für den Plan. 🎉</p></div>`;
  }

  if (res.unused.length) {
    html += `<p class="muted small">Nicht im Plan verwendet: ${res.unused.map((id) => esc(INGREDIENTS[id].name)).join(", ")}.</p>`;
  }
  const unknown = state.fridge.filter((x) => !x.id);
  if (unknown.length) {
    html += `<p class="muted small">Nicht in der Rezeptsammlung: ${unknown.map((x) => esc(x.name)).join(", ")}. „Mit KI planen“ berücksichtigt auch diese.</p>`;
  }
  out.innerHTML = html;
  out.scrollIntoView({ behavior: "smooth", block: "start" });
});

$("#fridge-ai").addEventListener("click", async () => {
  const out = $("#fridge-results");
  if (!state.settings.apiKey) { go("settings"); toast("Bitte zuerst einen API-Key eintragen."); return; }
  if (!state.fridge.length) { out.innerHTML = `<div class="card warn">Trag erst ein paar Zutaten ein oder mach ein Foto.</div>`; return; }
  const btn = $("#fridge-ai");
  btn.disabled = true;
  out.innerHTML = `<div class="card"><span class="spinner"></span> Die KI plant deine Mahlzeiten … (dauert meist 15–40 Sekunden)</div>`;
  out.scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    const { aiFridgePlan } = await import("./ai.js");
    const o = state.fridgeOpts;
    const res = await aiFridgePlan(state.settings.apiKey, {
      items: state.fridge.map((x) => x.name), days: o.days, persons: o.persons, diet: o.diet,
      pantry: state.settings.pantry.map((id) => INGREDIENTS[id].name),
      devices: state.settings.devices.map((d) => DEVICES[d].name),
    });
    let html = `<h3 class="section-title">✨ KI-Plan für ${o.days} ${o.days === 1 ? "Tag" : "Tage"}</h3>`;
    lastAiMeals = res.meals;
    html += res.meals.map((m, i) => `<details class="recipe">
      <summary>${favBtn("ai:" + m.name, i)}<span class="emoji">${esc(m.emoji || "🍽️")}</span>
        <span><span class="day-label">Tag ${i + 1}</span><br><span class="title">${esc(m.name)}</span><br>
        <span class="meta">⏱ ${+m.minutes || "?"} Min</span><br>
        ${m.uses.map((u) => `<span class="tag have">${esc(u)}</span>`).join("")}${m.missing.map((u) => `<span class="tag miss">+ ${esc(u)}</span>`).join("")}</span>
      </summary>
      <div class="body"><b>Zubereitung</b><ol>${m.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
    </details>`).join("");
    const store = STORES[o.store].name;
    if (res.shopping.length) {
      // KI-Artikel mit der Preisliste abgleichen (je 1 Packung), Unbekanntes ohne Preis
      const need = {};
      const rows = res.shopping.map((it) => {
        const id = matchIngredient(it.name);
        if (id && !(id in need)) need[id] = INGREDIENTS[id].pack;
        return { ...it, id };
      });
      const priced = costOf(need, o.store);
      const priceOf = Object.fromEntries(priced.items.map((x) => [x.id, x.price]));
      const shown = new Set();
      const unpriced = rows.filter((r) => !r.id).length;
      html += `<div class="card ok"><div class="summary">
        <div><b>${euro(priced.total)}</b><span>geschätzt bei ${store}${unpriced ? "*" : ""}</span></div>
        <div><b>${rows.length}</b><span>Artikel zu kaufen</span></div>
        <div><b>${euro(priced.total / Math.max(1, o.days * o.persons))}</b><span>pro Portion</span></div>
      </div></div>`;
      html += `<div class="card"><h3>🧾 Einkaufsliste für ${store}</h3><ul class="shop" data-list="ai">${rows.map((r, i) => {
        const p = r.id && !shown.has(r.id) ? (shown.add(r.id), priceOf[r.id]) : null;
        return `<li><input type="checkbox" data-item="${i}" aria-label="${esc(r.name)} abhaken"><span class="name">${esc(r.name)}<span class="qty">${esc(r.amount)}</span></span><span class="price">${p != null ? euro(p) : "–"}</span></li>`;
      }).join("")}</ul>
        <div class="total"><span>Geschätzt gesamt</span><span>${euro(priced.total)}</span></div>
        <p class="muted small">Pro Artikel eine Packung gerechnet.${unpriced ? ` *${unpriced} ${unpriced === 1 ? "Artikel hat" : "Artikel haben"} keinen Preis in der App (–) und ${unpriced === 1 ? "ist" : "sind"} nicht in der Summe.` : ""}</p></div>`;
      html += compareCard(compareStores(need), o.store);
    } else {
      html += `<div class="card ok"><h3>🧾 Einkaufsliste</h3><p>Nichts! Du hast alles. 🎉</p></div>`;
    }
    if (res.tip) html += `<div class="card ok">💡 ${esc(res.tip)}</div>`;
    state.checked.ai = {};
    save();
    out.innerHTML = html;
  } catch (e) {
    const { friendlyError } = await import("./ai.js").catch(() => ({ friendlyError: (x) => x.message }));
    out.innerHTML = `<div class="card warn">Fehler: ${esc(friendlyError(e))}</div>`;
  } finally {
    btn.disabled = false;
  }
});

// ---------- Budget ----------
function renderBudget() {
  const o = state.budgetOpts;
  const res = budgetPlan({ days: o.days, persons: o.persons, budget: o.budget, diet: o.diet, pantry: state.settings.pantry, devices: state.settings.devices, storeId: o.store, seed: o.seed, goal: o.goal });
  if (res.empty) {
    $("#budget-results").innerHTML = `<div class="card warn">Mit deinen Küchengeräten und dieser Ernährung passt kein Rezept aus der Sammlung. Prüf die Geräte in den Einstellungen.</div>`;
    return;
  }
  const store = STORES[o.store].name;
  const left = o.budget - res.shopping.total;
  let html = `<div class="card ${res.overBudget ? "warn" : "ok"}">
    <div class="summary">
      <div><b>${euro(res.shopping.total)}</b><span>geschätzt bei ${store}</span></div>
      <div><b>${euro(o.budget)}</b><span>dein Budget</span></div>
      <div><b>${euro(res.perMeal)}</b><span>pro Portion</span></div>
    </div>
    <p class="small" style="margin:10px 0 0">${res.overBudget
      ? `⚠️ Das sind etwa ${euro(-left)} über Budget. ${o.goal === "cheap" ? "Das ist schon der günstigste Plan, den die App findet. Versuch weniger Tage, einen Discounter oder „Alles“ bei Ernährung." : "Stell das Ziel auf „Möglichst billig“ oder wähl einen Discounter."}`
      : `👍 Passt ins Budget, etwa ${euro(left)} bleiben übrig.`}</p>
  </div>`;

  html += `<h3 class="section-title">📅 Dein Plan</h3>`;
  if (new Set(res.plan).size < res.plan.length) html += `<p class="muted small">Zu deinen Küchengeräten und deiner Ernährung passen nur wenige Rezepte, deshalb gibt es Wiederholungen.</p>`;
  html += res.plan.map((r, i) => recipeCard(r, { persons: o.persons, label: `Tag ${i + 1}` })).join("");
  html += `<button id="budget-reroll" class="btn" style="width:100%;margin-bottom:14px">🎲 Andere Gerichte vorschlagen</button>`;

  html += `<div class="card"><h3>🧾 Einkaufsliste für ${store}</h3>${shoppingList(res.shopping.items, "budget")}
    <p class="muted small">Ganze Packungen gerechnet, Reste bleiben für später. ${pantryNote()}</p></div>`;

  html += compareCard(res.compare, o.store);

  $("#budget-results").innerHTML = html;
  $("#budget-reroll").addEventListener("click", () => {
    o.seed = (o.seed || 1) + 1;
    state.checked.budget = {};
    save();
    renderBudget();
  });
}
$("#budget-go").addEventListener("click", () => {
  state.checked.budget = {};
  state.budgetOpts.seed = 1;
  save();
  renderBudget();
  $("#budget-results").scrollIntoView({ behavior: "smooth", block: "start" });
});

// ---------- Einstellungen ----------
$("#api-key").value = state.settings.apiKey;
function keyStatus() {
  $("#api-key-status").textContent = state.settings.apiKey ? "✓ Key ist gespeichert (nur auf diesem Gerät)." : "Kein Key gespeichert. Die App funktioniert trotzdem, nur ohne Foto-Erkennung.";
}
keyStatus();
$("#api-key-save").addEventListener("click", () => {
  const v = $("#api-key").value.trim();
  if (v && !v.startsWith("sk-ant-")) { toast("Das sieht nicht wie ein Anthropic-Key aus (beginnt mit sk-ant-)."); return; }
  state.settings.apiKey = v;
  save();
  keyStatus();
  toast(v ? "API-Key gespeichert." : "API-Key entfernt.");
});
function checkList(el, options, selected, onChange) {
  el.innerHTML = options.map(([id, label]) =>
    `<label class="check"><input type="checkbox" value="${id}" ${selected.includes(id) ? "checked" : ""}><span>${label}</span></label>`).join("");
  el.addEventListener("change", () => onChange($$("input:checked", el).map((i) => i.value)));
}
checkList($("#pantry"), PANTRY_OPTIONS.map((id) => [id, esc(INGREDIENTS[id].name)]), state.settings.pantry, (v) => {
  state.settings.pantry = v;
  save();
});
checkList($("#devices"), Object.entries(DEVICES).map(([id, d]) => [id, `${d.emoji} ${esc(d.name)}`]), state.settings.devices, (v) => {
  state.settings.devices = v;
  save();
  if (!v.includes("herd") && !v.includes("thermomix")) toast("Ohne Herd oder Thermomix bleiben nur Ofen-Gerichte übrig.");
});

$("#export").addEventListener("click", () => {
  const data = { ...state, settings: { ...state.settings, apiKey: "" }, exportedAt: new Date().toISOString(), app: "lunchplaner" };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `lunchplaner-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Backup gespeichert (ohne API-Key).");
});
$("#import").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== "lunchplaner") throw new Error();
    const apiKey = state.settings.apiKey;
    localStorage.setItem(KEY, JSON.stringify({ ...data, settings: { ...data.settings, apiKey } }));
    location.reload();
  } catch {
    toast("Das ist keine gültige Lunchplaner-Backup-Datei.");
  }
});
$("#reset").addEventListener("click", async () => {
  if (!confirm("Wirklich alle Daten auf diesem Gerät löschen (inkl. API-Key)? Dein Profil auf dem Server bleibt erhalten.")) return;
  await sync.signOut();
  localStorage.removeItem(KEY);
  location.reload();
});
$("#version").textContent = VERSION;

// ---------- Profil ----------
function renderProfile(msg = "") {
  const s = sync.session();
  $("#profile-out").classList.toggle("hidden", !!s);
  $("#profile-in").classList.toggle("hidden", !s);
  $("#profile-chip").textContent = s ? `👤 ${s.name}` : "👤 Anmelden";
  if (s) $("#p-who").textContent = s.name;
  $("#p-status").textContent = msg;
}
let submitMode = "login";
$$("#profile-form [data-mode]").forEach((b) => b.addEventListener("click", () => (submitMode = b.dataset.mode)));
$("#profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#p-name").value.trim();
  const pin = $("#p-pin").value.trim();
  if (!/^\d{4,8}$/.test(pin)) { renderProfile("Die PIN muss aus 4 bis 8 Ziffern bestehen."); return; }
  $$("#profile-form button").forEach((b) => (b.disabled = true));
  const slow = setTimeout(() => renderProfile("Der Server wacht gerade auf, das kann bis zu einer Minute dauern …"), 4000);
  renderProfile("Verbinde …");
  try {
    const remote = await sync.signIn(submitMode, name, pin, syncData());
    $("#p-pin").value = "";
    if (remote) { applyRemote(remote); return; }
    renderProfile(submitMode === "register" ? "Profil angelegt, deine Daten sind gespeichert." : "Angemeldet.");
    toast(`Hallo ${sync.session().name}!`);
  } catch (err) {
    renderProfile(err.message);
  } finally {
    clearTimeout(slow);
    $$("#profile-form button").forEach((b) => (b.disabled = false));
  }
});
$("#p-logout").addEventListener("click", async () => {
  await sync.signOut();
  renderProfile("Abgemeldet. Deine Daten bleiben auf diesem Handy.");
});
$("#p-delete").addEventListener("click", async () => {
  if (!confirm("Profil und alle gespeicherten Daten auf dem Server löschen? Auf diesem Handy bleibt alles erhalten.")) return;
  try { await sync.deleteAccount(); renderProfile("Profil gelöscht."); }
  catch (err) { renderProfile(err.message); }
});
sync.onSyncStatus((st, msg) => {
  $("#p-sync").textContent = st === "pending" ? "Speichert …" : st === "ok" ? "✓ Gespeichert" : `⚠️ Nicht gespeichert: ${msg}`;
});
renderProfile();
if (sync.session()) {
  sync.pullIfNewer().then((remote) => remote && applyRemote(remote)).catch(() => {});
}

// ---------- Start ----------
renderChips();
renderFavorites();
go(state.view || "home");
