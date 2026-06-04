const { Router } = require("express");
const pool = require("../db");

const router = Router();

// GET /api/feedback
router.get("/feedback", async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT f.id, f.farmer_id, fn.name AS farmer_name,
           f.rating, f.message, f.created_at
    FROM feedbacks f
    LEFT JOIN farmers fn ON fn.id = f.farmer_id
    ORDER BY f.created_at DESC
  `);
  return res.json(rows.map(f => ({
    id: f.id,
    farmerId: f.farmer_id,
    farmerName: f.farmer_name || "Anonymous",
    rating: f.rating,
    message: f.message,
    createdAt: f.created_at,
  })));
});

// POST /api/feedback
router.post("/feedback", async (req, res) => {
  const { farmerId, rating, message } = req.body;
  if (!farmerId || rating === undefined || !message)
    return res.status(400).json({ error: "Missing required fields" });
  if (rating < 1 || rating > 5)
    return res.status(400).json({ error: "Rating must be between 1 and 5" });

  const { rows } = await pool.query(
    "INSERT INTO feedbacks (farmer_id,rating,message) VALUES ($1,$2,$3) RETURNING *",
    [farmerId, rating, message]
  );
  const farmer = (await pool.query("SELECT name FROM farmers WHERE id=$1", [farmerId])).rows[0];

  return res.status(201).json({
    id: rows[0].id,
    farmerId: rows[0].farmer_id,
    farmerName: farmer?.name || "Anonymous",
    rating: rows[0].rating,
    message: rows[0].message,
    createdAt: rows[0].created_at,
  });
});

module.exports = router;
