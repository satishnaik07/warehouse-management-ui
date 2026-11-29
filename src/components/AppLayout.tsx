import { BarChart3, Battery, LayoutGrid, LogOut, Users, Warehouse, type LucideIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABEL } from "../lib/format";
import type { Role } from "../types";

interface NavItem { to: string; label: string; short: string; icon: LucideIcon; roles: Role[] }

const NAV: NavItem[] = [
  { to: "/", label: "Warehouse map", short: "Map", icon: LayoutGrid, roles: ["admin", "auditor", "technician"] },
  { to: "/shuttle", label: "Shuttle", short: "Shuttle", icon: Battery, roles: ["admin", "auditor", "technician"] },
  { to: "/dashboard", label: "Dashboard", short: "Dashboard", icon: BarChart3, roles: ["admin", "auditor"] },
  { to: "/users", label: "Users", short: "Users", icon: Users, roles: ["admin"] },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const items = NAV.filter((item) => item.roles.includes(user.role));

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
      isActive ? "bg-white/15 text-white" : "text-steel-200 hover:bg-white/10"
    }`;

  return (
    <div className="min-h-screen pb-16 md:pb-0">
      <header className="bg-steel-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2 whitespace-nowrap font-semibold">
            <Warehouse className="size-5 text-hazard" aria-hidden />
            <span>Warehouse Control</span>
          </div>
          <nav aria-label="Main" className="hidden gap-1 md:flex">
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === "/"} className={linkClass}>
                <Icon className="size-4" aria-hidden /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-right leading-tight">
              <span className="block font-medium" data-testid="current-user">{user.username}</span>
              <span className="block text-xs text-steel-200">{ROLE_LABEL[user.role]}</span>
            </span>
            <button onClick={logout} className="flex items-center gap-1 rounded-md px-2 py-2 text-steel-200 hover:bg-white/10" aria-label="Sign out">
              <LogOut className="size-4" aria-hidden /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        <Outlet />
      </main>

      {/* Phones get the navigation as a bar at the bottom, within thumb reach. */}
      <nav aria-label="Main (mobile)" className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/10 bg-steel-900 md:hidden">
        {items.map(({ to, label, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={label}
            end={to === "/"}
            className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isActive ? "text-hazard" : "text-steel-200"}`}
          >
            <Icon className="size-5" aria-hidden /> {short}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
