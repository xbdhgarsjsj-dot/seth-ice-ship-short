// Fast single-PMREM HDR sky + 3-point key/hemisphere/rim lighting + FogExp2 atmosphere for seth_ice_ship.
// Preserves kit `skyBlend` (envFrom: 0) + centers sky dome on cam + adds subtle rim backlight & PCFSoftShadowMap bias.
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
  rim: number;
  rimCol: string;
  env: number;
  bg: number;
  warm: string;
  skyCol: string;
  groundCol: string;
  soft: number;
  fogExp: number;
  fogColor: string;
  halo: number;
  skyTop: string;
  horizon: string;
};

export const MOODS: Record<MoodKey, MoodDef> = {
  harbor_noon: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [-0.55, 0.72, 0.42],
    strength: 3.0, fill: 0.76, rim: 1.05, rimCol: "#cfe6ff", env: 0.95, bg: 1.0,
    warm: "#fff2d9", skyCol: "#8ab8f5", groundCol: "#b89c78", soft: 2.2,
    fogExp: 0.0046, fogColor: "#c8dff6", halo: 0.9,
    skyTop: "#2f6db8", horizon: "#cde2f7",
  },
  pond_dawn: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [-0.45, 0.34, -0.82],
    strength: 2.7, fill: 0.86, rim: 1.15, rimCol: "#b5d6ff", env: 1.02, bg: 0.96,
    warm: "#ffdfb0", skyCol: "#8caee6", groundCol: "#c2d4e8", soft: 2.4,
    fogExp: 0.0058, fogColor: "#d6dff0", halo: 1.1,
    skyTop: "#426ba8", horizon: "#ffe2c2",
  },
  island_sun: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [-0.32, 0.86, 0.38],
    strength: 3.25, fill: 0.74, rim: 1.0, rimCol: "#cce8ff", env: 0.98, bg: 1.02,
    warm: "#ffefca", skyCol: "#70b6f5", groundCol: "#d9b984", soft: 2.1,
    fogExp: 0.0042, fogColor: "#cae6f8", halo: 1.0,
    skyTop: "#1f7ad1", horizon: "#e2f0fa",
  },
  jail_night: {
    hdr: "sky/rogland_moonlit_night_2k.hdr",
    sun: [0.35, 0.48, -0.78],
    strength: 1.85, fill: 0.95, rim: 1.25, rimCol: "#82b4ff", env: 0.95, bg: 0.78,
    warm: "#c4d8ff", skyCol: "#5e7fb8", groundCol: "#3d342d", soft: 2.5,
    fogExp: 0.014, fogColor: "#33476b", halo: 0.45,
    skyTop: "#162646", horizon: "#364f78",
  },
  godown_day: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [0.48, 0.74, 0.46],
    strength: 2.9, fill: 0.78, rim: 0.95, rimCol: "#cfe4ff", env: 0.95, bg: 0.96,
    warm: "#fff0d2", skyCol: "#82b2f0", groundCol: "#b59668", soft: 2.2,
    fogExp: 0.0048, fogColor: "#d6e5f5", halo: 0.85,
    skyTop: "#306eb8", horizon: "#dbe7f5",
  },
  voyage_cycle: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [0.5, 0.6, -0.6],
    strength: 2.95, fill: 0.82, rim: 1.15, rimCol: "#b8daff", env: 1.02, bg: 0.98,
    warm: "#ffdfaa", skyCol: "#6b9be0", groundCol: "#527aa3", soft: 2.2,
    fogExp: 0.0042, fogColor: "#b8d2ec", halo: 1.05,
    skyTop: "#275c9e", horizon: "#f5d7b0",
  },
  cutaway_hold: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [0.35, 0.65, 0.66],
    strength: 2.35, fill: 1.05, rim: 1.10, rimCol: "#82dcff", env: 1.0, bg: 0.45,
    warm: "#ffd596", skyCol: "#6c8cc4", groundCol: "#705336", soft: 2.4,
    fogExp: 0.012, fogColor: "#3e2c22", halo: 0.25,
    skyTop: "#2b2019", horizon: "#4f3728",
  },
  calcutta_sunset: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    sun: [-0.62, 0.28, -0.73],
    strength: 2.85, fill: 0.90, rim: 1.25, rimCol: "#b6d8ff", env: 1.10, bg: 0.90,
    warm: "#ffb868", skyCol: "#7a98d4", groundCol: "#a87a56", soft: 2.4,
    fogExp: 0.0055, fogColor: "#f0c292", halo: 1.2,
    skyTop: "#4d5994", horizon: "#ffbe7a",
  },
};

