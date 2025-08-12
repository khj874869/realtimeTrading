
import React, { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TradeEvent } from "../datasources/types";

function pickBucketSize(msRange: number) {
  if (msRange <= 60_000) return 1000;
  if (msRange <= 5 * 60_000) return 5_000;
  if (msRange <= 30 * 60_000) return 15_000;
  return 60_000;
}

export const VolumeChart: React.FC<{ trades: TradeEvent[]; theme: "dark" | "light" }> = ({ trades, theme }) => {
  const now = Date.now();
  const range = 10 * 60_000; // last 10m
  const start = now - range;

  const data = useMemo(() => {
    const bucket = pickBucketSize(range);
    const map = new Map<number, number>();
    for (const t of trades) {
      if (t.ts < start) continue;
      const k = Math.floor(t.ts / bucket) * bucket;
      map.set(k, (map.get(k) || 0) + t.qty);
    }
    const arr = Array.from(map.entries()).sort((a,b)=>a[0]-b[0]).map(([k, v]) => ({
      time: new Date(k).toLocaleTimeString(),
      vol: Number(v.toFixed(6)),
    }));
    return arr;
  }, [trades]);

  const gridStroke = theme === "dark" ? "#111827" : "#E5E7EB";
  const textFill = theme === "dark" ? "#9CA3AF" : "#4B5563";

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{top: 10, right: 10, bottom: 0, left: 0}}>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
        <XAxis dataKey="time" stroke={textFill} tick={{fontSize: 11}} />
        <YAxis stroke={textFill} tick={{fontSize: 11}} />
        <Tooltip />
        <Bar dataKey="vol" />
      </BarChart>
    </ResponsiveContainer>
  );
};
