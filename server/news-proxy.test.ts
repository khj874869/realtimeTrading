import assert from "node:assert/strict";
import test from "node:test";

import { parseFeed, validateFeedUrl } from "./news-proxy.js";

test("rejects arbitrary and local feed hosts", () => {
  assert.throws(() => validateFeedUrl("http://127.0.0.1/admin"));
  assert.throws(() => validateFeedUrl("https://example.com/feed"));
});

test("accepts the configured default feed host", () => {
  assert.equal(validateFeedUrl("https://feeds.feedburner.com/CoinDesk").hostname, "feeds.feedburner.com");
});

test("parses bounded RSS items", () => {
  const xml = "<rss><channel><item><title>Market update</title><link>https://example.com/a</link><pubDate>Wed, 01 Jan 2025 00:00:00 GMT</pubDate></item></channel></rss>";
  assert.deepEqual(parseFeed(xml)[0]?.title, "Market update");
});
