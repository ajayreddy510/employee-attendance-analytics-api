import type { DepartmentSummaryItem } from "../../lib/types";
import { EmptyState } from "../ui/EmptyState";

/** Present days per department as lightweight gradient bars. */
export function DeptBars({ items }: { items: DepartmentSummaryItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No departments yet"
        description="Add employees and start recording attendance to see the breakdown."
      />
    );
  }

  const max = Math.max(...items.map((i) => i.present_days), 0) || 1;

  return (
    <div className="space-y-4">
      {items.map((it) => (
        <div key={it.department}>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-zinc-200">{it.department}</span>
            <span className="text-zinc-500">
              {it.present_days} present days · {it.headcount} people
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand/60 to-brand transition-all duration-700"
              style={{ width: `${Math.max(2, (it.present_days / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
