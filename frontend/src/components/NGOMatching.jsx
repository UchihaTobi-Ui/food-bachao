import { useEffect, useState } from "react";
import {
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from "lucide-react";

const LIFECYCLE_STAGES = [
  "Available",
  "Matched",
  "Accepted",
  "Pickup Assigned",
  "Collected",
  "Delivered",
];

// Map Kolkata / Salt Lake coordinates into SVG viewBox (0..520 x 0..300)
function projectCoords(lat, lng) {
  const minLat = 22.542;
  const maxLat = 22.598;
  const minLng = 88.385;
  const maxLng = 88.472;
  const x = ((lng - minLng) / (maxLng - minLng)) * 440 + 40;
  const y = 260 - ((lat - minLat) / (maxLat - minLat)) * 220;
  return { x, y };
}

export default function NGOMatching({
  role,
  institutions,
  ngos,
  surplusBatches,
  onFetchMatches,
  onAssignNGO,
  onUpdateStatus,
}) {
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  const availableBatches = surplusBatches.filter(
    (b) => b.redistribution_status === "Available"
  );
  const activePipeline = surplusBatches.filter(
    (b) =>
      b.redistribution_status !== "Needs Verification" &&
      b.redistribution_status !== "Compost Routed"
  );

  useEffect(() => {
    if (availableBatches.length > 0 && !selectedBatchId) {
      loadMatches(availableBatches[0].id);
    }
  }, [surplusBatches]);

  const loadMatches = async (batchId) => {
    setSelectedBatchId(batchId);
    setLoadingMatches(true);
    try {
      const res = await onFetchMatches(batchId);
      setMatches(res);
    } finally {
      setLoadingMatches(false);
    }
  };

  const selectedBatch = surplusBatches.find((b) => b.id === selectedBatchId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            Smart NGO Matching & Redistribution Tracking
          </h1>
          <p className="text-sm text-slate-600">
            Matches FSSAI-verified surplus by Haversine distance, capacity, food type &
            operating hours — tracking every donation from Available to Delivered
          </p>
        </div>
        <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-forest-900">
          Viewing as: {role.toUpperCase()}
        </span>
      </div>

      {/* Matching Engine + Kolkata Map */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Available Surplus & Ranked Matches */}
        <div className="card-surface space-y-4 p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-700" />
              <h2 className="font-display text-base font-bold text-forest-950">
                Available Verified Surplus ({availableBatches.length})
              </h2>
            </div>
          </div>

          {availableBatches.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
              No unassigned verified batches right now. Approve a batch in{" "}
              <strong>Surplus & FSSAI</strong> or view active deliveries below.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableBatches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => loadMatches(b.id)}
                  className={`rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                    selectedBatchId === b.id
                      ? "border-forest-900 bg-forest-900 text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-emerald-50"
                  }`}
                >
                  <p className="font-bold">
                    {b.id} · {b.quantity_kg} kg
                  </p>
                  <p className="opacity-85">{b.food_item}</p>
                </button>
              ))}
            </div>
          )}

          {selectedBatch && (
            <div className="space-y-3 pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Ranked NGO Recommendations for {selectedBatch.id} ({selectedBatch.quantity_kg} kg ·{" "}
                {selectedBatch.food_type})
              </p>

              {loadingMatches ? (
                <p className="text-xs text-slate-500">Computing match scores...</p>
              ) : (
                matches.map((m, idx) => (
                  <div
                    key={m.ngo_id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      idx === 0
                        ? "border-emerald-400 bg-emerald-50/70"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {idx === 0 && (
                          <span className="rounded-full bg-forest-900 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            TOP MATCH
                          </span>
                        )}
                        <span className="font-display text-sm font-bold text-slate-900">
                          {m.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-forest-900">
                          Score {m.match_score}/100
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {m.distance_km} km away · Capacity {m.capacity_kg} kg · Hours{" "}
                        {m.operating_hours} · Rating ★ {m.rating}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Score breakdown: Proximity {m.score_breakdown.proximity} + Capacity{" "}
                        {m.score_breakdown.capacity} + Compatibility{" "}
                        {m.score_breakdown.compatibility} + Verified{" "}
                        {m.score_breakdown.verification}
                      </p>
                    </div>

                    <button
                      onClick={() => onAssignNGO(selectedBatch.id, m.ngo_id)}
                      className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                    >
                      Match & Notify
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Kolkata / Salt Lake Geospatial Map */}
        <div className="card-surface p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-forest-950">
                Salt Lake & New Town Network Map
              </h2>
              <p className="text-xs text-slate-500">
                Institutions (dark green) & Verified NGOs (emerald)
              </p>
            </div>
            <MapPin className="h-4 w-4 text-emerald-700" />
          </div>

          <div className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-[#eef7f0] dark:border-emerald-500/20 dark:bg-slate-800/80">
            <svg viewBox="0 0 520 300" className="h-64 w-full">
              {/* Subtle grid */}
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="currentColor"
                    className="text-emerald-200 dark:text-slate-700"
                    strokeWidth="0.7"
                  />
                </pattern>
              </defs>
              <rect width="520" height="300" fill="url(#grid)" />

              {/* Active route lines for matched/assigned batches */}
              {activePipeline
                .filter((b) => b.matched_ngo_id)
                .map((b) => {
                  const inst = institutions.find((i) => i.id === b.institution_id);
                  const ngo = ngos.find((n) => n.id === b.matched_ngo_id);
                  if (!inst || !ngo) return null;
                  const p1 = projectCoords(inst.lat, inst.lng);
                  const p2 = projectCoords(ngo.lat, ngo.lng);
                  return (
                    <line
                      key={b.id}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#16a34a"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                    />
                  );
                })}

              {/* Institutions */}
              {institutions.map((inst) => {
                const { x, y } = projectCoords(inst.lat, inst.lng);
                const labelY = inst.id === "CITY-CATER" ? y + 18 : y - 12;
                const labelX = inst.id === "CITY-CATER" ? x + 14 : x;
                return (
                  <g key={inst.id}>
                    <circle cx={x} cy={y} r="8" fill="#14532d" stroke="#ffffff" strokeWidth="2" />
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      className="fill-forest-950 dark:fill-slate-100"
                    >
                      {inst.name.split(" ").slice(0, 2).join(" ")}
                    </text>
                  </g>
                );
              })}

              {/* NGOs */}
              {ngos.map((ngo) => {
                const { x, y } = projectCoords(ngo.lat, ngo.lng);
                const isCompost = ngo.id === "NGO-05";
                const labelY = ngo.id === "NGO-04" ? y - 12 : y + 17;
                return (
                  <g key={ngo.id}>
                    <rect
                      x={x - 6}
                      y={y - 6}
                      width="12"
                      height="12"
                      rx="3"
                      fill={isCompost ? "#d97706" : "#22c55e"}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={x}
                      y={labelY}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="600"
                      className="fill-forest-800 dark:fill-emerald-300"
                    >
                      {ngo.name.split(" ")[0]} {ngo.name.split(" ")[1]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-forest-900" /> Kitchen / FPU
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-emerald-500" /> Verified NGO
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-amber-600" /> Compost / Biogas
            </span>
          </div>
        </div>
      </div>

      {/* 6-Stage Redistribution Lifecycle */}
      <div className="card-surface p-5">
        <div className="mb-4 flex items-center gap-2">
          <Truck className="h-5 w-5 text-forest-800" />
          <h2 className="font-display text-base font-bold text-forest-950">
            Redistribution Lifecycle & NGO Coordinator Actions
          </h2>
        </div>

        <div className="space-y-4">
          {activePipeline.map((b) => {
            const stageIdx = LIFECYCLE_STAGES.indexOf(b.redistribution_status);
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-forest-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        {b.id}
                      </span>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {b.food_item} ({b.quantity_kg} kg · ~{b.estimated_meals} meals)
                      </h3>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-forest-900">
                        {b.redistribution_status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      From: <strong>{b.institution_name}</strong> → Partner:{" "}
                      <strong>{b.matched_ngo_name || "Awaiting NGO match"}</strong> ·
                      Deadline: {b.pickup_deadline}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {b.redistribution_status === "Matched" && (
                      <>
                        <button
                          onClick={() => onUpdateStatus(b.id, "Accepted")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Accept Donation
                        </button>
                        <button
                          onClick={() => onUpdateStatus(b.id, "Rejected")}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Decline / Re-match
                        </button>
                      </>
                    )}
                    {b.redistribution_status === "Accepted" && (
                      <button
                        onClick={() => onUpdateStatus(b.id, "Pickup Assigned")}
                        className="rounded-xl bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                      >
                        Assign Pickup Volunteer →
                      </button>
                    )}
                    {b.redistribution_status === "Pickup Assigned" && (
                      <button
                        onClick={() => onUpdateStatus(b.id, "Collected")}
                        className="rounded-xl bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                      >
                        Mark Collected →
                      </button>
                    )}
                    {b.redistribution_status === "Collected" && (
                      <button
                        onClick={() => onUpdateStatus(b.id, "Delivered")}
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Confirm Delivered ✓
                      </button>
                    )}
                  </div>
                </div>

                {/* 6-Stage Stepper Bar */}
                <div className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {LIFECYCLE_STAGES.map((stage, idx) => {
                    const reached = idx <= stageIdx;
                    return (
                      <div
                        key={stage}
                        className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold ${
                          reached
                            ? "bg-forest-900 text-emerald-300"
                            : "bg-white text-slate-400 border border-slate-200"
                        }`}
                      >
                        {stage}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Registered Verified Partners Directory */}
      <div className="card-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-emerald-700" />
          <h2 className="font-display text-base font-bold text-forest-950">
            Verified NGO & Compost Partner Directory
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ngos.map((n) => (
            <div key={n.id} className="rounded-xl border border-slate-200 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-900">{n.name}</p>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-0.5 text-slate-500">{n.location}</p>
              <p className="mt-2 text-slate-700">
                Max capacity: <strong>{n.capacity_kg} kg</strong> · {n.operating_hours}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-emerald-700">
                <Phone className="h-3 w-3" /> {n.phone}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
