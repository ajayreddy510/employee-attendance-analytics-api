import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/cn";

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
}) {
  if (total === 0) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn =
    "flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-elevated text-zinc-300 transition-colors hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-zinc-500">
      <span>
        Showing <span className="text-zinc-300">{from}</span>–
        <span className="text-zinc-300">{to}</span> of{" "}
        <span className="text-zinc-300">{total}</span>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className={cn(btn)}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 font-medium text-zinc-300">
          {page} / {pages}
        </span>
        <button
          type="button"
          className={cn(btn)}
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
