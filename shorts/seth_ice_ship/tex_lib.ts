// High-detail procedural CanvasTextures (color + bump + roughness maps) for seth-ice-ship-short.
// Safe deterministic PRNG (strictly positive seeds!) — zero flat plastic fills anywhere.
import * as THREE from "three";

const rnd = (s: number) => {
  let st = (Math.abs(Math.floor(s)) % 2147483646) || 1;
  return () => {
    st = (st * 16807) % 2147483647;
    return (st - 1) / 2147483646;
  };
};

const texCache = new Map<string, THREE.CanvasTexture>();
const pairCache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();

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
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  texCache.set(fk, t);
  return t;
}

function cachedPair(
  key: string,
  W: number,
  H: number,
  draw: (col: CanvasRenderingContext2D, bmp: CanvasRenderingContext2D, W: number, H: number) => void,
  rep: [number, number] = [1, 1],
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const fk = `${key}_${W}_${H}_${rep[0]}_${rep[1]}`;
  const hit = pairCache.get(fk);
  if (hit) return hit;
  const c1 = document.createElement("canvas"); c1.width = W; c1.height = H;
  const c2 = document.createElement("canvas"); c2.width = W; c2.height = H;
  const g1 = c1.getContext("2d")!;
  const g2 = c2.getContext("2d")!;
  g2.fillStyle = "#808080";
  g2.fillRect(0, 0, W, H);
  draw(g1, g2, W, H);
  const map = new THREE.CanvasTexture(c1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rep[0], rep[1]);
  map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(c2);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(rep[0], rep[1]);
  bump.anisotropy = 4;
  const out = { map, bump };
  pairCache.set(fk, out);
  return out;
}

/** Authentic woven cotton / khadi / wool tweed / striped garment fabric + bump relief */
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
) {
  const rep = opts.rep ?? [2, 2];
  return cachedPair(`fab_${base}_${seed}_${opts.pattern ?? "plain"}_${opts.stripeCol ?? ""}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 73 + 19);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);

    // Subtle organic dye variation across warp
    for (let i = 0; i < 32; i++) {
      const col = bc.clone().offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.06, (R() - 0.5) * 0.08);
      const x = R() * W, y = R() * H, r = Math.max(8, 42 + R() * 92);
      const gr = gc.createRadialGradient(x, y, 4, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.30)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr;
      gc.fillRect(0, 0, W, H);
    }

    const step = 4;
    const ws = opts.weaveStrength ?? 1.0;
    for (let y = 0; y < H; y += step) {
      const slub = (R() - 0.5) * 0.055 * ws;
      gc.fillStyle = slub > 0 ? `rgba(255,248,235,${slub})` : `rgba(20,16,12,${-slub})`;
      gc.fillRect(0, y, W, 2);
      gb.fillStyle = (y / step) % 2 === 0 ? "#acacac" : "#646464";
      gb.fillRect(0, y, W, 2);
    }
    for (let x = 0; x < W; x += step) {
      const slub = (R() - 0.5) * 0.055 * ws;
      gc.fillStyle = slub > 0 ? `rgba(255,248,235,${slub})` : `rgba(20,16,12,${-slub})`;
      gc.fillRect(x, 0, 2, H);
      gb.fillStyle = (x / step) % 2 === 0 ? "rgba(215,215,215,0.45)" : "rgba(45,45,45,0.45)";
      gb.fillRect(x, 0, 2, H);
    }

    if (opts.pattern === "tweed") {
      for (let i = 0; i < 650; i++) {
        const x = R() * W, y = R() * H;
        const c = bc.clone().offsetHSL((R() - 0.5) * 0.04, 0.04, R() > 0.5 ? 0.12 : -0.11);
        gc.fillStyle = `#${c.getHexString()}`;
        gc.fillRect(x, y, 3 + R() * 5, 2 + R() * 3);
        gb.fillStyle = R() > 0.5 ? "#c8c8c8" : "#565656";
        gb.fillRect(x, y, 4, 3);
      }
    } else if (opts.pattern === "check") {
      const sc = opts.stripeCol ?? `#${bc.clone().multiplyScalar(0.55).getHexString()}`;
      gc.strokeStyle = sc;
      gc.globalAlpha = 0.42;
      gc.lineWidth = 10;
      for (let p = 64; p < W; p += 128) {
        gc.beginPath(); gc.moveTo(0, p); gc.lineTo(W, p); gc.stroke();
        gc.beginPath(); gc.moveTo(p, 0); gc.lineTo(p, H); gc.stroke();
      }
      gc.globalAlpha = 0.25;
      gc.lineWidth = 3;
      for (let p = 44; p < W; p += 128) {
        gc.beginPath(); gc.moveTo(0, p); gc.lineTo(W, p); gc.stroke();
        gc.beginPath(); gc.moveTo(p, 0); gc.lineTo(p, H); gc.stroke();
      }
      gc.globalAlpha = 1;
    } else if (opts.pattern === "brocade") {
      const gold = opts.stripeCol ?? "#e8ba58";
      gc.fillStyle = gold;
      gc.globalAlpha = 0.34;
      for (let y = 32; y < H; y += 64) {
        for (let x = 32; x < W; x += 64) {
          gc.beginPath();
          gc.moveTo(x, y - 14); gc.lineTo(x + 12, y); gc.lineTo(x, y + 14); gc.lineTo(x - 12, y);
          gc.closePath(); gc.fill();
          gb.fillStyle = "#d8d8d8";
          gb.beginPath();
          gb.moveTo(x, y - 12); gb.lineTo(x + 10, y); gb.lineTo(x, y + 12); gb.lineTo(x - 10, y);
          gb.closePath(); gb.fill();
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
        gb.fillStyle = "#cfcfcf";
        gb.fillRect(0, y0, W, 16);
      }
    }
  }, rep);
}

