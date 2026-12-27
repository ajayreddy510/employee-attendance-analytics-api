import { useMemo, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api } from "../lib/api";
import { dateLabel, istTime, monthLabel } from "../lib/ist";
import { formatHours, formatMinutes } from "../lib/format";
import { useLatestMonth } from "../lib/useLatestMonth";
import { Card, CardHeader } from "../components/ui/Card";
import { Chip, StatusBadge } from "../components/ui/Badge";
import { Avatar } from "../components/ui/Avatar";
import { Skeleton } from "../components/ui/Skeleton";
import { MonthPicker } from "../components/ui/MonthPicker";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { AttendanceRing } from "../components/charts/AttendanceRing";

function Tile({ label, value, accent }: { label: string; value: ReactNode; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-elevated/50 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={accent ? "mt-1 text-lg font-bold text-brand" : "mt-1 text-lg font-bold text-white"}>
        {value}
      </p>
    </div>
  );
}

export default function EmployeeDetail() {
  const { empCode = "" } = useParams();
  const { month, setMonth } = useLatestMonth();

  const employeesQ = useQuery({
    queryKey: ["employees", "all"],
    queryFn: () => api.listEmployees({ page: 1, page_size: 100 }),
  });
  const employee = useMemo(
    () => employeesQ.data?.items.find((e) => e.emp_code === empCode),
    [employeesQ.data, empCode],
  );

  const monthlyQ = useQuery({
    queryKey: ["analytics", "monthly", empCode, month],
    queryFn: () => api.employeeMonthly(empCode, month),
    enabled: Boolean(empCode),
  });

  const recordsQ = useQuery({
    queryKey: ["attendance", "emp", empCode],
    queryFn: () => api.listAttendance({ emp_code: empCode, page: 1, page_size: 8 }),
    enabled: Boolean(empCode),
  });

  const me = monthlyQ.data;

  return (
    <div className="space-y-5">
      <Link
        to="/employees"
        className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to employees
      </Link>

      {employeesQ.isLoading ? (
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
        </Card>
      ) : !employee ? (
        <Card>
          <EmptyState
            title="Employee not found"
            description={`No employee with code "${empCode}" exists in the directory.`}
          />
        </Card>
      ) : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar name={employee.name} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-white">{employee.name}</h2>
                  <Chip className="font-mono">{employee.emp_code}</Chip>
                  <Chip>{employee.department}</Chip>
                </div>
                <p className="mt-1 text-sm text-zinc-500">
                  {employee.email} · Shift {employee.shift_start}–{employee.shift_end} IST · Joined{" "}
                  {dateLabel(employee.joined_on)}
                </p>
              </div>
              <MonthPicker value={month} onChange={setMonth} />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Monthly attendance"
                subtitle={`${monthLabel(month)} · MongoDB aggregation`}
              />
              {monthlyQ.isLoading ? (
                <div className="flex items-center gap-6 p-6">
                  <Skeleton className="h-36 w-36 rounded-full" />
                  <div className="flex-1 space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
              ) : monthlyQ.isError ? (
                <ErrorState
                  message={(monthlyQ.error as Error).message}
                  onRetry={() => monthlyQ.refetch()}
                />
              ) : me ? (
                <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-start">
                  <AttendanceRing pct={me.attendance_pct} />
                  <div className="grid w-full grid-cols-2 gap-2.5">
                    <Tile label="Working days" value={me.working_days} />
                    <Tile label="Present days" value={me.present_days} accent />
                    <Tile label="Leave days" value={me.leave_days} />
                    <Tile
                      label="Late arrivals"
                      value={`${me.late_count} · ${formatMinutes(me.total_late_minutes)}`}
                    />
                    <Tile label="Overtime" value={formatMinutes(me.total_overtime_minutes)} />
                    <Tile
                      label="Attendance"
                      value={me.attendance_pct == null ? "—" : `${me.attendance_pct.toFixed(1)}%`}
                    />
                  </div>
                </div>
              ) : null}
            </Card>

            <Card>
              <CardHeader
                title="Recent attendance"
                subtitle="Latest records for this employee"
                action={
                  <Link
                    to={`/attendance?emp=${employee.emp_code}`}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Open in Attendance
                  </Link>
                }
              />
              {recordsQ.isLoading ? (
                <div className="space-y-2 p-5">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : recordsQ.isError ? (
                <ErrorState
                  message={(recordsQ.error as Error).message}
                  onRetry={() => recordsQ.refetch()}
                />
              ) : (recordsQ.data?.items.length ?? 0) === 0 ? (
                <EmptyState
                  title="No records yet"
                  description="Attendance punches for this employee will appear here."
                />
              ) : (
                <ul className="divide-y divide-line-soft">
                  {recordsQ.data!.items.map((r) => (
                    <li key={r.date} className="flex items-center gap-3 px-5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-zinc-100">{dateLabel(r.date)}</p>
                        <p className="text-xs text-zinc-500">
                          {istTime(r.punch_in)} – {r.punch_out ? istTime(r.punch_out) : "…"} ·{" "}
                          {formatHours(r.work_hours)}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
