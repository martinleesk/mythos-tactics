/**
 * 8 人 AI 錦標賽淘汰制純邏輯引擎（玩家 + 7 名不同流派策略 AI 對手）
 * 純邏輯模組：禁止存取 DOM 或 Three.js
 */

import { HEROES } from '../data/heroes.js';
import { BOARD_COLS, BOARD_ROWS } from './hex.js';
import { simulateCombat } from './combat.js';

const AI_PROFILES = Object.freeze([
  { id: 'ai_eastern',  name: '天庭劍尊',     focusType: 'pantheon', focusValue: 'eastern' },
  { id: 'ai_greek',    name: '奧林匹斯智者', focusType: 'pantheon', focusValue: 'greek' },
  { id: 'ai_norse',    name: '阿斯嘉特狂戰', focusType: 'pantheon', focusValue: 'norse' },
  { id: 'ai_egyptian', name: '太陽大祭司',   focusType: 'pantheon', focusValue: 'egyptian' },
  { id: 'ai_japanese', name: '高天原陰陽師', focusType: 'pantheon', focusValue: 'japanese' },
  { id: 'ai_vanguard', name: '破陣猛將',     focusType: 'role',     focusValue: 'vanguard' },
  { id: 'ai_oracle',   name: '星界神諭者',   focusType: 'role',     focusValue: 'oracle' },
  { id: 'ai_sea',      name: '滄海神皇',     focusType: 'role',     focusValue: 'guardian' },
  { id: 'ai_shadow',   name: '冥界裁決者',   focusType: 'role',     focusValue: 'marksman' },
]);

const ENEMY_HEX_SLOTS = Object.freeze([
  { row: 3, col: 3 },
  { row: 3, col: 2 },
  { row: 3, col: 4 },
  { row: 0, col: 2 },
  { row: 0, col: 5 },
  { row: 2, col: 3 },
  { row: 3, col: 1 },
  { row: 3, col: 5 },
  { row: 1, col: 1 },
]);

function buildAiBoard(profile, round, rng = Math.random) {
  const unitCount = Math.min(8, Math.max(2, Math.floor(round / 2) + 2));
  const maxCost = round <= 2 ? 2 : round <= 4 ? 3 : 4;

  const preferred = HEROES.filter(
    (h) => h.cost <= maxCost && h[profile.focusType] === profile.focusValue
  );
  const fallback = HEROES.filter((h) => h.cost <= maxCost);

  const units = [];
  for (let i = 0; i < unitCount; i += 1) {
    const usePref = preferred.length > 0 && (i < Math.ceil(unitCount * 0.65) || rng() < 0.7);
    const pool = usePref ? preferred : fallback;
    const hero = pool[Math.floor(rng() * pool.length)];

    let star = 1;
    if (round >= 7 && rng() < 0.25) star = 3;
    else if (round >= 3 && rng() < 0.55) star = 2;

    const slot = ENEMY_HEX_SLOTS[i % ENEMY_HEX_SLOTS.length];
    units.push({
      heroId: hero.id,
      star,
      row: slot.row,
      col: slot.col,
    });
  }

  return units;
}

export function createTournamentState({ playerName = '你（製作人）', rng = Math.random } = {}) {
  const players = [
    {
      id: 'player',
      name: playerName,
      isHuman: true,
      hp: 100,
      alive: true,
      placement: null,
      wins: 0,
      losses: 0,
      focusLabel: '自由流派',
      board: [],
    },
    ...AI_PROFILES.map((p) => ({
      id: p.id,
      name: p.name,
      isHuman: false,
      profile: p,
      hp: 100,
      alive: true,
      placement: null,
      wins: 0,
      losses: 0,
      focusLabel: p.focusValue,
      board: buildAiBoard(p, 1, rng),
    })),
  ];

  const state = {
    round: 1,
    players,
    eliminatedOrder: [],
    currentOpponentId: null,
    finished: false,
    winnerId: null,
  };

  pickNextOpponent(state, { rng });
  return state;
}

