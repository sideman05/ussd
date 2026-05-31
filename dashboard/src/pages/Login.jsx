import { ShieldCheck, Truck } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api, { getErrorMessage, unwrapResponse } from "../api.js";
import { isAuthenticated, setAuthSession } from "../auth.js";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "admin@shehenanet.test", password: "Password123!" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated()) return <Navigate to="/" replace />;

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/api/auth/login", form);
      const data = unwrapResponse(response);
      setAuthSession({ token: data.token, user: data.user });
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <section>
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Truck size={25} />
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight">ShehenaNet</p>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300">Command Center</p>
            </div>
          </div>

          <h1 className="mt-10 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Secure operator access for USSD/SMS logistics.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">
            Monitor cargo, drivers, SMS offers, OTP delivery confirmation and revenue from the production ShehenaNet API.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              "JWT protected REST APIs",
              "Africa's Talking webhooks",
              "OTP proof of delivery",
            ].map((item) => (
              <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-semibold text-slate-200">
                {item}
              </div>
            ))}
          </div>
        </section>

        <form onSubmit={handleSubmit} className="rounded-3xl border border-white/10 bg-white p-6 text-slate-950 shadow-2xl shadow-slate-950/30">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold">Admin Login</h2>
              <p className="text-sm text-slate-500">Use the seed admin or your production account.</p>
            </div>
          </div>

          {error ? (
            <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="mt-5 grid gap-4">
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Email
              <input
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
                required
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Password
              <input
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                type="password"
                name="password"
                value={form.password}
                onChange={updateField}
                required
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/10 hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Seed credentials are created after running `npm run seed` in `shehenanet-api`.
          </p>
        </form>
      </div>
    </main>
  );
}
