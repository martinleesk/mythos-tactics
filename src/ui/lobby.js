/**
 * 主大廳（Home Lobby）、16 神話英雄圖鑑賞析（Hero Gallery）與完整戰績結算畫面控制器
 */

import { HEROES, getHeroById } from '../data/heroes.js';
import { PANTHEON_SYNERGIES, ROLE_SYNERGIES } from '../data/synergies.js';
import { TACTICIANS } from '../data/tacticians.js';

const SPOTLIGHT_IDS = ['sun_wukong', 'nezha', 'nine_tailed_fox', 'zeus', 'athena', 'thor', 'orochi'];

export class LobbyController {
  constructor(handlers) {
    this.handlers = handlers;
    this.activePantheon = 'all';
    this.selectedHeroId = HEROES[0]?.id ?? 'sun_wukong';

    this.lobbyEl = document.getElementById('lobby-screen');
    this.spotlightEl = document.getElementById('lobby-spotlight');
    this.tacticianBar = document.getElementById('lobby-tactician-bar');
    this.selectedTacticianId = localStorage.getItem('mythos_tactician') || 'jade_dragon';
    this.galleryModal = document.getElementById('gallery-modal');
    this.galleryTabs = document.getElementById('gallery-tabs');
    this.galleryGrid = document.getElementById('gallery-grid');
    this.galleryDetail = document.getElementById('gallery-detail');
    this.endgameSummary = document.getElementById('endgame-summary');

    this._renderSpotlight();
    this._renderTacticianPicker();
    this._bindEvents();
  }

  _renderTacticianPicker() {
    if (!this.tacticianBar) return;
    this.tacticianBar.innerHTML = '<span class="tactician-label">出戰小靈獸：</span>';
    for (const t of TACTICIANS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tactician-pill${this.selectedTacticianId === t.id ? ' active' : ''}`;
      btn.textContent = `${t.icon} ${t.name}`;
      btn.title = t.subtitle;
      btn.addEventListener('click', () => {
        this.selectedTacticianId = t.id;
        try { localStorage.setItem('mythos_tactician', t.id); } catch {}
        this._renderTacticianPicker();
        this.handlers.onSelectTactician?.(t.id);
      });
      this.tacticianBar.appendChild(btn);
    }
  }

  _bindEvents() {
    document.getElementById('lobby-play-trial')?.addEventListener('click', () => {
      this.hideLobby();
      this.handlers.onStartMode?.('trial');
    });
    document.getElementById('lobby-play-tournament')?.addEventListener('click', () => {
      this.hideLobby();
      this.handlers.onStartMode?.('tournament');
    });
    document.getElementById('lobby-gallery-btn')?.addEventListener('click', () => {
      this.openGallery();
    });
    document.getElementById('lobby-guide-btn')?.addEventListener('click', () => {
      document.getElementById('guide-modal')?.classList.remove('hidden');
    });
    document.getElementById('lobby-bgm-btn')?.addEventListener('click', () => {
      this.handlers.onToggleBgm?.();
    });
    document.getElementById('home-btn')?.addEventListener('click', () => {
      this.showLobby();
      this.handlers.onReturnLobby?.();
    });
    document.getElementById('endgame-lobby-btn')?.addEventListener('click', () => {
      document.getElementById('endgame-modal')?.classList.add('hidden');
      this.showLobby();
      this.handlers.onReturnLobby?.();
    });
    document.getElementById('gallery-close-btn')?.addEventListener('click', () => {
      this.galleryModal?.classList.add('hidden');
    });
  }

  showLobby() {
    document.body.classList.add('in-lobby');
    this.lobbyEl?.classList.remove('hidden');
  }

  hideLobby() {
    document.body.classList.remove('in-lobby');
    this.lobbyEl?.classList.add('hidden');
  }

  _renderSpotlight() {
    if (!this.spotlightEl) return;
    this.spotlightEl.innerHTML = '';
    for (const id of SPOTLIGHT_IDS) {
      const hero = getHeroById(id);
      if (!hero) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `spotlight-chip cost-${hero.cost}`;
      btn.innerHTML = `
        <img src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" loading="lazy" />
        <span>${hero.name}</span>
      `;
      btn.addEventListener('click', () => {
        this.selectedHeroId = hero.id;
        this.openGallery();
      });
      this.spotlightEl.appendChild(btn);
    }
  }

  openGallery() {
    if (!this.galleryModal) return;
    this.galleryModal.classList.remove('hidden');
    this._renderGalleryTabs();
    this._renderGalleryGrid();
    this._renderHeroDetail();
  }

  _renderGalleryTabs() {
    if (!this.galleryTabs) return;
    const tabs = [{ id: 'all', name: `全部 (${HEROES.length})` }];
    for (const [id, p] of Object.entries(PANTHEON_SYNERGIES)) {
      tabs.push({ id, name: p.name });
    }
    this.galleryTabs.innerHTML = '';
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gallery-tab${this.activePantheon === t.id ? ' active' : ''}`;
      btn.textContent = t.name;
      btn.addEventListener('click', () => {
        this.activePantheon = t.id;
        this._renderGalleryTabs();
        this._renderGalleryGrid();
      });
      this.galleryTabs.appendChild(btn);
    }
  }

