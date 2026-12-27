// World assembly for seth_ice_ship: ACESFilmic HDR renderer, PCFSoftShadowMap, FogExp2 & 3-point sky/rim lighting.
import * as THREE from "three";
import { staticFile } from "remotion";
import { texturesReady, texBase } from "../../kit/materials";
import { Sea } from "../../kit/sea";
import { buildAllSethSets, type PlaceKey, type SetAnimState, type SethSets } from "./sets";
import { mountSethLights, type MoodKey, type SethLights } from "./lights_seth";

export interface SethWorld {
  sets: SethSets;
  lights: SethLights;
  sea: Sea;
  chars: THREE.Group;
  load: () => Promise<void>;
  update: (
    mood: MoodKey,
    place: PlaceKey,
    cam: THREE.PerspectiveCamera,
    anim: SetAnimState,
  ) => void;
}

export function mountSethWorld(scene: THREE.Scene, gl: THREE.WebGLRenderer): SethWorld {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.1;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;

  texBase(staticFile("tex/"));
  const root = new THREE.Group();
  scene.add(root);

  const seaGroup = new THREE.Group();
  root.add(seaGroup);
  const sea = new Sea(seaGroup);
  const sets = buildAllSethSets(root);
  const lights = mountSethLights(scene, gl);
  const chars = new THREE.Group();
  scene.add(chars);

  return {
    sets,
    lights,
    sea,
    chars,
    load: async () => {
      await Promise.all([lights.load((p) => staticFile(p)), texturesReady()]);
    },
    update: (mood, place, cam, anim) => {
      const { sun, sunCol } = lights.apply(mood, cam, {
        sunsetMix: anim.sunsetMix,
        dawnMix: anim.dawnMix,
        celestialPhase: anim.celestialPhase,
      });
      lights.light.fit(cam, 44, 14);
      lights.rimLight.target.position.copy(lights.light.sun.target.position);
      lights.rimLight.target.updateMatrixWorld();

      // Hide open ocean waves during inland scenes (frozen pond, jail cell, inland sawmill) so sea never leaks into floor!
      const hasSea = place === "harbor_sell" || place === "hot_island" || place === "voyage_hull" || place === "calcutta_ghat";
      seaGroup.visible = hasSea;
      const isSunset = mood === "calcutta_sunset" || (mood === "island_sun" && anim.sunsetMix > 0.35);
      if (hasSea) {
        sea.update(anim.t, cam, {
          sun,
          sunCol,
          near: isSunset ? "#1e5673" : "#1b78a8",
          far: isSunset ? "#2e4873" : "#2b6aa8",
          crest: isSunset ? "#73b5bd" : "#6ed4eb",
          sky: isSunset ? "#5a6ea8" : "#4082d0",
          horizon: isSunset ? "#ffc88a" : "#cce2f7",
          foam: "#f2f8fc",
          stroke: 0.45,
          sunGlint: isSunset ? 0.9 : 0.65,
          fog: (scene.fog as THREE.FogExp2).color.getStyle(),
          fogD: [25, 195],
          warm: isSunset ? 0.8 : 0.3,
        });
      }
      sets.update(place, anim, sun, sunCol, cam);
    },
  };
}
