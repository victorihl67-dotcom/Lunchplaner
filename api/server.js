// Kleiner API-Server für Profile (Name + PIN) mit Speicherung in Upstash Redis.
// Ohne Abhängigkeiten: Node >= 20 (fetch und crypto eingebaut).
import http from "node:http";
import crypto from "node:crypto";

const PORT = process.env.PORT || 8787;
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://lunchplaner.onrender.com,http://localhost:8123")
  .split(",").map((s) => s.trim());
const PREFIX = "lunchplaner:";
const SESSION_TTL = 60 * 60 * 24 * 180; // 180 Tage
const MAX_BODY = 200_000;

if (!REDIS_URL || !REDIS_TOKEN) console.warn("⚠️  UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN fehlen.");

async function redis(...cmd) {
  const res = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const json = await res.json();
  if (json.error) throw new Error("Redis: " + json.error);
  return json.result;
}

const scrypt = (pin, salt) =>
  new Promise((ok, fail) => crypto.scrypt(pin, salt, 32, (e, key) => (e ? fail(e) : ok(key.toString("hex")))));

const normName = (n) => String(n || "").trim().toLowerCase().replace(/\s+/g, " ");
const validName = (n) => n.length >= 2 && n.length <= 30;
const validPin = (p) => /^\d{4,8}$/.test(String(p || ""));

async function newSession(user) {
  const token = crypto.randomBytes(32).toString("hex");
  await redis("SET", `${PREFIX}session:${token}`, user, "EX", SESSION_TTL);
  return token;
}

async function userFromReq(req) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || "");
  if (!m) return null;
  return redis("GET", `${PREFIX}session:${m[1]}`);
}

// Schutz gegen PIN-Raten: max. 10 Fehlversuche pro Name und Stunde
async function tooManyFails(user) {
  const n = Number(await redis("GET", `${PREFIX}fails:${user}`)) || 0;
  return n >= 10;
}
async function addFail(user) {
  const key = `${PREFIX}fails:${user}`;
  const n = await redis("INCR", key);
  if (n === 1) await redis("EXPIRE", key, 3600);
}

function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) { fail(Object.assign(new Error("Zu groß"), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch { fail(Object.assign(new Error("Ungültiges JSON"), { status: 400 })); }
    });
    req.on("error", fail);
  });
}

const routes = {
  "GET /api/health": async () => [200, { ok: true }],

  "POST /api/register": async (req) => {
    const { name, pin } = await readBody(req);
    const user = normName(name);
    if (!validName(user)) return [400, { error: "Der Name muss 2 bis 30 Zeichen lang sein." }];
    if (!validPin(pin)) return [400, { error: "Die PIN muss aus 4 bis 8 Ziffern bestehen." }];
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = await scrypt(String(pin), salt);
    const created = await redis("SET", `${PREFIX}user:${user}`, JSON.stringify({ name: String(name).trim(), salt, hash, created: Date.now() }), "NX");
    if (created !== "OK") return [409, { error: "Den Namen gibt es schon. Melde dich an oder nimm einen anderen." }];
    return [200, { token: await newSession(user), name: String(name).trim() }];
  },

  "POST /api/login": async (req) => {
    const { name, pin } = await readBody(req);
    const user = normName(name);
    if (await tooManyFails(user)) return [429, { error: "Zu viele falsche Versuche. Probier es in einer Stunde nochmal." }];
    const raw = await redis("GET", `${PREFIX}user:${user}`);
    if (!raw) return [401, { error: "Name oder PIN falsch." }];
    const u = JSON.parse(raw);
    const hash = await scrypt(String(pin || ""), u.salt);
    if (!crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(u.hash, "hex"))) {
      await addFail(user);
      return [401, { error: "Name oder PIN falsch." }];
    }
    await redis("DEL", `${PREFIX}fails:${user}`);
    return [200, { token: await newSession(user), name: u.name }];
  },

  "POST /api/logout": async (req) => {
    const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || "");
    if (m) await redis("DEL", `${PREFIX}session:${m[1]}`);
    return [200, { ok: true }];
  },

  "GET /api/data": async (req) => {
    const user = await userFromReq(req);
    if (!user) return [401, { error: "Bitte neu anmelden." }];
    const raw = await redis("GET", `${PREFIX}data:${user}`);
    return [200, raw ? JSON.parse(raw) : { data: null, updatedAt: 0 }];
  },

  "PUT /api/data": async (req) => {
    const user = await userFromReq(req);
    if (!user) return [401, { error: "Bitte neu anmelden." }];
    const { data } = await readBody(req);
    if (!data || typeof data !== "object") return [400, { error: "Keine Daten." }];
    const updatedAt = Date.now();
    await redis("SET", `${PREFIX}data:${user}`, JSON.stringify({ data, updatedAt }));
    return [200, { updatedAt }];
  },

  "DELETE /api/account": async (req) => {
    const user = await userFromReq(req);
    if (!user) return [401, { error: "Bitte neu anmelden." }];
    await redis("DEL", `${PREFIX}user:${user}`, `${PREFIX}data:${user}`, `${PREFIX}fails:${user}`);
    const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization);
    await redis("DEL", `${PREFIX}session:${m[1]}`);
    return [200, { ok: true }];
  },
};

http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }

  const path = new URL(req.url, "http://x").pathname;
  const handler = routes[`${req.method} ${path}`];
  let status = 404, body = { error: "Nicht gefunden." };
  if (handler) {
    try { [status, body] = await handler(req); }
    catch (e) {
      status = e.status || 500;
      body = { error: status === 500 ? "Serverfehler. Bitte später nochmal." : e.message };
      if (status === 500) console.error(e);
    }
  }
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}).listen(PORT, () => console.log(`Lunchplaner-API läuft auf Port ${PORT}`));
