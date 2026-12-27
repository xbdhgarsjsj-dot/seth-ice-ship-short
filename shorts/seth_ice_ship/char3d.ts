// Full Custom 3D Textured Characters (zero 2D stick-limb cards, zero flat shapes, zero detached shoulder gaps).
// Upgrades over mirror-field char3d:
// - Seamless sleeve-matched shoulder sockets (no exposed bare spheres!)
// - Sweat droplets on forehead/cheeks (Hook & Hot Island)
// - Rolled sleeves animation (`sleeveRoll` for Seth in Twist)
// - Expressive eyebrows, eyelids (blinks work mid-hold!), breathing chest micro-motion (`breath`)
// - Period 1830s headwear: merchant pagdi/turban with jewel pin, captain navy cap, sailor cap, groomed hair
import * as THREE from "three";
import { ik2, type V3 } from "../../kit/character/skeleton";
import { fabricPair, skinPair } from "./tex_lib";

export type ExprMood =
  | "focus"
  | "smirk"
  | "laugh"
  | "taunt"
  | "shock"
  | "determined"
  | "worried"
  | "sad"
  | "proud";

export interface CharFace3D {
  mood: ExprMood;
  blink?: number;         // 0..1
  mouthOpen?: number;     // 0..1
  look?: [number, number];
  sweat?: number;         // 0..1 intensity of sweat beads on temple/cheek
  browTilt?: number;
}

export interface CharPose3D {
  hips: V3;
  turn: number;
  lean?: [number, number];
  breath?: number;        // 0..1 subtle ribcage & chest expansion during reaction holds
  sleeveRoll?: number;    // 0..1 rolls cuffs up past forearms ("aasteen chadhata hai")
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  footR: { p: V3; heading: number; toe?: number };
  footL: { p: V3; heading: number; toe?: number };
  handR: V3;
  handL: V3;
  elbowPoleR?: V3;
  elbowPoleL?: V3;
  kneePoleR?: V3;
  kneePoleL?: V3;
  face: CharFace3D;
}

export interface CharStyle3D {
  id: string;
  height?: number;
  skinCol: string;
  kurtaCol: string;
  kurtaPattern?: "plain" | "check" | "tweed" | "brocade";
  kurtaStripe?: string;
  dhotiCol: string;
  dhotiType?: "dhoti" | "pajama" | "trousers";
  vestCol?: string;
  vestPattern?: "tweed" | "brocade" | "plain";
  shawlCol?: string;
  shawlStripe?: string;
  headwear:
    | { t: "pagdi"; color: string; stripe?: string; jewel?: boolean }
    | { t: "captain"; color: string; trim?: string }
    | { t: "cap"; color: string }
    | { t: "hair"; color: string };
  mustache?: { color: string; style: "handlebar" | "thick" | "trim" };
  beard?: boolean;
  apronCol?: string;
  clothRough?: number;
  faceShape?: {
    jawW?: number;
    cheek?: number;
    noseW?: number;
    noseLen?: number;
    browThick?: number;
  };
  seed: number;
}

export const RIG3D = {
  spineLen: 0.56,
  shoulderY: 0.47,
  shoulderX: 0.194,
  upperArm: 0.30,
  forearm: 0.27,
  hipY: 0.03,
  hipX: 0.105,
  thigh: 0.42,
  shin: 0.41,
  ankleY: 0.045,
};

export interface SolvedJoints3D {
  hips: THREE.Vector3;
  chest: THREE.Vector3;
  neck: THREE.Vector3;
  head: THREE.Vector3;
  shoulderR: THREE.Vector3;
  shoulderL: THREE.Vector3;
  elbowR: THREE.Vector3;
  elbowL: THREE.Vector3;
  handR: THREE.Vector3;
  handL: THREE.Vector3;
  hipR: THREE.Vector3;
  hipL: THREE.Vector3;
  kneeR: THREE.Vector3;
  kneeL: THREE.Vector3;
  ankleR: THREE.Vector3;
  ankleL: THREE.Vector3;
  front: THREE.Vector3;
  right: THREE.Vector3;
  upDir: THREE.Vector3;
}

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);

