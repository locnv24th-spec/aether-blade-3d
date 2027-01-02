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
  gojo: 'models/raijin.vrm?v=16',
  toji: 'models/raijin.vrm?v=17',
  sukuna: 'models/raijin.vrm?v=18',
  megumi: 'models/raijin.vrm?v=19'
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

const GLB_PROMISE_CACHE = new Map();
function loadCachedGlb(url) {
  if (!GLB_PROMISE_CACHE.has(url)) {
    const loader = new GLTFLoader();
    GLB_PROMISE_CACHE.set(url, new Promise((resolve, reject) => {
      loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
    }));
  }
  return GLB_PROMISE_CACHE.get(url).then((scene) => scene.clone(true));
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

// ---------- STEP 2: GENSHIN IMPACT CUSTOM CEL-SHADING (STEPPED LIGHTING + PURPLE/BLUE SHADOWS + FRESNEL RIM) & DISTANCE-SCALED INVERTED HULL ANIME OUTLINE ----------
function createGenshinCelMaterial(colorHex, shadowTintHex = 0x5c5b8c, rimHex = 0xb8dcff, rimStrength = 0.48, toonGradient = null) {
  const mat = new THREE.MeshToonMaterial({ color: colorHex, gradientMap: toonGradient || undefined });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: new THREE.Color(shadowTintHex) };
    shader.uniforms.uRimColor = { value: new THREE.Color(rimHex) };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
      uniform vec3 uShadowTint;
      uniform vec3 uRimColor;
      uniform float uRimStrength;`
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      // Genshin Impact: Crisp Fresnel Rim Lighting + Subtle Cool Purple/Blue Shadow Floor (Never Muddy Black!)
      vec3 gN = normalize(vNormal);
      vec3 gV = normalize(vViewPosition);
      float fresnel = pow(1.0 - max(dot(gN, gV), 0.0), 3.4);
      float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      // Gently tint deep shadow bands with cool anime blue-violet
      float darkMask = 1.0 - smoothstep(0.18, 0.52, luma);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.72 + uShadowTint * 0.28, darkMask * 0.42);
      // Crisp backlit anime rim highlight along silhouette edge
      gl_FragColor.rgb += uRimColor * fresnel * uRimStrength * (0.45 + 0.55 * smoothstep(0.15, 0.85, luma));
      #include <dithering_fragment>
      `
    );
  };
  return mat;
}

