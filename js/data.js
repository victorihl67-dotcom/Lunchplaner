// Zutaten-Katalog und Rezeptsammlung.
// Preise: geschätzte Discounter-Preise (Stand Ende 2026) je Packung. Keine Live-Daten.

export const INGREDIENTS = {
  // Grundvorrat (staple: true) wird standardmäßig als vorhanden angenommen
  salz:        { name: "Salz", unit: "g", pack: 500, price: 0.39, staple: true, syn: [] },
  pfeffer:     { name: "Pfeffer", unit: "g", pack: 50, price: 0.99, staple: true, syn: [] },
  oel:         { name: "Öl", unit: "ml", pack: 1000, price: 1.99, staple: true, syn: ["olivenöl", "sonnenblumenöl", "rapsöl"] },
  zucker:      { name: "Zucker", unit: "g", pack: 1000, price: 0.99, staple: true, syn: [] },
  mehl:        { name: "Mehl", unit: "g", pack: 1000, price: 0.65, staple: true, syn: [] },
  bruehe:      { name: "Gemüsebrühe", unit: "g", pack: 150, price: 1.19, staple: true, syn: ["brühe", "bruehe", "boullion"] },
  gewuerze:    { name: "Gewürze (Paprika, Curry, Kräuter)", unit: "Pck", pack: 1, price: 0.99, staple: true, syn: ["curry", "currypulver", "paprikapulver", "oregano", "kräuter"] },
  tomatenmark: { name: "Tomatenmark", unit: "g", pack: 200, price: 0.69, staple: true, syn: [] },

  nudeln:      { name: "Nudeln", unit: "g", pack: 500, price: 0.89, syn: ["spaghetti", "penne", "fusilli", "pasta", "makkaroni", "farfalle"] },
  reis:        { name: "Reis", unit: "g", pack: 1000, price: 1.49, syn: ["basmati", "basmatireis", "langkornreis"] },
  kartoffeln:  { name: "Kartoffeln", unit: "g", pack: 2000, price: 2.49, syn: ["kartoffel", "erdäpfel"] },
  gnocchi:     { name: "Gnocchi", unit: "g", pack: 500, price: 1.29, syn: [] },
  toast:       { name: "Brot / Toast", unit: "g", pack: 500, price: 1.29, syn: ["brot", "toastbrot", "brötchen", "baguette"] },
  tortilla:    { name: "Tortilla-Wraps", unit: "Stk", pack: 8, price: 1.49, syn: ["wraps", "wrap", "tortillas"] },

  eier:        { name: "Eier", unit: "Stk", pack: 10, price: 2.29, syn: ["ei"] },
  milch:       { name: "Milch", unit: "ml", pack: 1000, price: 0.99, syn: [] },
  sahne:       { name: "Sahne", unit: "ml", pack: 200, price: 0.79, syn: ["schlagsahne", "kochsahne", "cremefine"] },
  butter:      { name: "Butter", unit: "g", pack: 250, price: 2.19, syn: [] },
  kaese:       { name: "Käse (gerieben)", unit: "g", pack: 200, price: 1.69, syn: ["käse", "gouda", "emmentaler", "reibekäse", "parmesan"] },
  feta:        { name: "Feta", unit: "g", pack: 200, price: 1.29, syn: ["hirtenkäse", "schafskäse"] },
  mozzarella:  { name: "Mozzarella", unit: "Stk", pack: 1, price: 0.79, syn: [] },
  joghurt:     { name: "Joghurt", unit: "g", pack: 500, price: 0.99, syn: ["naturjoghurt", "quark", "schmand", "saure sahne"] },

  hack:        { name: "Hackfleisch", unit: "g", pack: 500, price: 3.99, syn: ["hack", "hackfleisch", "rinderhack"] },
  haehnchen:   { name: "Hähnchenbrust", unit: "g", pack: 400, price: 4.99, syn: ["hähnchen", "huhn", "hühnchen", "chicken", "hähnchenbrust", "putenbrust", "pute"] },
  speck:       { name: "Speckwürfel", unit: "g", pack: 200, price: 1.79, syn: ["speck", "bacon", "schinkenwürfel"] },
  schinken:    { name: "Kochschinken", unit: "g", pack: 200, price: 1.49, syn: ["schinken"] },
  lachs:       { name: "Lachs (TK)", unit: "g", pack: 250, price: 3.99, syn: ["lachs", "fisch", "lachsfilet"] },
  thunfisch:   { name: "Thunfisch (Dose)", unit: "Dose", pack: 1, price: 1.29, syn: ["thunfisch"] },
  tofu:        { name: "Tofu", unit: "g", pack: 200, price: 1.79, syn: [] },

  linsen:      { name: "Rote Linsen", unit: "g", pack: 500, price: 1.49, syn: ["linsen"] },
  kichererbsen:{ name: "Kichererbsen (Dose)", unit: "Dose", pack: 1, price: 0.79, syn: ["kichererbsen"] },
  bohnen:      { name: "Kidneybohnen (Dose)", unit: "Dose", pack: 1, price: 0.69, syn: ["bohnen", "kidneybohnen"] },
  mais:        { name: "Mais (Dose)", unit: "Dose", pack: 1, price: 0.79, syn: ["mais"] },
  tomaten_dose:{ name: "Gehackte Tomaten (Dose)", unit: "g", pack: 400, price: 0.59, syn: ["dosentomaten", "passierte tomaten", "tomatendose", "gehackte tomaten", "pizzatomaten"] },
  kokosmilch:  { name: "Kokosmilch", unit: "ml", pack: 400, price: 1.29, syn: [] },
  sojasauce:   { name: "Sojasauce", unit: "ml", pack: 250, price: 1.29, syn: ["sojasoße", "soja sauce"] },
  pesto:       { name: "Pesto", unit: "g", pack: 190, price: 1.49, syn: [] },

  zwiebeln:    { name: "Zwiebeln", unit: "Stk", pack: 10, price: 1.29, syn: ["zwiebel"] },
  knoblauch:   { name: "Knoblauch", unit: "Zehe", pack: 10, price: 0.49, syn: [] },
  tomaten:     { name: "Tomaten", unit: "g", pack: 500, price: 1.49, syn: ["tomate", "cherrytomaten", "rispentomaten"] },
  paprika:     { name: "Paprika", unit: "Stk", pack: 3, price: 1.99, syn: [] },
  zucchini:    { name: "Zucchini", unit: "Stk", pack: 1, price: 0.79, syn: [] },
  moehren:     { name: "Möhren", unit: "g", pack: 1000, price: 0.99, syn: ["möhre", "karotten", "karotte", "mohrrüben"] },
  brokkoli:    { name: "Brokkoli", unit: "g", pack: 500, price: 1.49, syn: ["broccoli"] },
  spinat:      { name: "Spinat (TK)", unit: "g", pack: 450, price: 1.29, syn: ["spinat", "blattspinat"] },
  pilze:       { name: "Champignons", unit: "g", pack: 400, price: 1.79, syn: ["pilze", "champignon"] },
  gurke:       { name: "Gurke", unit: "Stk", pack: 1, price: 0.69, syn: ["salatgurke"] },
  salat:       { name: "Salat", unit: "Stk", pack: 1, price: 0.99, syn: ["eisbergsalat", "kopfsalat", "blattsalat"] },
  lauch:       { name: "Lauch", unit: "Stk", pack: 1, price: 0.79, syn: ["porree"] },
  erbsen:      { name: "Erbsen (TK)", unit: "g", pack: 450, price: 1.29, syn: [] },
};

