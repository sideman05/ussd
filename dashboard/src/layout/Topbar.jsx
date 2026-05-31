import { LogOut, Menu, RadioTower, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api, { API_BASE_URL } from "../api.js";
import { clearAuthSession, getAuthUser } from "../auth.js";

const titles = {
  "/": "Dashboard Overview",
  "/cargo": "Cargo Management",
  "/drivers": "Drivers",
  "/offers": "Offers",
  "/tracking": "Delivery Tracking",
};

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [online, setOnline] = useState(null);
  const user = getAuthUser();

  useEffect(() => {
    let active = true;

    api
      .get("/health")
      .then(() => {
        if (active) setOnline(true);
      })
      .catch(() => {
        if (active) setOnline(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const title = useMemo(() => titles[location.pathname] || "ShehenaNet", [location.pathname]);

  function logout() {
    clearAuthSession();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-xl">
      <div className="flex min-h-20 items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Operator console</p>
            <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">{title}</h1>
          </div>
        </div>

        <div className="hidden min-w-0 flex-1 justify-center px-6 md:flex">
          <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
            <Search size={18} />
            <span>Search cargo codes, drivers or areas</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium text-slate-500">{user?.role || "Operator"}</p>
            <p className="max-w-44 truncate text-xs font-semibold text-slate-700">{user?.name || API_BASE_URL}</p>
          </div>
          <div
            className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold shadow-sm ${
              online === true
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : online === false
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            <RadioTower size={17} />
            <span>{online === true ? "Live" : online === false ? "Offline" : "Checking"}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="grid h-10 w-10 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-100 hover:text-slate-950"
            aria-label="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
