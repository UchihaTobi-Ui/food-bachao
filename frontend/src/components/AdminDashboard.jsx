import {
  Activity,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Leaf,
  Scale,
  ShieldCheck,
  TrendingDown,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function AdminDashboard({ data, onNavigate }) {
  if (!data) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        Loading ecosystem telemetry...
      </div>
    );
  }

  const { kpis, trends, prediction_history, institution_performance, recent_activities } = data;

  const statCards = [
    {
      label: "Total Food Processed",
      value: `${kpis.total_food_processed_kg.toLocaleString()} kg`,
      sub: "Institutional kitchens & FPUs",
      icon: Scale,
      tone: "bg-slate-100 text-slate-800",
    },
    {
      label: "Food Saved / Prevented",
      value: `${kpis.food_saved_kg.toLocaleString()} kg`,
      sub: "Via AI demand forecasting",
      icon: Leaf,
      tone: "bg-emerald-100 text-forest-900",
    },
    {
      label: "Food Redistributed",
      value: `${kpis.food_redistributed_kg.toLocaleString()} kg`,
      sub: "FSSAI verified donations",
      icon: HeartHandshake,
      tone: "bg-emerald-100 text-forest-900",
    },
    {
      label: "Food Waste / Compost",
      value: `${kpis.food_waste_kg.toLocaleString()} kg`,
      sub: "Down 67% over 14 days",
      icon: TrendingDown,
      tone: "bg-amber-100 text-amber-900",
    },
    {
      label: "Active Verified NGOs",
      value: kpis.active_ngos,
      sub: "4 food NGOs + 1 SWM compost",
      icon: ShieldCheck,
      tone: "bg-emerald-100 text-forest-900",
    },
    {
      label: "Active Kitchens",
      value: kpis.active_kitchens,
      sub: "Canteens, hostels, FPUs",
      icon: Building2,
      tone: "bg-slate-100 text-slate-800",
    },
    {
      label: "Beneficiaries Reached",
      value: kpis.beneficiaries_reached.toLocaleString(),
      sub: "Est. meals served (~0.42 kg/meal)",
      icon: Users,
      tone: "bg-forest-900 text-emerald-300",
      highlight: true,
    },
  ];

  const predChartData = [...prediction_history]
    .filter((p) => p.actual_meals != null)
    .reverse()
    .map((p) => ({
      label: `${p.institution_id.split("-")[0]} (${p.target_date.slice(5)})`,
      Predicted: p.predicted_meals,
      Actual: p.actual_meals,
      SuggestedPrep: p.suggested_prep_meals,
    }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            Admin Control Centre
          </h1>
          <p className="text-sm text-slate-600">
            Centralized monitoring across Kolkata institutional kitchens, AI forecasts & NGO
            redistribution
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-forest-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          SWM Rules 2026 Ready (Bulk Wet Waste &gt;100 kg/day tracked)
        </div>
      </div>

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4 xl:grid-cols-7">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`rounded-2xl border p-3.5 shadow-sm sm:p-4 ${
                c.highlight
                  ? "border-forest-900 bg-forest-900 text-white"
                  : "border-emerald-900/10 bg-white text-slate-900"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${c.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p
                className={`mt-3 text-[11px] font-semibold ${
                  c.highlight ? "text-emerald-200" : "text-slate-500"
                }`}
              >
                {c.label}
              </p>
              <p className="mt-0.5 font-display text-xl font-extrabold">{c.value}</p>
              <p
                className={`mt-1 text-[10px] ${
                  c.highlight ? "text-emerald-100/80" : "text-slate-400"
                }`}
              >
                {c.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 14-day Trend Chart */}
        <div className="card-surface p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-forest-950">
                14-Day Waste Reduction & Redistribution Trend (kg)
              </h2>
              <p className="text-xs text-slate-500">
                Shows waste dropping as AI demand prediction & NGO matching scale up
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="preventedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#166534" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#166534" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="redistGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[30, 155]} ticks={[30, 60, 90, 120, 150]} tick={{ fontSize: 11 }} unit=" kg" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="prevented_kg"
                  name="Prevented (kg)"
                  stroke="#166534"
                  strokeWidth={2.5}
                  fill="url(#preventedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="redistributed_kg"
                  name="Redistributed (kg)"
                  stroke="#22c55e"
                  strokeWidth={2.2}
                  fill="url(#redistGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="wasted_kg"
                  name="Residual Waste (kg)"
                  stroke="#d97706"
                  strokeWidth={2}
                  fillOpacity={0.12}
                  fill="#f59e0b"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Prediction vs Actual Graph */}
        <div className="card-surface p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-forest-950">
                AI Predicted vs Actual Meals
              </h2>
              <p className="text-xs text-slate-500">
                RandomForest forecast validation across recent services
              </p>
            </div>
            <button
              onClick={() => onNavigate("predict")}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Run Forecast →
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={predChartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, "dataMax + 60"]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Predicted" fill="#14532d" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#4ade80" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Institution Leaderboard & Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card-surface p-4 sm:p-5 lg:col-span-7">
          <h2 className="font-display text-sm font-bold text-forest-950 sm:text-base">
            Institution-Wise Performance
          </h2>
          <p className="mb-3 text-[11px] text-slate-500 sm:mb-4 sm:text-xs">
            Efficiency = percentage of prepared food consumed or safely redistributed
          </p>

          {/* Mobile Card View */}
          <div className="space-y-2.5 md:hidden">
            {institution_performance.map((inst) => (
              <div
                key={inst.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{inst.name}</p>
                    <p className="text-[11px] text-slate-500">{inst.type}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-forest-900">
                    {inst.efficiency_pct}%
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                    <p className="text-[10px] text-slate-400">Prepared</p>
                    <p className="font-bold text-slate-900">{inst.prepared_kg} kg</p>
                  </div>
                  <div className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                    <p className="text-[10px] text-slate-400">Shared</p>
                    <p className="font-bold text-emerald-700">{inst.redistributed_kg} kg</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Institution</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Prepared</th>
                  <th className="py-2.5 px-3">Shared</th>
                  <th className="py-2.5 pl-3">Efficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {institution_performance.map((inst) => (
                  <tr key={inst.id} className="hover:bg-emerald-50/40">
                    <td className="py-3 pr-3 font-semibold text-slate-900">{inst.name}</td>
                    <td className="py-3 px-3 text-slate-500">{inst.type}</td>
                    <td className="py-3 px-3 font-medium">{inst.prepared_kg} kg</td>
                    <td className="py-3 px-3 font-semibold text-emerald-700">
                      {inst.redistributed_kg} kg
                    </td>
                    <td className="py-3 pl-3">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-forest-900">
                        {inst.efficiency_pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="card-surface p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-700" />
            <h2 className="font-display text-base font-bold text-forest-950">
              Live Platform Activity Feed
            </h2>
          </div>
          <div className="space-y-3">
            {recent_activities.slice(0, 6).map((act, idx) => (
              <div
                key={act.id || idx}
                className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <span className="mt-0.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-forest-900">
                  {act.timestamp}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900">{act.actor}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{act.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