/** Crystal clear natural pond ice block texture with deep striated crystal seams & micro bubbles */
export function icePair(seed = 1) {
  return cachedPair(`ice3d_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 97 + 13);
    const gr = gc.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, "#effdff");
    gr.addColorStop(0.45, "#9ce3f8");
    gr.addColorStop(0.85, "#5dc3ec");
    gr.addColorStop(1, "#3ba5d8");
    gc.fillStyle = gr;
    gc.fillRect(0, 0, W, H);

    for (let i = 0; i < 12; i++) {
      const x = R() * W * 0.9, w = 12 + R() * 44;
      gc.fillStyle = i % 2 ? "rgba(255,255,255,0.44)" : "rgba(22,122,188,0.22)";
      gc.beginPath(); gc.moveTo(x, 0); gc.lineTo(x + w, 0); gc.lineTo(x + w - 110, H); gc.lineTo(x - 110, H); gc.closePath(); gc.fill();
      gb.fillStyle = i % 2 ? "#c2c2c2" : "#626262";
      gb.beginPath(); gb.moveTo(x, 0); gb.lineTo(x + w, 0); gb.lineTo(x + w - 110, H); gb.lineTo(x - 110, H); gb.closePath(); gb.fill();
    }
    // Crisp crystal fracture veins & air flecks
    gc.strokeStyle = "rgba(255,255,255,0.72)";
    gc.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const x0 = R() * W, y0 = R() * H;
      gc.beginPath(); gc.moveTo(x0, y0);
      gc.lineTo(x0 + (R() - 0.5) * 140, y0 + (R() - 0.5) * 120);
      gc.stroke();
      gb.strokeStyle = "#e0e0e0"; gb.lineWidth = 3; gb.stroke();
    }
    for (let i = 0; i < 55; i++) {
      const bx = R() * W, by = R() * H, br = 2 + R() * 5.5;
      gc.fillStyle = "rgba(255,255,255,0.58)";
      gc.beginPath(); gc.arc(bx, by, br, 0, Math.PI * 2); gc.fill();
    }
    gc.strokeStyle = "rgba(255,255,255,0.82)"; gc.lineWidth = 10; gc.strokeRect(5, 5, W - 10, H - 10);
  }, [1, 1]);
}

/** Fibrous pine sawdust & curled wood-shavings + relief bump */
export function sawdustPair(rep: [number, number] = [2, 2], seed = 313) {
  return cachedPair(`saw3d_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed);
    gc.fillStyle = "#c9903e";
    gc.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const x = R() * W, y = R() * H, rad = Math.max(8, 24 + R() * 68);
      const gr = gc.createRadialGradient(x, y, 2, x, y, rad);
      gr.addColorStop(0, i % 2 ? "rgba(248,210,122,0.45)" : "rgba(128,76,22,0.34)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
    }
    const cols = ["#f7da8d", "#e7b65d", "#d49844", "#b5782d", "#fff1c0", "#9e6220"];
    for (let i = 0; i < 1100; i++) {
      const x = R() * W, y = R() * H, ang = R() * Math.PI * 2, len = 8 + R() * 20;
      gc.save(); gc.translate(x, y); gc.rotate(ang);
      gb.save(); gb.translate(x, y); gb.rotate(ang);
      gc.fillStyle = cols[i % cols.length];
      gb.fillStyle = i % 2 ? "#cecece" : "#565656";
      if (i % 5 === 0) {
        gc.strokeStyle = cols[i % cols.length]; gc.lineWidth = 3; gc.lineCap = "round";
        gc.beginPath(); gc.arc(0, 0, len * 0.35, 0, Math.PI * 1.35); gc.stroke();
        gb.strokeStyle = "#dcdcdc"; gb.lineWidth = 3;
        gb.beginPath(); gb.arc(0, 0, len * 0.35, 0, Math.PI * 1.35); gb.stroke();
      } else {
        gc.beginPath(); gc.ellipse(0, 0, len * 0.55, 2.4 + R() * 3.6, 0, 0, Math.PI * 2); gc.fill();
        gb.beginPath(); gb.ellipse(0, 0, len * 0.55, 2.4 + R() * 3.6, 0, 0, Math.PI * 2); gb.fill();
      }
      gc.restore(); gb.restore();
    }
  }, rep);
}

