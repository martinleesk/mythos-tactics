/**
 * 《諸神弈界 Mythos Tactics》主控程式
 * 串接 src/engine/（純邏輯）× src/render3d/（Three.js）× src/ui/（觸控 HUD）× src/audio/
 */

import * as THREE from 'three';
import { getHeroById } from './data/heroes.js';
import { generateSymmetricAltars } from './data/altars.js';
import { WAVES } from './data/waves.js';
import {
  buyFromShop,
  buyXp,
  calculateSynergies,
  createCombatSession,
  createInitialGameState,
  deployFromBench,
  getCombatResult,
  moveBoardUnit,
  recallToBench,
  rerollShop,
  sellUnit,
  settleRoundEconomy,
  stepCombatTick,
  TICK_SEC,
} from './engine/index.js';
import { Arena3D, hexToWorld } from './render3d/arena.js';
import { createHeroMesh, disposeHeroMesh } from './render3d/heroFactory.js';
import { VfxManager } from './render3d/vfx.js';
import { HudController } from './ui/hud.js';
import { sfx } from './audio/sfx.js';

const container = document.getElementById('canvas-container');
const arena = new Arena3D(container);
const vfx = new VfxManager(arena.scene);

let state = null;
let altars = [];
let phase = 'prep'; // 'prep' | 'combat' | 'ended'
let selection = null; // { source: 'bench'|'board', benchIndex?, row?, col?, unit }
let combatSession = null;
let combatAccumulator = 0;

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
  const idx = Math.min(state.round - 1, WAVES.length - 1);
  return WAVES[idx];
}

function rebuildPrepVisuals() {
  clearUnitVisuals();

  // 玩家己方棋子
  for (const unit of state.board) {
    const hero = getHeroById(unit.heroId);
    const mesh = createHeroMesh({
      heroId: hero.id,
      pantheon: hero.pantheon,
      star: unit.star,
      side: 'player',
    });
    const pos = hexToWorld(unit.row, unit.col);
    mesh.position.copy(pos);
    arena.scene.add(mesh);

    unitVisuals.set(`prep_p_${unit.instanceId}`, {
      mesh,
      targetPos: pos.clone(),
      unitRef: {
        id: `prep_p_${unit.instanceId}`,
        name: hero.name,
        star: unit.star,
        side: 'player',
        alive: true,
        hp: hero.maxHp,
        maxHp: hero.maxHp,
        shield: 0,
        mana: hero.startMana,
        maxMana: hero.maxMana,
      },
    });
  }

  // 預覽本關敵軍陣容
  const wave = getCurrentWave();
  wave.units.forEach((enemy, idx) => {
    const hero = getHeroById(enemy.heroId);
    const mesh = createHeroMesh({
      heroId: hero.id,
      pantheon: hero.pantheon,
      star: enemy.star ?? 1,
      side: 'enemy',
    });
    const pos = hexToWorld(enemy.row, enemy.col);
    mesh.position.copy(pos);
    arena.scene.add(mesh);

    unitVisuals.set(`prep_e_${idx}`, {
      mesh,
      targetPos: pos.clone(),
      unitRef: {
        id: `prep_e_${idx}`,
        name: hero.name,
        star: enemy.star ?? 1,
        side: 'enemy',
        alive: true,
        hp: hero.maxHp,
        maxHp: hero.maxHp,
        shield: 0,
        mana: hero.startMana,
        maxMana: hero.maxMana,
      },
    });
  });
}

function rebuildCombatVisuals() {
  clearUnitVisuals();
  for (const unit of combatSession.allUnits) {
    const mesh = createHeroMesh({
      heroId: unit.heroId,
      pantheon: unit.pantheon,
      star: unit.star,
      side: unit.side,
    });
    const pos = hexToWorld(unit.row, unit.col);
    mesh.position.copy(pos);
    arena.scene.add(mesh);
    unitVisuals.set(unit.id, {
      mesh,
      targetPos: pos.clone(),
      unitRef: unit,
    });
  }
}

function refreshUI() {
  const synergies = calculateSynergies(state.board);
  hud.renderState({
    state,
    phase,
    totalStages: WAVES.length,
    synergies,
    altars,
    selection,
  });

  const selectedHexKey = selection?.source === 'board'
    ? `${selection.row},${selection.col}`
    : null;
  arena.setSelectionState({
    selectedHexKey,
    highlightPlayerHalf: phase === 'prep' && Boolean(selection),
  });
}

function startNewMatch() {
  vfx.clearAll();
  state = createInitialGameState();
  state.level = 2; // 首關直接支援 2 名英雄上場，加速爽感
  altars = generateSymmetricAltars({ count: 2 });
  phase = 'prep';
  selection = null;
  combatSession = null;

  arena.setAltars(altars);
  rebuildPrepVisuals();
  refreshUI();
  hud.showToast('歡迎來到《諸神弈界》！招募英雄並站上發光神壇靈格開戰');
}

function handleStartBattle() {
  if (phase !== 'prep' || state.board.length === 0) return;
  selection = null;
  phase = 'combat';
  combatAccumulator = 0;

  const wave = getCurrentWave();
  combatSession = createCombatSession({
    playerUnits: state.board,
    enemyUnits: wave.units,
    altars,
  });

  rebuildCombatVisuals();
  refreshUI();
  hud.showToast(`第 ${state.round} 關「${wave.name}」開戰！`, 1800);
}

