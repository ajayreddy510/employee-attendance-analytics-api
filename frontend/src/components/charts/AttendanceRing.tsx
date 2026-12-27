/** Pure-SVG donut showing the monthly attendance percentage. */
export function AttendanceRing({
  pct,
  size = 148,
  stroke = 12,
  label = "Attendance",
}: {
  pct: number | null | undefined;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const value = Math.max(0, Math.min(100, pct ?? 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${pct == null ? "no data" : `${pct.toFixed(1)}%`}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#1e1e24"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#FFE01B"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-white">
          {pct == null ? "—" : `${pct.toFixed(1)}%`}
        </span>
        <span className="text-[10px] uppercase tracking-widest text-zinc-500">{label}</span>
      </div>
    </div>
  );
}