const OUTLINE_MAT_CACHE = new Map();
function getDistanceScaledOutlineMaterial(colorHex = 0x1e161d, thickness = 0.011) {
  const key = `${colorHex}_${thickness}`;
  if (OUTLINE_MAT_CACHE.has(key)) return OUTLINE_MAT_CACHE.get(key);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uThickness: { value: thickness }
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.5, -mvPos.z);
        // Auto-scale outline thickness by camera distance so lines stay razor-crisp close up & never blob from afar!
        float scaleW = uThickness * clamp(dist * 0.048, 0.55, 1.45);
        vec3 extruded = position + normalize(normal) * scaleW;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() { gl_FragColor = vec4(uColor, 1.0); }
    `
  });
  OUTLINE_MAT_CACHE.set(key, mat);
  return mat;
}

function attachAnimeOutline(mesh, colorHex = 0x1e161d, thickness = 0.012) {
  const outline = new THREE.Mesh(mesh.geometry, getDistanceScaledOutlineMaterial(colorHex, thickness));
  outline.name = 'AnimeOutline';
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return mesh;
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
// ---------- Luminance-Preserving VRoid Anime Texture Recolorer (Keeps 100% of Real Hair Strands, Cloth Folds & Eye Details!) ----------
function recolorVrmTexture(srcTex, mode) {
  if (!srcTex || !srcTex.image) return null;
  const img = srcTex.image;
  const w = img.width || img.naturalWidth || 512;
  const h = img.height || img.naturalHeight || 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const id = ctx.getImageData(0, 0, w, h);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    if (mode === 'silver_hair') {
      // Bright airy Shinjuku Gojo pure silver-white hair with soft cool lavender-blue depth!
      const t = Math.pow(lum, 0.56);
      d[i]     = Math.min(255, Math.round(182 + t * 72));
      d[i + 1] = Math.min(255, Math.round(188 + t * 66));
      d[i + 2] = Math.min(255, Math.round(212 + t * 43));
    } else if (mode === 'warm_skin') {
      // Healthy warm anime peach skin matching @neverwho_art Shinjuku Gojo (#f6cfb8) — eliminates pale ghost-blue tint!
      const t = Math.pow(lum, 0.85);
      d[i]     = Math.min(255, Math.round(198 + t * 52));
      d[i + 1] = Math.min(255, Math.round(154 + t * 57));
      d[i + 2] = Math.min(255, Math.round(132 + t * 54));
    } else if (mode === 'jet_black_hair') {
      const t = Math.pow(lum, 0.72);
      d[i]     = Math.round(14 + t * 34);
      d[i + 1] = Math.round(16 + t * 38);
      d[i + 2] = Math.round(24 + t * 48);
    } else if (mode === 'toji_eyes') {
      if (lum > 0.84) { d[i] = 232; d[i + 1] = 248; d[i + 2] = 245; }
      else {
        const t = Math.pow(lum, 0.8);
        d[i]     = Math.round(14 + t * 32);
        d[i + 1] = Math.round(32 + t * 56);
        d[i + 2] = Math.round(30 + t * 48);
      }
    } else if (mode === 'toji_face_skin') {
      const t = Math.pow(lum, 0.85);
      d[i]     = Math.min(255, Math.round(196 + t * 52));
      d[i + 1] = Math.min(255, Math.round(150 + t * 55));
      d[i + 2] = Math.min(255, Math.round(128 + t * 52));
    } else if (mode === 'pink_sukuna_hair') {
      // Vibrant Shibuya Yujikuna salmon-pink hair (#ff9ab0) with soft rose shadow depth!
      const t = Math.pow(lum, 0.58);
      d[i]     = Math.min(255, Math.round(168 + t * 87));
      d[i + 1] = Math.min(255, Math.round(88 + t * 84));
      d[i + 2] = Math.min(255, Math.round(104 + t * 82));
    } else if (mode === 'sukuna_eyes') {
      if (lum > 0.84) { d[i] = 255; d[i + 1] = 240; d[i + 2] = 242; }
      else {
        const t = Math.pow(lum, 0.72);
        d[i]     = Math.min(255, Math.round(135 + t * 118));
        d[i + 1] = Math.round(12 + t * 44);
        d[i + 2] = Math.round(18 + t * 38);
      }
    } else if (mode === 'six_eyes') {
      // Piercing glowing Gojo Six-Eyes sky-blue iris preserving real pupil & anime sparkle highlights!
      if (lum < 0.18) {
        d[i] = Math.round(lum * 80); d[i + 1] = Math.round(45 + lum * 280); d[i + 2] = Math.round(120 + lum * 420);
      } else if (lum > 0.84) {
        d[i] = 240; d[i + 1] = 252; d[i + 2] = 255;
      } else {
        const t = (lum - 0.18) / 0.66;
        d[i]     = Math.round(25 + t * 140);
        d[i + 1] = Math.round(175 + t * 78);
        d[i + 2] = Math.round(240 + t * 15);
      }
    }
  }
  ctx.putImageData(id, 0, 0);
  const out = new THREE.CanvasTexture(c);
  out.flipY = srcTex.flipY;
  out.colorSpace = THREE.SRGBColorSpace;
  out.wrapS = srcTex.wrapS;
  out.wrapT = srcTex.wrapT;
  out.needsUpdate = true;
  return out;
}

// ---------- SHINJUKU GOJO ADULT M00 3D SCULPTOR & ANATOMICAL TEXTURE BAKER ----------
// Uses true adult male M00 VRM base (114 individual hair locks + 10 SpringBone physics chains + full bare male body):
// - Hides loose hoodie Tops mesh; bakes sleek matte-black short-sleeve compression shirt directly onto anatomical Body_00_SKIN
//   (soft natural MAPPA-anime chest/ab shading, NO harsh grid lines, real 3D bare muscular biceps/forearms/collarbones/ankles!)
// - Chiseled sharp adult JJK male jawline + narrow Six Eyes + silver-white lashes/brows + 1:8 tall 1.96m proportions
// - 114-lock fluffy bangs-down silver-white JJK hair (real Pixiv strands + full-rate SpringBone physics!)
// - Physically-correct vertical gravity-draped ash-grey Hakama pants (ZERO stiff sideways sail!) + navy obi sash & live-swaying bow
function sampleVrmSkinRGB() {
  // Warm healthy anime peach skin matching @neverwho_art & JJK anime (#f6cfb8)
  return [246, 207, 184];
}

// Rasterize one or more primitive groups onto a single 512x512 3D-space UV canvas texture with 2px seam dilation
function bakeShinjukuGojoMultiPrimTexture(primList, srcTex, role, skinRGB, variant = 'gojo') {
  if (!primList || primList.length === 0) return null;
  const W = 512, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  const isSukuna = variant === 'sukuna';
  const isMegumi = variant === 'megumi';
  const [sr, sg, sb] = skinRGB;
  if (role === 'face_sukuna' && srcTex && srcTex.image) {
    ctx.drawImage(srcTex.image, 0, 0, W, H);
    // Warm up Sukuna's face skin tone slightly before overlaying crisp black JJK tattoos
    const fd = ctx.getImageData(0, 0, W, H);
    for (let i = 0; i < fd.data.length; i += 4) {
      if (fd.data[i + 3] < 8) continue;
      const lum = (0.299 * fd.data[i] + 0.587 * fd.data[i + 1] + 0.114 * fd.data[i + 2]) / 255;
      if (lum > 0.42) {
        const t = Math.pow(lum, 0.86);
        fd.data[i]     = Math.min(255, Math.round(196 + t * 52));
        fd.data[i + 1] = Math.min(255, Math.round(152 + t * 56));
        fd.data[i + 2] = Math.min(255, Math.round(130 + t * 52));
      }
    }
    ctx.putImageData(fd, 0, 0);
  } else if (role === 'body_skin') {
    ctx.fillStyle = `rgb(${sr},${sg},${sb})`;
    ctx.fillRect(0, 0, W, H);
  } else if (role === 'bottoms') {
    ctx.fillStyle = (isSukuna || isMegumi) ? '#181d33' : '#c8ced8';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = isSukuna ? '#c61f2e' : (isMegumi ? '#7d5b36' : '#181b22');
    ctx.fillRect(0, 0, W, H);
  }

  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  const painted = new Uint8Array(W * H);
  const flipY = srcTex ? Boolean(srcTex.flipY) : false;

  function evalPixel(x, y, z, curR, curG, curB) {
    const ax = Math.abs(x);

    if (role === 'face_sukuna') {
      // Paint Sukuna's iconic pitch-black JJK face markings onto the front of his face (z < -0.04)
      if (z < -0.045) {
        // Forehead black diamond-M crown mark (y: 1.635..1.668, ax < 0.024)
        const inForeheadM = y >= 1.636 && y <= 1.666 && ax <= 0.022 && (
          Math.abs(ax - (0.006 + (y - 1.636) * 0.45)) < 0.0038 ||
          Math.abs(ax - (0.020 - (y - 1.636) * 0.35)) < 0.0036 ||
          (ax < 0.008 && Math.abs(y - 1.644) < 0.004)
        );
        // Double black under-eye cursed marks + nose bridge curved stripes
        const inUnderEye = y >= 1.564 && y <= 1.576 && ax >= 0.020 && ax <= 0.048 && (
          Math.abs(y - (1.571 - (ax - 0.032) * 0.14)) < 0.0034
        );
        const inNoseMark = y >= 1.576 && y <= 1.584 && ax <= 0.017;
        // Curved black cheek-to-jaw tribal bands (matching Yujikuna Shibuya reference!)
        const inCheekBand = y >= 1.514 && y <= 1.562 && ax >= 0.032 && ax <= 0.068 && (
          Math.abs(ax - (0.036 + Math.pow((y - 1.514) / 0.048, 0.85) * 0.028)) < 0.0048
        );
        // Subtle chin triangle mark
        const inChin = y >= 1.500 && y <= 1.516 && ax <= 0.011 && (ax < (y - 1.500) * 0.65);
        if (inForeheadM || inUnderEye || inNoseMark || inCheekBand || inChin) {
          return [18, 16, 22];
        }
      }
      return [curR, curG, curB];
    }

    if (role === 'body_skin') {
      if (isMegumi) {
        // MEGUMI FUSHIGURO: Structured Dark Navy-Indigo (#242a4e) Jujutsu High Long-Sleeve Gakuran Uniform!
        const inSleeves = ax <= 0.562 && y >= 1.255;
        const inTorso = ax <= 0.225 && y >= 0.895 && y <= 1.505;
        const inUniform = (inTorso || inSleeves) && !(y > 1.462 && ax < 0.068);
        if (!inUniform) return [sr, sg, sb];
        let r = 36, g = 42, b = 76;
        if (z < 0.012) {
          const lapelY = 1.27 + (x + 0.06) * 0.44;
          const onLapel = x > -0.10 && x < 0.12 && Math.abs(y - lapelY) < 0.010;
          const onCenterFold = Math.abs(x - 0.025) < 0.009 && y < 1.31 && y > 0.90;
          if (onLapel || onCenterFold) { r -= 14; g -= 16; b -= 22; }
          const fold = Math.sin(x * 28.0 + y * 14.0) * 6;
          r += fold; g += fold; b += fold * 1.2;
        }
        if (ax > 0.540 && ax <= 0.562) { r -= 10; g -= 12; b -= 16; }
        return [
          Math.max(18, Math.min(82, Math.round(r))),
          Math.max(22, Math.min(92, Math.round(g))),
          Math.max(40, Math.min(132, Math.round(b)))
        ];
      }
      if (isSukuna) {
        // SHIRTLESS SHIBUYA YUJIKUNA: Sculpted muscular bare skin + iconic pitch-black JJK cursed tattoos + dark clawed fingers!
        let shade = 1.0;
        if (z < 0.012) {
          const pecLit = Math.exp(-Math.pow((ax - 0.068) / 0.052, 2)) * Math.exp(-Math.pow((y - 1.365) / 0.046, 2));
          const pecUnder = Math.exp(-Math.pow((y - 1.300) / 0.015, 2)) * Math.exp(-Math.pow((ax - 0.066) / 0.062, 2));
          const centerLine = Math.exp(-Math.pow(ax / 0.011, 2)) * (y > 1.01 && y < 1.39 ? 1 : 0);
          const abRow = (Math.exp(-Math.pow((y - 1.215) / 0.011, 2)) + Math.exp(-Math.pow((y - 1.145) / 0.011, 2)) + Math.exp(-Math.pow((y - 1.075) / 0.011, 2))) * (ax < 0.058 ? 1 : 0);
          shade += pecLit * 0.06 - pecUnder * 0.14 - centerLine * 0.08 - abRow * 0.09;
        }
        if (ax > 0.24 && y > 1.24) {
          const biPeak = Math.exp(-Math.pow((ax - 0.37) / 0.048, 2));
          shade += biPeak * (y > 1.392 ? 0.06 : -0.08);
        }
        shade = Math.max(0.76, Math.min(1.06, shade));
        const skR = Math.min(255, Math.round(sr * shade));
        const skG = Math.min(255, Math.round(sg * shade));
        const skB = Math.min(255, Math.round(sb * shade));

        // ICONIC SUKUNA PITCH-BLACK CURSED TATTOOS!
        // 1. Broad symmetrical U/wing bands sweeping across chest & pecs (z < 0.02, y: 1.24..1.44)
        const chestBandOuter = z < 0.025 && y >= 1.255 && y <= 1.435 && Math.abs(ax - (0.098 + Math.max(0, y - 1.33) * 0.22)) < 0.019;
        const chestBandBottom = z < 0.015 && ax >= 0.042 && ax <= 0.112 && Math.abs(y - (1.262 + Math.abs(ax - 0.075) * 0.42)) < 0.016;
        // 2. Curved shoulder cap rings (ax: 0.185..0.275, y: 1.36..1.48)
        const shoulderBand = ax >= 0.185 && ax <= 0.270 && y >= 1.355 && y <= 1.478 && Math.abs((ax - 0.228) * 0.85 + (y - 1.425) * 0.55) < 0.020;
        // 3. Twin parallel black rings around both upper arms (biceps) & wrists!
        const bicepRing1 = ax >= 0.334 && ax <= 0.352 && y >= 1.25 && y <= 1.50;
        const bicepRing2 = ax >= 0.376 && ax <= 0.394 && y >= 1.25 && y <= 1.50;
        const wristRing1 = ax >= 0.512 && ax <= 0.525 && y >= 1.25 && y <= 1.50;
        const wristRing2 = ax >= 0.540 && ax <= 0.553 && y >= 1.25 && y <= 1.50;
        // 4. Vertical jagged black cursed lines framing 6-pack abs (front & back!)
        const abLine = z < 0.015 && y >= 1.005 && y <= 1.240 && Math.abs(ax - (0.046 + Math.sin(y * 36.0) * 0.008)) < 0.0085;
        const backWing = z >= 0.025 && y >= 1.22 && y <= 1.44 && Math.abs(ax - (0.088 + (y - 1.22) * 0.25)) < 0.016;
        // 5. Dark violet-black cursed claws on fingertips!
        const claws = ax > 0.625 && y >= 1.25 && y <= 1.50;
        if (claws) return [42, 22, 54];
        if (chestBandOuter || chestBandBottom || shoulderBand || bicepRing1 || bicepRing2 || wristRing1 || wristRing2 || abLine || backWing) {
          return [18, 17, 23];
        }
        return [skR, skG, skB];
      }

      // Smooth anti-aliased edge factor (0 = bare skin, 1 = matte-black compression shirt) for razor-clean sleeve & scoop-neck edges even at 2.2m zoom!
      const neckFrontY = 1.438 - 0.028 * Math.cos(Math.min(1, ax / 0.082) * Math.PI * 0.5);
      const neckBackY = 1.478 - 0.012 * Math.cos(Math.min(1, ax / 0.076) * Math.PI * 0.5);
      const neckEdgeDist = z < 0.008 ? (ax >= 0.082 ? 1.0 : (neckFrontY - y) / 0.006) : (ax >= 0.076 ? 1.0 : (neckBackY - y) / 0.006);
      const sleeveEdgeDist = (0.308 - ax) / 0.006;
      const bottomEdgeDist = (y - 0.952) / 0.006;
      const inUpperBody = y >= 0.946 && y <= 1.505 && (ax <= 0.218 || y >= 1.255);
      const shirtMask = inUpperBody
        ? Math.max(0, Math.min(1, Math.min(neckEdgeDist, sleeveEdgeDist, bottomEdgeDist)))
        : 0;

      // Compute bare anatomical warm anime skin color
      let shade = 1.0;
      if (z < 0.01 && ax > 0.012 && ax < 0.078 && y > 1.425 && y < 1.475) {
        const clav = Math.exp(-Math.pow((y - (1.446 + ax * 0.14)) / 0.0055, 2));
        shade -= clav * 0.12;
      }
      if (ax > 0.304 && y > 1.24) {
        const sleeveCast = ax < 0.326 ? (1 - (ax - 0.304) / 0.022) * 0.15 : 0;
        const bicepPeak = Math.exp(-Math.pow((ax - 0.375) / 0.048, 2));
        const forearmPeak = Math.exp(-Math.pow((ax - 0.495) / 0.046, 2));
        const muscleHi = (bicepPeak * 0.065 + forearmPeak * 0.045) * (y > 1.392 ? 1 : -0.75);
        const brachGroove = bicepPeak * Math.exp(-Math.pow((y - 1.388) / 0.012, 2)) * (z < 0.01 ? 0.095 : 0);
        shade += muscleHi - sleeveCast - brachGroove;
      }
      shade = Math.max(0.78, Math.min(1.05, shade));
      const skR = Math.min(255, Math.round(sr * shade));
      const skG = Math.min(255, Math.round(sg * shade));
      const skB = Math.min(255, Math.round(sb * shade));
      if (shirtMask <= 0.001) return [skR, skG, skB];

      // Sleek matte charcoal-black compression fabric (#22252e) with SOFT, NATURAL MAPPA-ANIME muscle contours
      let r = 34, g = 37, b = 46;
      const nearCollar = z < 0.008 && ax < 0.090 && y > neckFrontY - 0.009;
      const nearSleeveHem = ax > 0.292 && ax <= 0.312 && y >= 1.26;
      if (nearCollar || nearSleeveHem) { r -= 10; g -= 11; b -= 13; }
      if (ax > 0.14 && ax < 0.295 && y > 1.37) {
        const del = Math.exp(-Math.pow((ax - 0.215) / 0.058, 2)) * Math.exp(-Math.pow((y - 1.425) / 0.055, 2));
        r += del * 14; g += del * 15; b += del * 18;
      }
      if (z < 0.010) {
        const pecLit = Math.exp(-Math.pow((ax - 0.068) / 0.054, 2)) * Math.exp(-Math.pow((y - 1.365) / 0.048, 2));
        const pecUnder = Math.exp(-Math.pow((y - 1.298) / 0.016, 2)) * Math.exp(-Math.pow((ax - 0.065) / 0.062, 2));
        const centerDip = Math.exp(-Math.pow(ax / 0.014, 2)) * Math.exp(-Math.pow((y - 1.26) / 0.16, 2));
        const coreLit = Math.exp(-Math.pow((ax - 0.036) / 0.032, 2)) * Math.exp(-Math.pow((y - 1.18) / 0.095, 2));
        const waistTaperShadow = Math.exp(-Math.pow((ax - 0.105) / 0.035, 2)) * (y > 1.02 && y < 1.28 ? 1 : 0);
        r += pecLit * 15 + coreLit * 7 - pecUnder * 11 - centerDip * 7 - waistTaperShadow * 8;
        g += pecLit * 16 + coreLit * 8 - pecUnder * 12 - centerDip * 8 - waistTaperShadow * 9;
        b += pecLit * 19 + coreLit * 9 - pecUnder * 14 - centerDip * 9 - waistTaperShadow * 10;
      } else {
        const backLat = Math.exp(-Math.pow((ax - 0.072) / 0.048, 2)) * Math.exp(-Math.pow((y - 1.33) / 0.095, 2));
        const spine = Math.exp(-Math.pow(ax / 0.014, 2)) * (y > 1.05 && y < 1.44 ? 1 : 0);
        r += backLat * 10 - spine * 8; g += backLat * 11 - spine * 8; b += backLat * 13 - spine * 9;
      }
      const shR = Math.max(14, Math.min(78, Math.round(r)));
      const shG = Math.max(16, Math.min(84, Math.round(g)));
      const shB = Math.max(22, Math.min(98, Math.round(b)));
      return [
        Math.round(skR + (shR - skR) * shirtMask),
        Math.round(skG + (shG - skG) * shirtMask),
        Math.round(skB + (shB - skB) * shirtMask)
      ];
    }

    if (role === 'bottoms') {
      if (isMegumi) {
        // MEGUMI JUJUTSU HIGH DARK NAVY-INDIGO RELAXED TAPERED TROUSERS + BLACK ANKLE SOCKS!
        if (y < 0.185) return [18, 20, 28]; // Dark black socks showing above brown boots!
        const legSign = x >= 0 ? 1 : -1;
        const legCx = legSign * 0.082;
        const ang = Math.atan2(z, x - legCx);
        const fold = Math.sin(ang * 3.5 + y * 9.5) * 9 + Math.cos(ang * 5.0 - y * 11.0) * 5;
        return [
          Math.max(20, Math.min(68, Math.round(36 + fold))),
          Math.max(24, Math.min(76, Math.round(42 + fold))),
          Math.max(42, Math.min(114, Math.round(74 + fold * 1.2)))
        ];
      }
      if (isSukuna) {
        // SUKUNA JUJUTSU HIGH DARK NAVY-BLACK TROUSERS + BLACK LEATHER BELT + SILVER RECTANGULAR BUCKLE!
        if (y >= 1.012 && y <= 1.076) {
          if (z < -0.02 && ax <= 0.034 && y >= 1.018 && y <= 1.070) {
            const inner = ax <= 0.024 && y >= 1.026 && y <= 1.062;
            return inner ? [178, 186, 200] : [220, 226, 236]; // Brushed silver buckle!
          }
          return [16, 17, 22]; // Matte black belt
        }
        const legSign = x >= 0 ? 1 : -1;
        const legCx = legSign * 0.082;
        const ang = Math.atan2(z, x - legCx);
        const fold = Math.sin(ang * 3.5 + y * 9.0) * 8 + Math.cos(ang * 5.0 - y * 12.0) * 4;
        return [
          Math.max(12, Math.min(48, Math.round(23 + fold))),
          Math.max(14, Math.min(54, Math.round(27 + fold))),
          Math.max(24, Math.min(72, Math.round(44 + fold * 1.1)))
        ];
      }
      // 1. Sleek High Waistband (2cm lip at top y=1.07..1.11) + Dark Navy Obi Sash (y=1.012..1.072) with 4 Crisp Grey Belt Loops!
      if (y >= 1.012 && y <= 1.072) {
        const isBeltLoop = ax > 0.044 && ax < 0.068;
        if (isBeltLoop) {
          const edge = (Math.abs(ax - 0.044) < 0.0035 || Math.abs(ax - 0.068) < 0.0035) ? -22 : 0;
          return [204 + edge, 209 + edge, 218 + edge];
        }
        const sashSheen = Math.sin(((y - 1.012) / 0.060) * Math.PI) * 12;
        return [Math.round(25 + sashSheen), Math.round(33 + sashSheen * 1.1), Math.round(56 + sashSheen * 1.3)];
      }
      if (y > 1.072) return [208, 213, 222];

      // 2. Physically-Draped Ash-Grey Shinjuku Hakama Fabric with Soft Natural Anime Folds!
      const legSign = x >= 0 ? 1 : -1;
      const legCx = legSign * 0.082;
      const ang = Math.atan2(z, x - legCx);
      const drapeFold = Math.sin(ang * 3.5 + y * 9.5) * 12 + Math.cos(ang * 6.0 - y * 13.0) * 6;
      const isCuff = y < 0.205;
      const cuffCrease = Math.exp(-Math.pow((y - 0.206) / 0.010, 2)) * 28;
      const softUnder = Math.exp(-Math.pow((y - 0.26) / 0.055, 2)) * 12;
      const base = isCuff ? 174 : 194;
      const delta = (isCuff ? 0 : drapeFold) - cuffCrease - softUnder;
      return [
        Math.max(132, Math.min(224, Math.round(base + delta))),
        Math.max(137, Math.min(228, Math.round(base + 5 + delta))),
        Math.max(148, Math.min(236, Math.round(base + 14 + delta)))
      ];
    }

    // role === 'shoes': Megumi's Tan-Brown Chelsea Ankle Boots, Sukuna's Crimson Sneakers, OR Gojo/Toji Flat Shoes!
    if (isMegumi) {
      if (y > 0.132) return [18, 20, 28]; // Black socks above boots!
      if (y <= 0.024) return [36, 30, 24]; // Dark brown rubber boot sole
      const legSign = x >= 0 ? 1 : -1;
      const dxBoot = Math.abs(x - legSign * 0.086);
      if (dxBoot > 0.032 && y > 0.052 && y < 0.120 && Math.abs(z) < 0.042) {
        return [96, 68, 38];
      }
      const shade = y > 0.112 ? -10 : (z < -0.04 ? 12 : 0);
      return [
        Math.max(82, Math.min(182, Math.round(148 + shade))),
        Math.max(60, Math.min(144, Math.round(108 + shade * 0.8))),
        Math.max(34, Math.min(96, Math.round(64 + shade * 0.6)))
      ];
    }
    if (isSukuna) {
      if (y > 0.145) return [Math.round(sr * 0.94), Math.round(sg * 0.94), Math.round(sb * 0.94)];
      if (y <= 0.024) return [28, 30, 36]; // Dark charcoal sneaker rubber sole
      const legSign = x >= 0 ? 1 : -1;
      const dxShoe = Math.abs(x - legSign * 0.088);
      if (z < -0.028 && dxShoe < 0.017 && y > 0.042 && y < 0.132) {
        const isLace = Math.sin(y * 190.0) > 0.15;
        return isLace ? [20, 18, 24] : [168, 26, 38];
      }
      const hi = y > 0.125 ? -18 : 0;
      return [206 + hi, 32 + hi * 0.3, 46 + hi * 0.3];
    }
    if (y > 0.072) {
      const rim = y < 0.080 ? 0.90 : 1.0;
      return [Math.round(sr * rim), Math.round(sg * rim), Math.round(sb * rim)];
    }
    if (y <= 0.020) return [236, 239, 246];
    const topLip = y > 0.064 ? 12 : 0;
    return [22 + topLip, 25 + topLip, 33 + topLip];
  }

  for (const prim of primList) {
    const geo = prim.geo;
    const posAttr = geo.attributes.position;
    const uvAttr = geo.attributes.uv;
    if (!posAttr || !uvAttr) continue;
    const idx = geo.index;

    for (let k = prim.start; k < prim.start + prim.count; k += 3) {
      const i0 = idx ? idx.getX(k) : k;
      const i1 = idx ? idx.getX(k + 1) : k + 1;
      const i2 = idx ? idx.getX(k + 2) : k + 2;

      const u0 = uvAttr.getX(i0) * W, v0 = (flipY ? 1 - uvAttr.getY(i0) : uvAttr.getY(i0)) * H;
      const u1 = uvAttr.getX(i1) * W, v1 = (flipY ? 1 - uvAttr.getY(i1) : uvAttr.getY(i1)) * H;
      const u2 = uvAttr.getX(i2) * W, v2 = (flipY ? 1 - uvAttr.getY(i2) : uvAttr.getY(i2)) * H;

      const x0 = posAttr.getX(i0), y0 = posAttr.getY(i0), z0 = posAttr.getZ(i0);
      const x1 = posAttr.getX(i1), y1 = posAttr.getY(i1), z1 = posAttr.getZ(i1);
      const x2 = posAttr.getX(i2), y2 = posAttr.getY(i2), z2 = posAttr.getZ(i2);

      const denom = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2);
      if (Math.abs(denom) < 1e-4) continue;
      const invDen = 1 / denom;

      const minX = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 1);
      const maxX = Math.min(W - 1, Math.ceil(Math.max(u0, u1, u2)) + 1);
      const minY = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 1);
      const maxY = Math.min(H - 1, Math.ceil(Math.max(v0, v1, v2)) + 1);

      for (let py = minY; py <= maxY; py++) {
        for (let px = minX; px <= maxX; px++) {
          const cx = px + 0.5, cy = py + 0.5;
          let w0 = ((v1 - v2) * (cx - u2) + (u2 - u1) * (cy - v2)) * invDen;
          let w1 = ((v2 - v0) * (cx - u2) + (u0 - u2) * (cy - v2)) * invDen;
          let w2 = 1 - w0 - w1;
          if (w0 < -0.14 || w1 < -0.14 || w2 < -0.14) continue;
          w0 = Math.max(0, w0); w1 = Math.max(0, w1); w2 = Math.max(0, w2);
          const ws = w0 + w1 + w2 || 1;
          w0 /= ws; w1 /= ws; w2 /= ws;

          const wx = w0 * x0 + w1 * x1 + w2 * x2;
          const wy = w0 * y0 + w1 * y1 + w2 * y2;
          const wz = w0 * z0 + w1 * z1 + w2 * z2;
          const off = (py * W + px) * 4;
          const [r, g, b] = evalPixel(wx, wy, wz, d[off], d[off + 1], d[off + 2]);
          d[off] = r; d[off + 1] = g; d[off + 2] = b; d[off + 3] = 255;
          painted[py * W + px] = 1;
        }
      }
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    const nextPainted = painted.slice();
    for (let py = 1; py < H - 1; py++) {
      for (let px = 1; px < W - 1; px++) {
        const idxP = py * W + px;
        if (painted[idxP]) continue;
        const nbs = [idxP - 1, idxP + 1, idxP - W, idxP + W];
        for (const nb of nbs) {
          if (painted[nb]) {
            d[idxP * 4] = d[nb * 4]; d[idxP * 4 + 1] = d[nb * 4 + 1]; d[idxP * 4 + 2] = d[nb * 4 + 2]; d[idxP * 4 + 3] = 255;
            nextPainted[idxP] = 1;
            break;
          }
        }
      }
    }
    painted.set(nextPainted);
  }

  ctx.putImageData(imgData, 0, 0);
  const out = new THREE.CanvasTexture(c);
  out.flipY = flipY;
  out.colorSpace = THREE.SRGBColorSpace;
  out.wrapS = srcTex ? srcTex.wrapS : THREE.ClampToEdgeWrapping;
  out.wrapT = srcTex ? srcTex.wrapT : THREE.ClampToEdgeWrapping;
  out.needsUpdate = true;
  return out;
}

// Cache baked Gojo, Toji, Sukuna & Megumi textures in memory so switching heroes / entering matches takes 0ms!
const GOJO_BAKED_CACHE = { body_skin: null, bottoms: null, shoes: null };
const TOJI_BAKED_CACHE = { body_skin: null, bottoms: null, shoes: null };
const SUKUNA_BAKED_CACHE = { body_skin: null, bottoms: null, shoes: null, face: null };
const MEGUMI_BAKED_CACHE = { body_skin: null, bottoms: null, shoes: null };

// ---------- NUCLEAR 20x FPS OPTIMIZER: COLLAPSE MULTI-GROUP + SPLIT SAME-MATERIAL SKINNED MESHES (114 HAIR LOCKS -> 1 DRAW CALL!) ----------
function mergeSameMaterialSkinnedMeshes(vrmScene) {
  // Pass A: Collapse multi-group SkinnedMeshes (like VRoid Hair001.baked with 114 groups all using the same hair material!)
  vrmScene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !Array.isArray(obj.material)) return;
    if (obj.morphTargetInfluences && obj.morphTargetInfluences.length > 0) return;
    const g = obj.geometry;
    if (!g.groups || g.groups.length < 2) return;
    const mats = obj.material;
    // Group index ranges by material UUID (or shared material name + texture UUID)
    const byMat = new Map();
    for (const grp of g.groups) {
      const m = mats[grp.materialIndex];
      if (!m || m.visible === false || m.opacity === 0) continue;
      const key = `${m.name || m.uuid}|${m.map ? m.map.uuid : 'nomap'}|${m.color ? m.color.getHex() : 0}`;
      if (!byMat.has(key)) byMat.set(key, { mat: m, ranges: [] });
      byMat.get(key).ranges.push(grp);
    }
    if (byMat.size >= g.groups.length) return;
    const idxAttr = g.index;
    if (!idxAttr) return;
    let totalCount = 0;
    for (const entry of byMat.values()) {
      for (const r of entry.ranges) totalCount += r.count;
    }
    const newIdx = new Uint32Array(totalCount);
    const newMats = [];
    g.clearGroups();
    let offset = 0;
    let matIdx = 0;
    for (const entry of byMat.values()) {
      const start = offset;
      for (const r of entry.ranges) {
        for (let k = 0; k < r.count; k++) newIdx[offset++] = idxAttr.getX(r.start + k);
      }
      g.addGroup(start, offset - start, matIdx++);
      newMats.push(entry.mat);
    }
    g.setIndex(new THREE.BufferAttribute(newIdx, 1));
    obj.material = newMats.length === 1 ? newMats[0] : newMats;
  });

  // Pass B: Merge separate sibling SkinnedMeshes sharing identical parent, skeleton & material
  const buckets = new Map();
  vrmScene.traverse((obj) => {
    if (!obj.isSkinnedMesh || !obj.geometry || !obj.skeleton || !obj.parent) return;
    if (Array.isArray(obj.material) || !obj.material) return;
    // Never touch meshes with facial expression morph targets (Face blink/happy/angry!)
    if (obj.morphTargetInfluences && obj.morphTargetInfluences.length > 0) return;
    const g = obj.geometry;
    if (!g.attributes.position || !g.attributes.normal || !g.attributes.uv || !g.attributes.skinIndex || !g.attributes.skinWeight) return;
    // Only merge siblings sharing identical parent, skeleton, material, and local transform!
    const key = `${obj.parent.uuid}|${obj.skeleton.uuid}|${obj.material.uuid}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(obj);
  });

  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    let totalVerts = 0;
    let totalIdx = 0;
    for (const m of list) {
      const g = m.geometry;
      totalVerts += g.attributes.position.count;
      totalIdx += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const skinIdx = new Uint16Array(totalVerts * 4);
    const skinWt = new Float32Array(totalVerts * 4);
    const indices = new Uint32Array(totalIdx);

    let vOff = 0;
    let iOff = 0;
    for (const m of list) {
      const g = m.geometry;
      const pA = g.attributes.position;
      const nA = g.attributes.normal;
      const uA = g.attributes.uv;
      const siA = g.attributes.skinIndex;
      const swA = g.attributes.skinWeight;
      const vc = pA.count;

      for (let v = 0; v < vc; v++) {
        const o3 = (vOff + v) * 3;
        pos[o3] = pA.getX(v); pos[o3 + 1] = pA.getY(v); pos[o3 + 2] = pA.getZ(v);
        norm[o3] = nA.getX(v); norm[o3 + 1] = nA.getY(v); norm[o3 + 2] = nA.getZ(v);
        const o2 = (vOff + v) * 2;
        uv[o2] = uA.getX(v); uv[o2 + 1] = uA.getY(v);
        const o4 = (vOff + v) * 4;
        skinIdx[o4] = siA.getX(v); skinIdx[o4 + 1] = siA.getY(v); skinIdx[o4 + 2] = siA.getZ(v); skinIdx[o4 + 3] = siA.getW(v);
        skinWt[o4] = swA.getX(v); skinWt[o4 + 1] = swA.getY(v); skinWt[o4 + 2] = swA.getZ(v); skinWt[o4 + 3] = swA.getW(v);
      }

      if (g.index) {
        const ic = g.index.count;
        for (let k = 0; k < ic; k++) indices[iOff + k] = g.index.getX(k) + vOff;
        iOff += ic;
      } else {
        for (let k = 0; k < vc; k++) indices[iOff + k] = vOff + k;
        iOff += vc;
      }
      vOff += vc;
    }

    const mergedGeo = new THREE.BufferGeometry();
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    mergedGeo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    mergedGeo.setAttribute('skinIndex', new THREE.BufferAttribute(skinIdx, 4));
    mergedGeo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWt, 4));
    mergedGeo.setIndex(new THREE.BufferAttribute(indices, 1));
    mergedGeo.computeBoundingSphere();

    const first = list[0];
    const mergedMesh = new THREE.SkinnedMesh(mergedGeo, first.material);
    mergedMesh.name = `${first.name}_merged`;
    mergedMesh.position.copy(first.position);
    mergedMesh.quaternion.copy(first.quaternion);
    mergedMesh.scale.copy(first.scale);
    mergedMesh.frustumCulled = false;
    mergedMesh.castShadow = false;
    mergedMesh.receiveShadow = false;
    mergedMesh.bind(first.skeleton, first.bindMatrix);
    first.parent.add(mergedMesh);

    for (const m of list) {
      m.parent.remove(m);
      m.geometry.dispose();
    }
  }
}

