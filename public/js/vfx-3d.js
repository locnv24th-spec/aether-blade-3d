// Wuthering Waves-Grade Razor-Sharp Anime 3D VFX & WebAudio Combat SFX Engine v4
// Features: Ink-Rimmed Neon Slash Ribbons, Metallic Parry KENG! Clash, Dark-Ink Afterimage Teleport,
// 3D Coiling Qingloong Jade Wind Dragon, 3D Blazing Fire Phoenix, Phantom Thunder Clones,
// Crystal Shatter Laser Beam, 16 Dimensional Cuts & Arc Lightning!

import * as THREE from 'three';
import { ELEMENTS } from './heroes-data.js';

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function easeOutQuad(t) { t = clamp01(t); return 1 - (1 - t) * (1 - t); }

export class SoundEngine {
  constructor() { this.ctx = null; this.muted = false; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  tone(f1, f2, dur, type = 'triangle', gainVal = 0.14) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.01);
  }

  noise(dur, gainVal = 0.12, filterFreq = 1200) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(now);
  }

  playSlash(comboIdx = 0, weaponType = 'greatsword') {
    if (weaponType === 'gauntlets') {
      this.tone(240 + comboIdx * 35, 78, 0.08, 'triangle', 0.14);
      this.noise(0.06, 0.10, 950 + comboIdx * 180);
      return;
    }
    if (weaponType === 'spiritswords' || weaponType === 'bow') {
      this.tone(920 + comboIdx * 120, 1480, 0.08, 'sine', 0.08);
      this.noise(0.06, 0.06, 3600);
      return;
    }
    if (weaponType === 'odachi' || weaponType === 'dualblades') {
      this.tone(680 + comboIdx * 110, 290, 0.085, 'sawtooth', 0.075);
      this.tone(1820 + comboIdx * 140, 1180, 0.06, 'sine', 0.045);
      this.noise(0.07, 0.09, 3200 + comboIdx * 350);
      return;
    }
    const base = 440 + comboIdx * 75;
    this.tone(base, base * 0.36, 0.095, 'sawtooth', 0.085);
    this.noise(0.085, 0.10, 2300 + comboIdx * 320);
  }
  playDrawWeapon() {
    this.tone(1680, 2420, 0.07, 'sine', 0.045);
    this.noise(0.05, 0.04, 4200);
  }
  playFootstep(mapId = 'mondstadt') {
    const freq = mapId === 'snowpeak' ? 1850 : (mapId === 'mondstadt' ? 680 : 1120);
    this.noise(0.042, 0.032, freq);
  }
  playChargeHum() {
    this.tone(360, 820, 0.32, 'sine', 0.08);
    this.tone(540, 1180, 0.28, 'triangle', 0.05);
  }
  playChargedRelease() {
    this.tone(580, 140, 0.26, 'sawtooth', 0.16);
    this.tone(1420, 2120, 0.22, 'sine', 0.12);
    this.noise(0.24, 0.16, 2200);
  }
  playHit(heavy = false, elementId = 'pyro') {
    this.tone(heavy ? 165 : 290, heavy ? 42 : 72, heavy ? 0.17 : 0.08, 'triangle', heavy ? 0.20 : 0.12);
    this.tone(heavy ? 1320 : 1780, heavy ? 620 : 940, heavy ? 0.08 : 0.045, 'sine', heavy ? 0.09 : 0.045);
    this.noise(heavy ? 0.15 : 0.07, heavy ? 0.16 : 0.09, elementId === 'geo' ? 680 : (heavy ? 1100 : 2100));
  }
  playMeteor() {
    this.tone(140, 32, 0.72, 'sawtooth', 0.24);
    this.tone(88, 28, 0.85, 'triangle', 0.22);
    this.noise(0.65, 0.22, 520);
  }
  playVoidSlash() {
    this.tone(1860, 240, 0.36, 'sawtooth', 0.18);
    this.tone(2640, 980, 0.42, 'sine', 0.16);
    this.noise(0.32, 0.19, 2800);
  }
  playBloodScythe() {
    this.tone(540, 110, 0.45, 'sawtooth', 0.18);
    this.tone(880, 260, 0.38, 'triangle', 0.14);
    this.noise(0.38, 0.17, 1450);
  }
  // Crisp Wuthering Waves Metallic Blade Parry KENG!
  playParry() {
    this.tone(1980, 1420, 0.38, 'sine', 0.22);
    this.tone(2960, 2240, 0.28, 'triangle', 0.16);
    this.tone(320, 95, 0.22, 'sawtooth', 0.15);
    this.noise(0.14, 0.18, 3400);
  }
  playJump() { this.tone(260, 580, 0.14, 'sine', 0.09); }
  playPlunge() { this.tone(155, 36, 0.38, 'sawtooth', 0.22); this.noise(0.35, 0.20, 620); }
  playTeleport(perfect = false) {
    if (perfect) {
      this.tone(940, 1880, 0.26, 'sine', 0.17);
      this.tone(440, 200, 0.40, 'triangle', 0.15);
    } else {
      this.tone(760, 1480, 0.11, 'sine', 0.11);
      this.noise(0.13, 0.10, 2900);
    }
  }
  playSkill() { this.tone(340, 860, 0.22, 'sawtooth', 0.11); this.noise(0.22, 0.12, 1500); }
  playBurst() {
    this.tone(105, 620, 0.48, 'sawtooth', 0.19);
    this.tone(700, 1420, 0.60, 'sine', 0.15);
    this.noise(0.52, 0.19, 980);
  }
}

// ---------- Anime Mobile Luminous Motion-Blur Crescent Slash Texture (Honkai / PGR / WuWa Force!) ----------
function createWuWaSlashTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  // Layer 1: Wide soft feathered Luminous Motion-Blur Halo (creates speed & impact weight!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 246, -Math.PI * 0.52, Math.PI * 0.52);
  ctx.arc(-52, 0, 152, Math.PI * 0.44, -Math.PI * 0.44, true);
  ctx.closePath();
  const blurGrad = ctx.createRadialGradient(20, 0, 110, 0, 0, 248);
  blurGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  blurGrad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
  blurGrad.addColorStop(0.72, 'rgba(255,255,255,0.85)');
  blurGrad.addColorStop(0.92, 'rgba(255,255,255,0.45)');
  blurGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = blurGrad;
  ctx.fill();

  // Layer 2: Motion-blur streaked speed smear bands trailing behind the blade!
  for (let s = 0; s < 5; s++) {
    const r = 166 + s * 14;
    ctx.strokeStyle = `rgba(255,255,255,${0.22 + s * 0.14})`;
    ctx.lineWidth = 7 - s * 0.7;
    ctx.beginPath();
    ctx.arc(-18 + s * 5, 0, r, -Math.PI * (0.34 + s * 0.025), Math.PI * (0.34 + s * 0.025));
    ctx.stroke();
  }

  // Layer 3: Subtle dark anime contrast edge for readability in sunlit sky
  ctx.strokeStyle = 'rgba(12, 14, 28, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-4, 0, 202, -Math.PI * 0.36, Math.PI * 0.36); ctx.stroke();

  // Layer 4: Blinding hot white leading anime blade edge!
  ctx.strokeStyle = 'rgba(255,255,255,1.0)';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(6, 0, 224, -Math.PI * 0.38, Math.PI * 0.38); ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Curved Anime Wind-Gust Stream Texture (for luồng gió xoáy & áp lực khí!)
function createWindStreamTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  for (let i = 0; i < 4; i++) {
    const y = 22 + i * 26;
    const g = ctx.createLinearGradient(0, y, 512, y);
    g.addColorStop(0.0, 'rgba(255,255,255,0)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.70, 'rgba(255,255,255,0.92)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = i % 2 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.bezierCurveTo(160, y - 14, 340, y + 14, 496, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMagicCircleTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.96)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 232, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(0, 0, 204, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 134, 0, Math.PI * 2); ctx.stroke();
  for (let pass = 0; pass < 2; pass++) {
    ctx.save(); ctx.rotate(pass * Math.PI / 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.90)'; ctx.lineWidth = 4;
    ctx.strokeRect(-144, -144, 288, 288);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  for (let i = 0; i < 24; i++) {
    ctx.save(); ctx.rotate((i / 24) * Math.PI * 2); ctx.fillRect(-3, -225, 6, 12); ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shattered Ground Crater & Glowing Elemental Fissure Decal Texture!
function createGroundCraterTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  // Dark impact scorch depression
  const dg = ctx.createRadialGradient(0, 0, 18, 0, 0, 235);
  dg.addColorStop(0, 'rgba(8, 10, 16, 0.88)');
  dg.addColorStop(0.55, 'rgba(18, 20, 28, 0.62)');
  dg.addColorStop(0.85, 'rgba(20, 22, 30, 0.22)');
  dg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = dg;
  ctx.beginPath(); ctx.arc(0, 0, 235, 0, Math.PI * 2); ctx.fill();

  // Jagged branching luminous elemental cracks radiating from center!
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    ctx.save();
    ctx.rotate(a);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 4.5 - (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    let r = 0, off = 0;
    for (let s = 0; s < 5; s++) {
      r += 38 + Math.random() * 14;
      off += (Math.random() - 0.5) * 26;
      ctx.lineTo(r, off);
    }
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ultra-Clean Sleek Paper-Thin Anime Blade Arc (0.14s Basic Attacks — Zero Heavy Smear!)
function createThinAnimeArcTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.translate(128, 128);

  ctx.beginPath();
  ctx.arc(0, 0, 116, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.arc(-14, 0, 96, Math.PI * 0.36, -Math.PI * 0.36, true);
  ctx.closePath();
  const g = ctx.createRadialGradient(8, 0, 82, 0, 0, 118);
  g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.92, 'rgba(255,255,255,1.0)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,1.0)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(3, 0, 111, -Math.PI * 0.34, Math.PI * 0.34);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Radiant 4-Point Anime Starburst Impact Flare Texture!
function createAnimeFlareTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.translate(128, 128);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 120);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
  // Crisp cross star spikes
  for (let a = 0; a < 2; a++) {
    ctx.save(); ctx.rotate(a * Math.PI * 0.5);
    const sg = ctx.createLinearGradient(-124, 0, 124, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.45, 'rgba(255,255,255,0.88)');
    sg.addColorStop(0.5, 'rgba(255,255,255,1.0)');
    sg.addColorStop(0.55, 'rgba(255,255,255,0.88)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-124, -4, 248, 8);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class VfxManager3D {
  constructor(scene) {
    this.scene = scene;
    this.effects = [];
    this.texSlash = createWuWaSlashTexture();
    this.texQuickSlash = createThinAnimeArcTexture();
    this.texFlare = createAnimeFlareTexture();
    this.texWind = createWindStreamTexture();
    this.texCircle = createMagicCircleTexture();
    this.texCrater = createGroundCraterTexture();
    this.geoPlane = new THREE.PlaneGeometry(1, 1);
    this.geoWindCyl = new THREE.CylinderGeometry(1.6, 1.0, 1.35, 24, 1, true, 0, Math.PI * 1.45);
    this.geoRing = new THREE.RingGeometry(0.66, 1.0, 32);
    this.geoRing.rotateX(-Math.PI / 2);
    this.geoPillar = new THREE.CylinderGeometry(0.88, 1.25, 6.4, 16, 1, true);
    this.geoBolt = new THREE.CylinderGeometry(0.14, 0.30, 15.0, 6);
    this.geoOrb = new THREE.OctahedronGeometry(0.45, 0);
    this.geoSpark = new THREE.OctahedronGeometry(0.16, 0);
    this.geoSpear = new THREE.ConeGeometry(0.28, 3.8, 4);

    this.sharedGeos = new Set([this.geoPlane, this.geoWindCyl, this.geoRing, this.geoPillar, this.geoBolt, this.geoOrb, this.geoSpark, this.geoSpear]);
    this.sharedTexes = new Set([this.texSlash, this.texQuickSlash, this.texFlare, this.texWind, this.texCircle, this.texCrater]);
    this.maxEffects = 38;

    // Single Ultra-Fast Pooled Dynamic Impact Point-Light (cuts fragment shader light cost across entire scene!)
    this.flashLights = [0].map(() => {
      const l = new THREE.PointLight(0xffffff, 0, 20, 1.6);
      l.position.set(0, -50, 0);
      scene.add(l);
      return { light: l, age: 1, life: 0.22, peak: 0 };
    });
    this.flashIdx = 0;
  }

  _disposeEffectMesh(root) {
    if (!root) return;
    root.traverse((obj) => {
      if (obj.geometry && !this.sharedGeos.has(obj.geometry)) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && typeof m.dispose === 'function') m.dispose();
        }
      }
    });
  }

  flashLight(pos, colorHex, intensity = 5.5, life = 0.22) {
    const slot = this.flashLights[0];
    slot.light.color.setHex(colorHex);
    slot.light.position.set(pos.x, Math.max(1.2, pos.y + 1.6), pos.z);
    slot.light.intensity = intensity;
    slot.peak = intensity;
    slot.age = 0;
    slot.life = life;
  }

  addEffect(mesh, life, updateFn) {
    // Cap simultaneous VFX cleanly so intense combat spam NEVER drops FPS!
    while (this.effects.length >= this.maxEffects) {
      const oldest = this.effects.shift();
      this.scene.remove(oldest.mesh);
      this._disposeEffectMesh(oldest.mesh);
    }
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, life, updateFn });
  }

  // ---------- BIOME-SPECIFIC FOOTSTEP DUST / GRASS / PETALS / SNOW + SPRINT WIND STREAKS! ----------
  spawnFootstepFx(pos, yaw, mapId = 'mondstadt') {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.08, pos.z);
    const col = mapId === 'snowpeak' ? 0xe8f9ff : (mapId === 'moonlit' ? 0xff9ef0 : (mapId === 'huanglong' ? 0xffc866 : 0xb8e878));
    const dustCol = mapId === 'snowpeak' ? 0xffffff : (mapId === 'moonlit' ? 0xc27aff : (mapId === 'huanglong' ? 0xa38b6b : 0xd9cfa8));
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const isAccent = i < 2;
      const mat = new THREE.MeshBasicMaterial({ color: isAccent ? col : dustCol, transparent: true, opacity: 0.72, depthWrite: false });
      const m = new THREE.Mesh(this.geoSpark, mat);
      const backA = yaw + Math.PI + (Math.random() - 0.5) * 1.1;
      const spd = 1.4 + Math.random() * 1.6;
      m.scale.set(isAccent ? 0.65 : 0.9, isAccent ? 0.45 : 0.7, isAccent ? 0.65 : 0.9);
      m.userData = { vx: Math.sin(backA) * spd, vy: 0.9 + Math.random() * 1.1, vz: Math.cos(backA) * spd, mat };
      grp.add(m); puffs.push(m);
    }
    this.addEffect(grp, 0.34, (p, dt) => {
      for (const s of puffs) {
        s.position.x += s.userData.vx * dt; s.position.y += s.userData.vy * dt; s.position.z += s.userData.vz * dt;
        s.userData.vy -= 3.8 * dt; s.rotation.y += dt * 6;
        s.scale.multiplyScalar(1.015);
        s.userData.mat.opacity = (1 - p) * 0.72;
      }
    });
  }

  spawnSprintWind(pos, yaw, elementId = 'anemo') {
    const el = ELEMENTS[elementId] || ELEMENTS.anemo;
    const mat = new THREE.MeshBasicMaterial({
      map: this.texWind, color: el.glow, transparent: true, opacity: 0.46,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const m = new THREE.Mesh(this.geoPlane, mat);
    const side = (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.35);
    m.position.set(pos.x + Math.cos(yaw) * side, pos.y + 0.55 + Math.random() * 0.75, pos.z - Math.sin(yaw) * side);
    m.rotation.y = yaw + Math.PI / 2;
    m.scale.set(2.2, 0.36, 1);
    const dx = -Math.sin(yaw); const dz = -Math.cos(yaw);
    this.addEffect(m, 0.24, (p, dt) => {
      m.position.x += dx * 4.5 * dt; m.position.z += dz * 4.5 * dt;
      mat.opacity = (1 - p) * 0.46;
    });
  }

  spawnChargeBurstAura(pos, elementId) {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    this.spawnMagicCircle(pos, elementId, 2.2, 0.42);
    this.flashLight(pos, el.glow, 5.2, 0.25);
  }

  spawnMagicCircle(pos, elementId, radius = 3.2, life = 0.72) {
    const el = ELEMENTS[elementId] || ELEMENTS.anemo;
    const mat = new THREE.MeshBasicMaterial({ map: this.texCircle, color: el.glow, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(this.geoPlane, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, pos.y + 0.06, pos.z);
    m.scale.setScalar(radius * 2);
    this.addEffect(m, life, (p, dt) => {
      m.rotation.z += dt * 2.4;
      m.scale.setScalar(radius * 2 * (0.72 + Math.min(1, p * 4.5) * 0.32));
      mat.opacity = (1 - p) * 0.94;
    });
  }

  // 3D Swirling Anime Wind-Gust & Air-Pressure Shockwave (Luồng Gió tạo cảm giác lực cực mạnh!)
  spawnWindGust(pos, yaw, elementId, scale = 1.0, heavy = false) {
    const el = ELEMENTS[elementId] || ELEMENTS.anemo;
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.65, pos.z);
    grp.rotation.y = yaw;

    // Swirling translucent white-elemental wind ribbon cylinder
    const windMat = new THREE.MeshBasicMaterial({
      map: this.texWind,
      color: 0xf4fcff,
      transparent: true,
      opacity: heavy ? 0.88 : 0.68,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const windWrap = new THREE.Mesh(this.geoWindCyl, windMat);
    windWrap.scale.setScalar(scale * (heavy ? 1.65 : 1.20));
    grp.add(windWrap);

    // Secondary elemental air-pressure ground shock ring
    const pressMat = new THREE.MeshBasicMaterial({
      color: el.glow,
      transparent: true,
      opacity: heavy ? 0.78 : 0.54,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pressRing = new THREE.Mesh(this.geoRing, pressMat);
    pressRing.position.y = -0.56;
    grp.add(pressRing);

    this.addEffect(grp, heavy ? 0.62 : 0.40, (p, dt) => {
      windWrap.rotation.y += dt * (heavy ? 11.5 : 14.5);
      const ex = 0.95 + p * (heavy ? 2.25 : 1.45);
      windWrap.scale.set(scale * ex, scale * (1.1 + p * 0.55), scale * ex);
      pressRing.scale.setScalar(0.75 + p * scale * (heavy ? 4.6 : 2.8));
      windMat.opacity = (1 - p) * (heavy ? 0.88 : 0.68);
      pressMat.opacity = (1 - p) * (heavy ? 0.78 : 0.54);
    });
  }

  // ULTRA-CLEAN SLEEK BASIC ATTACK ARC (0.14s vanish, ZERO lingering cloud/smear, ZERO FPS drag!)
  spawnQuickSlash(pos, yaw, elementId, scale = 1.0, tiltZ = 0.0) {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    const mat = new THREE.MeshBasicMaterial({
      map: this.texQuickSlash,
      color: el.glow,
      transparent: true,
      opacity: 0.90,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const m = new THREE.Mesh(this.geoPlane, mat);
    m.position.set(pos.x, pos.y + 1.22, pos.z);
    m.rotation.order = 'YXZ';
    m.rotation.set(-Math.PI / 2, yaw, -Math.PI / 2);
    // Apply clean diagonal slash tilt in local group
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.22, pos.z);
    grp.rotation.y = yaw;
    m.position.set(0, 0, 0);
    m.rotation.set(-Math.PI / 2, tiltZ, -Math.PI / 2);
    m.scale.setScalar(3.3 * scale);
    grp.add(m);

    this.addEffect(grp, 0.14, (p, dt) => {
      m.rotation.z += dt * 13.5;
      grp.scale.setScalar(0.92 + p * 0.28);
      mat.opacity = (1 - p) * 0.90;
    });
  }

  // Anime Mobile Luminous + Motion-Blur Crescent Slash Ribbon (Reserved for E / Q / F / R Skills!)
  spawnSlash(pos, yaw, elementId, scale = 1.0, tiltZ = 0.0, heavy = false) {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.24, pos.z);
    grp.rotation.y = yaw;

    // Outer wide luminous blurred elemental aura (soft feathered glow!)
    const matAura = new THREE.MeshBasicMaterial({
      map: this.texSlash,
      color: el.glow,
      transparent: true,
      opacity: heavy ? 0.72 : 0.55,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pAura = new THREE.Mesh(this.geoPlane, matAura);
    pAura.rotation.x = -Math.PI / 2; pAura.rotation.y = tiltZ; pAura.rotation.z = -Math.PI / 2;
    pAura.scale.setScalar(5.8 * scale);
    grp.add(pAura);

    // Mid saturated elemental motion-blur smear crescent
    const matOuter = new THREE.MeshBasicMaterial({ map: this.texSlash, color: el.color, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const pOuter = new THREE.Mesh(this.geoPlane, matOuter);
    pOuter.rotation.copy(pAura.rotation);
    pOuter.scale.setScalar(4.9 * scale);
    pOuter.position.y = 0.02;
    grp.add(pOuter);

    // Inner blinding white-hot blade streak
    const matCore = new THREE.MeshBasicMaterial({ map: this.texSlash, color: 0xffffff, transparent: true, opacity: heavy ? 1.0 : 0.88, side: THREE.DoubleSide, depthWrite: false });
    const pCore = new THREE.Mesh(this.geoPlane, matCore);
    pCore.rotation.copy(pAura.rotation);
    pCore.scale.setScalar(4.1 * scale);
    pCore.position.y = 0.05;
    grp.add(pCore);

    // Spawn crisp 3D Swirling Wind Gust + Dynamic Elemental Light Flash!
    this.spawnWindGust(pos, yaw, elementId, scale * 1.02, heavy);
    this.flashLight(pos, el.glow, heavy ? 7.5 : 4.2, heavy ? 0.30 : 0.18);

    this.addEffect(grp, heavy ? 0.36 : 0.24, (p, dt) => {
      const spin = dt * (heavy ? 8.2 : 11.4);
      pAura.rotation.z += spin * 0.85;
      pOuter.rotation.z += spin;
      pCore.rotation.z += spin * 1.08;
      grp.scale.setScalar(0.90 + p * 0.44);
      matAura.opacity = (1 - p) * (heavy ? 0.78 : 0.62);
      matOuter.opacity = (1 - p) * 0.96;
      matCore.opacity = (1 - p) * (heavy ? 1.0 : 0.90);
    });
  }

  // Wuthering Waves Golden Parry Clash Shockwave!
  spawnParryClash(pos) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.25, pos.z);
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const r1 = new THREE.Mesh(this.geoRing, goldMat);
    const r2 = new THREE.Mesh(this.geoRing, whiteMat);
    r2.rotation.x = Math.PI / 2;
    // Star cross flare
    const cross1 = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.24), whiteMat);
    const cross2 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 5.5), goldMat);
    grp.add(r1, r2, cross1, cross2);
    this.addEffect(grp, 0.44, (p) => {
      const sc = 0.6 + Math.sin(p * Math.PI * 0.5) * 4.2;
      r1.scale.setScalar(sc); r2.scale.setScalar(sc * 0.8);
      cross1.scale.set(1 + p * 1.4, 1 - p, 1);
      cross2.scale.set(1 - p, 1 + p * 1.4, 1);
      goldMat.opacity = (1 - p) * 0.98;
      whiteMat.opacity = (1 - p) * 0.96;
    });
    this.spawnHitSparks(pos, 'pyro', 18, true);
  }

  // 7m Teleport Blink Dodge with Dark-Ink Elemental Silhouette Afterimage!
  spawnTeleportBlink(fromPos, toPos, elementId, perfect = false) {
    const el = ELEMENTS[elementId] || ELEMENTS.anemo;
    const tint = perfect ? 0x6ef7ff : el.glow;
    this.spawnMagicCircle(fromPos, elementId, perfect ? 2.5 : 1.75, 0.55);
    this.spawnMagicCircle(toPos, elementId, perfect ? 2.7 : 2.0, 0.65);
    this.spawnWindGust(fromPos, Math.atan2(toPos.x - fromPos.x, toPos.z - fromPos.z), elementId, 1.15, perfect);
    this.spawnWindGust(toPos, Math.atan2(toPos.x - fromPos.x, toPos.z - fromPos.z), elementId, 1.25, true);

    // Dark-Ink Silhouette + Glowing Rim Ghost at departure point (Signature WuWa Dash!)
    const ghostGrp = new THREE.Group();
    ghostGrp.position.set(fromPos.x, fromPos.y + 0.95, fromPos.z);
    const inkMat = new THREE.MeshBasicMaterial({ color: 0x0e101c, transparent: true, opacity: 0.78, depthWrite: false });
    const rimMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.88, wireframe: true, depthWrite: false });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.15, 6, 10), inkMat);
    const rim = new THREE.Mesh(new THREE.CapsuleGeometry(0.30, 1.20, 6, 10), rimMat);
    ghostGrp.add(body, rim);
    this.addEffect(ghostGrp, perfect ? 0.56 : 0.36, (p) => {
      ghostGrp.scale.set(1 + p * 0.4, 1 + p * 0.12, 1 + p * 0.4);
      inkMat.opacity = (1 - p) * 0.78;
      rimMat.opacity = (1 - p) * 0.88;
    });

    const dx = toPos.x - fromPos.x; const dz = toPos.z - fromPos.z;
    const len = Math.max(0.5, Math.hypot(dx, dz));
    const beamMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.90, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, len, 8), beamMat);
    beam.position.set((fromPos.x + toPos.x) * 0.5, fromPos.y + 1.0, (fromPos.z + toPos.z) * 0.5);
    beam.rotation.z = Math.PI / 2;
    beam.rotation.y = -Math.atan2(dz, dx);
    this.addEffect(beam, 0.28, (p) => {
      beam.scale.set(1 - p * 0.8, 1, 1 - p * 0.8);
      beamMat.opacity = (1 - p) * 0.90;
    });
    this.spawnHitSparks(toPos, elementId, perfect ? 14 : 7, perfect);
  }

  // KAEL / RAIJIN FORTE: Phantom Shadow / Thunder Clone slashing on battlefield!
  spawnPhantomClone(pos, yaw, elementId, life = 0.85) {
    const el = ELEMENTS[elementId] || ELEMENTS.electro;
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y, pos.z);
    grp.rotation.y = yaw;

    const matBody = new THREE.MeshBasicMaterial({ color: el.color, transparent: true, opacity: 0.58, depthWrite: false });
    const matEdge = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.92, wireframe: true, depthWrite: false });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.95, 6, 10), matBody);
    torso.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), matBody);
    head.position.y = 1.72;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.55, 0.04), matEdge);
    blade.position.set(0.45, 1.25, 0.65);
    blade.rotation.x = 0.9;
    grp.add(torso, head, blade);
    this.spawnSlash(pos, yaw, elementId, 1.65, 0.42, true);

    this.addEffect(grp, life, (p, dt) => {
      blade.rotation.y += dt * 9.0;
      matBody.opacity = (1 - p) * 0.58;
      matEdge.opacity = (1 - p) * 0.92;
    });
  }

  // SELENE FORTE: Piercing Crystal Shatter Laser Beam!
  spawnCrystalLaser(fromPos, toPos, elementId = 'cryo') {
    const el = ELEMENTS[elementId] || ELEMENTS.cryo;
    const dx = toPos.x - fromPos.x; const dz = toPos.z - fromPos.z;
    const len = Math.max(1.0, Math.hypot(dx, dz));
    const grp = new THREE.Group();
    grp.position.set((fromPos.x + toPos.x) * 0.5, fromPos.y + 1.25, (fromPos.z + toPos.z) * 0.5);
    grp.rotation.y = -Math.atan2(dz, dx);

    const outerMat = new THREE.MeshBasicMaterial({ color: el.color, transparent: true, opacity: 0.85, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, depthWrite: false });
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, len, 10), outerMat);
    outer.rotation.z = Math.PI / 2;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 8), coreMat);
    core.rotation.z = Math.PI / 2;
    grp.add(outer, core);

    this.addEffect(grp, 0.48, (p) => {
      const th = Math.sin(Math.min(1, p * 2.5) * Math.PI * 0.5) * (1 - p * 0.7);
      outer.scale.set(th * 1.4, 1, th * 1.4);
      core.scale.set(th, 1, th);
      outerMat.opacity = (1 - p) * 0.85;
      coreMat.opacity = (1 - p) * 0.98;
    });
    this.spawnCryoLotus(toPos, 4.8);
  }

  // SYLPH FORTE / BURST: SCULPTED 3D COILING QINGLOONG JADE WIND DRAGON (Jiyan-Style!)
  spawnJadeDragon(startPos, yaw, range = 17.0) {
    const grp = new THREE.Group();
    grp.position.set(startPos.x, startPos.y + 1.6, startPos.z);
    grp.rotation.y = yaw;

    const jadeMat = new THREE.MeshBasicMaterial({ color: 0x22e8a4, transparent: true, opacity: 0.92, depthWrite: false });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xc2ffeb, transparent: true, opacity: 0.96, depthWrite: false });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x0b5446, transparent: true, opacity: 0.85, depthWrite: false });

    // Sculpted Dragon Head + Antler Horns + Glowing Eyes!
    const head = new THREE.Group();
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.9, 6), jadeMat);
    snout.rotation.x = Math.PI / 2;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.35, 1.15), darkMat);
    jaw.position.set(0, -0.22, 0.25);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.45, 5), glowMat);
    hornL.position.set(-0.42, 0.58, -0.45); hornL.rotation.set(-0.65, 0, 0.35);
    const hornR = hornL.clone(); hornR.position.x = 0.42; hornR.rotation.z = -0.35;
    head.add(snout, jaw, hornL, hornR);
    grp.add(head);

    // 14 Articulated Coiling Dragon Body Segments!
    const segs = [];
    for (let i = 0; i < 14; i++) {
      const r = 0.58 * (1 - i * 0.055);
      const seg = new THREE.Mesh(new THREE.OctahedronGeometry(Math.max(0.14, r), 1), i % 2 === 0 ? jadeMat : glowMat);
      seg.position.set(0, 0, -(i + 1) * 0.72);
      grp.add(seg);
      segs.push(seg);
    }

    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    this.addEffect(grp, 1.25, (p, dt) => {
      const spd = range / 1.25;
      grp.position.x += dx * spd * dt;
      grp.position.z += dz * spd * dt;
      // Serpentine coiling wave along dragon spine!
      head.position.x = Math.sin(p * 16) * 0.55;
      head.position.y = Math.cos(p * 12) * 0.45 + Math.sin(p * Math.PI) * 1.4;
      for (let i = 0; i < segs.length; i++) {
        const ph = p * 16 - (i + 1) * 0.55;
        segs[i].position.x = Math.sin(ph) * (0.65 + i * 0.04);
        segs[i].position.y = Math.cos(ph * 0.85) * 0.52 + Math.sin(p * Math.PI) * 1.2;
      }
      const alpha = 1 - Math.max(0, (p - 0.72) / 0.28);
      jadeMat.opacity = alpha * 0.92;
      glowMat.opacity = alpha * 0.96;
      darkMat.opacity = alpha * 0.85;
    });
  }

  spawnHitSparks(pos, elementId, count = 8, heavy = false) {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.15, pos.z);
    const sparks = [];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? el.color : 0xffffff, transparent: true, opacity: 0.96, depthWrite: false });
      const m = new THREE.Mesh(this.geoSpark, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = (heavy ? 9.5 : 5.8) * (0.6 + Math.random() * 0.7);
      m.userData = { vx: Math.cos(a) * spd, vy: (Math.random() - 0.1) * spd, vz: Math.sin(a) * spd, mat };
      m.scale.set(heavy ? 1.4 : 0.9, heavy ? 2.4 : 1.2, heavy ? 1.4 : 0.9);
      grp.add(m); sparks.push(m);
    }
    const ringMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(this.geoRing, ringMat);
    ring.rotation.x = Math.random() * 1.4;
    const flareMat = new THREE.MeshBasicMaterial({ map: this.texFlare, color: el.glow, transparent: true, opacity: heavy ? 0.95 : 0.75, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const flare = new THREE.Mesh(this.geoPlane, flareMat);
    flare.scale.setScalar(heavy ? 3.2 : 1.9);
    grp.add(ring, flare);
    this.flashLight(pos, el.glow, heavy ? 8.5 : 4.0, heavy ? 0.28 : 0.16);
    this.addEffect(grp, heavy ? 0.36 : 0.24, (p, dt) => {
      for (const s of sparks) {
        s.position.x += s.userData.vx * dt; s.position.y += s.userData.vy * dt; s.position.z += s.userData.vz * dt;
        s.userData.vy -= 13 * dt; s.scale.multiplyScalar(0.94); s.userData.mat.opacity = 1 - p;
      }
      ring.scale.setScalar(0.5 + p * (heavy ? 3.6 : 2.0));
      flare.rotation.z += dt * 4.0;
      flare.scale.setScalar((heavy ? 3.2 : 1.9) * (0.7 + p * 0.8));
      ringMat.opacity = (1 - p) * 0.92;
      flareMat.opacity = (1 - p) * (heavy ? 0.95 : 0.75);
    });
  }

  // ---------- SHATTERED GROUND CRATER DECAL (Persists 4.5s after Slams, Plunges & Bursts!) ----------
  spawnGroundCrater(pos, elementId, radius = 5.0, life = 4.5) {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    const mat = new THREE.MeshBasicMaterial({
      map: this.texCrater,
      color: el.glow,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const m = new THREE.Mesh(this.geoPlane, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.random() * Math.PI * 2;
    m.position.set(pos.x, pos.y + 0.05, pos.z);
    m.scale.setScalar(radius * 2.1);
    this.addEffect(m, life, (p) => {
      mat.opacity = p < 0.72 ? 0.92 : (1 - (p - 0.72) / 0.28) * 0.92;
    });
  }

  // ---------- KAEL ULTIMATE (R): COLOSSAL 14-METER BLAZING SOLAR GREATSWORD + 6S LAVA DOMAIN! ----------
  spawnColossalSolarSword(targetPos) {
    this.spawnMagicCircle(targetPos, 'pyro', 9.5, 2.2);
    this.spawnGroundCrater(targetPos, 'pyro', 9.0, 6.2);

    const grp = new THREE.Group();
    grp.position.set(targetPos.x, targetPos.y + 24, targetPos.z);

    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff4b14, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd24c, transparent: true, opacity: 0.96, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, depthWrite: false });

    // Giant 14-meter Solar Claymore crashing vertically point-down!
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11.5, 0.45), fireMat);
    blade.position.y = 6.2;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.75, 11.0, 0.56), coreMat);
    core.position.y = 6.2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.2, 4), goldMat);
    tip.rotation.x = Math.PI; tip.rotation.y = Math.PI / 4; tip.scale.set(1, 1, 0.35);
    tip.position.y = -0.9;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 0.9), goldMat);
    guard.position.y = 12.2;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.4, 8), goldMat);
    hilt.position.y = 14.2;
    grp.add(blade, core, tip, guard, hilt);

    let impacted = false;
    this.addEffect(grp, 2.6, (p, dt) => {
      if (p < 0.24) {
        // Blazing meteor drop from heavens!
        const t = p / 0.24;
        grp.position.y = targetPos.y + 24 * (1 - t * t);
      } else {
        grp.position.y = targetPos.y + 0.8;
        if (!impacted) {
          impacted = true;
          this.spawnPlungeShockwave(targetPos, 'pyro', 10.5);
          this.spawnWindGust(targetPos, 0, 'pyro', 3.4, true);
          this.spawnFirePhoenix(targetPos, Math.random() * 6.28, 18.0);
        }
        const fade = Math.max(0, (p - 0.65) / 0.35);
        fireMat.opacity = (1 - fade) * 0.95;
        goldMat.opacity = (1 - fade) * 0.96;
        coreMat.opacity = (1 - fade) * 0.98;
      }
      void dt;
    });
  }

  // ---------- RAIJIN ULTIMATE (R): 16M VOID SPHERE + 24 VERGIL JUDGMENT CUTS + DELAYED SHATTER! ----------
  spawnJudgmentCutEnd(centerPos) {
    this.spawnMagicCircle(centerPos, 'electro', 10.5, 2.0);
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y + 2.6, centerPos.z);

    // Translucent 16m Void Dimension Dome
    const domeMat = new THREE.MeshBasicMaterial({ color: 0x2a0c54, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(8.8, 22, 16), domeMat);
    grp.add(dome);

    const cuts = [];
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? 0xd99cff : 0x8f3dff),
        transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
      });
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 0.22 + (i % 3) * 0.14), mat);
      strip.position.set((Math.random() - 0.5) * 8.5, (Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 8.5);
      strip.rotation.set((Math.random() - 0.5) * 2.2, Math.random() * Math.PI, (Math.random() - 0.5) * 2.4);
      grp.add(strip);
      cuts.push({ strip, mat, start: (i / 24) * 0.52 });
    }

    let shattered = false;
    this.addEffect(grp, 1.95, (p) => {
      for (const c of cuts) {
        if (p < 0.72) {
          const lp = clamp01((p - c.start) * 6.0);
          c.strip.scale.set(lp * 1.15, 1.0, 1);
          c.mat.opacity = lp * 0.96;
        } else {
          // Simultaneous Vergil Snap-Shatter Detonation!
          if (!shattered) {
            shattered = true;
            this.spawnGroundCrater(centerPos, 'electro', 9.5, 5.0);
            this.spawnPlungeShockwave(centerPos, 'electro', 10.5);
            this.spawnWindGust(centerPos, 0, 'electro', 3.5, true);
          }
          const sp = (p - 0.72) / 0.28;
          c.strip.scale.set(1.15 + sp * 0.8, 1.0 + sp * 2.6, 1);
          c.mat.opacity = (1 - sp) * 0.98;
        }
      }
      domeMat.opacity = p < 0.72 ? 0.34 : (1 - (p - 0.72) / 0.28) * 0.55;
    });
  }

  // ---------- SELENE ULTIMATE (R): 14M SNOWFLAKE MIRROR DOMAIN + 12M ROTATING CRYSTAL SPIRE SHATTER! ----------
  spawnAbsoluteZeroDomain(centerPos) {
    this.spawnMagicCircle(centerPos, 'cryo', 13.5, 6.0);
    this.spawnGroundCrater(centerPos, 'cryo', 8.5, 5.5);

    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y, centerPos.z);

    // Colossal 12-Meter Rotating Crystal Ice Spire descending from Aurora Halo!
    const spireMat = new THREE.MeshBasicMaterial({ color: 0x7ef2ff, transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, depthWrite: false });
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), spireMat);
    spire.scale.set(0.95, 2.45, 0.95);
    spire.position.y = 14.0;
    const innerSpire = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), coreMat);
    innerSpire.scale.set(0.85, 2.3, 0.85);
    innerSpire.position.y = 14.0;
    grp.add(spire, innerSpire);

    let boom = false;
    this.addEffect(grp, 2.2, (p, dt) => {
      spire.rotation.y += dt * 4.2;
      innerSpire.rotation.y -= dt * 5.0;
      if (p < 0.36) {
        const t = p / 0.36;
        spire.position.y = 14.0 - t * t * 9.0;
        innerSpire.position.y = spire.position.y;
      } else {
        if (!boom) {
          boom = true;
          this.spawnArrowRain(centerPos, 10.5, true);
          this.spawnCryoLotus(centerPos, 9.5);
          this.spawnWindGust(centerPos, 0, 'cryo', 3.4, true);
        }
        const sp = (p - 0.36) / 0.64;
        spire.scale.set(0.95 + sp * 1.4, 2.45 * (1 - sp * 0.4), 0.95 + sp * 1.4);
        spireMat.opacity = (1 - sp) * 0.90;
        coreMat.opacity = (1 - sp) * 0.96;
      }
    });
  }

  // ---------- SYLPH ULTIMATE (R): COLOSSAL COILING QINGLOONG JADE DRAGON + 16M HURRICANE FUNNEL + 12 JADE SPEARS! ----------
  spawnColossalDragonTempest(centerPos, yaw) {
    this.spawnMagicCircle(centerPos, 'anemo', 12.0, 2.8);
    this.spawnGroundCrater(centerPos, 'anemo', 10.0, 6.0);
    this.spawnJadeSpearRing(centerPos, 9.8);

    // Colossal 16m Roaring Double-Layer Hurricane Funnel + Swirling Emerald Rings!
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y, centerPos.z);

    const funnelMat = new THREE.MeshBasicMaterial({ map: this.texWind, color: 0x3ef0b4, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 2.4, 16.5, 28, 1, true), funnelMat);
    funnel.position.y = 8.2;
    const innerFunnelMat = new THREE.MeshBasicMaterial({ map: this.texWind, color: 0xd8fff2, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
    const innerFunnel = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 1.2, 15.0, 22, 1, true), innerFunnelMat);
    innerFunnel.position.y = 7.5;
    grp.add(funnel, innerFunnel);

    // COLOSSAL COILING ORBITING QINGLOONG JADE DRAGON (Stays center-stage spiraling upward around the enemy!)
    const dragonGrp = new THREE.Group();
    const jadeMat = new THREE.MeshBasicMaterial({ color: 0x1ef2a8, transparent: true, opacity: 0.96, depthWrite: false });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xd9fff3, transparent: true, opacity: 0.98, depthWrite: false });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.96, depthWrite: false });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x094d3f, transparent: true, opacity: 0.92, depthWrite: false });

    const head = new THREE.Group();
    const snout = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.0, 6), jadeMat);
    snout.rotation.x = Math.PI / 2;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 2.4), darkMat);
    jaw.position.set(0, -0.45, 0.5);
    const eyeL = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
    eyeL.position.set(-0.62, 0.35, 0.85);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.62;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.2, 5), glowMat);
    hornL.position.set(-0.85, 1.25, -0.9); hornL.rotation.set(-0.65, 0, 0.38);
    const hornR = hornL.clone(); hornR.position.x = 0.85; hornR.rotation.z = -0.38;
    const mane = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.24, 6, 14), glowMat);
    mane.position.z = -0.8;
    head.add(snout, jaw, eyeL, eyeR, hornL, hornR, mane);
    dragonGrp.add(head);

    const segs = [];
    for (let i = 0; i < 24; i++) {
      const r = 1.25 * (1 - i * 0.032);
      const seg = new THREE.Mesh(new THREE.OctahedronGeometry(Math.max(0.34, r), 1), i % 3 === 0 ? glowMat : jadeMat);
      if (i % 4 === 0) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 4), goldMat);
        fin.position.y = r * 0.9; fin.rotation.x = -0.45;
        seg.add(fin);
      }
      dragonGrp.add(seg);
      segs.push(seg);
    }
    grp.add(dragonGrp);

    this.addEffect(grp, 2.5, (p, dt) => {
      funnel.rotation.y += dt * 7.8;
      innerFunnel.rotation.y -= dt * 10.5;
      const sc = 0.78 + Math.sin(p * Math.PI) * 0.55;
      funnel.scale.set(sc, 1.0, sc);

      // Coiling Qingloong Dragon spirals heroically around centerPos from y=1.5m up to y=11.5m!
      const baseAngle = yaw + p * Math.PI * 3.8;
      const coilR = 5.4 + Math.sin(p * Math.PI) * 1.8;
      const headY = 2.0 + Math.sin(p * Math.PI * 0.88) * 9.2;
      head.position.set(Math.cos(baseAngle) * coilR, headY, Math.sin(baseAngle) * coilR);
      const nextA = baseAngle + 0.12;
      head.lookAt(
        centerPos.x + Math.cos(nextA) * coilR,
        centerPos.y + headY + 0.35,
        centerPos.z + Math.sin(nextA) * coilR
      );

      for (let i = 0; i < segs.length; i++) {
        const a = baseAngle - (i + 1) * 0.24;
        const r = coilR * (1 - i * 0.012);
        const y = Math.max(0.6, headY - (i + 1) * 0.34 + Math.sin(p * 12 - i * 0.5) * 0.45);
        segs[i].position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        segs[i].rotation.y = -a;
      }

      const alpha = p < 0.74 ? 1.0 : (1 - (p - 0.74) / 0.26);
      funnelMat.opacity = alpha * 0.88;
      innerFunnelMat.opacity = alpha * 0.65;
      jadeMat.opacity = alpha * 0.96;
      glowMat.opacity = alpha * 0.98;
      goldMat.opacity = alpha * 0.96;
      darkMat.opacity = alpha * 0.92;
    });

    this.spawnWindGust(centerPos, yaw, 'anemo', 4.2, true);
  }

  // ---------- 1. SYLPH ULTIMATE (R): 18M DRAWN MAGIC CIRCLE -> SKY-HIGH LEAP -> METEOR SLAM! ----------
  spawnSkyHighCircleSlam(centerPos, impactDelay = 0.68) {
    // Phase 1: Draw GIGANTIC 18-Meter Rotating Emerald-Gold Magic Circle on the arena floor!
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y + 0.08, centerPos.z);

    const outerMat = new THREE.MeshBasicMaterial({ map: this.texCircle, color: 0x3ef5b8, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const outerCircle = new THREE.Mesh(this.geoPlane, outerMat);
    outerCircle.rotation.x = -Math.PI / 2;
    outerCircle.scale.setScalar(2.0);
    const innerMat = new THREE.MeshBasicMaterial({ map: this.texCircle, color: 0xffe46b, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const innerCircle = new THREE.Mesh(this.geoPlane, innerMat);
    innerCircle.rotation.x = -Math.PI / 2; innerCircle.position.y = 0.04;
    innerCircle.scale.setScalar(1.2);
    // Ascending wind vortex pillar guiding hero sky-high!
    const pillarMat = new THREE.MeshBasicMaterial({ map: this.texWind, color: 0x7affd6, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 1.8, 16.0, 24, 1, true), pillarMat);
    pillar.position.y = 8.0;
    grp.add(outerCircle, innerCircle, pillar);

    let slammed = false;
    this.addEffect(grp, 2.5, (p, dt) => {
      const age = p * 2.5;
      outerCircle.rotation.z += dt * 1.4;
      innerCircle.rotation.z -= dt * 2.2;
      pillar.rotation.y += dt * 8.5;
      const drawT = Math.min(1, age / Math.max(0.15, impactDelay * 0.72));
      const easeDraw = 1 - Math.pow(1 - drawT, 3);
      outerCircle.scale.setScalar(2.0 + easeDraw * 22.0); // Expands rapidly to massive 24m diameter!
      innerCircle.scale.setScalar(1.2 + easeDraw * 14.0);

      if (age >= impactDelay && !slammed) {
        slammed = true;
        this.spawnGroundCrater(centerPos, 'anemo', 12.0, 6.0);
        this.spawnPlungeShockwave(centerPos, 'anemo', 13.5);
        this.spawnJadeSpearRing(centerPos, 11.5);
        this.spawnWindGust(centerPos, 0, 'anemo', 4.6, true);
        this.flashLight(centerPos, 0x4dffbe, 14.0, 0.55);
      }
      const fade = p < 0.70 ? 1.0 : (1 - (p - 0.70) / 0.30);
      outerMat.opacity = fade * 0.96;
      innerMat.opacity = fade * 0.92;
      pillarMat.opacity = (age < impactDelay ? 0.74 : Math.max(0, 1 - (age - impactDelay) * 2.2) * 0.74);
    });
  }

  // ---------- 2. KURO ULTIMATE (R): 1 SLASH TEARS SPACE RIFT -> COLOSSAL SUSANOO ARM WITH 18M GREATBLADE SWEEPS ARENA! ----------
  spawnRiftSusanooArmSweep(originPos, yaw) {
    const dirX = Math.sin(yaw); const dirZ = Math.cos(yaw);
    const riftPos = new THREE.Vector3(originPos.x + dirX * 7.5, 0, originPos.z + dirZ * 7.5);
    this.spawnMagicCircle(riftPos, 'void', 12.5, 2.6);
    this.flashLight(riftPos, 0xff2968, 12.0, 0.45);

    const grp = new THREE.Group();
    grp.position.set(riftPos.x, riftPos.y, riftPos.z);
    grp.rotation.y = yaw;

    // 1) MASSIVE 16-METER JAGGED TORN SPACE RIFT HANGING IN THE SKY!
    const riftGroup = new THREE.Group();
    riftGroup.position.set(0, 6.5, 3.2);
    const voidCoreMat = new THREE.MeshBasicMaterial({ color: 0x050208, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const riftEdgeMat = new THREE.MeshBasicMaterial({ color: 0xff2466, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const riftGlowMat = new THREE.MeshBasicMaterial({ color: 0xc24dff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    const riftShape = new THREE.Shape();
    riftShape.moveTo(0, 8.2);
    riftShape.lineTo(2.4, 4.4); riftShape.lineTo(1.5, 1.8); riftShape.lineTo(3.4, -0.5);
    riftShape.lineTo(2.0, -3.6); riftShape.lineTo(2.8, -5.8); riftShape.lineTo(0, -7.8);
    riftShape.lineTo(-2.5, -5.2); riftShape.lineTo(-1.6, -2.4); riftShape.lineTo(-3.2, 0.4);
    riftShape.lineTo(-1.8, 3.5); riftShape.lineTo(-2.6, 5.6); riftShape.closePath();

    const riftCore = new THREE.Mesh(new THREE.ShapeGeometry(riftShape), voidCoreMat);
    const riftOuter = new THREE.Mesh(new THREE.ShapeGeometry(riftShape), riftEdgeMat);
    riftOuter.scale.set(1.24, 1.08, 1); riftOuter.position.z = -0.08;
    const riftAura = new THREE.Mesh(new THREE.ShapeGeometry(riftShape), riftGlowMat);
    riftAura.scale.set(1.52, 1.15, 1); riftAura.position.z = -0.16;
    riftGroup.add(riftAura, riftOuter, riftCore);
    riftGroup.scale.set(0.05, 0.05, 1);
    grp.add(riftGroup);

    // 2) COLOSSAL SPECTRAL SUSANOO ARMORED ARM + CLAWED HAND + 18-METER GREATBLADE EMERGING FROM THE RIFT!
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 5.4, 3.2);
    const susBodyMat = new THREE.MeshBasicMaterial({ color: 0x9c26ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const susArmorMat = new THREE.MeshBasicMaterial({ color: 0xff2e74, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, wireframe: true, depthWrite: false });
    const bladeDarkMat = new THREE.MeshBasicMaterial({ color: 0x1d061c, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const bladeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3b78, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const bladeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    // Giant Spectral Shoulder Pauldron + Upper Arm + Armored Forearm + Gauntlet Fist reaching OUT of the tear!
    const shoulder = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), susBodyMat);
    shoulder.scale.set(1.2, 1.0, 1.1);
    const shoulderWire = new THREE.Mesh(new THREE.OctahedronGeometry(2.75, 1), susArmorMat);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 5.5, 8), susBodyMat);
    upperArm.rotation.x = Math.PI / 2; upperArm.position.set(0, -0.4, -2.8);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 5.8, 8), susBodyMat);
    forearm.rotation.x = Math.PI / 2; forearm.position.set(0, -1.0, -7.8);
    const forearmArmor = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.58, 5.6, 6), susArmorMat);
    forearmArmor.rotation.x = Math.PI / 2; forearmArmor.position.copy(forearm.position);
    const gauntlet = new THREE.Mesh(new THREE.OctahedronGeometry(1.65, 1), susBodyMat);
    gauntlet.scale.set(1.25, 1.05, 1.35); gauntlet.position.set(0, -1.2, -10.8);
    const gauntletWire = new THREE.Mesh(new THREE.OctahedronGeometry(1.78, 1), susArmorMat);
    gauntletWire.position.copy(gauntlet.position);

    // 18-METER GREATBLADE HELD IN THE SUSANOO HAND!
    const swordGrp = new THREE.Group();
    swordGrp.position.set(0, -1.2, -10.8);
    swordGrp.rotation.set(0, 0, Math.PI * 0.48); // Sweeps horizontally across entire arena!
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 8), susBodyMat); hilt.position.y = -1.2;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 0.85), bladeGlowMat); guard.position.y = 0.9;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.85, 16.5, 0.32), bladeDarkMat); blade.position.y = 9.4;
    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(2.35, 16.8, 0.16), bladeGlowMat); bladeEdge.position.y = 9.4;
    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.55, 16.0, 0.38), bladeWhiteMat); bladeCore.position.y = 9.4;
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.4, 4), bladeGlowMat);
    bladeTip.position.y = 19.2; bladeTip.scale.set(1, 1, 0.25);
    swordGrp.add(hilt, guard, blade, bladeEdge, bladeCore, bladeTip);

    armPivot.add(shoulder, shoulderWire, upperArm, forearm, forearmArmor, gauntlet, gauntletWire, swordGrp);
    armPivot.rotation.y = -1.35; // Starts cocked far right ready to sweep across entire arena!
    grp.add(armPivot);

    // Massive Horizontal Crimson Sweep Arc Plane following the Susanoo Greatblade!
    const sweepMat = new THREE.MeshBasicMaterial({ map: this.texSlash, color: 0xff2e74, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const sweepArc = new THREE.Mesh(this.geoPlane, sweepMat);
    sweepArc.rotation.x = -Math.PI / 2; sweepArc.position.set(0, 2.2, -3.5);
    sweepArc.scale.setScalar(26.0);
    grp.add(sweepArc);

    let swept = false;
    this.addEffect(grp, 2.45, (p, dt) => {
      // Phase 1 (0..0.18): 1 Flash Slash tears the 16m Space Rift wide open!
      if (p < 0.18) {
        const t = easeOutQuad(p / 0.18);
        riftGroup.scale.set(0.15 + t * 0.95, 0.1 + t * 0.95, 1);
      } else if (p < 0.36) {
        // Phase 2 (0.18..0.36): Colossal Susanoo Arm reaches OUT of the torn space rift!
        const t = (p - 0.18) / 0.18;
        riftGroup.scale.set(1.10, 1.05, 1);
        armPivot.position.z = 3.2 - t * 2.4;
        susBodyMat.opacity = t * 0.72; susArmorMat.opacity = t * 0.88;
        bladeDarkMat.opacity = t * 0.92; bladeGlowMat.opacity = t * 0.96; bladeWhiteMat.opacity = t * 0.98;
      } else if (p < 0.62) {
        // Phase 3 (0.36..0.62): EXPLOSIVE 160° HORIZONTAL GREATBLADE SWEEP ACROSS ENTIRE ARENA!
        const t = (p - 0.36) / 0.26;
        const snap = 1 - Math.pow(1 - t, 3);
        armPivot.rotation.y = -1.35 + snap * 2.75;
        sweepArc.rotation.z += dt * 7.5;
        sweepMat.opacity = Math.sin(t * Math.PI) * 0.94;
        if (t > 0.35 && !swept) {
          swept = true;
          this.spawnGroundCrater(riftPos, 'void', 13.0, 5.5);
          this.spawnPlungeShockwave(riftPos, 'void', 14.5);
          this.spawnWindGust(riftPos, yaw, 'void', 4.8, true);
          this.flashLight(riftPos, 0xff2968, 16.0, 0.50);
        }
      } else {
        // Phase 4 (0.62..1.0): Susanoo Arm retracts & Space Rift seals cleanly!
        const f = 1 - (p - 0.62) / 0.38;
        riftGroup.scale.set(Math.max(0.02, f * 1.1), Math.max(0.02, f * 1.05), 1);
        susBodyMat.opacity = f * 0.72; susArmorMat.opacity = f * 0.88;
        bladeDarkMat.opacity = f * 0.92; bladeGlowMat.opacity = f * 0.96; bladeWhiteMat.opacity = f * 0.98;
        sweepMat.opacity = Math.max(0, f - 0.5) * 0.8;
        voidCoreMat.opacity = f * 0.96; riftEdgeMat.opacity = f * 0.98; riftGlowMat.opacity = f * 0.78;
      }
    });
  }

  // ---------- 3. ATLAS ULTIMATE (R): GROUND SLAM ERUPTING 7 RANDOM PHYSICAL 3D ROCK TERRAIN PILLARS (8s OBSTACLES!) ----------
  spawnTerrainPillarsEruption(centerPos, pillarsData, duration = 8.0) {
    this.spawnMagicCircle(centerPos, 'geo', 12.5, 2.2);
    this.spawnGroundCrater(centerPos, 'geo', 11.5, 6.5);
    this.spawnPlungeShockwave(centerPos, 'geo', 12.0);
    this.flashLight(centerPos, 0xffba33, 14.0, 0.55);

    const grp = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c4328, roughness: 0.82, metalness: 0.14 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xffc645, transparent: true, opacity: 0.90, wireframe: true });
    const baseGlowMat = new THREE.MeshBasicMaterial({ color: 0xffaa2b, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });

    const meshes = [];
    for (const p of pillarsData) {
      const pg = new THREE.Group();
      pg.position.set(p.x, -p.h, p.z);
      // Sculpted jagged hexagonal Geo monolith boulder!
      const mainCol = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.72, p.r * 1.05, p.h, 6), rockMat);
      mainCol.position.y = p.h * 0.5;
      mainCol.rotation.y = Math.random() * Math.PI;
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r * 0.86, 0), rockMat);
      cap.position.y = p.h * 0.96; cap.scale.set(1.0, 0.75, 1.0);
      const veins = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.76, p.r * 1.08, p.h * 0.96, 6), trimMat);
      veins.position.y = p.h * 0.5; veins.rotation.y = mainCol.rotation.y;
      const baseRing = new THREE.Mesh(this.geoRing, baseGlowMat);
      baseRing.scale.setScalar(p.r * 1.35); baseRing.position.y = 0.08;
      pg.add(mainCol, cap, veins, baseRing);
      grp.add(pg);
      meshes.push({ pg, h: p.h, x: p.x, z: p.z });
    }

    let shattered = false;
    this.addEffect(grp, duration, (prog) => {
      const age = prog * duration;
      for (const m of meshes) {
        if (age < 0.28) {
          // Explosive ground eruption upward!
          const t = 1 - Math.pow(1 - age / 0.28, 3);
          m.pg.position.y = -m.h * (1 - t);
        } else if (age > duration - 0.45) {
          // Rumble & sink/shatter at end of 8s!
          if (!shattered) {
            shattered = true;
            for (const q of meshes) this.spawnHitSparks(new THREE.Vector3(q.x, 1.8, q.z), 'geo', 7, true);
          }
          const t = (age - (duration - 0.45)) / 0.45;
          m.pg.position.y = -m.h * t * t;
        } else {
          m.pg.position.y = 0;
        }
      }
      baseGlowMat.opacity = prog > 0.88 ? (1 - (prog - 0.88) / 0.12) * 0.85 : 0.85;
    });
  }

  // ---------- 4. RAIJIN ULTIMATE (R): MURAD-STYLE "ẢO ẢNH LÔI TRẢM" (5-POINT PENTAGRAM PHANTOM BLINK-SLASHES!) ----------
  spawnMuradPhantomArena(centerPos, starPts) {
    this.spawnMagicCircle(centerPos, 'electro', 10.5, 1.85);
    this.flashLight(centerPos, 0xc97eff, 10.0, 0.40);
    // Draw glowing 5-Point Star Pentagram lines connecting the 5 phantom strike vertices!
    const grp = new THREE.Group();
    const order = [0, 2, 4, 1, 3, 0];
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xd99cff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    for (let i = 0; i < 5; i++) {
      const a = starPts[order[i]];
      const b = starPts[order[i + 1]];
      const dx = b.x - a.x; const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.34), lineMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = Math.atan2(dz, dx);
      strip.position.set((a.x + b.x) * 0.5, 0.12, (a.z + b.z) * 0.5);
      grp.add(strip);
    }
    this.addEffect(grp, 1.65, (p) => {
      lineMat.opacity = p < 0.72 ? 0.92 : (1 - (p - 0.72) / 0.28) * 0.92;
    });
  }

  spawnMuradPhantomStrike(fromPos, toPos, centerPos) {
    // Blazing Lightning Dash Streak + Glowing Murad Phantom Afterimage + Diagonal Slash!
    this.spawnTeleportBlink(fromPos, toPos, 'electro', true);
    const yaw = Math.atan2(centerPos.x - fromPos.x, centerPos.z - fromPos.z);
    this.spawnPhantomClone(fromPos, yaw, 'electro', 0.65);
    this.spawnSlash(centerPos, yaw, 'electro', 2.05, (Math.random() - 0.5) * 1.4, true);
    this.flashLight(centerPos, 0xd99cff, 9.0, 0.22);
  }

  // ---------- KURO ULTIMATE (R): COLOSSAL 18M CRIMSON-VOID DIMENSION KATANA CLEAVING ARENA IN TWO! ----------
  spawnColossalVoidCleave(startPos, yaw) {
    const dirX = Math.sin(yaw); const dirZ = Math.cos(yaw);
    const center = new THREE.Vector3(startPos.x + dirX * 8.0, 0, startPos.z + dirZ * 8.0);
    this.spawnMagicCircle(center, 'void', 11.5, 2.2);
    this.spawnGroundCrater(center, 'void', 10.5, 5.5);

    const grp = new THREE.Group();
    grp.position.set(startPos.x, startPos.y + 2.4, startPos.z);
    grp.rotation.y = yaw;

    // Colossal 18-Meter Crimson-Black Void Katana sweeping cleanly across the entire arena!
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x160512, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const crimMat = new THREE.MeshBasicMaterial({ color: 0xff2968, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false });

    const bladePivot = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 18.0, 0.24), darkMat);
    blade.position.y = 9.2;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 18.4, 0.30), crimMat);
    edge.position.set(0.45, 9.2, 0);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.18, 17.6, 0.36), coreMat);
    core.position.set(0.55, 9.2, 0);
    bladePivot.add(blade, edge, core);
    bladePivot.rotation.set(-0.6, 0, -1.65);
    grp.add(bladePivot);

    // Blazing 22m Spatial Rift Tear left suspended across the ground!
    const riftMat = new THREE.MeshBasicMaterial({ color: 0xff3b78, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const riftCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const rift = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 22.0), riftMat);
    rift.rotation.x = -Math.PI / 2; rift.position.set(0, -2.28, 10.5);
    const riftCore = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 22.0), riftCoreMat);
    riftCore.rotation.x = -Math.PI / 2; riftCore.position.set(0, -2.24, 10.5);
    grp.add(rift, riftCore);

    let cleaved = false;
    this.addEffect(grp, 2.35, (p) => {
      if (p < 0.28) {
        const t = p / 0.28;
        bladePivot.rotation.z = -1.65 + t * t * 3.35;
        bladePivot.rotation.x = -0.6 + t * 2.1;
      } else {
        if (!cleaved) {
          cleaved = true;
          this.spawnPlungeShockwave(center, 'void', 11.5);
          this.spawnDimensionCuts(center, 'void', 9.5);
        }
        const sp = (p - 0.28) / 0.72;
        const bladeFade = Math.max(0, 1 - sp * 2.4);
        darkMat.opacity = bladeFade * 0.94;
        crimMat.opacity = bladeFade * 0.96;
        coreMat.opacity = bladeFade * 0.98;
        riftMat.opacity = (1 - sp) * 0.95;
        riftCoreMat.opacity = (1 - sp) * 0.98;
        rift.scale.x = 1.0 + Math.sin(sp * Math.PI) * 1.4;
      }
    });
  }

  // ---------- AURELIA ULTIMATE (R): 20M GOLDEN SKY ARRAY + 36 GIANT SPIRIT SWORDS RAINING DOWN! ----------
  spawnMyriadSwordsArray(centerPos) {
    this.spawnMagicCircle(centerPos, 'light', 12.5, 2.6);
    this.spawnGroundCrater(centerPos, 'light', 10.0, 5.5);

    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y, centerPos.z);

    // Colossal 20-Meter Rotating Golden Sky Magic Array overhead!
    const arrayMat = new THREE.MeshBasicMaterial({ map: this.texCircle, color: 0xffe066, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const skyArray = new THREE.Mesh(this.geoPlane, arrayMat);
    skyArray.rotation.x = Math.PI / 2;
    skyArray.position.y = 14.5;
    skyArray.scale.setScalar(22.0);
    grp.add(skyArray);

    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.95, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, depthWrite: false });
    const swords = [];
    for (let i = 0; i < 36; i++) {
      const sw = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.08), i % 2 === 0 ? goldMat : whiteMat);
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.16), goldMat); g.position.y = 1.8;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.85, 4), whiteMat); tip.rotation.x = Math.PI; tip.position.y = -2.25;
      sw.add(b, g, tip);
      const a = (i / 36) * Math.PI * 2 + (i % 3) * 0.25;
      const r = 1.2 + Math.sqrt((i + 1) / 36) * 8.8;
      sw.position.set(Math.cos(a) * r, 15.0 + (i % 5) * 2.2, Math.sin(a) * r);
      grp.add(sw);
      swords.push({ m: sw, delay: (i / 36) * 0.35, spd: 28 + (i % 4) * 6 });
    }

    let boom = false;
    this.addEffect(grp, 2.35, (p, dt) => {
      skyArray.rotation.z += dt * 2.6;
      for (const s of swords) {
        if (p >= s.delay) {
          s.m.position.y = Math.max(1.5, s.m.position.y - s.spd * dt);
        }
      }
      if (p > 0.38 && !boom) {
        boom = true;
        this.spawnPlungeShockwave(centerPos, 'light', 11.0);
      }
      const fade = p < 0.72 ? 1.0 : (1 - (p - 0.72) / 0.28);
      arrayMat.opacity = fade * 0.95;
      goldMat.opacity = fade * 0.95;
      whiteMat.opacity = fade * 0.98;
    });
  }

  // ---------- ATLAS ULTIMATE (R): 12-METER MOLTEN GOLDEN-AMBER GEO METEOR CRASHING FROM ORBIT! ----------
  spawnColossalMeteor(targetPos) {
    this.spawnMagicCircle(targetPos, 'geo', 12.0, 2.6);
    this.spawnGroundCrater(targetPos, 'geo', 11.0, 6.2);

    const grp = new THREE.Group();
    grp.position.set(targetPos.x - 10, targetPos.y + 26, targetPos.z - 8);

    const rockMat = new THREE.MeshBasicMaterial({ color: 0x5c3610, transparent: true, opacity: 0.96, depthWrite: false });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb833, transparent: true, opacity: 0.94, wireframe: true, depthWrite: false });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0xffd866, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false });

    const meteor = new THREE.Mesh(new THREE.DodecahedronGeometry(4.8, 1), rockMat);
    const veins = new THREE.Mesh(new THREE.DodecahedronGeometry(5.05, 1), glowMat);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(6.0, 16, 12), auraMat);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.26, 8, 28), glowMat);
    ring1.rotation.x = Math.PI * 0.4;
    grp.add(meteor, veins, halo, ring1);

    let impacted = false;
    this.addEffect(grp, 2.5, (p, dt) => {
      meteor.rotation.x += dt * 2.2; meteor.rotation.y += dt * 1.8;
      veins.rotation.copy(meteor.rotation);
      ring1.rotation.z += dt * 4.5;
      if (p < 0.30) {
        const t = p / 0.30;
        const ease = t * t;
        grp.position.set(
          targetPos.x - 10 * (1 - ease),
          targetPos.y + 26 * (1 - ease) + 3.2 * ease,
          targetPos.z - 8 * (1 - ease)
        );
      } else {
        if (!impacted) {
          impacted = true;
          this.spawnPlungeShockwave(targetPos, 'geo', 12.5);
          this.spawnWindGust(targetPos, 0, 'geo', 4.2, true);
        }
        const sp = (p - 0.30) / 0.70;
        const sc = 1.0 + sp * 0.55;
        grp.scale.setScalar(sc);
        const fade = p < 0.68 ? 1.0 : (1 - (p - 0.68) / 0.32);
        rockMat.opacity = fade * 0.96;
        glowMat.opacity = fade * 0.94;
        auraMat.opacity = fade * 0.48;
      }
    });
  }

  // ---------- NYX ULTIMATE (R): 18M RISING BLOOD MOON + 16M COLOSSAL CRIMSON REAPER SCYTHE SWEEP! ----------
  spawnBloodMoonJudgment(centerPos, yaw) {
    this.spawnMagicCircle(centerPos, 'blood', 12.5, 2.6);
    this.spawnGroundCrater(centerPos, 'blood', 10.5, 5.8);

    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y, centerPos.z);
    grp.rotation.y = yaw;

    // Gigantic 18-Meter Glowing Scarlet Blood Moon rising behind target!
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xd90b2e, transparent: true, opacity: 0.94, depthWrite: false });
    const moonRingMat = new THREE.MeshBasicMaterial({ color: 0xff6e88, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(7.2, 22, 16), moonMat);
    moon.position.set(0, 10.5, 8.5);
    const moonRing = new THREE.Mesh(new THREE.RingGeometry(7.8, 9.2, 32), moonRingMat);
    moonRing.position.copy(moon.position);
    grp.add(moon, moonRing);

    // Colossal 16-Meter Crimson Reaper Scythe sweeping a giant 360° arc!
    const scythePivot = new THREE.Group();
    scythePivot.position.y = 2.4;
    const shaftMat = new THREE.MeshBasicMaterial({ color: 0x26060f, transparent: true, opacity: 0.95, depthWrite: false });
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0xff1f47, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 14.0, 8), shaftMat);
    shaft.rotation.z = Math.PI / 2; shaft.position.x = 6.5;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.65, 6, 20, Math.PI * 0.72), bladeMat);
    arc.rotation.x = Math.PI / 2; arc.position.set(9.5, 0, -2.0);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.20, 6, 20, Math.PI * 0.72), edgeMat);
    edge.rotation.x = Math.PI / 2; edge.position.set(9.5, 0.1, -2.0);
    scythePivot.add(shaft, arc, edge);
    grp.add(scythePivot);

    let boom = false;
    this.addEffect(grp, 2.4, (p, dt) => {
      scythePivot.rotation.y += dt * (p < 0.45 ? 11.5 : 3.2);
      moonRing.rotation.z += dt * 1.4;
      if (p > 0.24 && !boom) {
        boom = true;
        this.spawnPlungeShockwave(centerPos, 'blood', 11.5);
        this.spawnWindGust(centerPos, yaw, 'blood', 4.0, true);
      }
      const fade = p < 0.70 ? 1.0 : (1 - (p - 0.70) / 0.30);
      moonMat.opacity = fade * 0.94;
      moonRingMat.opacity = fade * 0.85;
      shaftMat.opacity = fade * 0.95;
      bladeMat.opacity = fade * 0.96;
      edgeMat.opacity = fade * 0.98;
    });
  }

  // AURELIA Q: Ring of 8 Radiant Spirit Swords Locking Enemy!
  spawnSwordCage(pos, radius = 4.6) {
    this.spawnMagicCircle(pos, 'light', radius, 1.35);
    const grp = new THREE.Group(); grp.position.set(pos.x, pos.y, pos.z);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd24c, transparent: true, opacity: 0.95, depthWrite: false });
    const swords = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 0.08), mat);
      sw.position.set(Math.cos(a) * radius * 0.78, 8.0, Math.sin(a) * radius * 0.78);
      grp.add(sw); swords.push(sw);
    }
    this.addEffect(grp, 1.25, (p, dt) => {
      grp.rotation.y += dt * 1.6;
      const drop = Math.min(1, p * 5.0);
      for (const sw of swords) sw.position.y = 8.0 - drop * 6.0;
      mat.opacity = (1 - Math.max(0, (p - 0.6) / 0.4)) * 0.95;
    });
  }

  spawnPlungeShockwave(pos, elementId, radius = 5.2) {
    const el = ELEMENTS[elementId] || ELEMENTS.anemo;
    this.spawnMagicCircle(pos, elementId, radius, 0.80);
    this.spawnGroundCrater(pos, elementId, radius * 0.9, 4.2);
    this.spawnWindGust(pos, 0, elementId, 1.75, true);
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.08, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({ color: el.color, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(this.geoRing, ringMat);
    const pillarMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false });
    const pillar = new THREE.Mesh(this.geoPillar, pillarMat);
    pillar.position.y = 3.1;
    grp.add(ring, pillar);
    this.addEffect(grp, 0.62, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      ring.scale.setScalar(0.4 + ease * radius);
      pillar.scale.set(0.75 + ease * 1.5, 1.0 - p * 0.25, 0.75 + ease * 1.5);
      ringMat.opacity = (1 - p) * 0.94; pillarMat.opacity = (1 - p) * 0.56;
    });
    this.spawnHitSparks(pos, elementId, 16, true);
  }

  spawnFirePhoenix(startPos, yaw, range = 20.0) {
    const grp = new THREE.Group();
    grp.position.set(startPos.x, startPos.y + 2.2, startPos.z);
    grp.rotation.y = yaw;
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff4b14, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd54d, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.6, 8), fireMat);
    body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), goldMat);
    head.position.set(0, 0.35, 1.85);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.90, 4.0, 6), goldMat);
    tail.rotation.x = -Math.PI / 2; tail.position.set(0, -0.1, -2.6);
    const wingL = new THREE.Group(); const wingR = new THREE.Group();
    for (let f = 0; f < 4; f++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.48, 4.4 - f * 0.5, 4), f % 2 === 0 ? fireMat : goldMat);
      feather.scale.set(1, 1, 0.18); feather.position.set(-(1.9 + f * 0.65), 0, 0.4 - f * 0.65);
      feather.rotation.z = Math.PI / 2 + 0.15 * f;
      wingL.add(feather);
      const fr = feather.clone(); fr.position.x *= -1; fr.rotation.z = -(Math.PI / 2 + 0.15 * f);
      wingR.add(fr);
    }
    grp.add(body, head, tail, wingL, wingR);
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    let st = 0;
    this.addEffect(grp, 1.18, (p, dt) => {
      const spd = range / 1.18;
      grp.position.x += dx * spd * dt; grp.position.z += dz * spd * dt;
      grp.position.y = startPos.y + 2.2 + Math.sin(p * Math.PI) * 1.1;
      const flap = Math.sin(p * Math.PI * 7.5) * 0.45;
      wingL.rotation.z = flap; wingR.rotation.z = -flap;
      fireMat.opacity = (1 - Math.max(0, (p - 0.72) / 0.28)) * 0.94; goldMat.opacity = fireMat.opacity;
      st += dt; if (st > 0.08) { st = 0; this.spawnHitSparks(new THREE.Vector3(grp.position.x, 0.1, grp.position.z), 'pyro', 4, false); }
    });
  }

  spawnDimensionCuts(centerPos, elementId = 'electro', radius = 6.6) {
    const el = ELEMENTS[elementId] || ELEMENTS.electro;
    this.spawnMagicCircle(centerPos, elementId, radius, 1.10);
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y + 2.2, centerPos.z);
    const cuts = [];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? el.glow : el.color), transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false });
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.4, 0.26 + (i % 3) * 0.14), mat);
      strip.position.set((Math.random() - 0.5) * radius * 0.7, (Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * radius * 0.7);
      strip.rotation.set((Math.random() - 0.5) * 1.8, Math.random() * Math.PI, (Math.random() - 0.5) * 2.2);
      grp.add(strip);
      cuts.push({ strip, mat, delay: i * 0.028 });
    }
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xe6c8ff, transparent: true, opacity: 0.94, depthWrite: false });
    const bolt = new THREE.Mesh(this.geoBolt, boltMat);
    bolt.position.y = 5.6; bolt.scale.set(2.5, 1.2, 2.5);
    grp.add(bolt);
    this.addEffect(grp, 1.02, (p) => {
      for (const c of cuts) {
        const lp = Math.max(0, (p - c.delay) / (1 - c.delay));
        c.strip.scale.set(Math.min(1.25, lp * 4.5), 1.0 - lp * 0.65, 1);
        c.mat.opacity = lp > 0 ? (1 - lp) * 0.98 : 0;
      }
      bolt.scale.x = 2.5 * (1 - p * 0.7); bolt.scale.z = bolt.scale.x;
      boltMat.opacity = (1 - p) * 0.94;
    });
  }

  spawnCryoLotus(pos, radius = 4.6) {
    this.spawnMagicCircle(pos, 'cryo', radius, 0.85);
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.1, pos.z);
    const iceMat = new THREE.MeshBasicMaterial({ color: 0x7ef2ff, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.7, 4), iceMat);
      petal.position.set(Math.cos(a) * 1.15, 0.95, Math.sin(a) * 1.15);
      petal.rotation.z = -Math.cos(a) * 0.65; petal.rotation.x = Math.sin(a) * 0.65;
      grp.add(petal);
    }
    this.addEffect(grp, 0.74, (p, dt) => {
      grp.rotation.y += dt * 2.5;
      grp.scale.setScalar(0.4 + Math.sin(Math.min(1, p * 2.0) * Math.PI * 0.5) * 1.25);
      iceMat.opacity = (1 - p) * 0.88;
    });
  }

  spawnArrowRain(pos, radius = 4.8, burstMode = false) {
    this.spawnMagicCircle(pos, 'cryo', radius, burstMode ? 1.28 : 0.92);
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y, pos.z);
    const portalMat = new THREE.MeshBasicMaterial({ map: this.texCircle, color: 0xaef6ff, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const portal = new THREE.Mesh(this.geoPlane, portalMat);
    portal.rotation.x = Math.PI / 2; portal.position.y = burstMode ? 9.5 : 7.5; portal.scale.setScalar(radius * 2.1);
    grp.add(portal);
    if (burstMode) {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 1), new THREE.MeshBasicMaterial({ color: 0x8ef5ff, transparent: true, opacity: 0.92 }));
      orb.position.y = 9.5; grp.add(orb); grp.userData.orb = orb;
    }
    const arrows = [];
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xdafaff, transparent: true, opacity: 0.96, depthWrite: false });
    const count = burstMode ? 22 : 14;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2; const r = Math.sqrt(Math.random()) * radius * 0.92;
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.95, 4), arrowMat);
      arrow.rotation.x = Math.PI;
      arrow.position.set(Math.cos(a) * r, (burstMode ? 9.5 : 7.5) + Math.random() * 4.0, Math.sin(a) * r);
      grp.add(arrow); arrows.push({ m: arrow, spd: 21 + Math.random() * 8 });
    }
    this.addEffect(grp, burstMode ? 1.20 : 0.90, (p, dt) => {
      portal.rotation.z += dt * 3.0;
      if (grp.userData.orb) grp.userData.orb.rotation.y += dt * 4.0;
      for (const ar of arrows) { ar.m.position.y = Math.max(0.4, ar.m.position.y - ar.spd * dt); }
      portalMat.opacity = (1 - p) * 0.94; arrowMat.opacity = (1 - p) * 0.96;
    });
  }

  spawnJadeSpearRing(pos, radius = 6.4) {
    this.spawnMagicCircle(pos, 'anemo', radius, 1.15);
    const grp = new THREE.Group(); grp.position.set(pos.x, pos.y, pos.z);
    const spearMat = new THREE.MeshBasicMaterial({ color: 0x3ef0b4, transparent: true, opacity: 0.92, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xe6fff6, transparent: true, opacity: 0.96, depthWrite: false });
    const spears = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2; const r = radius * (i % 2 === 0 ? 0.82 : 0.46);
      const sp = new THREE.Mesh(this.geoSpear, i % 2 === 0 ? spearMat : coreMat);
      sp.position.set(Math.cos(a) * r, -1.8, Math.sin(a) * r);
      sp.rotation.z = -Math.cos(a) * 0.24; sp.rotation.x = Math.sin(a) * 0.24; sp.scale.set(1.1, 1.38, 1.1);
      grp.add(sp); spears.push(sp);
    }
    this.addEffect(grp, 1.85, (p) => {
      const rise = Math.min(1, p * 5.2);
      for (const sp of spears) sp.position.y = -1.8 + rise * 4.4;
      spearMat.opacity = (1 - Math.max(0, (p - 0.65) / 0.35)) * 0.94;
      coreMat.opacity = spearMat.opacity;
    });
  }

  spawnElementalZone(pos, elementId, radius = 3.6, kind = 'pillar') {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    this.spawnMagicCircle(pos, elementId, radius, 0.74);
    const grp = new THREE.Group(); grp.position.set(pos.x, pos.y + 0.06, pos.z);
    const colMat = new THREE.MeshBasicMaterial({ color: kind === 'bolt' ? 0xe6c8ff : el.color, transparent: true, opacity: 0.76, side: THREE.DoubleSide, depthWrite: false });
    const col = new THREE.Mesh(kind === 'bolt' ? this.geoBolt : this.geoPillar, colMat);
    col.position.y = kind === 'bolt' ? 7.2 : 3.0; col.scale.set(radius * 0.44, 1.0, radius * 0.44);
    grp.add(col);
    const shards = [];
    if (kind === 'vortex') {
      const shMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.88, depthWrite: false });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sm = new THREE.Mesh(this.geoOrb, shMat);
        sm.position.set(Math.cos(a) * radius * 0.7, 0.8 + (i % 3) * 1.1, Math.sin(a) * radius * 0.7);
        grp.add(sm); shards.push({ m: sm, a, r: radius * 0.7, shMat });
      }
    }
    this.addEffect(grp, 0.65, (p, dt) => {
      col.rotation.y += dt * 8.0;
      const sc = 0.75 + Math.sin(p * Math.PI) * 0.55;
      col.scale.x = radius * 0.44 * sc; col.scale.z = col.scale.x;
      for (const s of shards) {
        s.a += dt * 7.5; const sr = s.r * (1 - p * 0.62);
        s.m.position.x = Math.cos(s.a) * sr; s.m.position.z = Math.sin(s.a) * sr;
        s.m.position.y += dt * 2.8; s.shMat.opacity = (1 - p) * 0.88;
      }
      colMat.opacity = (1 - p) * 0.76;
    });
  }

  createProjectileMesh(elementId, style = 'arrow') {
    const el = ELEMENTS[elementId] || ELEMENTS.cryo;
    const grp = new THREE.Group();
    const glowMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.96, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    if (style === 'red_blast') {
      // GOJO CHARGED ATTACK: Blazing Crimson-Red Cursed Reversal Blast (Hách Đỏ!)
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), coreMat);
      const redShell = new THREE.Mesh(new THREE.SphereGeometry(0.76, 14, 12), new THREE.MeshBasicMaterial({ color: 0xff1a3c, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, depthWrite: false }));
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2248, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      tail.rotation.x = -Math.PI / 2; tail.position.z = -1.7;
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.065, 6, 20), new THREE.MeshBasicMaterial({ color: 0xff6b84, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }));
      ringA.rotation.x = 0.5;
      grp.add(tail, redShell, core, ringA);
    } else if (style === 'kiblast' || style === 'kicomet') {
      // SOLARIS REBUILT: Sleek Aerodynamic Anime Plasma Comet Bolt (Pointed White-Cyan Core + Tapered Flame Tail + Dual Tilted Gold Energy Rings!)
      const isComet = style === 'kicomet';
      const s = isComet ? 1.65 : 1.0;
      const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 12, 10), coreMat);
      headCore.scale.set(0.95, 0.95, 1.45);
      const headAura = new THREE.Mesh(new THREE.SphereGeometry(0.40 * s, 12, 10), new THREE.MeshBasicMaterial({ color: 0x24d2ff, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false }));
      headAura.scale.set(0.92, 0.92, 1.55);
      // Tapered Aerodynamic Plasma Tail Cones streaming backward!
      const tailOuter = new THREE.Mesh(new THREE.ConeGeometry(0.42 * s, 2.5 * s, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x169eff, transparent: true, opacity: 0.54, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      tailOuter.rotation.x = -Math.PI / 2; tailOuter.position.z = -1.25 * s;
      const tailInner = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 1.9 * s, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xb8f6ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      tailInner.rotation.x = -Math.PI / 2; tailInner.position.z = -0.95 * s;
      // Sleek Tilted Golden Plasma Rune Rings!
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.48 * s, 0.032 * s, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false }));
      ringA.rotation.x = 0.55; ringA.position.z = -0.15 * s;
      grp.add(tailOuter, tailInner, headAura, headCore, ringA);
      if (isComet) {
        const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.66 * s, 0.036 * s, 6, 24), new THREE.MeshBasicMaterial({ color: 0x6ceeff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        ringB.rotation.y = 0.65; ringB.position.z = -0.45 * s;
        grp.add(ringB);
      }
    } else if (style === 'susanoo_lance') {
      // RENJI SUSANOO U: Colossal 5.5m Violet Chidori Lightning Spear!
      const lance = new THREE.Mesh(new THREE.ConeGeometry(0.46, 5.4, 5), new THREE.MeshBasicMaterial({ color: 0xb64dff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }));
      lance.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.20, 5.0, 5), coreMat); core.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 16), new THREE.MeshBasicMaterial({ color: 0x7ef2ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
      grp.add(lance, core, ring);
    } else if (style === 'susanoo_arrow') {
      // RENJI SUSANOO I: Massive 5.2m Black-Crimson Amaterasu Susanoo Arrow!
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.52, 5.2, 4), new THREE.MeshBasicMaterial({ color: 0x120318, transparent: true, opacity: 0.96 }));
      arrow.rotation.x = Math.PI / 2;
      const flameEdge = new THREE.Mesh(new THREE.ConeGeometry(0.76, 5.5, 4), new THREE.MeshBasicMaterial({ color: 0xff2654, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }));
      flameEdge.rotation.x = Math.PI / 2;
      const violetRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.09, 6, 16), new THREE.MeshBasicMaterial({ color: 0xc25cff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
      grp.add(arrow, flameEdge, violetRing);
    } else if (style === 'starorb') {
      // CHRONOS: Spinning Cosmic Star Shard!
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), new THREE.MeshBasicMaterial({ color: 0x6ceeff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }));
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), coreMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending }));
      grp.add(star, core, ring);
    } else if (style === 'arrow' || style === 'frostflake' || style === 'spiritsword') {
      const len = style === 'frostflake' ? 2.1 : (style === 'spiritsword' ? 1.8 : 1.35);
      const rad = style === 'frostflake' ? 0.22 : (style === 'spiritsword' ? 0.14 : 0.11);
      const lance = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 4), glowMat); lance.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.5, len * 0.88, 4), coreMat); core.rotation.x = Math.PI / 2;
      grp.add(lance, core);
      if (style === 'frostflake') grp.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 16), glowMat));
      if (style === 'spiritsword') {
        const g = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), glowMat); g.position.z = -0.45;
        grp.add(g);
      }
    // VERTICAL SHARK-FIN GROUND-SKIMMING SWORD WAVE (Cuts straight along the stone floor like a blazing dorsal shark fin!)
    } else if (style === 'voidwave' || style === 'swordwave') {
      const finShape = new THREE.Shape();
      // Swept-back curved razor dorsal shark-fin silhouette!
      finShape.moveTo(-2.4, 0.0);
      finShape.quadraticCurveTo(-0.3, 0.8, 0.8, 3.4);  // Swept-back tall razor apex tip!
      finShape.quadraticCurveTo(2.2, 2.2, 2.6, 0.0);   // Blazing curved leading cutting edge!
      finShape.quadraticCurveTo(0.4, 0.55, -2.4, 0.0); // Ground-skimming wake underside!
      const finGeo = new THREE.ShapeGeometry(finShape);
      // Orient so the curved leading edge (+X in 2D shape) faces +Z forward travel direction!
      finGeo.rotateY(-Math.PI / 2);

      const outerMat = new THREE.MeshBasicMaterial({ color: el.color, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
      const midMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
      const whiteEdgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

      const finOuter = new THREE.Mesh(finGeo, outerMat);
      finOuter.scale.set(1.0, 1.12, 1.16);
      const finL = new THREE.Mesh(finGeo, midMat); finL.position.x = 0.09; finL.scale.set(1, 0.96, 0.98);
      const finR = new THREE.Mesh(finGeo, midMat); finR.position.x = -0.09; finR.scale.set(1, 0.96, 0.98);
      const finCore = new THREE.Mesh(finGeo, whiteEdgeMat); finCore.scale.set(1, 0.82, 0.92); finCore.position.z = 0.14;

      // Ground-skimming glowing furrow wake right under the shark fin!
      const wakeMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.8), wakeMat);
      wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.06, -0.3);

      grp.add(finOuter, finL, finR, finCore, wake);
    } else {
      grp.add(new THREE.Mesh(this.geoOrb, glowMat), new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat));
    }
    this.scene.add(grp);
    return grp;
  }

  // SOLARIS REBUILT BASIC ATTACK MUZZLE: Concentric Palm Shockwave Pressure Rings + Directional Energy Flare!
  spawnKiPalmBurst(originPos, yaw, step = 0) {
    const isFinisher = step === 3;
    const grp = new THREE.Group();
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    grp.position.set(originPos.x + dx * 1.05, originPos.y + 1.32, originPos.z + dz * 1.05);
    grp.rotation.y = yaw;

    const ringMat = new THREE.MeshBasicMaterial({ color: isFinisher ? 0xffe46b : 0x5ceeff, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const coneMat = new THREE.MeshBasicMaterial({ color: 0x24c6ff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.36, 24), ringMat);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.20, 20), ring2Mat);
    ring2.position.z = 0.28;
    const flareCone = new THREE.Mesh(new THREE.ConeGeometry(isFinisher ? 0.95 : 0.56, isFinisher ? 2.4 : 1.45, 12, 1, true), coneMat);
    flareCone.rotation.x = Math.PI / 2; flareCone.position.z = isFinisher ? 1.15 : 0.68;
    grp.add(flareCone, ring1, ring2);

    this.flashLight(grp.position, isFinisher ? 0xffe46b : 0x38d8ff, isFinisher ? 7.5 : 4.2, 0.16);
    this.addEffect(grp, isFinisher ? 0.32 : 0.22, (p, dt) => {
      const sc = 0.55 + easeOutQuad(p) * (isFinisher ? 2.6 : 1.75);
      ring1.scale.setScalar(sc);
      ring2.scale.setScalar(sc * 0.85);
      ring2.position.z += dt * 4.5;
      flareCone.scale.set(1 + p * 0.4, 1 + p * 0.3, 1 + p * 0.4);
      const fade = 1 - p;
      ringMat.opacity = fade * 0.94;
      ring2Mat.opacity = fade * 0.92;
      coneMat.opacity = fade * 0.62;
    });
  }

  spawnKiImpactRing(pos, heavy = false) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, Math.max(0.8, pos.y), pos.z);
    const matA = new THREE.MeshBasicMaterial({ color: heavy ? 0xffe46b : 0x42e8ff, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const matB = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(heavy ? 0.72 : 0.42, 12, 10), matB);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(heavy ? 0.88 : 0.52, 0.06, 6, 22), matA);
    ring.rotation.x = Math.PI * 0.38;
    const ring2 = ring.clone(); ring2.rotation.y = Math.PI * 0.5;
    grp.add(sphere, ring, ring2);
    this.flashLight(grp.position, heavy ? 0xffe46b : 0x42e8ff, heavy ? 8.5 : 4.5, 0.18);
    this.addEffect(grp, heavy ? 0.34 : 0.24, (p) => {
      const sc = 0.5 + easeOutQuad(p) * (heavy ? 2.6 : 1.75);
      ring.scale.setScalar(sc); ring2.scale.setScalar(sc * 0.92);
      sphere.scale.setScalar(Math.max(0.05, 1.2 - p * 1.1));
      matA.opacity = (1 - p) * 0.94; matB.opacity = (1 - p) * 0.96;
    });
  }

  // ==================== NEW v9 VFX: SOLARIS KI BEAM & GIANT SPIRIT BOMB, SASUKE AMATERASU & SUSANOO, CHRONOS BLACK HOLE & SUPERNOVA ====================
  spawnKiBeam(originPos, yaw, length = 18.0) {
    const grp = new THREE.Group();
    grp.position.set(originPos.x, originPos.y + 1.32, originPos.z);
    grp.rotation.y = yaw;
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
    const outerMat = new THREE.MeshBasicMaterial({ color: 0x28c7ff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, length, 12, 1, true), coreMat);
    core.rotation.x = Math.PI / 2; core.position.z = length * 0.5 + 0.8;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, length, 14, 1, true), outerMat);
    outer.rotation.x = Math.PI / 2; outer.position.z = length * 0.5 + 0.8;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 12), coreMat);
    muzzle.position.z = 1.0;
    const rings = [];
    for (let i = 0; i < 6; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.55 + (i % 2) * 0.35, 0.12, 6, 20), outerMat);
      r.position.z = 2.0 + i * (length / 6.5);
      grp.add(r); rings.push(r);
    }
    grp.add(outer, core, muzzle);
    this.flashLight(originPos, 0x42e8ff, 12.0, 0.45);
    this.addEffect(grp, 0.68, (p, dt) => {
      const pulse = 1.0 + Math.sin(p * 36) * 0.12;
      const fade = p < 0.65 ? 1.0 : (1 - (p - 0.65) / 0.35);
      outer.scale.set(pulse * fade, 1, pulse * fade);
      core.scale.set(fade, 1, fade);
      outerMat.opacity = fade * 0.84; coreMat.opacity = fade * 0.98;
      for (const r of rings) { r.position.z += dt * 14; r.rotation.z += dt * 8; }
    });
  }

  // SOLARIS ULTIMATE (R): CONDENSE 10-METER COLOSSAL SPIRIT BOMB OVERHEAD & HURL AT ENEMY!
  spawnSpiritBomb(casterPos, targetPos, chargeDelay = 0.72, impactDelay = 1.48) {
    const grp = new THREE.Group();
    const startP = new THREE.Vector3(casterPos.x, casterPos.y + 8.6, casterPos.z);
    const endP = new THREE.Vector3(targetPos.x, 1.2, targetPos.z);

    const sphereGrp = new THREE.Group();
    sphereGrp.position.copy(startP);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
    const midMat = new THREE.MeshBasicMaterial({ color: 0x24d2ff, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, depthWrite: false });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, wireframe: true, depthWrite: false });

    const core = new THREE.Mesh(new THREE.SphereGeometry(2.8, 22, 18), coreMat);
    const mid = new THREE.Mesh(new THREE.SphereGeometry(4.4, 22, 18), midMat);
    const aura = new THREE.Mesh(new THREE.IcosahedronGeometry(5.1, 2), auraMat);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.22, 8, 32), midMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(5.9, 0.16, 8, 32), auraMat);
    ring2.rotation.x = Math.PI / 2;
    sphereGrp.add(mid, core, aura, ring1, ring2);
    sphereGrp.scale.setScalar(0.08);
    grp.add(sphereGrp);

    // 22 Gathering Energy Motes pulled from across the entire arena into the giant Spirit Bomb!
    const motes = [];
    const moteMat = new THREE.MeshBasicMaterial({ color: 0x7ef5ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(this.geoOrb, moteMat);
      const a = Math.random() * Math.PI * 2;
      const r = 9.0 + Math.random() * 11.0;
      const sy = 0.5 + Math.random() * 12.0;
      m.position.set(startP.x + Math.cos(a) * r, sy, startP.z + Math.sin(a) * r);
      m.scale.setScalar(0.42);
      grp.add(m);
      motes.push({ m, sx: m.position.x, sy: m.position.y, sz: m.position.z });
    }

    this.spawnMagicCircle(targetPos, 'plasma', 12.0, 2.2);
    this.flashLight(startP, 0x38d8ff, 14.0, 0.8);

    let detonated = false;
    this.addEffect(grp, 2.55, (p, dt) => {
      const age = p * 2.55;
      aura.rotation.y += dt * 3.8; aura.rotation.x += dt * 2.2;
      ring1.rotation.z += dt * 4.5; ring2.rotation.y -= dt * 5.0;

      if (age < chargeDelay) {
        // Phase 1: Condense giant 10m Spirit Bomb pulling energy from all around!
        const t = easeOutQuad(age / chargeDelay);
        sphereGrp.scale.setScalar(0.12 + t * 0.96);
        for (const mt of motes) {
          mt.m.position.x = THREE.MathUtils.lerp(mt.sx, startP.x, t);
          mt.m.position.y = THREE.MathUtils.lerp(mt.sy, startP.y, t);
          mt.m.position.z = THREE.MathUtils.lerp(mt.sz, startP.z, t);
        }
        moteMat.opacity = (1 - t * 0.5) * 0.95;
      } else if (age < impactDelay) {
        // Phase 2: Hurl the colossal roaring Spirit Bomb straight into the enemy!
        const t = (age - chargeDelay) / Math.max(0.08, impactDelay - chargeDelay);
        const accel = t * t;
        sphereGrp.position.lerpVectors(startP, endP, accel);
        sphereGrp.scale.setScalar(1.08 + Math.sin(age * 24) * 0.06);
        moteMat.opacity = 0;
      } else {
        // Phase 3: CATACLYSMIC 18-METER SPIRIT BOMB DETONATION!
        if (!detonated) {
          detonated = true;
          this.spawnPlungeShockwave(targetPos, 'plasma', 16.5);
          this.spawnGroundCrater(targetPos, 'plasma', 13.5, 6.0);
          this.spawnWindGust(targetPos, 0, 'plasma', 5.2, true);
          this.flashLight(targetPos, 0x7ef5ff, 22.0, 0.72);
        }
        const f = Math.min(1, (age - impactDelay) / (2.55 - impactDelay));
        sphereGrp.position.copy(endP);
        sphereGrp.scale.setScalar(1.1 + f * 2.4);
        coreMat.opacity = (1 - f) * 0.96;
        midMat.opacity = (1 - f) * 0.80;
        auraMat.opacity = (1 - f) * 0.52;
      }
    });
  }

  // RENJI (SASUKE) I: PITCH-BLACK AMATERASU FLAMES WITH CRIMSON-VIOLET EDGES!
  spawnAmaterasuFlames(centerPos, radius = 4.6, duration = 4.5) {
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, 0.05, centerPos.z);
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x050208, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const baseDisc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24).rotateX(-Math.PI / 2), blackMat);
    const baseRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.88, radius * 1.06, 24).rotateX(-Math.PI / 2), edgeMat);
    baseRing.position.y = 0.03;
    grp.add(baseDisc, baseRing);
    const flames = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const r = Math.sqrt(Math.random()) * radius * 0.86;
      const h = 1.6 + Math.random() * 2.2;
      const fBlack = new THREE.Mesh(new THREE.ConeGeometry(0.42, h, 4), blackMat);
      fBlack.position.set(Math.cos(a) * r, h * 0.5, Math.sin(a) * r);
      const fRim = new THREE.Mesh(new THREE.ConeGeometry(0.54, h * 1.08, 4), edgeMat);
      fRim.position.copy(fBlack.position);
      grp.add(fRim, fBlack);
      flames.push({ fBlack, fRim, phase: Math.random() * 6, baseH: h });
    }
    this.addEffect(grp, duration, (p, dt) => {
      const t = p * duration;
      const fade = p < 0.82 ? 1.0 : (1 - (p - 0.82) / 0.18);
      blackMat.opacity = fade * 0.95; edgeMat.opacity = fade * 0.78;
      for (const fl of flames) {
        const sc = 0.82 + Math.sin(t * 14 + fl.phase) * 0.25;
        fl.fBlack.scale.set(1, sc, 1); fl.fRim.scale.set(1, sc, 1);
        fl.fBlack.rotation.y += dt * 3.0;
      }
    });
  }

  spawnSusanooAwakenBurst(originPos, yaw) {
    this.spawnMagicCircle(originPos, 'uchiha', 13.0, 2.2);
    this.spawnPlungeShockwave(originPos, 'uchiha', 14.5);
    this.spawnElementalZone(originPos, 'uchiha', 5.2, 'bolt');
    this.spawnSlash(new THREE.Vector3(originPos.x, originPos.y + 1.4, originPos.z), yaw, 'uchiha', 4.6, 0.18, true);
    this.flashLight(originPos, 0xc25cff, 18.0, 0.65);
  }

  spawnSusanooWingQuake(originPos, radius = 9.0) {
    this.spawnPlungeShockwave(originPos, 'uchiha', radius);
    this.spawnWindGust(originPos, 0, 'uchiha', 4.0, true);
    this.spawnGroundCrater(originPos, 'uchiha', radius * 0.85, 3.8);
    this.flashLight(originPos, 0xd078ff, 14.0, 0.45);
  }

  // CHRONOS U: SPINNING 3D EVENT-HORIZON BLACK HOLE!
  spawnBlackHole(centerPos, radius = 5.8, duration = 2.6) {
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, 1.8, centerPos.z);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 14), new THREE.MeshBasicMaterial({ color: 0x03030a }));
    const discMat = new THREE.MeshBasicMaterial({ color: 0x52d8ff, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.RingGeometry(1.35, radius * 0.86, 32), discMat);
    disc.rotation.x = Math.PI * 0.42;
    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 8, 28), goldMat);
    goldRing.rotation.x = Math.PI * 0.35;
    grp.add(core, disc, goldRing);
    this.spawnMagicCircle(centerPos, 'cosmos', radius, duration);
    let popped = false;
    this.addEffect(grp, duration, (p, dt) => {
      disc.rotation.z += dt * 7.5;
      goldRing.rotation.z -= dt * 5.0;
      const sc = p < 0.85 ? (0.4 + Math.min(1, p * 4) * 0.65) : (1.05 - (p - 0.85) * 5.5);
      grp.scale.setScalar(Math.max(0.05, sc));
      if (p >= 0.90 && !popped) {
        popped = true;
        this.spawnPlungeShockwave(centerPos, 'cosmos', radius * 1.25);
        this.flashLight(centerPos, 0x6ceeff, 14.0, 0.42);
      }
    });
  }

  // CHRONOS I: GOLDEN CELESTIAL TIME-REWIND CLOCK FACE!
  spawnTimeClockRewind(pos) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.08, pos.z);
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x5ce8ff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const face = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.3, 32).rotateX(-Math.PI / 2), goldMat);
    const inner = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 24).rotateX(-Math.PI / 2), cyanMat);
    const handLong = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 2.7), goldMat); handLong.position.z = -1.2;
    const handShort = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 1.7), cyanMat); handShort.position.z = -0.75;
    const handGrp1 = new THREE.Group(); handGrp1.add(handLong);
    const handGrp2 = new THREE.Group(); handGrp2.add(handShort);
    grp.add(face, inner, handGrp1, handGrp2);
    this.addEffect(grp, 1.15, (p, dt) => {
      handGrp1.rotation.y += dt * 14.0; // Spins counter-clockwise rewinding time!
      handGrp2.rotation.y += dt * 5.2;
      const fade = 1 - p;
      goldMat.opacity = fade * 0.92; cyanMat.opacity = fade * 0.82;
    });
  }

  // CHRONOS ULTIMATE (R): 18-METER GALAXY SUPERNOVA COLLAPSE!
  spawnSupernova(centerPos) {
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, 7.2, centerPos.z);
    const galMat = new THREE.MeshBasicMaterial({ map: this.texCircle, color: 0x52c4ff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe266, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
    const galaxy = new THREE.Mesh(this.geoPlane, galMat);
    galaxy.rotation.x = -Math.PI / 2; galaxy.scale.setScalar(18.0);
    const starCore = new THREE.Mesh(new THREE.SphereGeometry(1.8, 18, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending }));
    const planets = [];
    for (let i = 0; i < 6; i++) {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42 + (i % 2) * 0.22, 10, 8), i % 2 === 0 ? goldMat : galMat);
      grp.add(pMesh);
      planets.push({ m: pMesh, a: (i / 6) * Math.PI * 2, r: 3.8 + i * 1.15 });
    }
    grp.add(galaxy, starCore);
    this.spawnMagicCircle(centerPos, 'cosmos', 13.0, 2.2);
    let boom = false;
    this.addEffect(grp, 2.2, (p, dt) => {
      galaxy.rotation.z += dt * 4.5;
      const pull = p < 0.48 ? (1 - p * 1.8) : 0.1;
      for (const pl of planets) {
        pl.a += dt * (4.0 + p * 8.0);
        const rr = Math.max(0.2, pl.r * pull);
        pl.m.position.set(Math.cos(pl.a) * rr, Math.sin(pl.a * 2) * 0.6, Math.sin(pl.a) * rr);
      }
      if (p >= 0.48 && !boom) {
        boom = true;
        this.spawnPlungeShockwave(centerPos, 'cosmos', 15.5);
        this.spawnGroundCrater(centerPos, 'cosmos', 12.5, 5.5);
        this.flashLight(centerPos, 0x8ef5ff, 20.0, 0.68);
      }
      if (p >= 0.48) {
        const f = (p - 0.48) / 0.52;
        starCore.scale.setScalar(1.0 + f * 5.2);
        starCore.material.opacity = (1 - f) * 0.96;
        galMat.opacity = (1 - f) * 0.92;
      }
    });
  }

  // ==================== HERO #12 GOJO SATORU (JJK) VFX: LAPSE BLUE, REVERSAL RED, LIMITLESS INFINITY & HOLLOW PURPLE ====================
  spawnGojoBlue(centerPos, radius = 5.8, duration = 2.4) {
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, 1.85, centerPos.z);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x0f8cff, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.75, 18, 14), blueMat);
    const vortexMat = new THREE.MeshBasicMaterial({ color: 0x5ceeff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(1.8, radius * 0.85, 28), vortexMat); ring1.rotation.x = Math.PI * 0.44;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.12, 6, 24), vortexMat); ring2.rotation.y = 0.7;
    grp.add(shell, core, ring1, ring2);
    this.spawnMagicCircle(centerPos, 'plasma', radius, duration);
    this.flashLight(centerPos, 0x24a8ff, 14.0, 0.5);
    let popped = false;
    this.addEffect(grp, duration, (p, dt) => {
      ring1.rotation.z += dt * 9.0; ring2.rotation.x += dt * 6.5;
      const sc = p < 0.84 ? (0.35 + Math.min(1, p * 4) * 0.75) : (1.1 - (p - 0.84) * 5.8);
      grp.scale.setScalar(Math.max(0.05, sc));
      if (p >= 0.88 && !popped) {
        popped = true;
        this.spawnPlungeShockwave(centerPos, 'plasma', radius * 1.2);
      }
    });
  }

  spawnGojoRed(originPos, yaw, length = 16.5) {
    const grp = new THREE.Group();
    grp.position.set(originPos.x, originPos.y + 1.35, originPos.z);
    grp.rotation.y = yaw;
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1e42, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), coreMat); orb.position.z = 1.2;
    const orbRed = new THREE.Mesh(new THREE.SphereGeometry(1.65, 16, 12), redMat); orbRed.position.z = 1.2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4, length, 16, 1, true), redMat);
    cone.rotation.x = -Math.PI / 2; cone.position.z = length * 0.5 + 1.2;
    const rings = [];
    for (let i = 0; i < 5; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.2 + i * 0.55, 0.12, 6, 20), redMat);
      r.position.z = 1.8 + i * 2.6;
      grp.add(r); rings.push(r);
    }
    grp.add(cone, orbRed, orb);
    this.flashLight(originPos, 0xff2244, 16.0, 0.45);
    this.addEffect(grp, 0.62, (p, dt) => {
      const fade = 1 - p;
      redMat.opacity = fade * 0.86; coreMat.opacity = fade * 0.98;
      cone.scale.set(0.6 + p * 0.9, 1, 0.6 + p * 0.9);
      for (const r of rings) { r.position.z += dt * 16; r.scale.setScalar(1 + p * 0.7); }
    });
  }

  // GOJO NEW U SKILL: JJK BLACK FLASH (HẮC THIỂM!) — Jagged Pitch-Black & Blazing Crimson Lightning Impact Explosion!
  spawnBlackFlashImpact(pos) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.35, pos.z);
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x050208, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1638, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });

    const coreBlack = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), blackMat);
    const coreRed = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 1), redMat);
    const ringRed = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.14, 6, 24), redMat);
    const ringWhite = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 24), whiteMat);
    grp.add(coreRed, coreBlack, ringRed, ringWhite);

    // 10 Jagged Black-Red Lightning Spikes exploding radially like JJK Black Flash!
    const bolts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bBlack = new THREE.Mesh(new THREE.ConeGeometry(0.20, 4.6, 4), blackMat);
      const bRed = new THREE.Mesh(new THREE.ConeGeometry(0.32, 5.1, 4), redMat);
      const sub = new THREE.Group();
      sub.rotation.z = a;
      sub.rotation.x = (Math.random() - 0.5) * 0.9;
      bBlack.position.y = 2.4; bRed.position.y = 2.55;
      sub.add(bRed, bBlack);
      grp.add(sub);
      bolts.push(sub);
    }

    this.flashLight(grp.position, 0xff1a3c, 22.0, 0.42);
    this.spawnPlungeShockwave(new THREE.Vector3(pos.x, 0.08, pos.z), 'blood', 7.2);
    this.addEffect(grp, 0.58, (p, dt) => {
      const sc = 0.55 + easeOutQuad(p) * 2.1;
      ringRed.scale.setScalar(sc); ringWhite.scale.setScalar(sc * 0.9);
      ringRed.rotation.x += dt * 9; ringWhite.rotation.y -= dt * 11;
      for (const b of bolts) b.scale.set(1 - p * 0.4, 0.6 + p * 1.1, 1 - p * 0.4);
      const fade = p < 0.4 ? 1.0 : (1 - (p - 0.4) / 0.6);
      blackMat.opacity = fade * 0.98; redMat.opacity = fade * 0.96; whiteMat.opacity = fade * 0.98;
    });
  }

  // GOJO ULTIMATE (R) UPGRADED: FULL-MAP 65-METER HOLLOW PURPLE ERASURE SPHERE (HITS ANYWHERE ON THE MAP!)
  spawnGojoHollowPurple(originPos, yaw, fuseDelay = 0.72, travelDur = 1.65) {
    const grp = new THREE.Group();
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const startP = new THREE.Vector3(originPos.x + dx * 2.8, originPos.y + 3.6, originPos.z + dz * 2.8);
    // Flies a colossal 65 METERS — crosses the ENTIRE arena edge-to-edge from any position!
    const endP = new THREE.Vector3(originPos.x + dx * 65.0, originPos.y + 3.6, originPos.z + dz * 65.0);

    const blueOrb = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1e9eff, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false }));
    const redOrb = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff2248, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false }));
    grp.add(blueOrb, redOrb);

    // Colossal 10-Meter Hollow Purple Erasure Sphere + Blazing Full-Map Beam Corridor!
    const purpGrp = new THREE.Group();
    purpGrp.position.copy(startP);
    const pCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pMidMat = new THREE.MeshBasicMaterial({ color: 0x9b2bff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pWireMat = new THREE.MeshBasicMaterial({ color: 0xdf9cff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, wireframe: true, depthWrite: false });
    const pCore = new THREE.Mesh(new THREE.SphereGeometry(3.0, 20, 16), pCoreMat);
    const pMid = new THREE.Mesh(new THREE.SphereGeometry(4.8, 20, 16), pMidMat);
    const pWire = new THREE.Mesh(new THREE.IcosahedronGeometry(5.4, 2), pWireMat);
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.25, 8, 32), pMidMat);
    purpGrp.add(pMid, pCore, pWire, pRing);
    purpGrp.scale.setScalar(0.1);
    grp.add(purpGrp);

    // Full-Map Purple Ground Scorch Trail Stretching 65m Ahead!
    const trailMat = new THREE.MeshBasicMaterial({ color: 0xa64dff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const trailBeam = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 65.0), trailMat);
    trailBeam.rotation.x = -Math.PI / 2;
    trailBeam.rotation.z = -yaw;
    trailBeam.position.set(originPos.x + dx * 33.5, 0.14, originPos.z + dz * 33.5);
    grp.add(trailBeam);

    this.spawnMagicCircle(originPos, 'infinity', 16.0, 2.5);
    this.flashLight(startP, 0xb85cff, 24.0, 1.0);

    let fired = false;
    let wakeAccum = 0;
    const totalDur = fuseDelay + travelDur + 0.50;
    this.addEffect(grp, totalDur, (p, dt) => {
      const age = p * totalDur;
      pWire.rotation.y += dt * 7.5; pWire.rotation.x += dt * 4.5; pRing.rotation.z += dt * 9.5;

      if (age < fuseDelay) {
        const t = age / fuseDelay;
        const sep = (1 - t) * 4.4;
        const ang = t * Math.PI * 3.8;
        const px = -dz, pz = dx;
        blueOrb.position.set(startP.x + px * Math.cos(ang) * sep, startP.y + Math.sin(ang) * sep * 0.45, startP.z + pz * Math.cos(ang) * sep);
        redOrb.position.set(startP.x - px * Math.cos(ang) * sep, startP.y - Math.sin(ang) * sep * 0.45, startP.z - pz * Math.cos(ang) * sep);
        blueOrb.visible = true; redOrb.visible = true;
      } else {
        blueOrb.visible = false; redOrb.visible = false;
        if (!fired) {
          fired = true;
          this.spawnPlungeShockwave(new THREE.Vector3(startP.x, 0.1, startP.z), 'infinity', 14.0);
          this.flashLight(startP, 0xbf6bff, 28.0, 0.85);
        }
        const flyT = Math.min(1, (age - fuseDelay) / travelDur);
        purpGrp.position.lerpVectors(startP, endP, flyT);
        // Periodic ground shockwaves tearing across the whole arena beneath Hollow Purple!
        wakeAccum += dt;
        if (flyT < 0.92 && wakeAccum >= 0.22) {
          wakeAccum = 0;
          this.spawnPlungeShockwave(new THREE.Vector3(purpGrp.position.x, 0.1, purpGrp.position.z), 'infinity', 7.2);
        }
        const fade = age < fuseDelay + travelDur ? 1.0 : Math.max(0, 1 - (age - fuseDelay - travelDur) / 0.50);
        purpGrp.scale.setScalar((0.82 + Math.min(1, flyT * 4) * 0.34) * (0.4 + fade * 0.6));
        pCoreMat.opacity = fade * 0.98; pMidMat.opacity = fade * 0.88; pWireMat.opacity = fade * 0.74;
        trailMat.opacity = fade * 0.48;
      }
    });
  }

  // Crisp Directional Teleport Flash-Step Afterimage Trail!
  spawnAfterimageFlash(fromPos, toPos, elementId) {
    this.spawnTeleportBlink(fromPos, toPos, elementId, true);
    const mid = new THREE.Vector3().lerpVectors(fromPos, toPos, 0.5);
    this.spawnPhantomClone(mid, Math.atan2(toPos.x - fromPos.x, toPos.z - fromPos.z), elementId, 0.48);
  }

  spawnInfinityDeflect(pos) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.25, pos.z);
    const mat = new THREE.MeshBasicMaterial({ color: 0x6ceeff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.92, 6), mat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.045, 6, 20), new THREE.MeshBasicMaterial({ color: 0xa855ff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending }));
    grp.add(ring, ring2);
    this.flashLight(grp.position, 0x5ceeff, 8.0, 0.22);
    this.addEffect(grp, 0.34, (p, dt) => {
      ring.rotation.z += dt * 7; ring2.rotation.x += dt * 8;
      const sc = 0.7 + easeOutQuad(p) * 1.4;
      grp.scale.setScalar(sc);
      mat.opacity = (1 - p) * 0.92;
      ring2.material.opacity = (1 - p) * 0.88;
    });
  }

  // TOJI FUSHIGURO: SUPERSONIC TAIJUTSU STRIKES (Hits 1-3) + INVERTED SPEAR OF HEAVEN CLEAVE (Hit 4)!
  spawnTojiStrike(pos, yaw, step = 0) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    const grp = new THREE.Group();
    grp.position.set(pos.x + dx * 1.45, pos.y + 1.24, pos.z + dz * 1.45);
    grp.rotation.y = yaw;

    const crimMat = new THREE.MeshBasicMaterial({ color: 0xff1e44, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x09050a, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    const steelMat = new THREE.MeshBasicMaterial({ color: 0xf2f7ff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    if (step < 3) {
      // Supersonic Air-Pressure Fist / Kick Shockwave Cone + Black-Crimson Speed Lines!
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.76 + step * 0.14, 2.4 + step * 0.4, 14, 1, true), steelMat);
      cone.rotation.x = Math.PI / 2; cone.position.z = 0.85;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78 + step * 0.16, 0.08, 6, 20), crimMat);
      grp.add(cone, ring);
      this.flashLight(grp.position, 0xff2b4f, 9.0, 0.16);
      this.addEffect(grp, 0.24, (p) => {
        const sc = 0.7 + easeOutQuad(p) * 1.35;
        cone.scale.set(sc, 0.8 + p * 0.7, sc);
        ring.scale.setScalar(sc * 1.2);
        ring.position.z = p * 1.1;
        crimMat.opacity = (1 - p) * 0.94; steelMat.opacity = (1 - p) * 0.96;
      });
    } else {
      // Hit 4: INVERTED SPEAR OF HEAVEN Twin-Prong Crimson-Black Dimensional Cleave!
      const arcOuter = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.18, 6, 32, Math.PI * 1.35), crimMat);
      arcOuter.rotation.set(Math.PI * 0.42, 0, -0.6);
      const arcBlack = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.12, 6, 28, Math.PI * 1.25), blackMat);
      arcBlack.rotation.set(Math.PI * 0.42, 0, -0.6);
      const arcEdge = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.06, 6, 32, Math.PI * 1.25), steelMat);
      arcEdge.rotation.set(Math.PI * 0.42, 0, -0.6);
      grp.add(arcOuter, arcBlack, arcEdge);
      this.flashLight(grp.position, 0xff1e44, 16.0, 0.26);
      this.addEffect(grp, 0.34, (p, dt) => {
        grp.rotation.y += dt * 7.5;
        const sc = 0.75 + easeOutQuad(p) * 0.75;
        grp.scale.setScalar(sc);
        crimMat.opacity = (1 - p) * 0.94; blackMat.opacity = (1 - p) * 0.92; steelMat.opacity = (1 - p) * 0.98;
      });
    }
  }

  // TOJI SKILL I: CHAIN OF A THOUSAND MILES (Vạn Lý Xích 16m 3D Metallic Chain + Inverted Spear Impact!)
  spawnTojiChainWhip(fromPos, toPos) {
    const grp = new THREE.Group();
    const a = new THREE.Vector3(fromPos.x, fromPos.y + 1.22, fromPos.z);
    const b = new THREE.Vector3(toPos.x, toPos.y + 1.15, toPos.z);
    const dist = Math.max(1.0, a.distanceTo(b));
    const linkCount = Math.min(22, Math.max(6, Math.round(dist * 1.35)));
    const chainMat = new THREE.MeshBasicMaterial({ color: 0xe6eef8, transparent: true, opacity: 0.96, depthWrite: false });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff2248, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false });
    const linkGeo = new THREE.TorusGeometry(0.14, 0.036, 6, 10);
    const links = [];
    for (let i = 0; i < linkCount; i++) {
      const m = new THREE.Mesh(linkGeo, i % 3 === 0 ? glowMat : chainMat);
      const t = i / (linkCount - 1);
      m.position.lerpVectors(a, b, t);
      m.lookAt(b);
      if (i % 2 === 1) m.rotation.z += Math.PI * 0.5;
      grp.add(m);
      links.push({ m, t });
    }
    const tipImpact = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 6, 22), glowMat);
    tipImpact.position.copy(b); tipImpact.lookAt(a);
    grp.add(tipImpact);
    this.flashLight(b, 0xff264a, 14.0, 0.28);
    this.addEffect(grp, 0.44, (p) => {
      const extend = Math.min(1, p * 4.5);
      for (const l of links) {
        l.m.position.lerpVectors(a, b, l.t * extend);
        l.m.position.y += Math.sin(l.t * Math.PI * 3 + p * 18) * 0.12 * (1 - p);
      }
      tipImpact.scale.setScalar(0.5 + easeOutQuad(p) * 1.6);
      const fade = p < 0.55 ? 1.0 : (1 - (p - 0.55) / 0.45);
      chainMat.opacity = fade * 0.96; glowMat.opacity = fade * 0.90;
    });
  }

  // TOJI ULTIMATE (R): HEAVENLY RESTRICTION 7-BEAT SUPERSONIC RAMPAGE (7 Blinding Speed-Lines Tearing Arena!)
  spawnTojiRampageUltimate(centerPos, yaw) {
    this.spawnMagicCircle(centerPos, 'cursed', 12.5, 1.8);
    this.spawnGroundCrater(centerPos, 'cursed', 9.5, 5.2);
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y + 1.4, centerPos.z);

    const crimMat = new THREE.MeshBasicMaterial({ color: 0xff1a40, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x06030a, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    const streaks = [];
    for (let i = 0; i < 7; i++) {
      const sub = new THREE.Group();
      const ang = yaw + (i / 7) * Math.PI * 2 + 0.3;
      sub.rotation.y = ang;
      sub.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.14);
      sub.position.y = (i % 3) * 0.7 - 0.4;
      const sOuter = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 0.52), crimMat);
      const sBlack = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 0.24), blackMat);
      const sCore = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 0.10), whiteMat);
      sub.add(sOuter, sBlack, sCore);
      sub.scale.set(0.01, 1, 1);
      grp.add(sub);
      streaks.push({ sub, start: i * 0.085 });
    }

    let boom = false;
    this.flashLight(grp.position, 0xff1a40, 24.0, 0.65);
    this.addEffect(grp, 1.35, (p) => {
      for (const st of streaks) {
        const lp = clamp01((p - st.start) * 5.0);
        st.sub.scale.set(Math.max(0.01, lp * 1.15), 1 + (1 - lp) * 0.4, 1);
      }
      if (p >= 0.64 && !boom) {
        boom = true;
        this.spawnBlackFlashImpact(centerPos);
        this.spawnPlungeShockwave(centerPos, 'cursed', 11.0);
      }
      const fade = p < 0.72 ? 1.0 : (1 - (p - 0.72) / 0.28);
      crimMat.opacity = fade * 0.96; blackMat.opacity = fade * 0.94; whiteMat.opacity = fade * 0.98;
    });
  }

  // GOJO 4-HIT HAND-TO-HAND TAIJUTSU COMBO VFX (ZERO generic sword slashes — pure JJK martial-arts shockwaves & Black Flash!)
  spawnGojoTaijutsuStrike(pos, yaw, step = 0) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    const px = -dz, pz = dx;
    const grp = new THREE.Group();
    grp.position.set(pos.x + dx * 1.45, pos.y + 1.28, pos.z + dz * 1.45);
    grp.rotation.y = yaw;

    const blueMat = new THREE.MeshBasicMaterial({ color: 0x24a8ff, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2248, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    if (step === 0) {
      // Hit 1: Crisp Electric-Blue Open-Palm Sonic Shockwave Cone + Pressure Rings!
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.5, 16, 1, true), blueMat);
      cone.rotation.x = Math.PI / 2; cone.position.z = 0.85;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.085, 6, 24), whiteMat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 6, 24), blueMat);
      ring2.position.z = 0.55;
      grp.add(cone, ring, ring2);
      this.flashLight(grp.position, 0x2ab4ff, 11.0, 0.20);
      this.addEffect(grp, 0.30, (p) => {
        const sc = 0.65 + easeOutQuad(p) * 1.35;
        cone.scale.set(sc, 0.8 + p * 0.7, sc);
        ring.scale.setScalar(sc * 1.1); ring2.scale.setScalar(sc * 1.35);
        ring2.position.z = 0.55 + p * 1.25;
        blueMat.opacity = (1 - p) * 0.94; whiteMat.opacity = (1 - p) * 0.98;
      });
    } else if (step === 1) {
      // Hit 2: Blistering Triple Alternating Blue/Red Cursed-Energy Fist Flurry Rings!
      const bursts = [];
      const offsets = [[-0.55, 0.14, 0.25, blueMat], [0.55, -0.05, 0.75, redMat], [-0.25, 0.22, 1.25, blueMat]];
      for (const [ox, oy, oz, mat] of offsets) {
        const sub = new THREE.Group();
        sub.position.set(ox, oy, oz);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 6, 20), mat);
        const r2 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.5, 12, 1, true), mat);
        r2.rotation.x = Math.PI / 2; r2.position.z = 0.45;
        const flash = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), whiteMat);
        sub.add(r1, r2, flash);
        grp.add(sub);
        bursts.push(sub);
      }
      this.flashLight(grp.position, 0x80b8ff, 13.0, 0.24);
      this.addEffect(grp, 0.34, (p) => {
        bursts.forEach((b, i) => {
          const lp = Math.max(0, Math.min(1, (p - i * 0.14) / 0.72));
          b.visible = lp > 0;
          b.scale.setScalar(0.55 + easeOutQuad(lp) * 1.25);
          b.position.z += lp * 0.06;
        });
        blueMat.opacity = (1 - p) * 0.94; redMat.opacity = (1 - p) * 0.94; whiteMat.opacity = (1 - p) * 0.96;
      });
    } else if (step === 2) {
      // Hit 3: Sweeping 360° Electric-Blue & Crimson Spinning Roundhouse Wind-Kick Arc!
      grp.position.set(pos.x, pos.y + 1.18, pos.z);
      const kickArc1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.16, 6, 36, Math.PI * 1.65), blueMat);
      kickArc1.rotation.x = Math.PI / 2;
      const kickArc2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.09, 6, 32, Math.PI * 1.45), redMat);
      kickArc2.rotation.x = Math.PI / 2; kickArc2.rotation.z = 0.4;
      const kickCore = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.06, 6, 36, Math.PI * 1.55), whiteMat);
      kickCore.rotation.x = Math.PI / 2;
      grp.add(kickArc1, kickArc2, kickCore);
      this.flashLight(grp.position, 0x48c4ff, 14.0, 0.26);
      this.addEffect(grp, 0.36, (p, dt) => {
        grp.rotation.y += dt * 16.5;
        const sc = 0.75 + easeOutQuad(p) * 0.65;
        grp.scale.set(sc, 1.0, sc);
        blueMat.opacity = (1 - p) * 0.94; redMat.opacity = (1 - p) * 0.92; whiteMat.opacity = (1 - p) * 0.98;
      });
    } else {
      // Hit 4 (Finisher): FULL JJK BLACK FLASH (⚡ HẮC THIỂM!) Pitch-Black & Crimson Lightning Gut-Punch Explosion!
      const impactPos = new THREE.Vector3(pos.x + dx * 2.15, pos.y + 1.18, pos.z + dz * 2.15);
      this.spawnBlackFlashImpact(impactPos);
      // Forward shockwave blast cone bursting behind the target!
      const blastCone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.2, 18, 1, true), redMat);
      blastCone.rotation.x = Math.PI / 2; blastCone.position.z = 1.65;
      const blastRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 6, 26), whiteMat);
      blastRing.position.z = 0.95;
      grp.add(blastCone, blastRing);
      this.addEffect(grp, 0.40, (p) => {
        const sc = 0.7 + easeOutQuad(p) * 1.55;
        blastCone.scale.set(sc, 0.8 + p * 0.9, sc);
        blastRing.scale.setScalar(sc * 1.25);
        blastRing.position.z = 0.95 + p * 2.2;
        redMat.opacity = (1 - p) * 0.94; whiteMat.opacity = (1 - p) * 0.98;
      });
    }
    void px; void pz;
  }

  spawnRedImpactBurst(pos) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, Math.max(1.0, pos.y), pos.z);
    const rMat = new THREE.MeshBasicMaterial({ color: 0xff1c40, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), wMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 6, 24), rMat); ring.rotation.x = Math.PI * 0.42;
    const ring2 = ring.clone(); ring2.rotation.y = Math.PI * 0.5;
    grp.add(sph, ring, ring2);
    this.flashLight(grp.position, 0xff2244, 14.0, 0.28);
    this.addEffect(grp, 0.40, (p) => {
      const sc = 0.6 + easeOutQuad(p) * 3.1;
      ring.scale.setScalar(sc); ring2.scale.setScalar(sc * 0.9);
      sph.scale.setScalar(Math.max(0.06, 1.4 - p * 1.3));
      rMat.opacity = (1 - p) * 0.94; wMat.opacity = (1 - p) * 0.96;
    });
  }

  // ==================== RYOMEN SUKUNA (JJK) SIGNATURE VFX ====================
  spawnSukunaDismantle(origin, yaw, range = 22.0) {
    const grp = new THREE.Group();
    grp.position.set(origin.x, origin.y + 1.25, origin.z);
    grp.rotation.y = yaw;
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1a38, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffeef2, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const blades = [];
    for (let i = 0; i < 5; i++) {
      const bGrp = new THREE.Group();
      const sOuter = new THREE.Mesh(new THREE.PlaneGeometry(3.6 + (i % 2) * 1.2, 0.28), redMat);
      const sCore = new THREE.Mesh(new THREE.PlaneGeometry(3.8 + (i % 2) * 1.2, 0.09), whiteMat);
      bGrp.add(sOuter, sCore);
      bGrp.position.set((i - 2) * 0.55, (i % 3 - 1) * 0.42, 1.2 + i * 0.8);
      bGrp.rotation.z = (i % 2 === 0 ? 0.55 : -0.55) + (i - 2) * 0.16;
      grp.add(bGrp);
      blades.push({ g: bGrp, speed: range * (2.2 + i * 0.14) });
    }
    this.flashLight(grp.position, 0xff2244, 14.0, 0.26);
    this.addEffect(grp, 0.44, (p, dt) => {
      for (const b of blades) {
        b.g.position.z += b.speed * dt;
        b.g.scale.x = 1.0 + p * 0.85;
      }
      redMat.opacity = (1 - p) * 0.94;
      whiteMat.opacity = (1 - p) * 0.98;
    });
  }

  spawnSukunaCleave(targetPos) {
    const grp = new THREE.Group();
    grp.position.set(targetPos.x, targetPos.y + 1.35, targetPos.z);
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1632, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x1a0208, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const cuts = [];
    for (let i = 0; i < 10; i++) {
      const cut = new THREE.Mesh(new THREE.PlaneGeometry(4.8, i % 3 === 0 ? 0.12 : 0.22), i % 3 === 0 ? whiteMat : (i % 2 === 0 ? redMat : darkMat));
      cut.rotation.set((i * 0.72) % Math.PI, (i * 1.15) % Math.PI, (i * 0.94) % Math.PI);
      grp.add(cut);
      cuts.push(cut);
    }
    const burstRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 2.8, 28), redMat);
    burstRing.rotation.x = -Math.PI / 2; burstRing.position.y = -1.2;
    grp.add(burstRing);
    this.flashLight(grp.position, 0xff1a38, 16.0, 0.30);
    this.addEffect(grp, 0.48, (p) => {
      const sc = 0.5 + easeOutQuad(p) * 1.35;
      for (let i = 0; i < cuts.length; i++) {
        cuts[i].scale.set(sc, 1.0 - p * 0.65, 1.0);
      }
      burstRing.scale.setScalar(0.7 + easeOutQuad(p) * 2.2);
      redMat.opacity = (1 - p) * 0.96;
      darkMat.opacity = (1 - p) * 0.88;
      whiteMat.opacity = (1 - p) * 0.98;
    });
  }

  spawnSukunaFuga(origin, targetPos, yaw) {
    // Blazing "Khai" Fire Arrow -> Colossal 18m Thermobaric Flame Pillar Explosion!
    const dist = Math.max(4, Math.hypot(targetPos.x - origin.x, targetPos.z - origin.z));
    const arrowGrp = new THREE.Group();
    arrowGrp.position.set(origin.x, origin.y + 1.55, origin.z);
    arrowGrp.rotation.y = yaw;
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff6a18, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff4c2, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 5.2, 10), coreMat);
    shaft.rotation.x = Math.PI / 2;
    const halo = new THREE.Mesh(new THREE.ConeGeometry(0.85, 6.2, 14, 1, true), fireMat);
    halo.rotation.x = -Math.PI / 2;
    arrowGrp.add(shaft, halo);
    let exploded = false;
    this.flashLight(arrowGrp.position, 0xff7a22, 16.0, 0.35);
    this.addEffect(arrowGrp, 0.36, (p) => {
      const t = Math.min(1, p * 1.15);
      arrowGrp.position.set(
        origin.x + (targetPos.x - origin.x) * t,
        origin.y + 1.55,
        origin.z + (targetPos.z - origin.z) * t
      );
      halo.rotation.z += 0.32;
      if (p >= 0.72 && !exploded) {
        exploded = true;
        // Colossal 18-meter Fuga Thermobaric Flame Pillar!
        this.spawnGroundCrater(targetPos, 'pyro', 10.5, 5.5);
        const colGrp = new THREE.Group();
        colGrp.position.set(targetPos.x, targetPos.y, targetPos.z);
        const pOuterMat = new THREE.MeshBasicMaterial({ color: 0xff4512, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
        const pCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff2b2, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 4.2, 22.0, 22, 1, true), pOuterMat);
        pillar.position.y = 11.0;
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 22.0, 16, 1, true), pCoreMat);
        inner.position.y = 11.0;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(6.8, 18, 14), pOuterMat);
        dome.position.y = 1.0;
        colGrp.add(pillar, inner, dome);
        this.flashLight(new THREE.Vector3(targetPos.x, targetPos.y + 4, targetPos.z), 0xff6a18, 26.0, 0.75);
        this.addEffect(colGrp, 1.15, (ep, dt) => {
          pillar.rotation.y += dt * 4.5;
          inner.rotation.y -= dt * 6.0;
          const sc = 0.55 + easeOutQuad(Math.min(1, ep * 1.8)) * 1.15;
          pillar.scale.set(sc, 1.0 + ep * 0.25, sc);
          dome.scale.setScalar(0.6 + easeOutQuad(ep) * 1.55);
          const a = ep < 0.55 ? 1.0 : (1 - (ep - 0.55) / 0.45);
          pOuterMat.opacity = a * 0.88;
          pCoreMat.opacity = a * 0.95;
        });
      }
      fireMat.opacity = (1 - p) * 0.96;
      coreMat.opacity = (1 - p) * 0.98;
    });
    void dist;
  }

  spawnMalevolentShrineDomain(centerPos, radius = 22.0) {
    // DOMAIN EXPANSION: MALEVOLENT SHRINE (PHỤC MA NGỰ TRÙ TỬ) — 22m Crimson Domain + 24 Relentless Spatial Slashes!
    this.spawnMagicCircle(centerPos, 'shrine', radius, 4.2);
    this.spawnGroundCrater(centerPos, 'shrine', radius * 0.65, 5.8);
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y, centerPos.z);
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1632, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfff0f4, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const slashes = [];
    for (let i = 0; i < 20; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(8.5 + (i % 4) * 3.5, i % 3 === 0 ? 0.14 : 0.26), i % 3 === 0 ? whiteMat : redMat);
      const a = (i / 20) * Math.PI * 2;
      const r = 2.0 + (i % 5) * (radius * 0.17);
      s.position.set(Math.cos(a) * r, 1.2 + (i % 4) * 1.9, Math.sin(a) * r);
      s.rotation.set((i * 0.8) % Math.PI, a + i * 0.5, (i * 1.1) % Math.PI);
      grp.add(s);
      slashes.push({ m: s, phase: i * 0.35 });
    }
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 12.0, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x990b1e, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    wall.position.y = 6.0;
    grp.add(wall);
    this.flashLight(new THREE.Vector3(centerPos.x, centerPos.y + 5, centerPos.z), 0xff1a38, 28.0, 1.1);
    this.addEffect(grp, 2.2, (p, dt) => {
      wall.rotation.y += dt * 1.2;
      for (const item of slashes) {
        const pulse = Math.abs(Math.sin(p * 18.0 + item.phase));
        item.m.scale.set(0.6 + pulse * 1.15, 0.4 + pulse * 0.9, 1);
      }
      const alpha = p < 0.72 ? 1.0 : (1 - (p - 0.72) / 0.28);
      redMat.opacity = alpha * 0.92;
      whiteMat.opacity = alpha * 0.96;
      wall.material.opacity = alpha * 0.26;
    });
  }

  // ==================== COLOSSAL BOSS MAHORAGA SIGNATURE VFX ====================
  spawnMahoragaCleave(origin, yaw) {
    const grp = new THREE.Group();
    grp.position.set(origin.x, origin.y + 2.6, origin.z);
    grp.rotation.y = yaw;
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.42, 6, 32, Math.PI * 1.15), goldMat);
    arc.rotation.x = Math.PI / 2; arc.rotation.z = -Math.PI * 0.58;
    const arcCore = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.16, 6, 32, Math.PI * 1.10), whiteMat);
    arcCore.rotation.copy(arc.rotation);
    grp.add(arc, arcCore);
    this.flashLight(grp.position, 0xffd858, 18.0, 0.34);
    this.addEffect(grp, 0.46, (p, dt) => {
      grp.position.x += Math.sin(yaw) * 18.0 * dt;
      grp.position.z += Math.cos(yaw) * 18.0 * dt;
      const sc = 0.8 + p * 0.75;
      grp.scale.set(sc, 1.0, sc);
      goldMat.opacity = (1 - p) * 0.94;
      whiteMat.opacity = (1 - p) * 0.98;
    });
  }

  spawnMahoragaSlam(centerPos, radius = 11.0) {
    this.spawnGroundCrater(centerPos, 'divine', radius, 4.8);
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y + 0.15, centerPos.z);
    const gMat = new THREE.MeshBasicMaterial({ color: 0xffd858, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, radius, 36), gMat);
    ring.rotation.x = -Math.PI / 2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.55, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: 0xfff2ba, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    grp.add(ring, dome);
    this.flashLight(new THREE.Vector3(centerPos.x, centerPos.y + 2.5, centerPos.z), 0xffdc66, 22.0, 0.45);
    this.addEffect(grp, 0.65, (p) => {
      ring.scale.setScalar(0.35 + easeOutQuad(p) * 1.15);
      dome.scale.setScalar(0.45 + easeOutQuad(p) * 1.35);
      gMat.opacity = (1 - p) * 0.92;
      dome.material.opacity = (1 - p) * 0.52;
    });
  }

  spawnMahoragaAdaptFlash(bossPos) {
    // ICONIC DHARMA WHEEL CLANK! Radiant Golden Adaptation Shockwave 7.2m above Mahoraga!
    const grp = new THREE.Group();
    grp.position.set(bossPos.x, bossPos.y + 7.2, bossPos.z);
    const gMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 4.4, 36), gMat);
    ring.rotation.x = -Math.PI / 2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 14.0, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a8, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = -3.0;
    grp.add(ring, beam);
    this.flashLight(grp.position, 0xffe060, 24.0, 0.55);
    this.addEffect(grp, 0.85, (p, dt) => {
      ring.rotation.z += dt * 4.5;
      ring.scale.setScalar(0.75 + easeOutQuad(p) * 2.4);
      gMat.opacity = (1 - p) * 0.96;
      beam.material.opacity = (1 - p) * 0.48;
    });
  }

  spawnMahoragaRampage(centerPos) {
    this.spawnMahoragaSlam(centerPos, 17.5);
    for (let i = 0; i < 8; i++) {
      this.spawnMahoragaCleave(centerPos, (i / 8) * Math.PI * 2);
    }
  }

  // ==================== CINEMATIC IMPACT SHOCKWAVE RING + BLOOM PARTICLE BURST ====================
  spawnImpactShockwaveBurst(pos, elementId = 'pyro', heavy = false) {
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, heavy ? 0.85 : 0.56, 24), ringMat);
    ring.rotation.x = Math.PI * 0.42;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.22, heavy ? 0.46 : 0.30, 20), coreMat);
    ring2.rotation.y = Math.PI * 0.5;
    grp.add(ring, ring2);
    const rays = [];
    const rayCount = heavy ? 10 : 6;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + Math.random() * 0.3;
      const elev = (Math.random() - 0.35) * 1.1;
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.11, heavy ? 1.45 : 0.92), i % 2 === 0 ? coreMat : ringMat);
      ray.position.set(Math.cos(a) * 0.35, Math.sin(elev) * 0.25, Math.sin(a) * 0.35);
      ray.rotation.set(elev, -a, Math.PI * 0.5);
      grp.add(ray);
      rays.push({ m: ray, vx: Math.cos(a) * (heavy ? 12.5 : 8.5), vy: Math.sin(elev) * 5.2, vz: Math.sin(a) * (heavy ? 12.5 : 8.5) });
    }
    this.flashLight(grp.position, el.glow, heavy ? 14.0 : 8.5, 0.20);
    this.addEffect(grp, heavy ? 0.34 : 0.24, (p, dt) => {
      const sc = 0.65 + easeOutQuad(p) * (heavy ? 4.4 : 2.8);
      ring.scale.setScalar(sc);
      ring2.scale.setScalar(sc * 0.78);
      for (const r of rays) {
        r.m.position.x += r.vx * dt;
        r.m.position.y += r.vy * dt;
        r.m.position.z += r.vz * dt;
        r.m.scale.set(1.0 - p * 0.5, 1.0 + p * 0.6, 1.0);
      }
      ringMat.opacity = (1 - p) * 0.94;
      coreMat.opacity = (1 - p) * 0.98;
    });
  }

  spawnHealSparks(pos, colorHex = 0x4dff9e) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.12, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.72, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring);
    const motes = [];
    const moteMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(this.geoOrb, moteMat);
      const a = (i / 6) * Math.PI * 2;
      m.position.set(Math.cos(a) * 0.62, 0.2 + (i % 3) * 0.25, Math.sin(a) * 0.62);
      m.scale.setScalar(0.16);
      grp.add(m);
      motes.push({ m, a, vy: 1.4 + (i % 3) * 0.45 });
    }
    this.addEffect(grp, 0.55, (p, dt) => {
      ring.scale.setScalar(1 + p * 0.85);
      ringMat.opacity = (1 - p) * 0.68;
      moteMat.opacity = (1 - p) * 0.9;
      for (const item of motes) {
        item.a += dt * 3.8;
        item.m.position.x = Math.cos(item.a) * (0.62 - p * 0.18);
        item.m.position.z = Math.sin(item.a) * (0.62 - p * 0.18);
        item.m.position.y += item.vy * dt;
      }
    });
  }

  update(dt) {
    for (const fl of this.flashLights) {
      if (fl.age < fl.life) {
        fl.age += dt;
        const p = Math.min(1, fl.age / fl.life);
        fl.light.intensity = fl.peak * (1 - p) * (1 - p);
      } else {
        fl.light.intensity = 0;
      }
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      const p = Math.min(1, fx.age / fx.life);
      if (fx.updateFn) fx.updateFn(p, dt);
      if (fx.age >= fx.life) {
        this.scene.remove(fx.mesh);
        this._disposeEffectMesh(fx.mesh);
        this.effects.splice(i, 1);
      }
    }
  }

  clear() {
    for (const fx of this.effects) {
      this.scene.remove(fx.mesh);
      this._disposeEffectMesh(fx.mesh);
    }
    this.effects.length = 0;
  }
}
