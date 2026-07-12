import cors from "cors";
import express from "express";
import fetch from "node-fetch";
import { pathToFileURL } from "node:url";

const DEFAULT_FEED = "https://feeds.feedburner.com/CoinDesk";
const MAX_FEED_BYTES = Number(process.env.MAX_FEED_BYTES ?? 1_000_000);
const FETCH_TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS ?? 5_000);
const allowedHosts = new Set(
  (process.env.RSS_ALLOWED_HOSTS ?? "feeds.feedburner.com")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean)
);
const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export function validateFeedUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid feed URL.");
  }
  if (url.protocol !== "https:" || url.username || url.password || !allowedHosts.has(url.hostname.toLowerCase())) {
    throw new Error("Feed host is not allowed.");
  }
  return url;
}

function textBetween(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return (match?.[1] ?? "").replace(/^<!\[CDATA\[|\]\]>$/g, "").trim();
}

export function parseFeed(xml: string) {
  return Array.from(xml.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi))
    .slice(0, 20)
    .map((match) => {
      const block = match[0];
      const published = textBetween(block, "pubDate");
      return {
        title: textBetween(block, "title") || "Untitled",
        url: textBetween(block, "link"),
        source: "RSS",
        ts: published && Number.isFinite(Date.parse(published)) ? Date.parse(published) : undefined,
      };
    });
}

export const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: allowedOrigins }));

app.get("/health", (_request, response) => response.json({ status: "ok" }));
app.get("/issues", async (request, response) => {
  let feedUrl: URL;
  try {
    feedUrl = validateFeedUrl(String(request.query.url ?? DEFAULT_FEED));
  } catch (error) {
    return response.status(400).json({ error: String(error) });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const upstream = await fetch(feedUrl, { signal: controller.signal, redirect: "error" });
    if (!upstream.ok) {
      return response.status(502).json({ error: `Feed returned HTTP ${upstream.status}.` });
    }
    const declaredLength = Number(upstream.headers.get("content-length") ?? 0);
    if (declaredLength > MAX_FEED_BYTES) {
      return response.status(413).json({ error: "Feed is too large." });
    }
    const xml = await upstream.text();
    if (Buffer.byteLength(xml, "utf8") > MAX_FEED_BYTES) {
      return response.status(413).json({ error: "Feed is too large." });
    }
    return response.json(parseFeed(xml));
  } catch (error) {
    return response.status(502).json({ error: error instanceof Error ? error.message : "Feed request failed." });
  } finally {
    clearTimeout(timeout);
  }
});

const port = Number(process.env.PORT ?? 8787);
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(port, () => console.log(`news-proxy listening on ${port}`));
}
