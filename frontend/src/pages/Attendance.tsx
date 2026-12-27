import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Download, PencilLine, RotateCcw } from "lucide-react";
import { api } from "../lib/api";
import { dateLabel, istDateTime, istTime } from "../lib/ist";
import { formatHours, formatMinutes } from "../lib/format";
import type { AttendanceRecord } from "../lib/types";
import { useToast } from "../components/ui/Toast";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input, Label, Select } from "../components/ui/Input";
import { Chip, StatusBadge } from "../components/ui/Badge";
import { Drawer } from "../components/ui/Drawer";
import { Skeleton } from "../components/ui/Skeleton";
import { Pagination } from "../components/ui/Pagination";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { RegularizeDialog } from "../components/RegularizeDialog";
import { ALL_STATUSES, STATUS_META } from "../lib/status";

const PAGE_SIZE = 12;

function formatChange(field: string, value: unknown): string {
  if (value == null) return "null";
  if (field === "punch_in" || field === "punch_out") {
    return typeof value === "number" ? istDateTime(value) : String(value);
  }
  if (field === "work_hours") {
    return typeof value === "number" ? formatHours(value) : String(value);
  }
  if (field === "late_minutes" || field === "overtime_minutes") {
    return typeof value === "number" ? `${value} min` : String(value);
  }
  if (field === "half_day") return value ? "yes" : "no";
  return String(value);
}

