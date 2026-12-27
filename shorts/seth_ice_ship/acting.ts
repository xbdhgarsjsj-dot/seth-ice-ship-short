// Pure frame -> CharPose3D acting for all 3D textured characters in seth_ice_ship.
// Enforces PDF Animation Rules:
// - Every major reaction has 4f anticipation crouch ("jhukna") -> sharp snap ("jhatka") -> 18-36f alive hold
// - Live breathing chest motion + eye blinks even inside holds ("Hold mein bhi palak aur saans chalti rahe")
// - Character-local limb offsets (`charLocal`) so arms NEVER cross inside the torso
// - Exact floor heights (`PLACE_FLOOR_Y[place]`) & zero sliding during planted stands/walks!
import type { CharPose3D, CharStyle3D, ExprMood } from "./char3d";
import { RIG3D } from "./char3d";
import { AADMI, CHAIWALA, CROWD_A, CROWD_B, GUARD, JAHAZWALA, MAZDOOR, SETH } from "./cast";
import { animAt, PLACE_FLOOR_Y, PLACE_X, shotAt } from "./layout";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const ramp = (f: number, a: number, b: number) => sm((f - a) / Math.max(1, b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t),
];

export const ANKLE_Y = RIG3D.ankleY;

/** 4-frame crouch ("jhukna") -> 2-frame snap ("jhatka") -> 18-36f hold response curve */
function reactCurve(f: number, hitFrame: number): { crouch: number; pop: number } {
  const d = f - hitFrame;
  if (d < -4 || d > 42) return { crouch: 0, pop: d > 42 ? 1 : 0 };
  if (d < 0) return { crouch: sm((d + 4) / 4), pop: 0 };
  return { crouch: Math.max(0, 1 - d / 2), pop: clamp(d / 2) };
}

function blinkAt(f: number, starts: number[]): number {
  for (const s of starts) {
    const d = f - s;
    if (d >= 0 && d < 4) return [0.55, 1.0, 1.0, 0.45][Math.floor(d)];
  }
  return 0;
}

/** Smooth continuous breathing inside holds so frame never freezes */
function breathAt(f: number): number {
  return 0.5 + 0.5 * Math.sin(f * 0.14);
}

/** Convert character-local [right (+), worldY, forward (+)] to local set space matching char3d turn */
function charLocal(hx: number, hz: number, turn: number, rOff: number, y: number, fOff: number): [number, number, number] {
  const rx = -Math.cos(turn), rz = Math.sin(turn);
  const fx = Math.sin(turn), fz = Math.cos(turn);
  return [hx + rx * rOff + fx * fOff, y, hz + rz * rOff + fz * fOff];
}

function stanceFeet(hx: number, floorY: number, hz: number, turn: number, spread = 0.14) {
  const rx = -Math.cos(turn), rz = Math.sin(turn);
  const fx = Math.sin(turn), fz = Math.cos(turn);
  return {
    footR: { p: [hx + rx * spread + fx * 0.04, floorY + ANKLE_Y, hz + rz * spread + fz * 0.04] as [number, number, number], heading: turn - 0.14 },
    footL: { p: [hx - rx * spread - fx * 0.04, floorY + ANKLE_Y, hz - rz * spread - fz * 0.04] as [number, number, number], heading: turn + 0.14 },
  };
}

export interface ActiveChar3D {
  style: CharStyle3D;
  pose: CharPose3D;
  attachProp?: "belcha" | "chaiCup";
}

function shiftPose(p: CharPose3D, dx: number): CharPose3D {
  return {
    ...p,
    hips: [p.hips[0] + dx, p.hips[1], p.hips[2]],
    footR: { ...p.footR, p: [p.footR.p[0] + dx, p.footR.p[1], p.footR.p[2]] },
    footL: { ...p.footL, p: [p.footL.p[0] + dx, p.footL.p[1], p.footL.p[2]] },
    handR: [p.handR[0] + dx, p.handR[1], p.handR[2]],
    handL: [p.handL[0] + dx, p.handL[1], p.handL[2]],
  };
}

