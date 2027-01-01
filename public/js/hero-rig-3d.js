// Aether Blade 3D v8 — AAA Genshin × Wuthering Waves VRM0 Hero Rig
// Upgrades: 8 Pure Authentic Clothed Pixiv VRoid Anime Models, Powerful Badass Combat Standing Stances,
// Sleek High-Craft Tapered 3D Weapons (NO clunky boxes/planks!), Unmistakable Repeating 4-Hit Martial Arts Combos,
// Live Luminous Weapon-Tip Ribbon Trails on Basic & Skill Swings, and 2x VRM SpringBone Performance!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { ELEMENTS, HEROES } from './heroes-data.js';
import { evaluateCombatClip, evaluateBurstPose, evaluateRunCycle } from './anim-clips-3d.js';

const MODEL_PATHS = {
  kael: 'models/kael.vrm?v=9',
  raijin: 'models/raijin.vrm?v=9',
  selene: 'models/selene.vrm?v=9',
  sylph: 'models/sylph.vrm?v=9',
  kuro: 'models/kuro.vrm?v=9',
  aurelia: 'models/aurelia.vrm?v=9',
  atlas: 'models/atlas.vrm?v=9',
  nyx: 'models/nyx.vrm?v=9',
  solaris: 'models/solaris.vrm?v=12',
  renji: 'models/renji.vrm?v=10',
  chronos: 'models/chronos.vrm?v=10',
  gojo: 'models/gojo.vrm?v=13'
};

// ---------- High-Speed Persistent Cache API + In-Memory VRM Buffer Loader (Eliminates Online Model Load Failures!) ----------
const VRM_MEM_CACHE = new Map();
const VRM_INFLIGHT = new Map();
const VRM_CACHE_NAME = 'ab3d-vrm-cache-v10';

export async function fetchVrmBufferCached(url) {
  if (VRM_MEM_CACHE.has(url)) return VRM_MEM_CACHE.get(url).slice(0);
  if (VRM_INFLIGHT.has(url)) return (await VRM_INFLIGHT.get(url)).slice(0);

  const job = (async () => {
    // 1. Try Browser Cache API first (instant local load across refreshes & online matches!)
    if (typeof caches !== 'undefined' && !url.startsWith('blob:')) {
      try {
        const cache = await caches.open(VRM_CACHE_NAME);
        const hit = await cache.match(url);
        if (hit && hit.ok) {
          const buf = await hit.arrayBuffer();
          if (buf.byteLength > 10000) {
            VRM_MEM_CACHE.set(url, buf);
            return buf;
          }
        }
      } catch (_) {}
    }

    // 2. Network fetch with 3 automatic retries for unstable 4G/5G/Render wakeups!
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, { cache: 'force-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const cloneForCache = res.clone();
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 10000) throw new Error('Incomplete VRM payload');
        VRM_MEM_CACHE.set(url, buf);
        if (typeof caches !== 'undefined' && !url.startsWith('blob:')) {
          caches.open(VRM_CACHE_NAME).then(c => c.put(url, cloneForCache)).catch(() => {});
        }
        return buf;
      } catch (e) {
        lastErr = e;
        await new Promise(r => setTimeout(r, 600 * (attempt + 1)));
      }
    }
    throw lastErr || new Error('VRM fetch failed');
  })();

  VRM_INFLIGHT.set(url, job);
  try {
    const buf = await job;
    return buf.slice(0);
  } finally {
    VRM_INFLIGHT.delete(url);
  }
}

export function preloadHeroModel(heroId) {
  const url = CUSTOM_VRM_URLS[heroId] || MODEL_PATHS[heroId];
  if (url) fetchVrmBufferCached(url).catch(() => {});
}

export const CUSTOM_VRM_URLS = {};

export function setCustomVrmUrl(heroId, blobUrl) {
  if (CUSTOM_VRM_URLS[heroId]) {
    try { URL.revokeObjectURL(CUSTOM_VRM_URLS[heroId]); } catch (_) {}
  }
  CUSTOM_VRM_URLS[heroId] = blobUrl;
}

function createVrmLoader() {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  return loader;
}

// 3-Phase Weighted Anime Combat Curve: Sharp Wind-Up -> Explosive Snap -> Grounded Follow-Through
function kineticCurve(p, windupEnd = 0.24, snapEnd = 0.56) {
  if (p < windupEnd) {
    const t = p / windupEnd;
    return -0.32 * Math.sin(t * Math.PI * 0.5);
  }
  if (p < snapEnd) {
    const t = (p - windupEnd) / (snapEnd - windupEnd);
    return -0.32 + 1.44 * (1 - Math.pow(1 - t, 3));
  }
  const t = (p - snapEnd) / Math.max(0.01, 1 - snapEnd);
  return 1.12 - 0.14 * (t * t);
}

// ---------- Live Luminous 3D Weapon-Tip Energy Ribbon Trail (Crisp & Snappy on Basic 4-Hit + Skills!) ----------
class WeaponRibbonTrail {
  constructor(scene, elementId, segments = 10) {
    this.scene = scene;
    this.segments = segments;
    this.points = [];
    const el = ELEMENTS[elementId] || ELEMENTS.pyro;

    const vertCount = (segments + 1) * 2;
    this.positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];
    const cTip = new THREE.Color(0xffffff);
    const cBase = new THREE.Color(el.color);
    const cGlow = new THREE.Color(el.glow);

