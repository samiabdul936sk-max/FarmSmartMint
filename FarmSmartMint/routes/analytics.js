const { Router } = require("express");
const pool = require("../db");

const router = Router();

// GET /api/analytics/dashboard
router.get("/analytics/dashboard", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const q = farmerId
    ? await pool.query("SELECT * FROM predictions WHERE farmer_id=$1 ORDER BY created_at DESC", [farmerId])
    : await pool.query("SELECT * FROM predictions ORDER BY created_at DESC");
  const preds = q.rows;
  const total = preds.length;
  const avgScore = total > 0 ? Math.round(preds.reduce((s, p) => s + p.soil_health_score, 0) / total) : 0;

  const cropCounts = {};
  let totalProfit = 0;
  for (const p of preds) {
    const crops = p.recommended_crops || [];
    const best = crops.find(c => c.isBest);
    if (best) {
      cropCounts[best.cropName] = (cropCounts[best.cropName] || 0) + 1;
      totalProfit += best.estimatedProfit || 0;
    }
  }
  const bestCrop = Object.entries(cropCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";

  const recentPredictions = preds.slice(0, 5).map(p => ({
    id: p.id, farmerId: p.farmer_id, soilData: p.soil_data,
    soilHealthScore: p.soil_health_score, soilHealthStatus: p.soil_health_status,
    nutrientStatuses: p.nutrient_statuses, recommendedCrops: p.recommended_crops,
    notRecommendedCrops: p.not_recommended_crops, landArea: p.land_area,
    waterAvailability: p.water_availability, investmentBudget: p.investment_budget,
    season: p.season, createdAt: p.created_at,
  }));

  return res.json({
    totalPredictions: total,
    avgSoilScore: avgScore,
    bestCropThisSeason: bestCrop,
    estimatedProfitThisMonth: Math.round(totalProfit),
    recentPredictions,
    pendingNotifications: 0,
    soilHealthStatus: preds[0]?.soil_health_status || "medium",
  });
});

// GET /api/analytics/soil
router.get("/analytics/soil", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const q = farmerId
    ? await pool.query("SELECT * FROM predictions WHERE farmer_id=$1 ORDER BY created_at LIMIT 30", [farmerId])
    : await pool.query("SELECT * FROM predictions ORDER BY created_at LIMIT 30");
  const preds = q.rows;

  if (preds.length === 0) {
    return res.json({ avgPh: 6.8, avgNitrogen: 280, avgPhosphorus: 22, avgPotassium: 180, avgOrganicCarbon: 0.8, nutrientTrends: [], soilHealthHistory: [] });
  }

  const avgField = (key) => preds.reduce((s, p) => s + ((p.soil_data || {})[key] || 0), 0) / preds.length;

  return res.json({
    avgPh: Math.round(avgField("ph") * 10) / 10,
    avgNitrogen: Math.round(avgField("nitrogen")),
    avgPhosphorus: Math.round(avgField("phosphorus")),
    avgPotassium: Math.round(avgField("potassium")),
    avgOrganicCarbon: Math.round(avgField("organicCarbon") * 10) / 10,
    nutrientTrends: preds.map(p => ({
      date: new Date(p.created_at).toISOString().slice(0, 10),
      ph: (p.soil_data || {}).ph,
      nitrogen: (p.soil_data || {}).nitrogen,
      phosphorus: (p.soil_data || {}).phosphorus,
      potassium: (p.soil_data || {}).potassium,
    })),
    soilHealthHistory: preds.map(p => ({
      date: new Date(p.created_at).toISOString().slice(0, 10),
      score: p.soil_health_score,
    })),
  });
});

// GET /api/analytics/crops
router.get("/analytics/crops", async (req, res) => {
  const farmerId = req.query.farmerId ? Number(req.query.farmerId) : null;
  const q = farmerId
    ? await pool.query("SELECT * FROM predictions WHERE farmer_id=$1", [farmerId])
    : await pool.query("SELECT * FROM predictions");
  const preds = q.rows;

  const cropStats = {};
  const seasonCount = {};
  const monthlyProfit = {};

  for (const p of preds) {
    const crops = p.recommended_crops || [];
    const best = crops[0];
    if (best) {
      if (!cropStats[best.cropName]) cropStats[best.cropName] = { count: 0, totalProfit: 0 };
      cropStats[best.cropName].count++;
      cropStats[best.cropName].totalProfit += best.estimatedProfit || 0;
    }
    seasonCount[p.season] = (seasonCount[p.season] || 0) + 1;
    const month = new Date(p.created_at).toISOString().slice(0, 7);
    monthlyProfit[month] = (monthlyProfit[month] || 0) + (best?.estimatedProfit || 0);
  }

  return res.json({
    totalCropsRecommended: preds.length,
    cropFrequency: Object.entries(cropStats).map(([crop, s]) => ({
      crop, count: s.count, avgProfit: s.count > 0 ? Math.round(s.totalProfit / s.count) : 0
    })),
    profitTrend: Object.entries(monthlyProfit).sort().map(([month, profit]) => ({ month, profit })),
    seasonDistribution: Object.entries(seasonCount).map(([season, count]) => ({ season, count })),
  });
});

// GET /api/analytics/village
router.get("/analytics/village", async (req, res) => {
  const farmers = (await pool.query("SELECT * FROM farmers")).rows;
  const preds = (await pool.query("SELECT * FROM predictions")).rows;

  const map = {};
  for (const f of farmers) {
    if (!map[f.village]) map[f.village] = { ids: new Set(), scores: [], crops: [] };
    map[f.village].ids.add(f.id);
  }
  for (const p of preds) {
    const f = farmers.find(x => x.id === p.farmer_id);
    if (!f || !map[f.village]) continue;
    map[f.village].scores.push(p.soil_health_score);
    const best = (p.recommended_crops || []).find(c => c.isBest);
    if (best) map[f.village].crops.push(best.cropName);
  }

  return res.json(Object.entries(map).map(([village, d]) => {
    const avg = d.scores.length ? Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length) : 0;
    const cc = {};
    d.crops.forEach(c => cc[c] = (cc[c] || 0) + 1);
    const topCrop = Object.entries(cc).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";
    return { village, farmerCount: d.ids.size, avgSoilHealth: avg, topCrop, totalPredictions: d.scores.length };
  }));
});

module.exports = router;
