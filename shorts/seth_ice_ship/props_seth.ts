// High-detail Lookdev 3D props: physical refracting ice, organic wet reflective puddles, soft layered clouds,
// wood/plaster PBR houses, alpha-tested multi-layer trees, displaced sawdust mounds w/ InstancedMesh flakes & sculpted dog.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { paintedMetal, paintedStone, paintedWood } from "../../kit/painted_wood";
import { Ropes, ropeMat } from "../../kit/rope";
import { cloth, sailDrawing, type Cloth } from "../../kit/cloth";
import { roundedBox } from "../../kit/materials";
import {
  animalCoatPair, cachedTex, frostIcePBR, masonryPair, metalPair, rnd, sawdustPair, woodPBRPair,
} from "./tex_lib";

const matCache = new Map<string, THREE.Material>();
function onceMat<T extends THREE.Material>(k: string, fn: () => T): T {
  let m = matCache.get(k);
  if (!m) { m = fn(); matCache.set(k, m); }
  return m as T;
}

/** Smooth wooden dock barrel with real wood PBR staves & brushed iron hoops */
export function buildBarrel(h = 0.88, r = 0.34, tint = "#b57438", seed = 3): THREE.Group {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    prof.push(new THREE.Vector2(r * (0.82 + 0.18 * Math.sin(u * Math.PI)), u * h));
  }
  const geo = new THREE.LatheGeometry(prof, 24);
  const wp = woodPBRPair(tint, seed, { rows: 10, rep: [2, 1] });
  const mStaves = new THREE.MeshStandardMaterial({
    map: wp.map, normalMap: wp.normalMap, normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: wp.roughnessMap, aoMap: wp.aoMap, roughness: 0.78,
  });
  const body = new THREE.Mesh(geo, mStaves);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const mIron = paintedMetal("#434b57", { rough: 0.38, metal: 0.45 });
  for (const f of [0.12, 0.32, 0.68, 0.88]) {
    const rr = r * (0.82 + 0.18 * Math.sin(f * Math.PI)) + 0.008;
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.045, 24, 1, true), mIron);
    hoop.position.y = f * h;
    g.add(hoop);
  }
  return g;
}

/** Physically refractive crystal pond ice block (MeshPhysicalMaterial IOR 1.31 + beveled chipped vertices + frost maps) */
export function buildIceBlock(w = 0.85, h = 0.72, d = 0.78, seed = 1): {
  group: THREE.Group;
  mat: THREE.MeshPhysicalMaterial;
} {
  const g = new THREE.Group();
  const fp = frostIcePBR(seed, [1, 1]);

  const iceGeo = new THREE.BoxGeometry(w, h, d, 8, 8, 8);
  const pos = iceGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const nx = vx / (w * 0.5 || 1), ny = vy / (h * 0.5 || 1), nz = vz / (d * 0.5 || 1);
    // Subtle corner chamfer + natural hand-chiseled crystal ripples (keeps exact footprint intact!)
    const bevel = Math.max(0, Math.abs(nx) + Math.abs(ny) + Math.abs(nz) - 2.3) * 0.014;
    const chip = (Math.sin(vx * 7.2 + vy * 5.4 + seed) * Math.cos(vz * 6.3 + seed)) * 0.014;
    pos.setXYZ(
      i,
      vx + chip - Math.sign(vx) * bevel,
      vy + chip * 0.4 - Math.sign(vy) * bevel * 0.6,
      vz + chip - Math.sign(vz) * bevel,
    );
  }
  iceGeo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#e8f7ff"),
    transmission: 0.92,
    opacity: 1.0,
    transparent: true,
    roughness: 0.12,
    roughnessMap: fp.roughnessMap,
    normalMap: fp.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    ior: 1.31,
    thickness: 1.8,
    attenuationColor: new THREE.Color("#6ecbff"),
    attenuationDistance: 1.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.8,
  });

  const iceMesh = new THREE.Mesh(iceGeo, mat);
  iceMesh.position.y = h / 2;
  iceMesh.castShadow = true;
  iceMesh.receiveShadow = true;
  g.add(iceMesh);
  return { group: g, mat };
}

/** Soft feathered radial edge alphaMap for puddles so borders blend naturally instead of hard polygon edges */
function puddleAlphaTex(seed = 1): THREE.CanvasTexture {
  return cachedTex(`puddleAlpha_${seed}`, 256, 256, (c, W, H) => {
    const grd = c.createRadialGradient(W / 2, H / 2, W * 0.20, W / 2, H / 2, W * 0.49);
    grd.addColorStop(0.0, "#ffffff");
    grd.addColorStop(0.68, "#d4d4d4");
    grd.addColorStop(0.88, "#555555");
    grd.addColorStop(1.0, "#000000");
    c.fillStyle = grd;
    c.fillRect(0, 0, W, H);
  }, [1, 1], false);
}

/** Organic reflective melting water puddle (MeshPhysicalMaterial + 64-pt spline + soft feathered alpha edge + ripple normalMap) */
export function buildMeltPuddle(seed = 1, radiusBase = 0.85): {
  mesh: THREE.Mesh;
  updateRipple: (t: number) => void;
} {
  const pts2: THREE.Vector2[] = [];
  const count = 48;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = radiusBase + Math.sin(angle * 3 + seed * 1.7) * (radiusBase * 0.14) + Math.cos(angle * 5 - seed * 2.3) * (radiusBase * 0.07);
    pts2.push(new THREE.Vector2(Math.cos(angle) * r, Math.sin(angle) * r * 0.86));
  }
  const spline = new THREE.SplineCurve([...pts2, pts2[0]]);
  const smoothPts = spline.getPoints(72);
  const shape = new THREE.Shape(smoothPts);

  const geo = new THREE.ShapeGeometry(shape, 48);
  geo.rotateX(-Math.PI / 2);

  // Re-map puddle UVs tightly into [0..1] radial bounding box so alphaMap feathers outer edge uniformly!
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const span = radiusBase * 1.24;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), pz = pos.getZ(i);
    uv.setXY(i, 0.5 + px / (span * 2), 0.5 + pz / (span * 1.72));
  }
  uv.needsUpdate = true;

  // Separate cloned ripple normal texture per puddle instance so .offset animates cleanly
  const baseNorm = frostIcePBR(seed + 40, [2, 2]).normalMap.clone();
  baseNorm.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#091722"),
    roughness: 0.04,
    metalness: 0.10,
    transmission: 0.36,
    transparent: true,
    opacity: 0.86,
    alphaMap: puddleAlphaTex(1),
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    normalMap: baseNorm,
    normalScale: new THREE.Vector2(0.18, 0.18),
    envMapIntensity: 1.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return {
    mesh,
    updateRipple: (t: number) => {
      baseNorm.offset.set(t * 0.015, t * 0.010);
    },
  };
}

