# セットアップ手順（PocketBase + Render.com）
# 所要時間: 約10〜15分

---

## ステップ1: Render.comにPocketBaseをデプロイ

GitHubリポジトリに以下のDockerfileを作成してpush:

```dockerfile
FROM alpine:latest
RUN wget https://github.com/pocketbase/pocketbase/releases/download/v0.22.4/pocketbase_0.22.4_linux_amd64.zip \
    && unzip pocketbase_0.22.4_linux_amd64.zip \
    && rm pocketbase_0.22.4_linux_amd64.zip
EXPOSE 8090
CMD ["./pocketbase", "serve", "--http=0.0.0.0:8090"]
```

Render.com → New+ → Web Service → GitHubリポジトリを接続
- Runtime: Docker / Region: Singapore / Plan: Free

デプロイ後のURL例: https://kiwi-shift-db.onrender.com

---

## ステップ2: PocketBase管理画面でコレクション作成

https://your-app.onrender.com/_ にアクセスして管理者登録

以下のコレクションを作成（すべてBase type、usersのみAuth type）:

users（Auth）: name(Text), role(Text), status(Text)
shifts: castId, year(Number), month(Number), weekStart, dailyData(JSON)
shiftStatus: castId, weekStart, status
monthlySettings: year(Number), month(Number), openTime, closeTime, closedDays(JSON), specialDays(JSON)
deadlineLocks: weekStart, locked(Bool)
approvalLogs: adminId, castId, weekStart, action, comment
submissionLogs: castId, weekStart, action
notifications: userId, type, weekStart, message, read(Bool)

---

## ステップ3: .env を設定

REACT_APP_PB_URL=https://your-app.onrender.com

---

## ステップ4: フロント起動

npm install pocketbase
npm start

---

## ステップ5: 最初の管理者アカウント作成

PocketBase管理画面 → users → New record
- email: admin@example.com
- role: admin
- status: registered

---

## ステップ6: 締切自動ロック（毎週日曜02:00 JST）

Render.com → New → Cron Job
Schedule: 0 17 * * 6 (UTC土曜17時 = JST日曜02時)

Command:
WEEK=$(date -d "last sunday" +%Y-%m-%d)
curl -X POST "$PB_URL/api/collections/deadlineLocks/records" -H "Content-Type: application/json" -d "{\"weekStart\":\"$WEEK\",\"locked\":true}"

---

## ファイル構成

src/lib/pb.js           PocketBase全API
src/hooks/useAuth.js    認証フック
src/hooks/useShifts.js  シフト管理
src/hooks/useApproval.js 承認フロー
src/App.jsx             メインUI
.env                    REACT_APP_PB_URL（gitignore必須）
