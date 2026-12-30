import { useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";

export default function AuthModal({
  open,
  session,
  onClose,
  onGoogleCredential,
}) {
  const [userPersona, setUserPersona] = useState("kitchen");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [gisMsg, setGisMsg] = useState("");
  const googleBtnRef = useRef(null);
  const personaRef = useRef(userPersona);
  const initializedClientRef = useRef("");

  useEffect(() => {
    personaRef.current = userPersona;
  }, [userPersona]);

  useEffect(() => {
    if (open) {
      setError("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const clientId = session?.googleClientId;
    if (!clientId) {
      setGisMsg(
        "Google Sign-In is not configured yet. Please contact the administrator to configure the Google OAuth Client ID."
      );
      return;
    }

    setGisMsg(
      "Authorized Admin Google accounts automatically open the Admin Governance UI. All other Google accounts open the User Portal UI."
    );

    const renderButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      if (initializedClientRef.current !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (resp) => {
            setError("");
            setBusy(true);
            try {
              await onGoogleCredential(resp.credential, personaRef.current);
              onClose();
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          },
        });
        initializedClientRef.current = clientId;
      }
      googleBtnRef.current.innerHTML = "";
      const btnWidth = Math.max(220, Math.min(320, (window.innerWidth || 360) - 80));
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: btnWidth,
        text: "continue_with",
      });
    };

    if (window.google?.accounts?.id) {
      renderButton();
      return;
    }

    if (!document.getElementById("google-gsi-script")) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = renderButton;
      script.onerror = () =>
        setGisMsg(
          "Could not load Google Sign-In script. Please check your internet connection and try again."
        );
      document.head.appendChild(script);
    }
  }, [open, session?.googleClientId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-emerald-900/15 bg-white p-6 shadow-2xl dark:border-emerald-500/20 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-950 dark:text-white">
              Sign In to Food Bachao
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Continue securely with your Google account
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Preference for standard Google users */}
        <div className="mt-4">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Default Workspace (for User accounts)
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setUserPersona("kitchen")}
              className={`rounded-xl border px-3 py-2 font-semibold transition ${
                userPersona === "kitchen"
                  ? "border-emerald-600 bg-emerald-50 text-forest-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              Kitchen Staff
            </button>
            <button
              type="button"
              onClick={() => setUserPersona("ngo")}
              className={`rounded-xl border px-3 py-2 font-semibold transition ${
                userPersona === "ngo"
                  ? "border-emerald-600 bg-emerald-50 text-forest-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              NGO Partner
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        {/* Google Sign-In Only */}
        <div className="mt-4 rounded-xl border border-emerald-900/10 bg-emerald-50/60 p-4 dark:border-emerald-500/20 dark:bg-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-900 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Google Sign-In
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-300">
              OAuth 2.0
            </span>
          </div>

          <div
            ref={googleBtnRef}
            className={`mt-4 flex min-h-[44px] justify-center ${busy ? "opacity-60 pointer-events-none" : ""}`}
          />
          {busy && (
            <p className="mt-2 text-center text-xs font-semibold text-forest-900 dark:text-emerald-300">
              Verifying Google account...
            </p>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            {gisMsg}
          </p>
        </div>
      </div>
    </div>
  );
}
