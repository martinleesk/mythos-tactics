/**
 * 2D HUD、商店、備戰席、浮動血條與 3 步驟新手引導
 */

import { getHeroById } from '../data/heroes.js';
import { PANTHEON_SYNERGIES, ROLE_SYNERGIES } from '../data/synergies.js';
import { calculateInterest, calculateSellValue } from '../engine/economy.js';

const ALTAR_DESC = Object.freeze({
  anvil_of_thunder: { color: '#52c7ff', text: '雷神之砧：開戰 +40 魔力' },
  mystic_mist:      { color: '#5ef2c0', text: '靈山仙霧：閃避 +25%' },
  solar_altar:      { color: '#ff9d2e', text: '日輪祭壇：攻擊 +25%' },
  olympus_flame:    { color: '#ff5e7e', text: '聖火祭壇：每秒回血 5%' },
});

const STAR_TEXT = Object.freeze({ 1: '★', 2: '★★', 3: '★★★' });

export class HudController {
  constructor(callbacks) {
    this.cb = callbacks;

    this.elStage = document.getElementById('stage-badge');
    this.elPhase = document.getElementById('phase-badge');
    this.elHp = document.getElementById('hp-badge');
    this.elGold = document.getElementById('gold-badge');
    this.elLevel = document.getElementById('level-badge');
    this.elSynergy = document.getElementById('synergy-list');
    this.elAltars = document.getElementById('altar-list');
    this.elBench = document.getElementById('bench-slots');
    this.elShop = document.getElementById('shop-cards');
    this.elFloating = document.getElementById('floating-layer');

    this.elSelectionBar = document.getElementById('selection-bar');
    this.elSelectionText = document.getElementById('selection-text');
    this.elRecallBtn = document.getElementById('recall-btn');
    this.elSellBtn = document.getElementById('sell-btn');
    this.elCancelSelectBtn = document.getElementById('cancel-select-btn');

    this.elBuyXpBtn = document.getElementById('buy-xp-btn');
    this.elRerollBtn = document.getElementById('reroll-btn');
    this.elBattleBtn = document.getElementById('battle-btn');
    this.elThemeSelect = document.getElementById('theme-select');
    this.elMuteBtn = document.getElementById('mute-btn');
    this.elGuideBtn = document.getElementById('guide-btn');

    this.elToast = document.getElementById('toast-banner');
    this.elGuideModal = document.getElementById('guide-modal');
    this.elGuideCloseBtn = document.getElementById('guide-close-btn');
    this.elEndgameModal = document.getElementById('endgame-modal');
    this.elEndgameTitle = document.getElementById('endgame-title');
    this.elEndgameDesc = document.getElementById('endgame-desc');
    this.elRestartBtn = document.getElementById('restart-btn');

    this.toastTimer = null;
    this.unitBarEls = new Map();

    this._bindEvents();
  }

