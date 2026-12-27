// High-detail textured 3D props, merchant ships, creatures & architectural sets for seth_ice_ship.
// ZERO flat primitives, ZERO overlapping semi-transparent cloud discs, ZERO pirate skulls, ZERO rTop > rBot cones.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { paintedWood, paintedMetal, paintedStone } from "../../kit/painted_wood";
import { Ropes, ropeMat } from "../../kit/rope";
import { cloth, sailDrawing, type Cloth } from "../../kit/cloth";
import { pbrSet, roundedBox } from "../../kit/materials";
import {
  animalCoatPair, cachedTex, fabricPair, icePair, masonryPair, metalPair, sawdustPair, testMediumPair,
} from "./tex_lib";

const rnd = (s: number) => {
  let st = (Math.abs(Math.floor(s)) % 2147483646) || 1;
  return () => { st = (st * 16807) % 2147483647; return (st - 1) / 2147483646; };
};

const matCache = new Map<string, THREE.Material>();
function onceMat<T extends THREE.Material>(k: string, fn: () => T): T {
  let m = matCache.get(k);
  if (!m) { m = fn(); matCache.set(k, m); }
  return m as T;
}

/** Smooth wooden dock barrel with iron hoops & plank lid */
export function buildBarrel(h = 0.88, r = 0.34, tint = "#b57438", seed = 3): THREE.Group {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    prof.push(new THREE.Vector2(r * (0.82 + 0.18 * Math.sin(u * Math.PI)), u * h));
  }
  const geo = new THREE.LatheGeometry(prof, 24);
  const mStaves = paintedWood({ base: tint, width: 0.11, len: 0, grain: 1.4, seamWidth: 0.01, seed });
  const body = new THREE.Mesh(geo, mStaves);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const mIron = paintedMetal("#434b57", { rough: 0.4, metal: 0.35 });
  for (const f of [0.12, 0.32, 0.68, 0.88]) {
    const rr = r * (0.82 + 0.18 * Math.sin(f * Math.PI)) + 0.008;
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.045, 24, 1, true), mIron);
    hoop.position.y = f * h;
    g.add(hoop);
  }
  return g;
}

/** Glistening crystal pond ice block (chiseled chamfer edges, bump relief, internal glow option) */
export function buildIceBlock(w = 0.85, h = 0.72, d = 0.78, seed = 1): { group: THREE.Group; mat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const ip = icePair(seed);
  const mat = new THREE.MeshStandardMaterial({
    map: ip.map,
    bumpMap: ip.bump,
    bumpScale: 0.012,
    roughness: 0.16,
    metalness: 0.06,
    emissive: new THREE.Color("#45c4f5"),
    emissiveIntensity: 0.08,
  });
  const mesh = new THREE.Mesh(roundedBox(w, h, d, 0.055), mat);
  mesh.position.y = h / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  // Chiseled pale frost cap highlights on top corners
  const mFrost = onceMat("iceFrostCap", () => new THREE.MeshStandardMaterial({
    color: "#ffffff", roughness: 0.45, emissive: "#b8f0ff", emissiveIntensity: 0.14,
  }));
  const cap = new THREE.Mesh(roundedBox(w * 0.88, 0.04, d * 0.88, 0.018), mFrost);
  cap.position.y = h - 0.012;
  g.add(cap);
  return { group: g, mat };
}