function sculptShinjukuGojoMesh(loadedVrm, variant = 'gojo') {
  const isToji = variant === 'toji';
  const isSukuna = variant === 'sukuna';
  const isMegumi = variant === 'megumi';
  const skinRGB = isMegumi ? [244, 214, 194] : (isToji ? [242, 200, 176] : (isSukuna ? [245, 204, 180] : sampleVrmSkinRGB()));
  const cacheObj = isMegumi ? MEGUMI_BAKED_CACHE : (isToji ? TOJI_BAKED_CACHE : (isSukuna ? SUKUNA_BAKED_CACHE : GOJO_BAKED_CACHE));
  const bodySkinPrims = [];
  const bodySkinMats = new Set();

  loadedVrm.scene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
    const geo = obj.geometry;
    const pos = geo.attributes.position;
    const idx = geo.index;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const groups = (Array.isArray(obj.material) && geo.groups && geo.groups.length > 0)
      ? geo.groups
      : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];

    for (const grp of groups) {
      const mat = mats[grp.materialIndex];
      if (!mat) continue;
      if (/Body_00_SKIN/i.test(String(mat.name || ''))) {
        bodySkinPrims.push({ geo, start: grp.start, count: grp.count });
        bodySkinMats.add(mat);
      }
    }
  });

  if (bodySkinPrims.length > 0) {
    const firstMat = [...bodySkinMats][0];
    const bodyTex = cacheObj.body_skin || (cacheObj.body_skin = bakeShinjukuGojoMultiPrimTexture(bodySkinPrims, firstMat.map, 'body_skin', skinRGB, variant));
    if (bodyTex) {
      for (const m of bodySkinMats) {
        m.map = bodyTex;
        if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = bodyTex;
        if (m.color) m.color.setHex(0xffffff);
        if (m.shadeColorFactor) m.shadeColorFactor.setHex(isToji ? 0xcba894 : (isSukuna ? 0xd2a892 : 0xd4b6a4));
        m.needsUpdate = true;
      }
    }
  }

  // Pass 2: Sculpt anatomical torso, chiseled JJK male face, gravity-draped Hakama pants, flat shoes & 114-lock bangs-down hair!
  loadedVrm.scene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
    const geo = obj.geometry;
    const pos = geo.attributes.position;
    const idx = geo.index;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const groups = (Array.isArray(obj.material) && geo.groups && geo.groups.length > 0)
      ? geo.groups
      : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];

    let dirtyGeo = false;

    for (const grp of groups) {
      const mat = mats[grp.materialIndex];
      if (!mat) continue;
      const mn = String(mat.name || '');

      // HIDE Raijin's loose outer hoodie completely — Gojo's skin-tight black compression shirt lives directly on Body_00_SKIN!
      if (/Tops/i.test(mn)) {
        mat.transparent = true;
        mat.opacity = 0;
        mat.visible = false;
        mat.needsUpdate = true;
        if (!Array.isArray(obj.material)) obj.visible = false;
        continue;
      }

      const vertSet = new Set();
      for (let k = grp.start; k < grp.start + grp.count; k++) {
        vertSet.add(idx ? idx.getX(k) : k);
      }

      // 1. BODY_SKIN: Broad athletic V-taper shoulders, sculpted chest, OR Megumi's structured dark-navy Jujutsu High Gakuran jacket!
      if (/Body_00_SKIN/i.test(mn)) {
        for (const vi of vertSet) {
          let x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi);
          const ax = Math.abs(x);
          if (isMegumi) {
            // MASCULINE BROAD-SHOULDERED STRAIGHT JUJUTSU HIGH GAKURAN JACKET (ZERO female hip flare / ZERO skirt!)
            if (ax <= 0.225 && y >= 0.90 && y <= 1.50) {
              const shBell = Math.exp(-Math.pow((y - 1.42) / 0.085, 2));
              const chestFill = Math.exp(-Math.pow((y - 1.32) / 0.12, 2));
              const hipTrim = y < 1.12 ? (1.12 - y) / 0.22 : 0;
              // Broad masculine shoulders tapering cleanly straight down — flat male hips, zero female curve!
              x *= (1.06 + shBell * 0.14 + chestFill * 0.06 - hipTrim * 0.06);
              z *= (1.06 + shBell * 0.08 + chestFill * 0.05 - hipTrim * 0.05);
            } else if (ax > 0.225 && ax <= 0.562 && y >= 1.24 && y <= 1.52) {
              const armCy = 1.392, armCz = -0.008;
              const slScale = ax < 0.34 ? 1.22 : 1.16;
              y = armCy + (y - armCy) * slScale;
              z = armCz + (z - armCz) * slScale;
            }
            pos.setXYZ(vi, x, y, z);
            continue;
          }
          if (ax <= 0.215 && y >= 0.94 && y <= 1.50) {
            const shBell = Math.exp(-Math.pow((y - 1.42) / 0.085, 2));
            const pecBell = z < 0.01 ? Math.exp(-Math.pow((y - 1.355) / 0.060, 2)) * Math.exp(-Math.pow((ax - 0.065) / 0.065, 2)) : 0;
            const waistBell = Math.exp(-Math.pow((y - 1.07) / 0.085, 2));
            const bulk = isToji ? 1.42 : (isSukuna ? 1.32 : 1.0);
            x *= (1.0 + shBell * 0.095 * bulk - waistBell * 0.048);
            z *= (1.0 + shBell * 0.072 * bulk - waistBell * 0.055);
            z -= pecBell * (isToji ? 0.022 : (isSukuna ? 0.020 : 0.016));
            if (y < 1.00) {
              const tuck = Math.min(1, (1.00 - y) / 0.06);
              x *= (1 - tuck * 0.06); z *= (1 - tuck * 0.06);
            }
          } else if (ax > 0.215 && ax <= 0.585 && y >= 1.24 && y <= 1.52) {
            const armCy = 1.392;
            const armCz = -0.008;
            const dy = y - armCy;
            const dz = z - armCz;
            const mBoost = isToji ? 1.04 : 1.0;
            let radScale = 1.0;
            if (ax <= 0.308) {
              const delBell = Math.sin(((ax - 0.215) / 0.093) * Math.PI);
              radScale = (1.16 + delBell * 0.11) * mBoost;
            } else if (ax <= 0.445) {
              const biT = (ax - 0.308) / (0.445 - 0.308);
              const biBell = Math.sin(biT * Math.PI);
              radScale = (1.14 + biBell * (dy > 0 ? (isToji ? 0.18 : 0.22) : (isToji ? 0.12 : 0.15))) * mBoost;
            } else {
              const foT = (ax - 0.445) / (0.585 - 0.445);
              const foBell = Math.sin(foT * Math.PI) * (isToji ? 0.14 : 0.18);
              const wristEnd = isToji ? 1.04 : 1.00;
              radScale = (1.14 * (1 - foT) + wristEnd * foT + foBell * (1 - foT * 0.45)) * (1 + (mBoost - 1) * (1 - foT * 0.6));
            }
            y = armCy + dy * radScale;
            z = armCz + dz * radScale;
          }
          pos.setXYZ(vi, x, y, z);
        }
        dirtyGeo = true;
      }

      // 2. FACE: Sharp handsome adult JJK jawline & Sukuna's iconic black face tattoos!
      else if (/Face_00_SKIN/i.test(mn)) {
        if (isSukuna) {
          const bakedFace = cacheObj.face || (cacheObj.face = bakeShinjukuGojoMultiPrimTexture([{ geo, start: grp.start, count: grp.count }], mat.map, 'face_sukuna', skinRGB, 'sukuna'));
          if (bakedFace) {
            mat.map = bakedFace;
            if ('shadeMultiplyTexture' in mat) mat.shadeMultiplyTexture = bakedFace;
            if (mat.color) mat.color.setHex(0xffffff);
            if (mat.shadeColorFactor) mat.shadeColorFactor.setHex(0xd2a48e);
            mat.needsUpdate = true;
          }
        }
        for (const vi of vertSet) {
          let x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi);
          // Subtly slim & sharpen lower jaw/cheeks (y: 1.495..1.575) for mature JJK adult male silhouette!
          if (y >= 1.495 && y <= 1.578 && z < -0.01) {
            const jawT = 1.0 - Math.max(0, Math.min(1, (y - 1.500) / 0.078));
            x *= (1.0 - jawT * 0.065);
            if (Math.abs(x) < 0.028 && y < 1.525) {
              y -= 0.005 * jawT;
              z -= 0.003 * jawT;
            }
            pos.setXYZ(vi, x, y, z);
          }
        }
        dirtyGeo = true;
      }

      // 3. BOTTOMS: Sleek Straight-Wide Tapered Martial-Arts Trousers (or Sukuna Dark Jujutsu High Trousers!)
      else if (/Bottoms/i.test(mn)) {
        const baked = cacheObj.bottoms || (cacheObj.bottoms = bakeShinjukuGojoMultiPrimTexture([{ geo, start: grp.start, count: grp.count }], mat.map, 'bottoms', skinRGB, variant));
        if (baked) {
          mat.map = baked;
          if ('shadeMultiplyTexture' in mat) mat.shadeMultiplyTexture = baked;
          if (mat.color) mat.color.setHex(0xffffff);
          if (mat.shadeColorFactor) mat.shadeColorFactor.setHex(isSukuna ? 0x20263a : 0xa6b0c2);
          mat.needsUpdate = true;
        }
        for (const vi of vertSet) {
          let x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi);
          const legSign = x >= 0 ? 1 : -1;
          if (isSukuna || isMegumi) {
            // Sleek masculine straight-leg dark trousers down to top of boots/sneakers (ZERO wide hips!)
            if (y >= 0.96) { x *= (isMegumi ? 0.99 : 1.04); z *= (isMegumi ? 1.00 : 1.04); }
            else if (y >= (isMegumi ? 0.18 : 0.14)) {
              const legCx = legSign * 0.082;
              const thighEase = isMegumi ? 1.06 : 1.08;
              x = legCx + (x - legCx) * thighEase;
              z = 0.004 + (z - 0.004) * (isMegumi ? 1.06 : 1.06);
            }
          } else if (y >= 0.96) {
            x *= 1.05; z *= 1.06;
          } else if (y >= 0.205) {
            const t = (y - 0.205) / (0.96 - 0.205); // 0 = ankle cuff, 1 = waist
            const legCx = legSign * (0.078 + 0.008 * (1 - t));
            const legCz = 0.006;
            const dx = x - legCx;
            const dz = z - legCz;
            // Smooth straight-wide athletic martial-arts cut: gently wide thigh/knee (1.26x), smoothly tapering into ankle cuff (1.00x) — ZERO rear calf lump!
            const gatherT = Math.min(1, t / 0.28); // Smooth gather zone along bottom 28% of shin
            const smoothGather = gatherT * gatherT * (3 - 2 * gatherT);
            const widthX = 1.00 + (0.24 + 0.06 * Math.sin(t * Math.PI)) * smoothGather;
            // Keep Z depth sleeker than X width so pant legs NEVER bulge awkwardly backward behind knees!
            const widthZ = 1.00 + (0.16 + 0.04 * Math.sin(t * Math.PI)) * smoothGather;
            let nx = legCx + dx * widthX;
            let nz = legCz + dz * widthZ;
            if (y < 0.78 && nx * legSign < 0.008) nx = legSign * 0.008;
            if (Math.abs(nx) > 0.168) nx = legSign * 0.168;
            x = nx; z = nz;
          } else {
            // Smooth proportional ankle cuff (y: 0.180..0.205) — ZERO spikes, clean bare ankle reveal!
            const cuffT = Math.max(0, Math.min(1, (y - 0.060) / (0.205 - 0.060)));
            const legCx = legSign * 0.084;
            const legCz = 0.006;
            x = legCx + (x - legCx) * 0.96;
            z = legCz + (z - legCz) * 0.96;
            y = 0.180 + cuffT * 0.025;
          }
          pos.setXYZ(vi, x, y, z);
        }
        dirtyGeo = true;
      }

      // 4. SHOES: Sleek Low-Cut Black Martial-Arts Flat Shoes OR Sukuna Crimson High-Top Sneakers!
      else if (/Shoes/i.test(mn)) {
        const baked = cacheObj.shoes || (cacheObj.shoes = bakeShinjukuGojoMultiPrimTexture([{ geo, start: grp.start, count: grp.count }], mat.map, 'shoes', skinRGB, variant));
        if (baked) {
          mat.map = baked;
          if ('shadeMultiplyTexture' in mat) mat.shadeMultiplyTexture = baked;
          if (mat.color) mat.color.setHex(0xffffff);
          if (mat.shadeColorFactor) mat.shadeColorFactor.setHex(isSukuna ? 0x91222e : 0x8892a4);
          mat.needsUpdate = true;
        }
        for (const vi of vertSet) {
          let x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi);
          if (isMegumi && y <= 0.132) {
            // Chunkier stylized anime Chelsea ankle boots!
            const legSign = x >= 0 ? 1 : -1;
            const legCx = legSign * 0.088;
            x = legCx + (x - legCx) * 1.14;
            z = z * 1.12 - (z < -0.04 ? 0.012 : 0);
            pos.setXYZ(vi, x, y, z);
          } else if (!isSukuna && !isMegumi && y > 0.072) {
            const legSign = x >= 0 ? 1 : -1;
            const legCx = legSign * 0.088;
            x = legCx + (x - legCx) * 0.88;
            z *= 0.88;
            pos.setXYZ(vi, x, y, z);
          }
        }
        dirtyGeo = true;
      }

      // 5. HAIR (114 Individual Pixiv Anime Male Locks!): Bangs-Down Gojo/Toji OR Spiky Swept-Back Sukuna!
      else if (/Hair/i.test(mn)) {
        for (const vi of vertSet) {
          let x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi);
          if (isSukuna) {
            // Sweep Sukuna's front bangs cleanly UP & BACK off his forehead so black forehead tattoo & crimson eyes shine!
            if (z < -0.04 && y < 1.71) {
              const lift = Math.max(0, Math.min(1, (-0.04 - z) / 0.12));
              y += 0.056 * lift;
              z += 0.042 * lift;
              x *= (1.0 + 0.08 * lift);
            }
            if (y > 1.67) {
              const spk = Math.min(1, (y - 1.67) / 0.11);
              y += 0.036 * spk;
              x *= (1.0 + 0.12 * spk);
              z += 0.015 * spk;
            }
          } else {
            // Part only the narrow center bang tips directly covering pupils so glowing Six Eyes shine clearly!
            if (z < -0.105 && y < 1.615 && Math.abs(x) < 0.044) {
              const eyeClear = 1.0 - Math.abs(x) / 0.044;
              x += (x >= 0 ? 1 : -1) * 0.015 * eyeClear;
              y += 0.014 * eyeClear;
              z -= 0.004 * eyeClear;
            }
            if (y > 1.71) {
              const crown = Math.min(1, (y - 1.71) / 0.09);
              y += 0.014 * crown;
              x *= (1.0 + 0.04 * crown);
            }
          }
          pos.setXYZ(vi, x, y, z);
        }
        dirtyGeo = true;
      }
    }

    if (dirtyGeo) {
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  });
}

