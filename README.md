# Felix Siu Admin System

本專案是管理履歷內容的後台系統，用於維護 About Me、Core Skills、Working Experience、Education、Contact、Projects，以及 PDF 匯出。

## 技術棧

- Next.js 16（App Router）
- React 19 + TypeScript
- Ant Design 6 + Tailwind CSS 4
- React Query + Axios
- Zustand

## 相關專案

- 後端專案：[https://github.com/FelixSiuu/java-resume-backend](https://github.com/FelixSiuu/java-resume-backend)

## 前置需求

- Node.js 20+
- npm 10+

## 環境變數

建立 `.env.development` 供本機開發使用：

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
NEXT_PUBLIC_PUBLIC_SITE_URL=https://web-profolio-felix.vercel.app/
```

前端 API 基礎網址解析為：

```text
${NEXT_PUBLIC_API_BASE_URL}/api/v1
```

`NEXT_PUBLIC_PUBLIC_SITE_URL` 是從 About This Site 開啟的公開作品集網站。後台讀取該變數，不會把網址寫死。上方數值是正式環境範例：[https://web-profolio-felix.vercel.app/](https://web-profolio-felix.vercel.app/)。若不設定此變數，則隱藏開啟連結。本後台不會變更公開網站。

## 安裝

```bash
npm install
```

## 啟動

```bash
npm run dev
```

開啟：[http://localhost:3000](http://localhost:3000)。`/` 會重新導向至 `/en/overview`。
