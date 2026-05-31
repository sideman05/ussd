import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import api, { getErrorMessage, unwrapResponse } from "../api.js";
import CargoForm from "../components/CargoForm.jsx";
import CargoTable from "../components/CargoTable.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";

function cargoFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.cargo || [];
}

export default function Cargo() {
  const [cargo, setCargo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCargo() {
    setError("");
    try {
      const response = await api.get("/api/cargo");
      setCargo(cargoFromPayload(unwrapResponse(response)));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCargo();
  }, []);

  async function createCargo(payload) {
    setSubmitting(true);
    setFormError("");
    setSuccess("");
    try {
      await api.post("/api/cargo", payload);
      setSuccess("Cargo created. Matching engine has selected top drivers and sent SMS offers.");
      await loadCargo();
      return true;
    } catch (err) {
      setFormError(getErrorMessage(err));
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading cargo jobs..." />;
  if (error) return <ErrorState message={error} onRetry={loadCargo} />;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <CargoForm onSubmit={createCargo} submitting={submitting} />
          {success ? (
            <div className="flex gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 shadow-sm">
              <CheckCircle2 className="mt-0.5 shrink-0" size={20} />
              <p className="text-sm font-semibold leading-6">{success}</p>
            </div>
          ) : null}
          {formError ? <ErrorState message={formError} /> : null}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Matching workflow</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">From cargo request to top 3 SMS offers</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            When a cargo owner enters a job by USSD/SMS, the operator can review it here. Creating a job calls the backend matching engine, ranks available transporters and sends SMS offers to the best drivers.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              "Route and area match",
              "Capacity and vehicle fit",
              "Trust score ranking",
              "OTP delivery proof",
            ].map((item) => (
              <div key={item} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>

      <CargoTable cargo={cargo} />
    </div>
  );
}
