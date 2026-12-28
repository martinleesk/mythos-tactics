/**
 * 《諸神弈界 Mythos Tactics》主控程式
 * 串接 src/engine/（純邏輯）× src/render3d/（Three.js）× src/ui/（觸控 HUD）× src/audio/
 */

import * as THREE from 'three';
import { getHeroById } from './data/heroes.js';
import { rollMythicArtifact } from './data/relics.js';
import { getTacticianById } from './data/tacticians.js';
import { rollWorldEvent } from './data/worldEvents.js';
import { generateSymmetricAltars } from './data/altars.js';
import {
  createSeededRng,
  fetchGhostOpponent,
  getDailyChallengeKey,
  submitGhostSnapshot,
  submitLeaderboardRun,
} from './net/ghostClient.js';
import { WAVES } from './data/waves.js';
import {
  aggregateBlessingModifiers,
  applyBlessingToState,
  ascendBoardUnit,
  buyFromShop,
  buyShopCharm,
  buyXp,
  calculateInterest,
  calculateSynergies,
  claimCarouselOffer,
  createCombatSession,
  createInitialGameState,
  createTournamentState,
  deployFromBench,
  equipMaterialToUnit,
  equipRelicToUnit,
  forgeRelic,
  generateCarouselOffers,
  getCombatResult,
  getTournamentOpponent,
  getTournamentStandings,
  grantRandomMaterial,
  hexDistance,
  mirrorBoardForPvP,
  moveBoardUnit,
  recallToBench,
  rerollShop,
  rerollSingleBlessing,
  resolveTournamentRound,
  rollBlessingChoices,
  sellUnit,
  settleRoundEconomy,
  shouldTriggerBlessing,
  shouldTriggerCarousel,
  stepCombatTick,
  TICK_SEC,
  toggleShopLock,
  unequipAllItemsFromUnit,
} from './engine/index.js';
import { Arena3D, benchIndexToWorld, BOARD_COLS, BOARD_ROWS, hexToWorld } from './render3d/arena.js';
import { lerpAngle } from './render3d/animController.js';
import { Carousel3D } from './render3d/carousel.js';
import { createHeroMesh, disposeHeroMesh, setHeroHitFlash } from './render3d/heroFactory.js';
import { heroModelLoader } from './render3d/modelLoader.js';
import { Tactician3D } from './render3d/tactician.js';
import { VfxManager } from './render3d/vfx.js';
import { RoomClient } from './net/roomClient.js';
import { HudController } from './ui/hud.js';
import { LobbyController } from './ui/lobby.js';
import {
  loadCodex,
  recordBlessingChosen,
  recordHeroUnlocked,
  recordRelicForged,
  recordRunResult,
} from './ui/codex.js';
import { sfx } from './audio/sfx.js';
import { voice } from './audio/voice.js';

const container = document.getElementById('canvas-container');
const arena = new Arena3D(container);
const vfx = new VfxManager(arena.scene);
const tactician = new Tactician3D(arena.scene, localStorage.getItem('mythos_tactician') || 'jade_dragon');
const carousel3d = new Carousel3D(arena.scene);
const carouselBannerEl = document.getElementById('carousel-banner');
const carouselChipsEl = document.getElementById('carousel-chips');
const carouselTimerEl = document.getElementById('carousel-timer');

let carouselState = null; // { offers, remainingSec, claiming }
let pendingEquip = null; // { kind: 'material' | 'relic', index: number }
let pvpOpponentBoard = [];
let pvpOpponentName = '聯機對手';

const roomClient = new RoomClient({
  onSnapshot(players) {
    lobby.renderRoomPlayers(players);
    const other = players.find((p) => p.senderId !== roomClient.senderId);
    if (other) {
      pvpOpponentName = other.name || '聯機對手';
      if (Array.isArray(other.board) && other.board.length > 0) {
        pvpOpponentBoard = other.board;
      }
    }
  },
  onBoardSync({ board }) {
    if (Array.isArray(board) && board.length > 0) {
      pvpOpponentBoard = board;
      if (gameMode === 'pvp' && phase === 'prep') {
        rebuildPrepVisuals();
        hud.showToast(`🌐 已收到 ${pvpOpponentName} 的最新布陣！`, 1600);
      }
    }
  },
  onStatus(msg) {
    lobby.setRoomStatus(msg);
  },
});

const PREP_DURATION_SEC = 30;
const prepTimerEl = document.getElementById('prep-timer-badge');
let prepCountdown = PREP_DURATION_SEC;

let state = null;
let gameMode = 'trial'; // 'trial' | 'tournament'
let tournament = null;
let spectatingAiId = null;
let cinematicEnabled = true;
let altars = [];
let phase = 'prep'; // 'prep' | 'combat' | 'ended'
let selection = null;
let combatSession = null;
let combatAccumulator = 0;
let combatSpeed = 1;
let activeWorldEvent = null;
let activeGhostOpponent = null;
const worldEventPillEl = document.getElementById('world-event-pill');

function getActivePlayerName() {
  try {
    const raw = localStorage.getItem('mythos_auth_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.username) return parsed.username;
    }
  } catch {}
  return '神話弈師';
}

async function refreshGhostOpponentForStage(stage) {
  if (gameMode !== 'ghost') {
    activeGhostOpponent = null;
    return;
  }
  activeGhostOpponent = null;
  const ghost = await fetchGhostOpponent({ stage, excludePlayer: getActivePlayerName() });
  if (gameMode !== 'ghost' || state.round !== stage || phase !== 'prep') return;
  if (ghost) {
    activeGhostOpponent = ghost;
    rebuildPrepVisuals();
    refreshUI();
    hud.showToast(`👻 已秒配全球真人幽靈對手：${ghost.playerName}（第 ${stage} 關）`, 2400);
  }
} // 1x | 2x
let lastCombatSummary = [];
let deferredInstallPrompt = null;

// 預載輕量 .glb manifest（載入完成後立即替換場上已生成英雄，無 .glb 時無縫降級）
heroModelLoader.init().then(() => {
  if (phase === 'prep' && state) {
    rebuildPrepVisuals();
  }
});

// 註冊 PWA Service Worker 與離線安裝提示
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const installBtn = document.getElementById('install-btn');
  if (installBtn) installBtn.classList.remove('hidden');
});

// 場上 3D 棋子實例 Map<visualId, { mesh, targetPos, unitRef }>
const unitVisuals = new Map();

function clearUnitVisuals() {
  for (const v of unitVisuals.values()) {
    arena.scene.remove(v.mesh);
    disposeHeroMesh(v.mesh);
  }
  unitVisuals.clear();
}

function getCurrentWave() {
  if (gameMode === 'pvp') {
    const mirrored = pvpOpponentBoard.length > 0
      ? mirrorBoardForPvP(pvpOpponentBoard)
      : WAVES[Math.min(state.round - 1, WAVES.length - 1)].units;
    return {
      stage: state.round,
      name: `🌐 聯機對戰 ${pvpOpponentName}`,
      dropMaterial: state.round % 2 === 1,
      units: mirrored,
    };
  }
  if (gameMode === 'tournament' && tournament) {
    const targetId = spectatingAiId ?? tournament.currentOpponentId;
    const ai = tournament.players.find((p) => p.id === targetId) ?? getTournamentOpponent(tournament);
    return {
      stage: tournament.round,
      name: ai ? `對戰 ${ai.name}` : '錦標賽',
      dropMaterial: tournament.round % 2 === 1,
      units: ai?.board ?? [],
    };
  }
  if (spectatingAiId && gameMode === 'trial') {
    const scoutMap = {
      ai_eastern: [{ heroId: 'sun_wukong', row: 2, col: 3, star: 2 }, { heroId: 'nezha', row: 3, col: 2, star: 1 }, { heroId: 'pangu', row: 3, col: 4, star: 1 }],
      ai_greek: [{ heroId: 'athena', row: 3, col: 3, star: 2 }, { heroId: 'zeus', row: 0, col: 5, star: 1 }, { heroId: 'apollo', row: 0, col: 1, star: 1 }],
      ai_norse: [{ heroId: 'thor', row: 3, col: 2, star: 2 }, { heroId: 'valkyrie', row: 3, col: 4, star: 1 }, { heroId: 'odin', row: 0, col: 3, star: 1 }],
      ai_egyptian: [{ heroId: 'anubis', row: 3, col: 3, star: 2 }, { heroId: 'horus', row: 0, col: 1, star: 1 }, { heroId: 'osiris', row: 0, col: 5, star: 1 }],
      ai_japanese: [{ heroId: 'orochi', row: 3, col: 2, star: 2 }, { heroId: 'susanoo', row: 3, col: 4, star: 1 }, { heroId: 'amaterasu', row: 0, col: 3, star: 1 }],
      ai_vanguard: [{ heroId: 'nezha', row: 3, col: 1, star: 2 }, { heroId: 'sun_wukong', row: 3, col: 3, star: 2 }, { heroId: 'thor', row: 3, col: 5, star: 1 }],
      ai_oracle: [{ heroId: 'nine_tailed_fox', row: 0, col: 1, star: 2 }, { heroId: 'zeus', row: 0, col: 3, star: 1 }, { heroId: 'ra', row: 0, col: 5, star: 1 }],
      ai_sea: [{ heroId: 'poseidon', row: 3, col: 2, star: 2 }, { heroId: 'athena', row: 3, col: 4, star: 2 }, { heroId: 'tsukuyomi', row: 0, col: 3, star: 1 }],
      ai_shadow: [{ heroId: 'loki', row: 1, col: 1, star: 2 }, { heroId: 'anubis', row: 3, col: 3, star: 2 }, { heroId: 'tsukuyomi', row: 0, col: 5, star: 1 }],
    };
    return {
      stage: state.round,
      name: '👁 偵察對手陣容',
      dropMaterial: false,
      units: scoutMap[spectatingAiId] ?? WAVES[Math.min(state.round - 1, WAVES.length - 1)].units,
    };
  }
  if (gameMode === 'ghost' && activeGhostOpponent?.mirroredUnits?.length > 0) {
    return {
      stage: state.round,
      name: `👻 真人幽靈 · ${activeGhostOpponent.playerName}`,
      dropMaterial: state.round % 2 === 1,
      units: activeGhostOpponent.mirroredUnits,
    };
  }
  const idx = Math.min(state.round - 1, WAVES.length - 1);
  return WAVES[idx];
}

