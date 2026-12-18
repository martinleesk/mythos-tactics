/**
 * 主大廳（Home Lobby）、16 神話英雄圖鑑賞析（Hero Gallery）與完整戰績結算畫面控制器
 */

import { HEROES, getHeroById } from '../data/heroes.js';
import { PANTHEON_SYNERGIES, ROLE_SYNERGIES } from '../data/synergies.js';
import { TACTICIANS, getTacticianById } from '../data/tacticians.js';
import { fetchLeaderboardTop, getDailyChallengeKey } from '../net/ghostClient.js';
import { applyRankDelta, calculateRankDelta, getRankInfo } from '../engine/ranked.js';
import { getWinnerMoment } from '../data/winnerMoments.js';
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
    this.tacticianShowcaseEl = document.getElementById('hub-tactician-showcase');
    this.rankCardEl = document.getElementById('lobby-rank-card');
    this.selectedTacticianId = localStorage.getItem('mythos_tactician') || 'jade_dragon';
    this.rankLp = Number(localStorage.getItem('mythos_tactics_rank_lp') || 0) || 0;
    this.galleryModal = document.getElementById('gallery-modal');
    this.galleryTabs = document.getElementById('gallery-tabs');
    this.galleryGrid = document.getElementById('gallery-grid');
    this.galleryDetail = document.getElementById('gallery-detail');
    this.endgameSummary = document.getElementById('endgame-summary');
    this.heroViewer3d = null;
    this.winnerCinemaEl = document.getElementById('winner-cinema');
    this.winnerCinemaTimer = null;

    this._renderSpotlight();
    this._renderTacticianPicker();
    this._renderRankCard();
    this._initAuth();
    this._bindEvents();
  }

  _initAuth() {
    this.coverGateView = document.getElementById('cover-gate-view');
    this.hubMainView = document.getElementById('hub-main-view');
    this.hubPlayerNameEl = document.getElementById('hub-player-name');
    this.authBtn = document.getElementById('lobby-auth-btn');
    this.authModal = document.getElementById('auth-modal');
    this.authMode = 'login';
    this.currentUser = null;
    this.enteredHub = false;
    try {
      this.currentUser = localStorage.getItem('mythos_auth_current') || null;
    } catch {}
    this._refreshAuthUI();

    const tabLogin = document.getElementById('auth-tab-login');
    const tabSignup = document.getElementById('auth-tab-signup');
    const submitBtn = document.getElementById('auth-submit-btn');
    const guestBtn = document.getElementById('auth-guest-btn');
    const logoutBtn = document.getElementById('auth-logout-btn');
    const closeBtn = document.getElementById('auth-close-btn');
    const userInput = document.getElementById('auth-username');
    const passInput = document.getElementById('auth-password');
    const msgEl = document.getElementById('auth-msg');

    const setMode = (mode) => {
      this.authMode = mode;
      tabLogin?.classList.toggle('active', mode === 'login');
      tabSignup?.classList.toggle('active', mode === 'signup');
      if (submitBtn) submitBtn.textContent = mode === 'login' ? '登入' : '註冊並登入';
      if (msgEl) msgEl.textContent = '';
    };

    const openAuth = (mode = 'login') => {
      setMode(mode);
      if (userInput && this.currentUser) userInput.value = this.currentUser;
      if (passInput) passInput.value = '';
      if (msgEl) msgEl.textContent = '';
      this.authModal?.classList.remove('hidden');
    };

    document.getElementById('cover-open-login-btn')?.addEventListener('click', () => {
      if (this.currentUser) {
        this.enteredHub = true;
        this._refreshAuthUI();
      } else {
        openAuth('login');
      }
    });
    document.getElementById('cover-open-signup-btn')?.addEventListener('click', () => {
      openAuth(this.currentUser ? 'login' : 'signup');
    });
    document.getElementById('cover-guest-btn')?.addEventListener('click', () => {
      this.currentUser = '訪客弈師';
      this.enteredHub = true;
      try { localStorage.setItem('mythos_auth_current', this.currentUser); } catch {}
      this._refreshAuthUI();
    });
    this.authBtn?.addEventListener('click', () => openAuth('login'));
    closeBtn?.addEventListener('click', () => this.authModal?.classList.add('hidden'));
    tabLogin?.addEventListener('click', () => setMode('login'));
    tabSignup?.addEventListener('click', () => setMode('signup'));

    submitBtn?.addEventListener('click', () => {
      const uname = (userInput?.value || '').trim();
      const pwd = (passInput?.value || '').trim();
      if (uname.length < 2) {
        if (msgEl) msgEl.textContent = '請輸入至少 2 個字嘅弈師名稱';
        return;
      }
      if (pwd.length < 4) {
        if (msgEl) msgEl.textContent = '密碼需至少 4 碼';
        return;
      }
      let users = {};
      try { users = JSON.parse(localStorage.getItem('mythos_auth_users') || '{}'); } catch {}
      if (this.authMode === 'signup') {
        if (users[uname]) {
          if (msgEl) msgEl.textContent = '此帳號已存在，請切換至「登入帳號」';
          return;
        }
        users[uname] = { pwd, createdAt: Date.now() };
        try { localStorage.setItem('mythos_auth_users', JSON.stringify(users)); } catch {}
      } else {
        if (!users[uname]) {
          // 首次直接登入自動為新玩家建檔
          users[uname] = { pwd, createdAt: Date.now() };
          try { localStorage.setItem('mythos_auth_users', JSON.stringify(users)); } catch {}
        } else if (users[uname].pwd !== pwd) {
          if (msgEl) msgEl.textContent = '密碼不正確，請再試一次';
          return;
        }
      }
      this.currentUser = uname;
      this.enteredHub = true;
      try { localStorage.setItem('mythos_auth_current', uname); } catch {}
      this._refreshAuthUI();
      this.authModal?.classList.add('hidden');
    });

    guestBtn?.addEventListener('click', () => {
      this.currentUser = '訪客弈師';
      this.enteredHub = true;
      try { localStorage.setItem('mythos_auth_current', this.currentUser); } catch {}
      this._refreshAuthUI();
      this.authModal?.classList.add('hidden');
    });

    logoutBtn?.addEventListener('click', () => {
      this.currentUser = null;
      this.enteredHub = false;
      try { localStorage.removeItem('mythos_auth_current'); } catch {}
      this._refreshAuthUI();
      this.authModal?.classList.add('hidden');
    });
  }

  _refreshAuthUI() {
    const loggedIn = Boolean(this.currentUser);
    const showHub = loggedIn && this.enteredHub;
    this.coverGateView?.classList.toggle('hidden', showHub);
    this.hubMainView?.classList.toggle('hidden', !showHub);
    const backdrop = document.getElementById('lobby-backdrop');
    if (backdrop) {
      backdrop.classList.toggle('cover-bg', !showHub);
      backdrop.classList.toggle('hub-bg', showHub);
    }
    const coverPrimaryBtn = document.getElementById('cover-open-login-btn');
    const coverSecondaryBtn = document.getElementById('cover-open-signup-btn');
    if (coverPrimaryBtn) {
      coverPrimaryBtn.textContent = loggedIn
        ? `歡迎回來 ${this.currentUser} · 進入神域`
        : '登入神域 · 開始對弈';
    }
    if (coverSecondaryBtn) {
      coverSecondaryBtn.textContent = loggedIn ? '切換帳號' : '註冊新帳號';
    }
    if (this.hubPlayerNameEl && this.currentUser) {
      this.hubPlayerNameEl.textContent = this.currentUser;
    }
    if (this.authBtn) {
      this.authBtn.textContent = loggedIn ? '切換帳號' : '登入 / 註冊';
    }
    const logoutBtn = document.getElementById('auth-logout-btn');
    logoutBtn?.classList.toggle('hidden', !loggedIn);
  }

  getPlayerName() {
    return this.currentUser || '你（弈師）';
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
    const activeTac = getTacticianById(this.selectedTacticianId);
    this.selectedTacticianId = activeTac.id;
    if (this.tacticianBar) {
      this.tacticianBar.innerHTML = '<span class="tactician-label">出戰守護靈（8 選 1）：</span><div class="tactician-grid"></div>';
      const grid = this.tacticianBar.querySelector('.tactician-grid');
      for (const t of TACTICIANS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tactician-pill${this.selectedTacticianId === t.id ? ' active' : ''}`;
        btn.innerHTML = `<img class="tac-mini-ico" src="./assets/tacticians/${t.id}.jpg?v=4" alt="${t.name}" /><span>${t.name}</span>`;
        btn.title = t.subtitle;
        btn.addEventListener('click', () => {
          this.selectedTacticianId = t.id;
          try { localStorage.setItem('mythos_tactician', t.id); } catch {}
          this._renderTacticianPicker();
          this.handlers.onSelectTactician?.(t.id);
        });
        grid.appendChild(btn);
      }
    }
    this._renderTacticianShowcase();
  }

  _renderTacticianShowcase() {
    if (!this.tacticianShowcaseEl) return;
    const cur = getTacticianById(this.selectedTacticianId);
    if (!cur) return;
    this.tacticianShowcaseEl.innerHTML = `
      <div class="hub-tac-halo">
        <img class="hub-tac-art" src="./assets/tacticians/${cur.id}.jpg?v=4" alt="${cur.name}" />
      </div>
      <div class="hub-tac-caption">
        <span class="hub-tac-role">當前出戰守護靈</span>
        <strong>${cur.name}</strong>
        <small>${cur.subtitle}</small>
        <div class="hub-tac-perk">✦ 天賦【${cur.perkName ?? '神域庇佑'}】${cur.perkDesc ?? ''}</div>
      </div>
    `;
  }

  _bindEvents() {
    this.selectedHubMode = 'trial';
    const tabTrial = document.getElementById('hub-mode-trial');
    const tabTourn = document.getElementById('hub-mode-tournament');
    const tabGhost = document.getElementById('hub-mode-ghost');
    const tabDaily = document.getElementById('hub-mode-daily');
    const modeDesc = document.getElementById('hub-mode-desc');
    const setHubMode = (m) => {
      this.selectedHubMode = m;
      tabTrial?.classList.toggle('active', m === 'trial');
      tabTourn?.classList.toggle('active', m === 'tournament');
      tabGhost?.classList.toggle('active', m === 'ghost');
      tabDaily?.classList.toggle('active', m === 'daily');
      if (modeDesc) {
        modeDesc.textContent = m === 'tournament'
          ? '10 位神話弈師即時淘汰賽 · 擊敗其餘 9 名對手奪冠'
          : m === 'ghost'
            ? '👻 全球非同步真人 PvP · 0 秒配對世界各地真實玩家同關陣容快照'
            : m === 'daily'
              ? `📅 今日同種子挑戰（${getDailyChallengeKey()}）· 全球相同奇觀與起手，衝擊每日榜首！`
              : '1-3 回合野怪打寶 · 10 人神域對決與史詩首領挑戰';
      }
    };
    tabTrial?.addEventListener('click', () => setHubMode('trial'));
    tabTourn?.addEventListener('click', () => setHubMode('tournament'));
    tabGhost?.addEventListener('click', () => setHubMode('ghost'));
    tabDaily?.addEventListener('click', () => setHubMode('daily'));

    // 全球榮譽榜彈窗（支援全球總榜 / 今日每日挑戰切換與陣容偷看）
    const lbModal = document.getElementById('leaderboard-modal');
    const lbList = document.getElementById('lb-list');
    const lbTabGlobal = document.getElementById('lb-tab-global');
    const lbTabDaily = document.getElementById('lb-tab-daily');
    const loadLeaderboard = async (boardKey) => {
      if (!lbList) return;
      lbTabGlobal?.classList.toggle('active', boardKey === 'global');
      lbTabDaily?.classList.toggle('active', boardKey !== 'global');
      lbList.innerHTML = '<div class="lb-empty">正在從 Cloudflare 雲端讀取全球 Top 20...</div>';
      const entries = await fetchLeaderboardTop({ boardKey });
      if (!entries.length) {
        lbList.innerHTML = '<div class="lb-empty">目前未有上榜戰績——快開一局成為第一位登頂嘅神話王者！</div>';
        return;
      }
      lbList.innerHTML = entries.map((e) => {
        const tac = getTacticianById(e.tacticianId);
        const compHtml = (e.board || []).map((u) => {
          const h = getHeroById(u.heroId);
          if (!h) return '';
          return `<span class="lb-hero-chip${u.ascended ? ' ascended' : ''}" title="${h.name} ${'★'.repeat(u.star || 1)}"><img src="./assets/portraits/${h.id}.jpg" alt="${h.name}" /><em>${'★'.repeat(u.star || 1)}</em></span>`;
        }).join('');
        return `
          <div class="lb-row${e.rank <= 3 ? ` top-${e.rank}` : ''}">
            <span class="lb-rank">#${e.rank}</span>
            <img class="lb-tac" src="./assets/tacticians/${tac.id}.jpg?v=4" alt="${tac.name}" title="${tac.name}" />
            <div class="lb-meta">
              <strong>${e.playerName} ${e.victory ? '<em class="lb-win-tag">通關</em>' : ''}</strong>
              <small>第 ${e.stage} 關 · 剩餘血量 ${e.hpLeft} · ${e.score} 分</small>
            </div>
            <div class="lb-comp">${compHtml}</div>
          </div>
        `;
      }).join('');
    };
    document.getElementById('lobby-leaderboard-btn')?.addEventListener('click', () => {
      lbModal?.classList.remove('hidden');
      loadLeaderboard('global');
    });
    document.getElementById('lb-close-btn')?.addEventListener('click', () => {
      lbModal?.classList.add('hidden');
    });
    lbTabGlobal?.addEventListener('click', () => loadLeaderboard('global'));
    lbTabDaily?.addEventListener('click', () => loadLeaderboard(getDailyChallengeKey()));
    document.getElementById('hub-start-play-btn')?.addEventListener('click', () => {
      this.hideLobby();
      this.handlers.onStartMode?.(this.selectedHubMode);
    });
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

  /**
   * Photo 10：全螢幕勝者史詩高光電影時刻（不同 MVP 英雄擁有專屬視覺與台詞演出）
   */
  playWinnerMoment({ victory, board = [], combatSummary = [], stage = 1, onComplete }) {
    if (!this.winnerCinemaEl) {
      onComplete?.();
      return;
    }
    const playerUnits = combatSummary.filter((u) => u.side === 'player');
    playerUnits.sort((a, b) => (b.damageDealt || 0) - (a.damageDealt || 0));
    const mvpUnit = playerUnits[0];
    const fallbackBoard = [...board].sort((a, b) => (b.star || 1) - (a.star || 1))[0];
    const mvpHeroId = mvpUnit?.heroId ?? fallbackBoard?.heroId ?? 'sun_wukong';
    const hero = getHeroById(mvpHeroId) ?? HEROES[0];
    const moment = getWinnerMoment(hero.id);

    this.winnerCinemaEl.style.background = moment.glow;
    this.winnerCinemaEl.style.setProperty('--win-accent', moment.accent);
    this.winnerCinemaEl.innerHTML = `
      <div class="wc-rays"></div>
      <div class="wc-stage">
        <div class="wc-kicker">${victory ? 'CHAMPION OF THE PANTHEON' : `STAGE ${stage} · MVP HIGHLIGHT`}</div>
        <div class="wc-headline">${victory ? 'WINNER' : '榮耀謝幕'}</div>
        <div class="wc-hero-showcase">
          <div class="wc-portrait-frame">
            <img src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" />
          </div>
          <div class="wc-hero-meta">
            <span class="wc-mvp-tag">本局 MVP · ${hero.name}</span>
            <h2 class="wc-moment-title">${moment.title}</h2>
            <p class="wc-moment-quote">${moment.quote}</p>
          </div>
        </div>
        <button id="wc-continue-btn" class="wc-continue-btn" type="button">查看完整戰績</button>
      </div>
    `;
    this.winnerCinemaEl.classList.remove('hidden');

    const finish = () => {
      clearTimeout(this.winnerCinemaTimer);
      this.winnerCinemaEl.classList.add('hidden');
      onComplete?.();
    };
    this.winnerCinemaEl.querySelector('#wc-continue-btn')?.addEventListener('click', finish);
    clearTimeout(this.winnerCinemaTimer);
    this.winnerCinemaTimer = setTimeout(finish, 4200);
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
