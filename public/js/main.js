// Aether Blade 3D — UI Controller, Mobile Multi-Touch Controls & Real-Time Online WebSocket Client

import { ELEMENTS, HEROES, HERO_LIST, TOWER_FLOORS } from './heroes-data.js';
import { CombatEngine3D } from './combat-engine-3d.js';

const $ = (id) => document.getElementById(id);

// ---------- Server URL Resolution (Auto-detects Cloudflare HTTPS / LAN / Portable Launcher!) ----------
const urlParams = new URLSearchParams(location.search);
let pendingAutoJoinRoom = (urlParams.get('room') || '').trim().toUpperCase().slice(0, 4);
const paramServer = (urlParams.get('server') || '').trim();
if (paramServer && /^https?:\/\//i.test(paramServer)) {
  localStorage.setItem('ab3d_server_url', paramServer.replace(/\/+$/, ''));
}

function getServerBaseUrl() {
  if ((location.protocol === 'http:' || location.protocol === 'https:') && location.hostname !== 'appassets.local') {
    // Always use current HTTPS/HTTP server origin unless user explicitly overrode via ?server=
    if (paramServer && /^https?:\/\//i.test(paramServer)) return paramServer.replace(/\/+$/, '');
    return location.origin;
  }
  const saved = localStorage.getItem('ab3d_server_url');
  if (saved && /^https?:\/\//i.test(saved)) return saved.replace(/\/+$/, '');
  return 'http://192.168.1.6:5066';
}

function getWsUrl() {
  const base = getServerBaseUrl();
  return base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:') + '/ws/duel';
}

// ---------- State ----------
let selectedHeroId = localStorage.getItem('ab3d_hero') || 'kael';
if (!HEROES[selectedHeroId]) selectedHeroId = 'kael';
let selectedAiDiff = 'normal';
let selectedOnlineBo = 1;
let wsRetryDelay = 1500;
let towerProgress = Math.max(1, Math.min(TOWER_FLOORS.length, parseInt(localStorage.getItem('ab3d_tower_floor') || '1', 10) || 1));
let activeTowerFloor = null;
let playerName = localStorage.getItem('ab3d_name') || `Lữ Khách ${Math.floor(100 + Math.random() * 899)}`;

let ws = null;
let wsConnected = false;
let pingMs = 0;
let lastPingTs = 0;
let inQueue = false;
let currentRoomCode = null;
let onlineOpponent = null;

// ---------- Boot 3D Engine ----------
const engine = new CombatEngine3D($('game-canvas'), {
  onMatchStarted: ({ p1, p2, mode, towerFloor, bo, roundWins, currentRound }) => {
    $('lobby-ui').classList.add('hidden');
    $('result-modal').classList.add('hidden');
    $('online-modal').classList.add('hidden');
    $('combat-hud').classList.remove('hidden');

    $('hud-p1-name').textContent = `${p1.name} · ${p1.hero.name}`;
    $('hud-p2-name').textContent = p2.hero.isBoss ? '👹 BOSS MAHORAGA · THÍCH NGHI' : `${p2.name} · ${p2.hero.name}`;
    if ($('hud-p1-avt')) $('hud-p1-avt').src = getHeroPortraitUrl(p1.heroId);
    if ($('hud-p2-avt')) $('hud-p2-avt').src = getHeroPortraitUrl(p2.heroId);
    if ($('hud-p2-card')) $('hud-p2-card').classList.toggle('hidden', Boolean(p2.hero.isBoss));
    if ($('boss-raid-bar')) $('boss-raid-bar').classList.toggle('hidden', !p2.hero.isBoss);
    $('hud-mode-tag').textContent =
      mode === 'online' ? (bo === 3 ? '🌐 SOLO BO3 ONLINE' : '🌐 SOLO 1V1 ONLINE') :
      mode === 'boss' ? `👹 BOSS MAHORAGA · ${diffLabel(selectedAiDiff)}` :
      mode === 'dojo' ? '🎯 PHÒNG TẬP 3D' :
      mode === 'tower' && towerFloor ? `🗼 TẦNG ${towerFloor.floor}/10` :
      `⚔ SOLO AI · ${diffLabel(selectedAiDiff)}`;
    const boEl = $('hud-bo3-score');
    if (boEl) {
      boEl.classList.toggle('hidden', bo !== 3);
      if (bo === 3 && roundWins) boEl.textContent = `HIỆP ${currentRound || 1} · ${roundWins.p1} - ${roundWins.p2}`;
    }
    $('dojo-tools').classList.toggle('hidden', mode !== 'dojo');
    $('dojo-dps-panel').classList.toggle('hidden', mode !== 'dojo');

    syncSkillButtons(p1.hero);
    updateLockOnButton(true);
    if ($('oh-p1-name')) $('oh-p1-name').textContent = `${p1.name} · ${p1.hero.name}`;
    if ($('oh-p2-name')) $('oh-p2-name').textContent = `${p2.name} · ${p2.hero.name}`;
    if (mode !== 'dojo' && $('countdown-overlay')) {
      $('countdown-overlay').classList.remove('hidden');
      $('countdown-num').className = 'countdown-num';
      $('countdown-num').textContent = mode === 'online' ? '⏳' : '3';
      $('countdown-sub').textContent = mode === 'online' ? '🌐 ĐỒNG BỘ 2 MÁY SOLO ONLINE' : (mode === 'boss' ? '👹 THẦN TƯỚNG MAHORAGA GIÁNG LÂM!' : '⚔ CHUẨN BỊ SOLO!');
      $('countdown-ready').textContent = mode === 'online'
        ? 'Đang chờ cả 2 máy tải xong tướng để đếm ngược cùng lúc...'
        : 'Đang đồng bộ 2 tướng 3D sắc nét...';
    } else if ($('countdown-overlay')) {
      $('countdown-overlay').classList.add('hidden');
    }
  },

  onRoundEnded: ({ won, currentRound, roundWins }) => {
    const boEl = $('hud-bo3-score');
    if (boEl) boEl.textContent = `HIỆP ${currentRound} · ${roundWins.p1} - ${roundWins.p2}`;
    showToast(won ? `🏆 THẮNG HIỆP ${currentRound}! (${roundWins.p1} - ${roundWins.p2}) Chuẩn bị hiệp tiếp!` : `💥 THUA HIỆP ${currentRound}! (${roundWins.p1} - ${roundWins.p2}) Chuẩn bị hiệp tiếp!`, won ? 'cyan' : 'red');
  },

  onRoundStart: ({ currentRound, roundWins }) => {
    const boEl = $('hud-bo3-score');
    if (boEl) boEl.textContent = `HIỆP ${currentRound} · ${roundWins.p1} - ${roundWins.p2}`;
    if ($('countdown-overlay')) {
      $('countdown-overlay').classList.remove('hidden');
      $('countdown-sub').textContent = `🏆 BO3 · HIỆP ${currentRound} (${roundWins.p1} - ${roundWins.p2})`;
      $('countdown-num').className = 'countdown-num';
      $('countdown-num').textContent = '3';
      $('countdown-ready').textContent = 'Hồi đầy HP & Chiêu — Sẵn sàng chiến!';
    }
  },

  onCountdownTick: ({ sec, p1Ready, p2Ready }) => {
    const ov = $('countdown-overlay');
    const num = $('countdown-num');
    const rdy = $('countdown-ready');
    if (!ov || !num) return;
    if (sec > 0) {
      ov.classList.remove('hidden');
      num.className = 'countdown-num';
      void num.offsetWidth;
      num.textContent = String(sec);
      if (rdy) rdy.textContent = (p1Ready && p2Ready) ? '✅ Cả 2 tướng đã sẵn sàng!' : '⏳ Đang tải model 3D siêu tốc...';
    } else {
      num.className = 'countdown-num go';
      void num.offsetWidth;
      num.textContent = '⚔ CHIẾN!';
      if (rdy) rdy.textContent = 'Bắt đầu giao chiến!';
      setTimeout(() => ov.classList.add('hidden'), 650);
    }
  },

  onHudTick: ({ p1, p2, elapsed, fps, drawCalls, lockOn, slowMo, dojoStats, camYaw, arenaRadius, p1Screen, p2Screen }) => {
    updateFighterBar('p1', p1);
    updateFighterBar('p2', p2);
    updateBossRaidHud(p2);
    updateArenaRadar(p1, p2, camYaw || 0, arenaRadius || 38);
    updateOverheadTag('p1', p1, p1Screen);
    updateOverheadTag('p2', p2, p2Screen);

    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(Math.floor(elapsed % 60)).padStart(2, '0');
    $('hud-timer').textContent = `${mins}:${secs}`;
    const fpsEl = $('hud-fps');
    fpsEl.textContent = `${fps} FPS${wsConnected ? ` · ${pingMs}ms` : ''}`;
    if (drawCalls !== undefined) fpsEl.dataset.calls = String(drawCalls);

    // Live Dojo DPS & 4-Beat Combo Rhythm Panel
    if (engine.mode === 'dojo' && dojoStats) {
      $('dps-val').textContent = dojoStats.dps;
      $('dps-total').textContent = dojoStats.totalDmg;
      $('dps-combo').textContent = dojoStats.maxCombo;
      $('dps-last').textContent = dojoStats.lastHit;
      const activeBeat = p1.comboResetTimer > 0 ? ((p1.comboStep + 3) % 4) + 1 : 0;
      document.querySelectorAll('.rbeat').forEach((el) => {
        el.classList.toggle('active', Number(el.dataset.beat) === activeBeat);
      });
    }

    // Skill cooldowns & Burst glow
    for (let i = 0; i < 4; i++) {
      const btn = $(`btn-skill-${i}`);
      const cdEl = $(`cd-skill-${i}`);
      if (!btn || !cdEl) continue;
      const cd = p1.cds[i];
      if (cd > 0.05) {
        cdEl.textContent = cd.toFixed(1);
        cdEl.classList.remove('hidden');
        btn.classList.add('on-cd');
      } else {
        cdEl.classList.add('hidden');
        btn.classList.remove('on-cd');
      }
      if (i === 3) {
        const ready = p1.energy >= p1.maxEnergy && cd <= 0.05;
        btn.classList.toggle('burst-ready', ready);
        $('burst-fill').style.height = `${Math.round((p1.energy / p1.maxEnergy) * 100)}%`;
      }
    }

    // Dodge charges + Stamina indicator
    $('dodge-charges').textContent = `${p1.dodgeCharges}/${p1.maxDodge}`;
    $('btn-dodge').classList.toggle('on-cd', p1.dodgeCharges <= 0 || p1.stamina < 24);

    // Esports Combo Scaling Counter
    const comboBox = $('combo-counter');
    if (p1.comboCount >= 2 && p1.comboDecayTimer > 0) {
      const pct = Math.round(Math.max(0.60, 1.0 - (p1.comboCount - 1) * 0.08) * 100);
      $('combo-hits').textContent = `${p1.comboCount} HITS`;
      $('combo-scale').textContent = `Combo Scaling: ${pct}%`;
      comboBox.classList.remove('hidden');
    } else {
      comboBox.classList.add('hidden');
    }

    // Transform Attack button into BỔ KHÔNG / TRỌNG KÍCH / PHẢN KÍCH / ENHANCED BASIC / TOJI 6s JUMP-BLINK SPEAR!
    const isAirPlunge = !p1.grounded && p1.y > 1.1;
    const tojiOverdrive = p1.heroId === 'toji' && (p1.tojiUltTimer || 0) > 0.05;
    const tojiAirReady = tojiOverdrive && !p1.grounded && p1.y > 0.25;
    const tojiNextStage = tojiOverdrive ? ((p1.tojiUltStage || 0) % 4) + 1 : 0;
    const megumiUltReady = p1.heroId === 'megumi' && p1.energy >= p1.maxEnergy && p1.cds[3] <= 0.05;
    const megumiLowHp = megumiUltReady && p1.hp <= p1.maxHp * 0.50;
    const eb = tojiOverdrive
      ? { kind: 'toji_overdrive', label: tojiAirReady ? `⚡ BẤM ĐÁNH NGAY! KHÔNG TRẢM ${tojiNextStage}/4` : `⚔ THIÊN NGHỊCH MÂU (${tojiNextStage}/4) · NHẢY (SPACE) 0 TL + ĐÁNH DÍ ĐỊCH`, timer: p1.tojiUltTimer, charges: tojiNextStage, maxCharges: 4, stage: tojiNextStage - 1 }
      : (p1.enhancedBasic && p1.enhancedBasic.charges > 0 && p1.enhancedBasic.timer > 0
        ? p1.enhancedBasic
        : (megumiUltReady
          ? { kind: 'megumi_pact', label: megumiLowHp ? '☸ DƯỚI 50% MÁU · BẤM R GỌI NGAY MAHORAGA MIỄN PHÍ!' : '☸ GIỮ R (0.45s) HOẶC BẤM T: HIẾN TẾ 45% MÁU GỌI MAHORAGA!', timer: 0, charges: 1, maxCharges: 1, stage: 0 }
          : null));
    $('btn-attack').classList.toggle('plunge-mode', isAirPlunge && !tojiAirReady);
    $('btn-attack').classList.toggle('charging-mode', Boolean(p1.charging));
    $('btn-attack').classList.toggle('enhanced-mode', Boolean(eb && eb.kind !== 'megumi_pact'));
    $('attack-label').textContent = p1.charging
      ? 'GỒNG...'
      : (tojiAirReady ? `KHÔNG TRẢM ${tojiNextStage}` : (isAirPlunge ? 'BỔ KHÔNG' : (tojiOverdrive ? 'MÂU ĐÁNH' : (eb && eb.kind !== 'megumi_pact' ? ((eb.kind === 'gojo_blitz' || eb.kind === 'toji_spear') ? `THỨC ${eb.stage + 1}` : 'CƯỜNG HÓA') : (p1.counterReady ? 'PHẢN KÍCH' : 'ĐÁNH')))));

    const ebHud = $('enhanced-basic-hud');
    if (ebHud) {
      ebHud.classList.toggle('hidden', !eb);
      if (eb) {
        $('eb-label').textContent = (tojiOverdrive || eb.kind === 'megumi_pact') ? eb.label : `${eb.label} · BẤM ĐÁNH`;
        $('eb-timer').textContent = eb.kind === 'megumi_pact' ? '☸' : `${eb.timer.toFixed(1)}s`;
        const pipKey = eb.kind === 'megumi_pact' ? 'megumi_pact' : (tojiOverdrive ? `toji:${tojiNextStage}` : `${eb.charges}/${eb.maxCharges}`);
        if (pipKey !== lastEbPipKey) {
          lastEbPipKey = pipKey;
          let pips = '';
          if (eb.kind !== 'megumi_pact') {
            for (let pi = 0; pi < eb.maxCharges; pi++) {
              const on = tojiOverdrive ? (pi < tojiNextStage) : (pi < eb.charges);
              pips += `<span class="eb-pip ${on ? 'on' : ''}"></span>`;
            }
          }
          $('eb-pips').innerHTML = pips;
        }
      } else {
        lastEbPipKey = '';
      }
    }

    // Dynamic Susanoo Skill Button Evolution for Renji during 10s Perfect Susanoo!
    if (p1.heroId === 'renji') {
      const susOn = p1.awakeTimer > 0.1;
      for (let i = 0; i < 3; i++) {
        const sk = p1.hero.skills[i];
        const lbl = $(`lbl-skill-${i}`);
        const btn = $(`btn-skill-${i}`);
        if (lbl && sk) lbl.textContent = (susOn && sk.susanooShort) ? sk.susanooShort : sk.short;
        if (btn) btn.classList.toggle('burst-ready', susOn && p1.cds[i] <= 0.05);
      }
    }

    // Active Limitless Infinity (3s Invulnerable) OR Ultimate Empowerment Indicator
    const awakeEl = $('hud-awake-badge');
    if ((p1.infinityTimer || 0) > 0.05) {
      awakeEl.classList.remove('hidden');
      awakeEl.textContent = `♾ VÔ HẠ HẠN (BẤT TỬ) ${p1.infinityTimer.toFixed(1)}s`;
    } else if (p1.awakeTimer > 0.1) {
      awakeEl.classList.remove('hidden');
      const empMap = {
        kael: '🔥 SÓNG LỬA CƯỜNG HÓA', raijin: '⚡ VÔ TƯỞNG LÔI TỐC',
        selene: '❄ KẾT GIỚI BĂNG', sylph: '🐉 LONG PHONG CƯỜNG HÓA',
        kuro: '⚔ HƯ KHÔNG KIẾM Ý', aurelia: '✨ VẠN KIẾM QUY TÔNG',
        atlas: '☄ NHAM ĐẾ CƯỜNG HÓA', nyx: '🌙 HUYẾT NGUYỆT CƯỜNG HÓA',
        solaris: '⚡ NGUYÊN KHÍ CƯỜNG HÓA', renji: '🟣 SUSANOO TOÀN CHÂN THỂ',
        chronos: '🌌 THỜI KHÔNG CƯỜNG HÓA', gojo: '♾ VÔ HẠ HẠN · LỤC NHÃN',
        toji: '⚔ THIÊN NGHỊCH MÂU · NHẢY + ĐÁNH', sukuna: '⛩ PHỤC MA NGỰ TRÙ TỬ', megumi: '🌑 KHẢM HỢP ÁM Ế ĐÌNH'
      };
      awakeEl.textContent = `✦ ${empMap[p1.heroId] || 'CƯỜNG HÓA'} ${p1.awakeTimer.toFixed(1)}s`;
    } else {
      awakeEl.classList.add('hidden');
    }

    // Slow-motion cyan vignette
    $('slowmo-fx').classList.toggle('active', slowMo);
    updateLockOnButton(lockOn);
  },

  onFloatingText: ({ x, y, text, color, big }) => {
    const el = document.createElement('div');
    el.className = 'float-dmg' + (big ? ' big' : '');
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.textContent = text;
    $('fx-layer').appendChild(el);
    setTimeout(() => el.remove(), 880);
  },

  onPerfectDodge: () => {
    showToast('⚡ NÉ HOÀN HẢO! Làm chậm thời gian + Nạp Nộ + Phản Kích!', 'cyan');
  },

  onSlashFlash: (hexColor) => {
    const el = $('slash-cut-fx');
    if (!el) return;
    el.style.setProperty('--slash-col', hexColor || '#ffe45c');
    el.classList.remove('active');
    void el.offsetWidth;
    el.classList.add('active');
    setTimeout(() => el.classList.remove('active'), 360);
  },

  onBurstBanner: (hero, skill, side = 'left') => {
    const cutin = $('burst-cutin');
    const el = ELEMENTS[hero.element] || ELEMENTS.pyro;
    if (cutin) {
      cutin.style.setProperty('--cutin-col', el.hex);
      cutin.style.setProperty('--cutin-light', el.lightHex);
      cutin.classList.toggle('right', side === 'right');
      $('cutin-img').src = getHeroPortraitUrl(hero.id);
      $('cutin-hero-sub').textContent = `${hero.name.toUpperCase()} · ${(hero.avatarTitle || hero.title).toUpperCase()}`;
      $('cutin-skill-title').textContent = skill.name.toUpperCase();
      cutin.classList.remove('hidden', 'show');
      void cutin.offsetWidth;
      cutin.classList.add('show');
      if (window.__cutinTimer) clearTimeout(window.__cutinTimer);
      if (window.__cutinHideTimer) clearTimeout(window.__cutinHideTimer);
      window.__cutinTimer = setTimeout(() => {
        cutin.classList.remove('show');
        window.__cutinHideTimer = setTimeout(() => cutin.classList.add('hidden'), 260);
      }, 1350);
    }
  },

  onMahoragaWheelTurn: ({ active, side = 'right', step = 0, title = '', sub = '', pressureLevel = 0 } = {}) => {
    const hud = $('mahoraga-wheel-hud');
    if (!hud) return;
    if (!active) {
      hud.classList.add('hidden');
      hud.classList.remove('keng-flash', 'pressure-2', 'pressure-3', 'left');
      return;
    }
    hud.classList.remove('hidden');
    hud.classList.toggle('left', side === 'left');
    hud.classList.toggle('pressure-2', pressureLevel === 2);
    hud.classList.toggle('pressure-3', pressureLevel >= 3);
    const deg = (step || 0) * 45;
    const svg = $('maho-wheel-svg');
    if (svg) svg.style.setProperty('--wheel-deg', `${deg}deg`);
    if ($('maho-wheel-title') && title) $('maho-wheel-title').textContent = `☸ ${title}`;
    if ($('maho-wheel-sub') && sub) $('maho-wheel-sub').textContent = sub;
    if ($('maho-wheel-step')) $('maho-wheel-step').textContent = `${deg}°`;
    for (let pi = 1; pi <= 3; pi++) {
      const pip = $(`maho-pip-${pi}`);
      if (pip) pip.classList.toggle('on', pi <= pressureLevel);
    }
    if (step > 0) {
      hud.classList.remove('keng-flash');
      void hud.offsetWidth;
      hud.classList.add('keng-flash');
      if (window.__mahoWheelFlashTimer) clearTimeout(window.__mahoWheelFlashTimer);
      window.__mahoWheelFlashTimer = setTimeout(() => hud.classList.remove('keng-flash'), 540);
    }
  },

  onMatchEnded: ({ won, elapsed, mode }) => {
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(Math.floor(elapsed % 60)).padStart(2, '0');
    $('result-title').textContent = won ? (mode === 'tower' && activeTowerFloor ? `VƯỢT TẦNG ${activeTowerFloor.floor}!` : 'CHIẾN THẮNG!') : 'THẤT BẠI!';
    $('result-title').className = won ? 'win' : 'lose';

    if (mode === 'tower' && activeTowerFloor) {
      if (won && activeTowerFloor.floor >= towerProgress && towerProgress < TOWER_FLOORS.length) {
        towerProgress = activeTowerFloor.floor + 1;
        localStorage.setItem('ab3d_tower_floor', String(towerProgress));
        updateTowerButton();
      }
      const hasNext = won && activeTowerFloor.floor < TOWER_FLOORS.length;
      $('result-sub').textContent = won
        ? (hasNext ? `${activeTowerFloor.title} — Đã mở khóa Tầng ${activeTowerFloor.floor + 1}! (${mins}:${secs})` : `🏆 CHINH PHỤC TOÀN BỘ 10 TẦNG THÁP! (${mins}:${secs})`)
        : `Thất bại tại ${activeTowerFloor.title} (${mins}:${secs})`;
      $('btn-rematch').textContent = hasNext ? `🗼 Lên Tầng ${activeTowerFloor.floor + 1}` : '⚔ Khiêu Chiến Lại';
    } else {
      $('result-sub').textContent =
        mode === 'online'
          ? `Trận Solo 1v1 Online kết thúc sau ${mins}:${secs}`
          : `Trận Solo AI (${diffLabel(selectedAiDiff)}) kết thúc sau ${mins}:${secs}`;
      $('btn-rematch').textContent = mode === 'online' ? '⚔ Tái Đấu Online' : '⚔ Đấu Lại Ngay';
    }
    $('result-modal').classList.remove('hidden');
  }
});

engine.netSend = (obj) => sendWs(obj);

function diffLabel(d) {
  return { easy: 'Dễ', normal: 'Thường', hard: 'Khó', insane: 'Siêu Khó' }[d] || 'Thường';
}

function updateFighterBar(prefix, f) {
  const hpPct = Math.max(0, Math.min(100, (f.hp / f.maxHp) * 100));
  const shPct = Math.max(0, Math.min(100, (f.shield / f.maxHp) * 100));
  const stPct = Math.max(0, Math.min(100, ((f.stamina !== undefined ? f.stamina : 100) / (f.maxStamina || 100)) * 100));
  const enPct = Math.max(0, Math.min(100, (f.energy / f.maxEnergy) * 100));
  $(`hud-${prefix}-hp`).style.width = `${hpPct}%`;
  $(`hud-${prefix}-shield`).style.width = `${shPct}%`;
  const shTxt = f.shield >= 5 ? ` (+${Math.round(f.shield)} Khiên)` : '';
  $(`hud-${prefix}-hp-txt`).textContent = `${Math.ceil(f.hp)} / ${f.maxHp}${shTxt}`;
  const stamEl = $(`hud-${prefix}-stam`);
  if (stamEl) stamEl.style.width = `${stPct}%`;
  $(`hud-${prefix}-en`).style.width = `${enPct}%`;
  const immEl = $(`hud-${prefix}-immune`);
  if (immEl) {
    const imm = (f.stunImmunity || 0) > 0.05;
    immEl.classList.toggle('hidden', !imm);
    if (imm) immEl.textContent = `🛡 MIỄN CHOÁNG ${f.stunImmunity.toFixed(1)}s`;
  }
}

let lastEbPipKey = '';
function updateOverheadTag(prefix, f, scr) {
  const el = $(`overhead-${prefix}`);
  if (!el) return;
  if (!scr || !f || f.hp <= 0 || engine.mode === 'lobby') {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  // GPU-composited translate3d (ZERO CSS layout/reflow every frame!)
  el.style.transform = `translate3d(${scr.x}px, ${scr.y}px, 0) translate(-50%, -100%)`;
  $(`oh-${prefix}-hp`).style.width = `${Math.max(0, Math.min(100, (f.hp / f.maxHp) * 100))}%`;
  $(`oh-${prefix}-sh`).style.width = `${Math.max(0, Math.min(100, (f.shield / f.maxHp) * 100))}%`;
}

const PORTRAIT_IDS = new Set(['atlas', 'aurelia', 'chronos', 'gojo', 'kael', 'kuro', 'mahoraga', 'megumi', 'nyx', 'raijin', 'renji', 'selene', 'solaris', 'sukuna', 'sylph', 'toji']);
const FALLBACK_PORTRAIT_CACHE = {};

function getHeroPortraitUrl(heroId) {
  if (PORTRAIT_IDS.has(heroId)) return `assets/portraits/${heroId}.jpg?v=2`;
  if (FALLBACK_PORTRAIT_CACHE[heroId]) return FALLBACK_PORTRAIT_CACHE[heroId];
  const h = HEROES[heroId] || HEROES.kael;
  const el = ELEMENTS[h.element] || ELEMENTS.pyro;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><radialGradient id="g" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="${el.lightHex}"/><stop offset="55%" stop-color="${el.hex}"/><stop offset="100%" stop-color="#0b1020"/></radialGradient></defs><rect width="320" height="180" fill="url(#g)"/><circle cx="160" cy="82" r="52" fill="rgba(10,14,28,0.45)" stroke="${el.lightHex}" stroke-width="3"/><text x="160" y="98" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="44" fill="#ffffff">${h.name.slice(0,2).toUpperCase()}</text></svg>`;
  return (FALLBACK_PORTRAIT_CACHE[heroId] = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
}

function getSkillSvgIcon(sk, slotIdx) {
  const t = String(sk.type || '');
  if (slotIdx === 3 || t.startsWith('burst_')) {
    if (t.includes('shrine')) return `<svg viewBox="0 0 24 24"><path d="M3 8h18M5 8l-1 3h16l-1-3M7 11v9M17 11v9M12 11v9M4 5l8-3 8 3"/></svg>`;
    if (t.includes('purple') || t.includes('supernova') || t.includes('spirit')) return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M2 12h3M19 12h3M12 2v3M12 19v3"/></svg>`;
    return `<svg viewBox="0 0 24 24"><path d="M12 2l2.6 6.8L22 10l-5.6 4.4L18 22l-6-3.8L6 22l1.6-7.6L2 10l7.4-1.2z"/></svg>`;
  }
  if (t.includes('fuga') || t.includes('arrow') || t.includes('beam')) return `<svg viewBox="0 0 24 24"><path d="M5 19L19 5M12 5h7v7M4 14l6 6"/></svg>`;
  if (t.includes('infinity') || t.includes('aegis') || t.includes('stealth') || t.includes('rewind')) return `<svg viewBox="0 0 24 24"><path d="M12 3l8 4v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V7l8-4z"/></svg>`;
  if (t.includes('chain') || t.includes('vortex') || t.includes('singularity')) return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8 12a4 4 0 0 1 8 0M12 4v3M12 17v3"/></svg>`;
  if (t.includes('blitz') || t.includes('blink') || t.includes('rush') || t.includes('dash') || t.includes('cleave')) return `<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-2 8 11-12h-7z"/></svg>`;
  return `<svg viewBox="0 0 24 24"><path d="M4 20c4-9 10-14 17-16-2 7-7 13-16 17z"/><path d="M14 4l6 6"/></svg>`;
}

let lastBossAdaptKey = '';
function updateBossRaidHud(p2) {
  const bar = $('boss-raid-bar');
  if (!bar || !p2 || !p2.hero.isBoss) return;
  const pct = Math.max(0, Math.min(100, (p2.hp / p2.maxHp) * 100));
  $('boss-raid-hp').style.width = `${pct}%`;
  $('boss-raid-hp-txt').textContent = `${Math.ceil(p2.hp)} / ${p2.maxHp}`;
  const ph = $('boss-raid-phase');
  if (ph) {
    ph.textContent = p2.bossPhase2 ? '⚡ GIAI ĐOẠN 2 CUỒNG NỘ' : 'GIAI ĐOẠN 1';
    ph.classList.toggle('p2', Boolean(p2.bossPhase2));
  }
  const res = p2.adaptResist || {};
  const entries = Object.entries(res).filter(([, v]) => v > 0.01);
  const key = entries.map(([k, v]) => `${k}:${v}`).join('|');
  if (key !== lastBossAdaptKey) {
    lastBossAdaptKey = key;
    const row = $('boss-adapt-row');
    if (row) {
      if (entries.length === 0) {
        row.innerHTML = `<span class="adapt-chip neutral">☸ Pháp Luân 8 Cạnh: Chưa thích nghi</span>`;
      } else {
        const names = { basic: 'Đánh Thường', skill: 'Kỹ Năng', skill0: 'Chiêu U', skill1: 'Chiêu I', skill2: 'Chiêu O', burst: 'Chiêu Nộ' };
        row.innerHTML = entries.map(([k, v]) => `<span class="adapt-chip">☸ Thích Nghi ${names[k] || k} (-${Math.round(v * 100)}%)</span>`).join('');
      }
    }
  }
}

function updateArenaRadar(p1, p2, camYaw, radius) {
  const cvs = $('radar-canvas');
  if (!cvs || !p1) return;
  const ctx = cvs.getContext('2d');
  const W = cvs.width, H = cvs.height, cx = W / 2, cy = H / 2, R = 41;
  ctx.clearRect(0, 0, W, H);
  // Concentric arena grid rings
  ctx.strokeStyle = 'rgba(130, 210, 255, 0.20)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.52, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();

  const scale = R / Math.max(10, radius);
  const toMap = (x, z) => [cx + x * scale, cy + z * scale];

  if (p2 && p2.hp > 0) {
    const [ex, ey] = toMap(p2.x, p2.z);
    ctx.fillStyle = p2.hero.isBoss ? '#ffd44d' : '#ff4b6b';
    ctx.beginPath(); ctx.arc(ex, ey, p2.hero.isBoss ? 5.6 : 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    const distM = Math.round(Math.hypot(p2.x - p1.x, p2.z - p1.z));
    if ($('radar-dist')) $('radar-dist').textContent = `${distM}m`;
  }
  const [px, py] = toMap(p1.x, p1.z);
  // Player directional vision cone
  const lookAng = Math.atan2(Math.sin(p1.yaw), Math.cos(p1.yaw));
  ctx.fillStyle = 'rgba(77, 236, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, 14, Math.PI * 0.5 - lookAng - 0.55, Math.PI * 0.5 - lookAng + 0.55);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#56f5ff';
  ctx.beginPath(); ctx.arc(px, py, 4.0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
  void camYaw;
}

function syncSkillButtons(hero) {
  const el = ELEMENTS[hero.element];
  for (let i = 0; i < 4; i++) {
    const sk = hero.skills[i];
    const btn = $(`btn-skill-${i}`);
    if (!btn || !sk) continue;
    btn.style.setProperty('--el-color', el.hex);
    btn.style.setProperty('--el-light', el.lightHex);
    $(`lbl-skill-${i}`).textContent = sk.short;
    const ico = $(`ico-skill-${i}`);
    if (ico) ico.innerHTML = getSkillSvgIcon(sk, i);
  }
}

function updateLockOnButton(locked) {
  const b = $('btn-lock');
  if (!b) return;
  b.classList.toggle('active', locked);
  b.textContent = locked ? '🎯 Đã Khóa' : '🎯 Tự Do';
}

function showToast(text, tone = 'gold') {
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = text;
  $('toast-wrap').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2200);
  setTimeout(() => el.remove(), 2600);
}

// ---------- Lobby Hero Roster Rendering ----------
function renderLobbyHeroCards() {
  const listEl = $('hero-roster');
  listEl.innerHTML = '';
  for (const id of HERO_LIST) {
    const h = HEROES[id];
    const el = ELEMENTS[h.element];
    const card = document.createElement('button');
    card.className = 'hero-card' + (id === selectedHeroId ? ' selected' : '');
    card.style.setProperty('--el-color', el.hex);
    card.innerHTML = `
      <img class="hero-card-avt" src="${getHeroPortraitUrl(id)}" alt="${h.name}" loading="lazy" />
      <div class="hero-card-meta">
        <span class="hero-el-badge" style="background:${el.hex}">${el.label}</span>
        <div class="hero-card-name">${h.name}</div>
        <div class="hero-card-role">${h.weaponName}</div>
      </div>
    `;
    card.addEventListener('click', () => selectHero(id));
    listEl.appendChild(card);
  }
  updateLobbyHeroInfo();
}

function selectHero(id) {
  selectedHeroId = id;
  localStorage.setItem('ab3d_hero', id);
  engine.setLobbyHero(id);
  renderLobbyHeroCards();
  sendWs({ type: 'profile', name: playerName, heroId: selectedHeroId });
}

function updateLobbyHeroInfo() {
  const h = HEROES[selectedHeroId];
  const el = ELEMENTS[h.element];
  $('info-hero-el').textContent = `NGUYÊN TỐ ${el.label}`;
  $('info-hero-el').style.background = el.hex;
  $('info-hero-name').textContent = h.name;
  $('info-hero-title').textContent = `${h.title} · ${h.weaponName}`;
  $('info-hero-desc').textContent = h.description;
  $('info-hero-stats').innerHTML = `
    <span>❤ HP ${h.stats.maxHp}</span>
    <span>⚔ ATK ${h.stats.atk}</span>
    <span>🩸 Hút Máu ${Math.round((h.stats.lifesteal || 0.08) * 100)}%</span>
    <span>👟 SPD ${h.stats.moveSpeed}</span>
  `;
  const passEl = $('info-hero-passive');
  if (passEl) {
    if (h.passive) {
      passEl.classList.remove('hidden');
      passEl.innerHTML = `<div class="hero-passive-title"><span>${h.passive.icon || '✦'} ${h.passive.name}</span><span class="hero-passive-tag">NỘI TẠI</span></div><div>${h.passive.desc}</div>`;
    } else {
      passEl.classList.add('hidden');
    }
  }
  $('info-hero-skills').innerHTML = h.skills.map(s => `
    <div class="skill-preview-row">
      <span class="sp-key" style="border-color:${el.hex};color:${el.lightHex}">${s.key}</span>
      <div><b>${s.name}</b> — <span>${s.desc}</span></div>
    </div>
  `).join('');
}

// ---------- Online WebSocket Client ----------
function connectWebSocket() {
  if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
  const url = getWsUrl();
  try {
    ws = new WebSocket(url);
  } catch (_) {
    setNetStatus(false, 'Chưa kết nối');
    return;
  }

  ws.onopen = () => {
    wsConnected = true;
    wsRetryDelay = 1500;
    setNetStatus(true, 'Online');
    sendWs({ type: 'profile', name: playerName, heroId: selectedHeroId });
    lastPingTs = performance.now();
    sendWs({ type: 'ping', t: Date.now() });
    if (pendingAutoJoinRoom) {
      const code = pendingAutoJoinRoom;
      pendingAutoJoinRoom = '';
      showToast(`🔗 Đang tự động vào phòng Solo ${code}...`, 'cyan');
      sendWs({ type: 'room_join', roomCode: code, name: playerName, heroId: selectedHeroId });
    }
  };

  ws.onmessage = (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch (_) { return; }
    switch (msg.type) {
      case 'welcome':
      case 'server_stats':
        $('net-online-count').textContent = `${msg.online || 1} Online`;
        break;
      case 'pong': {
        pingMs = Math.max(1, Math.round(performance.now() - lastPingTs));
        const pingEl = $('net-ping');
        if (pingEl) {
          pingEl.textContent = `${pingMs}ms`;
          pingEl.className = 'net-ping ' + (pingMs < 75 ? 'good' : (pingMs < 150 ? 'mid' : 'bad'));
        }
        break;
      }
      case 'queue_status':
        inQueue = Boolean(msg.queued);
        $('online-status-msg').textContent = inQueue
          ? `Đang tìm đối thủ 1v1... (${msg.queuing} người trong hàng chờ)`
          : 'Đã hủy tìm trận.';
        $('btn-quick-match').textContent = inQueue ? '✖ Hủy Tìm Trận' : '🌐 Ghép Trận Nhanh 1v1';
        break;
      case 'room_created':
        currentRoomCode = msg.roomCode;
        $('online-status-msg').textContent = `Đã tạo phòng ${msg.roomCode} (${msg.bo === 3 ? 'BO3 · Đấu 3 Thắng 2' : 'BO1'})! Chép Link Mời gửi Zalo — bạn bè bấm là vào trận ngay!`;
        $('room-code-display').textContent = msg.roomCode;
        $('room-code-display').classList.remove('hidden');
        if ($('btn-copy-invite')) $('btn-copy-invite').classList.remove('hidden');
        break;
      case 'room_error':
        $('online-status-msg').textContent = msg.message || 'Lỗi phòng.';
        showToast(msg.message || 'Lỗi vào phòng', 'red');
        break;
      case 'match_start':
        inQueue = false;
        currentRoomCode = msg.roomCode;
        onlineOpponent = msg.opponent;
        if (msg.mapId) {
          document.querySelectorAll('.map-pill').forEach(b => b.classList.toggle('active', b.dataset.map === msg.mapId));
        }
        showToast(`⚔ Đã ghép trận ${msg.bo === 3 ? 'BO3 ' : '1v1 '}với ${msg.opponent.name}!`, 'cyan');
        engine.startMatch({
          mode: 'online',
          selfHeroId: msg.self.heroId,
          oppHeroId: msg.opponent.heroId,
          selfName: msg.self.name,
          oppName: msg.opponent.name,
          localSide: msg.side,
          bo: msg.bo || 1,
          mapId: msg.mapId
        });
        break;
      case 'countdown_go':
        if ($('countdown-sub')) $('countdown-sub').textContent = msg.round > 1 ? `🏆 BO3 · HIỆP ${msg.round}` : '⚔ CẢ 2 MÁY ĐÃ ĐỒNG BỘ!';
        engine.startSyncedCountdown(msg.durationMs || 3500);
        break;
      case 'round_next': {
        const isP1 = engine.localSide === 'p1';
        const wins = { p1: isP1 ? msg.p1Wins : msg.p2Wins, p2: isP1 ? msg.p2Wins : msg.p1Wins };
        engine.startNextRound(msg.round, wins);
        break;
      }
      case 'rematch_request':
        showToast(`⚔ ${msg.fromName} muốn tái đấu! Bấm "Tái Đấu Online" để bắt đầu.`, 'cyan');
        break;
      case 'rematch_start':
        if (onlineOpponent) {
          engine.startMatch({
            mode: 'online',
            selfHeroId: selectedHeroId,
            oppHeroId: onlineOpponent.heroId,
            selfName: playerName,
            oppName: onlineOpponent.name,
            localSide: engine.localSide,
            bo: msg.bo || engine.bo || 1,
            mapId: msg.mapId || engine.mapId
          });
        }
        break;
      case 'opponent_left':
        showToast(msg.reason || 'Đối thủ đã rời trận.', 'red');
        if (engine.mode === 'online') returnToLobby();
        break;
      default:
        engine.handleNetworkMessage(msg);
        break;
    }
  };

  ws.onclose = () => {
    wsConnected = false;
    inQueue = false;
    setNetStatus(false, 'Đang nối lại...');
    const wait = wsRetryDelay;
    wsRetryDelay = Math.min(8000, Math.round(wsRetryDelay * 1.5));
    setTimeout(connectWebSocket, wait);
  };
  ws.onerror = () => {
    wsConnected = false;
    setNetStatus(false, 'Offline');
  };
}

function sendWs(obj) {
  if (ws && ws.readyState === 1) {
    try { ws.send(JSON.stringify(obj)); } catch (_) {}
  }
}

function setNetStatus(ok, label) {
  const dot = $('net-dot');
  dot.classList.toggle('ok', ok);
  $('net-label').textContent = label;
}

// Crisp 2.5s WebSocket Ping + 45s Render Anti-Sleep Keepalive while tab is open!
setInterval(() => {
  if (wsConnected) {
    lastPingTs = performance.now();
    sendWs({ type: 'ping', t: Date.now() });
  }
}, 2500);

setInterval(() => {
  if (document.visibilityState === 'visible') {
    fetch(`${getServerBaseUrl()}/api/health`, { cache: 'no-store' }).catch(() => {});
  }
}, 45000);

// ---------- Navigation & Match Triggers ----------
function pickRandomOpponent(excludeId) {
  const others = HERO_LIST.filter(id => id !== excludeId);
  return others[Math.floor(Math.random() * others.length)] || 'raijin';
}

function updateTowerButton() {
  const b = $('btn-play-tower');
  if (b) b.textContent = `🗼 LEO THÁP (Tầng ${towerProgress}/10)`;
}

function startTowerFloor(floorNum) {
  const cfg = TOWER_FLOORS[Math.max(0, Math.min(TOWER_FLOORS.length - 1, floorNum - 1))];
  activeTowerFloor = cfg;
  document.querySelectorAll('.map-pill').forEach(b => b.classList.toggle('active', b.dataset.map === cfg.mapId));
  engine.startMatch({
    mode: 'tower',
    selfHeroId: selectedHeroId,
    oppHeroId: cfg.oppHero,
    selfName: playerName,
    oppName: `Tầng ${cfg.floor} · ${HEROES[cfg.oppHero].name}`,
    towerFloor: cfg
  });
  showToast(`🗼 ${cfg.title}`, 'gold');
}

function startAiDuel() {
  activeTowerFloor = null;
  const oppId = pickRandomOpponent(selectedHeroId);
  engine.startMatch({
    mode: 'ai',
    selfHeroId: selectedHeroId,
    oppHeroId: oppId,
    selfName: playerName,
    oppName: `AI ${HEROES[oppId].name}`,
    aiDifficulty: selectedAiDiff
  });
}

function startDojo() {
  const oppId = pickRandomOpponent(selectedHeroId);
  engine.startMatch({
    mode: 'dojo',
    selfHeroId: selectedHeroId,
    oppHeroId: oppId,
    selfName: playerName,
    oppName: `Hình Nộm ${HEROES[oppId].name}`
  });
}

function returnToLobby() {
  if (engine.mode === 'online') sendWs({ type: 'room_leave' });
  inQueue = false;
  currentRoomCode = null;
  $('combat-hud').classList.add('hidden');
  $('result-modal').classList.add('hidden');
  if ($('mahoraga-wheel-hud')) $('mahoraga-wheel-hud').classList.add('hidden');
  if ($('countdown-overlay')) $('countdown-overlay').classList.add('hidden');
  if ($('overhead-p1')) $('overhead-p1').classList.add('hidden');
  if ($('overhead-p2')) $('overhead-p2').classList.add('hidden');
  $('lobby-ui').classList.remove('hidden');
  engine.setLobbyHero(selectedHeroId);
}

// ---------- Keyboard + Mouse (Genshin PC Controls) ----------
const keysDown = new Set();
function refreshKeyboardMove() {
  let mx = 0, mz = 0;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) mx -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) mx += 1;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) mz -= 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) mz += 1;
  engine.input.moveX = mx;
  engine.input.moveZ = mz;
}

