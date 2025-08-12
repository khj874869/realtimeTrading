
import type { DataSource, DepthLevel, TradeEvent } from "./types";

export function makeFinnhubSource(symbol: string, token?: string): DataSource {
  const listeners = {
    trade: [] as ((t: TradeEvent)=>void)[],
    depth: [] as ((d: { bids: DepthLevel[]; asks: DepthLevel[] })=>void)[],
    err: [] as ((e: any)=>void)[]
  };
  let ws: WebSocket | null = null;
  let closed = false;

  function emit<T>(arr: ((x:T)=>void)[], v: T) { for (const f of arr) try { f(v); } catch {} }

  function connect() {
    closed = false;
    const u = new URL("wss://ws.finnhub.io");
    if (token) u.searchParams.set("token", token);
    ws = new WebSocket(u.toString());
    ws.onopen = () => {
      // subscribe to trades
      ws?.send(JSON.stringify({ type: "subscribe", symbol }));
    };
    ws.onclose = () => { if (!closed) setTimeout(connect, 1000); };
    ws.onerror = (e) => emit(listeners.err, e);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as any);
        if (msg.type === "trade" && Array.isArray(msg.data)) {
          for (const t of msg.data) {
            const e: TradeEvent = { ts: t.t, price: Number(t.p), qty: Number(t.v), side: undefined, symbol: t.s };
            emit(listeners.trade, e);
          }
        }
      } catch {}
    };
  }

  function close() { closed = true; try{ws?.close();} catch{} ws = null; }

  return {
    connect, close,
    onTrade(cb) { listeners.trade.push(cb); },
    onDepth(cb) { /* Finnhub WS does not provide depth by default – no-op */ },
    onLiquidation() { /* not supported */ },
    onError(cb) { listeners.err.push(cb); },
  };
}
