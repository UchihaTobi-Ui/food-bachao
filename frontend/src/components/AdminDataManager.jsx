import { useState } from "react";
import {
  Building2,
  Database,
  HeartHandshake,
  PlusCircle,
  Trash2,
  TrendingUp,
} from "lucide-react";

export default function AdminDataManager({
  session,
  institutions,
  ngos,
  onCreateInstitution,
  onDeleteInstitution,
  onCreateNGO,
  onDeleteNGO,
  onUpsertTrend,
  onOpenSignIn,
}) {
  const isAdmin = session?.user?.role === "admin";
  const [subTab, setSubTab] = useState("institutions"); // "institutions" | "ngos" | "trends"

  const [instForm, setInstForm] = useState({
    name: "",
    type: "College Canteen",
    location: "Salt Lake, Kolkata",
    lat: 22.578,
    lng: 88.429,
    daily_capacity_meals: 600,
    contact: "",
  });

  const [ngoForm, setNgoForm] = useState({
    name: "",
    type: "Food Redistribution NGO",
    location: "Salt Lake, Kolkata",
    lat: 22.574,
    lng: 88.424,
    capacity_kg: 50,
    accepted_types: "Cooked Meals,Dry Rations",
    operating_hours: "08:00 - 21:00",
    phone: "",
    verified: true,
  });

  const [trendForm, setTrendForm] = useState({
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit" }),
    prevented_kg: 185,
    redistributed_kg: 128,
    wasted_kg: 44,
  });

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const handleInstSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      const res = await onCreateInstitution({
        ...instForm,
        lat: Number(instForm.lat),
        lng: Number(instForm.lng),
        daily_capacity_meals: Number(instForm.daily_capacity_meals),
      });
      setMsg(`Added institution ${res.name} (${res.id})`);
      setInstForm({ ...instForm, name: "", contact: "" });
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleNgoSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      const res = await onCreateNGO({
        ...ngoForm,
        lat: Number(ngoForm.lat),
        lng: Number(ngoForm.lng),
        capacity_kg: Number(ngoForm.capacity_kg),
      });
      setMsg(`Registered partner ${res.name} (${res.id})`);
      setNgoForm({ ...ngoForm, name: "", phone: "" });
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleTrendSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      await onUpsertTrend({
        date: trendForm.date,
        prevented_kg: Number(trendForm.prevented_kg),
        redistributed_kg: Number(trendForm.redistributed_kg),
        wasted_kg: Number(trendForm.wasted_kg),
      });
      setMsg(`Saved daily trend metrics for ${trendForm.date}`);
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-white">
            Database &amp; Admin Data Manager
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Add or remove participating institutions, verified NGOs, and daily trend records
            directly in the database
          </p>
        </div>
      </div>

      {!isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-950">
          <span>
            <strong>Admin sign-in required:</strong> Adding or deleting database records
            requires an authenticated Admin session.
          </span>
          <button
            onClick={() => onOpenSignIn("admin")}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 font-semibold text-white hover:bg-indigo-700"
          >
            Sign In as Admin
          </button>
        </div>
      )}

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-forest-900">
          ✓ {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
          ✕ {err}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-emerald-900/10 bg-white p-2 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        {[
          {
            id: "institutions",
            label: `Institutions (${institutions.length})`,
            icon: Building2,
          },
          { id: "ngos", label: `NGOs & Compost (${ngos.length})`, icon: HeartHandshake },
          { id: "trends", label: "Daily Impact Entry", icon: TrendingUp },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                subTab === t.id
                  ? "bg-forest-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-emerald-50 dark:text-slate-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Institutions Tab */}
      {subTab === "institutions" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleInstSubmit} className="card-surface space-y-3 p-5 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-forest-950 dark:text-white">
              Add New Institution / Kitchen
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Institution / Kitchen Name
              </label>
              <input
                required
                placeholder="e.g., Navodaya Hostel Mess"
                value={instForm.name}
                onChange={(e) => setInstForm({ ...instForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Institution Type
                </label>
                <select
                  value={instForm.type}
                  onChange={(e) => setInstForm({ ...instForm, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option>College Canteen</option>
                  <option>Hostel Mess</option>
                  <option>Food Processing Unit</option>
                  <option>Institutional Caterer</option>
                  <option>Hotel / Banquet</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Daily Capacity (Meals)
                </label>
                <input
                  type="number"
                  min="50"
                  placeholder="e.g., 600"
                  value={instForm.daily_capacity_meals}
                  onChange={(e) =>
                    setInstForm({ ...instForm, daily_capacity_meals: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Location / Address
              </label>
              <input
                required
                placeholder="e.g., Sector V, Salt Lake, Kolkata"
                value={instForm.location}
                onChange={(e) => setInstForm({ ...instForm, location: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  placeholder="e.g., 22.578"
                  value={instForm.lat}
                  onChange={(e) => setInstForm({ ...instForm, lat: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  placeholder="e.g., 88.429"
                  value={instForm.lng}
                  onChange={(e) => setInstForm({ ...instForm, lng: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Contact Person &amp; Role
              </label>
              <input
                required
                placeholder="e.g., A. Verma (Mess Manager)"
                value={instForm.contact}
                onChange={(e) => setInstForm({ ...instForm, contact: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !isAdmin}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4 text-emerald-300" />
              Add Institution
            </button>
          </form>

          <div className="card-surface p-4 sm:p-5 lg:col-span-7">
            <h2 className="mb-3 font-display text-sm font-bold text-forest-950 sm:text-base dark:text-white">
              Registered Institutions
            </h2>
            <div className="space-y-2.5 md:hidden">
              {institutions.map((i) => (
                <div
                  key={i.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{i.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {i.id} · {i.location}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                        {i.type}
                      </span>
                      <span className="font-semibold">{i.daily_capacity_meals} meals/day</span>
                    </div>
                  </div>
                  <button
                    disabled={!isAdmin}
                    onClick={() => onDeleteInstitution(i.id)}
                    className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    title="Remove institution"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2 pr-2">Name / ID</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Meals/day</th>
                  <th className="py-2 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {institutions.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5 pr-2">
                      <p className="font-semibold text-slate-900 dark:text-white">{i.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {i.id} · {i.location}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">{i.type}</td>
                    <td className="py-2.5 px-2 font-medium">{i.daily_capacity_meals}</td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        disabled={!isAdmin}
                        onClick={() => onDeleteInstitution(i.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        title="Remove institution"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* NGOs Tab */}
      {subTab === "ngos" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleNgoSubmit} className="card-surface space-y-3 p-5 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-forest-950 dark:text-white">
              Register New NGO / Compost Partner
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Partner NGO Name
              </label>
              <input
                required
                placeholder="e.g., Asha Bhojan Kendra"
                value={ngoForm.name}
                onChange={(e) => setNgoForm({ ...ngoForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Partner Type
                </label>
                <select
                  value={ngoForm.type}
                  onChange={(e) => setNgoForm({ ...ngoForm, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option>Food Redistribution NGO</option>
                  <option>Volunteer Redistribution Network</option>
                  <option>Community Kitchen Partner</option>
                  <option>SWM 2026 Organic Processing Partner</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Capacity (kg)
                </label>
                <input
                  type="number"
                  min="5"
                  placeholder="e.g., 50"
                  value={ngoForm.capacity_kg}
                  onChange={(e) => setNgoForm({ ...ngoForm, capacity_kg: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Location / Address
              </label>
              <input
                required
                placeholder="e.g., Salt Lake, Kolkata"
                value={ngoForm.location}
                onChange={(e) => setNgoForm({ ...ngoForm, location: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Accepted Food Types (comma separated)
              </label>
              <input
                required
                placeholder="Cooked Meals, Dry Rations"
                value={ngoForm.accepted_types}
                onChange={(e) => setNgoForm({ ...ngoForm, accepted_types: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Contact Phone
                </label>
                <input
                  required
                  placeholder="+91 00000 00000"
                  value={ngoForm.phone}
                  onChange={(e) => setNgoForm({ ...ngoForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Operating Hours
                </label>
                <input
                  placeholder="08:00 - 21:00"
                  value={ngoForm.operating_hours}
                  onChange={(e) => setNgoForm({ ...ngoForm, operating_hours: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy || !isAdmin}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4 text-emerald-300" />
              Register Partner
            </button>
          </form>

          <div className="card-surface p-4 sm:p-5 lg:col-span-7">
            <h2 className="mb-3 font-display text-sm font-bold text-forest-950 sm:text-base dark:text-white">
              Verified Partners Directory
            </h2>
            <div className="space-y-2.5 md:hidden">
              {ngos.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {n.id} · {n.location}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-emerald-700">{n.capacity_kg} kg cap</span>
                      <span>· {n.operating_hours}</span>
                    </div>
                  </div>
                  <button
                    disabled={!isAdmin}
                    onClick={() => onDeleteNGO(n.id)}
                    className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    title="Remove partner"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2 pr-2">Partner</th>
                  <th className="py-2 px-2">Capacity</th>
                  <th className="py-2 px-2">Hours</th>
                  <th className="py-2 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ngos.map((n) => (
                  <tr key={n.id}>
                    <td className="py-2.5 pr-2">
                      <p className="font-semibold text-slate-900 dark:text-white">{n.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {n.id} · {n.location}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 font-medium">{n.capacity_kg} kg</td>
                    <td className="py-2.5 px-2 text-xs text-slate-600">{n.operating_hours}</td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        disabled={!isAdmin}
                        onClick={() => onDeleteNGO(n.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        title="Remove partner"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* Daily Trend Entry Tab */}
      {subTab === "trends" && (
        <form onSubmit={handleTrendSubmit} className="card-surface max-w-xl space-y-3 p-5">
          <h2 className="font-display text-base font-bold text-forest-950 dark:text-white">
            Add / Update Daily Sustainability Metrics
          </h2>
          <p className="text-xs text-slate-500">
            Updates the 14-day waste prevention, redistribution, and residual waste chart on
            the Admin Dashboard.
          </p>
          <input
            required
            placeholder="Date label (e.g., Dec 19)"
            value={trendForm.date}
            onChange={(e) => setTrendForm({ ...trendForm, date: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Prevented (kg)
              </label>
              <input
                type="number"
                step="0.5"
                value={trendForm.prevented_kg}
                onChange={(e) => setTrendForm({ ...trendForm, prevented_kg: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Redistributed (kg)
              </label>
              <input
                type="number"
                step="0.5"
                value={trendForm.redistributed_kg}
                onChange={(e) =>
                  setTrendForm({ ...trendForm, redistributed_kg: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Wasted (kg)
              </label>
              <input
                type="number"
                step="0.5"
                value={trendForm.wasted_kg}
                onChange={(e) => setTrendForm({ ...trendForm, wasted_kg: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy || !isAdmin}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
          >
            <PlusCircle className="h-4 w-4 text-emerald-300" />
            Save Daily Metric
          </button>
        </form>
      )}
    </div>
  );
}