/** Gold coin stack & tumbling brass coins on wooden ledger tray (HDR specular!) */
export function buildCoinsSetup(seed = 5): {
  group: THREE.Group;
  tray: THREE.Group;
  fallingCoins: THREE.Mesh[];
  stacks: THREE.Group;
} {
  const g = new THREE.Group();
  const wp = woodPBRPair("#7d4f28", seed, { rows: 6, rep: [1, 1] });
  const mWood = new THREE.MeshStandardMaterial({
    map: wp.map, normalMap: wp.normalMap, normalScale: new THREE.Vector2(0.65, 0.65), roughnessMap: wp.roughnessMap, roughness: 0.78,
  });
  const gp = metalPair("#f0c03e", "#8f6514", seed);
  const mGold = onceMat("goldCoinMat2", () => new THREE.MeshStandardMaterial({
    map: gp.map, normalMap: gp.normalMap, normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.20, metalness: 0.88, envMapIntensity: 1.8,
    emissive: "#6b4c08", emissiveIntensity: 0.08,
  }));

  const tray = new THREE.Group();
  const A = new Builder();
  A.box(0.84, 0.045, 0.60, mWood, 0, 0.022, 0, 0.012);
  A.box(0.86, 0.075, 0.04, mWood, 0, 0.055, 0.29, 0.01);
  A.box(0.86, 0.075, 0.04, mWood, 0, 0.055, -0.29, 0.01);
  A.box(0.04, 0.075, 0.56, mWood, -0.41, 0.055, 0, 0.01);
  A.box(0.04, 0.075, 0.56, mWood, 0.41, 0.055, 0, 0.01);
  tray.add(A.done(true));
  g.add(tray);

  const coinGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.014, 18);
  const stacks = new THREE.Group();
  const R = rnd(seed * 31);
  for (let s = 0; s < 5; s++) {
    const x = -0.24 + s * 0.12, z = -0.10 + (s % 2) * 0.14;
    const hCount = 4 + (s % 4) * 2;
    for (let k = 0; k < hCount; k++) {
      const c = new THREE.Mesh(coinGeo, mGold);
      c.position.set(x + (R() - 0.5) * 0.01, 0.052 + k * 0.015, z + (R() - 0.5) * 0.01);
      c.castShadow = true;
      stacks.add(c);
    }
  }
  tray.add(stacks);

  const fallingCoins: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const fc = new THREE.Mesh(coinGeo, mGold);
    fc.position.set((i % 4 - 1.5) * 0.08, 0.18 + i * 0.06, ((i * 7) % 3 - 1) * 0.07);
    fc.rotation.set(i * 0.5, i * 0.9, i * 0.4);
    fc.castShadow = true;
    g.add(fc);
    fallingCoins.push(fc);
  }
  return { group: g, tray, fallingCoins, stacks };
}

/** 1830s Broadsheet Newspaper Insert with bold Hinglish headline "MAJAAK NAHI HAI!" */
export function buildHindiNewspaper(): THREE.Group {
  const g = new THREE.Group();
  const tex = cachedTex("hindi_akhbar2", 640, 820, (c, W, H) => {
    const R = rnd(409);
    c.fillStyle = "#f2e5cb"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 2 ? "rgba(150,120,75,0.14)" : "rgba(255,250,238,0.20)";
      c.fillRect(R() * W, R() * H, 3 + R() * 8, 2);
    }
    c.strokeStyle = "#2b211a"; c.lineWidth = 8; c.strokeRect(18, 18, W - 36, H - 36);
    c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52);

    c.fillStyle = "#221a15";
    c.font = "bold 36px Georgia, serif";
    c.textAlign = "center";
    c.fillText("SAMACHAR GAZETTE", W / 2, 78);
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(42, 96); c.lineTo(W - 42, 96); c.stroke();
    c.beginPath(); c.moveTo(42, 104); c.lineTo(W - 42, 104); c.stroke();

    c.fillStyle = "#b52822";
    c.fillRect(42, 122, W - 84, 130);
    c.fillStyle = "#fff7e8";
    c.font = "bold 46px Georgia, serif";
    c.fillText("MAJAAK NAHI HAI!", W / 2, 188);
    c.font = "bold 22px Georgia, serif";
    c.fillStyle = "#ffe0a3";
    c.fillText("SNOW SHIPPER'S WILD BET", W / 2, 228);

    c.fillStyle = "#e6d8be"; c.fillRect(54, 276, W - 108, 220);
    c.strokeStyle = "#2b211a"; c.lineWidth = 4; c.strokeRect(54, 276, W - 108, 220);
    c.fillStyle = "#3a2d24";
    c.beginPath();
    c.moveTo(150, 425); c.lineTo(485, 425); c.lineTo(445, 466); c.lineTo(185, 466); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(310, 425); c.lineTo(310, 300); c.lineTo(322, 300); c.lineTo(322, 425); c.fill();
    c.fillStyle = "#fff6e3";
    c.beginPath(); c.moveTo(326, 308); c.lineTo(445, 360); c.lineTo(326, 412); c.closePath(); c.fill();
    c.stroke();

    c.fillStyle = "#3b3026";
    for (let col = 0; col < 2; col++) {
      const cx = 56 + col * 276;
      for (let row = 0; row < 8; row++) {
        c.fillRect(cx, 526 + row * 28, 240 - (row === 7 ? 70 : 0), 12);
      }
    }
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.90, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.95, 1.22, 10, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, 0.045 * Math.cos(x * 3.1) - 0.02 * Math.sin(y * 2.2));
  }
  geo.computeVertexNormals();
  const paper = new THREE.Mesh(geo, mat);
  paper.castShadow = true; paper.receiveShadow = true;
  g.add(paper);
  return g;
}

/** Bold readable painted sign board */
export function buildSignBoard(
  text: string,
  w = 1.6,
  h = 0.56,
  bg = "#2b1b12",
  fg = "#ffe49e",
  border = "#c9963b",
): THREE.Mesh {
  const tex = cachedTex(`sign2_${text}_${bg}_${fg}`, 512, 192, (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = border; c.lineWidth = 14; c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const fsz = text.length > 10 ? 54 : text.length > 6 ? 72 : 96;
    c.font = `900 ${fsz}px sans-serif`;
    c.fillText(text, W / 2, H / 2 + 4);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.45,
    emissive: new THREE.Color(fg), emissiveMap: tex, emissiveIntensity: 0.34,
  });
  const m = new THREE.Mesh(roundedBox(w, h, 0.06, 0.015), mat);
  m.castShadow = true;
  return m;
}

/** Merchant Maritime Flag drawing */
export const paintMerchantFlag = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#b82e24"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#f4ebd6";
  for (let i = 1; i < 6; i += 2) g.fillRect(0, (i * H) / 6, W, H / 6);
  g.fillStyle = "#1d355e"; g.fillRect(0, 0, W * 0.44, H * 0.52);
  g.fillStyle = "#f0c858";
  g.beginPath(); g.arc(W * 0.22, H * 0.26, H * 0.14, 0, Math.PI * 2); g.fill();
};

