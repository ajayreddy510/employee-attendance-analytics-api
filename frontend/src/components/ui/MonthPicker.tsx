import { CalendarDays } from "lucide-react";
import { cn } from "../../lib/cn";

export function MonthPicker({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (m: string) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-elevated px-3 text-sm text-zinc-200 transition-colors focus-within:border-brand/70",
        className,
      )}
    >
      <CalendarDays className="h-4 w-4 text-zinc-500" />
      <input
        type="month"
        value={value}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
        aria-label="Select month"
        className="bg-transparent font-medium outline-none"
      />
    </label>
  );
}
