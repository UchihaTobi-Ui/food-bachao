import { useState } from "react";
import { AlertTriangle, Minus, Package, Plus, PlusCircle } from "lucide-react";

export default function InventoryManager({
  inventory,
  institutions,
  onUpdateStock,
  onAddItem,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    institution_id: "TMSL-CANTEEN",
    item_name: "Cabbage & Cauliflower",
    category: "Perishable Produce",
    quantity_kg: 22,
    min_threshold_kg: 10,
    storage_type: "Cold Room (4°C)",
    expiry_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
  });

  const expiringSoon = inventory.filter((i) => i.days_until_expiry <= 2);
  const lowStock = inventory.filter((i) => i.quantity_kg <= i.min_threshold_kg);

  const handleAdd = async (e) => {
    e.preventDefault();
    await onAddItem({
      ...form,
      quantity_kg: Number(form.quantity_kg),
      min_threshold_kg: Number(form.min_threshold_kg),
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950">
            Smart Food Inventory & Expiry Monitor
          </h1>
          <p className="text-sm text-slate-600">
            Track raw ingredients, cold-chain storage, low-stock alerts, and near-expiry
            items before spoilage occurs
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
        >
          <PlusCircle className="h-4 w-4" />
          Add Ingredient Stock
        </button>
      </div>

      {/* Priority Alerts */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Near-Expiry Priority ({expiringSoon.length} items ≤ 2 days)
          </div>
          <p className="mt-1 text-xs text-amber-900">
            Recommended for immediate inclusion in tomorrow&apos;s meal preparation to avoid
            pre-cooking spoilage:
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {expiringSoon.map((i) => (
              <span
                key={i.id}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 shadow-sm"
              >
                {i.item_name} ({i.quantity_kg} kg · {i.days_until_expiry}d left)
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-rose-950">
            <Package className="h-4 w-4 text-rose-600" />
            Low-Stock Reorder Alerts ({lowStock.length} items)
          </div>
          <p className="mt-1 text-xs text-rose-900">
            Ingredients below institutional safety threshold (restock only per AI predicted
            demand):
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {lowStock.map((i) => (
              <span
                key={i.id}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-rose-950 shadow-sm"
              >
                {i.item_name}: {i.quantity_kg} / {i.min_threshold_kg} kg min
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="card-surface grid gap-3 p-5 sm:grid-cols-3">
          <select
            value={form.institution_id}
            onChange={(e) => setForm({ ...form, institution_id: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Ingredient name"
            value={form.item_name}
            onChange={(e) => setForm({ ...form, item_name: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="number"
            step="0.5"
            placeholder="Quantity (kg)"
            value={form.quantity_kg}
            onChange={(e) => setForm({ ...form, quantity_kg: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="number"
            step="0.5"
            placeholder="Min threshold (kg)"
            value={form.min_threshold_kg}
            onChange={(e) => setForm({ ...form, min_threshold_kg: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={form.expiry_date}
            onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Stock Item
            </button>
          </div>
        </form>
      )}

      {/* Mobile Card View */}
      <div className="space-y-3 md:hidden">
        {inventory.map((item) => (
          <div key={item.id} className="card-surface p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-slate-900">{item.item_name}</p>
                <p className="text-[11px] text-slate-500">
                  {item.category} · {item.institution_id}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  item.status === "Expiring Soon"
                    ? "bg-amber-100 text-amber-900"
                    : item.status === "Low Stock"
                    ? "bg-rose-100 text-rose-900"
                    : "bg-emerald-100 text-forest-900"
                }`}
              >
                {item.status}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-[11px]">
              <div>
                <p className="text-[10px] text-slate-400">Stock</p>
                <p className="font-bold text-slate-900">{item.quantity_kg} kg</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Storage</p>
                <p className="font-medium text-slate-700">{item.storage_type}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Expiry</p>
                <p className="font-medium text-slate-700">{item.days_until_expiry}d left</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-end gap-2">
              <button
                onClick={() => onUpdateStock(item.id, -5)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Minus className="h-3.5 w-3.5" /> 5 kg
              </button>
              <button
                onClick={() => onUpdateStock(item.id, 10)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-emerald-200"
              >
                <Plus className="h-3.5 w-3.5" /> 10 kg
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Inventory Table */}
      <div className="card-surface hidden overflow-x-auto p-5 md:block">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 pr-3">Ingredient</th>
              <th className="py-2.5 px-3">Unit</th>
              <th className="py-2.5 px-3">Storage</th>
              <th className="py-2.5 px-3">Stock</th>
              <th className="py-2.5 px-3">Expiry</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 pl-3 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inventory.map((item) => (
              <tr key={item.id} className="hover:bg-emerald-50/40">
                <td className="py-3 pr-3">
                  <p className="font-semibold text-slate-900">{item.item_name}</p>
                  <p className="text-[11px] text-slate-500">{item.category}</p>
                </td>
                <td className="py-3 px-3 text-xs text-slate-600">{item.institution_id}</td>
                <td className="py-3 px-3 text-xs text-slate-600">{item.storage_type}</td>
                <td className="py-3 px-3 font-bold text-slate-900">{item.quantity_kg} kg</td>
                <td className="py-3 px-3 text-xs text-slate-600">
                  {item.expiry_date} ({item.days_until_expiry}d)
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.status === "Expiring Soon"
                        ? "bg-amber-100 text-amber-900"
                        : item.status === "Low Stock"
                        ? "bg-rose-100 text-rose-900"
                        : "bg-emerald-100 text-forest-900"
                    }`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="py-3 pl-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => onUpdateStock(item.id, -5)}
                      title="Consume 5 kg"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3 w-3" /> 5kg
                    </button>
                    <button
                      onClick={() => onUpdateStock(item.id, 10)}
                      title="Restock 10 kg"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-xs font-semibold text-forest-900 hover:bg-emerald-200"
                    >
                      <Plus className="h-3 w-3" /> 10kg
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
