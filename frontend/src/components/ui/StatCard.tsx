import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Skeleton } from "./Skeleton";

export function StatCard({
  label,
  value,
  sub,
  icon,
  loading,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
  tone?: "default" | "brand";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 transition-colors sm:p-5",
        tone === "brand"
          ? "border-brand/25 bg-gradient-to-br from-brand/[0.12] to-transparent"
          : "border-line bg-surface/80",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{label}</p>
        {icon ? <span className="text-zinc-500">{icon}</span> : null}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-20" />
      ) : (
        <p className="mt-2 text-2xl font-bold tracking-tight text-white">{value}</p>
      )}
      {sub ? <p className="mt-1 text-xs text-zinc-500">{sub}</p> : null}
    </div>
  );
}
