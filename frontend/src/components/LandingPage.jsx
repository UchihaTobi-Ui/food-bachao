import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  Brain,
  CheckCircle2,
  CloudRain,
  Leaf,
  Lock,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  Users,
  Utensils,
} from "lucide-react";
import {
  NOVELTY_TABLE,
  PROBLEM_STATS,
  REFERENCES,
  TEAM_INFO,
  WORKFLOW_STEPS,
} from "../data/referenceData";
import FoodBachaoLogo from "./FoodBachaoLogo";
import TopAuthBar from "./TopAuthBar";

const STEP_SPOTLIGHTS = {
  1: {
    input: "520 expected students · Monday Lunch · Cold room inventory (18.5 kg tomatoes)",
    engine: "Unified kitchen & FPU ingestion logs",
    output: "Structured baseline synced to forecasting pipeline",
    targetUi: "user",
    targetTab: "kitchen",
  },
  2: {
    input: "Attendance, day-of-week, campus events & rolling consumption ratio (94%)",
    engine: "RandomForestRegressor demand prediction (+2.5% tight buffer)",
    output: "Suggests 497 meals (208.7 kg) — avoids ~35 kg over-prep before cooking",
    targetUi: "admin",
    targetTab: "predict",
  },
  3: {
    input: "Prepared: 215 kg · Served: 472 meals (198 kg) · Holding temp: 65°C",
    engine: "Real-time production vs. consumption variance monitor",
    output: "17.0 kg remaining batch detected automatically",
    targetUi: "user",
    targetTab: "kitchen",
  },
  4: {
    input: "Batch DON-2026-1041 (17.0 kg rice, dal & veg) at 65°C, 1.8h old",
    engine: "FSSAI 2019 4-point human staff sign-off (AI never auto-approves)",
    output: "Verified Safe for NGOs — or routed to SWM 2026 Compost/Biogas",
    targetUi: "admin",
    targetTab: "surplus",
  },
  5: {
    input: "17.0 kg Cooked Meals in Sector V, Salt Lake (deadline +3h)",
    engine: "Haversine distance + capacity + food type + verification scoring",
    output: "Top Match: Asha Bhojan Kendra (1.4 km away · Score 96.6/100)",
    targetUi: "admin",
    targetTab: "ngos",
  },
  6: {
    input: "Instant notification dispatched to matched NGO coordinator",
    engine: "6-stage live custody & delivery state machine",
    output: "Available → Matched → Accepted → Pickup Assigned → Collected → Delivered",
    targetUi: "user",
    targetTab: "ngos",
  },
  7: {
    input: "Delivered batch logs + residual waste audit",
    engine: "Sustainability KPI aggregator & forecast feedback loop",
    output: "Updates kg prevented, beneficiaries reached & next-week ML accuracy",
    targetUi: "admin",
    targetTab: "analytics",
  },
};

const SCENARIO_PRESETS = [
  { id: "weekday", label: "Weekday Lunch", factor: 0.94, note: "Normal campus turnout" },
  { id: "weekend", label: "Weekend Dip", factor: 0.79, note: "Saturday/Sunday (-21%)" },
  { id: "fest", label: "Campus Fest", factor: 1.06, note: "Event surge (+11%)" },
  { id: "rain", label: "Heavy Rain", factor: 0.87, note: "Commuter drop (-7%)" },
];

