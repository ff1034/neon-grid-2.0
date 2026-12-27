# NEON GRID 2.0

第一人稱射擊。單人故事模式（規劃 12 章）加多人對戰，電腦和手機都能玩。目前第 1 章「雨巷訊號」可以從頭玩到尾，加上和機器人的小隊對抗。

**投擲物**：按住 G（煙霧彈）或 T（閃光彈）看落點，放開丟出；手機按住畫面上的按鈕。每個任務步驟和重生時補滿。手機可在「設定 → 按鍵位置」拖曳調整每顆按鍵的位置和大小。怕閃光的人可以在設定把「閃光強度」改成柔和。

## 執行

```bash
python serve.py
```

開 http://localhost:8820/ 。同一個 Wi-Fi 的手機開 `http://<電腦 IP>:8820/`。不需要安裝或建置。

## 文件

- `docs/01_DESIGN.md`：世界觀、角色、裝備、模式、手機操作原則
- `docs/02_STORY.md`：12 章劇本、三種結局、第 1 章完整對白
- `docs/03_ROADMAP.md`：里程碑與待決定事項

## 程式

| 檔案 | 內容 |
|---|---|
| `src/sim/geo.js` | 地形、移動、翻越、射線、自動找路 |
| `src/sim/data.js` | 武器、角色、敵人、難度的所有數值 |
| `src/sim/world.js` | 規則核心：射擊、技能、敵人 AI、任務、小隊對抗。沒有畫面程式碼，之後伺服器直接用同一份 |
| `src/levels/ch01.js`～`ch12.js` | 十二章的地形、敵人、任務、對話。**加關卡就是加一個這種檔案**，再到 `src/main.js` 的 `CHAPTERS` 登記 |
| `src/levels/build.js` | 排地形用的小工具：牆、坡道、平台、欄杆、道具 |
| `src/gfx/themes.js`、`themes2.js` | 各章的場景風格：地下電網、競技場、天空、熔岩、海岸、深海、空軌、總部、格網 |
| `src/gfx/mech.js` | 會動的東西：無人機、頭目、列車、電弧、閘門、水位、培養艙、輸送帶 |
| `src/gfx/` | 材質產生、關卡畫面、角色與槍模、特效 |
| `src/gfx/kit.js`、`props.js` | 場景零件：外牆、貨櫃、車、攤位、倉庫結構。大小全部取自關卡的碰撞方塊，改外觀不影響碰撞 |
| `src/gfx/synth.js`、`audio.js` | 音效合成、距離與遮蔽、殘響 |
| `src/gfx/gadgets.js` | 煙霧、閃光、相位衝刺特效 |
| `src/input.js` | 鍵鼠與觸控 |
| `docs/05_UPLOAD.md` | 上傳 GitHub、Cloudflare 自動同步的步驟 |
| `src/keys.js` | 手機按鍵的自訂位置與編輯畫面 |
| `src/hud.js`、`src/main.js` | 戰鬥介面、選單、流程 |
| `src/dev-bot.js` | 測試用自動玩家 |

任務步驟的種類：`reach`（抵達）、`clear`（清空）、`use`（互動）、`hold`（守住，可分波次）、`multi`（多個互動點）、`score`（累積擊倒）、`choice`（劇情抉擇）。步驟可加 `limit`（限時）、`water`（水位）、`phases`（頭目階段）、`ally`（隊友）、`escort`（護送）。

## 測試（需要 Node）

```bash
node tools/check-level.mjs
```
檢查出生點、敵人、道具是不是都走得到（`BAD at5` 是中繼站塔身，正常）。

```bash
node tools/playtest-sim.mjs
```
不開畫面，讓自動玩家用各種角色和難度打完整章，看會不會卡關、難度是否合理。

```bash
node tools/check.mjs ch05
node tools/playtest.mjs ch05 normal 3
```
第 2 章以後用這兩個：前者檢查位置走不走得到，後者自動通關 3 次。

快速看場景（不用打關）：開 `http://localhost:8820/?tour=3`，數字是章節。左右鍵換定點、WASD 飛行、H 隱藏按鈕；手機左半邊拖曳移動、右半邊轉視角。

```bash
node tools/fuzz-movement.mjs
```
隨機亂走、衝刺、翻越 3000 次，確認沒有會把玩家卡死的地方。**每加一張地圖都要跑**。

```bash
node tools/test-nades.mjs
```
煙霧彈與閃光彈的規則：落點、遮視線、致盲、不會卡進牆裡。

## 素材來源

- three.js r169（MIT）、Draco 解碼器（Apache 2.0）
- 人形骨架與動作：Quaternius Universal Animation Library（推定 CC0，依據見 `neon-grid-tpc/README.md`）
- 材質、地圖、音效都由程式產生。
- 角色（8 個）與武器（6 把）是自己用 Blender 腳本建的，見下方「角色與武器」。

## 角色與武器
- 看模型：開啟遊戲後把網址改成 `/viewer.html`，可以看八個角色的站、走、跑、射擊、換彈、倒下，以及四個角色的第一人稱手臂。
- 檔案：`models/<名稱>.glb` 給電腦（約 25,000 面、2048 貼圖），`<名稱>_low.glb` 給手機（約 8,000 面、1024 貼圖）；`anims.glb` 是全部角色共用的動作。
- 重建：`blender -b --factory-startup --python blender/chars.py -- seven`（武器用 `guns.py -- gun_pulse`），再跑 `node tools/pack-models.mjs seven` 壓縮進 `models/`。一個角色單獨烘焙大約幾分鐘。
- 持槍是程式即時算的（`src/gfx/actors.js` 的 `GUNS`、`HOLD`）：槍抵在肩前，雙手自動對到握把和護木，換槍不用重做動作。
- 人體骨架與動作來自 Quaternius 的 Universal Animation Library；衣服、裝備、義肢、武器都是自製。來源檔 `ual.glb` 裡的 `fly*` 動作授權不明，沒有輸出也沒有使用。**公開發布前請再確認一次該動作庫的授權頁。**
