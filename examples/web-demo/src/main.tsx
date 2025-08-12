
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

declare global {
  interface Window { FINNHUB_TOKEN?: string }
}

// .env에서 Vite가 노출한 값을 window에 (선택)
window.FINNHUB_TOKEN = import.meta.env.VITE_FINNHUB_TOKEN as string | undefined;

const root = createRoot(document.getElementById("root")!);
root.render(<App />);
