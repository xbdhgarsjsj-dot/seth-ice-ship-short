// Fast single-PMREM HDR sky + dynamic time-of-day lighting for seth_ice_ship.
// Uses kit `skyBlend` cleanly (NO duplicate RGBELoader/PMREM loops!) so WebGL mount finishes in < 15 s!
// Supports continuous sun->sunset (Hot Island), moon->dawn (Jail), rapid Sun+Moon spin (Voyage) & Calcutta twilight.
import * as THREE from "three";
import { mountLight, palette, skyBlend, type Light, type SkyBlend } from "../../kit/light";

export type MoodKey =
  | "harbor_noon"
  | "pond_dawn"
  | "island_sun"
  | "jail_night"
  | "godown_day"
  | "voyage_cycle"
  | "cutaway_hold"
  | "calcutta_sunset";

type MoodDef = {
  hdr: string;
  sun: [number, number, number];
  strength: number;
  fill: number;
  env: number;
  bg: number;
  warm: string;
  skyCol: string;
  groundCol: string;
  soft: number;
  fog: [number, number];
  fogColor: string;
  halo: number;
  skyTop: string;
  horizon: string;
  storm?: boolean;
};

export const MOODS: Record<MoodKey, MoodDef> = {
  harbor_noon: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [-0.55, 0.72, 0.42],
    strength: 3.1, fill: 0.72, env: 0.56, bg: 1.0,
    warm: "#fff4de", skyCol: "#8ab8f5", groundCol: "#b89c78", soft: 1.6,
    fog: [22, 175], fogColor: "#c8dff6", halo: 1.0,
    skyTop: "#2f6db8", horizon: "#cde2f7",
  },
  pond_dawn: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    sun: [-0.45, 0.34, -0.82],
    strength: 2.8, fill: 0.85, env: 0.65, bg: 0.96,
    warm: "#ffe0b2", skyCol: "#8caee6", groundCol: "#c2d4e8", soft: 1.8,
    fog: [24, 165], fogColor: "#d6dff0", halo: 1.25,
    skyTop: "#426ba8", horizon: "#ffe2c2",
  },
  island_sun: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [-0.32, 0.86, 0.38],
    strength: 3.4, fill: 0.70, env: 0.55, bg: 1.02,
    warm: "#fff0cc", skyCol: "#70b6f5", groundCol: "#d9b984", soft: 1.5,
    fog: [26, 185], fogColor: "#cae6f8", halo: 1.15,
    skyTop: "#1f7ad1", horizon: "#e2f0fa",
  },
  jail_night: {
    hdr: "sky/rogland_moonlit_night_2k.hdr",
    sun: [0.35, 0.48, -0.78],
    strength: 1.85, fill: 0.95, env: 0.68, bg: 0.78,
    warm: "#c4d8ff", skyCol: "#5e7fb8", groundCol: "#3d342d", soft: 2.2,
    fog: [14, 90], fogColor: "#33476b", halo: 0.45,
    skyTop: "#162646", horizon: "#364f78",
  },
  godown_day: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [0.48, 0.74, 0.46],
    strength: 3.0, fill: 0.76, env: 0.58, bg: 0.96,
    warm: "#fff1d4", skyCol: "#82b2f0", groundCol: "#b59668", soft: 1.6,
    fog: [22, 175], fogColor: "#d6e5f5", halo: 0.95,
    skyTop: "#306eb8", horizon: "#dbe7f5",
  },
  voyage_cycle: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    sun: [0.5, 0.6, -0.6],
    strength: 3.1, fill: 0.80, env: 0.62, bg: 0.98,
    warm: "#ffdfaa", skyCol: "#6b9be0", groundCol: "#527aa3", soft: 1.6,
    fog: [28, 210], fogColor: "#b8d2ec", halo: 1.15,
    skyTop: "#275c9e", horizon: "#f5d7b0",
  },
  cutaway_hold: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    sun: [0.35, 0.65, 0.66],
    strength: 2.35, fill: 1.05, env: 0.70, bg: 0.45,
    warm: "#ffd596", skyCol: "#6c8cc4", groundCol: "#705336", soft: 2.0,
    fog: [18, 95], fogColor: "#3e2c22", halo: 0.25,
    skyTop: "#2b2019", horizon: "#4f3728",
  },
  calcutta_sunset: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    sun: [-0.62, 0.28, -0.73],
    strength: 2.95, fill: 0.88, env: 0.66, bg: 0.95,
    warm: "#ffba6a", skyCol: "#7a98d4", groundCol: "#a87a56", soft: 2.0,
    fog: [24, 175], fogColor: "#f0c292", halo: 1.35,
    skyTop: "#4d5994", horizon: "#ffbe7a",
  },
};