export interface MerchantBrig {
  group: THREE.Group;
  deck: THREE.Group;
  sails: Cloth[];
  cargoDoorLeft: THREE.Group;
  cargoDoorRight: THREE.Group;
  setDoorOpen: (frac: number) => void;
  update: (t: number, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => void;
}

/** Detailed 1830s Wooden Clipper Brig with full wood PBR deck/hull & openable cargo hold doors */
export function buildMerchantBrig(opts: {
  hullCol?: string;
  stripeCol?: string;
  nameBanner?: string;
  soldBoard?: boolean;
  sailsDeployed?: boolean;
  cargoDoor?: boolean;
} = {}): MerchantBrig {
  const L = 16.5, B = 4.9, depth = 1.35, draft = 1.5, bulwark = 0.85, sheer = 0.52;
  const g = new THREE.Group();
  const deck = new THREE.Group();
  deck.position.y = depth;
  g.add(deck);

  const widthS = (s: number) => s < 0.62 ? 0.84 + 0.16 * Math.sin((s / 0.62) * Math.PI / 2) : Math.pow(Math.max(0, Math.cos(((s - 0.62) / 0.38) * Math.PI / 2)), 0.72);
  const half = (s: number) => (B / 2) * widthS(s);
  const yTop = (s: number) => depth + bulwark + sheer * Math.pow(2 * s - 1, 2) * (s > 0.5 ? 1.2 : 0.75);
  const yKeel = (s: number) => -draft * (1 - 0.8 * Math.pow(Math.max(0, (s - 0.75) / 0.25), 1.5));
  const fz = (t: number) => (t < 0.72 ? 1 - Math.pow(1 - t / 0.72, 2.3) : 1 - 0.07 * Math.pow((t - 0.72) / 0.28, 2));
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const xS = (s: number, t: number) => -L / 2 + s * L + sm(0.86, 1, s) * t * 0.07 * L - sm(0.05, 0, s) * t * 0.02 * L;
  const P = (s: number, t: number, side: number, inset = 0) => {
    const y = yKeel(s) + t * (yTop(s) - yKeel(s));
    return new THREE.Vector3(xS(s, t), y, side * Math.max(0, half(s) * fz(t) - inset));
  };
  const tOf = (s: number, y: number) => (y - yKeel(s)) / (yTop(s) - yKeel(s));
  const sOfX = (x: number) => Math.min(1, Math.max(0, (x + L / 2) / L));

  const skin = (s0: number, s1: number, t0: (s: number) => number, t1: (s: number) => number, side: number, nx: number, ny: number, inset = 0, flip = false) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) {
      const s = s0 + ((s1 - s0) * i) / nx;
      for (let j = 0; j <= ny; j++) {
        const t = t0(s) + ((t1(s) - t0(s)) * j) / ny;
        const p = P(s, t, side, inset);
        pos.push(p.x, p.y, p.z);
        uv.push(p.x / 2.2, p.y / 2.0);
      }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = i * (ny + 1) + j, b = a + 1, c = a + ny + 1, d = c + 1;
      if ((side > 0) !== flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  };

  const hullP = woodPBRPair(opts.hullCol ?? "#6b4226", 11, { rows: 7, rep: [2, 2] });
  const mHull = new THREE.MeshStandardMaterial({
    map: hullP.map, normalMap: hullP.normalMap, normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: hullP.roughnessMap, aoMap: hullP.aoMap, roughness: 0.78,
  });
  const mTrim = paintedWood({ base: opts.stripeCol ?? "#b53c2a", metres: 2, box: false, vertical: true, width: 0.24, grain: 0.3, seed: 8 });
  const deckP = woodPBRPair("#c9995f", 9, { rows: 6, wet: 0.24, rep: [2, 2] });
  const mDeck = new THREE.MeshStandardMaterial({
    map: deckP.map, normalMap: deckP.normalMap, normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: deckP.roughnessMap, aoMap: deckP.aoMap, roughness: 0.56, envMapIntensity: 1.25,
  });
  const mRail = paintedWood({ base: "#bd884c", metres: 1.2, width: 0.14, len: 0, nails: false });
  const mSpar = paintedWood({ base: "#a6703c", metres: 1.4, vertical: true, width: 0.32, len: 0, grain: 0.8 });

  for (const side of [1, -1]) {
    const hMesh = new THREE.Mesh(skin(0, 1, () => 0, () => 1, side, 48, 18, 0), mHull);
    hMesh.castShadow = true; hMesh.receiveShadow = true; g.add(hMesh);
    const stMesh = new THREE.Mesh(skin(0.01, 0.99, (s) => Math.max(0, tOf(s, 1.52)), (s) => Math.min(1, tOf(s, 1.82)), side, 44, 2, -0.016), mTrim);
    g.add(stMesh);
    const inMesh = new THREE.Mesh(skin(0.01, 0.98, (s) => tOf(s, depth), () => 1, side, 44, 4, 0.12, true), mTrim);
    inMesh.receiveShadow = true; g.add(inMesh);

    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) railPts.push(P(0.01 + (i / 32) * 0.98, 1, side, 0.06));
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 64, 0.075, 8, false), mRail);
    rail.castShadow = true; g.add(rail);
  }

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 48; i++) { const p = P(i / 48, tOf(i / 48, depth), 1, 0.06); pts.push(new THREE.Vector2(p.x, p.z)); }
  for (let i = 48; i >= 0; i--) { const p = P(i / 48, tOf(i / 48, depth), -1, 0.06); pts.push(new THREE.Vector2(p.x, p.z)); }
  const deckGeo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  deckGeo.rotateX(-Math.PI / 2); deckGeo.translate(0, depth, 0);
  const deckMesh = new THREE.Mesh(deckGeo, mDeck);
  deckMesh.receiveShadow = true; g.add(deckMesh);

  const A = new Builder();
  A.box(2.4, 1.4, 3.2, mHull, -L / 2 + 2.1, depth + 0.65, 0, 0.04);
  A.cyl(0.18, 12.2, mSpar, -0.4, depth + 6.1, 0, [0, 0, 0], 12, 0.12);
  A.cyl(0.14, 9.6, mSpar, 4.4, depth + 4.8, 0, [0, 0, 0], 12, 0.10);
  A.at([L / 2 - 0.3, yTop(0.98) - 0.1, 0], [0, 0, -Math.PI / 2 + 0.32], 1, () => A.cyl(0.10, 4.6, mSpar, 0, 2.3, 0, [0, 0, 0], 10, 0.07));
  g.add(A.done(true));

  const R = new Ropes();
  const shroudXs = opts.cargoDoor ? [-2.2, -1.75, 1.55, 2.0] : [-0.85, -0.4, 0.05];
  for (const side of [1, -1]) {
    for (const sx of shroudXs) {
      const pDeck = P(sOfX(sx), 1, side);
      const pTop = new THREE.Vector3(-0.4, depth + 9.2, side * 0.18);
      R.rope(pDeck, pTop, { sag: 0.02, r: 0.015 });
    }
  }
  R.rope([L / 2 + 3.8, yTop(0.98) + 1.3, 0], [4.4, depth + 7.8, 0], { sag: 0.05, r: 0.016 });
  R.rope([4.4, depth + 8.8, 0], [-0.4, depth + 11.4, 0], { sag: 0.08, r: 0.015 });
  g.add(R.mesh(ropeMat("#a37e54")));

  const sails: Cloth[] = [];
  if (opts.sailsDeployed !== false) {
    const mainSail = cloth({
      corners: [[0, 0], [-5.8, 0.06], [-5.2, 5.2], [0, 4.8]],
      drawing: sailDrawing({ color: "#f3e7ce", cloths: 8, reefs: [0.35, 0.68] }),
      belly: 0.72, wind: 0.55, seg: [22, 22], boltRope: 0.024,
    });
    mainSail.position.set(-0.6, depth + 2.6, 0.05);
    g.add(mainSail); sails.push(mainSail);

    const jib = cloth({
      corners: [[0, 0], [-2.8, 0.75], [-4.2, 5.4], [-4.22, 5.41]],
      drawing: sailDrawing({ color: "#f3e7ce", cloths: 5, reefs: [] }),
      belly: 0.55, wind: 0.6, seg: [16, 16],
    });
    jib.position.set(L / 2 + 3.4, yTop(0.98) + 1.2, 0);
    g.add(jib); sails.push(jib);
  }
  const flag = cloth({
    corners: [[0, 0], [1.4, 0], [1.4, 0.92], [0, 0.92]],
    drawing: paintMerchantFlag, belly: 0.14, wind: 1, seg: [14, 8], px: [512, 340],
  });
  flag.position.set(-0.4, depth + 12.1, 0);
  flag.rotation.y = Math.PI;
  flag.castShadow = false;
  g.add(flag); sails.push(flag);

  if (opts.nameBanner) {
    const b1 = buildSignBoard(opts.nameBanner, 3.6, 0.74, "#241914", "#ffe494", "#d9a23b");
    b1.position.set(1.2, 1.85, 2.52);
    const b2 = b1.clone();
    b2.position.set(1.2, 1.85, -2.52);
    b2.rotation.y = Math.PI;
    g.add(b1, b2);
  }
  if (opts.soldBoard) {
    const sB = buildSignBoard("SOLD", 2.0, 0.72, "#1c5e3a", "#fff7d6", "#f2c144");
    sB.position.set(2.4, 1.92, 2.55);
    g.add(sB);
  }

  const cargoDoorLeft = new THREE.Group();
  const cargoDoorRight = new THREE.Group();
  if (opts.cargoDoor) {
    const mIron = paintedMetal("#3a3e46", { rough: 0.45, metal: 0.5 });
    const fDoor = new Builder();
    fDoor.box(0.24, 2.6, 0.24, mHull, -1.25, depth + 0.95, 2.48, 0.02);
    fDoor.box(0.24, 2.6, 0.24, mHull, 1.25, depth + 0.95, 2.48, 0.02);
    fDoor.box(2.74, 0.26, 0.28, mHull, 0, depth + 2.25, 2.48, 0.02);
    g.add(fDoor.done(true));

    cargoDoorLeft.position.set(-1.12, depth + 0.95, 2.48);
    cargoDoorRight.position.set(1.12, depth + 0.95, 2.48);
    const dl = new THREE.Mesh(roundedBox(1.12, 2.32, 0.10, 0.02), mHull);
    dl.position.set(0.56, 0, 0); dl.castShadow = true;
    const strapL = new THREE.Mesh(roundedBox(0.95, 0.10, 0.13, 0.01), mIron);
    strapL.position.set(0.50, 0.55, 0);
    cargoDoorLeft.add(dl, strapL, strapL.clone());
    cargoDoorLeft.children[2].position.y = -0.55;

    const dr = new THREE.Mesh(roundedBox(1.12, 2.32, 0.10, 0.02), mHull);
    dr.position.set(-0.56, 0, 0); dr.castShadow = true;
    const strapR = new THREE.Mesh(roundedBox(0.95, 0.10, 0.13, 0.01), mIron);
    strapR.position.set(-0.50, 0.55, 0);
    cargoDoorRight.add(dr, strapR, strapR.clone());
    cargoDoorRight.children[2].position.y = -0.55;
    g.add(cargoDoorLeft, cargoDoorRight);
  }

  return {
    group: g, deck, sails, cargoDoorLeft, cargoDoorRight,
    setDoorOpen: (frac: number) => {
      const a = Math.min(1, Math.max(0, frac)) * 1.95;
      cargoDoorLeft.rotation.y = -a;
      cargoDoorRight.rotation.y = a;
    },
    update: (t, sun, sunCol, cam) => sails.forEach((v) => v.update(t, sun, sunCol, cam, 0.35)),
  };
}

