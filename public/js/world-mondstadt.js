// Aether Blade 3D v8 — AAA Genshin Impact × Wuthering Waves 360° World Graphics Engine
// Overhaul: Hand-Painted Carved Stone Sanctuary Plaza (arena_plaza_gold.jpg), Seamless Organic Multi-Harmonic
// 360° Sculpted Mountain Ranges (ZERO ugly ConeGeometry pyramids!), Crossed Alpha-Cutout Painterly Anime Grass
// (ZERO spiky green triangles!), Volumetric Slanted God-Ray Sunbeams & Live Flickering Arena Lantern Pillars!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ELEMENTS } from './heroes-data.js';

export const ARENA_RADIUS = 38.0;

export function createToonGradient() {
  const data = new Uint8Array([
    124, 130, 158, 255,
    210, 214, 226, 255,
    255, 255, 252, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function getGroundHeight(x, z, mapId = 'mondstadt') {
  const r = Math.hypot(x, z);
  if (r <= ARENA_RADIUS + 0.5) return 0.0;
  const edgeT = Math.min(1, (r - (ARENA_RADIUS + 0.5)) / 6.5);
  const smoothEdge = edgeT * edgeT * (3 - 2 * edgeT);

  if (mapId === 'huanglong' || mapId === 'moonlit' || mapId === 'snowpeak' || mapId === 'shibuya' || mapId === 'shrine') {
    const drop = (mapId === 'shibuya' || mapId === 'shrine') ? -1.8 * smoothEdge : -3.4 * smoothEdge;
    const outerRise = r > ARENA_RADIUS + 18 ? Math.min(18, (r - (ARENA_RADIUS + 18)) * 0.34) : 0;
    const crags = mapId === 'shibuya' ? 0 : Math.sin(x * 0.065) * Math.cos(z * 0.06) * (mapId === 'shrine' ? 4.6 : 3.8) * smoothEdge;
    return drop + outerRise + crags;
  }

  const lakeDist = Math.hypot(x - 44, z + 20);
  const lakeDip = lakeDist < 34 ? -2.6 * Math.cos((lakeDist / 34) * Math.PI * 0.5) : 0;
  const cliffDist = Math.hypot(x - 56, z - 24);
  const cliffPlateau = cliffDist < 26 ? 10.5 * Math.pow(Math.cos((cliffDist / 26) * Math.PI * 0.5), 0.7) : 0;
  const rimHills = r > 44 ? Math.min(15, (r - 44) * 0.22) : 0;
  const rolling = (
    Math.sin(x * 0.048 + 0.5) * Math.cos(z * 0.044 - 0.2) * 4.4 +
    Math.sin(x * 0.092 - z * 0.072) * 1.6
  ) * smoothEdge;
  return (rolling + lakeDip + cliffPlateau + rimHills) * smoothEdge;
}

// ---------- Painterly Anime Foliage Canopy Texture ----------
function createLeafCanopyTexture(palette) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 460; i++) {
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 14, 8 + Math.random() * 10, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ---------- Soft Curving Alpha-Cutout Painterly Anime Grass Tuft Texture (ZERO Spiky Triangles!) ----------
function createPainterlyGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const blades = [
    { x: 46, h: 175, lean: -34, w: 18 }, { x: 72, h: 215, lean: -22, w: 20 },
    { x: 96, h: 190, lean: -10, w: 16 }, { x: 118, h: 232, lean: -4, w: 20 },
    { x: 138, h: 220, lean: 12, w: 19 }, { x: 162, h: 196, lean: 24, w: 18 },
    { x: 188, h: 176, lean: 36, w: 17 }, { x: 208, h: 150, lean: 40, w: 15 },
    { x: 128, h: 162, lean: 4, w: 22 }
  ];

  for (const b of blades) {
    const g = ctx.createLinearGradient(b.x, 256, b.x + b.lean, 256 - b.h);
    g.addColorStop(0.0, '#2a6b31');
    g.addColorStop(0.45, '#4da340');
    g.addColorStop(0.82, '#88d44e');
    g.addColorStop(1.0, '#c6f073');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(b.x - b.w * 0.5, 256);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35 - b.w * 0.25, 256 - b.h * 0.55, b.x + b.lean, 256 - b.h);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35 + b.w * 0.35, 256 - b.h * 0.55, b.x + b.w * 0.5, 256);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Soft Additive Volumetric God-Ray Sunbeam Texture ----------
function createGodRayTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  // Horizontal soft falloff
  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, 128, 0);
  hg.addColorStop(0.0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.5, 'rgba(255,255,255,1)');
  hg.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Organic Multi-Harmonic 360° Sculpted Mountain Ridge Ring (Ultra-Fast Low-Vertex Mesh!) ----------
function buildOrganicMountainRange(radius, baseY, minH, maxH, colBottom, colMid, colTop, seed = 0, segs = 64, isSnow = false) {
  const geo = new THREE.BufferGeometry();
  const rows = 3;
  const effSegs = Math.min(64, segs);
  const positions = [];
  const colors = [];
  const indices = [];

  const cBot = new THREE.Color(colBottom);
  const cMid = new THREE.Color(colMid);
  const cTop = new THREE.Color(colTop);
  const tmpCol = new THREE.Color();

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = base, 1 = ridge crest
    for (let i = 0; i <= effSegs; i++) {
      const a = (i / effSegs) * Math.PI * 2;
      // Rich organic alpine ridge harmonics
      const ridge =
        Math.sin(a * 5 + seed) * 0.34 +
        Math.cos(a * 9 - seed * 1.4) * 0.24 +
        Math.sin(a * 14 + seed * 0.7) * 0.16 +
        Math.cos(a * 23 - seed * 2.1) * 0.10 +
        Math.abs(Math.sin(a * 7 + seed * 0.5)) * 0.16;
      const normH = Math.max(0.05, Math.min(1.0, (ridge + 0.65) / 1.45));
      const h = minH + normH * (maxH - minH);

      // Subtle inward slope as mountain rises
      const rad = radius + (1 - v) * 14.0 + Math.sin(a * 11 + r) * 2.5 * (1 - v);
      const y = baseY + Math.pow(v, 1.08) * h;

      positions.push(Math.cos(a) * rad, y, Math.sin(a) * rad);

      if (v < 0.52) tmpCol.copy(cBot).lerp(cMid, v / 0.52);
      else {
        const snowBias = isSnow ? Math.min(1, (v - 0.42) / 0.58) : Math.max(0, (v - 0.68) / 0.32) * (normH > 0.52 ? 1.0 : 0.35);
        tmpCol.copy(cMid).lerp(cTop, snowBias);
      }
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }

  const stride = effSegs + 1;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < effSegs; i++) {
      const a = r * stride + i;
      const b = a + 1;
      const c = (r + 1) * stride + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    fog: true
  });
  return new THREE.Mesh(geo, mat);
}