/** Seth (Hero) pose in local set coordinates */
export function sethPoseLocal(F: number): CharPose3D {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const fy = PLACE_FLOOR_Y[sh.place];
  const br = breathAt(f);
  const blk = blinkAt(f, [24, 145, 392, 608, 805, 1148, 1396, 1562, 1712]);
  const a = animAt(f);

  // S01 Push Ice (f0..57) & S02 Sprint Catch Slipping Ice (f58..123)
  if (sh.id === "S01_push_ice" || sh.id === "S02_slip_ship") {
    const stride = sh.id === "S02_slip_ship" ? Math.sin(f * 0.55) * (1 - ramp(f, 92, 110)) : Math.sin(f * 0.25) * 0.2;
    const hx = a.harborIceX + 0.76;
    const hz = 0.08;
    const turn = -1.22; // facing toward ice (-X) while head turns toward camera!
    const feet = stanceFeet(hx, fy, hz, turn, 0.14);
    feet.footR.p[0] += stride * 0.14;
    feet.footL.p[0] -= stride * 0.14;
    return {
      hips: [hx, fy + 0.84, hz],
      turn,
      lean: [0.22, 0.02],
      breath: br,
      headYaw: 0.68, // head turns clearly toward front camera showing sweat + determination!
      headPitch: 0.08,
      ...feet,
      handR: [a.harborIceX + 0.51, fy + 0.96, -0.14],
      handL: [a.harborIceX + 0.51, fy + 0.92, 0.16],
      face: { mood: "determined", blink: blk, sweat: 0.92, look: [-0.2, 0] },
    };
  }

  // S03 Jahazwala Refuses (f124..179): Seth right [0.58, -0.45] gesturing earnestly
  if (sh.id === "S03_cap_refuse") {
    const hx = 0.58, hz = -0.45, turn = -0.58;
    const feet = stanceFeet(hx, fy, hz, turn, 0.14);
    const wave = Math.sin(f * 0.26) * 0.08;
    return {
      hips: [hx, fy + 0.87, hz],
      turn,
      lean: [0.05, 0],
      breath: br,
      headYaw: -0.15,
      ...feet,
      handR: charLocal(hx, hz, turn, 0.26, fy + 1.12 + wave, 0.24),
      handL: charLocal(hx, hz, turn, -0.26, fy + 0.92, 0.16),
      face: { mood: "determined", blink: blk, mouthOpen: 0.25 },
    };
  }

  // S07a Frozen Pond Dream MCU (f380..409): eyes wide ("aankhein badi")
  if (sh.id === "S07a_seth_dream") {
    const hx = 1.38, hz = 1.05, turn = 0.15;
    const rc = reactCurve(f, 388);
    return {
      hips: [hx, fy + 0.88 - rc.crouch * 0.05, hz],
      turn,
      lean: [-0.04 * rc.pop, 0],
      breath: br,
      ...stanceFeet(hx, fy, hz, turn, 0.13),
      handR: charLocal(hx, hz, turn, 0.25, fy + 1.02 + 0.08 * rc.pop, 0.22),
      handL: charLocal(hx, hz, turn, -0.25, fy + 0.92, 0.16),
      face: { mood: rc.pop > 0.3 ? "shock" : "smirk", blink: blk, mouthOpen: 0.45 * rc.pop },
    };
  }

  // S08 Island Wipe: Seth right [1.15, -0.35] cupping hand calling buyers
  if (sh.id === "S08_dog_run") {
    const hx = 1.15, hz = -0.35, turn = -0.32;
    return {
      hips: [hx, fy + 0.87, hz],
      turn,
      breath: br,
      ...stanceFeet(hx, fy, hz, turn, 0.14),
      handR: charLocal(hx, hz, turn, 0.22, fy + 1.38, 0.22),
      handL: charLocal(hx, hz, turn, -0.26, fy + 0.94, 0.18),
      face: { mood: "proud", blink: blk, sweat: 0.65, mouthOpen: 0.6 },
    };
  }

  // S12b Headgrab ("sir pakadta hai", f705..727)
  if (sh.id === "S12b_headgrab") {
    const hx = -2.58, hz = -0.15, turn = 0.12;
    const rc = reactCurve(f, 710);
    return {
      hips: [hx, fy + 0.84 - rc.crouch * 0.06, hz],
      turn,
      lean: [0.12 * rc.pop, 0],
      breath: br,
      ...stanceFeet(hx, fy, hz, turn, 0.15),
      handR: charLocal(hx, hz, turn, 0.20, fy + 1.56 - rc.crouch * 0.08, 0.12),
      handL: charLocal(hx, hz, turn, -0.20, fy + 1.56 - rc.crouch * 0.08, 0.12),
      face: { mood: "sad", blink: blk, sweat: 0.85, mouthOpen: 0.4 },
    };
  }

  // S13-S14 Jail Cell (f728..836): seated cleanly ON TOP of y=0.52 wooden bench -> slow dawn chin lift!
  if (sh.place === "jail_night") {
    const hx = 0.0, hz = -1.55, turn = 0.0;
    const lift = sh.id === "S14_jail_dawn" ? ramp(f, 792, 826) : 0;
    return {
      hips: [hx, 0.62, hz],
      turn,
      lean: [mix(0.22, -0.02, lift), 0],
      breath: br,
      headPitch: mix(0.42, -0.06, lift),
      footR: { p: [0.16, ANKLE_Y, -1.16], heading: -0.12 },
      footL: { p: [-0.16, ANKLE_Y, -1.16], heading: 0.12 },
      handR: [0.30, 0.64 + 0.06 * lift, -1.46],
      handL: [-0.30, 0.64 + 0.06 * lift, -1.46],
      face: { mood: lift > 0.6 ? "determined" : "sad", blink: blk, look: [0, 0.15] },
    };
  }

  // S15 Godown Wipe + Sleeve Roll ("aasteen chadhata hai", f837..930, fy=1.25)
  if (sh.id === "S15_godown_wipe") {
    const walkK = ramp(f, 837, 882);
    const roll = ramp(f, 882, 922);
    const hx = 0.0, hz = mix(-0.75, -0.08, walkK), turn = 0.08;
    const sw = Math.sin(f * 0.4) * (1 - walkK);
    const feet = stanceFeet(hx, fy, hz, turn, 0.14);
    feet.footR.p[2] += sw * 0.18;
    feet.footL.p[2] -= sw * 0.18;
    return {
      hips: [hx, fy + 0.87 + Math.abs(sw) * 0.02, hz],
      turn,
      sleeveRoll: roll,
      breath: br,
      ...feet,
      handR: charLocal(hx, hz, turn, 0.24 - 0.12 * roll, fy + 0.96 + 0.18 * roll, 0.24),
      handL: charLocal(hx, hz, turn, -0.24 + 0.12 * roll, fy + 0.98 + 0.16 * roll, 0.24),
      face: { mood: "determined", blink: blk },
    };
  }

  // S16a/b/c Quick Cuts BHUSA / BHUSI / KOYLA (f931..996, fy=1.25) — face drops lower each cut!
  if (sh.id === "S16a_bhusa" || sh.id === "S16b_bhusi" || sh.id === "S16c_koyla") {
    const hx = sh.id === "S16a_bhusa" ? -2.4 : sh.id === "S16b_bhusi" ? 0.0 : 2.4;
    const bz = -2.30, bt = 0.06;
    const mood: ExprMood = sh.id === "S16a_bhusa" ? "worried" : "sad";
    const open = sh.id === "S16a_bhusa" ? 0.15 : sh.id === "S16b_bhusi" ? 0.42 : 0.78;
    return {
      hips: [hx, fy + 0.85, bz],
      turn: bt,
      lean: [0.18, 0],
      breath: br,
      headPitch: 0.12,
      ...stanceFeet(hx, fy, bz, bt, 0.14),
      handR: charLocal(hx, bz, bt, 0.24, fy + 0.88, 0.26),
      handL: charLocal(hx, bz, bt, -0.24, fy + 0.88, 0.26),
      face: { mood, blink: blk, mouthOpen: open },
    };
  }

  // S18 Insert Brush Sawdust (f1092..1127) & S19 CU Double Take + Smile (f1128..1166), fy=1.25
  if (sh.id === "S18_brush_bura" || sh.id === "S19_cu_smile") {
    const bk = ramp(f, 1094, 1122);
    const hx = sh.id === "S18_brush_bura" ? 9.85 : 10.45;
    const hz = sh.id === "S18_brush_bura" ? -1.66 : -0.55;
    const turn = sh.id === "S18_brush_bura" ? 0.0 : -0.15;
    if (sh.id === "S18_brush_bura") {
      return {
        hips: [hx, fy + 0.82, hz],
        turn,
        lean: [0.40, 0],
        breath: br,
        ...stanceFeet(hx, fy, hz, turn, 0.16),
        // turn=0 means Seth's right is -X and left is +X -> uncrossed wide sweeping hands starting flush at outer crystal edge!
        handR: [9.85 - 0.315 - bk * 0.38, fy + 0.66, -1.04],
        handL: [9.85 + 0.315 + bk * 0.38, fy + 0.66, -1.04],
        face: { mood: "focus", blink: blk },
      };
    }
    // S19 Double take (f1128..1142 squint/blink -> jhatka shock f1143 -> beaming proud smile hold f1148..1166!)
    const rc = reactCurve(f, 1143);
    const mood: ExprMood = f < 1140 ? "focus" : f < 1150 ? "shock" : "proud";
    return {
      hips: [hx, fy + 0.88 - rc.crouch * 0.04, hz],
      turn,
      lean: [-0.04 * rc.pop, 0],
      breath: br,
      ...stanceFeet(hx, fy, hz, turn, 0.14),
      handR: charLocal(hx, hz, turn, 0.25, fy + 1.05 + 0.15 * rc.pop, 0.24),
      handL: charLocal(hx, hz, turn, -0.25, fy + 0.92, 0.18),
      face: { mood, blink: blk },
    };
  }

  // S20 Belcha Loading on Dock (f1167..1245) at x = -18.95
  if (sh.id === "S20_belcha_load") {
    const hx = -18.95, hz = 0.65, turn = 0.65;
    const heave = Math.sin(ramp(f, 1180, 1235) * Math.PI * 1.4);
    return {
      hips: [hx, fy + 0.85, hz],
      turn,
      lean: [0.14 - heave * 0.12, 0],
      breath: br,
      sleeveRoll: 1,
      ...stanceFeet(hx, fy, hz, turn, 0.15),
      handR: charLocal(hx, hz, turn, 0.24, fy + 1.05 + heave * 0.35, 0.32),
      handL: charLocal(hx, hz, turn, -0.14, fy + 1.02 + heave * 0.28, 0.36),
      face: { mood: "determined", blink: blk, sweat: 0.45 },
    };
  }

  // S23 Deck Drip Recoil on Ship Deck ("thithak jaata hai", f1375..1431)
  if (sh.id === "S23_deck_drip") {
    const hx = 1.15, hz = -4.15, turn = 0.18;
    const rc = reactCurve(f, 1396);
    return {
      hips: [hx, 1.35 + 0.86 - rc.crouch * 0.05, hz],
      turn,
      lean: [-0.08 * rc.pop, 0],
      breath: br,
      ...stanceFeet(hx, 1.35, hz, turn, 0.14),
      handR: charLocal(hx, hz, turn, 0.28, 1.35 + 1.08 + 0.18 * rc.pop, 0.26),
      handL: charLocal(hx, hz, turn, -0.28, 1.35 + 1.06 + 0.18 * rc.pop, 0.26),
      face: { mood: rc.pop > 0.3 ? "shock" : "worried", blink: blk, sweat: 0.72 },
    };
  }

  // S25-S27b Calcutta Ghat Payoff (f1539..1763): Seth left [-2.55, 1.25, 0.55]
  const hx = -2.55, hz = 0.55, turn = 0.38;
  const rcEnd = reactCurve(f, 1692);
  const moodEnd: ExprMood = f < 1636 ? (f >= 1598 ? "sad" : "worried") : f < 1684 ? "shock" : "proud";
  return {
    hips: [hx, fy + 0.87 - rcEnd.crouch * 0.05, hz],
    turn,
    lean: [-0.05 * rcEnd.pop, 0],
    breath: br,
    headYaw: 0.15,
    ...stanceFeet(hx, fy, hz, turn, 0.14),
    handR: charLocal(hx, hz, turn, 0.28, fy + (f >= 1685 ? 1.28 : 0.94), 0.26),
    handL: charLocal(hx, hz, turn, -0.26, fy + 0.94, 0.18),
    face: { mood: moodEnd, blink: blk },
  };
}

