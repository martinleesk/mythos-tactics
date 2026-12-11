# AGENTS.md — 諸神弈界 Mythos Tactics 開發與防抄襲規範

本文件為 `mythos-tactics` 所有 AI 代理與人類開發者的強制開發守則。

---

## 1. 技術棧與架構規範
- **零建置靜態網頁**：Vanilla ES Modules + HTML5 + CSS3 + Three.js（建議 vendored 於 `vendor/three/` 或固定版本 importmap），直接部署於 GitHub Pages（`/` + `.nojekyll`）。
- **核心模組分層（嚴格分離）**：
  - `src/data/`：純資料表（`heroes.js`、`synergies.js`、`altars.js`、`blessings.js`、`waves.js`）。
  - `src/engine/`：純 JS 遊戲狀態機（經濟、商店、升星、共鳴計算、六角尋路、自動戰鬥模擬）——**禁止存取 DOM 或 Three.js**，確保 `node --test` 100% 可測。
  - `src/render3d/`：Three.js 3D 競技場、英雄模型工廠、Shader、粒子與大招特效、鏡頭運鏡。
  - `src/audio/`：Web Audio API 合成音效引擎。
  - `src/ui/`：2D HUD、商店、備戰席、浮動血條、神諭三選一與行動端響應式樣式。
  - `test/`：Node.js 內建 `node --test` 自動化單元與戰鬥模擬測試。

---

## 2. 絕對紅線（Do-Not-Touch & 防抄襲條款）
1. **防抄襲零容忍**：
   - 嚴禁在程式碼、文案、註解、檔名或美術中引入任何《金鏟鏟之戰》《聯盟戰棋 TFT》《LOL》或其他商業遊戲的受保護角色名、技能名、羈絆名、裝備名、美術素材或音檔。
   - 所有神話角色須出自公領域神話，技能與數值皆為原創設計。
2. **效能預算（手機友善）**：
   - 單一 3D 棋子模型若使用 `.glb`，壓縮後不得超過 `300 KB`；`renderer.setPixelRatio` 上限鎖定為 `2`。
   - 每個 VFX 特效生命週期結束時**必須正確呼叫 `.dispose()` 釋放 Geometry 與 Material**，嚴禁記憶體洩漏。
3. **測試與邏輯保護**：
   - 所有經濟、升星、共鳴、戰鬥結算邏輯必須有對應 `node --test` 測試。
   - 每次提交前必須執行 `npm test` 且 100% 通過，禁止刪除或跳過既有測試。
4. **分支保護流程**：
   - **禁止直接 push 至 `main`**。所有變更必須走 `Issue → feature/fix/docs branch → npm test → Pull Request → 製作人審核後合併`。
