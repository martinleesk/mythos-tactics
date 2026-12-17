/**
 * 諸神祭壇選秀轉盤（Pantheon Draft Carousel）純邏輯引擎
 * 嚴格遵守 AGENTS.md 紅線：零 Three.js、零 DOM 依賴，支援確定性單元測試
 */

import { HEROES } from '../data/heroes.js';
import { MATERIALS } from '../data/relics.js';
import { tryAutoStarUp } from './economy.js';

const MATERIAL_LIST = Object.values(MATERIALS);

export const CAROUSEL_STAGES = Object.freeze([1, 4, 7]);

export function shouldTriggerCarousel(stage, triggeredStages = []) {
  return CAROUSEL_STAGES.includes(stage) && !triggeredStages.includes(stage);
}

/**
 * 依當前關卡階段生成 6 位環繞祭壇旋轉嘅「英雄＋附帶基礎神材」選秀名額
 */
export function generateCarouselOffers(stage = 1, rng = Math.random) {
  const allowedCosts = stage <= 1
    ? [1, 2]
    : stage <= 4
      ? [2, 3]
      : [3, 4];

  const pool = HEROES.filter((h) => allowedCosts.includes(h.cost));
  const candidates = pool.length >= 6 ? [...pool] : [...HEROES];

  // Fisher-Yates 洗牌選出 6 位不重複英雄
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const offers = [];
  for (let i = 0; i < 6; i += 1) {
    const hero = candidates[i % candidates.length];
    const mat = MATERIAL_LIST[Math.floor(rng() * MATERIAL_LIST.length)];
    offers.push({
      slotIndex: i,
      heroId: hero.id,
      heroName: hero.name,
      cost: hero.cost,
      pantheon: hero.pantheon,
      materialId: mat.id,
      materialName: mat.name,
      materialIcon: mat.icon,
    });
  }
  return offers;
}

/**
 * 玩家搶先領取選秀名額：英雄加入備戰席（滿席時仍允許直達三合一升星，或自動替入首位空位），神材加入背包
 */
export function claimCarouselOffer(state, offer) {
  if (!state || !offer) return { ok: false, reason: 'INVALID_OFFER' };

  const unit = {
    instanceId: `u_${state.nextInstanceId++}`,
    heroId: offer.heroId,
    star: 1,
    items: [],
  };

  const emptyIdx = state.bench.findIndex((slot) => slot === null);
  let placedInBench = false;
  if (emptyIdx !== -1) {
    state.bench[emptyIdx] = unit;
    placedInBench = true;
  } else {
    // 備戰席全滿時直接送入暫存並檢查能否觸發三合一升星，否則退還等值聖幣避免玩家損失
    const existingSame = [
      ...state.board.filter((u) => u.heroId === offer.heroId && u.star === 1),
      ...state.bench.filter((u) => u && u.heroId === offer.heroId && u.star === 1),
    ];
    if (existingSame.length >= 2) {
      state.bench.push(unit);
      placedInBench = true;
    } else {
      state.gold += offer.cost;
    }
  }

  const upgrades = placedInBench ? tryAutoStarUp(state, offer.heroId) : [];
  if (state.bench.length > 8) {
    state.bench = state.bench.slice(0, 8);
  }

  if (!Array.isArray(state.materials)) state.materials = [];
  state.materials.push(offer.materialId);

  return {
    ok: true,
    offer,
    placedInBench,
    upgrades,
  };
}
