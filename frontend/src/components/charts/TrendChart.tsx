import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { shortDateLabel } from "../../lib/ist";
import type { TrendItem } from "../../lib/types";
import { EmptyState } from "../ui/EmptyState";

/** Attendance rate (%) with a 7-day moving average, both from the API aggregation. */
export function TrendChart({ items }: { items: TrendItem[] }) {
  const data = items.map((d) => ({
    label: shortDateLabel(d.date),
    rate: d.attendance_rate == null ? null : Math.round(d.attendance_rate * 1000) / 10,
    avg7: d.moving_avg_7d == null ? null : Math.round(d.moving_avg_7d * 1000) / 10,
    present: d.present_count,
    headcount: d.headcount,
    late: d.late_count,
    working: d.is_working_day,
  }));

  if (!data.some((d) => d.rate != null || d.avg7 != null)) {
    return (
      <EmptyState
        title="No attendance in this range"
        description="Nothing was recorded for this department in the selected month. Try another month or department."
      />
    );
  }

  return (
    <div className="h-64 w-full sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="rateFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE01B" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#FFE01B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1e1e24" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#71717a", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#1e1e24" }}
            minTickGap={28}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "#71717a", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={44}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: "#141419",
              border: "1px solid #232329",
              borderRadius: 12,
              fontSize: 12,
              color: "#e4e4e7",
            }}
            labelStyle={{ color: "#a1a1aa", marginBottom: 4 }}
            formatter={(value, name) => [
              `${value}%`,
              name === "rate" ? "Attendance rate" : "7-day moving avg",
            ]}
          />
          <Area
            type="monotone"
            dataKey="rate"
            stroke="#FFE01B"
            strokeWidth={2}
            fill="url(#rateFill)"
            connectNulls
            dot={false}
            activeDot={{ r: 4, fill: "#FFE01B", stroke: "#0a0a0b" }}
          />
          <Area
            type="monotone"
            dataKey="avg7"
            stroke="#a1a1aa"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            fill="none"
            connectNulls
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
