import {
  BarChart3,
  Bot,
  Brain,
  ChefHat,
  Database,
  HeartHandshake,
  LayoutDashboard,
  MoreHorizontal,
  Package,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";

export function AdminMobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenAdvisor,
  onOpenScenario,
  onResetDemo,
  counts,
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  const primary = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "kitchen", label: "Kitchen", icon: ChefHat },
    { id: "predict", label: "AI", icon: Brain },
    { id: "surplus", label: "FSSAI", icon: ShieldAlert, badge: counts?.pendingVerify },
  ];

  const secondary = [
    { id: "inventory", label: "Food Inventory", icon: Package, badge: counts?.inventoryAlert },
    { id: "ngos", label: "NGO Redistribution", icon: HeartHandshake, badge: counts?.activeDonations },
    { id: "database", label: "Manage Data (DB)", icon: Database },
    { id: "analytics", label: "Impact & Scope", icon: BarChart3 },
  ];

  const isSecondaryActive = secondary.some((item) => item.id === activeTab);

  return (
    <>
      {/* Slide-up More Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-emerald-500/30 bg-forest-950 px-4 pb-6 pt-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-sm font-bold text-emerald-100">
                More Admin Tools
              </p>
              <button
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {secondary.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-2xl px-3.5 py-3 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-emerald-500 text-forest-950"
                        : "bg-white/10 text-emerald-100 hover:bg-white/15"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="leading-tight">{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-forest-950 text-emerald-300"
                            : "bg-emerald-500/25 text-emerald-200"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
              <button
                onClick={() => {
                  onOpenAdvisor();
                  setMoreOpen(false);
                }}
                className="flex flex-col items-center gap-1 rounded-xl bg-emerald-500/20 px-2 py-2.5 text-[11px] font-semibold text-emerald-200"
              >
                <Bot className="h-4 w-4" />
                AI Advisor
              </button>
              <button
                onClick={() => {
                  onOpenScenario();
                  setMoreOpen(false);
                }}
                className="flex flex-col items-center gap-1 rounded-xl bg-white/10 px-2 py-2.5 text-[11px] font-semibold text-emerald-100"
              >
                <Sparkles className="h-4 w-4 text-emerald-300" />
                8-Step Demo
              </button>
              <button
                onClick={() => {
                  onResetDemo();
                  setMoreOpen(false);
                }}
                className="flex flex-col items-center gap-1 rounded-xl bg-white/10 px-2 py-2.5 text-[11px] font-semibold text-emerald-100"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Bar */}
      <nav
        aria-label="Admin mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-emerald-500/25 bg-forest-950/95 px-2 pt-1.5 text-white backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {primary.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? "bg-emerald-500 text-forest-950 shadow-sm"
                    : "text-emerald-100/80 active:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className={`absolute right-2 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                      active
                        ? "bg-forest-950 text-emerald-300"
                        : "bg-amber-400 text-forest-950"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
              moreOpen || isSecondaryActive
                ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40"
                : "text-emerald-100/80 active:bg-white/10"
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export function UserMobileBottomNav({
  workspaceMode,
  kitchenTab,
  onSelectKitchenTab,
  onSelectNgo,
  onOpenAdvisor,
  pendingVerifyCount = 0,
  activeNgoCount = 0,
}) {
  const items = [
    {
      id: "production",
      label: "Kitchen",
      icon: ChefHat,
      active: workspaceMode === "kitchen" && kitchenTab === "production",
      onClick: () => onSelectKitchenTab("production"),
    },
    {
      id: "forecast",
      label: "Forecast",
      icon: Brain,
      active: workspaceMode === "kitchen" && kitchenTab === "forecast",
      onClick: () => onSelectKitchenTab("forecast"),
    },
    {
      id: "fssai",
      label: "FSSAI",
      icon: ShieldAlert,
      badge: pendingVerifyCount,
      active: workspaceMode === "kitchen" && kitchenTab === "fssai",
      onClick: () => onSelectKitchenTab("fssai"),
    },
    {
      id: "ngo",
      label: "NGO",
      icon: HeartHandshake,
      badge: activeNgoCount,
      active: workspaceMode === "ngo",
      onClick: onSelectNgo,
    },
    {
      id: "advisor",
      label: "AI Chat",
      icon: Bot,
      active: false,
      onClick: onOpenAdvisor,
    },
  ];

  return (
    <nav
      aria-label="User mobile navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-emerald-500/25 bg-forest-950/95 px-2 pt-1.5 text-white backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                item.active
                  ? "bg-emerald-500 text-forest-950 shadow-sm"
                  : "text-emerald-100/80 active:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`absolute right-2 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                    item.active
                      ? "bg-forest-950 text-emerald-300"
                      : "bg-amber-400 text-forest-950"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
