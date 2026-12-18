import {
  ArrowRight,
  Award,
  BarChart3,
  Brain,
  CheckCircle2,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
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
import TopAuthBar from "./TopAuthBar";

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
      <section className="relative overflow-hidden border-b border-emerald-900/10 bg-gradient-to-br from-white via-[#f3fbf5] to-[#e6f7ec] py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-800/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-forest-900 shadow-sm">
              <Award className="h-3.5 w-3.5 text-emerald-600" />
              <span>{TEAM_INFO.event} · Engineering Category</span>
              <span className="text-slate-300">|</span>
              <span className="text-emerald-700">
                {TEAM_INFO.members.join(" & ")} · Techno Main Salt Lake
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-950 sm:text-5xl sm:leading-[1.12]">
              {TEAM_INFO.slogan}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {TEAM_INFO.subtitle} — closing the loop from ML meal demand forecasting and
              real-time inventory tracking to{" "}
              <span className="font-semibold text-forest-900">
                FSSAI-verified human safety sign-off
              </span>{" "}
              and{" "}
              <span className="font-semibold text-forest-900">
                smart NGO redistribution
              </span>
              .
            </p>

            {/* Quick Role Portals */}
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => onLaunchPlatform("admin", "dashboard", false)}
                className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-forest-800"
              >
                <BarChart3 className="h-4 w-4 text-emerald-300" />
                {isAdmin ? "Open Admin UI" : "Admin Governance UI"}
              </button>
              <button
                onClick={() => onLaunchPlatform("user", "kitchen", false)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-900/20 bg-white px-4 py-3 text-sm font-semibold text-forest-950 shadow-sm transition hover:bg-emerald-50"
              >
                <Utensils className="h-4 w-4 text-emerald-700" />
                User Portal UI (Kitchen & NGO)
              </button>
              <button
                onClick={() => onLaunchPlatform("admin", "dashboard", true)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-900/20 bg-emerald-50 px-4 py-3 text-sm font-semibold text-forest-950 shadow-sm transition hover:bg-emerald-100"
              >
                <Sparkles className="h-4 w-4 text-emerald-700" />
                8-Step Live Judge Demo
              </button>
            </div>
          </div>

          {/* Live Ecosystem Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="card-surface overflow-hidden p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Live Prototype Telemetry
                  </p>
                  <h2 className="font-display text-lg font-bold text-forest-950">
                    Kolkata Institutional Network
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-forest-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                  FastAPI + ML Active
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50/80 p-3.5">
                  <p className="text-xs font-medium text-slate-600">Waste Prevented</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-forest-900">
                    {liveKpis?.food_saved_kg ?? "1,699"} kg
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/80 p-3.5">
                  <p className="text-xs font-medium text-slate-600">Surplus Shared</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-forest-900">
                    {liveKpis?.food_redistributed_kg ?? "1,135"} kg
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-medium text-slate-600">Beneficiaries Reached</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                    {liveKpis?.beneficiaries_reached ?? "2,702"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-medium text-slate-600">Verified Partners</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                    {liveKpis?.active_ngos ?? 5} NGOs
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest-800" />
                  <p className="text-xs leading-relaxed text-forest-900">
                    <span className="font-semibold">Safety-First Architecture:</span> AI flags
                    surplus & ranks NGOs, while trained staff sign off the{" "}
                    <span className="font-semibold">FSSAI 2019</span> checklist before any
                    redistribution.
                  </p>
                </div>
              </div>

              <button
                onClick={() => onLaunchPlatform("admin", "dashboard", true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Sparkles className="h-4 w-4" />
                Start Interactive 8-Step Walkthrough
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Evidence (Slide 2) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-7 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Evidence-Backed Problem Statement
            </p>
            <h2 className="font-display text-2xl font-bold text-forest-950">
              Why Institutional Kitchens Need Prediction + Redistribution Now
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            National household baseline: 78M Tonnes/yr (UNEP, 2024)
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEM_STATS.map((item) => (
            <div key={item.label} className="card-surface p-5">
              <p className="font-display text-2xl font-extrabold text-forest-900">
                {item.metric}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{item.label}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.detail}</p>
              <p className="mt-3 text-[11px] font-medium text-emerald-700">
                Source: {item.source}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 7-Step Closed Loop Workflow (Slide 4) */}
      <section className="border-y border-emerald-900/10 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            End-to-End Closed Loop
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-forest-950">
            How Food Bachao Works (7 Integrated Steps)
          </h2>

          <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-emerald-900/10 bg-[#f8fcf9] p-4 transition hover:border-emerald-500/40"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest-900 text-xs font-bold text-white">
                    {s.step}
                  </span>
                  <h3 className="font-display text-sm font-bold text-forest-950">{s.title}</h3>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
              </div>
            ))}
            <div className="flex flex-col justify-between rounded-2xl bg-forest-900 p-4 text-white">
              <div>
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-emerald-300" />
                  <h3 className="font-display text-sm font-bold">Continuous Feedback</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-emerald-100">
                  Unsuitable food routes safely to{" "}
                  <span className="font-semibold text-white">SWM 2026 Compost / Biogas</span>,
                  while actual consumption logs retrain Step 2 demand forecasts.
                </p>
              </div>
              <button
                onClick={() => onLaunchPlatform("kitchen", "predict", false)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-white"
              >
                Try AI Predictor <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Novelty Comparison Matrix (Slide 5) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Novelty & Differentiation
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-forest-950">
          What Makes Team TORRENT&apos;s Ecosystem Different?
        </h2>

        <div className="card-surface mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-emerald-50/70 text-xs font-bold uppercase tracking-wider text-forest-900">
                <th className="px-5 py-3.5">Capability</th>
                <th className="px-5 py-3.5">Traditional Approach</th>
                <th className="px-5 py-3.5">Existing Digital Tools</th>
                <th className="px-5 py-3.5 bg-forest-900 text-white">Food Bachao Ecosystem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {NOVELTY_TABLE.map((row) => (
                <tr key={row.capability} className="hover:bg-emerald-50/30">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {row.capability}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500">{row.traditional}</td>
                  <td className="px-5 py-3.5 text-slate-600">{row.existing}</td>
                  <td className="px-5 py-3.5 font-medium text-forest-900 bg-emerald-50/40">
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
              <Leaf className="h-5 w-5 text-emerald-400" />
              <span className="font-display text-lg font-bold text-white">
                {TEAM_INFO.platformName} — Team {TEAM_INFO.team}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-emerald-200/80">
              Built for {TEAM_INFO.event} ({TEAM_INFO.category} Category) by{" "}
              {TEAM_INFO.members.join(" & ")} · {TEAM_INFO.college}.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-emerald-200">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                <MapPin className="h-3 w-3" /> Salt Lake & New Town, Kolkata Pilot Model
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
