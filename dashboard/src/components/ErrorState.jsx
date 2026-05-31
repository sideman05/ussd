import { AlertTriangle } from "lucide-react";

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-soft">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-rose-600 shadow-sm">
            <AlertTriangle size={22} />
          </div>
          <div>
            <p className="font-bold">Unable to reach the logistics API</p>
            <p className="mt-1 text-sm leading-6 text-rose-800">
              {message || "Backend is not reachable. Make sure the backend is running on port 5000."}
            </p>
          </div>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
          >
            Retry
          </button>
        ) : null}
      </div>
    </div>
  );
}