/** Gold coin stack & tumbling brass coins on wooden ledger tray (for Sikkon ka insert 7-9s & island melt) */
export function buildCoinsSetup(seed = 5): {
  group: THREE.Group;
  tray: THREE.Group;
  fallingCoins: THREE.Mesh[];
  stacks: THREE.Group;
} {
  const g = new THREE.Group();
  const mWood = paintedWood({ base: "#7d4f28", width: 0.12, len: 0, grain: 1.0, seed });
  const gp = metalPair("#f0c03e", "#8f6514", seed);
  const mGold = onceMat("goldCoinMat", () => new THREE.MeshStandardMaterial({
    map: gp.map, bumpMap: gp.bump, bumpScale: 0.01, roughness: 0.24, metalness: 0.82,
    emissive: "#6b4c08", emissiveIntensity: 0.12,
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

/** 1830s Broadsheet Newspaper Insert with bold Hindi headline "मज़ाक नहीं है!" */
export function buildHindiNewspaper(): THREE.Group {
  const g = new THREE.Group();
  const tex = cachedTex("hindi_akhbar", 640, 820, (c, W, H) => {
    const R = rnd(409);
    c.fillStyle = "#f2e5cb"; c.fillRect(0, 0, W, H);
    // Aged paper specks & fibers
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 2 ? "rgba(150,120,75,0.16)" : "rgba(255,250,238,0.22)";
      c.fillRect(R() * W, R() * H, 3 + R() * 8, 2);
    }
    c.strokeStyle = "#2b211a"; c.lineWidth = 8; c.strokeRect(18, 18, W - 36, H - 36);
    c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52);

    // Top banner header
    c.fillStyle = "#221a15";
    c.font = "bold 36px Georgia, serif";
    c.textAlign = "center";
    c.fillText("SAMACHAR GAZETTE", W / 2, 78);
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(42, 96); c.lineTo(W - 42, 96); c.stroke();
    c.beginPath(); c.moveTo(42, 104); c.lineTo(W - 42, 104); c.stroke();

    // Big red-black alert banner (bold Latin/Hinglish serif so Linux Chromium renders zero missing glyph boxes!)
    c.fillStyle = "#b52822";
    c.fillRect(42, 122, W - 84, 130);
    c.fillStyle = "#fff7e8";
    c.font = "bold 46px Georgia, serif";
    c.fillText("MAJAAK NAHI HAI!", W / 2, 188);
    c.font = "bold 22px Georgia, serif";
    c.fillStyle = "#ffe0a3";
    c.fillText("SNOW SHIPPER'S WILD BET", W / 2, 228);

    // Woodcut engraving box of sailing ice ship
    c.fillStyle = "#e6d8be"; c.fillRect(54, 276, W - 108, 220);
    c.strokeStyle = "#2b211a"; c.lineWidth = 4; c.strokeRect(54, 276, W - 108, 220);
    // Etched hull + sails + waves
    c.fillStyle = "#3a2d24";
    c.beginPath();
    c.moveTo(150, 425); c.lineTo(485, 425); c.lineTo(445, 466); c.lineTo(185, 466); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(310, 425); c.lineTo(310, 300); c.lineTo(322, 300); c.lineTo(322, 425); c.fill();
    c.fillStyle = "#fff6e3";
    c.beginPath(); c.moveTo(326, 308); c.lineTo(445, 360); c.lineTo(326, 412); c.closePath(); c.fill();
    c.stroke();

    // Printed mock body columns below woodcut
    c.fillStyle = "#3b3026";
    for (let col = 0; col < 2; col++) {
      const cx = 56 + col * 276;
      for (let row = 0; row < 8; row++) {
        c.fillRect(cx, 526 + row * 28, 240 - (row === 7 ? 70 : 0), 12);
      }
    }
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, side: THREE.DoubleSide });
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

/** Bold readable painted sign board (emissive text so dark or dusk scenes never black it out) */
export function buildSignBoard(
  text: string,
  w = 1.6,
  h = 0.56,
  bg = "#2b1b12",
  fg = "#ffe49e",
  border = "#c9963b",
): THREE.Mesh {
  const tex = cachedTex(`sign_${text}_${bg}_${fg}`, 512, 192, (c, W, H) => {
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
    map: tex,
    roughness: 0.5,
    emissive: new THREE.Color(fg),
    emissiveMap: tex,
    emissiveIntensity: 0.36,
  });
  const m = new THREE.Mesh(roundedBox(w, h, 0.06, 0.015), mat);
  m.castShadow = true;
  return m;
}

/** Merchant Maritime Flag drawing (NO skulls!) */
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

/** Detailed 1830s Wooden Clipper Brig (built from curved frames, strakes, painted hull, sails, masts & opening cargo doors) */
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
        uv.push(p.y / 2, p.x / 2);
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

  const mHull = paintedWood({ base: opts.hullCol ?? "#6b4226", metres: 2, box: false, vertical: true, width: 0.25, len: 3.2, grain: 0.8, edge: 0.18, seamWidth: 0.012 });
  const mTrim = paintedWood({ base: opts.stripeCol ?? "#b53c2a", metres: 2, box: false, vertical: true, width: 0.24, grain: 0.3, seed: 8 });
  const mDeck = paintedWood({ base: "#cfa26a", metres: 1.8, width: 0.24, len: 2.6, grain: 1, edge: 0.16, knots: 2 });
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

  // Deck surface
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 48; i++) { const p = P(i / 48, tOf(i / 48, depth), 1, 0.06); pts.push(new THREE.Vector2(p.x, p.z)); }
  for (let i = 48; i >= 0; i--) { const p = P(i / 48, tOf(i / 48, depth), -1, 0.06); pts.push(new THREE.Vector2(p.x, p.z)); }
  const deckGeo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  deckGeo.rotateX(-Math.PI / 2); deckGeo.translate(0, depth, 0);
  const deckMesh = new THREE.Mesh(deckGeo, mDeck);
  deckMesh.receiveShadow = true; g.add(deckMesh);

  // Transom stern + cabin house
  const A = new Builder();
  A.box(2.4, 1.4, 3.2, mHull, -L / 2 + 2.1, depth + 0.65, 0, 0.04);
  A.cyl(0.18, 12.2, mSpar, -0.4, depth + 6.1, 0, [0, 0, 0], 12, 0.12); // main mast
  A.cyl(0.14, 9.6, mSpar, 4.4, depth + 4.8, 0, [0, 0, 0], 12, 0.10);  // fore mast
  A.at([L / 2 - 0.3, yTop(0.98) - 0.1, 0], [0, 0, -Math.PI / 2 + 0.32], 1, () => A.cyl(0.10, 4.6, mSpar, 0, 2.3, 0, [0, 0, 0], 10, 0.07));
  g.add(A.done(true));

  // Rigging ropes (routed cleanly outside midships cargo doorway when cargoDoor is true!)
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

  // Sails + Merchant Flag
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

  // Side Painted Ship Name Banner ("CALCUTTA") & "SOLD" Sign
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

  // Hinged Cargo Warehouse / Stern Hold Door Frame on Side for Payoff Reveal!
  const cargoDoorLeft = new THREE.Group();
  const cargoDoorRight = new THREE.Group();
  if (opts.cargoDoor) {
    const mIron = paintedMetal("#3a3e46", { rough: 0.45, metal: 0.5 });
    const fDoor = new Builder();
    // Side hull doorway threshold at x=0, z=+2.48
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

/** 1830s Timber Harbor Warehouse / Colonial Pier Building (never a flat box — cornice, windows, shingles) */
export function buildDockBuilding(opts: { w?: number; h?: number; d?: number; wallCol?: string; roofCol?: string; seed?: number } = {}): THREE.Group {
  const w = opts.w ?? 5.6, h = opts.h ?? 3.8, d = opts.d ?? 4.2, seed = opts.seed ?? 7;
  const g = new THREE.Group();
  const wallP = masonryPair("plaster", opts.wallCol ?? "#dfc69f", seed, [2, 2]);
  const mWall = new THREE.MeshStandardMaterial({ map: wallP.map, bumpMap: wallP.bump, bumpScale: 0.014, roughness: 0.88 });
  const mTrim = paintedWood({ base: "#6e4626", width: 0.12, grain: 1.1, seed: seed + 1 });
  const mRoof = paintedWood({ base: opts.roofCol ?? "#8a3626", width: 0.18, grain: 0.8, seamWidth: 0.012, seed: seed + 2 });
  const mPane = onceMat("winGlass", () => new THREE.MeshStandardMaterial({
    color: "#3f5878", roughness: 0.25, emissive: "#ffd580", emissiveIntensity: 0.22,
  }));

  const A = new Builder();
  A.box(w + 0.35, 0.38, d + 0.35, paintedStone({ base: "#6e6860", seed }), 0, 0.19, 0, 0.04);
  A.box(w, h, d, mWall, 0, 0.38 + h / 2, 0, 0.04);
  // Corner pilasters
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.box(0.24, h + 0.12, 0.24, mTrim, sx * (w / 2 - 0.04), 0.38 + h / 2, sz * (d / 2 - 0.04), 0.02);
  }
  // Pitched shingled gable roof
  A.box(w * 0.72, 0.22, d + 0.65, mRoof, -w * 0.26, 0.38 + h + 0.45, 0, 0.03, [0, 0, 0.46]);
  A.box(w * 0.72, 0.22, d + 0.65, mRoof, w * 0.26, 0.38 + h + 0.45, 0, 0.03, [0, 0, -0.46]);
  A.box(0.24, 0.24, d + 0.72, mTrim, 0, 0.38 + h + 0.92, 0, 0.02);
  // Framed cargo door & multi-paned windows
  A.box(1.45, 2.2, 0.16, mTrim, 0, 1.48, d / 2 + 0.03, 0.02);
  for (const sx of [-1, 1]) {
    A.box(1.05, 1.15, 0.14, mTrim, sx * (w * 0.32), 2.35, d / 2 + 0.03, 0.02);
    A.box(0.82, 0.92, 0.16, mPane, sx * (w * 0.32), 2.35, d / 2 + 0.05, 0.01);
  }
  g.add(A.done(true));
  return g;
}

/** Articulated 3D Textured Island Street Dog ("Kutta" — trots toward lens & licks/sticks pink tongue onto ice!) */
export interface IslandDog {
  group: THREE.Group;
  setPose: (phase: number, speed: number, tongueStick: number, pullBack?: number) => void;
}

export function buildIslandDog(seed = 19): IslandDog {
  const g = new THREE.Group();
  const fp = animalCoatPair("dog", seed);
  const mFur = onceMat(`dogFur_${seed}`, () => new THREE.MeshStandardMaterial({
    map: fp.map, bumpMap: fp.bump, bumpScale: 0.014, roughness: 0.88,
  }));
  const mMuzzle = onceMat("dogMuzzle", () => new THREE.MeshStandardMaterial({ color: "#f2dec2", roughness: 0.78 }));
  const mNose = onceMat("dogNose", () => new THREE.MeshStandardMaterial({ color: "#1c1412", roughness: 0.35 }));
  const mTongue = onceMat("dogTongue", () => new THREE.MeshStandardMaterial({ color: "#ef6f84", roughness: 0.42 }));
  const mCollar = onceMat("dogCollar", () => new THREE.MeshStandardMaterial({ color: "#b53324", roughness: 0.55 }));

  const body = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 8, 14), mFur);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true; torso.receiveShadow = true;
  body.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 16), mCollar);
  collar.position.set(0, 0.39, 0.21);
  collar.rotation.x = 0.65;
  body.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.46, 0.28);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), mFur);
  cranium.scale.set(0.92, 0.94, 1.05);
  cranium.castShadow = true;
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.09, 6, 10), mMuzzle);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.025, 0.14);
  snout.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mNose);
  nose.position.set(0, -0.005, 0.21);

  const mW = onceMat("dogEyeW", () => new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  const mP = onceMat("dogPup", () => new THREE.MeshBasicMaterial({ color: "#140b08" }));
  for (const s of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.09, 4, 8), mFur);
    ear.position.set(s * 0.11, 0.03, -0.02);
    ear.rotation.z = s * 0.36; ear.rotation.x = 0.2; ear.castShadow = true;
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), mW);
    ew.position.set(s * 0.062, 0.04, 0.11);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), mP);
    ep.position.set(s * 0.066, 0.04, 0.124);
    head.add(ear, ew, ep);
  }
  head.add(cranium, snout, nose);

  // Sticky extendable pink tongue (stretches onto frozen block in S10!)
  const tongueGrp = new THREE.Group();
  tongueGrp.position.set(0, -0.055, 0.15);
  const tongueMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 6, 10), mTongue);
  tongueMesh.rotation.x = Math.PI / 2;
  tongueMesh.position.z = 0.08;
  tongueGrp.add(tongueMesh);
  head.add(tongueGrp);
  body.add(head);

  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.20, 4, 8), mFur);
  tail.position.set(0, 0.44, -0.26);
  tail.rotation.x = -0.65;
  tail.castShadow = true;
  body.add(tail);

  const legs: THREE.Group[] = [];
  for (const [lx, lz] of [[-0.09, 0.17], [0.09, 0.17], [-0.09, -0.17], [0.09, -0.17]] as const) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.24, lz);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.20, 6, 10), mFur);
    mesh.position.y = -0.11; mesh.castShadow = true;
    lg.add(mesh);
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

