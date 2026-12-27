// High-detail procedural PBR CanvasTextures (albedo SRGB + Sobel tangent normalMap, roughnessMap, aoMap, bump in NoColorSpace).
// Strictly deterministic PRNG `rnd` so all 20 parallel render shards produce 100% identical lookdev.
import * as THREE from "three";

export const rnd = (s: number) => {
  let st = (Math.abs(Math.floor(s)) % 2147483646) || 1;
  return () => {
    st = (st * 16807) % 2147483647;
    return (st - 1) / 2147483646;
  };
};

export interface PBRTexSet {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
}

const texCache = new Map<string, THREE.CanvasTexture>();
const pbrCache = new Map<string, PBRTexSet>();

export function cachedTex(
  key: string,
  W: number,
  H: number,
  draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
  rep: [number, number] = [1, 1],
  srgb = true,
): THREE.CanvasTexture {
  const fk = `${key}_${W}_${H}_${rep[0]}_${rep[1]}_${srgb}`;
  const hit = texCache.get(fk);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  draw(g, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  texCache.set(fk, t);
  return t;
}

/** Convert height canvas (0..255 grayscale) into tangent-space normalMap CanvasTexture (NoColorSpace) */
function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.4, rep: [number, number] = [1, 1]): THREE.CanvasTexture {
  const W = heightCanvas.width, H = heightCanvas.height;
  const srcCtx = heightCanvas.getContext("2d")!;
  const src = srcCtx.getImageData(0, 0, W, H).data;
  const nCan = document.createElement("canvas");
  nCan.width = W; nCan.height = H;
  const nCtx = nCan.getContext("2d")!;
  const out = nCtx.createImageData(W, H);
  const d = out.data;

  const hAt = (x: number, y: number) => {
    const wx = ((x % W) + W) % W;
    const wy = ((y % H) + H) % H;
    return src[(wy * W + wx) * 4] / 255.0;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const hL = hAt(x - 1, y), hR = hAt(x + 1, y);
      const hU = hAt(x, y - 1), hD = hAt(x, y + 1);
      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const inv = 1.0 / Math.hypot(dx, dy, dz);
      const i = (y * W + x) * 4;
      d[i] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  nCtx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(nCan);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rep[0], rep[1]);
  tex.anisotropy = 8;
  return tex;
}

function cachedPBR(
  key: string,
  W: number,
  H: number,
  draw: (
    col: CanvasRenderingContext2D,
    hgt: CanvasRenderingContext2D,
    rgh: CanvasRenderingContext2D,
    ao: CanvasRenderingContext2D,
    W: number,
    H: number,
  ) => void,
  rep: [number, number] = [1, 1],
  normStrength = 2.2,
): PBRTexSet {
  const fk = `${key}_${W}_${H}_${rep[0]}_${rep[1]}_${normStrength}`;
  const hit = pbrCache.get(fk);
  if (hit) return hit;

  const mk = (fill: string) => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = fill;
    g.fillRect(0, 0, W, H);
    return [c, g] as const;
  };

  const [c1, gc] = mk("#808080");
  const [c2, gh] = mk("#808080");
  const [c3, gr] = mk("#d8d8d8"); // default matte ~0.85 roughness
  const [c4, ga] = mk("#ffffff");
  draw(gc, gh, gr, ga, W, H);

  const mkTex = (can: HTMLCanvasElement, srgb: boolean, channel0 = false) => {
    const t = new THREE.CanvasTexture(can);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]);
    t.anisotropy = 8;
    if (channel0) t.channel = 0;
    return t;
  };

  const out: PBRTexSet = {
    map: mkTex(c1, true),
    bump: mkTex(c2, false),
    normalMap: heightCanvasToNormal(c2, normStrength, rep),
    roughnessMap: mkTex(c3, false),
    aoMap: mkTex(c4, false, true),
  };
  pbrCache.set(fk, out);
  return out;
}