/** 1830s Timber Harbor Warehouse / Colonial Pier Building (crisp plaster PBR normals + wood PBR trim/shingles) */
export function buildDockBuilding(opts: { w?: number; h?: number; d?: number; wallCol?: string; roofCol?: string; seed?: number } = {}): THREE.Group {
  const w = opts.w ?? 5.6, h = opts.h ?? 3.8, d = opts.d ?? 4.2, seed = opts.seed ?? 7;
  const g = new THREE.Group();
  const wallP = masonryPair("plaster", opts.wallCol ?? "#dfc69f", seed, [2, 2]);
  const mWall = new THREE.MeshStandardMaterial({
    map: wallP.map, normalMap: wallP.normalMap, normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: wallP.roughnessMap, roughness: 0.90,
  });
  const trimP = woodPBRPair("#6e4626", seed + 1, { rows: 6, rep: [2, 2] });
  const mTrim = new THREE.MeshStandardMaterial({
    map: trimP.map, normalMap: trimP.normalMap, normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: trimP.roughnessMap, roughness: 0.80,
  });
  const mRoof = paintedWood({ base: opts.roofCol ?? "#8a3626", width: 0.18, grain: 0.8, seamWidth: 0.012, seed: seed + 2 });
  const mPane = onceMat("winGlass2", () => new THREE.MeshPhysicalMaterial({
    color: "#3f5878", roughness: 0.12, metalness: 0.1, clearcoat: 1.0, envMapIntensity: 1.6,
    emissive: "#ffd580", emissiveIntensity: 0.16,
  }));

  const A = new Builder();
  A.box(w + 0.35, 0.38, d + 0.35, paintedStone({ base: "#6e6860", seed }), 0, 0.19, 0, 0.04);
  A.box(w, h, d, mWall, 0, 0.38 + h / 2, 0, 0.04);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.box(0.24, h + 0.12, 0.24, mTrim, sx * (w / 2 - 0.04), 0.38 + h / 2, sz * (d / 2 - 0.04), 0.02);
  }
  A.box(w * 0.72, 0.22, d + 0.65, mRoof, -w * 0.26, 0.38 + h + 0.45, 0, 0.03, [0, 0, 0.46]);
  A.box(w * 0.72, 0.22, d + 0.65, mRoof, w * 0.26, 0.38 + h + 0.45, 0, 0.03, [0, 0, -0.46]);
  A.box(0.24, 0.24, d + 0.72, mTrim, 0, 0.38 + h + 0.92, 0, 0.02);
  A.box(1.45, 2.2, 0.16, mTrim, 0, 1.48, d / 2 + 0.03, 0.02);
  for (const sx of [-1, 1]) {
    A.box(1.05, 1.15, 0.14, mTrim, sx * (w * 0.32), 2.35, d / 2 + 0.03, 0.02);
    A.box(0.82, 0.92, 0.16, mPane, sx * (w * 0.32), 2.35, d / 2 + 0.05, 0.01);
  }
  g.add(A.done(true));
  return g;
}

/** Upgraded 3D Textured Island Street Dog (contoured Lathe body, subdivided head/snout/ears, directional fur normals, glossy eyes) */
export interface IslandDog {
  group: THREE.Group;
  setPose: (phase: number, speed: number, tongueStick: number, pullBack?: number) => void;
}