let keyJHoldTimer = null;
let keyRHoldTimer = null;
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  keysDown.add(e.code);
  refreshKeyboardMove();

  if (e.repeat || engine.mode === 'lobby') return;
  if (e.code === 'Space') engine.requestJump();
  else if (e.code === 'KeyL' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') engine.requestDodge();
  else if (e.code === 'KeyJ') {
    // Instant zero-delay aerial trigger during Toji 6s Ultimate or mid-air plunge (no 180ms charge delay!)
    if (engine.p1 && !engine.p1.grounded) {
      engine.requestAttack();
    } else {
      clearTimeout(keyJHoldTimer);
      keyJHoldTimer = setTimeout(() => { keyJHoldTimer = null; engine.beginChargeAttack(); }, 180);
    }
  }
  else if (e.code === 'KeyU' || e.code === 'KeyE') engine.requestSkill(0);
  else if (e.code === 'KeyI' || e.code === 'KeyQ') engine.requestSkill(1);
  else if (e.code === 'KeyO' || e.code === 'KeyF') engine.requestSkill(2);
  else if (e.code === 'KeyT') {
    // Dedicated 1-tap Sacrifice Ritual key for Megumi (45% Current HP -> Immediate Ally Mahoraga!)
    engine.requestSkill(3, { sacrifice: true });
  }
  else if (e.code === 'KeyP' || e.code === 'KeyR') {
    if (engine.p1 && engine.p1.heroId === 'megumi' && engine.p1.hp > engine.p1.maxHp * 0.50 && engine.p1.energy >= engine.p1.maxEnergy && engine.p1.cds[3] <= 0.05) {
      clearTimeout(keyRHoldTimer);
      keyRHoldTimer = setTimeout(() => { keyRHoldTimer = null; engine.requestSkill(3, { sacrifice: true }); }, 440);
    } else {
      engine.requestSkill(3);
    }
  }
  else if (e.code === 'Tab') updateLockOnButton(engine.toggleLockOn());
  else if (e.code === 'KeyC' || e.code === 'KeyV') {
    const preset = engine.cycleCameraPreset();
    const labels = { standard: '🎥 Cam 10.5m', wide: '🎥 Xa 17m', close: '🎥 Cận 4m' };
    $('btn-cam-reset').textContent = labels[preset] || '🎥 Cam';
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
  refreshKeyboardMove();
  if (e.code === 'KeyJ' && engine.mode !== 'lobby') {
    if (keyJHoldTimer) {
      clearTimeout(keyJHoldTimer);
      keyJHoldTimer = null;
      engine.requestAttack();
    } else {
      engine.releaseChargeAttack();
    }
  }
  if ((e.code === 'KeyR' || e.code === 'KeyP') && keyRHoldTimer && engine.mode !== 'lobby') {
    clearTimeout(keyRHoldTimer);
    keyRHoldTimer = null;
    engine.requestSkill(3);
  }
});

