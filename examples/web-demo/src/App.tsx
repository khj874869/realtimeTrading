
import React, { useState } from "react";
import { RealtimeMarketBoard } from "market-widgets";
import "./index.css";

export default function App() {
  const [symbol, setSymbol] = useState("btcusdt");
  const [stock, setStock] = useState("AAPL");
  const [provider, setProvider] = useState<"auto"|"binance"|"finnhub">("auto");

  return (
    <div style={{minHeight:"100vh", background:"#0b0f1a", color:"#e5e7eb", padding: 16}}>
      <h1 style={{fontSize:24, fontWeight:700, marginBottom: 8}}>Realtime Market Widgets – Demo</h1>
      <div style={{display:"flex", gap: 8, marginBottom: 12}}>
        <input placeholder="crypto symbol (binance)" value={symbol} onChange={e=>setSymbol(e.target.value)} style={{padding:"6px 8px", borderRadius:8, border:"1px solid #111827", background:"#0f1525", color:"white"}} />
        <input placeholder="stock symbol (finnhub)" value={stock} onChange={e=>setStock(e.target.value)} style={{padding:"6px 8px", borderRadius:8, border:"1px solid #111827", background:"#0f1525", color:"white"}} />
        <select value={provider} onChange={e=>setProvider(e.target.value as any)} style={{padding:"6px 8px", borderRadius:8, border:"1px solid #111827", background:"#0f1525", color:"white"}}>
          <option value="auto">auto</option>
          <option value="binance">binance</option>
          <option value="finnhub">finnhub</option>
        </select>
      </div>

      <RealtimeMarketBoard
        symbol={symbol}
        secondarySymbol={stock}
        provider={provider}
        height={720}
        theme="dark"
      />
    </div>
  );
}
