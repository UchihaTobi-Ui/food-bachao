import {
  ArrowLeft,
  Bookmark,
  Leaf,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { TEAM_INFO } from "../data/referenceData";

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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            {canGoHome && (
              <button
                onClick={onGoHome}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-forest-950 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-slate-800 dark:text-emerald-200 dark:hover:bg-slate-700"
                title="Return to First Webpage (Overview)"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Home</span>
              </button>
            )}
            <button
              onClick={onGoHome}
              className="flex items-center gap-2.5 text-left"
              title="Back to Landing Page"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900 text-white shadow-sm">
                <Leaf className="h-5 w-5 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-forest-950 dark:text-white">
                    {TEAM_INFO.platformName}
                  </span>
                  {uiLabel && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isAdmin
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-emerald-100 text-forest-900"
                      }`}
                    >
                      {uiLabel}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Team {TEAM_INFO.team} · {TEAM_INFO.event}
                </p>
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Engine Status Pill (never exposes secret keys to users!) */}
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Console
              </button>
            )}

            <button
              onClick={onOpenSaved}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Bookmark className="h-3.5 w-3.5 text-emerald-700" />
              Saved ({savedCount})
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
              <div className="flex items-center gap-2 rounded-xl border border-emerald-900/15 bg-emerald-50/70 py-1 pl-2 pr-1.5 dark:border-emerald-500/20 dark:bg-slate-800">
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
                <div className="leading-tight">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {user.name}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white hover:text-rose-700 dark:text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => onOpenSignIn("user")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-forest-800"
              >
                <LogIn className="h-3.5 w-3.5 text-emerald-300" />
                {session?.adminConfigured ? "Sign In" : "Setup Admin / Sign In"}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Access Notice Banner (matches IdeaForge pattern) */}
      {!session?.adminConfigured && (
        <div className="border-b border-indigo-200 bg-indigo-50 px-4 py-2 text-xs text-indigo-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              <strong>First-time setup:</strong> Initialize your Admin account to enable
              Google Sign-In, store optional AI keys, and unlock the Admin Governance UI.
            </span>
            <button
              onClick={() => onOpenSignIn("admin")}
              className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Setup Admin
            </button>
          </div>
        </div>
      )}

      {session?.adminConfigured && !user && session?.requireUserLogin && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Sign-in required:</strong> Admin policy requires Google or User
              sign-in before logging production, forecasts, or NGO actions.
            </span>
            <button
              onClick={() => onOpenSignIn("user")}
              className="rounded-lg bg-forest-900 px-3 py-1 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Sign In Now
            </button>
          </div>
        </div>
      )}
    </>
  );
}