// Mouse combat (Tap = Basic Combo | Hold 0.35s = Charged Attack TRỌNG KÍCH!) & camera orbit on canvas
let draggingMouse = false;
let dragMoved = false;
let lastMouseX = 0, lastMouseY = 0;
let mouseHoldTimer = null;

$('game-canvas').addEventListener('mousedown', (e) => {
  if (e.button === 2) {
    e.preventDefault();
    if (engine.mode !== 'lobby') engine.requestDodge();
    return;
  }
  if (e.button === 0) {
    draggingMouse = true;
    dragMoved = false;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (engine.mode !== 'lobby') {
      clearTimeout(mouseHoldTimer);
      mouseHoldTimer = setTimeout(() => {
        mouseHoldTimer = null;
        if (draggingMouse && !dragMoved) engine.beginChargeAttack();
      }, 200);
    }
  }
});

window.addEventListener('mousemove', (e) => {
  if (!draggingMouse) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  if (Math.abs(dx) + Math.abs(dy) > 3) {
    dragMoved = true;
    if (mouseHoldTimer) { clearTimeout(mouseHoldTimer); mouseHoldTimer = null; }
  }
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  engine.orbitCamera(dx, dy);
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0 && draggingMouse) {
    if (mouseHoldTimer) {
      clearTimeout(mouseHoldTimer);
      mouseHoldTimer = null;
      if (!dragMoved && engine.mode !== 'lobby') engine.requestAttack();
    } else if (engine.p1 && engine.p1.charging) {
      engine.releaseChargeAttack();
    } else if (!dragMoved && engine.mode !== 'lobby') {
      engine.requestAttack();
    }
    draggingMouse = false;
  }
});

