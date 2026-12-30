import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Recycle,
  ShieldCheck,
  Thermometer,
  XCircle,
} from "lucide-react";

export default function SurplusVerification({
  session,
  surplusBatches,
  onVerifySurplus,
  onNavigate,
}) {
  const defaultVerifier = session?.user?.name || "A. Verma (FSSAI Lead)";
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [check, setCheck] = useState({
    temp_ok: true,
    time_ok: true,
    sensory_ok: true,
    packaging_ok: true,
    holding_temp_c: 64.0,
    verifier_name: defaultVerifier,
    notes: "Sealed in clean food-grade stainless containers",
  });
  const [error, setError] = useState("");
  const [lastResult, setLastResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const pending = surplusBatches.filter((b) => b.safety_status === "Pending Verification");
  const verifiedOrRouted = surplusBatches.filter(
    (b) => b.safety_status !== "Pending Verification"
  );

  const allChecksPassed =
    check.temp_ok && check.time_ok && check.sensory_ok && check.packaging_ok;
  const hasVerifier = Boolean(check.verifier_name && check.verifier_name.trim());

  const openChecklist = (batch) => {
    setSelectedBatch(batch);
    setCheck({
      temp_ok: batch.holding_temp_c >= 60 || batch.holding_temp_c <= 5,
      time_ok: batch.hours_since_prep <= 4,
      sensory_ok: true,
      packaging_ok: true,
      holding_temp_c: batch.holding_temp_c,
      verifier_name: defaultVerifier,
      notes: "",
    });
    setError("");
  };

  const submitDecision = async (decision) => {
    if (!selectedBatch) return;
    if (!hasVerifier) {
      setError("Please enter the responsible staff member's name for FSSAI sign-off.");
      return;
    }
    if (decision === "approve" && !allChecksPassed) {
      setError(
        "All 4 FSSAI safety checks must be confirmed before approving food for human redistribution."
      );
      return;
    }
    setError("");
    setBusy(true);
    try {
      const updated = await onVerifySurplus(selectedBatch.id, {
        ...check,
        verifier_name: check.verifier_name.trim(),
        holding_temp_c: Number(check.holding_temp_c),
        decision,
      });
      setLastResult(updated);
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
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-white">
            Surplus Classification &amp; FSSAI Safety Verification
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            AI detects remaining food, but{" "}
            <strong className="text-forest-900 dark:text-emerald-300">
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

      {/* Confirmation Banner after Verification */}
      {lastResult && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs sm:text-sm ${
            lastResult.safety_status === "FSSAI Verified Safe"
              ? "border-emerald-400 bg-emerald-50 text-forest-950 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-100"
              : "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {lastResult.safety_status === "FSSAI Verified Safe" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <Recycle className="h-5 w-5 shrink-0 text-amber-600" />
            )}
            <span>
              <strong>{lastResult.id}</strong> ({lastResult.food_item || "Batch"}) marked as{" "}
              <strong>{lastResult.safety_status}</strong> → Status:{" "}
              <strong>{lastResult.redistribution_status}</strong>.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {lastResult.safety_status === "FSSAI Verified Safe" && (
              <button
                onClick={() => onNavigate("ngos")}
                className="rounded-xl bg-forest-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
              >
                Match NGO Partner →
              </button>
            )}
            <button
              onClick={() => setLastResult(null)}
              className="rounded-lg px-2 py-1 text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* FSSAI Safety Rule Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-forest-950 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-100">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest-800 dark:text-emerald-300" />
        <div>
          <p className="font-bold">
            FSSAI Recovery &amp; Distribution of Surplus Food Regulations (2019) + SWM Rules
            (2026)
          </p>
          <p className="mt-0.5 opacity-90">
            Three-tier classification: <strong>Edible Surplus</strong> (verified safe → NGO
            matching), <strong>Needs Verification</strong> (held in queue), and{" "}
            <strong>Unsuitable / By-product</strong> (routed to on-site composting or
            HaritLoop Compost &amp; Biogas Co-op).
          </p>
        </div>
      </div>

      {/* Pending Verification Queue */}
      <div className="card-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-forest-950 dark:text-white">
            Awaiting Human FSSAI Safety Sign-Off ({pending.length})
          </h2>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl bg-emerald-50/70 p-6 text-center text-sm text-forest-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            All detected surplus batches have been verified! Log a new production batch in{" "}
            <strong>Kitchen Production</strong> or proceed to{" "}
            <button
              onClick={() => onNavigate("ngos")}
              className="font-bold underline hover:text-emerald-700"
            >
              NGO Matching Queue
            </button>
            .
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between rounded-2xl border border-amber-300 bg-amber-50/50 p-4 dark:border-amber-500/40 dark:bg-amber-950/20"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-amber-200/80 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                      {b.id}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {b.institution_name}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                    {b.food_item}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-bold text-forest-900 dark:text-emerald-300">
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

      {/* Checklist Modal */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                  FSSAI Human Verification · {selectedBatch.id}
                </p>
                <h3 className="font-display text-lg font-bold text-forest-950 dark:text-white">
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
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3 hover:bg-emerald-50/40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={check[item.key]}
                    onChange={(e) => setCheck({ ...check, [item.key]: e.target.checked })}
                    className="h-4 w-4 accent-forest-800"
                  />
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Measured Temp (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={check.holding_temp_c}
                  onChange={(e) => setCheck({ ...check, holding_temp_c: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Responsible Staff Sign-Off
                </label>
                <input
                  required
                  value={check.verifier_name}
                  onChange={(e) => setCheck({ ...check, verifier_name: e.target.value })}
                  placeholder="Staff full name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Audit Notes
              </label>
              <input
                value={check.notes}
                onChange={(e) => setCheck({ ...check, notes: e.target.value })}
                placeholder="Optional hygiene or storage remarks"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {!allChecksPassed && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                Check all 4 FSSAI criteria to approve for human redistribution, or route
                unsuitable food to Compost / Biogas.
              </p>
            )}

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                disabled={busy || !hasVerifier}
                onClick={() => submitDecision("reject_compost")}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
              >
                <Recycle className="h-4 w-4" />
                {busy ? "Saving..." : "Unsuitable → Route Compost"}
              </button>
              <button
                disabled={busy || !allChecksPassed || !hasVerifier}
                onClick={() => submitDecision("approve")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-forest-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-forest-800 disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {busy ? "Saving..." : "Approve Edible Surplus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Classified Audit Trail */}
      <div className="card-surface p-4 sm:p-5">
        <h2 className="font-display text-sm font-bold text-forest-950 sm:text-base dark:text-white">
          Verified &amp; Classified Audit Trail ({verifiedOrRouted.length})
        </h2>

        {/* Mobile Card View */}
        <div className="mt-3 space-y-2.5 md:hidden">
          {verifiedOrRouted.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-forest-900 dark:text-emerald-300">
                  {b.id}
                </span>
                <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                  {b.redistribution_status}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                {b.food_item}
              </p>
              {b.fssai_notes && (
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {b.fssai_notes}
                </p>
              )}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {b.safety_status === "FSSAI Verified Safe" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-forest-900">
                    <CheckCircle2 className="h-3 w-3" /> {b.safety_status}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                    <XCircle className="h-3 w-3" /> {b.safety_status}
                  </span>
                )}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {b.quantity_kg} kg · {b.holding_temp_c}°C
                </span>
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                Verified by: <span className="font-semibold">{b.verifier_name || "—"}</span>
              </p>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="mt-3 hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500 dark:border-slate-800">
                <th className="py-2.5 pr-3">Donation ID</th>
                <th className="py-2.5 px-3">Food Batch</th>
                <th className="py-2.5 px-3">Qty</th>
                <th className="py-2.5 px-3">Safety Classification</th>
                <th className="py-2.5 px-3">Verified By</th>
                <th className="py-2.5 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {verifiedOrRouted.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-3 font-bold text-forest-900 dark:text-emerald-300">
                    {b.id}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-900 dark:text-white">{b.food_item}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {b.fssai_notes}
                    </p>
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
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                    {b.verifier_name || "—"} ({b.holding_temp_c}°C)
                  </td>
                  <td className="py-3 pl-3">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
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
