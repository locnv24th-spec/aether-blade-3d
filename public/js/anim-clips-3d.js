// Aether Blade 3D v9 — Studio Keyframe Pose Evaluator & Biomechanical Locomotion Animator
// Supports: Multi-Keyframe 3-Phase Combat Clips (Wind-Up -> Explosive Impact -> Follow-Through),
// Asymmetric Athletic Run Stride with Turn-Banking & Exact Footstep Events,
// Charged Attack Stances, and clean extension point for future .vrma Motion-Capture clips!

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function smoothstep(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
function easeInQuad(t) { t = clamp01(t); return t * t; }

// Sample a sorted array of keyframes: [{ t: 0..1, ease: 'smooth'|'snap'|'in', pose: { ... } }]
export function sampleKeyframeTrack(keyframes, p, outPose) {
  const n = keyframes.length;
  if (n === 0) return;
  if (p <= keyframes[0].t) {
    Object.assign(outPose, keyframes[0].pose);
    return;
  }
  if (p >= keyframes[n - 1].t) {
    Object.assign(outPose, keyframes[n - 1].pose);
    return;
  }
  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    if (p >= keyframes[i].t && p <= keyframes[i + 1].t) { idx = i; break; }
  }
  const a = keyframes[idx];
  const b = keyframes[idx + 1];
  const rawT = clamp01((p - a.t) / Math.max(0.0001, b.t - a.t));
  const t = b.ease === 'snap' ? easeOutCubic(rawT) : (b.ease === 'in' ? easeInQuad(rawT) : smoothstep(rawT));

  const keys = new Set([...Object.keys(a.pose), ...Object.keys(b.pose)]);
  for (const k of keys) {
    const va = a.pose[k] !== undefined ? a.pose[k] : (outPose[k] || 0);
    const vb = b.pose[k] !== undefined ? b.pose[k] : (outPose[k] || 0);
    outPose[k] = va + (vb - va) * t;
  }
}

// ---------- 3-PHASE KEYFRAME CLIPS FOR ALL 4 BASIC STRIKES + CHARGED ATTACK + 3 SKILLS ----------
// Note VRM0 Normalized Coordinates: -Z FRONT, +Z BACK, -X LEFT, +X RIGHT
// Impact Event Fires right between Keyframe 1 (Wind-Up Peak ~0.24) and Keyframe 2 (Strike Snap ~0.46)!

