import {
  BarChart3,
  Brain,
  ChefHat,
  Database,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Package,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { TEAM_INFO } from "../data/referenceData";
import FoodBachaoLogo from "./FoodBachaoLogo";

const NAV_ITEMS = [
  { id: "dashboard", label: "Admin Dashboard", icon: LayoutDashboard, badge: null },
  { id: "kitchen", label: "Kitchen Production", icon: ChefHat, badge: null },
  { id: "inventory", label: "Food Inventory", icon: Package, badge: "inventoryAlert" },
  { id: "predict", label: "AI Demand Predict", icon: Brain, badge: "ML" },
  { id: "surplus", label: "Surplus & FSSAI", icon: ShieldAlert, badge: "pendingVerify" },
  { id: "ngos", label: "NGO Redistribution", icon: HeartHandshake, badge: "activeDonations" },
  { id: "database", label: "Manage Data (DB)", icon: Database, badge: null },
  { id: "analytics", label: "Impact & Scope", icon: BarChart3, badge: null },
];

export default function Sidebar({
  activeTab,
  setActiveTab,
  role,
  setRole,
  onGoHome,
  onOpenScenario,
  onResetDemo,
  counts,
}) {
  return (
    <aside className="flex w-full flex-col justify-between border-b border-emerald-900/10 bg-forest-950 text-white lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <button onClick={onGoHome} className="flex items-center gap-2.5 text-left">
            <FoodBachaoLogo size={36} className="shrink-0" />
            <div>
              <p className="font-display text-base font-bold leading-tight text-white">
                {TEAM_INFO.platformName}
              </p>
              <p className="text-[11px] text-emerald-300/80">Team {TEAM_INFO.team}</p>
            </div>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenScenario}
              title="8-Step Interactive Demo"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 lg:hidden"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Demo
            </button>
            <button
              onClick={onResetDemo}
              title="Reset Demo Data"
              className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={onGoHome}
              title="Back to Landing Page"
              className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10 hover:text-white"
            >
              <Home className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Admin Governance Badge (desktop only — compact strip on mobile) */}
        <div className="hidden border-b border-white/10 px-4 py-3.5 lg:block">
          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
            Admin Governance UI
          </p>
          <p className="mt-0.5 text-xs text-emerald-100/80">
            Full cross-institution oversight, ML metrics &amp; NGO audit control
          </p>
        </div>

        {/* Navigation: single-row horizontal pills on mobile, vertical sidebar on lg+ */}
        <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 py-2.5 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            let badgeVal = null;
            if (item.badge === "ML") badgeVal = "ML";
            else if (item.badge && counts?.[item.badge] > 0) badgeVal = counts[item.badge];

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex shrink-0 items-center justify-between whitespace-nowrap rounded-xl px-3 py-2 text-left text-xs font-medium transition lg:w-full lg:py-2.5 lg:text-sm ${
                  active
                    ? "bg-emerald-500 text-forest-950 font-semibold shadow-sm"
                    : "bg-white/5 text-emerald-100/85 hover:bg-white/10 hover:text-white lg:bg-transparent"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                  <span>{item.label}</span>
                </span>
                {badgeVal !== null && (
                  <span
                    className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold lg:px-2 ${
                      active
                        ? "bg-forest-950 text-emerald-300"
                        : "bg-emerald-500/20 text-emerald-200"
                    }`}
                  >
                    {badgeVal}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Judge Actions */}
      <div className="hidden space-y-2 border-t border-white/10 p-4 lg:block">
        <button
          onClick={onOpenScenario}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400/20 px-3 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/30 hover:text-white"
        >
          <Sparkles className="h-4 w-4 text-emerald-300" />
          8-Step Interactive Demo
        </button>
        <button
          onClick={onResetDemo}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-[11px] font-medium text-emerald-200/80 transition hover:bg-white/5 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>
    </aside>
  );
}
