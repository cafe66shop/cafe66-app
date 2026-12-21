import fs from "fs";
import path from "path";
import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "25mb" }));

const rootPublic = path.join(process.cwd(), "public");
const nestedPublic = path.join(process.cwd(), "cafe66-complete-setup", "public");
const STATIC_DIR = fs.existsSync(path.join(rootPublic, "index.html")) ? rootPublic : nestedPublic;

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const STATE_FILE = path.join(DATA_DIR, "cafe66-state.json");
fs.mkdirSync(DATA_DIR, { recursive: true });

app.use(express.static(STATIC_DIR));

app.get("/", (_req, res) => {
  res.sendFile(path.join(STATIC_DIR, "index.html"));
});

app.get("/admin", (_req, res) => {
  res.sendFile(path.join(STATIC_DIR, "admin.html"));
});

function readDiskState() {
  try {
    if (!fs.existsSync(STATE_FILE)) return { appState: null, termsConsents: null };
    const parsed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    return {
      appState: parsed && parsed.appState ? parsed.appState : null,
      termsConsents: parsed && parsed.termsConsents ? parsed.termsConsents : null
    };
  } catch (err) {
    console.error("Read state error:", err.message);
    return { appState: null, termsConsents: null };
  }
}

function writeDiskState(payload) {
  const tmpFile = STATE_FILE + ".tmp";
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2));
  fs.renameSync(tmpFile, STATE_FILE);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, staticDir: STATIC_DIR, stateFile: STATE_FILE });
});

app.get("/api/state", (_req, res) => {
  const disk = readDiskState();
  res.json({ ok: true, appState: disk.appState, termsConsents: disk.termsConsents });
});

app.post("/api/state", (req, res) => {
  const disk = readDiskState();
  const incoming = req.body && req.body.appState ? req.body.appState : null;
  if (!incoming || typeof incoming !== "object") {
    return res.status(400).json({ ok: false, error: "Invalid appState payload" });
  }

  const existing = disk.appState || {};
  const existingUsers = Array.isArray(existing.users) ? existing.users : [];
  const incomingUsers = Array.isArray(incoming.users) ? incoming.users : [];

  if (existingUsers.length > 0 && incomingUsers.length === 0) {
    return res.status(409).json({ ok: false, error: "Refused empty users overwrite" });
  }

  const mergedSettings = {
    ...(existing.settings || {}),
    ...(incoming.settings || {})
  };

  const mergedAppState = {
    ...existing,
    ...incoming,
    settings: mergedSettings,
    sessionUserId: null,
    users: incomingUsers.length ? incomingUsers : existingUsers,
    deposits: Array.isArray(incoming.deposits) ? incoming.deposits : (existing.deposits || []),
    withdrawals: Array.isArray(incoming.withdrawals) ? incoming.withdrawals : (existing.withdrawals || []),
    orders: Array.isArray(incoming.orders) ? incoming.orders : (existing.orders || []),
    products: Array.isArray(incoming.products) && incoming.products.length ? incoming.products : (existing.products || []),
    qrGateways: Array.isArray(incoming.qrGateways) && incoming.qrGateways.length ? incoming.qrGateways : (existing.qrGateways || [])
  };

  const nextPayload = {
    appState: mergedAppState,
    termsConsents: req.body?.termsConsents ?? disk.termsConsents ?? null
  };

  writeDiskState(nextPayload);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`CAFE66 running on :${PORT} | static=${STATIC_DIR} | state=${STATE_FILE}`);
});