function finishCombatRound() {
  const result = getCombatResult(combatSession);
  const won = result.winner === 'player';

  if (won) {
    sfx.playVictory();
  } else {
    sfx.playDefeat();
    state.playerHp = Math.max(0, state.playerHp - result.playerDamageTaken);
  }

  if (state.playerHp <= 0) {
    phase = 'ended';
    refreshUI();
    hud.showEndgame({ victory: false, stage: state.round });
    return;
  }

  if (won && state.round >= WAVES.length) {
    phase = 'ended';
    refreshUI();
    hud.showEndgame({ victory: true, stage: WAVES.length });
    return;
  }

  const income = settleRoundEconomy(state, { won });
  phase = 'prep';
  combatSession = null;
  rebuildPrepVisuals();
  refreshUI();

  hud.showToast(
    won
      ? `勝利！獲得 +${income.totalIncome} 聖幣（含利息 +${income.interest}）`
      : `惜敗（-${result.playerDamageTaken} HP），獲得 +${income.totalIncome} 聖幣重整陣容`,
    2800
  );
}

const hud = new HudController({
  onBuyShop(slotIdx) {
    if (phase !== 'prep') return;
    const res = buyFromShop(state, slotIdx);
    if (!res.ok) {
      if (res.reason === 'BENCH_FULL') hud.showToast('備戰席已滿！請先上場或出售英雄');
      return;
    }
    sfx.playBuy();

    if (res.upgrades.length > 0) {
      sfx.playStarUp();
      for (const up of res.upgrades) {
        const hero = getHeroById(up.heroId);
        hud.showToast(`✨ 神格升階！${hero.name} 進階至 ${up.newStar}★！`, 2400);
        const onBoard = state.board.find((u) => u.instanceId === up.instanceId);
        if (onBoard) {
          vfx.spawnStarUpPillar(hexToWorld(onBoard.row, onBoard.col), up.newStar);
        }
      }
      rebuildPrepVisuals();
    }
    refreshUI();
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
      sfx.playPlace();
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

  onThemeChange(themeId) {
    arena.setTheme(themeId);
  },

  onToggleMute() {
    return sfx.toggleMute();
  },

  onRestart() {
    startNewMatch();
  },
});

// 統一零門檻點格排陣（桌面＋手機共用）
arena.bindHexTap(({ row, col, isPlayerSide }) => {
  if (phase !== 'prep') return;

  if (!isPlayerSide) {
    hud.showToast('請點擊己方（下方藍色）六角格布陣', 1600);
    return;
  }

  const clickedUnit = state.board.find((u) => u.row === row && u.col === col);

  if (!selection) {
    if (clickedUnit) {
      selection = { source: 'board', row, col, unit: clickedUnit };
      sfx.playPlace();
      refreshUI();
    }
    return;
  }

  if (selection.source === 'bench') {
    const res = deployFromBench(state, selection.benchIndex, row, col);
    if (!res.ok) {
      if (res.reason === 'BOARD_CAP_REACHED') {
        hud.showToast(`已達上場上限（Lv.${state.level}），請先升級或點擊已上場英雄換位`);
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
});

// 主渲染迴圈
const clock = new THREE.Clock();
let totalTime = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  totalTime += dt;

  // 即時戰鬥邏輯步進與 3D 特效觸發
  if (phase === 'combat' && combatSession) {
    combatAccumulator += dt;
    while (combatAccumulator >= TICK_SEC && !combatSession.finished) {
      combatAccumulator -= TICK_SEC;
      const tickEvents = stepCombatTick(combatSession);

      for (const ev of tickEvents) {
        if (ev.type === 'attack') {
          const fromV = unitVisuals.get(ev.attackerId);
          const toV = unitVisuals.get(ev.targetId);
          if (fromV && toV) {
            vfx.spawnAttack({
              from: fromV.mesh.position,
              to: toV.mesh.position,
              ranged: ev.ranged,
              crit: ev.crit,
            });
            sfx.playAttack();
          }
        } else if (ev.type === 'cast') {
          const casterV = unitVisuals.get(ev.unitId);
          if (casterV) {
            const targetPositions = (ev.targetIds ?? [])
              .map((id) => unitVisuals.get(id)?.mesh.position)
              .filter(Boolean);
            vfx.spawnUltimate({
              casterPos: casterV.mesh.position,
              targetPositions,
              heroId: ev.heroId,
              pantheon: ev.pantheon,
            });
            sfx.playUltimate();
            const screen = arena.projectToScreen(
              casterV.mesh.position.clone().add(new THREE.Vector3(0, 1.85, 0))
            );
            if (screen.visible) {
              hud.spawnCallout(screen.x, screen.y, `⚡ ${ev.skillName}`);
            }
          }
        }
      }
    }

    // 同步棋子平滑移動與存活狀態
    for (const unit of combatSession.allUnits) {
      const v = unitVisuals.get(unit.id);
      if (!v) continue;
      v.mesh.visible = unit.alive;
      if (unit.alive) {
        v.targetPos.copy(hexToWorld(unit.row, unit.col));
        v.mesh.position.lerp(v.targetPos, Math.min(1, dt * 10));
      }
    }

    if (combatSession.finished) {
      finishCombatRound();
    }
  }

  vfx.update(dt);
  arena.update(dt, totalTime);

  // 更新 2D 浮動血條投影位置
  const projected = [];
  for (const v of unitVisuals.values()) {
    const u = v.unitRef;
    if (!u.alive) continue;
    const headPos = v.mesh.position.clone().add(new THREE.Vector3(0, 1.65, 0));
    const screen = arena.projectToScreen(headPos);
    projected.push({
      id: u.id,
      name: u.name,
      star: u.star,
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

startNewMatch();
hud.maybeShowFirstTimeGuide();
animate();
