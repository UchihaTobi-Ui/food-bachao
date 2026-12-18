import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Recycle,
  ShieldCheck,
  Thermometer,
  XCircle,
} from "lucide-react";

export default function SurplusVerification({
  surplusBatches,
  onVerifySurplus,
  onNavigate,
}) {
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [check, setCheck] = useState({
    temp_ok: true,
    time_ok: true,
    sensory_ok: true,
    packaging_ok: true,
    holding_temp_c: 64.0,
    verifier_name: "R. Chatterjee",
    notes: "Sealed in clean food-grade stainless containers",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pending = surplusBatches.filter((b) => b.safety_status === "Pending Verification");
  const verifiedOrRouted = surplusBatches.filter(
    (b) => b.safety_status !== "Pending Verification"
  );

  const openChecklist = (batch) => {
    setSelectedBatch(batch);
    setCheck({
      temp_ok: batch.holding_temp_c >= 60 || batch.holding_temp_c <= 5,
      time_ok: batch.hours_since_prep <= 4,
      sensory_ok: true,
      packaging_ok: true,
      holding_temp_c: batch.holding_temp_c,
      verifier_name: "R. Chatterjee",
      notes: "",
    });
    setError("");
  };

  const submitDecision = async (decision) => {
    if (!selectedBatch) return;
    setError("");
    setBusy(true);
    try {
      await onVerifySurplus(selectedBatch.id, {
        ...check,
        holding_temp_c: Number(check.holding_temp_c),
        decision,
      });
      setSelectedBatch(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            Surplus Classification & FSSAI Safety Verification
          </h1>
          <p className="text-sm text-slate-600">
            AI detects remaining food, but{" "}
            <strong className="text-forest-900">
              AI never independently declares food safe
            </strong>{" "}
            — trained staff complete this FSSAI 2019 check before NGO matching
          </p>
        </div>
        <button
          onClick={() => onNavigate("ngos")}
          className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
        >
          Go to NGO Matching Queue →
        </button>
      </div>

      {/* FSSAI Safety Rule Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-forest-950">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest-800" />
        <div>
          <p className="font-bold">
            FSSAI Recovery & Distribution of Surplus Food Regulations (2019) + SWM Rules (2026)
          </p>
          <p className="mt-0.5 text-forest-900/90">
            Three-tier classification: <strong>Edible Surplus</strong> (verified safe → NGO
            matching), <strong>Needs Verification</strong> (held in queue), and{" "}
            <strong>Unsuitable / By-product</strong> (routed to on-site composting or GreenLoop
            Biogas Co-op).
          </p>
        </div>
      </div>

      {/* Pending Verification Queue */}
      <div className="card-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-forest-950">
            Awaiting Human FSSAI Safety Sign-Off ({pending.length})
          </h2>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl bg-emerald-50/70 p-6 text-center text-sm text-forest-900">
            All detected surplus batches have been verified! Log a new production batch in
            Kitchen Production or run the Judge Demo to test another verification.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between rounded-2xl border border-amber-300 bg-amber-50/50 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-amber-200/80 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                      {b.id}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      {b.institution_name}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                    {b.food_item}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-700">
                    <span className="font-bold text-forest-900">
                      {b.quantity_kg} kg (~{b.estimated_meals} meals)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Thermometer className="h-3.5 w-3.5 text-amber-700" />
                      {b.holding_temp_c}°C
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-700" />
                      {b.hours_since_prep}h since prep
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => openChecklist(b)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  Open FSSAI Safety Checklist
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Checklist Modal / Inline Panel */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-700">
                  FSSAI Human Verification · {selectedBatch.id}
                </p>
                <h3 className="font-display text-lg font-bold text-forest-950">
                  {selectedBatch.food_item} ({selectedBatch.quantity_kg} kg)
                </h3>
              </div>
              <button
                onClick={() => setSelectedBatch(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <div className="mt-4 space-y-2.5 text-xs">
              {[
                {
                  key: "temp_ok",
                  label: "Safe Temperature Zone (>60°C hot held or <5°C chilled)",
                },
                {
                  key: "time_ok",
                  label: "Within Safe Holding Window (<4 hours since preparation)",
                },
                {
                  key: "sensory_ok",
                  label: "Sensory Inspection Passed (no off-odor, spoilage, or contamination)",
                },
                {
                  key: "packaging_ok",
                  label: "Food-Grade Covered Containers & Allergen/Timestamp Labelled",
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-emerald-50/40"
                >
                  <input
                    type="checkbox"
                    checked={check[item.key]}
                    onChange={(e) => setCheck({ ...check, [item.key]: e.target.checked })}
                    className="h-4 w-4 accent-forest-800"
                  />
                  <span className="font-medium text-slate-800">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Measured Temp (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={check.holding_temp_c}
                  onChange={(e) => setCheck({ ...check, holding_temp_c: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Responsible Staff Sign-Off
                </label>
                <input
                  required
                  value={check.verifier_name}
                  onChange={(e) => setCheck({ ...check, verifier_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Audit Notes
              </label>
              <input
                value={check.notes}
                onChange={(e) => setCheck({ ...check, notes: e.target.value })}
                placeholder="Optional hygiene or storage remarks"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                disabled={busy}
                onClick={() => submitDecision("reject_compost")}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-100"
              >
                <Recycle className="h-4 w-4" />
                Unsuitable → Route Compost
              </button>
              <button
                disabled={busy}
                onClick={() => submitDecision("approve")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-forest-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-forest-800"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Approve Edible Surplus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Classified Audit Trail */}
      <div className="card-surface p-5">
        <h2 className="font-display text-base font-bold text-forest-950">
          Verified & Classified Audit Trail
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 pr-3">Donation ID</th>
                <th className="py-2.5 px-3">Food Batch</th>
                <th className="py-2.5 px-3">Qty</th>
                <th className="py-2.5 px-3">Safety Classification</th>
                <th className="py-2.5 px-3">Verified By</th>
                <th className="py-2.5 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {verifiedOrRouted.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-3 font-bold text-forest-900">{b.id}</td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-900">{b.food_item}</p>
                    <p className="text-[11px] text-slate-500">{b.fssai_notes}</p>
                  </td>
                  <td className="py-3 px-3 font-medium">{b.quantity_kg} kg</td>
                  <td className="py-3 px-3">
                    {b.safety_status === "FSSAI Verified Safe" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-forest-900">
                        <CheckCircle2 className="h-3 w-3" /> {b.safety_status}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        <XCircle className="h-3 w-3" /> {b.safety_status}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">
                    {b.verifier_name || "—"} ({b.holding_temp_c}°C)
                  </td>
                  <td className="py-3 pl-3">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                      {b.redistribution_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
