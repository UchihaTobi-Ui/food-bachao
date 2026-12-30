import {
  ArrowLeft,
  Bookmark,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { TEAM_INFO } from "../data/referenceData";
import FoodBachaoLogo from "./FoodBachaoLogo";

export default function TopAuthBar({
  session,
  theme,
  onToggleTheme,
  savedCount,
  onOpenSaved,
  onOpenSignIn,
  onOpenAdminConsole,
  onLogout,
  onGoHome,
  uiLabel,
  canGoHome = false,
}) {
  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const engineReady = Boolean(session?.serverEngine?.configured);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur dark:border-emerald-500/20 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:flex-wrap sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            {canGoHome && (
              <button
                onClick={onGoHome}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-forest-950 transition hover:bg-emerald-100 sm:px-3 dark:border-emerald-500/30 dark:bg-slate-800 dark:text-emerald-200 dark:hover:bg-slate-700"
                title="Return to First Webpage (Overview)"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Home</span>
              </button>
            )}
            <button
              onClick={onGoHome}
              className="flex min-w-0 items-center gap-2 text-left sm:gap-2.5"
              title="Back to Landing Page"
            >
              <FoodBachaoLogo size={32} className="shrink-0 shadow-sm sm:hidden" />
              <FoodBachaoLogo size={38} className="hidden shrink-0 shadow-sm sm:block" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="truncate font-display text-sm font-bold text-forest-950 sm:text-base dark:text-white">
                    {TEAM_INFO.platformName}
                  </span>
                  {uiLabel && (
                    <span
                      className={`hidden shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:inline-flex ${
                        isAdmin
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-emerald-100 text-forest-900"
                      }`}
                    >
                      {uiLabel}
                    </span>
                  )}
                </div>
                <p className="truncate text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                  Team {TEAM_INFO.team}
                </p>
              </div>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:flex-wrap sm:gap-2">
            {/* Engine Status Pill (compact dot on mobile, full label on md+) */}
            <span
              title={
                engineReady
                  ? isAdmin
                    ? `Engine: ${session.serverEngine.provider} (${session.serverEngine.model})`
                    : "AI Engine: Ready"
                  : "Empirical ML Mode"
              }
              className={`hidden rounded-full px-3 py-1 text-[11px] font-semibold md:inline-flex ${
                engineReady
                  ? "bg-emerald-100 text-forest-900"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {engineReady
                ? isAdmin
                  ? `Engine: ${session.serverEngine.provider} (${session.serverEngine.model})`
                  : "AI Engine: Ready"
                : isAdmin
                ? "ML Active (No LLM Key)"
                : "Empirical ML Mode"}
            </span>

            {/* Admin Console Button — ONLY visible for Admins */}
            {isAdmin && (
              <button
                onClick={onOpenAdminConsole}
                title="Admin Console"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 sm:px-3"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin Console</span>
              </button>
            )}

            <button
              onClick={onOpenSaved}
              title={`Saved Reports (${savedCount})`}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:gap-1.5 sm:px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Bookmark className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Saved</span>
              <span className="tabular-nums">({savedCount})</span>
            </button>

            <button
              onClick={onToggleTheme}
              title="Toggle Light / Dark Theme"
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50/70 py-1 pl-1.5 pr-1 sm:gap-2 sm:pl-2 sm:pr-1.5 dark:border-emerald-500/20 dark:bg-slate-800">
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-900 text-[11px] font-bold text-white">
                    {(user.name || "U")[0].toUpperCase()}
                  </span>
                )}
                <div className="hidden leading-tight sm:block">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {user.name}
                  </p>
                </div>
                <span
                  className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-flex ${
                    isAdmin
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-emerald-200 text-forest-950"
                  }`}
                >
                  {isAdmin ? "Admin" : "User"}
                </span>
                <button
                  onClick={onLogout}
                  title="Sign Out"
                  className="inline-flex items-center gap-1 rounded-lg p-1 text-[11px] font-semibold text-slate-600 hover:bg-white hover:text-rose-700 sm:px-2 dark:text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-forest-800 sm:px-3.5"
              >
                <LogIn className="h-3.5 w-3.5 text-emerald-300" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Sign-in policy banner */}
      {!user && session?.requireUserLogin && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Sign-in required:</strong> Admin policy requires Google Sign-In
              before logging production, forecasts, or NGO actions.
            </span>
            <button
              onClick={onOpenSignIn}
              className="rounded-lg bg-forest-900 px-3 py-1 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Sign In with Google
            </button>
          </div>
        </div>
      )}
    </>
  );
}