const MELEE_STRIKE_CLIPS = {
  // Stance 1: Left-Leg Deep Lunge + Wide Diagonal Right-to-Left Cleave
  strike1: [
    { t: 0.00, pose: { hipsY: -0.07, hipsRotX: -0.06, hipsRotY: -0.25, spineX: -0.10, spineY: -0.45, rArmX: 0.10, rArmY: -0.80, rArmZ: -0.55, rElbowY: 0.55, lArmX: 0.15, lArmY: -0.35, lArmZ: 1.05, lElbowY: -0.85, lLegX: 0.25, lKneeX: -0.35, rLegX: -0.20, rKneeX: -0.25 } },
    { t: 0.22, ease: 'in', pose: { hipsY: -0.14, hipsRotX: -0.12, hipsRotY: -0.58, spineX: -0.18, spineY: -0.96, rArmX: -0.15, rArmY: -1.32, rArmZ: -0.22, rElbowY: 0.42, lArmX: 0.22, lArmY: -0.68, lArmZ: 0.72, lElbowY: -0.95, lLegX: 0.58, lKneeX: -0.74, rLegX: -0.48, rKneeX: -0.32 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.16, hipsRotX: -0.14, hipsRotY: 0.62, spineX: -0.24, spineY: 1.08, rArmX: 0.24, rArmY: 1.32, rArmZ: -0.12, rElbowY: 0.24, lArmX: -0.28, lArmY: 0.72, lArmZ: 0.82, lElbowY: -0.72, lLegX: 0.76, lKneeX: -0.86, rLegX: -0.64, rKneeX: -0.24 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.14, hipsRotX: -0.10, hipsRotY: 0.52, spineX: -0.18, spineY: 0.88, rArmX: 0.16, rArmY: 1.15, rArmZ: -0.24, rElbowY: 0.34, lArmX: -0.20, lArmY: 0.58, lArmZ: 0.92, lElbowY: -0.78, lLegX: 0.66, lKneeX: -0.72, rLegX: -0.52, rKneeX: -0.26 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.07, hipsRotX: -0.04, hipsRotY: 0.18, spineX: -0.08, spineY: 0.32, rArmX: 0.06, rArmY: -0.30, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.04, lArmY: -0.28, lArmZ: 0.98, lElbowY: -0.82, lLegX: 0.22, lKneeX: -0.28, rLegX: -0.18, rKneeX: -0.22 } }
  ],
  // Stance 2: Right-Leg Step-In Counter-Pivot + Rising Left-to-Right Reverse Slash
  strike2: [
    { t: 0.00, pose: { hipsY: -0.15, hipsRotX: -0.10, hipsRotY: 0.48, spineX: -0.18, spineY: 0.82, rArmX: 0.18, rArmY: 1.10, rArmZ: -0.65, rElbowY: 0.40, lArmX: -0.18, lArmY: 0.65, lArmZ: 0.55, lElbowY: -0.62, lLegX: -0.30, lKneeX: -0.32, rLegX: 0.42, rKneeX: -0.52 } },
    { t: 0.22, ease: 'in', pose: { hipsY: -0.20, hipsRotX: -0.14, hipsRotY: 0.62, spineX: -0.22, spineY: 1.02, rArmX: 0.26, rArmY: 1.28, rArmZ: -0.84, rElbowY: 0.46, lArmX: -0.22, lArmY: 0.95, lArmZ: 0.36, lElbowY: -0.55, lLegX: -0.56, lKneeX: -0.36, rLegX: 0.68, rKneeX: -0.80 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.04, hipsRotX: 0.04, hipsRotY: -0.60, spineX: 0.18, spineY: -1.06, rArmX: -0.18, rArmY: -1.24, rArmZ: 0.68, rElbowY: 0.28, lArmX: 0.24, lArmY: -0.95, lArmZ: 0.64, lElbowY: -0.45, lLegX: -0.48, lKneeX: -0.22, rLegX: 0.74, rKneeX: -0.68 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.07, hipsRotX: 0.0, hipsRotY: -0.44, spineX: 0.10, spineY: -0.82, rArmX: -0.12, rArmY: -1.02, rArmZ: 0.46, rElbowY: 0.36, lArmX: 0.16, lArmY: -0.76, lArmZ: 0.78, lElbowY: -0.58, lLegX: -0.36, lKneeX: -0.24, rLegX: 0.58, rKneeX: -0.54 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, hipsRotY: -0.10, spineX: -0.06, spineY: 0.18, rArmX: 0.04, rArmY: -0.36, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.02, lArmY: -0.32, lArmZ: 0.96, lElbowY: -0.82, lLegX: 0.16, lKneeX: -0.24, rLegX: -0.14, rKneeX: -0.20 } }
  ],
  // Stance 3: Blistering 360° Full-Body Whirlwind Spin Slash
  strike3: [
    { t: 0.00, pose: { hipsY: -0.10, hipsRotX: -0.10, hipsRotY: 0.0, spineX: -0.20, spineY: -0.35, rArmX: 0.0, rArmY: -0.65, rArmZ: -0.22, rElbowY: 0.25, lArmX: 0.0, lArmY: -0.45, lArmZ: 0.65, lElbowY: -0.65, lLegX: 0.44, lKneeX: -0.72, rLegX: -0.24, rKneeX: -0.34 } },
    { t: 0.22, ease: 'in', pose: { hipsY: -0.02, hipsRotX: -0.14, hipsRotY: Math.PI * 0.65, spineX: -0.26, spineY: 0.20, rArmX: 0.04, rArmY: 0.18, rArmZ: -0.06, rElbowY: 0.16, lArmX: 0.0, lArmY: -0.42, lArmZ: 0.46, lElbowY: -0.58, lLegX: 0.64, lKneeX: -0.96, rLegX: -0.30, rKneeX: -0.38 } },
    { t: 0.56, ease: 'snap', pose: { hipsY: -0.04, hipsRotX: -0.14, hipsRotY: Math.PI * 1.88, spineX: -0.26, spineY: 0.42, rArmX: 0.04, rArmY: 0.42, rArmZ: -0.08, rElbowY: 0.18, lArmX: 0.0, lArmY: -0.52, lArmZ: 0.58, lElbowY: -0.64, lLegX: 0.52, lKneeX: -0.82, rLegX: -0.28, rKneeX: -0.34 } },
    { t: 0.85, ease: 'smooth', pose: { hipsY: -0.10, hipsRotX: -0.08, hipsRotY: Math.PI * 2.0, spineX: -0.16, spineY: 0.28, rArmX: 0.04, rArmY: -0.10, rArmZ: -0.56, rElbowY: 0.34, lArmX: 0.0, lArmY: -0.40, lArmZ: 0.86, lElbowY: -0.78, lLegX: 0.26, lKneeX: -0.38, rLegX: -0.20, rKneeX: -0.26 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, hipsRotY: Math.PI * 2.0, spineX: -0.08, spineY: 0.24, rArmX: 0.05, rArmY: -0.38, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.02, lArmY: -0.36, lArmZ: 0.94, lElbowY: -0.86, lLegX: 0.18, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  // Stance 4: Heroic Aerial Leap + Crushing Overhead Slam into Grounded Kneel!
  strike4: [
    { t: 0.00, pose: { hipsY: -0.16, hipsRotX: -0.08, hipsRotY: 0.0, spineX: -0.12, spineY: 0.0, rArmX: -0.12, rArmY: 0.35, rArmZ: 0.55, rElbowY: 0.45, lArmX: -0.12, lArmY: -0.35, lArmZ: -0.42, lElbowY: -0.55, lLegX: 0.48, lKneeX: -0.76, rLegX: 0.32, rKneeX: -0.62 } },
    { t: 0.24, ease: 'snap', pose: { hipsY: 0.32, hipsRotX: 0.10, hipsRotY: 0.0, spineX: 0.34, spineY: 0.0, rArmX: -0.32, rArmY: 0.46, rArmZ: 1.32, rElbowY: 0.28, lArmX: -0.28, lArmY: -0.46, lArmZ: -0.92, lElbowY: -0.42, lLegX: 0.84, lKneeX: -1.18, rLegX: -0.34, rKneeX: -0.72 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.26, hipsRotX: -0.22, hipsRotY: 0.12, spineX: -0.62, spineY: 0.22, rArmX: 0.46, rArmY: 0.52, rArmZ: -1.18, rElbowY: 0.24, lArmX: 0.24, lArmY: -0.48, lArmZ: 1.08, lElbowY: -0.44, lLegX: 0.88, lKneeX: -1.16, rLegX: -0.68, rKneeX: -0.84 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.22, hipsRotX: -0.16, hipsRotY: 0.10, spineX: -0.46, spineY: 0.18, rArmX: 0.34, rArmY: 0.38, rArmZ: -1.04, rElbowY: 0.30, lArmX: 0.16, lArmY: -0.42, lArmZ: 1.02, lElbowY: -0.58, lLegX: 0.72, lKneeX: -0.94, rLegX: -0.54, rKneeX: -0.66 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, hipsRotY: 0.0, spineX: -0.08, spineY: 0.26, rArmX: 0.06, rArmY: -0.40, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.02, lArmY: -0.36, lArmZ: 0.94, lElbowY: -0.86, lLegX: 0.20, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ]
};

const BRAWLER_STRIKE_CLIPS = {
  strike1: [
    { t: 0.00, pose: { hipsY: -0.10, hipsRotY: -0.25, spineX: -0.12, spineY: -0.38, lArmX: 0.0, lArmY: -0.45, lArmZ: 0.55, lElbowY: -1.35, rArmX: 0.0, rArmY: 0.48, rArmZ: -0.78, rElbowY: 1.48, lLegX: 0.38, lKneeX: -0.52, rLegX: -0.32, rKneeX: -0.28 } },
    { t: 0.20, ease: 'in', pose: { hipsY: -0.16, hipsRotY: -0.52, spineX: -0.18, spineY: -0.76, lArmX: 0.0, lArmY: -0.65, lArmZ: 0.35, lElbowY: -1.52, rArmX: 0.0, rArmY: 0.55, rArmZ: -0.82, rElbowY: 1.52, lLegX: 0.68, lKneeX: -0.78, rLegX: -0.56, rKneeX: -0.24 } },
    { t: 0.46, ease: 'snap', pose: { hipsY: -0.14, hipsRotY: 0.56, spineX: -0.22, spineY: 0.82, lArmX: 0.14, lArmY: 1.48, lArmZ: 0.08, lElbowY: -0.12, rArmX: -0.10, rArmY: 0.42, rArmZ: -0.84, rElbowY: 1.48, lLegX: 0.74, lKneeX: -0.82, rLegX: -0.62, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.08, hipsRotY: 0.10, spineX: -0.10, spineY: 0.28, lArmX: -0.18, lArmY: -0.62, lArmZ: 0.68, lElbowY: -1.42, rArmX: -0.14, rArmY: 0.46, rArmZ: -0.78, rElbowY: 1.42, lLegX: 0.24, lKneeX: -0.32, rLegX: -0.18, rKneeX: -0.26 } }
  ],
  strike2: [
    { t: 0.00, pose: { hipsY: -0.14, hipsRotY: 0.36, spineX: -0.16, spineY: 0.52, rArmX: 0.0, rArmY: 0.58, rArmZ: -0.45, rElbowY: 1.45, lArmX: 0.0, lArmY: -0.45, lArmZ: 0.78, lElbowY: -1.45, rLegX: 0.42, rKneeX: -0.54, lLegX: -0.36, lKneeX: -0.28 } },
    { t: 0.20, ease: 'in', pose: { hipsY: -0.18, hipsRotY: 0.58, spineX: -0.20, spineY: 0.84, rArmX: 0.0, rArmY: 0.72, rArmZ: -0.32, rElbowY: 1.54, lArmX: 0.0, lArmY: -0.52, lArmZ: 0.82, lElbowY: -1.48, rLegX: 0.70, rKneeX: -0.78, lLegX: -0.58, lKneeX: -0.28 } },
    { t: 0.46, ease: 'snap', pose: { hipsY: -0.12, hipsRotY: -0.60, spineX: -0.22, spineY: -0.88, rArmX: 0.16, rArmY: -1.52, rArmZ: -0.08, rElbowY: 0.12, lArmX: -0.10, lArmY: -0.48, lArmZ: 0.84, lElbowY: -1.48, rLegX: 0.76, rKneeX: -0.80, lLegX: -0.62, lKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.08, hipsRotY: 0.08, spineX: -0.10, spineY: 0.26, lArmX: -0.18, lArmY: -0.62, lArmZ: 0.68, lElbowY: -1.42, rArmX: -0.14, rArmY: 0.46, rArmZ: -0.78, rElbowY: 1.42, lLegX: 0.24, lKneeX: -0.32, rLegX: -0.18, rKneeX: -0.26 } }
  ],
  strike3: MELEE_STRIKE_CLIPS.strike3,
  strike4: MELEE_STRIKE_CLIPS.strike4
};

const RANGED_STRIKE_CLIPS = {
  strike1: [
    { t: 0.00, pose: { hipsY: -0.06, hipsRotY: -0.22, spineX: -0.06, spineY: -0.35, rArmX: 0.0, rArmY: 0.75, rArmZ: -0.40, rElbowY: 0.85, lArmX: 0.0, lArmY: -0.72, lArmZ: 0.48, lElbowY: -0.38, lLegX: 0.34, lKneeX: -0.42, rLegX: -0.28, rKneeX: -0.22 } },
    { t: 0.24, ease: 'in', pose: { hipsY: -0.10, hipsRotY: -0.40, spineX: -0.10, spineY: -0.62, rArmX: 0.0, rArmY: 1.18, rArmZ: -0.16, rElbowY: 1.02, lArmX: 0.0, lArmY: -0.92, lArmZ: 0.26, lElbowY: -0.28, lLegX: 0.56, lKneeX: -0.62, rLegX: -0.46, rKneeX: -0.24 } },
    { t: 0.50, ease: 'snap', pose: { hipsY: -0.07, hipsRotY: 0.38, spineX: -0.08, spineY: 0.62, rArmX: 0.0, rArmY: -0.25, rArmZ: -0.14, rElbowY: 0.22, lArmX: 0.0, lArmY: -0.82, lArmZ: 0.34, lElbowY: -0.32, lLegX: 0.52, lKneeX: -0.56, rLegX: -0.42, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.05, hipsRotY: 0.0, spineX: -0.06, spineY: -0.24, rArmX: 0.0, rArmY: 0.26, rArmZ: -0.98, rElbowY: 0.78, lArmX: 0.0, lArmY: -0.48, lArmZ: 0.84, lElbowY: -0.44, lLegX: 0.18, lKneeX: -0.22, rLegX: -0.14, rKneeX: -0.18 } }
  ],
  strike2: [
    { t: 0.00, pose: { hipsY: -0.08, hipsRotY: 0.28, spineX: -0.08, spineY: 0.42, lArmX: 0.0, lArmY: -0.85, lArmZ: 0.35, lElbowY: -0.82, rArmX: 0.0, rArmY: 0.45, rArmZ: -0.78, rElbowY: 0.75, rLegX: 0.42, rKneeX: -0.48, lLegX: -0.32, lKneeX: -0.24 } },
    { t: 0.24, ease: 'in', pose: { hipsY: -0.12, hipsRotY: 0.46, spineX: -0.12, spineY: 0.68, lArmX: 0.0, lArmY: -1.16, lArmZ: 0.16, lElbowY: -0.96, rArmX: 0.0, rArmY: 0.35, rArmZ: -0.82, rElbowY: 0.78, rLegX: 0.58, rKneeX: -0.64, lLegX: -0.46, lKneeX: -0.24 } },
    { t: 0.50, ease: 'snap', pose: { hipsY: -0.06, hipsRotY: -0.40, spineX: -0.08, spineY: -0.64, lArmX: 0.0, lArmY: 0.22, lArmZ: 0.14, lElbowY: -0.22, rArmX: 0.0, rArmY: 0.25, rArmZ: -0.82, rElbowY: 0.66, rLegX: 0.54, rKneeX: -0.58, lLegX: -0.42, lKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.05, hipsRotY: 0.0, spineX: -0.06, spineY: -0.24, rArmX: 0.0, rArmY: 0.26, rArmZ: -0.98, rElbowY: 0.78, lArmX: 0.0, lArmY: -0.48, lArmZ: 0.84, lElbowY: -0.44, lLegX: 0.18, lKneeX: -0.22, rLegX: -0.14, rKneeX: -0.18 } }
  ],
  strike3: MELEE_STRIKE_CLIPS.strike3,
  strike4: [
    { t: 0.00, pose: { hipsY: -0.10, spineX: -0.10, rArmZ: 0.12, rArmY: 0.95, lArmZ: -0.12, lArmY: -0.95, lLegX: 0.36, lKneeX: -0.52, rLegX: -0.24, rKneeX: -0.32 } },
    { t: 0.24, ease: 'snap', pose: { hipsY: 0.28, spineX: 0.12, rArmZ: 0.58, rArmY: 1.18, lArmZ: -0.58, lArmY: -1.18, lLegX: 0.72, lKneeX: -1.04, rLegX: -0.34, rKneeX: -0.58 } },
    { t: 0.52, ease: 'snap', pose: { hipsY: -0.10, spineX: -0.24, rArmZ: -0.36, rArmY: 1.24, lArmZ: 0.36, lArmY: -1.24, lLegX: 0.62, lKneeX: -0.82, rLegX: -0.44, rKneeX: -0.48 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.05, spineX: -0.06, rArmZ: -0.98, rArmY: 0.26, lArmZ: 0.84, lArmY: -0.48, lLegX: 0.18, lKneeX: -0.22, rLegX: -0.14, rKneeX: -0.18 } }
  ]
};

// 3 Distinct Skill Cast Clips (E = Dash/Slash Surge, Q = Ground-Shatter/Cast Slam, F = Radiant Guard Release) + Charged Release!
const SKILL_CLIPS = {
  skill1: [
    { t: 0.00, pose: { hipsY: -0.14, hipsRotX: -0.14, hipsRotY: -0.48, spineX: -0.24, spineY: -0.82, rArmX: -0.15, rArmY: -1.15, rArmZ: -0.26, rElbowY: 0.45, lArmX: 0.15, lArmY: -0.55, lArmZ: 0.65, lElbowY: -0.85, lLegX: 0.64, lKneeX: -0.84, rLegX: -0.58, rKneeX: -0.32 } },
    { t: 0.28, ease: 'snap', pose: { hipsY: -0.18, hipsRotX: -0.22, hipsRotY: 0.68, spineX: -0.32, spineY: 1.12, rArmX: 0.28, rArmY: 1.38, rArmZ: -0.10, rElbowY: 0.20, lArmX: -0.28, lArmY: 0.92, lArmZ: 0.22, lElbowY: -0.38, lLegX: 0.82, lKneeX: -0.96, rLegX: -0.68, rKneeX: -0.28 } },
    { t: 0.72, ease: 'smooth', pose: { hipsY: -0.14, hipsRotX: -0.14, hipsRotY: 0.50, spineX: -0.22, spineY: 0.86, rArmX: 0.18, rArmY: 1.12, rArmZ: -0.24, rElbowY: 0.30, lArmX: -0.20, lArmY: 0.72, lArmZ: 0.48, lElbowY: -0.54, lLegX: 0.64, lKneeX: -0.76, rLegX: -0.52, rKneeX: -0.28 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, hipsRotY: 0.10, spineX: -0.08, spineY: 0.26, rArmX: 0.05, rArmY: -0.38, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.02, lArmY: -0.36, lArmZ: 0.94, lElbowY: -0.86, lLegX: 0.20, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  skill2: MELEE_STRIKE_CLIPS.strike4,
  skill3: [
    { t: 0.00, pose: { hipsY: -0.14, hipsRotX: -0.08, spineX: -0.18, chestX: -0.12, rArmZ: -0.68, rArmY: 0.75, rElbowY: 1.18, lArmZ: 0.68, lArmY: -0.75, lElbowY: -1.18, lLegX: 0.34, lKneeX: -0.54, rLegX: -0.28, rKneeX: -0.44 } },
    { t: 0.34, ease: 'snap', pose: { hipsY: 0.04, hipsRotX: 0.08, spineX: 0.20, chestX: 0.22, rArmZ: 0.38, rArmY: -0.65, rElbowY: 0.22, lArmZ: -0.38, lArmY: 0.65, lElbowY: -0.22, lLegX: 0.18, lKneeX: -0.22, rLegX: -0.14, rKneeX: -0.18 } },
    { t: 0.76, ease: 'smooth', pose: { hipsY: -0.02, hipsRotX: 0.04, spineX: 0.10, chestX: 0.12, rArmZ: -0.18, rArmY: -0.48, rElbowY: 0.34, lArmZ: 0.18, lArmY: 0.48, lElbowY: -0.34, lLegX: 0.18, lKneeX: -0.24, rLegX: -0.14, rKneeX: -0.20 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, spineX: -0.08, chestX: -0.03, rArmZ: -0.88, rArmY: -0.38, rElbowY: 0.40, lArmZ: 0.94, lArmY: -0.36, lElbowY: -0.86, lLegX: 0.20, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  charged_release: [
    { t: 0.00, pose: { hipsY: -0.18, hipsRotY: -0.65, spineX: -0.24, spineY: -1.05, rArmZ: 0.42, rArmY: -1.25, rElbowY: 0.40, lArmZ: 0.62, lArmY: -0.85, lElbowY: -0.92, lLegX: 0.72, lKneeX: -0.94, rLegX: -0.64, rKneeX: -0.38 } },
    { t: 0.36, ease: 'snap', pose: { hipsY: -0.06, hipsRotY: Math.PI * 1.9, spineX: -0.28, spineY: 1.15, rArmZ: -0.08, rArmY: 1.25, rElbowY: 0.18, lArmZ: 0.18, lArmY: 0.85, lElbowY: -0.35, lLegX: 0.76, lKneeX: -0.88, rLegX: -0.58, rKneeX: -0.32 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.14, hipsRotY: Math.PI * 2.0, spineX: -0.20, spineY: 0.62, rArmZ: -0.42, rArmY: 0.75, rElbowY: 0.32, lArmZ: 0.64, lArmY: 0.38, lElbowY: -0.58, lLegX: 0.52, lKneeX: -0.64, rLegX: -0.42, rKneeX: -0.28 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotY: Math.PI * 2.0, spineX: -0.08, spineY: 0.26, rArmZ: -0.88, rArmY: -0.38, rElbowY: 0.40, lArmZ: 0.94, lArmY: -0.36, lElbowY: -0.86, lLegX: 0.20, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  plunge_land: [
    { t: 0.00, pose: { hipsY: 0.08, hipsRotX: -0.22, spineX: -0.48, rArmX: 0.48, rArmY: 0.62, rArmZ: -1.16, rElbowY: 0.35, lArmX: 0.26, lArmY: -0.55, lArmZ: 0.85, lElbowY: -0.72, lLegX: 0.92, lKneeX: -1.32, rLegX: -0.58, rKneeX: -0.96 } },
    { t: 0.24, ease: 'snap', pose: { hipsY: -0.36, hipsRotX: -0.28, spineX: -0.64, rArmX: 0.56, rArmY: 0.52, rArmZ: -1.24, rElbowY: 0.24, lArmX: 0.32, lArmY: -0.68, lArmZ: 1.12, lElbowY: -0.86, lLegX: 1.04, lKneeX: -1.42, rLegX: -0.72, rKneeX: -1.12 } },
    { t: 0.68, ease: 'smooth', pose: { hipsY: -0.30, hipsRotX: -0.20, spineX: -0.48, rArmX: 0.42, rArmY: 0.40, rArmZ: -1.10, rElbowY: 0.32, lArmX: 0.22, lArmY: -0.52, lArmZ: 1.04, lElbowY: -0.82, lLegX: 0.84, lKneeX: -1.12, rLegX: -0.56, rKneeX: -0.88 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, spineX: -0.08, rArmX: 0.06, rArmY: -0.38, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.02, lArmY: -0.36, lArmZ: 0.94, lElbowY: -0.86, lLegX: 0.20, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  teleport_cast: [
    { t: 0.00, pose: { hipsY: -0.14, hipsRotX: -0.16, hipsRotY: -0.35, spineX: -0.26, spineY: -0.45, rArmX: -0.22, rArmY: 0.95, rArmZ: -0.48, rElbowY: 1.38, lArmX: -0.16, lArmY: -0.75, lArmZ: 0.72, lElbowY: -1.15, lLegX: 0.62, lKneeX: -0.88, rLegX: -0.54, rKneeX: -0.42 } },
    { t: 0.35, ease: 'snap', pose: { hipsY: -0.24, hipsRotX: -0.34, hipsRotY: 0.42, spineX: -0.48, spineY: 0.56, rArmX: 0.12, rArmY: 1.24, rArmZ: -0.18, rElbowY: 0.28, lArmX: -0.26, lArmY: 0.85, lArmZ: 0.56, lElbowY: -0.48, lLegX: 0.82, lKneeX: -1.06, rLegX: -0.74, rKneeX: -0.48 } },
    { t: 0.75, ease: 'smooth', pose: { hipsY: -0.16, hipsRotX: -0.18, hipsRotY: 0.24, spineX: -0.28, spineY: 0.32, rArmX: 0.08, rArmY: 0.68, rArmZ: -0.52, rElbowY: 0.42, lArmX: -0.12, lArmY: 0.42, lArmZ: 0.78, lElbowY: -0.68, lLegX: 0.48, lKneeX: -0.62, rLegX: -0.42, rKneeX: -0.34 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.04, hipsRotY: 0.0, spineX: -0.08, spineY: 0.24, rArmX: 0.05, rArmY: -0.38, rArmZ: -0.88, rElbowY: 0.40, lArmX: 0.02, lArmY: -0.36, lArmZ: 0.94, lElbowY: -0.86, lLegX: 0.20, lKneeX: -0.26, rLegX: -0.16, rKneeX: -0.22 } }
  ]
};

// Dedicated 4-Hit Fluid Anime Ki-Master Palm-Thrust Choreography (Solaris!)
const KI_MASTER_STRIKE_CLIPS = {
  // Hit 1: Crisp Right-Palm Forward Ki Thrust
  strike1: [
    { t: 0.00, pose: { hipsY: -0.08, hipsRotY: -0.28, spineX: -0.08, spineY: -0.42, rArmX: 0.0, rArmY: -0.58, rArmZ: -0.72, rElbowY: 1.28, lArmX: 0.0, lArmY: -0.42, lArmZ: 0.88, lElbowY: -0.78, lLegX: 0.32, lKneeX: -0.42, rLegX: -0.26, rKneeX: -0.24 } },
    { t: 0.22, ease: 'in', pose: { hipsY: -0.13, hipsRotY: -0.52, spineX: -0.14, spineY: -0.76, rArmX: -0.12, rArmY: -0.82, rArmZ: -0.62, rElbowY: 1.48, lArmX: 0.06, lArmY: -0.62, lArmZ: 0.66, lElbowY: -0.92, lLegX: 0.56, lKneeX: -0.68, rLegX: -0.46, rKneeX: -0.26 } },
    { t: 0.46, ease: 'snap', pose: { hipsY: -0.11, hipsRotY: 0.48, spineX: -0.16, spineY: 0.78, rArmX: 0.04, rArmY: 1.38, rArmZ: -0.06, rElbowY: 0.08, lArmX: -0.10, lArmY: 0.52, lArmZ: 0.92, lElbowY: -1.10, lLegX: 0.64, lKneeX: -0.74, rLegX: -0.52, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.07, hipsRotY: 0.06, spineX: -0.08, spineY: 0.24, rArmX: 0.08, rArmY: -0.26, rArmZ: -0.94, rElbowY: 0.78, lArmX: 0.06, lArmY: -0.40, lArmZ: 0.94, lElbowY: -0.88, lLegX: 0.22, lKneeX: -0.28, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  // Hit 2: Fluid Left-Palm Counter-Pivot Ki Wave
  strike2: [
    { t: 0.00, pose: { hipsY: -0.10, hipsRotY: 0.34, spineX: -0.10, spineY: 0.48, lArmX: 0.0, lArmY: 0.52, lArmZ: 0.72, lElbowY: -1.28, rArmX: 0.0, rArmY: 0.44, rArmZ: -0.86, rElbowY: 0.88, rLegX: 0.36, rKneeX: -0.44, lLegX: -0.30, lKneeX: -0.24 } },
    { t: 0.22, ease: 'in', pose: { hipsY: -0.14, hipsRotY: 0.56, spineX: -0.14, spineY: 0.82, lArmX: -0.12, lArmY: 0.82, lArmZ: 0.62, lElbowY: -1.48, rArmX: 0.06, rArmY: 0.60, rArmZ: -0.68, rElbowY: 0.96, rLegX: 0.58, rKneeX: -0.68, lLegX: -0.48, lKneeX: -0.26 } },
    { t: 0.46, ease: 'snap', pose: { hipsY: -0.10, hipsRotY: -0.50, spineX: -0.16, spineY: -0.82, lArmX: 0.04, lArmY: -1.38, lArmZ: 0.06, lElbowY: -0.08, rArmX: -0.10, rArmY: -0.52, rArmZ: -0.92, rElbowY: 1.12, rLegX: 0.64, rKneeX: -0.74, lLegX: -0.52, lKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.07, hipsRotY: -0.04, spineX: -0.08, spineY: 0.24, rArmX: 0.08, rArmY: -0.26, rArmZ: -0.94, rElbowY: 0.78, lArmX: 0.06, lArmY: -0.40, lArmZ: 0.94, lElbowY: -0.88, lLegX: 0.22, lKneeX: -0.28, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  // Hit 3: Athletic Twin-Palm Crossing Surge (Fires Dual Spiraling Comets!)
  strike3: [
    { t: 0.00, pose: { hipsY: -0.12, hipsRotY: 0.0, spineX: -0.12, spineY: 0.0, rArmX: 0.0, rArmY: 0.65, rArmZ: -0.52, rElbowY: 1.18, lArmX: 0.0, lArmY: -0.65, lArmZ: 0.52, lElbowY: -1.18, lLegX: 0.36, lKneeX: -0.54, rLegX: -0.28, rKneeX: -0.34 } },
    { t: 0.24, ease: 'in', pose: { hipsY: -0.16, hipsRotY: -0.16, spineX: -0.18, spineY: -0.20, rArmX: -0.10, rArmY: -0.42, rArmZ: -0.25, rElbowY: 1.38, lArmX: -0.10, lArmY: 0.42, lArmZ: 0.25, lElbowY: -1.38, lLegX: 0.54, lKneeX: -0.74, rLegX: -0.44, rKneeX: -0.36 } },
    { t: 0.50, ease: 'snap', pose: { hipsY: -0.06, hipsRotY: 0.14, spineX: -0.22, spineY: 0.18, rArmX: 0.08, rArmY: 1.28, rArmZ: -0.08, rElbowY: 0.12, lArmX: 0.08, lArmY: -1.28, lArmZ: 0.08, lElbowY: -0.12, lLegX: 0.62, lKneeX: -0.72, rLegX: -0.48, rKneeX: -0.26 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.07, hipsRotY: 0.0, spineX: -0.08, spineY: 0.24, rArmX: 0.08, rArmY: -0.26, rArmZ: -0.94, rElbowY: 0.78, lArmX: 0.06, lArmY: -0.40, lArmZ: 0.94, lElbowY: -0.88, lLegX: 0.22, lKneeX: -0.28, rLegX: -0.16, rKneeX: -0.22 } }
  ],
  // Hit 4 (Finisher): Heroic Two-Handed Kameha-Pulse Thrust!
  strike4: [
    { t: 0.00, pose: { hipsY: -0.14, hipsRotY: -0.52, spineX: -0.14, spineY: -0.64, rArmX: 0.10, rArmY: -0.85, rArmZ: -0.68, rElbowY: 1.38, lArmX: 0.10, lArmY: -0.42, lArmZ: 0.58, lElbowY: -1.32, lLegX: 0.54, lKneeX: -0.78, rLegX: -0.46, rKneeX: -0.48 } },
    { t: 0.26, ease: 'in', pose: { hipsY: -0.18, hipsRotY: -0.68, spineX: -0.18, spineY: -0.82, rArmX: 0.14, rArmY: -1.04, rArmZ: -0.58, rElbowY: 1.52, lArmX: 0.14, lArmY: -0.65, lArmZ: 0.44, lElbowY: -1.48, lLegX: 0.66, lKneeX: -0.88, rLegX: -0.54, rKneeX: -0.54 } },
    { t: 0.50, ease: 'snap', pose: { hipsY: -0.04, hipsRotY: 0.06, spineX: -0.24, spineY: 0.08, rArmX: 0.02, rArmY: 1.44, rArmZ: -0.04, rElbowY: 0.06, lArmX: 0.02, lArmY: -1.44, lArmZ: 0.04, lElbowY: -0.06, lLegX: 0.72, lKneeX: -0.76, rLegX: -0.58, rKneeX: -0.24 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.08, hipsRotY: 0.04, spineX: -0.18, spineY: 0.06, rArmX: 0.02, rArmY: 1.32, rArmZ: -0.12, rElbowY: 0.12, lArmX: 0.02, lArmY: -1.32, lArmZ: 0.12, lElbowY: -0.12, lLegX: 0.60, lKneeX: -0.64, rLegX: -0.46, rKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.07, hipsRotY: 0.0, spineX: -0.08, spineY: 0.24, rArmX: 0.08, rArmY: -0.26, rArmZ: -0.94, rElbowY: 0.78, lArmX: 0.06, lArmY: -0.40, lArmZ: 0.94, lElbowY: -0.88, lLegX: 0.22, lKneeX: -0.28, rLegX: -0.16, rKneeX: -0.22 } }
  ]
};

export function evaluateBurstPose(heroId, p, outPose) {
  const lift = Math.min(1, p * 2.2);
  const snap = Math.max(0, Math.min(1, (p - 0.35) / 0.35));
  if (heroId === 'solaris') {
    outPose.hipsY = 0.26 + Math.sin(p * Math.PI) * 0.18;
    outPose.spineX = 0.22 - snap * 0.52; outPose.headX = -0.28 + snap * 0.36;
    outPose.rArmZ = 1.48 - snap * 1.56; outPose.rArmY = 0.18 + snap * 1.15; outPose.rElbowY = 0.14;
    outPose.lArmZ = -1.48 + snap * 1.56; outPose.lArmY = -0.18 - snap * 1.15; outPose.lElbowY = -0.14;
  } else if (heroId === 'gojo') {
    outPose.hipsY = 0.22 + Math.sin(p * Math.PI) * 0.14;
    outPose.spineX = 0.10 - snap * 0.28; outPose.spineY = -0.32 + snap * 0.42;
    outPose.rArmZ = -0.35 + snap * 0.30; outPose.rArmY = 1.18 + snap * 0.28; outPose.rElbowY = 1.38 - snap * 1.32;
    outPose.lArmZ = 0.85 - snap * 0.80; outPose.lArmY = -0.45 - snap * 0.95; outPose.lElbowY = -0.95 + snap * 0.88;
  } else if (heroId === 'renji') {
    outPose.hipsY = -0.06 + snap * 0.18;
    outPose.spineX = -0.18 + snap * 0.42; outPose.headX = 0.18 - snap * 0.36;
    outPose.rArmZ = -0.58 + snap * 0.92; outPose.rArmY = 0.88 - snap * 1.52; outPose.rElbowY = 1.25 - snap * 1.05;
    outPose.lArmZ = 0.58 - snap * 0.92; outPose.lArmY = -0.88 + snap * 1.52; outPose.lElbowY = -1.25 + snap * 1.05;
  } else if (heroId === 'toji') {
    // TOJI FUSHIGURO: Fluid, Badass Inverted Spear Draw & Ready Stance (Draws blade cleanly across body into poised lethal crouch!)
    const draw = Math.min(1, p * 2.1);
    const snap = Math.max(0, Math.min(1, (p - 0.36) / 0.38));
    outPose.hipsY = -0.06 - draw * 0.14 + snap * 0.06;
    outPose.spineX = -0.06 - draw * 0.24;
    outPose.spineY = -0.45 * draw + snap * 1.15;
    outPose.headX = 0.08 + draw * 0.10;
    outPose.lLegX = 0.28 + draw * 0.44; outPose.lKneeX = -0.34 - draw * 0.56;
    outPose.rLegX = -0.22 - draw * 0.36; outPose.rKneeX = -0.22 - draw * 0.26;
    outPose.rArmZ = -1.22 + draw * 0.72 - snap * 0.24;
    outPose.rArmY = -0.45 - draw * 0.65 + snap * 1.95;
    outPose.rElbowY = 0.52 + draw * 0.82 - snap * 1.12;
    outPose.lArmZ = 1.22 - draw * 0.44; outPose.lArmY = 0.25 - snap * 0.72; outPose.lElbowY = -0.45 - draw * 0.58;
  } else if (heroId === 'megumi') {
    // MEGUMI FUSHIGURO: Iconic Chimera Shadow Garden Two-Hand Shadow-Sign Domain Seal!
    const seal = Math.sin(Math.min(1, p * 1.35) * Math.PI);
    outPose.hipsY = -0.10 - seal * 0.08;
    outPose.spineX = -0.16 - seal * 0.12; outPose.spineY = 0; outPose.headX = 0.12;
    outPose.rArmX = -0.36; outPose.rArmY = 0.78; outPose.rArmZ = -0.68; outPose.rElbowY = 1.54;
    outPose.lArmX = -0.36; outPose.lArmY = -0.78; outPose.lArmZ = 0.68; outPose.lElbowY = -1.54;
    outPose.lLegX = 0.34; outPose.lKneeX = -0.48; outPose.rLegX = -0.26; outPose.rKneeX = -0.34;
  } else if (heroId === 'raijin' || heroId === 'kuro') {
    outPose.hipsY = -0.26 + snap * 0.16; outPose.spineX = -0.38; outPose.spineY = -0.88 + snap * 1.85;
    outPose.lLegX = 0.82; outPose.lKneeX = -1.10; outPose.rLegX = -0.64; outPose.rKneeX = -0.48;
    outPose.rArmZ = -0.64 + snap * 0.82; outPose.rArmY = -1.15 + snap * 2.45; outPose.rElbowY = 0.65 - snap * 0.45;
    outPose.lArmZ = 0.72; outPose.lArmY = 0.65 - snap * 1.20; outPose.lElbowY = -0.92;
  } else if (heroId === 'selene' || heroId === 'aurelia' || heroId === 'chronos') {
    outPose.hipsY = 0.32 + Math.sin(p * Math.PI) * 0.18;
    outPose.spineX = 0.16; outPose.headX = -0.10;
    outPose.rArmZ = -0.12 + lift * 0.55; outPose.rArmY = -0.42; outPose.rElbowY = 0.22;
    outPose.lArmZ = 0.12 - lift * 0.55; outPose.lArmY = 0.42; outPose.lElbowY = -0.22;
    outPose.lLegX = 0.28; outPose.lKneeX = -0.58; outPose.rLegX = -0.12; outPose.rKneeX = -0.34;
  } else if (heroId === 'sukuna') {
    // RYOMEN SUKUNA: Iconic Enmaten Domain Expansion Hand Seal (Phục Ma Ngự Trù Tử!) — Both Hands Clamped at Chest, Head Tilted Back Laughing!
    outPose.hipsY = -0.04 + Math.sin(p * Math.PI) * 0.14;
    outPose.spineX = 0.14; outPose.headX = -0.18; outPose.headZ = -0.08;
    outPose.rArmX = -0.42; outPose.rArmY = 0.72; outPose.rArmZ = -0.82; outPose.rElbowY = 1.65;
    outPose.lArmX = -0.42; outPose.lArmY = -0.72; outPose.lArmZ = 0.82; outPose.lElbowY = -1.65;
    outPose.lLegX = 0.22; outPose.lKneeX = -0.28; outPose.rLegX = -0.18; outPose.rKneeX = -0.24;
  } else if (heroId === 'atlas') {
    outPose.hipsY = 0.18 - snap * 0.48; outPose.spineX = 0.26 - snap * 0.86;
    outPose.rArmZ = 1.25 - snap * 2.38; outPose.rArmY = 0.32; outPose.rElbowY = 0.42;
    outPose.lArmZ = -1.25 + snap * 2.38; outPose.lArmY = -0.32; outPose.lElbowY = -0.42;
    outPose.lLegX = 0.45 + snap * 0.52; outPose.lKneeX = -0.65 - snap * 0.72;
  } else {
    outPose.hipsY = -0.02 + Math.sin(p * Math.PI) * 0.22;
    outPose.spineX = 0.20 - snap * 0.44; outPose.spineY = -0.34 + snap * 0.72;
    outPose.rArmZ = 1.28 - snap * 1.95; outPose.rArmY = 0.48; outPose.rElbowY = 0.20;
    outPose.lArmZ = 0.65; outPose.lArmY = -0.55; outPose.lElbowY = -0.82;
  }
}

// BESPOKE SHINJUKU GOJO SATORU (JJK) ULTRA-BADASS 4-HIT HAND-TO-HAND TAIJUTSU COMBO!
const GOJO_STRIKE_CLIPS = {
  // Hit 1: Chưởng Đẩy Lục Nhãn — Lightning-fast Right Open-Palm Jab with Sharp Hip-Whip!
  strike1: [
    { t: 0.00, pose: { hipsY: -0.05, hipsRotX: -0.04, hipsRotY: -0.28, spineX: -0.08, spineY: -0.44, rArmX: -0.14, rArmY: -0.62, rArmZ: -0.72, rElbowY: 1.38, lArmX: 0.08, lArmY: -0.48, lArmZ: 0.88, lElbowY: -0.96, lLegX: 0.28, lKneeX: -0.36, rLegX: -0.24, rKneeX: -0.22 } },
    { t: 0.20, ease: 'in', pose: { hipsY: -0.13, hipsRotX: -0.10, hipsRotY: -0.58, spineX: -0.16, spineY: -0.84, rArmX: -0.18, rArmY: -1.04, rArmZ: -0.48, rElbowY: 1.56, lArmX: 0.12, lArmY: -0.74, lArmZ: 0.56, lElbowY: -1.14, lLegX: 0.62, lKneeX: -0.74, rLegX: -0.50, rKneeX: -0.28 } },
    { t: 0.44, ease: 'snap', pose: { hipsY: -0.10, hipsRotX: -0.14, hipsRotY: 0.66, spineX: -0.20, spineY: 1.02, rArmX: 0.02, rArmY: 1.52, rArmZ: -0.04, rElbowY: 0.04, lArmX: -0.16, lArmY: 0.78, lArmZ: 0.94, lElbowY: -1.28, lLegX: 0.76, lKneeX: -0.84, rLegX: -0.60, rKneeX: -0.22 } },
    { t: 0.76, ease: 'smooth', pose: { hipsY: -0.08, hipsRotX: -0.08, hipsRotY: 0.44, spineX: -0.14, spineY: 0.72, rArmX: 0.02, rArmY: 1.24, rArmZ: -0.18, rElbowY: 0.22, lArmX: -0.10, lArmY: 0.52, lArmZ: 0.98, lElbowY: -1.04, lLegX: 0.54, lKneeX: -0.62, rLegX: -0.42, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.02, hipsRotX: 0.0, hipsRotY: 0.06, spineX: 0.02, spineY: 0.22, rArmX: -0.26, rArmY: 0.58, rArmZ: -0.60, rElbowY: 1.32, lArmX: 0.06, lArmY: -0.32, lArmZ: 0.90, lElbowY: -0.64, lLegX: 0.14, lKneeX: -0.14, rLegX: -0.12, rKneeX: -0.14 } }
  ],
  // Hit 2: Liên Hoàn Quyền (Gojo vs Miguel!) — Blistering Left Hook -> Right Cross -> Left Palm Triple Hand-to-Hand Flurry!
  strike2: [
    { t: 0.00, pose: { hipsY: -0.12, hipsRotX: -0.10, hipsRotY: 0.48, spineX: -0.16, spineY: 0.72, lArmX: 0.04, lArmY: 0.74, lArmZ: 0.58, lElbowY: -1.48, rArmX: 0.0, rArmY: 0.52, rArmZ: -0.78, rElbowY: 1.44, lLegX: -0.38, lKneeX: -0.34, rLegX: 0.52, rKneeX: -0.62 } },
    { t: 0.24, ease: 'snap', pose: { hipsY: -0.14, hipsRotX: -0.14, hipsRotY: -0.62, spineX: -0.22, spineY: -0.96, lArmX: 0.06, lArmY: -1.50, lArmZ: 0.06, lElbowY: -0.08, rArmX: -0.12, rArmY: -0.78, rArmZ: -0.68, rElbowY: 1.54, lLegX: -0.52, lKneeX: -0.28, rLegX: 0.72, rKneeX: -0.78 } },
    { t: 0.50, ease: 'snap', pose: { hipsY: -0.12, hipsRotX: -0.14, hipsRotY: 0.66, spineX: -0.22, spineY: 1.02, lArmX: -0.12, lArmY: 0.82, lArmZ: 0.74, lElbowY: -1.48, rArmX: 0.06, rArmY: 1.52, rArmZ: -0.06, rElbowY: 0.06, lLegX: 0.68, lKneeX: -0.78, rLegX: -0.56, rKneeX: -0.26 } },
    { t: 0.76, ease: 'snap', pose: { hipsY: -0.10, hipsRotX: -0.10, hipsRotY: -0.58, spineX: -0.18, spineY: -0.88, lArmX: 0.04, lArmY: -1.46, lArmZ: 0.08, lElbowY: -0.10, rArmX: -0.08, rArmY: -0.64, rArmZ: -0.76, rElbowY: 1.38, lLegX: 0.44, lKneeX: -0.54, rLegX: -0.38, rKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.02, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.02, spineY: 0.22, rArmX: -0.26, rArmY: 0.58, rArmZ: -0.60, rElbowY: 1.32, lArmX: 0.06, lArmY: -0.32, lArmZ: 0.90, lElbowY: -0.64, lLegX: 0.14, lKneeX: -0.14, rLegX: -0.12, rKneeX: -0.14 } }
  ],
  // Hit 3: Toàn Phong Lục Nhãn Cước — Explosive 360° Spinning Roundhouse Kick + Rising Hand-Blade!
  strike3: [
    { t: 0.00, pose: { hipsY: -0.10, hipsRotX: -0.08, hipsRotY: 0.28, spineX: -0.12, spineY: 0.36, lArmZ: 0.68, lArmY: -0.54, lElbowY: -1.12, rArmZ: -0.68, rArmY: 0.54, rElbowY: 1.12, lLegX: 0.36, lKneeX: -0.48, rLegX: -0.28, rKneeX: -0.34 } },
    { t: 0.24, ease: 'in', pose: { hipsY: 0.12, hipsRotX: 0.06, hipsRotY: Math.PI * 0.72, spineX: 0.18, spineZ: -0.28, spineY: -0.28, lArmZ: 0.38, lArmY: -0.68, lElbowY: -0.82, rArmZ: -0.38, rArmY: 0.68, rElbowY: 0.82, lLegX: 0.24, lKneeX: -0.36, rLegX: 1.24, rKneeX: -1.18 } },
    { t: 0.52, ease: 'snap', pose: { hipsY: 0.18, hipsRotX: 0.12, hipsRotY: Math.PI * 1.85, spineX: 0.26, spineZ: -0.36, spineY: -0.46, lArmZ: 0.28, lArmY: -0.82, lElbowY: -0.48, rArmZ: -0.44, rArmY: 0.84, rElbowY: 0.44, lLegX: -0.16, lKneeX: -0.22, rLegX: 1.56, rLegZ: 0.38, rKneeX: -0.08 } },
    { t: 0.82, ease: 'smooth', pose: { hipsY: -0.06, hipsRotX: -0.06, hipsRotY: Math.PI * 2.0, spineX: -0.08, spineZ: 0, spineY: 0.18, lArmZ: 0.78, lArmY: -0.42, lElbowY: -0.78, rArmZ: -0.68, rArmY: 0.44, rElbowY: 1.12, lLegX: 0.26, lKneeX: -0.36, rLegX: -0.22, rKneeX: -0.26 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.02, hipsRotX: 0.0, hipsRotY: Math.PI * 2.0, spineX: 0.02, spineZ: 0, spineY: 0.22, rArmX: -0.26, rArmY: 0.58, rArmZ: -0.60, rElbowY: 1.32, lArmX: 0.06, lArmY: -0.32, lArmZ: 0.90, lElbowY: -0.64, lLegX: 0.14, lKneeX: -0.14, rLegX: -0.12, rKneeX: -0.14 } }
  ],
  // Hit 4 (Finisher): ⚡ HẮC THIỂM: NHẤT THỐN QUYỀN — Deep Coiled One-Inch Black Flash Gut-Punch Explosion!
  strike4: [
    { t: 0.00, pose: { hipsY: -0.16, hipsRotX: -0.10, hipsRotY: -0.52, spineX: -0.18, spineY: -0.78, rArmX: 0.12, rArmY: -1.12, rArmZ: -0.48, rElbowY: 1.54, lArmX: 0.0, lArmY: -0.92, lArmZ: 0.22, lElbowY: -0.32, lLegX: 0.62, lKneeX: -0.82, rLegX: -0.54, rKneeX: -0.42 } },
    { t: 0.26, ease: 'in', pose: { hipsY: -0.25, hipsRotX: -0.16, hipsRotY: -0.82, spineX: -0.28, spineY: -1.14, rArmX: 0.18, rArmY: -1.38, rArmZ: -0.38, rElbowY: 1.62, lArmX: -0.08, lArmY: -1.14, lArmZ: 0.14, lElbowY: -0.18, lLegX: 0.84, lKneeX: -1.04, rLegX: -0.70, rKneeX: -0.48 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.16, hipsRotX: -0.22, hipsRotY: 0.82, spineX: -0.32, spineY: 1.18, rArmX: 0.04, rArmY: 1.58, rArmZ: -0.02, rElbowY: 0.03, lArmX: -0.22, lArmY: 1.04, lArmZ: 0.82, lElbowY: -1.28, lLegX: 0.92, lKneeX: -1.04, rLegX: -0.76, rKneeX: -0.24 } },
    { t: 0.80, ease: 'smooth', pose: { hipsY: -0.12, hipsRotX: -0.14, hipsRotY: 0.58, spineX: -0.22, spineY: 0.82, rArmX: 0.04, rArmY: 1.36, rArmZ: -0.12, rElbowY: 0.14, lArmX: -0.12, lArmY: 0.72, lArmZ: 0.90, lElbowY: -1.02, lLegX: 0.68, lKneeX: -0.78, rLegX: -0.56, rKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.02, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.02, spineY: 0.22, rArmX: -0.26, rArmY: 0.58, rArmZ: -0.60, rElbowY: 1.32, lArmX: 0.06, lArmY: -0.32, lArmZ: 0.90, lElbowY: -0.64, lLegX: 0.14, lKneeX: -0.14, rLegX: -0.12, rKneeX: -0.14 } }
  ]
};

// Gojo's Iconic Finger-Flick Red Reversal Cast (Used for Charged Attack Red Blast & Skill I!)
const GOJO_RED_FLICK_CLIP = [
  { t: 0.00, pose: { hipsY: -0.06, hipsRotY: -0.28, spineX: -0.06, spineY: -0.35, rArmX: -0.12, rArmY: 0.68, rArmZ: -0.45, rElbowY: 1.36, lArmX: 0.08, lArmY: -0.24, lArmZ: 1.12, lElbowY: -0.56, lLegX: 0.34, lKneeX: -0.42, rLegX: -0.26, rKneeX: -0.24 } },
  { t: 0.28, ease: 'snap', pose: { hipsY: -0.04, hipsRotY: 0.32, spineX: -0.10, spineY: 0.42, rArmX: 0.0, rArmY: 1.48, rArmZ: -0.04, rElbowY: 0.04, lArmX: 0.08, lArmY: -0.18, lArmZ: 1.18, lElbowY: -0.48, lLegX: 0.46, lKneeX: -0.52, rLegX: -0.34, rKneeX: -0.22 } },
  { t: 0.72, ease: 'smooth', pose: { hipsY: -0.04, hipsRotY: 0.26, spineX: -0.08, spineY: 0.34, rArmX: 0.0, rArmY: 1.36, rArmZ: -0.08, rElbowY: 0.12, lArmX: 0.08, lArmY: -0.20, lArmZ: 1.16, lElbowY: -0.50, lLegX: 0.38, lKneeX: -0.44, rLegX: -0.28, rKneeX: -0.22 } },
  { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotY: 0.0, spineX: -0.04, spineY: 0.22, rArmX: -0.10, rArmY: 0.36, rArmZ: -0.88, rElbowY: 0.96, lArmX: 0.08, lArmY: -0.22, lArmZ: 1.12, lElbowY: -0.54, lLegX: 0.16, lKneeX: -0.20, rLegX: -0.12, rKneeX: -0.16 } }
];

// BESPOKE TOJI FUSHIGURO (MAPPA JJK) ULTRA-FLUID ZERO-STUTTER 4-HIT MARTIAL ARTS COMBO!
// Smooth 6-keyframe arcs with natural hip rotation, footwork weight transfer & seamless flow between strikes!
const TOJI_STRIKE_CLIPS = {
  // Hit 1: Fluid Left Step-In Jab -> Snappy Body Follow-Through
  strike1: [
    { t: 0.00, pose: { hipsY: -0.05, hipsRotY: 0.18, spineX: -0.08, spineY: 0.26, lArmX: -0.06, lArmY: 0.38, lArmZ: 1.06, lElbowY: -1.18, rArmX: 0.04, rArmY: 0.22, rArmZ: -1.24, rElbowY: 0.72, lLegX: 0.18, lKneeX: -0.26, rLegX: -0.14, rKneeX: -0.18 } },
    { t: 0.20, ease: 'in', pose: { hipsY: -0.10, hipsRotY: 0.46, spineX: -0.14, spineY: 0.62, lArmX: -0.10, lArmY: 0.72, lArmZ: 0.78, lElbowY: -1.46, rArmX: -0.06, rArmY: 0.42, rArmZ: -1.08, rElbowY: 1.08, lLegX: 0.38, lKneeX: -0.52, rLegX: -0.32, rKneeX: -0.24 } },
    { t: 0.46, ease: 'snap', pose: { hipsY: -0.09, hipsRotX: -0.10, hipsRotY: -0.54, spineX: -0.18, spineY: -0.82, lArmX: 0.02, lArmY: -1.44, lArmZ: 0.08, lElbowY: -0.08, rArmX: 0.08, rArmY: -0.68, rArmZ: -0.96, rElbowY: 1.24, lLegX: 0.56, lKneeX: -0.68, rLegX: -0.46, rKneeX: -0.22 } },
    { t: 0.74, ease: 'smooth', pose: { hipsY: -0.08, hipsRotX: -0.06, hipsRotY: -0.42, spineX: -0.12, spineY: -0.58, lArmX: 0.02, lArmY: -1.02, lArmZ: 0.46, lElbowY: -0.52, rArmX: 0.06, rArmY: -0.74, rArmZ: -0.88, rElbowY: 1.38, lLegX: 0.42, lKneeX: -0.52, rLegX: -0.34, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ],
  // Hit 2: Seamless Right Cross-Hook Whip (Flows directly from Hit 1's coiled right shoulder!)
  strike2: [
    { t: 0.00, pose: { hipsY: -0.08, hipsRotY: -0.44, spineX: -0.14, spineY: -0.64, rArmX: 0.06, rArmY: -0.78, rArmZ: -0.84, rElbowY: 1.42, lArmX: 0.02, lArmY: -0.72, lArmZ: 0.76, lElbowY: -0.96, lLegX: 0.42, lKneeX: -0.52, rLegX: -0.36, rKneeX: -0.24 } },
    { t: 0.22, ease: 'in', pose: { hipsY: -0.13, hipsRotY: -0.62, spineX: -0.18, spineY: -0.88, rArmX: 0.10, rArmY: -1.08, rArmZ: -0.64, rElbowY: 1.54, lArmX: -0.06, lArmY: -0.88, lArmZ: 0.62, lElbowY: -1.24, lLegX: 0.56, lKneeX: -0.70, rLegX: -0.46, rKneeX: -0.30 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.10, hipsRotX: -0.12, hipsRotY: 0.64, spineX: -0.20, spineY: 0.96, rArmX: -0.04, rArmY: 1.48, rArmZ: -0.06, rElbowY: 0.12, lArmX: -0.12, lArmY: 0.76, lArmZ: 0.92, lElbowY: -1.28, lLegX: -0.44, lKneeX: -0.26, rLegX: 0.64, rKneeX: -0.74 } },
    { t: 0.76, ease: 'smooth', pose: { hipsY: -0.08, hipsRotX: -0.06, hipsRotY: 0.42, spineX: -0.12, spineY: 0.62, rArmX: -0.02, rArmY: 1.06, rArmZ: -0.48, rElbowY: 0.56, lArmX: -0.06, lArmY: 0.48, lArmZ: 0.96, lElbowY: -0.94, lLegX: -0.28, lKneeX: -0.24, rLegX: 0.44, rKneeX: -0.52 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ],
  // Hit 3: Flowing 360° Whip Roundhouse Kick + Inverted Spear Snap-Draw!
  strike3: [
    { t: 0.00, pose: { hipsY: -0.10, hipsRotY: 0.36, spineX: -0.14, spineY: 0.52, rArmZ: -0.78, rArmY: 0.62, rElbowY: 1.12, lArmZ: 0.82, lArmY: -0.48, lElbowY: -1.04, lLegX: 0.36, lKneeX: -0.48, rLegX: -0.28, rKneeX: -0.34 } },
    { t: 0.24, ease: 'in', pose: { hipsY: 0.06, hipsRotY: Math.PI * 0.78, spineX: 0.14, spineZ: -0.22, spineY: -0.24, rArmZ: -0.52, rArmY: 0.72, rElbowY: 0.74, lArmZ: 0.52, lArmY: -0.68, lElbowY: -0.78, lLegX: 0.22, lKneeX: -0.32, rLegX: 1.18, rKneeX: -1.12 } },
    { t: 0.50, ease: 'snap', pose: { hipsY: 0.12, hipsRotY: Math.PI * 1.86, spineX: 0.22, spineZ: -0.30, spineY: -0.42, rArmZ: -0.34, rArmY: 0.84, rElbowY: 0.32, lArmZ: 0.36, lArmY: -0.82, lElbowY: -0.42, lLegX: -0.16, lKneeX: -0.20, rLegX: 1.48, rLegZ: 0.34, rKneeX: -0.08 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.08, hipsRotY: Math.PI * 2.0, spineX: -0.10, spineZ: 0, spineY: 0.24, rArmZ: -0.96, rArmY: 0.32, rElbowY: 0.78, lArmZ: 0.98, lArmY: -0.28, lElbowY: -0.76, lLegX: 0.28, lKneeX: -0.38, rLegX: -0.22, rKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotY: Math.PI * 2.0, spineX: 0.0, spineZ: 0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ],
  // Hit 4 (Finisher): Supersonic Lunging Inverted Spear Horizontal Rip + Kinetic Shockwave Follow-Through!
  strike4: [
    { t: 0.00, pose: { hipsY: -0.12, hipsRotY: -0.46, spineX: -0.18, spineY: -0.68, rArmX: 0.06, rArmY: -1.04, rArmZ: -0.58, rElbowY: 1.38, lArmX: -0.08, lArmY: -0.76, lArmZ: 0.64, lElbowY: -0.84, lLegX: 0.52, lKneeX: -0.68, rLegX: -0.44, rKneeX: -0.32 } },
    { t: 0.24, ease: 'in', pose: { hipsY: -0.18, hipsRotX: -0.14, hipsRotY: -0.72, spineX: -0.26, spineY: -1.04, rArmX: 0.10, rArmY: -1.32, rArmZ: -0.44, rElbowY: 1.46, lArmX: -0.12, lArmY: -0.96, lArmZ: 0.44, lElbowY: -0.58, lLegX: 0.72, lKneeX: -0.92, rLegX: -0.58, rKneeX: -0.38 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.14, hipsRotX: -0.20, hipsRotY: 0.78, spineX: -0.30, spineY: 1.12, rArmX: 0.02, rArmY: 1.56, rArmZ: -0.04, rElbowY: 0.06, lArmX: -0.18, lArmY: 0.96, lArmZ: 0.88, lElbowY: -1.24, lLegX: 0.82, lKneeX: -0.96, rLegX: -0.68, rKneeX: -0.22 } },
    { t: 0.78, ease: 'smooth', pose: { hipsY: -0.09, hipsRotX: -0.10, hipsRotY: 0.46, spineX: -0.16, spineY: 0.66, rArmX: 0.02, rArmY: 1.14, rArmZ: -0.44, rElbowY: 0.42, lArmX: -0.08, lArmY: 0.54, lArmZ: 1.04, lElbowY: -0.82, lLegX: 0.48, lKneeX: -0.56, rLegX: -0.38, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ]
};

// BESPOKE TOJI FLUID SKILL & AERIAL BLINK-SLASH CLIPS (Organic Torso Follow-Through, Zero Robotic Snapping!)
const TOJI_SKILL_CLIPS = {
  skill1: [
    { t: 0.00, pose: { hipsY: -0.08, hipsRotY: -0.32, spineX: -0.14, spineY: -0.48, rArmX: -0.08, rArmY: -0.78, rArmZ: -0.76, rElbowY: 1.18, lArmX: 0.04, lArmY: -0.46, lArmZ: 0.92, lElbowY: -0.84, lLegX: 0.36, lKneeX: -0.48, rLegX: -0.28, rKneeX: -0.26 } },
    { t: 0.24, ease: 'in', pose: { hipsY: -0.16, hipsRotX: -0.14, hipsRotY: -0.62, spineX: -0.26, spineY: -0.88, rArmX: 0.06, rArmY: -1.18, rArmZ: -0.48, rElbowY: 1.32, lArmX: -0.10, lArmY: -0.78, lArmZ: 0.64, lElbowY: -0.62, lLegX: 0.66, lKneeX: -0.84, rLegX: -0.52, rKneeX: -0.34 } },
    { t: 0.48, ease: 'snap', pose: { hipsY: -0.12, hipsRotX: -0.20, hipsRotY: 0.72, spineX: -0.28, spineY: 1.04, rArmX: 0.02, rArmY: 1.48, rArmZ: -0.10, rElbowY: 0.14, lArmX: -0.14, lArmY: 0.72, lArmZ: 0.88, lElbowY: -1.12, lLegX: 0.76, lKneeX: -0.88, rLegX: -0.62, rKneeX: -0.24 } },
    { t: 0.76, ease: 'smooth', pose: { hipsY: -0.08, hipsRotX: -0.10, hipsRotY: 0.42, spineX: -0.14, spineY: 0.56, rArmX: 0.04, rArmY: 0.92, rArmZ: -0.52, rElbowY: 0.44, lArmX: -0.04, lArmY: 0.36, lArmZ: 1.12, lElbowY: -0.64, lLegX: 0.42, lKneeX: -0.48, rLegX: -0.34, rKneeX: -0.20 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ],
  skill2: [
    { t: 0.00, pose: { hipsY: -0.06, hipsRotY: 0.28, spineX: -0.08, spineY: 0.42, rArmX: -0.18, rArmY: -0.68, rArmZ: -0.46, rElbowY: 0.92, lArmX: 0.10, lArmY: -0.58, lArmZ: 0.64, lElbowY: -0.78, lLegX: 0.32, lKneeX: -0.42, rLegX: -0.24, rKneeX: -0.24 } },
    { t: 0.28, ease: 'in', pose: { hipsY: -0.10, hipsRotX: 0.08, hipsRotY: -0.56, spineX: 0.12, spineY: -0.74, rArmX: -0.24, rArmY: -1.08, rArmZ: 0.38, rElbowY: 0.56, lArmX: 0.14, lArmY: -0.92, lArmZ: 0.46, lElbowY: -0.42, lLegX: 0.48, lKneeX: -0.62, rLegX: -0.38, rKneeX: -0.34 } },
    { t: 0.54, ease: 'snap', pose: { hipsY: -0.24, hipsRotX: -0.24, hipsRotY: 0.64, spineX: -0.42, spineY: 0.88, rArmX: 0.22, rArmY: 1.38, rArmZ: -0.92, rElbowY: 0.16, lArmX: -0.16, lArmY: 0.84, lArmZ: 0.82, lElbowY: -1.16, lLegX: 0.82, lKneeX: -1.08, rLegX: -0.64, rKneeX: -0.46 } },
    { t: 0.80, ease: 'smooth', pose: { hipsY: -0.12, hipsRotX: -0.12, hipsRotY: 0.32, spineX: -0.20, spineY: 0.44, rArmX: 0.10, rArmY: 0.72, rArmZ: -1.08, rElbowY: 0.38, lArmX: -0.04, lArmY: 0.38, lArmZ: 1.16, lElbowY: -0.56, lLegX: 0.40, lKneeX: -0.50, rLegX: -0.32, rKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ],
  skill3: [
    { t: 0.00, pose: { hipsY: -0.12, hipsRotX: -0.14, hipsRotY: 0.24, spineX: -0.24, spineY: 0.32, rArmX: 0.14, rArmY: -0.44, rArmZ: -1.12, rElbowY: 0.76, lArmX: 0.14, lArmY: 0.44, lArmZ: 1.12, lElbowY: -0.76, lLegX: 0.54, lKneeX: -0.76, rLegX: -0.44, rKneeX: -0.36 } },
    { t: 0.36, ease: 'snap', pose: { hipsY: -0.18, hipsRotX: -0.26, hipsRotY: -0.48, spineX: -0.38, spineY: -0.62, rArmX: 0.26, rArmY: -0.68, rArmZ: -1.04, rElbowY: 0.42, lArmX: -0.18, lArmY: -0.82, lArmZ: 0.56, lElbowY: -0.52, lLegX: 0.78, lKneeX: -0.96, rLegX: -0.66, rKneeX: -0.44 } },
    { t: 0.72, ease: 'smooth', pose: { hipsY: -0.10, hipsRotX: -0.10, hipsRotY: -0.20, spineX: -0.16, spineY: -0.22, rArmX: 0.12, rArmY: -0.32, rArmZ: -1.24, rElbowY: 0.36, lArmX: -0.06, lArmY: -0.28, lArmZ: 1.24, lElbowY: -0.38, lLegX: 0.38, lKneeX: -0.48, rLegX: -0.32, rKneeX: -0.24 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ],
  teleport_cast: [
    { t: 0.00, pose: { hipsY: -0.12, hipsRotX: -0.14, hipsRotY: -0.34, spineX: -0.22, spineY: -0.48, rArmX: 0.06, rArmY: -0.84, rArmZ: -0.74, rElbowY: 1.22, lArmX: -0.08, lArmY: -0.58, lArmZ: 0.86, lElbowY: -0.92, lLegX: 0.56, lKneeX: -0.76, rLegX: -0.46, rKneeX: -0.36 } },
    { t: 0.38, ease: 'snap', pose: { hipsY: -0.18, hipsRotX: -0.22, hipsRotY: 0.58, spineX: -0.34, spineY: 0.82, rArmX: 0.02, rArmY: 1.44, rArmZ: -0.12, rElbowY: 0.14, lArmX: -0.14, lArmY: 0.72, lArmZ: 0.88, lElbowY: -1.04, lLegX: 0.74, lKneeX: -0.88, rLegX: -0.62, rKneeX: -0.26 } },
    { t: 0.74, ease: 'smooth', pose: { hipsY: -0.10, hipsRotX: -0.10, hipsRotY: 0.28, spineX: -0.16, spineY: 0.42, rArmX: 0.04, rArmY: 0.76, rArmZ: -0.68, rElbowY: 0.46, lArmX: -0.04, lArmY: 0.34, lArmZ: 1.16, lElbowY: -0.62, lLegX: 0.40, lKneeX: -0.48, rLegX: -0.30, rKneeX: -0.22 } },
    { t: 1.00, ease: 'smooth', pose: { hipsY: -0.03, hipsRotX: 0.0, hipsRotY: 0.0, spineX: 0.0, spineY: 0.10, lArmX: 0.04, lArmY: 0.05, lArmZ: 1.40, lElbowY: -0.22, rArmX: 0.04, rArmY: -0.05, rArmZ: -1.40, rElbowY: 0.22, lLegX: 0.06, lKneeX: -0.08, rLegX: -0.04, rKneeX: -0.06 } }
  ]
};

export function evaluateCombatClip(anim, wType, p, outPose) {
  if (wType === 'infinity_orbs' && (anim === 'charged_release' || anim === 'skill2')) {
    sampleKeyframeTrack(GOJO_RED_FLICK_CLIP, p, outPose);
    return true;
  }
  if (wType === 'toji_spear' && TOJI_SKILL_CLIPS[anim]) {
    sampleKeyframeTrack(TOJI_SKILL_CLIPS[anim], p, outPose);
    return true;
  }
  if (anim.startsWith('strike')) {
    const bank =
      wType === 'toji_spear' ? TOJI_STRIKE_CLIPS :
      (wType === 'infinity_orbs' || wType === 'sukuna_cleave') ? GOJO_STRIKE_CLIPS :
      wType === 'ki_orbs' ? KI_MASTER_STRIKE_CLIPS :
      wType === 'gauntlets' ? BRAWLER_STRIKE_CLIPS :
      ((wType === 'bow' || wType === 'spiritswords' || wType === 'astral_ring') ? RANGED_STRIKE_CLIPS : MELEE_STRIKE_CLIPS);
    const clip = bank[anim] || MELEE_STRIKE_CLIPS.strike1;
    sampleKeyframeTrack(clip, p, outPose);
    return true;
  }
  if (SKILL_CLIPS[anim]) {
    sampleKeyframeTrack(SKILL_CLIPS[anim], p, outPose);
    return true;
  }
  return false;
}

// ---------- WEIGHTED ATHLETIC GENSHIN / WUTHERING WAVES RUNNING STRIDE + TURN BANKING ----------
export function evaluateRunCycle(time, speedRatio, turnLean, isMale, wType, weaponDrawn, outPose) {
  const sr = Math.max(0.32, Math.min(1, speedRatio || 1));
  const phase = time * 10.6;
  const s = Math.sin(phase) * sr;
  const cs = Math.cos(phase) * sr;

  // Asymmetric athletic knee-drive & heel-kick wave (more dynamic & grounded than flat sine!)
  const lDrive = Math.max(0, s);
  const lPush = Math.max(0, -s);
  const rDrive = Math.max(0, -s);
  const rPush = Math.max(0, s);

  const bank = Math.max(-0.24, Math.min(0.24, turnLean || 0));

  outPose.hipsX = bank * 0.14;
  outPose.hipsY = -0.058 + Math.pow(Math.abs(cs), 1.35) * 0.044;
  outPose.hipsRotX = -0.11 * sr;
  outPose.hipsRotY = s * 0.10;
  outPose.hipsRotZ = s * 0.032 - bank * 0.85; // Natural Genshin turn-banking lean into curves!

  outPose.spineX = -0.17 * sr;
  outPose.spineY = -s * 0.11;
  outPose.spineZ = -bank * 0.48;
  outPose.chestX = -0.05 * sr;
  outPose.chestY = -s * 0.06;
  outPose.neckX = 0.09 * sr;
  outPose.headX = 0.12 * sr;
  outPose.headY = bank * 0.35; // Gaze leads slightly into the turn!
  outPose.headZ = bank * 0.25;
  outPose.lShZ = -0.04;
  outPose.rShZ = 0.04;

  // Weighted Legs: Crisp forward knee lift -> solid plant -> energetic heel kick-up behind!
  outPose.lLegZ = isMale ? -0.04 : -0.015;
  outPose.rLegZ = isMale ? 0.04 : 0.015;
  outPose.lLegY = 0;
  outPose.rLegY = 0;
  outPose.lLegX = lDrive * 0.84 - lPush * 0.72;
  outPose.lKneeX = -(0.10 + Math.max(0, cs) * 0.88 + lPush * 0.52);
  outPose.lFootX = lDrive * -0.18 + lPush * 0.38;

  outPose.rLegX = rDrive * 0.84 - rPush * 0.72;
  outPose.rKneeX = -(0.10 + Math.max(0, -cs) * 0.88 + rPush * 0.52);
  outPose.rFootX = rDrive * -0.18 + rPush * 0.38;

  // Pure Sagittal X-Axis Arm Swing (Zero Sideways Flapping!)
  if (!weaponDrawn || wType === 'gauntlets' || wType === 'spiritswords' || wType === 'toji_spear' || wType === 'sukuna_cleave') {
    outPose.lArmZ = 1.28; outPose.lArmY = -0.08; outPose.lArmX = -s * 0.58; outPose.lElbowY = -0.96 - Math.max(0, -s) * 0.26; outPose.lHandZ = -0.08;
    outPose.rArmZ = -1.28; outPose.rArmY = 0.08; outPose.rArmX = s * 0.58; outPose.rElbowY = 0.96 + Math.max(0, s) * 0.26; outPose.rHandZ = 0.08;
  } else if (wType === 'dualblades') {
    outPose.lArmZ = 1.14; outPose.lArmY = 0.14; outPose.lArmX = -0.46 - s * 0.16; outPose.lElbowY = -0.34; outPose.lHandZ = 0.10;
    outPose.rArmZ = -1.14; outPose.rArmY = -0.14; outPose.rArmX = -0.46 + s * 0.16; outPose.rElbowY = 0.34; outPose.rHandZ = -0.10;
  } else if (wType === 'bow') {
    outPose.lArmZ = 1.18; outPose.lArmY = -0.12; outPose.lArmX = 0.10 - s * 0.20; outPose.lElbowY = -0.52; outPose.lHandZ = -0.08;
    outPose.rArmZ = -1.28; outPose.rArmY = 0.08; outPose.rArmX = s * 0.52; outPose.rElbowY = 0.90 + Math.max(0, s) * 0.22; outPose.rHandZ = 0.08;
  } else {
    // WuWa Combat-Sprint Carry: left arm pumps naturally, right sword arm trails smoothly & steadily low-back!
    outPose.lArmZ = 1.28; outPose.lArmY = -0.08; outPose.lArmX = -s * 0.56; outPose.lElbowY = -0.94 - Math.max(0, -s) * 0.24; outPose.lHandZ = -0.08;
    outPose.rArmZ = -1.14; outPose.rArmY = -0.22; outPose.rArmX = -0.36 + s * 0.12; outPose.rElbowY = 0.30; outPose.rHandZ = -0.18;
    outPose.wRX = -Math.PI * 0.84; outPose.wRY = 0.10; outPose.wRZ = -Math.PI * 0.48;
  }
  return phase;
}
