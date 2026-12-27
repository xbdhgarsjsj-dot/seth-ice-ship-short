// Complete 7 textured 3D sets for seth_ice_ship (200 m apart along +X):
//   0: harbor_sell     (x =    0, floorY = 1.25) — Pier, ice push/slip, captain refusal, coins + SOLD, Hindi Akhbar
//   1: frozen_pond     (x =  200, floorY = 0.00) — Snowy morning pond, sawed ice chute train, golden dream glimmer
//   2: hot_island      (x =  400, floorY = 1.25) — Tropical pier, running dog + shock jump + stuck tongue + sunset melt
//   3: jail_night      (x =  600, floorY = 0.00) — Enclosed stone cell, iron bars push-in, gate slam, dawn rise
//   4: godown_sawmill  (x =  800, floorY = 0.00) — Godown doorway wipe, 3 quick test crates, Aara machine sawdust reveal
//   5: voyage_hull     (x = 1000, floorY = 1.25) — Dock belcha loading, ocean "CALCUTTA" ship + shark, cutaway hold heat repel
//   6: calcutta_ghat   (x = 1200, floorY = 1.25) — Twilight Calcutta colonnade dock, door opens, water -> mist -> 100 TON crystal!
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { paintedWood, paintedMetal } from "../../kit/painted_wood";
import { pbrSet, roundedBox } from "../../kit/materials";
import {
  buildBarrel, buildBelchaShovel, buildChaiwalaSplash, buildCoinsSetup, buildCumulusCloud,
  buildDockBuilding, buildHindiNewspaper, buildHorizonHills, buildIceBlock, buildIslandDog,
  buildJailCell, buildMeltPuddle, buildMerchantBrig, buildPalmTree, buildShark3D,
  buildSignBoard, frostTex,
} from "./props_seth";
import { masonryPair, sawdustPair, testMediumPair } from "./tex_lib";

export type PlaceKey =
  | "harbor_sell"
  | "frozen_pond"
  | "hot_island"
  | "jail_night"
  | "godown_sawmill"
  | "voyage_hull"
  | "calcutta_ghat";

export const PLACE_X: Record<PlaceKey, number> = {
  harbor_sell: 0,
  frozen_pond: 200,
  hot_island: 400,
  jail_night: 600,
  godown_sawmill: 800,
  voyage_hull: 1000,
  calcutta_ghat: 1200,
};

export const PLACE_FLOOR_Y: Record<PlaceKey, number> = {
  harbor_sell: 1.25,
  frozen_pond: 0.0,
  hot_island: 1.25,
  jail_night: 0.0,
  godown_sawmill: 1.25,
  voyage_hull: 1.25,
  calcutta_ghat: 1.25,
};

export interface SetAnimState {
  t: number;
  harborIceX: number;
  coinDropK: number;
  trainSlide: number;
  meltK: number;
  sunsetMix: number;
  dogPhase: number;
  dogSpeed: number;
  dogPos: [number, number, number];
  dogYaw: number;
  dogTongue: number;
  dogPull: number;
  jailDoorClose: number;
  dawnMix: number;
  sawSpin: number;
  wasteThrowK: number;
  sawdustBrushK: number;
  sailBob: number;
  celestialPhase: number;
  sharkZ: number;
  dripDrop: number;
  heatPulse: number;
  calDoorOpen: number;
  calWaterTrickle: number;
  calMistClear: number;
  chaiSplashK: number;
}

export interface SethSets {
  groups: Record<PlaceKey, THREE.Group>;
  ships: { update: (t: number, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => void }[];
  chaiSplashPos: THREE.Group;
  update: (place: PlaceKey, a: SetAnimState, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => void;
}

function timberPier(w: number, d: number, yTop: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const mDeck = paintedWood({ base: "#8c6138", width: 0.24, len: 2.8, grain: 1.1, seamWidth: 0.012, seed });
  const mPile = paintedWood({ base: "#573b24", width: 0.14, grain: 1.3, seed: seed + 1 });
  const slab = new THREE.Mesh(roundedBox(w, 0.26, d, 0.04), mDeck);
  slab.position.set(0, yTop - 0.13, 0);
  slab.receiveShadow = true; slab.castShadow = true;
  g.add(slab);
  for (let px = -w / 2 + 1.1; px <= w / 2 - 1.1; px += 3.2) {
    for (const pz of [-d / 2 + 0.5, d / 2 - 0.5]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, yTop + 1.6, 10), mPile);
      pile.position.set(px, (yTop - 1.6) / 2, pz);
      pile.castShadow = true;
      g.add(pile);
    }
  }
  return g;
}