export function buildIslandDog(seed = 19): IslandDog {
  const g = new THREE.Group();
  const fp = animalCoatPair("dog", seed);
  const mFur = onceMat(`dogFur3_${seed}`, () => new THREE.MeshStandardMaterial({
    map: fp.map, normalMap: fp.normalMap, normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: fp.roughnessMap, roughness: 0.90, metalness: 0.0,
  }));
  const mMuzzle = onceMat("dogMuzzle2", () => new THREE.MeshStandardMaterial({ color: "#f0dcc0", roughness: 0.86 }));
  const mNose = onceMat("dogNose2", () => new THREE.MeshPhysicalMaterial({ color: "#1c1412", roughness: 0.18, clearcoat: 0.7 }));
  const mTongue = onceMat("dogTongue2", () => new THREE.MeshPhysicalMaterial({ color: "#ef6f84", roughness: 0.25, clearcoat: 0.8 }));
  const mCollar = onceMat("dogCollar2", () => new THREE.MeshStandardMaterial({ color: "#b53324", roughness: 0.58 }));

  const body = new THREE.Group();
  // Contoured canine thorax -> tucked belly -> haunches lathe torso
  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.25),
    new THREE.Vector2(0.118, -0.20),
    new THREE.Vector2(0.128, -0.05),
    new THREE.Vector2(0.146, 0.14),
    new THREE.Vector2(0.124, 0.24),
    new THREE.Vector2(0.01, 0.26),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 24);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, mFur);
  torso.scale.set(0.94, 1.05, 1.0);
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true; torso.receiveShadow = true;
  body.add(torso);

  // Snug leather collar wrapped cleanly around neck transition
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.018, 12, 24), mCollar);
  collar.position.set(0, 0.40, 0.22);
  collar.rotation.x = 0.72;
  body.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.46, 0.28);

  // Subdivided contoured skull + tapered brow/cheek cheeks
  const skullGeo = new THREE.SphereGeometry(0.136, 22, 18);
  const sp = skullGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const vx = sp.getX(i), vy = sp.getY(i), vz = sp.getZ(i);
    const browBump = vy > 0.02 && vz > 0.04 ? 1.06 : 1.0;
    sp.setXYZ(i, vx * (vy < 0 ? 0.88 : 0.94), vy * 0.95, vz * 1.08 * browBump);
  }
  skullGeo.computeVertexNormals();
  const cranium = new THREE.Mesh(skullGeo, mFur);
  cranium.castShadow = true;

  // Sculpted snout bridge + lower mandible
  const snoutGeo = new THREE.CapsuleGeometry(0.052, 0.095, 8, 14);
  snoutGeo.rotateX(Math.PI / 2);
  const snout = new THREE.Mesh(snoutGeo, mMuzzle);
  snout.scale.set(1.0, 0.85, 1.05);
  snout.position.set(0, -0.025, 0.145);
  snout.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), mNose);
  nose.scale.set(1.1, 0.85, 0.9);
  nose.position.set(0, -0.004, 0.215);

  const mW = onceMat("dogEyeW2", () => new THREE.MeshPhysicalMaterial({ color: "#faf6f0", roughness: 0.06, clearcoat: 1.0, envMapIntensity: 1.8 }));
  const mP = onceMat("dogPup2", () => new THREE.MeshPhysicalMaterial({ color: "#140b08", roughness: 0.04, clearcoat: 1.0, envMapIntensity: 2.2 }));
  const mSpec = onceMat("dogSpec2", () => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
  for (const s of [-1, 1] as const) {
    // Tapered folded canine ear
    const earGeo = new THREE.ConeGeometry(0.048, 0.14, 10);
    const ear = new THREE.Mesh(earGeo, mFur);
    ear.scale.set(0.55, 1.0, 0.95);
    ear.position.set(s * 0.108, 0.04, -0.015);
    ear.rotation.z = s * 2.45; ear.rotation.x = 0.25;
    ear.castShadow = true;

    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), mW);
    ew.position.set(s * 0.062, 0.042, 0.112);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), mP);
    ep.position.set(s * 0.066, 0.042, 0.126);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), mSpec);
    gl.position.set(s * 0.069, 0.047, 0.136);
    head.add(ear, ew, ep, gl);
  }
  head.add(cranium, snout, nose);

  const tongueGrp = new THREE.Group();
  tongueGrp.position.set(0, -0.055, 0.15);
  const tongueMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 8, 12), mTongue);
  tongueMesh.rotation.x = Math.PI / 2;
  tongueMesh.position.z = 0.08;
  tongueGrp.add(tongueMesh);
  head.add(tongueGrp);
  body.add(head);

  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.22, 6, 10), mFur);
  tail.position.set(0, 0.44, -0.26);
  tail.rotation.x = -0.65;
  tail.castShadow = true;
  body.add(tail);

  const legs: THREE.Group[] = [];
  // Matte soft solid fur tone on slender cylinder legs so cylinder UVs never stretch!
  const mLegFur = onceMat(`dogLeg_${seed}`, () => new THREE.MeshStandardMaterial({
    color: "#ce9252", roughness: 0.90, metalness: 0.0,
  }));
  for (const [lx, lz] of [[-0.082, 0.165], [0.082, 0.165], [-0.082, -0.165], [0.082, -0.165]] as const) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.275, lz);
    // Smooth shoulder/hip haunch blending cleanly into torso flank
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), mFur);
    haunch.scale.set(0.9, 1.1, 1.1);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.225, 8, 12), mLegFur);
    mesh.position.y = -0.13; mesh.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), mMuzzle);
    paw.scale.set(0.96, 0.62, 1.28);
    paw.position.set(0, -0.255, 0.018);
    lg.add(haunch, mesh, paw);
    body.add(lg); legs.push(lg);
  }
  g.add(body);

  return {
    group: g,
    setPose: (phase, speed, tongueStick, pullBack = 0) => {
      body.position.y = Math.abs(Math.sin(phase * 2)) * 0.045 * speed;
      tail.rotation.z = Math.sin(phase * 3.5) * 0.55;
      legs[0].rotation.x = Math.sin(phase) * 0.72 * speed;
      legs[1].rotation.x = -Math.sin(phase) * 0.72 * speed;
      legs[2].rotation.x = -Math.sin(phase) * 0.72 * speed;
      legs[3].rotation.x = Math.sin(phase) * 0.72 * speed;
      head.rotation.x = pullBack * -0.24;
      tongueGrp.visible = tongueStick > 0.04;
      tongueGrp.scale.set(1, 1, 0.5 + 2.4 * tongueStick);
    },
  };
}

