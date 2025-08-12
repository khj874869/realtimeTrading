
import React, { useMemo } from "react";
import type { DepthLevel } from "../datasources/types";

export const OrderBook: React.FC<{
  bids: DepthLevel[];
  asks: DepthLevel[];
  theme: "dark"|"light";
}> = ({ bids, asks, theme }) => {
  const maxVol = useMemo(() => {
    const m = Math.max(
      ...bids.map(b=>b.qty),
      ...asks.map(a=>a.qty),
      1
    );
    return m;
  }, [bids, asks]);

  const headStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    fontSize: 12,
    opacity: 0.7,
    padding: "4px 6px"
  };
  const rowStyle = (isBid: boolean, qty: number): React.CSSProperties => ({
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    padding: "2px 6px",
    background: isBid
      ? `linear-gradient(to left, rgba(16,185,129,0.25) ${Math.min(100, qty/maxVol*100)}%, transparent 0)`
      : `linear-gradient(to right, rgba(239,68,68,0.25) ${Math.min(100, qty/maxVol*100)}%, transparent 0)`,
    borderRadius: 6,
    marginBottom: 2
  });

  const listStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 8,
    minHeight: 0,
    height: "100%"
  };

  const boxStyle: React.CSSProperties = {
    border: theme === "dark" ? "1px solid #111827" : "1px solid #E5E7EB",
    borderRadius: 8,
    padding: 6,
    overflow: "auto",
  };

  return (
    <div style={listStyle}>
      <div style={boxStyle}>
        <div style={headStyle}><div>가격</div><div>수량</div><div>누적</div></div>
        {asks.slice(0, 15).map((a, i) => (
          <div key={i} style={rowStyle(false, a.qty)}>
            <div style={{color:"#ef4444"}}>{a.price.toLocaleString()}</div>
            <div>{a.qty.toFixed(6)}</div>
            <div>{a.cum?.toFixed(6) ?? ""}</div>
          </div>
        ))}
      </div>
      <div style={boxStyle}>
        <div style={headStyle}><div>가격</div><div>수량</div><div>누적</div></div>
        {bids.slice(0, 15).map((b, i) => (
          <div key={i} style={rowStyle(true, b.qty)}>
            <div style={{color:"#10b981"}}>{b.price.toLocaleString()}</div>
            <div>{b.qty.toFixed(6)}</div>
            <div>{b.cum?.toFixed(6) ?? ""}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
