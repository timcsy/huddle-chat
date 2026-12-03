# Huddle 聊天室

以 Next.js、Neon Postgres 與 Vercel 建置的多人即時同步聊天室。使用者可以建立顯示名稱、切換公共頻道、搜尋訊息並透過聊天室中的訊息歷史對話。訊息會儲存在 Neon，每位使用者的瀏覽器每 2.5 秒同步新訊息。

## 本機開發

1. 建立 Neon 專案，從 Neon 控制台複製連線字串。
2. 將 `.env.example` 複製為 `.env.local`，填入 `DATABASE_URL`。
3. 安裝套件並啟動：

   ```bash
   npm install
   npm run dev
   ```

第一次讀取或傳送訊息時，應用程式會在 Neon 自動建立 `messages` 資料表與索引。

## 部署至 Vercel

1. 將此專案推送至 GitHub，並在 Vercel 選擇 **Add New → Project** 匯入該 repository。
2. 在 Vercel 專案 **Settings → Environment Variables** 設定 `DATABASE_URL`，使用 Neon 提供的 pooled connection string，並勾選 Production、Preview、Development 環境。
3. 使用預設的 Next.js Framework Preset 部署。之後從 Vercel 網址即可進入聊天室。

資料表會由 API 在首次使用時初始化，無須另外手動套用 migration。公共聊天室名稱來自 `src/app/page.tsx` 的 `rooms` 陣列；資料庫 API 以 `room` 欄位隔離訊息。

## API

- `GET /api/messages?room=general&after=0`：讀取頻道訊息；指定 `after` 可取得後續訊息。
- `POST /api/messages`：使用 JSON `{ "room": "general", "author": "名字", "body": "訊息" }` 新增訊息。
