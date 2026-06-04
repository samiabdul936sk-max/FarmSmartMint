const { Router } = require("express");
const crypto = require("crypto");
const pool = require("../db");

const router = Router();

const SECRET = () => process.env.SESSION_SECRET || "farmsmartmint-secret";

function hashPassword(password) {
  return crypto.createHash("sha256").update(password + SECRET()).digest("hex");
}

function generateToken(farmerId) {
  const hash = crypto.createHash("sha256").update(`admin-${farmerId}-${Date.now()}-${SECRET()}`).digest("hex");
  const encoded = Buffer.from(String(farmerId)).toString("base64");
  return `${hash}.${encoded}`;
}

function fmtFarmer(f) {
  return {
    id: f.id, name: f.name, phone: f.phone,
    email: f.email, village: f.village,
    language: f.language, role: f.role,
    createdAt: f.created_at,
  };
}

// POST /api/admin/login
router.post("/admin/login", async (req, res) => {
  const { phone, email, password } = req.body;
  if (!phone || !email || !password)
    return res.status(400).json({ error: "Phone, email and password required" });

  const { rows } = await pool.query("SELECT * FROM farmers WHERE phone=$1 AND role='admin'", [phone]);
  const admin = rows[0];

  if (!admin)
    return res.status(401).json({ error: "Invalid admin credentials" });
  if (admin.email.toLowerCase() !== email.toLowerCase())
    return res.status(401).json({ error: "Invalid admin credentials" });
  if (admin.password_hash !== hashPassword(password))
    return res.status(401).json({ error: "Invalid admin credentials" });

  return res.json({ farmer: fmtFarmer(admin), token: generateToken(admin.id) });
});

// GET /api/admin/stats
router.get("/admin/stats", async (_req, res) => {
  const users = (await pool.query("SELECT * FROM farmers WHERE role='farmer'")).rows;
  const preds = (await pool.query("SELECT * FROM predictions")).rows;
  const diseases = (await pool.query("SELECT id FROM disease_detections")).rows;
  const feedbacks = (await pool.query("SELECT rating FROM feedbacks")).rows;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const newUsers = users.filter(u => new Date(u.created_at) >= startOfMonth).length;
  const avgRating = feedbacks.length > 0
    ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length : 0;
  const villages = new Set(users.map(u => u.village));

  const cropCounts = {};
  for (const p of preds) {
    const crops = p.recommended_crops || [];
    const best = crops.find(c => c.isBest);
    if (best) cropCounts[best.cropName] = (cropCounts[best.cropName] || 0) + 1;
  }
  const topCrop = Object.entries(cropCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";

  return res.json({
    totalUsers: users.length,
    totalPredictions: preds.length,
    totalDiseaseDetections: diseases.length,
    totalFeedbacks: feedbacks.length,
    avgRating: Math.round(avgRating * 10) / 10,
    newUsersThisMonth: newUsers,
    activeVillages: villages.size,
    topCrop,
  });
});

// GET /api/admin/users
router.get("/admin/users", async (_req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM farmers WHERE role='farmer' ORDER BY created_at DESC"
  );
  return res.json(rows.map(fmtFarmer));
});

// GET /api/admin/login-activity
router.get("/admin/login-activity", async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT l.id, l.farmer_id, l.ip_address, l.user_agent, l.login_at,
           f.name as farmer_name, f.phone as farmer_phone,
           f.email as farmer_email, f.village
    FROM login_logs l
    JOIN farmers f ON f.id = l.farmer_id
    ORDER BY l.login_at DESC LIMIT 200
  `);
  return res.json(rows.map(l => ({
    id: l.id,
    farmerId: l.farmer_id,
    farmerName: l.farmer_name,
    farmerPhone: l.farmer_phone,
    farmerEmail: l.farmer_email,
    village: l.village,
    ipAddress: l.ip_address,
    userAgent: l.user_agent,
    loginAt: l.login_at,
  })));
});

// DELETE /api/admin/users/:id
router.delete("/admin/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  await pool.query("DELETE FROM farmers WHERE id=$1 AND role='farmer'", [id]);
  return res.json({ message: "User deleted successfully" });
});

module.exports = router;