function buildHeroWithOptionalGlb(opts) {
  const mesh = createHeroMesh(opts);
  if (heroModelLoader.hasGlbFor(opts.heroId)) {
    if (!heroModelLoader.attachCachedModelIfReady(mesh, opts.heroId)) {
      heroModelLoader.preloadHero(opts.heroId).then((loaded) => {
        if (loaded) heroModelLoader.attachCachedModelIfReady(mesh, opts.heroId);
      });
    }
  }
  return mesh;
}

function makeVisualRecord(mesh, pos, unitRef) {
  return {
    mesh,
    targetPos: pos.clone(),
    targetYaw: mesh.rotation.y,
    unitRef,
    lungeTimer: 0,
    lungeDir: new THREE.Vector3(),
    castTimer: 0,
    hitFlashTimer: 0,
    hitFlashing: false,
    deathTimer: 0,
    dying: false,
  };
}

function spawnBench3DVisuals() {
  // 在南側 8 座 3D 鎏金備戰石台上顯示真實 3D 備戰英雄（備戰與開戰皆可見）
  for (let i = 0; i < state.bench.length; i += 1) {
    const unit = state.bench[i];
    if (!unit) continue;
    const hero = getHeroById(unit.heroId);
    const mesh = buildHeroWithOptionalGlb({
      heroId: hero.id,
      pantheon: hero.pantheon,
      star: unit.star,
      side: 'player',
      ascended: Boolean(unit.ascended),
    });
    const pos = benchIndexToWorld(i);
    mesh.position.copy(pos);
    arena.scene.add(mesh);

    unitVisuals.set(`bench_${i}`, makeVisualRecord(mesh, pos, {
      id: `bench_${i}`,
      name: hero.name,
      pantheon: hero.pantheon,
      star: unit.star,
      items: unit.items ?? [],
      side: 'player',
      isBench: true,
      benchIndex: i,
      alive: true,
      hp: hero.maxHp,
      maxHp: hero.maxHp,
      shield: 0,
      mana: hero.startMana,
      maxMana: hero.maxMana,
    }));
  }
}

function rebuildPrepVisuals() {
  clearUnitVisuals();
  spawnBench3DVisuals();

  // 玩家己方棋子
  for (const unit of state.board) {
    const hero = getHeroById(unit.heroId);
    const mesh = buildHeroWithOptionalGlb({
      heroId: hero.id,
      pantheon: hero.pantheon,
      star: unit.star,
      side: 'player',
      ascended: Boolean(unit.ascended),
    });
    const pos = hexToWorld(unit.row, unit.col);
    mesh.position.copy(pos);
    arena.scene.add(mesh);

    unitVisuals.set(`prep_p_${unit.instanceId}`, makeVisualRecord(mesh, pos, {
      id: `prep_p_${unit.instanceId}`,
      name: hero.name,
      pantheon: hero.pantheon,
      star: unit.star,
      items: unit.items ?? [],
      side: 'player',
      alive: true,
      hp: hero.maxHp,
      maxHp: hero.maxHp,
      shield: 0,
      mana: hero.startMana,
      maxMana: hero.maxMana,
    }));
  }

  // 預覽本關敵軍陣容（含第 5、10 關巨型首領）
  const wave = getCurrentWave();
  wave.units.forEach((enemy, idx) => {
    const hero = getHeroById(enemy.heroId);
    const mesh = buildHeroWithOptionalGlb({
      heroId: hero.id,
      pantheon: hero.pantheon,
      star: enemy.star ?? 1,
      side: 'enemy',
      isBossUnit: Boolean(enemy.isBossUnit),
    });
    const pos = hexToWorld(enemy.row, enemy.col);
    mesh.position.copy(pos);
    arena.scene.add(mesh);

    unitVisuals.set(`prep_e_${idx}`, makeVisualRecord(mesh, pos, {
      id: `prep_e_${idx}`,
      name: enemy.isBossUnit ? `【首領】${hero.name}` : hero.name,
      pantheon: hero.pantheon,
      star: enemy.star ?? 1,
      isBossUnit: Boolean(enemy.isBossUnit),
      side: 'enemy',
      alive: true,
      hp: Math.round(hero.maxHp * (enemy.bossHpMult ?? 1)),
      maxHp: Math.round(hero.maxHp * (enemy.bossHpMult ?? 1)),
      shield: 0,
      mana: hero.startMana,
      maxMana: hero.maxMana,
    }));
  });
}

function rebuildCombatVisuals() {
  clearUnitVisuals();
  spawnBench3DVisuals();
  for (const unit of combatSession.allUnits) {
    const mesh = buildHeroWithOptionalGlb({
      heroId: unit.heroId,
      pantheon: unit.pantheon,
      star: unit.star,
      side: unit.side,
      isBossUnit: Boolean(unit.isBossUnit),
    });
    const pos = hexToWorld(unit.row, unit.col);
    mesh.position.copy(pos);
    arena.scene.add(mesh);
    unitVisuals.set(unit.id, makeVisualRecord(mesh, pos, unit));
  }
}

function buildTrialStandings() {
  const playerName = typeof lobby !== 'undefined' && lobby?.getPlayerName ? lobby.getPlayerName() : '你（弈師）';
  const r = state?.round ?? 1;
  const rivals = [
    { id: 'ai_eastern', name: '天庭劍尊', hp: Math.max(0, 100 - Math.max(0, r - 2) * 9) },
    { id: 'ai_greek', name: '奧林匹斯智者', hp: Math.max(0, 100 - Math.max(0, r - 1) * 11) },
    { id: 'ai_norse', name: '阿斯嘉特狂戰', hp: Math.max(0, 100 - Math.max(0, r - 2) * 10) },
    { id: 'ai_egyptian', name: '太陽大祭司', hp: Math.max(0, 100 - Math.max(0, r - 3) * 8) },
    { id: 'ai_japanese', name: '高天原陰陽師', hp: Math.max(0, 100 - Math.max(0, r - 1) * 12) },
    { id: 'ai_vanguard', name: '破陣猛將', hp: Math.max(0, 100 - Math.max(0, r - 2) * 13) },
    { id: 'ai_oracle', name: '星界神諭者', hp: Math.max(0, 100 - Math.max(0, r - 3) * 9) },
    { id: 'ai_sea', name: '滄海神皇', hp: Math.max(0, 100 - Math.max(0, r - 2) * 11) },
    { id: 'ai_shadow', name: '冥界裁決者', hp: Math.max(0, 100 - Math.max(0, r - 1) * 10) },
  ].map((p) => ({ ...p, alive: p.hp > 0, isHuman: false }));
  const human = { id: 'human', name: playerName, hp: state?.playerHp ?? 100, alive: (state?.playerHp ?? 100) > 0, isHuman: true };
  return [human, ...rivals].sort((a, b) => b.hp - a.hp);
}

function refreshUI() {
  const synergies = calculateSynergies(state.board);
  const currentWave = getCurrentWave();
  hud.renderState({
    state,
    phase,
    totalStages: WAVES.length,
    synergies,
    altars,
    selection,
    mode: gameMode,
    pendingEquip,
    wave: currentWave,
  });
  hud.renderTournament({
    visible: true,
    standings: gameMode === 'tournament' && tournament
      ? getTournamentStandings(tournament)
      : buildTrialStandings(),
    opponentId: gameMode === 'tournament' ? (tournament?.currentOpponentId ?? null) : null,
    spectatingId: spectatingAiId,
  });

  const selectedHexKey = selection?.source === 'board'
    ? `${selection.row},${selection.col}`
    : null;
  let rangeHexKeys = null;
  if (phase === 'prep' && selection?.source === 'board' && selection.unit) {
    const hero = getHeroById(selection.unit.heroId);
    if (hero) {
      rangeHexKeys = new Set();
      for (let r = 0; r < BOARD_ROWS; r += 1) {
        for (let c = 0; c < BOARD_COLS; c += 1) {
          if (hexDistance(selection.row, selection.col, r, c) <= hero.range) {
            rangeHexKeys.add(`${r},${c}`);
          }
        }
      }
    }
  }
  if (phase === 'prep' && selection?.source === 'board' && selection.unit) {
    hud.showHeroInspector({
      heroId: selection.unit.heroId,
      star: selection.unit.star,
      items: selection.unit.items ?? [],
      side: 'player',
      instanceId: selection.unit.instanceId,
      removers: state.removers ?? 0,
      ascended: Boolean(selection.unit.ascended),
      canAscend: Boolean(state.ascensionAvailable),
    });
  } else if (phase !== 'prep') {
    hud.hideHeroInspector();
  }

  arena.setSelectionState({
    selectedHexKey,
    highlightPlayerHalf: phase === 'prep' && (Boolean(selection) || Boolean(pendingEquip)),
    rangeHexKeys,
  });
  arena.setInterestCount(calculateInterest(state.gold, state.interestCap ?? 5));
  arena.setCombatVisualMode(phase === 'combat' || phase === 'carousel');
  tactician.setWinStreak(state.winStreak ?? 0);
}

function closeCarouselUI() {
  carousel3d.close();
  arena.setCarouselStageMode(false);
  carouselState = null;
  carouselBannerEl?.classList.add('hidden');
}