export function pickNextOpponent(tournament, { rng = Math.random } = {}) {
  const aliveAis = tournament.players.filter((p) => !p.isHuman && p.alive);
  if (aliveAis.length === 0) {
    tournament.currentOpponentId = null;
    return null;
  }
  const picked = aliveAis[Math.floor(rng() * aliveAis.length)];
  tournament.currentOpponentId = picked.id;
  return picked;
}

export function getTournamentOpponent(tournament) {
  return tournament.players.find((p) => p.id === tournament.currentOpponentId) ?? null;
}

function eliminateIfDead(tournament, contestant) {
  if (contestant.hp <= 0 && contestant.alive) {
    contestant.hp = 0;
    contestant.alive = false;
    const remainingAlive = tournament.players.filter((p) => p.alive).length;
    contestant.placement = remainingAlive + 1;
    tournament.eliminatedOrder.push(contestant.id);
  }
}

/**
 * 結算玩家與本回合 AI 對手的戰鬥，同時模擬其餘存活 AI 兩兩對決並推進下一回合
 */
export function resolveTournamentRound(
  tournament,
  { playerWon, playerDamageTaken = 0, remainingPlayerUnits = 1, altars = [], rng = Math.random } = {}
) {
  const human = tournament.players.find((p) => p.isHuman);
  const opponent = getTournamentOpponent(tournament);

  if (human && human.alive && opponent && opponent.alive) {
    if (playerWon) {
      human.wins += 1;
      opponent.losses += 1;
      const dmgToAi = 6 + remainingPlayerUnits * 4 + tournament.round;
      opponent.hp = Math.max(0, opponent.hp - dmgToAi);
      eliminateIfDead(tournament, opponent);
    } else {
      human.losses += 1;
      opponent.wins += 1;
      const dmgToPlayer = Math.max(6, playerDamageTaken + Math.floor(tournament.round / 2));
      human.hp = Math.max(0, human.hp - dmgToPlayer);
      eliminateIfDead(tournament, human);
    }
  }

  // 其餘存活 AI 兩兩自動模擬對決
  const otherAis = tournament.players.filter(
    (p) => !p.isHuman && p.alive && p.id !== opponent?.id
  );
  for (let i = 0; i + 1 < otherAis.length; i += 2) {
    const a = otherAis[i];
    const b = otherAis[i + 1];
    // 將 A 棋盤鏡像到玩家半場作為對戰雙方
    const aUnits = a.board.map((u) => ({
      ...u,
      row: BOARD_ROWS - 1 - u.row,
      col: BOARD_COLS - 1 - u.col,
    }));
    const sim = simulateCombat({
      playerUnits: aUnits,
      enemyUnits: b.board,
      altars,
      rng,
    });
    if (sim.winner === 'player') {
      a.wins += 1;
      b.losses += 1;
      b.hp = Math.max(0, b.hp - (7 + sim.remainingPlayers * 3));
      eliminateIfDead(tournament, b);
    } else {
      b.wins += 1;
      a.losses += 1;
      a.hp = Math.max(0, a.hp - (7 + sim.remainingEnemies * 3));
      eliminateIfDead(tournament, a);
    }
  }

  // 檢查冠軍或玩家淘汰
  const aliveAll = tournament.players.filter((p) => p.alive);
  if (aliveAll.length <= 1) {
    tournament.finished = true;
    if (aliveAll.length === 1) {
      aliveAll[0].placement = 1;
      tournament.winnerId = aliveAll[0].id;
    }
  } else if (!human.alive) {
    tournament.finished = true;
  } else {
    tournament.round += 1;
    for (const p of tournament.players) {
      if (!p.isHuman && p.alive) {
        p.board = buildAiBoard(p.profile, tournament.round, rng);
      }
    }
    pickNextOpponent(tournament, { rng });
  }

  return {
    finished: tournament.finished,
    humanAlive: human.alive,
    humanHp: human.hp,
    humanPlacement: human.placement ?? (tournament.winnerId === 'player' ? 1 : null),
    standings: getTournamentStandings(tournament),
  };
}

export function getTournamentStandings(tournament) {
  return [...tournament.players].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (a.alive && b.alive) return b.hp - a.hp;
    return (a.placement ?? 99) - (b.placement ?? 99);
  });
}