$('game-canvas').addEventListener('contextmenu', (e) => e.preventDefault());
$('game-canvas').addEventListener('wheel', (e) => {
  engine.zoomCamera(e.deltaY);
}, { passive: true });

// ---------- Mobile Multi-Touch Dynamic Floating Virtual Joystick + Right-Side Camera Orbit ----------
const joyZone = $('joystick-zone');
const joyBase = $('joystick-base');
const joyDir = $('joystick-dir');
const joyKnob = $('joystick-knob');
let joyTouchId = null;
let joyOriginX = 0, joyOriginY = 0;
const JOY_MAX_R = 48;
const JOY_DEADZONE = 5;

function clampJoyOrigin(x, y) {
  const margin = 64;
  return {
    x: Math.max(margin, Math.min(window.innerWidth * 0.46, x)),
    y: Math.max(76, Math.min(window.innerHeight - margin, y))
  };
}

function resetJoystickVisual() {
  joyBase.classList.remove('active');
  if (joyDir) joyDir.classList.remove('moving');
  joyBase.style.left = '';
  joyBase.style.top = '';
  joyKnob.style.transform = 'translate(-50%, -50%)';
}

joyZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (joyTouchId !== null) return;
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  const pos = clampJoyOrigin(t.clientX, t.clientY);
  joyOriginX = pos.x;
  joyOriginY = pos.y;
  joyBase.style.left = `${joyOriginX}px`;
  joyBase.style.top = `${joyOriginY}px`;
  joyBase.classList.add('active');
  joyKnob.style.transform = 'translate(-50%, -50%)';
}, { passive: false });

joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier !== joyTouchId) continue;
    let dx = t.clientX - joyOriginX;
    let dy = t.clientY - joyOriginY;
    let dist = Math.hypot(dx, dy);

    // Smooth Mobile Follow-Drag (like Arena of Valor / Genshin Mobile): base follows if thumb pulls past outer ring!
    if (dist > JOY_MAX_R + 18) {
      const pull = dist - (JOY_MAX_R + 18);
      const angPull = Math.atan2(dy, dx);
      const next = clampJoyOrigin(joyOriginX + Math.cos(angPull) * pull, joyOriginY + Math.sin(angPull) * pull);
      joyOriginX = next.x;
      joyOriginY = next.y;
      joyBase.style.left = `${joyOriginX}px`;
      joyBase.style.top = `${joyOriginY}px`;
      dx = t.clientX - joyOriginX;
      dy = t.clientY - joyOriginY;
      dist = Math.hypot(dx, dy);
    }

    const clamped = Math.min(JOY_MAX_R, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    joyKnob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;

    if (dist <= JOY_DEADZONE) {
      engine.input.moveX = 0;
      engine.input.moveZ = 0;
      if (joyDir) joyDir.classList.remove('moving');
    } else {
      const norm = Math.min(1, (dist - JOY_DEADZONE) / (JOY_MAX_R - JOY_DEADZONE));
      const resp = Math.pow(norm, 0.85);
      engine.input.moveX = Math.cos(ang) * resp;
      engine.input.moveZ = Math.sin(ang) * resp;
      if (joyDir) {
        joyDir.classList.add('moving');
        joyDir.style.transform = `rotate(${(ang * 180 / Math.PI) + 90}deg)`;
      }
    }
  }
}, { passive: false });