function snapshotHeroWorldPositions(heroId) {
  const positions = [];
  if (!heroId || !state) return positions;
  for (const u of state.board) {
    if (u.heroId === heroId) positions.push(hexToWorld(u.row, u.col));
  }
  for (let i = 0; i < state.bench.length; i += 1) {
    const u = state.bench[i];
    if (u && u.heroId === heroId) positions.push(benchIndexToWorld(i));
  }
  return positions;
}

function triggerStarUpCelebration(upgrades, prePositions = []) {
  if (!upgrades || upgrades.length === 0) return;
  sfx.playStarUp();
  for (const up of upgrades) {
    const hero = getHeroById(up.heroId);
    const onBoard = state.board.find((u) => u.instanceId === up.instanceId);
    const benchIdx = onBoard ? -1 : state.bench.findIndex((u) => u && u.instanceId === up.instanceId);
    const anchorPos = onBoard
      ? hexToWorld(onBoard.row, onBoard.col)
      : benchIdx >= 0
        ? benchIndexToWorld(benchIdx)
        : new THREE.Vector3(0, 0, 2.2);

    const sources = prePositions.filter((p) => p.distanceTo(anchorPos) > 0.25);
    vfx.spawnStarUpConverge({
      anchorPos,
      sourcePositions: sources,
      star: up.newStar,
      onImpact: () => {
        arena.triggerShake(up.newStar >= 3 ? 0.34 : 0.22, up.newStar >= 3 ? 0.35 : 0.24);
      },
    });
    if (up.newStar >= 3) {
      arena.triggerCinematicFocus(anchorPos, 1.45);
      arena.triggerUltSpotlight(anchorPos, 0xfde047, 0.85);
      hud.showBattleBanner(`傳說降臨 · ${hero.name} III`, '三合一神格圓滿升階', 'gold', 1750);
    } else {
      hud.showBattleBanner(`${hero.name} 進階 ${up.newStar}★`, '三合一神魂匯聚爆發', 'gold', 1250);
    }
    hud.showToast(`✨ 神格升階！${hero.name} 進階至 ${up.newStar}★！`, 2400);
  }
}

function handleClaimCarouselOffer(offer) {
  if (!carouselState || carouselState.claiming || !offer) return;
  carouselState.claiming = true;

  const slotWorld = carousel3d.getSlotWorldPos(offer.slotIndex);
  const prePositions = snapshotHeroWorldPositions(offer.heroId);
  tactician.moveTo(slotWorld);
  tactician.triggerCelebrate();
  vfx.spawnStarUpPillar(slotWorld, 3);
  sfx.playStarUp();

  const res = claimCarouselOffer(state, offer);
  if (res.ok) {
    recordHeroUnlocked(offer.heroId);
    hud.showToast(
      `✨ 選秀搶奪成功！獲得【${offer.heroName}】＋神材【${offer.materialIcon}${offer.materialName}】`,
      2600
    );
  }

  setTimeout(() => {
    closeCarouselUI();
    tactician.returnHome();
    phase = 'prep';
    prepCountdown = PREP_DURATION_SEC;
    rebuildPrepVisuals();
    refreshUI();
    if (res.ok && res.upgrades?.length > 0) {
      triggerStarUpCelebration(res.upgrades, [...prePositions, slotWorld]);
    }
  }, 550);
}

function maybeTriggerCarouselDraft() {
  if (!state) return false;
  if (!Array.isArray(state.triggeredCarouselStages)) state.triggeredCarouselStages = [];
  if (!shouldTriggerCarousel(state.round, state.triggeredCarouselStages)) return false;

  state.triggeredCarouselStages.push(state.round);
  const offers = generateCarouselOffers(state.round);
  phase = 'carousel';
  selection = null;
  clearUnitVisuals();
  spawnBench3DVisuals();
  arena.setCarouselStageMode(true);
  carousel3d.open(offers, buildHeroWithOptionalGlb);
  carouselState = { offers, remainingSec: 15, claiming: false };

  if (carouselChipsEl) {
    carouselChipsEl.innerHTML = '';
    for (const offer of offers) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'carousel-chip';
      btn.innerHTML = `
        <img src="./assets/portraits/${offer.heroId}.jpg" alt="${offer.heroName}" />
        <div class="carousel-chip-meta">
          <strong>${offer.heroName}</strong>
          <small>${offer.materialIcon} ${offer.materialName}</small>
        </div>
      `;
      btn.addEventListener('click', () => handleClaimCarouselOffer(offer));
      carouselChipsEl.appendChild(btn);
    }
  }
  if (carouselTimerEl) carouselTimerEl.textContent = '15s';
  carouselBannerEl?.classList.remove('hidden');
  refreshUI();
  return true;
}

function maybeTriggerOracleBlessing() {
  if (!shouldTriggerBlessing(state.round, state.triggeredBlessingStages)) return;
  state.triggeredBlessingStages.push(state.round);
  const choices = rollBlessingChoices(state.blessings);
  if (choices.length === 0) return;

  hud.showBlessingModal(
    choices,
    (blessingId) => {
      const res = applyBlessingToState(state, blessingId);
      if (res.ok) {
        sfx.playStarUp();
        recordBlessingChosen(blessingId);
        hud.showToast(`✨ 獲得神諭賜福：${res.blessing.name}！`, 2600);
        refreshUI();
      }
    },
    (currentChoices, slotIdx) => {
      const res = rerollSingleBlessing(currentChoices, slotIdx, state.blessings);
      if (!res.ok) {
        hud.showToast('目前無更多可替換賜福', 1400);
        return null;
      }
      sfx.playReroll();
      hud.showToast(`↻ 已免費刷新為：${res.replacement.name}`, 1600);
      return res.choices;
    }
  );
}

function reportRunToLeaderboard({ victory, stage }) {
  const payload = {
    playerName: getActivePlayerName(),
    tacticianId: tactician.tacticianId,
    mode: gameMode,
    stage,
    victory,
    hpLeft: state.playerHp ?? 0,
    board: state.board,
  };
  submitLeaderboardRun({ ...payload, boardKey: 'global' });
  if (gameMode === 'daily') {
    submitLeaderboardRun({ ...payload, boardKey: getDailyChallengeKey() });
  }
}

function startNewMatch({ triggerCarousel = false } = {}) {
  vfx.clearAll();
  closeCarouselUI();
  const dailySeedKey = gameMode === 'daily' ? getDailyChallengeKey() : null;
  const matchRng = dailySeedKey ? createSeededRng(`mythos-daily-${dailySeedKey}`) : Math.random;
  state = createInitialGameState({ rng: matchRng, poolMode: matchPoolMode });
  state.level = 2; // 首關直接支援 2 名英雄上場，加速爽感
  state.triggeredCarouselStages = [];

  // 隨機降臨本局「世界奇觀法則（Mythic World Event）」＋套用守護靈開局天賦
  activeWorldEvent = rollWorldEvent(matchRng);
  const guardian = getTacticianById(tactician.tacticianId);
  const gPerk = guardian?.perk ?? {};
  const wEff = activeWorldEvent?.effect ?? {};

  if (gPerk.startGoldBonus) state.gold += gPerk.startGoldBonus;
  if (gPerk.interestCapBonus) state.interestCap = (state.interestCap ?? 5) + gPerk.interestCapBonus;
  if (wEff.startGold) state.gold += wEff.startGold;
  if (wEff.grantSeal) state.materials.push('mythic_seal');
  if (wEff.bonusMaterials) {
    for (let i = 0; i < wEff.bonusMaterials; i += 1) grantRandomMaterial(state);
  }
  if (wEff.bonusRemovers) state.removers = (state.removers ?? 1) + wEff.bonusRemovers;
  if (wEff.startFreeRerolls) state.freeRerolls = (state.freeRerolls ?? 0) + wEff.startFreeRerolls;

  if (worldEventPillEl && activeWorldEvent) {
    worldEventPillEl.textContent = `${activeWorldEvent.icon} ${activeWorldEvent.name}`;
    worldEventPillEl.title = `世界奇觀【${activeWorldEvent.name}】：${activeWorldEvent.desc}｜守護靈【${guardian.name}·${guardian.perkName}】：${guardian.perkDesc}`;
  }

  // 開局贈送 1 件基礎神材，方便玩家提早體驗神器鍛造
  grantRandomMaterial(state, { rng: matchRng });
  const altarCount = Math.max(2, wEff.altarCount ?? 2) + (gPerk.extraAltarCount ?? 0);
  altars = generateSymmetricAltars({ count: Math.min(4, altarCount), rng: matchRng });
  phase = 'prep';
  prepCountdown = PREP_DURATION_SEC;
  selection = null;
  spectatingAiId = null;
  combatSession = null;
  lastCombatSummary = [];
  tournament = gameMode === 'tournament' ? createTournamentState() : null;
  tactician.returnHome();

  arena.setAltars(altars);
  if (triggerCarousel && maybeTriggerCarouselDraft()) {
    hud.renderDpsMeter([]);
    return;
  }
  rebuildPrepVisuals();
  refreshUI();
  hud.renderDpsMeter([]);
  if (gameMode === 'ghost') {
    refreshGhostOpponentForStage(state.round);
  }
  hud.showToast(
    `${activeWorldEvent.icon} 世界奇觀【${activeWorldEvent.name}】降臨！${activeWorldEvent.desc}（守護靈天賦：${guardian.perkName}）`,
    3600
  );
}

