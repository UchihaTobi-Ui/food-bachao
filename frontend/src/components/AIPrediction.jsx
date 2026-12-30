import { useState } from "react";
import { Brain, CheckCircle2, Cpu, Sparkles, TrendingDown } from "lucide-react";

export default function AIPrediction({
  institutions,
  predictionData,
  onRunPredict,
}) {
  const [form, setForm] = useState({
    institution_id: "TMSL-CANTEEN",
    day_of_week: "Monday",
    meal_slot: "Lunch",
    expected_attendance: 520,
    special_event: false,
    weather_rain: false,
    prev_consumption_ratio: 0.94,
  });
  const [latestResult, setLatestResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await onRunPredict({
        ...form,
        expected_attendance: Number(form.expected_attendance),
        prev_consumption_ratio: Number(form.prev_consumption_ratio),
      });
      setLatestResult(res);
    } finally {
      setLoading(false);
    }
  };

  const modelInfo = predictionData?.model_info;
  const history = predictionData?.history || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            AI Demand Prediction Engine
          </h1>
          <p className="text-sm text-slate-600">
            Predicts meal demand before cooking starts — preventing surplus at the source
            instead of only managing waste afterward
          </p>
        </div>
        {modelInfo && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-forest-900">
            <Cpu className="h-4 w-4 text-emerald-700" />
            <span>
              {modelInfo.algorithm} · R² = {modelInfo.r2_score} · MAE ={" "}
              {modelInfo.mae_meals} meals
            </span>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <form onSubmit={handlePredict} className="card-surface space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Brain className="h-5 w-5 text-forest-800" />
            <h2 className="font-display text-base font-bold text-forest-950">
              Forecast Parameters
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Institution / Kitchen
            </label>
            <select
              value={form.institution_id}
              onChange={(e) => setForm({ ...form, institution_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Day of Week
              </label>
              <select
                value={form.day_of_week}
                onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {[
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                  "Sunday",
                ].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Meal Slot
              </label>
              <select
                value={form.meal_slot}
                onChange={(e) => setForm({ ...form, meal_slot: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option>Breakfast</option>
                <option>Lunch</option>
                <option>Dinner</option>
                <option>Processing Batch</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
              <span>Expected Attendance / Headcount</span>
              <span className="text-forest-800">{form.expected_attendance} people</span>
            </label>
            <input
              type="range"
              min="150"
              max="1000"
              step="10"
              value={form.expected_attendance}
              onChange={(e) => setForm({ ...form, expected_attendance: e.target.value })}
              className="w-full accent-forest-800"
            />
          </div>

          <div>
            <label className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
              <span>Rolling Historical Consumption Ratio</span>
              <span className="text-forest-800">
                {Math.round(form.prev_consumption_ratio * 100)}%
              </span>
            </label>
            <input
              type="range"
              min="0.75"
              max="1.05"
              step="0.01"
              value={form.prev_consumption_ratio}
              onChange={(e) =>
                setForm({ ...form, prev_consumption_ratio: e.target.value })
              }
              className="w-full accent-forest-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-2.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.special_event}
                onChange={(e) => setForm({ ...form, special_event: e.target.checked })}
                className="accent-forest-800"
              />
              Campus / Special Event
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-2.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.weather_rain}
                onChange={(e) => setForm({ ...form, weather_rain: e.target.checked })}
                className="accent-forest-800"
              />
              Heavy Rain / Weather Drop
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-emerald-300" />
            {loading ? "Running RandomForest Model..." : "Generate AI Meal Forecast"}
          </button>
        </form>

        {/* Prediction Output */}
        <div className="space-y-5 lg:col-span-7">
          {latestResult ? (
            <div className="card-surface border-emerald-500/30 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-forest-900">
                    Live ML Prediction ({latestResult.prediction_id})
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-forest-950">
                    {latestResult.institution_id} · {latestResult.day_of_week}{" "}
                    {latestResult.meal_slot}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-emerald-700">
                  Confidence: {latestResult.confidence_pct}%
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Expected Headcount</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-slate-900">
                    {latestResult.expected_attendance}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3.5">
                  <p className="text-[11px] font-medium text-forest-800">Required Meals</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-forest-900">
                    {latestResult.predicted_meals}
                  </p>
                  <p className="text-[10px] text-forest-700">{latestResult.predicted_kg} kg</p>
                </div>
                <div className="rounded-xl bg-forest-900 p-3.5 text-white">
                  <p className="text-[11px] font-medium text-emerald-200">Suggested Prep</p>
                  <p className="mt-1 font-display text-xl font-extrabold">
                    {latestResult.suggested_prep_meals}
                  </p>
                  <p className="text-[10px] text-emerald-300">
                    {latestResult.suggested_prep_kg} kg (+2.5% buffer)
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-100/70 p-3.5">
                  <p className="text-[11px] font-medium text-forest-800">Expected Surplus</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-forest-950">
                    {latestResult.expected_surplus_meals}
                  </p>
                  <p className="text-[10px] text-forest-800">
                    ~{latestResult.expected_surplus_kg} kg
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-forest-950">
                <TrendingDown className="h-5 w-5 shrink-0 text-emerald-700" />
                <span>
                  Compared to traditional guesswork prep (
                  <strong>{latestResult.traditional_prep_meals} meals</strong>), this AI
                  recommendation prevents{" "}
                  <strong className="text-emerald-800">
                    {latestResult.waste_avoided_kg} kg
                  </strong>{" "}
                  of avoidable food over-production!
                </span>
              </div>

              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Model Feature Drivers
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {latestResult.drivers.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="card-surface flex flex-col items-center justify-center p-8 text-center">
              <Brain className="h-10 w-10 text-emerald-700" />
              <h3 className="mt-3 font-display text-base font-bold text-forest-950">
                Adjust Forecast Parameters & Click Generate
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Our RandomForest model trained on 360 institutional meal logs
                calculates predicted meals, recommended preparation kg, and avoided over-prep.
              </p>
            </div>
          )}

          {/* Prediction History Table */}
          <div className="card-surface p-4 sm:p-5">
            <h2 className="font-display text-sm font-bold text-forest-950 sm:text-base">
              Prediction History & Accuracy Tracking
            </h2>

            {/* Mobile Card View */}
            <div className="mt-3 space-y-2.5 md:hidden">
              {history.slice(0, 7).map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {h.institution_id} · {h.meal_slot}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-forest-900">
                      {h.accuracy_pct}% acc
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <p className="text-[10px] text-slate-400">Predicted</p>
                      <p className="font-semibold text-forest-900">
                        {h.predicted_meals} ({h.predicted_kg} kg)
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Suggested Prep</p>
                      <p className="font-semibold text-slate-800">{h.suggested_prep_meals} meals</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Attendance</p>
                      <p className="font-medium text-slate-700">{h.expected_attendance}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Actual</p>
                      <p className="font-medium text-slate-700">
                        {h.actual_meals != null ? `${h.actual_meals} (${h.actual_kg} kg)` : "Pending"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400">{h.id}</p>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-2 pr-2">ID</th>
                    <th className="py-2 px-2">Unit / Slot</th>
                    <th className="py-2 px-2">Attendance</th>
                    <th className="py-2 px-2">Predicted</th>
                    <th className="py-2 px-2">Suggested Prep</th>
                    <th className="py-2 px-2">Actual</th>
                    <th className="py-2 pl-2">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.slice(0, 7).map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-2 font-semibold text-slate-700">{h.id}</td>
                      <td className="py-2.5 px-2">
                        {h.institution_id} · {h.meal_slot}
                      </td>
                      <td className="py-2.5 px-2">{h.expected_attendance}</td>
                      <td className="py-2.5 px-2 font-semibold text-forest-900">
                        {h.predicted_meals} ({h.predicted_kg} kg)
                      </td>
                      <td className="py-2.5 px-2">{h.suggested_prep_meals}</td>
                      <td className="py-2.5 px-2">
                        {h.actual_meals != null ? `${h.actual_meals} (${h.actual_kg} kg)` : "Pending service"}
                      </td>
                      <td className="py-2.5 pl-2">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-forest-900">
                          {h.accuracy_pct}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
