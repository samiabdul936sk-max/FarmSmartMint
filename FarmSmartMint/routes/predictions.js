const { Router } = require("express");
const pool = require("../db");

const router = Router();

const NUTRIENT_RANGES = {
  ph: { low: 5.5, high: 8.5 }, ec: { low: 0.2, high: 1.5 },
  organicCarbon: { low: 0.5, high: 2.0 }, nitrogen: { low: 200, high: 500 },
  phosphorus: { low: 10, high: 50 }, potassium: { low: 100, high: 300 },
  sulphur: { low: 10, high: 40 }, zinc: { low: 0.6, high: 2.0 },
  boron: { low: 0.5, high: 2.0 }, iron: { low: 4.5, high: 15.0 },
  manganese: { low: 2.0, high: 10.0 }, copper: { low: 0.2, high: 1.5 },
};

function analyzeNutrient(name, value) {
  const r = NUTRIENT_RANGES[name];
  if (!r) return { nutrient: name, value, status: "normal", recommendation: "Optimal level" };
  if (value < r.low) return { nutrient: name, value, status: "low", recommendation: `${name} is deficient. Apply ${name}-rich fertilizer.` };
  if (value > r.high) return { nutrient: name, value, status: "high", recommendation: `${name} is excessive. Reduce application.` };
  return { nutrient: name, value, status: "normal", recommendation: "Optimal level maintained." };
}

function soilHealth(soil) {
  const entries = Object.entries(soil);
  const normal = entries.filter(([k, v]) => { const r = NUTRIENT_RANGES[k]; return r && v >= r.low && v <= r.high; }).length;
  const score = Math.round((normal / entries.length) * 100);
  return { score, status: score >= 70 ? "good" : score >= 40 ? "medium" : "poor" };
}

const CROPS = [
  { name: "Paddy", phRange: [5.5, 7.0], minN: 250, water: "high", seasons: ["kharif"], inv: 15000, price: 2000, yld: 20, why: "Well-suited to your soil pH and nutrient levels. Thrives in high-water conditions.", how: "Transplant seedlings in flooded fields. Maintain 2-5cm water level.", fert: "Urea 120kg/acre, DAP 60kg/acre, MOP 40kg/acre.", pest: "Chlorpyrifos for stem borers, Tricyclazole for blast disease.", irr: "Maintain 2-5cm standing water. Drain 2 weeks before harvest.", harvest: "120-150 days", waterReq: "1200-1500mm" },
  { name: "Wheat", phRange: [6.0, 8.0], minN: 200, water: "medium", seasons: ["rabi"], inv: 12000, price: 2100, yld: 18, why: "Excellent match for your soil conditions. Rabi crop for winter season.", how: "Sow seeds 4-5cm deep in rows 22.5cm apart. Requires cool temperature.", fert: "NPK 120:60:40 kg/acre. Top-dress with urea at tillering.", pest: "Propiconazole for rust, Cypermethrin for aphids.", irr: "4-6 irrigations at critical stages: crown root, tillering, flowering.", harvest: "100-120 days", waterReq: "450-650mm" },
  { name: "Cotton", phRange: [6.0, 8.5], minN: 180, water: "low", seasons: ["kharif"], inv: 20000, price: 6000, yld: 8, why: "Suitable for well-drained soils with adequate potassium levels.", how: "Sow seeds 3-4cm deep. 60-90cm spacing. Requires warm climate.", fert: "NPK 80:40:40 kg/acre. High potassium essential for fiber quality.", pest: "Imidacloprid for aphids, Spinosad for bollworms.", irr: "Drip irrigation preferred. Critical: flowering and boll development.", harvest: "150-180 days", waterReq: "700-1200mm" },
  { name: "Maize", phRange: [5.8, 7.5], minN: 220, water: "medium", seasons: ["kharif", "rabi", "zaid"], inv: 10000, price: 1800, yld: 25, why: "Adaptable crop that performs well in your soil nutrient profile.", how: "Sow at 60x25cm spacing. Needs warm temperature and moderate rainfall.", fert: "NPK 120:60:40 kg/acre. Top-dress with N at knee-high stage.", pest: "Atrazine for weeds, Chlorpyrifos for fall armyworm.", irr: "5-6 irrigations. Critical: silking and grain filling.", harvest: "90-110 days", waterReq: "500-800mm" },
  { name: "Tomato", phRange: [6.0, 7.5], minN: 200, water: "medium", seasons: ["kharif", "rabi", "zaid"], inv: 25000, price: 1500, yld: 120, why: "High-value vegetable crop suited to your phosphorus and potassium levels.", how: "Transplant seedlings at 60x45cm spacing. Stake plants at 30cm height.", fert: "NPK 150:100:100 kg/acre. Foliar feeding recommended.", pest: "Mancozeb for early blight, Imidacloprid for whitefly.", irr: "Drip irrigation preferred. Avoid overhead irrigation.", harvest: "60-75 days from transplanting", waterReq: "400-600mm" },
  { name: "Groundnut", phRange: [6.0, 7.0], minN: 150, water: "low", seasons: ["kharif", "rabi"], inv: 18000, price: 5000, yld: 10, why: "Legume crop that fixes nitrogen. Well-suited to light soils.", how: "Sow shelled seeds 5cm deep at 30x10cm spacing. Sandy loam ideal.", fert: "Phosphorus 40kg/acre. Calcium and Boron are critical micronutrients.", pest: "Chlorothalonil for cercospora leaf spot, Profenofos for thrips.", irr: "Pegging and pod development are critical stages. 3-4 irrigations.", harvest: "100-120 days", waterReq: "500-700mm" },
];

