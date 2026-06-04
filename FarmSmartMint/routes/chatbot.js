const { Router } = require("express");

const router = Router();

const RESPONSES = {
  fertilizer: {
    en: { response: "Apply NPK fertilizers based on soil test results. Nitrogen promotes leafy growth, Phosphorus supports root development, and Potassium improves fruit quality. Apply in split doses for better absorption.", suggestions: ["Best fertilizer for paddy?", "How much urea per acre?", "When to apply DAP?"] },
    te: { response: "మీ మట్టి పరీక్ష ఆధారంగా NPK ఎరువులు వాడండి. నైట్రోజన్ ఆకు పెరుగుదలకు, ఫాస్పరస్ వేరు అభివృద్ధికి సహాయపడుతుంది.", suggestions: ["వరికి ఏ ఎరువు?", "ఎకరాకు యూరియా ఎంత?", "DAP ఎప్పుడు వేయాలి?"] },
    hi: { response: "मिट्टी परीक्षण के आधार पर NPK उर्वरक डालें। नाइट्रोजन पत्ती वृद्धि, फॉस्फोरस जड़ विकास, पोटैशियम फल गुणवत्ता के लिए सहायक है।", suggestions: ["धान के लिए खाद?", "एक एकड़ में यूरिया?", "DAP कब डालें?"] }
  },
  disease: {
    en: { response: "Manage crop diseases through Integrated Pest Management (IPM). Use disease-resistant varieties, maintain field hygiene, and apply fungicides as recommended. Monitor crops regularly.", suggestions: ["How to identify leaf blight?", "Pesticide for powdery mildew?", "How to prevent rust disease?"] },
    te: { response: "పంట వ్యాధులను IPM ద్వారా నియంత్రించండి. వ్యాధి-నిరోధక రకాలు వాడండి. పంటను క్రమం తప్పకుండా పరిశీలించండి.", suggestions: ["ఆకు తెగులు గుర్తింపు?", "పొడి తెగులుకు పురుగుమందు?", "తుప్పు వ్యాధి నివారణ?"] },
    hi: { response: "एकीकृत कीट प्रबंधन से रोगों को नियंत्रित करें। रोग-प्रतिरोधी किस्में उपयोग करें और नियमित निगरानी करें।", suggestions: ["पत्ती झुलसा पहचान?", "पाउडरी मिल्ड्यू का इलाज?", "रतुआ रोग रोकथाम?"] }
  },
  weather: {
    en: { response: "Weather greatly influences crop selection. Monitor temperature, humidity, and rainfall. In high-temperature conditions, use drought-resistant varieties. Use forecasts for irrigation scheduling.", suggestions: ["How does rainfall affect crop choice?", "Best crops for dry weather?", "Manage crops in drought?"] },
    te: { response: "వాతావరణం పంట ఎంపికపై ప్రభావం చూపుతుంది. ఉష్ణోగ్రత, తేమ, వర్షపాతం గమనించండి.", suggestions: ["వర్షపాతం ప్రభావం?", "వేసవిలో పంటలు?", "కరువులో పంట నిర్వహణ?"] },
    hi: { response: "मौसम फसल चयन पर बड़ा प्रभाव डालता है। तापमान और वर्षा की निगरानी करें।", suggestions: ["वर्षा का फसल पर असर?", "गर्मी में फसलें?", "सूखे में फसल प्रबंधन?"] }
  },
  irrigation: {
    en: { response: "Efficient irrigation is key to good yields. Drip irrigation saves 30-50% water. Flood irrigation suits rice and sugarcane. Always irrigate at critical growth stages: germination, flowering, and grain filling.", suggestions: ["Best irrigation for wheat?", "How to set up drip irrigation?", "When to irrigate cotton?"] },
    te: { response: "సమర్థవంతమైన నీటిపారుదల మంచి దిగుబడికి కీలకం. డ్రిప్ ఇరిగేషన్ 30-50% నీరు ఆదా చేస్తుంది.", suggestions: ["గోధుమకు నీటిపారుదల?", "డ్రిప్ ఇరిగేషన్ ఎలా?", "పత్తికి ఎప్పుడు నీరు?"] },
    hi: { response: "कुशल सिंचाई अच्छी उपज की कुंजी है। ड्रिप सिंचाई 30-50% पानी बचाती है।", suggestions: ["गेहूं के लिए सिंचाई?", "ड्रिप सिंचाई कैसे?", "कपास में कब पानी?"] }
  },
  default: {
    en: { response: "I'm your FarmSmartMint AI assistant! I can help with soil health, crop selection, fertilizers, pest management, weather conditions, and farming techniques. What would you like to know?", suggestions: ["How to improve soil health?", "Which crops suit my area?", "How to detect crop diseases?"] },
    te: { response: "నేను మీ FarmSmartMint AI సహాయకుడిని! మట్టి, పంట, ఎరువులు, తెగుళ్ళు గురించి సహాయం చేయగలను.", suggestions: ["మట్టి ఆరోగ్యం మెరుగు?", "నా ప్రాంతానికి పంటలు?", "వ్యాధి గుర్తింపు?"] },
    hi: { response: "मैं आपका FarmSmartMint AI सहायक हूं! मिट्टी, फसल, उर्वरक और कीट प्रबंधन में मदद कर सकता हूं।", suggestions: ["मिट्टी सुधार कैसे?", "मेरे क्षेत्र की फसल?", "रोग कैसे पहचानें?"] }
  }
};

// POST /api/chatbot/message
router.post("/chatbot/message", (req, res) => {
  const { farmerId, message, language = "en" } = req.body;
  if (!farmerId || !message)
    return res.status(400).json({ error: "farmerId and message required" });

  const lang = ["en", "te", "hi"].includes(language) ? language : "en";
  const msg = message.toLowerCase();

  let topic = "default";
  if (msg.includes("fertilizer") || msg.includes("ఎరువు") || msg.includes("उर्वरक") || msg.includes("urea") || msg.includes("npk"))
    topic = "fertilizer";
  else if (msg.includes("disease") || msg.includes("pest") || msg.includes("తెగులు") || msg.includes("रोग") || msg.includes("blight") || msg.includes("mildew"))
    topic = "disease";
  else if (msg.includes("weather") || msg.includes("rain") || msg.includes("వాతావరణం") || msg.includes("मौसम"))
    topic = "weather";
  else if (msg.includes("water") || msg.includes("irrigat") || msg.includes("నీరు") || msg.includes("सिंचाई"))
    topic = "irrigation";

  return res.json(RESPONSES[topic]?.[lang] || RESPONSES.default[lang]);
});

module.exports = router;
