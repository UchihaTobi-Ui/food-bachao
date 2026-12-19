import { useEffect, useState } from "react";
import { CheckCircle2, Key, Lock, ScrollText, ShieldCheck, X } from "lucide-react";
import { api } from "../api";

export default function AdminConsoleModal({ open, onClose, onSaved }) {
  const [tab, setTab] = useState("keys");
  const [cfg, setCfg] = useState(null);
  const [defaultProvider, setDefaultProvider] = useState("gemini");
  const [defaultModel, setDefaultModel] = useState("gemini-3.5-flash-lite");
  const [apiKeys, setApiKeys] = useState({ gemini: "", groq: "", openrouter: "" });
  const [clearKeys, setClearKeys] = useState({});
  const [googleClientId, setGoogleClientId] = useState("");
  const [adminEmailsText, setAdminEmailsText] = useState("");
  const [requireUserLogin, setRequireUserLogin] = useState(false);
  const [allowGuestAccess, setAllowGuestAccess] = useState(true);
  const [newAdminPasscode, setNewAdminPasscode] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [verifyMsg, setVerifyMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const loadConfig = async () => {
    try {
      const data = await api.getAdminConfig();
      setCfg(data);
      setDefaultProvider(data.defaultProvider || "gemini");
      setDefaultModel(data.defaultModel || "gemini-3.5-flash-lite");
      setGoogleClientId(data.googleClientId || "");
      setAdminEmailsText((data.adminEmails || []).join(", "));
      setRequireUserLogin(Boolean(data.requireUserLogin));
      setAllowGuestAccess(Boolean(data.allowGuestAccess));
      setClearKeys({});
      setApiKeys({ gemini: "", groq: "", openrouter: "" });
      setNewAdminPasscode("");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  useEffect(() => {
    if (open) {
      setStatusMsg("");
      setVerifyMsg("");
      loadConfig();
    }
  }, [open]);

  if (!open) return null;

  const modelsForProvider = cfg?.providerModels?.[defaultProvider] || [defaultModel];

  const handleVerify = async (provider) => {
    setVerifyMsg(`Verifying ${provider} key...`);
    try {
      const res = await api.verifyAdminKey({ provider, apiKey: apiKeys[provider] });
      if (res.ok) {
        setVerifyMsg(`✓ ${provider.toUpperCase()} key verified (${res.models?.length || 0} models available)`);
      } else {
        setVerifyMsg(`✕ ${provider.toUpperCase()} verification failed: ${res.error}`);
      }
    } catch (err) {
      setVerifyMsg(`✕ ${err.message}`);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await api.saveAdminConfig({
        defaultProvider,
        defaultModel,
        googleClientId,
        adminEmailsText,
        requireUserLogin,
        allowGuestAccess,
        apiKeys,
        clearKeys,
        newAdminPasscode,
      });
      await loadConfig();
      if (res.publicSession) onSaved(res.publicSession);
      setStatusMsg("✓ Saved persistently to server config.");
    } catch (err) {
      setStatusMsg(`✕ ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-emerald-900/15 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-700" />
              <h3 className="font-display text-lg font-bold text-forest-950">
                Admin Console — Keys, Google Auth &amp; Access Control
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Settings saved here persist on the server across restarts. Standard Users never
              see or access API keys or Admin policies.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-xs font-semibold">
          {[
            { id: "keys", label: "API Keys & AI Advisor", icon: Key },
            { id: "access", label: "Google Sign-In & Policies", icon: Lock },
            { id: "logs", label: "Sign-Ins & Usage Log", icon: ScrollText },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                  tab === t.id
                    ? "bg-forest-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === "keys" && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Active Default AI Advisor Provider
                  </label>
                  <select
                    value={defaultProvider}
                    onChange={(e) => {
                      const p = e.target.value;
                      setDefaultProvider(p);
                      const first = cfg?.providerModels?.[p]?.[0];
                      if (first) setDefaultModel(first);
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="gemini">Google Gemini (8 models)</option>
                    <option value="groq">Groq Cloud (11 models)</option>
                    <option value="openrouter">OpenRouter (Free Models)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Active Default Model
                  </label>
                  <select
                    value={defaultModel}
                    onChange={(e) => setDefaultModel(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {modelsForProvider.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {verifyMsg && (
                <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800">
                  {verifyMsg}
                </div>
              )}

              <div className="space-y-3">
                {[
                  { id: "gemini", title: "Google Gemini API Key" },
                  { id: "groq", title: "Groq Cloud API Key" },
                  { id: "openrouter", title: "OpenRouter API Key" },
                ].map((p) => {
                  const keyMeta = cfg?.keys?.[p.id];
                  const isCleared = Boolean(clearKeys[p.id]);
                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-xs text-slate-900">{p.title}</strong>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            keyMeta?.configured && !isCleared
                              ? "bg-emerald-100 text-forest-900"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {isCleared
                            ? "Pending clear"
                            : keyMeta?.configured
                            ? `Saved (${keyMeta.masked})`
                            : "Not set"}
                        </span>
                      </div>
                      <div className="mt-2 flex gap-2">
                        <input
                          type="password"
                          value={apiKeys[p.id]}
                          onChange={(e) =>
                            setApiKeys({ ...apiKeys, [p.id]: e.target.value })
                          }
                          placeholder={`Paste new ${p.id} key (leave blank to keep existing)`}
                          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleVerify(p.id)}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => setClearKeys({ ...clearKeys, [p.id]: true })}
                          className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === "access" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-forest-900">
                  Google Sign-In Configuration
                </h4>
                <p className="text-xs text-slate-600">
                  Create an OAuth 2.0 Web Client ID in Google Cloud Console with Authorized
                  JavaScript Origin{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px]">
                    http://127.0.0.1:8000
                  </code>{" "}
                  or{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px]">
                    http://localhost:5173
                  </code>
                  .
                </p>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Google OAuth Client ID
                  </label>
                  <input
                    value={googleClientId}
                    onChange={(e) => setGoogleClientId(e.target.value)}
                    placeholder="1234567890-abcdef.apps.googleusercontent.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Admin Google Emails (comma or newline separated)
                  </label>
                  <textarea
                    rows={2}
                    value={adminEmailsText}
                    onChange={(e) => setAdminEmailsText(e.target.value)}
                    placeholder="admin@demo.example.in, coordinator@demo.example.in"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-forest-900">
                  User Access Policies
                </h4>
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={requireUserLogin}
                    onChange={(e) => setRequireUserLogin(e.target.checked)}
                    className="h-4 w-4 accent-forest-800"
                  />
                  Require users to sign in (Google or User login) before submitting actions
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={allowGuestAccess}
                    onChange={(e) => setAllowGuestAccess(e.target.checked)}
                    className="h-4 w-4 accent-forest-800"
                  />
                  Allow guest demo access when sign-in is optional
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Rotate Admin Passcode <span className="text-slate-400">(optional, min 6 chars)</span>
                </label>
                <input
                  type="password"
                  value={newAdminPasscode}
                  onChange={(e) => setNewAdminPasscode(e.target.value)}
                  placeholder="Leave blank to keep current passcode"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {tab === "logs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-2 pr-2">Time</th>
                    <th className="py-2 px-2">Event</th>
                    <th className="py-2 px-2">Actor</th>
                    <th className="py-2 px-2">Role</th>
                    <th className="py-2 pl-2">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(cfg?.usageLog || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No sign-ins or usage events logged yet.
                      </td>
                    </tr>
                  ) : (
                    cfg.usageLog.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2 pr-2 text-slate-500">
                          {new Date(u.at).toLocaleTimeString()}
                        </td>
                        <td className="py-2 px-2 font-semibold text-slate-900">{u.event}</td>
                        <td className="py-2 px-2 text-slate-700">{u.actor}</td>
                        <td className="py-2 px-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              u.role === "admin"
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-emerald-100 text-forest-900"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-slate-600">
                          {u.detail} {u.metric ? `(${u.metric})` : ""}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              {statusMsg && <CheckCircle2 className="h-4 w-4" />}
              {statusMsg || "Persisted to backend auth_config.json"}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-forest-900 px-5 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Admin Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
