import { cn } from "../../lib/cn";

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-7 border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cn(
            "relative pb-2.5 text-sm font-semibold transition-colors",
            value === t.value ? "text-white" : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          {t.label}
          {value === t.value ? (
            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand" />
          ) : null}
        </button>
      ))}
    </div>
  );
}