/** Crisp fine woven cotton / khadi / wool tweed / brocade garment fabric PBR (ZERO blurry grey blotches!) */
export function fabricPair(
  base: string,
  seed = 1,
  opts: {
    weaveStrength?: number;
    stripeCol?: string;
    stripePos?: number[];
    pattern?: "plain" | "check" | "tweed" | "brocade";
    rep?: [number, number];
  } = {},
): PBRTexSet {
  const rep = opts.rep ?? [2, 2];
  return cachedPBR(`fab3_${base}_${seed}_${opts.pattern ?? "plain"}_${opts.stripeCol ?? ""}`, 512, 512, (gc, gh, gr, ga, W, H) => {
    const R = rnd(seed * 73 + 19);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);
    gr.fillStyle = opts.pattern === "brocade" ? "#c2c2c2" : "#e2e2e2"; // matte weave
    gr.fillRect(0, 0, W, H);

    // Tight high-frequency warp/weft yarn weave (clean studio fabric, zero spotted stains)
    const step = 4;
    const ws = opts.weaveStrength ?? 0.85;
    for (let y = 0; y < H; y += step) {
      const slub = (R() - 0.5) * 0.032 * ws;
      gc.fillStyle = slub > 0 ? `rgba(255,250,240,${slub})` : `rgba(25,20,14,${-slub})`;
      gc.fillRect(0, y, W, 2);
      gh.fillStyle = (y / step) % 2 === 0 ? "#a6a6a6" : "#6c6c6c";
      gh.fillRect(0, y, W, 2);
      ga.fillStyle = (y / step) % 2 === 0 ? "#ffffff" : "#eeeeee";
      ga.fillRect(0, y, W, 2);
    }
    for (let x = 0; x < W; x += step) {
      const slub = (R() - 0.5) * 0.032 * ws;
      gc.fillStyle = slub > 0 ? `rgba(255,250,240,${slub})` : `rgba(25,20,14,${-slub})`;
      gc.fillRect(x, 0, 2, H);
      gh.fillStyle = (x / step) % 2 === 0 ? "rgba(210,210,210,0.45)" : "rgba(55,55,55,0.45)";
      gh.fillRect(x, 0, 2, H);
    }

    if (opts.pattern === "tweed") {
      for (let i = 0; i < 1200; i++) {
        const x = R() * W, y = R() * H;
        const c = bc.clone().offsetHSL((R() - 0.5) * 0.03, 0.03, R() > 0.5 ? 0.08 : -0.08);
        gc.fillStyle = `#${c.getHexString()}`;
        gc.fillRect(x, y, 3 + R() * 4, 2);
        gh.fillStyle = R() > 0.5 ? "#c0c0c0" : "#5c5c5c";
        gh.fillRect(x, y, 3, 2);
      }
    } else if (opts.pattern === "check") {
      const sc = opts.stripeCol ?? `#${bc.clone().multiplyScalar(0.55).getHexString()}`;
      gc.strokeStyle = sc;
      gc.globalAlpha = 0.44;
      gc.lineWidth = 8;
      for (let p = 64; p < W; p += 128) {
        gc.beginPath(); gc.moveTo(0, p); gc.lineTo(W, p); gc.stroke();
        gc.beginPath(); gc.moveTo(p, 0); gc.lineTo(p, H); gc.stroke();
      }
      gc.globalAlpha = 0.25;
      gc.lineWidth = 2.5;
      for (let p = 44; p < W; p += 128) {
        gc.beginPath(); gc.moveTo(0, p); gc.lineTo(W, p); gc.stroke();
        gc.beginPath(); gc.moveTo(p, 0); gc.lineTo(p, H); gc.stroke();
      }
      gc.globalAlpha = 1;
    } else if (opts.pattern === "brocade") {
      const gold = opts.stripeCol ?? "#e8ba58";
      gc.fillStyle = gold;
      gc.globalAlpha = 0.36;
      for (let y = 32; y < H; y += 64) {
        for (let x = 32; x < W; x += 64) {
          gc.beginPath();
          gc.moveTo(x, y - 13); gc.lineTo(x + 11, y); gc.lineTo(x, y + 13); gc.lineTo(x - 11, y);
          gc.closePath(); gc.fill();
          gh.fillStyle = "#d8d8d8";
          gh.beginPath();
          gh.moveTo(x, y - 11); gh.lineTo(x + 9, y); gh.lineTo(x, y + 11); gh.lineTo(x - 9, y);
          gh.closePath(); gh.fill();
          gr.fillStyle = "#8c8c8c";
          gr.beginPath();
          gr.moveTo(x, y - 11); gr.lineTo(x + 9, y); gr.lineTo(x, y + 11); gr.lineTo(x - 9, y);
          gr.closePath(); gr.fill();
        }
      }
      gc.globalAlpha = 1;
    }

    if (opts.stripeCol && opts.stripePos) {
      gc.fillStyle = opts.stripeCol;
      for (const frac of opts.stripePos) {
        const y0 = Math.round(frac * H);
        gc.fillRect(0, y0, W, 16);
        gc.fillRect(0, y0 + 22, W, 6);
        gh.fillStyle = "#cfcfcf";
        gh.fillRect(0, y0, W, 16);
      }
    }
  }, rep, 1.8);
}

