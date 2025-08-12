
export type TradeEvent = { ts: number; price: number; qty: number; side?: "BUY"|"SELL"; symbol?: string };
export type DepthLevel = { price: number; qty: number; cum?: number };
export type LiquidationEvent = { ts: number; price: number; qty: number; side: "BUY"|"SELL" };

export interface DataSource {
  connect(): void;
  close(): void;
  onTrade(cb: (t: TradeEvent) => void): void;
  onDepth?(cb: (d: { bids: DepthLevel[]; asks: DepthLevel[] }) => void): void;
  onLiquidation?(cb: (e: LiquidationEvent) => void): void;
  onError?(cb: (err: any) => void): void;
}
