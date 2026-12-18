/* Zero-dependency HTTP server + Account Auth & Per-User Storage API for MyStudy */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3456;
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const ACCOUNTS_FILE = path.join(DATA_DIR, "accounts.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ACCOUNTS_FILE)) {
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify({ accounts: [], sessions: {} }, null, 2), "utf8");
  }
}

function readDb() {
  ensureDataFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, "utf8"));
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      sessions: parsed.sessions && typeof parsed.sessions === "object" ? parsed.sessions : {}
    };
  } catch {
    return { accounts: [], sessions: {} };
  }
}

function writeDb(db) {
  ensureDataFile();
  fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(db, null, 2), "utf8");
}

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), s, 32).toString("hex");
  return { salt: s, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function getAuthToken(req) {
  const hdr = req.headers.authorization || "";
  if (hdr.startsWith("Bearer ")) return hdr.slice(7).trim();
  return "";
}

function sanitizeAccount(acc) {
  return {
    id: acc.id,
    username: acc.username,
    name: acc.name,
    school: acc.school,
    grade: acc.grade,
    createdAt: acc.createdAt
  };
}

async function handleApi(req, res, urlPath) {
  try {
    if (req.method === "POST" && urlPath === "/api/auth/register") {
      return sendJson(res, 403, { error: "MyStudy: creazione account temporaneamente sospesa. Carica il tuo file JSON per recuperare un account esistente." });
    }

    if (req.method === "POST" && urlPath === "/api/auth/recover") {
      const body = await parseBody(req);
      const reg = body.register;
      if (!reg || typeof reg !== "object") {
        return sendJson(res, 400, { error: "File JSON non valido." });
      }
      const s = reg.settings || {};
      const username = String(s.username || s.studentName || "student").trim().toLowerCase().replace(/\s+/g, ".") || "student";
      const name = String(s.studentName || "Studente").trim();
      const school = String(s.schoolName || "").trim();
      const grade = String(s.className || "").trim();

      const db = readDb();
      let account = db.accounts.find(a => a.username.toLowerCase() === username.toLowerCase());
      const token = crypto.randomBytes(24).toString("hex");

      if (account) {
        account.name = name || account.name;
        account.school = school || account.school;
        account.grade = grade || account.grade;
        account.register = reg;
      } else {
        const { salt, hash } = hashPassword(crypto.randomBytes(16).toString("hex"));
        account = {
          id: "usr_" + crypto.randomBytes(8).toString("hex"),
          username,
          passwordSalt: salt,
          passwordHash: hash,
          name,
          school,
          grade,
          createdAt: new Date().toISOString(),
          register: reg
        };
        db.accounts.push(account);
      }

      db.sessions[token] = account.id;
      writeDb(db);

      return sendJson(res, 200, {
        token,
        user: sanitizeAccount(account),
        register: account.register
      });
    }

    if (req.method === "POST" && urlPath === "/api/auth/login") {
      const body = await parseBody(req);
      const username = String(body.username || "").trim();
      const password = String(body.password || "");

      if (!username || !password) {
        return sendJson(res, 400, { error: "Enter both username and password." });
      }

      const db = readDb();
      const account = db.accounts.find(a => a.username.toLowerCase() === username.toLowerCase());
      if (!account || !verifyPassword(password, account.passwordSalt, account.passwordHash)) {
        return sendJson(res, 401, { error: "Invalid username or password." });
      }

      const token = crypto.randomBytes(24).toString("hex");
      db.sessions[token] = account.id;
      writeDb(db);

      return sendJson(res, 200, {
        token,
        user: sanitizeAccount(account),
        register: account.register
      });
    }

    if (req.method === "GET" && urlPath === "/api/auth/me") {
      const token = getAuthToken(req);
      if (!token) return sendJson(res, 401, { error: "Not authenticated" });

      const db = readDb();
      const userId = db.sessions[token];
      const account = db.accounts.find(a => a.id === userId);
      if (!account) return sendJson(res, 401, { error: "Session expired" });

      return sendJson(res, 200, {
        user: sanitizeAccount(account),
        register: account.register
      });
    }

    if (req.method === "POST" && urlPath === "/api/auth/logout") {
      const token = getAuthToken(req);
      if (token) {
        const db = readDb();
        delete db.sessions[token];
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "PUT" && urlPath === "/api/register") {
      const token = getAuthToken(req);
      if (!token) return sendJson(res, 401, { error: "Not authenticated" });

      const db = readDb();
      const userId = db.sessions[token];
      const account = db.accounts.find(a => a.id === userId);
      if (!account) return sendJson(res, 401, { error: "Session expired" });

      const body = await parseBody(req);
      if (body.register && typeof body.register === "object") {
        account.register = body.register;
        if (body.register.settings) {
          if (body.register.settings.studentName) account.name = body.register.settings.studentName;
          if (body.register.settings.schoolName) account.school = body.register.settings.schoolName;
          if (body.register.settings.className) account.grade = body.register.settings.className;
        }
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true, user: sanitizeAccount(account) });
    }

    return sendJson(res, 404, { error: "API route not found" });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || "Server error" });
  }
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath.startsWith("/api/")) {
    handleApi(req, res, urlPath);
    return;
  }

  let filePath = path.join(ROOT, urlPath === "/" ? "index.html" : urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  // Never serve the credentials DB directly as a static file
  if (filePath.startsWith(DATA_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const base = path.basename(filePath);
    const headers = {
      "Content-Type": base === "manifest.json" ? "application/manifest+json; charset=utf-8" : (MIME[ext] || "application/octet-stream")
    };
    if (base === "sw.js") {
      headers["Cache-Control"] = "no-cache";
      headers["Service-Worker-Allowed"] = "/";
    }
    res.writeHead(200, headers);
    res.end(data);
  });
});

ensureDataFile();
server.listen(PORT, "127.0.0.1", () => {
  console.log(`MyStudy running at http://127.0.0.1:${PORT}`);
});