export function solvePose3D(pose: CharPose3D, scale = 1): SolvedJoints3D {
  const S = scale;
  const hips = v3(pose.hips);
  const [lx, lz] = pose.lean ?? [0, 0];
  const upDir = new THREE.Vector3(Math.sin(lx), Math.cos(lx) * Math.cos(lz), Math.sin(lz) * Math.cos(lx)).normalize();
  const front = new THREE.Vector3(Math.sin(pose.turn), 0, Math.cos(pose.turn));
  const right = new THREE.Vector3(-Math.cos(pose.turn), 0, Math.sin(pose.turn));

  const br = (pose.breath ?? 0) * 0.012 * S;
  const chest = hips.clone().addScaledVector(upDir, RIG3D.shoulderY * S + br);
  const neck = hips.clone().addScaledVector(upDir, RIG3D.spineLen * S + br * 1.1);
  const head = neck.clone().addScaledVector(upDir, 0.17 * S);

  const shoulderR = chest.clone().addScaledVector(right, RIG3D.shoulderX * S);
  const shoulderL = chest.clone().addScaledVector(right, -RIG3D.shoulderX * S);
  const hipBase = hips.clone().addScaledVector(upDir, RIG3D.hipY * S);
  const hipR = hipBase.clone().addScaledVector(right, RIG3D.hipX * S);
  const hipL = hipBase.clone().addScaledVector(right, -RIG3D.hipX * S);

  const down = new THREE.Vector3(0, -0.32, 0);
  const ePoleR = pose.elbowPoleR ? v3(pose.elbowPoleR) : front.clone().multiplyScalar(-0.28).addScaledVector(right, 0.96).add(down);
  const ePoleL = pose.elbowPoleL ? v3(pose.elbowPoleL) : front.clone().multiplyScalar(-0.28).addScaledVector(right, -0.96).add(down);
  const kPoleR = pose.kneePoleR ? v3(pose.kneePoleR) : front.clone().addScaledVector(right, 0.25);
  const kPoleL = pose.kneePoleL ? v3(pose.kneePoleL) : front.clone().addScaledVector(right, -0.25);

  const aR = ik2(shoulderR, v3(pose.handR), RIG3D.upperArm * S, RIG3D.forearm * S, ePoleR);
  const aL = ik2(shoulderL, v3(pose.handL), RIG3D.upperArm * S, RIG3D.forearm * S, ePoleL);
  const lR = ik2(hipR, v3(pose.footR.p), RIG3D.thigh * S, RIG3D.shin * S, kPoleR);
  const lL = ik2(hipL, v3(pose.footL.p), RIG3D.thigh * S, RIG3D.shin * S, kPoleL);

  return {
    hips, chest, neck, head,
    shoulderR, shoulderL, elbowR: aR.joint, elbowL: aL.joint, handR: aR.tip, handL: aL.tip,
    hipR, hipL, kneeR: lR.joint, kneeL: lL.joint, ankleR: lR.tip, ankleL: lL.tip,
    front, right, upDir,
  };
}

const matCache = new Map<string, THREE.Material>();
function onceMat<T extends THREE.Material>(k: string, fn: () => T): T {
  let m = matCache.get(k);
  if (!m) { m = fn(); matCache.set(k, m); }
  return m as T;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function onceGeo<T extends THREE.BufferGeometry>(k: string, fn: () => T): T {
  let g = geoCache.get(k);
  if (!g) { g = fn(); geoCache.set(k, g); }
  return g as T;
}

function limbSegment(
  parent: THREE.Object3D,
  trash: THREE.BufferGeometry[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  rA: number,
  rB: number,
  mat: THREE.Material,
  capScaleA = 0.96,
) {
  const dir = b.clone().sub(a);
  const len = Math.max(0.01, dir.length());
  const cylG = new THREE.CylinderGeometry(rB, rA, len, 14, 1);
  trash.push(cylG);
  const mesh = new THREE.Mesh(cylG, mat);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  const capGeo = onceGeo("sph12", () => new THREE.SphereGeometry(1, 12, 10));
  const jA = new THREE.Mesh(capGeo, mat);
  jA.position.copy(a); jA.scale.setScalar(rA * capScaleA); jA.castShadow = true;
  const jB = new THREE.Mesh(capGeo, mat);
  jB.position.copy(b); jB.scale.setScalar(rB * 0.98); jB.castShadow = true;
  parent.add(jA, jB);
}

function kurtaTorsoGeo(scale: number, seed: number): THREE.BufferGeometry {
  return onceGeo(`kurta3d_v2_${scale.toFixed(2)}_${seed}`, () => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, -0.14 * scale),
      new THREE.Vector2(0.188 * scale, -0.14 * scale),
      new THREE.Vector2(0.180 * scale, -0.02 * scale),
      new THREE.Vector2(0.162 * scale, 0.16 * scale),
      new THREE.Vector2(0.188 * scale, 0.38 * scale),
      new THREE.Vector2(0.184 * scale, 0.49 * scale),
      new THREE.Vector2(0.092 * scale, 0.56 * scale),
      new THREE.Vector2(0.001, 0.56 * scale),
    ];
    const g = new THREE.LatheGeometry(pts, 28);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ang = Math.atan2(x, z);
      const pleat = y < 0.18 * scale ? 1 + 0.028 * Math.sin(ang * 9 + seed) : 1;
      p.setXYZ(i, x * 1.04 * pleat, y, z * 0.76 * pleat);
    }
    g.computeVertexNormals();
    return g;
  });
}

function vestTorsoGeo(scale: number): THREE.BufferGeometry {
  return onceGeo(`vest3d_v2_${scale.toFixed(2)}`, () => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.194 * scale, 0.03 * scale),
      new THREE.Vector2(0.180 * scale, 0.18 * scale),
      new THREE.Vector2(0.204 * scale, 0.40 * scale),
      new THREE.Vector2(0.196 * scale, 0.505 * scale),
      new THREE.Vector2(0.116 * scale, 0.545 * scale),
    ];
    const g = new THREE.LatheGeometry(pts, 28, 0.36, Math.PI * 2 - 0.72);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) * 1.06, p.getY(i), p.getZ(i) * 0.79);
    }
    g.computeVertexNormals();
    return g;
  });
}