function endJoyTouch(e) {
  for (const t of e.changedTouches) {
    if (t.identifier !== joyTouchId) continue;
    joyTouchId = null;
    resetJoystickVisual();
    engine.input.moveX = 0;
    engine.input.moveZ = 0;
  }
}
joyZone.addEventListener('touchend', endJoyTouch, { passive: true });
joyZone.addEventListener('touchcancel', endJoyTouch, { passive: true });

// Right-half touch drag for smooth Genshin camera orbit + 2-Finger Pinch-to-Zoom (2.2m <-> 22m)!
let camTouchId = null;
let camTouchX = 0, camTouchY = 0;
let pinchDist = null;

$('game-canvas').addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    pinchDist = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    camTouchId = null;
    return;
  }
  if (camTouchId !== null) return;
  for (const t of e.changedTouches) {
    if (t.clientX > window.innerWidth * 0.48 || engine.mode === 'lobby' || engine.photoMode) {
      camTouchId = t.identifier;
      camTouchX = t.clientX;
      camTouchY = t.clientY;
      break;
    }
  }
}, { passive: true });

$('game-canvas').addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && pinchDist !== null) {
    const cur = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    engine.zoomCamera((pinchDist - cur) * 6.5);
    pinchDist = cur;
    return;
  }
  for (const t of e.changedTouches) {
    if (t.identifier !== camTouchId) continue;
    engine.orbitCamera((t.clientX - camTouchX) * 1.35, (t.clientY - camTouchY) * 1.15);
    camTouchX = t.clientX;
    camTouchY = t.clientY;
  }
}, { passive: true });

