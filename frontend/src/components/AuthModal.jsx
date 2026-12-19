import { useEffect, useRef, useState } from "react";
import { KeyRound, ShieldCheck, User, X } from "lucide-react";

export default function AuthModal({
  open,
  initialTab = "user",
  session,
  onClose,
  onUserLogin,
  onAdminSetup,
  onAdminLogin,
  onGoogleCredential,
}) {
  const [tab, setTab] = useState(initialTab);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPersona, setUserPersona] = useState("kitchen");
  const [passcode, setPasscode] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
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
      setTab(initialTab);
      setError("");
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const clientId = session?.googleClientId;
    if (!clientId) {
      setGisMsg(
        "Google Sign-In is not configured yet. An Admin can add a Google OAuth Client ID in Admin Console → Google Sign-In & Policies."
      );
      return;
    }

    setGisMsg(
      "Sign in with your Google account. Authorized Admin emails receive Admin UI access; all other accounts open the User Portal UI."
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
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: 320,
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
          "Could not load Google Sign-In script (check network). Use User or Admin passcode sign-in below."
        );
      document.head.appendChild(script);
    }
  }, [open, session?.googleClientId]);

  if (!open) return null;

  const adminConfigured = Boolean(session?.adminConfigured);

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onUserLogin({ name: userName, email: userEmail, persona: userPersona });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (adminConfigured) {
        await onAdminLogin({ passcode });
      } else {
        await onAdminSetup({ passcode, adminEmail });
      }
      setPasscode("");
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-emerald-900/15 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-950">
              Sign In to Food Bachao
            </h3>
            <p className="text-xs text-slate-500">
              Google Sign-In, User Portal, or Admin Governance Access
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Google Sign-In Box */}
        <div className="mt-4 rounded-xl border border-emerald-900/10 bg-emerald-50/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest-900">
              Google Sign-In
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-sm">
              OAuth 2.0
            </span>
          </div>
          <div ref={googleBtnRef} className="mt-2 flex justify-center" />
          <p className="mt-2 text-[11px] leading-relaxed text-slate-600">{gisMsg}</p>
        </div>

        {/* Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab("user");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              tab === "user"
                ? "bg-white text-forest-950 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            User Sign-In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("admin");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              tab === "admin"
                ? "bg-forest-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Access
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        {tab === "user" ? (
          <form onSubmit={handleUserSubmit} className="mt-4 space-y-3">
            <p className="text-xs text-slate-500">
              Opens the streamlined <strong>User Portal UI</strong> (Kitchen Staff or NGO
              Partner). Admin keys, audit logs, and system policies remain hidden.
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Your Name <span className="text-rose-600">*</span>
              </label>
              <input
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g., Aarav Mehta"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="user@demo.example.in"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                User Workspace Role
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setUserPersona("kitchen")}
                  className={`rounded-xl border px-3 py-2 font-semibold ${
                    userPersona === "kitchen"
                      ? "border-emerald-600 bg-emerald-50 text-forest-900"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  Kitchen Staff
                </button>
                <button
                  type="button"
                  onClick={() => setUserPersona("ngo")}
                  className={`rounded-xl border px-3 py-2 font-semibold ${
                    userPersona === "ngo"
                      ? "border-emerald-600 bg-emerald-50 text-forest-900"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  NGO Partner
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy ? "Signing in..." : "Continue as User"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSubmit} className="mt-4 space-y-3">
            {!adminConfigured ? (
              <>
                <p className="rounded-xl bg-indigo-50 p-2.5 text-xs text-indigo-950">
                  <strong>First-Time Admin Setup:</strong> Create an Admin passcode to unlock
                  the <strong>Admin Governance UI</strong>, API key vault, and Google Sign-In
                  policies.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Create Admin Passcode (min 6 chars) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Choose a strong passcode"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Admin Google Email <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@demo.example.in"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4 text-emerald-300" />
                  {busy ? "Initializing..." : "Initialize Admin Account"}
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500">
                  Sign in with your Admin passcode (or use Google Sign-In above with an
                  authorized Admin email) to enter the <strong>Admin Control UI</strong>.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Admin Passcode <span className="text-rose-600">*</span>
                  </label>
                  <input
                    required
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter admin passcode"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  {busy ? "Verifying..." : "Sign In as Admin"}
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
