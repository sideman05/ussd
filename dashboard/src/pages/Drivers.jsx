import { Bike, CheckCircle2, Truck, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import api, { getErrorMessage, unwrapResponse } from "../api.js";
import DriverTable from "../components/DriverTable.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import StatCard from "../components/StatCard.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatNumber, formatVehicle, initials } from "../utils/formatters.js";

function driversFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.drivers || [];
}

function countStatus(drivers, status) {
  return drivers.filter((driver) => driver.status === status).length;
}

export default function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [updatingDriverId, setUpdatingDriverId] = useState(null);

  async function loadDrivers() {
    setError("");
    try {
      const response = await api.get("/api/drivers");
      setDrivers(driversFromPayload(unwrapResponse(response)));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDrivers();
  }, []);

  async function updateAvailability(driver, status) {
    setUpdatingDriverId(driver.id);
    setError("");
    setNotice("");
    try {
      const payload = status === "AVAILABLE" ? { status, currentArea: driver.currentArea || "Kariakoo" } : { status };
      await api.patch(`/api/drivers/${driver.id}/availability`, payload);
      setNotice(`${driver.name} is now ${status.toLowerCase().replace("_", " ")}.`);
      await loadDrivers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingDriverId(null);
    }
  }

  const topDrivers = useMemo(
    () => [...drivers].sort((a, b) => (b.trustScore || 0) - (a.trustScore || 0)).slice(0, 4),
    [drivers]
  );

  if (loading) return <LoadingState label="Loading drivers..." />;
  if (error && drivers.length === 0) return <ErrorState message={error} onRetry={loadDrivers} />;

  return (
    <div className="space-y-6">
      {error ? <ErrorState message={error} onRetry={loadDrivers} /> : null}
      {notice ? (
        <div className="flex gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 shadow-sm">
          <CheckCircle2 className="mt-0.5 shrink-0" size={20} />
          <p className="text-sm font-semibold leading-6">{notice}</p>
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Drivers" value={formatNumber(drivers.length)} helper="Registered transporters" icon={Users} tone="slate" />
        <StatCard label="Available" value={formatNumber(countStatus(drivers, "AVAILABLE"))} helper="Ready for offers" icon={CheckCircle2} tone="emerald" />
        <StatCard label="In Transit" value={formatNumber(countStatus(drivers, "IN_TRANSIT"))} helper="Currently delivering" icon={Truck} tone="violet" />
        <StatCard label="Offline" value={formatNumber(countStatus(drivers, "OFFLINE"))} helper="Unavailable by choice" icon={Bike} tone="amber" />
      </section>

      <section className="grid gap-4 lg:grid-cols-4">
        {topDrivers.map((driver) => (
          <article key={driver.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-950 text-sm font-bold text-white">
                  {initials(driver.name)}
                </div>
                <div>
                  <p className="font-bold text-slate-950">{driver.name}</p>
                  <p className="text-sm text-slate-500">{formatVehicle(driver.vehicleType)} · {driver.currentArea || "No area"}</p>
                </div>
              </div>
              <StatusBadge status={driver.status} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-slate-500">Trust</p>
                <p className="text-lg font-bold text-slate-950">{driver.trustScore || 0}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-slate-500">Jobs</p>
                <p className="text-lg font-bold text-slate-950">{driver.completedJobs || 0}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <DriverTable
        drivers={drivers}
        updatingDriverId={updatingDriverId}
        onSetAvailable={(driver) => updateAvailability(driver, "AVAILABLE")}
        onSetOffline={(driver) => updateAvailability(driver, "OFFLINE")}
      />
    </div>
  );
}