export function buildAllSethSets(root: THREE.Group): SethSets {
  const groups = {} as Record<PlaceKey, THREE.Group>;
  const mk = (k: PlaceKey) => {
    const g = new THREE.Group();
    g.position.set(PLACE_X[k], 0, 0);
    root.add(g);
    groups[k] = g;
    return g;
  };
  const ships: { update: (t: number, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => void }[] = [];

  // ==================== 1. HARBOR_SELL (x=0, floorY=1.25) ====================
  const g0 = mk("harbor_sell");
  g0.add(timberPier(18, 11, 1.25, 11));
  const wh0 = buildDockBuilding({ w: 6.2, h: 4.0, d: 4.4, wallCol: "#d9c29e", roofCol: "#733224", seed: 12 });
  wh0.position.set(-5.8, 1.25, -3.2); wh0.rotation.y = 0.25;
  g0.add(wh0);
  g0.add(buildSignBoard("ICE EXPORT CO.", 2.6, 0.56, "#1f2e42", "#fff2c6", "#c99842").translateX(-5.2).translateY(4.7).translateZ(-0.9));

  const ship0 = buildMerchantBrig({ hullCol: "#664026", stripeCol: "#aa3628", soldBoard: true, sailsDeployed: false });
  ship0.group.position.set(0.8, 0, -5.6);
  ship0.group.rotation.y = 0.05;
  g0.add(ship0.group);
  ships.push(ship0);

  // Sliding hero ice block pushed by Seth at f0..f123 (w=0.95, h=1.08, d=0.88 -> waist/chest height!)
  const iceHero = buildIceBlock(0.95, 1.08, 0.88, 2);
  iceHero.group.position.set(0.0, 1.25, 0.0);
  g0.add(iceHero.group);

  // Standby crates & barrels framing foreground edges (depth layers)
  for (const [bx, bz, bh, s] of [[-3.4, 1.8, 0.88, 1], [-4.1, 2.3, 0.82, 2], [4.0, -1.6, 0.90, 3]] as const) {
    const bar = buildBarrel(bh, 0.34, "#a86a32", s);
    bar.position.set(bx, 1.25, bz);
    g0.add(bar);
  }
  const extraIce = buildIceBlock(0.75, 0.65, 0.68, 4);
  extraIce.group.position.set(-2.4, 1.25, -1.4);
  g0.add(extraIce.group);

  // Coins Tray (S04 insert) on harbor barrel crate table
  const coinCrate = new THREE.Mesh(roundedBox(1.1, 0.82, 0.9, 0.04), paintedWood({ base: "#7a4d28", width: 0.14, seed: 15 }));
  coinCrate.position.set(3.2, 1.66, 2.4); coinCrate.castShadow = true; coinCrate.receiveShadow = true;
  const coinsHarbor = buildCoinsSetup(17);
  coinsHarbor.group.position.set(3.2, 2.07, 2.4);
  g0.add(coinCrate, coinsHarbor.group);

  // Foreground Hindi Akhbar Stand (S05 insert: "मज़ाक नहीं है!") with sailors behind
  const paper = buildHindiNewspaper();
  paper.position.set(-2.8, 2.42, 2.65);
  paper.rotation.y = 0.22;
  g0.add(paper);

  buildHorizonHills(g0, 10, 0, 56, "#586e4a", "#6e8268");
  for (const [cx, cy, cz, cs] of [[-18, 16, -34, 1.4], [2, 19, -40, 1.6], [18, 15, -32, 1.3]] as const) {
    g0.add(buildCumulusCloud(cx, cy, cz, cs, cx + 30));
  }

  // ==================== 2. FROZEN_POND (x=200, floorY=0.0) ====================
  const g1 = mk("frozen_pond");
  const snowMat = new THREE.MeshStandardMaterial({ color: "#eaf4fc", roughness: 0.85, bumpMap: masonryPair("sand", "#dcebf7", 21, [8, 8]).bump, bumpScale: 0.01 });
  const pondFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), snowMat);
  pondFloor.rotation.x = -Math.PI / 2; pondFloor.receiveShadow = true;
  g1.add(pondFloor);

  // Frosted dark teal pond surface (rough enough to avoid harsh blown-out sun glare hotspot)
  const waterMat = new THREE.MeshStandardMaterial({ color: "#2d5f8a", roughness: 0.48, metalness: 0.08 });
  const pondWater = new THREE.Mesh(new THREE.PlaneGeometry(16, 26), waterMat);
  pondWater.rotation.x = -Math.PI / 2; pondWater.position.set(-0.5, 0.02, -4.5);
  g1.add(pondWater);

  const mChute = paintedWood({ base: "#704926", width: 0.14, grain: 1.1, seed: 25 });
  const chuteRails = new Builder();
  chuteRails.box(0.18, 0.42, 22, mChute, -1.25, 0.21, -4.5, 0.02);
  chuteRails.box(0.18, 0.42, 22, mChute, 0.25, 0.21, -4.5, 0.02);
  g1.add(chuteRails.done(true));

  const trainBlocks: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const blk = buildIceBlock(0.95, 0.72, 1.05, 30 + i);
    blk.group.position.set(-0.5, 0.06, -12.0 + i * 1.45);
    g1.add(blk.group);
    trainBlocks.push(blk.group);
  }

  // Dream gold coins + sun-gleaming ice showcase on foreground bank (S07 MCU -> insert!)
  const dreamIce = buildIceBlock(0.82, 0.78, 0.78, 39);
  dreamIce.group.position.set(1.65, 0.0, 1.2);
  dreamIce.mat.emissive.set("#ffe48c");
  dreamIce.mat.emissiveIntensity = 0.24;
  const dreamCoins = buildCoinsSetup(41);
  dreamCoins.group.position.set(2.35, 0.02, 1.85);
  g1.add(dreamIce.group, dreamCoins.group);

  // Winter pines framing pond
  const mPine = new THREE.MeshStandardMaterial({ color: "#2d5a3c", roughness: 0.88 });
  const mTrunk = paintedWood({ base: "#4d321c", width: 0.16, seed: 29 });
  for (let i = 0; i < 10; i++) {
    const x = -11 + i * 2.4, z = -14 - (i % 2) * 2.5;
    const tG = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 8), mTrunk); tr.position.y = 1.1; tG.add(tr);
    for (let c = 0; c < 3; c++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4 - c * 0.3, 2.1, 8), mPine);
      cone.position.y = 2.4 + c * 1.25; cone.castShadow = true;
      tG.add(cone);
    }
    tG.position.set(x, 0, z);
    g1.add(tG);
  }
  buildHorizonHills(g1, 20, 0, 52, "#90a7b8", "#b5c6d4");
  g1.add(buildCumulusCloud(-12, 17, -34, 1.3, 22));

  // ==================== 3. HOT_ISLAND (x=400, floorY=1.25) ====================
  const g2 = mk("hot_island");
  g2.add(timberPier(16, 12, 1.25, 31));
  const beachMesh = new THREE.Mesh(
    roundedBox(24, 0.8, 18, 0.2),
    new THREE.MeshStandardMaterial({ map: masonryPair("sand", "#e0be86", 32, [6, 6]).map, roughness: 0.92 }),
  );
  beachMesh.position.set(-2.5, 0.85, -8.5); beachMesh.receiveShadow = true;
  g2.add(beachMesh);

  for (const [px, pz, ph, ps] of [[-4.8, -3.2, 6.2, 1], [4.6, -2.8, 5.8, 2], [-7.5, -6.4, 6.8, 3], [6.4, -7.2, 6.4, 4]] as const) {
    const p = buildPalmTree(ph, ps);
    p.position.set(px, 1.25, pz);
    g2.add(p);
  }
  const hut2 = buildDockBuilding({ w: 4.4, h: 2.9, d: 3.4, wallCol: "#e8caa0", roofCol: "#b85c2c", seed: 33 });
  hut2.position.set(-5.8, 1.25, -4.5); hut2.rotation.y = 0.42;
  g2.add(hut2);

  // Island ship docked for 2nd voyage shot (S12a)
  const shipIsland = buildMerchantBrig({ hullCol: "#70482b", stripeCol: "#c25a2b", sailsDeployed: false });
  shipIsland.group.position.set(4.5, 0, -5.8);
  g2.add(shipIsland.group);
  ships.push(shipIsland);

  // Foreground ice display crate (low 0.30m table so dog reaches crystal face cleanly!)
  const pedIce = new THREE.Mesh(roundedBox(1.15, 0.30, 0.95, 0.03), paintedWood({ base: "#7c512a", width: 0.14, seed: 34 }));
  pedIce.position.set(0.0, 1.40, -0.35); pedIce.castShadow = true; pedIce.receiveShadow = true;
  const iceIsland = buildIceBlock(0.76, 0.68, 0.72, 35);
  iceIsland.group.position.set(0.0, 1.55, -0.35);
  const puddleIsland = buildMeltPuddle();
  puddleIsland.position.set(0.0, 1.262, -0.35);
  const coinsIsland = buildCoinsSetup(36);
  coinsIsland.group.position.set(0.95, 1.25, 0.25);
  coinsIsland.group.scale.setScalar(0.82);

  // Animated 3D Kutta!
  const dog = buildIslandDog(37);
  dog.group.position.set(-1.35, 1.25, 0.2);

  // Second spilled puddle for Do-Cut S12b
  const puddleSecond = buildMeltPuddle();
  puddleSecond.position.set(-2.6, 1.262, 0.45);
  puddleSecond.scale.setScalar(1.35);
  g2.add(pedIce, iceIsland.group, puddleIsland, coinsIsland.group, dog.group, puddleSecond);
  buildHorizonHills(g2, 30, 0, 58, "#567d46", "#6c8c5e");
  g2.add(buildCumulusCloud(6, 17, -36, 1.35, 38));

  // ==================== 4. JAIL_NIGHT (x=600, floorY=0.0) ====================
  const g3 = mk("jail_night");
  const jail = buildJailCell(51);
  g3.add(jail.group);

  // ==================== 5. GODOWN_SAWMILL (x=800, floorY=1.25 so ocean waves at y<=0.43 never poke through floor!) ====================
  const g4 = mk("godown_sawmill");
  g4.position.y = 1.25;
  const g4Ground = new THREE.Mesh(
    new THREE.BoxGeometry(76, 1.5, 76),
    new THREE.MeshStandardMaterial({ map: masonryPair("cobble", "#8f8374", 41, [10, 10]).map, roughness: 0.92 }),
  );
  g4Ground.position.y = -0.75; g4Ground.receiveShadow = true;
  g4.add(g4Ground);

  // Inland Timber Compound Fence + Stacked Pine Lumber behind sawmill so ocean NEVER leaks into godown shots!
  const mGW = paintedWood({ base: "#7a5230", width: 0.16, grain: 1.0, seed: 42 });
  const sawFence = new Builder();
  sawFence.box(22, 3.2, 0.28, mGW, 6.0, 1.6, -7.2, 0.02);
  sawFence.box(1.6, 0.65, 2.8, paintedWood({ base: "#a67542", width: 0.14, seed: 44 }), 12.2, 0.32, -3.5, 0.02);
  sawFence.box(1.4, 0.55, 2.4, paintedWood({ base: "#946436", width: 0.14, seed: 45 }), 12.2, 0.92, -3.5, 0.02);
  g4.add(sawFence.done(true));
  const sawShed = buildDockBuilding({ w: 5.5, h: 3.4, d: 3.2, wallCol: "#c7ab82", roofCol: "#703424", seed: 46 });
  sawShed.position.set(11.0, 0, -5.2); sawShed.rotation.y = -0.25;
  g4.add(sawShed);
  const gdArch = new Builder();
  gdArch.box(0.45, 3.2, 0.45, mGW, -1.65, 1.6, 1.35, 0.02);
  gdArch.box(0.45, 3.2, 0.45, mGW, 1.65, 1.6, 1.35, 0.02);
  gdArch.box(3.8, 0.45, 0.50, mGW, 0, 3.15, 1.35, 0.02);
  g4.add(gdArch.done(true));
  const gdBuilding = buildDockBuilding({ w: 8.5, h: 3.6, d: 3.4, wallCol: "#c9ad85", roofCol: "#703424", seed: 43 });
  gdBuilding.position.set(0.0, 0, -4.6);
  g4.add(gdBuilding);

  // 3 Quick-Cut Test Crates (S16a: BHUSA, S16b: BHUSI, S16c: KOYLA)
  const testSpecs: [number, "bhusa" | "bhusi" | "koyla", string, number][] = [
    [-2.4, "bhusa", "BHUSA", 0.34],
    [0.0, "bhusi", "BHUSI", 0.22],
    [2.4, "koyla", "KOYLA", 0.11],
  ];
  for (const [cx, kind, lbl, ih] of testSpecs) {
    const mp = testMediumPair(kind);
    const crate = new THREE.Mesh(roundedBox(1.15, 0.55, 0.95, 0.03), mGW);
    crate.position.set(cx, 0.275, -1.55); crate.castShadow = true; crate.receiveShadow = true;
    const fill = new THREE.Mesh(
      roundedBox(1.04, 0.14, 0.84, 0.02),
      new THREE.MeshStandardMaterial({ map: mp.map, bumpMap: mp.bump, bumpScale: 0.015, roughness: 0.92 }),
    );
    fill.position.set(cx, 0.54, -1.55);
    const iceStub = buildIceBlock(0.42, ih, 0.42, 60 + cx);
    iceStub.group.position.set(cx, 0.60, -1.55);
    const puddle = buildMeltPuddle();
    puddle.position.set(cx, 0.02, -0.85);
    puddle.scale.setScalar(0.65 - ih * 0.9);
    const sign = buildSignBoard(lbl, 0.95, 0.32, "#241914", "#ffe49e", "#b58536");
    sign.position.set(cx, 0.28, -1.04);
    g4.add(crate, fill, iceStub.group, puddle, sign);
  }

  // Right Courtyard Zone (x = +7.5..12.5): AARA MACHINE Sawmill + Sawdust Heap + Buried Ice Reveal (S17..S19)!
  const sawX = 9.0, sawZ = -1.6;
  const bench = new THREE.Mesh(roundedBox(2.4, 0.95, 1.3, 0.04), mGW);
  bench.position.set(sawX - 1.6, 0.475, sawZ); bench.castShadow = true; bench.receiveShadow = true;
  const mSawSteel = paintedMetal("#9ca4ad", { rough: 0.3, metal: 0.72 });
  const sawBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.025, 24), mSawSteel);
  sawBlade.rotation.x = Math.PI / 2;
  sawBlade.position.set(sawX - 1.4, 1.08, sawZ + 0.35);
  const logTimber = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.2, 12), paintedWood({ base: "#784c28", width: 0.14, seed: 47 }));
  logTimber.rotation.z = Math.PI / 2;
  logTimber.position.set(sawX - 1.6, 1.15, sawZ - 0.1);
  g4.add(bench, sawBlade, logTimber);

  // Golden Sawdust Mound (low enough for Seth to lean clearly over & brush aside with both hands!)
  const sawP = sawdustPair([2, 2], 313);
  const mSawDust = new THREE.MeshStandardMaterial({ map: sawP.map, bumpMap: sawP.bump, bumpScale: 0.02, roughness: 0.92 });
  const mainHeap = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mSawDust);
  mainHeap.position.set(sawX + 0.85, -0.04, sawZ + 0.45);
  mainHeap.scale.set(1.15, 0.42, 0.78);
  mainHeap.receiveShadow = true; mainHeap.castShadow = true;
  g4.add(mainHeap);

  // Last clear solid ice chunk embedded inside sawdust mound (revealed in S18!)
  const heroNugget = buildIceBlock(0.56, 0.48, 0.52, 88);
  heroNugget.group.position.set(sawX + 0.85, 0.42, sawZ + 0.55);
  heroNugget.mat.emissiveIntensity = 0.26;
  g4.add(heroNugget.group);

  // Sliding ice block tumbling from left into mound during S17
  const throwNugget = buildIceBlock(0.46, 0.40, 0.44, 89);
  throwNugget.group.position.set(sawX - 0.5, 0.85, sawZ + 0.5);
  g4.add(throwNugget.group);

  // Two sawdust clod covers that open laterally as Seth's hands brush away buraada (`haath bura hataata hai`)
  const coverL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mSawDust);
  coverL.position.set(sawX + 0.68, 0.52, sawZ + 0.62);
  coverL.scale.set(1.15, 0.72, 1.0);
  const coverR = coverL.clone();
  coverR.position.set(sawX + 1.02, 0.52, sawZ + 0.62);
  g4.add(coverL, coverR);

  buildHorizonHills(g4, 40, 0, 56, "#62734d", "#748269");
  g4.add(buildCumulusCloud(6, 17, -34, 1.4, 49));

  // ==================== 6. VOYAGE_HULL (x=1000, floorY=1.25) ====================
  const g5 = mk("voyage_hull");
  // Dockside Belcha Loading Pier (shifted x = -18 so open-sea shipV has ZERO dock pier in frame!)
  const pierDock = timberPier(10, 7.5, 1.25, 51);
  pierDock.position.x = -18.0;
  g5.add(pierDock);
  const shipDock = buildMerchantBrig({ hullCol: "#5e3b22", stripeCol: "#c4452b", nameBanner: "CALCUTTA", sailsDeployed: false });
  shipDock.group.position.set(-17.8, 0, -4.4);
  g5.add(shipDock.group);
  ships.push(shipDock);
  const dockSawMound = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mSawDust);
  dockSawMound.position.set(-19.65, 1.22, 1.15); dockSawMound.scale.set(1.05, 0.50, 0.90);
  const loadingIce = buildIceBlock(0.95, 0.85, 0.90, 91);
  loadingIce.group.position.set(-17.85, 1.35, -3.2);
  g5.add(dockSawMound, loadingIce.group);

  // Open-Sea CALCUTTA Clipper Brig (S21..S23)
  const shipV = buildMerchantBrig({
    hullCol: "#5e3b22", stripeCol: "#c4452b", nameBanner: "CALCUTTA", sailsDeployed: true,
  });
  shipV.group.position.set(0.2, 0, -4.4);
  g5.add(shipV.group);
  ships.push(shipV);

  // 3D Shark cruising boldly in foreground ocean waves beside shipV (S22)
  const shark = buildShark3D(58);
  shark.group.scale.setScalar(1.65);
  shark.group.position.set(2.2, -0.04, 2.2);
  shark.group.rotation.y = Math.PI / 2;
  g5.add(shark.group);

  // Ship Deck Drip Scene (S23: overhead cargo boombeam safely ABOVE Seth's head at y=4.05, dripping onto deck!)
  const dripBeam = new THREE.Mesh(roundedBox(2.2, 0.16, 0.22, 0.02), paintedWood({ base: "#6e4624", width: 0.12, seed: 57 }));
  dripBeam.position.set(1.15, 4.05, -3.55); dripBeam.castShadow = true;
  const deckDripPuddle = buildMeltPuddle();
  deckDripPuddle.position.set(1.15, 1.362, -3.55);
  deckDripPuddle.scale.setScalar(0.55);
  g5.add(dripBeam, deckDripPuddle);

  const mDrop = new THREE.MeshStandardMaterial({ color: "#80d6ff", roughness: 0.1, emissive: "#38a4e0", emissiveIntensity: 0.45 });
  const deckDrips: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const dr = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mDrop);
    dr.scale.set(0.75, 1.6, 0.75);
    dr.position.set(0.60 + i * 0.22, 3.85 - (i % 3) * 0.35, -3.55);
    g5.add(dr);
    deckDrips.push(dr);
  }

  // INSULATED CUTAWAY SHIP HOLD (Moved to x=+26, z=-16.5 so S20/S21/S22/S23 NEVER see it behind shipV/shipDock!)
  const gCut = new THREE.Group();
  gCut.position.set(26, 1.25, -16.5);
  const mCutWall = paintedWood({ base: "#3d281a", width: 0.22, grain: 1.2, seed: 59 });
  const mCutRoom = new Builder();
  // Enclosed 12x9x6m cutaway showcase hold: floor, ceiling, back wall; wood+sawdust strata end cleanly at localZ = +1.5 (world z = -15.0)
  mCutRoom.box(12, 0.25, 9, mCutWall, 0, -0.12, -1.2, 0);
  mCutRoom.box(12, 0.25, 9, mCutWall, 0, 5.8, -1.2, 0);
  mCutRoom.box(12, 6, 0.25, mCutWall, 0, 2.85, -4.4, 0);
  // Outer sun-baked hull plank on left (x=-3.2, z=-4.2..+1.5)
  mCutRoom.box(0.28, 4.6, 5.7, paintedWood({ base: "#8a4224", width: 0.2, seed: 61 }), -3.2, 2.3, -1.35, 0.02);
  // Thick 18-inch sawdust insulation wall cavity (x = -3.0..-1.44, z = -4.2..+1.5)
  mCutRoom.box(1.55, 4.2, 5.6, mSawDust, -2.22, 2.1, -1.35, 0.02);
  // Inner wooden hold wall (x = -1.35, z = -4.2..+1.5)
  mCutRoom.box(0.24, 4.6, 5.7, mCutWall, -1.35, 2.3, -1.35, 0.02);
  gCut.add(mCutRoom.done(true));

  // Inner solid frozen 180-ton ice masonry wall on right side of cutaway (x = +0.55)
  for (let iy = 0; iy < 3; iy++) for (let iz = -2; iz <= 1; iz++) {
    const ib = buildIceBlock(0.95, 0.95, 1.15, 100 + iy * 5 + iz);
    ib.group.position.set(0.55, iy * 0.96, iz * 1.18 - 0.6);
    gCut.add(ib.group);
  }
  const cAirMat = new THREE.MeshStandardMaterial({
    color: "#8ceeff", emissive: "#4cd8ff", emissiveIntensity: 0.72, transparent: true, opacity: 0.80, roughness: 0.15,
  });
  for (let i = 0; i < 18; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.05, 14, 12), cAirMat);
    b.position.set(-2.22 + ((i % 3) - 1) * 0.38, 0.65 + (i % 4) * 0.78, i < 6 ? 1.46 : -3.4 + (i % 5) * 1.05);
    gCut.add(b);
  }

  // Animated fiery Heat Wave Arrows darting clearly on left (-X) toward heated outer hull & bouncing back!
  const mHeat = new THREE.MeshStandardMaterial({
    color: "#ff6e26", emissive: "#ff2a00", emissiveIntensity: 2.8, roughness: 0.22,
  });
  const heatWaves: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const hw = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.25, 10), mHeat);
    shaft.rotation.z = -Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.42, 10), mHeat);
    tip.rotation.z = -Math.PI / 2; tip.position.x = 0.72;
    hw.add(shaft, tip);
    hw.position.set(-4.5, 0.72 + (i % 5) * 0.72, -1.2 + Math.floor(i / 5) * 1.95);
    gCut.add(hw);
    heatWaves.push(hw);
  }
  const heatGlowLight = new THREE.PointLight("#ff6024", 7.0, 9, 1.5);
  heatGlowLight.position.set(-3.8, 2.2, 0.5);
  const iceGlowLight = new THREE.PointLight("#60e2ff", 4.5, 9, 1.5);
  iceGlowLight.position.set(0.0, 2.0, 0.5);
  gCut.add(heatGlowLight, iceGlowLight);
  g5.add(gCut);

  // ==================== 7. CALCUTTA_GHAT (x=1200, floorY=1.25) ====================
  const g6 = mk("calcutta_ghat");
  g6.add(timberPier(18, 12, 1.25, 71));
  const calBuilding = buildDockBuilding({ w: 7.4, h: 4.4, d: 4.2, wallCol: "#ebd1a7", roofCol: "#8a3626", seed: 72 });
  calBuilding.position.set(5.4, 1.25, -4.6); calBuilding.rotation.y = -0.32;
  g6.add(calBuilding);
  g6.add(buildSignBoard("CALCUTTA GHAT", 3.0, 0.60, "#241914", "#ffe49e", "#d9a23b").translateX(4.8).translateY(4.9).translateZ(-2.2));

  for (const [px, pz, ph, ps] of [[7.8, -1.4, 6.2, 74], [-7.2, -3.5, 6.6, 75]] as const) {
    const pm = buildPalmTree(ph, ps); pm.position.set(px, 1.25, pz); g6.add(pm);
  }

  // Moored CALCUTTA brig with openable cargo hold door facing dock!
  const shipCal = buildMerchantBrig({
    hullCol: "#5e3b22", stripeCol: "#c4452b", nameBanner: "CALCUTTA", sailsDeployed: false, cargoDoor: true,
  });
  shipCal.group.position.set(-1.5, 0, -2.85);
  g6.add(shipCal.group);
  ships.push(shipCal);

  // Towering 100 TON crystal frosted ice stack gleaming INSIDE ship hold threshold (`x=-1.5, y=1.38, z=-1.55`)!
  const cal100Stack = new THREE.Group();
  cal100Stack.position.set(-1.5, 1.38, -1.55);
  for (let row = 0; row < 2; row++) for (let col = -1; col <= 1; col++) {
    const blk = buildIceBlock(0.72, 0.68, 0.72, 110 + row * 4 + col);
    blk.group.position.set(col * 0.68, row * 0.66, 0);
    blk.mat.emissive.set("#72e8ff");
    blk.mat.emissiveIntensity = 0.42;
    cal100Stack.add(blk.group);
  }
  const calIceTop = buildIceBlock(0.78, 0.68, 0.74, 120);
  calIceTop.group.position.set(0, 1.32, 0);
  calIceTop.mat.emissive.set("#99f2ff");
  calIceTop.mat.emissiveIntensity = 0.55;
  cal100Stack.add(calIceTop.group);
  const iceHoldLight = new THREE.PointLight("#70e8ff", 12, 8, 1.6);
  iceHoldLight.position.set(0, 1.35, 1.25);
  cal100Stack.add(iceHoldLight);
  g6.add(cal100Stack);

  // Water trickle puddle beneath cargo door (`sirf paani behta hai`)
  const calTrickle = buildMeltPuddle();
  calTrickle.position.set(-1.5, 1.262, 0.55);
  g6.add(calTrickle);

  // Dense cold fog puffs inside threshold parting on S27a ("dhund hatti hai")
  const fTex = frostTex();
  const calMists: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: fTex, color: "#e8f8ff", transparent: true, opacity: 0.78, depthWrite: false,
    }));
    sp.position.set(-1.5 + (i - 2.5) * 0.45, 1.9 + (i % 2) * 0.65, -0.35 + (i % 3) * 0.12);
    sp.scale.setScalar(1.85);
    g6.add(sp);
    calMists.push(sp);
  }

  // Chaiwala Brass Cup + Splash Holder (attached directly at chaiwala hand in Calcutta)
  const chaiGear = buildChaiwalaSplash();
  g6.add(chaiGear.group);

  buildHorizonHills(g6, 70, 0, 56, "#62734d", "#748269");
  g6.add(buildCumulusCloud(-10, 17, -34, 1.4, 79));

  // ==================== UPDATE PER FRAME ====================
  const update = (place: PlaceKey, a: SetAnimState, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => {
    for (const s of ships) s.update(a.t, sun, sunCol, cam);

    if (place === "harbor_sell") {
      iceHero.group.position.x = a.harborIceX;
      coinsHarbor.fallingCoins.forEach((fc, idx) => {
        const drop = Math.max(0, Math.min(1, a.coinDropK * 1.4 - idx * 0.06));
        fc.position.y = 0.06 + (1 - drop) * (0.48 + (idx % 4) * 0.14);
        fc.rotation.z = idx * 0.6 + drop * 4.5;
      });
    }

    if (place === "frozen_pond") {
      trainBlocks.forEach((b, i) => {
        b.position.z = -12.0 + ((i * 1.45 + a.trainSlide) % 13.5);
      });
    }

    if (place === "hot_island") {
      const mScale = Math.max(0.14, 1.0 - a.meltK * 0.86);
      iceIsland.group.scale.set(1.0 - a.meltK * 0.55, mScale, 1.0 - a.meltK * 0.55);
      puddleIsland.scale.setScalar(0.22 + a.meltK * 0.92);
      coinsIsland.group.position.set(0.75 + a.meltK * 0.72, 1.25, 0.25 + a.meltK * 0.35);
      dog.group.position.set(...a.dogPos);
      dog.group.rotation.y = a.dogYaw;
      dog.setPose(a.dogPhase, a.dogSpeed, a.dogTongue, a.dogPull);
    }

    if (place === "jail_night") {
      jail.setDoorClose(a.jailDoorClose);
    }

    if (place === "godown_sawmill") {
      sawBlade.rotation.z = a.sawSpin;
      const tk = a.wasteThrowK;
      throwNugget.group.position.set(
        sawX - 0.5 + tk * 1.35,
        0.92 - Math.pow(tk - 0.35, 2) * 1.2,
        sawZ + 0.5,
      );
      throwNugget.group.visible = tk < 0.96;
      const bk = a.sawdustBrushK;
      coverL.position.x = sawX + 0.68 - bk * 0.62;
      coverR.position.x = sawX + 1.02 + bk * 0.62;
    }

    if (place === "voyage_hull") {
      shipV.group.rotation.z = Math.sin(a.sailBob) * 0.032;
      shipV.group.rotation.x = Math.cos(a.sailBob * 0.8) * 0.02;
      shark.group.position.set(1.8 + Math.sin(a.sharkZ * 0.4) * 1.2, -0.04, 1.2 + ((a.sharkZ * 1.4) % 4.5));
      shark.group.rotation.y = 0.05;
      shark.setSwim(a.t * 6.5);

      deckDrips.forEach((dr, i) => {
        const dropFrac = (a.dripDrop * 1.4 + i * 0.28) % 1.0;
        dr.position.y = 3.55 - dropFrac * 2.15;
      });

      heatWaves.forEach((hw, i) => {
        const ph = (a.heatPulse + i * 0.16) % 1.0;
        // Advances from outside hull (-4.2) right to sawdust face (-2.95) and bounces back!
        const bounce = ph < 0.5 ? ph * 2 : (1.0 - ph) * 2;
        hw.position.x = -4.35 + bounce * 1.35;
        hw.rotation.y = ph < 0.5 ? 0 : Math.PI;
      });
    }

    if (place === "calcutta_ghat") {
      shipCal.setDoorOpen(a.calDoorOpen);
      calTrickle.scale.set(0.28 + a.calWaterTrickle * 0.55, 1, 0.32 + a.calWaterTrickle * 0.75);
      calMists.forEach((sp, i) => {
        const mat = sp.material as THREE.SpriteMaterial;
        const cl = a.calMistClear;
        mat.opacity = Math.max(0.0, 0.85 * (1 - cl));
        sp.position.x = -1.5 + (i - 2.5) * (0.45 + cl * 1.15);
        sp.position.y = 1.9 + (i % 2) * 0.65 + cl * 0.85;
      });
      chaiGear.setSplash(a.chaiSplashK);
    }
  };

  return {
    groups,
    ships,
    chaiSplashPos: chaiGear.group,
    update,
  };
}
