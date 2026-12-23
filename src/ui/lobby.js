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
import { RELICS, RELIC_MAP } from '../data/relics.js';
import { renderItemIcon } from './itemIcons.js';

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
    this.galleryShow3d = false;
    this.profileModal = document.getElementById('profile-modal');
    this.profileBody = document.getElementById('profile-body');
    this.selectedAvatar = 'tactician:flame_hero';
    try {
      this.selectedAvatar = localStorage.getItem('mythos_profile_avatar') || `tactician:${this.selectedTacticianId}`;
    } catch {}
    this.winnerCinemaEl = document.getElementById('winner-cinema');
    this.winnerCinemaTimer = null;

    this._renderSpotlight();
    this._renderTacticianPicker();
    this._renderRankCard();
    this._initAuth();
    this._initProfile();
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

  _initProfile() {
    this.profileBtn = document.getElementById('hub-profile-btn');
    this.avatarWrap = document.getElementById('hub-avatar-wrap');
    this._renderHubAvatar();

    this.profileBtn?.addEventListener('click', () => this.openProfileModal());
    document.getElementById('profile-close-btn')?.addEventListener('click', () => {
      this.profileModal?.classList.add('hidden');
    });
    this.profileModal?.addEventListener('click', (e) => {
      if (e.target === this.profileModal) this.profileModal.classList.add('hidden');
    });
  }

  _getAvatarUrl(avatarKey = this.selectedAvatar) {
    const fallbackId = getTacticianById(this.selectedTacticianId).id;
    if (!avatarKey || !avatarKey.includes(':')) return `./assets/tacticians/${fallbackId}.jpg?v=6`;
    const [kind, id] = avatarKey.split(':');
    if (kind === 'hero') return `./assets/portraits/${id}.jpg`;
    return `./assets/tacticians/${getTacticianById(id).id}.jpg?v=6`;
  }

  _renderHubAvatar() {
    if (!this.avatarWrap) return;
    const url = this._getAvatarUrl();
    this.avatarWrap.innerHTML = `<img class="hub-avatar-img" src="${url}" alt="頭像" />`;
  }

  _loadProfileStats() {
    try {
      return JSON.parse(localStorage.getItem('mythos_profile_stats') || '{}');
    } catch {
      return {};
    }
  }

  openProfileModal() {
    if (!this.profileModal || !this.profileBody) return;
    const info = getRankInfo(this.rankLp);
    const stats = this._loadProfileStats();
    const games = stats.games || 0;
    const wins = stats.wins || 0;
    const top4 = stats.top4 || 0;
    const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;
    const top4Rate = games > 0 ? Math.round((top4 / games) * 100) : 0;
    const curName = this.currentUser || '訪客弈師';

    const avatarChoices = [
      ...TACTICIANS.map((t) => ({ key: `tactician:${t.id}`, label: t.name, src: `./assets/tacticians/${t.id}.jpg?v=6` })),
      ...HEROES.filter((h) => h.cost === 5).map((h) => ({ key: `hero:${h.id}`, label: h.name, src: `./assets/portraits/${h.id}.jpg` })),
    ];

    this.profileBody.innerHTML = `
      <div class="profile-top-grid">
        <div class="profile-identity-card">
          <img class="profile-big-avatar" src="${this._getAvatarUrl()}" alt="${curName}" />
          <div class="profile-name-edit">
            <label class="profile-label">弈師稱號</label>
            <div class="profile-name-row">
              <input id="profile-name-input" class="room-input" type="text" maxlength="16" value="${curName}" />
              <button id="profile-save-name-btn" class="btn btn-primary" type="button">儲存名稱</button>
            </div>
            <div class="profile-rank-pill" style="border-color:${info.tier.color}">
              <span>${info.tier.icon}</span>
              <strong style="color:${info.tier.color}">${info.tier.name}</strong>
              <small>${info.lp} LP</small>
            </div>
          </div>
        </div>
        <div class="profile-stats-grid">
          <div class="pstat-box"><span>總對局</span><strong>${games}</strong></div>
          <div class="pstat-box"><span>吃雞勝場</span><strong>${wins}</strong></div>
          <div class="pstat-box"><span>吃雞率</span><strong>${winRate}%</strong></div>
          <div class="pstat-box"><span>前四率</span><strong>${top4Rate}%</strong></div>
        </div>
      </div>
      <div class="profile-avatar-section">
        <div class="profile-label">自訂神域頭像（8 守護靈 ＋ 10 傳說主神）</div>
        <div class="profile-avatar-grid">
          ${avatarChoices.map((a) => `
            <button type="button" class="profile-avatar-opt${this.selectedAvatar === a.key ? ' active' : ''}" data-avatar="${a.key}" title="${a.label}">
              <img src="${a.src}" alt="${a.label}" loading="lazy" />
              <span>${a.label}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="profile-footer-actions">
        <button id="profile-switch-account-btn" class="btn btn-secondary" type="button">切換帳號 / 登出</button>
      </div>
    `;

    this.profileBody.querySelector('#profile-save-name-btn')?.addEventListener('click', () => {
      const val = (this.profileBody.querySelector('#profile-name-input')?.value || '').trim();
      if (val.length < 2) return;
      this.currentUser = val;
      try { localStorage.setItem('mythos_auth_current', val); } catch {}
      this._refreshAuthUI();
      this.openProfileModal();
    });

    this.profileBody.querySelectorAll('.profile-avatar-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedAvatar = btn.dataset.avatar;
        try { localStorage.setItem('mythos_profile_avatar', this.selectedAvatar); } catch {}
        this._renderHubAvatar();
        this.openProfileModal();
      });
    });

    this.profileBody.querySelector('#profile-switch-account-btn')?.addEventListener('click', () => {
      this.profileModal.classList.add('hidden');
      this.authBtn?.click();
    });

    this.profileModal.classList.remove('hidden');
  }

  _renderTacticianPicker() {
    const activeTac = getTacticianById(this.selectedTacticianId);
    this.selectedTacticianId = activeTac.id;
    if (this.tacticianBar) {
      this.tacticianBar.innerHTML = '<span class="tactician-label">出戰守護靈</span><div class="tactician-medallion-row"></div>';
      const grid = this.tacticianBar.querySelector('.tactician-medallion-row');
      for (const t of TACTICIANS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tac-medallion${this.selectedTacticianId === t.id ? ' selected' : ''}`;
        btn.innerHTML = `<img class="tac-medallion-img" src="./assets/tacticians/${t.id}.jpg?v=6" alt="${t.name}" />`;
        btn.title = `${t.name} · ${t.perkName ?? t.subtitle}`;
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
      <div class="hub-tac-stage">
        <div class="hub-tac-aura"></div>
        <div class="hub-tac-shadow"></div>
        <img class="hub-tac-hero-art" src="./assets/tacticians/${cur.id}.webp?v=6" alt="${cur.name}" />
      </div>
      <div class="hub-tac-info">
        <div class="hub-tac-kicker">當前出戰守護靈 · ${cur.subtitle}</div>
        <div class="hub-tac-name">${cur.name}</div>
        <div class="hub-tac-divider"></div>
        <div class="hub-tac-trait">✦ ${cur.perkName ?? '神域庇佑'}：${cur.perkDesc ?? ''}</div>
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
    const pSyn = PANTHEON_SYNERGIES[hero.pantheon];
    const rSyn = ROLE_SYNERGIES[hero.role];
    const pName = pSyn?.name ?? hero.pantheon;
    const rName = rSyn?.name ?? hero.role;

    const roleRelicRecs = {
      guardian: ['aegis_shield', 'immortal_chalice', 'phoenix_cloak'],
      vanguard: ['golden_cudgel', 'titan_greatsword', 'mjolnir_hammer'],
      oracle: ['solar_scepter', 'lotus_lamp', 'mjolnir_hammer'],
      marksman: ['eye_of_horus', 'zephyr_wings', 'golden_cudgel'],
    };
    const recIds = roleRelicRecs[hero.role] ?? RELICS.slice(0, 3).map((r) => r.id);
    const recHtml = recIds
      .map((id) => RELIC_MAP[id])
      .filter(Boolean)
      .map((r) => `<div class="gd-rec-item" title="${r.desc}">${renderItemIcon(r.id, 'relic-svg-ico')}<div><strong>${r.name}</strong><small>${r.desc}</small></div></div>`)
      .join('');

    const hpPct = Math.min(100, Math.round((hero.maxHp / 1300) * 100));
    const atkPct = Math.min(100, Math.round((hero.atk / 110) * 100));
    const armPct = Math.min(100, Math.round((hero.armor / 65) * 100));

    let heroStageWrap = this.galleryDetail.querySelector('#gd-visual-wrap');
    let infoWrap = this.galleryDetail.querySelector('#gallery-info-wrap');
    if (!heroStageWrap || !infoWrap) {
      this.galleryDetail.innerHTML = `
        <div id="gd-visual-wrap" class="gd-visual-wrap">
          <div id="gd-portrait-banner" class="gd-portrait-banner"></div>
          <div id="gallery-3d-wrap" class="gallery-3d-wrap hidden">
            <div id="gallery-3d-stage" class="gallery-3d-stage" title="左右拖曳可 360° 旋轉欣賞 3D 英雄"></div>
            <div class="gallery-anim-row">
              <button type="button" class="gallery-anim-btn" data-anim="idle">待機</button>
              <button type="button" class="gallery-anim-btn" data-anim="run">跑步</button>
              <button type="button" class="gallery-anim-btn" data-anim="attack">普攻</button>
              <button type="button" class="gallery-anim-btn" data-anim="cast">大招</button>
            </div>
          </div>
          <button id="gd-toggle-3d-btn" class="gd-toggle-3d-btn" type="button">切換 360° 3D 鑑賞</button>
        </div>
        <div id="gallery-info-wrap" class="gd-info-wrap"></div>
      `;
      heroStageWrap = this.galleryDetail.querySelector('#gd-visual-wrap');
      infoWrap = this.galleryDetail.querySelector('#gallery-info-wrap');
      const stageEl = heroStageWrap.querySelector('#gallery-3d-stage');
      this.heroViewer3d = new HeroViewer3D(stageEl);
      heroStageWrap.querySelectorAll('.gallery-anim-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.heroViewer3d?.playAnim(btn.dataset.anim));
      });
      heroStageWrap.querySelector('#gd-toggle-3d-btn')?.addEventListener('click', () => {
        this.galleryShow3d = !this.galleryShow3d;
        this._syncGalleryVisualMode(getHeroById(this.selectedHeroId) ?? HEROES[0]);
      });
    }

    const bannerEl = heroStageWrap.querySelector('#gd-portrait-banner');
    if (bannerEl) {
      bannerEl.innerHTML = `
        <img class="gd-splash-img" src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" />
        <div class="gd-splash-overlay">
          <div class="gd-splash-tags">
            <span class="gd-badge pan">${pName}</span>
            <span class="gd-badge role">${rName}</span>
            <span class="gd-badge cost cost-${hero.cost}">${hero.cost} 費</span>
          </div>
          <h3 class="gd-splash-name">${hero.name}</h3>
        </div>
      `;
    }

    this._syncGalleryVisualMode(hero);

    infoWrap.innerHTML = `
      <div class="gd-stat-bars">
        <div class="gd-sbar"><span>生命</span><div class="gd-track"><i style="width:${hpPct}%;background:#22c55e"></i></div><b>${hero.maxHp}</b></div>
        <div class="gd-sbar"><span>攻擊</span><div class="gd-track"><i style="width:${atkPct}%;background:#f59e0b"></i></div><b>${hero.atk}</b></div>
        <div class="gd-sbar"><span>護甲</span><div class="gd-track"><i style="width:${armPct}%;background:#60a5fa"></i></div><b>${hero.armor}</b></div>
        <div class="gd-smeta"><span>射程 ${hero.range} 格</span><span>魔力 ${hero.startMana}/${hero.maxMana}</span><span>攻速 ${hero.attackSpeed ?? 0.75}/s</span></div>
      </div>
      <div class="gd-skill-card">
        <div class="gd-skill-kicker">專屬神話奧義</div>
        <div class="gd-skill-name">${hero.skill.name}</div>
        <p class="gd-skill-desc">${hero.skill.description ?? '釋放強大神話奧義，主宰戰場局勢。'}</p>
      </div>
      <div class="gd-rec-section">
        <div class="gd-skill-kicker">推薦神裝三件套</div>
        <div class="gd-rec-list">${recHtml}</div>
      </div>
    `;
  }

  _syncGalleryVisualMode(hero) {
    const bannerEl = this.galleryDetail?.querySelector('#gd-portrait-banner');
    const wrap3d = this.galleryDetail?.querySelector('#gallery-3d-wrap');
    const toggleBtn = this.galleryDetail?.querySelector('#gd-toggle-3d-btn');
    if (bannerEl) bannerEl.classList.toggle('hidden', this.galleryShow3d);
    if (wrap3d) wrap3d.classList.toggle('hidden', !this.galleryShow3d);
    if (toggleBtn) toggleBtn.textContent = this.galleryShow3d ? '返回高清立繪' : '切換 360° 3D 鑑賞';
    if (this.galleryShow3d) {
      this.heroViewer3d?.showHero(hero);
      this.heroViewer3d?.start();
    } else {
      this.heroViewer3d?.stop();
    }
  }

  renderEndgameSummary({ board = [], combatSummary = [], mode = 'trial', victory = false, stage = 1, placement = null } = {}) {
    if (!this.endgameSummary) return;

    const delta = calculateRankDelta({ mode, victory, stage, placement });
    const rankRes = applyRankDelta(this.rankLp, delta);
    this.rankLp = rankRes.after.lp;
    try {
      localStorage.setItem('mythos_tactics_rank_lp', String(this.rankLp));
      const rawStats = localStorage.getItem('mythos_profile_stats');
      const st = rawStats ? JSON.parse(rawStats) : { games: 0, wins: 0, top4: 0 };
      st.games = (st.games || 0) + 1;
      if (victory || placement === 1) st.wins = (st.wins || 0) + 1;
      if (victory || (placement && placement <= 4)) st.top4 = (st.top4 || 0) + 1;
      localStorage.setItem('mythos_profile_stats', JSON.stringify(st));
    } catch {}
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
