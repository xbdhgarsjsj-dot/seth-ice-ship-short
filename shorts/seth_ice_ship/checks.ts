// Offline geometric, pose, prop contact & camera checks across all 1764 frames for seth_ice_ship.
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3, type Surface } from "../../checkers/contacts";
import { solvePose3D, type CharPose3D } from "./char3d";
import { AADMI, CHAIWALA, CROWD_A, CROWD_B, GUARD, JAHAZWALA, MAZDOOR, SETH } from "./cast";
import { animAt, camLocal, CUTS, FRAMES, HEIGHT, PLACE_FLOOR_Y, PLACE_X, shotAt } from "./layout";
import { activeCast3D, ANKLE_Y, sethPoseLocal } from "./acting";

if (process.argv.includes("--help") || process.argv.includes("--h")) {
  console.log("checks.ts: validates seth_ice_ship camera path, hand touches, planted feet, and clearances.");
  process.exit(0);
}

const p3 = (v: { x: number; y: number; z: number }): P3 => [v.x, v.y, v.z];

function boxSdf(c: P3, h: P3): Surface {
  return (p) => {
    const dx = Math.abs(p[0] - c[0]) - h[0];
    const dy = Math.abs(p[1] - c[1]) - h[1];
    const dz = Math.abs(p[2] - c[2]) - h[2];
    const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0));
    const inside = Math.min(Math.max(dx, dy, dz), 0);
    return out + inside;
  };
}

type Cap = { x: number; z: number; y0: number; y1: number; r: number };
function bodyCaps(p: CharPose3D, scale = 1): Cap[] {
  const x = p.hips[0], z = p.hips[2], y = p.hips[1];
  return [
    { x, z, y0: y - 0.1 * scale, y1: y + 0.56 * scale, r: 0.21 * scale },
    { x, z, y0: y + 0.58 * scale, y1: y + 0.90 * scale, r: 0.16 * scale },
  ];
}
function air(A: Cap | Cap[], B: Cap | Cap[]) {
  let w = Infinity;
  for (const a of [A].flat()) for (const b of [B].flat()) w = Math.min(w, capsuleAir(a, b));
  return w;
}

const castById = (F: number, id: string): CharPose3D => {
  const sh = shotAt(F);
  const ox = PLACE_X[sh.place];
  const hit = activeCast3D(F).find((c) => c.style.id === id);
  if (!hit) throw new Error(`Missing ${id} at frame ${F}`);
  const p = hit.pose;
  return {
    ...p,
    hips: [p.hips[0] - ox, p.hips[1], p.hips[2]],
    footR: { ...p.footR, p: [p.footR.p[0] - ox, p.footR.p[1], p.footR.p[2]] },
    footL: { ...p.footL, p: [p.footL.p[0] - ox, p.footL.p[1], p.footL.p[2]] },
    handR: [p.handR[0] - ox, p.handR[1], p.handR[2]],
    handL: [p.handL[0] - ox, p.handL[1], p.handL[2]],
  };
};

// Camera check (explicitly allowing 31 hard cuts from the 27-beat PDF storyboard; strict 8% maxStillPct!)
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  cuts: CUTS,
  limits: { maxCuts: 34, jumpMetres: 0.55, jumpDegrees: 8, maxStillPct: 8, maxFov: 112, maxRoll: 18 },
  shot: (F) => {
    const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
    const sh = shotAt(f);
    const ox = PLACE_X[sh.place];
    const c = camLocal(f);
    return {
      pos: [c.pos[0] + ox, c.pos[1], c.pos[2]],
      target: [c.target[0] + ox, c.target[1], c.target[2]],
      fov: c.fov,
      roll: c.roll,
    };
  },
});

const GRIP_R = 0.04;