  _renderGalleryGrid() {
    if (!this.galleryGrid) return;
    const list = this.activePantheon === 'all'
      ? HEROES
      : HEROES.filter((h) => h.pantheon === this.activePantheon);

    this.galleryGrid.innerHTML = '';
    for (const hero of list) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `gallery-hero-card cost-${hero.cost}${this.selectedHeroId === hero.id ? ' selected' : ''}`;
      card.innerHTML = `
        <img src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" loading="lazy" />
        <div class="gallery-hero-meta">
          <strong>${hero.name}</strong>
          <span>${hero.cost}✦</span>
        </div>
      `;
      card.addEventListener('click', () => {
        this.selectedHeroId = hero.id;
        this._renderGalleryGrid();
        this._renderHeroDetail();
      });
      this.galleryGrid.appendChild(card);
    }
  }

  _renderHeroDetail() {
    if (!this.galleryDetail) return;
    const hero = getHeroById(this.selectedHeroId) ?? HEROES[0];
    if (!hero) return;
    const pName = PANTHEON_SYNERGIES[hero.pantheon]?.name ?? hero.pantheon;
    const rName = ROLE_SYNERGIES[hero.role]?.name ?? hero.role;
    this.galleryDetail.innerHTML = `
      <div class="gallery-detail-top">
        <img class="gallery-detail-img cost-${hero.cost}" src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" />
        <div class="gallery-detail-head">
          <h3>${hero.name} <span class="detail-cost">${hero.cost}✦</span></h3>
          <div class="detail-tags">
            <span class="detail-tag">${pName}</span>
            <span class="detail-tag">${rName}</span>
            <span class="detail-tag">3D 真骨骼實裝</span>
          </div>
          <div class="detail-stats">
            <span>❤ 生命 ${hero.maxHp}</span>
            <span>⚔ 攻擊 ${hero.atk}</span>
            <span>🛡 護甲 ${hero.armor}</span>
            <span>🎯 射程 ${hero.range} 格</span>
            <span>💧 魔力 ${hero.startMana}/${hero.maxMana}</span>
          </div>
        </div>
      </div>
      <div class="detail-skill-box">
        <div class="detail-skill-title">✨ 專屬神話大招：${hero.skill.name}</div>
        <p class="detail-skill-desc">${hero.skill.description ?? `釋放強大神話技能，對敵軍造成毀滅性打擊或保護友軍。`}</p>
      </div>
    `;
  }

  renderEndgameSummary({ board = [], combatSummary = [] } = {}) {
    if (!this.endgameSummary) return;
    const playerStats = combatSummary.filter((s) => s.side === 'player').sort((a, b) => (b.damageDealt || 0) - (a.damageDealt || 0));
    const mvp = playerStats[0] ?? null;

    const squadHtml = board.map((u) => {
      const h = getHeroById(u.heroId);
      if (!h) return '';
      return `
        <div class="summary-unit cost-${h.cost}">
          <img src="./assets/portraits/${h.id}.jpg" alt="${h.name}" />
          <span>${h.name} ${'★'.repeat(u.star)}</span>
        </div>
      `;
    }).join('');

    const mvpHtml = mvp
      ? `<div class="summary-mvp">🏅 本局 MVP：<strong>${mvp.name}</strong>（輸出 <strong>${Math.round(mvp.damageDealt || 0)}</strong> 傷害）</div>`
      : '';

    this.endgameSummary.innerHTML = `
      ${mvpHtml}
      <div class="summary-squad-label">最終出戰陣容（${board.length} 名神祇）</div>
      <div class="summary-squad">${squadHtml || '<span class="muted">尚未派出英雄</span>'}</div>
    `;
  }
}
