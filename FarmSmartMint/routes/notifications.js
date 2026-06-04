const { Router } = require("express");
const pool = require("../db");

const router = Router();

// GET /api/notifications
router.get("/notifications", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const q = farmerId
    ? await pool.query("SELECT * FROM notifications WHERE farmer_id=$1 ORDER BY created_at DESC", [farmerId])
    : await pool.query("SELECT * FROM notifications ORDER BY created_at DESC");
  return res.json(q.rows.map(n => ({
    id: n.id,
    farmerId: n.farmer_id,
    title: n.title,
    message: n.message,
    type: n.type,
    isRead: n.is_read,
    createdAt: n.created_at,
  })));
});

// PATCH /api/notifications/:id/read
router.patch("/notifications/:id/read", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  await pool.query("UPDATE notifications SET is_read=true WHERE id=$1", [id]);
  return res.json({ message: "Notification marked as read" });
});

module.exports = router;
