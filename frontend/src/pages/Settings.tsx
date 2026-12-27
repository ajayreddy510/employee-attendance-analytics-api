import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, ExternalLink, Github, LogOut, RefreshCw } from "lucide-react";
import { API_BASE } from "../lib/api";
import { useAuth } from "../lib/auth";
import { istDateTime } from "../lib/ist";
import { useHealthQuery } from "../components/layout/AppShell";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Chip } from "../components/ui/Badge";
import { Avatar } from "../components/ui/Avatar";
import { cn } from "../lib/cn";

const RULES: [string, string][] = [
  ["R1 · IST attendance day", "The attendance day is the IST calendar date; overnight shifts carry the shift's start date."],
  ["R2 · 10-minute grace", "Late minutes = minutes past shift start beyond a 10-minute grace period (never negative)."],
  ["R3 · Overtime", "Overtime accrues after shift end (or shift start for overnight shifts), in whole minutes."],
  ["R4 · Work hours", "Computed at punch-out from the punch times, rounded half-up."],
  ["R5 · Half day", "Worked less than 4.5 hours → half_day = true."],
  ["R6 · Present statuses", "PRESENT, WFH and ON_DUTY count as present days; ABSENT and LEAVE do not."],
  ["Derived fields", "work_hours, late_minutes, overtime_minutes and half_day are computed by the API — clients never send them."],
  ["Audit trail", "Only PATCH regularizations write history — each appends {at, by, reason, changes}."],
];

export default function Settings() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const health = useHealthQuery();
  const [checking, setChecking] = useState(false);

  async function checkHealth() {
    setChecking(true);
    await health.refetch();
    setChecking(false);
  }

  const origin = window.location.origin;
  const resolvedApi = API_BASE ? new URL(API_BASE, origin).toString().replace(/\/$/, "") : origin;
  const docsUrl = `${origin}/docs`;
  const openapiUrl = `${origin}/openapi.json`;
  const online = health.isSuccess;
  const latency = health.data?.latencyMs;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Settings</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Connection, demo profile and the rules this dashboard visualizes.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="API connection"
            subtitle="Same-origin in production · proxied in local dev"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={checkHealth}
                disabled={checking || health.isFetching}
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", (checking || health.isFetching) && "animate-spin")}
                />
                Re-check
              </Button>
            }
          />
          <div className="space-y-3 p-5">
            <div className="rounded-xl border border-line bg-elevated/50 p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Base URL
              </p>
              <p className="mt-1 break-all font-mono text-xs text-zinc-200">{resolvedApi}</p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line bg-elevated/50 p-3">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Health
                </p>
                <p className="mt-0.5 text-sm font-semibold text-zinc-100">
                  {health.isFetching
                    ? "Checking…"
                    : online
                      ? `Online${latency != null ? ` · ${latency} ms` : ""}`
                      : "Not responding"}
                </p>
              </div>
              <Chip
                className={
                  online
                    ? "border-emerald-500/30 text-emerald-300"
                    : "border-amber-500/30 text-amber-300"
                }
              >
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", online ? "bg-emerald-400" : "bg-amber-400")}
                />
                {online ? "healthy" : "waking?"}
              </Chip>
            </div>
            {!online && !health.isFetching ? (
              <p className="text-xs leading-relaxed text-zinc-500">
                The API is hosted on Render's free tier — it can take up to ~50 seconds to wake up
                after idling. Try “Re-check” in a moment.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={docsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-elevated/60 px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-elevated"
              >
                <BookOpen className="h-3.5 w-3.5" /> Swagger docs
                <ExternalLink className="h-3 w-3 text-zinc-500" />
              </a>
              <a
                href={openapiUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-elevated/60 px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-elevated"
              >
                <ExternalLink className="h-3.5 w-3.5" /> OpenAPI JSON
              </a>
              <a
                href="https://github.com/ajayreddy510/employee-attendance-analytics-api"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-elevated/60 px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-elevated"
              >
                <Github className="h-3.5 w-3.5" /> GitHub repo
              </a>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Demo profile"
            subtitle="Client-side session only — not real authentication"
          />
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <Avatar name={session?.name ?? "User"} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{session?.name}</p>
                <p className="truncate text-xs text-zinc-500">{session?.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-line bg-elevated/50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Signed in
                </p>
                <p className="mt-1 text-xs font-semibold text-zinc-100">
                  {istDateTime(session?.signedInAt)}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-elevated/50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Method
                </p>
                <p className="mt-1 text-xs font-semibold text-zinc-100">
                  {session?.method === "mobile" ? "Mobile number" : "Email"} (demo)
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                signOut();
                navigate("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader
          title="Business rules shown in this UI"
          subtitle="From openapi.yaml — the API is the source of truth for all derived fields"
        />
        <ul className="grid grid-cols-1 gap-x-6 gap-y-3 p-5 sm:grid-cols-2">
          {RULES.map(([title, desc]) => (
            <li key={title} className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-xs font-semibold text-zinc-100">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">{desc}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
