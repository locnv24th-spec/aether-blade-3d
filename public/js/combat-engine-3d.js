// Aether Blade 3D v4 — Wuthering Waves × Genshin Impact 3D Combat Engine
// Fixes: 100% Foolproof Camera-Forward 360° WASD/Joystick Movement, Soft Non-Whipping Lock-On Camera,
// Dual 360° Sealed Maps (Mondstadt & Huanglong), Wuthering Waves Parry KENG! + Hitstop Freeze-Frames,
// and 4 Unique Hero Forte Mechanics (Kael Ember Clone, Raijin Thunder Clone + Time-Stop, Selene Frost Mark Laser, Sylph 3D Jade Dragon)!

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ELEMENTS, HEROES } from './heroes-data.js';
import { ARENA_RADIUS, buildWorld, createToonGradient, getGroundHeight } from './world-mondstadt.js';
import { createHeroRig, preloadHeroModel, setCustomVrmUrl } from './hero-rig-3d.js';
import { SoundEngine, VfxManager3D } from './vfx-3d.js';

// Genshin Impact Cinematic Color Grading (Vibrant Saturation + Crisp Contrast + Soft Edge Vignette)
const GENSHIN_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.14 },
    uContrast: { value: 1.04 },
    uVignette: { value: 0.22 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col = (col - 0.5) * uContrast + 0.5;
      // Subtle Genshin warm sunlit highlights + cool sky-tinted shadows
      col += vec3(0.012, 0.008, -0.004) * smoothstep(0.55, 1.0, luma);
      col += vec3(-0.004, 0.002, 0.014) * (1.0 - smoothstep(0.0, 0.35, luma));
      // Soft cinematic edge vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette * 2.2;
      col *= clamp(vig, 0.72, 1.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `
};

const GRAVITY = 27.5;
const PLAY_LIMIT = ARENA_RADIUS - 0.9;
const UP_VEC = new THREE.Vector3(0, 1, 0);

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function lerpAngle(a, b, t) { return a + angleDiff(a, b) * Math.min(1, t); }

export class CombatEngine3D {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks || {};
    this.isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || ('ontouchstart' in window && window.innerWidth <= 1024);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false
    });
    this.qualityMode = localStorage.getItem('ab3d_quality') || 'smooth';
    this.dynamicResScale = 1.0;
    this.autoResTimer = 0;
    this.hudTickAccum = 0;
    this._lastSentStateKey = '';
    this._tmpDesiredPos = new THREE.Vector3();
    this._tmpLookPos = new THREE.Vector3();
    this._tmpProj = new THREE.Vector3();
    this._applyQuality();
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.enabled = this.qualityMode !== 'fast';

    this.scene = new THREE.Scene();
    this.baseFov = 54;
    this.targetFov = 54;
    this.fovBoostTimer = 0;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.25, 380);
    this.composer = null;
    this.bloomPass = null;
    this.gradePass = null;
    this._rebuildPostProcessing();
    this.lobbyCamDist = 3.85;
    this.lobbyCamYaw = 0;
    this.lobbyCamPitch = 0.08;
    this.lobbyWeaponDrawn = true; // Powerful badass combat stance drawn by default!
    this.photoMode = false;
    this.activeDomains = [];
    this.activeObstacles = []; // Real 3D Terrain Rock Pillars (Atlas R!) that physically block movement & projectiles!
    this.activeSummons = []; // Autonomous 3D Ally Summons (Megumi's Colossal Ally Mahoraga!)
    this.towerFloor = null;
    this.dojoStats = { totalDmg: 0, maxCombo: 0, lastHit: 0, windowHits: [], dps: 0 };

    this.toonGradient = createToonGradient();
    this.mapId = localStorage.getItem('ab3d_map') || 'mondstadt';
    this.world = buildWorld(this.scene, this.toonGradient, this.isMobile, this.mapId);
    this.vfx = new VfxManager3D(this.scene);
    this.sfx = new SoundEngine();

    this.mode = 'lobby';
    this.aiDifficulty = 'normal';
    this.matchActive = false;
    this.matchElapsed = 0;
    this.matchEnded = false;
    this.preMatchTimer = 0;
    this.waitingForServerStart = false;
    this.readySent = false;
    this.readyWaitElapsed = 0;
    this.countdownEndPerf = 0;
    this.lastCountdownSec = -1;
    this.localSide = 'p1';

    // Wide Cinematic Camera (NO whipping when running near opponent!)
    this.camYaw = 0;
    this.camPitch = 0.29;
    this.camPreset = 'standard';
    this.camDist = 10.5;
    this.skillCamBoost = 0;
    this.skillCamTimer = 0;
    this.manualOrbitCooldown = 0;
    this.lockOn = true;
    this.camPos = new THREE.Vector3(0, 4.5, 11);
    this.camLook = new THREE.Vector3(0, 1.4, 0);
    this.camShake = 0;
    this.shakeDirX = 0;
    this.shakeDirZ = 0;

    this.burstCam = { active: false, timer: 0, duration: 0.96, fighter: null };

    // Hitstop Freeze-Frame & Slow-Motion
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;

    this.p1 = null;
    this.p2 = null;
    this.projectiles = [];
    this.lobbyPreview = null;
    this.lobbyHeroId = 'kael';

    this.input = { moveX: 0, moveZ: 0, attackBuffer: 0 };
    this.netSend = null;
    this.netSyncAccum = 0;

    // Scratch vectors for rock-solid camera-relative 360° movement
    this._camFwd = new THREE.Vector3();
    this._camRight = new THREE.Vector3();

    this.lockReticle = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.58, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe266, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthTest: false })
    );
    this.lockReticle.visible = false;
    this.scene.add(this.lockReticle);

    this.time = 0;
    this.lastFrameTs = performance.now();
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.fpsValue = 60;

    this.setLobbyHero('kael');
    window.addEventListener('resize', () => this.resize());
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
      if (this.bloomPass) this.bloomPass.setSize(Math.max(128, Math.floor(w * 0.5)), Math.max(128, Math.floor(h * 0.5)));
    }
  }

  _rebuildPostProcessing() {
    if (this.composer) {
      try { this.composer.dispose(); } catch (_) {}
      this.composer = null;
      this.bloomPass = null;
      this.gradePass = null;
    }
    const usePost = this.qualityMode !== 'fast' && !(this.isMobile && this.qualityMode === 'fast');
    this.renderer.shadowMap.enabled = usePost;
    if (this.world && this.world.setShadowQuality) this.world.setShadowQuality(this.qualityMode);
    if (!usePost) return;

    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(w * 0.5), Math.floor(h * 0.5)),
      this.qualityMode === 'high' ? 0.24 : 0.19,
      0.36,
      0.93
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const grade = new ShaderPass(GENSHIN_GRADE_SHADER);
    grade.uniforms.uSaturation.value = 1.10;
    grade.uniforms.uContrast.value = 1.04;
    grade.uniforms.uVignette.value = 0.20;
    composer.addPass(grade);
    composer.setSize(w, h);

    this.composer = composer;
    this.bloomPass = bloom;
    this.gradePass = grade;
  }

  triggerFovKick(fovVal, duration = 0.38) {
    this.targetFov = Math.max(this.targetFov, fovVal);
    this.fovBoostTimer = Math.max(this.fovBoostTimer, duration);
  }

  kickDirectionalShake(strength, dx = 0, dz = 0) {
    this.camShake = Math.max(this.camShake, strength);
    const len = Math.hypot(dx, dz) || 1;
    this.shakeDirX = dx / len;
    this.shakeDirZ = dz / len;
  }

  _applyQuality() {
    const dpr = window.devicePixelRatio || 1;
    const base = this.qualityMode === 'fast'
      ? Math.min(0.85, dpr)
      : (this.qualityMode === 'high' ? Math.min(1.4, dpr) : Math.min(1.0, dpr));
    const finalScale = Math.max(0.65, base * (this.qualityMode === 'high' ? 1.0 : this.dynamicResScale));
    this.renderer.setPixelRatio(finalScale);
  }

  cycleQualityMode() {
    this.qualityMode = this.qualityMode === 'smooth' ? 'fast' : (this.qualityMode === 'fast' ? 'high' : 'smooth');
    this.dynamicResScale = 1.0;
    localStorage.setItem('ab3d_quality', this.qualityMode);
    this._applyQuality();
    this._rebuildPostProcessing();
    this.resize();
    return this.qualityMode;
  }

  toggleLobbyWeaponDrawn() {
    this.lobbyWeaponDrawn = !this.lobbyWeaponDrawn;
    if (this.lobbyWeaponDrawn) this.sfx.playDrawWeapon();
    return this.lobbyWeaponDrawn;
  }

  setMap(mapId) {
    const valid = ['mondstadt', 'huanglong', 'moonlit', 'snowpeak', 'shibuya', 'shrine'];
    const next = valid.includes(mapId) ? mapId : 'mondstadt';
    if (next === this.mapId && this.world) return;
    this.mapId = next;
    localStorage.setItem('ab3d_map', next);
    if (this.world) this.world.dispose();
    this.world = buildWorld(this.scene, this.toonGradient, this.isMobile, this.mapId);
    if (this.world.setShadowQuality) this.world.setShadowQuality(this.qualityMode);
  }

  loadCustomVrm(heroId, blobUrl) {
    setCustomVrmUrl(heroId, blobUrl);
    if (this.mode === 'lobby') this.setLobbyHero(heroId);
  }

  setPhotoMode(enabled) {
    this.photoMode = Boolean(enabled);
  }

  setLobbyHero(heroId) {
    this.lobbyHeroId = HEROES[heroId] ? heroId : 'kael';
    if (this.lobbyPreview) {
      this.scene.remove(this.lobbyPreview.root);
      if (this.lobbyPreview.dispose) this.lobbyPreview.dispose();
      this.lobbyPreview = null;
    }
    this.clearFighters();
    this.mode = 'lobby';
    this.matchActive = false;
    this.lockReticle.visible = false;

    const rig = createHeroRig(this.lobbyHeroId, this.toonGradient, this.isMobile, this.scene);
    rig.root.position.set(0, 0, 0);
    rig.root.rotation.y = 0.22;
    this.scene.add(rig.root);
    this.lobbyPreview = rig;
  }

  clearFighters() {
    if (this.p1) { this.scene.remove(this.p1.rig.root); if (this.p1.rig.dispose) this.p1.rig.dispose(); this.p1 = null; }
    if (this.p2) { this.scene.remove(this.p2.rig.root); if (this.p2.rig.dispose) this.p2.rig.dispose(); this.p2 = null; }
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    this.projectiles = [];
    this.activeDomains = [];
    this.activeObstacles = [];
    for (const s of this.activeSummons) {
      if (s.rig && s.rig.root) this.scene.remove(s.rig.root);
      if (s.rig && s.rig.dispose) s.rig.dispose();
    }
    this.activeSummons = [];
    this.vfx.clear();
    this.burstCam.active = false;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;
    this.skillCamBoost = 0;
    this.skillCamTimer = 0;
  }

  createFighter(heroId, name, isLocal, startX, startZ, startYaw) {
    const hero = HEROES[heroId] || HEROES.kael;
    const rig = createHeroRig(hero.id, this.toonGradient, this.isMobile, this.scene);
    rig.root.position.set(startX, 0, startZ);
    rig.root.rotation.y = startYaw;
    this.scene.add(rig.root);

    return {
      hero, heroId: hero.id, name: name || hero.name, isLocal, rig,
      x: startX, y: 0, z: startZ, vx: 0, vy: 0, vz: 0, yaw: startYaw, grounded: true,
      hp: hero.stats.maxHp, maxHp: hero.stats.maxHp, atkMult: 1.0, shield: 0,
      stamina: 100, maxStamina: 100, staminaDelay: 0,
      energy: 35, maxEnergy: 100,
      gcd: 0, weaponDrawnTimer: 0,
      turnLean: 0, footstepIndex: -1, sprintWindTimer: 0,
      charging: false, chargeTime: 0,
      pendingEvents: [],
      dashState: null,
      dodgeCharges: 3, maxDodge: 3, dodgeRegen: 0, dodgeIframes: 0, infinityTimer: 0, blinkVanish: 0, counterReady: false,
      enhancedBasic: null,
      tojiUltTimer: 0, tojiUltStage: 0,
      aureliaShieldTimer: 7.5, renjiGuardTimer: 0, solarisSpeedTimer: 0, chronosEchoSlot: -1, sukunaHitCounter: 0,
      awakeTimer: 0, stunTimer: 0, stunImmunity: 0, hadStun: false,
      frozenTimer: 0, // Deep Freeze (Selene R) or Time-Freeze (Raijin R)!
      slowFactor: 1.0,
      parryWindow: 0,
      forteStacks: 0,
      cloneTimer: 0,
      clonePos: new THREE.Vector3(startX, 0, startZ),
      frostMarks: 0,
      comboCount: 0, comboDecayTimer: 0,
      anim: 'idle', animTime: 0, animDuration: 0, actionLock: 0,
      comboStep: 0, comboResetTimer: 0, plunging: false, plungeHeight: 0,
      cds: [0, 0, 0, 0],
      adaptCounts: {}, adaptResist: {}, adaptSpinStep: 0, bossPhase2: false,
      netX: startX, netY: 0, netZ: startZ, netYaw: startYaw,
      aiThink: 0.4, aiStrafeDir: 1, aiStrafeTimer: 1.5, attackThreatTimer: 0
    };
  }

  startMatch({ mode, selfHeroId, oppHeroId, selfName, oppName, aiDifficulty, localSide, towerFloor, bo, mapId }) {
    this.sfx.unlock();
    if (this.lobbyPreview) {
      this.scene.remove(this.lobbyPreview.root);
      if (this.lobbyPreview.dispose) this.lobbyPreview.dispose();
      this.lobbyPreview = null;
    }
    this.clearFighters();

    this.mode = mode || 'ai';
    this.towerFloor = towerFloor || null;
    this.aiDifficulty = towerFloor ? towerFloor.diff : (aiDifficulty || 'normal');
    this.localSide = localSide || 'p1';
    this.bo = (this.mode === 'online' || this.mode === 'ai') && bo === 3 ? 3 : 1;
    this.roundWins = { p1: 0, p2: 0 };
    this.currentRound = 1;
    this.matchActive = true;
    this.matchEnded = false;
    this.matchElapsed = 0;
    // Synchronized Countdown: Online waits for BOTH clients to finish VRM load -> Server sends exact synced countdown_go!
    if (this.mode === 'online') {
      this.waitingForServerStart = true;
      this.readySent = false;
      this.readyWaitElapsed = 0;
      this.countdownEndPerf = 0;
      this.preMatchTimer = 9.0;
      this.lastCountdownSec = -1;
    } else if (this.mode === 'dojo') {
      this.waitingForServerStart = false;
      this.countdownEndPerf = 0;
      this.preMatchTimer = 0;
      this.lastCountdownSec = 0;
    } else {
      this.waitingForServerStart = false;
      this.countdownEndPerf = performance.now() + 3500;
      this.preMatchTimer = 3.5;
      this.lastCountdownSec = 4;
    }
    this.lockOn = true;
    this.dojoStats = { totalDmg: 0, maxCombo: 0, lastHit: 0, windowHits: [], dps: 0 };

    // Immediately kick off cached preload for both heroes!
    preloadHeroModel(selfHeroId);
    preloadHeroModel(oppHeroId);

    if (mode === 'boss') this.setMap('shrine');
    else if (towerFloor && towerFloor.mapId) this.setMap(towerFloor.mapId);
    else if (mapId) this.setMap(mapId);

    const spawnDist = mode === 'boss' ? 16.5 : 11.5;
    const p1Z = this.localSide === 'p1' ? spawnDist : -spawnDist;
    const p2Z = -p1Z;
    const p1Yaw = this.localSide === 'p1' ? Math.PI : 0;
    const p2Yaw = this.localSide === 'p1' ? 0 : Math.PI;

    this.p1 = this.createFighter(selfHeroId, selfName || 'Bạn', true, 0, p1Z, p1Yaw);
    this.p2 = this.createFighter(oppHeroId, oppName || (mode === 'boss' ? '👹 BOSS MAHORAGA · THÍCH NGHI' : (mode === 'dojo' ? 'Hình Nộm Luyện Tập' : `AI ${HEROES[oppHeroId]?.name || 'Raijin'}`)), false, 0, p2Z, p2Yaw);

    if (mode === 'boss') {
      const bossMult = { easy: 0.72, normal: 1.0, hard: 1.32, insane: 1.65 }[this.aiDifficulty] || 1.0;
      this.p2.maxHp = Math.round(this.p2.maxHp * bossMult);
      this.p2.hp = this.p2.maxHp;
      this.p2.atkMult = { easy: 0.74, normal: 0.94, hard: 1.14, insane: 1.32 }[this.aiDifficulty] || 0.94;
      this.p1.atkMult = 1.48; // Heroic Boss Raid surge so player skills & Malevolent Shrine feel monumental against 15k+ HP Boss!
      this.p1.energy = 85;
    } else if (towerFloor) {
      this.p2.maxHp = Math.round(this.p2.maxHp * (towerFloor.hpMult || 1.0));
      this.p2.hp = this.p2.maxHp;
      this.p2.atkMult = towerFloor.atkMult || 1.0;
    }
    if (mode === 'dojo') this.p1.energy = 100;

    this.camYaw = p1Yaw + Math.PI;
    this.camPitch = mode === 'boss' ? 0.24 : 0.29;
    this.camDist = mode === 'boss' ? 18.5 : this.getPresetDist();
    this.camPos.set(this.p1.x + Math.sin(this.camYaw) * this.camDist, mode === 'boss' ? 6.8 : 4.6, this.p1.z + Math.cos(this.camYaw) * this.camDist);
    this.camLook.set(this.p2.x, mode === 'boss' ? 3.4 : 1.4, this.p2.z);

    if (this.cb.onMatchStarted) {
      this.cb.onMatchStarted({ p1: this.p1, p2: this.p2, mode: this.mode, towerFloor: this.towerFloor, bo: this.bo, roundWins: this.roundWins, currentRound: this.currentRound });
    }
    if (this.cb.onMahoragaWheelTurn) {
      if (mode === 'boss') {
        this.cb.onMahoragaWheelTurn({ active: true, side: 'right', step: 0, title: 'BÁT ÁC KIẾM · MAHORAGA', sub: 'Pháp Luân chờ thích nghi (0/3)', pressureLevel: 0, silent: true });
      } else {
        this.cb.onMahoragaWheelTurn({ active: false });
      }
    }
  }

  startSyncedCountdown(durationMs = 3500) {
    this.waitingForServerStart = false;
    this.countdownEndPerf = performance.now() + Math.max(1000, durationMs);
    this.preMatchTimer = Math.max(1, durationMs / 1000);
    this.lastCountdownSec = Math.ceil(this.preMatchTimer) + 1;
  }

  startNextRound(roundOverride = null, winsOverride = null) {
    if (!this.p1 || !this.p2) return;
    this.currentRound = roundOverride || (this.currentRound + 1);
    if (winsOverride) this.roundWins = { ...winsOverride };
    this.matchEnded = false;
    if (this.mode === 'online') {
      this.waitingForServerStart = true;
      this.readySent = false;
      this.readyWaitElapsed = 0;
      this.countdownEndPerf = 0;
      this.preMatchTimer = 6.0;
      this.lastCountdownSec = -1;
    } else {
      this.waitingForServerStart = false;
      this.countdownEndPerf = performance.now() + 3000;
      this.preMatchTimer = 3.0;
      this.lastCountdownSec = 4;
    }
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    this.projectiles = [];
    this.activeDomains = [];
    this.activeObstacles = [];
    for (const s of this.activeSummons) {
      if (s.rig && s.rig.root) this.scene.remove(s.rig.root);
      if (s.rig && s.rig.dispose) s.rig.dispose();
    }
    this.activeSummons = [];
    this.vfx.clear();

    const p1Z = this.localSide === 'p1' ? 9.5 : -9.5;
    const p2Z = -p1Z;
    const p1Yaw = this.localSide === 'p1' ? Math.PI : 0;
    const p2Yaw = this.localSide === 'p1' ? 0 : Math.PI;
    const resetFighter = (f, z, yaw) => {
      f.x = 0; f.y = 0; f.z = z; f.vx = 0; f.vy = 0; f.vz = 0; f.yaw = yaw; f.grounded = true;
      f.netX = 0; f.netY = 0; f.netZ = z; f.netYaw = yaw;
      f.hp = f.maxHp; f.shield = 0; f.stamina = f.maxStamina; f.energy = 35;
      f.cds = [0, 0, 0, 0]; f.dodgeCharges = f.maxDodge; f.dodgeIframes = 0; f.infinityTimer = 0;
      f.awakeTimer = 0; f.stunTimer = 0; f.stunImmunity = 0; f.frozenTimer = 0; f.enhancedBasic = null;
      f.tojiUltTimer = 0; f.tojiUltStage = 0;
      f.aureliaShieldTimer = 7.5; f.renjiGuardTimer = 0; f.solarisSpeedTimer = 0; f.chronosEchoSlot = -1; f.sukunaHitCounter = 0;
      f.pendingEvents = []; f.dashState = null; f.actionLock = 0; f.anim = 'idle'; f.animTime = 0; f.comboCount = 0; f.comboStep = 0;
    };
    resetFighter(this.p1, p1Z, p1Yaw);
    resetFighter(this.p2, p2Z, p2Yaw);
    if (this.cb.onRoundStart) {
      this.cb.onRoundStart({ currentRound: this.currentRound, roundWins: this.roundWins, bo: this.bo });
    }
  }

  resetDojoStats() {
    this.dojoStats = { totalDmg: 0, maxCombo: 0, lastHit: 0, windowHits: [], dps: 0 };
  }

  getPresetDist() {
    if (this.camPreset === 'wide') return 17.0;
    if (this.camPreset === 'close') return 4.2;
    return 10.5;
  }

  cycleCameraPreset() {
    if (this.camPreset === 'standard') this.camPreset = 'wide';
    else if (this.camPreset === 'wide') this.camPreset = 'close';
    else this.camPreset = 'standard';
    this.camDist = this.getPresetDist();
    return this.camPreset;
  }

  orbitCamera(dx, dy) {
    if (this.mode === 'lobby') {
      this.lobbyCamYaw -= dx * 0.008;
      this.lobbyCamPitch = clamp(this.lobbyCamPitch + dy * 0.005, -0.25, 0.72);
      return;
    }
    this.camYaw -= dx * 0.0055;
    this.camPitch = clamp(this.camPitch + dy * 0.0042, 0.04, 1.02);
    this.manualOrbitCooldown = 1.8;
  }

  zoomCamera(delta) {
    if (this.mode === 'lobby') {
      this.lobbyCamDist = clamp(this.lobbyCamDist + delta * 0.004, 1.8, 12.0);
      return;
    }
    this.camDist = clamp(this.camDist + delta * 0.008, 2.2, 36.0);
  }
  toggleLockOn() { this.lockOn = !this.lockOn; return this.lockOn; }
  triggerSkillCamPullback(extraDist = 3.0, duration = 1.25) {
    this.skillCamBoost = Math.max(this.skillCamBoost, extraDist);
    this.skillCamTimer = Math.max(this.skillCamTimer, duration);
  }

  // ---------- Wuthering Waves Parry Clash Check! ----------
  tryParry(defender, attacker) {
    if (!defender || !attacker || attacker.parryWindow <= 0) return false;
    const dist = Math.hypot(attacker.x - defender.x, attacker.z - defender.z);
    if (dist > 6.2) return false;

    attacker.parryWindow = 0;
    attacker.actionLock = 1.15;
    attacker.stunTimer = 1.10;
    attacker.anim = 'stun'; attacker.animTime = 0; attacker.animDuration = 1.10;
    // Knock attacker back
    const dx = attacker.x - defender.x; const dz = attacker.z - defender.z;
    const d = Math.hypot(dx, dz) || 1;
    attacker.vx = (dx / d) * 14.0; attacker.vz = (dz / d) * 14.0;

    defender.dodgeIframes = 0.55;
    defender.energy = Math.min(defender.maxEnergy, defender.energy + 25);
    defender.stamina = Math.min(defender.maxStamina, defender.stamina + 35);
    defender.counterReady = true;

    const mid = new THREE.Vector3((defender.x + attacker.x) * 0.5, defender.y, (defender.z + attacker.z) * 0.5);
    this.vfx.spawnParryClash(mid);
    this.sfx.playParry();
    this.hitstopTimer = 0.11; // Crisp Wuthering Waves Parry Freeze!
    this.camShake = 0.52;
    if (this.cb.onSlashFlash) this.cb.onSlashFlash('#ffe45c');
    this.spawnPopup(mid.x, mid.y + 2.3, mid.z, '⚔ PHẢN KIẾM KENG!', '#ffe45c', true);
    return true;
  }

  // ---------- Player Actions ----------
  requestAttack() {
    if (!this.matchActive || this.matchEnded || this.preMatchTimer > 0 || !this.p1) return;
    this.sfx.unlock();
    const f = this.p1;
    if (f.stunTimer > 0) return;

    if (this.p2 && this.tryParry(f, this.p2)) return;

    if (!f.grounded && !f.plunging) {
      if (f.heroId === 'toji' && f.tojiUltTimer > 0 && f.y > 0.25) {
        if (f.actionLock <= 0.10) this.executeTojiAirBlinkStrike(f, this.p2);
        return;
      }
      if (f.y > 1.15) {
        this.startPlungeAttack(f);
        return;
      }
    }
    if (f.actionLock > 0.06) { this.input.attackBuffer = 0.22; return; }
    this.executeBasicAttack(f, this.p2);
  }

  // ---------- CHARGED ATTACK (TRỌNG KÍCH — Hold Attack Button/Mouse/J >= 0.36s!) ----------
  beginChargeAttack() {
    if (!this.matchActive || this.matchEnded || this.preMatchTimer > 0 || !this.p1) return;
    const f = this.p1;
    if (f.stunTimer > 0 || !f.grounded || f.actionLock > 0.08 || f.stamina < 20) return;
    this.sfx.unlock();
    if (f.weaponDrawnTimer <= 0.05) this.sfx.playDrawWeapon();
    f.weaponDrawnTimer = 2.8;
    f.charging = true;
    f.chargeTime = 0;
    f.anim = 'charging';
    f.animTime = 0;
    f.animDuration = 0.55;
    this.sfx.playChargeHum();
    this.vfx.spawnChargeBurstAura(new THREE.Vector3(f.x, f.y, f.z), f.hero.element);
  }

  releaseChargeAttack() {
    const f = this.p1;
    if (!f || !f.charging) return;
    const held = f.chargeTime;
    f.charging = false;
    f.chargeTime = 0;
    if (held >= 0.32 && f.stamina >= 18) {
      this.executeChargedAttack(f, this.p2);
    } else {
      this.requestAttack();
    }
  }

  executeChargedAttack(f, opp) {
    this.faceTarget(f, opp);
    f.stamina = Math.max(0, f.stamina - 22); f.staminaDelay = 0.90;
    f.weaponDrawnTimer = 3.2;
    f.pendingEvents = [];
    f.anim = 'charged_release'; f.animTime = 0; f.animDuration = 0.56; f.actionLock = 0.38;
    f.attackThreatTimer = 0.42; f.parryWindow = 0.32;
    f.comboStep = 0;
    this.sfx.playChargedRelease();

    const dirX = Math.sin(f.yaw); const dirZ = Math.cos(f.yaw);
    const awakeBonus = f.awakeTimer > 0 ? 1.24 : 1.0;
    const dmg = Math.round(f.hero.stats.atk * (f.atkMult || 1.0) * 1.65 * awakeBonus);
    const isDasher = f.heroId === 'kuro' || f.heroId === 'raijin' || f.heroId === 'sylph';
    const isRanged = f.hero.stats.rangedBasic;

    // Schedule EXACT Impact Event at p ~ 0.10s (when blade whips across!)
    f.pendingEvents.push({
      time: 0.10,
      fired: false,
      fn: () => {
        const pos = new THREE.Vector3(f.x, f.y, f.z);
        if (f.heroId === 'gojo') {
          // GOJO CHARGED ATTACK: Fires Blazing Crimson-Red Cursed Reversal Blast (Hách Đỏ!)
          this.vfx.spawnGojoRed(pos, f.yaw, 9.5);
          this.camShake = Math.max(this.camShake, 0.36);
          this.spawnProjectile(f, opp, {
            speed: 35, range: 17.5, dmg: Math.round(dmg * 1.08), stun: 0.52, knockback: 5.4,
            style: 'red_blast', heavy: true, label: '🔴 TRỌNG KÍCH: HÁCH!'
          });
          return;
        }
        if (isRanged) {
          this.vfx.spawnSlash(pos, f.yaw, f.hero.element, 1.85, 0.12, true);
          this.spawnProjectile(f, opp, {
            speed: 34, range: 18.0, dmg, stun: 0.45, knockback: 3.4,
            style: f.hero.weaponType === 'spiritswords' ? 'swordwave' : 'frostflake',
            heavy: true, applyMark: f.heroId === 'selene', label: '⚡ TRỌNG KÍCH!'
          });
        } else {
          if (isDasher) {
            f.vx = dirX * 16.5; f.vz = dirZ * 16.5;
          } else {
            f.vx = dirX * 7.5; f.vz = dirZ * 7.5;
          }
          this.vfx.spawnSlash(pos, f.yaw, f.hero.element, 2.35, 0.08, true);
          this.vfx.spawnGroundCrater(new THREE.Vector3(f.x + dirX * 2.5, 0, f.z + dirZ * 2.5), f.hero.element, 4.2, 3.0);
          this.spawnProjectile(f, opp, {
            speed: 26, range: 15.0, dmg: Math.round(dmg * 0.55), stun: 0.25, knockback: 2.8,
            style: 'swordwave', heavy: true, label: '⚡ TRỌNG KÍCH!'
          });
          if (opp && (f.isLocal || this.mode !== 'online') && Math.hypot(opp.x - f.x, opp.z - f.z) <= f.hero.stats.attackRange + 2.2) {
            this.applyDamage(f, opp, dmg, 0.48, 4.0, true, '⚡ TRỌNG KÍCH!');
            if (f.heroId === 'nyx') {
              const drain = Math.round(f.maxHp * 0.05);
              f.hp = Math.min(f.maxHp, f.hp + drain);
              if (f.isLocal) this.spawnPopup(f.x, f.y + 2.2, f.z, `+${drain}`, '#ff6e85', false);
            }
          }
        }
        this.camShake = Math.max(this.camShake, 0.28);
      }
    });
  }

  requestJump() {
    if (!this.matchActive || this.matchEnded || !this.p1) return;
    this.sfx.unlock();
    const f = this.p1;
    // Toji 6s Ultimate Passive: Jumping costs 0 stamina and responds instantaneously even mid-follow-through!
    if (f.stunTimer > 0 || f.plunging || !f.grounded) return;
    if (f.heroId !== 'toji' || f.tojiUltTimer <= 0) {
      if (f.actionLock > 0.24) return;
    }
    const boost = (f.heroId === 'sylph' && f.awakeTimer > 0) ? 1.30 : (f.heroId === 'toji' && f.tojiUltTimer > 0 ? 1.08 : 1.0);
    f.vy = f.hero.stats.jumpPower * boost;
    f.grounded = false; f.actionLock = 0;
    f.anim = 'jump_up'; f.animTime = 0; f.animDuration = 0.42;
    this.sfx.playJump();
    this.vfx.spawnMagicCircle(new THREE.Vector3(f.x, f.y, f.z), f.hero.element, 1.4, 0.36);
  }

  requestDodge() {
    if (!this.matchActive || this.matchEnded || !this.p1) return;
    this.sfx.unlock();
    this.executeDodge(this.p1, this.p2, this.input.moveX, this.input.moveZ);
  }

  requestSkill(slotIdx, opts = {}) {
    if (!this.matchActive || this.matchEnded || !this.p1) return;
    this.sfx.unlock();
    this.executeSkill(this.p1, this.p2, slotIdx, opts);
  }

  faceTarget(attacker, target) {
    if (!target) return;
    const dx = target.x - attacker.x; const dz = target.z - attacker.z;
    if (dx * dx + dz * dz > 0.01) attacker.yaw = Math.atan2(dx, dz);
  }

  // Compute 100% foolproof screen-relative XZ vector from camera look direction!
  getCameraRelativeDir(moveX, moveZ) {
    this.camera.getWorldDirection(this._camFwd);
    this._camFwd.y = 0;
    if (this._camFwd.lengthSq() < 0.0001) this._camFwd.set(0, 0, -1);
    this._camFwd.normalize();
    this._camRight.crossVectors(this._camFwd, UP_VEC).normalize();
    // moveZ = -1 (W / Joystick UP) -> +camFwd (straight into screen!)
    // moveX = +1 (D / Joystick RIGHT) -> +camRight (straight right on screen!)
    const wx = this._camFwd.x * (-moveZ) + this._camRight.x * moveX;
    const wz = this._camFwd.z * (-moveZ) + this._camRight.z * moveX;
    const len = Math.hypot(wx, wz) || 1;
    return { x: wx / len, z: wz / len };
  }

  startPlungeAttack(f) {
    const stamCost = f.heroId === 'gojo' ? 12 : (f.heroId === 'toji' && f.tojiUltTimer > 0 ? 0 : 18);
    if (f.stamina < stamCost) return;
    f.stamina = Math.max(0, f.stamina - stamCost);
    if (stamCost > 0) f.staminaDelay = 0.85;
    f.plunging = true; f.plungeHeight = f.y; f.vy = -27.5;
    f.vx *= 0.25; f.vz *= 0.25;
    f.anim = 'plunge'; f.animTime = 0; f.animDuration = 0.9; f.actionLock = 0.42;
    f.attackThreatTimer = 0.36; f.parryWindow = 0.32;
    this.sfx.playSlash(3);
    this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, f.hero.element, 1.45, 0.3, true);
  }

  onPlungeLand(f, opp) {
    f.plunging = false;
    const heightBonus = clamp(f.plungeHeight / 5.5, 0.72, 1.60);
    const awakeBonus = (f.heroId === 'sylph' && f.awakeTimer > 0) ? 1.38 : (f.awakeTimer > 0 ? 1.20 : 1.0);
    // SYLPH PASSIVE (Ngự Phong Phi Hành): +30% Aerial/Plunge DMG & +25 Stamina Refund!
    const sylphPassive = f.heroId === 'sylph' ? 1.30 : 1.0;
    const radius = 5.4 + (f.awakeTimer > 0 ? 1.2 : 0);
    const dmg = Math.round(f.hero.stats.atk * 1.72 * heightBonus * awakeBonus * sylphPassive);
    this.vfx.spawnPlungeShockwave(new THREE.Vector3(f.x, f.y, f.z), f.hero.element, radius);
    if (f.heroId === 'sylph') {
      f.forteStacks = Math.min(3, f.forteStacks + 1);
      f.stamina = Math.min(f.maxStamina, f.stamina + 25);
      this.vfx.spawnJadeSpearRing(new THREE.Vector3(f.x, f.y, f.z), radius * 0.85);
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.55, f.z, '🐉 NỘI TẠI: +30% BỔ KHÔNG & +25 TL!', '#78ffd6', false);
    }
    this.sfx.playPlunge(); this.camShake = Math.max(this.camShake, 0.44);
    if (f.isLocal) this.triggerSkillCamPullback(2.6, 0.85);
    f.actionLock = 0.34; f.anim = 'plunge_land'; f.animTime = 0; f.animDuration = 0.46;

    if (f.isLocal) {
      this.spawnPopup(f.x, f.y + 2.2, f.z, 'BỔ KHÔNG!', ELEMENTS[f.hero.element].lightHex, true);
      if (this.mode === 'online' && this.netSend) this.netSend({ type: 'fx', kind: 'plunge_land', x: f.x, y: f.y, z: f.z, radius, el: f.hero.element });
      if (opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= radius) this.applyDamage(f, opp, dmg, 0.46, 3.6, true, 'BỔ KHÔNG!');
    } else if (this.mode !== 'online' && opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= radius) {
      this.applyDamage(f, opp, dmg, 0.46, 3.6, true, 'BỔ KHÔNG!');
    }
  }

  executeEnhancedBasic(f, opp) {
    const eb = f.enhancedBasic;
    if (!eb || eb.charges <= 0) return false;
    eb.charges -= 1;
    eb.stage = (eb.stage || 1) + 1;
    const isFinal = eb.charges <= 0;
    if (isFinal) f.enhancedBasic = null;

    this.faceTarget(f, opp);
    f.weaponDrawnTimer = 3.0;
    f.pendingEvents = [];
    const awakeBonus = f.awakeTimer > 0 ? 1.24 : 1.0;
    const baseAtk = f.hero.stats.atk * (f.atkMult || 1.0) * awakeBonus;
    const canHit = f.isLocal || this.mode !== 'online';

    if (eb.kind === 'gojo_blitz') {
      // GOJO INTERACTIVE MANUAL U COMBO:
      // Press Basic #1 (Stage 2) = Blink Behind + Blue Suction Palm
      // Press Basic #2 (Stage 3) = Blink Flank + 360° Spinning Armor-Break Kick
      // Press Basic #3 (Stage 4) = Explosive Blink + ⚡ BLACK FLASH (HẮC THIỂM!) Finisher!
      const stage = eb.stage; // 2, 3, or 4
      const prevP = new THREE.Vector3(f.x, f.y, f.z);
      const angles = { 2: Math.PI, 3: Math.PI * 0.58, 4: 0.12 };
      const targetPos = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + Math.sin(f.yaw) * 4.2, 0, f.z + Math.cos(f.yaw) * 4.2);
      const blinkDist = stage === 4 ? 2.05 : 2.25;
      const ang = (opp ? opp.yaw : f.yaw) + (angles[stage] || 0);
      let nx = targetPos.x + Math.sin(ang) * blinkDist;
      let nz = targetPos.z + Math.cos(ang) * blinkDist;
      const dc = Math.hypot(nx, nz);
      if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
      const { toPos } = this.startKineticDash(f, nx, nz, 0.15, stage === 4 ? 'blood' : 'plasma', { faceTarget: opp });
      f.dodgeIframes = Math.max(f.dodgeIframes, 0.24);
      f.anim = stage === 2 ? 'strike2' : (stage === 3 ? 'strike3' : 'strike4');
      f.animTime = 0; f.animDuration = stage === 4 ? 0.48 : 0.36;
      f.actionLock = stage === 4 ? 0.28 : 0.20;
      f.attackThreatTimer = 0.38;

      this.vfx.spawnGojoTaijutsuStrike(toPos, f.yaw, stage === 4 ? 3 : (stage === 3 ? 2 : 1));
      this.sfx.playSlash(stage === 4 ? 3 : stage - 1, 'gauntlets');

      if (stage === 4) {
        const hitPos = opp ? new THREE.Vector3(opp.x, opp.y + 1.15, opp.z) : new THREE.Vector3(toPos.x + Math.sin(f.yaw) * 2.2, 1.1, toPos.z + Math.cos(f.yaw) * 2.2);
        this.vfx.spawnBlackFlashImpact(hitPos);
        this.vfx.spawnGroundCrater(new THREE.Vector3(hitPos.x, 0, hitPos.z), 'blood', 4.8, 3.2);
        this.sfx.playParry();
        this.camShake = 0.62;
        this.hitstopTimer = 0.07;
        if (this.cb.onSlashFlash) this.cb.onSlashFlash('#ff1a3c');
      }

      if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= (stage === 4 ? 5.6 : 4.8)) {
        if (stage === 2) {
          // Pull target slightly closer for smooth follow-up feel!
          opp.x = toPos.x + (opp.x - toPos.x) * 0.72; opp.z = toPos.z + (opp.z - toPos.z) * 0.72;
          this.applyDamage(f, opp, Math.round(baseAtk * 0.96), 0.26, 0.2, false, '🔵 THỨC 2: THƯƠNG HÚT!', true);
        } else if (stage === 3) {
          if (opp.shield > 0) opp.shield = Math.max(0, opp.shield * 0.55);
          this.applyDamage(f, opp, Math.round(baseAtk * 1.14), 0.30, 1.4, true, '🔴 THỨC 3: PHÁ GIÁP!', true);
        } else {
          if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 VỠ KHIÊN!', '#ff5c77', true); }
          opp.vy = 8.4; opp.grounded = false;
          this.applyDamage(f, opp, Math.round(baseAtk * 1.68), 0.60, 4.4, true, '⚡ THỨC 4: HẮC THIỂM!', false);
        }
      }
      if (f.isLocal && this.mode === 'online' && this.netSend) {
        this.netSend({ type: 'fx', kind: stage === 4 ? 'black_flash' : 'gojo_taijutsu', step: stage === 4 ? 3 : (stage === 3 ? 2 : 1), x: toPos.x, y: f.y, z: toPos.z, yaw: f.yaw, el: stage === 4 ? 'blood' : 'infinity' });
      }
      return true;
    }

    if (eb.kind === 'toji_spear') {
      // TOJI INTERACTIVE MANUAL U COMBO: Stage 2 Side-Dash Cross-Slash (Shield Break) -> Stage 3 Backstab Throat-Pierce (Pierces Infinity!)
      const stage = eb.stage; // 2 or 3
      const tgt = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + Math.sin(f.yaw) * 4.5, 0, f.z + Math.cos(f.yaw) * 4.5);
      const ang = (opp ? opp.yaw : f.yaw) + (stage === 3 ? Math.PI : Math.PI * 0.52);
      let nx = tgt.x + Math.sin(ang) * 2.1;
      let nz = tgt.z + Math.cos(ang) * 2.1;
      const dc = Math.hypot(nx, nz);
      if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
      const { toPos } = this.startKineticDash(f, nx, nz, 0.15, 'cursed', { faceTarget: opp });
      const aimYaw = opp ? Math.atan2(opp.x - toPos.x, opp.z - toPos.z) : f.yaw;
      f.dodgeIframes = Math.max(f.dodgeIframes, 0.24);
      f.anim = stage === 3 ? 'strike4' : 'strike3';
      f.animTime = 0; f.animDuration = stage === 3 ? 0.42 : 0.34;
      f.actionLock = stage === 3 ? 0.24 : 0.18;
      this.vfx.spawnTojiStrike(toPos, aimYaw, 3);
      this.sfx.playVoidSlash();
      if (stage === 2) {
        // THỨC 2: QUẬT DU VÂN! — Draws Blender 3-Section Playful Cloud Staff, Smashes & Launches Enemy into Air!
        this.vfx.spawnGroundCrater(new THREE.Vector3(toPos.x + Math.sin(aimYaw) * 1.8, 0, toPos.z + Math.cos(aimYaw) * 1.8), 'cursed', 5.2, 2.8);
        this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(toPos.x + Math.sin(aimYaw) * 1.8, f.y + 1.0, toPos.z + Math.cos(aimYaw) * 1.8), 1.3);
        this.sfx.playPlunge();
        this.kickDirectionalShake(0.38, Math.sin(aimYaw), Math.cos(aimYaw));
        this.hitstopTimer = 0.046;
        if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 5.8 + (opp.hero.isBoss ? 2.4 : 0)) {
          if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 DU VÂN PHÁ KHIÊN!', '#e6f4ff', true); }
          if (!opp.hero.isBoss) { opp.vy = 9.2; opp.grounded = false; }
          this.applyDamage(f, opp, Math.round(baseAtk * 1.28), 0.36, 2.4, true, '⚡ THỨC 2: QUẬT DU VÂN!', true, true);
        }
      } else {
        // THỨC 3: ĐOẠT MỆNH MÂU! — Supersonic Dash Behind & Piercing Inverted Spear Impale!
        this.kickDirectionalShake(0.56, Math.sin(aimYaw), Math.cos(aimYaw));
        this.hitstopTimer = 0.056;
        if (this.cb.onSlashFlash) this.cb.onSlashFlash('#e8f6ff');
        this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(toPos.x + Math.sin(aimYaw) * 1.5, f.y + 1.0, toPos.z + Math.cos(aimYaw) * 1.5), 1.55);
        if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 5.8 + (opp.hero.isBoss ? 2.4 : 0)) {
          if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 PHÁ KHIÊN!', '#e6f4ff', true); }
          this.applyDamage(f, opp, Math.round(baseAtk * 1.72), 0.56, 4.4, true, '⚔ THỨC 3: ĐOẠT MỆNH MÂU!', false, true);
        }
      }
      if (f.isLocal && this.mode === 'online' && this.netSend) {
        this.netSend({ type: 'fx', kind: 'toji_strike', step: 3, x: toPos.x, y: f.y, z: toPos.z, yaw: aimYaw, el: 'cursed' });
      }
      return true;
    }

    if (eb.kind === 'megumi_shadow_chase') {
      // MEGUMI INTERACTIVE MANUAL U FOLLOW-UP: Visible High-Speed Shadow Dash Slash!
      const jumpD = opp ? Math.min(5.2, Math.max(0.8, Math.hypot(opp.x - f.x, opp.z - f.z) - (opp.hero.isBoss ? 3.6 : 1.9))) : 4.2;
      let nx = f.x + Math.sin(f.yaw) * jumpD, nz = f.z + Math.cos(f.yaw) * jumpD;
      const dc = Math.hypot(nx, nz); if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
      const { toPos } = this.startKineticDash(f, nx, nz, 0.15, 'shadow', { faceTarget: opp });
      const aimYaw = opp ? Math.atan2(opp.x - toPos.x, opp.z - toPos.z) : f.yaw;
      f.anim = isFinal ? 'strike4' : 'strike2'; f.animTime = 0; f.animDuration = 0.38; f.actionLock = 0.20;
      this.vfx.spawnSlash(toPos, aimYaw, 'shadow', isFinal ? 2.15 : 1.75, isFinal ? -0.45 : 0.45, true);
      this.sfx.playSlash(isFinal ? 3 : 1, 'katana');
      if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 5.2 + (opp.hero.isBoss ? 2.4 : 0)) {
        this.applyDamage(f, opp, Math.round(baseAtk * (isFinal ? 1.38 : 1.08)), isFinal ? 0.36 : 0.20, isFinal ? 2.8 : 1.4, true, isFinal ? '🌑 TRUY ẢNH TRẢM!' : '🌑 ẢNH KIẾM!', true);
      }
      if (f.isLocal && this.mode === 'online' && this.netSend) {
        this.netSend({ type: 'fx', kind: 'slash', x: toPos.x, y: f.y, z: toPos.z, yaw: aimYaw, el: 'shadow', scale: 1.95, tilt: 0.45, heavy: true });
      }
      return true;
    }

    if (eb.kind === 'sukuna_dismantle') {
      // RYOMEN SUKUNA: 2 Manual Enhanced Basics after U (Bát Cận Chiến -> Lưới Nhện Nát Sàn!)
      const stage = eb.stage || 2;
      const dirX = Math.sin(f.yaw), dirZ = Math.cos(f.yaw);
      f.anim = stage === 3 ? 'strike4' : 'strike2';
      f.animTime = 0; f.animDuration = stage === 3 ? 0.38 : 0.30;
      f.actionLock = stage === 3 ? 0.22 : 0.16;
      const bossBonus = (opp && opp.hero.isBoss) ? 2.4 : 0;
      const targetPos = opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= 13.5
        ? new THREE.Vector3(opp.x, opp.y, opp.z)
        : new THREE.Vector3(f.x + dirX * 6.5, 0, f.z + dirZ * 6.5);
      this.sfx.playVoidSlash();
      if (stage === 2) {
        this.vfx.spawnSukunaCleave(targetPos);
        if (opp && canHit && Math.hypot(opp.x - targetPos.x, opp.z - targetPos.z) <= 5.0 + bossBonus) {
          this.applyDamage(f, opp, Math.round(baseAtk * 1.24), 0.30, 1.8, true, '🩸 THỨC 2: BÁT CẬN CHIẾN!', true);
        }
      } else {
        this.vfx.spawnSukunaCleave(targetPos);
        this.vfx.spawnGroundCrater(targetPos, 'shrine', 7.5, 3.4);
        this.camShake = 0.52; this.hitstopTimer = 0.055;
        if (this.cb.onSlashFlash) this.cb.onSlashFlash('#ff1e3c');
        if (opp && canHit && Math.hypot(opp.x - targetPos.x, opp.z - targetPos.z) <= 7.8 + bossBonus) {
          if (opp.shield > 0) opp.shield = 0;
          this.applyDamage(f, opp, Math.round(baseAtk * 1.66), 0.52, 4.4, true, '🕸 THỨC 3: LƯỚI NHỆN NÁT SÀN!', false, true);
        }
      }
      if (f.isLocal && this.mode === 'online' && this.netSend) {
        this.netSend({ type: 'fx', kind: 'skill', skillType: 'sukuna_cleave', x: f.x, y: f.y, z: f.z, tx: targetPos.x, tz: targetPos.z, yaw: f.yaw, el: 'shrine' });
      }
      return true;
    }

    // EXPANDED INTERACTIVE ENHANCED BASICS FOR KAEL, RAIJIN & RENJI!
    const dirX = Math.sin(f.yaw), dirZ = Math.cos(f.yaw);
    f.anim = isFinal ? 'strike4' : 'strike2';
    f.animTime = 0; f.animDuration = 0.40; f.actionLock = 0.22;
    this.sfx.playSlash(isFinal ? 3 : 1, f.hero.weaponType);

    if (eb.kind === 'pyro_wave') {
      f.vx = dirX * 6.5; f.vz = dirZ * 6.5;
      this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 'pyro', isFinal ? 2.2 : 1.75, isFinal ? 1.4 : 0.35, true);
      this.spawnProjectile(f, opp, { speed: 27, range: 14.5, dmg: Math.round(baseAtk * (isFinal ? 1.32 : 1.05)), stun: 0.22, knockback: 2.2, style: 'swordwave', heavy: true, label: isFinal ? '🔥 HỎA LIÊN TRẢM!' : '🔥 HỎA SÓNG!', isBasic: true });
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 4.6) {
        this.applyDamage(f, opp, Math.round(baseAtk * 0.65), 0.18, 1.4, true, '🔥 CƯỜNG HÓA!', true);
      }
    } else if (eb.kind === 'raijin_flash' || eb.kind === 'renji_chidori') {
      const elId = eb.kind === 'renji_chidori' ? 'uchiha' : 'electro';
      const stepDist = opp ? Math.min(5.6, Math.max(1.8, Math.hypot(opp.x - f.x, opp.z - f.z) - 1.4)) : 4.8;
      let nx = f.x + dirX * stepDist, nz = f.z + dirZ * stepDist;
      const dc = Math.hypot(nx, nz);
      if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
      const { toPos } = this.startKineticDash(f, nx, nz, 0.15, elId, { faceTarget: opp });
      const aimYaw = opp ? Math.atan2(opp.x - toPos.x, opp.z - toPos.z) : f.yaw;
      this.vfx.spawnSlash(toPos, aimYaw, elId, isFinal ? 2.15 : 1.75, 0.45, true);
      if (isFinal) this.vfx.spawnSlash(toPos, aimYaw, elId, 2.0, -0.45, true);
      if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 4.8) {
        this.applyDamage(f, opp, Math.round(baseAtk * (isFinal ? 1.38 : 1.08)), isFinal ? 0.34 : 0.18, isFinal ? 2.8 : 1.4, true, eb.kind === 'renji_chidori' ? '⚡ LÔI KIẾM!' : '⚡ LÔI THIỂM!', true);
      }
    }
    return true;
  }

  // ---------- TOJI 6-SECOND INVERTED SPEAR ULTIMATE: HIGH-SKILL JUMP + ATTACK AERIAL KINETIC DIVE-STRIKE (4 CYCLING STAGES!) ----------
  executeTojiAirBlinkStrike(f, opp) {
    this.faceTarget(f, opp);
    f.weaponDrawnTimer = 3.2;
    f.pendingEvents = [];

    const stage = (f.tojiUltStage % 4) + 1; // 1 -> 2 -> 3 -> 4 -> repeats on every Jump + Attack!
    f.tojiUltStage += 1;
    const isFinisher = stage === 4;
    const canHit = f.isLocal || this.mode !== 'online';
    const baseAtk = f.hero.stats.atk * (f.atkMult || 1.0) * 1.24;

    // Visible supersonic aerial kinetic dive straight onto opponent from up to 24m away (ZERO invisible pop!)
    let nx = f.x, nz = f.z;
    if (opp && opp.hp > 0) {
      const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
      const stopD = opp.hero.isBoss ? 3.8 : 2.05;
      if (dist <= 24.5) {
        const flankAngles = { 1: 0.48, 2: -0.58, 3: Math.PI, 4: 0.08 };
        const baseYaw = Math.atan2(f.x - opp.x, f.z - opp.z);
        const ang = (stage === 3 ? opp.yaw : baseYaw) + (flankAngles[stage] || 0);
        nx = opp.x + Math.sin(ang) * stopD;
        nz = opp.z + Math.cos(ang) * stopD;
      } else {
        const dirX = Math.sin(f.yaw), dirZ = Math.cos(f.yaw);
        nx = f.x + dirX * 11.5; nz = f.z + dirZ * 11.5;
      }
      const dc = Math.hypot(nx, nz);
      if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
    }
    const aimYaw = opp ? Math.atan2(opp.x - nx, opp.z - nz) : f.yaw;
    const destGroundY = getGroundHeight(nx, nz, this.mapId);
    const { toPos } = this.startKineticDash(f, nx, nz, 0.13, 'cursed', {
      targetY: destGroundY, snapGround: true, faceTarget: opp,
      postVx: Math.sin(aimYaw) * 4.2, postVz: Math.cos(aimYaw) * 4.2
    });

    f.dodgeIframes = Math.max(f.dodgeIframes, 0.28);
    const animMap = { 1: 'skill1', 2: 'skill2', 3: 'strike3', 4: 'strike4' };
    f.anim = animMap[stage];
    f.animTime = 0;
    f.animDuration = isFinisher ? 0.36 : 0.30;
    // TOJI PASSIVE (6s R): ZERO hitstop freeze & ultra-short 0.08s lock so Jump -> Dive-Strike -> Jump chains without ANY stutter!
    f.actionLock = 0.08;
    f.attackThreatTimer = 0.36;
    f.parryWindow = 0.26;

    const impactP = opp && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 8.5
      ? new THREE.Vector3(opp.x, opp.y + 0.9, opp.z)
      : new THREE.Vector3(toPos.x + Math.sin(aimYaw) * 2.2, destGroundY + 0.9, toPos.z + Math.cos(aimYaw) * 2.2);

    this.vfx.spawnTojiStrike(toPos, aimYaw, 3);
    if (f.isLocal) this.triggerFovKick(59 + stage * 1.1, 0.20);

    const hitReach = (opp && opp.hero.isBoss ? 7.8 : 5.8);
    const inHit = opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= hitReach;

    if (stage === 1) {
      this.sfx.playVoidSlash();
      this.vfx.spawnTojiSeismicImpact(impactP, 1.15);
      this.kickDirectionalShake(0.32, Math.sin(aimYaw), Math.cos(aimYaw));
      if (inHit) {
        if (opp.shield > 0) opp.shield = 0;
        this.applyDamage(f, opp, Math.round(baseAtk * 1.32), 0.28, 1.8, false, '⚔ KHÔNG TRẢM 1: THIÊN NGHỊCH!', true, true, 'burst');
      }
    } else if (stage === 2) {
      this.sfx.playPlunge();
      this.vfx.spawnGroundCrater(new THREE.Vector3(impactP.x, 0, impactP.z), 'cursed', 6.4, 2.8);
      this.vfx.spawnTojiSeismicImpact(impactP, 1.35);
      this.kickDirectionalShake(0.38, Math.sin(aimYaw), Math.cos(aimYaw));
      if (inHit) {
        if (opp.shield > 0) opp.shield = 0;
        this.applyDamage(f, opp, Math.round(baseAtk * 1.46), 0.34, 2.2, false, '💥 KHÔNG TRẢM 2: DU VÂN GIÁNG LỰC!', true, true, 'burst');
      }
    } else if (stage === 3) {
      this.sfx.playVoidSlash();
      this.vfx.spawnTojiSeismicImpact(impactP, 1.52);
      this.kickDirectionalShake(0.44, Math.sin(aimYaw), Math.cos(aimYaw));
      if (inHit) {
        if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 PHÁ KHIÊN!', '#dceeff', true); }
        this.applyDamage(f, opp, Math.round(baseAtk * 1.62), 0.42, 2.8, false, '🌪 KHÔNG TRẢM 3: HOÀNH TẢO PHÁ GIÁP!', true, true, 'burst');
      }
    } else {
      this.sfx.playParry();
      this.sfx.playPlunge();
      this.vfx.spawnTojiSeismicImpact(impactP, 1.95);
      this.vfx.spawnGroundCrater(new THREE.Vector3(impactP.x, 0, impactP.z), 'cursed', 9.2, 3.8);
      this.kickDirectionalShake(0.60, Math.sin(aimYaw), Math.cos(aimYaw));
      if (this.cb.onSlashFlash) this.cb.onSlashFlash('#6cb4ff');
      if (inHit) {
        if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 XUYÊN GIÁP!', '#dceeff', true); }
        if (!opp.hero.isBoss) { opp.vy = 10.6; opp.grounded = false; }
        this.applyDamage(f, opp, Math.round(baseAtk * 2.02), 0.62, 5.0, false, '⚡ KHÔNG TRẢM 4: THIÊN NGHỊCH XUYÊN TÂM!', true, true, 'burst');
      }
    }
    this.hitstopTimer = 0; // Guaranteed ZERO hitstop stutter during Toji 6s aerial blitz!

    if (f.isLocal && this.mode === 'online' && this.netSend) {
      this.netSend({ type: 'fx', kind: 'toji_overdrive', stage, x: toPos.x, y: destGroundY, z: toPos.z, tx: impactP.x, tz: impactP.z, yaw: aimYaw, el: 'cursed' });
    }
  }

  executeBasicAttack(f, opp) {
    if (f.enhancedBasic && f.enhancedBasic.charges > 0 && f.enhancedBasic.timer > 0) {
      if (this.executeEnhancedBasic(f, opp)) return;
    }
    this.faceTarget(f, opp);
    if (f.weaponDrawnTimer <= 0.05) this.sfx.playDrawWeapon();
    f.weaponDrawnTimer = 2.6; // Auto-sheathes smoothly behind back after 2.6s of free running/idle!
    f.pendingEvents = [];

    const step = f.comboStep % 4;
    const cadence = f.hero.stats.comboCadence[step];
    const mult = f.hero.stats.comboMult[step];
    const isCounter = f.counterReady;
    f.counterReady = false;

    f.comboStep = (step + 1) % 4;
    f.comboResetTimer = 1.35;
    const isToji = f.heroId === 'toji';
    // Play full 3-phase keyframe martial-arts clip (Wind-up -> Exact Impact -> Follow-Through!)
    f.anim = `strike${step + 1}`;
    f.animTime = 0;
    f.animDuration = isToji ? Math.max(0.42, cadence * 1.48) : Math.max(0.44, cadence * 1.42);
    f.actionLock = isToji ? cadence * 0.62 : cadence * 0.80;
    f.attackThreatTimer = 0.34;
    if (step === 3) f.parryWindow = 0.30;

    const lunge = f.hero.stats.rangedBasic ? (step === 3 ? -1.8 : 0.3) : (isToji ? (step === 3 ? 6.8 : 5.4) : (step === 3 ? 4.4 : 2.5));
    f.vx = Math.sin(f.yaw) * lunge; f.vz = Math.cos(f.yaw) * lunge;

    const heavy = step === 3 || isCounter;
    const awakeBonus = f.awakeTimer > 0 ? 1.24 : 1.0;
    const counterBonus = isCounter ? 1.48 : 1.0;
    const dmg = Math.round(f.hero.stats.atk * (f.atkMult || 1.0) * mult * awakeBonus * counterBonus);
    const isMahoraga = f.heroId === 'mahoraga';
    if (isMahoraga) {
      f.animDuration = 0.86;
      f.actionLock = 0.62;
      f.attackThreatTimer = 0.54;
      this.vfx.spawnMahoragaTelegraph(new THREE.Vector3(f.x + Math.sin(f.yaw) * 3.0, 0, f.z + Math.cos(f.yaw) * 3.0), 8.2, 0.36);
    }
    const impactDelay = isMahoraga ? 0.36 : (isToji ? 0.085 : ((f.hero.weaponType === 'greatsword' || f.hero.weaponType === 'scythe') ? 0.13 : 0.10));

    // ANIMATION-EVENT SYNC: Fire Slash VFX, Sword Wave, Sound & Hit EXACTLY as the blade sweeps through the strike arc!
    f.pendingEvents.push({
      time: impactDelay,
      fired: false,
      fn: () => {
        if (f.stunTimer > 0 || f.hp <= 0) return;
        this.sfx.playSlash(step, f.hero.weaponType);

        if (f.heroId === 'raijin' && f.cloneTimer > 0 && opp && (f.isLocal || this.mode !== 'online')) {
          this.vfx.spawnQuickSlash(f.clonePos, Math.atan2(opp.x - f.clonePos.x, opp.z - f.clonePos.z), 'electro', 1.25, 0.3);
          if (Math.hypot(opp.x - f.clonePos.x, opp.z - f.clonePos.z) < 8.5) {
            this.applyDamage(f, opp, Math.round(dmg * 0.28), 0, 0.3, false, '⚡ ẢNH LÔI', true);
          }
        }

        if (f.hero.stats.rangedBasic) {
          const isFinisher = step === 3;
          // SOLARIS DEDICATED 4-HIT KI-MASTER PALM BLAST PIPELINE (NO sword slash planes!)
          if (f.hero.weaponType === 'ki_orbs') {
            this.vfx.spawnKiPalmBurst(new THREE.Vector3(f.x, f.y, f.z), f.yaw, step);
            if (step === 2) {
              // Hit 3: Twin Spiraling Plasma Bolts!
              for (const off of [-0.085, 0.085]) {
                this.spawnProjectile(f, opp, { speed: 32, range: f.hero.stats.attackRange + 3.5, dmg: Math.round(dmg * 0.56), stun: 0.10, knockback: 1.0, style: 'kiblast', yawOffset: off, heavy: false, isBasic: true });
              }
            } else if (isFinisher) {
              // Hit 4 Finisher: Colossal Roaring Solar Plasma Comet!
              this.spawnProjectile(f, opp, {
                speed: 35, range: f.hero.stats.attackRange + 5, dmg,
                stun: 0.28, knockback: 2.8, style: 'kicomet', heavy: true,
                label: isCounter ? '⚡ PHẢN KÍCH!' : '🔵 ĐẠI CHƯỞNG!', isBasic: true
              });
              this.vfx.spawnFootstepFx(new THREE.Vector3(f.x, f.y, f.z), f.yaw, this.mapId);
            } else {
              // Hit 1 & Hit 2: Crisp Fast Aerodynamic Plasma Bolt!
              this.spawnProjectile(f, opp, {
                speed: 32, range: f.hero.stats.attackRange + 3.5, dmg,
                stun: 0.08, knockback: 0.9, style: 'kiblast', heavy: false,
                label: isCounter ? '⚡ PHẢN KÍCH!' : null, isBasic: true
              });
            }
            if (f.isLocal && this.mode === 'online' && this.netSend) this.netSend({ type: 'fx', kind: 'slash', x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: f.hero.element, scale: 0.95, tilt: 0, heavy });
            return;
          }

          const projStyle =
            f.hero.weaponType === 'astral_ring' ? 'starorb' :
            f.hero.weaponType === 'spiritswords' ? 'spiritsword' :
            (isFinisher ? 'frostflake' : 'arrow');
          this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, f.hero.element, isFinisher ? 1.35 : 0.95, [0.14, -0.45, 0.05, 1.3][step], heavy);
          if (step === 2) {
            const spreads = f.hero.weaponType === 'astral_ring' ? [-0.11, 0, 0.11] : [-0.07, 0.07];
            for (const off of spreads) {
              this.spawnProjectile(f, opp, { speed: 30, range: f.hero.stats.attackRange + 3, dmg: Math.round(dmg * (spreads.length === 3 ? 0.42 : 0.56)), stun: 0.08, knockback: 0.9, style: projStyle, yawOffset: off, heavy: isFinisher, isBasic: true });
            }
          } else {
            this.spawnProjectile(f, opp, {
              speed: isFinisher ? 33 : 29, range: f.hero.stats.attackRange + 4, dmg,
              stun: heavy ? 0.22 : 0.06, knockback: heavy ? 2.0 : 0.8,
              style: projStyle, heavy, applyMark: f.heroId === 'selene' && isFinisher,
              label: isCounter ? '⚡ PHẢN KÍCH!' : null, isBasic: true
            });
          }
          if (f.isLocal && this.mode === 'online' && this.netSend) this.netSend({ type: 'fx', kind: 'slash', x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: f.hero.element, scale: 0.95, tilt: 0, heavy });
          return;
        }

        // GOJO SATORU DEDICATED 4-HIT JJK HAND-TO-HAND TAIJUTSU PIPELINE (NO sword slash planes!)
        if (f.heroId === 'gojo') {
          this.vfx.spawnGojoTaijutsuStrike(new THREE.Vector3(f.x, f.y, f.z), f.yaw, step);
          if (step === 3) {
            this.vfx.spawnGroundCrater(new THREE.Vector3(f.x + Math.sin(f.yaw) * 2.3, 0, f.z + Math.cos(f.yaw) * 2.3), 'blood', 4.4, 2.8);
          }
          if (f.isLocal && this.mode === 'online' && this.netSend) {
            this.netSend({ type: 'fx', kind: 'gojo_taijutsu', step, x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: step === 3 ? 'blood' : 'infinity' });
          }
          if (opp) {
            const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
            const bossReach = opp.hero.isBoss ? 2.4 : 0;
            const reach = f.hero.stats.attackRange + bossReach + (f.awakeTimer > 0 ? 0.85 : 0) + (step === 3 ? 0.95 : 0.35);
            if (dist <= reach && Math.abs(opp.y - f.y) < 3.0) {
              if (f.isLocal || this.mode !== 'online') {
                const basicLabel = isCounter ? '⚡ PHẢN KÍCH!' : (step === 3 ? '⚡ HẮC THIỂM!' : (step === 1 ? '🔵 LIÊN HOÀN!' : null));
                if (step === 3) this.vfx.spawnBlackFlashImpact(new THREE.Vector3(opp.x, opp.y + 1.15, opp.z));
                this.applyDamage(f, opp, dmg, heavy ? 0.28 : 0.10, heavy ? 3.2 : 1.15, heavy, basicLabel, true);
              }
            }
          }
          return;
        }

        // RYOMEN SUKUNA DEDICATED 4-HIT CURSED CLAW & REAL DAMAGING 14.5M DISMANTLE WAVE FINISHER!
        if (f.heroId === 'sukuna') {
          this.vfx.spawnSlash(new THREE.Vector3(f.x + Math.sin(f.yaw) * 1.4, f.y + 1.1, f.z + Math.cos(f.yaw) * 1.4), f.yaw, 'shrine', step === 3 ? 2.3 : 1.65, (step % 2 === 0 ? 0.55 : -0.55), step === 3);
          if (step === 3) {
            this.vfx.spawnSukunaDismantle(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 14.5);
            this.sfx.playVoidSlash();
            // Fire REAL damaging 14.5m Dismantle wave projectile so Hit 4 wave deals 100% accurate damage at close & mid-long range!
            this.spawnProjectile(f, opp, {
              startX: f.x + Math.sin(f.yaw) * 0.6,
              startZ: f.z + Math.cos(f.yaw) * 0.6,
              speed: 38, range: 14.8, dmg,
              stun: 0.30, knockback: 3.4,
              style: 'voidwave', elementOverride: 'shrine', heavy: true,
              label: isCounter ? '⚡ PHẢN KÍCH GIẢI!' : '🩸 SÓNG GIẢI!', isBasic: true
            });
          } else if (opp) {
            const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
            const bossReach = opp.hero.isBoss ? 2.5 : 0;
            const reach = f.hero.stats.attackRange + bossReach + 0.65;
            if (dist <= reach && Math.abs(opp.y - f.y) < 3.4) {
              if (f.isLocal || this.mode !== 'online') {
                this.applyDamage(f, opp, dmg, 0.10, 1.2, false, isCounter ? '⚡ PHẢN KÍCH!' : null, true, false, 'basic');
              }
            }
          }
          if (f.isLocal && this.mode === 'online' && this.netSend) {
            this.netSend({ type: 'fx', kind: 'slash', x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: 'shrine', scale: step === 3 ? 2.2 : 1.6, tilt: step % 2 === 0 ? 0.55 : -0.55, heavy: step === 3 });
          }
          return;
        }

        // COLOSSAL BOSS MAHORAGA MELEE SWORD OF EXTERMINATION SWEEP!
        if (f.heroId === 'mahoraga') {
          this.vfx.spawnMahoragaCleave(new THREE.Vector3(f.x, f.y, f.z), f.yaw);
          this.camShake = Math.max(this.camShake, 0.38);
          if (opp) {
            const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
            if (dist <= f.hero.stats.attackRange + 1.2 && Math.abs(opp.y - f.y) < 4.5) {
              this.applyDamage(f, opp, dmg, heavy ? 0.42 : 0.18, heavy ? 5.6 : 2.8, heavy, '⚔ THỐI MA KIẾM!', true);
            }
          }
          return;
        }

        // TOJI FUSHIGURO DEDICATED FLUID TAIJUTSU (Hits 1-3) + INVERTED SPEAR (Hit 4 & All Ground Hits During 6s R!)
        if (f.heroId === 'toji') {
          const spearHeld = f.tojiUltTimer > 0 || step === 3;
          this.vfx.spawnTojiStrike(new THREE.Vector3(f.x, f.y, f.z), f.yaw, spearHeld ? 3 : step);
          if (spearHeld) {
            this.sfx.playVoidSlash();
            if (step === 3) this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(f.x + Math.sin(f.yaw) * 1.8, f.y + 0.9, f.z + Math.cos(f.yaw) * 1.8), 0.92);
          }
          if (f.isLocal && this.mode === 'online' && this.netSend) {
            this.netSend({ type: 'fx', kind: 'toji_strike', step: spearHeld ? 3 : step, x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: 'cursed' });
          }
          if (opp) {
            const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
            const bossReach = opp.hero.isBoss ? 2.5 : 0;
            const reach = f.hero.stats.attackRange + bossReach + (f.tojiUltTimer > 0 ? 1.0 : 0) + (step === 3 ? 1.2 : 0.45);
            if (dist <= reach && Math.abs(opp.y - f.y) < 3.0) {
              if (f.isLocal || this.mode !== 'online') {
                if (spearHeld && opp.shield > 0) { opp.shield = Math.max(0, opp.shield * 0.45); }
                const basicLabel = isCounter ? '⚡ PHẢN KÍCH!' : (spearHeld ? '⚔ THIÊN NGHỊCH MÂU!' : null);
                this.applyDamage(f, opp, Math.round(dmg * (f.tojiUltTimer > 0 ? 1.15 : 1.0)), heavy ? 0.24 : 0.06, heavy ? 2.6 : 0.9, heavy, basicLabel, true, spearHeld);
              }
            }
          }
          return;
        }

        // MEGUMI FUSHIGURO: CONCEALED SHADOW SHORT-BLADE (Hits 1-3) + 3D BLACK DIVINE DOG LUNGE (Hit 4!)
        if (f.heroId === 'megumi') {
          const dirX = Math.sin(f.yaw), dirZ = Math.cos(f.yaw);
          if (step === 3) {
            const biteTarget = opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= 11.5
              ? new THREE.Vector3(opp.x, opp.y, opp.z)
              : new THREE.Vector3(f.x + dirX * 9.0, 0, f.z + dirZ * 9.0);
            this.vfx.spawnMegumiDivineDog(new THREE.Vector3(f.x, f.y, f.z), biteTarget, f.yaw);
            this.sfx.playVoidSlash();
            if (f.isLocal && this.mode === 'online' && this.netSend) {
              this.netSend({ type: 'fx', kind: 'skill', skillType: 'megumi_divine_dog', x: f.x, y: f.y, z: f.z, tx: biteTarget.x, tz: biteTarget.z, yaw: f.yaw, el: 'shadow' });
            }
            if (opp && (f.isLocal || this.mode !== 'online')) {
              const bossReach = opp.hero.isBoss ? 2.5 : 0;
              if (Math.hypot(opp.x - biteTarget.x, opp.z - biteTarget.z) <= 4.4 + bossReach || Math.hypot(opp.x - f.x, opp.z - f.z) <= 6.2 + bossReach) {
                this.applyDamage(f, opp, dmg, 0.28, 2.6, true, '🐺 NGỌC KHUYỂN CẮN!', true);
              }
            }
          } else {
            this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 'shadow', 1.65, [0.35, -0.52, 0.12][step], false);
            if (f.isLocal && this.mode === 'online' && this.netSend) {
              this.netSend({ type: 'fx', kind: 'slash', x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: 'shadow', scale: 1.65, tilt: [0.35, -0.52, 0.12][step], heavy: false });
            }
            if (opp && (f.isLocal || this.mode !== 'online')) {
              const bossReach = opp.hero.isBoss ? 2.5 : 0;
              if (Math.hypot(opp.x - f.x, opp.z - f.z) <= f.hero.stats.attackRange + bossReach + 0.55 && Math.abs(opp.y - f.y) < 3.0) {
                this.applyDamage(f, opp, dmg, 0.08, 1.0, false, isCounter ? '⚡ PHẢN KÍCH!' : null, true);
              }
            }
          }
          return;
        }

        // Exact Blade-Aligned 4-Stance Slash Angles + Giant Crescent Sword Wave on Hit 4!
        const isRenjiSusanoo = f.heroId === 'renji' && f.awakeTimer > 0;
        const tilts = [0.22, -0.62, 0.04, 1.52];
        const slashScale = (step === 3 ? 2.15 : (step === 2 ? 1.78 : 1.52)) * (isRenjiSusanoo ? 2.05 : (f.awakeTimer > 0 ? 1.25 : 1.0));
        this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y + (isRenjiSusanoo ? 0.85 : 0), f.z), f.yaw, f.hero.element, slashScale, tilts[step], heavy || isRenjiSusanoo);
        if (f.hero.weaponType === 'dualblades' && (step === 1 || step === 3)) {
          this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, f.hero.element, slashScale * 0.94, -tilts[step], heavy);
        }
        if (step === 3 || isRenjiSusanoo) {
          this.spawnProjectile(f, opp, {
            speed: isRenjiSusanoo ? 27 : 24, range: isRenjiSusanoo ? 15.5 : 13.5, dmg: Math.round(dmg * (isRenjiSusanoo ? 0.52 : 0.45)), stun: 0.16, knockback: 2.4,
            style: 'swordwave', heavy: true, label: isRenjiSusanoo ? '🟣 SUSANOO TRẢM' : null, isBasic: true
          });
          if (step === 3) this.vfx.spawnGroundCrater(new THREE.Vector3(f.x + Math.sin(f.yaw) * 2.4, 0, f.z + Math.cos(f.yaw) * 2.4), f.hero.element, isRenjiSusanoo ? 5.2 : 3.6, 2.6);
        }
        if (f.isLocal && this.mode === 'online' && this.netSend) this.netSend({ type: 'fx', kind: 'slash', x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: f.hero.element, scale: slashScale, tilt: tilts[step], heavy });

        if (f.heroId === 'kael' && f.awakeTimer > 0 && step !== 3) {
          this.spawnProjectile(f, opp, {
            speed: 25, range: 16.5, dmg: Math.round(dmg * 0.56), stun: 0.14, knockback: 2.0,
            style: 'swordwave', heavy: false, label: '🔥 SÓNG KIẾM LỬA', isBasic: true
          });
        }

        if (opp) {
          const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
          const bossReach = opp.hero.isBoss ? 2.5 : 0;
          const reach = f.hero.stats.attackRange + bossReach + (isRenjiSusanoo ? 2.8 : (f.awakeTimer > 0 ? 0.85 : 0)) + (step === 3 ? 0.65 : 0);
          if (dist <= reach && Math.abs(opp.y - f.y) < 3.0) {
            if (f.isLocal || this.mode !== 'online') {
              if (step === 3 && (f.heroId === 'kael' || f.heroId === 'sylph')) f.forteStacks = Math.min(3, f.forteStacks + 1);
              if (f.heroId === 'nyx' && step === 3) f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.02));
              const basicLabel = isCounter ? '⚡ PHẢN KÍCH!' : (f.heroId === 'gojo' && step === 3 ? '⚡ HẮC THIỂM!' : null);
              if (f.heroId === 'gojo' && step === 3) this.vfx.spawnRedImpactBurst(new THREE.Vector3(opp.x, opp.y + 1.1, opp.z));
              this.applyDamage(f, opp, dmg, heavy ? 0.24 : 0.08, heavy ? 2.6 : 1.0, heavy, basicLabel, true);
            }
          }
        }
      }
    });
  }

  // ---------- VISIBLE HIGH-SPEED KINETIC DASH (Zero Invisible Teleport Popping!) ----------
  startKineticDash(f, targetX, targetZ, duration = 0.17, elementId = null, opts = {}) {
    let nx = targetX, nz = targetZ;
    const dc = Math.hypot(nx, nz);
    if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
    const fromPos = new THREE.Vector3(f.x, f.y, f.z);
    const targetY = opts.targetY !== undefined ? opts.targetY : f.y;
    const toPos = new THREE.Vector3(nx, targetY, nz);
    const dx = nx - f.x, dz = nz - f.z;
    if (Math.hypot(dx, dz) > 0.25) f.yaw = Math.atan2(dx, dz);
    f.blinkVanish = 0; // Keep fighter 100% VISIBLE while smoothly streaking across the arena!
    f.dashState = {
      fromX: f.x, fromY: f.y, fromZ: f.z,
      toX: nx, toY: targetY, toZ: nz,
      elapsed: 0,
      duration: Math.max(0.11, duration),
      faceTarget: opts.faceTarget || null,
      snapGround: Boolean(opts.snapGround),
      postVx: opts.postVx || 0,
      postVz: opts.postVz || 0
    };
    this.vfx.spawnTeleportBlink(fromPos, toPos, elementId || f.hero.element, Boolean(opts.perfect));
    return { fromPos, toPos };
  }

  // ---------- MAHORAGA CORNER DHARMA WHEEL HUD + METALLIC KENG SOUND TRIGGER ----------
  triggerMahoragaWheelTurn({ side = 'right', step = 1, title = 'PHÁP LUÂN THÍCH NGHI', sub = '', pressureLevel = 1, active = true, silent = false } = {}) {
    if (!silent && active && this.sfx && this.sfx.playDharmaWheelTurn) {
      this.sfx.playDharmaWheelTurn();
    }
    if (this.cb && this.cb.onMahoragaWheelTurn) {
      this.cb.onMahoragaWheelTurn({ active, side, step, title, sub, pressureLevel });
    }
  }

  // ---------- 7.0m VISIBLE HIGH-SPEED KINETIC DODGE (Camera-Relative 360°!) ----------
  executeDodge(f, opp, moveX, moveZ) {
    // TOJI 6s R PASSIVE: 0 Stamina cost! GOJO PASSIVE (Lục Nhãn): -35% Stamina cost!
    const dodgeCost = (f.heroId === 'toji' && f.tojiUltTimer > 0) ? 0 : (f.heroId === 'gojo' ? 18 : 28);
    if (f.dodgeCharges <= 0 || f.stamina < Math.max(0, dodgeCost - 4)) return false;
    const brokeStun = f.stunTimer > 0;
    f.dodgeCharges -= 1;
    f.stamina = Math.max(0, f.stamina - dodgeCost);
    if (dodgeCost > 0) f.staminaDelay = 0.90;
    // RAIJIN PASSIVE (Lôi Tốc Tái Tạo): Every Dodge reduces all U/I/O cooldowns by 1.2s!
    if (f.heroId === 'raijin') {
      for (let ci = 0; ci < 3; ci++) f.cds[ci] = Math.max(0, f.cds[ci] - 1.2);
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.55, f.z, '⚡ NỘI TẠI: -1.2s HỒI CHIÊU!', '#d99cff', false);
    }
    f.stunTimer = 0;
    if (brokeStun) f.stunImmunity = Math.max(f.stunImmunity, 2.5);
    f.actionLock = 0.18; f.plunging = false; f.dodgeIframes = 0.44; f.blinkVanish = 0;
    f.anim = 'dodge'; f.animTime = 0; f.animDuration = 0.30;

    let dirX = 0, dirZ = 0;
    if (Math.hypot(moveX, moveZ) > 0.12) {
      const d = this.getCameraRelativeDir(moveX, moveZ);
      dirX = d.x; dirZ = d.z;
    } else {
      dirX = Math.sin(f.yaw); dirZ = Math.cos(f.yaw);
    }

    let isPerfect = false;
    if (opp && opp.attackThreatTimer > 0 && Math.hypot(opp.x - f.x, opp.z - f.z) < 7.8) isPerfect = true;
    for (const pr of this.projectiles) {
      if (pr.owner !== f && Math.hypot(pr.x - f.x, pr.z - f.z) < 4.4) { isPerfect = true; break; }
    }

    const { fromPos, toPos } = this.startKineticDash(f, f.x + dirX * 7.0, f.z + dirZ * 7.0, 0.16, f.hero.element, {
      perfect: isPerfect, postVx: dirX * 4.5, postVz: dirZ * 4.5
    });
    this.sfx.playTeleport(isPerfect);
    if (f.isLocal) this.triggerFovKick(isPerfect ? 65 : 61, isPerfect ? 0.48 : 0.30);

    if (brokeStun && f.isLocal) this.spawnPopup(toPos.x, f.y + 2.4, toPos.z, 'PHÁ CHOÁNG!', '#7ef9ff', true);
    if (isPerfect) {
      f.energy = Math.min(f.maxEnergy, f.energy + 22);
      f.counterReady = true;
      for (let i = 0; i < 3; i++) f.cds[i] = Math.max(0, f.cds[i] - 1.8);
      if (f.isLocal) {
        this.slowMoTimer = 0.68; this.slowMoScale = 0.26;
        if (this.cb.onPerfectDodge) this.cb.onPerfectDodge();
        this.spawnPopup(toPos.x, f.y + 2.3, toPos.z, '⚡ NÉ HOÀN HẢO!', '#7ef9ff', true);
      }
    }
    if (f.isLocal && this.mode === 'online' && this.netSend) {
      this.netSend({ type: 'dodge', fx: fromPos.x, fz: fromPos.z, x: toPos.x, y: f.y, z: toPos.z, el: f.hero.element, perfect: isPerfect });
    }
    return true;
  }

  // ---------- 16 UNIQUE WUTHERING WAVES FORTE SKILLS & BURSTS ----------
  executeSkill(f, opp, slotIdx, opts = {}) {
    if (this.preMatchTimer > 0) return false;
    const sk = f.hero.skills[slotIdx];
    if (!sk || f.stunTimer > 0 || f.gcd > 0.01) return false;
    if (!f.grounded && !sk.allowAir && slotIdx !== 3) return false;
    if (f.cds[slotIdx] > 0.01) return false;
    if (sk.energyCost && f.energy < sk.energyCost) return false;

    this.faceTarget(f, opp);
    if (f.weaponDrawnTimer <= 0.05) this.sfx.playDrawWeapon();
    f.weaponDrawnTimer = 3.8;
    f.gcd = 0.45;
    f.cds[slotIdx] = sk.cd;
    // CHRONOS PASSIVE (Dòng Chảy Thời Gian): Casting any skill primes next basic attack to pierce shields & refund 1.2s CD!
    if (f.heroId === 'chronos' && slotIdx < 3) f.chronosEchoSlot = slotIdx;
    // KAEL PASSIVE (Tâm Hỏa Bất Diệt): At 3 Hỏa Ấn, grants 10% MaxHP Shield & +25% bonus skill DMG!
    let kaelPassiveBonus = 1.0;
    if (f.heroId === 'kael' && slotIdx < 3 && f.forteStacks >= 3) {
      kaelPassiveBonus = 1.25;
      f.shield = Math.min(f.maxHp * 0.35, f.shield + Math.round(f.maxHp * 0.10));
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.6, f.z, '🔥 NỘI TẠI: KHIÊN HỎA +25% ST!', '#ffbe55', false);
    }
    if (sk.energyCost) f.energy = 0;
    else if (sk.energyGain) f.energy = Math.min(f.maxEnergy, f.energy + sk.energyGain);

    f.plunging = false;
    f.pendingEvents = [];
    f.anim = slotIdx === 3 ? 'burst' : `skill${slotIdx + 1}`;
    f.animTime = 0; f.animDuration = slotIdx === 3 ? sk.castTime : Math.max(0.48, sk.castTime * 1.45);
    f.actionLock = sk.castTime * 0.78;
    f.weaponDrawnTimer = 3.2;
    f.attackThreatTimer = sk.castTime + 0.18;
    if (slotIdx === 0 || slotIdx === 1) f.parryWindow = 0.30;

    const awakeBonus = f.awakeTimer > 0 ? 1.24 : 1.0;
    const sylphAirBonus = (f.heroId === 'sylph' && !f.grounded) ? 1.30 : 1.0;
    if (f.heroId === 'sylph' && !f.grounded) f.stamina = Math.min(f.maxStamina, f.stamina + 25);
    const dmg = Math.round(f.hero.stats.atk * (f.atkMult || 1.0) * sk.dmgMult * awakeBonus * kaelPassiveBonus * sylphAirBonus);
    const dirX = Math.sin(f.yaw); const dirZ = Math.cos(f.yaw);
    const canHit = (f.isLocal || this.mode !== 'online');

    if (sk.shieldPct) f.shield = Math.min(f.maxHp * 0.35, f.shield + Math.round(f.maxHp * sk.shieldPct));
    if (sk.healPct) {
      const heal = Math.round(f.maxHp * sk.healPct);
      f.hp = Math.min(f.maxHp, f.hp + heal);
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.1, f.z, `+${heal}`, '#6effa8', false);
    }

    if (f.isLocal) this.triggerSkillCamPullback(slotIdx === 3 ? 3.4 : 2.6, slotIdx === 3 ? 2.2 : 1.15);

    // ================= 4 COLOSSAL, WORLD-SHAKING, 100% DIFFERENT ELEMENTAL BURSTS (NO OLD SUSANOO!) =================
    if (slotIdx === 3) {
      f.awakeTimer = (f.heroId === 'kael' || f.heroId === 'renji') ? 10.0 : 8.0;
      f.dodgeIframes = 1.25;
      this.sfx.playBurst(); this.camShake = 0.62;
      this.world.triggerElementalSky(f.hero.element, 4.0);
      if (this.cb.onSlashFlash) this.cb.onSlashFlash(ELEMENTS[f.hero.element].hex);

      if (f.isLocal) {
        // User A2 Choice: Keep 3D camera rock-steady (NO camera hijack!) while sliding in the 2D Anime Face Cut-In at screen corner + smooth Dynamic FOV kick!
        this.triggerSkillCamPullback(4.2, 2.2);
        this.triggerFovKick(64, 0.85);
        if (this.cb.onBurstBanner) this.cb.onBurstBanner(f.hero, sk, 'left');
      } else if (f.heroId === 'mahoraga' && this.cb.onBurstBanner) {
        this.cb.onBurstBanner(f.hero, sk, 'right');
      }

      const heroPos = new THREE.Vector3(f.x, f.y, f.z);
      const tgtPos = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 6.5, 0, f.z + dirZ * 6.5);

      if (sk.type === 'burst_phoenix_flight') {
        // KAEL R: 14-METER BLAZING SOLAR GREATSWORD + 6S LAVA DOMAIN + SHARK-FIN FLAME WAVES!
        this.vfx.spawnColossalSolarSword(tgtPos);
        this.activeDomains.push({
          kind: 'lava', owner: f, target: opp, pos: tgtPos.clone(), radius: 9.2,
          timer: 6.0, tickAccum: 0.6, dmgPerTick: Math.round(f.hero.stats.atk * 0.42)
        });
        if (opp && canHit && Math.hypot(opp.x - tgtPos.x, opp.z - tgtPos.z) <= 9.5) {
          this.applyDamage(f, opp, Math.round(dmg * 0.85), sk.stun, sk.knockback, true, '☀ CỰ KIẾM MẶT TRỜI!');
        }
      } else if (sk.type === 'burst_murad_phantom' || sk.type === 'burst_dimension_cuts') {
        // RAIJIN R: MURAD-STYLE "ẢO ẢNH LÔI TRẢM" — 5 Untargetable Phantom Star Blink-Slashes + Center Detonation!
        const center = opp ? tgtPos.clone() : new THREE.Vector3(f.x + dirX * 5.5, 0, f.z + dirZ * 5.5);
        const startPos = new THREE.Vector3(f.x, 0, f.z);
        const starPts = [];
        for (let k = 0; k < 5; k++) {
          const a = f.yaw + (k / 5) * Math.PI * 2;
          let sx = center.x + Math.sin(a) * 6.6;
          let sz = center.z + Math.cos(a) * 6.6;
          const dc = Math.hypot(sx, sz);
          if (dc > PLAY_LIMIT) { sx *= PLAY_LIMIT / dc; sz *= PLAY_LIMIT / dc; }
          starPts.push(new THREE.Vector3(sx, 0, sz));
        }
        f.dodgeIframes = 1.55;
        f.blinkVanish = 1.25; // Completely untargetable phantom state!
        f.actionLock = 1.28;
        this.vfx.spawnMuradPhantomArena(center, starPts);

        const order = [0, 2, 4, 1, 3];
        const perHitDmg = Math.round(dmg * 0.19);
        for (let s = 0; s < 5; s++) {
          const ptFrom = s === 0 ? startPos : starPts[order[s - 1]];
          const ptTo = starPts[order[s]];
          f.pendingEvents.push({
            time: 0.16 + s * 0.21,
            fired: false,
            fn: () => {
              f.x = ptTo.x; f.z = ptTo.z;
              this.faceTarget(f, opp);
              this.vfx.spawnMuradPhantomStrike(ptFrom, ptTo, center);
              this.sfx.playSlash(s % 4, 'dualblades');
              this.camShake = Math.max(this.camShake, 0.24);
              if (opp && canHit && Math.hypot(opp.x - center.x, opp.z - center.z) <= 9.5) {
                this.applyDamage(f, opp, perHitDmg, 0.30, 0.6, false, `⚡ ẢO ẢNH ${s + 1}/5`, true);
              }
            }
          });
        }
        // Final 5-way lightning detonation as Raijin materializes!
        f.pendingEvents.push({
          time: 1.22,
          fired: false,
          fn: () => {
            f.blinkVanish = 0;
            this.sfx.playParry();
            this.vfx.spawnPlungeShockwave(center, 'electro', 10.5);
            this.vfx.spawnGroundCrater(center, 'electro', 8.5, 4.5);
            this.camShake = 0.56;
            if (opp && canHit && Math.hypot(opp.x - center.x, opp.z - center.z) <= 9.8) {
              this.applyDamage(f, opp, Math.round(dmg * 0.38), sk.stun, sk.knockback, true, '⚡ ẢO ẢNH BỘC PHÁT!');
            }
          }
        });
      } else if (sk.type === 'burst_celestial_ice') {
        // SELENE R: 14M SNOWFLAKE MIRROR DOMAIN (6s SLOW) + 1.4s DEEP FREEZE ICE PRISON + 12M CRYSTAL SPIRE SHATTER!
        this.vfx.spawnAbsoluteZeroDomain(tgtPos);
        const heal = Math.round(f.maxHp * 0.12);
        f.hp = Math.min(f.maxHp, f.hp + heal);
        f.shield = Math.min(f.maxHp * 0.35, f.shield + Math.round(f.maxHp * 0.15));
        if (f.isLocal) this.spawnPopup(f.x, f.y + 2.2, f.z, `+${heal} HP & KHIÊN BĂNG`, '#8ef5ff', false);
        this.activeDomains.push({
          kind: 'frost_domain', owner: f, target: opp, pos: tgtPos.clone(), radius: 13.5, timer: 6.0
        });
        if (opp && canHit && Math.hypot(opp.x - tgtPos.x, opp.z - tgtPos.z) <= 11.5) {
          opp.frozenTimer = Math.max(opp.frozenTimer, 1.4);
          opp.frostMarks = 3;
          this.applyDamage(f, opp, dmg, 1.2, 3.2, true, '❄ TUYỆT ĐỐI LINH ĐỘ!');
        }
      } else if (sk.type === 'burst_rift_susanoo' || sk.type === 'burst_void_cleave') {
        // KURO R: 1 SLASH TEARS 16M SPACE RIFT -> COLOSSAL SUSANOO ARM WITH 18M GREATBLADE SWEEPS ENTIRE ARENA!
        this.sfx.playVoidSlash();
        this.vfx.spawnSlash(heroPos, f.yaw, 'void', 2.4, 1.45, true);
        this.vfx.spawnRiftSusanooArmSweep(heroPos, f.yaw);
        const sweepCenter = new THREE.Vector3(f.x + dirX * 7.5, 0, f.z + dirZ * 7.5);
        f.pendingEvents.push({
          time: 0.96,
          fired: false,
          fn: () => {
            this.sfx.playPlunge();
            this.camShake = 0.68;
            if (this.cb.onSlashFlash) this.cb.onSlashFlash('#ff2e74');
            if (opp && canHit && Math.hypot(opp.x - sweepCenter.x, opp.z - sweepCenter.z) <= 14.5) {
              this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚔ TAY SUSANOO QUÉT NGANG!');
            }
          }
        });
      } else if (sk.type === 'burst_myriad_swords') {
        // AURELIA R: 20M GOLDEN SKY ARRAY + 36 GIANT SPIRIT SWORDS RAINING DOWN!
        this.vfx.spawnMyriadSwordsArray(tgtPos);
        if (opp && canHit && Math.hypot(opp.x - tgtPos.x, opp.z - tgtPos.z) <= 11.0) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '✨ VẠN KIẾM QUY TÔNG!');
        }
      } else if (sk.type === 'burst_terrain_pillars' || sk.type === 'burst_planet_befall') {
        // ATLAS R: GROUND SLAM ERUPTING 7 RANDOM PHYSICAL 3D ROCK TERRAIN OBSTACLES BLOCKING THE ARENA FOR 8s!
        this.sfx.playMeteor();
        const pillarsData = [];
        let attempts = 0;
        while (pillarsData.length < 7 && attempts < 80) {
          attempts++;
          const ang = Math.random() * Math.PI * 2;
          const dist = 4.8 + Math.random() * 14.5;
          const px = Math.cos(ang) * dist;
          const pz = Math.sin(ang) * dist;
          // Keep safe clearance around caster & avoid stacking pillars on each other
          if (Math.hypot(px - f.x, pz - f.z) < 3.4) continue;
          if (pillarsData.some(o => Math.hypot(px - o.x, pz - o.z) < 5.0)) continue;
          pillarsData.push({ x: px, z: pz, r: 1.7 + Math.random() * 0.6, h: 4.5 + Math.random() * 3.2, timer: 8.0 });
        }
        this.vfx.spawnTerrainPillarsEruption(heroPos, pillarsData, 8.0);
        for (const p of pillarsData) this.activeObstacles.push(p);
        f.shield = Math.min(f.maxHp * 0.40, f.shield + Math.round(f.maxHp * 0.20));
        if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 14.0) {
          opp.frozenTimer = Math.max(opp.frozenTimer, 1.25);
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⛰ ĐỊA HÌNH NHAM TRỤ!');
        }
      } else if (sk.type === 'burst_blood_moon') {
        // NYX R: 18M BLOOD MOON + 16M COLOSSAL CRIMSON SCYTHE SWEEP + 18% LIFESTEAL!
        this.sfx.playBloodScythe();
        this.vfx.spawnBloodMoonJudgment(tgtPos, f.yaw);
        if (opp && canHit && Math.hypot(opp.x - tgtPos.x, opp.z - tgtPos.z) <= 11.5) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🌙 HUYẾT NGUYỆT PHÁN XÉT!');
          const drain = Math.round(f.maxHp * (sk.lifestealPct || 0.18));
          f.hp = Math.min(f.maxHp, f.hp + drain);
          if (f.isLocal) this.spawnPopup(f.x, f.y + 2.3, f.z, `+${drain} HÚT MÁU`, '#ff6e85', true);
        }
      } else if (sk.type === 'burst_spirit_bomb') {
        // SOLARIS R: CONDENSE 10M GIANT SPIRIT BOMB OVERHEAD & HURL AT ENEMY FOR 18M DETONATION!
        const bombTarget = tgtPos.clone();
        f.vy = 10.5; f.grounded = false;
        f.actionLock = 1.05;
        this.vfx.spawnSpiritBomb(heroPos, bombTarget, 0.72, 1.48);
        f.pendingEvents.push({
          time: 1.48,
          fired: false,
          fn: () => {
            this.sfx.playMeteor();
            this.camShake = 0.74;
            if (this.cb.onSlashFlash) this.cb.onSlashFlash('#42e8ff');
            if (opp && canHit && Math.hypot(opp.x - bombTarget.x, opp.z - bombTarget.z) <= 14.5) {
              opp.vy = 10.5; opp.grounded = false;
              this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🔵 NGUYÊN KHÍ CẦU KHỔNG LỒ!');
            }
          }
        });
      } else if (sk.type === 'burst_perfect_susanoo') {
        // RENJI (SASUKE) R: SUMMON 7.8M 3D PERFECT SUSANOO FOR 10 FULL SECONDS + EMPOWER ALL 3 SKILLS!
        f.awakeTimer = 10.0;
        f.stunImmunity = Math.max(f.stunImmunity, 5.0);
        // Immediately refund 55% of U/I/O cooldowns so player can unleash Susanoo skills right away!
        for (let s = 0; s < 3; s++) f.cds[s] = Math.max(0, f.cds[s] * 0.45);
        this.vfx.spawnSusanooAwakenBurst(heroPos, f.yaw);
        this.spawnProjectile(f, opp, {
          speed: 28, range: 18.0, dmg: Math.round(dmg * 0.42), stun: 0.45, knockback: 4.0,
          style: 'swordwave', heavy: true, label: '🟣 ĐOẠN SƠN TRẢM!'
        });
        if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 12.5) {
          this.applyDamage(f, opp, Math.round(dmg * 0.78), sk.stun, sk.knockback, true, '🟣 SUSANOO TOÀN CHÂN THỂ!');
        }
      } else if (sk.type === 'burst_supernova') {
        // CHRONOS R: 18M SPINNING GALAXY SUPERNOVA + 1.2s TIME FREEZE!
        const novaTarget = tgtPos.clone();
        this.vfx.spawnSupernova(novaTarget);
        if (opp && canHit && Math.hypot(opp.x - novaTarget.x, opp.z - novaTarget.z) <= 12.5) {
          opp.frozenTimer = Math.max(opp.frozenTimer, 1.2);
        }
        f.pendingEvents.push({
          time: 1.05,
          fired: false,
          fn: () => {
            this.sfx.playMeteor();
            this.camShake = 0.68;
            if (this.cb.onSlashFlash) this.cb.onSlashFlash('#78f0ff');
            if (opp && canHit && Math.hypot(opp.x - novaTarget.x, opp.z - novaTarget.z) <= 13.5) {
              this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🌌 SIÊU TÂN TINH!');
            }
          }
        });
      } else if (sk.type === 'burst_toji_rampage') {
        // TOJI R (6-SECOND INVERTED SPEAR DRAW + HIGH-SKILL JUMP-TO-BLINK 4-STAGE AERIAL COMBO!):
        f.tojiUltTimer = 6.0;
        f.tojiUltStage = 0;
        f.awakeTimer = 6.0;
        f.stunImmunity = Math.max(f.stunImmunity, 2.5);
        f.dodgeIframes = Math.max(f.dodgeIframes, 0.75);
        f.actionLock = 0.24;
        this.sfx.playVoidSlash();
        this.sfx.playParry();
        this.vfx.spawnTojiRampageUltimate(heroPos, f.yaw);
        this.kickDirectionalShake(0.62, dirX, dirZ);
        if (this.cb.onSlashFlash) this.cb.onSlashFlash('#6cb4ff');
        if (f.isLocal) this.spawnPopup(f.x, f.y + 2.8, f.z, '⚔ THIÊN NGHỊCH MÂU 6s · NHẢY (SPACE) + ĐÁNH ĐỂ DÍ ĐỊCH!', '#dceeff', true);
        if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 10.5) {
          if (opp.shield > 0) opp.shield = 0;
          this.applyDamage(f, opp, Math.round(dmg * 0.65), 0.50, 3.6, true, '⚔ RÚT THIÊN NGHỊCH MÂU!', false, true, 'burst');
        }
      } else if (sk.type === 'burst_chimera_garden') {
        // MEGUMI R + PASSIVE (Bố Trận Thập Ảnh · Bát Ác Kiếm):
        // - If HP <= 50%: Automatically summons Colossal Ally MAHORAGA (10s) FREE alongside Chimera Shadow Garden!
        // - If HP > 50% AND player Holds R (0.45s) or presses T (opts.sacrifice): Sacrifices EXACTLY 45% OF CURRENT HP to summon Ally MAHORAGA immediately!
        const domCenter = new THREE.Vector3(f.x, 0, f.z);
        const isLowHp = f.hp <= f.maxHp * 0.50;
        const doSacrifice = Boolean(opts && opts.sacrifice) && !isLowHp;
        let summonMahoraga = isLowHp || doSacrifice;
        if (doSacrifice) {
          const sacAmt = Math.max(1, Math.floor(f.hp * 0.45));
          f.hp = Math.max(1, f.hp - sacAmt);
          this.spawnPopup(f.x, f.y + 3.4, f.z, `☸ HIẾN TẾ 45% MÁU (-${sacAmt} HP) · TRIỆU HỒI MAHORAGA!`, '#ffe066', true);
        }
        f.awakeTimer = summonMahoraga ? 10.0 : 8.0;
        f.dodgeIframes = Math.max(f.dodgeIframes, 1.15);
        this.vfx.spawnMegumiChimeraGarden(domCenter, 20.0);
        this.activeDomains.push({ kind: 'time_slow', owner: f, target: opp, pos: domCenter.clone(), radius: 20.0, timer: 8.0 });
        this.camShake = 0.76;
        if (this.cb.onSlashFlash) this.cb.onSlashFlash(summonMahoraga ? '#ffe066' : '#4e8cff');
        this.spawnPopup(f.x, f.y + 3.0, f.z, summonMahoraga ? '☸ KHẢM HỢP ÁM Ế ĐÌNH × THẦN TƯỚNG MAHORAGA!' : '🌑 BÀNH TRƯỚNG LÃNH ĐỊA: KHẢM HỢP ÁM Ế ĐÌNH!', summonMahoraga ? '#ffe066' : '#9ac2ff', true);
        if (summonMahoraga) {
          this.spawnMegumiMahoragaAlly(f, opp, 10.0);
          if (f.isLocal && this.mode === 'online' && this.netSend) {
            this.netSend({ type: 'fx', kind: 'megumi_mahoraga_ally', x: f.x, y: f.y, z: f.z, yaw: f.yaw, el: 'divine' });
          }
        }
        // Beat 1 (0.24s): Twin Shadow Divine Dogs tear onto enemy!
        f.pendingEvents.push({
          time: 0.24,
          fired: false,
          fn: () => {
            const tp = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 10, 0, f.z + dirZ * 10);
            this.vfx.spawnMegumiDivineDog(new THREE.Vector3(tp.x - 6, 0, tp.z - 5), tp, Math.atan2(6, 5));
            this.vfx.spawnMegumiDivineDog(new THREE.Vector3(tp.x + 6, 0, tp.z - 5), tp, Math.atan2(-6, 5));
            this.sfx.playVoidSlash();
            if (opp && canHit && Math.hypot(opp.x - domCenter.x, opp.z - domCenter.z) <= 21.5) {
              this.applyDamage(f, opp, Math.round(dmg * 0.22), 0.35, 1.0, false, '🐺 SONG NGỌC KHUYỂN!', false, false, 'burst');
            }
          }
        });
        // Beat 2 (0.56s): Giant Nue Lightning Swoop inside Domain!
        f.pendingEvents.push({
          time: 0.56,
          fired: false,
          fn: () => {
            const tp = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 10, 0, f.z + dirZ * 10);
            this.vfx.spawnMegumiNue(tp, f.yaw);
            this.sfx.playParry();
            if (opp && canHit && Math.hypot(opp.x - domCenter.x, opp.z - domCenter.z) <= 21.5) {
              if (!opp.hero.isBoss) { opp.vy = 8.5; opp.grounded = false; }
              this.applyDamage(f, opp, Math.round(dmg * 0.28), 0.55, 1.5, true, '⚡ LÔI ĐIỂU NUE!', false, false, 'burst');
            }
          }
        });
        // Beat 3 (0.92s): Chimera Shadow Clones + Shadow Eruption Finisher!
        f.pendingEvents.push({
          time: 0.92,
          fired: false,
          fn: () => {
            const tp = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 10, 0, f.z + dirZ * 10);
            this.vfx.spawnPhantomClone(new THREE.Vector3(tp.x - 2.4, 0, tp.z), f.yaw, 'shadow', 1.1);
            this.vfx.spawnPhantomClone(new THREE.Vector3(tp.x + 2.4, 0, tp.z), f.yaw + Math.PI, 'shadow', 1.1);
            this.vfx.spawnPlungeShockwave(tp, 'shadow', 10.5);
            this.sfx.playPlunge();
            this.camShake = 0.85;
            if (opp && canHit && Math.hypot(opp.x - domCenter.x, opp.z - domCenter.z) <= 22.0) {
              if (opp.shield > 0) opp.shield = 0;
              this.applyDamage(f, opp, Math.round(dmg * 0.48), sk.stun, sk.knockback, true, '🌑 KHẢM HỢP ÁM Ế ĐÌNH!', false, true, 'burst');
            }
          }
        });
      } else if (sk.type === 'burst_gojo_purple') {
        // GOJO (JJK) R UPGRADED: FULL-MAP 65-METER HOLLOW PURPLE ERASURE (HITS ANYWHERE ON THE ENTIRE ARENA!)
        this.faceTarget(f, opp);
        const aimDirX = Math.sin(f.yaw); const aimDirZ = Math.cos(f.yaw);
        this.vfx.spawnGojoHollowPurple(heroPos, f.yaw, 0.72, 1.65);
        f.shield = Math.min(f.maxHp * 0.42, f.shield + Math.round(f.maxHp * 0.16));
        if (opp && canHit) {
          // Infinite Void brief domain lock anywhere on the map!
          opp.frozenTimer = Math.max(opp.frozenTimer, 1.35);
          this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '♾ VÔ LƯỢNG KHÔNG XỨ!', '#a8e6ff', true);
        }
        const targetDist = opp ? Math.hypot(opp.x - f.x, opp.z - f.z) : 14.0;
        const impactTime = 0.74 + Math.min(1.50, (targetDist / 65.0) * 1.65);
        f.pendingEvents.push({
          time: impactTime,
          fired: false,
          fn: () => {
            this.sfx.playMeteor();
            this.camShake = 0.84;
            if (this.cb.onSlashFlash) this.cb.onSlashFlash('#b85cff');
            if (opp && canHit) {
              const rx = opp.x - f.x; const rz = opp.z - f.z;
              const fwd = rx * aimDirX + rz * aimDirZ;
              const perp = Math.abs(rx * (-aimDirZ) + rz * aimDirX);
              // Unlimited full-map 68m beam corridor!
              if ((fwd >= -3.0 && fwd <= 68.0 && perp <= 6.8) || Math.hypot(rx, rz) <= 11.5) {
                if (opp.shield > 0) opp.shield = 0;
                this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🟣 HƯ THỨC: TỬ TOÀN BẢN ĐỒ!');
              }
            }
          }
        });
      } else if (sk.type === 'burst_malevolent_shrine') {
        // SUKUNA ULTIMATE (R): DOMAIN EXPANSION — PHỤC MA NGỰ TRÙ TỬ (22m Relentless Spatial Slash Storm + Fuga Finisher, PIERCES INFINITY!)
        const domCenter = new THREE.Vector3(f.x, 0, f.z);
        this.vfx.spawnMalevolentShrineDomain(domCenter, 22.0);
        this.camShake = 0.85;
        if (this.cb.onSlashFlash) this.cb.onSlashFlash('#ff1632');
        this.spawnPopup(f.x, f.y + 3.0, f.z, '⛩ BÀNH TRƯỚNG LÃNH ĐỊA: PHỤC MA NGỰ TRÙ TỬ!', '#ff3858', true);
        const slashBeats = [0.22, 0.44, 0.66, 0.88];
        slashBeats.forEach((bt, idx) => {
          f.pendingEvents.push({
            time: bt,
            fired: false,
            fn: () => {
              this.sfx.playVoidSlash();
              if (opp && canHit && Math.hypot(opp.x - domCenter.x, opp.z - domCenter.z) <= 24.0) {
                this.vfx.spawnSukunaCleave(new THREE.Vector3(opp.x, opp.y, opp.z));
                this.applyDamage(f, opp, Math.round(dmg * 0.16), 0.25, 0.4, idx === 3, idx === 0 ? '⛩ PHỤC MA · GIẢI!' : '🩸 PHỤC MA · BÁT!', false, true, 'burst');
              }
            }
          });
        });
        f.pendingEvents.push({
          time: 1.08,
          fired: false,
          fn: () => {
            const endTgt = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 14, 0, f.z + dirZ * 14);
            this.vfx.spawnSukunaFuga(new THREE.Vector3(f.x, f.y, f.z), endTgt, f.yaw);
            this.sfx.playPlunge();
            this.camShake = 0.92;
            if (opp && canHit && Math.hypot(opp.x - domCenter.x, opp.z - domCenter.z) <= 25.0) {
              if (opp.shield > 0) opp.shield = 0;
              this.applyDamage(f, opp, Math.round(dmg * 0.44), sk.stun, sk.knockback, true, '🔥 KHAI · PHỤC MA LIỆT HỎA!', false, true, 'burst');
            }
          }
        });
      } else if (sk.type === 'burst_maho_rampage') {
        // BOSS MAHORAGA ULTIMATE (R): BÁT QUÁI ĐOẠN KHÔNG — Predatory Rampage + Golden Telegraph + Corner Dharma Wheel Click!
        const cPos = new THREE.Vector3(f.x, 0, f.z);
        f.animDuration = 1.25; f.actionLock = 0.95;
        f.adaptSpinStep = (f.adaptSpinStep || 0) + 1;
        this.vfx.spawnMahoragaTelegraph(cPos, 17.5, 0.58);
        this.triggerMahoragaWheelTurn({ side: 'right', step: f.adaptSpinStep, title: 'BÁT QUÁI ĐOẠN KHÔNG', sub: 'ÁP LỰC CỰC ĐẠI · NÉ NGAY!', pressureLevel: 3 });
        this.spawnPopup(f.x, f.y + 7.2, f.z, '☸ BÁT QUÁI ĐOẠN KHÔNG!', '#ffe066', true);
        f.pendingEvents.push({
          time: 0.62,
          fired: false,
          fn: () => {
            this.vfx.spawnMahoragaRampage(cPos);
            this.sfx.playPlunge();
            this.camShake = 0.95;
            if (opp && canHit && Math.hypot(opp.x - cPos.x, opp.z - cPos.z) <= 19.5) {
              this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚔ BÁT QUÁI ĐOẠN KHÔNG!', false, true, 'burst');
            }
          }
        });
      } else {
        // SYLPH R: DRAW GIANT 18M MAGIC CIRCLE -> SOAR 14M SKY-HIGH -> METEOR SLAM LAUNCHING ENEMY SKY-HIGH!
        const slamCenter = tgtPos.clone();
        this.vfx.spawnSkyHighCircleSlam(slamCenter, 0.72);
        f.vy = 23.5; // Soar SKY-HIGH (14m+ up!)
        f.grounded = false;
        f.actionLock = 0.95;
        // Mid-air glide right over the target center, then crush straight down!
        f.pendingEvents.push({
          time: 0.44,
          fired: false,
          fn: () => {
            f.x = slamCenter.x; f.z = slamCenter.z;
            f.vy = -34.0;
            f.anim = 'plunge';
          }
        });
        f.pendingEvents.push({
          time: 0.72,
          fired: false,
          fn: () => {
            f.y = 0; f.vy = 0; f.grounded = true;
            this.sfx.playPlunge();
            this.camShake = 0.68;
            if (opp && canHit && Math.hypot(opp.x - slamCenter.x, opp.z - slamCenter.z) <= 12.0) {
              opp.vy = 18.5; // LAUNCH ENEMY SKY-HIGH!
              opp.grounded = false;
              this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🐉 ĐẬP HẤT TUNG TRỜI!');
            }
          }
        });
      }

      if (f.isLocal && this.mode === 'online' && this.netSend) {
        this.netSend({ type: 'burst', kind: sk.type, x: f.x, y: f.y, z: f.z, tx: tgtPos.x, tz: tgtPos.z, yaw: f.yaw, el: f.hero.element, radius: sk.radius || 9.0 });
      }
      return true;
    }

    // ================= 12 UNIQUE FORTE SKILLS (E / Q / F) =================
    this.sfx.playSkill();

    if (sk.type === 'pyro_cross_rush') {
      f.vx = dirX * 18.0; f.vz = dirZ * 18.0;
      const pPos = new THREE.Vector3(f.x + dirX * 1.8, f.y, f.z + dirZ * 1.8);
      this.vfx.spawnSlash(pPos, f.yaw, 'pyro', 1.85, 0.55, true);
      this.vfx.spawnSlash(pPos, f.yaw, 'pyro', 1.85, -0.55, true);
      this.vfx.spawnMagicCircle(pPos, 'pyro', 3.2, 0.65);
      // Grant 2 manual Enhanced Flame Sword-Wave Basic Attacks for crisp hands-on feel!
      f.enhancedBasic = { kind: 'pyro_wave', charges: 2, maxCharges: 2, timer: 4.0, stage: 1, label: '🔥 HỎA SÓNG' };
      let bonus = 1.0;
      if (f.forteStacks >= 3) {
        f.forteStacks = 0; bonus = 1.40;
        this.vfx.spawnPhantomClone(pPos, f.yaw, 'pyro', 0.95);
        if (f.isLocal) this.spawnPopup(f.x, f.y + 2.4, f.z, '🔥 HỎA ẤN ẢNH ẢO!', '#ffaa44', true);
      } else {
        f.forteStacks = Math.min(3, f.forteStacks + 1);
      }
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= sk.range + 1.0) {
        this.applyDamage(f, opp, Math.round(dmg * bonus), sk.stun, sk.knockback, true);
      }
    } else if (sk.type === 'pyro_fissure') {
      this.camShake = Math.max(this.camShake, 0.35);
      let bonus = 1.0;
      if (f.forteStacks >= 3) {
        f.forteStacks = 0; bonus = 1.42;
        this.vfx.spawnPhantomClone(new THREE.Vector3(f.x + dirX * 2.5, 0, f.z + dirZ * 2.5), f.yaw, 'pyro', 0.95);
        if (f.isLocal) this.spawnPopup(f.x, f.y + 2.4, f.z, '🔥 BỘC PHÁT HỎA ẤN!', '#ffaa44', true);
      }
      let hit = false;
      for (let k = 1; k <= 3; k++) {
        const px = f.x + dirX * (k * 3.1); const pz = f.z + dirZ * (k * 3.1);
        this.vfx.spawnElementalZone(new THREE.Vector3(px, 0, pz), 'pyro', 2.5 + k * 0.35, 'pillar');
        if (!hit && opp && canHit && Math.hypot(opp.x - px, opp.z - pz) <= 3.4) {
          hit = true; this.applyDamage(f, opp, Math.round(dmg * bonus), sk.stun, sk.knockback, true);
        }
      }
    } else if (sk.type === 'pyro_aegis') {
      const fPos = new THREE.Vector3(f.x, 0, f.z);
      this.vfx.spawnPlungeShockwave(fPos, 'pyro', sk.radius || 5.4);
      this.vfx.spawnMagicCircle(fPos, 'pyro', 5.6, 3.5);
      this.activeDomains.push({ kind: 'lava', owner: f, target: opp, pos: fPos.clone(), radius: 5.8, timer: 3.5, tickAccum: 0.6, dmgPerTick: Math.round(f.hero.stats.atk * 0.34) });
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.radius || 5.4) + 0.5) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🔥 HỎA VỰC!');
    } else if (sk.type === 'electro_stiletto_blink') {
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.44;
      const fromPos = new THREE.Vector3(f.x, f.y, f.z);
      // Raijin FORTE: Leave active Thunder Clone at origin for 4.5s!
      f.clonePos.copy(fromPos); f.cloneTimer = 4.5;
      this.vfx.spawnPhantomClone(fromPos, f.yaw, 'electro', 1.4);
      const jumpD = opp ? Math.min(sk.dashDist, Math.max(0, Math.hypot(opp.x - f.x, opp.z - f.z) - 1.5)) : sk.dashDist;
      const { toPos } = this.startKineticDash(f, f.x + dirX * jumpD, f.z + dirZ * jumpD, 0.17, 'electro', { faceTarget: opp });
      const aimYaw = opp ? Math.atan2(opp.x - toPos.x, opp.z - toPos.z) : f.yaw;
      this.vfx.spawnSlash(toPos, aimYaw, 'electro', 1.85, 0.5, true);
      this.vfx.spawnSlash(toPos, aimYaw, 'electro', 1.85, -0.5, true);
      f.enhancedBasic = { kind: 'raijin_flash', charges: 2, maxCharges: 2, timer: 4.0, stage: 1, label: '⚡ LÔI THIỂM' };
      if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 4.6) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true);
    } else if (sk.type === 'electro_flurry') {
      f.vx = dirX * 11.5; f.vz = dirZ * 11.5;
      const pPos = new THREE.Vector3(f.x, f.y, f.z);
      f.clonePos.copy(pPos); f.cloneTimer = 4.5;
      this.vfx.spawnMagicCircle(pPos, 'electro', 5.0, 0.65);
      for (let s = 0; s < 4; s++) this.vfx.spawnSlash(pPos, f.yaw + s * Math.PI * 0.5, 'electro', 1.95, (s - 1.5) * 0.35, true);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.radius || 5.0) + 0.6) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true);
    } else if (sk.type === 'electro_prison') {
      const tx = opp ? opp.x : f.x + dirX * 7.5; const tz = opp ? opp.z : f.z + dirZ * 7.5;
      const d = Math.hypot(tx - f.x, tz - f.z); const ratio = d > sk.range ? sk.range / d : 1;
      const fxPos = new THREE.Vector3(f.x + (tx - f.x) * ratio, 0, f.z + (tz - f.z) * ratio);
      this.vfx.spawnElementalZone(fxPos, 'electro', sk.radius || 3.4, 'bolt');
      this.vfx.spawnHitSparks(fxPos, 'electro', 14, true);
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= (sk.radius || 3.4) + 0.8) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true);
    } else if (sk.type === 'cryo_lotus_backstep') {
      const lotusPos = new THREE.Vector3(f.x, 0, f.z);
      this.vfx.spawnCryoLotus(lotusPos, sk.radius || 4.5);
      f.vx = -dirX * 15.0; f.vz = -dirZ * 15.0; f.vy = 6.4; f.grounded = false;
      if (opp && canHit && Math.hypot(opp.x - lotusPos.x, opp.z - lotusPos.z) <= (sk.radius || 4.5) + 0.6) {
        opp.frostMarks = Math.min(3, (opp.frostMarks || 0) + 1);
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '❄ TINH THỂ BĂNG');
      }
    } else if (sk.type === 'cryo_arrow_rain') {
      const tx = opp ? opp.x : f.x + dirX * 9.0; const tz = opp ? opp.z : f.z + dirZ * 9.0;
      const d = Math.hypot(tx - f.x, tz - f.z); const ratio = d > sk.range ? sk.range / d : 1;
      const fxPos = new THREE.Vector3(f.x + (tx - f.x) * ratio, 0, f.z + (tz - f.z) * ratio);
      this.vfx.spawnArrowRain(fxPos, sk.radius || 4.6, false);
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= (sk.radius || 4.6) + 0.8) {
        opp.frostMarks = Math.min(3, (opp.frostMarks || 0) + 1);
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true);
      }
    } else if (sk.type === 'cryo_frostflake_arrow') {
      // Selene FORTE: Fires instant Crystal Prism Laser detonating ALL Frost Marks!
      const startP = new THREE.Vector3(f.x, f.y, f.z);
      const endP = opp ? new THREE.Vector3(opp.x, opp.y, opp.z) : new THREE.Vector3(f.x + dirX * 15, 0, f.z + dirZ * 15);
      this.vfx.spawnCrystalLaser(startP, endP, 'cryo');
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.range || 17.5)) {
        const marks = opp.frostMarks || 0;
        opp.frostMarks = 0;
        const shatterMult = 1.0 + marks * 0.22;
        this.applyDamage(f, opp, Math.round(dmg * shatterMult), sk.stun, sk.knockback, true, marks > 0 ? `❄ NỔ ${marks} TINH THỂ!` : 'LASER BĂNG!');
      }
    } else if (sk.type === 'anemo_wind_lunge') {
      const { fromPos, toPos } = this.startKineticDash(f, f.x + dirX * (sk.dashDist || 7.0), f.z + dirZ * (sk.dashDist || 7.0), 0.17, 'anemo', { faceTarget: opp });
      f.forteStacks = Math.min(3, f.forteStacks + 1);
      this.vfx.spawnSlash(toPos, f.yaw, 'anemo', 1.9, 0.12, true);
      if (opp && canHit) {
        const midX = (fromPos.x + toPos.x) * 0.5; const midZ = (fromPos.z + toPos.z) * 0.5;
        if (Math.hypot(opp.x - midX, opp.z - midZ) <= 4.4 || Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 3.8) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true);
        }
      }
    } else if (sk.type === 'anemo_vortex_pull') {
      // Sylph FORTE: Summons swirling 3D Jade Wind Dragon Vortex!
      const fxPos = new THREE.Vector3(f.x + dirX * 4.8, 0, f.z + dirZ * 4.8);
      this.vfx.spawnElementalZone(fxPos, 'anemo', sk.radius || 5.0, 'vortex');
      this.vfx.spawnJadeDragon(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 11.0);
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= (sk.radius || 5.0) + 1.2) {
        opp.x = fxPos.x + (opp.x - fxPos.x) * 0.3; opp.z = fxPos.z + (opp.z - fxPos.z) * 0.3;
        opp.vy = 8.4; opp.grounded = false;
        this.applyDamage(f, opp, dmg, sk.stun, 0, true, '🐉 THANH LONG LỐC!');
      }
    } else if (sk.type === 'anemo_sky_vault') {
      f.vy = 16.5; f.grounded = false; f.vx = dirX * 6.8; f.vz = dirZ * 6.8;
      this.vfx.spawnPlungeShockwave(new THREE.Vector3(f.x, f.y, f.z), 'anemo', 4.2);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 4.6) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, false);
    } else if (sk.type === 'void_iaido_dash') {
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.44;
      const { fromPos, toPos } = this.startKineticDash(f, f.x + dirX * (sk.dashDist || 8.6), f.z + dirZ * (sk.dashDist || 8.6), 0.17, 'void', { faceTarget: opp });
      this.sfx.playVoidSlash();
      this.vfx.spawnSlash(toPos, f.yaw, 'void', 1.85, 0.25, true);
      if (opp && canHit) {
        const midX = (fromPos.x + toPos.x) * 0.5; const midZ = (fromPos.z + toPos.z) * 0.5;
        if (Math.hypot(opp.x - midX, opp.z - midZ) <= 4.8 || Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 4.0) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚔ CƯ HỢP TRẢM!');
        }
      }
    } else if (sk.type === 'void_crescent_wave') {
      for (const off of [-0.10, 0.10]) {
        this.spawnProjectile(f, opp, { speed: sk.speed || 29, range: sk.range || 15, dmg: Math.round(dmg * 0.58), stun: sk.stun, knockback: sk.knockback, style: 'voidwave', yawOffset: off, heavy: true });
      }
      this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 'void', 1.5, 0.1, true);
    } else if (sk.type === 'void_counter_stance') {
      // KURO O (Differentiated!): High-Speed Backstab Counter Dash!
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.46;
      f.counterReady = true;
      const fromPos = new THREE.Vector3(f.x, f.y, f.z);
      if (opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.range || 11.5)) {
        const bx = opp.x - Math.sin(opp.yaw) * 2.1; const bz = opp.z - Math.cos(opp.yaw) * 2.1;
        const { toPos } = this.startKineticDash(f, bx, bz, 0.16, 'void', { faceTarget: opp });
        const aimYaw = Math.atan2(opp.x - toPos.x, opp.z - toPos.z);
        this.vfx.spawnSlash(toPos, aimYaw, 'void', 2.2, 0.4, true);
        if (canHit) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚔ PHẢN TRẢM SAU LƯNG!');
      } else {
        this.vfx.spawnPlungeShockwave(fromPos, 'void', 5.2);
      }
    } else if (sk.type === 'light_homing_swords') {
      for (let i = 0; i < 6; i++) {
        const off = (i - 2.5) * 0.08;
        this.spawnProjectile(f, opp, { speed: 30 + (i % 2) * 3, range: sk.range || 16.5, dmg: Math.round(dmg * 0.24), stun: 0.14, knockback: 0.6, style: 'spiritsword', yawOffset: off, heavy: i === 2 || i === 3 });
      }
      this.vfx.spawnMagicCircle(new THREE.Vector3(f.x, f.y, f.z), 'light', 3.4, 0.6);
    } else if (sk.type === 'light_sword_cage') {
      const tx = opp ? opp.x : f.x + dirX * 9.0; const tz = opp ? opp.z : f.z + dirZ * 9.0;
      const d = Math.hypot(tx - f.x, tz - f.z); const ratio = d > sk.range ? sk.range / d : 1;
      const fxPos = new THREE.Vector3(f.x + (tx - f.x) * ratio, 0, f.z + (tz - f.z) * ratio);
      this.vfx.spawnSwordCage(fxPos, sk.radius || 4.8);
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= (sk.radius || 4.8) + 0.8) {
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '✨ KIẾM TRẬN GIAM!');
      }
    } else if (sk.type === 'light_blade_aegis') {
      // AURELIA O (Differentiated!): Summons 3 Sequential Autonomous Homing Spirit Sword Volleys!
      this.vfx.spawnMagicCircle(new THREE.Vector3(f.x, f.y, f.z), 'light', 4.4, 1.4);
      for (let v = 0; v < 3; v++) {
        f.pendingEvents.push({
          time: 0.08 + v * 0.42,
          fired: false,
          fn: () => {
            if (f.hp <= 0) return;
            this.faceTarget(f, opp);
            for (const off of [-0.07, 0.07]) {
              this.spawnProjectile(f, opp, { speed: 32, range: 16, dmg: Math.round(dmg * 0.24), stun: 0.14, knockback: 0.9, style: 'spiritsword', yawOffset: off, heavy: v === 2, label: v === 2 ? '✨ KIẾM HỘ CHỦ!' : null });
            }
          }
        });
      }
    } else if (sk.type === 'geo_breaker_punch') {
      f.vx = dirX * 20.0; f.vz = dirZ * 20.0;
      const pPos = new THREE.Vector3(f.x + dirX * 2.0, f.y, f.z + dirZ * 2.0);
      this.vfx.spawnPlungeShockwave(pPos, 'geo', 4.6);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.range || 7.5)) {
        if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 PHÁ KHIÊN!', '#ffd866', true); }
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '✊ XUNG QUYỀN!');
      }
    } else if (sk.type === 'geo_quake_barrage') {
      this.vfx.spawnPlungeShockwave(new THREE.Vector3(f.x, f.y, f.z), 'geo', sk.radius || 5.4);
      this.vfx.spawnGroundCrater(new THREE.Vector3(f.x, f.y, f.z), 'geo', 5.8, 4.0);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.radius || 5.4) + 0.8) {
        opp.vy = 7.5; opp.grounded = false;
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '💥 ĐỊA LIỆT QUYỀN!');
      }
    } else if (sk.type === 'geo_jade_armor') {
      f.stunImmunity = Math.max(f.stunImmunity, 2.5);
      this.vfx.spawnMagicCircle(new THREE.Vector3(f.x, f.y, f.z), 'geo', 5.0, 1.0);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 5.2) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, false);
    } else if (sk.type === 'blood_phantom_dash') {
      const { fromPos, toPos } = this.startKineticDash(f, f.x + dirX * (sk.dashDist || 7.8), f.z + dirZ * (sk.dashDist || 7.8), 0.17, 'blood', { perfect: true, faceTarget: opp });
      this.sfx.playBloodScythe();
      this.vfx.spawnSlash(toPos, f.yaw, 'blood', 1.8, 0.35, true);
      if (opp && canHit) {
        const midX = (fromPos.x + toPos.x) * 0.5; const midZ = (fromPos.z + toPos.z) * 0.5;
        if (Math.hypot(opp.x - midX, opp.z - midZ) <= 4.6 || Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 4.0) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🩸 HUYẾT XUYÊN!');
          const drain = Math.round(f.maxHp * (sk.lifestealPct || 0.06));
          f.hp = Math.min(f.maxHp, f.hp + drain);
          if (f.isLocal) this.spawnPopup(toPos.x, f.y + 2.2, toPos.z, `+${drain}`, '#ff6e85', false);
        }
      }
    } else if (sk.type === 'blood_reaper_spin') {
      const pPos = new THREE.Vector3(f.x, f.y, f.z);
      this.sfx.playBloodScythe();
      this.vfx.spawnMagicCircle(pPos, 'blood', sk.radius || 6.0, 0.85);
      for (let s = 0; s < 3; s++) this.vfx.spawnSlash(pPos, f.yaw + s * 2.1, 'blood', 1.85, 0.12, true);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.radius || 6.0) + 0.6) {
        opp.x = f.x + (opp.x - f.x) * 0.35; opp.z = f.z + (opp.z - f.z) * 0.35;
        this.applyDamage(f, opp, dmg, sk.stun, 0, true, '🩸 LIÊM XOÁY!');
        const drain = Math.round(f.maxHp * (sk.lifestealPct || 0.08));
        f.hp = Math.min(f.maxHp, f.hp + drain);
        if (f.isLocal) this.spawnPopup(f.x, f.y + 2.2, f.z, `+${drain}`, '#ff6e85', false);
      }
    } else if (sk.type === 'blood_mist_veil') {
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.42;
      f.dodgeIframes = Math.max(f.dodgeIframes, 1.10);
      f.blinkVanish = 0.45;
      f.vx = -dirX * 14.0; f.vz = -dirZ * 14.0;
      this.vfx.spawnPlungeShockwave(new THREE.Vector3(f.x, f.y, f.z), 'blood', 4.8);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 5.2) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, false, '🩸 TÀNG HÌNH!');
    } else if (sk.type === 'ki_barrage') {
      // SOLARIS U: 5 Rapid Fanning Plasma Ki Orbs!
      for (let i = 0; i < 5; i++) {
        const off = (i - 2) * 0.11;
        this.spawnProjectile(f, opp, { speed: 30 + (i % 2) * 2.5, range: sk.range || 17, dmg: Math.round(dmg * 0.30), stun: 0.16, knockback: 0.9, style: 'kiblast', yawOffset: off, heavy: i === 2 });
      }
      this.vfx.spawnMagicCircle(new THREE.Vector3(f.x, f.y, f.z), 'plasma', 3.4, 0.65);
    } else if (sk.type === 'ki_beam') {
      // SOLARIS I: 18-METER KAMEHAMEHA PLASMA BEAM CANNON!
      const origin = new THREE.Vector3(f.x, f.y, f.z);
      this.vfx.spawnKiBeam(origin, f.yaw, 18.0);
      this.camShake = Math.max(this.camShake, 0.42);
      if (opp && canHit) {
        const rx = opp.x - f.x; const rz = opp.z - f.z;
        const fwd = rx * dirX + rz * dirZ;
        const perp = Math.abs(rx * (-dirZ) + rz * dirX);
        if (fwd >= -1.0 && fwd <= 18.5 && perp <= 2.6) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚡ THÁI DƯƠNG QUANG PHÁO!');
        }
      }
    } else if (sk.type === 'ki_barrier') {
      // SOLARIS O (Differentiated!): High-Speed Back-Dash + Push Plasma Comet!
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.40;
      const { toPos } = this.startKineticDash(f, f.x - dirX * 7.2, f.z - dirZ * 7.2, 0.16, 'plasma', { faceTarget: opp });
      this.spawnProjectile(f, opp, { startX: toPos.x, startZ: toPos.z, speed: 32, range: 15.0, dmg, stun: sk.stun, knockback: sk.knockback, style: 'kicomet', heavy: true, label: '🔵 THUẤN THÂN!' });
    } else if (sk.type === 'sasuke_chidori') {
      // RENJI U: Normal = Chidori Lightning Dash | In 10s Susanoo = COLOSSAL SUSANOO THUNDER LANCE!
      const inSus = f.awakeTimer > 0;
      if (inSus) {
        this.sfx.playParry();
        this.camShake = Math.max(this.camShake, 0.45);
        this.spawnProjectile(f, opp, { speed: 34, range: 17.5, dmg: Math.round(dmg * 1.25), stun: 0.62, knockback: 4.4, style: 'susanoo_lance', heavy: true, label: '⚡ SUSANOO LÔI THƯƠNG!' });
        this.vfx.spawnElementalZone(new THREE.Vector3(f.x + dirX * 3.5, 0, f.z + dirZ * 3.5), 'uchiha', 4.6, 'bolt');
      } else {
        const { fromPos, toPos } = this.startKineticDash(f, f.x + dirX * (sk.dashDist || 9.2), f.z + dirZ * (sk.dashDist || 9.2), 0.17, 'electro', { perfect: true, faceTarget: opp });
        this.vfx.spawnElementalZone(toPos, 'electro', 3.4, 'bolt');
        f.enhancedBasic = { kind: 'renji_chidori', charges: 2, maxCharges: 2, timer: 4.0, stage: 1, label: '⚡ LÔI KIẾM' };
        if (opp && canHit) {
          const midX = (fromPos.x + toPos.x) * 0.5; const midZ = (fromPos.z + toPos.z) * 0.5;
          if (Math.hypot(opp.x - midX, opp.z - midZ) <= 4.6 || Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 4.0) {
            this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚡ THIÊN ĐIỂU CHIDORI!');
          }
        }
      }
    } else if (sk.type === 'sasuke_amaterasu') {
      // RENJI I: Normal = Black Flame Amaterasu DoT | In 10s Susanoo = COLOSSAL KAGUTSUCHI BLACK-FLAME ARROW + 8M SEA OF FIRE!
      const inSus = f.awakeTimer > 0;
      const tx = opp ? opp.x : f.x + dirX * 8.5; const tz = opp ? opp.z : f.z + dirZ * 8.5;
      const d = Math.hypot(tx - f.x, tz - f.z); const ratio = d > sk.range ? sk.range / d : 1;
      const fxPos = new THREE.Vector3(f.x + (tx - f.x) * ratio, 0, f.z + (tz - f.z) * ratio);
      const fireRad = inSus ? 7.4 : (sk.radius || 4.6);
      if (inSus) {
        this.spawnProjectile(f, opp, { speed: 34, range: 18.0, dmg: Math.round(dmg * 0.65), stun: 0.48, knockback: 3.6, style: 'susanoo_arrow', heavy: true, label: '🔥 SUSANOO HẮC TIỄN!' });
      }
      this.vfx.spawnAmaterasuFlames(fxPos, fireRad, 4.5);
      this.activeDomains.push({
        kind: 'amaterasu', owner: f, target: opp, pos: fxPos.clone(), radius: fireRad,
        timer: 4.5, tickAccum: 0.7, dmgPerTick: Math.round(f.hero.stats.atk * (inSus ? 0.46 : 0.34))
      });
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= fireRad + 0.6) {
        this.applyDamage(f, opp, Math.round(dmg * (inSus ? 0.92 : 0.78)), sk.stun, sk.knockback, true, inSus ? '🔥 SUSANOO HẮC VIÊM!' : '🖤 HẮC VIÊM AMATERASU!');
      }
    } else if (sk.type === 'sasuke_swap') {
      // RENJI O: Normal = Amenotejikara Instant Position Swap! | In 10s Susanoo = COLOSSAL WING QUAKE + 22% SUSANOO SHIELD!
      const inSus = f.awakeTimer > 0;
      if (inSus) {
        f.shield = Math.min(f.maxHp * 0.45, f.shield + Math.round(f.maxHp * 0.22));
        this.vfx.spawnSusanooWingQuake(new THREE.Vector3(f.x, f.y, f.z), 9.0);
        this.camShake = Math.max(this.camShake, 0.48);
        if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 9.2) {
          this.applyDamage(f, opp, Math.round(dmg * 1.32), 0.72, 6.4, true, '🟣 SUSANOO CÁNH ĐỊA CHẤN!');
        }
      } else {
        f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.42;
        const oldSelf = new THREE.Vector3(f.x, f.y, f.z);
        if (opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.range || 16.0)) {
          const oldOpp = new THREE.Vector3(opp.x, opp.y, opp.z);
          if (f.isLocal || this.mode !== 'online') {
            f.x = oldOpp.x; f.z = oldOpp.z;
            opp.x = oldSelf.x; opp.z = oldSelf.z;
          }
          this.faceTarget(f, opp);
          this.vfx.spawnAfterimageFlash(oldSelf, oldOpp, 'uchiha');
          this.vfx.spawnSlash(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 'uchiha', 1.8, 0.3, true);
          if (canHit) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '👁 THIÊN THỦ LỰC!');
        } else {
          this.vfx.spawnPlungeShockwave(oldSelf, 'uchiha', 5.2);
        }
      }
    } else if (sk.type === 'cosmos_singularity') {
      // CHRONOS U: 3D Black Hole pulling enemy inward & exploding!
      const tx = opp ? opp.x : f.x + dirX * 8.5; const tz = opp ? opp.z : f.z + dirZ * 8.5;
      const d = Math.hypot(tx - f.x, tz - f.z); const ratio = d > sk.range ? sk.range / d : 1;
      const fxPos = new THREE.Vector3(f.x + (tx - f.x) * ratio, 0, f.z + (tz - f.z) * ratio);
      this.vfx.spawnBlackHole(fxPos, sk.radius || 5.8, 2.5);
      this.activeDomains.push({
        kind: 'black_hole', owner: f, target: opp, pos: fxPos.clone(), radius: sk.radius || 5.8,
        timer: 2.35, dmgBurst: Math.round(dmg * 0.65)
      });
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= (sk.radius || 5.8) + 0.6) {
        this.applyDamage(f, opp, Math.round(dmg * 0.55), sk.stun, 0, true, '🌌 HỐ ĐEN TRỌNG LỰC!');
      }
    } else if (sk.type === 'cosmos_rewind') {
      // CHRONOS I: Golden Time Clock Rewind — Back-step + Heal 14% + Shield 14% + Reduce U CD by 3s!
      const oldP = new THREE.Vector3(f.x, f.y, f.z);
      this.vfx.spawnTimeClockRewind(oldP);
      f.cds[0] = Math.max(0, f.cds[0] - 3.0);
      f.vx = -dirX * 14.0; f.vz = -dirZ * 14.0;
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 5.5) this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, false, '⏳ NGHỊCH CHUYỂN!');
    } else if (sk.type === 'cosmos_time_slice') {
      // CHRONOS O: 3 Crossed Space-Time Slices + 45% Slow Field!
      const tx = opp ? opp.x : f.x + dirX * 8.5; const tz = opp ? opp.z : f.z + dirZ * 8.5;
      const d = Math.hypot(tx - f.x, tz - f.z); const ratio = d > sk.range ? sk.range / d : 1;
      const fxPos = new THREE.Vector3(f.x + (tx - f.x) * ratio, 0.8, f.z + (tz - f.z) * ratio);
      for (let s = 0; s < 3; s++) this.vfx.spawnSlash(fxPos, f.yaw + s * 1.05, 'cosmos', 2.2, (s - 1) * 0.65, true);
      this.activeDomains.push({ kind: 'time_slow', owner: f, target: opp, pos: fxPos.clone(), radius: 6.0, timer: 2.5 });
      if (opp && canHit && Math.hypot(opp.x - fxPos.x, opp.z - fxPos.z) <= 5.6) {
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⏳ CẮT KHÔNG GIAN!');
      }
    } else if (sk.type === 'gojo_blue_blitz' || sk.type === 'gojo_blue') {
      // GOJO INTERACTIVE U SKILL: High-Speed Visible Spatial Dash Strike -> Unlocks 3 Manual Enhanced Basic Attacks!
      const tgt = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 7.0, 0, f.z + dirZ * 7.0);
      const jumpDist = opp ? Math.min(sk.range || 16.0, Math.max(0, Math.hypot(tgt.x - f.x, tgt.z - f.z) - 2.15)) : 7.0;
      const { toPos } = this.startKineticDash(f, f.x + dirX * jumpDist, f.z + dirZ * jumpDist, 0.16, 'plasma', { faceTarget: opp });
      const aimYaw = opp ? Math.atan2(opp.x - toPos.x, opp.z - toPos.z) : f.yaw;
      f.dodgeIframes = Math.max(f.dodgeIframes, 0.28);
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.36;
      f.actionLock = 0.22;

      this.vfx.spawnGojoTaijutsuStrike(toPos, aimYaw, 0);
      this.sfx.playSlash(0, 'gauntlets');

      // Unlock 3 Manual Enhanced Basic Attacks for 4.2 seconds (can weave Dodge L / Jump / Skills freely!)
      f.enhancedBasic = { kind: 'gojo_blitz', charges: 3, maxCharges: 3, timer: 4.2, stage: 1, label: '⚡ HẮC THIỂM' };
      if (f.isLocal) this.spawnPopup(toPos.x, f.y + 2.45, toPos.z, '🔵 THỨC 1 · ĐÁNH THƯỜNG x3!', '#7ef5ff', true);
      if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= 4.8) {
        this.applyDamage(f, opp, Math.round(dmg * 0.48), 0.26, 0.6, false, '🔵 THỨC 1: THUẤN DI!', false);
      }
    } else if (sk.type === 'gojo_red') {
      // GOJO I: REVERSAL RED — Blazing Crimson Repulsion Wave blows enemy far back & shatters shields!
      this.vfx.spawnGojoRed(new THREE.Vector3(f.x, f.y, f.z), f.yaw, 16.5);
      this.camShake = Math.max(this.camShake, 0.48);
      if (opp && canHit) {
        const rx = opp.x - f.x; const rz = opp.z - f.z;
        const fwd = rx * dirX + rz * dirZ;
        const perp = Math.abs(rx * (-dirZ) + rz * dirX);
        if (fwd >= -1.0 && fwd <= 16.8 && perp <= 3.0) {
          if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 HÁCH PHÁ KHIÊN!', '#ff5c77', true); }
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🔴 THUẬT THỨC: HÁCH!');
        }
      }
    } else if (sk.type === 'gojo_infinity') {
      // GOJO O: LIMITLESS INFINITY — FULL 3.0 SECONDS UNTOUCHABLE (CANNOT BE HIT BY ANY ATTACK/SKILL/ULT!)
      f.infinityTimer = 3.0;
      f.stunImmunity = Math.max(f.stunImmunity, 3.0);
      const pos = new THREE.Vector3(f.x, 0, f.z);
      this.vfx.spawnMagicCircle(pos, 'infinity', 6.2, 3.0);
      this.vfx.spawnPlungeShockwave(pos, 'infinity', 6.2);
      this.activeDomains.push({ kind: 'time_slow', owner: f, target: opp, pos: pos.clone(), radius: 6.4, timer: 3.0 });
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.5, f.z, '♾ VÔ HẠ HẠN 3s!', '#7ef5ff', true);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 6.4) {
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '♾ VÔ HẠ HẠN!');
      }
    } else if (sk.type === 'toji_spear_blitz') {
      // TOJI U: SONG CHÚ CỤ — Visible Supersonic Inverted Spear Dash + 2 Dual-Tool Enhanced Basics
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.34;
      const stopD = (opp && opp.hero.isBoss) ? 3.8 : 1.9;
      const jumpD = opp ? Math.min(sk.dashDist || 10.6, Math.max(1.5, Math.hypot(opp.x - f.x, opp.z - f.z) - stopD)) : (sk.dashDist || 10.6);
      const { fromPos, toPos } = this.startKineticDash(f, f.x + dirX * jumpD, f.z + dirZ * jumpD, 0.15, 'cursed', { faceTarget: opp });
      const aimYaw = opp ? Math.atan2(opp.x - toPos.x, opp.z - toPos.z) : f.yaw;
      f.dodgeIframes = Math.max(f.dodgeIframes, 0.34);
      this.sfx.playVoidSlash();
      if (f.isLocal) this.triggerFovKick(62, 0.30);
      this.vfx.spawnTojiStrike(toPos, aimYaw, 3);
      this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(toPos.x, f.y + 1.0, toPos.z), 1.25);
      f.enhancedBasic = { kind: 'toji_spear', charges: 2, maxCharges: 2, timer: 4.2, stage: 1, label: '⚡ SONG CHÚ CỤ (DU VÂN → MÂU)' };
      if (f.isLocal) this.spawnPopup(toPos.x, f.y + 2.45, toPos.z, '⚔ SONG CHÚ CỤ · ĐÁNH THƯỜNG x2!', '#e6f4ff', true);
      if (opp && canHit && (Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= (opp.hero.isBoss ? 7.8 : 5.6) || Math.hypot(opp.x - (fromPos.x + toPos.x) * 0.5, opp.z - (fromPos.z + toPos.z) * 0.5) <= 4.8)) {
        if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 PHÁ KHIÊN!', '#e6f4ff', true); }
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚔ SONG CHÚ CỤ · TRẢM!', false, true, 'skill0');
      }
    } else if (sk.type === 'toji_chain_pull') {
      // TOJI I: 18m VẠN LÝ XÍCH — Chains & Zips Toji Visibly Straight Into a Ground-Shattering Seismic Slam!
      const startP = new THREE.Vector3(f.x, f.y, f.z);
      const maxR = sk.range || 18.0;
      const inRange = opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= maxR;
      const endP = inRange ? new THREE.Vector3(opp.x, opp.y, opp.z) : new THREE.Vector3(f.x + dirX * 15.5, 0, f.z + dirZ * 15.5);
      this.vfx.spawnTojiChainWhip(startP, endP);
      this.sfx.playParry();
      if (inRange) {
        const dx = opp.x - f.x, dz = opp.z - f.z, d = Math.hypot(dx, dz) || 1;
        const stopD = opp.hero.isBoss ? 3.8 : 2.1;
        this.startKineticDash(f, opp.x - (dx / d) * stopD, opp.z - (dz / d) * stopD, 0.16, 'cursed', { faceTarget: opp });
        this.vfx.spawnGroundCrater(new THREE.Vector3(opp.x, 0, opp.z), 'cursed', 7.2, 3.6);
        this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(opp.x, opp.y + 1.0, opp.z), 1.5);
        this.sfx.playPlunge();
        this.kickDirectionalShake(0.54, dx, dz);
        if (canHit) {
          if (opp.shield > 0) opp.shield = 0;
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⛓ VẠN LÝ XÍCH · ĐẬP ĐẤT!', false, true, 'skill1');
        }
      }
    } else if (sk.type === 'toji_stealth_step') {
      // TOJI O: QUỶ BỘ · SÓNG ÂM — Instant Vanish (1.0s iframes + 2.2s stun immune) + Silver Sonic Boom Detonation + Next Strike 165% Ambush Crit!
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.30;
      const fromP = new THREE.Vector3(f.x, f.y, f.z);
      f.dodgeIframes = Math.max(f.dodgeIframes, 1.0);
      f.stunImmunity = Math.max(f.stunImmunity, 2.2);
      f.blinkVanish = 0.38;
      f.counterReady = true;
      f.awakeTimer = Math.max(f.awakeTimer, 3.8);
      let nx = f.x + dirX * 8.2, nz = f.z + dirZ * 8.2;
      if (opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= 13.0) {
        const stopD = opp.hero.isBoss ? 4.0 : 2.3;
        nx = opp.x - Math.sin(opp.yaw) * stopD; nz = opp.z - Math.cos(opp.yaw) * stopD;
      }
      const dc = Math.hypot(nx, nz); if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
      f.x = nx; f.z = nz;
      this.faceTarget(f, opp);
      if (f.isLocal) this.triggerFovKick(64, 0.36);
      this.vfx.spawnAfterimageFlash(fromP, new THREE.Vector3(f.x, f.y, f.z), 'cursed');
      this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(f.x, f.y + 1.0, f.z), 1.35);
      this.sfx.playTeleport(true);
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.4, f.z, '💨 QUỶ BỘ SÓNG ÂM · 165% ÁM SÁT!', '#e8f6ff', true);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (opp.hero.isBoss ? 7.8 : 5.4)) {
        this.applyDamage(f, opp, Math.round(dmg * 0.72), sk.stun, sk.knockback, true, '💨 SÓNG ÂM QUỶ BỘ!', false, true, 'skill2');
      }
    } else if (sk.type === 'megumi_divine_dog') {
      // MEGUMI U: NGỌC KHUYỂN · HỒN — Summon 3D Black Wolf leaping 15m onto target, breaking shields + unlocking 2 Shadow-Step attacks!
      const inRange = opp && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.range || 15.0);
      const tgtP = inRange ? new THREE.Vector3(opp.x, opp.y, opp.z) : new THREE.Vector3(f.x + dirX * 12.0, 0, f.z + dirZ * 12.0);
      this.vfx.spawnMegumiDivineDog(new THREE.Vector3(f.x, f.y, f.z), tgtP, f.yaw);
      this.sfx.playVoidSlash();
      f.enhancedBasic = { kind: 'megumi_shadow_chase', charges: 2, maxCharges: 2, timer: 4.2, stage: 1, label: '🌑 TRUY ẢNH KIẾM' };
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.45, f.z, '🐺 NGỌC KHUYỂN · ĐÁNH THƯỜNG x2!', '#9ac2ff', true);
      if (inRange && canHit) {
        if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 NGỌC KHUYỂN PHÁ KHIÊN!', '#9ac2ff', true); }
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🐺 NGỌC KHUYỂN · HỒN!', false, false, 'skill0');
      }
    } else if (sk.type === 'megumi_nue') {
      // MEGUMI I: LÔI ĐIỂU NUE — Giant Winged Thunderbird swoops with lightning, stunning 0.75s & launching!
      const distOpp = opp ? Math.hypot(opp.x - f.x, opp.z - f.z) : 10.0;
      const tgtP = opp && distOpp <= (sk.range || 16.5)
        ? new THREE.Vector3(opp.x, 0, opp.z)
        : new THREE.Vector3(f.x + dirX * Math.min(sk.range || 16.5, distOpp), 0, f.z + dirZ * Math.min(sk.range || 16.5, distOpp));
      this.vfx.spawnMegumiNue(tgtP, f.yaw);
      this.sfx.playParry();
      this.camShake = Math.max(this.camShake, 0.44);
      if (opp && canHit && Math.hypot(opp.x - tgtP.x, opp.z - tgtP.z) <= (sk.radius || 6.4) + (opp.hero.isBoss ? 2.4 : 0)) {
        if (!opp.hero.isBoss) { opp.vy = 8.8; opp.grounded = false; }
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚡ LÔI ĐIỂU NUE!', false, false, 'skill1');
      }
    } else if (sk.type === 'megumi_shadow_elephant') {
      // MEGUMI O: ĐỘN ẢNH · MÃN TƯỢNG — Shadow Dive (1.0s iframes + evade) -> Summons Max Elephant roaring pressurized water cannon!
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.34;
      const fromP = new THREE.Vector3(f.x, f.y, f.z);
      f.dodgeIframes = Math.max(f.dodgeIframes, 1.0);
      f.stunImmunity = Math.max(f.stunImmunity, 2.0);
      f.blinkVanish = 0.28;
      let nx = f.x - dirX * 5.2, nz = f.z - dirZ * 5.2;
      const dc = Math.hypot(nx, nz); if (dc > PLAY_LIMIT) { nx *= PLAY_LIMIT / dc; nz *= PLAY_LIMIT / dc; }
      f.x = nx; f.z = nz;
      this.faceTarget(f, opp);
      const curDirX = Math.sin(f.yaw), curDirZ = Math.cos(f.yaw);
      this.vfx.spawnAfterimageFlash(fromP, new THREE.Vector3(f.x, f.y, f.z), 'shadow');
      this.vfx.spawnMegumiMaxElephant(new THREE.Vector3(f.x, f.y, f.z), f.yaw, sk.range || 14.5);
      this.sfx.playPlunge();
      this.camShake = Math.max(this.camShake, 0.42);
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.45, f.z, '🐘 ĐỘN ẢNH · MÃN TƯỢNG!', '#7fd8ff', true);
      if (opp && canHit) {
        const rx = opp.x - f.x, rz = opp.z - f.z;
        const fwd = rx * curDirX + rz * curDirZ;
        const perp = Math.abs(rx * (-curDirZ) + rz * curDirX);
        if (fwd >= -1.0 && fwd <= (sk.range || 14.5) + 1.5 && perp <= 3.6 + (opp.hero.isBoss ? 2.2 : 0)) {
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🌊 MÃN TƯỢNG THỦY PHÁO!', false, false, 'skill2');
        }
      }
    } else if (sk.type === 'sukuna_dismantle') {
      // SUKUNA U: GIẢI (DISMANTLE) — Spatial Invisible Slash Barrage 22m + Unlocks 2 Manual Enhanced Basics (Bát -> Lưới Nhện)!
      const startP = new THREE.Vector3(f.x, f.y, f.z);
      this.vfx.spawnSukunaDismantle(startP, f.yaw, sk.range || 22.0);
      this.sfx.playVoidSlash();
      f.enhancedBasic = { kind: 'sukuna_dismantle', charges: 2, maxCharges: 2, timer: 4.2, stage: 1, label: '🩸 GIẢI · BÁT' };
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.45, f.z, '🩸 GIẢI · ĐÁNH THƯỜNG x2!', '#ff5268', true);
      if (opp && canHit) {
        const dx = opp.x - f.x, dz = opp.z - f.z;
        const proj = dx * dirX + dz * dirZ;
        const perp = Math.abs(dx * dirZ - dz * dirX);
        const bossPad = opp.hero.isBoss ? 2.6 : 0;
        if (proj > -1.0 && proj <= (sk.range || 22.0) + bossPad && perp <= 3.6 + bossPad) {
          this.vfx.spawnSukunaCleave(new THREE.Vector3(opp.x, opp.y, opp.z));
          this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🩸 GIẢI (DISMANTLE)!', false, false, 'skill0');
        }
      }
    } else if (sk.type === 'sukuna_cleave') {
      // SUKUNA I: BÁT (CLEAVE) — Visible High-Speed Dash + Crimson-Black Spiderweb Laceration!
      f.anim = 'teleport_cast'; f.animTime = 0; f.animDuration = 0.36;
      const bossStop = (opp && opp.hero.isBoss) ? 3.8 : 1.9;
      const jumpD = opp ? Math.min(sk.dashDist || 10.5, Math.max(0.5, Math.hypot(opp.x - f.x, opp.z - f.z) - bossStop)) : (sk.dashDist || 10.5);
      const { toPos } = this.startKineticDash(f, f.x + dirX * jumpD, f.z + dirZ * jumpD, 0.16, 'shrine', { faceTarget: opp });
      f.dodgeIframes = Math.max(f.dodgeIframes, 0.28);
      const tgtP = opp ? new THREE.Vector3(opp.x, opp.y, opp.z) : new THREE.Vector3(toPos.x + dirX * 2.5, 0, toPos.z + dirZ * 2.5);
      this.vfx.spawnSukunaCleave(tgtP);
      this.sfx.playVoidSlash();
      this.camShake = Math.max(this.camShake, 0.42);
      if (opp && canHit && Math.hypot(opp.x - toPos.x, opp.z - toPos.z) <= (opp.hero.isBoss ? 7.8 : 5.4)) {
        if (opp.shield > 0) { opp.shield = 0; this.spawnPopup(opp.x, opp.y + 2.5, opp.z, '💥 PHÁ KHIÊN!', '#ff5c77', true); }
        const bonusPct = Math.min(480, Math.round(opp.maxHp * 0.032));
        this.applyDamage(f, opp, dmg + bonusPct, sk.stun, sk.knockback, true, '🩸 BÁT (CLEAVE)!', false, false, 'skill1');
      }
    } else if (sk.type === 'sukuna_fuga') {
      // SUKUNA O: KHAI ■ · HỎA TIỄN DIỆT THẾ (FUGA) — Blazing Fire Arrow -> 22m Thermobaric Flame Pillar!
      const distToOpp = opp ? Math.hypot(opp.x - f.x, opp.z - f.z) : 16.0;
      const aimDist = Math.min(sk.range || 36.0, distToOpp);
      const tgtP = opp && distToOpp <= (sk.range || 36.0)
        ? new THREE.Vector3(opp.x, 0, opp.z)
        : new THREE.Vector3(f.x + dirX * aimDist, 0, f.z + dirZ * aimDist);
      this.vfx.spawnSukunaFuga(new THREE.Vector3(f.x, f.y, f.z), tgtP, f.yaw);
      this.sfx.playPlunge();
      this.camShake = Math.max(this.camShake, 0.56);
      if (f.isLocal) this.spawnPopup(f.x, f.y + 2.6, f.z, '🔥 KHAI ■ · HỎA TIỄN FUGA!', '#ff8833', true);
      f.pendingEvents.push({
        time: 0.28,
        fired: false,
        fn: () => {
          this.camShake = Math.max(this.camShake, 0.68);
          if (opp && canHit && Math.hypot(opp.x - tgtP.x, opp.z - tgtP.z) <= (sk.radius || 9.0) + (opp.hero.isBoss ? 2.5 : 0)) {
            this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '🔥 KHAI · FUGA!', false, false, 'skill2');
          }
        }
      });
    } else if (sk.type === 'maho_cleave') {
      // BOSS MAHORAGA U: Weighty 0.38s Golden Telegraph -> Colossal Sword of Extermination Wide Wave!
      f.anim = 'skill1'; f.animTime = 0; f.animDuration = 0.90; f.actionLock = 0.68;
      this.vfx.spawnMahoragaTelegraph(new THREE.Vector3(f.x + dirX * 3.6, 0, f.z + dirZ * 3.6), 11.5, 0.38);
      f.pendingEvents.push({
        time: 0.38,
        fired: false,
        fn: () => {
          this.vfx.spawnMahoragaCleave(new THREE.Vector3(f.x, f.y, f.z), f.yaw);
          this.sfx.playVoidSlash();
          this.camShake = Math.max(this.camShake, 0.48);
          if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= 13.5) {
            this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '⚔ THỐI MA TRẢM!');
          }
        }
      });
    } else if (sk.type === 'maho_leap') {
      // BOSS MAHORAGA I: Crouched Coiling Telegraph -> Visible Soaring Titan Leap -> Ground-Shatter Slam!
      f.anim = 'skill2'; f.animTime = 0; f.animDuration = 1.05; f.actionLock = 0.84;
      const dest = opp ? new THREE.Vector3(opp.x, 0, opp.z) : new THREE.Vector3(f.x + dirX * 14, 0, f.z + dirZ * 14);
      const dc = Math.hypot(dest.x, dest.z);
      if (dc > PLAY_LIMIT - 2) { dest.x *= (PLAY_LIMIT - 2) / dc; dest.z *= (PLAY_LIMIT - 2) / dc; }
      this.vfx.spawnMahoragaTelegraph(dest, sk.radius || 11.5, 0.56);
      this.vfx.spawnMagicCircle(dest, 'divine', sk.radius || 11.5, 0.72);
      f.pendingEvents.push({
        time: 0.20,
        fired: false,
        fn: () => {
          this.startKineticDash(f, dest.x, dest.z, 0.36, 'divine', { faceTarget: opp, snapGround: true });
        }
      });
      f.pendingEvents.push({
        time: 0.58,
        fired: false,
        fn: () => {
          f.x = dest.x; f.z = dest.z;
          this.vfx.spawnMahoragaSlam(dest, sk.radius || 11.5);
          this.sfx.playPlunge();
          this.camShake = 0.82;
          if (opp && canHit && Math.hypot(opp.x - dest.x, opp.z - dest.z) <= (sk.radius || 11.5)) {
            this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '💥 THIÊN GIÁNG PHÁ ĐỊA!');
          }
        }
      });
    } else if (sk.type === 'maho_wheel') {
      // BOSS MAHORAGA O: Skyward Roar + Dharma Wheel +45° Click -> Heal + Golden Pushback!
      f.anim = 'skill3'; f.animTime = 0; f.animDuration = 0.94; f.actionLock = 0.68;
      f.adaptSpinStep = (f.adaptSpinStep || 0) + 1;
      const healAmt = Math.round(f.maxHp * 0.055);
      f.hp = Math.min(f.maxHp, f.hp + healAmt);
      this.vfx.spawnMahoragaAdaptFlash(new THREE.Vector3(f.x, f.y, f.z));
      this.triggerMahoragaWheelTurn({
        side: 'right',
        step: f.adaptSpinStep,
        title: 'PHÁP LUÂN HỒI PHỤC',
        sub: `Hồi +${healAmt} HP · Nấc ${Math.min(3, f.adaptSpinStep)}/3`,
        pressureLevel: Math.min(3, Math.max(1, f.adaptSpinStep))
      });
      this.spawnPopup(f.x, f.y + 7.2, f.z, `☸ PHÁP LUÂN HỒI +${healAmt} HP!`, '#ffe066', true);
      if (opp && canHit && Math.hypot(opp.x - f.x, opp.z - f.z) <= (sk.radius || 11.5)) {
        this.applyDamage(f, opp, dmg, sk.stun, sk.knockback, true, '☸ SÓNG THÍCH NGHI!');
      }
    }

    if (f.isLocal && this.mode === 'online' && this.netSend) {
      const tx = opp ? +opp.x.toFixed(2) : +(f.x + dirX * 8.5).toFixed(2);
      const tz = opp ? +opp.z.toFixed(2) : +(f.z + dirZ * 8.5).toFixed(2);
      this.netSend({ type: 'fx', kind: 'skill', skillType: sk.type, x: +f.x.toFixed(2), y: +f.y.toFixed(2), z: +f.z.toFixed(2), tx, tz, yaw: +f.yaw.toFixed(3), el: f.hero.element, radius: sk.radius || 5.0 });
    }
    return true;
  }

  spawnProjectile(owner, target, opts) {
    const yaw = owner.yaw + (opts.yawOffset || 0);
    const dx = Math.sin(yaw); const dz = Math.cos(yaw);
    const style = opts.style || 'arrow';
    const isGroundFin = style === 'swordwave' || style === 'voidwave';
    const mesh = this.vfx.createProjectileMesh(opts.elementOverride || owner.hero.element, style);
    const sx = opts.startX !== undefined ? opts.startX : (owner.x + dx * 1.4);
    const sy = opts.startY !== undefined ? opts.startY : (isGroundFin ? 0.04 : (owner.y + 1.32));
    const sz = opts.startZ !== undefined ? opts.startZ : (owner.z + dz * 1.4);
    const vx = opts.vx !== undefined ? opts.vx : (dx * opts.speed);
    const vz = opts.vz !== undefined ? opts.vz : (dz * opts.speed);
    mesh.position.set(sx, sy, sz); mesh.rotation.y = yaw;
    this.projectiles.push({
      owner, target, mesh, style, yaw, x: sx, y: sy, z: sz, vx, vz,
      traveled: 0, wakeTimer: 0, maxRange: opts.range || 15, dmg: opts.dmg || 160, stun: opts.stun || 0.2,
      knockback: opts.knockback || 1.6, heavy: Boolean(opts.heavy), applyMark: Boolean(opts.applyMark),
      label: opts.label || null, isBasic: Boolean(opts.isBasic), visualOnly: Boolean(opts.visualOnly)
    });
    // Broadcast EVERY local player projectile to opponent so enemy shots/waves/Red Blasts are 100% VISIBLE online!
    if (owner && owner.isLocal && !opts.visualOnly && this.mode === 'online' && this.netSend) {
      this.netSend({
        type: 'proj', style, el: owner.hero.element,
        x: +sx.toFixed(2), y: +sy.toFixed(2), z: +sz.toFixed(2),
        vx: +vx.toFixed(2), vz: +vz.toFixed(2), yaw: +yaw.toFixed(3), range: opts.range || 15
      });
    }
  }

  applyDamage(attacker, victim, rawDmg, stunDur, knockback, heavy, customLabel = null, isBasic = false, pierceInfinity = false, hitCategory = null) {
    if (!victim || victim.hp <= 0 || this.matchEnded) return;
    if (victim.infinityTimer > 0) {
      if (pierceInfinity) {
        victim.infinityTimer = 0;
        if (attacker.heroId === 'toji') {
          this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(victim.x, victim.y + 1.0, victim.z), 1.35);
        } else {
          this.vfx.spawnRedImpactBurst(new THREE.Vector3(victim.x, victim.y + 1.2, victim.z));
        }
        this.spawnPopup(victim.x, victim.y + 2.55, victim.z, '⚔ XUYÊN VÔ HẠ HẠN!', '#eaf6ff', true);
      } else {
        this.vfx.spawnInfinityDeflect(new THREE.Vector3(victim.x, victim.y, victim.z));
        this.sfx.playTeleport(true);
        // GOJO PASSIVE (Lục Nhãn Tối Ưu): Deflecting an attack with Infinity heals 5% HP + 12 Energy!
        if (victim.heroId === 'gojo') {
          const healG = Math.round(victim.maxHp * 0.05);
          victim.hp = Math.min(victim.maxHp, victim.hp + healG);
          victim.energy = Math.min(victim.maxEnergy, victim.energy + 12);
          this.spawnPopup(victim.x, victim.y + 2.65, victim.z, `♾ LỤC NHÃN +${healG} HP +12 NỘ`, '#7ef5ff', false);
        }
        this.spawnPopup(victim.x, victim.y + 2.35, victim.z, '♾ VÔ HẠ HẠN CHẶN!', '#7ef5ff', true);
        return;
      }
    }
    if (victim.dodgeIframes > 0) {
      if (victim.isLocal) this.spawnPopup(victim.x, victim.y + 2.1, victim.z, 'NÉ!', '#7ef9ff', false);
      return;
    }

    // ==================== ALL 15 UNIQUE HERO PASSIVES (ATTACKER & DEFENDER MODIFIERS!) ====================
    let passiveMult = 1.0;
    let ignoreShield = false;
    // 1. AURELIA PASSIVE (Kiếm Tâm Hộ Chủ): +15% ATK while shielded!
    if (attacker.heroId === 'aurelia' && attacker.shield > 0) passiveMult *= 1.15;
    // 2. KURO PASSIVE (Nhất Kiếm Đoạt Hồn): +28% Execution DMG from behind OR vs <35% HP!
    if (attacker.heroId === 'kuro') {
      const toAttX = attacker.x - victim.x, toAttZ = attacker.z - victim.z;
      const d = Math.hypot(toAttX, toAttZ) || 1;
      const behindDot = (toAttX / d) * Math.sin(victim.yaw) + (toAttZ / d) * Math.cos(victim.yaw);
      if (behindDot < -0.25 || victim.hp < victim.maxHp * 0.35) {
        passiveMult *= 1.28;
        if (attacker.isLocal) this.spawnPopup(victim.x, victim.y + 2.6, victim.z, '⚔ NỘI TẠI: KẾT LIỄU +28%!', '#ff6ca8', false);
      }
    }
    // 3. TOJI PASSIVE (Thiên Dữ Chú Phược): +20% Bonus DMG vs Shielded or Infinity targets!
    if (attacker.heroId === 'toji' && (victim.shield > 0 || victim.infinityTimer > 0)) passiveMult *= 1.20;
    // 4. CHRONOS PASSIVE (Dòng Chảy Thời Gian): Next basic after a skill pierces shields & cuts that skill CD by 1.2s!
    if (attacker.heroId === 'chronos' && isBasic && attacker.chronosEchoSlot >= 0) {
      const sl = attacker.chronosEchoSlot;
      attacker.chronosEchoSlot = -1;
      ignoreShield = true;
      attacker.cds[sl] = Math.max(0, attacker.cds[sl] - 1.2);
      if (attacker.isLocal) this.spawnPopup(attacker.x, attacker.y + 2.45, attacker.z, '⏳ NỘI TẠI: XUYÊN KHIÊN & -1.2s CD!', '#78f0ff', false);
    }
    // 5. RAIJIN PASSIVE (Lôi Tốc Tái Tạo): Skill hit reduces U/I/O CDs by 1.2s!
    if (attacker.heroId === 'raijin' && !isBasic) {
      for (let ci = 0; ci < 3; ci++) attacker.cds[ci] = Math.max(0, attacker.cds[ci] - 1.2);
    }
    // 6. SOLARIS PASSIVE (Nguyên Khí Vô Tận): Skill hit grants +10 Bonus Energy & +14% Move Speed for 3s!
    if (attacker.heroId === 'solaris' && !isBasic) {
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 10);
      attacker.solarisSpeedTimer = 3.0;
      if (attacker.isLocal) this.spawnPopup(attacker.x, attacker.y + 2.45, attacker.z, '🔵 NỘI TẠI: +10 NỘ & TĂNG TỐC!', '#7ef5ff', false);
    }
    // 7. SELENE PASSIVE (Sương Hàn Thấu Cốt): 3 Frost Marks auto-detonate for True Bonus Damage!
    if (attacker.heroId === 'selene' && (victim.frostMarks || 0) >= 3) {
      victim.frostMarks = 0;
      passiveMult *= 1.38;
      ignoreShield = true;
      this.vfx.spawnHitSparks(new THREE.Vector3(victim.x, victim.y + 1.0, victim.z), 'cryo', 14, true);
      if (attacker.isLocal) this.spawnPopup(victim.x, victim.y + 2.7, victim.z, '❄ NỘI TẠI: NỔ 3 BĂNG ẤN!', '#aef6ff', true);
    }
    // 8. SUKUNA PASSIVE (Ngự Trù Hấp Huyết): Every 4th hit deals 3% Enemy MaxHP Bleed & heals Sukuna 4% MaxHP!
    if (attacker.heroId === 'sukuna') {
      attacker.sukunaHitCounter = (attacker.sukunaHitCounter || 0) + 1;
      if (attacker.sukunaHitCounter % 4 === 0) {
        const bleedDmg = Math.min(420, Math.round(victim.maxHp * 0.03));
        const healS = Math.round(attacker.maxHp * 0.04);
        rawDmg += bleedDmg;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healS);
        if (attacker.isLocal) this.spawnPopup(victim.x, victim.y + 2.65, victim.z, `🩸 NỘI TẠI: CHẢY MÁU -${bleedDmg} (+${healS} HP)!`, '#ff5c77', true);
      }
    }
    // 9. ATLAS PASSIVE (Nham Giáp Bất Hoại): Permanent 18% Damage Reduction + Knockback Immunity while casting skills!
    if (victim.heroId === 'atlas') {
      passiveMult *= 0.82;
      if (victim.actionLock > 0) knockback = 0;
    }
    // 10. RENJI PASSIVE (Tả Luân Nhãn Phản Kích): 25% DR while active; taking stun/heavy activates 2.5s DR & cuts Skill O CD by 2.0s!
    if (victim.heroId === 'renji') {
      if ((victim.renjiGuardTimer || 0) > 0) passiveMult *= 0.75;
      if ((heavy || stunDur >= 0.30) && (victim.renjiGuardTimer || 0) <= 0.1) {
        victim.renjiGuardTimer = 2.5;
        victim.cds[2] = Math.max(0, victim.cds[2] - 2.0);
        this.spawnPopup(victim.x, victim.y + 2.6, victim.z, '👁 NỘI TẠI: MIỄN THƯƠNG 25% & -2s HOÁN ĐỔI!', '#d078ff', false);
      }
    }
    rawDmg = Math.round(rawDmg * passiveMult);
    if (ignoreShield && victim.shield > 0) {
      // Bypass shield directly by temporarily storing & restoring it around applyDamageDirect
      const savedShield = victim.shield;
      victim.shield = 0;
      setTimeout(() => { if (victim.hp > 0) victim.shield = Math.max(victim.shield, savedShield); }, 0);
    }

    // COLOSSAL BOSS MAHORAGA: LIVE 8-SPOKED DHARMA WHEEL ADAPTATION MECHANIC!
    let adaptMult = 1.0;
    if (victim.heroId === 'mahoraga') {
      const cat = hitCategory || (isBasic ? 'basic' : (customLabel && /PHỤC MA|HƯ THỨC|HỦY DIỆT|BÁT QUÁI|SUSANOO/i.test(customLabel) ? 'burst' : 'skill'));
      const curRes = victim.adaptResist[cat] || 0;
      adaptMult = Math.max(0.38, 1.0 - curRes);
      victim.adaptCounts[cat] = (victim.adaptCounts[cat] || 0) + 1;
      if (victim.adaptCounts[cat] % 3 === 0 && curRes < 0.62) {
        victim.adaptResist[cat] = Math.min(0.62, +(curRes + 0.22).toFixed(2));
        victim.adaptSpinStep = (victim.adaptSpinStep || 0) + 1;
        const healAmt = Math.round(victim.maxHp * 0.038);
        victim.hp = Math.min(victim.maxHp, victim.hp + healAmt);
        this.vfx.spawnMahoragaAdaptFlash(new THREE.Vector3(victim.x, victim.y, victim.z));
        const catName = cat === 'basic' ? 'ĐÁNH THƯỜNG' : (cat === 'burst' ? 'CHIÊU NỘ' : 'KỸ NĂNG');
        const pLvl = Math.min(3, Math.max(1, Math.round(victim.adaptResist[cat] / 0.21)));
        this.triggerMahoragaWheelTurn({
          side: 'right',
          step: victim.adaptSpinStep,
          title: `THÍCH NGHI ${catName}`,
          sub: `Kháng -${Math.round(victim.adaptResist[cat] * 100)}% · Nấc ${pLvl}/3`,
          pressureLevel: pLvl
        });
        this.spawnPopup(victim.x, victim.y + 7.4, victim.z, `☸ KENG! THÍCH NGHI ${catName} (-${Math.round(victim.adaptResist[cat] * 100)}%)!`, '#ffe066', true);
      }
      // Phase 2 Enrage below 50% HP!
      if (!victim.bossPhase2 && victim.hp < victim.maxHp * 0.50) {
        victim.bossPhase2 = true;
        victim.atkMult = (victim.atkMult || 1.0) * 1.18;
        victim.adaptSpinStep = (victim.adaptSpinStep || 0) + 2;
        this.vfx.spawnMahoragaSlam(new THREE.Vector3(victim.x, victim.y, victim.z), 16.0);
        this.triggerMahoragaWheelTurn({
          side: 'right',
          step: victim.adaptSpinStep,
          title: 'CUỒNG NỘ GIAI ĐOẠN 2',
          sub: 'ÁP LỰC CỰC ĐẠI · +18% SÁT THƯƠNG!',
          pressureLevel: 3
        });
        this.camShake = 0.85;
        this.spawnPopup(victim.x, victim.y + 7.6, victim.z, '⚡ MAHORAGA CUỒNG NỘ GIAI ĐOẠN 2!', '#ffae33', true);
      }
    }

    attacker.comboCount = (attacker.comboDecayTimer > 0 ? attacker.comboCount : 0) + 1;
    attacker.comboDecayTimer = 2.4;
    const comboScale = Math.max(0.60, 1.0 - (attacker.comboCount - 1) * 0.08);
    const isCrit = Math.random() < (attacker.awakeTimer > 0 ? 0.34 : 0.18);
    const dmg = Math.round(rawDmg * adaptMult * comboScale * (isCrit ? 1.32 : 1.0));

    if (this.mode === 'dojo' && attacker.isLocal) {
      this.dojoStats.totalDmg += dmg;
      this.dojoStats.lastHit = dmg;
      this.dojoStats.maxCombo = Math.max(this.dojoStats.maxCombo, attacker.comboCount);
      this.dojoStats.windowHits.push({ t: this.time, dmg });
    }

    if (this.mode === 'online' && attacker.isLocal && !victim.isLocal && this.netSend) {
      this.netSend({ type: 'hit', dmg, isCrit, stun: stunDur, kb: knockback, heavy, el: attacker.hero.element, ax: +attacker.x.toFixed(2), az: +attacker.z.toFixed(2), label: customLabel, isBasic, pierceInf: pierceInfinity ? 1 : 0 });
    }
    this.applyDamageDirect(victim, attacker.hero.element, dmg, isCrit, stunDur, knockback, heavy, attacker.x, attacker.z, customLabel, isBasic);
    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (heavy ? 9 : 5));

    // Balanced Lifesteal Mechanism (+ NYX PASSIVE: up to +18% bonus Lifesteal when HP drops below 40%!)
    if (attacker.hp > 0 && attacker.hp < attacker.maxHp && dmg > 0) {
      const baseLs = (attacker.hero && attacker.hero.stats && attacker.hero.stats.lifesteal) || 0.08;
      const nyxMissing = attacker.heroId === 'nyx' ? clamp((1.0 - attacker.hp / attacker.maxHp) / 0.60, 0, 1) * 0.18 : 0;
      const awakeBonus = attacker.awakeTimer > 0 ? 0.04 : 0;
      const effMult = isBasic ? 1.0 : 0.65;
      const rawHeal = Math.round(dmg * (baseLs + nyxMissing + awakeBonus) * effMult);
      const healCap = Math.round(attacker.maxHp * 0.055);
      const heal = Math.min(rawHeal, healCap, Math.ceil(attacker.maxHp - attacker.hp));
      if (heal > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
        if (heal >= 8) {
          this.spawnPopup(attacker.x + 0.48, attacker.y + 1.85, attacker.z, `+${heal} HP`, '#5cff9d', false);
        }
        if (heal >= 20) {
          this.vfx.spawnHealSparks(new THREE.Vector3(attacker.x, attacker.y, attacker.z), attacker.heroId === 'nyx' ? 0xff4d79 : 0x4dff9e);
        }
      }
    }
  }

  applyDamageDirect(victim, elementId, dmg, isCrit, stunDur, knockback, heavy, srcX, srcZ, customLabel, isBasic = false) {
    if (!victim || this.matchEnded) return;
    let remain = dmg;
    if (victim.shield > 0) {
      const absorbed = Math.min(victim.shield, remain);
      victim.shield -= absorbed; remain -= absorbed;
    }
    victim.hp = Math.max(0, victim.hp - remain);
    victim.energy = Math.min(victim.maxEnergy, victim.energy + 6);

    if (stunDur > 0.14 && victim.dodgeIframes <= 0) {
      if (victim.stunImmunity > 0) {
        this.spawnPopup(victim.x, victim.y + 2.35, victim.z, '🛡 MIỄN CHOÁNG', '#a6e3ff', false);
      } else {
        victim.stunTimer = Math.max(victim.stunTimer, stunDur);
        if (stunDur >= 0.25) victim.hadStun = true;
        victim.anim = 'hurt'; victim.animTime = 0; victim.animDuration = stunDur;
      }
    }
    if (knockback && Math.abs(knockback) > 0.1) {
      const dx = victim.x - srcX; const dz = victim.z - srcZ;
      const d = Math.hypot(dx, dz) || 1;
      victim.vx += (dx / d) * knockback * 2.2; victim.vz += (dz / d) * knockback * 2.2;
    }

    const el = ELEMENTS[elementId] || ELEMENTS.pyro;
    const hitPos = new THREE.Vector3(victim.x, victim.y + (victim.hero.isBoss ? 2.4 : 1.0), victim.z);
    this.vfx.spawnHitSparks(new THREE.Vector3(victim.x, victim.y, victim.z), elementId, heavy && !isBasic ? 12 : 6, heavy && !isBasic);
    if ((heavy && !isBasic) || isCrit) {
      this.vfx.spawnImpactShockwaveBurst(hitPos, elementId, heavy && !isBasic);
    }
    this.sfx.playHit(heavy && !isBasic, elementId);
    // Crisp 45-60ms Hitstop + Directional Micro Camera Shake on heavy Skills, Crits & Bursts (zero stutter on light basics!)
    if (heavy && !isBasic) {
      this.kickDirectionalShake(0.28, victim.x - srcX, victim.z - srcZ);
      this.hitstopTimer = Math.max(this.hitstopTimer, isCrit ? 0.058 : 0.046);
    } else if (isCrit) {
      this.kickDirectionalShake(0.14, victim.x - srcX, victim.z - srcZ);
    }

    const text = customLabel ? `${customLabel} -${dmg}` : (isCrit ? `★ ${dmg}!` : `${dmg}`);
    this.spawnPopup(victim.x, victim.y + 2.0, victim.z, text, isCrit ? '#ffe566' : el.lightHex, isCrit || heavy);

    if (victim.hp <= 0) {
      if (this.mode === 'dojo' && !victim.isLocal) {
        victim.hp = victim.maxHp;
        this.spawnPopup(victim.x, victim.y + 2.4, victim.z, 'HỒI PHỤC HÌNH NỘM!', '#6effa8', true);
      } else {
        this.handleKO(victim);
      }
    }
  }

  handleKO(loser) {
    if (this.matchEnded) return;
    this.matchEnded = true;
    loser.anim = 'ko'; loser.animTime = 0; loser.animDuration = 1.5;
    const playerWon = loser !== this.p1;
    if (this.mode === 'online' && loser.isLocal && this.netSend) this.netSend({ type: 'ko' });

    if (this.bo === 3) {
      if (playerWon) this.roundWins.p1 += 1;
      else this.roundWins.p2 += 1;
      const needed = 2;
      if (this.roundWins.p1 < needed && this.roundWins.p2 < needed) {
        if (this.cb.onRoundEnded) {
          this.cb.onRoundEnded({ won: playerWon, currentRound: this.currentRound, roundWins: { ...this.roundWins } });
        }
        // Online BO3 waits for server-coordinated round_next so BOTH players start the next round at the exact same ms!
        if (this.mode !== 'online') {
          setTimeout(() => {
            if (this.matchActive && this.mode !== 'lobby') this.startNextRound();
          }, 2400);
        }
        return;
      }
    }
    if (this.cb.onMatchEnded) {
      this.cb.onMatchEnded({ won: playerWon, elapsed: this.matchElapsed, mode: this.mode, bo: this.bo, roundWins: { ...this.roundWins } });
    }
  }

  spawnPopup(x, y, z, text, color, big) {
    if (!this.cb.onFloatingText) return;
    const v = new THREE.Vector3(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
    v.project(this.camera);
    if (v.z > 1) return;
    this.cb.onFloatingText({ x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, text, color, big });
  }

  handleNetworkMessage(msg) {
    if (this.mode !== 'online' || !this.p1 || !this.p2) return;
    // Ultra-fast compact 1-letter state packet ({ t: 's', ... }) — 55% smaller wire size for lowest ping!
    if (msg.t === 's') {
      this.p2.netX = msg.x; this.p2.netY = msg.y; this.p2.netZ = msg.z; this.p2.netYaw = msg.r;
      this.p2.netVx = msg.vx || 0; this.p2.netVz = msg.vz || 0; this.p2.netLastTs = this.time;
      this.p2.hp = msg.h; this.p2.shield = msg.s || 0; this.p2.energy = msg.e || 0;
      this.p2.awakeTimer = msg.a || 0; this.p2.infinityTimer = msg.i || 0; this.p2.grounded = Boolean(msg.g);
      if (msg.n && msg.n !== this.p2.anim) { this.p2.anim = msg.n; this.p2.animTime = 0; this.p2.animDuration = msg.d || 0.4; }
      return;
    }
    switch (msg.type) {
      case 'state':
        this.p2.netX = msg.x; this.p2.netY = msg.y; this.p2.netZ = msg.z; this.p2.netYaw = msg.yaw;
        this.p2.netVx = msg.vx || 0; this.p2.netVz = msg.vz || 0; this.p2.netLastTs = this.time;
        this.p2.hp = msg.hp; this.p2.shield = msg.sh || 0; this.p2.energy = msg.en || 0;
        this.p2.awakeTimer = msg.aw || 0; this.p2.infinityTimer = msg.inf || 0; this.p2.grounded = Boolean(msg.gr);
        if (msg.an && msg.an !== this.p2.anim) { this.p2.anim = msg.an; this.p2.animTime = 0; this.p2.animDuration = msg.ad || 0.4; }
        break;
      case 'proj': {
        // Spawn exact remote enemy projectile visually so opponent arrows/swordwaves/Red Blasts/Comets are 100% VISIBLE!
        this.p2.attackThreatTimer = 0.36;
        this.spawnProjectile(this.p2, this.p1, {
          style: msg.style || 'arrow', elementOverride: msg.el || this.p2.hero.element,
          startX: msg.x, startY: msg.y, startZ: msg.z,
          vx: msg.vx, vz: msg.vz, speed: Math.hypot(msg.vx || 0, msg.vz || 0) || 26,
          yawOffset: (msg.yaw || 0) - this.p2.yaw, range: msg.range || 16,
          dmg: 0, visualOnly: true
        });
        break;
      }
      case 'fx': {
        const pos = new THREE.Vector3(msg.x !== undefined ? msg.x : this.p2.x, msg.y !== undefined ? msg.y : this.p2.y, msg.z !== undefined ? msg.z : this.p2.z);
        const tgt = new THREE.Vector3(msg.tx !== undefined ? msg.tx : this.p1.x, 0, msg.tz !== undefined ? msg.tz : this.p1.z);
        const yaw = msg.yaw !== undefined ? msg.yaw : this.p2.yaw;
        this.p2.attackThreatTimer = 0.36;
        if (msg.kind === 'slash') { this.vfx.spawnSlash(pos, yaw, msg.el, msg.scale || 1.2, msg.tilt || 0, Boolean(msg.heavy)); this.sfx.playSlash(1); }
        else if (msg.kind === 'gojo_taijutsu') { this.vfx.spawnGojoTaijutsuStrike(pos, yaw, msg.step || 0); this.sfx.playSlash(msg.step || 0, 'gauntlets'); }
        else if (msg.kind === 'toji_strike') { this.vfx.spawnTojiStrike(pos, yaw, msg.step || 0); this.sfx.playSlash(msg.step || 0, msg.step === 3 ? 'odachi' : 'gauntlets'); }
        else if (msg.kind === 'toji_overdrive') {
          const stg = msg.stage || 1;
          this.vfx.spawnTojiStrike(pos, yaw, stg >= 4 ? 3 : (stg - 1));
          this.vfx.spawnTojiSeismicImpact(new THREE.Vector3(tgt.x, 1.0, tgt.z), 1.1 + stg * 0.22);
          if (stg === 2 || stg === 5) this.vfx.spawnGroundCrater(tgt, 'cursed', stg === 5 ? 10.0 : 6.4, 3.0);
          this.sfx.playPlunge();
        }
        else if (msg.kind === 'black_flash') { this.vfx.spawnBlackFlashImpact(pos); this.vfx.spawnGojoTaijutsuStrike(pos, yaw, 3); this.sfx.playParry(); }
        else if (msg.kind === 'megumi_mahoraga_ally') {
          this.spawnMegumiMahoragaAlly(this.p2, this.p1, 10.0, true);
        }
        else if (msg.kind === 'plunge_land') { this.vfx.spawnPlungeShockwave(pos, msg.el, msg.radius || 5.2); this.sfx.playPlunge(); }
        else if (msg.kind === 'skill') {
          const st = msg.skillType || '';
          this.sfx.playSkill();
          // Exact 1:1 signature 3D VFX replay for EVERY hero skill on the opponent's screen!
          if (st === 'gojo_red') this.vfx.spawnGojoRed(pos, yaw, 16.5);
          else if (st === 'gojo_infinity') { this.vfx.spawnMagicCircle(pos, 'infinity', 6.2, 3.0); this.vfx.spawnPlungeShockwave(pos, 'infinity', 6.2); }
          else if (st === 'gojo_blue_blitz' || st === 'gojo_blue') { this.vfx.spawnGojoTaijutsuStrike(pos, yaw, 0); this.vfx.spawnAfterimageFlash(new THREE.Vector3(this.p2.x, this.p2.y, this.p2.z), pos, 'plasma'); }
          else if (st === 'toji_spear_blitz') { this.vfx.spawnTojiStrike(pos, yaw, 3); this.vfx.spawnAfterimageFlash(new THREE.Vector3(this.p2.x, this.p2.y, this.p2.z), pos, 'cursed'); }
          else if (st === 'toji_chain_pull') { this.vfx.spawnTojiChainWhip(pos, tgt); this.vfx.spawnTojiStrike(pos, yaw, 3); }
          else if (st === 'toji_stealth_step') { this.vfx.spawnAfterimageFlash(new THREE.Vector3(this.p2.x, this.p2.y, this.p2.z), pos, 'cursed'); }
          else if (st === 'megumi_divine_dog') this.vfx.spawnMegumiDivineDog(pos, tgt, yaw);
          else if (st === 'megumi_nue') this.vfx.spawnMegumiNue(tgt, yaw);
          else if (st === 'megumi_shadow_elephant') this.vfx.spawnMegumiMaxElephant(pos, yaw, 14.5);
          else if (st === 'sukuna_dismantle') this.vfx.spawnSukunaDismantle(pos, yaw, 22.0);
          else if (st === 'sukuna_cleave') { this.vfx.spawnAfterimageFlash(new THREE.Vector3(this.p2.x, this.p2.y, this.p2.z), pos, 'shrine'); this.vfx.spawnSukunaCleave(tgt); }
          else if (st === 'sukuna_fuga') this.vfx.spawnSukunaFuga(pos, tgt, yaw);
          else if (st === 'ki_beam') this.vfx.spawnKiBeam(pos, yaw, 18.0);
          else if (st === 'sasuke_amaterasu') this.vfx.spawnAmaterasuFlames(tgt, msg.radius || 5.0, 4.5);
          else if (st === 'sasuke_swap') { this.vfx.spawnSusanooWingQuake(pos, this.p2.awakeTimer > 0 ? 9.0 : 5.0); }
          else if (st === 'sasuke_chidori' || st === 'electro_prison') this.vfx.spawnElementalZone(tgt, msg.el, 3.8, 'bolt');
          else if (st === 'cosmos_singularity') this.vfx.spawnBlackHole(tgt, msg.radius || 5.8, 2.5);
          else if (st === 'cosmos_rewind') this.vfx.spawnTimeClockRewind(pos);
          else if (st === 'cosmos_time_slice') { for (let s = 0; s < 3; s++) this.vfx.spawnSlash(tgt, yaw + s * 1.05, 'cosmos', 2.1, (s - 1) * 0.6, true); }
          else if (st === 'pyro_fissure') { for (let k = 1; k <= 3; k++) this.vfx.spawnElementalZone(new THREE.Vector3(pos.x + Math.sin(yaw) * k * 3.1, 0, pos.z + Math.cos(yaw) * k * 3.1), 'pyro', 2.6, 'pillar'); }
          else if (st === 'pyro_aegis') { this.vfx.spawnPlungeShockwave(pos, 'pyro', 5.4); this.vfx.spawnMagicCircle(pos, 'pyro', 5.6, 3.5); }
          else if (st === 'cryo_arrow_rain') this.vfx.spawnArrowRain(tgt, msg.radius || 4.6, false);
          else if (st === 'cryo_frostflake_arrow') this.vfx.spawnCrystalLaser(pos, tgt, 'cryo');
          else if (st === 'cryo_lotus_backstep') this.vfx.spawnCryoLotus(pos, 4.5);
          else if (st === 'anemo_vortex_pull') { this.vfx.spawnElementalZone(tgt, 'anemo', 5.0, 'vortex'); this.vfx.spawnJadeDragon(pos, yaw, 11.0); }
          else if (st === 'light_sword_cage') this.vfx.spawnSwordCage(tgt, 4.8);
          else if (st === 'geo_quake_barrage' || st === 'geo_breaker_punch') { this.vfx.spawnPlungeShockwave(pos, 'geo', 5.4); this.vfx.spawnGroundCrater(pos, 'geo', 5.4, 3.5); }
          else if (st === 'blood_reaper_spin' || st === 'electro_flurry') { for (let s = 0; s < 3; s++) this.vfx.spawnSlash(pos, yaw + s * 2.0, msg.el, 1.9, 0.2, true); }
          else { this.vfx.spawnSlash(pos, yaw, msg.el, 1.8, 0.3, true); this.vfx.spawnElementalZone(pos, msg.el, 3.6, 'pillar'); }
        }
        break;
      }
      case 'dodge': {
        const fromP = new THREE.Vector3(msg.fx !== undefined ? msg.fx : this.p2.x, msg.y || 0, msg.fz !== undefined ? msg.fz : this.p2.z);
        this.vfx.spawnTeleportBlink(fromP, new THREE.Vector3(msg.x, msg.y || 0, msg.z), msg.el, Boolean(msg.perfect));
        this.sfx.playTeleport(Boolean(msg.perfect));
        break;
      }
      case 'burst': {
        this.p2.awakeTimer = (msg.kind === 'burst_perfect_susanoo' || msg.kind === 'burst_phoenix_flight') ? 10.0 : 8.0;
        this.world.triggerElementalSky(msg.el, 3.6);
        const tgt = new THREE.Vector3(msg.tx !== undefined ? msg.tx : msg.x, 0, msg.tz !== undefined ? msg.tz : msg.z);
        if (msg.kind === 'burst_phoenix_flight') this.vfx.spawnColossalSolarSword(tgt);
        else if (msg.kind === 'burst_murad_phantom' || msg.kind === 'burst_dimension_cuts') this.vfx.spawnJudgmentCutEnd(tgt);
        else if (msg.kind === 'burst_celestial_ice') this.vfx.spawnAbsoluteZeroDomain(tgt);
        else if (msg.kind === 'burst_rift_susanoo' || msg.kind === 'burst_void_cleave') this.vfx.spawnRiftSusanooArmSweep(new THREE.Vector3(msg.x, 0, msg.z), msg.yaw || 0);
        else if (msg.kind === 'burst_myriad_swords') this.vfx.spawnMyriadSwordsArray(tgt);
        else if (msg.kind === 'burst_terrain_pillars' || msg.kind === 'burst_planet_befall') this.vfx.spawnColossalMeteor(tgt);
        else if (msg.kind === 'burst_blood_moon') this.vfx.spawnBloodMoonJudgment(tgt, msg.yaw || 0);
        else if (msg.kind === 'burst_spirit_bomb') this.vfx.spawnSpiritBomb(new THREE.Vector3(msg.x, msg.y || 0, msg.z), tgt, 0.72, 1.48);
        else if (msg.kind === 'burst_perfect_susanoo') this.vfx.spawnSusanooAwakenBurst(new THREE.Vector3(msg.x, msg.y || 0, msg.z), msg.yaw || 0);
        else if (msg.kind === 'burst_supernova') this.vfx.spawnSupernova(tgt);
        else if (msg.kind === 'burst_gojo_purple') this.vfx.spawnGojoHollowPurple(new THREE.Vector3(msg.x, msg.y || 0, msg.z), msg.yaw || 0, 0.72, 1.65);
        else if (msg.kind === 'burst_toji_rampage') this.vfx.spawnTojiRampageUltimate(tgt, msg.yaw || 0);
        else if (msg.kind === 'burst_chimera_garden') this.vfx.spawnMegumiChimeraGarden(new THREE.Vector3(msg.x, 0, msg.z), 20.0);
        else if (msg.kind === 'burst_malevolent_shrine') this.vfx.spawnMalevolentShrineDomain(new THREE.Vector3(msg.x, 0, msg.z), 22.0);
        else this.vfx.spawnSkyHighCircleSlam(tgt, 0.72);
        this.sfx.playBurst(); this.camShake = 0.50;
        break;
      }
      case 'hit':
        if (this.p1.infinityTimer > 0) {
          if (msg.pierceInf) {
            this.p1.infinityTimer = 0;
            this.vfx.spawnRedImpactBurst(new THREE.Vector3(this.p1.x, this.p1.y + 1.2, this.p1.z));
            this.spawnPopup(this.p1.x, this.p1.y + 2.55, this.p1.z, '🗡 BỊ XUYÊN VÔ HẠ HẠN!', '#ff3b62', true);
          } else {
            this.vfx.spawnInfinityDeflect(new THREE.Vector3(this.p1.x, this.p1.y, this.p1.z));
            this.spawnPopup(this.p1.x, this.p1.y + 2.35, this.p1.z, '♾ VÔ HẠ HẠN CHẶN!', '#7ef5ff', true);
            return;
          }
        }
        if (this.p1.dodgeIframes > 0) { this.spawnPopup(this.p1.x, this.p1.y + 2.1, this.p1.z, 'NÉ!', '#7ef9ff', false); return; }
        this.applyDamageDirect(this.p1, msg.el, msg.dmg, msg.isCrit, msg.stun, msg.kb, msg.heavy, msg.ax, msg.az, msg.label, Boolean(msg.isBasic));
        break;
      case 'ko': this.p2.hp = 0; this.handleKO(this.p2); break;
    }
  }

  updateAI(ai, target, dt) {
    if (!ai || !target || ai.hp <= 0 || this.matchEnded) return;
    if (this.mode === 'dojo') { this.faceTarget(ai, target); return; }

    // DEDICATED COLOSSAL BOSS MAHORAGA AI: Relentless Titan March, Sword of Extermination, Leap Slam & Phase 2 Rampage!
    if (ai.heroId === 'mahoraga') {
      if (ai.stunTimer > 0) return;
      const dx = target.x - ai.x, dz = target.z - ai.z, dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist, nz = dz / dist;
      if (ai.actionLock <= 0) {
        const spd = ai.hero.stats.moveSpeed * (ai.bossPhase2 ? 1.24 : 1.0);
        if (dist > 6.2) {
          ai.vx = THREE.MathUtils.lerp(ai.vx, nx * spd, Math.min(1, dt * 6));
          ai.vz = THREE.MathUtils.lerp(ai.vz, nz * spd, Math.min(1, dt * 6));
        } else {
          ai.vx *= 0.85; ai.vz *= 0.85;
        }
        ai.yaw = lerpAngle(ai.yaw, Math.atan2(dx, dz), dt * 8);
      }
      ai.aiThink -= dt;
      if (ai.aiThink > 0 || ai.actionLock > 0) return;
      ai.aiThink = ai.bossPhase2 ? 0.62 : 0.92;
      if (ai.energy >= 100 && ai.cds[3] <= 0 && dist <= 26.0) { this.executeSkill(ai, target, 3); return; }
      if (dist > 11.5 && dist <= 25.0 && ai.cds[1] <= 0) { this.executeSkill(ai, target, 1); return; }
      if (ai.hp < ai.maxHp * 0.78 && ai.cds[2] <= 0 && Math.random() < 0.42) { this.executeSkill(ai, target, 2); return; }
      if (dist <= 14.5 && ai.cds[0] <= 0 && Math.random() < 0.65) { this.executeSkill(ai, target, 0); return; }
      if (dist <= ai.hero.stats.attackRange + 1.0) this.executeBasicAttack(ai, target);
      return;
    }

    const cfg = {
      easy: { think: 0.72, dodgeChance: 0.14, skillChance: 0.28, jumpChance: 0.08, speedScale: 0.80, burstChance: 0.35 },
      normal: { think: 0.44, dodgeChance: 0.32, skillChance: 0.54, jumpChance: 0.18, speedScale: 0.92, burstChance: 0.65 },
      hard: { think: 0.24, dodgeChance: 0.58, skillChance: 0.76, jumpChance: 0.30, speedScale: 1.0, burstChance: 0.90 },
      insane: { think: 0.14, dodgeChance: 0.76, skillChance: 0.90, jumpChance: 0.42, speedScale: 1.05, burstChance: 1.0 }
    }[this.aiDifficulty] || { think: 0.44, dodgeChance: 0.32, skillChance: 0.54, jumpChance: 0.18, speedScale: 0.92, burstChance: 0.65 };

    if (!ai.grounded && ai.y > 2.2 && ai.vy < 1.5 && !ai.plunging) { this.startPlungeAttack(ai); return; }
    if (ai.stunTimer > 0.2 && ai.dodgeCharges > 0 && Math.random() < cfg.dodgeChance * dt * 2.4) { this.executeDodge(ai, target, ai.aiStrafeDir, 0); return; }
    if (ai.stunTimer > 0) return;

    const dx = target.x - ai.x; const dz = target.z - ai.z; const dist = Math.hypot(dx, dz);
    const nx = dx / (dist || 1); const nz = dz / (dist || 1);

    if (target.attackThreatTimer > 0 && dist < 6.0 && ai.dodgeCharges > 0 && ai.aiThink <= 0.1 && Math.random() < cfg.dodgeChance) {
      this.executeDodge(ai, target, ai.aiStrafeDir, 0); ai.aiThink = cfg.think; return;
    }

    ai.aiStrafeTimer -= dt;
    if (ai.aiStrafeTimer <= 0) { ai.aiStrafeDir = Math.random() > 0.5 ? 1 : -1; ai.aiStrafeTimer = 1.1 + Math.random() * 1.4; }

    if (ai.actionLock <= 0) {
      const idealRange = ai.hero.stats.rangedBasic ? 9.5 : 3.2;
      let mx = 0, mz = 0;
      if (dist > idealRange + 0.8) { mx = nx; mz = nz; }
      else if (dist < idealRange - 1.5) { mx = -nx * 0.65 + (-nz) * ai.aiStrafeDir * 0.8; mz = -nz * 0.65 + nx * ai.aiStrafeDir * 0.8; }
      else { mx = -nz * ai.aiStrafeDir * 0.85; mz = nx * ai.aiStrafeDir * 0.85; }
      const mlen = Math.hypot(mx, mz) || 1;
      const spd = ai.hero.stats.moveSpeed * cfg.speedScale * (ai.awakeTimer > 0 ? 1.12 : 1.0);
      ai.vx = THREE.MathUtils.lerp(ai.vx, (mx / mlen) * spd, Math.min(1, dt * 10));
      ai.vz = THREE.MathUtils.lerp(ai.vz, (mz / mlen) * spd, Math.min(1, dt * 10));
      ai.yaw = lerpAngle(ai.yaw, Math.atan2(ai.vx, ai.vz), dt * 11);
    }

    ai.aiThink -= dt;
    if (ai.aiThink > 0 || ai.actionLock > 0) return;
    ai.aiThink = cfg.think * (0.75 + Math.random() * 0.5);

    if (ai.energy >= 100 && ai.cds[3] <= 0 && dist <= ai.hero.skills[3].range && Math.random() < cfg.burstChance) { this.executeSkill(ai, target, 3); return; }
    if (Math.random() < cfg.skillChance) {
      const ready = [0, 1, 2].filter(i => ai.cds[i] <= 0 && dist <= ai.hero.skills[i].range + 0.8);
      if (ready.length > 0) { this.executeSkill(ai, target, ready[Math.floor(Math.random() * ready.length)]); return; }
    }
    if (!ai.hero.stats.rangedBasic && ai.grounded && dist < 6.0 && Math.random() < cfg.jumpChance) {
      ai.vy = ai.hero.stats.jumpPower * 1.05; ai.grounded = false; ai.vx = nx * 6.4; ai.vz = nz * 6.4;
      ai.anim = 'jump_up'; ai.animTime = 0; ai.animDuration = 0.45; return;
    }
    if (dist <= ai.hero.stats.attackRange + 0.7) this.executeBasicAttack(ai, target);
  }

  updateFighter(f, opp, dt, isRemoteOnline) {
    if (!f) return;
    if (f.dodgeIframes > 0) f.dodgeIframes = Math.max(0, f.dodgeIframes - dt);
    if (f.infinityTimer > 0) f.infinityTimer = Math.max(0, f.infinityTimer - dt);
    if (f.enhancedBasic) {
      f.enhancedBasic.timer -= dt;
      if (f.enhancedBasic.timer <= 0 || f.enhancedBasic.charges <= 0) f.enhancedBasic = null;
    }
    if (f.blinkVanish > 0) f.blinkVanish = Math.max(0, f.blinkVanish - dt);
    if (f.tojiUltTimer > 0) f.tojiUltTimer = Math.max(0, f.tojiUltTimer - dt);
    if (f.renjiGuardTimer > 0) f.renjiGuardTimer = Math.max(0, f.renjiGuardTimer - dt);
    if (f.solarisSpeedTimer > 0) f.solarisSpeedTimer = Math.max(0, f.solarisSpeedTimer - dt);
    // AURELIA PASSIVE (Kiếm Tâm Hộ Chủ): Every 8.0s auto-grants 12% MaxHP Light Shield!
    if (f.heroId === 'aurelia' && this.matchActive && !this.matchEnded && f.hp > 0 && !isRemoteOnline) {
      f.aureliaShieldTimer = (f.aureliaShieldTimer || 0) - dt;
      if (f.aureliaShieldTimer <= 0) {
        f.aureliaShieldTimer = 8.0;
        const shAmt = Math.round(f.maxHp * 0.12);
        f.shield = Math.min(f.maxHp * 0.35, f.shield + shAmt);
        if (f.isLocal) this.spawnPopup(f.x, f.y + 2.5, f.z, `✨ NỘI TẠI: KHIÊN QUANG +${shAmt}!`, '#fff3ad', false);
      }
    }
    if (f.awakeTimer > 0) f.awakeTimer = Math.max(0, f.awakeTimer - dt);
    if (f.cloneTimer > 0) f.cloneTimer = Math.max(0, f.cloneTimer - dt);
    if (f.parryWindow > 0) f.parryWindow = Math.max(0, f.parryWindow - dt);
    if (f.gcd > 0) f.gcd = Math.max(0, f.gcd - dt);
    if (f.weaponDrawnTimer > 0) f.weaponDrawnTimer = Math.max(0, f.weaponDrawnTimer - dt);
    if (f.stunImmunity > 0) f.stunImmunity = Math.max(0, f.stunImmunity - dt);
    if (f.frozenTimer > 0) {
      f.frozenTimer = Math.max(0, f.frozenTimer - dt);
      // Frozen solid by Raijin Time-Freeze or Selene Absolute Zero!
      f.rig.root.position.set(f.x, f.y, f.z);
      f.rig.update(this.time, 0.001, {
        anim: f.anim, animTime: f.animTime, animDuration: f.animDuration, speedRatio: 0,
        grounded: f.grounded, awake: f.awakeTimer > 0, airHeight: f.y, blinkVanish: 0,
        frozen: true, parryWindow: false, forteStacks: f.forteStacks, frostMarks: f.frostMarks, cameraPos: this.camera.position
      });
      return;
    }
    // SELENE PASSIVE (Sương Hàn Thấu Cốt): Enemies carrying Frost Marks suffer -20% Move Speed!
    f.slowFactor = (f.frostMarks || 0) > 0 ? 0.80 : 1.0;
    if (f.stunTimer > 0) {
      f.stunTimer = Math.max(0, f.stunTimer - dt);
      if (f.stunTimer <= 0 && f.hadStun) { f.hadStun = false; f.stunImmunity = 2.5; }
    }
    if (f.comboDecayTimer > 0) { f.comboDecayTimer -= dt; if (f.comboDecayTimer <= 0) f.comboCount = 0; }
    if (f.staminaDelay > 0) f.staminaDelay = Math.max(0, f.staminaDelay - dt);
    else if (f.stamina < f.maxStamina) f.stamina = Math.min(f.maxStamina, f.stamina + 28 * dt);
    if (f.actionLock > 0) f.actionLock = Math.max(0, f.actionLock - dt);
    if (f.attackThreatTimer > 0) f.attackThreatTimer = Math.max(0, f.attackThreatTimer - dt);
    if (f.comboResetTimer > 0) { f.comboResetTimer -= dt; if (f.comboResetTimer <= 0) f.comboStep = 0; }
    for (let i = 0; i < 4; i++) if (f.cds[i] > 0) f.cds[i] = Math.max(0, f.cds[i] - dt);

    if (f.dodgeCharges < f.maxDodge) {
      f.dodgeRegen += dt;
      if (f.dodgeRegen >= 3.4) { f.dodgeRegen = 0; f.dodgeCharges++; }
    }
    if (this.matchActive && !this.matchEnded && f.hp > 0) f.energy = Math.min(f.maxEnergy, f.energy + dt * 2.5);

    if (isRemoteOnline) {
      // Dead-reckoning velocity extrapolation (up to 180ms) for zero-jitter 4G/5G online combat!
      const stale = this.time - (f.netLastTs || this.time);
      if (stale >= 0 && stale < 0.18) {
        f.netX += (f.netVx || 0) * dt;
        f.netZ += (f.netVz || 0) * dt;
      }
      const snapDist = Math.hypot(f.netX - f.x, f.netZ - f.z);
      const k = snapDist > 6.5 ? 1 : Math.min(1, dt * 18);
      const prevX = f.x, prevZ = f.z;
      f.x = THREE.MathUtils.lerp(f.x, f.netX, k); f.y = THREE.MathUtils.lerp(f.y, f.netY, k); f.z = THREE.MathUtils.lerp(f.z, f.netZ, k);
      f.yaw = lerpAngle(f.yaw, f.netYaw, Math.min(1, dt * 18));
      f.animTime += dt;
      const spd = Math.hypot(f.netVx || ((f.x - prevX) / Math.max(0.001, dt)), f.netVz || ((f.z - prevZ) / Math.max(0.001, dt)));
      f.rig.root.position.set(f.x, f.y, f.z); f.rig.root.rotation.y = f.yaw;
      f.rig.update(this.time, dt, {
        anim: f.anim, animTime: f.animTime, animDuration: f.animDuration,
        speedRatio: clamp(spd / f.hero.stats.moveSpeed, 0, 1), grounded: f.grounded,
        awake: f.awakeTimer > 0, airHeight: f.y, blinkVanish: 0,
        shieldRatio: f.shield / Math.max(1, f.maxHp), infinityActive: f.infinityTimer > 0,
        weaponDrawn: f.anim !== 'idle' && f.anim !== 'run',
        parryWindow: f.parryWindow > 0, forteStacks: f.forteStacks, frostMarks: f.frostMarks, cameraPos: this.camera.position
      });
      return;
    }

    // 100% FOOLPROOF SCREEN-RELATIVE 360° MOVEMENT + TURN-BANKING!
    const prevYaw = f.yaw;
    if (f.charging) {
      f.chargeTime += dt;
      f.vx *= Math.exp(-14 * dt); f.vz *= Math.exp(-14 * dt);
      this.faceTarget(f, opp);
      if (f.chargeTime >= 0.44) {
        f.charging = false; f.chargeTime = 0;
        this.executeChargedAttack(f, opp);
      }
    } else if (f.isLocal && !this.matchEnded && this.preMatchTimer <= 0 && f.stunTimer <= 0 && f.actionLock <= 0 && !f.plunging) {
      const mx = this.input.moveX;
      const mz = this.input.moveZ;
      const mag = Math.min(1, Math.hypot(mx, mz));
      if (mag > 0.08) {
        const dir = this.getCameraRelativeDir(mx, mz);
        const solarisSpd = (f.solarisSpeedTimer || 0) > 0 ? 1.14 : 1.0;
        const spd = f.hero.stats.moveSpeed * (f.awakeTimer > 0 ? 1.14 : 1.0) * solarisSpd * (f.slowFactor || 1.0) * mag;
        f.vx = THREE.MathUtils.lerp(f.vx, dir.x * spd, Math.min(1, dt * 14));
        f.vz = THREE.MathUtils.lerp(f.vz, dir.z * spd, Math.min(1, dt * 14));
        f.yaw = lerpAngle(f.yaw, Math.atan2(dir.x, dir.z), dt * 14);
      } else {
        const drag = Math.exp(-13 * dt);
        f.vx *= drag; f.vz *= drag;
      }
      if (this.input.attackBuffer > 0) { this.input.attackBuffer = 0; this.executeBasicAttack(f, opp); }
    } else {
      const drag = Math.exp((f.anim === 'dodge' ? -5.0 : -8.5) * dt);
      f.vx *= drag; f.vz *= drag;
    }
    const rawTurn = clamp(angleDiff(prevYaw, f.yaw) / Math.max(0.008, dt) * 0.045, -0.24, 0.24);
    f.turnLean = THREE.MathUtils.lerp(f.turnLean || 0, rawTurn, Math.min(1, dt * 10));
    if (f.isLocal && this.input.attackBuffer > 0) this.input.attackBuffer = Math.max(0, this.input.attackBuffer - dt);

    if (f.dashState) {
      const ds = f.dashState;
      ds.elapsed += dt;
      const u = Math.min(1, ds.elapsed / ds.duration);
      const ease = 1 - Math.pow(1 - u, 3); // Fast launch + readable weighty deceleration
      f.x = THREE.MathUtils.lerp(ds.fromX, ds.toX, ease);
      f.z = THREE.MathUtils.lerp(ds.fromZ, ds.toZ, ease);
      f.y = THREE.MathUtils.lerp(ds.fromY, ds.toY, ease);
      if (u >= 1) {
        f.x = ds.toX; f.z = ds.toZ;
        if (ds.snapGround) {
          f.y = getGroundHeight(f.x, f.z, this.mapId);
          f.vy = 0; f.grounded = true;
        }
        f.vx = ds.postVx; f.vz = ds.postVz;
        if (ds.faceTarget) this.faceTarget(f, ds.faceTarget);
        f.dashState = null;
      }
    } else {
      f.x += f.vx * dt; f.z += f.vz * dt;
      if (!f.grounded) { f.vy -= GRAVITY * dt; f.y += f.vy * dt; }
    }

    // Physical collision against erupted 3D Terrain Rock Pillars (Atlas R!)
    for (const obs of this.activeObstacles) {
      if (f.y < obs.h) {
        const dx = f.x - obs.x; const dz = f.z - obs.z;
        const d = Math.hypot(dx, dz);
        const minR = obs.r + 0.65;
        if (d < minR) {
          const nx = d > 0.001 ? dx / d : 1;
          const nz = d > 0.001 ? dz / d : 0;
          f.x = obs.x + nx * minR;
          f.z = obs.z + nz * minR;
        }
      }
    }

    const distCenter = Math.hypot(f.x, f.z);
    if (distCenter > PLAY_LIMIT) { const s = PLAY_LIMIT / distCenter; f.x *= s; f.z *= s; }
    if (opp && Math.abs(f.y - opp.y) < 2.2) {
      const dx = f.x - opp.x; const dz = f.z - opp.z; const d = Math.hypot(dx, dz);
      const minSep = (f.hero.isBoss || opp.hero.isBoss) ? 3.2 : 1.05;
      if (d > 0.001 && d < minSep) { const push = (minSep - d) * 0.5; f.x += (dx / d) * push; f.z += (dz / d) * push; }
    }

    const groundY = getGroundHeight(f.x, f.z, this.mapId);
    if (f.y <= groundY) {
      f.y = groundY;
      if (!f.grounded && f.plunging) { f.grounded = true; f.vy = 0; this.onPlungeLand(f, opp); }
      else { f.grounded = true; f.vy = 0; }
    }

    const hSpeed = Math.hypot(f.vx, f.vz);
    f.animTime += dt;

    // Fire Timed Animation Events right at exact blade-sweep keyframe!
    if (f.pendingEvents && f.pendingEvents.length > 0) {
      for (const ev of f.pendingEvents) {
        if (!ev.fired && f.animTime >= ev.time) {
          ev.fired = true;
          ev.fn();
        }
      }
    }

    if (!this.matchEnded && f.hp > 0) {
      const playerMoving = f.isLocal && Math.hypot(this.input.moveX, this.input.moveZ) > 0.12;
      const inStrikeOrSkill = f.anim.startsWith('strike') || f.anim.startsWith('skill') || f.anim === 'burst' || f.anim === 'charged_release';
      const animFinished = f.animTime >= f.animDuration;
      if (f.charging) f.anim = 'charging';
      else if (f.plunging) f.anim = 'plunge';
      else if (f.stunTimer > 0) f.anim = 'stun';
      else if (f.actionLock <= 0 && (!inStrikeOrSkill || animFinished || playerMoving)) {
        if (!f.grounded) f.anim = f.vy > 0.5 ? 'jump_up' : 'fall';
        else if (hSpeed > 0.7) f.anim = 'run';
        else f.anim = 'idle';
      }
    }

    // Exact Biome Footstep Dust/Grass/Petals/Snow + Aerodynamic Sprint Wind Streaks!
    if (f.anim === 'run' && f.grounded && hSpeed > 3.2) {
      const stepIdx = Math.floor((this.time * 10.6) / Math.PI);
      if (stepIdx !== f.footstepIndex) {
        f.footstepIndex = stepIdx;
        this.vfx.spawnFootstepFx(new THREE.Vector3(f.x, f.y, f.z), f.yaw, this.mapId);
        if (f.isLocal) this.sfx.playFootstep(this.mapId);
      }
      f.sprintWindTimer = (f.sprintWindTimer || 0) - dt;
      if (f.sprintWindTimer <= 0 && hSpeed > f.hero.stats.moveSpeed * 0.78) {
        f.sprintWindTimer = 0.22;
        this.vfx.spawnSprintWind(new THREE.Vector3(f.x, f.y, f.z), f.yaw, f.hero.element);
      }
    }

    f.rig.root.position.set(f.x, f.y, f.z);
    f.rig.root.rotation.y = f.yaw;
    f.rig.update(this.time, dt, {
      anim: f.anim, animTime: f.animTime, animDuration: f.animDuration,
      animProgress: f.animDuration > 0 ? Math.min(1, f.animTime / f.animDuration) : 0,
      speedRatio: clamp(hSpeed / f.hero.stats.moveSpeed, 0, 1), turnLean: f.turnLean || 0,
      grounded: f.grounded,
      awake: f.awakeTimer > 0, airHeight: Math.max(0, f.y - groundY), blinkVanish: f.blinkVanish,
      shieldRatio: f.shield / Math.max(1, f.maxHp), infinityActive: f.infinityTimer > 0,
      weaponDrawn: f.weaponDrawnTimer > 0,
      adaptSpinStep: f.adaptSpinStep || 0, bossPhase2: Boolean(f.bossPhase2),
      tojiOverdriveActive: f.heroId === 'toji' && f.tojiUltTimer > 0,
      playfulCloudActive: Boolean(
        (f.enhancedBasic && f.enhancedBasic.kind === 'toji_spear' && f.enhancedBasic.stage === 2) ||
        (f.heroId === 'toji' && f.tojiUltTimer > 0 && f.tojiUltStage > 0 && ((f.tojiUltStage - 1) % 4) === 1)
      ),
      parryWindow: f.parryWindow > 0, forteStacks: f.forteStacks, frostMarks: f.frostMarks, cameraPos: this.camera.position
    });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt; pr.z += pr.vz * dt;
      pr.traveled += Math.hypot(pr.vx * dt, pr.vz * dt);
      const isGroundFin = pr.style === 'swordwave' || pr.style === 'voidwave';
      pr.mesh.position.set(pr.x, pr.y, pr.z);
      if (!isGroundFin) pr.mesh.rotation.z += dt * 9.0;
      else {
        // Carve ground sparks & wake dust behind the Shark-Fin Sword Wave!
        pr.wakeTimer -= dt;
        if (pr.wakeTimer <= 0) {
          pr.wakeTimer = 0.055;
          this.vfx.spawnFootstepFx(new THREE.Vector3(pr.x, 0.05, pr.z), pr.yaw || 0, 'huanglong');
        }
      }

      let hit = false;
      // Check collision with Atlas's erupted 3D Terrain Rock Obstacles!
      for (const obs of this.activeObstacles) {
        if (Math.hypot(pr.x - obs.x, pr.z - obs.z) < obs.r + 0.5 && pr.y < obs.h) {
          hit = true;
          this.vfx.spawnHitSparks(new THREE.Vector3(pr.x, Math.max(1.0, pr.y), pr.z), 'geo', 6, false);
          break;
        }
      }
      const t = pr.target;
      const hitRad = (isGroundFin ? 2.4 : ((pr.style === 'kicomet' || pr.style === 'red_blast') ? 2.05 : 1.35)) + (t && t.hero.isBoss ? 2.5 : 0);
      if (!hit && t && t.hp > 0 && Math.hypot(t.x - pr.x, t.z - pr.z) < hitRad && Math.abs((t.y + (t.hero.isBoss ? 3.2 : 1.1)) - (isGroundFin ? 1.4 : pr.y)) < (t.hero.isBoss ? 5.0 : 2.2)) {
        hit = true;
        if (t.infinityTimer > 0) {
          this.vfx.spawnInfinityDeflect(new THREE.Vector3(pr.x, pr.y, pr.z));
          this.sfx.playTeleport(true);
          this.spawnPopup(t.x, t.y + 2.35, t.z, '♾ VÔ HẠ HẠN CHẶN!', '#7ef5ff', true);
        } else {
          if (pr.style === 'red_blast') this.vfx.spawnRedImpactBurst(new THREE.Vector3(pr.x, pr.y, pr.z));
          else if (pr.style === 'kiblast' || pr.style === 'kicomet') this.vfx.spawnKiImpactRing(new THREE.Vector3(pr.x, pr.y, pr.z), pr.style === 'kicomet');
          if (!pr.visualOnly) {
            if (pr.applyMark) t.frostMarks = Math.min(3, (t.frostMarks || 0) + 1);
            if (pr.owner.isLocal || this.mode !== 'online') this.applyDamage(pr.owner, t, pr.dmg, pr.stun, pr.knockback, pr.heavy, pr.label, pr.isBasic);
          } else {
            this.vfx.spawnHitSparks(new THREE.Vector3(pr.x, pr.y - 1, pr.z), pr.owner.hero.element, 5, pr.heavy && !pr.isBasic);
          }
        }
      }
      if (hit || pr.traveled >= pr.maxRange || Math.hypot(pr.x, pr.z) > ARENA_RADIUS + 4) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  // ---------- MEGUMI PASSIVE: COLOSSAL ALLY MAHORAGA SUMMON (10 SECONDS AUTONOMOUS TITAN COMBAT!) ----------
  spawnMegumiMahoragaAlly(owner, target, duration = 10.0, visualOnly = false) {
    // Replace any existing ally summon from this owner so no duplicate Mahoragas stack
    for (let i = this.activeSummons.length - 1; i >= 0; i--) {
      if (this.activeSummons[i].owner === owner) {
        this.scene.remove(this.activeSummons[i].rig.root);
        this.activeSummons.splice(i, 1);
      }
    }
    const rig = createHeroRig('mahoraga', this.toonGradient, this.isMobile, this.scene);
    const sx = clamp(owner.x + Math.sin(owner.yaw) * 3.4, -PLAY_LIMIT, PLAY_LIMIT);
    const sz = clamp(owner.z + Math.cos(owner.yaw) * 3.4, -PLAY_LIMIT, PLAY_LIMIT);
    rig.root.position.set(sx, 0, sz);
    rig.root.rotation.y = owner.yaw;
    rig.root.scale.setScalar(0.76); // Towering ~5.8m Ally Titan!
    this.scene.add(rig.root);
    this.vfx.spawnMahoragaAdaptFlash(new THREE.Vector3(sx, 0, sz));
    this.vfx.spawnMahoragaSlam(new THREE.Vector3(sx, 0, sz), 9.0);
    const allySide = owner.isLocal ? 'left' : 'right';
    this.triggerMahoragaWheelTurn({
      side: allySide,
      step: 1,
      title: 'THẦN TƯỚNG MAHORAGA',
      sub: `ĐỒNG MINH · NẤC 1/3 (${duration.toFixed(0)}s)`,
      pressureLevel: 1
    });
    this.activeSummons.push({
      kind: 'mahoraga', owner, target, rig, visualOnly, allySide,
      x: sx, y: 0, z: sz, yaw: owner.yaw,
      timer: duration, maxTimer: duration,
      atkCd: 0.70, atkIndex: 0, spinStep: 1,
      anim: 'skill3', animTime: 0, animDuration: 0.72,
      pendingStrike: null, dashTo: null
    });
  }

  updateSummons(dt) {
    for (let i = this.activeSummons.length - 1; i >= 0; i--) {
      const s = this.activeSummons[i];
      s.timer -= dt;
      s.animTime += dt;
      const t = s.target;
      let speedRatio = 0;

      // Smooth Ally Mahoraga Leap Glide
      if (s.dashTo) {
        s.dashTo.elapsed += dt;
        const u = Math.min(1, s.dashTo.elapsed / s.dashTo.duration);
        const ease = 1 - Math.pow(1 - u, 3);
        s.x = THREE.MathUtils.lerp(s.dashTo.fx, s.dashTo.tx, ease);
        s.z = THREE.MathUtils.lerp(s.dashTo.fz, s.dashTo.tz, ease);
        if (u >= 1) s.dashTo = null;
      }

      // Execute delayed telegraphed Ally Mahoraga impact!
      if (s.pendingStrike) {
        s.pendingStrike.delay -= dt;
        if (s.pendingStrike.delay <= 0) {
          const ps = s.pendingStrike;
          s.pendingStrike = null;
          if (ps.kind === 'slam' || ps.kind === 'burst') {
            const slamPos = t && t.hp > 0 ? new THREE.Vector3(t.x, 0, t.z) : new THREE.Vector3(s.x, 0, s.z);
            this.vfx.spawnMahoragaSlam(slamPos, ps.kind === 'burst' ? 11.2 : 9.8);
            if (ps.kind === 'burst') this.vfx.spawnMahoragaRampage(new THREE.Vector3(s.x, 0, s.z));
            this.sfx.playPlunge();
            this.camShake = Math.max(this.camShake, ps.kind === 'burst' ? 0.62 : 0.48);
          } else {
            this.vfx.spawnMahoragaCleave(new THREE.Vector3(s.x, 0, s.z), s.yaw);
            this.sfx.playVoidSlash();
            this.camShake = Math.max(this.camShake, 0.34);
          }
          if (!s.visualOnly && t && t.hp > 0 && (s.owner.isLocal || this.mode !== 'online')) {
            const curDist = Math.hypot(t.x - s.x, t.z - s.z);
            const reach = ps.kind === 'burst' ? 12.0 : (ps.kind === 'slam' ? 10.5 : 9.2);
            if (curDist <= reach) {
              const mult = ps.kind === 'burst' ? 1.88 : (ps.kind === 'slam' ? 1.48 : 1.24);
              const allyDmg = Math.round(s.owner.hero.stats.atk * (s.owner.atkMult || 1.0) * mult);
              if (t.shield > 0) t.shield = 0;
              const lbl = ps.kind === 'burst' ? '☸ BÁT QUÁI PHÁ ĐỊA!' : (ps.kind === 'slam' ? '💥 MAHORAGA THIÊN GIÁNG!' : '⚔ MAHORAGA TRẢM!');
              this.applyDamage(s.owner, t, allyDmg, ps.kind === 'burst' ? 0.62 : (ps.kind === 'slam' ? 0.44 : 0.28), ps.kind === 'burst' ? 5.2 : 3.2, ps.kind !== 'cleave', lbl, false, true, 'burst');
            }
          }
        }
      }

      if (t && t.hp > 0 && !this.matchEnded) {
        const dx = t.x - s.x, dz = t.z - s.z, dist = Math.hypot(dx, dz) || 1;
        s.yaw = lerpAngle(s.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
        if (!s.dashTo && dist > 5.4 && s.animTime >= s.animDuration) {
          const spd = 8.6;
          s.x = clamp(s.x + (dx / dist) * spd * dt, -PLAY_LIMIT, PLAY_LIMIT);
          s.z = clamp(s.z + (dz / dist) * spd * dt, -PLAY_LIMIT, PLAY_LIMIT);
          s.anim = 'run';
          speedRatio = 1.0;
        } else if (!s.dashTo && s.animTime >= s.animDuration) {
          s.anim = 'idle';
        }
        s.atkCd -= dt;
        if (s.atkCd <= 0 && !s.pendingStrike && dist <= 13.0) {
          s.spinStep += 1;
          const isFinalSlam = s.timer <= 2.1;
          const cycle = s.atkIndex % 3;
          s.atkIndex += 1;
          s.atkCd = 1.65;
          if (isFinalSlam) {
            s.anim = 'burst'; s.animTime = 0; s.animDuration = 1.05;
            this.vfx.spawnMahoragaTelegraph(new THREE.Vector3(t.x, 0, t.z), 11.2, 0.42);
            this.triggerMahoragaWheelTurn({ side: s.allySide || 'left', step: s.spinStep, title: 'MAHORAGA · BÁT QUÁI', sub: 'ÁP LỰC CỰC ĐẠI · ĐÒN KẾT LIỄU!', pressureLevel: 3 });
            s.pendingStrike = { kind: 'burst', delay: 0.42 };
          } else if (cycle === 1) {
            s.anim = 'skill2'; s.animTime = 0; s.animDuration = 0.96;
            const destX = clamp(t.x - (dx / dist) * 2.8, -PLAY_LIMIT, PLAY_LIMIT);
            const destZ = clamp(t.z - (dz / dist) * 2.8, -PLAY_LIMIT, PLAY_LIMIT);
            this.vfx.spawnMahoragaTelegraph(new THREE.Vector3(t.x, 0, t.z), 9.6, 0.42);
            this.triggerMahoragaWheelTurn({ side: s.allySide || 'left', step: s.spinStep, title: 'MAHORAGA · THIÊN GIÁNG', sub: `ĐỒNG MINH · NẤC ${Math.min(3, s.spinStep)}/3 (${Math.max(0, s.timer).toFixed(1)}s)`, pressureLevel: Math.min(3, s.spinStep) });
            s.dashTo = { fx: s.x, fz: s.z, tx: destX, tz: destZ, elapsed: 0, duration: 0.36 };
            s.pendingStrike = { kind: 'slam', delay: 0.42 };
          } else {
            s.anim = cycle === 0 ? 'strike1' : 'strike2'; s.animTime = 0; s.animDuration = 0.84;
            this.vfx.spawnMahoragaTelegraph(new THREE.Vector3(s.x + Math.sin(s.yaw) * 3.0, 0, s.z + Math.cos(s.yaw) * 3.0), 8.2, 0.34);
            this.triggerMahoragaWheelTurn({ side: s.allySide || 'left', step: s.spinStep, title: 'MAHORAGA · THỐI MA KIẾM', sub: `ĐỒNG MINH · NẤC ${Math.min(3, s.spinStep)}/3 (${Math.max(0, s.timer).toFixed(1)}s)`, pressureLevel: Math.min(3, s.spinStep) });
            s.pendingStrike = { kind: 'cleave', delay: 0.34 };
          }
        }
      }
      s.rig.root.position.set(s.x, 0, s.z);
      s.rig.root.rotation.y = s.yaw;
      s.rig.update(this.time, dt, {
        anim: s.anim, animTime: s.animTime, animDuration: s.animDuration,
        speedRatio, grounded: true, airHeight: 0,
        adaptSpinStep: s.spinStep, bossPhase2: s.timer < 3.5
      });
      if (s.timer <= 0) {
        this.vfx.spawnMahoragaAdaptFlash(new THREE.Vector3(s.x, 0, s.z));
        this.scene.remove(s.rig.root);
        if (s.rig.dispose) s.rig.dispose();
        this.activeSummons.splice(i, 1);
        if (this.mode !== 'boss' && this.activeSummons.length === 0 && this.cb.onMahoragaWheelTurn) {
          this.cb.onMahoragaWheelTurn({ active: false });
        }
      }
    }
  }

  updateDomains(dt) {
    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      this.activeObstacles[i].timer -= dt;
      if (this.activeObstacles[i].timer <= 0) this.activeObstacles.splice(i, 1);
    }
    for (let i = this.activeDomains.length - 1; i >= 0; i--) {
      const dom = this.activeDomains[i];
      dom.timer -= dt;
      if ((dom.kind === 'lava' || dom.kind === 'amaterasu') && dom.target && dom.target.hp > 0) {
        dom.tickAccum -= dt;
        if (dom.tickAccum <= 0) {
          dom.tickAccum = 0.9;
          if (Math.hypot(dom.target.x - dom.pos.x, dom.target.z - dom.pos.z) <= dom.radius) {
            this.applyDamage(dom.owner, dom.target, dom.dmgPerTick, 0, 0, false, dom.kind === 'amaterasu' ? '🖤 HẮC VIÊM' : '🔥 DUNG NHAM');
          }
        }
      } else if (dom.kind === 'frost_domain' && dom.target && dom.target.hp > 0) {
        if (Math.hypot(dom.target.x - dom.pos.x, dom.target.z - dom.pos.z) <= dom.radius) {
          dom.target.slowFactor = 0.65;
        }
      } else if (dom.kind === 'time_slow' && dom.target && dom.target.hp > 0) {
        if (Math.hypot(dom.target.x - dom.pos.x, dom.target.z - dom.pos.z) <= dom.radius) {
          dom.target.slowFactor = 0.55;
        }
      } else if (dom.kind === 'black_hole' && dom.target && dom.target.hp > 0) {
        const dx = dom.pos.x - dom.target.x; const dz = dom.pos.z - dom.target.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.6 && d <= dom.radius * 1.25) {
          dom.target.x += (dx / d) * 3.8 * dt;
          dom.target.z += (dz / d) * 3.8 * dt;
        }
        if (dom.timer <= 0 && d <= dom.radius + 1.2 && (dom.owner.isLocal || this.mode !== 'online')) {
          this.applyDamage(dom.owner, dom.target, dom.dmgBurst, 0.55, 3.8, true, '🌌 HỐ ĐEN NỔ!');
        }
      } else if (dom.kind === 'vergil_shatter' && dom.timer <= 0 && dom.target && dom.target.hp > 0) {
        this.sfx.playParry();
        this.hitstopTimer = 0.10;
        this.camShake = 0.62;
        if (this.cb.onSlashFlash) this.cb.onSlashFlash('#d99cff');
        this.applyDamage(dom.owner, dom.target, dom.dmgBurst, 0.75, 5.2, true, '⚡ ĐOẠN KHÔNG NỔ VỠ!');
      }
      if (dom.timer <= 0) this.activeDomains.splice(i, 1);
    }
  }

  // ---------- Ultra-Flexible Zoom Camera (Zero-Allocation 60 FPS!) ----------
  updateCamera(realDt) {
    if (this.mode === 'lobby' && this.lobbyPreview) {
      const horiz = Math.cos(this.lobbyCamPitch) * this.lobbyCamDist;
      const vert = Math.sin(this.lobbyCamPitch) * this.lobbyCamDist + 1.25;
      this._tmpDesiredPos.set(Math.sin(this.lobbyCamYaw) * horiz, Math.max(0.4, vert), Math.cos(this.lobbyCamYaw) * horiz);
      const lookX = this.photoMode ? 0 : -0.28;
      this._tmpLookPos.set(lookX, 1.18, 0);
      const k = Math.min(1, realDt * 9);
      this.camPos.lerp(this._tmpDesiredPos, k);
      this.camLook.lerp(this._tmpLookPos, k);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (!this.p1) return;

    if (this.burstCam.active && this.burstCam.fighter) {
      this.burstCam.timer += realDt;
      const f = this.burstCam.fighter;
      const p = clamp(this.burstCam.timer / this.burstCam.duration, 0, 1);
      const sweepAngle = f.yaw + lerpAngle(-0.52, 0.42, p);
      const closeDist = 2.35 + Math.sin(p * Math.PI) * 0.35;
      this._tmpDesiredPos.set(f.x + Math.sin(sweepAngle) * closeDist, f.y + 1.56 + p * 0.14, f.z + Math.cos(sweepAngle) * closeDist);
      this._tmpLookPos.set(f.x, f.y + 1.52, f.z);
      this.camPos.lerp(this._tmpDesiredPos, Math.min(1, realDt * 18));
      this.camLook.lerp(this._tmpLookPos, Math.min(1, realDt * 20));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      if (p >= 1) this.burstCam.active = false;
      return;
    }

    if (this.skillCamTimer > 0) this.skillCamTimer -= realDt;
    else this.skillCamBoost = THREE.MathUtils.lerp(this.skillCamBoost, 0, Math.min(1, realDt * 3.2));
    if (this.manualOrbitCooldown > 0) this.manualOrbitCooldown -= realDt;

    let targetLookX = this.p1.x;
    let targetLookY = this.p1.y + 1.45;
    let targetLookZ = this.p1.z;

    if (this.lockOn && this.p2 && this.p2.hp > 0) {
      const oppDist = Math.hypot(this.p2.x - this.p1.x, this.p2.z - this.p1.z);
      if (oppDist > 4.2 && this.manualOrbitCooldown <= 0) {
        const toOppYaw = Math.atan2(this.p2.x - this.p1.x, this.p2.z - this.p1.z);
        this.camYaw = lerpAngle(this.camYaw, toOppYaw + Math.PI + 0.12, realDt * 2.1);
      }
      const bias = oppDist > 3.5 ? 0.32 : 0.14;
      targetLookX = THREE.MathUtils.lerp(this.p1.x, this.p2.x, bias);
      targetLookY = THREE.MathUtils.lerp(this.p1.y + 1.45, this.p2.y + 1.35, bias);
      targetLookZ = THREE.MathUtils.lerp(this.p1.z, this.p2.z, bias);

      this.lockReticle.visible = true;
      this.lockReticle.position.set(this.p2.x, this.p2.y + (this.p2.hero.isBoss ? 3.8 : 1.30), this.p2.z);
      this.lockReticle.lookAt(this.camera.position);
      this.lockReticle.rotation.z = this.time * 2.5;
    } else {
      this.lockReticle.visible = false;
    }

    const effectiveDist = clamp(this.camDist + this.skillCamBoost, 2.2, 36.0);
    const horizDist = Math.cos(this.camPitch) * effectiveDist;
    const vertDist = Math.sin(this.camPitch) * effectiveDist + (effectiveDist < 4.5 ? 1.15 : 1.35);
    this._tmpDesiredPos.set(
      this.p1.x + Math.sin(this.camYaw) * horizDist,
      Math.max(getGroundHeight(this.p1.x, this.p1.z, this.mapId) + 0.85, this.p1.y + vertDist),
      this.p1.z + Math.cos(this.camYaw) * horizDist
    );
    this._tmpLookPos.set(targetLookX, targetLookY, targetLookZ);

    const smooth = Math.min(1, realDt * 11);
    this.camPos.lerp(this._tmpDesiredPos, smooth);
    this.camLook.lerp(this._tmpLookPos, smooth);

    // Dynamic FOV Spring (Expands smoothly on Dash/Dodge & Ultimates for cinematic anime speed!)
    if (this.fovBoostTimer > 0) {
      this.fovBoostTimer = Math.max(0, this.fovBoostTimer - realDt);
      if (this.fovBoostTimer <= 0) this.targetFov = this.baseFov;
    } else {
      this.targetFov = this.baseFov;
    }
    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.targetFov, Math.min(1, realDt * 10));
      this.camera.updateProjectionMatrix();
    }

    let sx = 0, sy = 0, sz = 0;
    if (this.camShake > 0.001) {
      const osc = Math.sin(this.time * 58.0);
      sx = (this.shakeDirX * 0.55 + (Math.random() - 0.5) * 0.45) * this.camShake * osc;
      sy = (Math.random() - 0.5) * this.camShake * 0.7;
      sz = (this.shakeDirZ * 0.55 + (Math.random() - 0.5) * 0.45) * this.camShake * osc;
      this.camShake = Math.max(0, this.camShake - realDt * 2.4);
    }
    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z + sz);
    this.camera.lookAt(this.camLook);
  }

  _loop(now) {
    requestAnimationFrame(this._loop);
    const realDt = Math.min(0.05, (now - this.lastFrameTs) / 1000);
    this.lastFrameTs = now;

    this.fpsAccum += realDt; this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.fpsValue = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0; this.fpsFrames = 0;
      // Adaptive Dynamic Resolution Scaling: auto-step render resolution down on slow GPUs to lock smooth FPS!
      this.autoResTimer += 0.5;
      if (this.autoResTimer >= 1.5 && this.qualityMode !== 'high') {
        this.autoResTimer = 0;
        if (this.fpsValue < 46 && this.dynamicResScale > 0.62) {
          this.dynamicResScale = Math.max(0.62, +(this.dynamicResScale - 0.14).toFixed(2));
          this._applyQuality();
        } else if (this.fpsValue >= 57 && this.dynamicResScale < 1.0) {
          this.dynamicResScale = Math.min(1.0, +(this.dynamicResScale + 0.08).toFixed(2));
          this._applyQuality();
        }
      }
    }

    // Crisp Wuthering Waves Hitstop Impact Freeze!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      this.updateCamera(realDt);
      if (this.composer) this.composer.render();
      else this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= realDt;
      if (this.slowMoTimer <= 0) this.slowMoScale = 1.0;
    }
    const simDt = realDt * this.slowMoScale;
    this.time += simDt;

    this.world.update(this.time, simDt);

    if (this.mode === 'lobby' && this.lobbyPreview) {
      this.lobbyPreview.update(this.time, simDt, {
        anim: 'idle', animTime: this.time, animDuration: 1, speedRatio: 0,
        grounded: true, awake: false, airHeight: 0, blinkVanish: 0,
        weaponDrawn: this.lobbyWeaponDrawn,
        parryWindow: false, forteStacks: 0, frostMarks: 0
      });
    } else if (this.matchActive) {
      // ZERO-DESYNC SERVER-SYNCHRONIZED WALL-CLOCK COUNTDOWN (Both players unlock at the EXACT same millisecond!)
      if (this.waitingForServerStart) {
        this.readyWaitElapsed += realDt;
        const p1R = Boolean(this.p1 && this.p1.rig.isLoaded && this.p1.rig.isLoaded());
        const p2R = Boolean(this.p2 && this.p2.rig.isLoaded && this.p2.rig.isLoaded());
        if (!this.readySent && ((p1R && p2R) || this.readyWaitElapsed >= 2.8)) {
          this.readySent = true;
          if (this.netSend) this.netSend({ type: 'match_ready' });
        }
        if (this.p1 && this.p2) {
          this.faceTarget(this.p1, this.p2);
          this.faceTarget(this.p2, this.p1);
        }
      } else if (this.preMatchTimer > 0) {
        this.preMatchTimer = this.countdownEndPerf > 0
          ? Math.max(0, (this.countdownEndPerf - performance.now()) / 1000)
          : Math.max(0, this.preMatchTimer - realDt);
        const sec = Math.ceil(this.preMatchTimer);
        if (sec !== this.lastCountdownSec) {
          this.lastCountdownSec = sec;
          if (this.cb.onCountdownTick) {
            this.cb.onCountdownTick({
              sec,
              p1Ready: Boolean(this.p1 && this.p1.rig.isLoaded && this.p1.rig.isLoaded()),
              p2Ready: Boolean(this.p2 && this.p2.rig.isLoaded && this.p2.rig.isLoaded())
            });
          }
          if (sec === 0) { this.countdownEndPerf = 0; this.sfx.playParry(); }
          else this.sfx.playDrawWeapon();
        }
        if (this.p1 && this.p2) {
          this.faceTarget(this.p1, this.p2);
          this.faceTarget(this.p2, this.p1);
        }
      } else if (!this.matchEnded) {
        this.matchElapsed += simDt;
      }

      this.updateFighter(this.p1, this.p2, simDt, false);

      if (this.mode === 'dojo') {
        const cutoff = this.time - 4.0;
        const arr = this.dojoStats.windowHits;
        while (arr.length > 0 && arr[0].t < cutoff) arr.shift();
        let sum = 0;
        for (const h of arr) sum += h.dmg;
        this.dojoStats.dps = Math.round(sum / 4.0);
      }

      if (this.mode === 'online') {
        this.updateFighter(this.p2, this.p1, simDt, true);
        this.netSyncAccum += realDt;
        const moving = this.p1 && (Math.hypot(this.p1.vx, this.p1.vz) > 0.15 || this.p1.anim !== 'idle');
        const syncInterval = moving ? 0.04 : 0.14;
        if (this.netSyncAccum >= syncInterval && this.netSend && this.p1) {
          this.netSyncAccum = 0;
          // Compact 1-letter wire format (-55% payload size for ultra-low ping & zero 4G/5G jitter!)
          this.netSend({
            t: 's', x: +this.p1.x.toFixed(2), y: +this.p1.y.toFixed(2), z: +this.p1.z.toFixed(2),
            vx: +this.p1.vx.toFixed(2), vz: +this.p1.vz.toFixed(2),
            r: +this.p1.yaw.toFixed(3), h: Math.round(this.p1.hp), s: Math.round(this.p1.shield),
            e: Math.round(this.p1.energy), a: +this.p1.awakeTimer.toFixed(1), i: +this.p1.infinityTimer.toFixed(1),
            g: this.p1.grounded ? 1 : 0, n: this.p1.anim, d: +this.p1.animDuration.toFixed(2)
          });
        }
      } else {
        if (this.preMatchTimer <= 0) this.updateAI(this.p2, this.p1, simDt);
        this.updateFighter(this.p2, this.p1, simDt, false);
      }

      this.updateDomains(simDt);
      this.updateSummons(simDt);
      this.updateProjectiles(simDt);
      this.vfx.update(simDt);

      // Throttle DOM HUD updates to crisp 20Hz (50ms) to eliminate 60Hz DOM reflow/paint CPU spikes!
      this.hudTickAccum += realDt;
      if (this.hudTickAccum >= 0.05 && this.cb.onHudTick) {
        this.hudTickAccum = 0;
        const projectHead = (f) => {
          if (!f || f.blinkVanish > 0) return null;
          this._tmpProj.set(f.x, f.y + 2.28, f.z);
          this._tmpProj.project(this.camera);
          if (this._tmpProj.z > 1) return null;
          return { x: Math.round((this._tmpProj.x * 0.5 + 0.5) * window.innerWidth), y: Math.round((-this._tmpProj.y * 0.5 + 0.5) * window.innerHeight) };
        };
        this.cb.onHudTick({
          p1: this.p1, p2: this.p2, elapsed: this.matchElapsed,
          fps: this.fpsValue, drawCalls: this.renderer.info.render.calls,
          lockOn: this.lockOn, slowMo: this.slowMoTimer > 0,
          dojoStats: this.dojoStats, towerFloor: this.towerFloor,
          camYaw: this.camYaw, arenaRadius: ARENA_RADIUS,
          p1Screen: projectHead(this.p1), p2Screen: projectHead(this.p2)
        });
      }
    }

    this.updateCamera(realDt);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
