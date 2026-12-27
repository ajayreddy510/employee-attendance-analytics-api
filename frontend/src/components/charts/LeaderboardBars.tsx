import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeaderboardItem } from "../../lib/types";
import { EmptyState } from "../ui/EmptyState";

/** Total late minutes per employee — horizontal bars. */
export function LeaderboardBars({ items }: { items: LeaderboardItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Nobody was late"
        description="No late arrivals were recorded for this month."
      />
    );
  }

  const data = items.map((i) => ({
    name: i.name,
    code: i.emp_code,
    minutes: i.total_late_minutes,
    lateCount: i.late_count,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, bottom: 0, left: 12 }}>
          <CartesianGrid stroke="#1e1e24" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: "#71717a", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={104}
            tick={{ fill: "#d4d4d8", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{
              background: "#141419",
              border: "1px solid #232329",
              borderRadius: 12,
              fontSize: 12,
              color: "#e4e4e7",
            }}
            labelStyle={{ color: "#a1a1aa", marginBottom: 4 }}
            formatter={(value, _name, item) => [
              `${value} min late`,
              `${item?.payload?.code ?? ""}`,
            ]}
          />
          <Bar dataKey="minutes" fill="#FFE01B" radius={[0, 6, 6, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
