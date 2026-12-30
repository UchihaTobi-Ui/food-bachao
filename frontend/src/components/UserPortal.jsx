import { useState } from "react";
import {
  BookmarkPlus,
  Brain,
  ChefHat,
  HeartHandshake,
  Package,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import AIPrediction from "./AIPrediction";
import InventoryManager from "./InventoryManager";
import KitchenDashboard from "./KitchenDashboard";
import { UserMobileBottomNav } from "./MobileBottomNav";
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
  const [mobileAdvisorOpen, setMobileAdvisorOpen] = useState(false);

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
    <div className="mx-auto max-w-7xl space-y-4 px-3 pb-24 pt-4 sm:space-y-6 sm:px-6 sm:py-6 lg:pb-6">
      {/* Streamlined User Welcome Card (distinct from Admin Sidebar UI!) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-gradient-to-r from-white via-[#f2fbf5] to-[#e4f7eb] p-4 shadow-sm sm:gap-4 sm:p-5 dark:border-emerald-500/20 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40">
        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm sm:h-12 sm:w-12">
            <UserCheck className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="font-display text-lg font-bold text-forest-950 sm:text-xl">
                Welcome, {user?.name || "Community Operator"}
              </h1>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-forest-900 sm:px-2.5 sm:text-[11px]">
                User Operational Portal
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600 sm:text-xs">
              Focused daily workspace for kitchen staff &amp; NGO coordinators — Admin
              keys, policies, and system logs are safely isolated.
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {/* Switch between Kitchen Staff & NGO Partner UI */}
          <div className="grid flex-1 grid-cols-2 rounded-xl border border-emerald-900/15 bg-white p-1 text-[11px] font-semibold sm:flex sm:flex-initial sm:text-xs">
            <button
              onClick={() => setWorkspaceMode("kitchen")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 transition sm:px-3 ${
                workspaceMode === "kitchen"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-forest-950"
              }`}
            >
              <ChefHat className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Kitchen Staff</span>
            </button>
            <button
              onClick={() => setWorkspaceMode("ngo")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 transition sm:px-3 ${
                workspaceMode === "ngo"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-forest-950"
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">NGO ({activeNgoCount})</span>
            </button>
          </div>

          <button
            onClick={onSaveSnapshot}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-700/20 bg-white px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-emerald-50 sm:px-3.5"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Save Snapshot</span>
            <span className="sm:hidden">Save</span>
          </button>
        </div>
      </div>

      {/* Quick User-Facing Metrics Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="card-surface p-3 sm:p-4">
          <p className="text-[10px] font-semibold text-slate-500 sm:text-[11px]">Your Active Unit</p>
          <select
            value={selectedInstitution}
            onChange={(e) => setSelectedInstitution(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-forest-950 sm:text-xs"
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
        <div className="card-surface p-3 sm:p-4">
          <p className="text-[10px] font-semibold text-slate-500 sm:text-[11px]">Community Waste Saved</p>
          <p className="mt-1 font-display text-lg font-extrabold text-forest-900 sm:text-xl">
            {kpis?.food_saved_kg ?? 0} kg
          </p>
        </div>
        <div className="card-surface p-3 sm:p-4">
          <p className="text-[10px] font-semibold text-slate-500 sm:text-[11px]">Awaiting FSSAI Check</p>
          <p className="mt-1 font-display text-lg font-extrabold text-amber-700 sm:text-xl">
            {pendingVerifyCount} batches
          </p>
        </div>
        <div className="card-surface p-3 sm:p-4">
          <p className="text-[10px] font-semibold text-slate-500 sm:text-[11px]">Active NGO Pickups</p>
          <p className="mt-1 font-display text-lg font-extrabold text-emerald-700 sm:text-xl">
            {activeNgoCount} donations
          </p>
        </div>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Main Operational Workspace */}
        <div className="min-w-0 max-w-full space-y-4 sm:space-y-5 lg:col-span-8">
          {workspaceMode === "kitchen" ? (
            <>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-emerald-900/10 bg-white p-1.5 shadow-sm sm:flex-wrap sm:gap-2 sm:p-2">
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
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition sm:px-3.5 ${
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

        {/* Right Column (Desktop): AI Operations Advisor with 8 Gemini + 11 Groq versions */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-20">
            <OperationsAdvisorPanel session={session} onAskAdvisor={onAskAdvisor} />
          </div>
        </aside>
      </div>

      {/* Mobile AI Advisor Drawer */}
      {mobileAdvisorOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/55 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileAdvisorOpen(false)}
        >
          <div
            className="relative w-full p-2 pb-20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setMobileAdvisorOpen(false)}
              title="Close AI Advisor"
              className="absolute right-4 top-4 z-10 rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
            <OperationsAdvisorPanel
              session={session}
              heightClass="h-[72vh] max-h-[560px]"
              onAskAdvisor={onAskAdvisor}
            />
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <UserMobileBottomNav
        workspaceMode={workspaceMode}
        kitchenTab={kitchenTab}
        onSelectKitchenTab={(tab) => {
          setWorkspaceMode("kitchen");
          setKitchenTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onSelectNgo={() => {
          setWorkspaceMode("ngo");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenAdvisor={() => setMobileAdvisorOpen((v) => !v)}
        pendingVerifyCount={pendingVerifyCount}
        activeNgoCount={activeNgoCount}
      />
    </div>
  );
}