    for (let i = 0; i <= segments; i++) {
      const fade = Math.pow(1 - i / segments, 1.35);
      const colA = cTip.clone().lerp(cGlow, 1 - fade * 0.65);
      const colB = cBase.clone().multiplyScalar(fade * 0.9);
      colors[(i * 2) * 3] = colA.r * fade;
      colors[(i * 2) * 3 + 1] = colA.g * fade;
      colors[(i * 2) * 3 + 2] = colA.b * fade;
      colors[(i * 2 + 1) * 3] = colB.r;
      colors[(i * 2 + 1) * 3 + 1] = colB.g;
      colors[(i * 2 + 1) * 3 + 2] = colB.b;
      if (i < segments) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geo.setIndex(indices);

    this.mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  sample(tipWorld, baseWorld, active) {
    if (!active) {
      // Fast 2-point-per-frame fadeout so ribbon finishes cleanly without lingering!
      if (this.points.length > 2) {
        this.points.pop();
        this.points.pop();
      } else {
        this.points.length = 0;
        this.mesh.visible = false;
        return;
      }
    } else {
      this.points.unshift({ tip: tipWorld.clone(), base: baseWorld.clone() });
      if (this.points.length > this.segments + 1) this.points.pop();
    }
    if (this.points.length < 2) { this.mesh.visible = false; return; }

    this.mesh.visible = true;
    for (let i = 0; i <= this.segments; i++) {
      const pt = this.points[Math.min(i, this.points.length - 1)];
      const idx = i * 6;
      this.positions[idx] = pt.tip.x; this.positions[idx + 1] = pt.tip.y; this.positions[idx + 2] = pt.tip.z;
      this.positions[idx + 3] = pt.base.x; this.positions[idx + 4] = pt.base.y; this.positions[idx + 5] = pt.base.z;
    }
    this.geo.attributes.position.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.geo.dispose();
    this.mat.dispose();
  }
}

// ---------- 8 Sleek, High-Craft Anime 3D Weapons (Refined Proportions, Glowing Cores, Zero Clunky Cubes!) ----------
function buildWeapons(hero) {
  const metalMat = new THREE.MeshStandardMaterial({ color: hero.palette.weaponPrimary, roughness: 0.22, metalness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: hero.palette.trim, roughness: 0.18, metalness: 0.92, emissive: hero.palette.trim, emissiveIntensity: 0.30 });
  const glowMat = new THREE.MeshBasicMaterial({ color: hero.palette.weaponGlow });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const rightWeapon = new THREE.Group();
  const leftWeapon = new THREE.Group();
  const spiritFan = new THREE.Group();
  const spiritBlades = [];
  const tipAnchor = new THREE.Object3D();
  const baseAnchor = new THREE.Object3D();

  if (hero.weaponType === 'greatsword') {
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), trimMat); pommel.position.y = -0.28;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.44, 8), metalMat); handle.position.y = -0.04;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 0.085), trimMat); guard.position.y = 0.19;
    const guardWingL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), trimMat); guardWingL.position.set(-0.26, 0.24, 0); guardWingL.rotation.z = 0.9;
    const guardWingR = guardWingL.clone(); guardWingR.position.x = 0.26; guardWingR.rotation.z = -0.9;
    const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), glowMat); guardGem.position.y = 0.20;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.48, 0.036), metalMat); blade.position.y = 0.95;
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.44, 0.014), glowMat); edgeGlow.position.y = 0.95;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.042, 1.28, 0.044), coreMat); fuller.position.y = 0.94;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.40, 4), glowMat);
    tip.rotation.y = Math.PI / 4; tip.scale.set(1, 1, 0.22); tip.position.y = 1.88;
    baseAnchor.position.set(0, 0.35, 0); tipAnchor.position.set(0, 2.02, 0);
    rightWeapon.add(pommel, handle, guard, guardWingL, guardWingR, guardGem, blade, edgeGlow, fuller, tip, baseAnchor, tipAnchor);
  } else if (hero.weaponType === 'dualblades') {
    function makeKodachi(reverse) {
      const b = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.28, 8), metalMat); handle.position.y = -0.04;
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.022, 12), trimMat); tsuba.position.y = 0.10;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.046, 1.08, 0.014), metalMat); blade.position.y = 0.65;
      const plasma = new THREE.Mesh(new THREE.BoxGeometry(0.026, 1.12, 0.020), glowMat); plasma.position.set(0.020, 0.65, 0);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.24, 4), glowMat); tip.position.y = 1.29; tip.scale.set(1, 1, 0.28);
      b.add(handle, tsuba, blade, plasma, tip);
      if (reverse) b.rotation.x = Math.PI;
      return b;
    }
    baseAnchor.position.set(0, 0.25, 0); tipAnchor.position.set(0, 1.38, 0);
    rightWeapon.add(makeKodachi(false), baseAnchor, tipAnchor);
    leftWeapon.add(makeKodachi(true));
  } else if (hero.weaponType === 'odachi') {
    // KURO: Razor-Sleek Crimson-Black Void Odachi Katana
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), trimMat); pommel.position.y = -0.26;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.42, 8), metalMat); handle.position.y = -0.04;
    const tsuba = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 14), trimMat); tsuba.rotation.x = Math.PI / 2; tsuba.position.y = 0.18;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.050, 1.56, 0.014), metalMat); blade.position.y = 0.96;
    const crimsonEdge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 1.60, 0.020), glowMat); crimsonEdge.position.set(0.022, 0.96, 0);
    const whiteStreak = new THREE.Mesh(new THREE.BoxGeometry(0.010, 1.50, 0.022), coreMat); whiteStreak.position.set(0.010, 0.95, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 4), glowMat); tip.position.y = 1.88; tip.scale.set(1, 1, 0.24);
    baseAnchor.position.set(0, 0.30, 0); tipAnchor.position.set(0, 1.98, 0);
    rightWeapon.add(pommel, handle, tsuba, blade, crimsonEdge, whiteStreak, tip, baseAnchor, tipAnchor);
  } else if (hero.weaponType === 'spiritswords') {
    // AURELIA: 6 Slender, Ethereal Glowing Golden-White Xianxia Spirit Swords (Refined & Graceful — NO Giant Planks!)
    const spiritBladeMat = new THREE.MeshBasicMaterial({ color: 0xffe480, transparent: true, opacity: 0.90 });
    for (let i = 0; i < 6; i++) {
      const sw = new THREE.Group();
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), trimMat); hilt.position.y = -0.10;
      const guard = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), trimMat); guard.scale.set(2.0, 0.5, 0.6); guard.position.y = 0.0;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.92, 4), spiritBladeMat);
      blade.scale.set(1.0, 1.0, 0.28); blade.position.y = 0.48;
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.86, 4), coreMat);
      core.scale.set(1.0, 1.0, 0.35); core.position.y = 0.48;
      sw.add(hilt, guard, blade, core);
      spiritFan.add(sw);
      spiritBlades.push(sw);
    }
    baseAnchor.position.set(0, 0.1, 0); tipAnchor.position.set(0, 0.85, 0);
    rightWeapon.add(baseAnchor, tipAnchor);
  } else if (hero.weaponType === 'gauntlets') {
    // ATLAS: Sleek Contoured Anime Armored Geo Gauntlets + Glowing Forearm Energy Fins (NO Boxy Cubes!)
    function makeSleekGauntlet() {
      const g = new THREE.Group();
      const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.24, 8), metalMat); vambrace.position.y = -0.06;
      const knuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 1), trimMat); knuckle.scale.set(1.15, 0.92, 1.25); knuckle.position.set(0, 0.09, 0.02);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), glowMat); crystal.position.set(0, 0.11, 0.095);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.24, 4), glowMat); fin.position.set(0, -0.04, -0.075); fin.rotation.x = -0.5;
      const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 6, 14), glowMat); auraRing.rotation.x = Math.PI / 2; auraRing.position.y = 0.02;
      g.add(vambrace, knuckle, crystal, fin, auraRing);
      return g;
    }
    baseAnchor.position.set(0, -0.05, 0); tipAnchor.position.set(0, 0.24, 0);
    rightWeapon.add(makeSleekGauntlet(), baseAnchor, tipAnchor);
    leftWeapon.add(makeSleekGauntlet());
  } else if (hero.weaponType === 'scythe') {
    // NYX: Graceful Curved Blood-Moon Crescent Scythe!
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 2.05, 8), metalMat); shaft.position.y = 0.58;
    const ferrule = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.22, 4), trimMat); ferrule.rotation.x = Math.PI; ferrule.position.y = -0.52;
    const collar = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), trimMat); collar.position.y = 1.60;
    const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), glowMat); moonOrb.position.set(0.10, 1.62, 0);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.072, 6, 18, Math.PI * 0.62), metalMat);
    crescent.position.set(-0.42, 1.24, 0); crescent.rotation.z = 0.42;
    const crescentEdge = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.026, 6, 18, Math.PI * 0.66), glowMat);
    crescentEdge.position.set(-0.42, 1.24, 0); crescentEdge.rotation.z = 0.40;
    const crescentCore = new THREE.Mesh(new THREE.TorusGeometry(0.615, 0.012, 6, 18, Math.PI * 0.62), coreMat);
    crescentCore.position.set(-0.42, 1.24, 0); crescentCore.rotation.z = 0.42;
    baseAnchor.position.set(0, 1.45, 0); tipAnchor.position.set(-0.98, 1.30, 0);
    rightWeapon.add(shaft, ferrule, collar, moonOrb, crescent, crescentEdge, crescentCore, baseAnchor, tipAnchor);
  } else if (hero.weaponType === 'ki_orbs') {
    // SOLARIS: Sleek Radiant Golden-Cyan Martial Energy Wrist Halos & Subtle Palm Spark Cores (Clean & Unobstructive!)
    function makeKiWrist() {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 1), coreMat);
      const aura = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), new THREE.MeshBasicMaterial({ color: 0x38d8ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
      const cuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 6, 18), trimMat);
      cuffRing.rotation.x = Math.PI / 2; cuffRing.position.y = -0.06;
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.008, 6, 18), glowMat);
      haloRing.rotation.x = 0.65;
      g.add(core, aura, cuffRing, haloRing);
      g.userData.spinPart = haloRing;
      return g;
    }
    baseAnchor.position.set(0, -0.04, 0); tipAnchor.position.set(0, 0.14, 0);
    const wristR = makeKiWrist();
    rightWeapon.add(wristR, baseAnchor, tipAnchor);
    rightWeapon.userData.spinPart = wristR.userData.spinPart;
    leftWeapon.add(makeKiWrist());
  } else if (hero.weaponType === 'infinity_orbs') {
    // GOJO (JJK): Clean Sleek Minimalist Fingertip Cursed Sparks (Subtle Blue Left / Red Right — Bare Hands Clear!)
    function makeCursedSpark(hexCol) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), coreMat);
      const aura = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), new THREE.MeshBasicMaterial({ color: hexCol, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.006, 6, 16), new THREE.MeshBasicMaterial({ color: hexCol, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.rotation.x = 0.7;
      g.add(core, aura, ring);
      g.userData.spinPart = ring;
      return g;
    }
    baseAnchor.position.set(0, -0.02, 0); tipAnchor.position.set(0, 0.12, 0);
    const redSpark = makeCursedSpark(0xff2248);
    const blueSpark = makeCursedSpark(0x24c6ff);
    rightWeapon.add(redSpark, baseAnchor, tipAnchor);
    rightWeapon.userData.spinPart = redSpark.userData.spinPart;
    leftWeapon.add(blueSpark);
  } else if (hero.weaponType === 'kusanagi') {
    // RENJI (SASUKE): Sleek Straight Black-Lacquer Sword of Kusanagi with Chidori Lightning Edge!
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.36, 8), metalMat); handle.position.y = -0.04;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 8), trimMat); collar.position.y = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.040, 1.38, 0.012), new THREE.MeshBasicMaterial({ color: 0xe6ecff })); blade.position.y = 0.85;
    const chidoriEdge = new THREE.Mesh(new THREE.BoxGeometry(0.058, 1.40, 0.008), new THREE.MeshBasicMaterial({ color: 0xb86bff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })); chidoriEdge.position.y = 0.85;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.24, 4), coreMat); tip.position.y = 1.66; tip.scale.set(1, 1, 0.22);
    baseAnchor.position.set(0, 0.22, 0); tipAnchor.position.set(0, 1.76, 0);
    rightWeapon.add(handle, collar, blade, chidoriEdge, tip, baseAnchor, tipAnchor);
  } else if (hero.weaponType === 'astral_ring') {
    // CHRONOS: Floating Golden-Cyan Astral Time Chakram Halo + 4 Orbiting Celestial Star Crystals!
    const bigRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.024, 8, 32), trimMat);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.014, 6, 32), glowMat);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 6, 24), coreMat);
    spiritFan.add(bigRing, glowRing, innerRing);
    for (let i = 0; i < 6; i++) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), i % 2 === 0 ? glowMat : trimMat);
      spiritFan.add(star);
      spiritBlades.push(star);
    }
    baseAnchor.position.set(0, 0.1, 0); tipAnchor.position.set(0, 0.75, 0);
    rightWeapon.add(baseAnchor, tipAnchor);
  } else if (hero.weaponType === 'bow') {
    const bowArcUpper = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.028, 8, 22, Math.PI * 0.48), trimMat);
    bowArcUpper.position.set(0, 0.05, -0.56); bowArcUpper.rotation.y = Math.PI / 2;
    const bowArcLower = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.028, 8, 22, Math.PI * 0.48), trimMat);
    bowArcLower.position.set(0, -0.05, -0.56); bowArcLower.rotation.y = Math.PI / 2; bowArcLower.rotation.z = -Math.PI * 0.48;
    const bowGlow = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.016, 6, 22, Math.PI * 0.92), glowMat);
    bowGlow.position.set(0, 0, -0.56); bowGlow.rotation.y = Math.PI / 2; bowGlow.rotation.z = -Math.PI * 0.46;
    const bowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat); bowGem.position.set(0, 0, 0.11);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.28, 6), coreMat); string.position.set(0, 0, -0.44);
    leftWeapon.add(bowArcUpper, bowArcLower, bowGlow, bowGem, string);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.90, 6), glowMat); shaft.position.y = 0.36;
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.20, 4), coreMat); arrowTip.position.y = 0.86;
    baseAnchor.position.set(0, 0.1, 0); tipAnchor.position.set(0, 0.94, 0);
    rightWeapon.add(shaft, arrowTip, baseAnchor, tipAnchor);
  } else {
    // SYLPH: Jade Dragon Spear
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 2.08, 8), metalMat); shaft.position.y = 0.64;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.046, 0.18, 8), trimMat); collar.position.y = 1.64;
    const spearHead = new THREE.Mesh(new THREE.ConeGeometry(0.094, 0.66, 4), glowMat); spearHead.position.y = 2.05; spearHead.scale.set(1.0, 1.0, 0.30);
    const coreHead = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.56, 4), coreMat); coreHead.position.y = 2.01;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.064, 0.028), trimMat); wingL.position.set(-0.13, 1.70, 0); wingL.rotation.z = 0.58;
    const wingR = wingL.clone(); wingR.position.x = 0.13; wingR.rotation.z = -0.58;
    const windRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 6, 16), glowMat); windRing.position.y = 1.72; windRing.rotation.x = Math.PI / 2;
    rightWeapon.userData.spinPart = windRing;
    baseAnchor.position.set(0, 1.38, 0); tipAnchor.position.set(0, 2.38, 0);
    rightWeapon.add(shaft, collar, spearHead, coreHead, wingL, wingR, windRing, baseAnchor, tipAnchor);
  }
  return { rightWeapon, leftWeapon, spiritFan, spiritBlades, tipAnchor, baseAnchor };
}