const MEAT = ["hack", "haehnchen", "speck", "schinken"];
const FISH = ["lachs", "thunfisch"];
const ANIMAL = ["pesto", "eier", "milch", "sahne", "butter", "kaese", "feta", "mozzarella", "joghurt"];

// Mengen pro Person
// opt = Zutaten, ohne die das Gericht auch geht (blockieren "sofort kochbar" nicht)
const R = (id, name, emoji, time, ing, steps, opt = []) => ({ id, name, emoji, time, ing, steps, opt });

export const RECIPES = [
  R("bolognese", "Spaghetti Bolognese", "🍝", 30,
    { nudeln: 125, hack: 125, tomaten_dose: 200, zwiebeln: 0.5, knoblauch: 1, tomatenmark: 10 },
    ["Zwiebel und Knoblauch würfeln, Hack in Öl krümelig anbraten.", "Zwiebel, Knoblauch und Tomatenmark kurz mitbraten.", "Tomaten dazu, mit Salz, Pfeffer, Kräutern 15 Min köcheln.", "Nudeln kochen und mit der Soße servieren."]),
  R("tomatennudeln", "Nudeln mit Tomatensoße", "🍅", 20,
    { nudeln: 125, tomaten_dose: 200, zwiebeln: 0.5, knoblauch: 1, kaese: 25 },
    ["Zwiebel und Knoblauch in Öl andünsten.", "Tomaten dazu, würzen, 10 Min köcheln.", "Nudeln kochen, mit Soße mischen, Käse drüber."], ["kaese"]),
  R("chili", "Chili con Carne", "🌶️", 35,
    { hack: 100, bohnen: 0.5, mais: 0.25, tomaten_dose: 200, zwiebeln: 0.5, paprika: 0.5, reis: 75 },
    ["Hack mit Zwiebel anbraten, Paprika würfeln und mitbraten.", "Tomaten, Bohnen und Mais dazu, kräftig würzen (Paprika, Chili).", "20 Min köcheln, dazu Reis kochen."]),
  R("chili_veg", "Chili sin Carne", "🫘", 35,
    { linsen: 50, bohnen: 0.5, mais: 0.25, tomaten_dose: 200, zwiebeln: 0.5, paprika: 0.5, reis: 75 },
    ["Zwiebel und Paprika anbraten.", "Linsen, Tomaten, Bohnen, Mais und etwas Wasser dazu.", "Würzen und 20 Min köcheln, dazu Reis."]),
  R("dal", "Rotes Linsen-Dal", "🍛", 30,
    { linsen: 80, kokosmilch: 100, tomaten_dose: 100, zwiebeln: 0.5, knoblauch: 1, reis: 75 },
    ["Zwiebel und Knoblauch andünsten, Curry kurz mitrösten.", "Linsen, Tomaten, Kokosmilch und etwas Wasser dazu.", "15 Min köcheln bis die Linsen zerfallen, mit Reis servieren."]),
  R("kartoffelpfanne", "Kartoffel-Gemüse-Pfanne mit Spiegelei", "🥔", 35,
    { kartoffeln: 300, paprika: 0.5, zwiebeln: 0.5, eier: 2 },
    ["Kartoffeln würfeln und in Öl 15 Min goldbraun braten.", "Paprika und Zwiebel dazu, 5 Min mitbraten, würzen.", "Spiegeleier braten und obendrauf legen."]),
  R("bratkartoffeln", "Bratkartoffeln mit Speck und Ei", "🍳", 35,
    { kartoffeln: 300, speck: 50, zwiebeln: 0.5, eier: 2 },
    ["Kartoffeln in Scheiben schneiden und knusprig braten.", "Speck und Zwiebel dazu und mitbraten.", "Eier drüberschlagen und stocken lassen."]),
  R("reispfanne", "Gemüse-Reis-Pfanne", "🥕", 25,
    { reis: 80, moehren: 100, erbsen: 75, eier: 1, sojasauce: 15, zwiebeln: 0.5 },
    ["Reis kochen (am besten vom Vortag).", "Möhren und Zwiebel anbraten, Erbsen dazu.", "Reis dazu, Ei unterrühren, mit Sojasauce abschmecken."]),
  R("haehnchencurry", "Hähnchen-Curry", "🍗", 30,
    { haehnchen: 150, kokosmilch: 100, paprika: 0.5, zwiebeln: 0.5, reis: 80 },
    ["Hähnchen würfeln und anbraten.", "Zwiebel und Paprika dazu, Curry kurz mitrösten.", "Kokosmilch dazu, 10 Min köcheln, mit Reis servieren."]),
  R("ofenhaehnchen", "Hähnchen mit Ofengemüse", "🔥", 45,
    { haehnchen: 150, kartoffeln: 250, zucchini: 0.5, moehren: 100 },
    ["Ofen auf 200 °C vorheizen.", "Kartoffeln, Zucchini und Möhren schneiden, mit Öl und Gewürzen mischen.", "Hähnchen würzen, alles aufs Blech und 30–35 Min backen."]),
  R("pfannkuchen", "Pfannkuchen", "🥞", 25,
    { eier: 1.5, milch: 250, mehl: 125 },
    ["Mehl, Milch, Eier und eine Prise Salz glatt rühren.", "Teig 10 Min ruhen lassen.", "In Öl dünne Pfannkuchen ausbacken, süß oder herzhaft füllen."]),
  R("ruehrei", "Rührei mit Brot und Tomaten", "🥚", 10,
    { eier: 3, toast: 100, tomaten: 100 },
    ["Eier verquirlen, salzen, pfeffern.", "In Butter oder Öl bei mittlerer Hitze stocken lassen.", "Mit Brot und Tomaten servieren."], ["tomaten"]),
  R("omelett", "Gemüse-Omelett mit Käse", "🧀", 15,
    { eier: 3, paprika: 0.5, kaese: 30, pilze: 100 },
    ["Pilze und Paprika anbraten.", "Verquirlte Eier drübergießen.", "Käse drüber, bei kleiner Hitze stocken lassen und zuklappen."], ["kaese"]),
  R("haehnchenwraps", "Hähnchen-Wraps", "🌯", 20,
    { tortilla: 2, haehnchen: 120, salat: 0.25, tomaten: 100, joghurt: 50 },
    ["Hähnchen in Streifen schneiden, würzen und braten.", "Salat und Tomaten schneiden, Joghurt mit Salz und Kräutern verrühren.", "Wraps kurz erwärmen, füllen und einrollen."], ["joghurt"]),
  R("veggiewraps", "Bohnen-Mais-Wraps", "🌮", 15,
    { tortilla: 2, bohnen: 0.5, mais: 0.25, salat: 0.25, kaese: 30 },
    ["Bohnen und Mais abtropfen, in der Pfanne würzen und erhitzen.", "Salat schneiden.", "Wraps füllen, Käse drüber und einrollen."]),
  R("nudelauflauf", "Brokkoli-Nudelauflauf", "🥦", 40,
    { nudeln: 125, brokkoli: 150, sahne: 70, kaese: 50 },
    ["Nudeln kochen, Brokkoli die letzten 3 Min mitkochen.", "Abgießen, in eine Form, Sahne mit Salz, Pfeffer, Muskat drüber.", "Käse drauf, 20 Min bei 200 °C backen."]),
  R("gratin", "Kartoffelgratin", "🥘", 55,
    { kartoffeln: 300, sahne: 100, kaese: 50, knoblauch: 0.5 },
    ["Kartoffeln in dünne Scheiben schneiden, in eine Form schichten.", "Sahne mit Knoblauch, Salz, Pfeffer verrühren, drübergießen.", "Käse drauf, 45 Min bei 190 °C backen."]),
  R("spinatnudeln", "Spinat-Feta-Nudeln", "🌿", 20,
    { nudeln: 125, spinat: 150, feta: 50, knoblauch: 1, sahne: 50 },
    ["Nudeln kochen.", "Knoblauch andünsten, Spinat dazu und auftauen lassen.", "Sahne und zerbröselten Feta einrühren, mit Nudeln mischen."]),
  R("pilznudeln", "Rahm-Champignon-Nudeln", "🍄", 25,
    { nudeln: 125, pilze: 200, sahne: 70, zwiebeln: 0.5 },
    ["Nudeln kochen.", "Pilze und Zwiebel scharf anbraten.", "Sahne dazu, einköcheln lassen, würzen und mit Nudeln mischen."]),
  R("lachsreis", "Lachs mit Reis und Brokkoli", "🐟", 25,
    { lachs: 125, reis: 80, brokkoli: 150 },
    ["Reis kochen, Brokkoli dämpfen oder kochen.", "Lachs würzen und von beiden Seiten in Öl braten.", "Zusammen anrichten, nach Belieben mit Zitrone."]),
  R("thunfischnudeln", "Thunfisch-Tomaten-Nudeln", "🐠", 20,
    { nudeln: 125, thunfisch: 0.5, tomaten_dose: 150, zwiebeln: 0.5 },
    ["Nudeln kochen.", "Zwiebel andünsten, Tomaten dazu und 10 Min köcheln.", "Thunfisch unterheben, würzen, mit Nudeln mischen."]),
  R("linseneintopf", "Linsen-Gemüse-Eintopf", "🍲", 35,
    { linsen: 60, kartoffeln: 150, moehren: 100, lauch: 0.5 },
    ["Gemüse würfeln und in Öl andünsten.", "Linsen und Brühe dazu.", "25 Min köcheln, mit Salz, Pfeffer und etwas Essig abschmecken."]),
  R("kartoffelsuppe", "Kartoffelsuppe", "🥣", 35,
    { kartoffeln: 250, moehren: 80, lauch: 0.5, sahne: 30 },
    ["Gemüse klein schneiden und andünsten.", "Mit Brühe auffüllen, 20 Min weich kochen.", "Teilweise pürieren, Sahne einrühren, abschmecken."], ["sahne"]),
  R("gnocchi", "Gnocchi mit Tomate und Mozzarella", "🫕", 20,
    { gnocchi: 250, tomaten: 150, mozzarella: 0.5 },
    ["Gnocchi in Öl goldbraun braten.", "Tomaten schneiden, kurz mitbraten, würzen.", "Mozzarella zupfen und drüber schmelzen lassen."]),
  R("pestonudeln", "Pesto-Nudeln mit Tomaten", "🌱", 15,
    { nudeln: 125, pesto: 50, tomaten: 100 },
    ["Nudeln kochen.", "Tomaten halbieren.", "Nudeln mit Pesto und Tomaten mischen."], ["tomaten"]),
  R("shakshuka", "Shakshuka", "🍳", 25,
    { eier: 2, tomaten_dose: 200, paprika: 0.5, zwiebeln: 0.5, toast: 60 },
    ["Zwiebel und Paprika andünsten.", "Tomaten dazu, mit Paprika und Kreuzkümmel würzen, 10 Min köcheln.", "Mulden machen, Eier hineinschlagen, zugedeckt stocken lassen. Mit Brot essen."], ["toast"]),
  R("kichererbsencurry", "Kichererbsen-Spinat-Curry", "🥥", 25,
    { kichererbsen: 0.5, kokosmilch: 100, spinat: 100, zwiebeln: 0.5, reis: 75 },
    ["Zwiebel andünsten, Curry kurz mitrösten.", "Kichererbsen, Kokosmilch und Spinat dazu.", "10 Min köcheln, mit Reis servieren."]),
  R("tofupfanne", "Tofu-Gemüse-Pfanne", "🥢", 25,
    { tofu: 125, brokkoli: 150, moehren: 80, sojasauce: 15, reis: 80 },
    ["Reis kochen. Tofu würfeln und knusprig braten.", "Brokkoli und Möhren dazu, 5 Min braten.", "Mit Sojasauce ablöschen und mit Reis servieren."]),
  R("paprikagefuellt", "Gefüllte Paprika", "🫑", 50,
    { paprika: 1, hack: 100, reis: 40, tomaten_dose: 150, kaese: 20 },
    ["Reis halb gar kochen, mit Hack und Gewürzen mischen.", "Paprika aushöhlen und füllen, in eine Form mit den Tomaten stellen.", "Käse drauf, 35 Min bei 190 °C backen."], ["kaese"]),
  R("hackpfanne", "Hack-Kartoffel-Pfanne", "🥘", 35,
    { hack: 125, kartoffeln: 250, zwiebeln: 0.5, paprika: 0.5 },
    ["Kartoffeln würfeln und 15 Min braten.", "Hack dazu und krümelig braten.", "Zwiebel und Paprika dazu, würzen, 5 Min weiterbraten."]),
  R("griechsalat", "Griechischer Salat mit Brot", "🥗", 15,
    { gurke: 0.5, tomaten: 150, feta: 50, zwiebeln: 0.25, toast: 60 },
    ["Gurke, Tomaten und Zwiebel schneiden.", "Feta drüberbröseln.", "Mit Öl, Essig, Salz und Oregano anmachen, Brot dazu."]),
  R("schinkennudeln", "Schinkennudeln mit Ei", "🥓", 20,
    { nudeln: 125, schinken: 60, eier: 1, kaese: 30 },
    ["Nudeln kochen.", "Schinken in Streifen anbraten, Nudeln dazu.", "Eier und Käse verquirlen, unterrühren bis sie stocken."]),
  R("carbonara", "Spaghetti Carbonara", "🍝", 20,
    { nudeln: 125, speck: 50, eier: 1, kaese: 30 },
    ["Nudeln kochen, etwas Nudelwasser aufheben.", "Speck knusprig braten.", "Pfanne vom Herd, Nudeln, Ei-Käse-Mischung und etwas Nudelwasser schnell unterrühren."]),
  R("zucchinihack", "Zucchini-Hack-Reis", "🥒", 30,
    { hack: 100, zucchini: 0.5, tomaten_dose: 100, reis: 75, zwiebeln: 0.5 },
    ["Reis kochen. Hack mit Zwiebel anbraten.", "Zucchini würfeln und mitbraten.", "Tomaten dazu, würzen, 10 Min köcheln."]),
  R("erbsensuppe", "Erbsen-Möhren-Suppe mit Brot", "🫛", 25,
    { erbsen: 150, moehren: 80, kartoffeln: 100, sahne: 30, toast: 50 },
    ["Möhren und Kartoffeln würfeln, in Brühe 15 Min kochen.", "Erbsen dazu, 5 Min kochen.", "Pürieren, Sahne einrühren, mit Brot servieren."], ["toast", "sahne"]),
  R("haehnchenreis", "Hähnchen-Gemüse-Reis", "🍚", 30,
    { haehnchen: 125, reis: 80, erbsen: 75, moehren: 80, sojasauce: 10 },
    ["Reis kochen.", "Hähnchen würfeln und anbraten, Möhren dazu.", "Erbsen und Reis dazu, mit Sojasauce abschmecken."]),
];

