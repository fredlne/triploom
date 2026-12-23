# Triploom｜GitHub 上傳與發佈

這是原始 Vue 3 專案。ZIP 已排除 `node_modules`、`dist` 與 Mac 資訊檔，並包含 GitHub Pages 自動部署工作流。解壓縮後請將 **triploom 資料夾本身作為 Git 專案根目錄**，不要將 ZIP 檔直接上傳。

## 1. 建立 GitHub Repository

1. 登入 https://github.com/new。
2. Repository name：`triploom`（也可自訂）。
3. 如要公開展示程式碼與網站，選擇 Public。
4. 不要預先加入 README、.gitignore 或 License，避免首次 push 發生衝突。
5. 按 Create repository，複製 HTTPS repository URL。

## 2. 上傳原始碼（建議使用 VS Code）

VS Code 開啟解壓縮後的 triploom，選擇 Terminal → New Terminal，在專案根目錄依序執行：

```bash
git init
git add .
git commit -m "Initial Triploom project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/triploom.git
git push -u origin main
```

請把 YOUR_USERNAME 及 repository 名稱改成你的 GitHub 帳號和實際儲存庫名稱。若 Git 要求登入，依 GitHub 驗證流程或使用 GitHub Desktop 登入（GitHub 不接受一般帳號密碼作為 Git HTTPS 的驗證密碼）。

也可以透過 GitHub Desktop：新增本機 Repository，選擇解壓縮後的 triploom，Commit 後 Publish repository；若已在網頁建立 Repository，請使用上述終端機方法推送到現有 Repository。

如果採用 GitHub 網頁的 Add file → Upload files，請確認將資料夾內所有內容放在 repository 根目錄，而不是上傳 ZIP 或再多包一層 triploom。Mac Finder 按 Command + Shift + . 顯示隱藏檔，務必確保 `.github/workflows/deploy.yml` 與 `.gitignore` 也有上傳；若網頁無法保留隱藏資料夾，請改用 Git 或 GitHub Desktop。

## 3. 設定自動部署

在 Repository 的 Settings → Pages：
- Build and deployment → Source：選擇 **GitHub Actions**。

切換到 Repository 的 Actions，選擇 **Deploy Triploom to GitHub Pages**，點 Run workflow → Run workflow，分支選 main。若第一次 push 早於 Pages 設定而失敗，設定好 Pages 後重新執行工作流。

工作流會依序安裝套件、生成完整 GeoNames 城市搜尋索引、編譯網站並發佈 dist。成功後，Settings → Pages 或工作流部署結果將顯示實際網址，例如：

```
https://YOUR_USERNAME.github.io/triploom/
```

Vite 採相對基底路徑，Hash 路由適用 GitHub Pages 子目錄。未來將更新 commit 並 push 至 main，即會觸發重新部署。

## 4. 本機開發

建議 Node.js 22。

```bash
npm ci
npm run geo:setup
npm run dev
```

正式編譯與預覽：

```bash
npm run build
npm run preview
```

若 GeoNames 下載失敗，確認網路或稍後重試；本機也能手動下載 cities500.zip，再使用 README 的手動匯入指令。自動部署若無法生成城市索引，會在 Actions 顯示失敗而不是默默發布缺少該資料的版本。

注意：旅程資料與自行上傳的圖片依然存在使用者各自瀏覽器內，GitHub Pages 不提供登入、雲端同步或多人協作；本機 localhost 資料也不會自動搬到公開網址。天氣與匯率需外部 API 可用。

GeoNames 城市資料為 CC BY 4.0，來源和授權見 README。