function endCamTouch(e) {
  if (e.touches.length < 2) pinchDist = null;
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) camTouchId = null;
  }
}
$('game-canvas').addEventListener('touchend', endCamTouch, { passive: true });
$('game-canvas').addEventListener('touchcancel', endCamTouch, { passive: true });

// ---------- Wire Action Buttons (Instant touchstart + click for zero-delay mobile combat!) ----------
function bindActionBtn(id, fn) {
  const el = $(id);
  if (!el) return;
  let touched = false;
  el.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    touched = true;
    fn();
  }, { passive: false });
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (touched) { touched = false; return; }
    fn();
  });
}

// Hold-to-Charge support on Mobile/Click Attack Button (#btn-attack)!
(function bindAttackCharge() {
  const btn = $('btn-attack');
  if (!btn) return;
  let holdT = null;
  let didTouch = false;
  const onDown = (e) => {
    e.stopPropagation();
    if (engine.p1 && !engine.p1.grounded) {
      engine.requestAttack();
      return;
    }
    clearTimeout(holdT);
    holdT = setTimeout(() => { holdT = null; engine.beginChargeAttack(); }, 200);
  };
  const onUp = (e) => {
    e.stopPropagation();
    if (holdT) { clearTimeout(holdT); holdT = null; engine.requestAttack(); }
    else if (engine.p1 && engine.p1.charging) engine.releaseChargeAttack();
  };
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); didTouch = true; onDown(e); }, { passive: false });
  btn.addEventListener('touchend', (e) => { e.preventDefault(); onUp(e); }, { passive: false });
  btn.addEventListener('mousedown', (e) => { if (didTouch) { didTouch = false; return; } onDown(e); });
  btn.addEventListener('mouseup', onUp);
})();
bindActionBtn('btn-jump', () => engine.requestJump());
bindActionBtn('btn-dodge', () => engine.requestDodge());
bindActionBtn('btn-skill-0', () => engine.requestSkill(0));
bindActionBtn('btn-skill-1', () => engine.requestSkill(1));
bindActionBtn('btn-skill-2', () => engine.requestSkill(2));
// Hold-R (0.45s) on Mobile/Click for Megumi's 45% Current HP Mahoraga Sacrifice Summon!
(function bindBurstButton() {
  const btn = $('btn-skill-3');
  if (!btn) return;
  let holdT = null;
  let didTouch = false;
  const onDown = (e) => {
    e.stopPropagation();
    if (engine.p1 && engine.p1.heroId === 'megumi' && engine.p1.hp > engine.p1.maxHp * 0.50 && engine.p1.energy >= engine.p1.maxEnergy && engine.p1.cds[3] <= 0.05) {
      clearTimeout(holdT);
      holdT = setTimeout(() => { holdT = null; engine.requestSkill(3, { sacrifice: true }); }, 440);
    } else {
      engine.requestSkill(3);
    }
  };
  const onUp = (e) => {
    e.stopPropagation();
    if (holdT) { clearTimeout(holdT); holdT = null; engine.requestSkill(3); }
  };
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); didTouch = true; onDown(e); }, { passive: false });
  btn.addEventListener('touchend', (e) => { e.preventDefault(); onUp(e); }, { passive: false });
  btn.addEventListener('mousedown', (e) => { if (didTouch) { didTouch = false; return; } onDown(e); });
  btn.addEventListener('mouseup', onUp);
})();
bindActionBtn('btn-lock', () => updateLockOnButton(engine.toggleLockOn()));
bindActionBtn('btn-cam-reset', () => {
  const preset = engine.cycleCameraPreset();
  const labels = { standard: '🎥 Cam 10.5m', wide: '🎥 Xa 17m', close: '🎥 Cận 4m' };
  $('btn-cam-reset').textContent = labels[preset] || '🎥 Cam';
});

// ---------- Lobby & Modal Event Bindings ----------
$('player-name-input').value = playerName;
$('player-name-input').addEventListener('change', (e) => {
  const v = e.target.value.trim();
  if (v) {
    playerName = v.slice(0, 20);
    localStorage.setItem('ab3d_name', playerName);
    sendWs({ type: 'profile', name: playerName, heroId: selectedHeroId });
  }
});

document.querySelectorAll('.diff-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAiDiff = btn.dataset.diff;
    document.querySelectorAll('.diff-pill').forEach(b => b.classList.toggle('active', b === btn));
  });
});

document.querySelectorAll('.map-pill').forEach((btn) => {
  btn.classList.toggle('active', btn.dataset.map === engine.mapId);
  btn.addEventListener('click', () => {
    engine.setMap(btn.dataset.map);
    document.querySelectorAll('.map-pill').forEach(b => b.classList.toggle('active', b === btn));
  });
});

// Lobby Weapon Auto-Sheathe Preview Toggle + FPS Quality Switcher!
$('btn-toggle-sheathe').addEventListener('click', () => {
  const drawn = engine.toggleLobbyWeaponDrawn();
  $('btn-toggle-sheathe').textContent = drawn ? '⚔ Rút' : '⚔ Cất';
});

function syncQualityBtn() {
  const labels = { fast: '⚡ Thấp (Low)', smooth: '✨ Trung Bình (Med)', high: '🌟 Cao (High)' };
  $('btn-quality').textContent = labels[engine.qualityMode] || '✨ Trung Bình (Med)';
}
syncQualityBtn();
$('btn-quality').addEventListener('click', () => {
  const m = engine.cycleQualityMode();
  syncQualityBtn();
  showToast(`Đồ họa: ${m === 'fast' ? 'Thấp (Tắt Bloom/Bóng · FPS tối đa)' : (m === 'high' ? 'Cao (Bloom + Bóng 2K + Color Grading)' : 'Trung Bình (Bloom + Bóng Mềm 60 FPS)')}`, 'cyan');
});