export interface SethLights {
  light: Light;
  sky: SkyBlend | null;
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Mesh;
  halo: THREE.Sprite;
  load: (sf: (p: string) => string) => Promise<void>;
  apply: (
    mood: MoodKey,
    cam: THREE.Camera,
    opts?: {
      sunsetMix?: number;     // 0 -> 1 in S11_island_melt
      dawnMix?: number;       // 0 -> 1 in S14_jail_morning
      celestialPhase?: number; // rad/cycle in S22_sea_timelapse
    },
  ) => { sun: THREE.Vector3; sunCol: THREE.Color };
}

const haloTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.22, "rgba(255,235,175,0.62)");
    gr.addColorStop(0.55, "rgba(255,195,120,0.20)");
    gr.addColorStop(1, "rgba(255,170,90,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

export function mountSethLights(scene: THREE.Scene, gl: THREE.WebGLRenderer): SethLights {
  const P0 = MOODS.harbor_noon;
  const PP = palette("#fff8e8", "#566a88", "#e8a035");
  PP.skyTop = new THREE.Color(P0.skyTop);
  PP.horizon = new THREE.Color(P0.horizon);
  const light = mountLight(scene, gl, PP, {
    sun: P0.sun, strength: P0.strength, fill: P0.fill, map: 2048,
    warm: P0.warm, soft: P0.soft, skyCol: P0.skyCol, groundCol: P0.groundCol,
  });
  scene.fog = new THREE.Fog(new THREE.Color(P0.fogColor), P0.fog[0], P0.fog[1]);

  // Fast sky dome tinted per mood (blended smoothly over HDRI background)
  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    transparent: true,
    uniforms: {
      uTop: { value: new THREE.Color(P0.skyTop) },
      uHor: { value: new THREE.Color(P0.horizon) },
      uAlpha: { value: 0.48 },
    },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }",
    fragmentShader: `
      uniform vec3 uTop, uHor; uniform float uAlpha; varying vec3 vD;
      void main() {
        float h = clamp(normalize(vD).y, 0.0, 1.0);
        vec3 col = mix(uHor, uTop, pow(h, 0.55));
        gl_FragColor = vec4(col, uAlpha);
      }`,
  });
  const domeOverlay = new THREE.Mesh(new THREE.SphereGeometry(850, 32, 16), skyDomeMat);
  domeOverlay.renderOrder = -9;
  domeOverlay.frustumCulled = false;
  scene.add(domeOverlay);

  // Visible Sun & Moon globes (orbit rapidly across sky in S22 sea time-lapse!)
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(16, 20, 16),
    new THREE.MeshBasicMaterial({ color: "#fff2a8", fog: false, toneMapped: false }),
  );
  sunMesh.renderOrder = -8; sunMesh.frustumCulled = false;
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(12, 20, 16),
    new THREE.MeshBasicMaterial({ color: "#dce8ff", fog: false, toneMapped: false }),
  );
  moonMesh.renderOrder = -8; moonMesh.frustumCulled = false;
  moonMesh.visible = false;
  scene.add(sunMesh, moonMesh);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex(), color: "#ffd888", blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true,
  }));
  halo.renderOrder = -7; halo.frustumCulled = false;
  scene.add(halo);

  let urlOf: (p: string) => string = (p) => p;
  let sky: SkyBlend | null = null;
  const uniqueHdrs = [
    "sky/kloppenheim_06_puresky_2k.hdr",
    "sky/spruit_sunrise_2k.hdr",
    "sky/rogland_moonlit_night_2k.hdr",
  ];

  const cTop = new THREE.Color(), cHor = new THREE.Color(), cWarm = new THREE.Color(), cSky = new THREE.Color(), cFog = new THREE.Color();

  const out: SethLights = {
    light, sky: null, sunMesh, moonMesh, halo,
    load: async (sf) => {
      urlOf = sf;
      // Only compute PMREM once (envFrom: 0) — avoids triple HDR slowdown on SwANGLE!
      sky = await skyBlend(scene, gl, uniqueHdrs.map(sf), { envCap: 3, envFrom: 0 });
      out.sky = sky;
    },
    apply: (mood, cam, opts = {}) => {
      const A = MOODS[mood];
      const sun = new THREE.Vector3(...A.sun).normalize();
      let hdrB = A.hdr;
      let mixK = 0;

      cTop.set(A.skyTop);
      cHor.set(A.horizon);
      cWarm.set(A.warm);
      cSky.set(A.skyCol);
      cFog.set(A.fogColor);
      let strength = A.strength;
      let fill = A.fill;
      let bg = A.bg;
      let env = A.env;
      let haloA = A.halo;

      // Smooth dynamic transitions within locked time-lapse / jail shots!
      if (mood === "island_sun" && (opts.sunsetMix ?? 0) > 0.001) {
        const k = Math.min(1, opts.sunsetMix!);
        sun.set(-0.32 - 0.35 * k, 0.86 - 0.64 * k, -0.38 - 0.35 * k).normalize();
        cTop.lerp(new THREE.Color("#45488a"), k);
        cHor.lerp(new THREE.Color("#ff9c54"), k);
        cWarm.lerp(new THREE.Color("#ff9950"), k);
        cFog.lerp(new THREE.Color("#f2a46b"), k);
        strength = A.strength * (1 - 0.16 * k);
        hdrB = "sky/spruit_sunrise_2k.hdr";
        mixK = k * 0.85;
      } else if (mood === "jail_night" && (opts.dawnMix ?? 0) > 0.001) {
        const k = Math.min(1, opts.dawnMix!);
        sun.set(0.35 - 0.65 * k, 0.48 - 0.12 * k, -0.78).normalize();
        cTop.lerp(new THREE.Color("#4265a3"), k);
        cHor.lerp(new THREE.Color("#ffd09c"), k);
        cWarm.lerp(new THREE.Color("#ffcf87"), k);
        cFog.lerp(new THREE.Color("#b39678"), k);
        strength = 1.85 + 1.1 * k;
        bg = 0.78 + 0.20 * k;
        hdrB = "sky/spruit_sunrise_2k.hdr";
        mixK = k;
      } else if (mood === "voyage_cycle" && opts.celestialPhase !== undefined) {
        // Spinning Sun -> Moon -> Sun across horizon!
        const ph = opts.celestialPhase;
        const sy = Math.sin(ph);
        const sx = Math.cos(ph);
        const nightK = Math.max(0, Math.min(1, (-sy + 0.18) / 0.5));
        sun.set(sx * 0.8, Math.max(0.18, Math.abs(sy) * 0.85), -0.68).normalize();
        cTop.set("#286bb8").lerp(new THREE.Color("#14224a"), nightK);
        cHor.set("#f2d0a2").lerp(new THREE.Color("#2b4578"), nightK);
        cWarm.set("#ffe6b0").lerp(new THREE.Color("#a8c8ff"), nightK);
        cSky.set("#7ab0f2").lerp(new THREE.Color("#4f74b5"), nightK);
        cFog.set("#cde0f5").lerp(new THREE.Color("#263d66"), nightK);
        strength = 3.2 - 1.45 * nightK;
        bg = 1.0 - 0.45 * nightK;
        env = 0.62 - 0.12 * nightK;
        hdrB = nightK > 0.5 ? "sky/rogland_moonlit_night_2k.hdr" : "sky/kloppenheim_06_puresky_2k.hdr";
        mixK = nightK;

        sunMesh.visible = true;
        sunMesh.position.copy(cam.position).add(new THREE.Vector3(sx * 420, sy * 220 + 200, -520));
        moonMesh.visible = true;
        moonMesh.position.copy(cam.position).add(new THREE.Vector3(-sx * 420, -sy * 220 + 200, -520));
      } else {
        sunMesh.visible = A.halo > 0.6;
        sunMesh.position.copy(cam.position).addScaledVector(sun, 620);
        moonMesh.visible = mood === "jail_night" && (opts.dawnMix ?? 0) < 0.5;
        moonMesh.position.copy(cam.position).addScaledVector(sun, 580);
      }

      light.move(sun);
      light.sun.color.copy(cWarm);
      light.sun.intensity = strength;
      light.sky.color.copy(cSky);
      light.sky.groundColor.set(A.groundCol);
      light.sky.intensity = fill;
      scene.environmentIntensity = env;

      const f = scene.fog as THREE.Fog;
      f.color.copy(cFog); f.near = A.fog[0]; f.far = A.fog[1];

      if (sky) {
        sky.dome.position.copy(cam.position);
        sky.set(
          { url: urlOf(A.hdr), sunDir: sun, bg, tint: new THREE.Color("#ffffff") },
          { url: urlOf(hdrB), sunDir: sun, bg, tint: new THREE.Color("#ffffff") },
          mixK,
        );
      }
      domeOverlay.position.copy(cam.position);

      halo.visible = haloA > 0.15;
      halo.position.copy(cam.position).addScaledVector(sun, 600);
      halo.scale.setScalar(105);
      (halo.material as THREE.SpriteMaterial).opacity = Math.min(0.42, 0.25 * haloA);
      (halo.material as THREE.SpriteMaterial).color.copy(cWarm);

      skyDomeMat.uniforms.uTop.value.copy(cTop);
      skyDomeMat.uniforms.uHor.value.copy(cHor);
      skyDomeMat.uniforms.uAlpha.value = mood === "cutaway_hold" || mood === "jail_night" ? 0.72 : 0.42;

      return { sun, sunCol: light.sun.color.clone() };
    },
  };
  return out;
}
