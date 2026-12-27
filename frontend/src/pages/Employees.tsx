import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus, Search } from "lucide-react";
import { api } from "../lib/api";
import { dateLabel } from "../lib/ist";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input, Select } from "../components/ui/Input";
import { Chip } from "../components/ui/Badge";
import { Avatar } from "../components/ui/Avatar";
import { Skeleton } from "../components/ui/Skeleton";
import { Pagination } from "../components/ui/Pagination";
import { EmptyState, ErrorState } from "../components/ui/EmptyState";
import { AddEmployeeDialog } from "../components/AddEmployeeDialog";

const PAGE_SIZE = 8;

export default function Employees() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("");
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);

  const q = useQuery({
    queryKey: ["employees", "all"],
    queryFn: () => api.listEmployees({ page: 1, page_size: 100 }),
  });

  const all = q.data?.items ?? [];
  const departments = useMemo(
    () => Array.from(new Set(all.map((e) => e.department))).sort(),
    [all],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all.filter((e) => {
      if (dept && e.department !== dept) return false;
      if (!term) return true;
      return (
        e.name.toLowerCase().includes(term) ||
        e.emp_code.toLowerCase().includes(term) ||
        e.email.toLowerCase().includes(term)
      );
    });
  }, [all, dept, search]);

  const maxPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, maxPage);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Employees</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {q.data
              ? `${q.data.total} people across ${departments.length} department${departments.length === 1 ? "" : "s"}`
              : "Loading directory…"}
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add employee
        </Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line-soft px-4 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, code or email"
              className="pl-9"
              aria-label="Search employees"
            />
          </div>
          <Select
            value={dept}
            onChange={(e) => {
              setDept(e.target.value);
              setPage(1);
            }}
            className="w-44"
            aria-label="Filter by department"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </div>

        {q.isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : q.isError ? (
          <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No employees match"
            description="Try a different search term or department filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-zinc-500">
                  <tr className="border-b border-line-soft">
                    <th className="px-5 py-3 font-medium">Employee</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Shift (IST)</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {paged.map((e) => (
                    <tr
                      key={e.emp_code}
                      onClick={() => navigate(`/employees/${e.emp_code}`)}
                      className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={e.name} size="md" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-zinc-100">{e.name}</p>
                            <p className="truncate text-xs text-zinc-500">
                              {e.emp_code} · {e.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Chip>{e.department}</Chip>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-400">
                        {e.shift_start} – {e.shift_end}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-400">
                        {dateLabel(e.joined_on)}
                      </td>
                      <td className="px-4 py-3 text-right text-zinc-600">
                        <ChevronRight className="ml-auto h-4 w-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-3">
              <Pagination
                page={safePage}
                pageSize={PAGE_SIZE}
                total={filtered.length}
                onPage={setPage}
              />
            </div>
          </>
        )}
      </Card>

      <AddEmployeeDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        departments={departments}
      />
    </div>
  );
}
