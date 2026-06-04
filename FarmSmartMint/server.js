require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const crypto = require("crypto");
const pool = require("./db");

// Routes
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const predictionsRoutes = require("./routes/predictions");
const diseaseRoutes = require("./routes/disease");
const chatbotRoutes = require("./routes/chatbot");
const farmersRoutes = require("./routes/farmers");
const feedbackRoutes = require("./routes/feedback");
const notificationsRoutes = require("./routes/notifications");
const analyticsRoutes = require("./routes/analytics");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ── API Routes ─────────────────────────────────────────────────────────────
app.use("/api", authRoutes);
app.use("/api", adminRoutes);
app.use("/api", predictionsRoutes);
app.use("/api", diseaseRoutes);
app.use("/api", chatbotRoutes);
app.use("/api", farmersRoutes);
app.use("/api", feedbackRoutes);
app.use("/api", notificationsRoutes);
app.use("/api", analyticsRoutes);

// Health check
app.get("/api/healthz", (_req, res) => res.json({ status: "ok" }));

// ── Serve React Frontend (SPA) ─────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Auto-Setup: Create Tables + Seed Admin ─────────────────────────────────
async function autoSetup() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS farmers (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        phone VARCHAR(20) NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        village TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        language VARCHAR(5) NOT NULL DEFAULT 'en',
        role VARCHAR(10) NOT NULL DEFAULT 'farmer',
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE TABLE IF NOT EXISTS predictions (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
        soil_data JSONB NOT NULL,
        soil_health_score REAL NOT NULL,
        soil_health_status TEXT NOT NULL,
        nutrient_statuses JSONB NOT NULL,
        recommended_crops JSONB NOT NULL,
        not_recommended_crops JSONB NOT NULL,
        land_area REAL NOT NULL,
        water_availability TEXT NOT NULL,
        investment_budget REAL NOT NULL,
        season TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        temperature REAL,
        humidity REAL,
        rainfall REAL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE TABLE IF NOT EXISTS disease_detections (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
        image_url TEXT NOT NULL,
        disease_name TEXT NOT NULL,
        confidence REAL NOT NULL,
        description TEXT NOT NULL,
        treatment TEXT NOT NULL,
        pesticide_recommendation TEXT NOT NULL,
        severity TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE TABLE IF NOT EXISTS login_logs (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
        ip_address TEXT NOT NULL DEFAULT 'unknown',
        user_agent TEXT NOT NULL DEFAULT 'unknown',
        login_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE TABLE IF NOT EXISTS feedbacks (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'general',
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    // Seed admin account
    const secret = process.env.SESSION_SECRET || "farmsmartmint-secret";
    const hash = crypto.createHash("sha256").update("sami@123" + secret).digest("hex");
    const existing = await pool.query("SELECT id FROM farmers WHERE role='admin' LIMIT 1");
    if (existing.rows.length === 0) {
      await pool.query(
        "INSERT INTO farmers (name,phone,email,village,password_hash,language,role) VALUES ($1,$2,$3,$4,$5,'en','admin')",
        ["FarmAdmin", "8341849936", "admin@farmsmartmint.com", "Headquarters", hash]
      );
      console.log("✅ Admin account created → Phone: 8341849936 | Password: sami@123");
    } else {
      await pool.query(
        "UPDATE farmers SET phone=$1, password_hash=$2 WHERE role='admin'",
        ["8341849936", hash]
      );
    }
  } catch (err) {
    console.error("\n❌ Database setup failed:", err.message);
    console.error("Make sure PostgreSQL is running and DATABASE_URL in .env is correct.\n");
  }
}

// ── Start Server ──────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`\n🌱 FarmSmartMint is running!`);
  console.log(`   App  → http://localhost:${PORT}`);
  console.log(`   Admin → http://localhost:${PORT}/admin`);
  console.log(`   Login: Phone=8341849936 | Email=admin@farmsmartmint.com | Password=sami@123\n`);
  await autoSetup();
});
