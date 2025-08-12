
import type { DataSource, DepthLevel, LiquidationEvent, TradeEvent } from "./types";

export function makeBinanceSource(symbol: string): DataSource {
  const listeners = {
    trade: [] as ((t: TradeEvent)=>void)[],
    depth: [] as ((d: { bids: DepthLevel[]; asks: DepthLevel[] })=>void)[],
    liq: [] as ((e: LiquidationEvent)=>void)[],
    err: [] as ((e: any)=>void)[]
  };
  let ws: WebSocket | null = null;
  let closed = false;

  function emit<T>(arr: ((x:T)=>void)[], v: T) { for (const f of arr) try { f(v); } catch {} }

  function connect() {
    closed = false;
    const streams = `${symbol}@trade/${symbol}@depth20@100ms/${symbol}@forceOrder`;
    const url = `wss://fstream.binance.com/stream?streams=${streams}`;
    ws = new WebSocket(url);
    ws.onopen = () => {};
    ws.onclose = () => { if (!closed) setTimeout(connect, 1000); };
    ws.onerror = (e) => emit(listeners.err, e);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as any);
        const stream: string = msg.stream;
        const data = msg.data;
        if (stream.endsWith("@trade")) {
          const t: TradeEvent = { ts: data.T, price: Number(data.p), qty: Number(data.q), side: data.m ? "SELL" : "BUY", symbol: data.s };
          emit(listeners.trade, t);
        } else if (stream.includes("@depth")) {
          const bids: DepthLevel[] = (data.b || []).map((b: [string,string]) => ({ price: Number(b[0]), qty: Number(b[1]) }));
          const asks: DepthLevel[] = (data.a || []).map((a: [string,string]) => ({ price: Number(a[0]), qty: Number(a[1]) }));
          // compute cumulative
          let cum = 0;
          for (let i=0;i<bids.length;i++) { cum += bids[i].qty; bids[i].cum = cum; }
          cum = 0;
          for (let i=0;i<asks.length;i++) { cum += asks[i].qty; asks[i].cum = cum; }
          emit(listeners.depth, { bids, asks });
        } else if (stream.endsWith("@forceOrder")) {
          // liquidation
          const o = data.o;
          const e: LiquidationEvent = { ts: data.E, price: Number(o.p), qty: Number(o.q), side: o.S === "BUY" ? "BUY" : "SELL" };
          emit(listeners.liq, e);
        }
      } catch {}
    };
  }

  function close() {
    closed = true;
    try { ws?.close(); } catch {}
    ws = null;
  }

  return {
    connect, close,
    onTrade(cb) { listeners.trade.push(cb); },
    onDepth(cb) { listeners.depth.push(cb); },
    onLiquidation(cb) { listeners.liq.push(cb); },
    onError(cb) { listeners.err.push(cb); },
  };
}
