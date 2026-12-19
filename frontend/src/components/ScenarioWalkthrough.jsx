import { CheckCircle2, ChevronRight, Play, Sparkles, X } from "lucide-react";

const STEPS = [
  {
    num: 1,
    title: "Enter Expected Attendance",
    desc: "Navodaya Campus Central Canteen enters 520 expected students for Monday Lunch.",
    tab: "predict",
    role: "kitchen",
  },
  {
    num: 2,
    title: "AI Predicts Meal Demand",
    desc: "Scikit-learn predicts demand & suggests tight prep to avoid ~20+ kg over-prep.",
    tab: "predict",
    role: "kitchen",
  },
  {
    num: 3,
    title: "Log Production & Consumption",
    desc: "Kitchen logs prepared vs served meals; AI Surplus Detector flags remaining kg.",
    tab: "kitchen",
    role: "kitchen",
  },
  {
    num: 4,
    title: "Detect Excess Food",
    desc: "Remaining batch is automatically queued with a unique Donation ID (DON-2026-XXXX).",
    tab: "surplus",
    role: "kitchen",
  },
  {
    num: 5,
    title: "FSSAI Safety Verification",
    desc: "Staff verify temp (>60°C), time (<4h), sensory & packaging before redistribution.",
    tab: "surplus",
    role: "kitchen",
  },
  {
    num: 6,
    title: "Smart NGO Matching",
    desc: "System scores verified NGOs by Haversine distance, capacity & food compatibility.",
    tab: "ngos",
    role: "admin",
  },
  {
    num: 7,
    title: "NGO Accepts & Delivers",
    desc: "NGO Coordinator accepts donation & updates status through Delivered.",
    tab: "ngos",
    role: "ngo",
  },
  {
    num: 8,
    title: "Live Impact Dashboard",
    desc: "Admin & Analytics dashboards update kg saved, redistributed & beneficiaries.",
    tab: "dashboard",
    role: "admin",
  },
];

export default function ScenarioWalkthrough({
  open,
  onClose,
  currentStep,
  setCurrentStep,
  onNavigate,
  onRunAutoStep,
  busy,
}) {
  if (!open) return null;
  const active = STEPS[currentStep] || STEPS[0];

  return (
    <div className="mb-5 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-forest-950 via-forest-900 to-emerald-900 p-4 text-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Judge Walkthrough · Step {active.num} of 8
            </p>
            <h3 className="font-display text-sm font-bold sm:text-base">{active.title}</h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={busy}
            onClick={() => onRunAutoStep(active.num)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-bold text-forest-950 transition hover:bg-emerald-300 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {busy ? "Executing..." : `Simulate Step ${active.num}`}
          </button>
          <button
            onClick={() => onNavigate(active.role, active.tab)}
            className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            Go to Screen <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10 hover:text-white"
            title="Close Walkthrough"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs text-emerald-100/90">{active.desc}</p>

      {/* Progress pills */}
      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {STEPS.map((s, idx) => {
          const done = idx < currentStep;
          const isCurr = idx === currentStep;
          return (
            <button
              key={s.num}
              onClick={() => {
                setCurrentStep(idx);
                onNavigate(s.role, s.tab);
              }}
              className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                isCurr
                  ? "bg-white text-forest-950 shadow-sm"
                  : done
                  ? "bg-emerald-500/30 text-emerald-200"
                  : "bg-white/10 text-emerald-100/60 hover:bg-white/20"
              }`}
            >
              {done && <CheckCircle2 className="h-3 w-3 text-emerald-300" />}
              <span>S{s.num}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
