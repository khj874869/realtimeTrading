
import React, { useEffect, useMemo, useRef, useState } from "react";
import { VolumeChart } from "./VolumeChart";
import { LiquidationHeatmap } from "./LiquidationHeatmap";
import { OrderBook } from "./OrderBook";
import { IssuesFeed, IssueItem } from "./IssuesFeed";
import { makeBinanceSource } from "../datasources/binance";
import { makeFinnhubSource } from "../datasources/finnhub";
import type { DataSource, DepthLevel, TradeEvent, LiquidationEvent } from "../datasources/types";

type Theme = "dark" | "light";

export interface RealtimeMarketBoardProps {
  symbol?: string;           // crypto symbol for Binance (e.g., "btcusdt")
  secondarySymbol?: string;  // stock symbol for Finnhub (e.g., "AAPL")
  provider?: "auto" | "binance" | "finnhub";
  issuesFeedUrl?: string;    // optional news/issues feed endpoint (CORS-safe)
  height?: number;           // total height in px
  theme?: Theme;
}

function isCrypto(sym?: string) {
  if (!sym) return false;
  return /usdt$|usdc$|btc$|eth$/i.test(sym);
}

export const RealtimeMarketBoard: React.FC<RealtimeMarketBoardProps> = ({
  symbol = "btcusdt",
  secondarySymbol = "",
  provider = "auto",
  issuesFeedUrl = "",
  height = 720,
  theme = "dark",
}) => {
  const [trades, setTrades] = useState<TradeEvent[]>([]);
  const [depth, setDepth] = useState<{ bids: DepthLevel[]; asks: DepthLevel[] }>({
    bids: [],
    asks: [],
  });
  const [liqs, setLiqs] = useState<LiquidationEvent[]>([]);
  const [issues, setIssues] = useState<IssueItem[]>([]);

  const srcRef = useRef<DataSource | null>(null);

  // choose data source
  const useBinance = provider === "binance" || (provider === "auto" && isCrypto(symbol));
  const enableHeatmap = useBinance; // heatmap only supported on Binance forceOrder

  useEffect(() => {
    // connect data source
    if (srcRef.current) {
      srcRef.current.close();
      srcRef.current = null;
    }
    const ds: DataSource = useBinance
      ? makeBinanceSource(symbol.toLowerCase())
      : makeFinnhubSource(secondarySymbol || "AAPL", (window as any)?.FINNHUB_TOKEN);

    srcRef.current = ds;
    ds.onTrade((t) => {
      setTrades((prev) => {
        const next = [...prev, t];
        // keep last N trades
        if (next.length > 5000) next.splice(0, next.length - 5000);
        return next;
      });
    });
    ds.onDepth?.((d) => setDepth(d));
    ds.onLiquidation?.((e) => {
      setLiqs((prev) => {
        const next = [...prev, e];
        if (next.length > 4000) next.splice(0, next.length - 4000);
        return next;
      });
    });
    ds.connect();

    return () => ds.close();
  }, [symbol, secondarySymbol, provider]);

  useEffect(() => {
    let stop = false;
    async function loadIssues() {
      try {
        if (!issuesFeedUrl) return;
        const res = await fetch(issuesFeedUrl, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!stop) setIssues(Array.isArray(data) ? data : data.items ?? []);
      } catch {}
    }
    loadIssues();
    const id = setInterval(loadIssues, 1000 * 30);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [issuesFeedUrl]);

  const containerStyle: React.CSSProperties = {
    height,
    display: "grid",
    gridTemplateRows: "1fr 1fr",
    gap: 12,
    background: theme === "dark" ? "#0b0f1a" : "#ffffff",
    color: theme === "dark" ? "#E5E7EB" : "#111827",
    borderRadius: 16,
    padding: 12,
    boxShadow: theme === "dark" ? "0 6px 20px rgba(0,0,0,0.4)" : "0 6px 20px rgba(0,0,0,0.08)",
  };

  const topStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
    minHeight: 0
  };
  const bottomStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
    minHeight: 0
  };

  return (
    <div style={containerStyle}>
      <div style={topStyle}>
        <Panel title={`거래량 Volume (${useBinance ? symbol.toUpperCase() : secondarySymbol || "AAPL"})`} theme={theme}>
          <VolumeChart trades={trades} theme={theme} />
        </Panel>
        <Panel title={`청산 히트맵 ${enableHeatmap ? "" : "(Binance 전용)"}`} theme={theme}>
          {enableHeatmap ? (
            <LiquidationHeatmap events={liqs} theme={theme} />
          ) : (
            <Unsupported text="주식 공급자에서는 청산 데이터가 제공되지 않습니다." />
          )}
        </Panel>
      </div>
      <div style={bottomStyle}>
        <Panel title="호가/오더북" theme={theme}>
          {depth.asks.length || depth.bids.length ? (
            <OrderBook bids={depth.bids} asks={depth.asks} theme={theme} />
          ) : (
            <Unsupported text="현재 데이터 공급자에서 오더북을 제공하지 않습니다 (또는 권한 필요)." />
          )}
        </Panel>
        <Panel title="주요 이슈" theme={theme}>
          <IssuesFeed items={issues} theme={theme} />
        </Panel>
      </div>
    </div>
  );
};

const Panel: React.FC<{ title: string; theme: "dark" | "light"; children: React.ReactNode }> = ({
  title,
  theme,
  children,
}) => {
  const style: React.CSSProperties = {
    borderRadius: 14,
    border: theme === "dark" ? "1px solid #111827" : "1px solid #E5E7EB",
    padding: 12,
    background: theme === "dark" ? "#0f1525" : "#fafafa",
    minHeight: 0,
    display: "flex",
    flexDirection: "column"
  };
  return (
    <div style={style}>
      <div style={{ fontSize: 14, opacity: 0.8, marginBottom: 8 }}>{title}</div>
      <div style={{ flex: 1, minHeight: 0 }}>{children}</div>
    </div>
  );
};

const Unsupported: React.FC<{ text: string }> = ({ text }) => (
  <div style={{display: "grid", placeItems: "center", height: "100%", opacity: 0.7, fontSize: 14}}>
    {text}
  </div>
);
