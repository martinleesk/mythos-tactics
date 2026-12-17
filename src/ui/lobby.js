/**
 * 主大廳（Home Lobby）、16 神話英雄圖鑑賞析（Hero Gallery）與完整戰績結算畫面控制器
 */

import { HEROES, getHeroById } from '../data/heroes.js';
import { PANTHEON_SYNERGIES, ROLE_SYNERGIES } from '../data/synergies.js';
import { TACTICIANS } from '../data/tacticians.js';
import { applyRankDelta, calculateRankDelta, getRankInfo } from '../engine/ranked.js';
import { createRoomCode } from '../engine/roomProtocol.js';
import { HeroViewer3D } from '../render3d/heroViewer3d.js';

const SPOTLIGHT_IDS = ['sun_wukong', 'nezha', 'nine_tailed_fox', 'zeus', 'athena', 'thor', 'orochi'];

export class LobbyController {
  constructor(handlers) {
    this.handlers = handlers;
    this.activePantheon = 'all';
    this.selectedHeroId = HEROES[0]?.id ?? 'sun_wukong';

    this.lobbyEl = document.getElementById('lobby-screen');
    this.spotlightEl = document.getElementById('lobby-spotlight');
    this.tacticianBar = document.getElementById('lobby-tactician-bar');
    this.rankCardEl = document.getElementById('lobby-rank-card');
    this.selectedTacticianId = localStorage.getItem('mythos_tactician') || 'jade_dragon';
    this.rankLp = Number(localStorage.getItem('mythos_tactics_rank_lp') || 0) || 0;
    this.galleryModal = document.getElementById('gallery-modal');
    this.galleryTabs = document.getElementById('gallery-tabs');
    this.galleryGrid = document.getElementById('gallery-grid');
    this.galleryDetail = document.getElementById('gallery-detail');
    this.endgameSummary = document.getElementById('endgame-summary');
    this.heroViewer3d = null;

    this._renderSpotlight();
    this._renderTacticianPicker();
    this._renderRankCard();
    this._bindEvents();
  }

  _renderRankCard() {
    if (!this.rankCardEl) return;
    const info = getRankInfo(this.rankLp);
    const nextText = info.tier.nextLp === null
      ? '已登頂最高段位'
      : `距下一段位尚差 ${info.lpToNext} LP`;
    this.rankCardEl.innerHTML = `
      <span class="rank-icon">${info.tier.icon}</span>
      <div class="rank-meta">
        <div class="rank-title-line">
          <strong style="color:${info.tier.color}">${info.tier.name}</strong>
          <span class="rank-lp">${info.lp} LP</span>
        </div>
        <div class="rank-bar"><div class="rank-bar-fill" style="width:${info.progressPct}%;background:${info.tier.color}"></div></div>
        <small class="rank-next">${nextText}</small>
      </div>
    `;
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
    document.getElementById('lobby-pvp-btn')?.addEventListener('click', () => {
      document.getElementById('room-modal')?.classList.remove('hidden');
    });
    document.getElementById('room-close-btn')?.addEventListener('click', () => {
      document.getElementById('room-modal')?.classList.add('hidden');
    });
    document.getElementById('room-create-btn')?.addEventListener('click', () => {
      const code = createRoomCode();
      const codeInput = document.getElementById('room-code-input');
      if (codeInput) codeInput.value = code;
      this._connectRoom(code);
    });
    document.getElementById('room-join-btn')?.addEventListener('click', () => {
      const code = document.getElementById('room-code-input')?.value || '';
      this._connectRoom(code);
    });
    document.getElementById('room-ready-btn')?.addEventListener('click', () => {
      this._roomReady = !this._roomReady;
      this.handlers.onRoomReady?.(this._roomReady);
    });
    document.getElementById('room-start-btn')?.addEventListener('click', () => {
      document.getElementById('room-modal')?.classList.add('hidden');
      this.hideLobby();
      this.handlers.onStartMode?.('pvp');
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
      this.heroViewer3d?.stop();
    });
  }

