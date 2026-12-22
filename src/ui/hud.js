/**
 * 2D HUD、商店、備戰席、浮動血條、神諭賜福三選一、神器鍛造、DPS 統計面板與圖鑑
 */

import { HEROES, getHeroById } from '../data/heroes.js';
import { RECOMMENDED_COMPS, getRecommendedCompById } from '../data/comps.js';
import { PANTHEON_SYNERGIES, ROLE_SYNERGIES } from '../data/synergies.js';
import { getBlessingById } from '../data/blessings.js';
import { ALL_RELICS, findRelicByMaterials, getItemById, MATERIALS, RELICS, RELIC_MAP } from '../data/relics.js';
import {
  calculateInterest,
  calculateSellValue,
  calculateStreakBonus,
  getShopOddsForLevel,
  getUpgradeHint,
} from '../engine/economy.js';
import { iconSvg } from './icons.js';
import { renderItemIcon } from './itemIcons.js';

const STAGE_NODE_ICONS = Object.freeze({
  1: { icon: 'carousel', title: '第 1 關：開局選秀' },
  2: { icon: 'blessing', title: '第 2 關：神諭賜福' },
  3: { icon: 'swords', title: '第 3 關：諸神對決' },
  4: { icon: 'carousel', title: '第 4 關：中盤選秀＋賜福' },
  5: { icon: 'boss', title: '第 5 關：中期巨型首領' },
  6: { icon: 'swords', title: '第 6 關：進階試煉' },
  7: { icon: 'carousel', title: '第 7 關：後期選秀＋賜福' },
  8: { icon: 'swords', title: '第 8 關：決戰前哨' },
  9: { icon: 'swords', title: '第 9 關：終局前夜' },
  10: { icon: 'crown', title: '第 10 關：創世太陽神終極首領' },
});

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
    this.elStreak = document.getElementById('streak-badge');
    this.elCompSelect = document.getElementById('comp-advisor-select');
    this.elCompDesc = document.getElementById('comp-advisor-desc');
    this.elQuickItemCard = document.getElementById('quick-item-card');
    this.elQuickItemTray = document.getElementById('quick-item-tray');
    this.elQuickItemPreview = document.getElementById('quick-item-preview');
    this.elBattleBanner = document.getElementById('battle-banner');
    this.elUltCutin = document.getElementById('ult-cutin');
    this.bannerTimer = null;
    this.cutinTimer = null;
    this.lastCutinTime = 0;
    this.elStageTimeline = document.getElementById('stage-timeline');
    this.elSettingsBtn = document.getElementById('settings-menu-btn');
    this.elSettingsPopover = document.getElementById('settings-popover');
    this.elShopOdds = document.getElementById('shop-odds-strip');
    this.elLockShopBtn = document.getElementById('lock-shop-btn');
    this.elHeroInspector = document.getElementById('hero-inspector');
    this.elTacticalBtn = document.getElementById('tactical-toggle-btn');
    this.elTacticalDrawer = document.getElementById('tactical-drawer');
    this.activeCompId = '';

    // 注入全站向量 SVG 圖騰（徹底取代 Emoji）
    document.querySelectorAll('[data-ico]').forEach((el) => {
      el.innerHTML = iconSvg(el.dataset.ico);
    });

    if (this.elTacticalBtn && this.elTacticalDrawer) {
      this.elTacticalBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.elTacticalDrawer.classList.toggle('hidden');
        this.elTacticalBtn.classList.toggle('open', !this.elTacticalDrawer.classList.contains('hidden'));
      });
    }
    if (this.elSettingsBtn && this.elSettingsPopover) {
      this.elSettingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.elSettingsPopover.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!this.elSettingsPopover.contains(e.target) && e.target !== this.elSettingsBtn) {
          this.elSettingsPopover.classList.add('hidden');
        }
      });
    }
    this.elLockShopBtn?.addEventListener('click', () => {
      this.cb.onToggleShopLock?.();
    });
    if (this.elCompSelect) {
      for (const comp of RECOMMENDED_COMPS) {
        const opt = document.createElement('option');
        opt.value = comp.id;
        opt.textContent = `${comp.icon} ${comp.name}`;
        this.elCompSelect.appendChild(opt);
      }
      this.elCompSelect.addEventListener('change', (e) => {
        this.activeCompId = e.target.value;
        this.cb.onSelectComp?.(this.activeCompId);
      });
    }
    this.elSynergy = document.getElementById('synergy-list');
    this.elSynergyTooltip = document.getElementById('synergy-tooltip');
    this.elBlessings = document.getElementById('blessing-list');
    this.elAltars = document.getElementById('altar-list');
    this.elBench = document.getElementById('bench-slots');
    this.elShop = document.getElementById('shop-cards');
    this.elShopCharmPill = document.getElementById('shop-charm-pill');
    this.elShopCharmPill?.addEventListener('click', () => {
      this.cb.onBuyCharm?.();
    });
    this.elFloating = document.getElementById('floating-layer');

    this.elSelectionBar = document.getElementById('selection-bar');
    this.elSelectionText = document.getElementById('selection-text');
    this.elRecallBtn = document.getElementById('recall-btn');
    this.elSellBtn = document.getElementById('sell-btn');
    this.elCancelSelectBtn = document.getElementById('cancel-select-btn');

    this.elBuyXpBtn = document.getElementById('buy-xp-btn');
    this.elRerollBtn = document.getElementById('reroll-btn');
    this.elBattleBtn = document.getElementById('battle-btn');
    this.elBattleBtnMini = document.getElementById('battle-btn-mini');
    this.elShopRow = document.getElementById('shop-row');
    this.elShopToggleBtn = document.getElementById('shop-toggle-btn');
    this.shopCollapsed = false;
    this.elModeBtn = document.getElementById('mode-btn');
    this.elSpeedBtn = document.getElementById('speed-btn');
    this.elForgeBtn = document.getElementById('forge-btn');
    this.elCodexBtn = document.getElementById('codex-btn');
    this.elCinematicBtn = document.getElementById('cinematic-btn');
    this.elBgmBtn = document.getElementById('bgm-btn');
    this.elInstallBtn = document.getElementById('install-btn');
    this.elThemeSelect = document.getElementById('theme-select');
    this.elMuteBtn = document.getElementById('mute-btn');
    this.elGuideBtn = document.getElementById('guide-btn');

    this.elTournamentBox = document.getElementById('tournament-box');
    this.elTournamentStandings = document.getElementById('tournament-standings');
    this.elSpectateResetBtn = document.getElementById('spectate-reset-btn');

    this.elDpsBody = document.getElementById('dps-body');
    this.elDpsToggleBtn = document.getElementById('dps-toggle-btn');
    this.elDpsRows = document.getElementById('dps-rows');
    this.dpsMetric = 'damageDealt';
    // 戰鬥統計預設收起（桌面與手機皆不常駐黑框阻擋右上角視野）
    this.dpsCollapsed = true;
    this.elDpsBody.classList.add('hidden');
    this.elDpsToggleBtn.textContent = '統計';
    document.getElementById('dps-panel')?.classList.add('collapsed');

    this.elBlessingModal = document.getElementById('blessing-modal');
    this.elBlessingChoices = document.getElementById('blessing-choices');

    this.elForgeModal = document.getElementById('forge-modal');
    this.elForgeCloseBtn = document.getElementById('forge-close-btn');
    this.elForgeMaterials = document.getElementById('forge-materials');
    this.elForgePreview = document.getElementById('forge-preview');
    this.elForgeRelics = document.getElementById('forge-relics');
    this.elForgeHeroes = document.getElementById('forge-heroes');
    this.selectedMaterialIndices = [];
    this.selectedRelicIndex = null;

    this.elCodexModal = document.getElementById('codex-modal');
    this.elCodexCloseBtn = document.getElementById('codex-close-btn');
    this.elCodexContent = document.getElementById('codex-content');

    this.elToast = document.getElementById('toast-banner');
    this.elGuideModal = document.getElementById('guide-modal');
    this.elGuideCloseBtn = document.getElementById('guide-close-btn');
    this.elEndgameModal = document.getElementById('endgame-modal');
    this.elEndgameTitle = document.getElementById('endgame-title');
    this.elEndgameDesc = document.getElementById('endgame-desc');
    this.elRestartBtn = document.getElementById('restart-btn');

    this.toastTimer = null;
    this.unitBarEls = new Map();
    this._activeSkillCallouts = [];

    this._bindEvents();
  }

  _bindEvents() {
    this.elBuyXpBtn.addEventListener('click', () => this.cb.onBuyXp());
    this.elRerollBtn.addEventListener('click', () => this.cb.onReroll());
    this.elBattleBtn.addEventListener('click', () => this.cb.onStartBattle());
    if (this.elBattleBtnMini) {
      this.elBattleBtnMini.addEventListener('click', () => this.cb.onStartBattle());
    }
    if (this.elShopToggleBtn) {
      this.elShopToggleBtn.addEventListener('click', () => this.setShopCollapsed(!this.shopCollapsed));
    }
    this.elRecallBtn.addEventListener('click', () => this.cb.onRecallSelected());
    this.elSellBtn.addEventListener('click', () => this.cb.onSellSelected());
    this.elCancelSelectBtn.addEventListener('click', () => this.cb.onCancelSelection());
    this.elThemeSelect.addEventListener('change', (e) => this.cb.onThemeChange(e.target.value));
    this.elModeBtn.addEventListener('click', () => {
      const mode = this.cb.onToggleMode();
      this.elModeBtn.textContent = mode === 'tournament' ? '8人錦標賽' : '試煉模式';
    });
    this.elCinematicBtn.addEventListener('click', () => {
      const enabled = this.cb.onToggleCinematic();
      this.elCinematicBtn.style.opacity = enabled ? '1' : '0.45';
    });
    this.elBgmBtn.style.opacity = '0.5';
    this.elBgmBtn.addEventListener('click', () => {
      const playing = this.cb.onToggleBgm();
      this.elBgmBtn.style.opacity = playing ? '1' : '0.5';
    });
    this.elInstallBtn.addEventListener('click', () => this.cb.onInstallPwa());
    this.elSpectateResetBtn.addEventListener('click', () => this.cb.onSpectate(null));
    this.elSpeedBtn.addEventListener('click', () => {
      const speed = this.cb.onToggleSpeed();
      this.elSpeedBtn.textContent = `${speed}x`;
    });
    this.elForgeBtn.addEventListener('click', () => {
      this.selectedMaterialIndices = [];
      this.selectedRelicIndex = null;
      this.cb.onOpenForge();
    });
    this.elForgeCloseBtn.addEventListener('click', () => this.elForgeModal.classList.add('hidden'));
    this.elCodexBtn.addEventListener('click', () => this.cb.onOpenCodex());
    this.elCodexCloseBtn.addEventListener('click', () => this.elCodexModal.classList.add('hidden'));
    this.elMuteBtn.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.elMuteBtn.innerHTML = iconSvg(muted ? 'soundOff' : 'soundOn');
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

    this.elDpsToggleBtn.addEventListener('click', () => {
      this.dpsCollapsed = !this.dpsCollapsed;
      this.elDpsBody.classList.toggle('hidden', this.dpsCollapsed);
      this.elDpsToggleBtn.textContent = this.dpsCollapsed ? '統計' : '收起';
      document.getElementById('dps-panel')?.classList.toggle('collapsed', this.dpsCollapsed);
    });
    document.querySelectorAll('.dps-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dpsMetric = btn.dataset.metric;
        document.querySelectorAll('.dps-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onRefreshDps();
      });
    });
  }

  setShopCollapsed(collapsed) {
    this.shopCollapsed = Boolean(collapsed);
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('shop-open', !this.shopCollapsed);
    }
    if (this.elShopRow) this.elShopRow.classList.toggle('hidden', this.shopCollapsed);
    const metaBar = document.getElementById('shop-meta-bar');
    if (metaBar) metaBar.classList.toggle('hidden', this.shopCollapsed);
    if (this.elBattleBtnMini) this.elBattleBtnMini.classList.toggle('hidden', !this.shopCollapsed);
    if (this.elShopToggleBtn) {
      this.elShopToggleBtn.innerHTML = `${iconSvg('shop')}<span>${this.shopCollapsed ? '展開商店' : '收起商店'}</span>`;
    }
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

  /**
   * 階段 C：高費／3★／首領大招側面史詩立繪切入（Cut-in，內建冷卻避免洗版）
   */
  showUltCutin({ heroId, heroName, skillName, star = 1, pantheon = 'eastern', side = 'player' }) {
    if (!this.elUltCutin || !heroId) return;
    const now = performance.now();
    if (now - this.lastCutinTime < 1750) return;
    this.lastCutinTime = now;

    const starRoman = star >= 3 ? 'III' : star === 2 ? 'II' : 'I';
    this.elUltCutin.className = `ult-cutin side-${side} pan-${pantheon}`;
    this.elUltCutin.innerHTML = `
      <div class="ult-cutin-slash">
        <img class="ult-cutin-portrait" src="./assets/portraits/${heroId}.jpg" alt="${heroName}" />
        <div class="ult-cutin-text">
          <span class="ult-cutin-tag">${heroName} · ${starRoman}</span>
          <strong class="ult-cutin-skill">${skillName}</strong>
        </div>
      </div>
    `;
    clearTimeout(this.cutinTimer);
    this.cutinTimer = setTimeout(() => {
      this.elUltCutin.classList.add('hidden');
    }, 1150);
  }

  /**
   * 史詩過場橫幅（開戰、首領降臨、三合一升星、連勝勝利）
   */
  showBattleBanner(title, subtitle = '', variant = 'gold', durationMs = 1350) {
    if (!this.elBattleBanner) return;
    this.elBattleBanner.className = `battle-banner ${variant}`;
    this.elBattleBanner.innerHTML = `
      <div class="battle-banner-title">${title}</div>
      ${subtitle ? `<div class="battle-banner-sub">${subtitle}</div>` : ''}
    `;
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.elBattleBanner.classList.add('hidden');
    }, durationMs);
  }

  showEndgame({ victory, stage }) {
    this.elEndgameTitle.textContent = victory ? '🏆 10 關諸神試煉通關！' : '⚔ 試煉落幕';
    this.elEndgameDesc.textContent = victory
      ? `恭喜擊敗終極首領「創世太陽神·拉」，制霸全部 ${stage} 關諸神試煉！進度已收錄至本機圖鑑。`
      : `你在第 ${stage} 關倒下了。善用「神諭賜福」「神器鍛造」與「神壇靈格」站位，再挑戰一次吧！`;
    this.elEndgameModal.classList.remove('hidden');
  }

  showBlessingModal(choices, onPick, onRerollSlot = null) {
    let activeChoices = [...choices];
    const rerolledSlots = new Set();
    const TIER_META = {
      silver: { label: '白銀石碑', crest: '◇' },
      gold: { label: '黃金石碑', crest: '◈' },
      prismatic: { label: '稜彩聖碑', crest: '✦' },
    };

    const renderChoices = () => {
      this.elBlessingChoices.innerHTML = '';
      activeChoices.forEach((b, idx) => {
        const tierMeta = TIER_META[b.tier] ?? TIER_META.gold;
        const wrap = document.createElement('div');
        wrap.className = 'blessing-slot-wrap';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `blessing-tablet tier-${b.tier}`;
        btn.innerHTML = `
          <div class="blessing-tablet-top">
            <span class="blessing-tier-badge">${tierMeta.crest} ${tierMeta.label}</span>
          </div>
          <div class="blessing-tablet-body">
            <div class="blessing-tablet-name">${b.name}</div>
            <div class="blessing-tablet-divider"></div>
            <div class="blessing-tablet-desc">${b.desc}</div>
          </div>
          <div class="blessing-tablet-cta">銘刻此賜福</div>
        `;
        btn.addEventListener('click', () => {
          this.elBlessingModal.classList.add('hidden');
          onPick(b.id);
        });
        wrap.appendChild(btn);

        if (onRerollSlot) {
          const rerollBtn = document.createElement('button');
          rerollBtn.type = 'button';
          const used = rerolledSlots.has(idx);
          rerollBtn.className = `blessing-reroll-btn${used ? ' used' : ''}`;
          rerollBtn.disabled = used;
          rerollBtn.textContent = used ? '已用完 (0/1)' : '↻ 免費刷新 (1/1)';
          rerollBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (rerolledSlots.has(idx)) return;
            const next = onRerollSlot(activeChoices, idx);
            if (next) {
              activeChoices = next;
              rerolledSlots.add(idx);
              renderChoices();
            }
          });
          wrap.appendChild(rerollBtn);
        }

        this.elBlessingChoices.appendChild(wrap);
      });
    };

    renderChoices();
    this.elBlessingModal.classList.remove('hidden');
  }

  renderForgeModal(state) {
    this.elForgeMaterials.innerHTML = '';
    if (state.materials.length === 0) {
      this.elForgeMaterials.innerHTML = '<div class="altar-item">尚無神材（通關第 1、3、5、6、8、9 關或選擇神匠賜福可獲得）</div>';
    } else {
      state.materials.forEach((matId, idx) => {
        const mat = MATERIALS[matId];
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSel = this.selectedMaterialIndices.includes(idx);
        btn.className = `forge-item-btn ${isSel ? 'selected' : ''}`;
        btn.innerHTML = `<strong>${renderItemIcon(matId)} ${mat.name}</strong><br><small>${mat.desc}</small>`;
        btn.addEventListener('click', () => {
          if (isSel) {
            this.selectedMaterialIndices = this.selectedMaterialIndices.filter((i) => i !== idx);
          } else if (this.selectedMaterialIndices.length < 2) {
            this.selectedMaterialIndices.push(idx);
          } else {
            this.selectedMaterialIndices = [this.selectedMaterialIndices[1], idx];
          }
          this.renderForgeModal(state);
        });
        this.elForgeMaterials.appendChild(btn);
      });
    }

    if (this.selectedMaterialIndices.length === 2) {
      const [iA, iB] = this.selectedMaterialIndices;
      const preview = findRelicByMaterials(state.materials[iA], state.materials[iB]);
      if (preview) {
        this.elForgePreview.classList.remove('hidden');
        this.elForgePreview.innerHTML = `
          <div><strong>${renderItemIcon(preview.id)} ${preview.name}</strong> — ${preview.desc}</div>
          <button id="confirm-forge-btn" class="btn btn-primary" type="button">鍛造神器</button>
        `;
        document.getElementById('confirm-forge-btn').addEventListener('click', () => {
          this.selectedMaterialIndices = [];
          this.cb.onForgeRelic(iA, iB);
        });
      }
    } else {
      this.elForgePreview.classList.add('hidden');
    }

    this.elForgeRelics.innerHTML = '';
    if (state.relics.length === 0) {
      this.elForgeRelics.innerHTML = '<div class="altar-item">尚無已鍛造神器</div>';
    } else {
      state.relics.forEach((relicId, idx) => {
        const r = RELIC_MAP[relicId];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `forge-item-btn ${this.selectedRelicIndex === idx ? 'selected' : ''}`;
        btn.innerHTML = `<strong>${renderItemIcon(r.id)} ${r.name}</strong><br><small>${r.desc}</small>`;
        btn.addEventListener('click', () => {
          this.selectedRelicIndex = this.selectedRelicIndex === idx ? null : idx;
          this.renderForgeModal(state);
        });
        this.elForgeRelics.appendChild(btn);
      });
    }

    const ownedHeroes = [...state.board, ...state.bench.filter(Boolean)];
    if (this.selectedRelicIndex !== null && ownedHeroes.length > 0) {
      this.elForgeHeroes.classList.remove('hidden');
      this.elForgeHeroes.innerHTML = '';
      for (const u of ownedHeroes) {
        const hero = getHeroById(u.heroId);
        const count = (u.items ?? []).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-secondary';
        btn.disabled = count >= 3;
        btn.textContent = `${hero.name} ${STAR_TEXT[u.star]} (${count}/3)`;
        btn.addEventListener('click', () => {
          const rIdx = this.selectedRelicIndex;
          this.selectedRelicIndex = null;
          this.cb.onEquipRelic(rIdx, u.instanceId);
        });
        this.elForgeHeroes.appendChild(btn);
      }
    } else {
      this.elForgeHeroes.classList.add('hidden');
    }

    this.elForgeModal.classList.remove('hidden');
  }

  renderCodexModal(codex) {
    this.elCodexContent.innerHTML = `
      <div class="codex-summary">
        <span class="pill">最高關卡：第 ${codex.bestStage} / 10 關</span>
        <span class="pill pill-gold">總通關次數：${codex.totalClears}</span>
        <span class="pill">挑戰次數：${codex.totalRuns}</span>
      </div>
      <div>
        <h3 class="forge-subtitle">世界神話英雄圖鑑（${codex.heroes.length} / ${HEROES.length}）</h3>
        <div class="codex-grid">
          ${HEROES.map((h) => {
            const ok = codex.heroes.includes(h.id);
            return `<div class="codex-tile ${ok ? 'unlocked' : ''}">
              <img class="codex-thumb ${ok ? '' : 'locked'}" src="./assets/portraits/${h.id}.jpg" alt="${h.name}" loading="lazy" />
              <span>${ok ? h.name : '???'} (${h.cost}✦)</span>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div>
        <h3 class="forge-subtitle">原創神話神器圖鑑（${codex.relics.length} / ${ALL_RELICS.length}）</h3>
        <div class="codex-grid">
          ${ALL_RELICS.map((r) => {
            const ok = codex.relics.includes(r.id);
            return `<div class="codex-tile ${ok ? 'unlocked' : ''}">${ok ? `${renderItemIcon(r.id)} ${r.name}` : '???'}</div>`;
          }).join('')}
        </div>
      </div>
    `;
    this.elCodexModal.classList.remove('hidden');
  }

  renderDpsMeter(units = []) {
    const playerUnits = units
      .filter((u) => u.side === 'player')
      .map((u) => ({
        name: u.name,
        val: Math.round(u.stats?.[this.dpsMetric] ?? u[this.dpsMetric] ?? 0),
      }))
      .sort((a, b) => b.val - a.val);

    if (playerUnits.length === 0) {
      this.elDpsRows.innerHTML = '<div class="altar-item">開戰後即時顯示統計</div>';
      return;
    }
    const maxVal = Math.max(1, playerUnits[0].val);
    this.elDpsRows.innerHTML = playerUnits.map((row) => `
      <div>
        <div class="dps-row-top"><span>${row.name}</span><span>${row.val}</span></div>
        <div class="dps-bar-bg"><div class="dps-bar-fill" style="width:${Math.round((row.val / maxVal) * 100)}%"></div></div>
      </div>
    `).join('');
  }

  renderTournament({ visible, standings = [], opponentId = null, spectatingId = null }) {
    this.elTournamentBox.classList.toggle('hidden', !visible);
    if (!visible) return;
    this.elSpectateResetBtn.classList.toggle('hidden', !spectatingId);
    this.elTournamentStandings.innerHTML = '';

    const AI_AVATAR_MAP = {
      ai_eastern: 'sun_wukong',
      ai_greek: 'zeus',
      ai_norse: 'thor',
      ai_egyptian: 'ra',
      ai_japanese: 'amaterasu',
      ai_vanguard: 'nezha',
      ai_oracle: 'nine_tailed_fox',
      ai_sea: 'poseidon',
      ai_shadow: 'anubis',
    };

    standings.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const classes = ['standing-row'];
      if (p.isHuman) classes.push('is-human');
      if (p.id === opponentId && p.alive) classes.push('is-opponent');
      if (p.id === spectatingId) classes.push('is-spectating');
      if (!p.alive) classes.push('eliminated');
      btn.className = classes.join(' ');
      const avatarId = p.isHuman ? 'athena' : (AI_AVATAR_MAP[p.id] ?? 'sun_wukong');
      const hpPct = Math.max(0, Math.min(100, p.hp));
      const swordIcon = p.id === opponentId && p.alive ? iconSvg('swords', 'ui-ico-xs ico-gold') : '';
      btn.innerHTML = `
        <span class="st-info">
          <span class="st-name">${swordIcon}${p.name}</span>
          <span class="st-hp">${p.hp}</span>
        </span>
        <span class="st-avatar-wrap" style="--hp:${hpPct}%">
          <img class="st-avatar" src="./assets/portraits/${avatarId}.jpg" alt="${p.name}" />
          <span class="st-rank">${idx + 1}</span>
        </span>
      `;
      if (!p.isHuman && p.alive) {
        btn.title = '點擊預覽／觀戰該 AI 陣容';
        btn.addEventListener('click', () => this.cb.onSpectate(p.id));
      } else if (p.isHuman) {
        btn.addEventListener('click', () => this.cb.onSpectate(null));
      }
      this.elTournamentStandings.appendChild(btn);
    });
  }

  renderState({ state, phase, totalStages, synergies, altars, selection, mode = 'trial', pendingEquip = null, wave = null }) {
    const isPrep = phase === 'prep';
    const interest = calculateInterest(state.gold, state.interestCap ?? 5);
    const maxBoard = state.level + (state.bonusBoardCap ?? 0);

    const roundLabel = wave?.roundCode
      ? `回合 ${wave.roundCode}${wave.isPve ? ' · 野怪打寶' : ''}`
      : `第 ${Math.min(state.round, totalStages)} / ${totalStages} 關`;
    this.elStage.textContent = mode === 'tournament'
      ? `錦標賽 · 第 ${state.round} 回合`
      : roundLabel;
    this.elPhase.textContent = phase === 'carousel' ? '祭壇選秀' : isPrep ? '備戰布陣' : '戰鬥中';
    this.elHp.innerHTML = `${iconSvg('heart', 'ui-ico ico-hp')}<span>${state.playerHp}</span>`;
    this.elGold.innerHTML = `${iconSvg('coin', 'ui-ico ico-gold')}<span>${state.gold}</span><small>+${interest}</small>`;
    this.elLevel.innerHTML = `${iconSvg('level', 'ui-ico ico-lvl')}<span>Lv.${state.level}</span><small>${state.board.length}/${maxBoard}</small>`;
    this.elForgeBtn.innerHTML = `${iconSvg('forge')}<span>${state.materials.length + state.relics.length}</span>`;

    // 連勝／連敗徽章（純 SVG 圖騰）
    if (this.elStreak) {
      const ws = state.winStreak ?? 0;
      const ls = state.lossStreak ?? 0;
      if (ws >= 2) {
        const bonus = calculateStreakBonus(ws);
        this.elStreak.innerHTML = `${iconSvg('flame')}<span>${ws} 連勝 +${bonus}</span>`;
        this.elStreak.className = 'pill pill-streak win';
      } else if (ls >= 2) {
        const bonus = calculateStreakBonus(ls);
        this.elStreak.innerHTML = `${iconSvg('frost')}<span>${ls} 連敗 +${bonus}</span>`;
        this.elStreak.className = 'pill pill-streak lose';
      } else {
        this.elStreak.className = 'pill pill-streak hidden';
      }
    }

    // 中央神域階段進度軸（10 關向量圖騰節點）
    if (this.elStageTimeline) {
      const curStage = Math.min(state.round, totalStages);
      let html = '';
      for (let s = 1; s <= totalStages; s += 1) {
        const node = STAGE_NODE_ICONS[s] ?? { icon: 'swords', title: `第 ${s} 關` };
        const cls = s < curStage ? 'done' : s === curStage ? 'current' : 'upcoming';
        html += `<span class="tl-node ${cls}" title="${node.title}">${iconSvg(s < curStage ? 'check' : node.icon, 'tl-ico')}</span>`;
      }
      this.elStageTimeline.innerHTML = html;
    }

    // 鎖定商店按鈕（已整合至商店左側按鈕欄，移除舊版機率膠囊）
    if (this.elLockShopBtn) {
      this.elLockShopBtn.innerHTML = `<span>${state.shopLocked ? '已鎖店' : '鎖店'}</span><small>${iconSvg(state.shopLocked ? 'lock' : 'unlock', 'ui-ico-xs')}</small>`;
      this.elLockShopBtn.classList.toggle('locked', Boolean(state.shopLocked));
    }

    // 推薦陣容提示
    const activeComp = getRecommendedCompById(this.activeCompId);
    const compHeroSet = new Set(activeComp?.heroIds ?? []);
    if (this.elCompDesc) {
      if (activeComp) {
        this.elCompDesc.textContent = activeComp.summary;
        this.elCompDesc.classList.remove('hidden');
      } else {
        this.elCompDesc.classList.add('hidden');
      }
    }

    // 場邊神材／神器快裝槽（純圖示方格，滑鼠懸停或點選才顯示詳情與合裝預覽）
    if (this.elQuickItemCard && this.elQuickItemTray) {
      const totalItems = (state.materials?.length ?? 0) + (state.relics?.length ?? 0);
      this.elQuickItemCard.classList.toggle('hidden', totalItems === 0 || !isPrep);
      this.elQuickItemTray.innerHTML = '';

      const showPreviewHtml = (html) => {
        if (!this.elQuickItemPreview) return;
        this.elQuickItemPreview.innerHTML = html;
        this.elQuickItemPreview.classList.remove('hidden');
      };
      const hidePreviewIfNotPending = () => {
        if (!pendingEquip && this.elQuickItemPreview) {
          this.elQuickItemPreview.classList.add('hidden');
        }
      };

      const buildMatPreview = (matId) => {
        const mat = MATERIALS[matId];
        if (!mat) return '';
        const recipes = [];
        for (const u of state.board) {
          const rawOnUnit = (u.items ?? []).find((id) => Boolean(MATERIALS[id]));
          if (rawOnUnit) {
            const relic = findRelicByMaterials(rawOnUnit, matId);
            const hero = getHeroById(u.heroId);
            if (relic && hero) {
              recipes.push(`點【${hero.name}】→ <strong>${renderItemIcon(relic.id)} ${relic.name}</strong>（${relic.desc}）`);
            }
          }
        }
        return `<strong>${renderItemIcon(matId)} ${mat.name}</strong> · ${mat.desc}${recipes.length ? `<br/>${recipes.join('<br/>')}` : ''}`;
      };

      (state.materials ?? []).forEach((matId, idx) => {
        const mat = MATERIALS[matId];
        if (!mat) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        const selected = pendingEquip?.kind === 'material' && pendingEquip.index === idx;
        btn.className = `quick-item-chip icon-only${selected ? ' selected' : ''}`;
        btn.setAttribute('aria-label', `${mat.name}：${mat.desc}`);
        btn.innerHTML = `<span class="qi-ico">${renderItemIcon(matId, 'relic-svg-ico qi-svg')}</span>`;
        btn.addEventListener('mouseenter', () => showPreviewHtml(buildMatPreview(matId)));
        btn.addEventListener('mouseleave', hidePreviewIfNotPending);
        btn.addEventListener('click', () => this.cb.onSelectQuickItem?.('material', idx));
        this.elQuickItemTray.appendChild(btn);
      });
      (state.relics ?? []).forEach((relicId, idx) => {
        const relic = RELIC_MAP[relicId];
        if (!relic) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        const selected = pendingEquip?.kind === 'relic' && pendingEquip.index === idx;
        btn.className = `quick-item-chip icon-only relic${selected ? ' selected' : ''}`;
        btn.setAttribute('aria-label', `${relic.name}：${relic.desc}`);
        btn.innerHTML = `<span class="qi-ico">${renderItemIcon(relicId, 'relic-svg-ico qi-svg')}</span>`;
        btn.addEventListener('mouseenter', () => showPreviewHtml(`<strong>${renderItemIcon(relicId)} ${relic.name}</strong> · ${relic.desc}`));
        btn.addEventListener('mouseleave', hidePreviewIfNotPending);
        btn.addEventListener('click', () => this.cb.onSelectQuickItem?.('relic', idx));
        this.elQuickItemTray.appendChild(btn);
      });

      if (this.elQuickItemPreview) {
        if (pendingEquip?.kind === 'material' && state.materials?.[pendingEquip.index]) {
          showPreviewHtml(buildMatPreview(state.materials[pendingEquip.index]));
        } else if (pendingEquip?.kind === 'relic' && state.relics?.[pendingEquip.index]) {
          const r = RELIC_MAP[state.relics[pendingEquip.index]];
          if (r) showPreviewHtml(`<strong>${renderItemIcon(r.id)} ${r.name}</strong> · ${r.desc}`);
        } else {
          this.elQuickItemPreview.classList.add('hidden');
        }
      }
    }

    this.elBuyXpBtn.disabled = !isPrep || state.gold < 4;
    this.elBuyXpBtn.innerHTML = `<span>升級</span><small>${iconSvg('coin', 'ui-ico-xs')}4</small>`;
    this.elRerollBtn.disabled = !isPrep || (state.gold < 2 && (state.freeRerolls ?? 0) <= 0);
    this.elRerollBtn.innerHTML = (state.freeRerolls ?? 0) > 0
      ? `<span>免費刷新</span><small>${state.freeRerolls}</small>`
      : `<span>刷新</span><small>${iconSvg('coin', 'ui-ico-xs')}2</small>`;
    this.elBattleBtn.disabled = !isPrep || state.board.length === 0;
    if (this.elBattleBtnMini) {
      this.elBattleBtnMini.disabled = !isPrep || state.board.length === 0;
    }

    // 多段位專屬神力六角羈絆（2/3/4 或 2/4/6/8，懸停即睇各段專屬神力）
    const entries = [
      ...Object.entries(synergies.pantheons).map(([key, s]) => ({
        ...s,
        key,
        def: PANTHEON_SYNERGIES[key],
      })),
      ...Object.entries(synergies.roles).map(([key, s]) => ({
        ...s,
        key,
        def: ROLE_SYNERGIES[key],
      })),
    ].filter((s) => s.count > 0).sort((a, b) => b.tierIndex - a.tierIndex || b.count - a.count);

    this.elSynergy.innerHTML = '';
    for (const s of entries) {
      const tiers = s.def?.tiers ?? [];
      const maxCount = tiers[tiers.length - 1]?.count ?? 4;
      const tierCls = s.tierIndex >= 3
        ? 'tier-prismatic'
        : s.tierIndex === 2
          ? 'tier-gold'
          : s.activeTier
            ? 'tier-bronze'
            : 'tier-inactive';
      const ladderText = tiers
        .map((t) => `<i class="${s.count >= t.count ? 'lit' : ''}">${t.count}</i>`)
        .join('<span class="syn-slash">/</span>');

      const row = document.createElement('div');
      row.className = `syn-hex-row ${tierCls}`;
      row.innerHTML = `
        <span class="syn-hex-emblem">${iconSvg(s.key, 'syn-ico')}</span>
        <span class="syn-hex-count">${s.count}</span>
        <span class="syn-hex-meta">
          <strong>${s.name}</strong>
          <small class="syn-ladder">${ladderText} <em class="syn-max">(${s.count}/${maxCount})</em></small>
        </span>
      `;
      const showTip = () => {
        if (!this.elSynergyTooltip) return;
        const tierRows = tiers
          .map((t) => `<div class="syn-tip-tier ${s.count >= t.count ? 'active' : ''}"><strong>(${t.count})</strong> ${t.desc ?? ''}</div>`)
          .join('');
        this.elSynergyTooltip.innerHTML = `
          <div class="syn-tip-head">${s.name} · <span>${s.def?.powerSummary ?? '專屬神力'}</span></div>
          ${tierRows}
        `;
        this.elSynergyTooltip.classList.remove('hidden');
      };
      const hideTip = () => this.elSynergyTooltip?.classList.add('hidden');
      row.addEventListener('mouseenter', showTip);
      row.addEventListener('mouseleave', hideTip);
      row.addEventListener('click', showTip);
      this.elSynergy.appendChild(row);
    }

    // 已選神諭賜福
    this.elBlessings.innerHTML = state.blessings.length === 0
      ? '<div class="altar-item">第 2、4、7 關觸發三選一</div>'
      : state.blessings.map((id) => {
          const b = getBlessingById(id);
          return `<div class="altar-item">✨ ${b?.name ?? id}</div>`;
        }).join('');

    // 本局神壇靈格
    const uniqueTypes = [...new Set(altars.filter((a) => a.side === 'player').map((a) => a.typeId))];
    this.elAltars.innerHTML = uniqueTypes.map((typeId) => {
      const info = ALTAR_DESC[typeId] ?? { color: '#facc15', text: typeId };
      return `<div class="altar-item"><span class="altar-dot" style="background:${info.color}"></span><span>${info.text}</span></div>`;
    }).join('');

    // 備戰席（含原創英雄頭像縮圖）
    this.elBench.innerHTML = '';
    state.bench.forEach((unit, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = selection?.source === 'bench' && selection.benchIndex === idx;
      btn.className = `bench-slot ${unit ? '' : 'empty'} ${isSelected ? 'selected' : ''}`;
      if (unit) {
        const hero = getHeroById(unit.heroId);
        const icons = (unit.items ?? []).map((id) => renderItemIcon(id, 'relic-svg-ico relic-svg-xs')).join('');
        btn.innerHTML = `
          <img class="bench-avatar" src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" />
          <div class="bench-meta"><strong>${hero.name}${icons}</strong><span>${STAR_TEXT[unit.star] ?? '★'}</span></div>
        `;
        btn.addEventListener('click', () => this.cb.onSelectBench(idx));
      } else {
        btn.textContent = '空位';
      }
      this.elBench.appendChild(btn);
    });

    // 招募商店（滿版立繪卡面＋費用稀有度金屬邊框）
    this.elShop.innerHTML = '';
    state.shop.forEach((offer, idx) => {
      const hero = getHeroById(offer.heroId);
      const isRec = compHeroSet.has(hero.id) && !offer.purchased;
      const upHint = offer.purchased ? 0 : getUpgradeHint(state, hero.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `shop-card cost-${hero.cost}${isRec ? ' recommended' : ''}${upHint >= 2 ? ' upgrade-ready' : ''}`;
      card.disabled = !isPrep || offer.purchased || state.gold < offer.cost;
      const pName = PANTHEON_SYNERGIES[hero.pantheon]?.name ?? hero.pantheon;
      const rName = ROLE_SYNERGIES[hero.role]?.name ?? hero.role;
      const upBadge = upHint === 3
        ? `<span class="shop-card-up-pill star3">${iconSvg('crown', 'ui-ico-xs')}升 3★</span>`
        : upHint === 2
          ? `<span class="shop-card-up-pill">${iconSvg('upgrade', 'ui-ico-xs')}升 2★</span>`
          : isRec
            ? `<span class="shop-card-rec-pill">${iconSvg('blessing', 'ui-ico-xs')}推薦</span>`
            : '';
      const poolLeft = state.pool ? (state.pool[hero.id] ?? 0) : null;
      const poolBadge = !offer.purchased && poolLeft !== null
        ? `<span class="shop-pool-pill${poolLeft <= 3 ? ' low' : ''}" title="共享牌庫剩餘張數">餘${poolLeft}</span>`
        : '';
      card.innerHTML = `
        <div class="shop-card-art">
          <img src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" loading="eager" />
          ${upBadge}
          ${poolBadge}
        </div>
        <div class="shop-card-footer cost-bar-${hero.cost}">
          <span class="shop-card-name">${offer.purchased ? '已招募' : hero.name}</span>
          <span class="shop-card-price">${iconSvg('coin', 'ui-ico-xs')}${offer.cost}</span>
        </div>
      `;
      card.addEventListener('click', () => this.cb.onBuyShop(idx));
      this.elShop.appendChild(card);
    });

    // 戰術秘卷獨立顯示於右側按鈕（商店嚴格保持單列 5 張英雄卡，絕不掉行）
    if (this.elShopCharmPill) {
      if (state.shopCharm) {
        const ch = state.shopCharm;
        this.elShopCharmPill.classList.remove('hidden');
        this.elShopCharmPill.disabled = !isPrep || state.gold < ch.cost;
        this.elShopCharmPill.title = `戰術秘卷【${ch.name}】：${ch.desc}`;
        this.elShopCharmPill.innerHTML = `
          <span class="charm-pill-tag">戰術秘卷</span>
          <span class="charm-pill-name">${ch.icon} ${ch.name}</span>
          <span class="charm-pill-cost">${iconSvg('coin', 'ui-ico-xs')}${ch.cost}</span>
        `;
      } else {
        this.elShopCharmPill.classList.add('hidden');
      }
    }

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
    const visibleUnits = projectedUnits.filter((u) => u.visible && u.alive);
    const resolved = resolveFloatingBarOverlaps(visibleUnits, { width: 66, height: 24, minTop: 58 });

    for (const u of resolved) {
      activeIds.add(u.id);

      let el = this.unitBarEls.get(u.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'unit-bar';
        el.innerHTML = `
          <div class="unit-bar-head">
            <span class="unit-bar-name"></span>
            <span class="unit-bar-items"></span>
          </div>
          <div class="unit-bar-body">
            <span class="unit-star-crest"></span>
            <div class="unit-bars-col">
              <div class="bar-track"><div class="bar-hp"></div><div class="bar-shield"></div><div class="bar-ticks"></div></div>
              <div class="bar-mana-track"><div class="bar-mana"></div></div>
            </div>
          </div>
        `;
        this.elFloating.appendChild(el);
        this.unitBarEls.set(u.id, el);
      }

      el.style.left = `${Math.round(u.x)}px`;
      el.style.top = `${Math.round(u.y)}px`;
      el.querySelector('.unit-bar-name').textContent = u.name;

      const itemsEl = el.querySelector('.unit-bar-items');
      const itemList = u.items ?? [];
      const itemKey = itemList.join(',');
      if (itemsEl.dataset.key !== itemKey) {
        itemsEl.dataset.key = itemKey;
        itemsEl.innerHTML = itemList
          .map((id) => {
            const it = getItemById(id);
            return it ? `<span class="ub-item">${renderItemIcon(id, 'relic-svg-ico relic-svg-xs')}</span>` : '';
          })
          .join('');
      }

      const crest = el.querySelector('.unit-star-crest');
      const star = u.star ?? 1;
      crest.className = `unit-star-crest star-${star}`;
      crest.textContent = star === 1 ? 'I' : star === 2 ? 'II' : 'III';

      const hpEl = el.querySelector('.bar-hp');
      hpEl.className = `bar-hp ${u.side === 'enemy' ? 'enemy' : ''}`;
      hpEl.style.width = `${Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100))}%`;

      // 每 250 HP 一格分段刻度線
      const segPct = Math.max(8, Math.min(50, (250 / Math.max(250, u.maxHp)) * 100));
      el.querySelector('.bar-ticks').style.setProperty('--seg', `${segPct}%`);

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
    let finalX = x;
    let finalY = y;
    const durationMs = variant === 'dmg' ? 680 : 980;

    if (variant === 'skill') {
      const now = performance.now();
      this._activeSkillCallouts = this._activeSkillCallouts.filter((s) => s.expiresAt > now);
      const pos = allocateSkillCalloutPosition(x, y, this._activeSkillCallouts);
      finalX = pos.x;
      finalY = pos.y;
      this._activeSkillCallouts.push({ x: finalX, y: finalY, expiresAt: now + durationMs });
    } else if (variant === 'dmg' || variant === 'crit') {
      const sideSign = Math.random() < 0.5 ? -1 : 1;
      finalX = x + sideSign * (18 + Math.random() * 14);
    }

    el.style.left = `${Math.round(finalX)}px`;
    el.style.top = `${Math.round(finalY)}px`;
    el.textContent = text;
    this.elFloating.appendChild(el);
    setTimeout(() => el.remove(), durationMs);
  }

  showHeroInspector({ heroId, star = 1, items = [], side = 'player', instanceId = null, removers = 0, ascended = false, canAscend = false } = {}) {
    if (!this.elHeroInspector || !heroId) return;
    const hero = getHeroById(heroId);
    if (!hero) return;
    const pName = PANTHEON_SYNERGIES[hero.pantheon]?.name ?? hero.pantheon;
    const rName = ROLE_SYNERGIES[hero.role]?.name ?? hero.role;
    const starMult = star === 1 ? 1 : star === 2 ? 1.8 : 3.2;
    const starRoman = star === 1 ? 'I' : star === 2 ? 'II' : 'III';

    // 每名英雄上限 3 件高級武器／裝備（2 基礎神材自動合成 1 高級神器）
    const slotHtml = [0, 1, 2].map((slotIdx) => {
      const id = items?.[slotIdx];
      const it = id ? getItemById(id) : null;
      return it
        ? `<span class="insp-slot filled" title="${it.name}：${it.desc ?? ''}">${renderItemIcon(id, 'relic-svg-ico')}<small>${it.name}</small></span>`
        : '<span class="insp-slot empty">空槽</span>';
    }).join('');

    // 按英雄職階推薦 3 件最適合嘅高級神話武器／裝備（對齊 RELIC_MAP 真實 ID）
    const roleRelicRecs = {
      guardian: ['aegis_shield', 'immortal_chalice', 'phoenix_cloak'],
      vanguard: ['golden_cudgel', 'titan_greatsword', 'mjolnir_hammer'],
      oracle: ['solar_scepter', 'lotus_lamp', 'mjolnir_hammer'],
      marksman: ['eye_of_horus', 'zephyr_wings', 'golden_cudgel'],
    };
    const recIds = roleRelicRecs[hero.role] ?? RELICS.slice(0, 3).map((r) => r.id);
    const recList = recIds
      .map((id) => RELIC_MAP[id])
      .filter(Boolean);
    const fallbackRecs = recList.length >= 3 ? recList : RELICS.slice(0, 3);
    const recHtml = fallbackRecs
      .map((r) => `<span class="insp-rec-chip" title="${r.desc}">${renderItemIcon(r.id, 'relic-svg-ico relic-svg-xs')} ${r.name}</span>`)
      .join('');

    const canUnequip = side === 'player' && Boolean(instanceId) && items.length > 0;
    const unequipHtml = canUnequip
      ? `<button id="insp-unequip-btn" class="insp-unequip-btn" type="button" ${removers <= 0 ? 'disabled' : ''}>🔧 拆卸全部裝備（剩 ${removers} 個拆卸器）</button>`
      : '';
    const ascendHtml = side === 'player' && Boolean(instanceId)
      ? ascended
        ? '<div class="insp-ascended-badge">🌟 已神格飛升（全屬性大幅強化）</div>'
        : canAscend
          ? '<button id="insp-ascend-btn" class="insp-ascend-btn" type="button">🌟 神格飛升（本局 1 次免費 · 進化創世神）</button>'
          : ''
      : '';

    this.elHeroInspector.innerHTML = `
      <div class="insp-head">
        <img class="insp-avatar cost-${hero.cost}" src="./assets/portraits/${hero.id}.jpg" alt="${hero.name}" />
        <div class="insp-title-col">
          <strong>${hero.name} <em class="insp-star">${starRoman}</em></strong>
          <small>${side === 'enemy' ? '敵方 · ' : ''}${pName} · ${rName}</small>
        </div>
        <button id="insp-close-btn" class="insp-close" type="button">✕</button>
      </div>
      <div class="insp-stats">
        <span>${iconSvg('heart', 'ui-ico-xs ico-hp')}${Math.round(hero.maxHp * starMult)}</span>
        <span>${iconSvg('swords', 'ui-ico-xs ico-gold')}${Math.round(hero.atk * starMult)}</span>
        <span>${iconSvg('shield', 'ui-ico-xs')}${hero.armor}</span>
        <span>${iconSvg('range', 'ui-ico-xs')}${hero.range}格</span>
        <span>${iconSvg('mana', 'ui-ico-xs ico-mana')}${hero.startMana}/${hero.maxMana}</span>
      </div>
      <div class="insp-section-label">已裝備（上限 3 高級裝備 · 2 基礎自動合成）</div>
      <div class="insp-slots-row">${slotHtml}</div>
      ${unequipHtml}
      ${ascendHtml}
      <div class="insp-section-label">推薦神話武器／裝備</div>
      <div class="insp-rec-row">${recHtml}</div>
      <div class="insp-skill">
        <div class="insp-skill-name">${iconSvg('blessing', 'ui-ico-xs ico-gold')}${hero.skill.name}</div>
        <div class="insp-skill-desc">${hero.skill.desc ?? hero.skill.description ?? '釋放專屬神話大招。'}</div>
      </div>
    `;
    this.elHeroInspector.classList.remove('hidden');
    this.elHeroInspector.querySelector('#insp-close-btn')?.addEventListener('click', () => {
      this.hideHeroInspector();
    });
    this.elHeroInspector.querySelector('#insp-unequip-btn')?.addEventListener('click', () => {
      this.cb.onUnequipUnit?.(instanceId);
    });
    this.elHeroInspector.querySelector('#insp-ascend-btn')?.addEventListener('click', () => {
      this.cb.onAscendUnit?.(instanceId);
    });
  }

  hideHeroInspector() {
    this.elHeroInspector?.classList.add('hidden');
  }
}

/**
 * 2D 浮動血條零重疊排斥演算法（Wave A）：
 * 確保 10v10 近戰混戰時，任何兩個英雄血條都不會互相遮擋
 */
export function resolveFloatingBarOverlaps(bars = [], { width = 66, height = 24, minTop = 58 } = {}) {
  const placed = bars
    .map((b) => ({ ...b }))
    .sort((a, b) => a.y - b.y || a.x - b.x);

  for (let i = 0; i < placed.length; i += 1) {
    const cur = placed[i];
    cur.y = Math.max(minTop, cur.y);
    for (let pass = 0; pass < 6; pass += 1) {
      let moved = false;
      for (let j = 0; j < i; j += 1) {
        const prev = placed[j];
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        if (Math.abs(dx) < width && Math.abs(dy) < height) {
          // 優先將較下方的血條往下微調或較上方往上微調，確保完全分離
          if (cur.y >= prev.y) {
            cur.y = prev.y + height;
          } else if (cur.y - height >= minTop) {
            cur.y = prev.y - height;
          } else {
            cur.x += dx >= 0 ? (width - Math.abs(dx)) : -(width - Math.abs(dx));
          }
          moved = true;
        }
      }
      if (!moved) break;
    }
  }
  return placed;
}

/**
 * 頭頂技能名防撞插槽分配器（Wave A）：
 * 同一時間多名英雄開大時自動錯開高度，絕不字疊字或蓋住血條
 */
export function allocateSkillCalloutPosition(x, y, activeSlots = [], { width = 112, height = 26, minTop = 64 } = {}) {
  let finalX = x;
  let finalY = Math.max(minTop, y);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const collides = activeSlots.some(
      (s) => Math.abs(finalX - s.x) < width && Math.abs(finalY - s.y) < height
    );
    if (!collides) break;
    if (finalY - height >= minTop) {
      finalY -= height;
    } else {
      finalX += attempt % 2 === 0 ? width * 0.65 : -width * 0.65;
    }
  }
  return { x: finalX, y: finalY };
}
