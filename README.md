# ADCarter · 日曆典藏

西元曆法與 Carter（CC）曆法的雙向日期查詢。新版採 Misaka Sarina Dark Archive 視覺；舊版位於 `/legacy/`。

## 開發及部署（Cloudflare Pages）

```sh
npm ci
npm run dev
npm run build
node --test tests/calendar.test.mjs
npx wrangler pages dev dist
```

Pages 設定：Build command `npm run build`，Build output directory `dist`，專案根目錄保留 `functions/`。Git 整合會自動部署 Functions。Vite 開發模式只提供前端；使用 Pages dev 測試 API。無需 D1、KV、API key 或環境變數。

`public/data.xlsx` 是唯一日期映射來源，建置時驗證並產生前端 JSON 及逐年靜態查詢索引。範圍 AD 1952-01-01 至 2098-12-31（53,692 天）。CC 54 日制實際含第 55 日，27 日制含第 28 日及特殊日 `/`，不自行推算資料範圍外日期。

## API v1

GET 回傳 JSON，CORS 開放；無效日期／參數 400，找不到或超出範圍 404，資料不可用 503。

| 路徑 | 用途 |
| --- | --- |
| `/api/v1` | API 索引與資料範圍 |
| `/api/v1/today?tz=Asia%2FTaipei` | 今天（預設 Asia/Taipei，支援 IANA 時區） |
| `/api/v1/ad?date=2026-12-29` | AD → CC |
| `/api/v1/cc?date=10-09-52&system=54` | CC 54 日制 → AD（預設 54） |
| `/api/v1/cc?date=10-09-26&system=27&part=B` | CC 27 日制 → AD，part 可為 A/B/%2F（特殊日） |

範例：2026-12-29 對應 CC 10-09-52（27 日制 CC 10-09-26 Day B），西元星期二。回傳同時包含 `ad` 和 `cc`，日期欄位另附數值年月日及 `part`。負年使用如 `-47-08-09`。
