# 上傳 GitHub＋Cloudflare 自動同步

流程：**電腦改檔案 → `git push` 到 GitHub → Cloudflare 自動建置 → 網站更新**。第一次設定做一遍，之後只要三行指令。

## 第一次設定

### 1. 在 GitHub 建一個空的儲存庫
1. 登入 <https://github.com>，右上角 **＋ → New repository**。
2. 名稱填 `neon-grid-2.0`，選 **Private**（Cloudflare 可以讀私人儲存庫；選 Public 的話，別人會看到 12 章劇本）。
3. README、.gitignore、license **都不要加**，按 **Create repository**。

### 2. 把專案推上去
在 PowerShell 執行，`<你的帳號>` 換成你的 GitHub 帳號：

```powershell
cd C:\esp\neon-grid-2
git remote add origin https://github.com/<你的帳號>/neon-grid-2.0.git
git push -u origin main
```

第一次會跳出瀏覽器要你登入 GitHub，登入並允許即可。重新整理 GitHub 頁面，看到檔案就成功了。

### 3. 讓 Cloudflare 接上 GitHub
1. 登入 <https://dash.cloudflare.com>，進 **Workers & Pages → Create application**。
2. 選 **GitHub**，依畫面授權。建議選 **Only select repositories**，只勾 `neon-grid-2.0`。
3. 選 `neon-grid-2.0`，設定如下：

| 欄位 | 填什麼 |
| --- | --- |
| Worker／專案名稱 | `neon-grid-2-0`（要和 `wrangler.toml` 的 `name` 完全相同，否則建置會失敗） |
| Git branch | `main` |
| Build command | `node tools/build-site.mjs` |
| Deploy command | `npx wrangler deploy`（預設值） |
| Root directory | 不用改 |

4. 按 **Save and Deploy**。完成後會給一個 `https://neon-grid-2-0.<你的子網域>.workers.dev` 網址，電腦和手機都能玩。

## 之後每次更新

```powershell
cd C:\esp\neon-grid-2
git add -A
git commit -m "這次改了什麼"
git push
```

推上去之後 Cloudflare 會自動更新網站，不用再登入操作。

## 要知道的事
- 網站是**公開**的：有網址的人都能玩，也能看到遊戲程式碼和模型。但只包含 `dist/` 的內容，劇本文件、Blender 檔和 `dev-*` 測試工具不會上去。
- 更新後壞掉：在 Cloudflare 該專案的 **Deployments** 找到前一版，選 Rollback；再回來修程式。
- 建置失敗：在 **Deployments** 最下方的 **View build history** 看紀錄。最常見的原因是名稱不一致，或 Build command 沒填。
- 玩家的進度和設定存在瀏覽器裡，換網址（例如從 localhost 換到正式網址）會重新開始。
- 目前是純靜態網站，多人對戰仍是和機器人打；真人連線要另外做伺服器。