function buildHand3D(matSkin: THREE.Material, side: 1 | -1, scale: number): THREE.Group {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(onceGeo("palmGeo", () => new THREE.SphereGeometry(0.044, 12, 10)), matSkin);
  palm.scale.set(0.88 * scale, 1.12 * scale, 0.58 * scale);
  palm.castShadow = true;
  const thumb = new THREE.Mesh(onceGeo("thumbGeo", () => new THREE.CapsuleGeometry(0.013, 0.032, 4, 8)), matSkin);
  thumb.position.set(side * 0.034 * scale, 0.006 * scale, 0.018 * scale);
  thumb.rotation.z = side * -0.55;
  thumb.castShadow = true;
  const fingers = new THREE.Mesh(onceGeo("fingersGeo", () => new THREE.CapsuleGeometry(0.028, 0.036, 4, 10)), matSkin);
  fingers.position.set(0, -0.042 * scale, 0.008 * scale);
  fingers.scale.set(1.05 * scale, 1 * scale, 0.62 * scale);
  fingers.castShadow = true;
  g.add(palm, thumb, fingers);
  return g;
}

function buildFoot3D(matShoe: THREE.Material, matSkin: THREE.Material, scale: number, closedBoot: boolean): THREE.Group {
  const g = new THREE.Group();
  const sole = new THREE.Mesh(onceGeo("soleGeo", () => new THREE.CapsuleGeometry(0.042, 0.13, 6, 12)), matShoe);
  sole.rotation.x = Math.PI / 2;
  sole.position.set(0, -0.018 * scale, 0.055 * scale);
  sole.scale.set(0.98 * scale, 1 * scale, 0.65 * scale);
  sole.castShadow = true; sole.receiveShadow = true;
  const upper = new THREE.Mesh(onceGeo("upperFoot", () => new THREE.SphereGeometry(0.043, 12, 8)), closedBoot ? matShoe : matSkin);
  upper.position.set(0, 0.005 * scale, 0.035 * scale);
  upper.scale.set(0.9 * scale, 0.68 * scale, 1.45 * scale);
  upper.castShadow = true;
  g.add(sole, upper);
  if (!closedBoot) {
    const strap = new THREE.Mesh(onceGeo("strapGeo", () => new THREE.TorusGeometry(0.042, 0.01, 6, 14, Math.PI)), matShoe);
    strap.position.set(0, 0.004 * scale, 0.068 * scale);
    strap.scale.setScalar(scale);
    g.add(strap);
  }
  return g;
}

