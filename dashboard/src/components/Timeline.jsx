import { Activity } from "lucide-react";
import { formatDate } from "../utils/formatters.js";

export default function Timeline({ events = [] }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-slate-950">Delivery Timeline</h2>
        <p className="text-sm text-slate-500">Operational events from creation to OTP delivery confirmation.</p>
      </div>
      <div className="space-y-5">
        {events.map((event, index) => (
          <div key={`${event.label}-${index}`} className="relative flex gap-4">
            {index !== events.length - 1 ? <div className="absolute left-5 top-11 h-full w-px bg-slate-200" /> : null}
            <div className="z-10 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <Activity size={18} />
            </div>
            <div className="min-w-0 flex-1 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold text-slate-900">{event.label}</p>
                <p className="text-xs font-semibold text-slate-500">{formatDate(event.time)}</p>
              </div>
              {event.note ? <p className="mt-1 text-sm leading-6 text-slate-600">{event.note}</p> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