/** Insulation test materials: bhusa (golden wheat straw), bhusi (rice husk), koyla (crushed coal dust) */
export function testMediumPair(kind: "bhusa" | "bhusi" | "koyla") {
  return cachedPair(`med_${kind}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(kind === "bhusa" ? 101 : kind === "bhusi" ? 202 : 303);
    if (kind === "bhusa") {
      gc.fillStyle = "#c99e3c"; gc.fillRect(0, 0, W, H);
      for (let i = 0; i < 950; i++) {
        const x = R() * W, y = R() * H, a = R() * Math.PI * 2, len = 18 + R() * 34;
        gc.strokeStyle = i % 3 === 0 ? "#edd272" : i % 2 ? "#b88a28" : "#8c6419";
        gc.lineWidth = 2.6 + R() * 2.2;
        gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); gc.stroke();
        gb.strokeStyle = i % 2 ? "#d0d0d0" : "#545454"; gb.lineWidth = 3;
        gb.beginPath(); gb.moveTo(x, y); gb.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); gb.stroke();
      }
    } else if (kind === "bhusi") {
      gc.fillStyle = "#a67d46"; gc.fillRect(0, 0, W, H);
      for (let i = 0; i < 1400; i++) {
        const x = R() * W, y = R() * H, a = R() * Math.PI * 2;
        gc.save(); gc.translate(x, y); gc.rotate(a);
        gc.fillStyle = i % 3 === 0 ? "#cfa96a" : i % 2 ? "#8c6430" : "#6b4a20";
        gc.beginPath(); gc.ellipse(0, 0, 7 + R() * 6, 3 + R() * 2, 0, 0, Math.PI * 2); gc.fill();
        gc.restore();
        gb.fillStyle = i % 2 ? "#c4c4c4" : "#505050";
        gb.beginPath(); gb.arc(x, y, 4.5, 0, Math.PI * 2); gb.fill();
      }
    } else {
      gc.fillStyle = "#26282e"; gc.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) {
        const x = R() * W, y = R() * H, r = 3 + R() * 9;
        gc.fillStyle = i % 3 === 0 ? "#3c404a" : i % 2 ? "#1c1e24" : "#4b4f5a";
        gc.beginPath(); gc.moveTo(x - r, y); gc.lineTo(x + r * 0.3, y - r); gc.lineTo(x + r, y + r * 0.4); gc.lineTo(x - r * 0.4, y + r); gc.closePath(); gc.fill();
        gb.fillStyle = i % 2 ? "#d6d6d6" : "#3a3a3a";
        gb.beginPath(); gb.arc(x, y, r * 0.85, 0, Math.PI * 2); gb.fill();
      }
    }
  }, [2, 2]);
}

/** Weathered harbor cobblestones / tropical earth / colonial plaster / brick masonry */
export function masonryPair(kind: "cobble" | "sand" | "plaster" | "brick", base = "#8c8276", seed = 7, rep: [number, number] = [4, 4]) {
  return cachedPair(`mas_${kind}_${base}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 47 + 9);
    const bc = new THREE.Color(base);
    gc.fillStyle = base;
    gc.fillRect(0, 0, W, H);

    if (kind === "cobble" || kind === "brick") {
      const rows = kind === "brick" ? 8 : 6, cols = kind === "brick" ? 4 : 6;
      const bh = H / rows, bw = W / cols;
      gc.fillStyle = "#3f3832"; gc.fillRect(0, 0, W, H);
      gb.fillStyle = "#383838"; gb.fillRect(0, 0, W, H);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const st = bc.clone().offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.12);
          const x = c * bw + off + 4, y = r * bh + 4, w = bw - 8, h = bh - 8;
          gc.fillStyle = `#${st.getHexString()}`;
          gc.beginPath(); gc.roundRect(x, y, w, h, kind === "cobble" ? 14 : 4); gc.fill();
          gc.strokeStyle = "rgba(255,250,240,0.20)"; gc.lineWidth = 2; gc.stroke();
          gb.fillStyle = "#cfcfcf";
          gb.beginPath(); gb.roundRect(x + 2, y + 2, w - 4, h - 4, kind === "cobble" ? 12 : 3); gb.fill();
        }
      }
    } else if (kind === "plaster") {
      for (let i = 0; i < 65; i++) {
        const col = bc.clone().offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.09);
        const x = R() * W, y = R() * H, r = Math.max(8, 28 + R() * 72);
        const gr = gc.createRadialGradient(x, y, 4, x, y, r);
        gr.addColorStop(0, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.42)`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
      }
      gc.strokeStyle = "rgba(55,40,24,0.22)"; gc.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        let x = R() * W, y = R() * H;
        gc.beginPath(); gc.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 26; y += 14 + R() * 20; gc.lineTo(x, y); }
        gc.stroke();
      }
    } else {
      // Sandy tropical / wet dock earth
      for (let i = 0; i < 750; i++) {
        const x = R() * W, y = R() * H, r = 1 + R() * 3.0;
        const c = bc.clone().offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.08, (R() - 0.5) * 0.14);
        gc.fillStyle = `#${c.getHexString()}`;
        gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill();
        gb.fillStyle = i % 2 ? "#bdbdbd" : "#565656";
        gb.beginPath(); gb.arc(x, y, r, 0, Math.PI * 2); gb.fill();
      }
    }
  }, rep);
}

