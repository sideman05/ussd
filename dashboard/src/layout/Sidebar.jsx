import { Activity, MapPin, MessageSquare, Package, Truck, Users, X } from "lucide-react";
import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "Overview", icon: Activity },
  { to: "/cargo", label: "Cargo", icon: Package },
  { to: "/drivers", label: "Drivers", icon: Users },
  { to: "/offers", label: "Offers", icon: MessageSquare },
  { to: "/tracking", label: "Tracking", icon: MapPin },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col bg-slate-950 text-white shadow-2xl transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Truck size={24} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">ShehenaNet</p>
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-emerald-300">Command</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon size={20} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="m-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-sm font-semibold text-white">USSD/SMS logistics</p>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            Operators monitor cargo, drivers, offers and OTP delivery verification while users stay on any phone.
          </p>
        </div>
      </aside>

      {open ? <button className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={onClose} aria-label="Close navigation overlay" /> : null}
    </>
  );
}
