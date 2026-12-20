# 《八十一道枷鎖》開發脈絡

## 專案架構與關鍵檔案
- 目錄：`/Users/roger/RogerGame/八十一道枷鎖/`（非 ES Module，傳統 `<script>` 載入）
- 核心：`index.html`（快取 `?v=20261216au`）、`css/style.css`、`js/data.js`、`js/audio.js`、`js/boss_vfx_sfx.js`、`js/world3d.js`、`js/entities3d.js`、`js/main.js`（~936KB）
- Git 部署：`/Users/roger/RogerGame/lazyfish-game/`（`main`，已推 `dc9dce4` / `shackles81-v1.0.0`）

## 已定案規格與核心參數
- 移速上限 `7.5×`；生命／能量回血設軟上限；血氣斬 30 次大成（10s 持續，冷卻 11s→22s）
- 渡劫九道雷劫：總傷 = 該階仙氣倍率（築基 `0.5×`、金丹 `1.0×`、元嬰 `1.5×`…）× 20；前 8 道 35%、第 9 道 65%，全程禁回血；護盾最多 9 道各減 50%
- 存檔 3 槽＋密碼鎖（`eighty_one_shackles_save_slots_v2`），**萬用密碼 `15208`**
- 秘境 Boss 無名殘魂（60,000 HP，露天劍冢 `r=84m`）獎勵【一劍開天】（基傷 `10×`、CD 30s、耗能 500、拉遠運鏡 `+29m`）
- 大河溺水 `-100 HP/s`、按 `H` 隨時上浮；水下 ↔ 青雲強制經碧波湧泉播放潛浮動畫

## 本輪已完成修改
- 存檔驗證加入萬用密碼 `15208`，不動既有存檔
- 整合 `js/boss_vfx_sfx.js` 至前五 Boss（刀疤劉、腐屍道人、血狼王、千面鬼悟空瞬移、毒寡婦蛛網／毒針／靈石引爆），投影縮放且靜音同步
- 實作【青雲宗・內門演武廣場】：敗趙無極後開啟 `z=-2112` 大門，左右設殿閣，中央由小隊長（HP 10,000／傷 500／青雲劍氣）教 20 名弟子練武；打任一人全員開戰，全清後恢復正常刷怪

## 待辦事項與未解問題
- 瀏覽器實測前五 Boss 特效縮放與內門廣場 21 人混戰手感
- 同步最新檔案並推送至 `lazyfish-game` GitHub Pages
- 後續開發青雲宗內門深處與新 Boss

## 開發慣例與禁忌
- **嚴禁對 `js/main.js` 用 `edit_file`**（>512KB 會截斷），一律以 Python 修改並驗證無截斷
- 無 `node`，一律用 macOS `jsc`（`checkSyntax`）驗語法
- 改動 JS/CSS 必遞增 `index.html` 的 `?v=20261216xx`
- 玩家面文案不可劇透隱藏主線