/** Hammered iron / brass / gold coin / brushed metal relief */
export function metalPair(base = "#b88a34", wear = "#5e4318", seed = 21) {
  return cachedPair(`met_${base}_${wear}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 53 + 7);
    gc.fillStyle = base; gc.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      const x = R() * W, y = R() * H, r = Math.max(6, 10 + R() * 26);
      const gr = gc.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, i % 3 === 0 ? "rgba(255,248,215,0.34)" : "rgba(40,40,48,0.26)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.beginPath(); gc.arc(x, y, r, 0, Math.PI * 2); gc.fill();
      gb.fillStyle = i % 2 ? "rgba(205,205,205,0.35)" : "rgba(65,65,65,0.35)";
      gb.beginPath(); gb.arc(x, y, r * 0.8, 0, Math.PI * 2); gb.fill();
    }
    const wc = new THREE.Color(wear);
    for (let i = 0; i < 20; i++) {
      const x = R() * W, y = R() * H, r = Math.max(8, 14 + R() * 30);
      const gr = gc.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(wc.r * 255)},${Math.round(wc.g * 255)},${Math.round(wc.b * 255)},0.38)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
    }
  }, [1, 1]);
}

/** Realistic human skin CanvasTexture with warm cheek blush & pores */
export function skinPair(base = "#d99e77", seed = 3) {
  return cachedPair(`skin3d_${base}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 31 + 5);
    const bc = new THREE.Color(base);
    gc.fillStyle = base; gc.fillRect(0, 0, W, H);
    const cheek = gc.createRadialGradient(W * 0.5, H * 0.54, W * 0.04, W * 0.5, H * 0.54, W * 0.36);
    cheek.addColorStop(0, "rgba(220,105,82,0.18)");
    cheek.addColorStop(1, "rgba(0,0,0,0)");
    gc.fillStyle = cheek; gc.fillRect(0, 0, W, H);
    for (let i = 0; i < 42; i++) {
      const c = bc.clone().offsetHSL((R() - 0.5) * 0.015, (R() - 0.5) * 0.05, (R() - 0.5) * 0.05);
      const x = R() * W, y = R() * H, r = Math.max(6, 16 + R() * 48);
      const gr = gc.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},0.24)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
    }
    gb.fillStyle = "#828282"; gb.fillRect(0, 0, W, H);
    for (let i = 0; i < 360; i++) {
      gb.fillStyle = i % 2 ? "#8c8c8c" : "#767676";
      gb.fillRect(R() * W, R() * H, 2, 2);
    }
  }, [1, 1]);
}