// ---------- Luminous Rotating Sanctuary Rim Seal Texture ----------
function createSanctuaryRimTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 246, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath(); ctx.arc(0, 0, 236, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 32; i++) {
    ctx.save(); ctx.rotate((i / 32) * Math.PI * 2);
    ctx.fillStyle = hexColor;
    ctx.fillRect(-2, -248, 4, 10);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene, toonGradient, isMobile, mapId = 'mondstadt') {
  const isHuanglong = mapId === 'huanglong';
  const isMoonlit = mapId === 'moonlit';
  const isSnowpeak = mapId === 'snowpeak';
  const isShibuya = mapId === 'shibuya';
  const isShrine = mapId === 'shrine';
  const isPeakArena = isHuanglong || isMoonlit || isSnowpeak || isShibuya || isShrine;
  const worldGroup = new THREE.Group();
  worldGroup.name = `World_${mapId}`;
  scene.add(worldGroup);

  const updaters = [];
  const texLoader = new THREE.TextureLoader();

  function loadRepeatTex(url, rx, ry) {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 2;
    return t;
  }

  const skyUrl = (isMoonlit || isShibuya || isShrine) ? 'assets/sky_moonlit.jpg' : (isSnowpeak ? 'assets/sky_snowpeak.jpg' : (isHuanglong ? 'assets/sky_huanglong.jpg' : 'assets/sky_mondstadt.jpg'));
  const skyTex = texLoader.load(skyUrl);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;

  const plazaTex = texLoader.load('assets/arena_plaza_gold.jpg');
  plazaTex.colorSpace = THREE.SRGBColorSpace;
  plazaTex.anisotropy = 4;

  const grassTex = loadRepeatTex('assets/terrain_grass.jpg', 24, 24);
  const dirtTex = loadRepeatTex('assets/terrain_dirt.jpg', 20, 20);
  const rockTex = loadRepeatTex('assets/cliff_rock.jpg', 12, 12);

  // ---------- 1. CINEMATIC 3-POINT ANIME STUDIO LIGHTING ----------
  const baseFogHex = isShrine ? 0x1a070d : (isShibuya ? 0x0b0a22 : (isMoonlit ? 0x261847 : (isSnowpeak ? 0x62a4de : (isHuanglong ? 0x454e73 : 0x63b2eb))));
  const baseFogColor = new THREE.Color(baseFogHex);
  scene.fog = new THREE.FogExp2(baseFogHex, isShrine ? 0.0020 : (isShibuya ? 0.0018 : (isPeakArena ? 0.0014 : 0.0012)));

  const hemiLight = new THREE.HemisphereLight(
    isShrine ? 0xff9a8a : (isShibuya ? 0x8edbff : (isMoonlit ? 0xd8b2ff : (isSnowpeak ? 0xe0f5ff : (isHuanglong ? 0xffd6ad : 0xc4ebff)))),
    isShrine ? 0x240910 : (isShibuya ? 0x1b1038 : (isMoonlit ? 0x24143d : (isSnowpeak ? 0x4674a3 : (isHuanglong ? 0x363b52 : 0x46853c)))),
    isShrine ? 1.08 : (isShibuya ? 1.05 : (isMoonlit ? 0.96 : (isSnowpeak ? 1.02 : (isHuanglong ? 0.92 : 0.90))))
  );
  worldGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(
    isShrine ? 0xffc8b0 : (isShibuya ? 0xc2e9ff : (isMoonlit ? 0xdecaff : (isSnowpeak ? 0xf2fbff : (isHuanglong ? 0xffca85 : 0xfff3d4)))),
    isShrine ? 1.34 : (isShibuya ? 1.28 : (isMoonlit ? 1.24 : (isSnowpeak ? 1.28 : (isHuanglong ? 1.38 : 1.26))))
  );
  sunLight.position.set(isHuanglong ? -52 : 48, isHuanglong ? 46 : 68, isHuanglong ? -44 : 34);
  sunLight.castShadow = !isMobile;
  sunLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 180;
  const sBounds = ARENA_RADIUS + 6;
  sunLight.shadow.camera.left = -sBounds;
  sunLight.shadow.camera.right = sBounds;
  sunLight.shadow.camera.top = sBounds;
  sunLight.shadow.camera.bottom = -sBounds;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  worldGroup.add(sunLight);

  const rimLight = new THREE.DirectionalLight(
    isShrine ? 0xff2848 : (isShibuya ? 0xa855ff : (isMoonlit ? 0xff7ae0 : (isSnowpeak ? 0x6ef4ff : (isHuanglong ? 0x5eeeff : 0x7de8ff)))),
    isShrine ? 0.88 : (isShibuya ? 0.78 : 0.55)
  );
  rimLight.position.set(-38, 24, -36);
  worldGroup.add(rimLight);

  // ---------- 2. RICH 360° PAINTED SKY DOME ----------
  const skyTintUniform = { value: new THREE.Color(0xffffff) };
  const skyMixUniform = { value: 0.0 };
  const skyState = { targetTint: new THREE.Color(0xffffff), targetMix: 0.0, targetFog: baseFogColor.clone(), timer: 0 };

  const skyGeo = new THREE.SphereGeometry(310, 20, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyTex: { value: skyTex },
      uTint: skyTintUniform,
      uTintMix: skyMixUniform,
      uHorizonCol: { value: new THREE.Color(isShrine ? 0x3d0c16 : (isShibuya ? 0x16123a : (isMoonlit ? 0x382066 : (isSnowpeak ? 0x70b4eb : (isHuanglong ? 0x6e556e : 0x64b5ee))))) },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vDir;
      void main() { vUv = uv; vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform sampler2D uSkyTex; uniform vec3 uTint; uniform float uTintMix; uniform vec3 uHorizonCol; uniform float uTime;
      varying vec2 vUv; varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec2 uv = vec2(fract(vUv.x * 2.0 + uTime * 0.0018), clamp(h * 1.12 + 0.04, 0.04, 0.96));
        vec3 col = texture2D(uSkyTex, uv).rgb * 0.95;
        col = mix(uHorizonCol, col, smoothstep(0.0, 0.14, h));
        col = mix(col, col * uTint * 1.12 + uTint * 0.24, uTintMix);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  worldGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // ---------- 3. VOLUMETRIC SLANTED ANIME GOD-RAY SUNBEAMS! ----------
  const rayTex = createGodRayTexture();
  const rayCol = isMoonlit ? 0xd9a6ff : (isSnowpeak ? 0xbef5ff : (isHuanglong ? 0xffd28a : 0xfff4c2));
  const rayMat = new THREE.MeshBasicMaterial({
    map: rayTex, color: rayCol, transparent: true, opacity: isMoonlit ? 0.16 : 0.20,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false
  });
  const rayGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(18 + (i % 3) * 6, 86), rayMat);
    beam.position.set(Math.cos(a) * 52, 34, Math.sin(a) * 52);
    beam.rotation.y = -a + Math.PI / 2;
    beam.rotation.z = 0.28;
    rayGroup.add(beam);
  }
  worldGroup.add(rayGroup);

  updaters.push((t, dt) => {
    skyMat.uniforms.uTime.value = t;
    rayGroup.rotation.y = t * 0.015;
    if (skyState.timer > 0) {
      skyState.timer -= dt;
      if (skyState.timer <= 0) {
        skyState.targetTint.setHex(0xffffff);
        skyState.targetMix = 0.0;
        skyState.targetFog.copy(baseFogColor);
      }
    }
    const k = Math.min(1, dt * 4.0);
    skyTintUniform.value.lerp(skyState.targetTint, k);
    skyMixUniform.value = THREE.MathUtils.lerp(skyMixUniform.value, skyState.targetMix, k);
    scene.fog.color.lerp(skyState.targetFog, k);
  });

  // ---------- 4. SEAMLESS ORGANIC 360° MOUNTAIN CORDILLERA (ZERO CONE PYRAMIDS!) ----------
  if (isShrine) {
    worldGroup.add(buildOrganicMountainRange(192, -12, 24, 62, 0x180509, 0x320b14, 0x8f1a2c, 2.2, 96, false));
  } else if (isShibuya) {
    worldGroup.add(buildOrganicMountainRange(192, -10, 18, 46, 0x0a091f, 0x17143b, 0x3e2d7d, 1.5, 96, false));
  } else if (isMoonlit) {
    worldGroup.add(buildOrganicMountainRange(186, -10, 32, 86, 0x261547, 0x3b2266, 0x9b72cf, 1.2, 128, false));
    worldGroup.add(buildOrganicMountainRange(126, -10, 14, 38, 0x1b0f36, 0x2c1952, 0x563585, 3.8, 96, false));
  } else if (isSnowpeak) {
    worldGroup.add(buildOrganicMountainRange(186, -10, 38, 92, 0x4b85bd, 0x7cb5e3, 0xf2fbff, 2.4, 128, true));
    worldGroup.add(buildOrganicMountainRange(128, -10, 16, 42, 0x3a6f9e, 0x629cd1, 0xe0f5ff, 5.1, 96, true));
  } else if (isHuanglong) {
    worldGroup.add(buildOrganicMountainRange(186, -10, 38, 96, 0x333c59, 0x4c5878, 0xffc482, 0.7, 128, false));
    worldGroup.add(buildOrganicMountainRange(128, -10, 16, 44, 0x232b40, 0x37435e, 0x876870, 4.2, 96, false));
  } else {
    worldGroup.add(buildOrganicMountainRange(188, -10, 32, 84, 0x599bd1, 0x4e8fb8, 0xdff2ff, 1.8, 128, false));
    worldGroup.add(buildOrganicMountainRange(128, -10, 12, 34, 0x3b7a54, 0x4f945c, 0x7eb87a, 4.9, 96, false));
  }

  // ---------- 5. SCULPTED SURROUNDING TERRAIN ----------
  const terrainSize = 330;
  const segs = isMobile ? 28 : 38;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const splatWeights = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getGroundHeight(x, z, mapId);
    posAttr.setY(i, y);

    if (isPeakArena) {
      const r = Math.hypot(x, z);
      splatWeights[i * 3] = r < ARENA_RADIUS + 4 ? 0.1 : 0.35;
      splatWeights[i * 3 + 1] = 0.88;
      splatWeights[i * 3 + 2] = 0.5;
    } else {
      const roadCenterX = Math.sin(z * 0.065) * 9.0 - 4.0;
      let dirtW = Math.max(0, 1.0 - Math.abs(x - roadCenterX) / 6.2);
      if (Math.hypot(x - 44, z + 20) < 28) dirtW = Math.max(dirtW, 0.72);
      const gx = getGroundHeight(x + 1.5, z, mapId) - y;
      const gz = getGroundHeight(x, z + 1.5, mapId) - y;
      const rockW = Math.min(1, Math.max(0, (Math.hypot(gx, gz) / 1.5 - 0.30) * 2.2));
      splatWeights[i * 3] = Math.min(1, dirtW);
      splatWeights[i * 3 + 1] = rockW;
      splatWeights[i * 3 + 2] = 0.5 + Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.5;
    }
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(splatWeights, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: isPeakArena ? rockTex : grassTex,
    color: isSnowpeak ? 0xdff4ff : (isMoonlit ? 0x6b5699 : 0xffffff),
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04
  });
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uDirtTex = { value: dirtTex };
    shader.uniforms.uRockTex = { value: rockTex };
    shader.uniforms.uDarken = { value: isSnowpeak ? 1.18 : (isMoonlit ? 0.50 : (isHuanglong ? 0.56 : 1.02)) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vSplat;\nvarying vec2 vWorldXZ;`);
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSplat = color.rgb;\nvWorldXZ = (modelMatrix * vec4(position, 1.0)).xz;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uDirtTex;\nuniform sampler2D uRockTex;\nuniform float uDarken;\nvarying vec3 vSplat;\nvarying vec2 vWorldXZ;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 gCol = texture2D(map, vWorldXZ * 0.085).rgb;
      vec3 dCol = texture2D(uDirtTex, vWorldXZ * 0.075).rgb;
      vec3 rCol = texture2D(uRockTex, vWorldXZ * 0.055).rgb;
      vec3 blended = mix(gCol, dCol, smoothstep(0.12, 0.78, vSplat.r));
      blended = mix(blended, rCol, smoothstep(0.18, 0.72, vSplat.g));
      blended *= mix(vec3(0.88, 0.95, 0.88), vec3(1.06, 1.05, 0.96), vSplat.b) * uDarken;
      diffuseColor.rgb *= blended;
      `
    );
  };
  worldGroup.add(new THREE.Mesh(terrainGeo, terrainMat));

  // ---------- 6. HAND-PAINTED AAA SANCTUARY STONE PLAZA FLOOR + ROTATING RUNE RIM (ALL 6 MAPS!) ----------
  const plazaTint = isShrine ? 0x5c2b34 : (isShibuya ? 0x525c82 : (isMoonlit ? 0x9b7ee6 : (isSnowpeak ? 0xcceeff : (isHuanglong ? 0x8e99b5 : 0xfff7e6))));
  const rimColHex = isShrine ? 0x280c12 : (isShibuya ? 0x1a1d36 : (isMoonlit ? 0x3b2369 : (isSnowpeak ? 0x7cb8e0 : (isHuanglong ? 0x262c3b : 0xb8a98a))));
  const platMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(ARENA_RADIUS + 0.6, ARENA_RADIUS + 2.4, 1.0, 64),
    [
      new THREE.MeshStandardMaterial({ color: rimColHex, roughness: 0.72, metalness: 0.15 }),
      new THREE.MeshStandardMaterial({ map: plazaTex, color: plazaTint, roughness: (isShibuya || isShrine) ? 0.36 : 0.56, metalness: (isShibuya || isShrine) ? 0.36 : 0.18 }),
      new THREE.MeshStandardMaterial({ color: rimColHex })
    ]
  );
  platMesh.position.y = -0.49;
  platMesh.receiveShadow = true;
  worldGroup.add(platMesh);

  // Subtle Rotating Glowing Astronomical Sanctuary Rim Ring
  const rimGlowHex = isShrine ? '#ff304e' : (isShibuya ? '#5ce8ff' : (isMoonlit ? '#e08cff' : (isSnowpeak ? '#6ef4ff' : (isHuanglong ? '#ffd266' : '#5ef2d6'))));
  const rimSeal = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_RADIUS * 2.02, ARENA_RADIUS * 2.02),
    new THREE.MeshBasicMaterial({ map: createSanctuaryRimTexture(rimGlowHex), transparent: true, opacity: isShrine ? 0.72 : 0.58, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  rimSeal.rotation.x = -Math.PI / 2;
  rimSeal.position.y = 0.03;
  worldGroup.add(rimSeal);
  updaters.push((t, dt) => { rimSeal.rotation.z += dt * 0.08; });

  // ---------- 7. MAP-SPECIFIC LANDMARKS, LANTERN PILLARS & SOFT PAINTERLY NATURE ----------
  const floatingCrystals = [];

  if (isShrine) {
    // ================= MAP 6: COLOSSAL SHIBUYA CRATER × MALEVOLENT SHRINE (MAHORAGA BOSS ARENA!) =================
    // Giant Crimson Eclipse Sun + Floating 8-Spoked Celestial Seal in Sky
    const eclGrp = new THREE.Group();
    eclGrp.position.set(0, 74, -140);
    const eclCore = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 18), new THREE.MeshBasicMaterial({ color: 0x0b0205, fog: false }));
    const eclRim = new THREE.Mesh(new THREE.RingGeometry(22.5, 29.0, 48), new THREE.MeshBasicMaterial({ color: 0xff2842, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    const eclHalo = new THREE.Mesh(new THREE.RingGeometry(28.0, 42.0, 48), new THREE.MeshBasicMaterial({ color: 0xff7038, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    eclGrp.add(eclCore, eclRim, eclHalo);
    worldGroup.add(eclGrp);
    updaters.push((t) => { eclHalo.scale.setScalar(1.0 + Math.sin(t * 2.4) * 0.05); });

    // Monumental 3D Malevolent Shrine (Phục Ma Ngự Trù Tử) Temple Monument on North Rim!
    const shrineMon = new THREE.Group();
    shrineMon.position.set(0, 0, -(ARENA_RADIUS + 20));
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x1a0c10, roughness: 0.85, metalness: 0.18 });
    const boneMat = new THREE.MeshToonMaterial({ color: 0xd9cfc4, gradientMap: toonGradient });
    const redRoof = new THREE.MeshToonMaterial({ color: 0x7a0f1f, gradientMap: toonGradient });
    const glowRed = new THREE.MeshBasicMaterial({ color: 0xff2244 });
    // Stepped colossal altar base
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(34, 4.5, 22), darkStone); base1.position.y = 2.25;
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(26, 4.0, 16), darkStone); base2.position.y = 6.5;
    // Four colossal pillars
    for (const sx of [-9.5, -4.2, 4.2, 9.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 18, 10), darkStone);
      col.position.set(sx, 16.5, 0);
      shrineMon.add(col);
    }
    // Iconic curved twin pagoda roofs (sweeping horns)
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(19, 6.5, 4), redRoof);
    roof1.position.set(0, 26.5, 0); roof1.rotation.y = Math.PI * 0.25; roof1.scale.set(1.35, 1.0, 0.85);
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(13.5, 5.5, 4), redRoof);
    roof2.position.set(0, 33.0, 0); roof2.rotation.y = Math.PI * 0.25; roof2.scale.set(1.30, 1.0, 0.82);
    // Menacing Gothic Cursed Demon Skull Shrine Maw (Angular Faceted Skull + Narrow Glowing Slit Eyes + Jagged Fangs!)
    const skullDark = new THREE.MeshToonMaterial({ color: 0x3b2c32, gradientMap: toonGradient });
    const skullCore = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 0), skullDark);
    skullCore.position.set(0, 14.8, 3.8); skullCore.scale.set(1.18, 1.32, 0.78);
    // Sharp curved demon horns flanking skull
    const hornGeo = new THREE.ConeGeometry(0.95, 7.2, 5);
    const hornL = new THREE.Mesh(hornGeo, boneMat); hornL.position.set(-4.6, 18.4, 4.4); hornL.rotation.set(0.18, 0, 0.62);
    const hornR = new THREE.Mesh(hornGeo, boneMat); hornR.position.set(4.6, 18.4, 4.4); hornR.rotation.set(0.18, 0, -0.62);
    // Narrow fierce slanted crimson slit eyes
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.6), glowRed); eyeL.position.set(-1.95, 16.0, 7.1); eyeL.rotation.z = -0.26;
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.6), glowRed); eyeR.position.set(1.95, 16.0, 7.1); eyeR.rotation.z = 0.26;
    // Open gaping shadowed Demon Maw with sharp white bone fangs!
    const maw = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 2.0), new THREE.MeshBasicMaterial({ color: 0x070103 }));
    maw.position.set(0, 11.4, 6.8);
    for (let f = -2; f <= 2; f++) {
      const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.45, 4), boneMat);
      upperFang.position.set(f * 1.05, 12.4, 7.6); upperFang.rotation.x = Math.PI;
      const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.25, 4), boneMat);
      lowerFang.position.set(f * 1.05 + 0.35, 10.4, 7.6);
      shrineMon.add(upperFang, lowerFang);
    }
    // Hanging bone-fang ornaments under roof eaves
    for (let k = -3; k <= 3; k++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.4, 5), boneMat);
      fang.position.set(k * 3.4, 22.8, 7.5); fang.rotation.x = Math.PI;
      shrineMon.add(fang);
    }
    shrineMon.add(base1, base2, roof1, roof2, skullCore, hornL, hornR, eyeL, eyeR, maw);
    worldGroup.add(shrineMon);
    // Seamlessly swap North Rim monument with Blender-sculpted Curved Pagoda Malevolent Shrine .GLB!
    new GLTFLoader().load('models/malevolent_shrine.glb?v=1', (gltf) => {
      shrineMon.children.slice().forEach((c) => shrineMon.remove(c));
      const m = gltf.scene;
      m.scale.setScalar(5.2);
      shrineMon.add(m);
    }, undefined, () => {});

    // Instanced 28 Ruined Shibuya Skyscrapers + Floating Debris Boulders (2 Draw Calls!)
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x18131a, roughness: 0.82, metalness: 0.22 });
    const ruinBox = new THREE.BoxGeometry(1, 1, 1);
    const ruinInst = new THREE.InstancedMesh(ruinBox, ruinMat, 28);
    const rockDebris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), ruinMat, 24);
    const rDummy = new THREE.Object3D();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + 0.14;
      if (Math.abs(Math.sin(a) + 1.0) < 0.12 && Math.abs(Math.cos(a)) < 0.35) {
        rDummy.position.set(0, -100, 0); rDummy.scale.set(0.01, 0.01, 0.01); rDummy.updateMatrix();
        ruinInst.setMatrixAt(i, rDummy.matrix); continue;
      }
      const dist = ARENA_RADIUS + 24 + (i % 3) * 18;
      const w = 7.5 + (i % 4) * 2.8;
      const h = 18 + (i % 5) * 13;
      rDummy.position.set(Math.cos(a) * dist, -2.5 + h * 0.5, Math.sin(a) * dist);
      rDummy.rotation.set((i % 2 === 0 ? 0.07 : -0.09), -a + Math.PI / 2, (i % 3 - 1) * 0.08);
      rDummy.scale.set(w, h, w * 0.9);
      rDummy.updateMatrix();
      ruinInst.setMatrixAt(i, rDummy.matrix);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dist = ARENA_RADIUS + 5 + (i % 4) * 6;
      const sc = 1.2 + (i % 3) * 0.95;
      rDummy.position.set(Math.cos(a) * dist, 3.5 + (i % 5) * 4.2, Math.sin(a) * dist);
      rDummy.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      rDummy.scale.set(sc * 1.2, sc * 0.85, sc);
      rDummy.updateMatrix();
      rockDebris.setMatrixAt(i, rDummy.matrix);
    }
    ruinInst.instanceMatrix.needsUpdate = true;
    rockDebris.instanceMatrix.needsUpdate = true;
    worldGroup.add(ruinInst, rockDebris);

    // 8 Giant Crimson Ritual Torii Pillars around the 76m Crater Rim
    const toriiRed = new THREE.MeshToonMaterial({ color: 0x8c1224, gradientMap: toonGradient });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff3b52 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pGrp = new THREE.Group();
      pGrp.position.set(Math.cos(a) * (ARENA_RADIUS + 2.4), 0, Math.sin(a) * (ARENA_RADIUS + 2.4));
      pGrp.rotation.y = -a + Math.PI / 2;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 9.2, 8), toriiRed); pil.position.y = 4.6;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 1.1), darkStone); cap.position.y = 9.3;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), flameMat); orb.position.y = 10.6;
      pGrp.add(pil, cap, orb);
      worldGroup.add(pGrp);
      floatingCrystals.push({ m: orb, baseY: 10.6, phase: i * 0.8 });
    }
  } else if (isShibuya) {
    // ================= MAP 5: SHIBUYA NIGHT × INFINITE VOID (JJK DOMAIN ARENA!) =================
    const voidGrp = new THREE.Group();
    voidGrp.position.set(0, 66, -128);
    const bhCore = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 18), new THREE.MeshBasicMaterial({ color: 0x02010a, fog: false }));
    const bhRim1 = new THREE.Mesh(new THREE.RingGeometry(18.6, 22.8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    const bhRim2 = new THREE.Mesh(new THREE.RingGeometry(21.5, 32.0, 48), new THREE.MeshBasicMaterial({ color: 0x58c8ff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    const bhHalo = new THREE.Mesh(new THREE.TorusGeometry(28.0, 0.55, 8, 48), new THREE.MeshBasicMaterial({ color: 0xa855ff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, fog: false }));
    bhHalo.rotation.x = Math.PI * 0.42;
    voidGrp.add(bhCore, bhRim1, bhRim2, bhHalo);
    worldGroup.add(voidGrp);
    updaters.push((t) => {
      bhHalo.rotation.z = t * 0.35;
      bhRim2.scale.setScalar(1.0 + Math.sin(t * 2.2) * 0.04);
    });

    // Instanced Shibuya Scramble Crosswalk (1 Draw Call instead of 28!)
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xdceeff, transparent: true, opacity: 0.24, depthWrite: false });
    const cwBarGeo = new THREE.PlaneGeometry(1.35, 7.2);
    cwBarGeo.rotateX(-Math.PI / 2);
    const cwInst = new THREE.InstancedMesh(cwBarGeo, stripeMat, 28);
    const cwDummy = new THREE.Object3D();
    let cwIdx = 0;
    for (let dir = 0; dir < 4; dir++) {
      const rotY = dir * (Math.PI * 0.5) + Math.PI * 0.25;
      const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
      for (let s = -3; s <= 3; s++) {
        const lx = s * 2.5, lz = ARENA_RADIUS * 0.64;
        cwDummy.position.set(lx * cosR + lz * sinR, 0.025, -lx * sinR + lz * cosR);
        cwDummy.rotation.set(0, rotY, 0);
        cwDummy.updateMatrix();
        cwInst.setMatrixAt(cwIdx++, cwDummy.matrix);
      }
    }
    cwInst.instanceMatrix.needsUpdate = true;
    worldGroup.add(cwInst);

    // Instanced 360° Neon Shibuya Skyscraper Skyline (2 Draw Calls instead of 84!)
    const bldgDark = new THREE.MeshStandardMaterial({ color: 0x101326, roughness: 0.65, metalness: 0.35 });
    const neonColors = [0x4de8ff, 0xff3b8d, 0x9b5cff, 0x56ffa8, 0xffb84d];
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const towerInst = new THREE.InstancedMesh(unitBox, bldgDark, 24);
    const stripInst = new THREE.InstancedMesh(unitBox, new THREE.MeshBasicMaterial({ color: 0xffffff }), 24);
    const bDummy = new THREE.Object3D();
    const nCol = new THREE.Color();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.08;
      const dist = ARENA_RADIUS + 22 + (i % 3) * 16;
      const w = 6.5 + (i % 4) * 2.4;
      const d = 6.5 + ((i + 1) % 3) * 2.2;
      const h = 24 + (i % 5) * 11;
      const bx = Math.cos(a) * dist, bz = Math.sin(a) * dist;
      const ry = -a + Math.PI / 2;
      bDummy.position.set(bx, -1.5 + h * 0.5, bz);
      bDummy.rotation.set(0, ry, 0);
      bDummy.scale.set(w, h, d);
      bDummy.updateMatrix();
      towerInst.setMatrixAt(i, bDummy.matrix);

      bDummy.position.set(bx, -1.5 + h - 0.6, bz);
      bDummy.scale.set(w + 0.16, 0.42, d + 0.16);
      bDummy.updateMatrix();
      stripInst.setMatrixAt(i, bDummy.matrix);
      nCol.setHex(neonColors[i % neonColors.length]);
      stripInst.setColorAt(i, nCol);
    }
    towerInst.instanceMatrix.needsUpdate = true;
    stripInst.instanceMatrix.needsUpdate = true;
    if (stripInst.instanceColor) stripInst.instanceColor.needsUpdate = true;
    worldGroup.add(towerInst, stripInst);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1d2238, metalness: 0.7, roughness: 0.35 });
    const cyanLamp = new THREE.MeshBasicMaterial({ color: 0x62ecff });
    const redLamp = new THREE.MeshBasicMaterial({ color: 0xff3b6b });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pGrp = new THREE.Group();
      pGrp.position.set(Math.cos(a) * (ARENA_RADIUS + 1.8), 0, Math.sin(a) * (ARENA_RADIUS + 1.8));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 6.2, 8), poleMat); pole.position.y = 3.1;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), i % 2 === 0 ? cyanLamp : redLamp); orb.position.y = 6.7;
      pGrp.add(pole, orb);
      worldGroup.add(pGrp);
      floatingCrystals.push({ m: orb, baseY: 6.7, phase: i * 0.9 });
    }
  } else if (isMoonlit) {
    // Giant Luminous Full Moon with Soft Atmospheric Halo
    const moon = new THREE.Mesh(new THREE.SphereGeometry(22, 22, 16), new THREE.MeshBasicMaterial({ color: 0xf7eeff, fog: false }));
    moon.position.set(0, 54, -138);
    const moonHalo = new THREE.Mesh(new THREE.RingGeometry(23, 30, 32), new THREE.MeshBasicMaterial({ color: 0xc985ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    moonHalo.position.copy(moon.position);
    worldGroup.add(moon, moonHalo);

    // 4 Crimson Inazuma Torii Gates
    const toriiRed = new THREE.MeshToonMaterial({ color: 0xa61d3f, gradientMap: toonGradient });
    const toriiDark = new THREE.MeshToonMaterial({ color: 0x1e1330, gradientMap: toonGradient });
    const neonViolet = new THREE.MeshBasicMaterial({ color: 0xe38aff });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const gate = new THREE.Group();
      gate.position.set(Math.cos(a) * (ARENA_RADIUS + 3.0), 0, Math.sin(a) * (ARENA_RADIUS + 3.0));
      gate.rotation.y = -a + Math.PI / 2;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 9.2, 8), toriiRed); pL.position.set(-3.6, 4.6, 0);
      const pR = pL.clone(); pR.position.x = 3.6;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.80, 1.05), toriiDark); topBar.position.set(0, 9.2, 0);
      const subBar = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.50, 0.65), toriiRed); subBar.position.set(0, 7.6, 0);
      const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.60, 0), neonViolet); seal.position.set(0, 8.4, 0);
      gate.add(pL, pR, topBar, subBar, seal);
      worldGroup.add(gate);
      floatingCrystals.push({ m: seal, baseY: 8.4, phase: i * 1.4 });
    }

    // 12 Glowing Sakura Trees
    const sakuraTex = createLeafCanopyTexture(['#e864b4', '#ff99dc', '#c94bad', '#ffc2eb', '#942e88']);
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x2e1a33, gradientMap: toonGradient });
    const sakuraMat = new THREE.MeshToonMaterial({ map: sakuraTex, emissive: 0x6b1e64, emissiveIntensity: 0.28, gradientMap: toonGradient });
    const crownGeo = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const d = 31 + (i % 3) * 7;
      const tx = Math.cos(a) * d; const tz = Math.sin(a) * d;
      const tr = new THREE.Group();
      tr.position.set(tx, getGroundHeight(tx, tz, mapId) - 0.3, tz);
      tr.scale.setScalar(1.0 + (i % 3) * 0.22);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.52, 5.2, 7), trunkMat); trunk.position.y = 2.4;
      tr.add(trunk);
      for (const [px, py, pz, sx, sy, sz] of [[0, 6.0, 0, 3.2, 2.0, 3.2], [1.8, 5.0, 0.8, 2.2, 1.5, 2.2], [-1.7, 5.2, -0.7, 2.3, 1.6, 2.3]]) {
        const pf = new THREE.Mesh(crownGeo, sakuraMat); pf.position.set(px, py, pz); pf.scale.set(sx, sy, sz); tr.add(pf);
      }
      worldGroup.add(tr);
    }
  } else if (isSnowpeak) {
    // 6 Floating Glowing Cryo Crystal Monoliths + Soft Layered Frosted Pines
    const iceMat = new THREE.MeshBasicMaterial({ color: 0x8ef5ff, transparent: true, opacity: 0.86 });
    const jadeStone = new THREE.MeshToonMaterial({ color: 0x456e94, gradientMap: toonGradient });
    const snowTex = createLeafCanopyTexture(['#e8f8ff', '#cdeeff', '#9fd5f2', '#ffffff', '#6aaad1']);
    const snowCanopyMat = new THREE.MeshToonMaterial({ map: snowTex, gradientMap: toonGradient });
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x423b3b, gradientMap: toonGradient });
    const crownGeo = new THREE.IcosahedronGeometry(1, 2);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const grp = new THREE.Group();
      grp.position.set(Math.cos(a) * (ARENA_RADIUS + 2.8), 0, Math.sin(a) * (ARENA_RADIUS + 2.8));
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, 1.8, 8), jadeStone); base.position.y = 0.8;
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), iceMat);
      spire.scale.set(0.72, 2.3, 0.72); spire.position.y = 4.5;
      grp.add(base, spire);
      worldGroup.add(grp);
      floatingCrystals.push({ m: spire, baseY: 4.5, phase: i * 1.1 });
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.14;
      const d = 31 + (i % 3) * 8;
      const tx = Math.cos(a) * d; const tz = Math.sin(a) * d;
      const tr = new THREE.Group();
      tr.position.set(tx, getGroundHeight(tx, tz, mapId) - 0.3, tz);
      tr.scale.setScalar(1.0 + (i % 3) * 0.24);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.50, 4.6, 7), trunkMat); trunk.position.y = 2.2;
      tr.add(trunk);
      for (const [px, py, pz, sx, sy, sz] of [[0, 5.4, 0, 2.8, 2.1, 2.8], [1.4, 4.6, 0.6, 1.9, 1.5, 1.9], [-1.4, 4.8, -0.5, 2.0, 1.5, 2.0], [0, 7.0, 0, 1.8, 1.5, 1.8]]) {
        const pf = new THREE.Mesh(crownGeo, snowCanopyMat); pf.position.set(px, py, pz); pf.scale.set(sx, sy, sz); tr.add(pf);
      }
      worldGroup.add(tr);
    }
  } else if (isHuanglong) {
    // 8 Obsidian Tacet Pillars + Resonance Nexus Spire + Autumn Maple Trees
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x262c3b, roughness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c65d, roughness: 0.24, metalness: 0.88, emissive: 0xd99b26, emissiveIntensity: 0.25 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x4df7e6 });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pil = new THREE.Group();
      pil.position.set(Math.cos(a) * (ARENA_RADIUS + 1.8), 0, Math.sin(a) * (ARENA_RADIUS + 1.8));
      pil.rotation.y = -a;
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.3, i % 2 === 0 ? 7.2 : 4.6, 1.3), darkStone);
      col.position.y = i % 2 === 0 ? 3.5 : 2.2;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 1.48), cyanGlow);
      band.position.y = i % 2 === 0 ? 5.6 : 3.4;
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
      cap.position.y = i % 2 === 0 ? 7.8 : 5.2;
      pil.add(col, band, cap);
      worldGroup.add(pil);
      floatingCrystals.push({ m: cap, baseY: cap.position.y, phase: i * 0.9 });
    }

    const nexus = new THREE.Group();
    nexus.position.set(0, 0, -(ARENA_RADIUS + 12));
    const nBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 2.2, 8), darkStone); nBase.position.y = 1.0;
    const nSpire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 14.5, 6), darkStone); nSpire.position.y = 9.0;
    const nRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 8, 28), cyanGlow); nRing1.position.y = 11.5;
    const nRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.12, 8, 24), goldMat); nRing2.position.y = 11.5;
    const nCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), cyanGlow); nCore.position.y = 11.5;
    nexus.add(nBase, nSpire, nRing1, nRing2, nCore);
    worldGroup.add(nexus);
    updaters.push((t) => {
      nRing1.rotation.z = t * 0.9; nRing1.rotation.x = Math.sin(t * 0.6) * 0.45;
      nRing2.rotation.y = -t * 1.3; nCore.rotation.y = t * 1.8;
    });

    const cloudSea = new THREE.Mesh(
      new THREE.RingGeometry(36, 175, 42),
      new THREE.MeshBasicMaterial({ color: 0xffd5a8, transparent: true, opacity: 0.28, depthWrite: false })
    );
    cloudSea.rotation.x = -Math.PI / 2; cloudSea.position.y = -3.0;
    worldGroup.add(cloudSea);

    const autumnLeafTex = createLeafCanopyTexture(['#b32b1d', '#e05228', '#f59233', '#ffc247', '#821e1a']);
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x3b2824, gradientMap: toonGradient });
    const mapleMat = new THREE.MeshToonMaterial({ map: autumnLeafTex, gradientMap: toonGradient });
    const crownGeo = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.18;
      if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) < -0.5) continue;
      const d = 31 + (i % 3) * 8;
      const tx = Math.cos(a) * d; const tz = Math.sin(a) * d;
      const tr = new THREE.Group();
      tr.position.set(tx, getGroundHeight(tx, tz, mapId) - 0.3, tz);
      tr.scale.setScalar(1.0 + (i % 3) * 0.24);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.54, 5.2, 7), trunkMat); trunk.position.y = 2.4;
      tr.add(trunk);
      for (const [px, py, pz, sx, sy, sz] of [[0, 6.0, 0, 3.2, 2.0, 3.2], [1.8, 5.0, 0.8, 2.2, 1.5, 2.2], [-1.7, 5.2, -0.7, 2.3, 1.6, 2.3]]) {
        const pf = new THREE.Mesh(crownGeo, mapleMat); pf.position.set(px, py, pz); pf.scale.set(sx, sy, sz); tr.add(pf);
      }
      worldGroup.add(tr);
    }
  } else {
    // ================= MAP 1: MONDSTADT SUNLIT SANCTUARY (AAA OVERHAUL!) =================
    // 8 Ornate Marble Sanctuary Pillars with Floating Glowing Anemo-Gold Lantern Crystals!
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.58, metalness: 0.08 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c65d, roughness: 0.25, metalness: 0.85, emissive: 0xd99b26, emissiveIntensity: 0.22 });
    const anemoGlow = new THREE.MeshBasicMaterial({ color: 0x5ef5d2 });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pil = new THREE.Group();
      pil.position.set(Math.cos(a) * (ARENA_RADIUS + 1.8), 0, Math.sin(a) * (ARENA_RADIUS + 1.8));
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.8, 8), marbleMat); plinth.position.y = 0.4;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 3.2, 8), marbleMat); shaft.position.y = 2.4;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 6, 16), goldMat); ring.rotation.x = Math.PI / 2; ring.position.y = 4.1;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), anemoGlow); crystal.position.y = 4.9;
      pil.add(plinth, shaft, ring, crystal);
      worldGroup.add(pil);
      floatingCrystals.push({ m: crystal, baseY: 4.9, phase: i * 0.85 });
    }

    // Soft Atmospheric Distant Mondstadt Citadel & Windmills
    const castleGroup = new THREE.Group();
    castleGroup.position.set(-18, 2.0, -96);
    castleGroup.rotation.y = 0.20;
    const hazeWallMat = new THREE.MeshBasicMaterial({ color: 0x6f8eb5, fog: true });
    const hazeRoofMat = new THREE.MeshBasicMaterial({ color: 0x4f719c, fog: true });
    const hazeSailMat = new THREE.MeshBasicMaterial({ color: 0x9ebae0, side: THREE.DoubleSide, fog: true });
    const cityWall = new THREE.Mesh(new THREE.BoxGeometry(74, 14, 7), hazeWallMat); cityWall.position.set(0, 7, 0);
    castleGroup.add(cityWall);
    for (let i = -3; i <= 3; i++) {
      const tH = 19 + (Math.abs(i) % 2) * 5;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, tH, 10), hazeWallMat); tower.position.set(i * 11.5, tH * 0.5, 2.2);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(4.0, 6.2, 10), hazeRoofMat); cap.position.set(i * 11.5, tH + 3.0, 2.2);
      castleGroup.add(tower, cap);
    }
    const mills = [];
    for (const [wx, wy, wz, sc] of [[-24, 24, -6, 1.05], [24, 26, -4, 1.18], [-6, 23, -16, 0.95]]) {
      const hub = new THREE.Group(); hub.position.set(wx, wy, wz);
      for (let s = 0; s < 4; s++) {
        const arm = new THREE.Group(); arm.rotation.z = (s / 4) * Math.PI * 2;
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 12.5 * sc, 0.3), hazeRoofMat); spar.position.y = 6.2 * sc;
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.0 * sc, 9.8 * sc), hazeSailMat); sail.position.set(1.5 * sc, 7.0 * sc, 0.1);
        arm.add(spar, sail); hub.add(arm);
      }
      castleGroup.add(hub); mills.push(hub);
    }
    worldGroup.add(castleGroup);
    updaters.push((t, dt) => { for (const m of mills) m.rotation.z -= dt * 0.42; });

    // Shimmering Cider Lake — Genshin Stylized Depth-Based Anime Water (Shoreline Foam + Depth Transparency + Sun Specular Sparkles!)
    const waterUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x0f5fb8) },
      uMid: { value: new THREE.Color(0x28a4e8) },
      uShallow: { value: new THREE.Color(0x78f0ff) }
    };
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(36, 48).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: waterUniforms,
        vertexShader: `varying vec2 vUv; varying vec3 vWorldPos; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: `
          uniform float uTime; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uShallow;
          varying vec2 vUv; varying vec3 vWorldPos;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float dist = length(p);
            float depth = clamp(1.0 - dist, 0.0, 1.0);
            // Multi-layered stylized anime ripples
            float w1 = sin(p.x * 24.0 + uTime * 2.2) * cos(p.y * 22.0 - uTime * 1.8);
            float w2 = sin((p.x + p.y) * 18.0 - uTime * 2.6);
            float caustic = smoothstep(0.45, 0.92, (w1 + w2 * 0.5) * 0.5 + 0.5);
            // Depth-based color gradient: deep sapphire -> turquoise -> bright shallow aqua
            vec3 col = mix(uShallow, uMid, smoothstep(0.06, 0.45, depth));
            col = mix(col, uDeep, smoothstep(0.45, 0.95, depth));
            // Stylized sunlit caustic highlights & shimmering sun glints
            col += vec3(0.75, 0.96, 1.0) * caustic * 0.28;
            float glint = smoothstep(0.84, 0.98, sin(p.x * 46.0 + uTime * 3.8) * cos(p.y * 42.0 + uTime * 3.1));
            col += vec3(1.0, 0.99, 0.90) * glint * 0.72;
            // Animated crisp white shoreline foam bands lapping along shore rim!
            float shoreBand = smoothstep(0.76, 0.96, dist + sin(atan(p.y, p.x) * 10.0 + uTime * 2.4) * 0.025);
            float foamWave = smoothstep(0.35, 0.85, sin(dist * 36.0 - uTime * 3.4) * 0.5 + 0.5) * shoreBand;
            col = mix(col, vec3(0.96, 0.99, 1.0), clamp(foamWave * 0.88 + smoothstep(0.91, 0.99, dist) * 0.75, 0.0, 1.0));
            // Depth-based alpha transparency (crystal clear shallow edge -> rich deep center)
            float alpha = mix(0.42, 0.94, smoothstep(0.0, 0.42, depth)) * (1.0 - smoothstep(0.95, 1.0, dist));
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
          }
        `
      })
    );
    lake.position.set(52, -0.88, -24);
    worldGroup.add(lake);
    updaters.push((t) => { waterUniforms.uTime.value = t; });

    // Lush Painterly Anime Trees framing the Sanctuary
    const leafTex = createLeafCanopyTexture(['#246939', '#389144', '#54b84d', '#7cd959', '#a6ed6e', '#46a34a']);
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x6e4a32, gradientMap: toonGradient });
    const foliageMats = [
      new THREE.MeshToonMaterial({ map: leafTex, color: 0xb2f285, gradientMap: toonGradient }),
      new THREE.MeshToonMaterial({ map: leafTex, color: 0x7de072, gradientMap: toonGradient }),
      new THREE.MeshToonMaterial({ map: leafTex, color: 0x56c267, gradientMap: toonGradient })
    ];
    const bushGeo = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.09;
      const dist = 32 + (i * 11 % 40);
      const tx = Math.cos(a) * dist; const tz = Math.sin(a) * dist;
      if (Math.hypot(tx - 44, tz + 20) < 31) continue;
      if (Math.abs(tx + 12) < 16 && tz < -26) continue;
      const tree = new THREE.Group();
      tree.position.set(tx, getGroundHeight(tx, tz, mapId) - 0.2, tz);
      tree.scale.setScalar(0.95 + (i % 4) * 0.24);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 5.2, 8), trunkMat); trunk.position.y = 2.5;
      tree.add(trunk);
      for (const [px, py, pz, sx, sy, sz, mi] of [
        [0, 6.2, 0, 3.1, 2.3, 3.1, 1], [1.8, 5.0, 1.0, 2.2, 1.7, 2.2, 0],
        [-1.7, 5.2, -0.8, 2.3, 1.8, 2.3, 2], [-0.6, 7.3, 0.4, 2.0, 1.5, 2.0, 0]
      ]) {
        const puff = new THREE.Mesh(bushGeo, foliageMats[mi]); puff.position.set(px, py, pz); puff.scale.set(sx, sy, sz);
        tree.add(puff);
      }
      worldGroup.add(tree);
    }

    // SOFT CROSSED ALPHA-CUTOUT PAINTERLY ANIME GRASS TUFTS (Around Plaza Rim & Meadow — ZERO Spiky Cones!)
    const tuftTex = createPainterlyGrassTexture();
    const tuftPlaneA = new THREE.PlaneGeometry(1.35, 1.05);
    tuftPlaneA.translate(0, 0.52, 0);
    const tuftPlaneB = tuftPlaneA.clone();
    tuftPlaneB.rotateY(Math.PI * 0.5);
    // Merge 2 crossed planes into 1 clean InstancedBufferGeometry!
    const posA = tuftPlaneA.attributes.position.array, posB = tuftPlaneB.attributes.position.array;
    const uvA = tuftPlaneA.attributes.uv.array, uvB = tuftPlaneB.attributes.uv.array;
    const idxA = tuftPlaneA.index.array, idxB = tuftPlaneB.index.array;
    const mergedGeo = new THREE.BufferGeometry();
    const mPos = new Float32Array(posA.length + posB.length);
    mPos.set(posA, 0); mPos.set(posB, posA.length);
    const mUv = new Float32Array(uvA.length + uvB.length);
    mUv.set(uvA, 0); mUv.set(uvB, uvA.length);
    const vOff = posA.length / 3;
    const mIdx = new Uint16Array(idxA.length + idxB.length);
    mIdx.set(idxA, 0);
    for (let k = 0; k < idxB.length; k++) mIdx[idxA.length + k] = idxB[k] + vOff;
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    mergedGeo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
    mergedGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));

    const grassWindUniform = { value: 0 };
    const tuftMat = new THREE.MeshBasicMaterial({
      map: tuftTex, alphaTest: 0.40, side: THREE.DoubleSide
    });
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = grassWindUniform;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uWindTime;`);
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 instW = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
         float wave = sin(uWindTime * 2.2 + instW.x * 0.22 + instW.z * 0.16) * 0.24;
         float tip = smoothstep(0.05, 0.95, position.y);
         transformed.x += wave * tip; transformed.z += wave * 0.4 * tip;`
      );
    };
    const tuftCount = isMobile ? 220 : 360;
    const grassInst = new THREE.InstancedMesh(mergedGeo, tuftMat, tuftCount);
    const dummy = new THREE.Object3D();
    const gColor = new THREE.Color();
    let placed = 0;
    for (let i = 0; i < tuftCount * 2 && placed < tuftCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = ARENA_RADIUS + 1.5 + Math.pow(Math.random(), 0.78) * 44;
      const gx = Math.cos(a) * dist; const gz = Math.sin(a) * dist;
      if (Math.hypot(gx - 44, gz + 20) < 31) continue;
      dummy.position.set(gx, getGroundHeight(gx, gz, mapId) - 0.08, gz);
      dummy.rotation.set(0, Math.random() * 6.28, 0);
      const sc = 0.85 + Math.random() * 0.65;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      grassInst.setMatrixAt(placed, dummy.matrix);
      gColor.setHSL(0.25 + (Math.random() - 0.5) * 0.04, 0.22, 0.88 + Math.random() * 0.12);
      grassInst.setColorAt(placed, gColor);
      placed++;
    }
    grassInst.count = placed;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    worldGroup.add(grassInst);

    // GPU-INSTANCED STYLIZED WIND-SWAYING ANIME WILDFLOWERS (1 Draw Call, ZERO Shadow Cost!)
    const flowerCount = isMobile ? 90 : 210;
    const flowerGeo = new THREE.OctahedronGeometry(0.18, 0);
    flowerGeo.scale(1.15, 0.65, 1.15);
    const flowerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    flowerMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = grassWindUniform;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime;`);
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvec4 fInst = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\ntransformed.x += sin(uTime * 2.4 + fInst.x * 0.32 + fInst.z * 0.24) * 0.14;\ntransformed.z += cos(uTime * 2.0 + fInst.z * 0.28) * 0.09;`
      );
    };
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    flowerInst.castShadow = false;
    flowerInst.receiveShadow = false;
    const flowerPalette = [0xffe86b, 0xff9ec4, 0x8ce8ff, 0xffffff, 0xc9a3ff];
    const fCol = new THREE.Color();
    let fPlaced = 0;
    for (let i = 0; i < flowerCount * 2 && fPlaced < flowerCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = ARENA_RADIUS + 2.2 + Math.pow(Math.random(), 0.8) * 42;
      const fx = Math.cos(a) * dist, fz = Math.sin(a) * dist;
      if (Math.hypot(fx - 52, fz + 24) < 34) continue;
      dummy.position.set(fx, getGroundHeight(fx, fz, mapId) + 0.38, fz);
      dummy.rotation.set(0, Math.random() * 6.28, 0);
      dummy.scale.setScalar(0.75 + Math.random() * 0.65);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fPlaced, dummy.matrix);
      fCol.setHex(flowerPalette[fPlaced % flowerPalette.length]);
      flowerInst.setColorAt(fPlaced, fCol);
      fPlaced++;
    }
    flowerInst.count = fPlaced;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    worldGroup.add(flowerInst);
    updaters.push((t) => { grassWindUniform.value = t; });
  }

  // Animate all floating arena lantern crystals!
  if (floatingCrystals.length > 0) {
    updaters.push((t) => {
      for (const c of floatingCrystals) {
        c.m.rotation.y = t * 1.4 + c.phase;
        c.m.position.y = c.baseY + Math.sin(t * 2.2 + c.phase) * 0.28;
      }
    });
  }

  // Drifting Ambient Luminous Motes / Sakura Petals / Snowflakes / Golden Embers across Full 76m Arena!
  const moteCount = isMobile ? 56 : 110;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * (ARENA_RADIUS + 16);
    motePos[i * 3] = Math.cos(a) * d;
    motePos[i * 3 + 1] = 0.8 + Math.random() * 16.0;
    motePos[i * 3 + 2] = Math.sin(a) * d;
    motePhase[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteCol = isShrine ? 0xff3850 : (isShibuya ? 0x70e8ff : (isMoonlit ? 0xff9ef0 : (isSnowpeak ? 0xeafaff : (isHuanglong ? 0xffc266 : 0xfffce0))));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: moteCol, size: isPeakArena ? 0.34 : 0.28, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  worldGroup.add(motes);
  updaters.push((t, dt) => {
    const arr = moteGeo.attributes.position.array;
    const lim = ARENA_RADIUS + 16;
    for (let i = 0; i < moteCount; i++) {
      const idx = i * 3;
      arr[idx] += (0.70 + Math.sin(t + motePhase[i]) * 0.26) * dt;
      arr[idx + 1] -= (0.24 + Math.cos(t * 1.3 + motePhase[i]) * 0.20) * dt;
      arr[idx + 2] += 0.20 * dt;
      if (arr[idx] > lim) arr[idx] = -lim;
      if (arr[idx + 1] < 0.4) arr[idx + 1] = 16.0;
      if (arr[idx + 2] > lim) arr[idx + 2] = -lim;
    }
    moteGeo.attributes.position.needsUpdate = true;
  });

  return {
    group: worldGroup,
    mapId,
    setShadowQuality(mode) {
      if (mode === 'fast') {
        sunLight.castShadow = false;
      } else {
        sunLight.castShadow = true;
        const sz = mode === 'high' ? 2048 : 1024;
        if (sunLight.shadow.mapSize.x !== sz) {
          sunLight.shadow.mapSize.set(sz, sz);
          if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
        }
      }
    },
    triggerElementalSky(elementId, duration = 3.2) {
      const el = ELEMENTS[elementId];
      if (!el) return;
      skyState.targetTint.setHex(el.skyMid);
      skyState.targetMix = 0.74;
      skyState.targetFog.setHex(el.skyMid);
      skyState.timer = duration;
    },
    update(time, dt) {
      for (const fn of updaters) fn(time, dt);
    },
    dispose() {
      scene.remove(worldGroup);
    }
  };
}

export const buildMondstadtWorld = (scene, toonGradient, isMobile) => buildWorld(scene, toonGradient, isMobile, 'mondstadt');