  _bindEvents() {
    this.elBuyXpBtn.addEventListener('click', () => this.cb.onBuyXp());
    this.elRerollBtn.addEventListener('click', () => this.cb.onReroll());
    this.elBattleBtn.addEventListener('click', () => this.cb.onStartBattle());
    this.elRecallBtn.addEventListener('click', () => this.cb.onRecallSelected());
    this.elSellBtn.addEventListener('click', () => this.cb.onSellSelected());
    this.elCancelSelectBtn.addEventListener('click', () => this.cb.onCancelSelection());
    this.elThemeSelect.addEventListener('change', (e) => this.cb.onThemeChange(e.target.value));
    this.elMuteBtn.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.elMuteBtn.textContent = muted ? '🔇' : '🔊';
    });
    this.elGuideBtn.addEventListener('click', () => this.showGuide(true));
    this.elGuideCloseBtn.addEventListener('click', () => {
      this.showGuide(false);
      try { localStorage.setItem('mythos_tactics_guide_seen', '1'); } catch {}
    });
    this.elRestartBtn.addEventListener('click', () => {
      this.elEndgameModal.classList.add('hidden');
      this.cb.onRestart();
    });
  }

  maybeShowFirstTimeGuide() {
    try {
      if (!localStorage.getItem('mythos_tactics_guide_seen')) {
        this.showGuide(true);
      }
    } catch {
      this.showGuide(true);
    }
  }

  showGuide(visible) {
    this.elGuideModal.classList.toggle('hidden', !visible);
  }

  showToast(message, durationMs = 2400) {
    this.elToast.textContent = message;
    this.elToast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.elToast.classList.add('hidden');
    }, durationMs);
  }

  showEndgame({ victory, stage }) {
    this.elEndgameTitle.textContent = victory ? '🏆 諸神試煉通關！' : '⚔ 試煉落幕';
    this.elEndgameDesc.textContent = victory
      ? `恭喜制霸全部 ${stage} 關諸神試煉！你可以立刻再戰一局，嘗試不同神系共鳴與神壇靈格站位。`
      : `你在第 ${stage} 關倒下了。善用「神壇靈格」加成與三合一升階，再挑戰一次吧！`;
    this.elEndgameModal.classList.remove('hidden');
  }

  renderState({ state, phase, totalStages, synergies, altars, selection }) {
    const isPrep = phase === 'prep';
    const interest = calculateInterest(state.gold);

    this.elStage.textContent = `第 ${Math.min(state.round, totalStages)} / ${totalStages} 關`;
    this.elPhase.textContent = isPrep ? '備戰布陣' : '自動戰鬥中';
    this.elHp.textContent = `❤ ${state.playerHp}`;
    this.elGold.textContent = `✦ ${state.gold} 聖幣 (+${interest}息)`;
    this.elLevel.textContent = `Lv.${state.level} · 上場 ${state.board.length}/${state.level}`;

    this.elBuyXpBtn.disabled = !isPrep || state.gold < 4;
    this.elRerollBtn.disabled = !isPrep || state.gold < 2;
    this.elBattleBtn.disabled = !isPrep || state.board.length === 0;

    // 共鳴列表
    const entries = [
      ...Object.values(synergies.pantheons),
      ...Object.values(synergies.roles),
    ].filter((s) => s.count > 0).sort((a, b) => b.tierIndex - a.tierIndex || b.count - a.count);

    this.elSynergy.innerHTML = entries.length === 0
      ? '<div class="synergy-item">尚未觸發共鳴</div>'
      : entries.map((s) => `
          <div class="synergy-item ${s.activeTier ? 'active' : ''}">
            <span>${s.name}</span>
            <span>${s.count} / ${s.count >= 2 ? 4 : 2}</span>
          </div>
        `).join('');

    // 本局神壇靈格（去重顯示玩家半場）
    const uniqueTypes = [...new Set(altars.filter((a) => a.side === 'player').map((a) => a.typeId))];
    this.elAltars.innerHTML = uniqueTypes.map((typeId) => {
      const info = ALTAR_DESC[typeId] ?? { color: '#facc15', text: typeId };
      return `<div class="altar-item"><span class="altar-dot" style="background:${info.color}"></span><span>${info.text}</span></div>`;
    }).join('');

    // 備戰席
    this.elBench.innerHTML = '';
    state.bench.forEach((unit, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = selection?.source === 'bench' && selection.benchIndex === idx;
      btn.className = `bench-slot ${unit ? '' : 'empty'} ${isSelected ? 'selected' : ''}`;
      if (unit) {
        const hero = getHeroById(unit.heroId);
        btn.innerHTML = `<strong>${hero.name}</strong><span>${STAR_TEXT[unit.star] ?? '★'}</span>`;
        btn.addEventListener('click', () => this.cb.onSelectBench(idx));
      } else {
        btn.textContent = '空位';
      }
      this.elBench.appendChild(btn);
    });

    // 招募商店
    this.elShop.innerHTML = '';
    state.shop.forEach((offer, idx) => {
      const hero = getHeroById(offer.heroId);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'shop-card';
      card.disabled = !isPrep || offer.purchased || state.gold < offer.cost;
      const pName = PANTHEON_SYNERGIES[hero.pantheon]?.name ?? hero.pantheon;
      const rName = ROLE_SYNERGIES[hero.role]?.name ?? hero.role;
      card.innerHTML = `
        <div class="shop-card-top">
          <span>${offer.purchased ? '已招募' : hero.name}</span>
          <span class="shop-card-cost">${offer.cost}✦</span>
        </div>
        <div class="shop-card-tags">${pName} · ${rName}</div>
        <div class="shop-card-skill">${hero.skill.name}</div>
      `;
      card.addEventListener('click', () => this.cb.onBuyShop(idx));
      this.elShop.appendChild(card);
    });

    // 選取操作條
    if (isPrep && selection) {
      const hero = getHeroById(selection.unit.heroId);
      const sellVal = calculateSellValue(selection.unit.heroId, selection.unit.star);
      this.elSelectionText.textContent = `已選取 ${hero.name} ${STAR_TEXT[selection.unit.star]} — 點擊己方六角格上場／換位`;
      this.elSellBtn.textContent = `出售 (+${sellVal}✦)`;
      this.elRecallBtn.classList.toggle('hidden', selection.source !== 'board');
      this.elSelectionBar.classList.remove('hidden');
    } else {
      this.elSelectionBar.classList.add('hidden');
    }
  }

  syncFloatingBars(projectedUnits) {
    const activeIds = new Set();

    for (const u of projectedUnits) {
      if (!u.visible || !u.alive) continue;
      activeIds.add(u.id);

      let el = this.unitBarEls.get(u.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'unit-bar';
        el.innerHTML = `
          <div class="unit-bar-name"></div>
          <div class="bar-track"><div class="bar-hp"></div><div class="bar-shield"></div></div>
          <div class="bar-mana-track"><div class="bar-mana"></div></div>
        `;
        this.elFloating.appendChild(el);
        this.unitBarEls.set(u.id, el);
      }

      el.style.left = `${u.x}px`;
      el.style.top = `${u.y}px`;
      el.querySelector('.unit-bar-name').textContent = `${u.name} ${STAR_TEXT[u.star] ?? '★'}`;

      const hpEl = el.querySelector('.bar-hp');
      hpEl.className = `bar-hp ${u.side === 'enemy' ? 'enemy' : ''}`;
      hpEl.style.width = `${Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100))}%`;

      const shieldPct = Math.min(100, ((u.shield || 0) / u.maxHp) * 100);
      el.querySelector('.bar-shield').style.width = `${shieldPct}%`;

      const manaPct = Math.max(0, Math.min(100, ((u.mana || 0) / (u.maxMana || 100)) * 100));
      el.querySelector('.bar-mana').style.width = `${manaPct}%`;
    }

    for (const [id, el] of this.unitBarEls.entries()) {
      if (!activeIds.has(id)) {
        el.remove();
        this.unitBarEls.delete(id);
      }
    }
  }

  spawnCallout(x, y, text, variant = 'skill') {
    const el = document.createElement('div');
    el.className = `floating-callout ${variant}`;
    const jitterX = variant === 'dmg' || variant === 'crit' ? (Math.random() - 0.5) * 26 : 0;
    el.style.left = `${x + jitterX}px`;
    el.style.top = `${y}px`;
    el.textContent = text;
    this.elFloating.appendChild(el);
    setTimeout(() => el.remove(), variant === 'dmg' ? 680 : 980);
  }
}
