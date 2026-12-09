import { CHARACTER_LIST, CHARACTERS } from '../config/characters.js';
import { SECONDARY_SKILLS, MAX_SECONDARY_SLOTS } from '../config/skills.js';
import { STAGES, getStageConfig } from '../config/stages.js';
import {
  META_STAT_MAX_LEVEL,
  META_STAT_COSTS,
  META_STAT_UPGRADES,
  META_SKILL_MAX_LEVEL,
  META_SKILL_COSTS,
  HERO_META_SKILLS
} from '../config/metaUpgrades.js';

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const min = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export class UIManager {
  constructor(doc, spriteBaker, callbacks) {
    this.doc = doc;
    this.baker = spriteBaker;
    this.cb = callbacks;
    this.selectedClassId = 'gunner';
    this.selectedStage = 1;
    this._upgradeHeroId = 'gunner';
    this._metaSnapshot = null;
    this._lastEndSummary = null;
    this._previewCanvases = [];
    this._previewRaf = 0;
    this._cache = {};
    this._bossBannerTimer = 0;

    this.els = {
      charOverlay: doc.getElementById('screen-char-select'),
      charGrid: doc.getElementById('char-grid'),
      lobbyCrystals: doc.getElementById('lobby-crystals'),
      stageButtons: doc.getElementById('stage-buttons'),
      stageInfoLine: doc.getElementById('stage-info-line'),
      btnOpenUpgrade: doc.getElementById('btn-open-upgrade'),
      startBtn: doc.getElementById('btn-start-game'),
      upgradeModal: doc.getElementById('screen-upgrade'),
      upgradeHeroTitle: doc.getElementById('upgrade-hero-title'),
      upgradeCrystals: doc.getElementById('upgrade-crystals'),
      metaStatList: doc.getElementById('meta-stat-list'),
      metaSkillList: doc.getElementById('meta-skill-list'),
      btnResetUpgrades: doc.getElementById('btn-reset-upgrades'),
      btnCloseUpgrade: doc.getElementById('btn-close-upgrade'),
      btnCloseUpgradeFooter: doc.getElementById('btn-close-upgrade-footer'),
      hud: doc.getElementById('hud'),
      hpFill: doc.getElementById('hp-fill'),
      hpText: doc.getElementById('hp-text'),
      expFill: doc.getElementById('exp-fill'),
      expText: doc.getElementById('exp-text'),
      levelBadge: doc.getElementById('hud-level'),
      classLabel: doc.getElementById('hud-class'),
      mapLabel: doc.getElementById('hud-map'),
      timerText: doc.getElementById('hud-timer'),
      killsText: doc.getElementById('hud-kills'),
      activeSkillName: doc.getElementById('active-skill-name'),
      activeSkillFill: doc.getElementById('active-skill-fill'),
      activeSkillStatus: doc.getElementById('active-skill-status'),
      skillSlots: doc.getElementById('skill-slots'),
      bossBarWrap: doc.getElementById('boss-bar-wrap'),
      bossName: doc.getElementById('boss-name'),
      bossFill: doc.getElementById('boss-fill'),
      btnPause: doc.getElementById('btn-pause'),
      btnMute: doc.getElementById('btn-mute'),
      mapBanner: doc.getElementById('map-reveal-banner'),
      mapBannerTag: doc.getElementById('map-reveal-tag'),
      mapBannerName: doc.getElementById('map-reveal-name'),
      mapBannerSub: doc.getElementById('map-reveal-sub'),
      bossNotice: doc.getElementById('boss-notice'),
      levelModal: doc.getElementById('screen-level-up'),
      levelTitle: doc.getElementById('level-up-title'),
      levelCards: doc.getElementById('level-up-cards'),
      pauseModal: doc.getElementById('screen-pause'),
      btnResume: doc.getElementById('btn-resume'),
      btnRestartFromPause: doc.getElementById('btn-restart-pause'),
      btnCharSelectFromPause: doc.getElementById('btn-char-pause'),
      endModal: doc.getElementById('screen-end'),
      endTitle: doc.getElementById('end-title'),
      endSubtitle: doc.getElementById('end-subtitle'),
      endRewardBanner: doc.getElementById('end-reward-banner'),
      endStats: doc.getElementById('end-stats'),
      btnNextStage: doc.getElementById('btn-next-stage'),
      btnPlayAgain: doc.getElementById('btn-play-again'),
      btnEndUpgrade: doc.getElementById('btn-end-upgrade'),
      btnBackSelect: doc.getElementById('btn-back-select')
    };

    this._buildCharacterCards();
    this._bindButtons();
  }

  _buildCharacterCards() {
    const grid = this.els.charGrid;
    grid.innerHTML = '';
    this._previewCanvases = [];

    CHARACTER_LIST.forEach((ch, idx) => {
      const card = this.doc.createElement('button');
      card.type = 'button';
      card.className = `char-card${ch.id === this.selectedClassId ? ' selected' : ''}`;
      card.dataset.classId = ch.id;
      card.style.setProperty('--accent', ch.primaryColor);
      card.innerHTML = `
        <div class="char-stage-badge" data-role="stage-badge">Màn 1/7</div>
        <div class="char-key">${idx + 1}</div>
        <canvas class="char-preview" width="84" height="84"></canvas>
        <div class="char-name">${ch.name} <span>(${ch.subtitle})</span></div>
        <div class="char-role">${ch.role}</div>
        <p class="char-desc">${ch.description}</p>
        <div class="char-stats">
          <span>HP: <b data-stat="hp">${ch.maxHp}</b></span>
          <span>Tốc: <b data-stat="speed">${ch.speed}</b></span>
          <span>Giáp: <b>${Math.round(ch.armor * 100)}%</b></span>
        </div>
        <div class="char-skill-box">
          <div class="char-skill-label">Space (<span data-stat="cd">${ch.activeSkill.cooldown}s</span>):</div>
          <div class="char-skill-name">${ch.activeSkill.name}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        this.selectedClassId = ch.id;
        this._highlightSelectedCard();
        if (this.cb.onSelectClass) this.cb.onSelectClass(ch.id);
      });
      card.addEventListener('dblclick', () => {
        this.selectedClassId = ch.id;
        if (this.cb.onSelectClass) this.cb.onSelectClass(ch.id);
        this.cb.onStart(this.selectedClassId, this.selectedStage);
      });
      grid.appendChild(card);
      this._previewCanvases.push({
        id: ch.id,
        ctx: card.querySelector('canvas').getContext('2d')
      });
    });
  }

  setSelectedClass(classId) {
    this.selectedClassId = classId;
    this._highlightSelectedCard();
  }

  _highlightSelectedCard() {
    const cards = this.els.charGrid.querySelectorAll('.char-card');
    cards.forEach((el) => {
      el.classList.toggle('selected', el.dataset.classId === this.selectedClassId);
    });
  }

  _bindButtons() {
    this.els.startBtn.addEventListener('click', () => this.cb.onStart(this.selectedClassId, this.selectedStage));
    if (this.els.btnOpenUpgrade) {
      this.els.btnOpenUpgrade.addEventListener('click', () => this.openUpgradeModal(this.selectedClassId));
    }
    if (this.els.btnCloseUpgrade) {
      this.els.btnCloseUpgrade.addEventListener('click', () => this.closeUpgradeModal());
    }
    if (this.els.btnCloseUpgradeFooter) {
      this.els.btnCloseUpgradeFooter.addEventListener('click', () => this.closeUpgradeModal());
    }
    if (this.els.btnResetUpgrades) {
      this.els.btnResetUpgrades.addEventListener('click', () => {
        if (this.cb.onResetUpgrades) this.cb.onResetUpgrades(this._upgradeHeroId);
      });
    }
    this.els.btnPause.addEventListener('click', () => this.cb.onTogglePause());
    this.els.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.els.btnResume.addEventListener('click', () => this.cb.onTogglePause());
    this.els.btnRestartFromPause.addEventListener('click', () => this.cb.onStart(this.selectedClassId, this.selectedStage));
    this.els.btnCharSelectFromPause.addEventListener('click', () => this.cb.onReturnToSelect());
    if (this.els.btnNextStage) {
      this.els.btnNextStage.addEventListener('click', () => {
        const s = this._lastEndSummary;
        const cls = s ? s.classId : this.selectedClassId;
        const nextStage = s ? s.stage + 1 : this.selectedStage;
        this.cb.onStart(cls, nextStage);
      });
    }
    this.els.btnPlayAgain.addEventListener('click', () => {
      const s = this._lastEndSummary;
      const cls = s ? s.classId : this.selectedClassId;
      const stage = s ? s.stage : this.selectedStage;
      this.cb.onStart(cls, stage);
    });
    if (this.els.btnEndUpgrade) {
      this.els.btnEndUpgrade.addEventListener('click', () => {
        const cls = this._lastEndSummary ? this._lastEndSummary.classId : this.selectedClassId;
        this.openUpgradeModal(cls);
      });
    }
    this.els.btnBackSelect.addEventListener('click', () => this.cb.onReturnToSelect());
  }

  openUpgradeModal(classId = this.selectedClassId) {
    this._upgradeHeroId = classId || this.selectedClassId;
    if (this.els.upgradeModal) {
      this.els.upgradeModal.classList.remove('hidden');
      this._renderUpgradeModal();
    }
  }

  closeUpgradeModal() {
    if (this.els.upgradeModal) {
      this.els.upgradeModal.classList.add('hidden');
    }
  }

  isUpgradeModalOpen() {
    return Boolean(this.els.upgradeModal && !this.els.upgradeModal.classList.contains('hidden'));
  }

  syncMetaLobby(snapshot) {
    if (!snapshot) return;
    this._metaSnapshot = snapshot;
    this.selectedClassId = snapshot.selectedClassId;
    this.selectedStage = snapshot.selectedStage;
    this._highlightSelectedCard();

    if (this.els.lobbyCrystals) {
      this.els.lobbyCrystals.textContent = snapshot.crystals.toLocaleString('vi-VN');
    }

    // Update each hero card's stage progress badge & meta-boosted stat preview
    const cards = this.els.charGrid.querySelectorAll('.char-card');
    cards.forEach((card) => {
      const id = card.dataset.classId;
      const baseCfg = CHARACTERS[id];
      const info = snapshot.heroes[id];
      if (!baseCfg || !info) return;
      const badgeEl = card.querySelector('[data-role="stage-badge"]');
      if (badgeEl) {
        const cleared = info.state.clearedStages.length;
        badgeEl.textContent = cleared >= 7 ? '✓ 7/7' : `Màn ${info.state.unlockedStage}/7`;
        badgeEl.classList.toggle('cleared-all', cleared >= 7);
      }
      const hpEl = card.querySelector('[data-stat="hp"]');
      const spdEl = card.querySelector('[data-stat="speed"]');
      const cdEl = card.querySelector('[data-stat="cd"]');
      if (hpEl) hpEl.textContent = String(baseCfg.maxHp + info.mods.maxHpBonus);
      if (spdEl) spdEl.textContent = String(baseCfg.speed + info.mods.moveSpeedBonus);
      if (cdEl) {
        const effCd = Math.max(2.5, baseCfg.activeSkill.cooldown * info.mods.activeCdMult);
        cdEl.textContent = `${effCd.toFixed(1)}s`;
      }
    });

    // Render 7-stage picker for selected hero
    const activeHero = snapshot.heroes[this.selectedClassId];
    const activeCfg = CHARACTERS[this.selectedClassId];
    if (this.els.stageButtons && activeHero) {
      this.els.stageButtons.innerHTML = '';
      STAGES.forEach((st) => {
        const btn = this.doc.createElement('button');
        btn.type = 'button';
        const unlocked = st.stage <= activeHero.state.unlockedStage;
        const cleared = activeHero.state.clearedStages.includes(st.stage);
        btn.className = 'stage-btn';
        if (st.stage === this.selectedStage) btn.classList.add('active');
        if (cleared) btn.classList.add('cleared');
        if (!unlocked) {
          btn.classList.add('locked');
          btn.disabled = true;
        }
        btn.textContent = !unlocked ? `🔒 ${st.stage}` : (cleared ? `✓ ${st.stage}` : `${st.stage}`);
        btn.title = `Màn ${st.stage}: ${st.name}`;
        btn.addEventListener('click', () => {
          if (unlocked && this.cb.onSelectStage) {
            this.cb.onSelectStage(st.stage);
          }
        });
        this.els.stageButtons.appendChild(btn);
      });
    }

    const stCfg = getStageConfig(this.selectedStage);
    if (this.els.stageInfoLine && activeHero) {
      const isCleared = activeHero.state.clearedStages.includes(stCfg.stage);
      const rewardLabel = isCleared
        ? `Thưởng lặp lại: ${stCfg.repeatReward} 💎`
        : `Thưởng lần đầu: ${stCfg.firstClearReward} 💎`;
      this.els.stageInfoLine.innerHTML = `<b>Màn ${stCfg.stage} — ${stCfg.name}:</b> ${stCfg.subtitle} <span class="stage-reward-tag">${rewardLabel}</span>`;
    }

    if (this.els.btnOpenUpgrade && activeCfg) {
      this.els.btnOpenUpgrade.textContent = `⚙ Nâng cấp ${activeCfg.name}`;
    }
    if (this.els.startBtn) {
      this.els.startBtn.textContent = `BẮT ĐẦU MÀN ${this.selectedStage}`;
    }

    if (this.isUpgradeModalOpen()) {
      this._renderUpgradeModal();
    }
  }

  _renderUpgradeModal() {
    if (!this._metaSnapshot || !this.els.metaStatList || !this.els.metaSkillList) return;
    const heroId = this._upgradeHeroId || this.selectedClassId;
    const heroCfg = CHARACTERS[heroId] || CHARACTERS.gunner;
    const heroInfo = this._metaSnapshot.heroes[heroId];
    const crystals = this._metaSnapshot.crystals;
    if (!heroInfo) return;

    if (this.els.upgradeHeroTitle) {
      this.els.upgradeHeroTitle.textContent = `XƯỞNG NÂNG CẤP — ${heroCfg.name.toUpperCase()}`;
    }
    if (this.els.upgradeCrystals) {
      this.els.upgradeCrystals.textContent = crystals.toLocaleString('vi-VN');
    }

    // 5 Permanent Stats
    this.els.metaStatList.innerHTML = '';
    META_STAT_UPGRADES.forEach((stat) => {
      const lv = heroInfo.state.stats[stat.id] || 0;
      const maxed = lv >= META_STAT_MAX_LEVEL;
      const cost = maxed ? null : META_STAT_COSTS[lv];
      const canBuy = !maxed && crystals >= cost;

      const row = this.doc.createElement('div');
      row.className = 'meta-row';
      row.innerHTML = `
        <div class="meta-row-info">
          <div class="meta-row-title">
            <span class="meta-icon" style="color:${stat.color}">${stat.icon}</span>
            <b>${stat.name}</b>
            <span class="meta-lv-pill">Lv.${lv}/${META_STAT_MAX_LEVEL}</span>
          </div>
          <div class="meta-row-desc">${stat.desc}</div>
        </div>
        <button type="button" class="meta-buy-btn${maxed ? ' maxed' : ''}" ${canBuy ? '' : 'disabled'}>
          ${maxed ? 'TỐI ĐA' : `${cost} 💎`}
        </button>
      `;
      const btn = row.querySelector('button');
      if (canBuy) {
        btn.addEventListener('click', () => {
          if (this.cb.onUpgradeStat) this.cb.onUpgradeStat(heroId, stat.id);
        });
      }
      this.els.metaStatList.appendChild(row);
    });

    // 2 Unique Hero Skills (Passive + Space Evolution)
    this.els.metaSkillList.innerHTML = '';
    const heroSkills = HERO_META_SKILLS[heroId];
    const slots = [
      { key: 'passive', tag: 'NỘI TẠI MỚI', data: heroSkills.passive },
      { key: 'evolution', tag: 'TIẾN HÓA SPACE', data: heroSkills.evolution }
    ];
    slots.forEach(({ key, tag, data }) => {
      const lv = heroInfo.state.skills[key] || 0;
      const maxed = lv >= META_SKILL_MAX_LEVEL;
      const cost = maxed ? null : META_SKILL_COSTS[lv];
      const canBuy = !maxed && crystals >= cost;
      const curDesc = lv > 0 ? data.levels[lv - 1] : 'Chưa mở khóa.';
      const nextDesc = !maxed ? data.levels[lv] : 'Đã đạt cấp tối đa!';

      const card = this.doc.createElement('div');
      card.className = 'meta-skill-card';
      card.style.setProperty('--accent', data.color);
      card.innerHTML = `
        <div class="meta-skill-head">
          <span class="meta-icon">${data.icon}</span>
          <div class="meta-skill-titles">
            <span class="meta-skill-tag">${tag}</span>
            <b>${data.name}</b>
          </div>
          <span class="meta-lv-pill">Lv.${lv}/${META_SKILL_MAX_LEVEL}</span>
        </div>
        <div class="meta-skill-body">
          <div class="meta-cur"><b>Hiện tại:</b> ${curDesc}</div>
          ${maxed ? '' : `<div class="meta-next"><b>Cấp kế:</b> ${nextDesc}</div>`}
        </div>
        <button type="button" class="meta-buy-btn full-width${maxed ? ' maxed' : ''}" ${canBuy ? '' : 'disabled'}>
          ${maxed ? 'ĐÃ TỐI ĐA' : (lv === 0 ? `Mở khóa (${cost} 💎)` : `Nâng Lv.${lv + 1} (${cost} 💎)`)}
        </button>
      `;
      const btn = card.querySelector('button');
      if (canBuy) {
        btn.addEventListener('click', () => {
          if (this.cb.onUpgradeSkill) this.cb.onUpgradeSkill(heroId, key);
        });
      }
      this.els.metaSkillList.appendChild(card);
    });

    // Refund button
    if (this.els.btnResetUpgrades) {
      const spent = heroInfo.spentCrystals || 0;
      this.els.btnResetUpgrades.disabled = spent <= 0;
      this.els.btnResetUpgrades.textContent = spent > 0
        ? `Hoàn 100% Tinh Thể (+${spent} 💎)`
        : 'Hoàn 100% Tinh Thể (0 💎)';
    }
  }

  _startPreviewLoop() {
    if (this._previewRaf) return;
    const renderPreviews = (ts) => {
      const sec = ts / 1000;
      for (let i = 0; i < this._previewCanvases.length; i++) {
        const p = this._previewCanvases[i];
        this.baker.drawCharacterPreview(p.ctx, p.id, sec, 84, 84);
      }
      this._previewRaf = requestAnimationFrame(renderPreviews);
    };
    this._previewRaf = requestAnimationFrame(renderPreviews);
  }

  _stopPreviewLoop() {
    if (this._previewRaf) {
      cancelAnimationFrame(this._previewRaf);
      this._previewRaf = 0;
    }
  }

  setState(state) {
    this.els.charOverlay.classList.toggle('hidden', state !== 'CharacterSelect');
    this.els.hud.classList.toggle('hidden', state === 'CharacterSelect');
    this.els.mapBanner.classList.toggle('hidden', state !== 'MapReveal');
    this.els.levelModal.classList.toggle('hidden', state !== 'LevelUp');
    this.els.pauseModal.classList.toggle('hidden', state !== 'Paused');
    this.els.endModal.classList.toggle('hidden', state !== 'Victory' && state !== 'GameOver');

    if (state === 'CharacterSelect') {
      this._startPreviewLoop();
    } else {
      this._stopPreviewLoop();
    }
  }

  showMapReveal(mapCfg, stageCfg = null) {
    if (this.els.mapBannerTag) {
      this.els.mapBannerTag.textContent = stageCfg
        ? `MÀN ${stageCfg.stage} — ${stageCfg.name.toUpperCase()} • BẢN ĐỒ NGẪU NHIÊN`
        : 'BẢN ĐỒ NGẪU NHIÊN';
    }
    this.els.mapBannerName.textContent = mapCfg.name.toUpperCase();
    this.els.mapBannerSub.textContent = mapCfg.subtitle;
    this.els.mapBanner.style.setProperty('--map-accent', mapCfg.themeColor);
  }

  showBossNotice(text) {
    this.els.bossNotice.textContent = text;
    this.els.bossNotice.classList.remove('hidden');
    clearTimeout(this._bossBannerTimer);
    this._bossBannerTimer = setTimeout(() => {
      this.els.bossNotice.classList.add('hidden');
    }, 3200);
  }

  showLevelUp(options, level) {
    this.els.levelTitle.textContent = `LÊN CẤP ${level}! CHỌN 1 NÂNG CẤP`;
    const container = this.els.levelCards;
    container.innerHTML = '';

    options.forEach((opt, idx) => {
      const btn = this.doc.createElement('button');
      btn.type = 'button';
      btn.className = 'upgrade-card';
      btn.style.setProperty('--accent', opt.color);
      btn.innerHTML = `
        <div class="upgrade-head">
          <span class="upgrade-key">${idx + 1}</span>
          <span class="upgrade-icon">${opt.icon}</span>
          <span class="upgrade-badge">${opt.badge}</span>
        </div>
        <div class="upgrade-name">${opt.name}</div>
        <p class="upgrade-desc">${opt.description}</p>
      `;
      btn.addEventListener('click', () => this.cb.onSelectUpgrade(idx));
      container.appendChild(btn);
    });
  }

  showEndSummary(summary) {
    this._lastEndSummary = summary;
    this.els.endModal.dataset.outcome = summary.victory ? 'victory' : 'gameover';
    this.els.endTitle.textContent = summary.victory
      ? `VƯỢT MÀN ${summary.stage} THÀNH CÔNG!`
      : `THẤT BẠI Ở MÀN ${summary.stage}!`;
    this.els.endSubtitle.textContent = summary.victory
      ? (summary.stage >= 7
          ? 'Bạn đã hạ gục Chúa Tể Trăng Đỏ Cuồng Nộ và hoàn tất cả 7 màn!'
          : `Bạn đã tiêu diệt Boss Cuối của ${summary.stageName}!`)
      : 'Lũ quái vật quá mạnh. Hãy nâng cấp nhân vật bằng Tinh Thể rồi quay lại!';

    if (this.els.endRewardBanner) {
      const bonusNote = summary.firstClearBonus > 0
        ? ` <span class="reward-sub">(gồm +${summary.firstClearBonus} 💎 qua màn lần đầu)</span>`
        : '';
      const unlockNote = summary.unlockedNextStage
        ? `<div class="unlock-pill">🎉 ĐÃ MỞ KHÓA MÀN ${summary.unlockedNextStage} CHO ${summary.className.toUpperCase()}!</div>`
        : '';
      this.els.endRewardBanner.innerHTML = `
        <div class="reward-main">+${summary.crystalsEarned} 💎 Tinh Thể Trăng${bonusNote}</div>
        <div class="reward-wallet">Tổng ví hiện tại: <b>${summary.totalCrystals.toLocaleString('vi-VN')} 💎</b></div>
        ${unlockNote}
      `;
    }

    if (this.els.btnNextStage) {
      const showNext = Boolean(summary.canAdvanceStage);
      this.els.btnNextStage.classList.toggle('hidden', !showNext);
      if (showNext) {
        this.els.btnNextStage.textContent = `Sang Màn ${summary.stage + 1}`;
      }
    }
    this.els.btnPlayAgain.textContent = `Chơi lại Màn ${summary.stage}`;
    this.els.btnPlayAgain.className = summary.canAdvanceStage ? 'secondary-btn' : 'primary-btn';

    this.els.endStats.innerHTML = `
      <div class="stat-row"><span>Nhân vật • Màn</span><b>${summary.className} • Màn ${summary.stage}/7</b></div>
      <div class="stat-row"><span>Bản đồ ngẫu nhiên</span><b>${summary.mapName}</b></div>
      <div class="stat-row"><span>Thời gian chiến đấu</span><b>${formatTime(summary.timeSurvived)}</b></div>
      <div class="stat-row"><span>Cấp độ đạt được</span><b>Lv.${summary.level}</b></div>
      <div class="stat-row"><span>Quái vật đã hạ</span><b>${summary.kills}</b></div>
      <div class="stat-row"><span>Tổng sát thương</span><b>${summary.damageDealt.toLocaleString('vi-VN')}</b></div>
      <div class="stat-row highlight"><span>Kỷ lục cá nhân</span><b>${summary.bestRecord.victories} thắng • ${summary.bestRecord.bestKills} hạ</b></div>
    `;
  }

  /**
   * Dirty-checked HUD updater — touches DOM only when formatted values change.
   */
  updateHud(d) {
    const c = this._cache;

    const hpStr = `${Math.ceil(d.hp)} / ${Math.round(d.maxHp)}`;
    const hpPct = `${Math.max(0, Math.min(100, (d.hp / d.maxHp) * 100)).toFixed(1)}%`;
    if (c.hpStr !== hpStr) { c.hpStr = hpStr; this.els.hpText.textContent = hpStr; }
    if (c.hpPct !== hpPct) { c.hpPct = hpPct; this.els.hpFill.style.width = hpPct; }

    const expStr = `EXP ${Math.floor(d.exp)} / ${d.nextLevelExp}`;
    const expPct = `${Math.max(0, Math.min(100, (d.exp / d.nextLevelExp) * 100)).toFixed(1)}%`;
    if (c.expStr !== expStr) { c.expStr = expStr; this.els.expText.textContent = expStr; }
    if (c.expPct !== expPct) { c.expPct = expPct; this.els.expFill.style.width = expPct; }

    if (c.level !== d.level) { c.level = d.level; this.els.levelBadge.textContent = `LV.${d.level}`; }
    if (c.className !== d.className) { c.className = d.className; this.els.classLabel.textContent = d.className; }
    const mapStr = `Màn ${d.stage || 1} • ${d.mapName}`;
    if (c.mapStr !== mapStr) { c.mapStr = mapStr; this.els.mapLabel.textContent = mapStr; }

    const isOvertime = Boolean(d.isOvertime);
    const timerStr = isOvertime ? 'HẠ BOSS!' : formatTime(d.remaining);
    if (c.timerStr !== timerStr || c.isOvertime !== isOvertime) {
      c.timerStr = timerStr;
      c.isOvertime = isOvertime;
      this.els.timerText.textContent = timerStr;
      this.els.timerText.classList.toggle('overtime', isOvertime);
    }
    if (c.kills !== d.kills) { c.kills = d.kills; this.els.killsText.textContent = `Hạ: ${d.kills}`; }

    if (c.activeName !== d.activeSkillName) {
      c.activeName = d.activeSkillName;
      this.els.activeSkillName.textContent = d.activeSkillName;
    }
    const cdReady = d.activeCooldown <= 0.01;
    const cdText = cdReady ? 'SẴN SÀNG [SPACE]' : `${d.activeCooldown.toFixed(1)}s`;
    const cdPct = cdReady ? '100%' : `${Math.max(0, (1 - d.activeCooldown / d.activeMaxCooldown) * 100).toFixed(0)}%`;
    if (c.cdText !== cdText) {
      c.cdText = cdText;
      this.els.activeSkillStatus.textContent = cdText;
      this.els.activeSkillStatus.classList.toggle('ready', cdReady);
    }
    if (c.cdPct !== cdPct) { c.cdPct = cdPct; this.els.activeSkillFill.style.width = cdPct; }

    if (c.muted !== d.muted) {
      c.muted = d.muted;
      this.els.btnMute.textContent = d.muted ? '🔇 Tắt tiếng' : '🔊 Âm thanh';
    }

    // Secondary skill slots (dirty check via signature string)
    let skillSig = '';
    for (const [id, lv] of d.secondarySkills) skillSig += `${id}:${lv}|`;
    if (c.skillSig !== skillSig) {
      c.skillSig = skillSig;
      const entries = Array.from(d.secondarySkills.entries());
      let html = '';
      for (let i = 0; i < MAX_SECONDARY_SLOTS; i++) {
        if (i < entries.length) {
          const [id, lv] = entries[i];
          const cfg = SECONDARY_SKILLS[id];
          html += `<div class="skill-slot filled" style="--accent:${cfg.color}" title="${cfg.name} Lv.${lv}">
            <span class="slot-icon">${cfg.icon}</span>
            <span class="slot-lv">Lv.${lv}</span>
          </div>`;
        } else {
          html += `<div class="skill-slot empty"><span>+</span></div>`;
        }
      }
      this.els.skillSlots.innerHTML = html;
    }

    // Boss HP Bar
    const hasBoss = Boolean(d.boss);
    if (c.hasBoss !== hasBoss) {
      c.hasBoss = hasBoss;
      this.els.bossBarWrap.classList.toggle('hidden', !hasBoss);
    }
    if (hasBoss) {
      const bPct = `${Math.max(0, (d.boss.hp / d.boss.maxHp) * 100).toFixed(1)}%`;
      if (c.bossName !== d.boss.name) { c.bossName = d.boss.name; this.els.bossName.textContent = d.boss.name; }
      if (c.bossPct !== bPct) { c.bossPct = bPct; this.els.bossFill.style.width = bPct; }
    }
  }
}
