import { formatCurrency, formatDate, formatVehicle } from "../utils/formatters.js";
import StatusBadge from "./StatusBadge.jsx";

export default function CargoTable({ cargo = [], title = "Cargo List", compact = false }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
      <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-950">{title}</h2>
          <p className="text-sm text-slate-500">USSD/SMS cargo jobs moving through the network.</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{cargo.length} records</span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-bold">Code</th>
              <th className="px-5 py-3 font-bold">Route</th>
              <th className="px-5 py-3 font-bold">Weight</th>
              <th className="px-5 py-3 font-bold">Vehicle</th>
              <th className="px-5 py-3 font-bold">Price</th>
              {!compact ? <th className="px-5 py-3 font-bold">Customer Phone</th> : null}
              <th className="px-5 py-3 font-bold">Status</th>
              <th className="px-5 py-3 font-bold">Assigned Driver</th>
              <th className="px-5 py-3 font-bold">Created At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {cargo.length === 0 ? (
              <tr>
                <td className="px-5 py-8 text-center text-slate-500" colSpan={compact ? 8 : 9}>
                  No cargo jobs yet. Create one to trigger matching and SMS offers.
                </td>
              </tr>
            ) : (
              cargo.map((item) => (
                <tr key={item.id || item.code} className="hover:bg-slate-50/80">
                  <td className="px-5 py-4 font-bold text-slate-950">{item.code || "-"}</td>
                  <td className="px-5 py-4 text-slate-700">
                    <span className="font-semibold">{item.pickupArea || "-"}</span>
                    <span className="mx-2 text-slate-400">to</span>
                    <span className="font-semibold">{item.dropoffArea || "-"}</span>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{item.weightKg || 0} kg</td>
                  <td className="px-5 py-4 text-slate-600">{formatVehicle(item.requiredVehicle)}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatCurrency(item.price)}</td>
                  {!compact ? <td className="px-5 py-4 text-slate-600">{item.customerPhone || "-"}</td> : null}
                  <td className="px-5 py-4"><StatusBadge status={item.status} /></td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.assignedDriver?.name || (item.assignedDriverId ? `Driver #${item.assignedDriverId}` : "Unassigned")}
                  </td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(item.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