// ---------- Soft Organic Anime Cursed-Flame Sprite Texture (Used for Gojo's Blue & Red Fire Orbs!) ----------
let _cursedFlameTex = null;
function getCursedFlameTex() {
  if (_cursedFlameTex) return _cursedFlameTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  // Soft tapered wavy anime flame tongue
  const g = ctx.createRadialGradient(64, 82, 4, 64, 68, 56);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.82)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.28)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.bezierCurveTo(98, 42, 108, 86, 64, 120);
  ctx.bezierCurveTo(20, 86, 30, 42, 64, 6);
  ctx.fill();
  _cursedFlameTex = new THREE.CanvasTexture(c);
  _cursedFlameTex.colorSpace = THREE.SRGBColorSpace;
  return _cursedFlameTex;
}

// ---------- Ultra-Clean Thin Translucent Fresnel Glass Material (For Shield Sphere & Gentle Elemental Aura!) ----------
function createFresnelGlassMaterial(hexColor, rimPower = 3.2, rimAlpha = 0.72, centerAlpha = 0.025) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uRimPower: { value: rimPower },
      uRimAlpha: { value: rimAlpha },
      uCenterAlpha: { value: centerAlpha },
      uPulse: { value: 1.0 }
    },
    vertexShader: `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uRimPower;
      uniform float uRimAlpha;
      uniform float uCenterAlpha;
      uniform float uPulse;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float ndotv = abs(dot(N, V));
        float rim = pow(clamp(1.0 - ndotv, 0.0, 1.0), uRimPower);
        float alpha = (uCenterAlpha + rim * uRimAlpha) * uPulse;
        vec3 col = mix(uColor, vec3(1.0), rim * 0.42);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide
  });
}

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
    // GOJO (JJK): Compact, Crisp Red (Right) & Blue (Left) Cursed-Energy Fire Orbs — sized cleanly so they NEVER block face or chest!
    const flameTex = getCursedFlameTex();
    function makeCursedFireOrb(outerHex, midHex) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.034, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const glowShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 16, 12),
        createFresnelGlassMaterial(outerHex, 2.0, 0.86, 0.34)
      );
      // 7 tight crisp swirling translucent flame tongues
      const flames = [];
      const fMatOuter = new THREE.MeshBasicMaterial({ map: flameTex, color: outerHex, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
      const fMatMid = new THREE.MeshBasicMaterial({ map: flameTex, color: midHex, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.215), i % 2 === 0 ? fMatOuter : fMatMid);
        plane.position.set(Math.cos(a) * 0.034, 0.056, Math.sin(a) * 0.034);
        plane.rotation.y = a;
        plane.rotation.x = -0.14;
        g.add(plane);
        flames.push({ m: plane, a, phase: i * 1.05 });
      }
      g.userData.cursedFlames = flames;
      g.add(glowShell, core);
      return g;
    }
    baseAnchor.position.set(0, -0.04, 0); tipAnchor.position.set(0, 0.14, 0);
    const redFireOrb = makeCursedFireOrb(0xff1e40, 0xff6e7f);
    const blueFireOrb = makeCursedFireOrb(0x1694ff, 0x72f0ff);
    redFireOrb.position.set(0, 0.04, 0.045);
    blueFireOrb.position.set(0, 0.04, 0.045);
    rightWeapon.add(redFireOrb, baseAnchor, tipAnchor);
    rightWeapon.userData.cursedOrb = redFireOrb;
    leftWeapon.add(blueFireOrb);
    leftWeapon.userData.cursedOrb = blueFireOrb;
  } else if (hero.weaponType === 'toji_spear') {
    // TOJI FUSHIGURO: Iconic 3D INVERTED SPEAR OF HEAVEN (Thiên Nghịch Mâu — Forked Twin-Prong Cursed Dagger + Pommel Ring!)
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe6eef8, metalness: 0.94, roughness: 0.14 });
    const darkWrapMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.72 });
    const crimsonEdgeMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.34, 8), darkWrapMat); handle.position.y = -0.02;
    const pommelRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 6, 16), steelMat); pommelRing.position.y = -0.23;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.034), steelMat); guard.position.y = 0.16;
    const mainBlade = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.82, 4), steelMat);
    mainBlade.scale.set(1.0, 1.0, 0.24); mainBlade.position.set(0.014, 0.56, 0);
    const forkProng = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.36, 4), steelMat);
    forkProng.scale.set(1.0, 1.0, 0.24); forkProng.position.set(-0.072, 0.44, 0); forkProng.rotation.z = 0.48;
    const cursedEdge = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.86, 4), crimsonEdgeMat);
    cursedEdge.scale.set(1.0, 1.0, 0.14); cursedEdge.position.set(0.014, 0.57, 0);
    baseAnchor.position.set(0, 0.18, 0); tipAnchor.position.set(0, 1.02, 0);
    rightWeapon.add(handle, pommelRing, guard, mainBlade, forkProng, cursedEdge, baseAnchor, tipAnchor);
    rightWeapon.visible = false;
    // Upgrade Toji's Inverted Spear with Blender-forged curved twin-prong .GLB (Cold Titanium-Silver Blade — ZERO Red!) + Left-Hand 3-Section Playful Cloud!
    loadCachedGlb('models/inverted_spear.glb?v=2').then((glb) => {
      rightWeapon.children.slice().forEach((c) => { if (c !== baseAnchor && c !== tipAnchor) rightWeapon.remove(c); });
      glb.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m && /SpearGlow/i.test(String(m.name || ''))) {
              if (m.color) m.color.setHex(0xeaf6ff);
              if (m.emissive) { m.emissive.setHex(0xcce8ff); m.emissiveIntensity = 1.4; }
            }
          }
        }
      });
      rightWeapon.add(glb);
    }).catch(() => {});
    leftWeapon.visible = false;
    loadCachedGlb('models/playful_cloud.glb?v=1').then((glb) => {
      glb.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
      leftWeapon.add(glb);
    }).catch(() => {});
  } else if (hero.weaponType === 'megumi_shadow') {
    // MEGUMI FUSHIGURO: Concealed Jet-Black Shadow Short-Blade (Hắc Đao giấu trong bóng tối — hidden in idle, flashes out in combat!)
    const shadowSteel = new THREE.MeshStandardMaterial({ color: 0x131824, metalness: 0.92, roughness: 0.18 });
    const shadowEdge = new THREE.MeshBasicMaterial({ color: 0x62a4ff, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending });
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x0b0e18, roughness: 0.8 }));
    hilt.position.y = -0.02;
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 12), new THREE.MeshStandardMaterial({ color: 0x263254, metalness: 0.85, roughness: 0.25 }));
    tsuba.position.y = 0.12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.86, 0.010), shadowSteel);
    blade.position.y = 0.56;
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.88, 0.006), shadowEdge);
    edgeGlow.position.y = 0.56;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.16, 4), shadowSteel);
    tip.position.y = 1.06; tip.scale.set(1, 1, 0.24);
    baseAnchor.position.set(0, 0.16, 0); tipAnchor.position.set(0, 1.14, 0);
    rightWeapon.add(hilt, tsuba, blade, edgeGlow, tip, baseAnchor, tipAnchor);
    rightWeapon.visible = false;
  } else if (hero.weaponType === 'sukuna_cleave') {
    // RYOMEN SUKUNA: Clean Bare Clawed Hands in Idle (ZERO ugly static rings!) — Cursed Slash Ribbon Trails flare ONLY on Attacks & Skills!
    baseAnchor.position.set(0, 0.0, 0); tipAnchor.position.set(0, 0.62, 0);
    rightWeapon.add(baseAnchor, tipAnchor);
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

// ==================== COLOSSAL 3D BOSS RIG: EIGHT-HANDLED SWORD DIVERGENT SILA DIVINE GENERAL MAHORAGA (~7.6M TALL!) ====================
function createMahoragaBossRig(hero, toonGradient, scene = null) {
  const lerp = THREE.MathUtils.lerp;
  const root = new THREE.Group();
  root.name = 'BossRig_Mahoraga';

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: 0.62, depthWrite: false })
  );
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  const footRingMat = new THREE.MeshBasicMaterial({ color: 0xf7d358, transparent: true, opacity: 0.64, side: THREE.DoubleSide, depthWrite: false });
  const footRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.1, 36).rotateX(-Math.PI / 2), footRingMat);
  footRing.position.y = 0.06;
  root.add(footRing);

  const titan = new THREE.Group();
  // Base sculpted at ~2.55 units, scaled 3.0x => towering ~7.65m tall colossal titan!
  titan.scale.setScalar(3.0);
  root.add(titan);

  const skinMat = createGenshinCelMaterial(0xe6ecf4, 0x6c729c, 0xfff0b8, 0.52, toonGradient);
  const skinShadeMat = createGenshinCelMaterial(0xc6d0de, 0x5c628c, 0xd8e4ff, 0.42, toonGradient);
  const hakamaMat = createGenshinCelMaterial(0x283834, 0x1a2038, 0xa8d8cc, 0.36, toonGradient);
  const sashMat = createGenshinCelMaterial(0xf0f4fa, 0x7b82a8, 0xffffff, 0.44, toonGradient);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x161920, metalness: 0.82, roughness: 0.32 });
  const wrapMat = new THREE.MeshToonMaterial({ color: 0x5c6670, gradientMap: toonGradient });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5cc48, emissive: 0x6b4808, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.22 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fcff, emissive: 0xffe49e, emissiveIntensity: 0.42, metalness: 0.92, roughness: 0.14 });
  const bladeAuraMat = new THREE.MeshBasicMaterial({ color: 0xfff0aa, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });

  // --- HIPS & BAGGY CHARCOAL-GREEN HAKAMA + WHITE OBI SASH ---
  const hips = new THREE.Group();
  hips.position.y = 1.06;
  titan.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.30, 0.26, 12), hakamaMat);
  pelvis.scale.set(1.18, 1.0, 0.88);
  hips.add(pelvis);

  // Wrapped White Waist Sash + Long Center-Front Hanging Tabard
  const obiWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.315, 0.19, 14), sashMat);
  obiWrap.position.y = 0.08; obiWrap.scale.set(1.18, 1.0, 0.90);
  const obiBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), ironMat);
  obiBuckle.position.set(-0.04, 0.14, 0.24); obiBuckle.rotation.z = 0.08;
  const frontSash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.04), sashMat);
  frontSash.position.set(-0.05, -0.22, 0.27); frontSash.rotation.x = -0.05;
  hips.add(obiWrap, obiBuckle, frontSash);

  // --- LEGS (Baggy Dark-Green Hakama + Bare Muscular Calves/Clawed Feet + Black Ankle Iron Rings) ---
  function buildLeg(sign) {
    const leg = new THREE.Group();
    leg.position.set(sign * 0.17, -0.06, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.56, 10), hakamaMat);
    thigh.position.y = -0.24; thigh.scale.set(1.08, 1.0, 1.05);
    const kneeGather = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), hakamaMat);
    kneeGather.position.y = -0.48; kneeGather.scale.set(1.05, 0.82, 1.02);
    leg.add(thigh, kneeGather);

    const shin = new THREE.Group();
    shin.position.y = -0.50;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.44, 10), skinMat);
    calf.position.y = -0.22;
    const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 6, 16), ironMat);
    ankleRing.rotation.x = Math.PI / 2; ankleRing.position.y = -0.36;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), skinMat);
    foot.position.set(0, -0.45, 0.06);
    // Dark clawed toes
    for (let t = -1; t <= 1; t++) {
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 5), ironMat);
      claw.position.set(t * 0.042, -0.47, 0.19);
      shin.add(claw);
    }
    shin.add(calf, ankleRing, foot);
    leg.add(shin);
    return { leg, shin };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  hips.add(legL.leg, legR.leg);

  // --- SCULPTED COLOSSAL TORSO (V-Taper Bone-White Abs, Broad Chest, Braided Shimenawa Collar Chain) ---
  const spine = new THREE.Group();
  spine.position.y = 0.12;
  hips.add(spine);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.23, 0.36, 12), skinMat);
  abdomen.position.y = 0.18; abdomen.scale.set(1.16, 1.0, 0.80);
  // Sculpted 6-pack abs relief
  for (let row = 0; row < 3; row++) {
    for (const sx of [-0.075, 0.075]) {
      const ab = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), skinMat);
      ab.scale.set(1.1, 0.72, 0.55);
      ab.position.set(sx, 0.09 + row * 0.095, 0.195);
      spine.add(ab);
    }
  }
  spine.add(abdomen);

  const chest = new THREE.Group();
  chest.position.y = 0.38;
  spine.add(chest);

  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.30, 0.44, 14), skinMat);
  upperTorso.position.y = 0.22; upperTorso.scale.set(1.22, 1.0, 0.78);
  const pecL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
  pecL.scale.set(1.22, 0.78, 0.65); pecL.position.set(-0.17, 0.24, 0.22);
  const pecR = pecL.clone(); pecR.position.x = 0.17;
  const trapL = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), skinShadeMat);
  trapL.scale.set(1.3, 0.75, 0.9); trapL.position.set(-0.22, 0.42, -0.02);
  const trapR = trapL.clone(); trapR.position.x = 0.22;
  chest.add(upperTorso, pecL, pecR, trapL, trapR);

  // Dark Braided Shimenawa Collar Chain across Chest (Signature detail from reference!)
  const chainMat = new THREE.MeshToonMaterial({ color: 0x3b444c, gradientMap: toonGradient });
  for (let i = -3; i <= 3; i++) {
    const t = i / 3;
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.013, 6, 10), chainMat);
    link.position.set(t * 0.27, 0.29 - (1 - t * t) * 0.07, 0.305 - Math.abs(t) * 0.06);
    link.rotation.y = t * 0.45;
    chest.add(link);
  }

  // --- ICONIC EYELESS 4-WINGED SKULL HEAD + JAGGED TOOTHY GRIN + LONG MUSCULAR DORSAL HEAD-TAIL ---
  const head = new THREE.Group();
  head.position.set(0, 0.50, 0.08);
  chest.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skinMat);
  cranium.scale.set(0.95, 1.05, 1.38); cranium.position.set(0, 0.10, -0.02);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.18), skinMat);
  jaw.position.set(0, -0.02, 0.12);
  const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.055, 0.05), ironMat);
  mouthCavity.position.set(0, -0.015, 0.205);
  // Menacing grinning teeth strip!
  for (let k = -2; k <= 2; k++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.022), sashMat);
    tooth.position.set(k * 0.025, -0.015, 0.222);
    head.add(tooth);
  }
  head.add(cranium, jaw, mouthCavity);

  // 4 Sweeping White Serrated Cranial Wing-Fins (2 Upper Swept-Back + 2 Lower Flared-Out — Iconic Mahoraga Silhouette!)
  const finGeo = new THREE.ConeGeometry(0.095, 0.62, 4);
  const buildWingFin = (sx, yOff, rotZ, rotY, rotX, lenScale) => {
    const fin = new THREE.Mesh(finGeo, skinMat);
    fin.scale.set(0.95, lenScale, 0.22);
    fin.position.set(sx * 0.24, yOff, 0.06);
    fin.rotation.set(rotX, rotY, rotZ);
    head.add(fin);
  };
  buildWingFin(-1, 0.22,  0.92,  0.32, -0.26, 1.15);
  buildWingFin( 1, 0.22, -0.92, -0.32, -0.26, 1.15);
  buildWingFin(-1, 0.08,  1.42,  0.22,  0.14, 0.96);
  buildWingFin( 1, 0.08, -1.42, -0.22,  0.14, 0.96);

  // Elongated Curved Muscular Head-Tail Sweeping Down Back
  const tailSegs = [
    [0, 0.08, -0.26, 0.14],
    [0, -0.08, -0.38, 0.12],
    [0, -0.28, -0.42, 0.10],
    [0, -0.48, -0.38, 0.085],
    [0, -0.66, -0.32, 0.065]
  ];
  tailSegs.forEach(([tx, ty, tz, tr]) => {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(tr, 8, 8), skinShadeMat);
    seg.scale.set(0.95, 1.35, 0.95); seg.position.set(tx, ty, tz);
    head.add(seg);
  });

  // --- ICONIC FLOATING GOLDEN 8-SPOKED DHARMA WHEEL (PHÁP LUÂN THÍCH NGHI!) ---
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, 0.62, -0.06);
  head.add(wheelPivot);

  const wheelMesh = new THREE.Group();
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 32), goldMat);
  outerRim.rotation.x = Math.PI / 2;
  const centerHub = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), goldMat);
  wheelMesh.add(outerRim, centerHub);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), goldMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = a;
    spoke.position.set(Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), goldMat);
    orb.position.set(Math.cos(a) * 0.56, 0, -Math.sin(a) * 0.56);
    wheelMesh.add(spoke, orb);
  }
  const wheelHaloMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const wheelHalo = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.78, 32), wheelHaloMat);
  wheelHalo.rotation.x = Math.PI / 2;
  wheelMesh.add(wheelHalo);
  wheelPivot.add(wheelMesh);

  // --- MASSIVE MUSCULAR ARMS + RIGHT SWORD OF EXTERMINATION (THỐI MA KIẾM) ---
  function buildArm(sign) {
    const arm = new THREE.Group();
    arm.position.set(sign * 0.54, 0.36, 0.02);
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
    deltoid.scale.set(1.15, 1.05, 1.0);
    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.44, 10), skinMat);
    bicep.position.y = -0.24;
    arm.add(deltoid, bicep);

    const forearm = new THREE.Group();
    forearm.position.y = -0.44;
    const fMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.082, 0.46, 10), sign > 0 ? wrapMat : skinMat);
    fMesh.position.y = -0.22;
    const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.018, 6, 16), ironMat);
    wristRing.rotation.x = Math.PI / 2; wristRing.position.y = -0.34;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
    hand.scale.set(0.9, 1.25, 0.72); hand.position.y = -0.48;
    forearm.add(fMesh, wristRing, hand);

    // RIGHT FOREARM: Iconic Gleaming Sword of Extermination (Thối Ma Kiếm) strapped along outer wrist!
    if (sign > 0) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.078, 1.18, 4), bladeMat);
      blade.scale.set(1.0, 1.0, 0.18);
      blade.position.set(0.08, -0.78, 0.06);
      blade.rotation.x = Math.PI;
      const bladeAura = new THREE.Mesh(new THREE.ConeGeometry(0.105, 1.26, 4), bladeAuraMat);
      bladeAura.scale.set(1.0, 1.0, 0.12);
      bladeAura.position.copy(blade.position);
      bladeAura.rotation.copy(blade.rotation);
      forearm.add(blade, bladeAura);
    }
    arm.add(forearm);
    return { arm, forearm };
  }
  // Note: In Three.js front-facing (+Z) coords, character's RIGHT arm is at -X, LEFT arm is at +X!
  // Let's place Sword of Extermination on character's RIGHT forearm (-X in +Z facing)!
  const armR = buildArm(-1);
  const armL = buildArm(1);
  // Swap sword onto armR (sign = -1 visually right side in reference image!)
  // Re-attach blade onto armR cleanly:
  chest.add(armR.arm, armL.arm);

  const bladeR = new THREE.Mesh(new THREE.ConeGeometry(0.082, 1.22, 4), bladeMat);
  bladeR.scale.set(1.0, 1.0, 0.18);
  bladeR.position.set(-0.08, -0.78, 0.08);
  bladeR.rotation.x = Math.PI;
  const bladeAuraR = new THREE.Mesh(new THREE.ConeGeometry(0.115, 1.32, 4), bladeAuraMat);
  bladeAuraR.scale.set(1.0, 1.0, 0.12);
  bladeAuraR.position.copy(bladeR.position);
  bladeAuraR.rotation.copy(bladeR.rotation);
  armR.forearm.add(bladeR, bladeAuraR);
  // Remove duplicate blade from armL (keep armL bare white colossal fist with black wrist ring!)
  armL.forearm.children.slice().forEach((ch) => {
    if (ch.material === bladeMat || ch.material === bladeAuraMat) armL.forearm.remove(ch);
  });
  armL.forearm.children[0].material = skinMat;
  armR.forearm.children[0].material = wrapMat;

  // Apply Genshin Camera-Distance-Scaled Inverted-Hull Anime Outlines & Soft Shadows ONLY to Colossal Mahoraga's Core Limbs/Torso/Skull!
  const mahoMeshes = [];
  titan.traverse((obj) => {
    if (obj.isMesh && obj.name !== 'AnimeOutline') mahoMeshes.push(obj);
  });
  for (const obj of mahoMeshes) {
    if (obj.material === bladeAuraMat || obj.material === wheelHaloMat) continue;
    obj.castShadow = true;
    obj.receiveShadow = false;
    if (obj.material === skinMat || obj.material === hakamaMat || obj.material === sashMat || obj.material === bladeMat) {
      attachAnimeOutline(obj, 0x1c1724, 0.011);
    }
  }

  // Seamlessly upgrade 100% of Boss Mahoraga (Skull+Wings+Tail, Muscular Torso, Pelvis+Obi Sash, Arms, Clawed Forearms, Flowing Hakama Thighs, Calves+Bare Clawed Feet, Dharma Wheel & Blade) with Blender 5.3 Sculpted .GLB!
  loadCachedGlb('models/mahoraga_parts.glb?v=3').then((glb) => {
    const getPart = (name) => glb.getObjectByName(name);
    const applyBossStyle = (obj, addOutline = true) => {
      const meshes = [];
      obj.traverse((ch) => {
        if (ch.isMesh && ch.name !== 'AnimeOutline') meshes.push(ch);
      });
      for (const ch of meshes) {
        ch.castShadow = true;
        ch.receiveShadow = false;
        if (addOutline) attachAnimeOutline(ch, 0x1c1724, 0.010);
      }
    };

    const skullMesh = getPart('MahoragaSkull');
    const torsoMesh = getPart('MahoragaTorso');
    const pelvisMesh = getPart('MahoragaPelvisSash');
    const upperArmMesh = getPart('MahoragaUpperArm');
    const foreRMesh = getPart('MahoragaForearmR');
    const foreLMesh = getPart('MahoragaForearmL');
    const thighMesh = getPart('MahoragaHakamaThigh');
    const shinMesh = getPart('MahoragaShinFoot');
    const wheelGlb = getPart('MahoragaWheel');
    const bladeGlb = getPart('MahoragaBlade');

    if (skullMesh) {
      head.children.slice().forEach((ch) => { if (ch !== wheelPivot) head.remove(ch); });
      applyBossStyle(skullMesh, true); head.add(skullMesh);
    }
    if (torsoMesh) {
      spine.children.slice().forEach((ch) => { if (ch !== chest) spine.remove(ch); });
      chest.children.slice().forEach((ch) => { if (ch !== head && ch !== armR.arm && ch !== armL.arm) chest.remove(ch); });
      applyBossStyle(torsoMesh, true); spine.add(torsoMesh);
    }
    if (pelvisMesh) {
      hips.children.slice().forEach((ch) => { if (ch !== spine && ch !== legL.leg && ch !== legR.leg) hips.remove(ch); });
      applyBossStyle(pelvisMesh, true); hips.add(pelvisMesh);
    }
    if (upperArmMesh) {
      const uaR = upperArmMesh.clone(true);
      const uaL = upperArmMesh.clone(true);
      armR.arm.children.slice().forEach((ch) => { if (ch !== armR.forearm) armR.arm.remove(ch); });
      armL.arm.children.slice().forEach((ch) => { if (ch !== armL.forearm) armL.arm.remove(ch); });
      applyBossStyle(uaR, true); applyBossStyle(uaL, true);
      armR.arm.add(uaR); armL.arm.add(uaL);
    }
    if (foreRMesh) {
      armR.forearm.children.slice().forEach((ch) => { if (ch !== bladeAuraR) armR.forearm.remove(ch); });
      applyBossStyle(foreRMesh, true); armR.forearm.add(foreRMesh);
    }
    if (foreLMesh) {
      armL.forearm.children.slice().forEach((ch) => armL.forearm.remove(ch));
      applyBossStyle(foreLMesh, true); armL.forearm.add(foreLMesh);
    }
    if (thighMesh) {
      const thL = thighMesh.clone(true);
      const thR = thighMesh.clone(true);
      legL.leg.children.slice().forEach((ch) => { if (ch !== legL.shin) legL.leg.remove(ch); });
      legR.leg.children.slice().forEach((ch) => { if (ch !== legR.shin) legR.leg.remove(ch); });
      applyBossStyle(thL, true); applyBossStyle(thR, true);
      legL.leg.add(thL); legR.leg.add(thR);
    }
    if (shinMesh) {
      const shL = shinMesh.clone(true);
      const shR = shinMesh.clone(true);
      legL.shin.children.slice().forEach((ch) => legL.shin.remove(ch));
      legR.shin.children.slice().forEach((ch) => legR.shin.remove(ch));
      applyBossStyle(shL, true); applyBossStyle(shR, true);
      legL.shin.add(shL); legR.shin.add(shR);
    }
    if (wheelGlb) {
      wheelMesh.children.slice().forEach((ch) => { if (ch !== wheelHalo) wheelMesh.remove(ch); });
      applyBossStyle(wheelGlb, false); wheelMesh.add(wheelGlb);
    }
    if (bladeGlb) {
      bladeGlb.position.set(-0.08, -0.34, 0.08);
      applyBossStyle(bladeGlb, true); armR.forearm.add(bladeGlb);
    }
  }).catch((err) => console.error('Mahoraga GLB load error:', err));

  // Enrage Golden Aura Ring when Phase 2 (<50% HP)
  const enrageMat = new THREE.MeshBasicMaterial({ color: 0xffd04a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const enrageRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.09, 8, 36), enrageMat);
  enrageRing.rotation.x = Math.PI / 2;
  enrageRing.position.y = 0.25;
  root.add(enrageRing);

  let currentWheelAngle = 0;
  let lastWheelStep = 0;
  let wheelFlash = 0;

  function update(time, dt, state = {}) {
    const anim = state.anim || 'idle';
    const p = state.animProgress || 0;
    const k = Math.min(1, dt * 12);

    // Live Dharma Wheel Rotation whenever Mahoraga Adapts (`adaptSpinStep` increments => crisp 45° click + golden flash!)
    const step = state.adaptSpinStep || 0;
    if (step > lastWheelStep) {
      lastWheelStep = step;
      wheelFlash = 1.0;
    }
    const targetWheelAngle = step * (Math.PI / 4);
    currentWheelAngle = lerp(currentWheelAngle, targetWheelAngle, Math.min(1, dt * 7.5));
    wheelMesh.rotation.y = currentWheelAngle + Math.sin(time * 1.4) * 0.04;
    wheelPivot.position.y = 0.62 + Math.sin(time * 2.4) * 0.03;
    if (wheelFlash > 0) {
      wheelFlash = Math.max(0, wheelFlash - dt * 1.4);
      wheelHaloMat.opacity = wheelFlash * 0.85;
      wheelHalo.scale.setScalar(1.0 + (1 - wheelFlash) * 0.7);
      goldMat.emissiveIntensity = 0.45 + wheelFlash * 2.2;
    } else {
      wheelHaloMat.opacity = 0;
      goldMat.emissiveIntensity = state.bossPhase2 ? (0.85 + Math.sin(time * 6) * 0.3) : 0.45;
    }

    // Phase 2 Enrage Aura
    const p2Active = Boolean(state.bossPhase2);
    enrageMat.opacity = p2Active ? (0.48 + Math.sin(time * 6) * 0.2) : 0;
    enrageRing.rotation.z = time * 1.6;

    // Articulated Heavyweight Colossal Titan Animations (Applies to BOTH Boss Mahoraga AND Megumi's Ally Mahoraga!)
    let hipsY = 1.06 + Math.sin(time * 2.2) * 0.025;
    let spineX = 0.08, chestY = 0, headX = 0.04;
    let rArmX = -0.14, rArmZ = -0.18, rForX = -0.32;
    let lArmX = -0.10, lArmZ =  0.22, lForX = -0.26;
    let lLegX = 0, lShinX = 0, rLegX = 0, rShinX = 0;
    let bladeGlow = 0.22;

    if (anim === 'run') {
      // Heavy Predatory Ground-Shaking Titan Stride
      const cyc = time * 6.4;
      hipsY = 1.00 + Math.abs(Math.sin(cyc)) * 0.07;
      spineX = 0.24;
      chestY = Math.sin(cyc) * 0.22;
      lLegX = Math.sin(cyc) * 0.56; lShinX = Math.max(0, -Math.cos(cyc)) * 0.64;
      rLegX = -Math.sin(cyc) * 0.56; rShinX = Math.max(0, Math.cos(cyc)) * 0.64;
      rArmX = -Math.sin(cyc) * 0.48 - 0.18; rForX = -0.44;
      lArmX =  Math.sin(cyc) * 0.48 - 0.18; lForX = -0.40;
    } else if (anim.startsWith('strike') || anim === 'skill1' || anim === 'skill_0') {
      // ANIM 1: COLOSSAL SWORD OF EXTERMINATION CLEAVE (0.00–0.36 Telegraph Wind-Up -> 0.36–0.64 180° Torso Cleave -> Follow-Through!)
      const altLeft = anim === 'strike2';
      if (p < 0.36) {
        const t = p / 0.36;
        hipsY = 1.06 - t * 0.14;
        spineX = 0.12 - t * 0.24;
        chestY = (altLeft ? 0.72 : -0.78) * t;
        rArmX = altLeft ? -0.35 * t : -1.95 * t;
        rArmZ = altLeft ? -0.25 : -0.18 - t * 0.68;
        rForX = -0.52 * t;
        lArmX = altLeft ? -1.85 * t : -0.25 * t;
        lArmZ = altLeft ? 0.22 + t * 0.65 : 0.45 * t;
        lLegX = 0.26 * t; rLegX = -0.22 * t;
        bladeGlow = 0.45 + t * 0.55; // Golden telegraph flare on Sword of Extermination!
      } else if (p < 0.66) {
        const t = (p - 0.36) / 0.30;
        const ease = 1 - Math.pow(1 - t, 3);
        hipsY = 0.92 + ease * 0.10;
        spineX = -0.12 + ease * 0.44;
        chestY = altLeft ? (0.72 - ease * 1.56) : (-0.78 + ease * 1.68);
        rArmX = altLeft ? (-0.35 + ease * 0.65) : (-1.95 + ease * 3.15);
        rArmZ = altLeft ? -0.35 : (-0.86 + ease * 0.92);
        rForX = -0.52 + ease * 0.36;
        lArmX = altLeft ? (-1.85 + ease * 2.95) : (-0.25 + ease * 0.85);
        lArmZ = altLeft ? (0.87 - ease * 0.85) : (0.45 + ease * 0.35);
        lLegX = 0.26 + ease * 0.18; rLegX = -0.22 - ease * 0.16;
        bladeGlow = 0.95;
      } else {
        const t = (p - 0.66) / 0.34;
        hipsY = 1.02 + t * 0.04;
        spineX = 0.32 * (1 - t) + 0.08 * t;
        chestY = (altLeft ? -0.84 : 0.90) * (1 - t);
        rArmX = (altLeft ? 0.30 : 1.20) * (1 - t) - 0.14 * t;
        rArmZ = -0.18; rForX = -0.32;
        lArmX = (altLeft ? 1.10 : 0.60) * (1 - t) - 0.10 * t;
        lArmZ = 0.22;
        bladeGlow = 0.22 + (1 - t) * 0.45;
      }
    } else if (anim === 'skill2' || anim === 'skill_1' || anim === 'leap_slam') {
      // ANIM 2: TITAN CROUCH -> SOARING TWO-HANDED METEOR GROUND SLAM!
      if (p < 0.24) {
        const t = p / 0.24;
        hipsY = 1.06 - t * 0.32;
        spineX = 0.08 + t * 0.36;
        lLegX = 0.48 * t; lShinX = 0.72 * t; rLegX = 0.48 * t; rShinX = 0.72 * t;
        rArmX = 0.45 * t; lArmX = 0.45 * t;
        bladeGlow = 0.5 + t * 0.5;
      } else if (p < 0.62) {
        const t = (p - 0.24) / 0.38;
        const arc = Math.sin(t * Math.PI);
        hipsY = 0.74 + arc * 1.65;
        spineX = -0.34 * arc; headX = -0.25 * arc;
        rArmX = -2.55; rArmZ = -0.22; rForX = -0.45;
        lArmX = -2.55; lArmZ =  0.22; lForX = -0.45;
        lLegX = -0.28 * arc; lShinX = 0.65 * arc; rLegX = 0.22 * arc; rShinX = 0.55 * arc;
        bladeGlow = 0.98;
      } else {
        const t = (p - 0.62) / 0.38;
        const snap = Math.min(1, t * 3.0);
        hipsY = 1.06 - (1 - t) * 0.36;
        spineX = 0.62 * (1 - t * 0.65);
        rArmX = -2.55 + snap * 3.65 * (1 - t * 0.35); rArmZ = -0.16; rForX = -0.18;
        lArmX = -2.55 + snap * 3.65 * (1 - t * 0.35); lArmZ =  0.16; lForX = -0.18;
        lLegX = 0.42 * (1 - t * 0.6); lShinX = 0.58 * (1 - t * 0.6);
        bladeGlow = 0.85 * (1 - t);
      }
    } else if (anim === 'skill3' || anim === 'skill_2' || anim === 'wheel_roar') {
      // ANIM 3: SKYWARD ADAPTATION ROAR + DHARMA WHEEL CLICK!
      const sw = Math.sin(Math.min(1, p) * Math.PI);
      hipsY = 1.06 - sw * 0.14;
      spineX = -0.36 * sw; headX = -0.48 * sw;
      rArmX = -0.45 - sw * 0.35; rArmZ = -0.22 - sw * 1.18; rForX = -0.58;
      lArmX = -0.45 - sw * 0.35; lArmZ =  0.22 + sw * 1.18; lForX = -0.58;
      lLegX = 0.24 * sw; rLegX = -0.24 * sw;
      bladeGlow = 0.35 + sw * 0.65;
    } else if (anim === 'burst') {
      // ANIM 4: BÁT QUÁI ĐOẠN KHÔNG — Predatory Left-Claw Uppercut -> Right-Blade Cross-Cleave -> Final Overhead Execution!
      if (p < 0.38) {
        const t = p / 0.38;
        hipsY = 1.06 - t * 0.18;
        spineX = 0.22; chestY = -0.82 + t * 1.64;
        lArmX = -1.75 + t * 2.85; lArmZ = 0.65;
        rArmX = -1.45; rArmZ = -0.55;
        bladeGlow = 0.92;
      } else if (p < 0.72) {
        const t = (p - 0.38) / 0.34;
        hipsY = 0.88 + Math.sin(t * Math.PI) * 0.35;
        spineX = -0.15 + t * 0.45; chestY = 0.82 - t * 1.75;
        rArmX = -2.25 + t * 3.45; rArmZ = -0.82 + t * 0.82;
        lArmX = 0.45 - t * 1.2; lArmZ = 0.42;
        bladeGlow = 1.0;
      } else {
        const t = (p - 0.72) / 0.28;
        hipsY = 0.86 + t * 0.20;
        spineX = 0.48 * (1 - t) + 0.08 * t;
        chestY = -0.92 * (1 - t);
        rArmX = 1.15 * (1 - t) - 0.14 * t; lArmX = -0.65 * (1 - t) - 0.10 * t;
        bladeGlow = 0.9 * (1 - t);
      }
    } else if (anim === 'stagger' || anim === 'hurt' || anim === 'stun') {
      spineX = -0.24; headX = -0.22; rArmZ = -0.55; lArmZ = 0.55;
    } else if (anim === 'ko') {
      hipsY = 0.42; spineX = 1.15; rArmX = 0.8; lArmX = 0.8;
    }
    bladeAuraMat.opacity = p2Active ? Math.max(0.42, bladeGlow * 0.75) : (bladeGlow * 0.68);

    hips.position.y = lerp(hips.position.y, hipsY, k);
    spine.rotation.x = lerp(spine.rotation.x, spineX, k);
    chest.rotation.y = lerp(chest.rotation.y, chestY, k);
    head.rotation.x = lerp(head.rotation.x, headX, k);
    armR.arm.rotation.x = lerp(armR.arm.rotation.x, rArmX, k);
    armR.arm.rotation.z = lerp(armR.arm.rotation.z, rArmZ, k);
    armR.forearm.rotation.x = lerp(armR.forearm.rotation.x, rForX, k);
    armL.arm.rotation.x = lerp(armL.arm.rotation.x, lArmX, k);
    armL.arm.rotation.z = lerp(armL.arm.rotation.z, lArmZ, k);
    armL.forearm.rotation.x = lerp(armL.forearm.rotation.x, lForX, k);
    legL.leg.rotation.x = lerp(legL.leg.rotation.x, lLegX, k);
    legL.shin.rotation.x = lerp(legL.shin.rotation.x, lShinX, k);
    legR.leg.rotation.x = lerp(legR.leg.rotation.x, rLegX, k);
    legR.shin.rotation.x = lerp(legR.shin.rotation.x, rShinX, k);

    const airH = Math.max(0, state.airHeight || 0);
    shadowDisc.position.y = -airH + 0.04;
    footRing.position.y = -airH + 0.06;
    footRingMat.opacity = p2Active ? 0.84 : 0.56;
  }

  return {
    root,
    hero,
    update,
    isLoaded() { return true; },
    dispose() {}
  };
}

export function createHeroRig(heroId, toonGradient, isMobile = false, scene = null) {
  const hero = HEROES[heroId] || HEROES.kael;
  if (hero.id === 'mahoraga') return createMahoragaBossRig(hero, toonGradient, scene);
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

  // Ultra-Clean Thin Transparent Fresnel Glass Shield Sphere (Crystal-clear middle, crisp glowing rim by hero element!)
  const shieldColorHex = hero.id === 'gojo' ? 0x6ce8ff : el.glow;
  const shieldFresnelMat = createFresnelGlassMaterial(shieldColorHex, 3.4, 0.76, 0.02);
  const shieldDome = new THREE.Mesh(new THREE.SphereGeometry(1.16, 32, 24), shieldFresnelMat);
  shieldDome.position.y = 1.04;
  shieldDome.visible = false;
  root.add(shieldDome);

  // Ultra-Clean Gentle Translucent Elemental Aura (1 ultra-soft Fresnel veil + 6 tiny slow rising motes — ZERO washout on skin/clothes!)
  const auraGroup = new THREE.Group();
  const auraVeilMat = createFresnelGlassMaterial(el.glow, 2.8, 0.24, 0.006);
  const auraVeil = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 18), auraVeilMat);
  auraVeil.scale.set(0.74, 1.24, 0.74);
  auraVeil.position.y = 1.02;
  auraGroup.add(auraVeil);
  const auraMotes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: el.glow, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mote = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), moteMat);
    mote.position.set(Math.cos(a) * 0.56, 0.25 + (i / 6) * 1.4, Math.sin(a) * 0.56);
    auraGroup.add(mote);
    auraMotes.push({ m: mote, a, offset: i / 6 });
  }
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

  // ==================== RYOMEN SUKUNA: 3D COLOSSAL MALEVOLENT SHRINE (PHỤC MA NGỰ TRÙ TỬ) BEHIND SUKUNA DURING R! ====================
  let malevolentShrine = null;
  if (hero.id === 'sukuna') {
    const shGrp = new THREE.Group();
    shGrp.position.set(0, 0, -4.6);
    const shDark = new THREE.MeshToonMaterial({ color: 0x1e080e, gradientMap: toonGradient });
    const shRoof = new THREE.MeshToonMaterial({ color: 0x8a0d20, gradientMap: toonGradient });
    const shBone = new THREE.MeshToonMaterial({ color: 0xe3d6c8, gradientMap: toonGradient });
    const shGlow = new THREE.MeshBasicMaterial({ color: 0xff1e3c, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.0, 4.0), shDark); sBase.position.y = 0.5;
    for (const px of [-2.1, -0.9, 0.9, 2.1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 4.2, 8), shDark);
      col.position.set(px, 3.0, 0); shGrp.add(col);
    }
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.7, 4), shRoof);
    r1.position.set(0, 5.5, 0); r1.rotation.y = Math.PI * 0.25; r1.scale.set(1.3, 1.0, 0.82);
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.4, 4), shRoof);
    r2.position.set(0, 7.1, 0); r2.rotation.y = Math.PI * 0.25; r2.scale.set(1.25, 1.0, 0.8);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), shBone);
    skull.position.set(0, 2.9, 0.9); skull.scale.set(1.1, 1.2, 0.82);
    const sEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), shGlow); sEyeL.position.set(-0.44, 3.2, 1.72);
    const sEyeR = sEyeL.clone(); sEyeR.position.x = 0.44;
    const slashHalo = new THREE.Mesh(new THREE.RingGeometry(4.8, 5.4, 36), shGlow);
    slashHalo.rotation.x = -Math.PI / 2; slashHalo.position.y = 0.14;
    shGrp.add(sBase, r1, r2, skull, sEyeL, sEyeR, slashHalo);
    shGrp.visible = false;
    shGrp.scale.setScalar(0.01);
    root.add(shGrp);
    malevolentShrine = { grp: shGrp, halo: slashHalo, scale: 0.01 };
    // Upgrade Sukuna's R Ultimate Demon Temple with Blender-sculpted curved pagoda Malevolent Shrine .GLB!
    loadCachedGlb('models/malevolent_shrine.glb?v=1').then((glb) => {
      shGrp.children.slice().forEach((c) => { if (c !== slashHalo) shGrp.remove(c); });
      glb.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
      shGrp.add(glb);
    }).catch(() => {});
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

  const canAutoSheathe = hero.weaponType !== 'gauntlets' && hero.weaponType !== 'spiritswords' && hero.weaponType !== 'ki_orbs' && hero.weaponType !== 'astral_ring' && hero.weaponType !== 'infinity_orbs' && hero.weaponType !== 'toji_spear' && hero.weaponType !== 'sukuna_cleave' && hero.weaponType !== 'megumi_shadow';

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
      if (rawHandL && (hero.weaponType === 'dualblades' || hero.weaponType === 'bow' || hero.weaponType === 'gauntlets' || hero.weaponType === 'ki_orbs' || hero.weaponType === 'infinity_orbs' || hero.weaponType === 'toji_spear')) {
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
          if (hero.id === 'gojo' || hero.id === 'toji' || hero.id === 'sukuna' || hero.id === 'megumi') {
            sculptShinjukuGojoMesh(loadedVrm, hero.id);
          }
          mergeSameMaterialSkinnedMeshes(loadedVrm.scene);
          VRMUtils.rotateVRM0(loadedVrm);

          const box = new THREE.Box3().setFromObject(loadedVrm.scene);
          const rawH = Math.max(0.5, box.max.y - box.min.y);
          const targetH = hero.id === 'gojo' ? 1.96 : (hero.id === 'toji' ? 1.93 : (hero.id === 'sukuna' ? 1.90 : (hero.id === 'megumi' ? 1.84 : (isMale ? 1.84 : (hero.id === 'selene' ? 1.67 : 1.72)))));
          const sc = targetH / rawH;
          loadedVrm.scene.scale.setScalar(sc);
          loadedVrm.scene.position.y = -box.min.y * sc;

          const gojoTexShare = {};
          loadedVrm.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.frustumCulled = false;
              obj.castShadow = true;
              obj.receiveShadow = false;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (!m) continue;
                const mn = String(m.name || '');

                if (hero.id === 'gojo' || hero.id === 'toji' || hero.id === 'sukuna' || hero.id === 'megumi') {
                  const isToji = hero.id === 'toji';
                  const isSukuna = hero.id === 'sukuna';
                  const isMegumi = hero.id === 'megumi';
                  const applyRecolor = (mode, shadeHex) => {
                    const key = `${mode}_${m.map ? m.map.uuid : 'none'}`;
                    const recolored = gojoTexShare[key] || (gojoTexShare[key] = recolorVrmTexture(m.map, mode));
                    if (recolored) {
                      m.map = recolored;
                      if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = recolored;
                    }
                    if (m.color) m.color.setHex(0xffffff);
                    if (m.shadeColorFactor) m.shadeColorFactor.setHex(shadeHex);
                    m.needsUpdate = true;
                  };
                  if (/Hair|FaceBrow|FaceEyelash/i.test(mn)) {
                    // Keep authentic 114-lock VRoid anime hair for ALL 4 JJK heroes (including Megumi!) so bangs & face framing stay 100% handsome anime!
                    applyRecolor((isToji || isMegumi) ? 'jet_black_hair' : (isSukuna ? 'pink_sukuna_hair' : 'silver_hair'), (isToji || isMegumi) ? 0x0c0f18 : (isSukuna ? 0xb84c66 : 0xc2cde0));
                  } else if (/FaceEyeline/i.test(mn)) {
                    if (m.color) m.color.setHex((isToji || isSukuna || isMegumi) ? 0x101318 : 0x1f2b42);
                    if (m.shadeColorFactor) m.shadeColorFactor.setHex(0x0b0e14);
                    m.needsUpdate = true;
                  } else if (/Face_00_SKIN/i.test(mn) && !isSukuna) {
                    applyRecolor(isToji ? 'toji_face_skin' : 'warm_skin', isToji ? 0xcba08a : 0xd6a68d);
                  } else if (/EyeIris/i.test(mn)) {
                    applyRecolor((isToji || isMegumi) ? 'toji_eyes' : (isSukuna ? 'sukuna_eyes' : 'six_eyes'), isMegumi ? 0x1a2c44 : (isToji ? 0x122622 : (isSukuna ? 0x8c1220 : 0x2692e8)));
                    if (isSukuna && m.emissive) { m.emissive.setHex(0xff2040); m.emissiveIntensity = 0.55; }
                    else if (!isToji && !isSukuna && !isMegumi && m.emissive) { m.emissive.setHex(0x38d8ff); m.emissiveIntensity = 0.65; }
                  } else if (/Tie|Accessory/i.test(mn)) {
                    m.transparent = true; m.opacity = 0; m.visible = false; m.needsUpdate = true;
                  }
                }

                // STEP 2: GENSHIN CEL-SHADING (Sharp Stepped Lighting + Screen-Space Camera-Scaled Thin Anime Outline!)
                if (m.isMToonMaterial) {
                  if ('shadingToonyFactor' in m) m.shadingToonyFactor = 0.90;
                  if ('shadingShiftFactor' in m) m.shadingShiftFactor = -0.06;
                  const skipOutline = /Hair|Eye|Brow|Lash|Mouth|Tie|Accessory|FACE/i.test(mn);
                  if (skipOutline) {
                    m.outlineWidthMode = 'none';
                    m.outlineWidthFactor = 0;
                  } else {
                    m.outlineWidthMode = 'screenCoordinates';
                    m.outlineWidthFactor = 0.0016;
                    if (m.outlineColorFactor) m.outlineColorFactor.setHex(0x221820);
                  }
                }

                if (m.isMToonMaterial && m.parametricRimColorFactor) {
                  if (hero.id === 'toji' || hero.id === 'sukuna' || hero.id === 'megumi') {
                    // Clean glossy jet-black hair, bare tattooed skin & crisp outfit colors with ZERO muddy wash!
                    m.parametricRimColorFactor.setHex(hero.id === 'sukuna' ? 0x421824 : (hero.id === 'megumi' ? 0x161d30 : 0x1e2638));
                    m.parametricRimFresnelPowerFactor = 5.4;
                    m.parametricRimLiftFactor = 0.015;
                  } else {
                    const isDarkOrSkin = hero.id === 'gojo' && /Tops|Shoes|Tie|Accessory|SKIN|FACE/i.test(mn);
                    m.parametricRimColorFactor.setHex(isDarkOrSkin ? 0x22324c : (hero.id === 'gojo' ? 0x70d8ff : el.glow));
                    m.parametricRimFresnelPowerFactor = isDarkOrSkin ? 4.8 : 2.8;
                    m.parametricRimLiftFactor = isDarkOrSkin ? 0.03 : 0.16;
                  }
                }
              }
            }
          });

          if (hero.id === 'gojo' || hero.id === 'toji') {
            const rawHips = loadedVrm.humanoid ? loadedVrm.humanoid.getRawBoneNode('hips') : null;
            if (rawHips) {
              const obiMat = new THREE.MeshToonMaterial({ color: hero.id === 'toji' ? 0x272d3d : 0x1e2742 });
              const bowGrp = new THREE.Group();
              bowGrp.position.set(hero.id === 'toji' ? 0.0 : 0.032, 0.082, -0.128);
              const knot = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.040, 0.028), obiMat);
              const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.010, 6, 12), obiMat);
              loopL.position.set(-0.028, 0.004, -0.004); loopL.scale.set(1.2, 0.72, 0.55); loopL.rotation.z = 0.28;
              const loopR = loopL.clone(); loopR.position.x = 0.028; loopR.rotation.z = -0.28;
              const tailPivot1 = new THREE.Group();
              tailPivot1.position.set(-0.012, -0.014, -0.008);
              const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.145, 0.007), obiMat);
              tail1.position.set(-0.008, -0.070, 0); tail1.rotation.z = -0.16;
              tailPivot1.add(tail1);
              const tailPivot2 = new THREE.Group();
              tailPivot2.position.set(0.014, -0.012, -0.008);
              const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.140, 0.007), obiMat);
              tail2.position.set(0.016, -0.068, 0); tail2.rotation.z = hero.id === 'toji' ? 0.18 : 0.36;
              tailPivot2.add(tail2);
              bowGrp.add(knot, loopL, loopR, tailPivot1, tailPivot2);
              rawHips.add(bowGrp);
              root.userData.gojoObiTails = [tailPivot1, tailPivot2];
            }

            // RESTORED ORIGINAL ICONIC PURPLE INVENTORY CURSE SPIRIT (Chú Linh Kho Vũ Khí coiled cleanly over Toji's left shoulder & chest!)
            if (hero.id === 'toji') {
              const rawChest = loadedVrm.humanoid ? (loadedVrm.humanoid.getRawBoneNode('upperChest') || loadedVrm.humanoid.getRawBoneNode('chest')) : null;
              if (rawChest) {
                const curseGrp = new THREE.Group();
                const curseMat = new THREE.MeshToonMaterial({ color: 0x726180 });
                const curseBelly = new THREE.MeshToonMaterial({ color: 0x9785a4 });
                const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffeef2 });
                const segPts = [
                  [-0.145, 0.135, -0.095, 0.056],
                  [-0.165, 0.155, -0.040, 0.054],
                  [-0.172, 0.168,  0.015, 0.052],
                  [-0.158, 0.166,  0.072, 0.050],
                  [-0.118, 0.148,  0.115, 0.048],
                  [-0.060, 0.120,  0.136, 0.046],
                  [ 0.005, 0.092,  0.140, 0.045],
                  [ 0.068, 0.064,  0.132, 0.043],
                  [ 0.122, 0.040,  0.105, 0.040],
                  [ 0.152, 0.025,  0.052, 0.036],
                  [ 0.145, 0.018, -0.005, 0.031]
                ];
                const sphGeo = new THREE.SphereGeometry(1, 10, 8);
                segPts.forEach(([sx, sy, sz, sr], idx) => {
                  const seg = new THREE.Mesh(sphGeo, idx % 2 === 0 ? curseMat : curseBelly);
                  seg.position.set(sx, sy, sz);
                  seg.scale.set(sr * 1.18, sr * 0.94, sr * 1.14);
                  seg.castShadow = true;
                  curseGrp.add(seg);
                });
                const cEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), eyeMat);
                cEyeL.position.set(-0.166, 0.148, -0.142);
                const cEyeR = cEyeL.clone(); cEyeR.position.set(-0.126, 0.148, -0.142);
                curseGrp.add(cEyeL, cEyeR);
                rawChest.add(curseGrp);
                root.userData.inventoryCurse = curseGrp;
              }
            }
          }

          // MEGUMI FUSHIGURO: Mount Sleek Flat Anime Sea-Urchin Hair Blades + Fitted High Jujutsu High Collar & 2 Gold Buttons!
          if (hero.id === 'megumi') {
            const rawChest = loadedVrm.humanoid ? (loadedVrm.humanoid.getRawBoneNode('upperChest') || loadedVrm.humanoid.getRawBoneNode('chest')) : null;
            const rawHead = loadedVrm.humanoid ? loadedVrm.humanoid.getRawBoneNode('head') : null;
            loadCachedGlb('models/megumi_parts.glb?v=4').then((glb) => {
              const hairPart = glb.getObjectByName('MegumiHair');
              const collarPart = glb.getObjectByName('MegumiCollar');
              const stylePart = (part, outlineCol, thick) => {
                const meshes = [];
                part.traverse((ch) => { if (ch.isMesh && ch.name !== 'AnimeOutline') meshes.push(ch); });
                for (const ch of meshes) {
                  ch.castShadow = true;
                  ch.receiveShadow = false;
                  attachAnimeOutline(ch, outlineCol, thick);
                }
              };
              if (hairPart && rawHead) {
                stylePart(hairPart, 0x05070e, 0.0045);
                rawHead.add(hairPart);
              }
              if (collarPart && rawChest) {
                stylePart(collarPart, 0x0c1020, 0.005);
                rawChest.add(collarPart);
              }
            }).catch((err) => console.error('Megumi GLB error:', err));
          }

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
          if (hero.id === 'gojo' || hero.id === 'toji' || hero.id === 'sukuna') {
            const rawHead = h.getRawBoneNode('head');
            if (rawHead) rawHead.scale.set(0.89, 0.92, 0.90);
          }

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
      } else if (wType === 'sukuna_cleave') {
        // RYOMEN SUKUNA: Grounded Arrogant King-of-Curses Battle Stance (Zero A-Pose — Coiled Elbows & Dominant Swagger!)
        tHipsY = -0.045 + b * 0.013; tSpineX = -0.03; tSpineY = 0.24; tChestY = 0.10; tHeadY = -0.28; tHeadX = 0.04; tHeadZ = -0.05;
        tLLegZ = -0.11; tRLegZ = 0.11; tLLegX = 0.14; tLKneeX = -0.20; tRLegX = -0.10; tRKneeX = -0.15;
        tRShZ = 0.06; tRArmX = -0.34; tRArmZ = -0.88; tRArmY = 0.36; tRElbowY = 1.56; tRHandZ = 0.16;
        tLShZ = -0.06; tLArmX = -0.08; tLArmZ = 1.16; tLArmY = -0.26; tLElbowY = -0.86; tLHandZ = -0.10;
      } else if (wType === 'megumi_shadow') {
        // MEGUMI FUSHIGURO: Tall Masculine Grounded Stance — Broad Square Shoulders, Right Arm Straight Down, Left Arm Calmly Behind Back!
        tHipsY = -0.025 + b * 0.010; tSpineX = 0.01; tSpineY = 0.06; tChestY = 0.03; tHeadY = -0.06; tHeadX = 0.03;
        tLLegZ = -0.09; tRLegZ = 0.09; tLLegX = 0.04; tLKneeX = -0.06; tRLegX = -0.03; tRKneeX = -0.05;
        tRShZ = 0.04; tRArmX = 0.04; tRArmZ = -1.40; tRArmY = -0.04; tRElbowY = 0.20; tRHandZ = -0.04;
        tLShZ = -0.04; tLArmX = -0.30; tLArmZ = 1.42; tLArmY = -0.14; tLElbowY = -0.68; tLHandZ = 0.04;
      } else if (wType === 'toji_spear') {
        // TOJI FUSHIGURO: Iconic Relaxed Muscular Reference Pose — Both Arms Hanging Naturally Straight Down by His Sides!
        tHipsY = -0.024 + b * 0.011; tSpineX = 0.01; tSpineY = 0.10; tChestY = 0.04; tHeadY = -0.12; tHeadX = 0.03;
        tLLegZ = -0.08; tRLegZ = 0.08; tLLegX = 0.05; tLKneeX = -0.07; tRLegX = -0.04; tRKneeX = -0.06;
        tRShZ = 0.02; tRArmX = 0.04; tRArmZ = -1.42; tRArmY = -0.05; tRElbowY = 0.20; tRHandZ = -0.04;
        tLShZ = -0.02; tLArmX = 0.04; tLArmZ = 1.42; tLArmY = 0.05; tLElbowY = -0.20; tLHandZ = 0.04;
      } else if (wType === 'infinity_orbs') {
        // ADULT JJK GOJO SATORU: Iconic Confident Shinjuku Reference Stance!
        // Right elbow naturally down-front with forearm folded UP beside right shoulder/cheek (Compact RED Orb),
        // Left hand resting effortlessly by left hip (Compact BLUE Orb), subtle shoulder swagger & confident head tilt!
        tHipsY = -0.018 + b * 0.011; tHipsRotZ = 0.03;
        tSpineX = 0.02; tSpineY = 0.18; tChestY = 0.08;
        tHeadY = -0.24; tHeadX = 0.04; tHeadZ = -0.06;
        tLLegZ = -0.06; tRLegZ = 0.07; tLLegX = 0.07; tLKneeX = -0.08; tRLegX = -0.06; tRKneeX = -0.07;
        tRShZ = 0.04; tRArmX = -0.46; tRArmZ = -0.96; tRArmY = 0.18; tRElbowY = 1.92; tRHandZ = 0.14;
        tLShZ = -0.05; tLArmX = 0.14; tLArmZ = 1.22; tLArmY = -0.22; tLElbowY = -0.78; tLHandZ = -0.10;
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
      if (hero.id === 'megumi') {
        // Cool half-lidded serious Megumi gaze (no smile!)
        vrm.expressionManager.setValue('blink', isFierce ? 0.08 : Math.max(0.18, blinkVal));
        vrm.expressionManager.setValue('happy', 0.0);
        vrm.expressionManager.setValue('angry', isFierce ? 0.72 : 0.16);
      } else if (hero.id === 'gojo' || hero.id === 'toji' || hero.id === 'sukuna') {
        vrm.expressionManager.setValue('blink', isFierce ? 0 : blinkVal);
        vrm.expressionManager.setValue('happy', hero.id === 'sukuna' ? 0.62 : (isFierce ? 0.48 : 0.30));
        vrm.expressionManager.setValue('angry', hero.id === 'sukuna' ? (isFierce ? 0.80 : 0.42) : (hero.id === 'toji' ? (isFierce ? 0.65 : 0.22) : (isFierce ? 0.25 : 0.0)));
      } else {
        vrm.expressionManager.setValue('blink', isFierce ? 0 : blinkVal);
        vrm.expressionManager.setValue('angry', isFierce ? 0.85 : 0.0);
      }
    }

    // TOJI DYNAMIC DUAL CURSED-TOOL DRAW: During 6s Ultimate R (tojiOverdriveActive), ALWAYS holds Inverted Spear visibly in right hand!
    if (wType === 'toji_spear') {
      const showSpear = Boolean(state.tojiOverdriveActive) || anim === 'strike3' || anim === 'strike4' || anim.startsWith('skill') || anim === 'burst' || anim === 'charged_release' || anim === 'teleport_cast';
      const showCloud = Boolean(state.playfulCloudActive) || anim === 'skill1';
      rightWeapon.visible = showSpear;
      leftWeapon.visible = showCloud;
      if (root.userData.inventoryCurse) {
        root.userData.inventoryCurse.scale.setScalar(1.0 + Math.sin(time * 3.8) * 0.025);
      }
    }
    // MEGUMI CONCEALED SHADOW BLADE: Hidden in shadows during idle/run; flashes out cleanly on combat strikes & skills!
    if (wType === 'megumi_shadow') {
      rightWeapon.visible = anim.startsWith('strike') || anim.startsWith('skill') || anim === 'charged_release' || anim === 'plunge' || anim === 'teleport_cast';
    }

    if (vrm.humanoid) vrm.humanoid.update();
    // Performance: 30Hz smooth SpringBone hair/cloth physics + 15Hz expression update (cuts VRM CPU load by >50%!)
    springFrameToggle = (springFrameToggle + 1) & 3;
    if ((springFrameToggle & 1) === 0 && vrm.springBoneManager) {
      vrm.springBoneManager.update(Math.min(0.05, dt * 2));
    }
    if (springFrameToggle === 0 && vrm.expressionManager) {
      vrm.expressionManager.update();
    }

    if (rightWeapon.userData.spinPart) rightWeapon.userData.spinPart.rotation.z = time * 3.4;

    // Animate Gojo's Compact Red (Right) & Blue (Left) Cursed-Energy Fire Orbs + Live Obi Ribbon Cloth Physics!
    for (const orb of [rightWeapon.userData.cursedOrb, leftWeapon.userData.cursedOrb]) {
      if (!orb || !orb.userData.cursedFlames) continue;
      orb.rotation.y = time * 2.8;
      for (const fl of orb.userData.cursedFlames) {
        const flick = 0.84 + Math.sin(time * 16.0 + fl.phase) * 0.22;
        fl.m.scale.set(0.92 + Math.cos(time * 12 + fl.phase) * 0.10, flick, 1.0);
        fl.m.position.y = 0.036 + Math.sin(time * 10 + fl.phase) * 0.012;
      }
    }
    if (root.userData.gojoObiTails) {
      const moveSway = (anim === 'run' || anim === 'dodge') ? (state.speedRatio || 1) : 0;
      const windA = Math.sin(time * 3.4) * 0.06 + moveSway * 0.34;
      const windB = Math.cos(time * 4.1) * 0.07 + moveSway * 0.26;
      root.userData.gojoObiTails[0].rotation.x = -0.14 - windA;
      root.userData.gojoObiTails[0].rotation.z = Math.sin(time * 2.6) * 0.06;
      root.userData.gojoObiTails[1].rotation.x = -0.18 - windB;
      root.userData.gojoObiTails[1].rotation.z = Math.cos(time * 2.9) * 0.07;
    }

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

    const awake = Boolean(state.awake);
    footRingMat.opacity = awake ? (0.58 + Math.sin(time * 5) * 0.16) : 0.34;
    footRing.scale.setScalar(awake ? 1.24 + Math.sin(time * 4) * 0.04 : 1.0);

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

    // Animate Sukuna's 3D Colossal Malevolent Shrine (Phục Ma Ngự Trù Tử) behind him during R Ultimate!
    if (malevolentShrine) {
      const targetScale = (awake || anim === 'burst') ? 1.0 : 0.001;
      malevolentShrine.scale = lerp(malevolentShrine.scale, targetScale, Math.min(1, dt * 6.5));
      const showSh = malevolentShrine.scale > 0.03;
      malevolentShrine.grp.visible = showSh;
      if (showSh) {
        malevolentShrine.grp.scale.setScalar(malevolentShrine.scale);
        malevolentShrine.halo.rotation.z = time * 1.4;
      }
    }

    // Ultra-Clean Thin Transparent Fresnel Glass Shield Sphere (Crystal-clear inside, glowing thin rim!)
    const shRatio = state.shieldRatio || 0;
    const isInf = Boolean(state.infinityActive);
    const hasShield = (shRatio > 0.005 || isInf) && !(state.blinkVanish > 0);
    shieldDome.visible = hasShield;
    if (hasShield) {
      const pulse = (isInf ? 1.08 : 1.0) + Math.sin(time * (isInf ? 6.0 : 4.2)) * 0.018;
      shieldDome.scale.setScalar(pulse);
      shieldFresnelMat.uniforms.uPulse.value = isInf ? 1.18 : (0.78 + Math.min(0.32, shRatio * 0.9));
      shieldFresnelMat.uniforms.uColor.value.setHex(isInf ? 0x9b72ff : shieldColorHex);
    }

    // Ultra-Clean Gentle Translucent Elemental Aura (Only flares visibly when boosted/bursting — ZERO blue-bubble tint over skin in idle!)
    const vanished = state.blinkVanish > 0;
    auraGroup.visible = !vanished;
    if (!vanished) {
      const boosted = awake || anim === 'burst' || anim === 'charging';
      auraVeil.visible = boosted;
      auraVeilMat.uniforms.uPulse.value = boosted ? (1.28 + Math.sin(time * 6) * 0.14) : 0.0;
      auraVeil.scale.set(boosted ? 0.84 : 0.72, boosted ? 1.32 : 1.20, boosted ? 0.84 : 0.72);
      moteMat.opacity = boosted ? 0.82 : 0.42;
      for (const item of auraMotes) {
        const cyc = (time * (boosted ? 0.65 : 0.32) + item.offset) % 1.0;
        const ang = item.a + time * (boosted ? 1.1 : 0.45);
        const rad = (boosted ? 0.66 : 0.54) + Math.sin(cyc * Math.PI) * 0.08;
        item.m.position.set(Math.cos(ang) * rad, 0.15 + cyc * 1.75, Math.sin(ang) * rad);
        item.m.scale.setScalar(Math.sin(cyc * Math.PI) * (boosted ? 1.35 : 0.85));
      }
    }

    modelHolder.visible = !vanished;
    if (wType === 'spiritswords' || wType === 'astral_ring') spiritFan.visible = !vanished;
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