export default function Attendance() {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const [emp, setEmp] = useState(searchParams.get("emp") ?? "");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<AttendanceRecord | null>(null);
  const [regOpen, setRegOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const employeesQ = useQuery({
    queryKey: ["employees", "all"],
    queryFn: () => api.listEmployees({ page: 1, page_size: 100 }),
  });
  const employees = employeesQ.data?.items ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.emp_code, e])), [employees]);

  const filters = {
    emp_code: emp || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    status: status || undefined,
  };

  const q = useQuery({
    queryKey: ["attendance", "list", filters, page],
    queryFn: () => api.listAttendance({ ...filters, page, page_size: PAGE_SIZE }),
  });

  function resetFilters() {
    setEmp("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const res = await api.listAttendance({ ...filters, page: 1, page_size: 100 });
      const header = ["emp_code", "date", "status", "punch_in_ist", "punch_out_ist", "work_hours", "late_minutes", "overtime_minutes", "half_day"];
      const rows = res.items.map((r) => [
        r.emp_code,
        r.date,
        r.status,
        r.punch_in ? istDateTime(r.punch_in) : "",
        r.punch_out ? istDateTime(r.punch_out) : "",
        r.work_hours ?? "",
        r.late_minutes,
        r.overtime_minutes,
        r.half_day,
      ]);
      const csv = [header, ...rows]
        .map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendance-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({
        tone: "success",
        title: "CSV exported",
        description:
          res.total > res.items.length
            ? `First ${res.items.length} of ${res.total} records (API page limit is 100).`
            : `${res.items.length} records exported.`,
      });
    } catch (err) {
      toast({ tone: "error", title: "Export failed", description: (err as Error).message });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Attendance</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {q.data ? `${q.data.total} record${q.data.total === 1 ? "" : "s"} match your filters` : "Loading records…"}
          </p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={exporting}>
          <Download className="h-4 w-4" />
          {exporting ? "Exporting…" : "Export CSV"}
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-2 gap-3 border-b border-line-soft px-4 py-4 sm:grid-cols-4 xl:grid-cols-6">
          <div className="col-span-2">
            <Label htmlFor="att-emp">Employee</Label>
            <Select
              id="att-emp"
              value={emp}
              onChange={(e) => {
                setEmp(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All employees</option>
              {employees.map((e) => (
                <option key={e.emp_code} value={e.emp_code}>
                  {e.emp_code} — {e.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="att-status">Status</Label>
            <Select
              id="att-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="att-from">From</Label>
            <Input
              id="att-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div>
            <Label htmlFor="att-to">To</Label>
            <Input
              id="att-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-end">
            <Button variant="outline" className="w-full" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>

        {q.isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : q.isError ? (
          <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
        ) : (q.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            title="No attendance records"
            description="Nothing matches the current filters. Try widening the dates or resetting."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-zinc-500">
                  <tr className="border-b border-line-soft">
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Employee</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">In</th>
                    <th className="px-4 py-3 font-medium">Out</th>
                    <th className="px-4 py-3 font-medium text-right">Hours</th>
                    <th className="px-4 py-3 font-medium text-right">Late</th>
                    <th className="px-4 py-3 font-medium text-right">OT</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {q.data!.items.map((r) => (
                    <tr
                      key={`${r.emp_code}-${r.date}`}
                      onClick={() => setSelected(r)}
                      className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                    >
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-zinc-300">
                        {dateLabel(r.date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-100">
                          {empMap.get(r.emp_code)?.name ?? r.emp_code}
                        </p>
                        <p className="text-[11px] text-zinc-500">{r.emp_code}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-zinc-300">
                        {istTime(r.punch_in)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-zinc-300">
                        {istTime(r.punch_out)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-zinc-300">
                        {formatHours(r.work_hours)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums">
                        <span className={r.late_minutes > 0 ? "text-brand" : "text-zinc-500"}>
                          {r.late_minutes > 0 ? formatMinutes(r.late_minutes) : "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-zinc-400">
                        {r.overtime_minutes > 0 ? formatMinutes(r.overtime_minutes) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {r.half_day ? <Chip className="border-amber-500/30 text-amber-300">Half day</Chip> : null}
                          {r.history.length > 0 ? (
                            <Chip>
                              <PencilLine className="h-3 w-3" />
                              {r.history.length}
                            </Chip>
                          ) : null}
                          <ChevronRight className="h-4 w-4 text-zinc-600" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-3">
              <Pagination
                page={page}
                pageSize={q.data!.page_size}
                total={q.data!.total}
                onPage={setPage}
              />
            </div>
          </>
        )}
      </Card>

      <Drawer
        open={selected != null}
        onClose={() => setSelected(null)}
        title={selected ? `Attendance · ${dateLabel(selected.date)}` : ""}
        subtitle={
          selected
            ? `${selected.emp_code} — ${empMap.get(selected.emp_code)?.name ?? "Employee"}`
            : undefined
        }
        footer={
          selected ? (
            <>
              <Button variant="ghost" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button onClick={() => setRegOpen(true)}>
                <PencilLine className="h-4 w-4" />
                Regularize
              </Button>
            </>
          ) : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusBadge status={selected.status} />
              {selected.half_day ? (
                <Chip className="border-amber-500/30 text-amber-300">Half day</Chip>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-2.5">
              {[
                ["Punch in (IST)", istDateTime(selected.punch_in)],
                ["Punch out (IST)", istDateTime(selected.punch_out)],
                ["Work hours", formatHours(selected.work_hours)],
                ["Late", selected.late_minutes > 0 ? formatMinutes(selected.late_minutes) : "—"],
                ["Overtime", selected.overtime_minutes > 0 ? formatMinutes(selected.overtime_minutes) : "—"],
                ["Audit entries", String(selected.history.length)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-elevated/50 p-3">
                  <dt className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{k}</dt>
                  <dd className="mt-1 text-sm font-semibold text-zinc-100">{v}</dd>
                </div>
              ))}
            </dl>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Correction history
              </h4>
              {selected.history.length === 0 ? (
                <p className="mt-2 rounded-xl border border-line bg-elevated/40 px-3 py-2.5 text-xs text-zinc-500">
                  No manual corrections — this record was created by a punch.
                </p>
              ) : (
                <ol className="mt-2 space-y-3">
                  {selected.history.map((h, i) => (
                    <li key={i} className="rounded-xl border border-line bg-elevated/50 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-zinc-200">{istDateTime(h.at)}</p>
                        <Chip>{h.by}</Chip>
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">“{h.reason}”</p>
                      <ul className="mt-2 space-y-1">
                        {Object.entries(h.changes).map(([field, ch]) => (
                          <li key={field} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-mono text-zinc-300">{field}</span>
                            <span className="text-rose-300/80">{formatChange(field, ch.from)}</span>
                            <span className="text-zinc-600">→</span>
                            <span className="text-emerald-300/90">{formatChange(field, ch.to)}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>
      <RegularizeDialog
        record={selected}
        open={regOpen}
        onClose={() => setRegOpen(false)}
        onDone={(updated) => {
          setSelected(updated);
          q.refetch();
        }}
      />
    </div>
  );
}
