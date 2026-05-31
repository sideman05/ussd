import { MapPin, PackageCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import api, { getErrorMessage, unwrapResponse } from "../api.js";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import Timeline from "../components/Timeline.jsx";
import { formatDate } from "../utils/formatters.js";

const lifecycle = ["PENDING", "OFFERED", "ASSIGNED", "PICKED_UP", "DELIVERED"];

function cargoFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.cargo || [];
}

function mockEventsForCargo(cargo) {
  const baseTime = cargo?.createdAt || "2026-05-30T10:00:00.000Z";
  const base = new Date(baseTime).getTime();
  const code = cargo?.code || "SN204";

  return [
    {
      label: "Cargo created",
      time: new Date(base).toISOString(),
      note: `Cargo ${code} entered for ${cargo?.pickupArea || "Kariakoo"} to ${cargo?.dropoffArea || "Sinza"}.`,
    },
    {
      label: "SMS offers sent to top drivers",
      time: new Date(base + 60_000).toISOString(),
      note: "Matching engine selected the top 3 available drivers by area, route, capacity, vehicle and trust score.",
    },
    {
      label: "Driver accepted",
      time: new Date(base + 180_000).toISOString(),
      note: `Driver replies YES ${code} through SMS and the job becomes assigned.`,
    },
    {
      label: "Cargo picked up",
      time: new Date(base + 900_000).toISOString(),
      note: `Driver sends PICKED ${code} after collecting the cargo.`,
    },
    {
      label: "Delivery confirmed by OTP",
      time: new Date(base + 3_600_000).toISOString(),
      note: `Driver sends DELIVER ${code} <OTP> and the backend verifies proof of delivery.`,
    },
    {
      label: "Payment/revenue recorded",
      time: new Date(base + 3_660_000).toISOString(),
      note: "Revenue increases and the driver trust score is updated after a completed delivery.",
    },
  ];
}

function eventsFromPayload(payload) {
  const events = Array.isArray(payload) ? payload : payload?.events || [];
  return events.map((event) => ({
    label: event.label || String(event.eventType || "Event").replaceAll("_", " "),
    time: event.time || event.createdAt,
    note: event.note,
  }));
}

export default function Tracking() {
  const [cargo, setCargo] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [events, setEvents] = useState([]);
  const [usingMock, setUsingMock] = useState(false);
  const [loadingCargo, setLoadingCargo] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [error, setError] = useState("");

  async function loadCargo() {
    setLoadingCargo(true);
    setError("");
    try {
      const response = await api.get("/api/cargo");
      const list = cargoFromPayload(unwrapResponse(response));
      setCargo(list);
      if (!selectedId && list.length > 0) setSelectedId(String(list[0].id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingCargo(false);
    }
  }

  useEffect(() => {
    loadCargo();
  }, []);

  const selectedCargo = useMemo(
    () => cargo.find((item) => String(item.id) === String(selectedId)),
    [cargo, selectedId]
  );

  useEffect(() => {
    if (!selectedCargo) return;

    let active = true;
    async function loadEvents() {
      setLoadingEvents(true);
      setUsingMock(false);
      try {
        const response = await api.get(`/api/cargo/${selectedCargo.code}/events`);
        if (active) setEvents(eventsFromPayload(unwrapResponse(response)));
      } catch (err) {
        if (err.response?.status === 404) {
          if (active) {
            setEvents(mockEventsForCargo(selectedCargo));
            setUsingMock(true);
          }
        } else if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) setLoadingEvents(false);
      }
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, [selectedCargo]);

  const currentStep = lifecycle.indexOf(selectedCargo?.status || "PENDING");

  if (loadingCargo) return <LoadingState label="Loading cargo tracking..." />;
  if (error && cargo.length === 0) return <ErrorState message={error} onRetry={loadCargo} />;

  return (
    <div className="space-y-6">
      {error && cargo.length > 0 ? <ErrorState message={error} onRetry={loadCargo} /> : null}

      <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
              <MapPin size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-950">Select Cargo</h2>
              <p className="text-sm text-slate-500">Track lifecycle events for one shipment.</p>
            </div>
          </div>

          <label className="mt-5 grid gap-2 text-sm font-semibold text-slate-700">
            Cargo code
            <select
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            >
              {cargo.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} · {item.pickupArea} to {item.dropoffArea}
                </option>
              ))}
            </select>
          </label>

          {selectedCargo ? (
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500">Current status</p>
                  <p className="text-xl font-bold text-slate-950">{selectedCargo.code}</p>
                </div>
                <StatusBadge status={selectedCargo.status} />
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {selectedCargo.pickupArea} to {selectedCargo.dropoffArea} · created {formatDate(selectedCargo.createdAt)}
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No cargo available for tracking.</div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <PackageCheck size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-950">Cargo Lifecycle</h2>
              <p className="text-sm text-slate-500">PENDING to ASSIGNED to PICKED_UP to DELIVERED.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-5">
            {lifecycle.map((step, index) => {
              const complete = currentStep >= index;
              return (
                <div key={step} className={`rounded-2xl border p-4 ${complete ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50"}`}>
                  <p className={`text-xs font-bold uppercase tracking-wide ${complete ? "text-emerald-700" : "text-slate-500"}`}>Step {index + 1}</p>
                  <p className="mt-2 text-sm font-bold text-slate-950">{step.replace("_", " ")}</p>
                </div>
              );
            })}
          </div>
          {usingMock ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
              Using mock delivery events because an events endpoint is not available yet.
            </div>
          ) : null}
        </div>
      </section>

      {loadingEvents ? <LoadingState label="Loading delivery events..." /> : <Timeline events={events} />}
    </div>
  );
}
