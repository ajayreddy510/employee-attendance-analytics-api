import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useLatestMonth } from "../lib/useLatestMonth";
import { currentMonthIst, monthBounds, monthLabel } from "../lib/ist";
import { formatHours, formatMinutes, formatNumber } from "../lib/format";
import { Card, CardHeader } from "../components/ui/Card";
import { Select } from "../components/ui/Input";
import { Chip } from "../components/ui/Badge";
import { MonthPicker } from "../components/ui/MonthPicker";
import { Skeleton } from "../components/ui/Skeleton";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { TrendChart } from "../components/charts/TrendChart";
import { LeaderboardBars } from "../components/charts/LeaderboardBars";
import { DeptBars } from "../components/charts/DeptBars";
import { AttendanceRing } from "../components/charts/AttendanceRing";

export default function Analytics() {
  const { month, setMonth } = useLatestMonth();

  const summaryQ = useQuery({
    queryKey: ["analytics", "summary", month],
    queryFn: () => api.departmentSummary(month),
  });
  const boardQ = useQuery({
    queryKey: ["analytics", "leaderboard", month, 10],
    queryFn: () => api.lateLeaderboard(month, 10),
  });
  const employeesQ = useQuery({
    queryKey: ["employees", "all"],
    queryFn: () => api.listEmployees({ page: 1, page_size: 100 }),
  });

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

  const employees = employeesQ.data?.items ?? [];
  const [empChosen, setEmpChosen] = useState("");
  const empCode = empChosen || employees[0]?.emp_code || "";
  const monthlyQ = useQuery({
    queryKey: ["analytics", "monthly", empCode, month],
    queryFn: () => api.employeeMonthly(empCode, month),
    enabled: Boolean(empCode),
  });
  const me = monthlyQ.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Analytics</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Aggregations computed inside MongoDB · {monthLabel(month)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {month !== currentMonthIst() ? <Chip>Latest data · {monthLabel(month)}</Chip> : null}
          <MonthPicker value={month} onChange={setMonth} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Department attendance trend"
            subtitle="Daily attendance rate + 7-day moving average"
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

        <Card>
          <CardHeader
            title="Employee monthly"
            subtitle="Per-employee summary"
            action={
              <Select
                value={empCode}
                onChange={(e) => setEmpChosen(e.target.value)}
                className="h-9 w-36 text-xs"
                disabled={employees.length === 0}
                aria-label="Employee"
              >
                {employees.length === 0 ? <option value="">None</option> : null}
                {employees.map((e) => (
                  <option key={e.emp_code} value={e.emp_code}>
                    {e.emp_code}
                  </option>
                ))}
              </Select>
            }
          />
          <div className="p-5">
            {monthlyQ.isLoading ? (
              <div className="flex flex-col items-center gap-3">
                <Skeleton className="h-32 w-32 rounded-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : monthlyQ.isError ? (
              <ErrorState
                message={(monthlyQ.error as Error).message}
                onRetry={() => monthlyQ.refetch()}
              />
            ) : me ? (
              <div className="flex flex-col items-center gap-4">
                <AttendanceRing pct={me.attendance_pct} size={132} />
                <dl className="grid w-full grid-cols-2 gap-2">
                  {[
                    ["Working days", String(me.working_days)],
                    ["Present days", formatNumber(me.present_days)],
                    ["Leave days", String(me.leave_days)],
                    ["Late", `${me.late_count} · ${formatMinutes(me.total_late_minutes)}`],
                    ["Overtime", formatMinutes(me.total_overtime_minutes)],
                    ["Employee", employees.find((e) => e.emp_code === me.emp_code)?.name ?? me.emp_code],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-line bg-elevated/50 p-2.5">
                      <dt className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{k}</dt>
                      <dd className="mt-0.5 truncate text-sm font-semibold text-zinc-100">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <EmptyState title="No employees" description="Add an employee to see monthly stats." />
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Department summary"
            subtitle={`Cross-collection aggregation · ${monthLabel(month)}`}
          />
          {summaryQ.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : summaryQ.isError ? (
            <ErrorState
              message={(summaryQ.error as Error).message}
              onRetry={() => summaryQ.refetch()}
            />
          ) : summary.length === 0 ? (
            <EmptyState
              title="No departments yet"
              description="Add employees and record attendance to see the summary."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-zinc-500">
                  <tr className="border-b border-line-soft">
                    <th className="px-5 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 text-right font-medium">People</th>
                    <th className="px-4 py-3 text-right font-medium">Present days</th>
                    <th className="px-4 py-3 text-right font-medium">Avg hours</th>
                    <th className="px-4 py-3 text-right font-medium">Late</th>
                    <th className="px-4 py-3 text-right font-medium">Late mins</th>
                    <th className="px-4 py-3 text-right font-medium">Leaves</th>
                    <th className="px-4 py-3 text-right font-medium">On duty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {summary.map((s) => (
                    <tr key={s.department} className="transition-colors hover:bg-white/[0.02]">
                      <td className="px-5 py-3">
                        <Chip>{s.department}</Chip>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-zinc-200">{s.headcount}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-zinc-100">
                        {formatNumber(s.present_days)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                        {formatHours(s.avg_work_hours)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-zinc-200">{s.late_count}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-zinc-400">
                        {formatMinutes(s.total_late_minutes)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-zinc-400">{s.leave_count}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-zinc-400">{s.on_duty_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Present days by department" subtitle={monthLabel(month)} />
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
      </div>

      <Card>
        <CardHeader
          title="Late leaderboard"
          subtitle={`Top 10 by total late minutes · ${monthLabel(month)}`}
        />
        <div className="p-4">
          {boardQ.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : boardQ.isError ? (
            <ErrorState
              message={(boardQ.error as Error).message}
              onRetry={() => boardQ.refetch()}
            />
          ) : (
            <LeaderboardBars items={boardQ.data?.items ?? []} />
          )}
        </div>
      </Card>

    </div>
  );
}
