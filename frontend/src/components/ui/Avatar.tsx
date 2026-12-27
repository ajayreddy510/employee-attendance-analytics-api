import { cn } from "../../lib/cn";
import { avatarTone, initials } from "../../lib/format";

const SIZES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
} as const;

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold uppercase",
        SIZES[size],
        avatarTone(name),
        className,
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}
