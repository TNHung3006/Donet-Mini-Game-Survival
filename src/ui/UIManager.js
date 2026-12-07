import { CHARACTER_LIST } from '../config/characters.js';
import { SECONDARY_SKILLS, MAX_SECONDARY_SLOTS } from '../config/skills.js';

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
    this._previewCanvases = [];
    this._previewRaf = 0;
    this._cache = {};
    this._bossBannerTimer = 0;

    this.els = {
      charOverlay: doc.getElementById('screen-char-select'),
      charGrid: doc.getElementById('char-grid'),
      startBtn: doc.getElementById('btn-start-game'),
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
      endStats: doc.getElementById('end-stats'),
      btnPlayAgain: doc.getElementById('btn-play-again'),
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
        <div class="char-key">${idx + 1}</div>
        <canvas class="char-preview" width="96" height="96"></canvas>
        <div class="char-name">${ch.name} <span>(${ch.subtitle})</span></div>
        <div class="char-role">${ch.role}</div>
        <p class="char-desc">${ch.description}</p>
        <div class="char-stats">
          <span>HP: <b>${ch.maxHp}</b></span>
          <span>Tốc: <b>${ch.speed}</b></span>
          <span>Giáp: <b>${Math.round(ch.armor * 100)}%</b></span>
        </div>
        <div class="char-skill-box">
          <div class="char-skill-label">Chiêu Space (${ch.activeSkill.cooldown}s):</div>
          <div class="char-skill-name">${ch.activeSkill.name}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        this.selectedClassId = ch.id;
        this._highlightSelectedCard();
      });
      card.addEventListener('dblclick', () => {
        this.selectedClassId = ch.id;
        this.cb.onStart(this.selectedClassId);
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
    this.els.startBtn.addEventListener('click', () => this.cb.onStart(this.selectedClassId));
    this.els.btnPause.addEventListener('click', () => this.cb.onTogglePause());
    this.els.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.els.btnResume.addEventListener('click', () => this.cb.onTogglePause());
    this.els.btnRestartFromPause.addEventListener('click', () => this.cb.onStart(this.selectedClassId));
    this.els.btnCharSelectFromPause.addEventListener('click', () => this.cb.onReturnToSelect());
    this.els.btnPlayAgain.addEventListener('click', () => this.cb.onStart(this.selectedClassId));
    this.els.btnBackSelect.addEventListener('click', () => this.cb.onReturnToSelect());
  }

  _startPreviewLoop() {
    if (this._previewRaf) return;
    const renderPreviews = (ts) => {
      const sec = ts / 1000;
      for (let i = 0; i < this._previewCanvases.length; i++) {
        const p = this._previewCanvases[i];
        this.baker.drawCharacterPreview(p.ctx, p.id, sec, 96, 96);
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

  showMapReveal(mapCfg) {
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
    this.els.endModal.dataset.outcome = summary.victory ? 'victory' : 'gameover';
    this.els.endTitle.textContent = summary.victory ? 'CHIẾN THẮNG!' : 'THẤT BẠI!';
    this.els.endSubtitle.textContent = summary.victory
      ? 'Bạn đã sống sót và chinh phục màn đêm!'
      : 'Lũ quái vật đã áp đảo bạn. Thử lại với bản đồ ngẫu nhiên mới!';

    this.els.endStats.innerHTML = `
      <div class="stat-row"><span>Nhân vật</span><b>${summary.className}</b></div>
      <div class="stat-row"><span>Bản đồ ngẫu nhiên</span><b>${summary.mapName}</b></div>
      <div class="stat-row"><span>Thời gian sống sót</span><b>${formatTime(summary.timeSurvived)}</b></div>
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
    if (c.mapName !== d.mapName) { c.mapName = d.mapName; this.els.mapLabel.textContent = `Bản đồ: ${d.mapName}`; }

    const timerStr = formatTime(d.remaining);
    if (c.timerStr !== timerStr) { c.timerStr = timerStr; this.els.timerText.textContent = timerStr; }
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