function handleStartBattle() {
  if (phase !== 'prep' || state.board.length === 0) return;
  if (gameMode === 'pvp' && roomClient.connected) {
    roomClient.syncBoard(state.board);
    roomClient.triggerRoundStart(state.round);
  }
  selection = null;
  spectatingAiId = null;
  phase = 'combat';
  combatAccumulator = 0;

  // 非同步上傳本關陣容快照至 Cloudflare SQLite 全球幽靈池（不阻塞開戰）
  submitGhostSnapshot({
    stage: state.round,
    playerName: getActivePlayerName(),
    tacticianId: tactician.tacticianId,
    board: state.board,
  });

  const wave = getCurrentWave();
  combatSession = createCombatSession({
    playerUnits: state.board,
    enemyUnits: wave.units,
    altars,
    playerBlessings: state.blessings,
    tacticianId: tactician.tacticianId,
    worldEventId: activeWorldEvent?.id ?? null,
    activeCharmId: state.activeCharmId ?? null,
  });

  rebuildCombatVisuals();
  // 原創「飛升神恩光鏈」：開戰時向相鄰隊友綻放鎏金能量連線
  if (combatSession.ascensionLinks?.length > 0) {
    const linkPairs = combatSession.ascensionLinks
      .map((lk) => {
        const fv = unitVisuals.get(lk.fromId);
        const tv = unitVisuals.get(lk.toId);
        return fv && tv ? { from: fv.mesh.position.clone(), to: tv.mesh.position.clone() } : null;
      })
      .filter(Boolean);
    if (linkPairs.length > 0) vfx.spawnAscensionLinks(linkPairs);
  }
  sfx.setBgmMode('combat');
  hud.setShopCollapsed(true); // 開戰自動收起商店，讓出完整 3D 戰場視野
  refreshUI();
  hud.renderDpsMeter(combatSession.allUnits);

  // 階段 C：4 神系羈絆開戰觸發「神域領域降臨」——整座 3D 天空與光影實時切換至該神系領域
  const activeSynergies = calculateSynergies(state.board);
  const domainEntry = Object.entries(activeSynergies.pantheons).find(([, s]) => s.count >= 4);

  // 巨型首領開戰時觸發動態運鏡特寫與史詩橫幅
  const bossUnit = combatSession.eUnits.find((u) => u.isBossUnit);
  if (bossUnit) {
    arena.triggerCinematicFocus(hexToWorld(bossUnit.row, bossUnit.col), 1.5);
    hud.showBattleBanner('首領降臨', `第 ${state.round} 關 · ${wave.name}`, 'boss', 1550);
  } else if (domainEntry) {
    const [pantheonKey, synInfo] = domainEntry;
    arena.setTheme(pantheonKey);
    arena.triggerShake(0.24, 0.3);
    vfx.spawnStarUpPillar(new THREE.Vector3(0, 0, 0), 3);
    hud.showBattleBanner(`神域領域降臨 · ${synInfo.name}`, `4 神裔共鳴覺醒 · 第 ${state.round} 關`, 'gold', 1550);
  } else {
    hud.showBattleBanner(
      gameMode === 'tournament' ? '錦標賽對決' : '諸神對決',
      `第 ${state.round} 關 · ${wave.name}`,
      'gold',
      1150
    );
  }
  hud.showToast(
    gameMode === 'tournament' ? `${wave.name} 開戰！` : `第 ${state.round} 關「${wave.name}」開戰！`,
    1800
  );
}

function finishCombatRound() {
  const result = getCombatResult(combatSession);
  const won = result.winner === 'player';
  const clearedWave = getCurrentWave();
  lastCombatSummary = result.summary;
  hud.renderDpsMeter(lastCombatSummary);

  if (won) {
    sfx.playVictory();
    tactician.triggerCelebrate();
    // 獲勝時小靈獸向敵方發射璀璨神光扣血衝擊波
    vfx.spawnAttack({
      from: tactician.getPosition(),
      to: new THREE.Vector3(0, 0.5, -5.2),
      ranged: true,
      crit: true,
      heroId: 'sun_wukong',
    });
  } else {
    sfx.playDefeat();
    tactician.triggerHurt();
    vfx.spawnAttack({
      from: new THREE.Vector3(0, 0.8, -5.2),
      to: tactician.getPosition(),
      ranged: true,
      crit: true,
      heroId: 'orochi',
    });
  }

  if (won && (clearedWave?.isBoss || clearedWave?.stage === 3)) {
    const art = rollMythicArtifact(matchRng ?? Math.random);
    if (art) {
      if (!Array.isArray(state.relics)) state.relics = [];
      state.relics.push(art.id);
      recordRelicForged(art.id);
      sfx.playAscend();
      hud.showToast(`🎁 首領／秘寶掉落高級聖遺物：【${art.name}】（${art.desc}）`, 3200);
    }
  }

  if (result.babylonBonusGold > 0) {
    state.gold += result.babylonBonusGold;
    hud.showToast(`👑 古巴比倫天門寶庫：本局擊殺額外獲得 +${result.babylonBonusGold} 聖幣！`, 2400);
  }

  if (gameMode === 'tournament' && tournament) {
    const tRes = resolveTournamentRound(tournament, {
      playerWon: won,
      playerDamageTaken: result.playerDamageTaken,
      remainingPlayerUnits: result.remainingPlayers,
      altars,
    });
    state.playerHp = tRes.humanHp;

    if (tRes.finished) {
      phase = 'ended';
      const isChamp = tRes.humanPlacement === 1;
      recordRunResult({ stage: state.round, cleared: isChamp });
      refreshUI();
      reportRunToLeaderboard({ victory: isChamp, stage: state.round });
      if (isChamp) vfx.spawnVictoryFireworks(0xfacc15);
      lobby.renderEndgameSummary({
        board: state.board,
        combatSummary: lastCombatSummary,
        mode: 'tournament',
        victory: isChamp,
        stage: state.round,
        placement: tRes.humanPlacement,
      });
      lobby.playWinnerMoment({
        victory: isChamp,
        board: state.board,
        combatSummary: lastCombatSummary,
        stage: state.round,
        onComplete: () => hud.showEndgame({
          victory: isChamp,
          stage: `第 ${tRes.humanPlacement ?? '?'} 名（共 ${state.round} 回合）`,
        }),
      });
      return;
    }
  } else {
    if (!won) {
      state.playerHp = Math.max(0, state.playerHp - result.playerDamageTaken);
    }

    if (state.playerHp <= 0) {
      phase = 'ended';
      recordRunResult({ stage: state.round, cleared: false });
      reportRunToLeaderboard({ victory: false, stage: state.round });
      refreshUI();
      lobby.renderEndgameSummary({
        board: state.board,
        combatSummary: lastCombatSummary,
        mode: 'trial',
        victory: false,
        stage: state.round,
      });
      lobby.playWinnerMoment({
        victory: false,
        board: state.board,
        combatSummary: lastCombatSummary,
        stage: state.round,
        onComplete: () => hud.showEndgame({ victory: false, stage: state.round }),
      });
      return;
    }

    if (won && state.round >= WAVES.length) {
      phase = 'ended';
      recordRunResult({ stage: WAVES.length, cleared: true });
      reportRunToLeaderboard({ victory: true, stage: WAVES.length });
      refreshUI();
      vfx.spawnVictoryFireworks(0xfacc15);
      lobby.renderEndgameSummary({
        board: state.board,
        combatSummary: lastCombatSummary,
        mode: 'trial',
        victory: true,
        stage: WAVES.length,
      });
      lobby.playWinnerMoment({
        victory: true,
        board: state.board,
        combatSummary: lastCombatSummary,
        stage: WAVES.length,
        onComplete: () => hud.showEndgame({ victory: true, stage: WAVES.length }),
      });
      return;
    }
  }

  let dropMsg = '';
  if (clearedWave.dropMaterial) {
    const mat = grantRandomMaterial(state);
    dropMsg = ` · 掉落神材【${mat.icon}${mat.name}】`;
  }
  let pveBonusMsg = '';
  if (won && clearedWave.isPve && clearedWave.bonusGold) {
    state.gold += clearedWave.bonusGold;
    pveBonusMsg = ` · 野怪賞金 +${clearedWave.bonusGold}`;
  }

  const blessingMods = aggregateBlessingModifiers(state.blessings, {
    tacticianId: tactician.tacticianId,
    worldEventId: activeWorldEvent?.id ?? null,
  });
  if (blessingMods.goldPerRound > 0) {
    state.gold += blessingMods.goldPerRound;
  }
  const income = settleRoundEconomy(state, {
    won,
    freeRerollBonus: blessingMods.freeRerollPerRound,
  });

  phase = 'prep';
  prepCountdown = PREP_DURATION_SEC;
  combatSession = null;
  sfx.setBgmMode('prep');

  if (maybeTriggerCarouselDraft()) {
    hud.showToast(
      `✨ 進入第 ${state.round} 關「諸神祭壇選秀」！點擊中央旋轉神祇搶先招募`,
      2800
    );
    return;
  }

  rebuildPrepVisuals();
  refreshUI();
  if (gameMode === 'ghost') {
    refreshGhostOpponentForStage(state.round);
  }

  if (won) {
    const streak = state.winStreak ?? 0;
    hud.showBattleBanner(
      clearedWave.isPve
        ? `野怪討伐成功 · ${clearedWave.roundCode}`
        : streak >= 2
          ? `${streak} 連勝勢不可擋`
          : '戰鬥勝利',
      `+${income.totalIncome} 聖幣（含息 +${income.interest}）${pveBonusMsg}${dropMsg}`,
      'win',
      1350
    );
  } else {
    hud.showBattleBanner(
      '惜敗',
      `-${result.playerDamageTaken} HP · +${income.totalIncome} 聖幣${dropMsg}`,
      'lose',
      1250
    );
  }

  hud.showToast(
    won
      ? `勝利！+${income.totalIncome} 聖幣（含息 +${income.interest}）${dropMsg}`
      : `惜敗（-${result.playerDamageTaken} HP），+${income.totalIncome} 聖幣${dropMsg}`,
    2800
  );

  // 第 2、4、7 關自動彈出「神諭賜福」古石碑三選一
  maybeTriggerOracleBlessing();
}