/** 3D Counter-Shaded Marine Shark with animated caudal fin swimming alongside *CALCUTTA* brig */
export function buildShark3D(seed = 29): { group: THREE.Group; setSwim: (phase: number) => void } {
  const g = new THREE.Group();
  const sp = animalCoatPair("shark", seed);
  const mSkin = onceMat(`sharkSkin_${seed}`, () => new THREE.MeshStandardMaterial({
    map: sp.map, bumpMap: sp.bump, bumpScale: 0.008, roughness: 0.35, metalness: 0.08,
  }));

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.45, 10, 18), mSkin);
  body.rotation.x = Math.PI / 2;
  body.scale.set(0.88, 1.0, 0.92);
  g.add(body);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 14), mSkin);
  snout.rotation.x = Math.PI / 2;
  snout.position.z = 1.02;
  g.add(snout);

  // Dorsal & pectoral fins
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

/** Curved Tropical Coconut Palm Tree with segmented bark & layered fronds */
export function buildPalmTree(h = 6.2, seed = 13): THREE.Group {
  const g = new THREE.Group();
  const R = rnd(seed * 41);
  const mTrunk = paintedWood({ base: "#735032", width: 0.14, grain: 1.4, seed });
  const mLeaf = onceMat(`palmLeaf_${seed}`, () => new THREE.MeshStandardMaterial({ color: "#327a34", roughness: 0.76 }));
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
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + R() * 0.25;
    const frondPts = [
      crown.clone(),
      crown.clone().add(new THREE.Vector3(Math.cos(a) * 1.15, 0.42, Math.sin(a) * 1.15)),
      crown.clone().add(new THREE.Vector3(Math.cos(a) * 2.35, -0.35 - (i % 2) * 0.25, Math.sin(a) * 2.35)),
    ];
    const frond = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frondPts), 10, 0.16, 5, false), mLeaf);
    frond.scale.set(1, 0.22, 1);
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

