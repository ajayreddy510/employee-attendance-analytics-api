import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarCheck2,
  Clock3,
  LogIn,
  LogOut,
  Timer,
  UserCheck,
  Users,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLatestMonth } from "../lib/useLatestMonth";
import { currentMonthIst, dateLabel, istTime, monthBounds, monthLabel } from "../lib/ist";
import { formatHours, formatMinutes, formatNumber } from "../lib/format";
import type { PresenceStatus } from "../lib/types";
import { useToast } from "../components/ui/Toast";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Label, Select } from "../components/ui/Input";
import { Chip, StatusBadge } from "../components/ui/Badge";
import { Avatar } from "../components/ui/Avatar";
import { Skeleton } from "../components/ui/Skeleton";
import { MonthPicker } from "../components/ui/MonthPicker";
import { StatCard } from "../components/ui/StatCard";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { TrendChart } from "../components/charts/TrendChart";
import { DeptBars } from "../components/charts/DeptBars";
import { cn } from "../lib/cn";

export default function Dashboard() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { month, setMonth } = useLatestMonth();

  const employeesQ = useQuery({
    queryKey: ["employees", "all"],
    queryFn: () => api.listEmployees({ page: 1, page_size: 100 }),
  });
  const summaryQ = useQuery({
    queryKey: ["analytics", "summary", month],
    queryFn: () => api.departmentSummary(month),
  });
  const boardQ = useQuery({
    queryKey: ["analytics", "leaderboard", month, 5],
    queryFn: () => api.lateLeaderboard(month, 5),
  });
  const recentQ = useQuery({
    queryKey: ["attendance", "recent"],
    queryFn: () => api.listAttendance({ page: 1, page_size: 6 }),
  });

  const employees = employeesQ.data?.items ?? [];
  const empMap = useMemo(
    () => new Map(employees.map((e) => [e.emp_code, e])),
    [employees],
  );
  const summary = summaryQ.data?.items ?? [];
  const departments = useMemo(() => summary.map((i) => i.department), [summary]);

  const [deptChosen, setDeptChosen] = useState("");
  const dept = deptChosen || departments[0] || "";
  const bounds = monthBounds(month);
  const trendQ = useQuery({
    queryKey: ["analytics", "trend", dept, month],
    queryFn: () => api.departmentTrend(dept, bounds.from, bounds.to),
    enabled: Boolean(dept),
  });

  const totals = useMemo(() => {
    const present = summary.reduce((a, i) => a + i.present_days, 0);
    const lateCount = summary.reduce((a, i) => a + i.late_count, 0);
    const lateMins = summary.reduce((a, i) => a + i.total_late_minutes, 0);
    const leave = summary.reduce((a, i) => a + i.leave_count, 0);
    const onDuty = summary.reduce((a, i) => a + i.on_duty_count, 0);
    const withHours = summary.filter((i) => i.avg_work_hours != null);
    const avgHours = withHours.length
      ? withHours.reduce((a, i) => a + (i.avg_work_hours as number), 0) / withHours.length
      : null;
    return { present, lateCount, lateMins, leave, onDuty, avgHours };
  }, [summary]);

  const kpiLoading = summaryQ.isLoading || employeesQ.isLoading;
  const firstName = (session?.name ?? "there").split(" ")[0];

  // ---- Quick punch ----
  const [empCode, setEmpCode] = useState("");
  const [punchStatus, setPunchStatus] = useState<PresenceStatus>("PRESENT");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["attendance"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };

  const punchInM = useMutation({
    mutationFn: () => api.punchIn({ emp_code: empCode, status: punchStatus }),
    onSuccess: (rec) => {
      toast({
        tone: "success",
        title: "Punched in",
        description: `${empMap.get(empCode)?.name ?? empCode} — ${dateLabel(rec.date)} at ${istTime(rec.punch_in)} (${rec.status})`,
      });
      invalidate();
    },
    onError: (err) => toast({ tone: "error", title: "Punch in failed", description: err.message }),
  });

  const punchOutM = useMutation({
    mutationFn: () => api.punchOut({ emp_code: empCode }),
    onSuccess: (rec) => {
      toast({
        tone: "success",
        title: "Punched out",
        description: `${empMap.get(empCode)?.name ?? empCode} — ${dateLabel(rec.date)}, ${formatHours(rec.work_hours)} worked`,
      });
      invalidate();
    },
    onError: (err) => toast({ tone: "error", title: "Punch out failed", description: err.message }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Hello, {firstName}</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {monthLabel(month)} at a glance
            {summary.length
              ? ` across ${summary.length} department${summary.length === 1 ? "" : "s"}`
              : ""}
            .
          </p>
        </div>
        <div className="flex items-center gap-2">
          {month !== currentMonthIst() ? <Chip>Latest data · {monthLabel(month)}</Chip> : null}
          <MonthPicker value={month} onChange={setMonth} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Workforce"
          value={employeesQ.data?.total ?? 0}
          sub={`${departments.length} department${departments.length === 1 ? "" : "s"}`}
          icon={<Users className="h-4 w-4" />}
          loading={kpiLoading}
          tone="brand"
        />
        <StatCard
          label="Present days"
          value={formatNumber(totals.present)}
          sub="this month"
          icon={<CalendarCheck2 className="h-4 w-4" />}
          loading={kpiLoading}
        />
        <StatCard
          label="Late arrivals"
          value={totals.lateCount}
          sub={`${formatMinutes(totals.lateMins)} total`}
          icon={<Timer className="h-4 w-4" />}
          loading={kpiLoading}
        />
        <StatCard
          label="Avg work hours"
          value={formatHours(totals.avgHours)}
          sub="per attended day"
          icon={<Clock3 className="h-4 w-4" />}
          loading={kpiLoading}
        />
        <StatCard
          label="Leaves"
          value={totals.leave}
          sub="approved days"
          icon={<UserCheck className="h-4 w-4" />}
          loading={kpiLoading}
        />
        <StatCard
          label="On duty"
          value={totals.onDuty}
          sub="field days"
          icon={<ArrowRight className="h-4 w-4" />}
          loading={kpiLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Attendance trend"
            subtitle="Daily attendance rate with 7-day moving average"
            action={
              <Select
                value={dept}
                onChange={(e) => setDeptChosen(e.target.value)}
                className="h-9 w-44 text-xs"
                disabled={departments.length === 0}
                aria-label="Department"
              >
                {departments.length === 0 ? <option value="">No departments</option> : null}
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            }
          />
          <div className="p-4">
            {trendQ.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : trendQ.isError ? (
              <ErrorState
                message={(trendQ.error as Error).message}
                onRetry={() => trendQ.refetch()}
              />
            ) : (
              <TrendChart items={trendQ.data?.items ?? []} />
            )}
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="Late leaderboard"
            subtitle={`Top late arrivals · ${monthLabel(month)}`}
            action={
              <Link to="/analytics" className="text-xs font-medium text-brand hover:underline">
                Details
              </Link>
            }
          />
          {boardQ.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : boardQ.isError ? (
            <ErrorState
              message={(boardQ.error as Error).message}
              onRetry={() => boardQ.refetch()}
            />
          ) : (boardQ.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="Nobody was late"
              description="No late arrivals were recorded for this month."
            />
          ) : (
            <ul className="divide-y divide-line-soft">
              {boardQ.data!.items.map((it) => (
                <li key={it.emp_code} className="flex items-center gap-3 px-5 py-3">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      it.rank === 1
                        ? "bg-brand text-black"
                        : it.rank <= 3
                          ? "bg-brand/20 text-brand"
                          : "bg-white/5 text-zinc-400",
                    )}
                  >
                    {it.rank}
                  </span>
                  <Avatar name={it.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-100">{it.name}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {it.department} · {it.late_count} late day{it.late_count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-brand">
                    {formatMinutes(it.total_late_minutes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Department snapshot"
            subtitle={`Present days · ${monthLabel(month)}`}
            action={
              <Link to="/analytics" className="text-xs font-medium text-brand hover:underline">
                Open analytics
              </Link>
            }
          />
          <div className="p-5">
            {summaryQ.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : summaryQ.isError ? (
              <ErrorState
                message={(summaryQ.error as Error).message}
                onRetry={() => summaryQ.refetch()}
              />
            ) : (
              <DeptBars items={summary} />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Quick punch"
            subtitle="Uses the server clock — writes to the live demo DB"
          />
          <div className="space-y-3 p-5">
            <div>
              <Label htmlFor="qp-emp">Employee</Label>
              <Select id="qp-emp" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
                <option value="">Select employee…</option>
                {employees.map((e) => (
                  <option key={e.emp_code} value={e.emp_code}>
                    {e.emp_code} — {e.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="qp-status">Punch-in status</Label>
              <Select
                id="qp-status"
                value={punchStatus}
                onChange={(e) => setPunchStatus(e.target.value as PresenceStatus)}
              >
                <option value="PRESENT">Present (office)</option>
                <option value="WFH">Work from home</option>
                <option value="ON_DUTY">On duty (field)</option>
              </Select>
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                className="flex-1"
                disabled={!empCode || punchInM.isPending}
                onClick={() => punchInM.mutate()}
              >
                <LogIn className="h-4 w-4" />
                {punchInM.isPending ? "Punching…" : "Punch in"}
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                disabled={!empCode || punchOutM.isPending}
                onClick={() => punchOutM.mutate()}
              >
                <LogOut className="h-4 w-4" />
                {punchOutM.isPending ? "Punching…" : "Punch out"}
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent records"
            subtitle="Latest attendance entries"
            action={
              <Link to="/attendance" className="text-xs font-medium text-brand hover:underline">
                View all
              </Link>
            }
          />
          {recentQ.isLoading ? (
            <div className="space-y-2 p-5">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : recentQ.isError ? (
            <ErrorState
              message={(recentQ.error as Error).message}
              onRetry={() => recentQ.refetch()}
            />
          ) : (recentQ.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No attendance yet"
              description="Punch in to see records appear here."
            />
          ) : (
            <ul className="divide-y divide-line-soft">
              {recentQ.data!.items.map((r) => (
                <li key={`${r.emp_code}-${r.date}`} className="flex items-center gap-3 px-5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {empMap.get(r.emp_code)?.name ?? r.emp_code}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {dateLabel(r.date)} · {istTime(r.punch_in)} –{" "}
                      {r.punch_out ? istTime(r.punch_out) : "…"}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
