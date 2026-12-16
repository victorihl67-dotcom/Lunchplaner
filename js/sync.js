// Profil-Synchronisierung mit dem Lunchplaner-API-Server (Name + PIN).
// Ohne Anmeldung bleibt alles wie bisher nur lokal.

const SESSION_KEY = "lunchplaner:session";
const SYNCED_KEY = "lunchplaner:syncedAt";

const API_BASE = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://localhost:8787"
  : document.querySelector('meta[name="api-base"]')?.content || "";

export const session = () => {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
};
const setSession = (s) => (s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY));
const syncedAt = () => Number(localStorage.getItem(SYNCED_KEY)) || 0;
const setSyncedAt = (t) => localStorage.setItem(SYNCED_KEY, String(t));

async function api(path, { method = "GET", body, timeout = 70000 } = {}) {
  const s = session();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(API_BASE + path, {
      method,
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        ...(s?.token ? { Authorization: `Bearer ${s.token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401 && path === "/api/data") setSession(null);
    if (!res.ok) throw Object.assign(new Error(json.error || `Fehler ${res.status}`), { status: res.status });
    return json;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Der Server antwortet nicht. Bist du online?");
    if (e instanceof TypeError) throw new Error("Keine Verbindung zum Server. Bist du online?");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Server weckt beim kostenlosen Render-Plan bis zu ~50 s
export const wakeUp = () => api("/api/health", { timeout: 70000 }).catch(() => {});

// Anmelden oder Registrieren. Danach: Serverdaten holen, oder lokale Daten hochladen.
// Gibt die Daten vom Server zurück (oder null, wenn der Server noch nichts hatte).
export async function signIn(mode, name, pin, localData) {
  const res = await api(mode === "register" ? "/api/register" : "/api/login", { method: "POST", body: { name, pin } });
  setSession({ token: res.token, name: res.name });
  const remote = await api("/api/data");
  if (remote.data) {
    setSyncedAt(remote.updatedAt);
    return remote.data;
  }
  const put = await api("/api/data", { method: "PUT", body: { data: localData } });
  setSyncedAt(put.updatedAt);
  return null;
}

export async function signOut() {
  await api("/api/logout", { method: "POST" }).catch(() => {});
  setSession(null);
  localStorage.removeItem(SYNCED_KEY);
}

export async function deleteAccount() {
  await api("/api/account", { method: "DELETE" });
  setSession(null);
  localStorage.removeItem(SYNCED_KEY);
}

// Beim Start: neuere Daten vom Server holen (z. B. von einem anderen Gerät).
export async function pullIfNewer() {
  if (!session()) return null;
  const remote = await api("/api/data");
  if (remote.data && remote.updatedAt > syncedAt()) {
    setSyncedAt(remote.updatedAt);
    return remote.data;
  }
  return null;
}

let pushTimer = null;
let onStatus = () => {};
export const onSyncStatus = (fn) => (onStatus = fn);

export function schedulePush(getData) {
  if (!session()) return;
  clearTimeout(pushTimer);
  onStatus("pending");
  pushTimer = setTimeout(async () => {
    try {
      const put = await api("/api/data", { method: "PUT", body: { data: getData() } });
      setSyncedAt(put.updatedAt);
      onStatus("ok");
    } catch (e) {
      onStatus("error", e.message);
    }
  }, 1500);
}