export function createHeroRig(heroId, toonGradient, isMobile = false, scene = null) {
  const hero = HEROES[heroId] || HEROES.kael;
  const el = ELEMENTS[hero.element] || ELEMENTS.pyro;
  const isMale = hero.gender === 'male';
  const root = new THREE.Group();
  root.name = `HeroRig_${hero.id}`;

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x060c18, transparent: true, opacity: 0.48, depthWrite: false })
  );
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const footRingMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false });
  const footRing = new THREE.Mesh(new THREE.RingGeometry(0.60, 0.72, 28).rotateX(-Math.PI / 2), footRingMat);
  footRing.position.y = 0.04;
  root.add(footRing);

  const loadingOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 1),
    new THREE.MeshBasicMaterial({ color: el.glow, wireframe: true })
  );
  loadingOrb.position.y = 1.05;
  root.add(loadingOrb);

  const modelHolder = new THREE.Group();
  root.add(modelHolder);

  // Subtle Floating Back Elemental Resonance Halo
  const backHalo = new THREE.Group();
  backHalo.position.set(0, 1.38, -0.36);
  const haloOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.36, 22),
    new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
  );
  const haloInner = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.21, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
  );
  backHalo.add(haloOuter, haloInner);
  root.add(backHalo);

  // Translucent 3D Energy Shield Barrier Dome (Visible whenever fighter has Shield / Virtual HP!)
  const shieldDome = new THREE.Group();
  shieldDome.position.y = 1.05;
  const shieldCol = hero.id === 'gojo' ? 0x9b5cff : (hero.id === 'atlas' ? 0xffb84d : 0x5ceeff);
  const shieldMat = new THREE.MeshBasicMaterial({ color: shieldCol, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const shieldWireMat = new THREE.MeshBasicMaterial({ color: 0xd8f8ff, transparent: true, opacity: 0.44, blending: THREE.AdditiveBlending, wireframe: true, depthWrite: false });
  const shieldShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 1), shieldMat);
  shieldShell.scale.set(0.95, 1.12, 0.95);
  const shieldWire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), shieldWireMat);
  shieldWire.scale.set(0.95, 1.12, 0.95);
  const shieldBandMat = new THREE.MeshBasicMaterial({ color: shieldCol, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const shieldBand = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.032, 6, 28), shieldBandMat);
  shieldBand.rotation.x = Math.PI * 0.45;
  shieldDome.add(shieldShell, shieldWire, shieldBand);
  shieldDome.visible = false;
  root.add(shieldDome);

  // Full-Body Hero Elemental Power Aura (8 Rising Vertical Energy Streaks for Ultimate / Awakened / Charging!)
  const auraGroup = new THREE.Group();
  const auraStrips = [];
  const auraMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const auraInnerMat = new THREE.MeshBasicMaterial({ color: el.color, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const auraBaseRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 1.12, 24).rotateX(-Math.PI / 2), auraInnerMat);
  auraBaseRing.position.y = 0.06;
  auraGroup.add(auraBaseRing);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const strip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 2.2, 4, 1, true), i % 2 === 0 ? auraMat : auraInnerMat);
    strip.position.set(Math.cos(a) * 0.72, 1.05, Math.sin(a) * 0.72);
    auraGroup.add(strip);
    auraStrips.push({ m: strip, a, phase: i * 0.9 });
  }
  auraGroup.visible = false;
  root.add(auraGroup);

  // Translucent 3D Crystal Ice / Geo Petrify Prison
  const icePrisonMat = new THREE.MeshBasicMaterial({ color: 0x8ef5ff, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false });
  const icePrison = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), icePrisonMat);
  icePrison.scale.set(0.85, 1.68, 0.85);
  icePrison.position.y = 1.05;
  icePrison.visible = false;
  root.add(icePrison);

  // Wuthering Waves Golden Parry-Window Halo
  const parryHalo = new THREE.Group();
  parryHalo.position.set(0, 1.48, 0);
  const parryOuter = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.84, 20), new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false }));
  const parryInner = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false }));
  parryHalo.add(parryOuter, parryInner);
  parryHalo.visible = false;
  root.add(parryHalo);

  const stackOrbs = [];
  const stackOrbGroup = new THREE.Group();
  stackOrbGroup.position.y = 1.25;
  for (let i = 0; i < 3; i++) {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ color: el.glow }));
    orb.visible = false; stackOrbGroup.add(orb); stackOrbs.push(orb);
  }
  root.add(stackOrbGroup);

  const markOrbs = [];
  const markGroup = new THREE.Group();
  markGroup.position.y = 1.42;
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0x7ef2ff }));
    m.visible = false; markGroup.add(m); markOrbs.push(m);
  }
  root.add(markGroup);

  const { rightWeapon, leftWeapon, spiritFan, spiritBlades, tipAnchor, baseAnchor } = buildWeapons(hero);
  const weaponSocketR = new THREE.Group();
  const weaponSocketL = new THREE.Group();
  weaponSocketR.add(rightWeapon);
  weaponSocketL.add(leftWeapon);

  const backSheathR = new THREE.Group();
  const backSheathL = new THREE.Group();
  backSheathR.position.set(0.06, 1.32, -0.26);
  backSheathR.rotation.set(0.14, 0.12, -0.58);
  backSheathL.position.set(-0.08, 1.28, -0.28);
  backSheathL.rotation.set(0.14, -0.12, 0.58);
  if (hero.weaponType === 'bow') {
    backSheathL.position.set(0, 1.30, -0.24);
    backSheathL.rotation.set(0, Math.PI * 0.5, 0.42);
  } else if (hero.weaponType === 'spear' || hero.weaponType === 'scythe') {
    backSheathR.position.set(0.04, 1.05, -0.26);
    backSheathR.rotation.set(0.12, 0.08, -0.52);
  }
  root.add(backSheathR, backSheathL);

  if (hero.weaponType === 'spiritswords' || hero.weaponType === 'astral_ring') {
    spiritFan.position.set(0, 1.38, -0.36);
    root.add(spiritFan);
  }

  // ==================== RENJI (SASUKE): FULL 3D COLOSSAL PERFECT SUSANOO AVATAR (7.8M TALL, 10 SECONDS!) ====================
  let perfectSusanoo = null;
  if (hero.id === 'renji') {
    const susGrp = new THREE.Group();
    susGrp.visible = false;
    susGrp.scale.setScalar(0.01);

    const susShellMat = new THREE.MeshBasicMaterial({ color: 0x5c14cc, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const susArmorMat = new THREE.MeshBasicMaterial({ color: 0x7d24e8, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const susWireMat = new THREE.MeshBasicMaterial({ color: 0xb86bff, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, wireframe: true, depthWrite: false });
    const susEyeMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
    const susBladeMat = new THREE.MeshBasicMaterial({ color: 0x8e2cff, transparent: true, opacity: 0.44, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const susBladeCore = new THREE.MeshBasicMaterial({ color: 0xe6c2ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

    // Lower Armored Samurai Waist / Skirt Plates (Semi-transparent so Renji is clearly visible inside!)
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.2, 2.5, 8, 1, true), susShellMat);
    waist.position.y = 1.45;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.35, 2.7, 8), susShellMat);
    torso.position.y = 3.75;
    const torsoWire = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 1.42, 2.75, 8), susWireMat);
    torsoWire.position.y = 3.75;

    // Massive Samurai Shoulder Pauldrons
    const pauldronL = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 1), susArmorMat);
    pauldronL.scale.set(1.25, 0.85, 1.1); pauldronL.position.set(-2.35, 4.95, 0);
    const pauldronR = pauldronL.clone(); pauldronR.position.x = 2.35;

    // Fierce Tengu Samurai Helmet + Curved Horn Crest + Glowing Golden Eyes!
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 5.95, 0.15);
    const helm = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 1), susArmorMat);
    helm.scale.set(1.0, 1.18, 1.05);
    const helmWire = new THREE.Mesh(new THREE.OctahedronGeometry(1.12, 1), susWireMat);
    helmWire.scale.set(1.0, 1.18, 1.05);
    const tenguNose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 4), susArmorMat);
    tenguNose.rotation.x = Math.PI * 0.45; tenguNose.position.set(0, -0.05, 1.05);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.95, 5), susBladeMat);
    hornL.position.set(-0.78, 1.12, 0.32); hornL.rotation.z = 0.56;
    const hornR = hornL.clone(); hornR.position.x = 0.78; hornR.rotation.z = -0.56;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), susEyeMat); eyeL.position.set(-0.36, 0.16, 0.96); eyeL.rotation.z = -0.18;
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), susEyeMat); eyeR.position.set(0.36, 0.16, 0.96); eyeR.rotation.z = 0.18;
    headGrp.add(helm, helmWire, tenguNose, hornL, hornR, eyeL, eyeR);

    // Colossal Flapping Demon-Samurai Wings (5 Energy Feathers per side, 10.5m wingspan!)
    function makeWing(sign) {
      const w = new THREE.Group();
      w.position.set(sign * 1.45, 4.75, -0.95);
      for (let i = 0; i < 5; i++) {
        const len = 4.6 - i * 0.52;
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.46 - i * 0.04, len, 4), susBladeMat);
        feather.scale.set(1.0, 1.0, 0.20);
        feather.position.set(sign * (1.5 + i * 0.65), 1.4 - i * 0.78, -0.45 - i * 0.15);
        feather.rotation.z = -sign * (1.05 + i * 0.24);
        w.add(feather);
      }
      return w;
    }
    const wingL = makeWing(-1);
    const wingR = makeWing(1);

    // Articulated Left & Right Armored Arms + 7.5m COLOSSAL VIOLET SUSANOO GREATBLADE!
    const armR = new THREE.Group();
    armR.position.set(2.45, 4.75, 0.15);
    const upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.46, 2.5, 8), susArmorMat);
    upperArmR.position.set(0.35, -1.1, 0.4); upperArmR.rotation.x = -0.35;
    const foreArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 2.4, 8), susWireMat);
    foreArmR.position.set(0.45, -2.15, 1.45); foreArmR.rotation.x = Math.PI * 0.36;
    const susSword = new THREE.Group();
    susSword.position.set(0.45, -2.35, 2.45);
    susSword.rotation.set(0.35, 0, -0.15);
    const sHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 8), susArmorMat); sHilt.position.y = -0.5;
    const sGuard = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 0.30), susBladeMat); sGuard.position.y = 0.32;
    const sBlade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 6.2, 0.14), susBladeMat); sBlade.position.y = 3.55;
    const sCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.0, 0.20), susBladeCore); sCore.position.y = 3.55;
    const sTip = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.45, 4), susBladeMat); sTip.position.y = 7.35; sTip.scale.set(1, 1, 0.24);
    susSword.add(sHilt, sGuard, sBlade, sCore, sTip);
    armR.add(upperArmR, foreArmR, susSword);

    const armL = new THREE.Group();
    armL.position.set(-2.45, 4.75, 0.15);
    const upperArmL = upperArmR.clone(); upperArmL.position.x = -0.35;
    const foreArmL = foreArmR.clone(); foreArmL.position.x = -0.45;
    const fistL = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), susBladeMat);
    fistL.position.set(-0.45, -2.35, 2.45);
    armL.add(upperArmL, foreArmL, fistL);

    susGrp.add(waist, torso, torsoWire, pauldronL, pauldronR, headGrp, wingL, wingR, armR, armL);
    root.add(susGrp);
    perfectSusanoo = { grp: susGrp, wingL, wingR, armR, armL, headGrp, scale: 0.01 };
  }

  const ribbonTrail = scene ? new WeaponRibbonTrail(scene, hero.element, 10) : null;
  const _tipWorld = new THREE.Vector3();
  const _baseWorld = new THREE.Vector3();

  let vrm = null;
  let disposed = false;
  let bones = {};
  let rawHandR = null;
  let rawHandL = null;
  let currentlyDrawn = null;
  let hipsBaseY = 0.92;
  let blinkTimer = 1.8 + Math.random() * 2.5;
  let springFrameToggle = 0;

  const canAutoSheathe = hero.weaponType !== 'gauntlets' && hero.weaponType !== 'spiritswords' && hero.weaponType !== 'ki_orbs' && hero.weaponType !== 'astral_ring' && hero.weaponType !== 'infinity_orbs';

  function attachWeapons(drawn) {
    if (!vrm) return;
    const isDrawn = canAutoSheathe ? Boolean(drawn) : true;
    if (isDrawn === currentlyDrawn && weaponSocketR.parent) return;
    currentlyDrawn = isDrawn;

    if (isDrawn) {
      if (rawHandR) {
        weaponSocketR.position.set(0.05, -0.01, -0.02);
        weaponSocketR.rotation.set(-Math.PI * 0.46, 0, -Math.PI * 0.5);
        rawHandR.add(weaponSocketR);
      }
      if (rawHandL && (hero.weaponType === 'dualblades' || hero.weaponType === 'bow' || hero.weaponType === 'gauntlets' || hero.weaponType === 'ki_orbs' || hero.weaponType === 'infinity_orbs')) {
        weaponSocketL.position.set(-0.05, -0.01, -0.02);
        weaponSocketL.rotation.set(hero.weaponType === 'bow' ? 0 : ((hero.weaponType === 'gauntlets' || hero.weaponType === 'ki_orbs' || hero.weaponType === 'infinity_orbs') ? -Math.PI * 0.46 : -0.45), hero.weaponType === 'dualblades' ? 0.35 : 0, Math.PI * 0.54);
        rawHandL.add(weaponSocketL);
      }
      if (hero.weaponType === 'bow') rightWeapon.visible = true;
    } else {
      weaponSocketR.position.set(0, -0.58, 0);
      weaponSocketR.rotation.set(0, 0, 0);
      if (hero.weaponType === 'bow') {
        rightWeapon.visible = false;
        weaponSocketL.position.set(0, 0, 0);
        weaponSocketL.rotation.set(0, 0, 0);
        backSheathL.add(weaponSocketL);
      } else {
        backSheathR.add(weaponSocketR);
        if (hero.weaponType === 'dualblades') {
          weaponSocketL.position.set(0, -0.48, 0);
          weaponSocketL.rotation.set(0, 0, 0);
          backSheathL.add(weaponSocketL);
        }
      }
    }
  }

  const loader = createVrmLoader();
  const modelUrl = CUSTOM_VRM_URLS[hero.id] || MODEL_PATHS[hero.id] || MODEL_PATHS.kael;

  fetchVrmBufferCached(modelUrl)
    .then((buf) => {
      if (disposed) return;
      loader.parse(
        buf,
        '',
        (gltf) => {
          if (disposed) return;
          const loadedVrm = gltf.userData.vrm;
          if (!loadedVrm) return;

          VRMUtils.removeUnnecessaryVertices(gltf.scene);
          VRMUtils.combineSkeletons(gltf.scene);
          VRMUtils.rotateVRM0(loadedVrm);

          const box = new THREE.Box3().setFromObject(loadedVrm.scene);
          const rawH = Math.max(0.5, box.max.y - box.min.y);
          // Canon Tall Gojo Satoru stature (1.94m — tallest fighter in the arena!)
          const targetH = hero.id === 'gojo' ? 1.94 : (isMale ? 1.84 : (hero.id === 'selene' ? 1.67 : 1.72));
          const sc = targetH / rawH;
          loadedVrm.scene.scale.setScalar(sc);
          loadedVrm.scene.position.y = -box.min.y * sc;

          // Crisp High-Clarity Anime Rendering + Authentic Iconic Gojo Satoru Styling (White Hair, Six-Eyes Blue, White Shirt, Black Pants!)
          loadedVrm.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.frustumCulled = false;
              obj.castShadow = false;
              obj.receiveShadow = false;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (!m) continue;
                const mn = String(m.name || '');

                if (hero.id === 'gojo') {
                  if (/Hair|FaceBrow|FaceEyelash/i.test(mn)) {
                    // PURE SNOW-WHITE GOJO HAIR & WHITE EYELASHES/BROWS!
                    m.map = null;
                    if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = null;
                    if (m.color) m.color.setHex(0xf8fbff);
                    if (m.shadeColorFactor) m.shadeColorFactor.setHex(0xc8dcf5);
                    m.needsUpdate = true;
                  } else if (/EyeIris/i.test(mn)) {
                    // GLOWING SIX-EYES CRYSTAL SKY-BLUE IRIS!
                    m.map = null;
                    if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = null;
                    if (m.color) m.color.setHex(0x38e8ff);
                    if (m.shadeColorFactor) m.shadeColorFactor.setHex(0x0b78d6);
                    if (m.emissive) { m.emissive.setHex(0x28d6ff); m.emissiveIntensity = 0.65; }
                    m.needsUpdate = true;
                  } else if (/Tops/i.test(mn)) {
                    // CRISP PURE WHITE SHIRT (Áo Trắng Gojo!)
                    m.map = null;
                    if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = null;
                    if (m.color) m.color.setHex(0xffffff);
                    if (m.shadeColorFactor) m.shadeColorFactor.setHex(0xd4e2f4);
                    m.needsUpdate = true;
                  } else if (/Bottoms|Shoes|Tie|Accessory/i.test(mn)) {
                    // SLEEK JET-BLACK LONG PANTS, SHOES & TIE (Quần Đen Gojo!)
                    m.map = null;
                    if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = null;
                    if (m.color) m.color.setHex(0x161822);
                    if (m.shadeColorFactor) m.shadeColorFactor.setHex(0x08090f);
                    m.needsUpdate = true;
                  }
                }

                if (m.isMToonMaterial && m.parametricRimColorFactor) {
                  m.parametricRimColorFactor.setHex(hero.id === 'gojo' ? 0x5ceeff : el.glow);
                  m.parametricRimFresnelPowerFactor = 2.4;
                  m.parametricRimLiftFactor = 0.28;
                }
              }
            }
          });

          modelHolder.add(loadedVrm.scene);
          loadingOrb.visible = false;
          vrm = loadedVrm;

          const h = vrm.humanoid;
          const names = [
            'hips', 'spine', 'chest', 'upperChest', 'neck', 'head',
            'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand',
            'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand',
            'leftUpperLeg', 'leftLowerLeg', 'leftFoot',
            'rightUpperLeg', 'rightLowerLeg', 'rightFoot'
          ];
          for (const n of names) {
            const node = h.getNormalizedBoneNode(n);
            if (node) bones[n] = node;
          }
          if (bones.hips) hipsBaseY = bones.hips.position.y;

          rawHandR = h.getRawBoneNode('rightHand');
          rawHandL = h.getRawBoneNode('leftHand');
          currentlyDrawn = null;
          attachWeapons(true);
          vrm.update(0.016);
        },
        (err) => console.error(`Failed parsing VRM ${modelUrl}:`, err)
      );
    })
    .catch((err) => console.error(`Failed loading VRM ${modelUrl}:`, err));

  // 18-Joint Smooth Pose State (VRM0 normalized: -Z FRONT, +Z BACK, -X LEFT, +X RIGHT)
  const pose = {
    hipsX: 0, hipsY: 0, hipsRotX: 0, hipsRotY: 0, hipsRotZ: 0,
    spineX: -0.04, spineY: 0, spineZ: 0,
    chestX: -0.02, chestY: 0,
    neckX: 0, headX: 0, headY: 0, headZ: 0,
    lShZ: -0.06, rShZ: 0.06,
    lArmX: 0, lArmY: -0.18, lArmZ: 1.05, lElbowY: -0.55, lHandZ: 0,
    rArmX: 0, rArmY: 0.18, rArmZ: -0.95, rElbowY: 0.45, rHandZ: 0,
    wRX: -Math.PI * 0.46, wRY: 0, wRZ: -Math.PI * 0.5,
    lLegX: 0, lLegY: 0, lLegZ: -0.12, lKneeX: -0.14, lFootX: 0,
    rLegX: 0, rLegY: 0, rLegZ: 0.12, rKneeX: -0.12, rFootX: 0
  };
  function lerp(a, b, t) { return a + (b - a) * Math.min(1, t); }

  function update(time, dt, state) {
    if (!vrm) {
      loadingOrb.rotation.y = time * 3.0; loadingOrb.rotation.x = time * 1.8;
      return;
    }

    const anim = state.anim || 'idle';
    const p = state.animDuration > 0 ? Math.min(1, state.animTime / state.animDuration) : 0;
    const isCombatSwing = anim.startsWith('strike') || anim.startsWith('skill') || anim === 'burst';
    // Fast snappy bone response during combat strikes so wind-up -> strike -> follow-through NEVER look sluggish!
    const blend = Math.min(1, dt * (isCombatSwing ? 34 : 18));
    const wType = hero.weaponType;
    const weaponDrawn = state.weaponDrawn !== undefined ? Boolean(state.weaponDrawn) : true;

    attachWeapons(weaponDrawn);
    if (!currentlyDrawn) {
      const bob = Math.sin(time * 2.4) * 0.032;
      backSheathR.position.y = (wType === 'spear' || wType === 'scythe' ? 1.05 : 1.32) + bob;
      backSheathL.position.y = 1.28 - bob * 0.7;
    }

    // Aurelia's 6 Slender Glowing Spirit Swords hovering gracefully in a semicircle fan behind shoulders!
    if (wType === 'spiritswords' && spiritBlades.length === 6) {
      const firing = anim.startsWith('strike') || anim.startsWith('skill') || anim === 'burst';
      for (let i = 0; i < 6; i++) {
        const sw = spiritBlades[i];
        const fanIdx = i - 2.5;
        const spreadA = fanIdx * (firing ? 0.22 : 0.34);
        const rad = firing ? 0.96 : 0.78;
        const tx = Math.sin(spreadA) * rad;
        const ty = Math.cos(spreadA) * rad * 0.45 - 0.14 + Math.sin(time * 3.4 + i * 1.1) * 0.05;
        const tz = firing ? 0.58 : -0.02;
        sw.position.x = lerp(sw.position.x, tx, Math.min(1, dt * 14));
        sw.position.y = lerp(sw.position.y, ty, Math.min(1, dt * 14));
        sw.position.z = lerp(sw.position.z, tz, Math.min(1, dt * 14));
        sw.rotation.z = lerp(sw.rotation.z, -spreadA * (firing ? 0.38 : 0.92), Math.min(1, dt * 14));
        sw.rotation.x = lerp(sw.rotation.x, firing ? Math.PI * 0.48 : 0.12, Math.min(1, dt * 14));
      }
    }

    // POWERFUL, GROUNDED ALPHA COMBAT BASE (Strong wide legs, intense gaze, coiled athletic energy!)
    let tHipsX = 0, tHipsY = isMale ? -0.055 : -0.032;
    let tHipsRotX = -0.03, tHipsRotY = 0, tHipsRotZ = 0;
    let tSpineX = -0.07, tSpineY = isMale ? 0.26 : -0.22, tSpineZ = 0;
    let tChestX = -0.03, tChestY = isMale ? 0.14 : -0.10;
    let tNeckX = 0.03, tHeadX = 0.06, tHeadY = isMale ? -0.36 : 0.28, tHeadZ = 0;
    let tLShZ = isMale ? -0.08 : -0.04, tRShZ = isMale ? 0.08 : 0.04;
    let tLArmX = 0.06, tLArmY = -0.24, tLArmZ = 1.06, tLElbowY = -0.58, tLHandZ = -0.14;
    let tRArmX = 0.06, tRArmY = -0.38, tRArmZ = -0.92, tRElbowY = 0.44, tRHandZ = -0.10;
    let tWRX = -Math.PI * 0.44, tWRY = -0.12, tWRZ = -Math.PI * 0.48;
    let tLLegX = isMale ? 0.19 : 0.12, tLLegY = isMale ? -0.18 : -0.10, tLLegZ = isMale ? -0.16 : -0.09, tLKneeX = isMale ? -0.26 : -0.16, tLFootX = 0.06;
    let tRLegX = isMale ? -0.15 : -0.09, tRLegY = isMale ? 0.18 : 0.10, tRLegZ = isMale ? 0.16 : 0.09, tRKneeX = isMale ? -0.22 : -0.13, tRFootX = 0.05;

    if (wType === 'astral_ring' && spiritBlades.length === 6) {
      const firing = anim.startsWith('strike') || anim.startsWith('skill') || anim === 'burst';
      spiritFan.rotation.z += dt * (firing ? 5.2 : 1.3);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = firing ? 0.88 : 0.72;
        spiritBlades[i].position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(time * 3 + i) * 0.08);
        spiritBlades[i].rotation.y = time * 3.5 + i;
      }
    }

    if (anim === 'idle') {
      const b = Math.sin(time * 2.4);
      tHipsY += b * 0.014;
      tChestX += -b * 0.024;

      if (!currentlyDrawn) {
        // Powerful Alpha Relaxed Stance even when weapon is toggled to Back-Sheathe!
        tSpineY = isMale ? 0.22 : -0.18; tHeadY = isMale ? -0.26 : 0.22;
        tLArmZ = 1.14; tLArmY = -0.16; tLElbowY = -0.52;
        tRArmZ = -1.14; tRArmY = 0.16; tRElbowY = 0.52;
      } else if (wType === 'greatsword' || wType === 'odachi' || wType === 'kusanagi') {
        // KAEL, KURO & RENJI (SASUKE): Fierce Grounded Swordsman Power Guard!
        tHipsY = -0.06 + b * 0.014;
        tSpineX = -0.08; tSpineY = 0.30; tChestY = 0.16; tHeadY = -0.42; tHeadX = 0.07;
        tRShZ = 0.10; tRArmX = 0.06; tRArmY = -0.44; tRArmZ = -0.90; tRElbowY = 0.38; tRHandZ = -0.12;
        tWRX = -Math.PI * 0.44; tWRY = -0.14; tWRZ = -Math.PI * 0.46;
        tLShZ = -0.08; tLArmX = -0.08; tLArmY = -0.44; tLArmZ = 0.94; tLElbowY = -0.92; tLHandZ = -0.22;
      } else if (wType === 'infinity_orbs') {
        // GOJO SATORU (JJK): Tall Effortless Jujutsu-King Stance (Left Hand Relaxed at Pocket/Hip, Right Hand Cool Poised!)
        tHipsY = -0.025 + b * 0.014; tSpineX = 0.02; tSpineY = 0.24; tChestY = 0.12; tHeadY = -0.28; tHeadX = 0.02; tHeadZ = -0.05;
        tLLegZ = -0.12; tRLegZ = 0.12; tLLegX = 0.14; tLKneeX = -0.14; tRLegX = -0.10; tRKneeX = -0.12;
        tLArmX = 0.10; tLArmZ = 1.18; tLArmY = -0.18; tLElbowY = -0.46;
        tRArmX = -0.16; tRArmZ = -0.82; tRArmY = 0.42; tRElbowY = 1.12;
      } else if (wType === 'ki_orbs') {
        // SOLARIS: Commanding Anime Martial-Arts Ki Master Stance (Face 100% Clear, Poised Palms at Chest/Hip!)
        tHipsY = -0.065 + b * 0.014; tSpineX = -0.08; tSpineY = 0.28; tChestY = 0.12; tHeadY = -0.36; tHeadX = 0.05;
        tLLegZ = -0.16; tRLegZ = 0.16; tLLegX = 0.22; tLKneeX = -0.28; tRLegX = -0.16; tRKneeX = -0.22;
        tLArmX = 0.08; tLArmZ = 0.96; tLArmY = -0.44; tLElbowY = -0.92;
        tRArmX = 0.12; tRArmZ = -0.98; tRArmY = -0.26; tRElbowY = 0.78;
      } else if (wType === 'astral_ring') {
        // CHRONOS: Floating Cosmic Time-Space Mage Stance!
        tHipsY = 0.04 + b * 0.028; tSpineX = -0.04; tSpineY = -0.22; tHeadY = 0.24;
        tRArmX = -0.24; tRArmZ = -0.80; tRArmY = 0.50; tRElbowY = 1.05;
        tLArmZ = 0.94; tLArmY = -0.36; tLElbowY = -0.76;
      } else if (wType === 'dualblades') {
        // RAIJIN: Deadly Low Assassin Dual-Blade Stance!
        tHipsY = -0.09 + b * 0.014; tSpineX = -0.14; tSpineY = 0.28; tHeadY = -0.34; tHeadX = 0.09;
        tLLegZ = -0.19; tRLegZ = 0.19; tLLegX = 0.25; tLKneeX = -0.38; tRLegX = -0.21; tRKneeX = -0.32;
        tRArmZ = -0.88; tRArmY = -0.48; tRElbowY = 0.56;
        tLArmX = -0.14; tLArmZ = 0.92; tLArmY = 0.42; tLElbowY = -0.80;
      } else if (wType === 'gauntlets') {
        // ATLAS: Explosive Martial Arts / Boxer Power Guard (Jianxin / Vi / Wriothesley!)
        tHipsY = -0.08 + b * 0.015; tSpineX = -0.12; tSpineY = 0.32; tHeadY = -0.36; tHeadX = 0.08;
        tLLegZ = -0.16; tRLegZ = 0.16; tLLegX = 0.24; tLKneeX = -0.34; tRLegX = -0.18; tRKneeX = -0.28;
        tLArmX = -0.24; tLArmZ = 0.66; tLArmY = -0.68; tLElbowY = -1.48;
        tRArmX = -0.18; tRArmZ = -0.76; tRArmY = 0.46; tRElbowY = 1.44;
      } else if (wType === 'scythe' || wType === 'spear') {
        // NYX & SYLPH: Dominant Polearm / Reaper Combat Stance!
        tHipsY = -0.06 + b * 0.013; tSpineX = -0.09; tSpineY = 0.28; tHeadY = -0.32; tHeadX = 0.06;
        tLLegZ = -0.14; tRLegZ = 0.14; tLLegX = 0.20; tLKneeX = -0.26; tRLegX = -0.15; tRKneeX = -0.22;
        tRArmZ = -0.88; tRArmY = -0.38; tRElbowY = 0.44;
        tWRX = -0.46; tWRY = 0.12; tWRZ = -1.44;
        tLArmZ = 0.86; tLArmY = -0.52; tLElbowY = -0.96;
      } else if (wType === 'spiritswords') {
        // AURELIA: Commanding Sword-Immortal Combat Stance!
        tHipsY = -0.04 + b * 0.012; tSpineX = -0.05; tSpineY = 0.24; tHeadY = -0.28; tHeadX = 0.04;
        tLLegZ = -0.11; tRLegZ = 0.11; tLLegX = 0.15; tLKneeX = -0.18; tRLegX = -0.12; tRKneeX = -0.14;
        tRArmX = -0.22; tRArmZ = -0.76; tRArmY = 0.56; tRElbowY = 1.18;
        tLArmZ = 0.96; tLArmY = -0.34; tLElbowY = -0.78;
      } else {
        // SELENE: Sharp Ready Cryo Bow Guard!
        tHipsY = -0.05 + b * 0.012; tSpineX = -0.06; tSpineY = -0.28; tHeadY = 0.30;
        tLLegZ = -0.12; tRLegZ = 0.12; tLLegX = 0.18; tLKneeX = -0.22; tRLegX = -0.14; tRKneeX = -0.18;
        tLArmZ = 0.82; tLArmY = -0.52; tLElbowY = -0.40;
        tRArmZ = -1.04; tRArmY = 0.26; tRElbowY = 0.88;
      }
    } else if (anim === 'run') {
      // ========== STUDIO KEYFRAME / BIOMECHANICAL RUN WITH TURN-BANKING ==========
      const tmp = {
        hipsX: tHipsX, hipsY: tHipsY, hipsRotX: tHipsRotX, hipsRotY: tHipsRotY, hipsRotZ: tHipsRotZ,
        spineX: tSpineX, spineY: tSpineY, spineZ: tSpineZ, chestX: tChestX, chestY: tChestY,
        neckX: tNeckX, headX: tHeadX, headY: tHeadY, headZ: tHeadZ, lShZ: tLShZ, rShZ: tRShZ,
        lArmX: tLArmX, lArmY: tLArmY, lArmZ: tLArmZ, lElbowY: tLElbowY, lHandZ: tLHandZ,
        rArmX: tRArmX, rArmY: tRArmY, rArmZ: tRArmZ, rElbowY: tRElbowY, rHandZ: tRHandZ,
        wRX: tWRX, wRY: tWRY, wRZ: tWRZ,
        lLegX: tLLegX, lLegY: tLLegY, lLegZ: tLLegZ, lKneeX: tLKneeX, lFootX: tLFootX,
        rLegX: tRLegX, rLegY: tRLegY, rLegZ: tRLegZ, rKneeX: tRKneeX, rFootX: tRFootX
      };
      evaluateRunCycle(time, state.speedRatio, state.turnLean, isMale, wType, currentlyDrawn, tmp);
      tHipsX = tmp.hipsX; tHipsY = tmp.hipsY; tHipsRotX = tmp.hipsRotX; tHipsRotY = tmp.hipsRotY; tHipsRotZ = tmp.hipsRotZ;
      tSpineX = tmp.spineX; tSpineY = tmp.spineY; tSpineZ = tmp.spineZ; tChestX = tmp.chestX; tChestY = tmp.chestY;
      tNeckX = tmp.neckX; tHeadX = tmp.headX; tHeadY = tmp.headY; tHeadZ = tmp.headZ; tLShZ = tmp.lShZ; tRShZ = tmp.rShZ;
      tLArmX = tmp.lArmX; tLArmY = tmp.lArmY; tLArmZ = tmp.lArmZ; tLElbowY = tmp.lElbowY; tLHandZ = tmp.lHandZ;
      tRArmX = tmp.rArmX; tRArmY = tmp.rArmY; tRArmZ = tmp.rArmZ; tRElbowY = tmp.rElbowY; tRHandZ = tmp.rHandZ;
      tWRX = tmp.wRX; tWRY = tmp.wRY; tWRZ = tmp.wRZ;
      tLLegX = tmp.lLegX; tLLegY = tmp.lLegY; tLLegZ = tmp.lLegZ; tLKneeX = tmp.lKneeX; tLFootX = tmp.lFootX;
      tRLegX = tmp.rLegX; tRLegY = tmp.rLegY; tRLegZ = tmp.rLegZ; tRKneeX = tmp.rKneeX; tRFootX = tmp.rFootX;
    } else if (anim === 'charging') {
      // COILED POWER-GATHER STANCE FOR CHARGED ATTACK (TRỌNG KÍCH!)
      const pulse = Math.sin(time * 24) * 0.03;
      tHipsY = -0.17 + pulse; tHipsRotY = -0.45; tHipsRotX = -0.12;
      tSpineX = -0.22; tSpineY = -0.82; tHeadY = 0.42; tHeadX = 0.08;
      tLLegX = 0.62; tLKneeX = -0.86; tLLegZ = -0.18;
      tRLegX = -0.54; tRKneeX = -0.42; tRLegZ = 0.18;
      tRArmZ = -0.18 + pulse; tRArmY = -1.25; tRElbowY = 0.56;
      tLArmZ = 0.72; tLArmY = -0.68; tLElbowY = -1.05;
    } else if (anim === 'jump_up') {
      tHipsY = 0.04; tSpineX = -0.10; tChestX = -0.06; tHeadY = 0;
      tLLegX = 0.74; tLKneeX = -1.14; tLFootX = -0.42;
      tRLegX = -0.24; tRKneeX = -0.54; tRFootX = -0.32;
      tLArmZ = 0.50; tLArmY = -0.36; tLElbowY = -0.54;
      tRArmZ = -0.50; tRArmY = 0.36; tRElbowY = 0.54;
    } else if (anim === 'fall') {
      tSpineX = -0.15; tHeadY = 0;
      tLLegX = 0.34; tLKneeX = -0.70; tLFootX = -0.28;
      tRLegX = -0.16; tRKneeX = -0.44; tRFootX = -0.22;
      tLArmZ = 0.28; tLArmY = -0.18; tLElbowY = -0.42;
      tRArmZ = -0.28; tRArmY = 0.18; tRElbowY = 0.42;
    } else if (anim === 'plunge') {
      tHipsRotY = time * 16.0; tSpineX = -0.42; tHeadY = 0;
      tLLegX = 0.50; tLKneeX = -1.04; tRLegX = 0.38; tRKneeX = -0.86;
      tRArmZ = 0.70; tRArmY = 0.58; tRElbowY = 0.30;
      tLArmZ = 0.52; tLArmY = -0.40; tLElbowY = -0.54;
    } else if (anim === 'dodge') {
      tHipsY = -0.20; tSpineX = -0.46; tChestX = -0.14; tHeadY = 0;
      tLLegZ = -0.15; tRLegZ = 0.15;
      tLLegX = 0.74; tLKneeX = -1.04; tRLegX = -0.58; tRKneeX = -0.52;
      tLArmZ = 0.86; tLArmY = 0.56; tLElbowY = -0.44;
      tRArmZ = -0.86; tRArmY = -0.56; tRElbowY = 0.44;
    } else if (anim.startsWith('strike') || anim.startsWith('skill') || anim === 'charged_release' || anim === 'plunge_land' || anim === 'teleport_cast') {
      // ================= STUDIO 3-PHASE KEYFRAME COMBAT CLIPS (STRIKES + SKILLS + PLUNGE LAND + TELEPORT CAST!) =================
      const tmp = {
        hipsX: 0, hipsY: tHipsY, hipsRotX: 0, hipsRotY: 0, hipsRotZ: 0,
        spineX: tSpineX, spineY: 0, spineZ: 0, chestX: tChestX, chestY: 0,
        neckX: tNeckX, headX: tHeadX, headY: 0, headZ: 0, lShZ: tLShZ, rShZ: tRShZ,
        lArmX: tLArmX, lArmY: tLArmY, lArmZ: tLArmZ, lElbowY: tLElbowY, lHandZ: tLHandZ,
        rArmX: tRArmX, rArmY: tRArmY, rArmZ: tRArmZ, rElbowY: tRElbowY, rHandZ: tRHandZ,
        wRX: tWRX, wRY: tWRY, wRZ: tWRZ,
        lLegX: tLLegX, lLegY: 0, lLegZ: -0.16, lKneeX: tLKneeX, lFootX: 0,
        rLegX: tRLegX, rLegY: 0, rLegZ: 0.16, rKneeX: tRKneeX, rFootX: 0
      };
      evaluateCombatClip(anim, wType, p, tmp);
      tHipsX = tmp.hipsX; tHipsY = tmp.hipsY; tHipsRotX = tmp.hipsRotX; tHipsRotY = tmp.hipsRotY; tHipsRotZ = tmp.hipsRotZ;
      tSpineX = tmp.spineX; tSpineY = tmp.spineY; tSpineZ = tmp.spineZ; tChestX = tmp.chestX; tChestY = tmp.chestY;
      tHeadY = 0; tHeadZ = 0;
      tLArmX = tmp.lArmX; tLArmY = tmp.lArmY; tLArmZ = tmp.lArmZ; tLElbowY = tmp.lElbowY; tLHandZ = tmp.lHandZ;
      tRArmX = tmp.rArmX; tRArmY = tmp.rArmY; tRArmZ = tmp.rArmZ; tRElbowY = tmp.rElbowY; tRHandZ = tmp.rHandZ;
      tLLegX = tmp.lLegX; tLLegZ = tmp.lLegZ; tLKneeX = tmp.lKneeX; tLFootX = tmp.lFootX;
      tRLegX = tmp.rLegX; tRLegZ = tmp.rLegZ; tRKneeX = tmp.rKneeX; tRFootX = tmp.rFootX;
    } else if (anim === 'burst') {
      // DISTINCT SIGNATURE ULTIMATE POSE PER HERO!
      const bTmp = {
        hipsY: tHipsY, spineX: tSpineX, spineY: tSpineY, headX: tHeadX,
        rArmZ: tRArmZ, rArmY: tRArmY, rElbowY: tRElbowY,
        lArmZ: tLArmZ, lArmY: tLArmY, lElbowY: tLElbowY,
        lLegX: tLLegX, lKneeX: tLKneeX, rLegX: tRLegX, rKneeX: tRKneeX
      };
      evaluateBurstPose(hero.id, p, bTmp);
      tHipsY = bTmp.hipsY; tSpineX = bTmp.spineX; tSpineY = bTmp.spineY; tHeadX = bTmp.headX; tHeadY = 0;
      tRArmZ = bTmp.rArmZ; tRArmY = bTmp.rArmY; tRElbowY = bTmp.rElbowY;
      tLArmZ = bTmp.lArmZ; tLArmY = bTmp.lArmY; tLElbowY = bTmp.lElbowY;
      tLLegX = bTmp.lLegX; tLKneeX = bTmp.lKneeX; tRLegX = bTmp.rLegX; tRKneeX = bTmp.rKneeX;
    } else if (anim === 'hurt' || anim === 'stun') {
      const shake = Math.sin(time * 28) * 0.08;
      tSpineX = 0.24; tHeadX = 0.22; tHeadY = shake;
      tLArmZ = 0.56; tRArmZ = -0.56; tHipsY = -0.08;
    } else if (anim === 'ko') {
      const fall = Math.min(1, p * 1.6);
      tHipsY = -fall * 0.75; tHipsRotX = fall * 1.48; tLArmZ = 0.35; tRArmZ = -0.35;
    }

    pose.hipsX = lerp(pose.hipsX, tHipsX, blend); pose.hipsY = lerp(pose.hipsY, tHipsY, blend);
    pose.hipsRotX = lerp(pose.hipsRotX, tHipsRotX, blend);
    pose.hipsRotY = (anim === 'strike3' || anim === 'plunge' || anim === 'charged_release') ? tHipsRotY : lerp(pose.hipsRotY, tHipsRotY, blend);
    pose.hipsRotZ = lerp(pose.hipsRotZ, tHipsRotZ, blend);
    pose.spineX = lerp(pose.spineX, tSpineX, blend); pose.spineY = lerp(pose.spineY, tSpineY, blend); pose.spineZ = lerp(pose.spineZ, tSpineZ, blend);
    pose.chestX = lerp(pose.chestX, tChestX, blend); pose.chestY = lerp(pose.chestY, tChestY, blend);
    pose.neckX = lerp(pose.neckX, tNeckX, blend); pose.headX = lerp(pose.headX, tHeadX, blend);
    pose.headY = lerp(pose.headY, tHeadY, blend); pose.headZ = lerp(pose.headZ, tHeadZ, blend);
    pose.lShZ = lerp(pose.lShZ, tLShZ, blend); pose.rShZ = lerp(pose.rShZ, tRShZ, blend);
    pose.lArmX = lerp(pose.lArmX, tLArmX, blend); pose.lArmY = lerp(pose.lArmY, tLArmY, blend); pose.lArmZ = lerp(pose.lArmZ, tLArmZ, blend);
    pose.lElbowY = lerp(pose.lElbowY, tLElbowY, blend); pose.lHandZ = lerp(pose.lHandZ, tLHandZ, blend);
    pose.rArmX = lerp(pose.rArmX, tRArmX, blend); pose.rArmY = lerp(pose.rArmY, tRArmY, blend); pose.rArmZ = lerp(pose.rArmZ, tRArmZ, blend);
    pose.rElbowY = lerp(pose.rElbowY, tRElbowY, blend); pose.rHandZ = lerp(pose.rHandZ, tRHandZ, blend);
    pose.wRX = lerp(pose.wRX, tWRX, blend); pose.wRY = lerp(pose.wRY, tWRY, blend); pose.wRZ = lerp(pose.wRZ, tWRZ, blend);
    pose.lLegX = lerp(pose.lLegX, tLLegX, blend); pose.lLegY = lerp(pose.lLegY, tLLegY, blend); pose.lLegZ = lerp(pose.lLegZ, tLLegZ, blend);
    pose.lKneeX = lerp(pose.lKneeX, tLKneeX, blend); pose.lFootX = lerp(pose.lFootX, tLFootX, blend);
    pose.rLegX = lerp(pose.rLegX, tRLegX, blend); pose.rLegY = lerp(pose.rLegY, tRLegY, blend); pose.rLegZ = lerp(pose.rLegZ, tRLegZ, blend);
    pose.rKneeX = lerp(pose.rKneeX, tRKneeX, blend); pose.rFootX = lerp(pose.rFootX, tRFootX, blend);

    if (bones.hips) { bones.hips.position.set(pose.hipsX, hipsBaseY + pose.hipsY, 0); bones.hips.rotation.set(pose.hipsRotX, pose.hipsRotY, pose.hipsRotZ); }
    if (bones.spine) bones.spine.rotation.set(pose.spineX * 0.65, pose.spineY * 0.60, pose.spineZ);
    if (bones.chest) bones.chest.rotation.set(pose.chestX + pose.spineX * 0.35, pose.chestY + pose.spineY * 0.40, 0);
    if (bones.upperChest) bones.upperChest.rotation.set(pose.chestX * 0.45, pose.chestY * 0.35, 0);
    if (bones.neck) bones.neck.rotation.set(pose.neckX, pose.headY * 0.35, pose.headZ * 0.35);
    if (bones.head) bones.head.rotation.set(pose.headX, pose.headY * 0.65, pose.headZ * 0.65);

    if (bones.leftShoulder) bones.leftShoulder.rotation.set(0, 0, pose.lShZ);
    if (bones.rightShoulder) bones.rightShoulder.rotation.set(0, 0, pose.rShZ);
    if (bones.leftUpperArm) bones.leftUpperArm.rotation.set(pose.lArmX, pose.lArmY, pose.lArmZ);
    if (bones.leftLowerArm) bones.leftLowerArm.rotation.set(0, pose.lElbowY, 0);
    if (bones.leftHand) bones.leftHand.rotation.set(0, 0, pose.lHandZ);
    if (bones.rightUpperArm) bones.rightUpperArm.rotation.set(pose.rArmX, pose.rArmY, pose.rArmZ);
    if (bones.rightLowerArm) bones.rightLowerArm.rotation.set(0, pose.rElbowY, 0);
    if (bones.rightHand) bones.rightHand.rotation.set(0, 0, pose.rHandZ);
    if (currentlyDrawn) weaponSocketR.rotation.set(pose.wRX, pose.wRY, pose.wRZ);

    if (bones.leftUpperLeg) bones.leftUpperLeg.rotation.set(pose.lLegX, pose.lLegY, pose.lLegZ);
    if (bones.leftLowerLeg) bones.leftLowerLeg.rotation.set(pose.lKneeX, 0, 0);
    if (bones.leftFoot) bones.leftFoot.rotation.set(pose.lFootX, 0, -pose.lLegZ * 0.65);
    if (bones.rightUpperLeg) bones.rightUpperLeg.rotation.set(pose.rLegX, pose.rLegY, pose.rLegZ);
    if (bones.rightLowerLeg) bones.rightLowerLeg.rotation.set(pose.rKneeX, 0, 0);
    if (bones.rightFoot) bones.rightFoot.rotation.set(pose.rFootX, 0, -pose.rLegZ * 0.65);

    if (vrm.expressionManager) {
      blinkTimer -= dt;
      let blinkVal = 0;
      if (blinkTimer <= 0) { if (blinkTimer > -0.14) blinkVal = 1.0; else blinkTimer = 2.4 + Math.random() * 2.8; }
      const isFierce = anim === 'burst' || anim.startsWith('skill') || anim === 'strike4';
      vrm.expressionManager.setValue('blink', isFierce ? 0 : blinkVal);
      vrm.expressionManager.setValue('angry', isFierce ? 0.85 : 0.0);
    }

    if (vrm.humanoid) vrm.humanoid.update();
    if (vrm.expressionManager) vrm.expressionManager.update();
    springFrameToggle = (springFrameToggle + 1) & 1;
    if (springFrameToggle === 0 && vrm.springBoneManager) {
      vrm.springBoneManager.update(Math.min(0.05, dt * 2));
    }

    if (rightWeapon.userData.spinPart) rightWeapon.userData.spinPart.rotation.z = time * 3.4;

    // Live 3D Weapon-Tip Energy Ribbon Trail ONLY during active strike sweep window (p = 0.20..0.72) for razor-clean sync!
    if (ribbonTrail) {
      const inSweep = (anim.startsWith('strike') || anim.startsWith('skill') || anim === 'charged_release')
        ? (p >= 0.18 && p <= 0.74)
        : (anim === 'plunge' || anim === 'burst');
      if (inSweep && currentlyDrawn) {
        tipAnchor.getWorldPosition(_tipWorld);
        baseAnchor.getWorldPosition(_baseWorld);
      }
      ribbonTrail.sample(_tipWorld, _baseWorld, inSweep && currentlyDrawn);
    }

    backHalo.rotation.z = time * 1.5;
    backHalo.position.y = 1.38 + Math.sin(time * 2.4) * 0.035;
    const awake = Boolean(state.awake);
    backHalo.scale.setScalar(awake ? 1.55 + Math.sin(time * 7) * 0.09 : 0.96);
    footRingMat.opacity = awake ? (0.72 + Math.sin(time * 6) * 0.22) : 0.44;
    footRing.scale.setScalar(awake ? 1.34 + Math.sin(time * 5) * 0.05 : 1.0);

    // Animate Renji's 7.8m Colossal 3D Perfect Susanoo Avatar during his 10s Ultimate!
    if (perfectSusanoo) {
      const targetScale = awake ? 1.0 : 0.001;
      perfectSusanoo.scale = lerp(perfectSusanoo.scale, targetScale, Math.min(1, dt * 8));
      const showSus = perfectSusanoo.scale > 0.03;
      perfectSusanoo.grp.visible = showSus;
      if (showSus) {
        perfectSusanoo.grp.scale.setScalar(perfectSusanoo.scale);
        perfectSusanoo.grp.position.y = Math.sin(time * 3.0) * 0.14;
        const flap = Math.sin(time * 4.2) * 0.22;
        perfectSusanoo.wingL.rotation.y = 0.32 + flap;
        perfectSusanoo.wingR.rotation.y = -0.32 - flap;
        // Synchronize Susanoo's colossal Greatblade arm swing with Renji's attacks & skills!
        const swinging = anim.startsWith('strike') || anim.startsWith('skill') || anim === 'burst' || anim === 'charged_release';
        if (swinging) {
          const swingArc = Math.sin(Math.min(1, p) * Math.PI);
          perfectSusanoo.armR.rotation.x = lerp(perfectSusanoo.armR.rotation.x, -1.25 + swingArc * 2.15, Math.min(1, dt * 18));
          perfectSusanoo.armR.rotation.y = lerp(perfectSusanoo.armR.rotation.y, 0.75 - swingArc * 1.65, Math.min(1, dt * 18));
          perfectSusanoo.armL.rotation.x = lerp(perfectSusanoo.armL.rotation.x, -0.85 * swingArc, Math.min(1, dt * 16));
        } else {
          perfectSusanoo.armR.rotation.x = lerp(perfectSusanoo.armR.rotation.x, Math.sin(time * 2.4) * 0.08, Math.min(1, dt * 8));
          perfectSusanoo.armR.rotation.y = lerp(perfectSusanoo.armR.rotation.y, 0, Math.min(1, dt * 8));
          perfectSusanoo.armL.rotation.x = lerp(perfectSusanoo.armL.rotation.x, -Math.sin(time * 2.4) * 0.08, Math.min(1, dt * 8));
        }
      }
    }

    // 3D Energy Shield / Limitless Infinity Barrier Dome on Fighter!
    const shRatio = state.shieldRatio || 0;
    const isInf = Boolean(state.infinityActive);
    const hasShield = (shRatio > 0.005 || isInf) && !(state.blinkVanish > 0);
    shieldDome.visible = hasShield;
    if (hasShield) {
      const pulse = (isInf ? 1.12 : 1.0) + Math.sin(time * (isInf ? 9.5 : 6.5)) * 0.038;
      shieldDome.scale.setScalar(pulse);
      shieldShell.rotation.y = time * (isInf ? 1.6 : 0.7);
      shieldWire.rotation.y = -time * (isInf ? 2.1 : 0.9);
      shieldBand.rotation.z = time * (isInf ? 4.8 : 2.4);
      shieldMat.opacity = isInf ? 0.30 : (0.16 + Math.min(0.22, shRatio * 0.45));
      shieldWireMat.opacity = isInf ? 0.68 : (0.32 + Math.min(0.35, shRatio * 0.65));
    }

    // Hero Elemental Power Aura (Rising Energy Streaks during Burst, Awakened State, or Charging!)
    const showAura = (awake || anim === 'burst' || anim === 'charging') && !(state.blinkVanish > 0);
    auraGroup.visible = showAura;
    if (showAura) {
      const intensity = anim === 'burst' ? 1.35 : 1.0;
      auraBaseRing.rotation.z = time * 2.8;
      auraBaseRing.scale.setScalar(intensity + Math.sin(time * 8) * 0.08);
      for (const st of auraStrips) {
        st.a += dt * 2.6;
        const r = 0.68 + Math.sin(time * 5 + st.phase) * 0.16;
        const rise = ((time * 1.9 + st.phase) % 1.0);
        st.m.position.set(Math.cos(st.a) * r, 0.35 + rise * 1.65, Math.sin(st.a) * r);
        st.m.scale.set(0.8 + (1 - rise) * 0.5, 0.6 + rise * 1.1 * intensity, 0.8 + (1 - rise) * 0.5);
      }
      auraMat.opacity = (anim === 'burst' ? 0.72 : 0.48);
      auraInnerMat.opacity = (anim === 'burst' ? 0.56 : 0.34);
    }

    modelHolder.visible = !(state.blinkVanish > 0);
    backHalo.visible = !(state.blinkVanish > 0);
    if (wType === 'spiritswords' || wType === 'astral_ring') spiritFan.visible = !(state.blinkVanish > 0);
    icePrison.visible = Boolean(state.frozen);
    if (icePrison.visible) icePrison.rotation.y = time * 1.8;

    const parryOpen = Boolean(state.parryWindow);
    parryHalo.visible = parryOpen;
    if (parryOpen) {
      parryOuter.scale.setScalar(1.3 - (time * 4 % 0.6));
      parryInner.rotation.z = time * 8;
      if (state.cameraPos) parryHalo.lookAt(state.cameraPos);
    }

    const stacks = state.forteStacks || 0;
    for (let i = 0; i < 3; i++) {
      stackOrbs[i].visible = i < stacks;
      if (i < stacks) {
        const a = time * 2.8 + (i / 3) * Math.PI * 2;
        stackOrbs[i].position.set(Math.cos(a) * 0.78, Math.sin(time * 3 + i) * 0.14, Math.sin(a) * 0.78);
        stackOrbs[i].rotation.y = time * 3;
      }
    }
    const marks = state.frostMarks || 0;
    for (let i = 0; i < 3; i++) {
      markOrbs[i].visible = i < marks;
      if (i < marks) {
        const a = -time * 3.4 + (i / 3) * Math.PI * 2;
        markOrbs[i].position.set(Math.cos(a) * 0.90, 0.24 + Math.cos(time * 4 + i) * 0.14, Math.sin(a) * 0.90);
        markOrbs[i].rotation.x = time * 4;
      }
    }

    const airH = Math.max(0, state.airHeight || 0);
    shadowDisc.position.y = -airH + 0.03;
    shadowDisc.scale.setScalar(Math.max(0.32, 1.0 - airH * 0.08));
    footRing.position.y = -airH + 0.04;
  }

  return {
    root,
    hero,
    update,
    isLoaded() { return Boolean(vrm); },
    // Extension hook ready for future @pixiv/three-vrm-animation (.vrma) Motion-Capture clips!
    attachVrmaMixer(mixer) { root.userData.vrmaMixer = mixer; },
    dispose() {
      disposed = true;
      if (ribbonTrail) ribbonTrail.dispose();
      if (vrm) VRMUtils.deepDispose(vrm.scene);
    }
  };
}