const hud = new HudController({
  onBuyShop(slotIdx) {
    if (phase !== 'prep') return;
    const boughtHeroId = state.shop[slotIdx]?.heroId;
    const prePositions = snapshotHeroWorldPositions(boughtHeroId);
    const res = buyFromShop(state, slotIdx);
    if (!res.ok) {
      if (res.reason === 'BENCH_FULL') hud.showToast('備戰席已滿！請先上場或出售英雄');
      return;
    }
    if (boughtHeroId) recordHeroUnlocked(boughtHeroId);
    sfx.playBuy();

    rebuildPrepVisuals();
    refreshUI();
    if (res.upgrades.length > 0) {
      triggerStarUpCelebration(res.upgrades, prePositions);
    }
  },

  onBuyXp() {
    if (phase !== 'prep') return;
    const res = buyXp(state);
    if (res.ok) {
      sfx.playBuy();
      refreshUI();
    }
  },

  onReroll() {
    if (phase !== 'prep') return;
    const res = rerollShop(state);
    if (res.ok) {
      const hasLegendary = (state.shop ?? []).some((o) => !o.purchased && o.cost >= 5);
      if (hasLegendary) sfx.playLegendaryRoll();
      else sfx.playPlace();
      refreshUI();
    }
  },

  onSelectBench(benchIndex) {
    if (phase !== 'prep') return;
    const unit = state.bench[benchIndex];
    if (!unit) return;
    if (selection?.source === 'bench' && selection.benchIndex === benchIndex) {
      selection = null;
    } else {
      selection = { source: 'bench', benchIndex, unit };
      sfx.playPlace();
      // 手機／矮螢幕選取英雄布陣時自動收起商店，確保完整棋盤可點擊
      if (window.innerHeight <= 560) {
        hud.setShopCollapsed(true);
      }
    }
    refreshUI();
  },

  onRecallSelected() {
    if (phase !== 'prep' || selection?.source !== 'board') return;
    const res = recallToBench(state, selection.row, selection.col);
    if (!res.ok) {
      hud.showToast('備戰席已滿，無法撤回');
      return;
    }
    selection = null;
    sfx.playPlace();
    rebuildPrepVisuals();
    refreshUI();
  },

  onSellSelected() {
    if (phase !== 'prep' || !selection) return;
    const res = sellUnit(state, selection.unit.instanceId);
    if (res.ok) {
      selection = null;
      sfx.playBuy();
      rebuildPrepVisuals();
      refreshUI();
    }
  },

  onCancelSelection() {
    selection = null;
    refreshUI();
  },

  onStartBattle: handleStartBattle,

  onToggleMode() {
    gameMode = gameMode === 'trial' ? 'tournament' : 'trial';
    startNewMatch();
    return gameMode;
  },

  onToggleCinematic() {
    cinematicEnabled = !cinematicEnabled;
    arena.setCinematicEnabled(cinematicEnabled);
    hud.showToast(cinematicEnabled ? '已開啟 3★／首領動態運鏡特寫' : '已關閉動態運鏡特寫', 1400);
    return cinematicEnabled;
  },

  onSpectate(aiId) {
    if (phase !== 'prep') return;
    spectatingAiId = aiId;
    rebuildPrepVisuals();
    refreshUI();
    if (aiId) {
      const target = tournament?.players?.find((p) => p.id === aiId);
      const label = target?.name ?? '對手弈師';
      hud.showToast(`👁 偵察模式：${label}（點擊自己頭像返回）`, 1800);
    } else {
      hud.showToast('已返回自己棋盤', 1200);
    }
  },

  onUnequipUnit(instanceId) {
    if (phase !== 'prep') return;
    const res = unequipAllItemsFromUnit(state, instanceId);
    if (!res.ok) {
      hud.showToast(res.reason === 'NO_REMOVER' ? '裝備拆卸器已用完' : '此英雄無可拆卸裝備', 1600);
      return;
    }
    sfx.playPlace();
    hud.showToast(`🔧 已無損拆下 ${res.removedCount} 件裝備（剩餘拆卸器：${res.removersLeft}）`, 2200);
    rebuildPrepVisuals();
    refreshUI();
    hud.showHeroInspector({
      heroId: res.unit.heroId,
      star: res.unit.star,
      items: res.unit.items ?? [],
      side: 'player',
      instanceId: res.unit.instanceId,
      removers: state.removers ?? 0,
      ascended: Boolean(res.unit.ascended),
      canAscend: Boolean(state.ascensionAvailable),
    });
  },

  onBuyCharm() {
    if (phase !== 'prep') return;
    const res = buyShopCharm(state);
    if (!res.ok) {
      hud.showToast(res.reason === 'INSUFFICIENT_GOLD' ? '聖幣不足，無法購買戰術秘卷' : '本回合已使用秘卷', 1500);
      return;
    }
    for (let i = 0; i < (res.grantMaterialCount ?? 0); i += 1) {
      grantRandomMaterial(state);
    }
    sfx.playStarUp();
    hud.showToast(`📜 已啟動戰術秘卷【${res.charm.name}】：${res.charm.desc}`, 2400);
    refreshUI();
  },

  onAscendUnit(instanceId) {
    if (phase !== 'prep') return;
    const res = ascendBoardUnit(state, instanceId);
    if (!res.ok) {
      hud.showToast('本局神格飛升機會已使用', 1500);
      return;
    }
    const hero = getHeroById(res.unit.heroId);
    sfx.playAscend();
    voice.speakHeroUlt(res.unit.heroId, { force: true });
    arena.triggerShake(0.38, 0.36);
    vfx.spawnStarUp(hexToWorld(res.unit.row, res.unit.col), 3);
    hud.showBattleBanner('🌟 神格飛升！', `${hero?.name ?? '英雄'} 進階為創世神形態（全屬性大幅暴漲）`, 'combat');
    rebuildPrepVisuals();
    refreshUI();
  },

  onToggleSpeed() {
    combatSpeed = combatSpeed === 1 ? 2 : 1;
    hud.showToast(`戰鬥倍速已切換為 ${combatSpeed}x`, 1200);
    return combatSpeed;
  },

  onToggleShopLock() {
    if (phase !== 'prep') return;
    const locked = toggleShopLock(state);
    sfx.playPlace();
    hud.showToast(locked ? '🔒 已鎖定商店，下回合保留當前 5 張英雄卡' : '🔓 已解鎖商店', 1600);
    refreshUI();
  },

  onSelectComp() {
    refreshUI();
  },

  onSelectQuickItem(kind, index) {
    if (phase !== 'prep') return;
    if (pendingEquip?.kind === kind && pendingEquip.index === index) {
      pendingEquip = null;
    } else {
      pendingEquip = { kind, index };
      selection = null;
      sfx.playPlace();
      hud.showToast('✨ 請點擊場上任一己方英雄直接穿戴／自動二合一合裝！', 2000);
    }
    refreshUI();
  },

  onOpenForge() {
    hud.renderForgeModal(state);
  },

  onForgeRelic(idxA, idxB) {
    const res = forgeRelic(state, idxA, idxB);
    if (res.ok) {
      sfx.playStarUp();
      recordRelicForged(res.relic.id);
      hud.showToast(`⚒ 鍛造成功！獲得神器【${res.relic.icon}${res.relic.name}】`, 2400);
      hud.renderForgeModal(state);
      refreshUI();
    }
  },

  onEquipRelic(relicIdx, instanceId) {
    if (phase !== 'prep') {
      hud.showToast('請於備戰階段穿戴神器', 1500);
      return;
    }
    const res = equipRelicToUnit(state, relicIdx, instanceId);
    if (res.ok) {
      sfx.playPlace();
      hud.showToast(`已裝備【${res.relic.icon}${res.relic.name}】`, 1800);
      rebuildPrepVisuals();
      hud.renderForgeModal(state);
      refreshUI();
    }
  },

  onOpenCodex() {
    hud.renderCodexModal(loadCodex());
  },

  onRefreshDps() {
    if (phase === 'combat' && combatSession) {
      hud.renderDpsMeter(combatSession.allUnits);
    } else {
      hud.renderDpsMeter(lastCombatSummary);
    }
  },

  onThemeChange(themeId) {
    arena.setTheme(themeId);
  },

  onToggleMute() {
    return sfx.toggleMute();
  },

  onToggleBgm() {
    const on = sfx.toggleBgm();
    sfx.setBgmMode(phase === 'combat' ? 'combat' : 'prep');
    hud.showToast(on ? '🎵 已開啟神話氛圍背景音樂' : '已關閉背景音樂', 1400);
    return on;
  },

  async onInstallPwa() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    const installBtn = document.getElementById('install-btn');
    if (installBtn) installBtn.classList.add('hidden');
  },

  onRestart() {
    startNewMatch();
  },
});

// 3D 拖曳操控（Drag & Drop）＋ 零門檻點格排陣（桌面滑鼠與手機觸控共用）
const dragSellZone = document.getElementById('drag-sell-zone');
let dragState = null;

function isOverSellZone(clientY) {
  return clientY >= window.innerHeight - 96;
}

