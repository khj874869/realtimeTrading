
import React from "react";

export interface IssueItem {
  id?: string;
  title: string;
  url?: string;
  source?: string;
  ts?: number;
}

export const IssuesFeed: React.FC<{ items: IssueItem[]; theme: "dark"|"light" }> = ({ items, theme }) => {
  const style: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    height: "100%",
    overflow: "auto"
  };
  const pillStyle = (theme === "dark")
    ? { background: "#0b1222", border: "1px solid #111827", borderRadius: 10, padding: "8px 10px" }
    : { background: "#ffffff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "8px 10px" };
  return (
    <div style={style}>
      {items?.length ? items.map((it, idx) => (
        <a key={it.id || idx} href={it.url || "#"} target="_blank" rel="noreferrer" style={{...pillStyle, textDecoration:"none", color: "inherit"}}>
          <div style={{fontSize: 14, fontWeight: 600}}>{it.title}</div>
          <div style={{fontSize: 12, opacity: 0.7}}>{it.source || ""} {it.ts ? `· ${new Date(it.ts).toLocaleString()}` : ""}</div>
        </a>
      )) : <div style={{opacity:0.6, fontSize: 14}}>이슈 피드 소스가 비어있습니다. `issuesFeedUrl`을 설정하거나 데이터를 주입하세요.</div>}
    </div>
  );
};