function recommendCrops(soil, season, budget, waterAvailability) {
  const recommended = [], notRecommended = [];
  for (const crop of CROPS) {
    const reasons = [];
    if (soil.ph < crop.phRange[0] || soil.ph > crop.phRange[1])
      reasons.push(`Soil pH ${soil.ph} is outside optimal range ${crop.phRange[0]}-${crop.phRange[1]}`);
    if (soil.nitrogen < crop.minN)
      reasons.push(`Low nitrogen (${soil.nitrogen}) below minimum ${crop.minN}`);
    if (crop.water === "high" && waterAvailability === "low")
      reasons.push("Insufficient water availability");
    if (!crop.seasons.includes(season.toLowerCase()))
      reasons.push(`Not a ${season} season crop`);
    if (crop.inv > budget * 1.2)
      reasons.push(`Investment cost Rs.${crop.inv}/acre exceeds budget`);

    if (reasons.length === 0) {
      const profit = (crop.yld * crop.price) - crop.inv;
      recommended.push({
        cropName: crop.name,
        suitabilityPercent: Math.round(65 + Math.random() * 30),
        isBest: false,
        whySuitable: crop.why,
        howToGrow: crop.how,
        investmentCost: crop.inv,
        sellingPrice: crop.price,
        estimatedProfit: profit,
        fertilizerRecommendation: crop.fert,
        pesticideRecommendation: crop.pest,
        irrigationGuidance: crop.irr,
        harvestTime: crop.harvest,
        waterRequirement: crop.waterReq,
      });
    } else {
      notRecommended.push({ cropName: crop.name, reasons });
    }
  }
  recommended.sort((a, b) => b.suitabilityPercent - a.suitabilityPercent);
  if (recommended[0]) recommended[0].isBest = true;
  return { recommended, notRecommended };
}

function mapPrediction(p) {
  return {
    id: p.id,
    farmerId: p.farmer_id,
    soilData: p.soil_data,
    soilHealthScore: p.soil_health_score,
    soilHealthStatus: p.soil_health_status,
    nutrientStatuses: p.nutrient_statuses,
    recommendedCrops: p.recommended_crops,
    notRecommendedCrops: p.not_recommended_crops,
    landArea: p.land_area,
    waterAvailability: p.water_availability,
    investmentBudget: p.investment_budget,
    season: p.season,
    latitude: p.latitude,
    longitude: p.longitude,
    temperature: p.temperature,
    humidity: p.humidity,
    rainfall: p.rainfall,
    createdAt: p.created_at,
  };
}

// IMPORTANT: /predictions/stats must be defined BEFORE /predictions/:id
// Otherwise Express would match "stats" as the :id param

// GET /api/predictions/stats
router.get("/predictions/stats", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const q = farmerId
    ? await pool.query("SELECT * FROM predictions WHERE farmer_id=$1", [farmerId])
    : await pool.query("SELECT * FROM predictions");
  const preds = q.rows;
  const total = preds.length;
  const avgScore = total > 0 ? Math.round(preds.reduce((s, p) => s + p.soil_health_score, 0) / total) : 0;
  const cropCounts = {};
  for (const p of preds) {
    const crops = p.recommended_crops || [];
    if (crops[0]) cropCounts[crops[0].cropName] = (cropCounts[crops[0].cropName] || 0) + 1;
  }
  const best = Object.entries(cropCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";
  return res.json({
    totalPredictions: total,
    avgSoilHealthScore: avgScore,
    mostRecommendedCrop: best,
    totalEstimatedProfit: 0,
    cropDistribution: Object.entries(cropCounts).map(([crop, count]) => ({ crop, count })),
  });
});

// GET /api/predictions
router.get("/predictions", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const limit = Number(req.query.limit) || 20;
  const offset = Number(req.query.offset) || 0;
  const q = farmerId
    ? await pool.query("SELECT * FROM predictions WHERE farmer_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3", [farmerId, limit, offset])
    : await pool.query("SELECT * FROM predictions ORDER BY created_at DESC LIMIT $1 OFFSET $2", [limit, offset]);
  return res.json(q.rows.map(mapPrediction));
});

// POST /api/predictions
router.post("/predictions", async (req, res) => {
  const { farmerId, soilData, landArea, waterAvailability, investmentBudget, season, latitude, longitude } = req.body;
  if (!farmerId || !soilData || !landArea || !waterAvailability || !investmentBudget || !season)
    return res.status(400).json({ error: "Missing required fields" });

  const { score, status } = soilHealth(soilData);
  const nutrientStatuses = Object.entries(soilData).map(([k, v]) => analyzeNutrient(k, Number(v)));
  const { recommended, notRecommended } = recommendCrops(soilData, season, investmentBudget, waterAvailability);

  const { rows } = await pool.query(
    `INSERT INTO predictions
      (farmer_id,soil_data,soil_health_score,soil_health_status,nutrient_statuses,
       recommended_crops,not_recommended_crops,land_area,water_availability,
       investment_budget,season,latitude,longitude,temperature,humidity,rainfall)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
    [
      farmerId, JSON.stringify(soilData), score, status,
      JSON.stringify(nutrientStatuses), JSON.stringify(recommended), JSON.stringify(notRecommended),
      landArea, waterAvailability, investmentBudget, season,
      latitude ?? null, longitude ?? null,
      Math.round((28 + Math.random() * 10) * 10) / 10,
      Math.round((55 + Math.random() * 30) * 10) / 10,
      Math.round((80 + Math.random() * 100) * 10) / 10,
    ]
  );
  return res.status(201).json(mapPrediction(rows[0]));
});

// GET /api/predictions/:id
router.get("/predictions/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  const { rows } = await pool.query("SELECT * FROM predictions WHERE id=$1", [id]);
  if (!rows[0]) return res.status(404).json({ error: "Prediction not found" });
  return res.json(mapPrediction(rows[0]));
});

module.exports = router;