/** Real Wood PBR set: plank albedo (SRGB) + tangent normalMap + grain/seam roughnessMap + seam aoMap (NoColorSpace) */
export function woodPBRPair(base = "#8c6138", seed = 11, opts: { rows?: number; wet?: number; rep?: [number, number] } = {}): PBRTexSet {
  const rows = opts.rows ?? 6;
  const wet = opts.wet ?? 0.0;
  const rep = opts.rep ?? [2, 2];
  return cachedPBR(`woodpbr_${base}_${seed}_${rows}_${wet}`, 512, 512, (gc, gh, gr, ga, W, H) => {
    const R = rnd(seed * 89 + 31);
    const bc = new THREE.Color(base);
    const seamCol = bc.clone().multiplyScalar(0.28);
    const bh = H / rows;

    gc.fillStyle = `#${seamCol.getHexString()}`; gc.fillRect(0, 0, W, H);
    gh.fillStyle = "#202020"; gh.fillRect(0, 0, W, H);
    gr.fillStyle = "#f0f0f0"; gr.fillRect(0, 0, W, H);
    ga.fillStyle = "#525252"; ga.fillRect(0, 0, W, H);

    for (let r = 0; r < rows; r++) {
      const y0 = r * bh + 3;
      const h = bh - 6;
      const cutX = Math.round((0.18 + R() * 0.64) * W);
      const segments: [number, number][] = [[0, cutX - 3], [cutX + 3, W]];
      for (const [x0, x1] of segments) {
        const pw = x1 - x0;
        if (pw <= 4) continue;
        const c = bc.clone().offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.06, (R() - 0.5) * 0.08);
        gc.fillStyle = `#${c.getHexString()}`;
        gc.fillRect(x0, y0, pw, h);
        gh.fillStyle = "#989898";
        gh.fillRect(x0, y0, pw, h);
        // Smooth matte wood roughness modulated subtly if damp/wet deck!
        const rv = Math.round((0.76 - wet * 0.42 + (R() - 0.5) * 0.08) * 255);
        gr.fillStyle = `rgb(${rv},${rv},${rv})`;
        gr.fillRect(x0, y0, pw, h);
        ga.fillStyle = "#fafafa";
        ga.fillRect(x0 + 2, y0 + 2, pw - 4, h - 4);

        // Long organic grain fibers + subtle bevel highlight
        gc.fillStyle = "rgba(255,240,210,0.12)";
        gc.fillRect(x0, y0, pw, 3);
        for (let g = 0; g < 16; g++) {
          const gy = y0 + 4 + R() * (h - 8);
          const tone = R() > 0.5 ? "rgba(40,22,8,0.18)" : "rgba(240,205,155,0.10)";
          gc.strokeStyle = tone;
          gc.lineWidth = 1.2 + R() * 1.4;
          gc.beginPath(); gc.moveTo(x0, gy);
          for (let x = x0; x <= x1; x += 24) {
            gc.lineTo(x, gy + Math.sin(x * 0.04 + g) * 2.5);
          }
          gc.stroke();
          gh.strokeStyle = g % 2 ? "rgba(185,185,185,0.4)" : "rgba(115,115,115,0.4)";
          gh.lineWidth = 1.5;
          gh.beginPath(); gh.moveTo(x0, gy); gh.lineTo(x1, gy); gh.stroke();
        }
      }
    }
  }, rep, 2.8);
}