function buildHead3D(
  sty: CharStyle3D,
  face: CharFace3D,
  matSkin: THREE.Material,
  scale: number,
  trash: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const s = scale;
  const fs = sty.faceShape ?? {};
  const jawW = fs.jawW ?? 1.0;
  const cheek = fs.cheek ?? 1.0;
  const noseW = fs.noseW ?? 1.0;
  const noseLen = fs.noseLen ?? 1.0;
  const browThick = fs.browThick ?? 1.0;

  const skull = new THREE.Mesh(
    onceGeo(`skull3d_${sty.id}`, () => {
      const sg = new THREE.SphereGeometry(0.138, 30, 24);
      const p = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const jaw = y < 0 ? jawW * (1 - Math.abs(y / 0.14) * 0.14) : 1.02 * cheek;
        const fwd = y < -0.04 && z > 0 ? 1.08 : 1.0;
        p.setXYZ(i, x * 0.92 * jaw, y * 1.14, z * 0.98 * fwd);
      }
      sg.computeVertexNormals();
      return sg;
    }),
    matSkin,
  );
  skull.castShadow = true; skull.receiveShadow = true;
  skull.scale.setScalar(s);
  g.add(skull);

  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(onceGeo("earGeo", () => new THREE.SphereGeometry(0.028, 10, 8)), matSkin);
    ear.position.set(side * 0.125 * cheek * s, 0.005 * s, -0.005 * s);
    ear.scale.set(0.45 * s, 1.05 * s, 0.72 * s);
    ear.castShadow = true;
    g.add(ear);
  }

  const nose = new THREE.Mesh(onceGeo("noseGeo", () => new THREE.ConeGeometry(0.023, 0.068, 12)), matSkin);
  nose.position.set(0, -0.004 * s, 0.138 * s);
  nose.rotation.x = 0.42;
  nose.scale.set(0.85 * noseW * s, noseLen * s, 0.92 * s);
  nose.castShadow = true;
  const noseTip = new THREE.Mesh(onceGeo("noseTipGeo", () => new THREE.SphereGeometry(0.019, 10, 8)), matSkin);
  noseTip.position.set(0, -0.022 * noseLen * s, 0.148 * s);
  noseTip.scale.set(1.05 * noseW * s, 0.85 * s, 0.9 * s);
  g.add(nose, noseTip);

  const blink = Math.min(1, Math.max(0, face.blink ?? 0));
  const look = face.look ?? [0, 0];
  let browL = 0, browR = 0, browAngL = 0, browAngR = 0;
  let eyeOpen = 1.0 - blink * 0.92;
  let mouthW = 0.055, mouthOpen = face.mouthOpen ?? 0, smileCurve = 0;

  if (face.mood === "focus") {
    browL = -0.008; browR = -0.008; browAngL = -0.14; browAngR = 0.14; eyeOpen *= 0.86; smileCurve = -0.002;
  } else if (face.mood === "smirk") {
    browL = 0.012; browR = -0.003; browAngL = 0.08; browAngR = -0.05; eyeOpen *= 0.92; smileCurve = 0.012; mouthOpen = Math.max(mouthOpen, 0.04);
  } else if (face.mood === "laugh") {
    browL = 0.022; browR = 0.022; browAngL = 0.14; browAngR = -0.14; eyeOpen *= 0.45; smileCurve = 0.018; mouthW = 0.072; mouthOpen = Math.max(mouthOpen, 0.72);
  } else if (face.mood === "taunt") {
    browL = 0.024; browR = -0.010; browAngL = 0.22; browAngR = 0.18; eyeOpen *= 0.82; smileCurve = 0.008; mouthOpen = Math.max(mouthOpen, 0.18);
  } else if (face.mood === "shock") {
    browL = 0.032; browR = 0.032; browAngL = 0.18; browAngR = -0.18; eyeOpen = Math.max(0.1, 1.28 * (1 - blink * 0.8)); mouthW = 0.050; mouthOpen = Math.max(mouthOpen, 0.90);
  } else if (face.mood === "determined") {
    browL = -0.014; browR = -0.014; browAngL = -0.26; browAngR = 0.26; eyeOpen *= 0.84; smileCurve = -0.004;
  } else if (face.mood === "worried") {
    browL = 0.016; browR = 0.016; browAngL = 0.22; browAngR = -0.22; eyeOpen *= 0.95; smileCurve = -0.012; mouthW = 0.048; mouthOpen = Math.max(mouthOpen, 0.16);
  } else if (face.mood === "sad") {
    browL = 0.012; browR = 0.012; browAngL = 0.24; browAngR = -0.24; eyeOpen *= 0.65; smileCurve = -0.018; mouthW = 0.044;
  } else if (face.mood === "proud") {
    browL = 0.015; browR = 0.015; browAngL = 0.1; browAngR = -0.1; eyeOpen *= 0.94; smileCurve = 0.018; mouthW = 0.072; mouthOpen = Math.max(mouthOpen, 0.24);
  }

  const mSclera = onceMat("scleraPbr", () => new THREE.MeshPhysicalMaterial({ color: "#faf6f0", roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.8 }));
  const mIris = onceMat("irisDarkPbr", () => new THREE.MeshPhysicalMaterial({ color: "#2b1910", roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 2.0 }));
  const mPupil = onceMat("pupil", () => new THREE.MeshBasicMaterial({ color: "#0b0807" }));
  const mSpec = onceMat("eyeSpec", () => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
  const browColor = sty.headwear.t === "hair" ? sty.headwear.color : "#231a16";
  const mBrow = onceMat(`brow_${browColor}`, () => new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.85 }));

  for (const side of [-1, 1] as const) {
    const ex = side * 0.046 * s, ey = 0.022 * s, ez = 0.118 * s;
    const eyeball = new THREE.Mesh(onceGeo("eyeSphere", () => new THREE.SphereGeometry(0.021, 14, 12)), mSclera);
    eyeball.position.set(ex, ey, ez);
    eyeball.scale.set(1.0 * s, Math.max(0.18, Math.min(1.18, eyeOpen)) * s, 0.82 * s);
    g.add(eyeball);

    if (eyeOpen > 0.22) {
      const gx = look[0] * 0.007 * s, gy = look[1] * 0.005 * s;
      const iris = new THREE.Mesh(onceGeo("irisGeo", () => new THREE.SphereGeometry(0.011, 12, 10)), mIris);
      iris.position.set(ex + gx, ey + gy, ez + 0.014 * s);
      iris.scale.set(s, s, 0.5 * s);
      const pupil = new THREE.Mesh(onceGeo("pupilGeo", () => new THREE.SphereGeometry(0.006, 10, 8)), mPupil);
      pupil.position.set(ex + gx, ey + gy, ez + 0.018 * s);
      pupil.scale.set(s, s, 0.4 * s);
      const glint = new THREE.Mesh(onceGeo("glintGeo", () => new THREE.SphereGeometry(0.0026, 6, 6)), mSpec);
      glint.position.set(ex + gx + 0.004 * s, ey + gy + 0.004 * s, ez + 0.020 * s);
      g.add(iris, pupil, glint);
    }

    const lid = new THREE.Mesh(onceGeo("lidGeo", () => new THREE.SphereGeometry(0.0225, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)), matSkin);
    lid.position.set(ex, ey + 0.002 * s, ez);
    lid.rotation.x = -0.35 + (1 - Math.min(1, eyeOpen)) * 1.15;
    lid.scale.set(1.04 * s, s, 0.88 * s);
    g.add(lid);

    const brow = new THREE.Mesh(onceGeo("browGeo", () => new THREE.CapsuleGeometry(0.0065, 0.034, 4, 8)), mBrow);
    const brOff = Math.min(0.015, Math.max(-0.016, side < 0 ? browL : browR));
    brow.position.set(ex, ey + (0.028 + brOff) * s, ez + 0.014 * s);
    brow.rotation.z = Math.PI / 2 + (side < 0 ? browAngL : browAngR) + (face.browTilt ?? 0);
    brow.scale.set(s * browThick, s, s);
    brow.castShadow = true;
    g.add(brow);
  }

  // Sweat droplets on forehead/temple when strained or hot ("pasina tapak raha hai")
  if ((face.sweat ?? 0) > 0.05) {
    const sw = face.sweat ?? 0;
    const mSweat = onceMat("sweatMat", () => new THREE.MeshStandardMaterial({
      color: "#d4f6ff", roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88,
    }));
    for (const [sx, sy, sz, sc] of [
      [-0.082, 0.052, 0.105, 1.0],
      [-0.092, 0.018, 0.095, 0.78],
      [0.086, 0.038, 0.102, 0.85],
    ] as const) {
      const drop = new THREE.Mesh(onceGeo("sweatDrop", () => new THREE.ConeGeometry(0.009, 0.022, 8)), mSweat);
      drop.position.set(sx * s, (sy - sw * 0.006) * s, sz * s);
      drop.scale.setScalar(s * sc * (0.65 + 0.35 * sw));
      g.add(drop);
    }
  }

  // Mouth + Lips + Teeth + Tongue
  const my = -0.068 * s, mz = 0.122 * s;
  const mLip = onceMat(`lip_${sty.seed}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(sty.skinCol).lerp(new THREE.Color("#7d3834"), 0.42), roughness: 0.65 }));
  const mCavity = onceMat("mouthCavity", () => new THREE.MeshBasicMaterial({ color: "#3d1216" }));
  const mTeeth = onceMat("teethWhite", () => new THREE.MeshStandardMaterial({ color: "#f7f1e3", roughness: 0.35 }));
  const mTongue = onceMat("tonguePink", () => new THREE.MeshStandardMaterial({ color: "#c9666a", roughness: 0.6 }));

  const gap = mouthOpen * 0.028 * s;
  if (mouthOpen > 0.08) {
    const cav = new THREE.Mesh(onceGeo("cavGeo", () => new THREE.SphereGeometry(0.026, 12, 10)), mCavity);
    cav.position.set(0, my - gap * 0.15, mz - 0.004 * s);
    cav.scale.set((mouthW / 0.05) * s, Math.max(0.25, mouthOpen) * 0.9 * s, 0.55 * s);
    g.add(cav);
    if (face.mood === "laugh" || face.mood === "proud" || face.mood === "taunt" || face.mood === "shock" || mouthOpen > 0.35) {
      const teeth = new THREE.Mesh(onceGeo("teethArch", () => new THREE.CapsuleGeometry(0.0042, 0.024, 4, 10)), mTeeth);
      teeth.rotation.z = Math.PI / 2;
      teeth.position.set(0, my + gap * 0.34, mz + 0.001 * s);
      teeth.scale.setScalar(s);
      g.add(teeth);
    }
    if (mouthOpen > 0.45) {
      const tongue = new THREE.Mesh(onceGeo("tongueGeo", () => new THREE.SphereGeometry(0.014, 10, 8)), mTongue);
      tongue.position.set(0, my - gap * 0.42, mz + 0.002 * s);
      tongue.scale.set(1.2 * s, 0.55 * s, 0.9 * s);
      g.add(tongue);
    }
  }
  const uLip = new THREE.Mesh(onceGeo("lipGeo", () => new THREE.CapsuleGeometry(0.0055, 0.038, 4, 8)), mLip);
  uLip.position.set(0, my + 0.004 * s + gap * 0.45, mz + 0.007 * s);
  uLip.rotation.z = Math.PI / 2;
  uLip.scale.set(s, (mouthW / 0.055) * s, s);
  const lLip = new THREE.Mesh(onceGeo("lipGeo", () => new THREE.CapsuleGeometry(0.0058, 0.036, 4, 8)), mLip);
  lLip.position.set(0, my - 0.005 * s - gap * 0.65 - smileCurve * 0.3 * s, mz + 0.006 * s);
  lLip.rotation.z = Math.PI / 2;
  lLip.scale.set(s, (mouthW / 0.055) * s, s);
  g.add(uLip, lLip);

  if (sty.mustache) {
    const mMus = onceMat(`mus_${sty.mustache.color}`, () => new THREE.MeshStandardMaterial({ color: sty.mustache.color, roughness: 0.85 }));
    for (const side of [-1, 1] as const) {
      const w = sty.mustache.style === "handlebar" ? 0.044 : sty.mustache.style === "thick" ? 0.034 : 0.028;
      const r = sty.mustache.style === "thick" ? 0.011 : 0.008;
      const pts = [
        new THREE.Vector3(0, my + 0.022 * s, mz + 0.012 * s),
        new THREE.Vector3(side * w * 0.55 * s, my + 0.021 * s, mz + 0.014 * s),
        new THREE.Vector3(side * w * s, my + (sty.mustache.style === "handlebar" ? 0.030 : 0.012) * s, mz + 0.006 * s),
      ];
      const musG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r * s, 6, false);
      trash.push(musG);
      const mus = new THREE.Mesh(musG, mMus);
      mus.castShadow = true;
      g.add(mus);
    }
  }
  if (sty.beard) {
    const mBeard = onceMat(`beard_${sty.seed}`, () => new THREE.MeshStandardMaterial({ color: "#2b211c", roughness: 0.9 }));
    const beard = new THREE.Mesh(onceGeo("beardGeo", () => new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)), mBeard);
    beard.position.set(0, -0.042 * s, 0.028 * s);
    beard.scale.set(0.95 * s, 0.98 * s, 0.92 * s);
    beard.castShadow = true;
    g.add(beard);
  }

  // Headwear (textured Merchant Pagdi, Naval Captain Cap, Sailor Cap, or Sculpted Hair)
  if (sty.headwear.t === "pagdi") {
    const pPair = fabricPair(sty.headwear.color, sty.seed + 30, {
      pattern: "brocade",
      stripeCol: sty.headwear.stripe,
      stripePos: sty.headwear.stripe ? [0.22, 0.78] : undefined,
      rep: [3, 1],
    });
    const mPagdi = onceMat(`pagdi_${sty.seed}`, () => new THREE.MeshStandardMaterial({
      map: pPair.map, normalMap: pPair.normalMap, normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: pPair.roughnessMap, roughness: sty.clothRough ?? 0.86, metalness: 0.0,
    }));
    const crown = new THREE.Mesh(onceGeo("pagdiCrown", () => new THREE.SphereGeometry(0.146, 22, 16)), mPagdi);
    crown.position.set(0, 0.074 * s, -0.008 * s);
    crown.scale.set(1.02 * s, 0.76 * s, 1.04 * s);
    crown.castShadow = true;
    g.add(crown);
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(onceGeo(`pagdiCoil_${i}`, () => new THREE.TorusGeometry(0.138 - i * 0.008, 0.030, 10, 28)), mPagdi);
      coil.position.set(0, (0.050 + i * 0.028) * s, -0.006 * s);
      coil.rotation.set(Math.PI / 2 + (i % 2 ? 0.14 : -0.14), (i - 1.5) * 0.12, 0);
      coil.scale.set(1.0 * s, 1.04 * s, 0.92 * s);
      coil.castShadow = true;
      g.add(coil);
    }
    if (sty.headwear.jewel) {
      const mGem = onceMat("turbanGem", () => new THREE.MeshStandardMaterial({ color: "#ffd54f", metalness: 0.82, roughness: 0.2 }));
      const gem = new THREE.Mesh(onceGeo("gemGeo", () => new THREE.OctahedronGeometry(0.022, 0)), mGem);
      gem.position.set(0, 0.11 * s, 0.14 * s);
      gem.scale.set(0.9 * s, 1.25 * s, 0.5 * s);
      g.add(gem);
    }
  } else {
    const hCol = sty.headwear.t === "hair" ? sty.headwear.color : "#2a201b";
    const hPair = fabricPair(hCol, sty.seed + 44, { weaveStrength: 0.3, rep: [2, 2] });
    const mHair = onceMat(`hair3d_${hCol}_${sty.seed}`, () => new THREE.MeshStandardMaterial({
      map: hPair.map, normalMap: hPair.normalMap, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.88,
    }));
    const hair = new THREE.Mesh(onceGeo("hairCap3d", () => new THREE.SphereGeometry(0.142, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)), mHair);
    hair.position.set(0, 0.024 * s, -0.012 * s);
    hair.rotation.x = -0.18;
    hair.scale.set(0.96 * s, 1.06 * s, 1.02 * s);
    g.add(hair);
    const back = new THREE.Mesh(onceGeo("hairBack", () => new THREE.CylinderGeometry(0.13, 0.105, 0.12, 16, 1, false, Math.PI * 0.58, Math.PI * 0.84)), mHair);
    back.position.set(0, -0.015 * s, -0.016 * s);
    back.scale.setScalar(s);
    g.add(back);

    if (sty.headwear.t === "captain" || sty.headwear.t === "cap") {
      const cPair = fabricPair(sty.headwear.color, sty.seed + 51, { pattern: "tweed", rep: [2, 2] });
      const mCap = onceMat(`cap_${sty.seed}`, () => new THREE.MeshStandardMaterial({
        map: cPair.map, normalMap: cPair.normalMap, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.84,
      }));
      const dome = new THREE.Mesh(onceGeo("capDome", () => new THREE.CylinderGeometry(0.155, 0.135, 0.095, 20)), mCap);
      dome.position.set(0, 0.095 * s, -0.006 * s);
      dome.rotation.x = -0.10;
      dome.scale.setScalar(s);
      dome.castShadow = true;
      const visor = new THREE.Mesh(onceGeo("capVisor", () => new THREE.CylinderGeometry(0.145, 0.145, 0.014, 16, 1, false, -0.9, 1.8)), onceMat("capVisorMat", () => new THREE.MeshStandardMaterial({ color: "#1c1c22", roughness: 0.35 })));
      visor.position.set(0, 0.052 * s, 0.058 * s);
      visor.rotation.x = 0.25;
      visor.scale.setScalar(s);
      g.add(dome, visor);
      if (sty.headwear.t === "captain" && sty.headwear.trim) {
        const capTrim = sty.headwear.trim;
        const band = new THREE.Mesh(onceGeo("capBand", () => new THREE.CylinderGeometry(0.139, 0.139, 0.022, 20)), onceMat(`trim_${capTrim}`, () => new THREE.MeshStandardMaterial({ color: capTrim, metalness: 0.65, roughness: 0.3 })));
        band.position.set(0, 0.062 * s, -0.004 * s);
        band.scale.setScalar(s);
        g.add(band);
      }
    }
  }

  return g;
}

export function buildChar3D(pose: CharPose3D, sty: CharStyle3D): { group: THREE.Group; joints: SolvedJoints3D } {
  const s = sty.height ?? 1.0;
  const g = new THREE.Group();
  const trash: THREE.BufferGeometry[] = [];
  const jt = solvePose3D(pose, s);

  const skinP = skinPair(sty.skinCol, sty.seed);
  const matSkin = onceMat(`skinMatPbr_${sty.skinCol}_${sty.seed}`, () => new THREE.MeshPhysicalMaterial({
    map: skinP.map,
    normalMap: skinP.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.62,
    metalness: 0.0,
    sheen: 0.25,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(sty.skinCol).lerp(new THREE.Color("#ffd8c0"), 0.35),
  }));
  const clothR = sty.clothRough ?? 0.86;
  const kPair = fabricPair(sty.kurtaCol, sty.seed, {
    pattern: sty.kurtaPattern ?? "plain",
    stripeCol: sty.kurtaStripe,
    rep: [2, 2],
  });
  const matKurta = onceMat(`kurta_${sty.id}`, () => new THREE.MeshStandardMaterial({
    map: kPair.map,
    normalMap: kPair.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: kPair.roughnessMap,
    roughness: clothR,
    metalness: 0.0,
  }));
  const dPair = fabricPair(sty.dhotiCol, sty.seed + 7, {
    weaveStrength: 0.55,
    rep: [2, 2],
  });
  const matDhoti = onceMat(`dhoti_${sty.id}`, () => new THREE.MeshStandardMaterial({
    map: dPair.map,
    normalMap: dPair.normalMap,
    normalScale: new THREE.Vector2(0.50, 0.50),
    roughnessMap: dPair.roughnessMap,
    roughness: Math.min(0.95, clothR + 0.03),
    metalness: 0.0,
  }));
  const matShoe = onceMat(`shoe_${sty.seed}`, () => new THREE.MeshStandardMaterial({ color: "#3d2214", roughness: 0.55 }));

  const up = jt.upDir.clone();
  const fProj = jt.front.clone().addScaledVector(up, -jt.front.dot(up)).normalize();
  const rProj = new THREE.Vector3().crossVectors(up, fProj).normalize();
  const torsoQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rProj, up, fProj));

  const torsoGroup = new THREE.Group();
  torsoGroup.position.copy(jt.hips);
  torsoGroup.quaternion.copy(torsoQ);
  const brScale = 1 + (pose.breath ?? 0) * 0.035;

  const kurta = new THREE.Mesh(kurtaTorsoGeo(s, sty.seed), matKurta);
  kurta.scale.set(brScale, 1, brScale);
  kurta.castShadow = true; kurta.receiveShadow = true;
  torsoGroup.add(kurta);

  const collar = new THREE.Mesh(onceGeo(`collar_${s.toFixed(2)}`, () => new THREE.CylinderGeometry(0.088 * s, 0.098 * s, 0.05 * s, 20, 1, true)), matKurta);
  collar.position.set(0, 0.56 * s, 0.008 * s);
  torsoGroup.add(collar);

  const mBtn = onceMat("brassBtn", () => new THREE.MeshStandardMaterial({ color: "#d4a644", metalness: 0.72, roughness: 0.28 }));
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(onceGeo("btnGeo", () => new THREE.CylinderGeometry(0.011, 0.011, 0.008, 10)), mBtn);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, (0.47 - b * 0.068) * s, 0.145 * s * brScale);
    btn.scale.setScalar(s);
    torsoGroup.add(btn);
  }

  if (sty.vestCol) {
    const vPair = fabricPair(sty.vestCol, sty.seed + 19, { pattern: sty.vestPattern ?? "tweed", rep: [2, 2] });
    const matVest = onceMat(`vest_${sty.id}`, () => new THREE.MeshStandardMaterial({
      map: vPair.map, normalMap: vPair.normalMap, normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: vPair.roughnessMap, roughness: Math.max(0.76, (sty.clothRough ?? 0.86) - 0.04), metalness: 0.0,
    }));
    const vest = new THREE.Mesh(vestTorsoGeo(s), matVest);
    vest.scale.set(brScale, 1, brScale);
    vest.castShadow = true; vest.receiveShadow = true;
    torsoGroup.add(vest);
  }

  if (sty.shawlCol) {
    const gPair = fabricPair(sty.shawlCol, sty.seed + 25, {
      pattern: "brocade",
      stripeCol: sty.shawlStripe ?? "#b52f24",
      rep: [1, 3],
    });
    const matShawl = onceMat(`shawl_${sty.id}`, () => new THREE.MeshStandardMaterial({
      map: gPair.map, normalMap: gPair.normalMap, normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: sty.clothRough ?? 0.86, side: THREE.DoubleSide,
    }));
    const gPts = [
      new THREE.Vector3(-0.14 * s, 0.16 * s, 0.15 * s),
      new THREE.Vector3(-0.13 * s, 0.42 * s, 0.14 * s),
      new THREE.Vector3(-0.12 * s, 0.545 * s, 0.0),
      new THREE.Vector3(-0.12 * s, 0.40 * s, -0.14 * s),
      new THREE.Vector3(-0.13 * s, 0.10 * s, -0.15 * s),
    ];
    const gStripGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 24, 0.044 * s, 8, false);
    trash.push(gStripGeo);
    const gStrip = new THREE.Mesh(gStripGeo, matShawl);
    gStrip.scale.set(1.25, 1, 0.36);
    gStrip.castShadow = true;
    torsoGroup.add(gStrip);
  }

  if (sty.apronCol) {
    const aPair = fabricPair(sty.apronCol, sty.seed + 66, { weaveStrength: 0.7, rep: [2, 2] });
    const mApron = onceMat(`apron_${sty.id}`, () => new THREE.MeshStandardMaterial({
      map: aPair.map, normalMap: aPair.normalMap, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.92,
    }));
    const apron = new THREE.Mesh(onceGeo(`apronG_${s.toFixed(2)}`, () => new THREE.CylinderGeometry(0.185 * s, 0.21 * s, 0.48 * s, 16, 1, false, -0.95, 1.9)), mApron);
    apron.position.set(0, 0.08 * s, 0.015 * s);
    torsoGroup.add(apron);
  }

  // Fitted inner waist/pelvis cleanly recessed inside flared kurta/coat hem (ZERO Z-fighting!)
  const waist = new THREE.Mesh(onceGeo(`waist_in_${s.toFixed(2)}`, () => new THREE.SphereGeometry(0.158 * s, 20, 14)), matDhoti);
  waist.position.set(0, -0.04 * s, 0);
  waist.scale.set(0.98, 0.76, 0.72);
  waist.castShadow = true; waist.receiveShadow = true;
  torsoGroup.add(waist);

  if ((sty.dhotiType ?? "dhoti") === "trousers") {
    const beltMat = onceMat("beltLeather", () => new THREE.MeshStandardMaterial({ color: "#261810", roughness: 0.45 }));
    const belt = new THREE.Mesh(onceGeo(`belt_${s.toFixed(2)}`, () => new THREE.TorusGeometry(0.168 * s, 0.014 * s, 8, 26)), beltMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0.065 * s, 0);
    belt.scale.set(1.04 * brScale, 0.77 * brScale, 1.0);
    const buckle = new THREE.Mesh(onceGeo("buckleG", () => new THREE.BoxGeometry(0.034, 0.026, 0.014)), mBtn);
    buckle.position.set(0, 0.065 * s, 0.132 * s * brScale);
    buckle.scale.setScalar(s);
    torsoGroup.add(belt, buckle);
  }

  const neckMesh = new THREE.Mesh(onceGeo(`neck_${s.toFixed(2)}`, () => new THREE.CylinderGeometry(0.056 * s, 0.064 * s, 0.14 * s, 14)), matSkin);
  neckMesh.position.set(0, 0.59 * s, 0.005 * s);
  neckMesh.castShadow = true;
  torsoGroup.add(neckMesh);
  g.add(torsoGroup);

  // Articulated 3D Arms: tailored sleeve gusset smoothly bridging chest -> shoulder socket!
  const roll = Math.min(1, Math.max(0, pose.sleeveRoll ?? 0));
  for (const [side, sh, el, ha] of [
    [1, jt.shoulderR, jt.elbowR, jt.handR],
    [-1, jt.shoulderL, jt.elbowL, jt.handL],
  ] as const) {
    const shBridge = jt.chest.clone().addScaledVector(jt.right, side * 0.138 * s).addScaledVector(jt.upDir, -0.012 * s);
    limbSegment(g, trash, shBridge, sh, 0.058 * s, 0.051 * s, matKurta, 0.85);
    limbSegment(g, trash, sh, el, 0.051 * s, 0.045 * s, matKurta, 0.88);
    if (roll > 0.55) {
      // Rolled up past elbow: thick cuff ring + bare forearm!
      const cuffPt = el.clone().lerp(ha, 0.14);
      limbSegment(g, trash, el, cuffPt, 0.054 * s, 0.052 * s, matKurta);
      limbSegment(g, trash, cuffPt, ha, 0.038 * s, 0.031 * s, matSkin);
    } else {
      const midFore = el.clone().lerp(ha, 0.38 - roll * 0.28);
      limbSegment(g, trash, el, midFore, 0.046 * s, 0.042 * s, matKurta);
      limbSegment(g, trash, midFore, ha, 0.036 * s, 0.031 * s, matSkin);
    }
    const hand = buildHand3D(matSkin, side, s);
    hand.position.copy(ha);
    const fDir = ha.clone().sub(el).normalize();
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), fDir);
    g.add(hand);
  }

  // Articulated 3D Legs + footwear
  const closedBoot = (sty.dhotiType ?? "dhoti") === "trousers";
  for (const [hip, knee, ankle, footSpec] of [
    [jt.hipR, jt.kneeR, jt.ankleR, pose.footR],
    [jt.hipL, jt.kneeL, jt.ankleL, pose.footL],
  ] as const) {
    const isDhoti = (sty.dhotiType ?? "dhoti") === "dhoti";
    limbSegment(g, trash, hip, knee, (isDhoti ? 0.095 : 0.078) * s, (isDhoti ? 0.072 : 0.062) * s, matDhoti);
    if (isDhoti) {
      const midShin = knee.clone().lerp(ankle, 0.72);
      limbSegment(g, trash, knee, midShin, 0.070 * s, 0.054 * s, matDhoti);
      limbSegment(g, trash, midShin, ankle, 0.042 * s, 0.036 * s, matSkin);
    } else {
      limbSegment(g, trash, knee, ankle, 0.058 * s, 0.045 * s, matDhoti);
    }
    const foot = buildFoot3D(matShoe, matSkin, s, closedBoot);
    foot.position.copy(ankle);
    foot.rotation.set(footSpec.toe ?? 0, footSpec.heading, 0, "YXZ");
    g.add(foot);
  }

  const headGroup = buildHead3D(sty, pose.face, matSkin, s, trash);
  headGroup.position.copy(jt.head);
  const headYaw = pose.turn + (pose.headYaw ?? 0);
  headGroup.quaternion.setFromEuler(new THREE.Euler(pose.headPitch ?? 0, headYaw, pose.headRoll ?? 0, "YXZ"));
  g.add(headGroup);

  g.userData.trash = trash;
  return { group: g, joints: jt };
}

export function disposeChar3D(g: THREE.Object3D) {
  for (const b of (g.userData.trash ?? []) as { dispose: () => void }[]) b.dispose();
}
