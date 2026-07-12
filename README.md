# Realtime Market Widgets (Crypto & Stocks)

**웹/앱용 실시간 시각화 라이브러리 + 데모 앱**  
코인(바이낸스 선물)과 주식(피드 제공자 예: Finnhub) 실시간 API를 활용하여,
상단 **거래량 차트** + **청산 히트맵**, 하단 **호가(오더북)** + **주요 이슈 피드**를 한 화면에서 보여주는 React 컴포넌트 라이브러리입니다.

> 데모는 기본적으로 `BTCUSDT`(Binance Futures) 실시간 데이터로 동작합니다.  
> 주식은 Finnhub WebSocket(실시간 체결)과 같은 공급자를 연결하면 거래량/이슈가 동작합니다. (오더북은 주식에서 무료/공개 API가 적어 옵션 처리)

## 폴더 구조
```

### News proxy security

The proxy only accepts HTTPS feeds whose exact host is listed in `RSS_ALLOWED_HOSTS`. Configure browser origins with `CORS_ORIGINS`; both variables accept comma-separated values. Redirects, oversized responses, slow upstreams, and local/arbitrary hosts are rejected to prevent SSRF and resource exhaustion.
realtime-market-widgets/
├─ packages/
│  └─ market-widgets/        # 재사용 가능한 React 라이브러리 (컴포넌트 & 데이터소스)
├─ examples/
│  └─ web-demo/              # Vite 기반 데모 앱 (Tailwind 포함)
└─ server/
   └─ news-proxy.ts          # (선택) RSS/뉴스 CORS 우회 프록시 예시
```

---

## 빠른 시작 (데모 실행)

### 1) Node 버전 & 패키지 매니저
- Node.js 18+ 권장
- npm 또는 pnpm 사용 가능 (아래 예시는 `npm`)

### 2) 설치
```bash
# 루트에서 라이브러리와 데모 앱 의존성 설치
npm install
cd examples/web-demo
npm install
cd ../..
```

### 3) 환경 변수 (선택)
데모는 코인(Binance WS)만으로도 동작합니다. 주식(예: AAPL) 체결 데이터까지 보려면 `FINNHUB_TOKEN`을 설정하세요.

```
examples/web-demo/.env
FINNHUB_TOKEN=여기에_토큰
```

> Finnhub 무료 토큰으로도 실시간 체결 이벤트는 확인 가능하지만, **호가/오더북**은 제공되지 않을 수 있습니다.

### 4) 데모 실행
```bash
cd examples/web-demo
npm run dev
```

브라우저에서 http://localhost:5173 접속.

---

## 라이브러리 사용법

### 설치
해당 레포를 서브모듈로 두거나, `packages/market-widgets`를 사내 레지스트리/NPM에 퍼블리시 후 사용하세요.

로컬 상대 경로로 사용할 경우(모노레포/워크스페이스 없이):
```jsonc
// 앱 package.json
{
  "dependencies": {
    "market-widgets": "file:../packages/market-widgets"
  }
}
```

### 임포트 & 렌더링 예시
```tsx
import { RealtimeMarketBoard } from "market-widgets";

export default function Page() {
  return (
    <RealtimeMarketBoard
      symbol="btcusdt"               // 코인 심볼 (Binance)
      secondarySymbol="AAPL"         // 주식 심볼 (옵션, Finnhub 사용시)
      provider="auto"                // 'auto' | 'binance' | 'finnhub'
      issuesFeedUrl=""               // (옵션) 서버 프록시된 이슈/뉴스 피드 URL
      height={720}                   // 컴포넌트 전체 높이
      theme="dark"                   // 'dark' | 'light'
    />
  );
}
```

### 주요 기능
- **상단 2분할**
  - 좌: 거래량 바차트 (실시간 집계, 1s/5s/1m 버킷 자동)
  - 우: 청산 히트맵 (Binance `forceOrder` 기반, 가격×시간 버킷)
- **하단 2분할**
  - 좌: 호가(오더북) – Binance depth 스트림 기준 (주식은 공급자 미제공 시 L1 대체/비활성)
  - 우: 주요 이슈 피드 – (옵션) RSS/뉴스 프록시 또는 사용자 데이터 연동
- **데이터 소스 어댑터**
  - `binance` : 선물 WS(`trade`, `depth@100ms`, `forceOrder`)
  - `finnhub` : 주식 체결(WS). 오더북은 공급자 지원 시에만 활성.

---

## 환경 변수
- `FINNHUB_TOKEN`: Finnhub WebSocket 토큰 (주식 체결용, 선택)

데모용 `.env.example` 제공: `examples/web-demo/.env.example`

---

## 서버(옵션): 뉴스/이슈 프록시
브라우저에서 RSS/뉴스 API에 직접 접근 시 CORS 문제가 날 수 있습니다. `server/news-proxy.ts` 예제를 참고해 간단한 프록시를 띄우고 `issuesFeedUrl`로 연결하세요.

```bash
# 서버 실행
cd server
npm install
npm run dev
```

---

## 빌드 & 배포
- 라이브러리
  ```bash
  cd packages/market-widgets
  npm run build
  ```
  생성물은 `dist/`에 위치합니다. 앱에서 일반 ESM 패키지처럼 의존성으로 사용하세요.

- 데모
  ```bash
  cd examples/web-demo
  npm run build
  npm run preview
  ```

---

## 주의/한계
- 주식 실시간 **호가(오더북)** 는 공급자/요금제 제약이 큽니다. 데모에선 **Binance 코인** 기준으로 완전 지원, **주식은 체결 중심**입니다.
- 공개 WS는 심볼/빈도에 따라 연결 제한이 있으니 운영 시 서버 측 멀티플렉싱/캐시를 권장합니다.
- 본 레포는 레퍼런스/시연 목적의 코드이며, 실거래 사용 전 검증 및 리스크 관리가 필요합니다.
```