for (const r of RECIPES) {
  const ids = Object.keys(r.ing);
  r.opt = new Set([...r.opt, ...ids.filter((i) => i === "knoblauch")]);
  r.meat = ids.some((i) => MEAT.includes(i));
  r.fish = ids.some((i) => FISH.includes(i));
  r.veg = !r.meat && !r.fish;
  r.vegan = r.veg && !ids.some((i) => ANIMAL.includes(i));
}

// Geschätzte Preisfaktoren gegenüber Discounter-Niveau (Eigenmarken).
export const STORES = {
  aldi:     { name: "Aldi", factor: 1.0 },
  lidl:     { name: "Lidl", factor: 1.0 },
  penny:    { name: "Penny", factor: 1.02 },
  netto:    { name: "Netto", factor: 1.02 },
  kaufland: { name: "Kaufland", factor: 1.05 },
  rewe:     { name: "Rewe", factor: 1.18 },
  edeka:    { name: "Edeka", factor: 1.2 },
};

// ---------- Grundvorrat-Auswahl ----------
// Alles, was man als "immer da" ankreuzen kann. Standard: die Gewürz-/Basis-Zutaten.
export const PANTRY_OPTIONS = [
  "salz", "pfeffer", "oel", "zucker", "mehl", "bruehe", "gewuerze", "tomatenmark",
  "nudeln", "reis", "zwiebeln", "knoblauch", "tomaten_dose", "sojasauce", "butter", "milch", "eier", "kartoffeln",
];
export const DEFAULT_PANTRY = Object.keys(INGREDIENTS).filter((id) => INGREDIENTS[id].staple);

