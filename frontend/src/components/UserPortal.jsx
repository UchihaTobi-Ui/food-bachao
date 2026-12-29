import { useState } from "react";
import {
  BookmarkPlus,
  Brain,
  ChefHat,
  HeartHandshake,
  Package,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import AIPrediction from "./AIPrediction";
import InventoryManager from "./InventoryManager";
import KitchenDashboard from "./KitchenDashboard";
import NGOMatching from "./NGOMatching";
import OperationsAdvisorPanel from "./OperationsAdvisorPanel";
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

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Streamlined User Welcome Card (distinct from Admin Sidebar UI!) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-900/10 bg-gradient-to-r from-white via-[#f2fbf5] to-[#e4f7eb] p-5 shadow-sm dark:border-emerald-500/20 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40">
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
                  session={session}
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

        {/* Right Column: AI Operations Advisor with 8 Gemini + 11 Groq versions */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20">
            <OperationsAdvisorPanel session={session} onAskAdvisor={onAskAdvisor} />
          </div>
        </aside>
      </div>
    </div>
  );
}
