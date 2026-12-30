import {
  CheckCircle2,
  Cpu,
  Download,
  FlaskConical,
  Leaf,
  Rocket,
  Users,
} from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { PROTOTYPE_SCOPE, TEAM_INFO } from "../data/referenceData";

const PIE_COLORS = ["#14532d", "#22c55e", "#d97706", "#94a3b8"];

export default function AnalyticsImpact({ analytics }) {
  if (!analytics) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        Loading sustainability analytics...
      </div>
    );
  }

  const { slide7_kpis, surplus_breakdown, institution_performance } = analytics;

  const exportCSV = () => {
    const rows = [
      ["Metric", "Value"],
      ["Food Waste Prevented (kg)", slide7_kpis.kg_food_waste_prevented],
      ["Edible Food Redistributed (kg)", slide7_kpis.kg_edible_food_redistributed],
      ["Participating Institutions", slide7_kpis.participating_institutions],
      ["Verified NGO Partners", slide7_kpis.verified_partners],
      ["Estimated Beneficiaries Reached", slide7_kpis.beneficiaries_reached],
      ["Estimated CO2e Avoided (kg)", slide7_kpis.estimated_co2e_avoided_kg],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Food_Bachao_Impact_Report_Team_TORRENT.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            Sustainability Impact & Prototype Architecture
          </h1>
          <p className="text-sm text-slate-600">
            Measurable KPIs tracked by the platform + transparent engineering breakdown by
            Team Torrent
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
        >
          <Download className="h-4 w-4 text-emerald-300" />
          Export CSV Impact Report
        </button>
      </div>

      {/* Slide 7 KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {[
          {
            label: "Food Waste Prevented",
            val: `${slide7_kpis.kg_food_waste_prevented} kg`,
          },
          {
            label: "Edible Food Shared",
            val: `${slide7_kpis.kg_edible_food_redistributed} kg`,
          },
          {
            label: "Participating Units",
            val: slide7_kpis.participating_institutions,
          },
          {
            label: "Verified Partners",
            val: slide7_kpis.verified_partners,
          },
          {
            label: "Beneficiaries Reached",
            val: slide7_kpis.beneficiaries_reached.toLocaleString(),
          },
          {
            label: "Est. CO₂e Avoided*",
            val: `${slide7_kpis.estimated_co2e_avoided_kg.toLocaleString()} kg`,
          },
        ].map((k) => (
          <div key={k.label} className="card-surface p-4">
            <p className="text-[11px] font-semibold text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-xl font-extrabold text-forest-900">
              {k.val}
            </p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-slate-500">
        *Note: Environmental benefit is estimated using an illustrative ~2.5 kg CO₂e per kg
        food waste avoided factor; pilot metrics use synthetic baseline + live prototype logs.
      </p>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-forest-950">
            Surplus Routing & Safety Classification
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={surplus_breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label={({ name, value }) => `${name.split(" ")[0]}: ${value}kg`}
                >
                  {surplus_breakdown.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-forest-950">
            Institution Efficiency Comparison (%)
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={institution_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="id" tick={{ fontSize: 11 }} />
                <YAxis domain={[75, 100]} ticks={[75, 80, 85, 90, 95, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="efficiency_pct" name="Efficiency %" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Prototype Transparency Matrix (Slide 6 & ChatGPT Section 10) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-forest-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h3 className="font-display text-sm font-bold">Working Software Prototype</h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            {PROTOTYPE_SCOPE.workingNow.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-forest-900">
            <FlaskConical className="h-5 w-5 text-amber-600" />
            <h3 className="font-display text-sm font-bold">Simulated / Synthetic Data</h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            {PROTOTYPE_SCOPE.simulatedNow.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-forest-900">
            <Rocket className="h-5 w-5 text-forest-800" />
            <h3 className="font-display text-sm font-bold">Future Pilot & IoT Roadmap</h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            {PROTOTYPE_SCOPE.futurePilot.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-800" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Team TORRENT & Budget */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-forest-800" />
            <h3 className="font-display text-base font-bold text-forest-950">
              Team {TEAM_INFO.team}
            </h3>
          </div>
          <div className="mt-3 space-y-2">
            {TEAM_INFO.roles.map((r) => (
              <div
                key={r.member}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
              >
                <span className="font-bold text-forest-900">{r.member}</span>
                <span className="text-slate-700">{r.scope}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-forest-800" />
            <h3 className="font-display text-base font-bold text-forest-950">
              Pilot Resource & Cost Estimate (~₹15,000 – ₹30,000)
            </h3>
          </div>
          <div className="mt-3 space-y-2">
            {PROTOTYPE_SCOPE.budgetEstimate.map((b) => (
              <div
                key={b.item}
                className="flex items-center justify-between rounded-xl bg-emerald-50/60 px-3 py-2 text-xs"
              >
                <span className="text-slate-700">{b.item}</span>
                <span className="font-bold text-forest-900">{b.cost}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