arena.bindDragAndTap({
  onTapGround({ raycaster, groundPos }) {
    if (phase === 'carousel' && carouselState && !carouselState.claiming) {
      const picked = carousel3d.pickOffer(raycaster);
      if (picked) {
        handleClaimCarouselOffer(picked);
        return true;
      }
      if (groundPos) tactician.moveTo(groundPos);
      return true;
    }
    // 非布陣選取狀態點擊棋盤空地／場邊，小靈獸即刻跳躍行過去
    if (!selection && groundPos && (phase === 'prep' || phase === 'combat')) {
      const overBoard = arena._raycastBoardOrBench(0, 0); // only move on empty click fallback below
      void overBoard;
    }
    return false;
  },

  onTapBench(benchIndex) {
    if (phase !== 'prep') return;
    const unit = state.bench[benchIndex];
    if (!unit) {
      // 若已選取場上棋子，點選空備戰席即可撤回
      if (selection?.source === 'board') {
        const res = recallToBench(state, selection.row, selection.col);
        if (res.ok) {
          selection = null;
          sfx.playPlace();
          rebuildPrepVisuals();
          refreshUI();
        }
      }
      return;
    }
    if (selection?.source === 'bench' && selection.benchIndex === benchIndex) {
      selection = null;
    } else {
      selection = { source: 'bench', benchIndex, unit };
      sfx.playPlace();
    }
    refreshUI();
  },

  onTapHex({ row, col, isPlayerSide }) {
    if (phase !== 'prep') return;

    if (!isPlayerSide) {
      // 點擊敵方英雄可直接喺右側睇佢完整屬性與大招（實時偵察對手棋子）
      const wave = getCurrentWave();
      const enemyUnit = wave.units.find((u) => u.row === row && u.col === col);
      if (enemyUnit) {
        hud.showHeroInspector({
          heroId: enemyUnit.heroId,
          star: enemyUnit.star ?? 1,
          items: enemyUnit.items ?? [],
          side: 'enemy',
        });
        return;
      }
      hud.hideHeroInspector();
      hud.showToast('請點擊己方（下方）六角格布陣', 1500);
      return;
    }

    const clickedUnit = state.board.find((u) => u.row === row && u.col === col);

    // 場邊神材／神器快裝合裝模式：點擊己方英雄即刻穿戴或自動二合一合成神話神器！
    if (pendingEquip && clickedUnit) {
      const pe = pendingEquip;
      pendingEquip = null;
      const pos = hexToWorld(row, col);
      if (pe.kind === 'material') {
        const res = equipMaterialToUnit(state, pe.index, clickedUnit.instanceId);
        if (res.ok) {
          if (res.forged) {
            sfx.playStarUp();
            recordRelicForged(res.relic.id);
            vfx.spawnStarUpPillar(pos, 3);
            hud.showToast(`⚒ 二合一神話合裝成功！【${res.relic.icon}${res.relic.name}】！`, 2600);
          } else {
            sfx.playPlace();
            vfx.spawnSparks(pos, { color: 0xfacc15, count: 10 });
            hud.showToast(`✨ 已裝備神材【${res.material.icon}${res.material.name}】（再裝 1 件自動合成神器）`, 2200);
          }
          rebuildPrepVisuals();
        } else if (res.reason === 'UNIT_ITEMS_FULL') {
          hud.showToast('該英雄裝備已滿（上限 3 件）', 1800);
        }
      } else {
        const res = equipRelicToUnit(state, pe.index, clickedUnit.instanceId);
        if (res.ok) {
          sfx.playPlace();
          vfx.spawnSparks(pos, { color: 0xc084fc, count: 12 });
          hud.showToast(`✨ 已穿戴神器【${res.relic.icon}${res.relic.name}】`, 2000);
          rebuildPrepVisuals();
        }
      }
      refreshUI();
      return;
    }

    if (!selection) {
      if (clickedUnit) {
        selection = { source: 'board', row, col, unit: clickedUnit };
        sfx.playPlace();
        refreshUI();
      } else {
        hud.hideHeroInspector();
        // 點擊空格時讓神域小靈獸跳躍走過去互動
        tactician.moveTo(hexToWorld(row, col));
      }
      return;
    }

    if (selection.source === 'bench') {
      const res = deployFromBench(state, selection.benchIndex, row, col);
      if (!res.ok) {
        if (res.reason === 'BOARD_CAP_REACHED') {
          hud.showToast(`已達上場上限（Lv.${state.level}），請先升級或拖曳至已上場英雄換位`);
        }
        return;
      }
      selection = null;
      sfx.playPlace();
      rebuildPrepVisuals();
      refreshUI();
    } else if (selection.source === 'board') {
      const res = moveBoardUnit(state, selection.row, selection.col, row, col);
      if (res.ok) {
        selection = null;
        sfx.playPlace();
        rebuildPrepVisuals();
        refreshUI();
      }
    }
  },

  onDragStart(hit) {
    if (phase !== 'prep') return false;
    if (hit.type === 'hex' && hit.isPlayerSide) {
      const unit = state.board.find((u) => u.row === hit.row && u.col === hit.col);
      if (!unit) return false;
      const visual = unitVisuals.get(`prep_p_${unit.instanceId}`);
      if (!visual) return false;
      dragState = {
        source: 'board',
        row: hit.row,
        col: hit.col,
        unit,
        visual,
        origPos: visual.targetPos.clone(),
      };
    } else if (hit.type === 'bench') {
      const unit = state.bench[hit.benchIndex];
      if (!unit) return false;
      const visual = unitVisuals.get(`bench_${hit.benchIndex}`);
      if (!visual) return false;
      dragState = {
        source: 'bench',
        benchIndex: hit.benchIndex,
        unit,
        visual,
        origPos: visual.targetPos.clone(),
      };
    } else {
      return false;
    }

    selection = null;
    sfx.playPlace();
    const hero = getHeroById(dragState.unit.heroId);
    const sellGold = Math.max(1, hero.cost * (dragState.unit.star === 1 ? 1 : dragState.unit.star === 2 ? 3 : 6));
    if (dragSellZone) {
      dragSellZone.textContent = `🗑 拖至此處出售 ${hero.name}（+${sellGold} 聖幣）`;
      dragSellZone.classList.remove('hidden', 'active');
    }
    if (phase === 'prep' && selection?.source === 'board' && selection.unit) {
    hud.showHeroInspector({
      heroId: selection.unit.heroId,
      star: selection.unit.star,
      items: selection.unit.items ?? [],
      side: 'player',
      instanceId: selection.unit.instanceId,
      removers: state.removers ?? 0,
      ascended: Boolean(selection.unit.ascended),
      canAscend: Boolean(state.ascensionAvailable),
    });
  } else if (phase !== 'prep') {
    hud.hideHeroInspector();
  }

  arena.setSelectionState({ highlightPlayerHalf: true });
    return true;
  },

  onDragMove({ worldPos, overHit, clientY }) {
    if (!dragState) return;
    if (worldPos) {
      dragState.visual.targetPos.copy(worldPos);
    }
    const hoveredHexKey = overHit?.type === 'hex' && overHit.isPlayerSide
      ? `${overHit.row},${overHit.col}`
      : null;
    if (phase === 'prep' && selection?.source === 'board' && selection.unit) {
    hud.showHeroInspector({
      heroId: selection.unit.heroId,
      star: selection.unit.star,
      items: selection.unit.items ?? [],
      side: 'player',
      instanceId: selection.unit.instanceId,
      removers: state.removers ?? 0,
      ascended: Boolean(selection.unit.ascended),
      canAscend: Boolean(state.ascensionAvailable),
    });
  } else if (phase !== 'prep') {
    hud.hideHeroInspector();
  }

  arena.setSelectionState({ hoveredHexKey, highlightPlayerHalf: true });
    arena.setHoverHex(
      overHit?.type === 'hex' && overHit.isPlayerSide ? overHit.row : null,
      overHit?.type === 'hex' && overHit.isPlayerSide ? overHit.col : null
    );
    if (dragSellZone) {
      dragSellZone.classList.toggle('active', isOverSellZone(clientY));
    }
  },

  onDragEnd({ overHit, clientY, cancelled }) {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    arena.setHoverHex(null, null);
    if (dragSellZone) dragSellZone.classList.add('hidden', 'active');
    dragSellZone?.classList.remove('active');

    let changed = false;
    if (!cancelled) {
      if (isOverSellZone(clientY)) {
        const res = sellUnit(state, ds.unit.instanceId);
        if (res.ok) {
          sfx.playBuy();
          changed = true;
        }
      } else if (overHit?.type === 'hex' && overHit.isPlayerSide) {
        if (ds.source === 'bench') {
          const res = deployFromBench(state, ds.benchIndex, overHit.row, overHit.col);
          if (res.ok) {
            sfx.playPlace();
            changed = true;
          } else if (res.reason === 'BOARD_CAP_REACHED') {
            hud.showToast(`已達上場上限（Lv.${state.level}），拖到己方英雄身上可直接換人`);
          }
        } else if (ds.source === 'board' && (ds.row !== overHit.row || ds.col !== overHit.col)) {
          const res = moveBoardUnit(state, ds.row, ds.col, overHit.row, overHit.col);
          if (res.ok) {
            sfx.playPlace();
            changed = true;
          }
        }
      } else if (overHit?.type === 'bench') {
        if (ds.source === 'board') {
          const res = recallToBench(state, ds.row, ds.col);
          if (res.ok) {
            sfx.playPlace();
            changed = true;
          } else {
            hud.showToast('備戰席已滿，無法撤回');
          }
        } else if (ds.source === 'bench' && ds.benchIndex !== overHit.benchIndex) {
          const tmp = state.bench[overHit.benchIndex];
          state.bench[overHit.benchIndex] = state.bench[ds.benchIndex];
          state.bench[ds.benchIndex] = tmp;
          sfx.playPlace();
          changed = true;
        }
      }
    }

    if (changed) {
      rebuildPrepVisuals();
    } else {
      ds.visual.targetPos.copy(ds.origPos);
    }
    refreshUI();
  },
});

