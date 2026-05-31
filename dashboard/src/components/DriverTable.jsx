import { formatVehicle } from "../utils/formatters.js";
import StatusBadge from "./StatusBadge.jsx";

export default function DriverTable({ drivers = [], onSetAvailable, onSetOffline, updatingDriverId }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
      <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-950">Driver Fleet</h2>
          <p className="text-sm text-slate-500">Informal transporters reachable by USSD and SMS.</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{drivers.length} drivers</span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-bold">Name</th>
              <th className="px-5 py-3 font-bold">Phone</th>
              <th className="px-5 py-3 font-bold">Vehicle</th>
              <th className="px-5 py-3 font-bold">Capacity</th>
              <th className="px-5 py-3 font-bold">Current Area</th>
              <th className="px-5 py-3 font-bold">Routes</th>
              <th className="px-5 py-3 font-bold">Status</th>
              <th className="px-5 py-3 font-bold">Trust Score</th>
              <th className="px-5 py-3 font-bold">Completed Jobs</th>
              <th className="px-5 py-3 font-bold">Plate Number</th>
              <th className="px-5 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {drivers.length === 0 ? (
              <tr>
                <td className="px-5 py-8 text-center text-slate-500" colSpan={11}>
                  No drivers registered yet.
                </td>
              </tr>
            ) : (
              drivers.map((driver) => {
                const updating = String(updatingDriverId) === String(driver.id);
                return (
                  <tr key={driver.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-4 font-bold text-slate-950">{driver.name || "-"}</td>
                    <td className="px-5 py-4 text-slate-600">{driver.phone || "-"}</td>
                    <td className="px-5 py-4 text-slate-600">{formatVehicle(driver.vehicleType)}</td>
                    <td className="px-5 py-4 text-slate-600">{driver.capacityKg || 0} kg</td>
                    <td className="px-5 py-4 text-slate-600">{driver.currentArea || "-"}</td>
                    <td className="max-w-64 px-5 py-4 text-slate-600">{driver.routes || "-"}</td>
                    <td className="px-5 py-4"><StatusBadge status={driver.status} /></td>
                    <td className="px-5 py-4">
                      <div className="flex min-w-28 items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-slate-100">
                          <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${Math.min(Number(driver.trustScore) || 0, 100)}%` }} />
                        </div>
                        <span className="font-semibold text-slate-700">{driver.trustScore || 0}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{driver.completedJobs || 0}</td>
                    <td className="px-5 py-4 text-slate-600">{driver.plateNumber || "-"}</td>
                    <td className="px-5 py-4">
                      <div className="flex min-w-52 gap-2">
                        <button
                          type="button"
                          disabled={updating || driver.status === "AVAILABLE"}
                          onClick={() => onSetAvailable?.(driver)}
                          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          Set Available
                        </button>
                        <button
                          type="button"
                          disabled={updating || driver.status === "OFFLINE"}
                          onClick={() => onSetOffline?.(driver)}
                          className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          Set Offline
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
