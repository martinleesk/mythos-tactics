# 多人即時房間對戰架構評估（MULTIPLAYER-RFC）

> **對應 Issue**：#23（Phase 4）  
> **目標場景**：與親友輸入 6 碼房號開房對弈（2–8 人），保持前端零建置 GitHub Pages 靜態架構，並最大化複用現有 `src/engine/` 純邏輯引擎。

---

## 1. 候選方案客觀對比

| 維度 | 方案 A：Cloudflare Durable Objects / PartyKit（推薦） | 方案 B：WebRTC DataChannel（PeerJS / Trystero） | 方案 C：Supabase Realtime（Broadcast + Presence） |
| --- | --- | --- | --- |
| **權威伺服器防作弊** | ✅ 每個房間對應單一 Durable Object，可直接 `import` 現有 `src/engine/combat.js` 跑確定性結算 | ❌ 房主即主機（P2P），斷線即散局且易竄改狀態 | ⚠ 僅廣播訊息，無內建回合狀態機，仍須另寫 Edge Function |
| **香港／亞太延遲** | ✅ Cloudflare 香港邊緣節點（HKG），WebSocket RTT 通常 `< 25ms` | ⚠ NAT 穿透失敗時需自建 TURN 中繼伺服器 | ✅ 新加坡／東京節點，約 `40–70ms` |
| **免費額度與維運** | ✅ Cloudflare Workers 免費層每日 100,000 次請求；PartyKit 開發即開即用 | ✅ 幾乎零伺服器成本，但連線穩定度最差 | ✅ 免費層支援 200 並發連線 |
| **引擎複用度** | ✅ **100% 複用** `src/engine/`（因為已嚴格遵守零 DOM / 零 Three.js 分層） | ⚠ 僅房主端執行 | ❌ 需額外同步層 |

---

## 2. 推薦結論：Cloudflare Durable Objects（或 PartyKit）

1. **零重寫核心邏輯**：由於《諸神弈界》從 Phase 1 起便嚴格將 `src/engine/` 與 DOM / Three.js 徹底隔離，Cloudflare Worker / PartyKit 房間伺服器可直接載入 `simulateCombat()` 與 `economy.js`，並由伺服器派發統一的隨機種子（`rngSeed`）。
2. **極低頻寬消耗（確定性鎖步）**：自走棋備戰階段只需同步「布陣快照（`BOARD_SYNC`）」；進入戰鬥時伺服器廣播雙方陣容＋`rngSeed`，所有客戶端用同一份確定性 `createCombatSession` 播放 100% 一致的 3D 戰鬥動畫，無需每秒傳送 60 幀座標！
3. **斷線重連友好**：房間狀態常駐 Durable Object 記憶體，手機切換 App 或網路閃斷後，重新連入房號即可拉取 `ROOM_SNAPSHOT` 無縫續戰。

---

## 3. 已完成的前置基礎（本 PR 交付）
- `src/engine/roomProtocol.js`：純 JS 6 碼防混淆房號生成器、標準化房間訊息格式（`JOIN_ROOM`、`READY_TOGGLE`、`BOARD_SYNC`、`ROUND_START`、`ROOM_SNAPSHOT`）與嚴格訊息驗證器，附帶 `node --test` 單元測試。
- 下一步實際開通多人時，只需新增一個約 120 行的 Cloudflare Worker Durable Object 檔案並連接 `wss://<worker-domain>/room/<ROOM_CODE>` 即可上線，無須改動現有前端遊戲引擎。