// 主渲染迴圈
const clock = new THREE.Clock();
let totalTime = 0;
let hitStopTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.05);
  if (hitStopTimer > 0) {
    hitStopTimer = Math.max(0, hitStopTimer - rawDt);
  }
  const simScale = hitStopTimer > 0 ? 0.14 : 1;
  const dt = phase === 'combat' ? rawDt * combatSpeed * simScale : rawDt;
  totalTime += rawDt;

  // 即時戰鬥邏輯步進與 3D 特效觸發
  if (phase === 'combat' && combatSession) {
    combatAccumulator += dt;
    let stepped = false;
    while (combatAccumulator >= TICK_SEC && !combatSession.finished) {
      combatAccumulator -= TICK_SEC;
      stepped = true;
      const tickEvents = stepCombatTick(combatSession);

      for (const ev of tickEvents) {
        if (ev.type === 'overtime') {
          sfx.playStarUp();
          hud.showBattleBanner('🔥 狂暴加時賽！', '30 秒已到 · 全場攻速翻倍 · 回魔與傷害激增', 'combat');
        } else if (ev.type === 'attack') {
          const fromV = unitVisuals.get(ev.attackerId);
          const toV = unitVisuals.get(ev.targetId);
          if (fromV && toV) {
            // 攻擊者平滑轉向目標＋觸發近戰揮打／遠程射擊骨骼動作（或無骨骼前衝）
            const dx = toV.mesh.position.x - fromV.mesh.position.x;
            const dz = toV.mesh.position.z - fromV.mesh.position.z;
            fromV.targetYaw = Math.atan2(dx, dz);
            fromV.lungeTimer = 0.22;
            fromV.lungeDir.set(dx, 0, dz).normalize().multiplyScalar(ev.ranged ? -0.18 : 0.42);
            fromV.mesh.userData?.animCtrl?.play(ev.ranged ? 'shoot' : 'attack', { forceRestart: true });

            // 受擊者閃白＋受擊動作
            toV.hitFlashTimer = 0.13;
            toV.mesh.userData?.animCtrl?.play('hit');
            if (!toV.hitFlashing) {
              setHeroHitFlash(toV.mesh, true);
              toV.hitFlashing = true;
            }
            if (ev.crit) {
              arena.triggerShake(0.14, 0.16);
            }

            vfx.spawnAttack({
              from: fromV.mesh.position,
              to: toV.mesh.position,
              ranged: ev.ranged,
              crit: ev.crit,
              pantheon: fromV.unitRef?.pantheon,
              heroId: fromV.unitRef?.heroId,
            });
            sfx.playAttack();

            const screen = arena.projectToScreen(
              toV.mesh.position.clone().add(new THREE.Vector3(0, 1.35, 0))
            );
            if (screen.visible) {
              hud.spawnCallout(
                screen.x,
                screen.y,
                ev.crit ? `${ev.damage}!` : `-${ev.damage}`,
                ev.crit ? 'crit' : 'dmg'
              );
            }
            if (ev.crit) {
              sfx.playCrit();
              arena.triggerShake(0.11, 0.13);
            }
          }
        } else if (ev.type === 'dodge') {
          const targetV = unitVisuals.get(ev.targetId);
          if (targetV) {
            const screen = arena.projectToScreen(
              targetV.mesh.position.clone().add(new THREE.Vector3(0, 1.4, 0))
            );
            if (screen.visible) {
              hud.spawnCallout(screen.x, screen.y, '閃避', 'dodge');
            }
          }
        } else if (ev.type === 'cast') {
          const casterV = unitVisuals.get(ev.unitId);
          if (casterV) {
            const heroDef = getHeroById(ev.heroId);
            const casterUnit = casterV.unitRef;
            const isLegendaryCast = (heroDef?.cost ?? 1) >= 5 || (casterUnit?.star ?? 1) >= 3 || Boolean(casterUnit?.isBossUnit);
            casterV.castTimer = isLegendaryCast ? 0.65 : 0.48;
            casterV.mesh.userData?.animCtrl?.play('cast', { forceRestart: true });
            arena.triggerShake(isLegendaryCast ? 0.52 : 0.28, isLegendaryCast ? 0.48 : 0.32);
            if (isLegendaryCast) {
              hitStopTimer = 0.085; // 5 費傳說主神／3★ 大招觸發 85ms 史詩打擊頓幀（Hit-Stop）
            }
            if (isLegendaryCast || (heroDef?.cost ?? 1) >= 4) {
              arena.triggerUltSpotlight(
                casterV.mesh.position,
                isLegendaryCast ? 0xfacc15 : 0x7dd3fc,
                isLegendaryCast ? 0.65 : 0.45
              );
            }

            const targetVisuals = (ev.targetIds ?? [])
              .map((id) => unitVisuals.get(id))
              .filter(Boolean);
            const targetPositions = targetVisuals.map((tv) => tv.mesh.position);

            if (targetVisuals.length > 0) {
              const firstPos = targetVisuals[0].mesh.position;
              casterV.targetYaw = Math.atan2(
                firstPos.x - casterV.mesh.position.x,
                firstPos.z - casterV.mesh.position.z
              );
            }
            for (const tv of targetVisuals) {
              if (tv.unitRef.side !== casterV.unitRef.side) {
                tv.hitFlashTimer = 0.16;
                if (!tv.hitFlashing) {
                  setHeroHitFlash(tv.mesh, true);
                  tv.hitFlashing = true;
                }
              }
            }

            vfx.spawnUltimate({
              casterPos: casterV.mesh.position,
              targetPositions,
              heroId: ev.heroId,
              pantheon: ev.pantheon,
            });
            sfx.playUltimate(ev.pantheon);
            if (casterUnit?.side === 'player' || isLegendaryCast) {
              voice.speakHeroUlt(ev.heroId, { force: isLegendaryCast });
            }
            // 高費（>=3費）／2★+／首領大招觸發側面史詩立繪切入（Cut-in）
            if (casterUnit && (casterUnit.star >= 2 || casterUnit.isBossUnit || (heroDef?.cost ?? 1) >= 3)) {
              hud.showUltCutin({
                heroId: ev.heroId,
                heroName: heroDef?.name ?? casterUnit.name,
                skillName: ev.skillName,
                star: casterUnit.star ?? 1,
                pantheon: ev.pantheon ?? heroDef?.pantheon ?? 'eastern',
                side: casterUnit.side ?? 'player',
              });
            }
            const screen = arena.projectToScreen(
              casterV.mesh.position.clone().add(new THREE.Vector3(0, 2.42, 0))
            );
            if (screen.visible) {
              hud.spawnCallout(screen.x, screen.y, ev.skillName, 'skill');
            }
          }
        }
      }
    }

    // 同步棋子平滑移動、陣亡倒下與存活狀態
    for (const unit of combatSession.allUnits) {
      const v = unitVisuals.get(unit.id);
      if (!v) continue;
      if (unit.alive) {
        const nextPos = hexToWorld(unit.row, unit.col);
        if (nextPos.distanceToSquared(v.targetPos) > 0.01) {
          v.targetYaw = Math.atan2(
            nextPos.x - v.mesh.position.x,
            nextPos.z - v.mesh.position.z
          );
          v.targetPos.copy(nextPos);
        }
        v.mesh.position.lerp(v.targetPos, Math.min(1, dt * 10));
      } else if (!v.dying) {
        v.dying = true;
        v.deathTimer = v.mesh.userData?.animCtrl?.hasState('death') ? 0.95 : 0.45;
        v.mesh.userData?.animCtrl?.play('death', { forceRestart: true });
        if (v.hitFlashing) {
          setHeroHitFlash(v.mesh, false);
          v.hitFlashing = false;
        }
        vfx.spawnDeathBurst(v.mesh.position, unit.pantheon);
      }
    }

    if (stepped) {
      hud.renderDpsMeter(combatSession.allUnits);
    }

    if (combatSession.finished) {
      finishCombatRound();
    }
  }

  // 更新全部 3D 棋子動作（平滑轉身 + 帶骨骼 .glb 真四肢狀態機 / 無骨骼彈性動作降級）
  for (const v of unitVisuals.values()) {
    const { bodyRoot, leftArm, rightArm, orbitGroup, animCtrl } = v.mesh.userData || {};
    if (!bodyRoot) continue;

    // 所有英雄一律平滑轉身（不再瞬間閃轉）
    v.mesh.rotation.y = lerpAngle(v.mesh.rotation.y, v.targetYaw, dt * 12);

    if (orbitGroup) {
      orbitGroup.rotation.y += rawDt * 1.1;
    }

    if (v.hitFlashTimer > 0) {
      v.hitFlashTimer = Math.max(0, v.hitFlashTimer - dt);
      if (v.hitFlashTimer === 0 && v.hitFlashing) {
        setHeroHitFlash(v.mesh, false);
        v.hitFlashing = false;
      }
    }

    const moveDist = v.mesh.position.distanceTo(v.targetPos);
    const isMoving = phase === 'combat' && moveDist > 0.06;

    // 若此 .glb 具備真正骨骼動作軌道（Mixamo / Blender 綁骨），直接交給 AnimationMixer 狀態機驅動
    if (animCtrl?.hasRiggedClips) {
      animCtrl.update(dt, { isMoving });
      if (v.dying) {
        v.deathTimer = Math.max(0, v.deathTimer - dt);
        if (v.deathTimer === 0) v.mesh.visible = false;
      }
      bodyRoot.position.set(0, 0, 0);
      bodyRoot.rotation.set(0, 0, 0);
      continue;
    }

    if (v.dying) {
      v.deathTimer = Math.max(0, v.deathTimer - dt);
      const p = 1 - v.deathTimer / 0.45;
      bodyRoot.rotation.set(p * (Math.PI / 2), p * 1.2, 0);
      const s = Math.max(0.01, (v.mesh.userData.baseScale || 1) * (1 - p * 0.85));
      v.mesh.scale.setScalar(s);
      if (v.deathTimer === 0) {
        v.mesh.visible = false;
      }
      continue;
    }

    const phaseT = totalTime * 3.4 + (v.mesh.userData.animPhase || 0);
    const baseScale = v.mesh.userData.baseScale || 1;

    let offsetY = Math.sin(phaseT) * 0.032;
    let offsetZ = 0;
    let rotX = 0;
    let rotY = 0;
    let rotZ = Math.sin(phaseT * 0.5) * 0.03;
    let sx = 1;
    let sy = 1 + Math.sin(phaseT) * 0.025;
    let sz = 1;
    let rightArmPitch = Math.sin(phaseT) * 0.08;
    let leftArmPitch = -Math.sin(phaseT) * 0.08;

    if (isMoving) {
      const hopPhase = totalTime * 15 + (v.mesh.userData.animPhase || 0);
      const hop = Math.abs(Math.sin(hopPhase));
      offsetY = hop * 0.28;
      rotZ = Math.cos(hopPhase) * 0.14;
      rotX = 0.12;
      sy = 1 + (hop - 0.35) * 0.14;
      sx = 1 - (hop - 0.35) * 0.07;
      sz = sx;
    }

    // 普攻：蓄力扭身 → 爆發前衝揮擊 → 彈性回位
    if (v.lungeTimer > 0) {
      v.lungeTimer = Math.max(0, v.lungeTimer - dt);
      const p = 1 - v.lungeTimer / 0.22; // 0 -> 1
      const isMelee = v.lungeDir.length() > 0.25;
      if (p < 0.3) {
        // 蓄力後仰扭腰
        const w = p / 0.3;
        offsetZ -= w * 0.14;
        rotY = -w * 0.45;
        rotX = -w * 0.15;
        sy = 1 - w * 0.1;
        sx = 1 + w * 0.08;
        sz = sx;
      } else {
        // 爆發前衝＋揮刀扭轉
        const snap = Math.sin(((p - 0.3) / 0.7) * Math.PI);
        offsetZ += snap * (isMelee ? 0.52 : -0.22);
        offsetY += snap * 0.12;
        rotY = snap * (isMelee ? 0.65 : -0.22);
        rotX = snap * (isMelee ? 0.32 : -0.2);
        sy = 1 + snap * 0.12;
        sx = 1 - snap * 0.06;
        sz = sx;
        rightArmPitch = -snap * 1.45;
        leftArmPitch = snap * 0.45;
      }
    }

    // 大招：高躍起＋360° 戰神旋斬＋落地擠壓衝擊
    if (v.castTimer > 0) {
      v.castTimer = Math.max(0, v.castTimer - dt);
      const p = 1 - v.castTimer / 0.48;
      const arc = Math.sin(p * Math.PI);
      offsetY += arc * 0.82;
      rotY = p * Math.PI * 2;
      rotX = arc * 0.18;
      sy = 1 + (arc - 0.2) * 0.2;
      sx = 1 + arc * 0.12;
      sz = sx;
      rightArmPitch = -arc * 2.2;
      leftArmPitch = -arc * 2.1;
    }

    // 受擊：後仰＋微震＋橫向擠壓
    let jitterX = 0;
    if (v.hitFlashTimer > 0) {
      const hitP = v.hitFlashTimer / 0.14;
      jitterX = (Math.random() - 0.5) * 0.16;
      rotX -= hitP * 0.26;
      sy *= 1 - hitP * 0.12;
      sx *= 1 + hitP * 0.1;
      sz = sx;
    }

    if (rightArm) rightArm.rotation.x = rightArmPitch;
    if (leftArm) leftArm.rotation.x = leftArmPitch;
    const capePivot = v.mesh.userData?.capePivot;
    if (capePivot) {
      const windWave = Math.sin(totalTime * 3.8 + (v.mesh.userData.animPhase || 0)) * 0.08;
      const actionBillow = v.castTimer > 0 ? 0.55 : v.lungeTimer > 0 ? 0.36 : isMoving ? 0.24 : 0;
      capePivot.rotation.x = 0.08 + windWave + actionBillow;
    }

    bodyRoot.position.set(jitterX, offsetY, offsetZ);
    bodyRoot.rotation.set(rotX, rotY, rotZ);
    v.mesh.scale.set(baseScale * sx, baseScale * sy, baseScale * sz);
  }

  vfx.update(dt);
  tactician.update(rawDt, totalTime);

  // 每回合備戰 30 秒倒數（倒數歸零自動派員並開戰，進入大廳時暫停）
  if (prepTimerEl) {
    const inLobby = document.body.classList.contains('in-lobby');
    if (phase === 'prep' && !inLobby && state) {
      prepCountdown = Math.max(0, prepCountdown - rawDt);
      const sec = Math.ceil(prepCountdown);
      prepTimerEl.textContent = `${sec}s`;
      prepTimerEl.classList.toggle('urgent', sec <= 5);
      prepTimerEl.classList.remove('hidden');
      if (prepCountdown <= 0) {
        if (state.board.length === 0) {
          const defaultRow = Math.floor(BOARD_ROWS / 2);
          const defaultCol = Math.floor(BOARD_COLS / 2);
          const bIdx = state.bench.findIndex(Boolean);
          if (bIdx >= 0) {
            deployFromBench(state, bIdx, defaultRow, defaultCol);
          } else {
            const affordable = state.shop.findIndex((o) => !o.purchased && state.gold >= o.cost);
            if (affordable >= 0) {
              buyFromShop(state, affordable);
              const nbIdx = state.bench.findIndex(Boolean);
              if (nbIdx >= 0) deployFromBench(state, nbIdx, defaultRow, defaultCol);
            }
          }
        }
        if (state.board.length > 0) {
          handleStartBattle();
        } else {
          prepCountdown = PREP_DURATION_SEC;
        }
      }
    } else {
      prepTimerEl.classList.add('hidden');
    }
  }

  if (phase === 'carousel' && carouselState) {
    carousel3d.update(rawDt, totalTime);
    if (!carouselState.claiming) {
      carouselState.remainingSec = Math.max(0, carouselState.remainingSec - rawDt);
      if (carouselTimerEl) carouselTimerEl.textContent = `${Math.ceil(carouselState.remainingSec)}s`;
      if (carouselState.remainingSec <= 0) {
        handleClaimCarouselOffer(carouselState.offers[0]);
      }
    }
  }
  arena.update(dt, totalTime);

  // 更新 2D 浮動血條投影位置
  const projected = [];
  for (const v of unitVisuals.values()) {
    const u = v.unitRef;
    if (!u.alive || u.isBench) continue;
    const headPos = v.mesh.position.clone().add(new THREE.Vector3(0, 1.56, 0));
    const screen = arena.projectToScreen(headPos);
    projected.push({
      id: u.id,
      name: u.name,
      star: u.star,
      items: u.items ?? [],
      side: u.side,
      alive: u.alive,
      hp: u.hp,
      maxHp: u.maxHp,
      shield: u.shield,
      mana: u.mana,
      maxMana: u.maxMana,
      x: screen.x,
      y: screen.y,
      visible: screen.visible,
    });
  }
  hud.syncFloatingBars(projected);
}