/** 3D Counter-Shaded Marine Shark with slick wet specular */
export function buildShark3D(seed = 29): { group: THREE.Group; setSwim: (phase: number) => void } {
  const g = new THREE.Group();
  const sp = animalCoatPair("shark", seed);
  const mSkin = onceMat(`sharkSkin2_${seed}`, () => new THREE.MeshPhysicalMaterial({
    map: sp.map, normalMap: sp.normalMap, normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.6,
  }));

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.45, 10, 18), mSkin);
  body.rotation.x = Math.PI / 2;
  body.scale.set(0.88, 1.0, 0.92);
  g.add(body);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 14), mSkin);
  snout.rotation.x = Math.PI / 2;
  snout.position.z = 1.02;
  g.add(snout);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 6), mSkin);
  dorsal.position.set(0, 0.44, 0.12);
  dorsal.rotation.x = -0.35;
  dorsal.scale.set(0.32, 1, 1.15);
  g.add(dorsal);

  for (const s of [-1, 1] as const) {
    const pec = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), mSkin);
    pec.position.set(s * 0.36, -0.08, 0.34);
    pec.rotation.set(0.25, 0, s * -1.15);
    pec.scale.set(0.28, 1, 0.8);
    g.add(pec);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.82);
  const tailUp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 6), mSkin);
  tailUp.position.set(0, 0.22, -0.25);
  tailUp.rotation.x = -0.75;
  tailUp.scale.set(0.25, 1, 0.95);
  const tailDn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 6), mSkin);
  tailDn.position.set(0, -0.14, -0.22);
  tailDn.rotation.x = 0.78 + Math.PI;
  tailDn.scale.set(0.25, 1, 0.85);
  tailPivot.add(tailUp, tailDn);
  g.add(tailPivot);

  return {
    group: g,
    setSwim: (phase: number) => {
      tailPivot.rotation.y = Math.sin(phase) * 0.42;
      g.rotation.y = Math.sin(phase) * 0.08;
    },
  };
}

/** Alpha-cutout Pine Needle foliage card texture (for stylized multi-cluster trees, alphaTest = 0.5) */
function pineLeafAlphaTex(): THREE.CanvasTexture {
  return cachedTex("pineFoliageCard", 256, 256, (c, W, H) => {
    const R = rnd(701);
    c.clearRect(0, 0, W, H);
    // Overlapping layered pine-bough twigs radially fanned cleanly for alphaTest=0.5 silhouette
    for (let i = 0; i < 65; i++) {
      const ang = R() * Math.PI * 2;
      const dist = R() * W * 0.28;
      const cx = W * 0.5 + Math.cos(ang) * dist;
      const cy = H * 0.5 + Math.sin(ang) * dist;
      const col = i % 3 === 0 ? "#245435" : i % 2 ? "#2f6b44" : "#3c7d50";
      c.save(); c.translate(cx, cy); c.rotate(ang);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(-6, 0); c.lineTo(28 + R() * 24, -14); c.lineTo(38 + R() * 18, 0); c.lineTo(28 + R() * 24, 14);
      c.closePath(); c.fill();
      c.restore();
    }
  }, [1, 1], true);
}

/** Multi-layered stylized pine tree with varied bough clusters & alphaTest: 0.5 foliage cards (zero identical flat cones!) */
export function buildPineClusterTree(seed = 1): THREE.Group {
  const g = new THREE.Group();
  const R = rnd(seed * 59 + 3);
  const wp = woodPBRPair("#4f331e", seed + 9, { rows: 4, rep: [1, 2] });
  const mTrunk = new THREE.MeshStandardMaterial({
    map: wp.map, normalMap: wp.normalMap, roughness: 0.90,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 2.3, 10), mTrunk);
  trunk.position.y = 1.15; trunk.castShadow = true;
  g.add(trunk);

  const lTex = pineLeafAlphaTex();
  const greens = ["#245838", "#2d6b44", "#3b7d52"];
  for (let tier = 0; tier < 4; tier++) {
    const r = 1.48 - tier * 0.26;
    const yBase = 1.95 + tier * 1.05;
    const clusterCount = 4 - Math.floor(tier * 0.5);
    for (let k = 0; k < clusterCount; k++) {
      const ang = (k / clusterCount) * Math.PI * 2 + tier * 0.7 + R() * 0.4;
      const mat = onceMat(`pineMat_${(tier + k) % 3}`, () => new THREE.MeshStandardMaterial({
        map: lTex, color: greens[(tier + k) % 3], alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85,
      }));
      const card = new THREE.Mesh(new THREE.ConeGeometry(r * (0.78 + R() * 0.22), 1.65 + R() * 0.35, 9, 1, true), mat);
      card.position.set(Math.cos(ang) * 0.26, yBase + (R() - 0.5) * 0.22, Math.sin(ang) * 0.26);
      card.rotation.y = ang + R() * 0.6;
      card.rotation.x = (R() - 0.5) * 0.14;
      card.castShadow = true; card.receiveShadow = true;
      g.add(card);

      // Crossed alpha-cutout branch cluster tuft for crisp silhouette breakup
      const cardB = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.95, 1.35), mat);
      cardB.position.set(Math.cos(ang) * 0.34, yBase - 0.15, Math.sin(ang) * 0.34);
      cardB.rotation.y = ang + Math.PI * 0.35;
      cardB.rotation.x = -0.35;
      cardB.castShadow = true;
      g.add(cardB);
    }
  }
  return g;
}

/** Alpha-cutout feathered palm leaf frond card texture (alphaTest = 0.5) */
function palmFrondAlphaTex(): THREE.CanvasTexture {
  return cachedTex("palmFrondCard", 256, 256, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    // Central spine
    c.strokeStyle = "#528a36"; c.lineWidth = 8;
    c.beginPath(); c.moveTo(W / 2, H); c.lineTo(W / 2, 12); c.stroke();
    // Crisp jagged pinnate palm leaflets along stem
    for (let y = 26; y < H - 14; y += 14) {
      const span = Math.sin(((y - 16) / (H - 16)) * Math.PI) * (W * 0.45);
      for (const s of [-1, 1]) {
        c.fillStyle = y % 28 === 0 ? "#2d7833" : "#3a8c40";
        c.beginPath();
        c.moveTo(W / 2, y);
        c.lineTo(W / 2 + s * span, y - 16);
        c.lineTo(W / 2 + s * span * 0.85, y + 4);
        c.closePath();
        c.fill();
      }
    }
  }, [1, 1], true);
}

/** Tropical Coconut Palm Tree with curved bark PBR trunk & alpha-cutout feathered fronds */
export function buildPalmTree(h = 6.2, seed = 13): THREE.Group {
  const g = new THREE.Group();
  const R = rnd(seed * 41);
  const wp = woodPBRPair("#735032", seed, { rows: 6, rep: [2, 4] });
  const mTrunk = new THREE.MeshStandardMaterial({
    map: wp.map, normalMap: wp.normalMap, roughnessMap: wp.roughnessMap, roughness: 0.86,
  });
  const fTex = palmFrondAlphaTex();
  const shades = ["#2d7531", "#3a8a3d", "#499644"];
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((R() - 0.5) * 0.45, h * 0.35, (R() - 0.5) * 0.35),
    new THREE.Vector3((R() - 0.5) * 0.65, h * 0.72, (R() - 0.5) * 0.5),
    new THREE.Vector3(0.25 * (R() - 0.5), h, 0.2),
  ];
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.17, 10, false), mTrunk);
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  const crown = pts[3];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + R() * 0.22;
    const mat = onceMat(`palmCard_${i % 3}`, () => new THREE.MeshStandardMaterial({
      map: fTex, color: shades[i % 3], alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.76,
    }));
    const frondGeo = new THREE.PlaneGeometry(1.15, 2.55, 2, 6);
    const fp = frondGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < fp.count; v++) {
      const fy = fp.getY(v) + 1.275; // 0 at base -> 2.55 at tip
      const u = fy / 2.55;
      fp.setZ(v, Math.sin(u * Math.PI) * 0.48 - u * u * 0.85); // natural graceful arch + droop!
    }
    frondGeo.computeVertexNormals();
    const frond = new THREE.Mesh(frondGeo, mat);
    frond.position.copy(crown);
    frond.rotation.order = "YXZ";
    frond.rotation.y = a;
    frond.rotation.x = Math.PI * 0.36 + (i % 2) * 0.14;
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