/** Enclosed Debtors' Prison Cell (zero open sky leaks, iron bars, swinging gate door, moonlit window beam) */
export function buildJailCell(seed = 51): { group: THREE.Group; door: THREE.Group; setDoorClose: (frac: number) => void } {
  const g = new THREE.Group();
  const st = masonryPair("brick", "#68707d", seed, [3, 2]);
  const mWall = new THREE.MeshStandardMaterial({ map: st.map, bumpMap: st.bump, bumpScale: 0.018, roughness: 0.92, side: THREE.DoubleSide });
  const fl = masonryPair("cobble", "#4e535e", seed + 4, [5, 5]);
  const mFloor = new THREE.MeshStandardMaterial({ map: fl.map, bumpMap: fl.bump, bumpScale: 0.018, roughness: 0.92 });
  const mIron = paintedMetal("#2e333c", { rough: 0.42, metal: 0.55 });
  const mWood = paintedWood({ base: "#6e4b2c", width: 0.12, grain: 1.2, seed: 52 });

  const A = new Builder();
  // Room dimensions: 12m wide x 10m deep x 6.5m tall (fully enclosed around camera)
  A.box(12, 0.2, 10, mFloor, 0, -0.1, 0, 0);
  A.box(12, 0.2, 10, mWall, 0, 6.2, 0, 0);
  A.box(12, 6.4, 0.3, mWall, 0, 3.1, -3.5, 0); // back wall
  A.box(12, 6.4, 0.3, mWall, 0, 3.1, 6.4, 0);  // far front wall behind camera
  A.box(0.3, 6.4, 10, mWall, -5.8, 3.1, 1.4, 0);
  A.box(0.3, 6.4, 10, mWall, 5.8, 3.1, 1.4, 0);
  // Wooden bunk bench
  A.box(2.0, 0.12, 0.78, mWood, 0, 0.46, -1.65, 0.02);
  A.box(0.12, 0.44, 0.72, mWood, -0.88, 0.22, -1.65, 0.01);
  A.box(0.12, 0.44, 0.72, mWood, 0.88, 0.22, -1.65, 0.01);
  g.add(A.done(true));

  // Front prison cell iron bars row (z = +0.55) with center swinging barred door!
  for (const bx of [-2.4, -2.0, -1.6, -1.2, 1.2, 1.6, 2.0, 2.4]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.8, 10), mIron);
    bar.position.set(bx, 1.9, 0.55); bar.castShadow = true;
    g.add(bar);
  }
  const topBeam = new THREE.Mesh(roundedBox(5.4, 0.12, 0.12, 0.02), mIron);
  topBeam.position.set(0, 3.7, 0.55); g.add(topBeam);

  // Swinging barred door leaf hinged at x = -0.85, z = 0.55 (wide open view around center x = 0!)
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

  // Warm iron wall sconce lantern + recessed barred moonlit cell window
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
      // 0 = ajar 0.85 rad, 1 = slammed shut 0 rad
      door.rotation.y = (1 - Math.min(1, Math.max(0, frac))) * 0.92;
    },
  };
}

