// KI-Funktionen über die Claude API. Der API-Key wird nur lokal im Browser gespeichert
// und direkt an api.anthropic.com geschickt.
import { INGREDIENTS } from "./data.js";

const SDK_URL = "../vendor/anthropic-sdk.js"; // gebündeltes @anthropic-ai/sdk 1.21.0
const MODEL = "claude-opus-5-5";

let sdkPromise;
async function client(apiKey) {
  sdkPromise ??= import(SDK_URL);
  const { default: Anthropic } = await sdkPromise;
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

async function ask(apiKey, content, schema, effort = "low") {
  const c = await client(apiKey);
  const params = {
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  };
  let msg;
  try {
    // Server-seitiger Fallback, falls ein Sicherheitsfilter die Anfrage ablehnt
    msg = await c.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
  } catch (e) {
    if (e?.status === 400) msg = await c.messages.create(params);
    else throw e;
  }
  if (msg.stop_reason === "refusal") throw new Error("Die KI hat die Anfrage abgelehnt.");
  if (msg.stop_reason === "max_tokens") throw new Error("Die Antwort war zu lang. Bitte nochmal versuchen.");
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

export function friendlyError(e) {
  const s = e?.status;
  if (s === 401) return "Der API-Key ist ungültig. Bitte in den Einstellungen prüfen.";
  if (s === 429) return "Zu viele Anfragen oder kein Guthaben mehr. Kurz warten oder Guthaben in der Anthropic Console prüfen.";
  if (s === 400 && /credit/i.test(e?.message || "")) return "Kein Guthaben auf dem API-Konto.";
  if (e instanceof TypeError || /fetch|network|import/i.test(e?.message || "")) return "Keine Verbindung. Bist du online?";
  return e?.message || "Unbekannter Fehler.";
}

// Bild verkleinern (spart Kosten und Upload-Zeit)
export function resizeImage(file, max = 1568) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
    };
    img.onerror = () => reject(new Error("Das Bild konnte nicht gelesen werden."));
    img.src = URL.createObjectURL(file);
  });
}

const ID_LIST = Object.entries(INGREDIENTS).map(([id, i]) => `${id} = ${i.name}`).join("\n");

export async function analyzeFridgePhoto(apiKey, base64) {
  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["items"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "id"],
          properties: {
            name: { type: "string", description: "Deutscher Name des Lebensmittels" },
            id: { type: "string", enum: [...Object.keys(INGREDIENTS), "andere"] },
          },
        },
      },
    },
  };
  const prompt = `Das ist ein Foto von einem Kühlschrank oder Vorrat. Liste alle Lebensmittel auf, die du sicher erkennen kannst.
Ordne jedes einer dieser IDs zu, wenn es passt, sonst "andere":
${ID_LIST}
Rate nicht: lass weg, was du nicht erkennen kannst. Getränke und Soßen-Flaschen nur, wenn sie zum Kochen taugen.`;
  const res = await ask(apiKey, [
    { type: "image", source: { type: "base64", media_type: "image/jpeg", data: base64 } },
    { type: "text", text: prompt },
  ], schema, "low");
  return res.items;
}

export async function aiFridgePlan(apiKey, { items, days, persons, diet, pantry, devices }) {
  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["meals", "shopping", "tip"],
    properties: {
      meals: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "emoji", "minutes", "uses", "missing", "steps"],
          properties: {
            name: { type: "string" },
            emoji: { type: "string" },
            minutes: { type: "integer" },
            uses: { type: "array", items: { type: "string" } },
            missing: { type: "array", items: { type: "string" } },
            steps: { type: "array", items: { type: "string" } },
          },
        },
      },
      shopping: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "amount"],
          properties: { name: { type: "string" }, amount: { type: "string" } },
        },
      },
      tip: { type: "string" },
    },
  };
  const dietText = { all: "keine Einschränkung", veg: "vegetarisch", vegan: "vegan", nofish: "kein Fisch" }[diet];
  const prompt = `Ich habe zu Hause: ${items.join(", ")}.
${pantry.length ? `Grundvorrat, der immer da ist: ${pantry.join(", ")}.` : "Sonst ist nichts da."}
Küchengeräte: ${devices.length ? devices.join(", ") : "keine Angabe"}. Plane nur Gerichte, die man damit kochen kann, und nutze die Geräte sinnvoll (z. B. Airfryer, Thermomix).
Plane ${days} Hauptmahlzeiten für ${persons} Person(en), Ernährung: ${dietText}.
Regeln: Verbrauche zuerst, was schnell verdirbt. Nutze so viel wie möglich von dem, was da ist. Kaufe so wenig wie möglich dazu, und plane Zugekauftes so, dass es mehrfach verwendet wird.
Alltagstaugliche Gerichte, die man in einem deutschen Supermarkt bekommt. Schritte kurz (3-5).
"uses" = was aus meinem Bestand verwendet wird, "missing" = was für dieses Gericht gekauft werden muss.
"shopping" = zusammengefasste Einkaufsliste mit Mengen. "tip" = ein kurzer Tipp auf Deutsch.`;
  return ask(apiKey, [{ type: "text", text: prompt }], schema, "medium");
}