/** Vertex-displaced uneven Sawdust ("buraada") Mound + planar UVs + InstancedMesh scattered wood shavings/flakes */
export function buildSawdustMound(rx = 1.35, h = 0.62, rz = 1.0, flakeCount = 280, seed = 313): THREE.Group {
  const g = new THREE.Group();
  const sawP = sawdustPair([4, 4], seed);
  const mSaw = new THREE.MeshStandardMaterial({
    map: sawP.map,
    normalMap: sawP.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    bumpMap: sawP.bump,
    bumpScale: 0.022,
    roughness: 0.94,
    metalness: 0.0,
  });

  // Subdivided uneven displaced dome with planar XZ UVs so slopes have zero stretching!
  const geo = new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const bump = (Math.sin(x * 7.5 + seed) * Math.cos(z * 6.8 + y * 5.2) + Math.sin((x + z) * 14) * 0.35) * 0.08;
    const vx = x * rx * (1 + bump * 0.6);
    const vy = y * h * (1 + bump * 1.1);
    const vz = z * rz * (1 + bump * 0.6);
    p.setXYZ(i, vx, vy, vz);
    uv.setXY(i, 0.5 + (vx / (rx * 2.2)), 0.5 + (vz / (rz * 2.2)));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  const heap = new THREE.Mesh(geo, mSaw);
  heap.castShadow = true; heap.receiveShadow = true;
  g.add(heap);

  // Scattered 3D sawdust flakes around mound perimeter & flanks via InstancedMesh
  const flakeGeo = new THREE.BoxGeometry(0.055, 0.008, 0.024);
  const mFlake = onceMat(`sawFlake_${seed}`, () => new THREE.MeshStandardMaterial({
    color: "#e6b965", roughness: 0.92,
  }));
  const inst = new THREE.InstancedMesh(flakeGeo, mFlake, flakeCount);
  const R = rnd(seed * 41 + 9);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = ["#f2d28b", "#dba54c", "#bf8232", "#fae6af"];
  for (let i = 0; i < flakeCount; i++) {
    const ang = R() * Math.PI * 2;
    const radF = 0.62 + R() * 0.72; // skirt + apron
    const px = Math.cos(ang) * rx * radF;
    const pz = Math.sin(ang) * rz * radF;
    const inside = radF < 0.96 ? (1 - radF * radF) * h * 0.75 : 0.015;
    dummy.position.set(px, inside + 0.01, pz);
    dummy.rotation.set((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5);
    const sc = 0.65 + R() * 1.15;
    dummy.scale.set(sc, 1, sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    col.set(palette[i % palette.length]);
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.castShadow = true; inst.receiveShadow = true;
  g.add(inst);

  return g;
}

/** Soft layered procedural billboard clouds (adapted from user snippet w/ deterministic rnd & sun/time-of-day tint) */
function createSoftCloudPuffTexture(size = 256): THREE.CanvasTexture {
  return cachedTex("softCloudPuff", size, size, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    const puffs = [
      { x: 0.50, y: 0.55, r: 0.36, a: 0.76 },
      { x: 0.32, y: 0.58, r: 0.25, a: 0.65 },
      { x: 0.68, y: 0.58, r: 0.26, a: 0.65 },
      { x: 0.45, y: 0.40, r: 0.28, a: 0.72 },
      { x: 0.60, y: 0.44, r: 0.24, a: 0.62 },
    ];
    for (const { x, y, r, a } of puffs) {
      const cx = x * W, cy = y * H, rad = r * W;
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      grad.addColorStop(0.0, `rgba(255, 255, 255, ${a})`);
      grad.addColorStop(0.55, `rgba(242, 247, 255, ${a * 0.55})`);
      grad.addColorStop(1.0, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
  }, [1, 1], true);
}

export function createCloudLayer(opts: {
  count?: number;
  spreadX?: number;
  heightMin?: number;
  heightMax?: number;
  depthZ?: number;
  tintColor?: string;
  seed?: number;
} = {}): { group: THREE.Group; update: (tSec: number, tint?: string) => void } {
  const count = opts.count ?? 12;
  const spreadX = opts.spreadX ?? 68;
  const heightMin = opts.heightMin ?? 13;
  const heightMax = opts.heightMax ?? 23;
  const depthZ = opts.depthZ ?? -34;
  const R = rnd((opts.seed ?? 17) * 97 + 13);

  const group = new THREE.Group();
  const cloudTex = createSoftCloudPuffTexture(256);
  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTex,
    color: new THREE.Color(opts.tintColor ?? "#fff6ea"),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: true,
  });

  const clouds: { sprite: THREE.Sprite; baseX: number; speed: number }[] = [];
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(cloudMat);
    const scaleX = 11 + R() * 14;
    const scaleY = scaleX * (0.42 + R() * 0.18);
    sprite.scale.set(scaleX, scaleY, 1);
    const baseX = (R() - 0.5) * spreadX;
    sprite.position.set(baseX, heightMin + R() * (heightMax - heightMin), depthZ - R() * 24);
    sprite.renderOrder = -2;
    group.add(sprite);
    clouds.push({ sprite, baseX, speed: 0.15 + R() * 0.25 });
  }

  return {
    group,
    update: (tSec: number, tint?: string) => {
      if (tint) cloudMat.color.set(tint);
      for (const c of clouds) {
        const span = spreadX;
        c.sprite.position.x = (((c.baseX + c.speed * tSec + span * 0.5) % span) + span) % span - span * 0.5;
      }
    },
  };
}

/** Enclosed Debtors' Prison Cell */
export function buildJailCell(seed = 51): { group: THREE.Group; door: THREE.Group; setDoorClose: (frac: number) => void } {
  const g = new THREE.Group();
  const st = masonryPair("brick", "#68707d", seed, [3, 2]);
  const mWall = new THREE.MeshStandardMaterial({
    map: st.map, normalMap: st.normalMap, normalScale: new THREE.Vector2(0.95, 0.95), roughnessMap: st.roughnessMap, roughness: 0.92, side: THREE.DoubleSide,
  });
  const fl = masonryPair("cobble", "#4e535e", seed + 4, [5, 5]);
  const mFloor = new THREE.MeshStandardMaterial({
    map: fl.map, normalMap: fl.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: fl.roughnessMap, roughness: 0.90,
  });
  const mIron = paintedMetal("#2e333c", { rough: 0.42, metal: 0.55 });
  const wp = woodPBRPair("#6e4b2c", 52, { rows: 6, rep: [2, 1] });
  const mWood = new THREE.MeshStandardMaterial({
    map: wp.map, normalMap: wp.normalMap, normalScale: new THREE.Vector2(0.75, 0.75), roughnessMap: wp.roughnessMap, roughness: 0.80,
  });

  const A = new Builder();
  A.box(12, 0.2, 10, mFloor, 0, -0.1, 0, 0);
  A.box(12, 0.2, 10, mWall, 0, 6.2, 0, 0);
  A.box(12, 6.4, 0.3, mWall, 0, 3.1, -3.5, 0);
  A.box(12, 6.4, 0.3, mWall, 0, 3.1, 6.4, 0);
  A.box(0.3, 6.4, 10, mWall, -5.8, 3.1, 1.4, 0);
  A.box(0.3, 6.4, 10, mWall, 5.8, 3.1, 1.4, 0);
  A.box(2.0, 0.12, 0.78, mWood, 0, 0.46, -1.65, 0.02);
  A.box(0.12, 0.44, 0.72, mWood, -0.88, 0.22, -1.65, 0.01);
  A.box(0.12, 0.44, 0.72, mWood, 0.88, 0.22, -1.65, 0.01);
  g.add(A.done(true));

  for (const bx of [-2.4, -2.0, -1.6, -1.2, 1.2, 1.6, 2.0, 2.4]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.8, 10), mIron);
    bar.position.set(bx, 1.9, 0.55); bar.castShadow = true;
    g.add(bar);
  }
  const topBeam = new THREE.Mesh(roundedBox(5.4, 0.12, 0.12, 0.02), mIron);
  topBeam.position.set(0, 3.7, 0.55); g.add(topBeam);

  const door = new THREE.Group();
  door.position.set(-0.85, 0, 0.55);
  for (const dx of [0.16, 0.52, 1.18, 1.54]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.7, 10), mIron);
    bar.position.set(dx, 1.85, 0); bar.castShadow = true;
    door.add(bar);
  }
  for (const ry of [0.45, 1.85, 3.25]) {
    const cross = new THREE.Mesh(roundedBox(1.68, 0.08, 0.09, 0.01), mIron);
    cross.position.set(0.85, ry, 0);
    door.add(cross);
  }
  g.add(door);

  const mFlame = new THREE.MeshStandardMaterial({ color: "#ffd884", emissive: "#ff9b30", emissiveIntensity: 2.8 });
  const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mFlame);
  sconce.position.set(-1.95, 2.25, -3.28);
  const cellLight = new THREE.PointLight("#ffab4c", 4.5, 9, 1.8);
  cellLight.position.set(-1.85, 2.25, -3.10);
  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.9),
    new THREE.MeshBasicMaterial({ color: "#8cb6f0", transparent: true, opacity: 0.65 }),
  );
  windowGlow.position.set(1.35, 2.55, -3.33);
  const winFrame = new Builder();
  winFrame.box(1.26, 0.10, 0.14, mIron, 1.35, 2.08, -3.28, 0.01);
  winFrame.box(1.26, 0.10, 0.14, mIron, 1.35, 3.02, -3.28, 0.01);
  for (const wx of [0.80, 1.08, 1.35, 1.62, 1.90]) {
    winFrame.cyl(0.024, 0.95, mIron, wx, 2.55, -3.26, [0, 0, 0], 8);
  }
  g.add(sconce, cellLight, windowGlow, winFrame.done(true));

  return {
    group: g, door,
    setDoorClose: (frac: number) => {
      door.rotation.y = (1 - Math.min(1, Math.max(0, frac))) * 0.92;
    },
  };
}