/** Dog short fur or shark counter-shaded skin texture + bump */
export function animalCoatPair(kind: "dog" | "shark", seed = 15) {
  return cachedPair(`ani_${kind}_${seed}`, 512, 512, (gc, gb, W, H) => {
    const R = rnd(seed * 79 + 11);
    if (kind === "dog") {
      gc.fillStyle = "#c98b44"; gc.fillRect(0, 0, W, H);
      const cols = ["#a86a29", "#d9a259", "#e8be7a", "#784819"];
      for (let i = 0; i < 1600; i++) {
        const x = R() * W, y = R() * H, l = 8 + R() * 16;
        gc.strokeStyle = cols[i % cols.length]; gc.lineWidth = 2.2;
        gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x + l, y + (R() - 0.5) * 6); gc.stroke();
        gb.strokeStyle = i % 2 ? "#c2c2c2" : "#565656"; gb.lineWidth = 2;
        gb.beginPath(); gb.moveTo(x, y); gb.lineTo(x + l, y); gb.stroke();
      }
    } else {
      const gr = gc.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, "#2f4a62");
      gr.addColorStop(0.58, "#5c7d99");
      gr.addColorStop(0.75, "#dfe8ef");
      gr.addColorStop(1, "#f2f6fa");
      gc.fillStyle = gr; gc.fillRect(0, 0, W, H);
      gc.strokeStyle = "#1a2a38"; gc.lineWidth = 6;
      for (let k = 0; k < 5; k++) {
        const gx = W * (0.28 + k * 0.045);
        gc.beginPath(); gc.moveTo(gx, H * 0.36); gc.lineTo(gx - 8, H * 0.62); gc.stroke();
      }
    }
  }, [1, 1]);
}
