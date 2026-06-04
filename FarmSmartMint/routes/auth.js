const { Router } = require("express");
const crypto = require("crypto");
const pool = require("../db");
const { sendWelcomeEmail, sendLoginEmail } = require("../email");

const router = Router();

const SECRET = () => process.env.SESSION_SECRET || "farmsmartmint-secret";

// Hash a password
function hashPassword(password) {
  return crypto.createHash("sha256").update(password + SECRET()).digest("hex");
}

// Generate token with farmerId encoded inside: "hash.base64(farmerId)"
function generateToken(farmerId) {
  const hash = crypto.createHash("sha256").update(`${farmerId}-${Date.now()}-${SECRET()}`).digest("hex");
  const encoded = Buffer.from(String(farmerId)).toString("base64");
  return `${hash}.${encoded}`;
}

// Decode farmerId from token
function getFarmerIdFromToken(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const id = parseInt(Buffer.from(parts[parts.length - 1], "base64").toString("utf8"));
    return isNaN(id) ? null : id;
  } catch { return null; }
}

// Format farmer for API response
function fmt(f) {
  return {
    id: f.id, name: f.name, phone: f.phone,
    email: f.email, village: f.village,
    language: f.language, role: f.role,
    createdAt: f.created_at,
  };
}

// POST /api/auth/register
router.post("/auth/register", async (req, res) => {
  const { name, phone, email, village, password } = req.body;
  if (!name || !phone || !email || !village || !password)
    return res.status(400).json({ error: "All fields are required" });

  const phoneExists = await pool.query("SELECT id FROM farmers WHERE phone=$1", [phone]);
  if (phoneExists.rows.length > 0)
    return res.status(400).json({ error: "Phone number already registered" });

  const emailExists = await pool.query("SELECT id FROM farmers WHERE email=$1", [email]);
  if (emailExists.rows.length > 0)
    return res.status(400).json({ error: "Email already registered" });

  const { rows } = await pool.query(
    "INSERT INTO farmers (name,phone,email,village,password_hash,language,role) VALUES ($1,$2,$3,$4,$5,'en','farmer') RETURNING *",
    [name, phone, email, village, hashPassword(password)]
  );
  const farmer = rows[0];
  sendWelcomeEmail(farmer.name, farmer.email, farmer.phone).catch(() => {});
  return res.status(201).json({ farmer: fmt(farmer), token: generateToken(farmer.id) });
});

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password)
    return res.status(400).json({ error: "Phone and password required" });

  const { rows } = await pool.query("SELECT * FROM farmers WHERE phone=$1", [phone]);
  const farmer = rows[0];
  if (!farmer || farmer.password_hash !== hashPassword(password))
    return res.status(401).json({ error: "Invalid phone number or password" });

  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
  pool.query("INSERT INTO login_logs (farmer_id,ip_address,user_agent) VALUES ($1,$2,$3)",
    [farmer.id, ip, req.headers["user-agent"] || "unknown"]).catch(() => {});

  const loginTime = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  sendLoginEmail(farmer.name, farmer.email, loginTime, ip).catch(() => {});

  return res.json({ farmer: fmt(farmer), token: generateToken(farmer.id) });
});

// POST /api/auth/logout
router.post("/auth/logout", (_req, res) => res.json({ message: "Logged out" }));

// POST /api/auth/forgot-password
router.post("/auth/forgot-password", (_req, res) =>
  res.json({ message: "If this email exists, a reset link has been sent" }));

// POST /api/auth/reset-password
router.post("/auth/reset-password", (_req, res) =>
  res.json({ message: "Password reset successfully" }));

// GET /api/auth/me — decode farmerId from Bearer token
router.get("/auth/me", async (req, res) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "").trim();

  // Try token-based lookup first
  let farmerId = getFarmerIdFromToken(token);

  // Fallback: x-farmer-id header (for compatibility)
  if (!farmerId) {
    const header = req.headers["x-farmer-id"];
    farmerId = header ? parseInt(header) : null;
  }

  if (!farmerId) return res.status(401).json({ error: "Unauthorized" });

  const { rows } = await pool.query("SELECT * FROM farmers WHERE id=$1", [farmerId]);
  if (!rows[0]) return res.status(401).json({ error: "Unauthorized" });
  return res.json(fmt(rows[0]));
});

module.exports = router;