export interface SethLights {
  light: Light;
  rimLight: THREE.DirectionalLight;
  sky: SkyBlend | null;
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Mesh;
  halo: THREE.Sprite;
  load: (sf: (p: string) => string) => Promise<void>;
  apply: (
    mood: MoodKey,
    cam: THREE.Camera,
    opts?: {
      sunsetMix?: number;
      dawnMix?: number;
      celestialPhase?: number;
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
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  light.sun.shadow.bias = -0.0005;
  light.sun.shadow.normalBias = 0.018;

  // 3rd light in 3-point outdoor setup: subtle cool sky/edge separation rim backlight
  const rimLight = new THREE.DirectionalLight("#cfe6ff", P0.rim);
  rimLight.castShadow = false;
  scene.add(rimLight, rimLight.target);

  // Exponential atmospheric depth matching horizon
  const fogExp = new THREE.FogExp2(new THREE.Color(P0.fogColor), P0.fogExp);
  scene.fog = fogExp;

  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    transparent: true,
    uniforms: {
      uTop: { value: new THREE.Color(P0.skyTop) },
      uHor: { value: new THREE.Color(P0.horizon) },
      uAlpha: { value: 0.36 },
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
  const domeOverlay = new THREE.Mesh(new THREE.SphereGeometry(850, 48, 24), skyDomeMat);
  domeOverlay.renderOrder = -9;
  domeOverlay.frustumCulled = false;
  scene.add(domeOverlay);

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
    "sky/rogland_moonlit_night_2k.hdr",
  ];

  const cTop = new THREE.Color(), cHor = new THREE.Color(), cWarm = new THREE.Color(), cSky = new THREE.Color(), cFog = new THREE.Color(), cRim = new THREE.Color();

  const out: SethLights = {
    light, rimLight, sky: null, sunMesh, moonMesh, halo,
    load: async (sf) => {
      urlOf = sf;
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
      cRim.set(A.rimCol);
      let strength = A.strength;
      let fill = A.fill;
      let rim = A.rim;
      let bg = A.bg;
      let env = A.env;
      let haloA = A.halo;
      let density = A.fogExp;

      if (mood === "island_sun" && (opts.sunsetMix ?? 0) > 0.001) {
        const k = Math.min(1, opts.sunsetMix!);
        sun.set(-0.32 - 0.35 * k, 0.86 - 0.64 * k, -0.38 - 0.35 * k).normalize();
        cTop.lerp(new THREE.Color("#45488a"), k);
        cHor.lerp(new THREE.Color("#ff9c54"), k);
        cWarm.lerp(new THREE.Color("#ff9950"), k);
        cFog.lerp(new THREE.Color("#f2a46b"), k);
        cRim.lerp(new THREE.Color("#ffbe88"), k * 0.6);
        strength = A.strength * (1 - 0.16 * k);
        hdrB = "sky/kloppenheim_06_puresky_2k.hdr";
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
        hdrB = "sky/kloppenheim_06_puresky_2k.hdr";
        mixK = k;
      } else if (mood === "voyage_cycle" && opts.celestialPhase !== undefined) {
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
        strength = 3.0 - 1.35 * nightK;
        bg = 1.0 - 0.45 * nightK;
        env = 1.05 - 0.25 * nightK;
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

      // Position cool rim backlight behind scene subjects relative to sun
      rimLight.color.copy(cRim);
      rimLight.intensity = rim;
      rimLight.position.copy(cam.position).add(new THREE.Vector3(-sun.x * 24, 14, -Math.abs(sun.z) * 24 - 18));

      scene.environmentIntensity = env;

      const f = scene.fog as THREE.FogExp2;
      f.color.copy(cFog);
      f.density = density;

      const skyTint = new THREE.Color("#ffffff");
      if (mood === "calcutta_sunset") skyTint.set("#ffbe88");
      else if (mood === "pond_dawn") skyTint.set("#ffe4c8");
      else if (mood === "island_sun" && (opts.sunsetMix ?? 0) > 0.05) {
        skyTint.lerp(new THREE.Color("#ffba80"), Math.min(1, opts.sunsetMix!));
      }

      if (sky) {
        sky.dome.position.copy(cam.position);
        sky.set(
          { url: urlOf(A.hdr), sunDir: sun, bg, tint: skyTint },
          { url: urlOf(hdrB), sunDir: sun, bg, tint: skyTint },
          mixK,
        );
      }
      domeOverlay.position.copy(cam.position);

      halo.visible = haloA > 0.15;
      halo.position.copy(cam.position).addScaledVector(sun, 600);
      halo.scale.setScalar(100);
      (halo.material as THREE.SpriteMaterial).opacity = Math.min(0.40, 0.24 * haloA);
      (halo.material as THREE.SpriteMaterial).color.copy(cWarm);

      skyDomeMat.uniforms.uTop.value.copy(cTop);
      skyDomeMat.uniforms.uHor.value.copy(cHor);
      const isWarmSky = mood === "calcutta_sunset" || mood === "pond_dawn" || (mood === "island_sun" && (opts.sunsetMix ?? 0) > 0.15);
      skyDomeMat.uniforms.uAlpha.value = mood === "cutaway_hold" || mood === "jail_night" ? 0.65 : isWarmSky ? 0.56 : 0.36;

      return { sun, sunCol: light.sun.color.clone() };
    },
  };
  return out;
}
