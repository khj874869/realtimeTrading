
import React, { useEffect, useMemo, useRef } from "react";
import type { LiquidationEvent } from "../datasources/types";

function colorFor(value: number, max: number, theme: "dark"|"light") {
  const t = Math.min(1, value / (max || 1));
  // blue -> cyan -> yellow -> red
  const r = Math.floor(255 * Math.pow(t, 2));
  const g = Math.floor(255 * Math.min(1, t * 1.5));
  const b = Math.floor(255 * (1 - t));
  const base = theme === "dark" ? 0 : 40;
  return `rgba(${r},${Math.max(g, base)},${Math.max(b, base)}, ${0.8})`;
}

export const LiquidationHeatmap: React.FC<{ events: LiquidationEvent[]; theme:"dark"|"light" }> = ({ events, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // compute buckets
  const { buckets, cols, rows, maxVal } = useMemo(() => {
    const rangeMs = 10 * 60_000; // last 10m
    const now = Date.now();
    const start = now - rangeMs;
    const rows = 40; // price buckets
    const cols = 80; // time buckets
    const buckets = Array.from({length: rows}, () => Array(cols).fill(0));
    let minPrice = Infinity;
    let maxPrice = -Infinity;
    for (const e of events) {
      if (e.ts < start) continue;
      if (e.price < minPrice) minPrice = e.price;
      if (e.price > maxPrice) maxPrice = e.price;
    }
    if (!isFinite(minPrice) || !isFinite(maxPrice)) {
      minPrice = 0; maxPrice = 1;
    }
    const timeBucket = (ts: number) => Math.min(cols-1, Math.max(0, Math.floor((ts - start) / (rangeMs/cols))));
    const priceBucket = (p: number) => {
      const r = maxPrice - minPrice || 1;
      return Math.min(rows-1, Math.max(0, Math.floor((p - minPrice) / (r/rows))));
    };
    for (const e of events) {
      if (e.ts < start) continue;
      const c = timeBucket(e.ts);
      const r = rows - 1 - priceBucket(e.price); // invert y for visual
      // weight by notional = qty * price
      const w = e.qty * e.price;
      buckets[r][c] += w;
    }
    let maxVal = 0;
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) maxVal = Math.max(maxVal, buckets[r][c]);
    return { buckets, cols, rows, maxVal };
  }, [events]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0,0,width,height);
    const cw = width / cols;
    const ch = height / rows;
    for (let r=0;r<rows;r++) {
      for (let c=0;c<cols;c++) {
        const v = buckets[r][c];
        if (v <= 0) continue;
        ctx.fillStyle = colorFor(v, maxVal, theme);
        ctx.fillRect(c*cw, r*ch, cw, ch);
      }
    }
    // grid lines (subtle)
    ctx.strokeStyle = theme === "dark" ? "rgba(17,24,39,0.7)" : "rgba(229,231,235,0.8)";
    ctx.lineWidth = 1;
    for (let c=0;c<=cols;c++) {
      ctx.beginPath();
      ctx.moveTo(c*(width/cols),0);
      ctx.lineTo(c*(width/cols),height);
      ctx.stroke();
    }
    for (let r=0;r<=rows;r++) {
      ctx.beginPath();
      ctx.moveTo(0,r*(height/rows));
      ctx.lineTo(width,r*(height/rows));
      ctx.stroke();
    }
  }, [buckets, cols, rows, maxVal, theme]);

  return <canvas ref={canvasRef} width={800} height={300} style={{width:"100%", height:"100%", borderRadius: 8}} />;
};
