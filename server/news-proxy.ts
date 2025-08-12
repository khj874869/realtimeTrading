
import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();
app.use(cors());

// 예: 간단 RSS -> JSON 변환/프록시 (매우 단순화)
app.get("/issues", async (req, res) => {
  const url = (req.query.url as string) || "https://feeds.feedburner.com/CoinDesk";
  try {
    const r = await fetch(url);
    const txt = await r.text();
    // 아주 러프한 파서: 실제 운영은 proper RSS parser 사용 권장
    const items = Array.from(txt.matchAll(/<item>[\s\S]*?<\/item>/g)).slice(0, 20).map((m) => {
      const block = m[0];
      const title = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "Untitled";
      const link = (block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "";
      const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || "";
      return { title, url: link, source: "RSS", ts: pubDate ? Date.parse(pubDate) : undefined };
    });
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => console.log("news-proxy listening on", PORT));