/** Deterministic Frost & Micro-Crack texture + normalMap + roughnessMap (`NoColorSpace`) for physical refracting ice! */
export function frostIcePBR(seed = 1, rep: [number, number] = [1, 1]): {
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const key = `frostPBR_${seed}_${rep[0]}_${rep[1]}`;
  const hit = pbrCache.get(key);
  if (hit) return { roughnessMap: hit.roughnessMap, normalMap: hit.normalMap, bumpMap: hit.bump };
  const set = cachedPBR(key, 512, 512, (_gc, gh, gr, _ga, W, H) => {
    const R = rnd(seed * 131 + 17);
    gh.fillStyle = "#808080"; gh.fillRect(0, 0, W, H);
    gr.fillStyle = "#262626"; gr.fillRect(0, 0, W, H); // low smooth core roughness (~0.15), frosted patches slightly higher

    for (let i = 0; i < 3200; i++) {
      const x = R() * W, y = R() * H, rad = 0.6 + R() * 2.2;
      const v = Math.floor(108 + R() * 56);
      gh.fillStyle = `rgb(${v},${v},${v})`;
      gh.beginPath(); gh.arc(x, y, rad, 0, Math.PI * 2); gh.fill();
      const rv = Math.floor(24 + R() * 42);
      gr.fillStyle = `rgb(${rv},${rv},${rv})`;
      gr.beginPath(); gr.arc(x, y, rad, 0, Math.PI * 2); gr.fill();
    }
    // Fine internal fracture vein lines
    for (let i = 0; i < 22; i++) {
      const lw = 0.8 + R() * 1.4;
      let x = R() * W, y = R() * H;
      gh.strokeStyle = "rgba(230,245,255,0.48)"; gh.lineWidth = lw;
      gr.strokeStyle = "rgba(120,120,120,0.42)"; gr.lineWidth = lw * 1.2;
      gh.beginPath(); gr.beginPath();
      gh.moveTo(x, y); gr.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (R() - 0.5) * 95; y += (R() - 0.5) * 95;
        gh.lineTo(x, y); gr.lineTo(x, y);
      }
      gh.stroke(); gr.stroke();
    }
  }, rep, 2.0);
  return { roughnessMap: set.roughnessMap, normalMap: set.normalMap, bumpMap: set.bump };
}

/** Legacy compatibility alias kept cleanly alongside physical frost maps */
export function icePair(seed = 1): PBRTexSet {
  return cachedPBR(`ice3d_${seed}`, 512, 512, (gc, gh, gr, _ga, W, H) => {
    const f = frostIcePBR(seed, [1, 1]);
    gc.fillStyle = "#eaf8ff"; gc.fillRect(0, 0, W, H);
    const img = (f.bumpMap.image as HTMLCanvasElement);
    gh.drawImage(img, 0, 0);
    gr.drawImage(f.roughnessMap.image as HTMLCanvasElement, 0, 0);
  }, [1, 1], 2.0);
}

/** Crisp High-Frequency Granular Pine Sawdust ("buraada") PBR — zero blurry dot stretches! */
export function sawdustPair(rep: [number, number] = [3, 3], seed = 313): PBRTexSet {
  return cachedPBR(`saw3d_hf_${seed}`, 512, 512, (gc, gh, gr, ga, W, H) => {
    const R = rnd(seed);
    gc.fillStyle = "#d29e4c"; gc.fillRect(0, 0, W, H);
    gr.fillStyle = "#ebe8e0"; gr.fillRect(0, 0, W, H); // high matte ~0.92

    const cols = ["#f4d58c", "#e4b663", "#c88d3a", "#ab7028", "#fae7b2", "#8e591c"];
    // Fine dense granular base noise
    for (let i = 0; i < 4200; i++) {
      const x = R() * W, y = R() * H, r = 1.0 + R() * 2.4;
      gc.fillStyle = cols[i % cols.length];
      gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill();
      const hv = Math.floor(85 + R() * 135);
      gh.fillStyle = `rgb(${hv},${hv},${hv})`;
      gh.beginPath(); gh.arc(x, y, r, 0, Math.PI * 2); gh.fill();
    }
    // Fine curled wood-shaving fibers
    for (let i = 0; i < 950; i++) {
      const x = R() * W, y = R() * H, ang = R() * Math.PI * 2, len = 4 + R() * 9;
      gc.save(); gc.translate(x, y); gc.rotate(ang);
      gh.save(); gh.translate(x, y); gh.rotate(ang);
      gc.fillStyle = cols[(i + 2) % cols.length];
      gc.fillRect(-len * 0.5, -1.1, len, 2.2);
      gh.fillStyle = i % 2 ? "#dadada" : "#686868";
      gh.fillRect(-len * 0.5, -1.1, len, 2.2);
      ga.fillStyle = i % 3 ? "#ffffff" : "#dfdfdf";
      ga.fillRect(-len * 0.4, -1, len * 0.8, 2);
      gc.restore(); gh.restore();
    }
  }, rep, 3.0);
}