  _connectRoom(code) {
    const name = document.getElementById('room-name-input')?.value || '神話弈師';
    const serverUrl = document.getElementById('room-server-input')?.value || '';
    this._roomReady = false;
    const ok = this.handlers.onConnectRoom?.({ roomCode: code, playerName: name, serverUrl });
    if (ok) {
      document.getElementById('room-ready-btn')?.classList.remove('hidden');
      document.getElementById('room-start-btn')?.classList.remove('hidden');
    }
  }

  renderRoomPlayers(players = []) {
    const listEl = document.getElementById('room-player-list');
    if (!listEl) return;
    listEl.innerHTML = players.map((p) => `
      <div class="room-player-row">
        <span>👤 ${p.name}</span>
        <span class="room-ready-tag ${p.ready ? 'ready' : ''}">${p.ready ? '✅ 已準備' : '⏳ 整備中'}</span>
      </div>
    `).join('');
  }

  setRoomStatus(text) {
    const el = document.getElementById('room-status');
    if (el) el.textContent = text;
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
    this.heroViewer3d?.start();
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

    // 保留 3D 舞台容器不被清空重覆建立 WebGLRenderer
    let stageWrap = this.galleryDetail.querySelector('#gallery-3d-wrap');
    let infoWrap = this.galleryDetail.querySelector('#gallery-info-wrap');
    if (!stageWrap || !infoWrap) {
      this.galleryDetail.innerHTML = `
        <div id="gallery-3d-wrap" class="gallery-3d-wrap">
          <div id="gallery-3d-stage" class="gallery-3d-stage" title="左右拖曳可 360° 旋轉欣賞 3D 英雄"></div>
          <div class="gallery-3d-hint">👆 左右拖曳 360° 旋轉賞析真 3D 骨骼模型</div>
          <div class="gallery-anim-row">
            <button type="button" class="gallery-anim-btn" data-anim="idle">🧍 待機</button>
            <button type="button" class="gallery-anim-btn" data-anim="run">🏃 跑步</button>
            <button type="button" class="gallery-anim-btn" data-anim="attack">⚔ 普攻</button>
            <button type="button" class="gallery-anim-btn" data-anim="cast">✨ 大招</button>
          </div>
        </div>
        <div id="gallery-info-wrap"></div>
      `;
      stageWrap = this.galleryDetail.querySelector('#gallery-3d-wrap');
      infoWrap = this.galleryDetail.querySelector('#gallery-info-wrap');
      const stageEl = stageWrap.querySelector('#gallery-3d-stage');
      this.heroViewer3d = new HeroViewer3D(stageEl);
      stageWrap.querySelectorAll('.gallery-anim-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.heroViewer3d?.playAnim(btn.dataset.anim);
        });
      });
    }

    this.heroViewer3d?.showHero(hero);
    this.heroViewer3d?.start();

    infoWrap.innerHTML = `
      <div class="gallery-detail-top">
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

  renderEndgameSummary({ board = [], combatSummary = [], mode = 'trial', victory = false, stage = 1, placement = null } = {}) {
    if (!this.endgameSummary) return;

    const delta = calculateRankDelta({ mode, victory, stage, placement });
    const rankRes = applyRankDelta(this.rankLp, delta);
    this.rankLp = rankRes.after.lp;
    try { localStorage.setItem('mythos_tactics_rank_lp', String(this.rankLp)); } catch {}
    this._renderRankCard();

    const deltaSign = rankRes.delta >= 0 ? `+${rankRes.delta}` : `${rankRes.delta}`;
    const promoHtml = rankRes.promoted
      ? `<span class="rank-promo-tag">🎉 晉升 ${rankRes.after.tier.icon} ${rankRes.after.tier.name}！</span>`
      : '';
    const rankHtml = `
      <div class="summary-rank">
        <span>${rankRes.after.tier.icon} <strong style="color:${rankRes.after.tier.color}">${rankRes.after.tier.name}</strong>（${rankRes.after.lp} LP）</span>
        <span class="summary-lp-delta ${rankRes.delta >= 0 ? 'pos' : 'neg'}">${deltaSign} LP</span>
        ${promoHtml}
      </div>
    `;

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
      ${rankHtml}
      ${mvpHtml}
      <div class="summary-squad-label">最終出戰陣容（${board.length} 名神祇）</div>
      <div class="summary-squad">${squadHtml || '<span class="muted">尚未派出英雄</span>'}</div>
    `;
  }
}
