import { useState } from "react";
import { AlertCircle, CheckCircle2, ChefHat, PlusCircle, Thermometer } from "lucide-react";

export default function KitchenDashboard({
  institutions,
  productionLogs,
  onCreateProduction,
  onNavigate,
}) {
  const [form, setForm] = useState({
    institution_id: "TMSL-CANTEEN",
    food_item: "Jeera Rice, Rajma & Mixed Veg",
    meal_slot: "Lunch",
    food_type: "Cooked Meals",
    prepared_kg: 180,
    expected_meals: 420,
    meals_served: 382,
    consumed_kg: 162,
    holding_temp_c: 64.5,
  });
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState(null);

  const computedRemaining = Math.max(
    0,
    Number((Number(form.prepared_kg) - Number(form.consumed_kg)).toFixed(1))
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setBanner(null);
    try {
      const res = await onCreateProduction({
        ...form,
        prepared_kg: Number(form.prepared_kg),
        expected_meals: Number(form.expected_meals),
        meals_served: Number(form.meals_served),
        consumed_kg: Number(form.consumed_kg),
        holding_temp_c: Number(form.holding_temp_c),
      });
      setBanner(res);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            Kitchen Management & Production Entry
          </h1>
          <p className="text-sm text-slate-600">
            Log meal preparation & consumption — AI Surplus Detection automatically flags
            excess batches for FSSAI safety verification
          </p>
        </div>
        <button
          onClick={() => onNavigate("predict")}
          className="rounded-xl border border-emerald-700/20 bg-emerald-50 px-4 py-2 text-xs font-semibold text-forest-900 hover:bg-emerald-100"
        >
          Open AI Demand Forecaster →
        </button>
      </div>

      {banner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-forest-950">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>
              Production logged (<strong>{banner.production_id}</strong>).{" "}
              {banner.surplus_batch_id ? (
                <>
                  AI Surplus Detector flagged{" "}
                  <strong>{banner.remaining_kg} kg</strong> remaining → queued{" "}
                  <strong>{banner.surplus_batch_id}</strong> for FSSAI check.
                </>
              ) : (
                "Near-zero surplus achieved!"
              )}
            </span>
          </div>
          {banner.surplus_batch_id && (
            <button
              onClick={() => onNavigate("surplus")}
              className="rounded-xl bg-forest-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Verify Safety Now →
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Production Form */}
        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ChefHat className="h-5 w-5 text-forest-800" />
            <h2 className="font-display text-base font-bold text-forest-950">
              Log Meal Batch Production
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Institution / Unit
            </label>
            <select
              value={form.institution_id}
              onChange={(e) => setForm({ ...form, institution_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name} ({inst.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Food Item / Batch Description
            </label>
            <input
              required
              value={form.food_item}
              onChange={(e) => setForm({ ...form, food_item: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Food Category
              </label>
              <select
                value={form.food_type}
                onChange={(e) => setForm({ ...form, food_type: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option>Cooked Meals</option>
                <option>Processing Surplus</option>
                <option>Raw Produce</option>
                <option>Bakery</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prepared Qty (kg)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                value={form.prepared_kg}
                onChange={(e) => setForm({ ...form, prepared_kg: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Consumed Qty (kg)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={form.consumed_kg}
                onChange={(e) => setForm({ ...form, consumed_kg: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Expected Meals
              </label>
              <input
                type="number"
                min="1"
                value={form.expected_meals}
                onChange={(e) => setForm({ ...form, expected_meals: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Meals Served
              </label>
              <input
                type="number"
                min="0"
                value={form.meals_served}
                onChange={(e) => setForm({ ...form, meals_served: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Thermometer className="h-3.5 w-3.5 text-emerald-700" /> Temp (°C)
              </label>
              <input
                type="number"
                step="0.5"
                value={form.holding_temp_c}
                onChange={(e) => setForm({ ...form, holding_temp_c: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Live Surplus Detection Preview */}
          <div
            className={`rounded-xl border p-3.5 text-xs ${
              computedRemaining >= 1
                ? "border-amber-200 bg-amber-50 text-amber-950"
                : "border-emerald-200 bg-emerald-50 text-forest-900"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4" />
                AI Surplus Detector Preview
              </span>
              <span>{computedRemaining} kg remaining</span>
            </div>
            <p className="mt-1 opacity-90">
              {computedRemaining >= 1
                ? `Will automatically create an FSSAI safety verification ticket (~${Math.round(
                    computedRemaining / 0.42
                  )} meals equivalent).`
                : "Balanced preparation — minimal leftover detected."}
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50"
          >
            <PlusCircle className="h-4 w-4" />
            {submitting ? "Logging Batch..." : "Submit Production & Detect Surplus"}
          </button>
        </form>

        {/* Production Logs Table */}
        <div className="card-surface p-4 sm:p-5 lg:col-span-7">
          <h2 className="font-display text-sm font-bold text-forest-950 sm:text-base">
            Recent Kitchen & Processing Logs
          </h2>
          <p className="mb-3 text-[11px] text-slate-500 sm:mb-4 sm:text-xs">
            Live record of prepared vs consumed vs surplus across institutions
          </p>

          {/* Mobile Card View */}
          <div className="space-y-2.5 md:hidden">
            {productionLogs.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{p.food_item}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.institution_id} · {p.meal_slot}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      p.remaining_kg >= 5
                        ? "bg-amber-100 text-amber-900"
                        : "bg-emerald-100 text-forest-900"
                    }`}
                  >
                    {p.remaining_kg} kg left
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <p className="text-[10px] text-slate-400">Prepared</p>
                    <p className="font-semibold text-slate-800">{p.prepared_kg} kg</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Consumed</p>
                    <p className="font-semibold text-emerald-700">{p.consumed_kg} kg</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Meals</p>
                    <p className="font-semibold text-slate-700">
                      {p.meals_served}/{p.expected_meals}
                    </p>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] text-slate-400">{p.prepared_at}</p>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Batch</th>
                  <th className="py-2.5 px-2">Unit</th>
                  <th className="py-2.5 px-2">Prepared</th>
                  <th className="py-2.5 px-2">Consumed</th>
                  <th className="py-2.5 px-2">Remaining</th>
                  <th className="py-2.5 pl-2">Meals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productionLogs.map((p) => (
                  <tr key={p.id} className="hover:bg-emerald-50/40">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-slate-900">{p.food_item}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.meal_slot} · {p.prepared_at}
                      </p>
                    </td>
                    <td className="py-3 px-2 text-xs text-slate-600">{p.institution_id}</td>
                    <td className="py-3 px-2 font-medium">{p.prepared_kg} kg</td>
                    <td className="py-3 px-2 text-emerald-700 font-medium">
                      {p.consumed_kg} kg
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          p.remaining_kg >= 5
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-forest-900"
                        }`}
                      >
                        {p.remaining_kg} kg
                      </span>
                    </td>
                    <td className="py-3 pl-2 text-xs text-slate-600">
                      {p.meals_served}/{p.expected_meals}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