// ---------- Küchengeräte ----------
export const DEVICES = {
  herd:       { name: "Herd", emoji: "🔥" },
  ofen:       { name: "Backofen", emoji: "♨️" },
  airfryer:   { name: "Airfryer", emoji: "🍟" },
  thermomix:  { name: "Thermomix / Küchenmaschine mit Kochfunktion", emoji: "🥣" },
  puerierstab:{ name: "Pürierstab / Mixer", emoji: "🌀" },
};
export const DEFAULT_DEVICES = ["herd", "ofen", "puerierstab"];

// Welches Gerät ein Rezept braucht, und womit es alternativ geht (mit Tipp).
const OVEN = ["ofenhaehnchen", "nudelauflauf", "gratin", "paprikagefuellt"];
const AIRFRYER_TIPS = {
  ofenhaehnchen: "Im Airfryer: Gemüse 10 Min bei 200 °C vorgaren, dann Hähnchen dazu und weitere 15–18 Min.",
  nudelauflauf: "Im Airfryer: in einer kleinen Form 10–12 Min bei 180 °C überbacken.",
  gratin: "Im Airfryer: in einer kleinen Form ca. 30 Min bei 170 °C, abgedeckt beginnen.",
  paprikagefuellt: "Im Airfryer: ca. 20 Min bei 180 °C, Käse erst die letzten 5 Min drauf.",
};
const THERMOMIX_OK = [
  "bolognese", "tomatennudeln", "chili", "chili_veg", "dal", "haehnchencurry", "linseneintopf",
  "kartoffelsuppe", "erbsensuppe", "kichererbsencurry", "spinatnudeln", "pilznudeln", "thunfischnudeln",
  "zucchinihack", "shakshuka",
];
const PUREE = ["kartoffelsuppe", "erbsensuppe"];

