
# 실행 및 연동 가이드 (KR)

이 문서는 **ZIP 풀기 → 설치 → 데모 실행 → 서비스 연동**까지 빠르게 끝내기 위한 요약 가이드입니다.

## 1) 압축 해제
```
unzip realtime-market-widgets.zip
cd realtime-market-widgets
```

## 2) 설치
루트와 데모 앱 각각 설치:
```
npm install
cd examples/web-demo && npm install && cd ../..
```

## 3) (선택) 주식 실시간 체결 API 토큰
`examples/web-demo/.env` 파일을 만들고 아래 형식으로 작성:
```
VITE_FINNHUB_TOKEN=YOUR_TOKEN_HERE
```

## 4) 데모 실행
```
cd examples/web-demo
npm run dev
```
브라우저에서 http://localhost:5173 접속.  
기본 심볼은 `btcusdt`(바이낸스 선물)입니다. 상단 입력창에서 코인/주식 심볼과 공급자(provider)를 바꿔 실시간 동작을 확인하세요.

## 5) 내 서비스에 라이브러리 붙이기
앱 코드에서 다음처럼 사용:
```tsx
import { RealtimeMarketBoard } from "market-widgets";

<RealtimeMarketBoard
  symbol="btcusdt"
  secondarySymbol="AAPL"
  provider="auto"        // 'auto'|'binance'|'finnhub'
  issuesFeedUrl="https://내도메인/issues"  // 서버 프록시 경로(옵션)
  height={720}
  theme="dark"
/>
```

### 5-1) 데이터 공급자
- **Binance (코인, 선물 WS)**  
  - 거래량: `trade` 스트림 집계
  - 오더북: `depth20@100ms`
  - 청산: `forceOrder` → 히트맵
- **Finnhub (주식, WS)**  
  - 거래량: 체결(trade) 기반 집계
  - 오더북: 기본 미제공(유료/별도 공급자 필요)
  - 청산: 미제공

### 5-2) 이슈/뉴스 피드
- 브라우저 CORS 회피를 위해 `server/news-proxy.ts`를 참고해 프록시를 띄우고 `issuesFeedUrl`로 지정하세요.
- 응답 형식은 다음 배열 형태를 권장합니다.
```json
[
  {"title":"BTC 급락, 파생 미결제약정 급증","url":"https://...","source":"내시스템","ts":1690000000000}
]
```

## 6) 빌드/배포
- 라이브러리: `npm -w packages/market-widgets run build` → `packages/market-widgets/dist/` 산출물
- 데모: `npm -w examples/web-demo run build` → `examples/web-demo/dist/` 정적 파일

## 7) 트러블슈팅
- **데이터가 안 뜬다**  
  - 네트워크에서 WS 차단 여부 확인
  - 심볼 철자 및 대소문자 (Binance는 소문자 추천: `btcusdt`)
- **주식 오더북이 비어있다**  
  - 무료 공개 공급자에서는 오더북이 제한됩니다. Polygon/Alpaca/나스닥 SIP 등 상용 API를 연결해 별도 어댑터를 추가하세요.
- **이슈 피드 X**  
  - `issuesFeedUrl`이 CORS 허용되었는지 확인, 서버 프록시 사용

---

## 8) 어댑터 확장 (예시)
`packages/market-widgets/src/datasources/` 아래에 새로운 공급자 파일을 만들고 `DataSource` 인터페이스를 구현하세요.

```ts
export interface DataSource {
  connect(): void;
  close(): void;
  onTrade(cb): void;
  onDepth?(cb): void;
  onLiquidation?(cb): void;
  onError?(cb): void;
}
```

구현 후 `RealtimeMarketBoard`가 해당 어댑터를 선택하도록 prop로 `provider` 또는 심볼 규칙을 추가하면 됩니다.