/** Heavy Timber & Iron Belcha Shovel (pivoted at hand grip) */
export function buildBelchaShovel(): THREE.Group {
  const g = new THREE.Group();
  const wp = woodPBRPair("#946234", 71, { rows: 4, rep: [1, 2] });
  const mWood = new THREE.MeshStandardMaterial({
    map: wp.map, normalMap: wp.normalMap, roughnessMap: wp.roughnessMap, roughness: 0.78,
  });
  const mp = metalPair("#868e96", "#664024", 72);
  const mBlade = new THREE.MeshStandardMaterial({
    map: mp.map, normalMap: mp.normalMap, roughness: 0.42, metalness: 0.65, envMapIntensity: 1.5,
  });
  const sp = sawdustPair([1, 1], 313);
  const mSaw = new THREE.MeshStandardMaterial({
    map: sp.map, normalMap: sp.normalMap, roughness: 0.92,
  });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.32, 10), mWood);
  handle.position.y = 0.08; handle.castShadow = true;
  const scoop = new THREE.Mesh(roundedBox(0.32, 0.035, 0.36, 0.012), mBlade);
  scoop.position.set(0, -0.58, 0.16); scoop.rotation.x = 0.18; scoop.castShadow = true;
  const load = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mSaw);
  load.position.set(0, -0.56, 0.16); load.scale.set(1.0, 0.72, 1.1);
  g.add(handle, scoop, load);
  return g;
}

/** Chaiwala Brass Cup + Masala Tea Splash */
export function buildChaiwalaSplash(): { group: THREE.Group; setSplash: (k: number) => void } {
  const g = new THREE.Group();
  const mBrass = new THREE.MeshStandardMaterial({ color: "#dfa83c", metalness: 0.80, roughness: 0.22, envMapIntensity: 1.8 });
  const mTea = new THREE.MeshPhysicalMaterial({ color: "#c97b36", roughness: 0.12, clearcoat: 1.0, emissive: "#5e2d0c", emissiveIntensity: 0.18 });

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.14, 14), mBrass);
  cup.castShadow = true;
  const teaFill = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 14), mTea);
  teaFill.position.y = 0.055;
  g.add(cup, teaFill);

  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.024 + (i % 3) * 0.008, 8, 8), mTea);
    d.scale.set(0.8, 1.45, 0.8);
    g.add(d);
    drops.push(d);
  }
  return {
    group: g,
    setSplash: (k: number) => {
      drops.forEach((d, i) => {
        const ang = (i / 9) * Math.PI * 2;
        const arc = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);
        d.visible = k > 0.02;
        d.position.set(Math.cos(ang) * (0.04 + 0.22 * k), 0.07 + arc * (0.18 + (i % 3) * 0.08), Math.sin(ang) * (0.04 + 0.22 * k));
      });
    },
  };
}

/** Rolling horizon hills */
export function buildHorizonHills(g: THREE.Group, seed: number, yBase = 0, radiusDist = 42, colA = "#5d734b", colB = "#75856c") {
  const mA = onceMat(`hill_${colA}_${seed}`, () => new THREE.MeshStandardMaterial({ color: colA, roughness: 0.95 }));
  const mB = onceMat(`hill_${colB}_${seed}`, () => new THREE.MeshStandardMaterial({ color: colB, roughness: 0.95 }));
  for (let i = 0; i < 8; i++) {
    const ang = -Math.PI * 0.92 + (i / 7) * Math.PI * 0.84;
    const dist = radiusDist + (i % 3) * 9;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), i % 2 ? mA : mB);
    dome.position.set(Math.cos(ang) * dist * 1.15, yBase - 0.5, Math.sin(ang) * dist - 8);
    dome.scale.set(14 + (i % 3) * 3, 2.6 + (i % 4) * 0.7, 9);
    g.add(dome);
  }
}

/** Floating frost sparkle sprite texture */
export function frostTex(): THREE.CanvasTexture {
  return cachedTex("frostGlow", 128, 128, (g, W, H) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.28, "rgba(175,242,255,0.85)");
    gr.addColorStop(0.65, "rgba(105,210,255,0.22)");
    gr.addColorStop(1, "rgba(80,190,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
}
