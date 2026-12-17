const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const NETLIFY_SINGLE_DIR = path.join(ROOT_DIR, "netlify-single");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_FILE = path.join(DATA_DIR, "cafe66-db.json");

[PUBLIC_DIR, NETLIFY_SINGLE_DIR, DATA_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const DEFAULT_DB = {
  appState: {
    settings: {
      siteActive: true,
      securityLocked: false,
      lockReason: "",
      maintenanceMessage: "CAFE66 is currently under scheduled maintenance. Please check back shortly.",
      heroPhotoUrl: "",
      telegramUrl: "https://t.me/cafe66_official",
      telegramEnabled: true,
      whatsappUrl: "https://chat.whatsapp.com/cafe66_community",
      whatsappEnabled: true,
      supportTelegramUrl: "https://t.me/cafe66_support",
      supportTelegramEnabled: true,
      supportWhatsappUrl: "https://wa.me/919999999999",
      supportWhatsappEnabled: true,
      inviteBonusPercent: 12,
      categoryProductLimits: {
        "Daily-Product": 0,
        "VIP-Product": 0,
        "Daily Specials": 0
      }
    },
    users: [],
    sessionUserId: null,
    products: [
      { id: "p-d1", category: "Daily-Product", name: "Special Offer Plan", price: 800, dailyProfit: 3648, days: 3, badge: "Starter Roast", photoUrl: "", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "p-d2", category: "Daily-Product", name: "Cold Brew Reserve Lot B", price: 1200, dailyProfit: 92, days: 20, badge: "Popular", photoUrl: "", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "p-v1", category: "VIP-Product", name: "Single Origin Estate VIP", price: 3000, dailyProfit: 260, days: 25, badge: "VIP Reserve", photoUrl: "", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "p-v2", category: "VIP-Product", name: "Grand Roastery Vault VIP", price: 7500, dailyProfit: 710, days: 30, badge: "High Yield", photoUrl: "", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "p-s1", category: "Daily Specials", name: "Flash Roastery Drop (2 Hours)", price: 600, dailyProfit: 140, hoursTotal: 12, badge: "Flash Special", photoUrl: "", allowedPhones: [], durationValue: 2, durationUnit: "hours", activeUntilMs: Date.now() + 2 * 3600 * 1000, createdAt: "2026-01-01T00:00:00.000Z" }
    ],
    qrGateways: [
      { id: "qr1", label: "QR 1 — Primary UPI", upiId: "cafe66.qr1@okaxis", holder: "CAFE66 ROASTERY", active: true, qrPhotoUrl: "", note: "QR Slot 1 • Scan & submit 12-digit UTR." },
      { id: "qr2", label: "QR 2 — Secondary UPI", upiId: "cafe66.qr2@ybl", holder: "CAFE66 ROASTERY", active: true, qrPhotoUrl: "", note: "QR Slot 2 • Backup payment QR." },
      { id: "qr3", label: "QR 3 — Merchant UPI", upiId: "cafe66.qr3@icici", holder: "CAFE66 ROASTERY", active: true, qrPhotoUrl: "", note: "QR Slot 3 • Upload clear receipt screenshot." },
      { id: "qr4", label: "QR 4 — Reserve UPI", upiId: "cafe66.qr4@paytm", holder: "CAFE66 ROASTERY", active: true, qrPhotoUrl: "", note: "QR Slot 4 • Manual verification required." }
    ],
    deposits: [],
    withdrawals: [],
    orders: [],
    auditLogs: [],
    stateSig: ""
  },
  termsConsents: {
    version: "v1.0-2026-12",
    byPhone: {},
    history: []
  },
  updatedAt: new Date().toISOString()
};

function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      appState: parsed.appState || DEFAULT_DB.appState,
      termsConsents: parsed.termsConsents || DEFAULT_DB.termsConsents,
      updatedAt: parsed.updatedAt || new Date().toISOString()
    };
  } catch (_) {
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

function writeDb(nextDb) {
  nextDb.updatedAt = new Date().toISOString();
  fs.writeFileSync(DB_FILE, JSON.stringify(nextDb, null, 2), "utf8");
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk.toString("utf8");
      if (body.length > 25 * 1024 * 1024) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (err) { reject(err); }
    });
    req.on("error", reject);
  });
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeMap = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml"
  };
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": mimeMap[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  if (urlPath === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
  }

  if (urlPath === "/api/state" && req.method === "GET") {
    const db = readDb();
    return sendJson(res, 200, {
      ok: true,
      appState: db.appState,
      termsConsents: db.termsConsents,
      updatedAt: db.updatedAt
    });
  }

  if (urlPath === "/api/state" && req.method === "POST") {
    try {
      const payload = await parseBody(req);
      const db = readDb();
      if (payload.appState && typeof payload.appState === "object") db.appState = payload.appState;
      if (payload.termsConsents && typeof payload.termsConsents === "object") db.termsConsents = payload.termsConsents;
      writeDb(db);
      return sendJson(res, 200, { ok: true, updatedAt: db.updatedAt });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message || "Invalid JSON" });
    }
  }

  if (urlPath === "/" || urlPath === "/index.html") {
    return serveStaticFile(res, path.join(PUBLIC_DIR, "index.html"));
  }
  if (urlPath === "/admin" || urlPath === "/admin.html") {
    return serveStaticFile(res, path.join(PUBLIC_DIR, "admin.html"));
  }
  if (urlPath === "/netlify-single" || urlPath === "/netlify-single/index.html") {
    return serveStaticFile(res, path.join(NETLIFY_SINGLE_DIR, "index.html"));
  }

  const safeRel = urlPath.replace(/^\/+/, "");
  const candidate = path.join(PUBLIC_DIR, safeRel);
  if (candidate.startsWith(PUBLIC_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return serveStaticFile(res, candidate);
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`CAFE66 Full-Stack Server running at http://localhost:${PORT}`);
  console.log(`User App     : http://localhost:${PORT}/`);
  console.log(`Admin Panel  : http://localhost:${PORT}/admin.html`);
  console.log(`Single-File  : http://localhost:${PORT}/netlify-single/index.html`);
  console.log(`Database     : ${DB_FILE}`);
});
