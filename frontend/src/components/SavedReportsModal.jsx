import { BookmarkCheck, Trash2, X } from "lucide-react";

export default function SavedReportsModal({ open, reports, onClose, onDelete }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl border border-emerald-900/15 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-5 w-5 text-emerald-700" />
            <h3 className="font-display text-lg font-bold text-forest-950">
              Saved Ecosystem Snapshots ({reports.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {reports.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
              No saved snapshots yet. Click &quot;Save Snapshot&quot; in the dashboard or User
              Portal to bookmark current impact &amp; forecast metrics.
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-forest-900">
                      {r.id}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">{r.title}</h4>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Saved by {r.author} ({r.role}) ·{" "}
                    {new Date(r.created_at).toLocaleString()}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-forest-900">
                    <span>Prevented: {r.summary?.food_saved_kg ?? 0} kg</span>
                    <span>· Shared: {r.summary?.food_redistributed_kg ?? 0} kg</span>
                    <span>
                      · Beneficiaries: {r.summary?.beneficiaries_reached ?? 0}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDelete(r.id)}
                  title="Delete snapshot"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