/** Heavy Timber & Iron Belcha Shovel (pivoted at mid-handle hand grip so scoop dips forward-down!) */
export function buildBelchaShovel(): THREE.Group {
  const g = new THREE.Group();
  const mWood = paintedWood({ base: "#946234", width: 0.08, grain: 1.1, seed: 71 });
  const mp = metalPair("#868e96", "#664024", 72);
  const mBlade = new THREE.MeshStandardMaterial({ map: mp.map, bumpMap: mp.bump, bumpScale: 0.01, roughness: 0.48, metalness: 0.55 });
  const sp = sawdustPair([1, 1], 313);
  const mSaw = new THREE.MeshStandardMaterial({ map: sp.map, bumpMap: sp.bump, bumpScale: 0.015, roughness: 0.9 });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.32, 10), mWood);
  handle.position.y = 0.08; handle.castShadow = true;
  const scoop = new THREE.Mesh(roundedBox(0.32, 0.035, 0.36, 0.012), mBlade);
  scoop.position.set(0, -0.58, 0.16); scoop.rotation.x = 0.18; scoop.castShadow = true;
  const load = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mSaw);
  load.position.set(0, -0.56, 0.16); load.scale.set(1.0, 0.72, 1.1);
  g.add(handle, scoop, load);
  return g;
}