/** Insulation test materials: bhusa (golden wheat straw), bhusi (rice husk), koyla (crushed coal dust) */
export function testMediumPair(kind: "bhusa" | "bhusi" | "koyla"): PBRTexSet {
  return cachedPBR(`med2_${kind}`, 512, 512, (gc, gh, gr, _ga, W, H) => {
    const R = rnd(kind === "bhusa" ? 101 : kind === "bhusi" ? 202 : 303);
    gr.fillStyle = kind === "koyla" ? "#d6d6d6" : "#ececec"; gr.fillRect(0, 0, W, H);
    if (kind === "bhusa") {
      gc.fillStyle = "#c99e3c"; gc.fillRect(0, 0, W, H);
      for (let i = 0; i < 1100; i++) {
        const x = R() * W, y = R() * H, a = R() * Math.PI * 2, len = 14 + R() * 28;
        gc.strokeStyle = i % 3 === 0 ? "#edd272" : i % 2 ? "#b88a28" : "#8c6419";
        gc.lineWidth = 2.0 + R() * 1.8;
        gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); gc.stroke();
        gh.strokeStyle = i % 2 ? "#d0d0d0" : "#545454"; gh.lineWidth = 2.5;
        gh.beginPath(); gh.moveTo(x, y); gh.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); gh.stroke();
      }
    } else if (kind === "bhusi") {
      gc.fillStyle = "#a67d46"; gc.fillRect(0, 0, W, H);
      for (let i = 0; i < 1800; i++) {
        const x = R() * W, y = R() * H, a = R() * Math.PI * 2;
        gc.save(); gc.translate(x, y); gc.rotate(a);
        gc.fillStyle = i % 3 === 0 ? "#cfa96a" : i % 2 ? "#8c6430" : "#6b4a20";
        gc.beginPath(); gc.ellipse(0, 0, 5 + R() * 4, 2 + R() * 1.5, 0, 0, Math.PI * 2); gc.fill();
        gc.restore();
        gh.fillStyle = i % 2 ? "#c4c4c4" : "#505050";
        gh.beginPath(); gh.arc(x, y, 3.5, 0, Math.PI * 2); gh.fill();
      }
    } else {
      gc.fillStyle = "#26282e"; gc.fillRect(0, 0, W, H);
      for (let i = 0; i < 1100; i++) {
        const x = R() * W, y = R() * H, r = 2.5 + R() * 7;
        gc.fillStyle = i % 3 === 0 ? "#3c404a" : i % 2 ? "#1c1e24" : "#4b4f5a";
        gc.beginPath(); gc.moveTo(x - r, y); gc.lineTo(x + r * 0.3, y - r); gc.lineTo(x + r, y + r * 0.4); gc.lineTo(x - r * 0.4, y + r); gc.closePath(); gc.fill();
        gh.fillStyle = i % 2 ? "#d6d6d6" : "#3a3a3a";
        gh.beginPath(); gh.arc(x, y, r * 0.8, 0, Math.PI * 2); gh.fill();
      }
    }
  }, [2, 2], 2.5);
}