export default function LandingPage({
  onLaunchPlatform,
  liveKpis,
  session,
  theme,
  onToggleTheme,
  savedCount,
  onOpenSaved,
  onOpenSignIn,
  onOpenAdminConsole,
  onLogout,
}) {
  const isAdmin = session?.user?.role === "admin";

  // Interactive Hero Simulator state
  const [heroTab, setHeroTab] = useState("simulator"); // "simulator" | "telemetry"
  const [diners, setDiners] = useState(520);
  const [scenario, setScenario] = useState("weekday");

  // Interactive Campus SWM 2026 Impact Calculator
  const [campusMeals, setCampusMeals] = useState(6700);

  // Interactive 7-Step Closed-Loop Explorer
  const [activeStep, setActiveStep] = useState(1);
  const [autoPlay, setAutoPlay] = useState(true);

  // Novelty Matrix filter
  const [noveltyFilter, setNoveltyFilter] = useState("all");

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev >= 7 ? 1 : prev + 1));
    }, 3600);
    return () => clearInterval(timer);
  }, [autoPlay]);

  // Hero ML Preview Calculations
  const activePreset = SCENARIO_PRESETS.find((s) => s.id === scenario) || SCENARIO_PRESETS[0];
  const predictedMeals = Math.round(diners * activePreset.factor);
  const aiSuggestedMeals = Math.round(predictedMeals * 1.025);
  const guessworkPrepMeals = Math.round(diners * 1.12);
  const mealsSaved = Math.max(0, guessworkPrepMeals - aiSuggestedMeals);
  const kgAvoided = Number((mealsSaved * 0.42).toFixed(1));
  const aiPrepKg = Number((aiSuggestedMeals * 0.42).toFixed(1));
  const guessworkKg = Number((guessworkPrepMeals * 0.42).toFixed(1));
  const co2SavedKg = Number((kgAvoided * 2.5).toFixed(1));

  // Campus SWM 2026 Calculator
  const baselineWasteKgDay = Number(((campusMeals * 41) / 1000).toFixed(1)); // 41g/meal benchmark
  const projectedCutKgDay = Number((baselineWasteKgDay * 0.65).toFixed(1));
  const afterFoodBachaoKgDay = Number((baselineWasteKgDay - projectedCutKgDay).toFixed(1));
  const monthlyMealsRescued = Math.round((projectedCutKgDay * 30) / 0.42);
  const exceedsSwmRule = baselineWasteKgDay >= 100;

  const filteredNovelty = NOVELTY_TABLE.filter((row) => {
    if (noveltyFilter === "all") return true;
    if (noveltyFilter === "ai")
      return row.capability.includes("Forecast") || row.capability.includes("Inventory");
    return !row.capability.includes("Forecast");
  });

  const spotlight = STEP_SPOTLIGHTS[activeStep];
  const activeStepObj = WORKFLOW_STEPS.find((w) => w.step === activeStep) || WORKFLOW_STEPS[0];

  return (
    <div className="min-h-screen bg-[#f6faf7] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopAuthBar
        session={session}
        theme={theme}
        onToggleTheme={onToggleTheme}
        savedCount={savedCount}
        onOpenSaved={onOpenSaved}
        onOpenSignIn={onOpenSignIn}
        onOpenAdminConsole={onOpenAdminConsole}
        onLogout={onLogout}
        onGoHome={() => {}}
        uiLabel={session?.user ? (isAdmin ? "Admin Signed In" : "User Signed In") : null}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-emerald-900/10 bg-gradient-to-br from-white via-[#f3fbf5] to-[#e1f5e8] py-8 sm:py-16 dark:border-emerald-500/20 dark:from-slate-950 dark:via-slate-900 dark:to-forest-950/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-800/15 bg-white px-3 py-1 text-xs font-semibold text-forest-900 shadow-sm sm:mb-4 sm:gap-2.5 sm:px-3.5 sm:py-1.5 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-200">
              <FoodBachaoLogo size={20} className="shrink-0 sm:h-[22px] sm:w-[22px]" />
              <span className="text-emerald-700 dark:text-emerald-300">
                Team {TEAM_INFO.team}
              </span>
            </div>

            <h1 className="font-display text-[28px] font-extrabold leading-[1.16] tracking-tight text-forest-950 sm:text-5xl sm:leading-[1.12] dark:text-white">
              {TEAM_INFO.slogan}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-lg dark:text-slate-300">
              {TEAM_INFO.subtitle} — closing the loop from ML meal demand forecasting and
              real-time inventory tracking to{" "}
              <span className="font-semibold text-forest-900 dark:text-emerald-300">
                FSSAI-verified human safety sign-off
              </span>{" "}
              and{" "}
              <span className="font-semibold text-forest-900 dark:text-emerald-300">
                smart NGO redistribution
              </span>
              .
            </p>

            {/* Quick Interactive Value Pills */}
            <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold sm:mt-5 sm:gap-2 sm:text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-forest-900 sm:px-3 dark:bg-emerald-950 dark:text-emerald-200">
                <TrendingDown className="h-3.5 w-3.5 text-emerald-700" />
                ~65% Less Buffet Surplus
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-slate-700 shadow-sm ring-1 ring-emerald-900/10 sm:px-3 dark:bg-slate-900 dark:text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                FSSAI 2019 + SWM 2026 Ready
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-slate-700 shadow-sm ring-1 ring-emerald-900/10 sm:px-3 dark:bg-slate-900 dark:text-slate-200">
                <Brain className="h-3.5 w-3.5 text-emerald-700" />
                Pure-NumPy RandomForest (R² 0.973)
              </span>
            </div>

            {/* Quick Role Portals */}
            <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3">
              <button
                onClick={() => onLaunchPlatform("admin", "dashboard", false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-forest-800 sm:w-auto"
              >
                {isAdmin ? (
                  <BarChart3 className="h-4 w-4 text-emerald-300" />
                ) : (
                  <Lock className="h-4 w-4 text-emerald-300" />
                )}
                {isAdmin ? "Open Admin UI" : "Admin UI (Admin Only)"}
              </button>
              <button
                onClick={() => onLaunchPlatform("user", "kitchen", false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-900/20 bg-white px-4 py-3 text-sm font-semibold text-forest-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-50 sm:w-auto dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
              >
                <Utensils className="h-4 w-4 text-emerald-700" />
                User Portal UI (Kitchen & NGO)
              </button>
              <button
                onClick={() =>
                  isAdmin
                    ? onLaunchPlatform("admin", "dashboard", true)
                    : onLaunchPlatform("user", "kitchen", false)
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-900/20 bg-emerald-50 px-4 py-3 text-sm font-semibold text-forest-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-100 sm:w-auto dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <Sparkles className="h-4 w-4 text-emerald-700" />
                {isAdmin ? "8-Step Live Demo" : "Explore User Workspace"}
              </button>
            </div>
          </div>

          {/* Interactive Hero Sandbox Card */}
          <div className="lg:col-span-5">
            <div className="card-surface overflow-hidden p-5 sm:p-6">
              {/* Card Tabs */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
                  <button
                    onClick={() => setHeroTab("simulator")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                      heroTab === "simulator"
                        ? "bg-forest-900 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Try AI Predictor
                  </button>
                  <button
                    onClick={() => setHeroTab("telemetry")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                      heroTab === "telemetry"
                        ? "bg-forest-900 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    Live Network
                  </button>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-forest-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                  Live API
                </span>
              </div>

              {heroTab === "simulator" ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-300">
                        Expected Campus Diners
                      </span>
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 font-bold text-forest-950">
                        {diners} students
                      </span>
                    </div>
                    <input
                      type="range"
                      min="150"
                      max="900"
                      step="10"
                      value={diners}
                      onChange={(e) => setDiners(Number(e.target.value))}
                      className="mt-2 w-full accent-forest-800"
                    />
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Test Meal Context
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {SCENARIO_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setScenario(p.id)}
                          className={`rounded-xl border px-2.5 py-2 text-left transition ${
                            scenario === p.id
                              ? "border-emerald-600 bg-emerald-50 text-forest-950 font-semibold dark:bg-emerald-950/60 dark:text-emerald-200"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{p.label}</span>
                            {p.id === "rain" && <CloudRain className="h-3 w-3 text-sky-600" />}
                          </div>
                          <p className="text-[10px] opacity-75">{p.note}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Visual Comparison Bars */}
                  <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/70">
                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-300">
                        <span>Traditional Guesswork Prep</span>
                        <span>{guessworkPrepMeals} meals ({guessworkKg} kg)</span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div className="h-full w-full rounded-full bg-amber-500 transition-all duration-300" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-forest-900 dark:text-emerald-300">
                        <span>Food Bachao AI Recommended</span>
                        <span>{aiSuggestedMeals} meals ({aiPrepKg} kg)</span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.round((aiSuggestedMeals / guessworkPrepMeals) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-950/50">
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                        Over-Prep Cut
                      </p>
                      <p className="font-display text-lg font-extrabold text-forest-900 dark:text-emerald-300">
                        {kgAvoided} kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-950/50">
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                        Meals Saved
                      </p>
                      <p className="font-display text-lg font-extrabold text-forest-900 dark:text-emerald-300">
                        {mealsSaved}
                      </p>
                    </div>
                    <div className="rounded-xl bg-forest-900 p-2.5 text-white">
                      <p className="text-[10px] font-semibold text-emerald-200">Est. CO₂e</p>
                      <p className="font-display text-lg font-extrabold">{co2SavedKg} kg</p>
                    </div>
                  </div>

                  <button
                    onClick={() => onLaunchPlatform("user", "kitchen", false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Run Real RandomForest Model in Portal
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-emerald-50/80 p-3.5 dark:bg-emerald-950/50">
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Waste Prevented
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-forest-900 dark:text-emerald-300">
                        {liveKpis?.food_saved_kg ?? "1,693"} kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 p-3.5 dark:bg-emerald-950/50">
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Surplus Shared
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-forest-900 dark:text-emerald-300">
                        {liveKpis?.food_redistributed_kg ?? "1,163"} kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800">
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Beneficiaries Reached
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                        {liveKpis?.beneficiaries_reached ?? "2,769"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800">
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Verified Partners
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                        {liveKpis?.active_ngos ?? 5} NGOs
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-950/40">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest-800 dark:text-emerald-300" />
                      <p className="text-xs leading-relaxed text-forest-900 dark:text-emerald-100">
                        <span className="font-semibold">Safety-First Architecture:</span> AI
                        flags surplus & ranks NGOs, while trained staff sign off the{" "}
                        <span className="font-semibold">FSSAI 2019</span> checklist before any
                        redistribution.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      isAdmin
                        ? onLaunchPlatform("admin", "dashboard", true)
                        : onLaunchPlatform("user", "kitchen", false)
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-800"
                  >
                    <Sparkles className="h-4 w-4 text-emerald-300" />
                    {isAdmin ? "Start Interactive 8-Step Walkthrough" : "Open Live User Portal"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Problem Evidence + Interactive Campus Savings Calculator */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-7 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Evidence-Backed Problem Statement
            </p>
            <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-white">
              Why Institutional Kitchens Need Prediction + Redistribution Now
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            National household baseline: 78M Tonnes/yr (UNEP, 2024)
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEM_STATS.map((item) => (
            <div
              key={item.label}
              className="card-surface p-5 transition hover:-translate-y-0.5 hover:border-emerald-500/40"
            >
              <p className="font-display text-2xl font-extrabold text-forest-900 dark:text-emerald-300">
                {item.metric}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {item.label}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.detail}
              </p>
              <p className="mt-3 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Source: {item.source}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Campus SWM 2026 Impact Estimator */}
        <div className="card-surface mt-6 p-5 sm:p-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-forest-900">
                Interactive Campus &amp; SWM Rules 2026 Estimator
              </span>
              <h3 className="mt-2 font-display text-lg font-bold text-forest-950 dark:text-white">
                Scale Impact to Any Institution Size
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Slide daily meal volume (anchored to the 2025 Indian campus audit of ~41g waste
                per meal and MoEFCC&apos;s April 2026 100+ kg/day bulk-generator mandate).
              </p>

              <div className="mt-4">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">
                    Daily Meals Prepared
                  </span>
                  <span className="text-forest-900 dark:text-emerald-300">
                    {campusMeals.toLocaleString()} meals/day
                  </span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="10000"
                  step="100"
                  value={campusMeals}
                  onChange={(e) => setCampusMeals(Number(e.target.value))}
                  className="mt-2 w-full accent-forest-800"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-500/30 dark:bg-amber-950/30">
                <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                  Unmonitored Baseline Waste
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-amber-950 dark:text-amber-200">
                  {baselineWasteKgDay} kg/day
                </p>
                <p className="mt-1 text-[11px] font-medium text-amber-800 dark:text-amber-300/90">
                  {exceedsSwmRule
                    ? "⚠ Triggers SWM 2026 >100 kg/day mandate"
                    : "Below 100 kg/day bulk threshold"}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/40">
                <p className="text-[11px] font-semibold text-forest-800 dark:text-emerald-300">
                  With Food Bachao (~65% Cut)
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-forest-950 dark:text-emerald-200">
                  {afterFoodBachaoKgDay} kg/day
                </p>
                <p className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  {projectedCutKgDay} kg/day prevented or shared
                </p>
              </div>

              <div className="rounded-2xl bg-forest-900 p-4 text-white">
                <p className="text-[11px] font-semibold text-emerald-200">
                  Est. Monthly Meals Rescued
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold">
                  {monthlyMealsRescued.toLocaleString()}
                </p>
                <p className="mt-1 text-[11px] text-emerald-100/80">
                  Plus compliant biogas routing for unfit waste
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 7-Step Closed Loop Workflow */}
      <section className="border-y border-emerald-900/10 bg-white py-12 dark:border-emerald-500/20 dark:bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Interactive Closed-Loop Tour
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-forest-950 dark:text-white">
                How Food Bachao Works — Click Any Step to Inspect
              </h2>
            </div>

            <button
              onClick={() => setAutoPlay((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-forest-900 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-slate-800 dark:text-emerald-200"
            >
              {autoPlay ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause Tour
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Auto-Play Tour
                </>
              )}
            </button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {WORKFLOW_STEPS.map((s) => {
              const selected = activeStep === s.step;
              return (
                <button
                  key={s.step}
                  onClick={() => {
                    setAutoPlay(false);
                    setActiveStep(s.step);
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    selected
                      ? "border-forest-900 bg-forest-900 text-white shadow-md -translate-y-0.5"
                      : "border-emerald-900/10 bg-[#f8fcf9] text-slate-900 hover:border-emerald-500/50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold ${
                        selected
                          ? "bg-emerald-400 text-forest-950"
                          : "bg-forest-900 text-white"
                      }`}
                    >
                      {s.step}
                    </span>
                    {selected && (
                      <span className="text-[10px] font-bold uppercase text-emerald-300">
                        Active
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 font-display text-xs font-bold">{s.title}</h3>
                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      selected ? "text-emerald-100" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {s.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Spotlight Inspector Panel */}
          <div className="mt-5 grid gap-4 rounded-2xl border border-emerald-900/15 bg-gradient-to-r from-[#f2fbf5] to-white p-5 shadow-sm lg:grid-cols-12 lg:items-center dark:border-emerald-500/20 dark:from-slate-800 dark:to-slate-900">
            <div className="lg:col-span-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Step {activeStep} Spotlight
              </span>
              <h3 className="mt-0.5 font-display text-lg font-bold text-forest-950 dark:text-white">
                {activeStepObj.title}
              </h3>
              <button
                onClick={() =>
                  onLaunchPlatform(
                    isAdmin ? spotlight.targetUi : "user",
                    spotlight.targetTab,
                    false
                  )
                }
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
              >
                Open Step {activeStep} Module
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-9">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  1. Live Input
                </p>
                <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                  {spotlight.input}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  2. Platform Logic
                </p>
                <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                  {spotlight.engine}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-950/50">
                <p className="text-[10px] font-bold uppercase tracking-wider text-forest-900 dark:text-emerald-300">
                  3. Verified Outcome
                </p>
                <p className="mt-1 text-xs font-semibold text-forest-950 dark:text-emerald-100">
                  {spotlight.output}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Novelty Comparison Matrix */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Novelty &amp; Differentiation
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-forest-950 dark:text-white">
              What Makes {TEAM_INFO.team}&apos;s Ecosystem Different?
            </h2>
          </div>

          <div className="flex gap-1.5 rounded-xl border border-emerald-900/10 bg-white p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900">
            {[
              { id: "all", label: "All Capabilities" },
              { id: "ai", label: "AI & Inventory" },
              { id: "safety", label: "Safety & NGOs" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setNoveltyFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  noveltyFilter === f.id
                    ? "bg-forest-900 text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card View (zero horizontal clipping) */}
        <div className="mt-5 space-y-3 md:hidden">
          {filteredNovelty.map((row) => (
            <div
              key={row.capability}
              className="card-surface overflow-hidden border border-emerald-900/10"
            >
              <div className="border-b border-slate-100 bg-emerald-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800">
                <p className="text-xs font-bold uppercase tracking-wide text-forest-950 dark:text-emerald-300">
                  {row.capability}
                </p>
              </div>
              <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                <div className="px-4 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Traditional Approach
                  </p>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                    {row.traditional}
                  </p>
                </div>
                <div className="px-4 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Existing Digital Tools
                  </p>
                  <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                    {row.existing}
                  </p>
                </div>
                <div className="bg-emerald-50/50 px-4 py-3 dark:bg-emerald-950/30">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Food Bachao Ecosystem
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 font-semibold text-forest-950 dark:text-emerald-100">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{row.ours}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="card-surface mt-6 hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-emerald-50/70 text-xs font-bold uppercase tracking-wider text-forest-900 dark:border-slate-800 dark:bg-slate-800 dark:text-emerald-300">
                <th className="px-5 py-3.5">Capability</th>
                <th className="px-5 py-3.5">Traditional Approach</th>
                <th className="px-5 py-3.5">Existing Digital Tools</th>
                <th className="bg-forest-900 px-5 py-3.5 text-white">
                  Food Bachao Ecosystem
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredNovelty.map((row) => (
                <tr
                  key={row.capability}
                  className="transition hover:bg-emerald-50/40 dark:hover:bg-slate-800/60"
                >
                  <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                    {row.capability}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400">
                    {row.traditional}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {row.existing}
                  </td>
                  <td className="bg-emerald-50/40 px-5 py-3.5 font-medium text-forest-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      {row.ours}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer with Team & References */}
      <footer className="border-t border-emerald-900/10 bg-forest-950 py-10 text-emerald-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <FoodBachaoLogo size={32} className="shrink-0" />
              <span className="font-display text-lg font-bold text-white">
                {TEAM_INFO.platformName} — Team {TEAM_INFO.team}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-emerald-200/80">
              Built by Team {TEAM_INFO.team}.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-emerald-200">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                <MapPin className="h-3 w-3" /> Salt Lake &amp; New Town, Kolkata Pilot Model
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                <Users className="h-3 w-3" /> Kitchens · NGOs · Admin
              </span>
            </div>
          </div>

          <div className="md:col-span-7">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              References Cited
            </p>
            <ul className="mt-2 space-y-1 text-[11px] text-emerald-100/80">
              {REFERENCES.map((ref) => (
                <li key={ref}>{ref}</li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
