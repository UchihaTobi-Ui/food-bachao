export const TEAM_INFO = {
  platformName: "Food Bachao",
  subtitle: "AI-Powered Smart Food Waste Reduction & Sustainable Redistribution Ecosystem",
  slogan: "Don't Just Manage Food Waste. Predict It, Prevent It and Redistribute Surplus.",
  event: "SciX India Hackathon",
  category: "Engineering",
  team: "TORRENT",
  members: ["Soham Gupta", "Bhaskar Yadav"],
  college: "Techno Main Salt Lake, Kolkata",
  roles: [
    { member: "Member 1", scope: "Frontend & UI/UX (React + Tailwind + Charts)" },
    { member: "Member 2", scope: "Backend & REST APIs (Python + FastAPI)" },
    { member: "Member 3", scope: "AI/ML & Demand Forecasting (Pandas + Scikit-learn)" },
    { member: "Member 4", scope: "Database, NGO Matching & FSSAI Safety Integration" },
  ],
};

export const PROBLEM_STATS = [
  {
    metric: "142.5M",
    label: "Undernourished Indians (2023–25)",
    detail: "While 520M cannot afford a healthy diet (2025)",
    source: "FAO et al. SOFI 2026",
  },
  {
    metric: "100+ kg/day",
    label: "Bulk Waste Generator Rule (Apr 2026)",
    detail: "Must process wet waste on-site or obtain an EBWGR certificate",
    source: "MoEFCC SWM Rules, 2026",
  },
  {
    metric: "275 kg/day",
    label: "Single Indian Campus Waste (2025)",
    detail: "~6,700 meals/day (~41g waste per meal, 30-day audit)",
    source: "Amrita Campus Study, 2025",
  },
  {
    metric: "~65% Cut",
    label: "End-of-Day Buffet Surplus Reduction",
    detail: "Achieved via accurate demand estimation vs guesswork",
    source: "Sustainability 14, 5486 (2022)",
  },
];

export const WORKFLOW_STEPS = [
  {
    step: 1,
    title: "Data Collection",
    desc: "Consumption, inventory, occupancy, prep & surplus logs from kitchens and processing units.",
  },
  {
    step: 2,
    title: "AI Prediction",
    desc: "Scikit-learn model forecasts meal demand & flags likely surplus before cooking starts.",
  },
  {
    step: 3,
    title: "Smart Monitoring",
    desc: "Tracks prepared food, ingredient expiry, consumption & remaining food in real time.",
  },
  {
    step: 4,
    title: "FSSAI Safety Check",
    desc: "Human staff sign off time, temperature & sensory checklist (AI never auto-approves safety).",
  },
  {
    step: 5,
    title: "Intelligent Matching",
    desc: "Matches safe surplus to verified NGOs by distance, capacity, food type & operating hours.",
  },
  {
    step: 6,
    title: "Notify & Collect",
    desc: "Alerts sent to NGOs; tracks Available → Matched → Accepted → Pickup → Collected → Delivered.",
  },
  {
    step: 7,
    title: "Impact Analytics",
    desc: "Measures kg prevented, shared & beneficiaries reached — feeding back into Step 2 forecasts.",
  },
];

export const NOVELTY_TABLE = [
  {
    capability: "Demand Forecasting",
    traditional: "Experience and guesswork",
    existing: "Standalone forecasting tools",
    ours: "ML forecast linked directly to prep & surplus prevention",
  },
  {
    capability: "Inventory & Waste Tracking",
    traditional: "Paper logs, spreadsheets",
    existing: "Disconnected inventory software",
    ours: "Stock, expiry, prep & surplus unified in one view",
  },
  {
    capability: "Surplus Redistribution",
    traditional: "Phone calls, ad-hoc donations",
    existing: "Manual donation listing boards",
    ours: "Auto-scored matching to verified NGO partners",
  },
  {
    capability: "Safety & Traceability",
    traditional: "Informal, rarely recorded",
    existing: "Varies widely by platform",
    ours: "FSSAI 2019 checklist, human sign-off & unique audit ID",
  },
  {
    capability: "Impact & Compliance",
    traditional: "Rarely measured",
    existing: "Partial reporting",
    ours: "Kg prevented/shared, beneficiaries & SWM 2026 compost routing",
  },
];

export const PROTOTYPE_SCOPE = {
  workingNow: [
    "FastAPI + SQLite persistent backend with 7 core data entities",
    "Scikit-learn RandomForestRegressor demand forecaster with MAE/R² evaluation",
    "Kitchen meal production entry + automated AI surplus detection",
    "FSSAI 2019 human-in-the-loop safety checklist & SWM 2026 compost diversion",
    "Multi-factor NGO matching engine (Haversine distance, capacity, type, verification)",
    "6-stage redistribution lifecycle tracker & exportable impact reports",
  ],
  simulatedNow: [
    "360 synthetic institutional meal service records for ML baseline training",
    "4 Kolkata institutional kitchens/processing units & 5 verified NGO/compost partners",
    "Simulated SMS/app notification dispatch logs",
  ],
  futurePilot: [
    "Optional ESP32 + HX711 load-cell smart weighing scale (₹6,000–10,000)",
    "Real 30-day pilot with Techno Main Salt Lake canteen & hostel data",
    "Live GPS courier tracking & SMS gateway integration",
  ],
  budgetEstimate: [
    { item: "Cloud hosting & domain (Free-tier MVP possible)", cost: "₹4,000 – ₹6,000" },
    { item: "SMS / Email notification API test credits", cost: "₹1,000 – ₹2,000" },
    { item: "Optional IoT kit (ESP32 + HX711 load cell + scale)", cost: "₹6,000 – ₹10,000" },
    { item: "Field visits & institutional data collection", cost: "₹2,000 – ₹6,000" },
    { item: "Contingency", cost: "₹2,000 – ₹6,000" },
  ],
};

export const REFERENCES = [
  "[1] UNEP (2024). Food Waste Index Report 2024 (78M tonnes Indian household baseline).",
  "[2] FAO et al. (2026). SOFI 2026 (142.5M undernourished; 520M unable to afford healthy diet).",
  "[3] MoEFCC (2026). Solid Waste Management Rules, 2026 (Effective Apr 1, 2026 — 100+ kg/day bulk generators).",
  "[4] Amrita Vishwa Vidyapeetham (2025). Campus food waste tracking (275 kg/day across ~6,700 meals).",
  "[5] FSSAI (2019). Food Safety and Standards (Recovery and Distribution of Surplus Food) Regulations.",
  "[6] Sustainability 14, 5486 (2022). UK & India institutional canteen study (~65% buffet surplus reduction).",
];