/** Crisp weathered masonry / cobblestones / stucco plaster (no blurry blotches!) with tangent normal + roughness maps */
export function masonryPair(kind: "cobble" | "sand" | "plaster" | "brick", base = "#8c8276", seed = 7, rep: [number, number] = [4, 4]): PBRTexSet {
  return cachedPBR(`mas2_${kind}_${base}_${seed}`, 512, 512, (gc, gh, gr, ga, W, H) => {
    const R = rnd(seed * 47 + 9);
    const bc = new THREE.Color(base);
    gc.fillStyle = base; gc.fillRect(0, 0, W, H);
    gr.fillStyle = "#e6e6e6"; gr.fillRect(0, 0, W, H);

    if (kind === "cobble" || kind === "brick") {
      const rows = kind === "brick" ? 8 : 6, cols = kind === "brick" ? 4 : 6;
      const bh = H / rows, bw = W / cols;
      gc.fillStyle = "#3f3832"; gc.fillRect(0, 0, W, H);
      gh.fillStyle = "#303030"; gh.fillRect(0, 0, W, H);
      ga.fillStyle = "#6e6e6e"; ga.fillRect(0, 0, W, H);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const st = bc.clone().offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.06, (R() - 0.5) * 0.09);
          const x = c * bw + off + 4, y = r * bh + 4, w = bw - 8, h = bh - 8;
          gc.fillStyle = `#${st.getHexString()}`;
          gc.beginPath(); gc.roundRect(x, y, w, h, kind === "cobble" ? 12 : 4); gc.fill();
          gc.strokeStyle = "rgba(255,250,240,0.18)"; gc.lineWidth = 2; gc.stroke();
          gh.fillStyle = "#d0d0d0";
          gh.beginPath(); gh.roundRect(x + 2, y + 2, w - 4, h - 4, kind === "cobble" ? 10 : 3); gh.fill();
          ga.fillStyle = "#ffffff";
          ga.beginPath(); ga.roundRect(x + 2, y + 2, w - 4, h - 4, kind === "cobble" ? 10 : 3); ga.fill();
        }
      }
    } else if (kind === "plaster") {
      // Crisp fine lime-stucco troweled micro-grit + subtle vertical rain streaks (NO huge blurry radial dots!)
      for (let i = 0; i < 3600; i++) {
        const x = R() * W, y = R() * H, r = 0.8 + R() * 2.0;
        const v = bc.clone().offsetHSL(0, 0, (R() - 0.5) * 0.07);
        gc.fillStyle = `#${v.getHexString()}`;
        gc.fillRect(x, y, r, r);
        const hv = Math.floor(110 + R() * 44);
        gh.fillStyle = `rgb(${hv},${hv},${hv})`;
        gh.fillRect(x, y, r, r);
      }
      // Subtle trowel curves & thin hairlines
      gc.strokeStyle = "rgba(70,52,32,0.16)"; gc.lineWidth = 1.6;
      for (let i = 0; i < 14; i++) {
        let x = R() * W, y = R() * H;
        gc.beginPath(); gc.moveTo(x, y);
        gh.strokeStyle = "#767676"; gh.lineWidth = 1.5; gh.beginPath(); gh.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 24; y += 16 + R() * 18; gc.lineTo(x, y); gh.lineTo(x, y); }
        gc.stroke(); gh.stroke();
      }
    } else {
      for (let i = 0; i < 1800; i++) {
        const x = R() * W, y = R() * H, r = 0.9 + R() * 2.4;
        const c = bc.clone().offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.06, (R() - 0.5) * 0.10);
        gc.fillStyle = `#${c.getHexString()}`;
        gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill();
        gh.fillStyle = i % 2 ? "#c2c2c2" : "#5e5e5e";
        gh.beginPath(); gh.arc(x, y, r, 0, Math.PI * 2); gh.fill();
      }
    }
  }, rep, 2.2);
}

/** Hammered iron / brass / gold coin / brushed metal relief */
export function metalPair(base = "#b88a34", wear = "#5e4318", seed = 21): PBRTexSet {
  return cachedPBR(`met2_${base}_${wear}_${seed}`, 512, 512, (gc, gh, gr, _ga, W, H) => {
    const R = rnd(seed * 53 + 7);
    gc.fillStyle = base; gc.fillRect(0, 0, W, H);
    gr.fillStyle = "#525252"; gr.fillRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) {
      const x = R() * W, y = R() * H, r = Math.max(5, 8 + R() * 22);
      const grd = gc.createRadialGradient(x, y, 2, x, y, r);
      grd.addColorStop(0, i % 3 === 0 ? "rgba(255,248,215,0.28)" : "rgba(40,40,48,0.20)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = grd; gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill();
      gh.fillStyle = i % 2 ? "rgba(195,195,195,0.35)" : "rgba(75,75,75,0.35)";
      gh.beginPath(); gh.arc(x, y, r * 0.8, 0, Math.PI * 2); gh.fill();
    }
  }, [1, 1], 2.0);
}