const lobby = new LobbyController({
  onStartMode(mode) {
    arena.setLobbyCameraMode(false);
    gameMode = mode;
    startNewMatch({ triggerCarousel: true });
  },
  onConnectRoom(opts) {
    return roomClient.connect(opts);
  },
  onRoomReady(ready) {
    roomClient.setReady(ready);
  },
  onSelectTactician(tacticianId) {
    tactician.setTactician(tacticianId);
  },
  onReturnLobby() {
    closeCarouselUI();
    selection = null;
    phase = 'prep';
    combatSession = null;
    sfx.setBgmMode('prep');
    arena.setLobbyCameraMode(true);
  },
  onToggleBgm() {
    const on = sfx.toggleBgm();
    sfx.setBgmMode('prep');
    hud.showToast(on ? '已開啟神話背景音樂' : '已關閉背景音樂', 1400);
  },
});

let matchPoolMode = localStorage.getItem('mythos_pool_mode') === 'all' ? 'all' : 'rotation';
const poolModeBtnEl = document.getElementById('pool-mode-btn');
const syncPoolModeBtn = () => {
  if (poolModeBtnEl) {
    poolModeBtnEl.textContent = matchPoolMode === 'rotation' ? '卡池：6系輪換(48)' : '卡池：80諸神全開';
  }
};
syncPoolModeBtn();
if (poolModeBtnEl) {
  poolModeBtnEl.addEventListener('click', () => {
    matchPoolMode = matchPoolMode === 'rotation' ? 'all' : 'rotation';
    try { localStorage.setItem('mythos_pool_mode', matchPoolMode); } catch {}
    syncPoolModeBtn();
    hud.showToast(
      matchPoolMode === 'rotation'
        ? '🎲 下局切換為【標準 6 神系輪換（48 英雄，追 3★ 更爽）】'
        : '🔥 下局切換為【80 諸神大亂鬥（全 10 神系 80 英雄同場）】',
      2200
    );
  });
}

const voiceBtnEl = document.getElementById('voice-btn');
if (voiceBtnEl) {
  voiceBtnEl.textContent = voice.getLangLabel();
  voiceBtnEl.addEventListener('click', () => {
    const next = voice.cycleLang();
    voiceBtnEl.textContent = voice.getLangLabel();
    const label = next === 'zh' ? '繁體中文語音' : next === 'ja' ? '日系動漫語音' : '已關閉英雄語音';
    hud.showToast(`🎙️ ${label}`, 1500);
    if (next !== 'off') voice.speakHeroUlt('gilgamesh', { force: true });
  });
}

startNewMatch();
arena.setLobbyCameraMode(true);
lobby.showLobby();
animate();