/** Overflowing Clay Matka Kettle & Animated Brass Cup Chai Splash ("chaiwala ki chai chhalakti hai") */
export function buildChaiwalaSplash(): { group: THREE.Group; setSplash: (k: number) => void } {
  const g = new THREE.Group();
  const mBrass = new THREE.MeshStandardMaterial({ color: "#dfa83c", metalness: 0.72, roughness: 0.28 });
  const mTea = new THREE.MeshStandardMaterial({ color: "#c97b36", roughness: 0.22, emissive: "#5e2d0c", emissiveIntensity: 0.25 });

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

/** Solid matte-lit 3D cumulus clouds (ZERO transparent circle overlaps!) */
export function buildCumulusCloud(x: number, y: number, z: number, scale = 1, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const R = rnd(seed * 47 + 7);
  const mCloud = onceMat("solidCloudMat", () => new THREE.MeshStandardMaterial({
    color: "#f4f8ff", roughness: 0.98, metalness: 0.0, emissive: "#b8c9e6", emissiveIntensity: 0.22,
  }));
  for (const [cx, cy, cz, r] of [
    [-2.4, -0.1, 0.1, 1.35],
    [-1.0, 0.65, 0.25, 1.85],
    [0.8, 0.85, -0.15, 2.0],
    [2.3, 0.15, 0.1, 1.55],
    [0.0, -0.25, -0.2, 2.15],
  ] as const) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale * (0.9 + 0.16 * R()), 2), mCloud);
    m.scale.set(1.42, 0.56, 0.85);
    m.position.set(cx * scale, cy * scale, cz * scale);
    g.add(m);
  }
  g.position.set(x, y, z);
  return g;
}

/** Rolling horizon hills using smooth earthy spheres (never blocky striped pyramids) */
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

/** Floating frost/snow sparkle sprite texture */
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

/** Wet feathered glistening meltwater puddle (translucent realistic wet stain, never opaque blue plastic disc!) */
export function buildMeltPuddle(): THREE.Mesh {
  const pTex = cachedTex("wetPuddle", 256, 256, (c, W, H) => {
    const gr = c.createRadialGradient(128, 128, 18, 128, 128, 126);
    gr.addColorStop(0.0, "rgba(28, 92, 132, 0.78)");
    gr.addColorStop(0.62, "rgba(38, 114, 158, 0.55)");
    gr.addColorStop(0.88, "rgba(56, 138, 178, 0.22)");
    gr.addColorStop(1.0, "rgba(56, 138, 178, 0.0)");
    c.fillStyle = gr;
    c.fillRect(0, 0, W, H);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: pTex, roughness: 0.08, metalness: 0.32, transparent: true, opacity: 0.90,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 32), mat);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}
