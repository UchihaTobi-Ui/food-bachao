import { useState } from "react";
import {
  BookmarkPlus,
  Bot,
  Brain,
  ChefHat,
  HeartHandshake,
  Package,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import AIPrediction from "./AIPrediction";
import InventoryManager from "./InventoryManager";
import KitchenDashboard from "./KitchenDashboard";
import NGOMatching from "./NGOMatching";
import SurplusVerification from "./SurplusVerification";

export default function UserPortal({
  session,
  dashboard,
  institutions,
  ngos,
  inventory,
  productionLogs,
  predictionData,
  surplusBatches,
  onCreateProduction,
  onRunPredict,
  onVerifySurplus,
  onFetchMatches,
  onAssignNGO,
  onUpdateStatus,
  onUpdateStock,
  onAddStock,
  onSaveSnapshot,
  onAskAdvisor,
}) {
  const defaultPersona = session?.user?.persona === "ngo" ? "ngo" : "kitchen";
  const [workspaceMode, setWorkspaceMode] = useState(defaultPersona); // "kitchen" | "ngo"
  const [kitchenTab, setKitchenTab] = useState("production"); // "production" | "forecast" | "inventory" | "fssai"
  const [selectedInstitution, setSelectedInstitution] = useState("TMSL-CANTEEN");

  const [advisorQ, setAdvisorQ] = useState("");
  const [advisorHistory, setAdvisorHistory] = useState([
    {
      role: "assistant",
      text: "Hi! Ask me about today's kitchen demand forecast, FSSAI 2019 surplus safety checks, expiring stock, or NGO pickup coordination.",
    },
  ]);
  const [advisorBusy, setAdvisorBusy] = useState(false);

  const user = session?.user;
  const kpis = dashboard?.kpis;
  const pendingVerifyCount = surplusBatches.filter(
    (b) => b.safety_status === "Pending Verification"
  ).length;
  const activeNgoCount = surplusBatches.filter((b) =>
    ["Available", "Matched", "Accepted", "Pickup Assigned", "Collected"].includes(
      b.redistribution_status
    )
  ).length;

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!advisorQ.trim()) return;
    const q = advisorQ.trim();
    setAdvisorQ("");
    setAdvisorHistory((prev) => [...prev, { role: "user", text: q }]);
    setAdvisorBusy(true);
    try {
      const res = await onAskAdvisor(q);
      setAdvisorHistory((prev) => [
        ...prev,
        { role: "assistant", text: res.answer, mode: res.mode },
      ]);
    } catch (err) {
      setAdvisorHistory((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${err.message}` },
      ]);
    } finally {
      setAdvisorBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Streamlined User Welcome Card (distinct from Admin Sidebar UI!) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-900/10 bg-gradient-to-r from-white via-[#f2fbf5] to-[#e4f7eb] p-5 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-forest-950">
                Welcome, {user?.name || "Community Operator"}
              </h1>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-forest-900">
                User Operational Portal
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Focused daily workspace for kitchen staff &amp; NGO coordinators — Admin
              keys, policies, and system logs are safely isolated.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Switch between Kitchen Staff & NGO Partner UI */}
          <div className="flex rounded-xl border border-emerald-900/15 bg-white p-1 text-xs font-semibold">
            <button
              onClick={() => setWorkspaceMode("kitchen")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                workspaceMode === "kitchen"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-forest-950"
              }`}
            >
              <ChefHat className="h-3.5 w-3.5" />
              Kitchen Staff View
            </button>
            <button
              onClick={() => setWorkspaceMode("ngo")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                workspaceMode === "ngo"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-forest-950"
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              NGO Partner View ({activeNgoCount})
            </button>
          </div>

          <button
            onClick={onSaveSnapshot}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/20 bg-white px-3.5 py-2 text-xs font-semibold text-forest-900 hover:bg-emerald-50"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-emerald-700" />
            Save Snapshot
          </button>
        </div>
      </div>

      {/* Quick User-Facing Metrics Strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold text-slate-500">Your Active Unit</p>
          <select
            value={selectedInstitution}
            onChange={(e) => setSelectedInstitution(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-forest-950"
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold text-slate-500">Community Waste Saved</p>
          <p className="mt-1 font-display text-xl font-extrabold text-forest-900">
            {kpis?.food_saved_kg ?? 0} kg
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold text-slate-500">Awaiting FSSAI Check</p>
          <p className="mt-1 font-display text-xl font-extrabold text-amber-700">
            {pendingVerifyCount} batches
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold text-slate-500">Active NGO Pickups</p>
          <p className="mt-1 font-display text-xl font-extrabold text-emerald-700">
            {activeNgoCount} donations
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Operational Workspace */}
        <div className="space-y-5 lg:col-span-8">
          {workspaceMode === "kitchen" ? (
            <>
              <div className="flex flex-wrap gap-2 rounded-2xl border border-emerald-900/10 bg-white p-2 shadow-sm">
                {[
                  { id: "production", label: "Log Meal Batch", icon: ChefHat },
                  { id: "forecast", label: "AI Meal Forecast", icon: Brain },
                  { id: "inventory", label: "Stock & Expiry", icon: Package },
                  {
                    id: "fssai",
                    label: `FSSAI Safety (${pendingVerifyCount})`,
                    icon: ShieldCheck,
                  },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setKitchenTab(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        kitchenTab === t.id
                          ? "bg-forest-900 text-white shadow-sm"
                          : "text-slate-600 hover:bg-emerald-50 hover:text-forest-950"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {kitchenTab === "production" && (
                <KitchenDashboard
                  institutions={institutions}
                  productionLogs={productionLogs}
                  onCreateProduction={onCreateProduction}
                  onNavigate={(tab) =>
                    setKitchenTab(tab === "surplus" ? "fssai" : "forecast")
                  }
                />
              )}
              {kitchenTab === "forecast" && (
                <AIPrediction
                  institutions={institutions}
                  predictionData={predictionData}
                  onRunPredict={onRunPredict}
                />
              )}
              {kitchenTab === "inventory" && (
                <InventoryManager
                  inventory={inventory}
                  institutions={institutions}
                  onUpdateStock={onUpdateStock}
                  onAddItem={onAddStock}
                />
              )}
              {kitchenTab === "fssai" && (
                <SurplusVerification
                  surplusBatches={surplusBatches}
                  onVerifySurplus={onVerifySurplus}
                  onNavigate={() => setWorkspaceMode("ngo")}
                />
              )}
            </>
          ) : (
            <NGOMatching
              role="ngo"
              institutions={institutions}
              ngos={ngos}
              surplusBatches={surplusBatches}
              onFetchMatches={onFetchMatches}
              onAssignNGO={onAssignNGO}
              onUpdateStatus={onUpdateStatus}
            />
          )}
        </div>

        {/* Right Column: AI Operations Advisor (from IdeaForge pattern!) */}
        <aside className="lg:col-span-4">
          <div className="card-surface sticky top-20 flex h-[540px] flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 bg-forest-950 px-4 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-emerald-300" />
                <div>
                  <h3 className="font-display text-sm font-bold">
                    AI Operations Advisor
                  </h3>
                  <p className="text-[10px] text-emerald-200/80">
                    {session?.serverEngine?.configured
                      ? "Powered by Server AI Engine"
                      : "Empirical Local Telemetry Mode"}
                  </p>
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-emerald-300" />
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {advisorHistory.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-3 leading-relaxed ${
                    m.role === "user"
                      ? "ml-6 bg-forest-900 text-white"
                      : "mr-4 border border-emerald-900/10 bg-emerald-50/70 text-slate-800"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.mode && (
                    <span className="mt-1.5 inline-block text-[10px] font-semibold text-emerald-700">
                      Source: {m.mode}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 bg-slate-50/80 p-3">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {[
                  "FSSAI safety rules?",
                  "Expiring stock?",
                  "How NGO matching works?",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setAdvisorQ(q)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-emerald-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <form onSubmit={handleAsk} className="flex gap-2">
                <input
                  value={advisorQ}
                  onChange={(e) => setAdvisorQ(e.target.value)}
                  placeholder="Ask about forecasts, FSSAI, or NGOs..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={advisorBusy}
                  className="rounded-xl bg-forest-900 px-3 py-2 text-white hover:bg-forest-800 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
