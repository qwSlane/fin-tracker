"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { fmt } from "@/lib/utils";

interface Props {
  segments: Array<{
    name: string;
    value: number;
    color: string;
  }>;
}

export function AllocationChart({ segments }: Props) {
  const data = segments.filter((segment) => segment.value > 0);
  const total = data.reduce((sum, segment) => sum + segment.value, 0);
  const enriched = data.map((segment) => ({
    ...segment,
    pct: total > 0 ? ((segment.value / total) * 100).toFixed(1) : "0",
  }));

  return (
    <div className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white">
      <div className="border-b border-slate-200 bg-slate-50/90 px-5 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Allocation</p>
      </div>
      <div className="flex items-center gap-6 px-5 py-5">
        <ResponsiveContainer width={130} height={130}>
          <PieChart>
            <Pie data={enriched} cx="50%" cy="50%" innerRadius={42} outerRadius={60} paddingAngle={3} dataKey="value" strokeWidth={0}>
              {enriched.map((segment) => <Cell key={segment.name} fill={segment.color} />)}
            </Pie>
            <Tooltip
              formatter={(v) => fmt.usd(Number(v))}
              contentStyle={{ background: "rgba(255,255,255,0.96)", border: "1px solid rgba(15,23,42,0.1)", borderRadius: 12, boxShadow: "0 16px 34px rgba(15,23,42,0.12)", color: "#0f172a", fontSize: 12 }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="space-y-3 flex-1">
          {enriched.map((segment) => (
            <div key={segment.name}>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: segment.color }} />
                  <span className="text-sm font-medium">{segment.name}</span>
                </div>
                <span className="text-sm font-medium text-slate-500">{segment.pct}%</span>
              </div>
              <div className="h-1 rounded-full bg-slate-100">
                <div className="h-1 rounded-full" style={{ width: `${segment.pct}%`, background: segment.color }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{fmt.usd(segment.value)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
