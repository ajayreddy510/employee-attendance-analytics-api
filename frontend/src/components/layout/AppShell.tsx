import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { istClock } from "../../lib/ist";
import { cn } from "../../lib/cn";
import { Avatar } from "../ui/Avatar";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/employees", label: "Employees", icon: Users, end: false },
  { to: "/attendance", label: "Attendance", icon: CalendarCheck2, end: false },
  { to: "/analytics", label: "Analytics", icon: BarChart3, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

function pageTitle(pathname: string): string {
  if (pathname.startsWith("/employees/")) return "Employee profile";
  if (pathname.startsWith("/employees")) return "Employees";
  if (pathname.startsWith("/attendance")) return "Attendance";
  if (pathname.startsWith("/analytics")) return "Analytics";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Dashboard";
}

export function useHealthQuery() {
  return useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const started = performance.now();
      const res = await api.health();
      return { ...res, latencyMs: Math.round(performance.now() - started) };
    },
    retry: false,
    refetchInterval: 120_000,
  });
}

function HealthDot() {
  const q = useHealthQuery();
  const tone = q.isError
    ? "bg-amber-400"
    : q.isSuccess
      ? "bg-emerald-400"
      : "animate-pulse bg-zinc-500";
  const label = q.isError ? "API offline / waking" : q.isSuccess ? "API online" : "Checking API…";
  return (
    <span className="inline-flex items-center gap-2 text-[11px] text-zinc-400" title={label}>
      <span className={cn("h-2 w-2 rounded-full", tone)} />
      {label}
    </span>
  );
}

function Clock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <span className="hidden text-xs tabular-nums text-zinc-400 sm:inline">
      {istClock(now)} <span className="text-zinc-600">IST</span>
    </span>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-black">
        <Activity className="h-5 w-5" strokeWidth={2.5} />
      </span>
      {!compact && (
        <div className="leading-tight">
          <p className="text-sm font-bold tracking-tight text-white">Pulse</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
            Attendance · Analytics
          </p>
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
      isActive ? "bg-brand/10 text-brand" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200",
    );

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex w-full max-w-[1500px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface/50 px-4 py-5 lg:flex">
          <Brand />
          <nav className="mt-8 flex flex-1 flex-col gap-1">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <item.icon className="h-4.5 w-4.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-3 border-t border-line-soft pt-4">
            <HealthDot />
            <div className="flex items-center gap-2.5 rounded-xl border border-line bg-elevated/60 p-2.5">
              <Avatar name={session?.name ?? "User"} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-100">{session?.name}</p>
                <p className="truncate text-[11px] text-zinc-500">{session?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  navigate("/login");
                }}
                className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Brand compact />
            </div>
            <h1 className="hidden text-sm font-semibold text-zinc-200 lg:block">
              {pageTitle(location.pathname)}
            </h1>
            <div className="ml-auto flex items-center gap-4">
              <Clock />
              <span className="hidden sm:block">
                <HealthDot />
              </span>
              <Avatar name={session?.name ?? "User"} size="sm" />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-medium",
                  isActive ? "text-brand" : "text-zinc-500",
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