// Custom User .VRM File Loader + 360° Free-Inspect Photo Mode!
$('btn-load-vrm').addEventListener('click', () => $('vrm-file-input').click());
$('vrm-file-input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const blobUrl = URL.createObjectURL(file);
  engine.loadCustomVrm(selectedHeroId, blobUrl);
  showToast(`✨ Đã nạp Model "${file.name}" cho ${HEROES[selectedHeroId].name}!`, 'cyan');
  e.target.value = '';
});

function togglePhotoMode(on) {
  engine.setPhotoMode(on);
  $('lobby-ui').classList.toggle('hidden', on || engine.mode !== 'lobby');
  $('combat-hud').classList.toggle('hidden', on || engine.mode === 'lobby');
  $('btn-exit-photo').classList.toggle('hidden', !on);
}
$('btn-photo-mode').addEventListener('click', () => togglePhotoMode(true));
$('btn-exit-photo').addEventListener('click', () => togglePhotoMode(false));

// Expose clean debug/test hook for live automated WASD movement verification
window.__ab3d = engine;

function startMahoragaBoss() {
  activeTowerFloor = null;
  engine.startMatch({
    mode: 'boss',
    selfHeroId: selectedHeroId,
    oppHeroId: 'mahoraga',
    selfName: playerName,
    oppName: '👹 BOSS MAHORAGA',
    aiDifficulty: selectedAiDiff,
    localSide: 'p1',
    mapId: 'shrine'
  });
  showToast('👹 Ma Hư La Già giáng lâm! Đổi chiêu liên tục trước khi Pháp Luân xoay thích nghi!', 'gold');
}

$('btn-play-ai').addEventListener('click', startAiDuel);
if ($('btn-play-boss')) $('btn-play-boss').addEventListener('click', startMahoragaBoss);
$('btn-play-tower').addEventListener('click', () => startTowerFloor(towerProgress));
$('btn-play-dojo').addEventListener('click', startDojo);
$('btn-dps-reset').addEventListener('click', () => { engine.resetDojoStats(); showToast('Đã đặt lại bảng DPS!', 'cyan'); });

$('btn-open-online').addEventListener('click', () => {
  $('online-modal').classList.remove('hidden');
  $('room-code-display').classList.add('hidden');
  if ($('btn-copy-invite')) $('btn-copy-invite').classList.add('hidden');
  $('online-status-msg').textContent = wsConnected
    ? 'Đã kết nối máy chủ PvP 3D! Chọn Ghép Nhanh hoặc tạo phòng mã 4 ký tự.'
    : 'Đang kết nối tới máy chủ PvP...';
  connectWebSocket();
});

if ($('btn-copy-invite')) {
  $('btn-copy-invite').addEventListener('click', async () => {
    if (!currentRoomCode) return;
    const inviteUrl = `${getServerBaseUrl()}/?room=${encodeURIComponent(currentRoomCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      showToast(`✅ Đã chép Link Mời phòng ${currentRoomCode}! Dán gửi Zalo ngay!`, 'cyan');
    } catch (_) {
      prompt('Sao chép Link Mời Solo này gửi cho bạn bè:', inviteUrl);
    }
  });
}
$('btn-close-online').addEventListener('click', () => {
  if (inQueue) sendWs({ type: 'queue_cancel' });
  $('online-modal').classList.add('hidden');
});

$('btn-quick-match').addEventListener('click', () => {
  if (!wsConnected) { showToast('Chưa kết nối tới máy chủ!', 'red'); return; }
  if (inQueue) sendWs({ type: 'queue_cancel' });
  else sendWs({ type: 'queue_join', name: playerName, heroId: selectedHeroId });
});

document.querySelectorAll('.bo-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedOnlineBo = Number(btn.dataset.bo) === 3 ? 3 : 1;
    document.querySelectorAll('.bo-pill').forEach(b => b.classList.toggle('active', b === btn));
  });
});

$('btn-create-room').addEventListener('click', () => {
  if (!wsConnected) { showToast('Chưa kết nối tới máy chủ!', 'red'); return; }
  sendWs({ type: 'room_create', name: playerName, heroId: selectedHeroId, bo: selectedOnlineBo, mapId: engine.mapId });
});

$('btn-join-room').addEventListener('click', () => {
  if (!wsConnected) { showToast('Chưa kết nối tới máy chủ!', 'red'); return; }
  const code = $('room-code-input').value.trim().toUpperCase();
  if (!code) { showToast('Nhập mã phòng 4 ký tự!', 'red'); return; }
  sendWs({ type: 'room_join', roomCode: code, name: playerName, heroId: selectedHeroId });
});

// Server switcher (useful for Android APK remote connections)
$('btn-server-cfg').addEventListener('click', () => {
  const cur = getServerBaseUrl();
  const next = prompt('Nhập địa chỉ máy chủ Online 3D (ví dụ http://192.168.1.8:5066 hoặc link tunnel):', cur);
  if (next && /^https?:\/\//i.test(next.trim())) {
    localStorage.setItem('ab3d_server_url', next.trim().replace(/\/+$/, ''));
    if (ws) { try { ws.close(); } catch (_) {} }
    connectWebSocket();
    showToast('Đã cập nhật địa chỉ Server!', 'cyan');
  }
});

$('btn-exit-match').addEventListener('click', returnToLobby);
$('btn-back-lobby').addEventListener('click', returnToLobby);
$('btn-rematch').addEventListener('click', () => {
  if (engine.mode === 'online') {
    sendWs({ type: 'rematch' });
    showToast('Đã gửi yêu cầu tái đấu tới đối thủ...', 'cyan');
  } else if (engine.mode === 'tower' && activeTowerFloor) {
    const nextFloor = $('result-title').classList.contains('win')
      ? Math.min(TOWER_FLOORS.length, activeTowerFloor.floor + 1)
      : activeTowerFloor.floor;
    startTowerFloor(nextFloor);
  } else if (engine.mode === 'boss') {
    startMahoragaBoss();
  } else if (engine.mode === 'dojo') {
    startDojo();
  } else {
    startAiDuel();
  }
});

// Dojo quick helper buttons
$('btn-dojo-energy').addEventListener('click', () => {
  if (engine.p1) {
    engine.p1.energy = 100;
    engine.p1.cds = [0, 0, 0, 0];
    engine.p1.dodgeCharges = 3;
    showToast('⚡ Đã nạp đầy 100% Nộ & hồi toàn bộ kỹ năng!', 'cyan');
  }
});

$('btn-mute').addEventListener('click', () => {
  engine.sfx.muted = !engine.sfx.muted;
  $('btn-mute').textContent = engine.sfx.muted ? '🔇' : '🔊';
});

// ---------- 1-Click Fullscreen + Landscape Orientation Lock for Mobile Phones ----------
async function requestLandscapeFullscreen() {
  let locked = false;
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' });
    } else if (!document.webkitFullscreenElement && el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  } catch (_) {}

  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
      locked = true;
    }
  } catch (_) {}

  if ($('rotate-overlay') && (locked || window.innerWidth > window.innerHeight)) {
    $('rotate-overlay').classList.add('dismissed');
  }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 180);

  if (locked) {
    showToast('📱 Đã bật Toàn Màn Hình & Khóa Xoay Ngang!', 'cyan');
  } else if (window.innerHeight > window.innerWidth) {
    showToast('💡 Mở bằng Chrome/Safari, tắt Khóa Xoay trên máy rồi xoay ngang điện thoại!', 'gold');
  } else {
    showToast('⛶ Đã bật Toàn Màn Hình!', 'cyan');
  }
}

if ($('btn-landscape')) $('btn-landscape').addEventListener('click', requestLandscapeFullscreen);
if ($('btn-hud-landscape')) $('btn-hud-landscape').addEventListener('click', requestLandscapeFullscreen);
if ($('btn-force-landscape')) $('btn-force-landscape').addEventListener('click', requestLandscapeFullscreen);
if ($('btn-dismiss-rotate')) {
  $('btn-dismiss-rotate').addEventListener('click', () => {
    $('rotate-overlay').classList.add('dismissed');
  });
}
window.addEventListener('orientationchange', () => {
  setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
});

// Boot UI
updateTowerButton();
renderLobbyHeroCards();
engine.setLobbyHero(selectedHeroId);
connectWebSocket();