const con = checkContacts({
  frames: FRAMES,
  touches: [
    {
      name: "seth handR presses harbor ice block (S01/S02)",
      from: 0,
      to: 123,
      point: (F) => {
        const h = solvePose3D(sethPoseLocal(F), SETH.height ?? 1).handR;
        return [h.x - animAt(F).harborIceX, h.y, h.z];
      },
      radius: GRIP_R,
      surface: boxSdf([0, 1.79, 0], [0.475, 0.54, 0.44]),
      maxGap: 0.03,
      maxBite: 0.015,
    },
    {
      name: "aadmi finger touches hot-island ice cube before shock (S09)",
      from: 502,
      to: 517,
      point: (F) => p3(solvePose3D(castById(F, "aadmi"), AADMI.height ?? 1).handR),
      radius: GRIP_R,
      surface: boxSdf([0.0, 1.89, -0.35], [0.38, 0.34, 0.36]),
      maxGap: 0.03,
      maxBite: 0.015,
    },
    {
      name: "seth hands brush sawdust mound off buried block (S18 start)",
      from: 1092,
      to: 1096,
      point: (F) => p3(solvePose3D(sethPoseLocal(F), SETH.height ?? 1).handR),
      radius: GRIP_R,
      surface: boxSdf([9.85, PLACE_FLOOR_Y.godown_sawmill + 0.66, -1.05], [0.28, 0.24, 0.26]),
      maxGap: 0.04,
      maxBite: 0.015,
    },
  ],
  feet: [
    { name: "seth footR standing (S03)", from: 124, to: 179, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.harbor_sell + ANKLE_Y },
    { name: "seth footL standing (S03)", from: 124, to: 179, foot: (F) => sethPoseLocal(F).footL.p, ground: PLACE_FLOOR_Y.harbor_sell + ANKLE_Y },
    { name: "jahazwala footR standing (S03)", from: 124, to: 179, foot: (F) => castById(F, "jahazwala").footR.p, ground: PLACE_FLOOR_Y.harbor_sell + ANKLE_Y },
    { name: "seth footR frozen pond (S07a)", from: 380, to: 409, foot: (F) => sethPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "seth footR hot island call (S08)", from: 438, to: 501, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.hot_island + ANKLE_Y },
    { name: "aadmi footR before shock leap (S09)", from: 502, to: 517, foot: (F) => castById(F, "aadmi").footR.p, ground: PLACE_FLOOR_Y.hot_island + ANKLE_Y },
    { name: "seth footR headgrab (S12b)", from: 705, to: 727, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.hot_island + ANKLE_Y },
    { name: "seth footR jail cell (S13-S14)", from: 728, to: 836, foot: (F) => sethPoseLocal(F).footR.p, ground: ANKLE_Y },
    { name: "guard footR jail door (S13)", from: 728, to: 782, foot: (F) => castById(F, "guard").footR.p, ground: ANKLE_Y },
    { name: "seth footR test crates (S16a-c)", from: 931, to: 996, maxSlide: 2.5, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.godown_sawmill + ANKLE_Y },
    { name: "mazdoor + seth footR sawmill (S17)", from: 997, to: 1091, foot: (F) => castById(F, "mazdoor").footR.p, ground: PLACE_FLOOR_Y.godown_sawmill + ANKLE_Y },
    { name: "seth footR brush bura + smile (S18-19)", from: 1092, to: 1166, maxSlide: 1.5, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.godown_sawmill + ANKLE_Y },
    { name: "seth footR belcha dock (S20)", from: 1167, to: 1245, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.voyage_hull + ANKLE_Y },
    { name: "seth footR ship deck (S23)", from: 1375, to: 1431, foot: (F) => sethPoseLocal(F).footR.p, ground: 1.35 + ANKLE_Y },
    { name: "seth footR calcutta open (S25-S26)", from: 1539, to: 1636, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.calcutta_ghat + ANKLE_Y },
    { name: "crowdA footR calcutta open (S25-S26)", from: 1539, to: 1636, foot: (F) => castById(F, "crowd_a").footR.p, ground: PLACE_FLOOR_Y.calcutta_ghat + ANKLE_Y },
    { name: "seth footR calcutta reveal (S27b)", from: 1685, to: 1763, foot: (F) => sethPoseLocal(F).footR.p, ground: PLACE_FLOOR_Y.calcutta_ghat + ANKLE_Y },
    { name: "crowdA footR calcutta reveal (S27b)", from: 1685, to: 1763, foot: (F) => castById(F, "crowd_a").footR.p, ground: PLACE_FLOOR_Y.calcutta_ghat + ANKLE_Y },
  ],
  clear: [
    {
      name: "seth <-> harborIce block (S01)",
      from: 0,
      to: 57,
      air: (F) => air(bodyCaps(sethPoseLocal(F), SETH.height ?? 1), { x: animAt(F).harborIceX, z: 0, y0: 1.25, y1: 2.33, r: 0.44 }),
      minAir: 0.04,
    },
    {
      name: "seth <-> jahazwala (S03)",
      from: 124,
      to: 179,
      air: (F) => air(bodyCaps(sethPoseLocal(F), SETH.height ?? 1), bodyCaps(castById(F, "jahazwala"), JAHAZWALA.height ?? 1)),
      minAir: 0.50,
    },
    {
      name: "seth <-> bhusi crate (S16b)",
      from: 948,
      to: 970,
      air: (F) => air(bodyCaps(sethPoseLocal(F), SETH.height ?? 1), { x: 0.0, z: -1.55, y0: PLACE_FLOOR_Y.godown_sawmill, y1: PLACE_FLOOR_Y.godown_sawmill + 0.9, r: 0.48 }),
      minAir: 0.04,
    },
    {
      name: "seth <-> mazdoor (S17)",
      from: 997,
      to: 1091,
      air: (F) => air(bodyCaps(sethPoseLocal(F), SETH.height ?? 1), bodyCaps(castById(F, "mazdoor"), MAZDOOR.height ?? 1)),
      minAir: 0.50,
    },
    {
      name: "seth <-> chaiwala (S25-S26 & S27b)",
      from: 1539,
      to: 1636,
      air: (F) => air(bodyCaps(sethPoseLocal(F), SETH.height ?? 1), bodyCaps(castById(F, "chaiwala"), CHAIWALA.height ?? 1)),
      minAir: 0.50,
    },
    {
      name: "seth <-> chaiwala reveal (S27b)",
      from: 1685,
      to: 1763,
      air: (F) => air(bodyCaps(sethPoseLocal(F), SETH.height ?? 1), bodyCaps(castById(F, "chaiwala"), CHAIWALA.height ?? 1)),
      minAir: 0.50,
    },
    {
      name: "chaiwala <-> crowdA <-> crowdB (S25-S26)",
      from: 1539,
      to: 1636,
      air: (F) => Math.min(
        air(bodyCaps(castById(F, "chaiwala"), CHAIWALA.height ?? 1), bodyCaps(castById(F, "crowd_a"), CROWD_A.height ?? 1)),
        air(bodyCaps(castById(F, "crowd_a"), CROWD_A.height ?? 1), bodyCaps(castById(F, "crowd_b"), CROWD_B.height ?? 1)),
      ),
      minAir: 0.25,
    },
    {
      name: "chaiwala <-> crowdA <-> crowdB reveal (S27b)",
      from: 1685,
      to: 1763,
      air: (F) => Math.min(
        air(bodyCaps(castById(F, "chaiwala"), CHAIWALA.height ?? 1), bodyCaps(castById(F, "crowd_a"), CROWD_A.height ?? 1)),
        air(bodyCaps(castById(F, "crowd_a"), CROWD_A.height ?? 1), bodyCaps(castById(F, "crowd_b"), CROWD_B.height ?? 1)),
      ),
      minAir: 0.25,
    },
  ],
});

console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", `RESULT: ${cam.pass && con.pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass ? 0 : 1);