for (const r of RECIPES) {
  if (OVEN.includes(r.id)) {
    r.device = "ofen";
    r.alts = { airfryer: AIRFRYER_TIPS[r.id] };
  } else {
    r.device = "herd";
    r.alts = THERMOMIX_OK.includes(r.id)
      ? { thermomix: "Klappt auch im Thermomix: Zwiebeln zerkleinern, andünsten und im Linkslauf garen (Rezeptmenge an den Mixtopf anpassen)." }
      : {};
  }
  r.puree = PUREE.includes(r.id);
  // Nudeln bzw. Reis müssen vorher gekocht werden
  r.needsStove = ["nudelauflauf", "paprikagefuellt"].includes(r.id);
}

// Kann das Rezept mit diesen Geräten gekocht werden? Liefert {ok, via, tip}
export function deviceCheck(r, devices) {
  const has = new Set(devices);
  let res;
  if (has.has(r.device)) res = { ok: true, via: r.device, tip: "" };
  else {
    const alt = Object.keys(r.alts).find((d) => has.has(d));
    res = alt ? { ok: true, via: alt, tip: r.alts[alt] } : { ok: false };
  }
  if (res.ok && r.needsStove && !has.has("herd") && !has.has("thermomix")) res = { ok: false };
  if (res.ok && r.puree && !has.has("puerierstab") && !has.has("thermomix")) {
    res.tip = (res.tip ? res.tip + " " : "") + "Ohne Pürierstab: mit einem Kartoffelstampfer grob zerdrücken.";
  }
  return res;
}
