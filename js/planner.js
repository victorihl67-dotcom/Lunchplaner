import { INGREDIENTS, RECIPES, STORES, deviceCheck } from "./data.js";

const norm = (s) =>
  s.toLowerCase().trim()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9 ]/g, "");

// Freitext -> Zutaten-ID (oder null)
const LOOKUP = new Map();
for (const [id, ing] of Object.entries(INGREDIENTS)) {
  LOOKUP.set(norm(id), id);
  LOOKUP.set(norm(ing.name), id);
  for (const s of ing.syn) LOOKUP.set(norm(s), id);
}

export function matchIngredient(text) {
  const n = norm(text);
  if (!n) return null;
  if (LOOKUP.has(n)) return LOOKUP.get(n);
  // Plural/Teilwörter: "rote zwiebeln", "frische champignons"
  for (const [key, id] of LOOKUP) {
    if (key.length >= 4 && (n.includes(key) || key.includes(n) && n.length >= 4)) return id;
  }
  return null;
}

export function ingredientSuggestions() {
  return Object.entries(INGREDIENTS)
    .filter(([, i]) => !i.staple)
    .map(([id, i]) => ({ id, name: i.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
}

function usable(r, diet, devices) {
  return dietOk(r, diet) && deviceCheck(r, devices).ok;
}

function dietOk(r, diet) {
  if (diet === "veg") return r.veg;
  if (diet === "vegan") return r.vegan;
  if (diet === "nofish") return !r.fish;
  return true;
}

const isAvailable = (id, have, pantry) => have.has(id) || pantry.has(id);

// Kosten einer Bedarfsliste {id: menge} in einem Laden, gerundet auf ganze Packungen.
export function costOf(need, storeId) {
  const f = STORES[storeId]?.factor ?? 1;
  let total = 0;
  const items = [];
  for (const [id, amount] of Object.entries(need)) {
    const ing = INGREDIENTS[id];
    const packs = Math.max(1, Math.ceil(amount / ing.pack - 1e-9));
    const price = packs * ing.price * f;
    total += price;
    items.push({ id, name: ing.name, amount, unit: ing.unit, packs, pack: ing.pack, price });
  }
  items.sort((a, b) => a.name.localeCompare(b.name, "de"));
  return { total, items };
}

// Gleicher Einkauf in allen Läden, günstigster zuerst
export function compareStores(need) {
  return Object.keys(STORES)
    .map((id) => ({ id, name: STORES[id].name, total: costOf(need, id).total }))
    .sort((a, b) => a.total - b.total);
}

function addNeed(need, recipe, persons, skip) {
  const next = { ...need };
  for (const [id, amt] of Object.entries(recipe.ing)) {
    if (skip(id)) continue;
    next[id] = (next[id] || 0) + amt * persons;
  }
  return next;
}

// ---------- Modus 1: Kühlschrank ----------
export function fridgeAnalysis({ have, days, persons, diet, pantry, devices, storeId }) {
  const haveSet = new Set(have);
  const pantrySet = new Set(pantry);
  const pool = RECIPES.filter((r) => usable(r, diet, devices));
  const mainOf = (r) => Object.keys(r.ing).filter((id) => !pantrySet.has(id));

  const scored = pool.map((r) => {
    const main = mainOf(r);
    const used = main.filter((id) => haveSet.has(id));
    const missing = main.filter((id) => !haveSet.has(id) && !r.opt.has(id));
    return { recipe: r, used, missing };
  });

  const readyNow = scored.filter((s) => s.missing.length === 0 && s.used.length > 0)
    .sort((a, b) => b.used.length - a.used.length);
  const almost = scored.filter((s) => s.missing.length > 0 && s.missing.length <= 2 && s.used.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length || b.used.length - a.used.length);

  // Plan: erst was den Kühlschrank am meisten nutzt, dann was mit Zugekauftem weiter geht.
  const plan = [];
  const bought = new Set();
  const usedIds = new Set();
  const remaining = [...scored];
  for (let d = 0; d < days && remaining.length; d++) {
    let best = null;
    for (const s of remaining) {
      const r = s.recipe;
      const main = mainOf(r);
      const fromFridge = main.filter((id) => haveSet.has(id) && !usedIds.has(id)).length;
      const reuse = main.filter((id) => (haveSet.has(id) && usedIds.has(id)) || bought.has(id)).length;
      const miss = main.filter((id) => !haveSet.has(id) && !bought.has(id) && !r.opt.has(id)).length;
      const score = fromFridge * 3 + reuse * 1.5 - miss * 2;
      if (!best || score > best.score) best = { s, score };
    }
    const r = best.s.recipe;
    plan.push(r);
    remaining.splice(remaining.indexOf(best.s), 1);
    for (const id of Object.keys(r.ing)) {
      if (haveSet.has(id)) usedIds.add(id);
      else if (!r.opt.has(id)) bought.add(id);
    }
  }

  let need = {};
  for (const r of plan) need = addNeed(need, r, persons, (id) => isAvailable(id, haveSet, pantrySet) || r.opt.has(id));
  const shopping = costOf(need, storeId);
  const unused = have.filter((id) => !plan.some((r) => id in r.ing));

  return { readyNow, almost, plan, shopping, compare: compareStores(need), unused, perMeal: shopping.total / Math.max(1, days * persons) };
}

// ---------- Modus 2: Budget ----------
// goal "cheap": so günstig wie möglich. goal "budget": abwechslungsreich, Budget als Obergrenze.
export function budgetPlan({ days, persons, budget, diet, pantry, devices, storeId, seed = 1, goal = "budget" }) {
  const rand = mulberry32(seed * 7919);
  const pool = RECIPES.filter((r) => usable(r, diet, devices));
  if (!pool.length) return { plan: [], shopping: { total: 0, items: [] }, compare: [], overBudget: false, perMeal: 0, empty: true };
  const pantrySet = new Set(pantry);
  const skip = (id) => pantrySet.has(id);
  const plan = [];
  let need = {};
  let current = 0;
  const avail = [...pool];

  for (let d = 0; d < days; d++) {
    if (!avail.length) {
      const fresh = pool.filter((r) => !plan.slice(-3).includes(r));
      avail.push(...(fresh.length ? fresh : pool));
    }
    const cands = avail.map((r) => {
      const next = addNeed(need, r, persons, skip);
      return { r, next, marginal: costOf(next, storeId).total - current };
    }).sort((a, b) => a.marginal - b.marginal);

    let pick;
    if (goal === "cheap") {
      // Etwas Zufall unter den günstigsten, damit "Andere Gerichte" Abwechslung bringt
      const top = cands.slice(0, Math.min(3, cands.length));
      pick = top[Math.floor(rand() * top.length)];
    } else {
      // Was nach diesem Gericht übrig bleibt, muss für die restlichen Tage
      // (geschätzt mit dem günstigsten Grenzpreis) noch reichen.
      const restDays = days - d - 1;
      const reserve = restDays * cands[0].marginal * 0.9;
      const feasible = cands.filter((c) => current + c.marginal + reserve <= budget);
      if (feasible.length) {
        // Zufällig, leicht bevorzugt: Zutaten wiederverwenden (weniger Reste)
        const weights = feasible.map((c) => 1 / (0.5 + Math.max(0, c.marginal)));
        let x = rand() * weights.reduce((a, b) => a + b, 0);
        pick = feasible.find((c, i) => (x -= weights[i]) <= 0) || feasible[0];
      } else {
        pick = cands[0];
      }
    }
    plan.push(pick.r);
    need = pick.next;
    current = costOf(need, storeId).total;
    avail.splice(avail.indexOf(pick.r), 1);
  }

  const shopping = costOf(need, storeId);
  const compare = compareStores(need);
  return { plan, shopping, compare, overBudget: shopping.total > budget + 0.005, perMeal: shopping.total / Math.max(1, days * persons) };
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fmtAmount(amount, unit) {
  if (unit === "g" || unit === "ml") {
    if (amount >= 1000) return `${(amount / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} ${unit === "g" ? "kg" : "l"}`;
    return `${Math.round(amount)} ${unit}`;
  }
  return `${amount.toLocaleString("de-DE", { maximumFractionDigits: 1 })} ${unit}`;
}

export const euro = (n) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });

// Gesprochener/freier Text -> Liste von Zutaten-Namen
// "Ich habe zwei Eier, Paprika und noch etwas Käse" -> ["Eier", "Paprika", "Käse"]
const FILLER = new Set(("ich habe hab hatte wir haben es gibt gibts noch und oder sowie ausserdem auch dann da drin im "
  + "kuehlschrank vorrat ein eine einen einer eines zwei drei vier fuenf sechs sieben acht neun zehn halbe halber halbes "
  + "etwas bisschen paar ein paar viel viele wenig wenige rest reste packung packungen dose dosen glas glaeser flasche "
  + "becher beutel tuete stueck stk gramm g kilo kg liter l ml mit von der die das den dem des frische frischer frisches "
  + "frisch alte alter altes ganz ganze ganzen also ja so aeh oeh hm").split(" "));
const KEYS = [...LOOKUP.keys()].filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const KEY_RES = KEYS.map((k) => [new RegExp(`(^| )${esc(k)}(e|n|en|er|s|es)?(?= |$)`), LOOKUP.get(k)]);

export function extractIngredients(text) {
  const out = [];
  const seen = new Set();
  const pieces = String(text).toLowerCase()
    .split(/,|;|\n|\.| und | sowie | oder | ausserdem | außerdem | noch | dazu /);
  for (const piece of pieces) {
    let n = " " + norm(piece) + " ";
    const hits = [];
    for (const [re, id] of KEY_RES) {
      const m = n.match(re);
      if (!m) continue;
      hits.push([m.index, id]);
      n = n.slice(0, m.index) + " ".repeat(m[0].length) + n.slice(m.index + m[0].length);
    }
    hits.sort((a, b) => a[0] - b[0]);
    for (const [, id] of hits) if (!seen.has(id)) { seen.add(id); out.push(INGREDIENTS[id].name); }
    if (hits.length) continue;
    // Unbekanntes Lebensmittel: Füllwörter und Zahlen weg, Rest übernehmen
    const words = piece.trim().split(/\s+/).filter((w) => w && !/^\d+([.,]\d+)?$/.test(w) && !FILLER.has(norm(w)));
    if (words.length && words.length <= 3) {
      const name = words.join(" ");
      const key = norm(name);
      if (key.length >= 2 && !seen.has(key)) { seen.add(key); out.push(name.charAt(0).toUpperCase() + name.slice(1)); }
    }
  }
  return out;
}
