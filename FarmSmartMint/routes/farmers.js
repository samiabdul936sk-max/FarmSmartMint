const { Router } = require("express");
const pool = require("../db");

const router = Router();

function fmt(f) {
  return {
    id: f.id, name: f.name, phone: f.phone,
    email: f.email, village: f.village,
    language: f.language, role: f.role,
    createdAt: f.created_at,
  };
}

// GET /api/farmers/:id
router.get("/farmers/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  const { rows } = await pool.query("SELECT * FROM farmers WHERE id=$1", [id]);
  if (!rows[0]) return res.status(404).json({ error: "Farmer not found" });
  return res.json(fmt(rows[0]));
});

// PATCH /api/farmers/:id
router.patch("/farmers/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  const { name, email, village, phone } = req.body;
  const setClauses = [];
  const values = [];

  if (name)    { setClauses.push(`name=$${values.length + 1}`);    values.push(name); }
  if (email)   { setClauses.push(`email=$${values.length + 1}`);   values.push(email); }
  if (village) { setClauses.push(`village=$${values.length + 1}`); values.push(village); }
  if (phone)   { setClauses.push(`phone=$${values.length + 1}`);   values.push(phone); }

  if (!setClauses.length) return res.status(400).json({ error: "Nothing to update" });

  values.push(id);
  const { rows } = await pool.query(
    `UPDATE farmers SET ${setClauses.join(",")} WHERE id=$${values.length} RETURNING *`,
    values
  );
  if (!rows[0]) return res.status(404).json({ error: "Farmer not found" });
  return res.json(fmt(rows[0]));
});

// PATCH /api/farmers/:id/language
router.patch("/farmers/:id/language", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  const { language } = req.body;
  if (!["en", "te", "hi"].includes(language))
    return res.status(400).json({ error: "Invalid language. Use: en, te, or hi" });

  await pool.query("UPDATE farmers SET language=$1 WHERE id=$2", [language, id]);
  return res.json({ message: "Language updated successfully" });
});

module.exports = router;