/** Warm clean human skin PBR (subtle cheek warmth & fine skin pores, ZERO dark blotches!) */
export function skinPair(base = "#d99e77", seed = 3): PBRTexSet {
  return cachedPBR(`skin3d2_${base}_${seed}`, 512, 512, (gc, gh, gr, _ga, W, H) => {
    const R = rnd(seed * 31 + 5);
    gc.fillStyle = base; gc.fillRect(0, 0, W, H);
    gr.fillStyle = "#9e9e9e"; gr.fillRect(0, 0, W, H); // soft ~0.62 roughness
    const cheek = gc.createRadialGradient(W * 0.5, H * 0.54, W * 0.04, W * 0.5, H * 0.54, W * 0.36);
    cheek.addColorStop(0, "rgba(220,108,86,0.16)");
    cheek.addColorStop(1, "rgba(0,0,0,0)");
    gc.fillStyle = cheek; gc.fillRect(0, 0, W, H);
    gh.fillStyle = "#808080"; gh.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      gh.fillStyle = i % 2 ? "#888888" : "#787878";
      gh.fillRect(R() * W, R() * H, 1.5, 1.5);
    }
  }, [1, 1], 1.1);
}

/** Soft layered dog fur coat OR sleek counter-shaded marine shark PBR */
export function animalCoatPair(kind: "dog" | "shark", seed = 15): PBRTexSet {
  return cachedPBR(`ani3_${kind}_${seed}`, 512, 512, (gc, gh, gr, _ga, W, H) => {
    const R = rnd(seed * 79 + 11);
    if (kind === "dog") {
      // Soft golden-tan fur base with warm subtle coat gradient (zero harsh wood-grain lines!)
      const gBase = gc.createLinearGradient(0, 0, 0, H);
      gBase.addColorStop(0, "#b9793a");
      gBase.addColorStop(0.55, "#cf9150");
      gBase.addColorStop(1, "#e8be84");
      gc.fillStyle = gBase; gc.fillRect(0, 0, W, H);
      gr.fillStyle = "#e6e6e6"; gr.fillRect(0, 0, W, H); // velvety matte ~0.90 fur

      // Layered soft translucent feathered fur tufts & micro down
      const tuftCols = [
        "rgba(155,95,42,0.16)",
        "rgba(232,190,126,0.22)",
        "rgba(182,120,62,0.18)",
        "rgba(250,225,180,0.18)",
      ];
      for (let i = 0; i < 4200; i++) {
        const x = R() * W, y = R() * H;
        const rw = 4 + R() * 8, rh = 2 + R() * 3.5;
        gc.fillStyle = tuftCols[i % tuftCols.length];
        gc.beginPath();
        gc.ellipse(x, y, rw, rh, (R() - 0.5) * 0.45, 0, Math.PI * 2);
        gc.fill();

        const hv = Math.floor(118 + R() * 26);
        gh.fillStyle = `rgb(${hv},${hv},${hv})`;
        gh.beginPath();
        gh.ellipse(x, y, rw * 0.7, rh * 0.6, 0, 0, Math.PI * 2);
        gh.fill();
      }
    } else {
      gr.fillStyle = "#595959"; gr.fillRect(0, 0, W, H); // slick wet shark skin ~0.35
      const grd = gc.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, "#2f4a62");
      grd.addColorStop(0.58, "#5c7d99");
      grd.addColorStop(0.75, "#dfe8ef");
      grd.addColorStop(1, "#f2f6fa");
      gc.fillStyle = grd; gc.fillRect(0, 0, W, H);
      gc.strokeStyle = "#1a2a38"; gc.lineWidth = 6;
      for (let k = 0; k < 5; k++) {
        const gx = W * (0.28 + k * 0.045);
        gc.beginPath(); gc.moveTo(gx, H * 0.36); gc.lineTo(gx - 8, H * 0.62); gc.stroke();
      }
    }
  }, [1, 1], kind === "dog" ? 1.0 : 2.2);
}
