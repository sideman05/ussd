import { MessageSquare, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import api, { getErrorMessage, unwrapResponse } from "../api.js";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatDate } from "../utils/formatters.js";

const mockOffers = [
  {
    id: "off_1",
    cargoCode: "SN204",
    driverName: "Juma",
    driverPhone: "+255712345678",
    score: 94,
    status: "PENDING",
    sentAt: "2026-05-30T10:01:00.000Z",
    respondedAt: null,
  },
  {
    id: "off_2",
    cargoCode: "SN204",
    driverName: "Asha",
    driverPhone: "+255713456789",
    score: 88,
    status: "ACCEPTED",
    sentAt: "2026-05-30T10:01:00.000Z",
    respondedAt: "2026-05-30T10:03:00.000Z",
  },
  {
    id: "off_3",
    cargoCode: "SN204",
    driverName: "Mussa",
    driverPhone: "+255714567890",
    score: 81,
    status: "EXPIRED",
    sentAt: "2026-05-30T10:01:00.000Z",
    respondedAt: "2026-05-30T10:04:00.000Z",
  },
  {
    id: "off_4",
    cargoCode: "SN198",
    driverName: "Neema",
    driverPhone: "+255715678901",
    score: 76,
    status: "REJECTED",
    sentAt: "2026-05-30T09:20:00.000Z",
    respondedAt: "2026-05-30T09:22:00.000Z",
  },
];

function offersFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.offers || [];
}

export default function Offers() {
  const [offers, setOffers] = useState([]);
  const [usingMock, setUsingMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOffers() {
    setLoading(true);
    setError("");
    setUsingMock(false);
    try {
      const response = await api.get("/api/offers");
      setOffers(offersFromPayload(unwrapResponse(response)));
    } catch (err) {
      if (err.response?.status === 404) {
        setOffers(mockOffers);
        setUsingMock(true);
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOffers();
  }, []);

  if (loading) return <LoadingState label="Loading offer activity..." />;
  if (error) return <ErrorState message={error} onRetry={loadOffers} />;

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100">
              <MessageSquare size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-700">Offer logic</p>
              <h2 className="text-xl font-bold text-slate-950">Smart driver matching</h2>
            </div>
          </div>
          <p className="mt-5 text-sm leading-7 text-slate-600">
            ShehenaNet does not spam all drivers. It ranks available drivers by location, route, capacity, vehicle type and trust score, then sends SMS offers to the top 3 drivers.
          </p>
          {usingMock ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
              Using mock offer data because GET /offers is not available yet.
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-soft">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400 text-slate-950">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold">Why it wins demos</h2>
              <p className="text-sm text-slate-300">Top 3 offers create speed without noisy broadcast spam.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              "Nearest area wins",
              "Vehicle fit matters",
              "Trust score protects cargo",
            ].map((item) => (
              <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-semibold text-slate-200">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
        <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Offer Queue</h2>
            <p className="text-sm text-slate-500">SMS offers sent to ranked drivers.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{offers.length} offers</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-bold">Cargo Code</th>
                <th className="px-5 py-3 font-bold">Driver Name</th>
                <th className="px-5 py-3 font-bold">Driver Phone</th>
                <th className="px-5 py-3 font-bold">Score</th>
                <th className="px-5 py-3 font-bold">Offer Status</th>
                <th className="px-5 py-3 font-bold">Sent Time</th>
                <th className="px-5 py-3 font-bold">Responded Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {offers.map((offer) => (
                <tr key={offer.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-4 font-bold text-slate-950">{offer.cargoCode || offer.cargo?.code || "-"}</td>
                  <td className="px-5 py-4 text-slate-700">{offer.driverName || offer.driver?.name || "-"}</td>
                  <td className="px-5 py-4 text-slate-600">{offer.driverPhone || offer.driver?.phone || "-"}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{offer.score || 0}</td>
                  <td className="px-5 py-4"><StatusBadge status={offer.status} /></td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(offer.sentAt || offer.createdAt)}</td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(offer.respondedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
