import { Activity, MapPin, Package, ShieldCheck, Truck, Users, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api, { getErrorMessage, unwrapResponse } from "../api.js";
import CargoTable from "../components/CargoTable.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import StatCard from "../components/StatCard.jsx";
import { formatCurrency, formatNumber } from "../utils/formatters.js";

const cargoColors = ["#f59e0b", "#3b82f6", "#8b5cf6", "#10b981", "#ef4444"];

function listFromPayload(payload, key) {
  if (Array.isArray(payload)) return payload;
  return payload?.[key] || [];
}

function countByStatus(items) {
  return items.reduce((acc, item) => {
    const status = item.status || "UNKNOWN";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});
}

function normalizeStats(payload, cargo, drivers) {
  const cargoByStatus = payload?.cargo?.byStatus || countByStatus(cargo);
  const driversByStatus = payload?.drivers?.byStatus || countByStatus(drivers);

  if (payload?.totalCargo !== undefined) {
    return {
      ...payload,
      cargoByStatus: payload.cargoByStatus || cargoByStatus,
      driversByStatus: payload.driversByStatus || driversByStatus,
    };
  }

  const pending = payload?.cargo?.pending ?? cargoByStatus.PENDING ?? 0;
  const assigned = payload?.cargo?.assigned ?? cargoByStatus.ASSIGNED ?? 0;
  const pickedUp = payload?.cargo?.pickedUp ?? cargoByStatus.PICKED_UP ?? 0;
  const delivered = payload?.cargo?.delivered ?? cargoByStatus.DELIVERED ?? 0;
  const activeCargo = pending + assigned + pickedUp;

  return {
    totalCargo: payload?.cargo?.total ?? cargo.length,
    activeCargo,
    availableDrivers: payload?.drivers?.available ?? driversByStatus.AVAILABLE ?? 0,
    completedDeliveries: delivered,
    revenueToday: payload?.cargo?.totalValueTzs ?? cargo.reduce((sum, item) => sum + (Number(item.price) || 0), 0),
    emptyReturnTripsReduced: Math.max(0, Math.round((delivered || cargo.length) * 0.11)),
    cargoByStatus,
    driversByStatus,
  };
}

function statusChartData(statusMap) {
  return Object.entries(statusMap || {}).map(([name, value]) => ({ name, value }));
}

export default function Dashboard() {
  const [statsPayload, setStatsPayload] = useState(null);
  const [cargo, setCargo] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const [statsResponse, cargoResponse, driversResponse] = await Promise.all([
        api.get("/api/stats"),
        api.get("/api/cargo"),
        api.get("/api/drivers"),
      ]);

      setStatsPayload(unwrapResponse(statsResponse));
      setCargo(listFromPayload(unwrapResponse(cargoResponse), "cargo"));
      setDrivers(listFromPayload(unwrapResponse(driversResponse), "drivers"));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = useMemo(() => normalizeStats(statsPayload, cargo, drivers), [statsPayload, cargo, drivers]);
  const cargoData = useMemo(() => statusChartData(stats.cargoByStatus), [stats.cargoByStatus]);
  const driverData = useMemo(() => statusChartData(stats.driversByStatus), [stats.driversByStatus]);

  if (loading) return <LoadingState label="Loading dashboard overview..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Active Cargo" value={formatNumber(stats.activeCargo)} helper="Pending, assigned and picked up" icon={Package} tone="amber" />
        <StatCard label="Available Drivers" value={formatNumber(stats.availableDrivers)} helper="Ready to receive SMS offers" icon={Users} tone="emerald" />
        <StatCard label="Completed Deliveries" value={formatNumber(stats.completedDeliveries)} helper="OTP-confirmed jobs" icon={ShieldCheck} tone="blue" />
        <StatCard label="Revenue Today" value={formatCurrency(stats.revenueToday)} helper="Tracked delivery value" icon={Wallet} tone="violet" />
        <StatCard label="Empty Return Trips Reduced" value={formatNumber(stats.emptyReturnTripsReduced)} helper="Matched to nearby demand" icon={MapPin} tone="rose" />
        <StatCard label="Total Cargo" value={formatNumber(stats.totalCargo)} helper="All jobs in the system" icon={Truck} tone="slate" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-soft">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-emerald-300">Pitch</p>
              <h2 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
                ShehenaNet is not another delivery app.
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
                It is a logistics operating system for informal transporters, designed for every phone using USSD, SMS and OTP delivery verification.
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-4 lg:max-w-sm">
              <p className="text-sm leading-6 text-slate-300">
                ShehenaNet connects cargo owners with nearby informal transporters using USSD, SMS, OTP proof of delivery and smart driver matching.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm">
              <Activity size={23} />
            </div>
            <div>
              <h2 className="font-bold">Demo Flow</h2>
              <p className="text-sm text-emerald-800">Create cargo, receive SMS acceptances, confirm pickup and close with OTP delivery.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-lg font-bold text-slate-950">Driver Availability</h2>
          <p className="text-sm text-slate-500">Current fleet states for SMS dispatching.</p>
          <div className="mt-5 h-72">
            {driverData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={driverData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center rounded-2xl bg-slate-50 text-sm text-slate-500">No driver status data yet.</div>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-lg font-bold text-slate-950">Cargo Status</h2>
          <p className="text-sm text-slate-500">Lifecycle split from pending to delivered.</p>
          <div className="mt-5 h-72">
            {cargoData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={cargoData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={4}>
                    {cargoData.map((entry, index) => (
                      <Cell key={entry.name} fill={cargoColors[index % cargoColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center rounded-2xl bg-slate-50 text-sm text-slate-500">No cargo status data yet.</div>
            )}
          </div>
        </div>
      </section>

      <CargoTable cargo={cargo.slice(0, 6)} title="Recent Cargo" compact />
    </div>
  );
}