/** Captain / Guard / Aadmi / Mazdoor / Chaiwala / Crowd poses */
export function activeCast3D(F: number): ActiveChar3D[] {
  const f = Math.floor(F);
  const sh = shotAt(f);
  const offX = PLACE_X[sh.place];
  const fy = PLACE_FLOOR_Y[sh.place];
  const br = breathAt(f);
  const blk = blinkAt(f, [62, 165, 515, 768, 1042, 1560, 1705]);

  const out: ActiveChar3D[] = [];
  const add = (style: CharStyle3D, pose: CharPose3D, attachProp?: "belcha" | "chaiCup") => {
    out.push({ style, pose: shiftPose(pose, offX), attachProp });
  };

  if (sh.id === "S01_push_ice" || sh.id === "S02_slip_ship") {
    add(SETH, sethPoseLocal(f));
  } else if (sh.id === "S03_cap_refuse") {
    add(SETH, sethPoseLocal(f));
    const hx = -0.68, hz = -0.45, turn = 0.55;
    add(JAHAZWALA, {
      hips: [hx, fy + 0.88, hz],
      turn,
      breath: br,
      headYaw: Math.sin(f * 0.35) * 0.42, // shaking head "mana kiya"!
      ...stanceFeet(hx, fy, hz, turn, 0.15),
      handR: charLocal(hx, hz, turn, 0.26, fy + 1.05, 0.28),
      handL: charLocal(hx, hz, turn, -0.28, fy + 0.96, 0.18),
      face: { mood: "taunt", blink: blk, mouthOpen: 0.22 },
    });
  } else if (sh.id === "S05_akhbar") {
    // Sailors laughing in background behind "मज़ाक नहीं है!" newspaper
    for (const [hx, hz, st] of [[-3.3, -0.5, CROWD_B], [-2.1, -0.7, JAHAZWALA]] as const) {
      add(st, {
        hips: [hx, fy + 0.88, hz],
        turn: 0.12,
        lean: [-0.08 * Math.abs(Math.sin(f * 0.3)), 0],
        breath: br,
        ...stanceFeet(hx, fy, hz, 0.12, 0.14),
        handR: charLocal(hx, hz, 0.12, 0.26, fy + 1.12, 0.22),
        handL: charLocal(hx, hz, 0.12, -0.26, fy + 1.12, 0.22),
        face: { mood: "laugh", blink: blk, mouthOpen: 0.78 },
      });
    }
  } else if (sh.id === "S07a_seth_dream") {
    add(SETH, sethPoseLocal(f));
  } else if (sh.id === "S08_dog_run") {
    add(SETH, sethPoseLocal(f));
  } else if (sh.id === "S09_aadmi_shock") {
    // Aadmi touches cold ice cube -> 4f crouch -> electric jolt leap!
    const hx = 0.78, hz = -0.35, turn = -1.25;
    const rc = reactCurve(f, 518);
    const jumpY = rc.pop * Math.max(0, Math.sin(clamp((f - 518) / 14) * Math.PI)) * 0.38;
    add(AADMI, {
      hips: [hx, fy + 0.86 - rc.crouch * 0.08 + jumpY, hz],
      turn,
      lean: [-0.15 * rc.pop, 0],
      breath: br,
      headYaw: 0.65,
      ...stanceFeet(hx, fy + jumpY, hz, turn, 0.14),
      handR: f < 518 ? [0.415, fy + 0.72, -0.35] : charLocal(hx, hz, turn, 0.32, fy + 1.48 + jumpY, 0.22),
      handL: charLocal(hx, hz, turn, -0.28, fy + 1.24 + jumpY, 0.24),
      face: { mood: f >= 518 ? "shock" : "taunt", blink: blk, mouthOpen: f >= 518 ? 0.92 : 0.25 },
    });
  } else if (sh.id === "S12b_headgrab" || sh.id === "S13_jail_slam" || sh.id === "S14_jail_dawn" ||
             sh.id === "S15_godown_wipe" || sh.id.startsWith("S16") || sh.id === "S18_brush_bura" || sh.id === "S19_cu_smile") {
    add(SETH, sethPoseLocal(f));
    if (sh.id === "S13_jail_slam") {
      // Prison guard standing outside bars at [-1.75, 0, 0.95] closing door
      const hx = -1.75, hz = 0.95, turn = 0.55;
      add(GUARD, {
        hips: [hx, 0.89, hz],
        turn,
        breath: br,
        ...stanceFeet(hx, 0, hz, turn, 0.14),
        handR: charLocal(hx, hz, turn, 0.28, 1.05, 0.28),
        handL: charLocal(hx, hz, turn, -0.24, 0.92, 0.16),
        face: { mood: "determined", blink: blk },
      });
    }
  } else if (sh.id === "S17_sawmill_track") {
    // Mazdoor tossing golden sawdust waste & Seth watching closely beside sawmill (fy=1.25)
    const mh = 7.95, mz = -0.85, mt = 1.25;
    const tk = ramp(f, 1005, 1060);
    const toss = Math.sin(tk * Math.PI);
    add(MAZDOOR, {
      hips: [mh, fy + 0.86, mz],
      turn: mt,
      lean: [0.16 - toss * 0.22, 0],
      breath: br,
      sleeveRoll: 1,
      ...stanceFeet(mh, fy, mz, mt, 0.14),
      handR: charLocal(mh, mz, mt, 0.22, fy + 0.98 + toss * 0.28, 0.28 + toss * 0.12),
      handL: charLocal(mh, mz, mt, -0.22, fy + 0.96 + toss * 0.24, 0.28 + toss * 0.12),
      face: { mood: "focus", blink: blk },
    });
    const shx = 6.95, shz = -0.65, sht = 0.85;
    add(SETH, {
      hips: [shx, fy + 0.87, shz],
      turn: sht,
      breath: br,
      sleeveRoll: 1,
      ...stanceFeet(shx, fy, shz, sht, 0.14),
      handR: charLocal(shx, shz, sht, 0.26, fy + 0.96, 0.24),
      handL: charLocal(shx, shz, sht, -0.26, fy + 0.92, 0.18),
      face: { mood: f > 1055 ? "smirk" : "worried", blink: blk },
    });
  } else if (sh.id === "S20_belcha_load") {
    add(SETH, sethPoseLocal(f), "belcha");
  } else if (sh.id === "S23_deck_drip") {
    add(SETH, sethPoseLocal(f));
  } else if (sh.id === "S25_cal_door" || sh.id === "S26_water_trickle" || sh.id === "S27b_payoff_chai") {
    add(SETH, sethPoseLocal(f));
    const rc = reactCurve(f, 1692);
    const isLaugh = sh.id === "S26_water_trickle";
    const isShock = sh.id === "S27b_payoff_chai";
    const crowdMood: ExprMood = isShock ? "shock" : isLaugh ? "laugh" : "taunt";

    // Chaiwala on front right with splashing brass tea glass!
    const chx = -0.05, chz = 0.85, cht = -0.45;
    const chJump = isShock ? rc.pop * Math.max(0, Math.sin(clamp((f - 1692) / 14) * Math.PI)) * 0.18 : 0;
    add(CHAIWALA, {
      hips: [chx, fy + 0.85 - rc.crouch * 0.05 + chJump, chz],
      turn: cht,
      lean: [-0.08 * rc.pop, 0],
      breath: br,
      headYaw: -0.15,
      ...stanceFeet(chx, fy + chJump, chz, cht, 0.14),
      handR: charLocal(chx, chz, cht, 0.24, fy + 1.15 + chJump + 0.16 * rc.pop, 0.28),
      handL: charLocal(chx, chz, cht, -0.24, fy + 0.96 + chJump, 0.18),
      face: { mood: crowdMood, blink: blk, mouthOpen: isShock ? 0.92 : isLaugh ? 0.78 : 0.25 },
    }, "chaiCup");

    for (const [bx, bz, bt, sty, st] of [
      [0.72, 0.65, -0.58, CROWD_A, 1],
      [1.38, 1.05, -0.68, CROWD_B, 3],
    ] as const) {
      const bRc = reactCurve(f, 1692 + st);
      add(sty, {
        hips: [bx, fy + 0.87 - bRc.crouch * 0.04, bz],
        turn: bt,
        lean: [-0.06 * bRc.pop, 0],
        breath: br,
        ...stanceFeet(bx, fy, bz, bt, 0.14),
        handR: charLocal(bx, bz, bt, 0.25, fy + 1.08 + 0.24 * bRc.pop, 0.26),
        handL: charLocal(bx, bz, bt, -0.25, fy + 1.02 + 0.20 * bRc.pop, 0.22),
        face: { mood: crowdMood, blink: blk, mouthOpen: isShock ? 0.90 : isLaugh ? 0.75 : 0.18 },
      });
    }
  }

  return out;
}
