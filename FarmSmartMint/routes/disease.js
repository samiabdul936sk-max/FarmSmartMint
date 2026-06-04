const { Router } = require("express");
const pool = require("../db");

const router = Router();

const DISEASES = [
  { name: "Leaf Blight", desc: "Fungal disease causing brown lesions on leaves that merge and kill leaf tissue.", treatment: "Remove infected leaves. Apply copper-based fungicide. Improve air circulation.", pesticide: "Mancozeb 75WP @ 2.5g/L or Carbendazim 50WP @ 1g/L. Spray every 10 days.", severity: "moderate" },
  { name: "Powdery Mildew", desc: "White powdery fungal growth on leaves, reducing photosynthesis and yield.", treatment: "Apply sulfur-based fungicide. Avoid overhead irrigation. Ensure proper spacing.", pesticide: "Wettable Sulfur 80WP @ 3g/L or Hexaconazole 5EC @ 2ml/L. Repeat after 14 days.", severity: "mild" },
  { name: "Root Rot", desc: "Soil-borne fungal disease causing root decay, wilting, and plant death.", treatment: "Improve drainage. Treat soil with Trichoderma. Remove infected plants.", pesticide: "Metalaxyl 35WS as seed treatment. Soil drench with Carbendazim 1g/L.", severity: "severe" },
  { name: "Bacterial Wilt", desc: "Bacterial infection causing rapid wilting despite adequate water supply.", treatment: "No chemical cure. Remove and destroy infected plants. Practice crop rotation.", pesticide: "Preventive: Copper oxychloride 3g/L. Streptomycin sulfate as foliar spray.", severity: "severe" },
  { name: "Yellow Mosaic Virus", desc: "Viral disease causing yellow and green mosaic pattern on leaves.", treatment: "Control whitefly vectors. Remove infected plants. Use resistant varieties.", pesticide: "Imidacloprid 17.8SL @ 0.5ml/L to control whitefly vectors. No direct viral cure.", severity: "moderate" },
  { name: "Rust Disease", desc: "Fungal disease producing orange-brown pustules on leaves and stems.", treatment: "Apply triazole fungicides. Avoid late planting. Use resistant varieties.", pesticide: "Propiconazole 25EC @ 1ml/L or Tebuconazole 250EC @ 1ml/L. Spray at first sign.", severity: "mild" },
];

function mapDetection(r) {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    imageUrl: r.image_url,
    diseaseName: r.disease_name,
    confidence: r.confidence,
    description: r.description,
    treatment: r.treatment,
    pesticideRecommendation: r.pesticide_recommendation,
    severity: r.severity,
    createdAt: r.created_at,
  };
}

// POST /api/disease/detect
router.post("/disease/detect", async (req, res) => {
  const { farmerId, imageUrl, cropType } = req.body;
  if (!farmerId || !imageUrl)
    return res.status(400).json({ error: "farmerId and imageUrl required" });

  const d = DISEASES[Math.floor(Math.random() * DISEASES.length)];
  const confidence = Math.round((72 + Math.random() * 25) * 10) / 10;

  const { rows } = await pool.query(
    "INSERT INTO disease_detections (farmer_id,image_url,disease_name,confidence,description,treatment,pesticide_recommendation,severity) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
    [farmerId, imageUrl, d.name, confidence, d.desc, d.treatment, d.pesticide, d.severity]
  );
  return res.json(mapDetection(rows[0]));
});

// GET /api/disease/history
router.get("/disease/history", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const q = farmerId
    ? await pool.query("SELECT * FROM disease_detections WHERE farmer_id=$1 ORDER BY created_at DESC", [farmerId])
    : await pool.query("SELECT * FROM disease_detections ORDER BY created_at DESC");
  return res.json(q.rows.map(mapDetection));
});

module.exports = router;
