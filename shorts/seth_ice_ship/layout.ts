// Complete 27-beat PDF storyboard timeline + dynamic camera + world animation state for seth_ice_ship.
// Exact 1.30x audio clock: 58.52 s + 0.28 s tail = 58.80 s = 1764 frames @ 30 fps.
// ZERO crossfades ("Koi crossfade nahi"); pure hard cuts & physical travel wipes anchored to exact Hindi words!
import type { PlaceKey, SetAnimState } from "./sets";
export { PLACE_X, PLACE_FLOOR_Y } from "./sets";
import type { MoodKey } from "./lights_seth";
import { buildCaptionCards, WORDS_HI } from "./words_hi";

export const FPS = 30;
export const FRAMES = 1764;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const CAPTION_CARDS = buildCaptionCards(FPS);

export type ShotDef = {
  id: string;
  a: number;
  b: number;
  place: PlaceKey;
  mood: MoodKey;
  label: string;
};

/** 27 Storyboard Beats mapped directly to 1.30x spoken Hindi sentences */
export const SHOTS: ShotDef[] = [
  { id: "S01_push_ice", a: 0, b: 57, place: "harbor_sell", mood: "harbor_noon", label: "01 Push Silli + Sweat" },
  { id: "S02_slip_ship", a: 58, b: 123, place: "harbor_sell", mood: "harbor_noon", label: "02 Silli Slips + Wide Ship" },
  { id: "S03_cap_refuse", a: 124, b: 179, place: "harbor_sell", mood: "harbor_noon", label: "03 Jahazwala Refuses" },
  { id: "S04_coins_sold", a: 180, b: 225, place: "harbor_sell", mood: "harbor_noon", label: "04 Coins + SOLD" },
  { id: "S05_akhbar", a: 226, b: 271, place: "harbor_sell", mood: "harbor_noon", label: "05 Akhbar Mazaak Nahi Hai" },
  { id: "S06_pond_train", a: 272, b: 379, place: "frozen_pond", mood: "pond_dawn", label: "06 Frozen Pond Ice Train" },
  { id: "S07a_seth_dream", a: 380, b: 409, place: "frozen_pond", mood: "pond_dawn", label: "07a Seth Wide Eyes MCU" },
  { id: "S07b_gold_silli", a: 410, b: 437, place: "frozen_pond", mood: "pond_dawn", label: "07b Gold Coins + Ice Insert" },
  { id: "S08_dog_run", a: 438, b: 501, place: "hot_island", mood: "island_sun", label: "08 Island Wipe + Dog Runs" },
  { id: "S09_aadmi_shock", a: 502, b: 548, place: "hot_island", mood: "island_sun", label: "09 Aadmi Shock Jump" },
  { id: "S10_dog_lick", a: 549, b: 585, place: "hot_island", mood: "island_sun", label: "10 Dog Tongue Sticks" },
  { id: "S11_island_melt", a: 586, b: 674, place: "hot_island", mood: "island_sun", label: "11 Sunset Melt + Coins" },
  { id: "S12a_ship2", a: 675, b: 704, place: "hot_island", mood: "island_sun", label: "12a Second Ship Cut" },
  { id: "S12b_headgrab", a: 705, b: 727, place: "hot_island", mood: "island_sun", label: "12b Puddle Seth Headgrab" },
  { id: "S13_jail_slam", a: 728, b: 782, place: "jail_night", mood: "jail_night", label: "13 Salakhon Push + Dhadaam" },
  { id: "S14_jail_dawn", a: 783, b: 836, place: "jail_night", mood: "jail_night", label: "14 Jail Night->Dawn Rise" },
  { id: "S15_godown_wipe", a: 837, b: 930, place: "godown_sawmill", mood: "godown_day", label: "15 Godown Wipe + Sleeves Up" },
  { id: "S16a_bhusa", a: 931, b: 947, place: "godown_sawmill", mood: "godown_day", label: "16a Quick Cut BHUSA" },
  { id: "S16b_bhusi", a: 948, b: 970, place: "godown_sawmill", mood: "godown_day", label: "16b Quick Cut BHUSI" },
  { id: "S16c_koyla", a: 971, b: 996, place: "godown_sawmill", mood: "godown_day", label: "16c Quick Cut KOYLA" },
  { id: "S17_sawmill_track", a: 997, b: 1091, place: "godown_sawmill", mood: "godown_day", label: "17 Sawmill Side Tracking" },
  { id: "S18_brush_bura", a: 1092, b: 1127, place: "godown_sawmill", mood: "godown_day", label: "18 Hands Brush Sawdust" },
  { id: "S19_cu_smile", a: 1128, b: 1166, place: "godown_sawmill", mood: "godown_day", label: "19 CU Double Take + Smile" },
  { id: "S20_belcha_load", a: 1167, b: 1245, place: "voyage_hull", mood: "harbor_noon", label: "20 Belcha Sawdust Load" },
  { id: "S21_aerial_cal", a: 1246, b: 1308, place: "voyage_hull", mood: "harbor_noon", label: "21 Aerial CALCUTTA Ship" },
  { id: "S22_sea_timelapse", a: 1309, b: 1374, place: "voyage_hull", mood: "voyage_cycle", label: "22 Sun-Moon Cycle + Shark" },
  { id: "S23_deck_drip", a: 1375, b: 1431, place: "voyage_hull", mood: "voyage_cycle", label: "23 Deck Drip Recoil" },
  { id: "S24_cutaway_heat", a: 1432, b: 1538, place: "voyage_hull", mood: "cutaway_hold", label: "24 Cutaway Sawdust Repel" },
  { id: "S25_cal_door", a: 1539, b: 1588, place: "calcutta_ghat", mood: "calcutta_sunset", label: "25 Calcutta Door Opens" },
  { id: "S26_water_trickle", a: 1589, b: 1636, place: "calcutta_ghat", mood: "calcutta_sunset", label: "26 Water Trickle + Crowd Laugh" },
  { id: "S27a_mist_clear", a: 1637, b: 1684, place: "calcutta_ghat", mood: "calcutta_sunset", label: "27a Hold Push + Mist Clears" },
  { id: "S27b_payoff_chai", a: 1685, b: 1763, place: "calcutta_ghat", mood: "calcutta_sunset", label: "27b Crane 100T + Chai Spill" },
];

export const CUTS: number[] = SHOTS.slice(1).map((s) => s.a);

export function shotAt(F: number): ShotDef {
  const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    if (f >= SHOTS[i].a) return SHOTS[i];
  }
  return SHOTS[0];
}

export type CamLocal = {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  roll: number;
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const ramp = (f: number, a: number, b: number) => sm((f - a) / Math.max(1, b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t),
];

function seg(f: number, keys: { f: number; pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number }[]): CamLocal {
  if (f <= keys[0].f) return { pos: keys[0].pos, target: keys[0].target, fov: keys[0].fov, roll: keys[0].roll };
  const last = keys[keys.length - 1];
  if (f >= last.f) return { pos: last.pos, target: last.target, fov: last.fov, roll: last.roll };
  for (let i = 0; i < keys.length - 1; i++) {
    const A = keys[i], B = keys[i + 1];
    if (f >= A.f && f <= B.f) {
      const t = clamp01((f - A.f) / Math.max(1, B.f - A.f));
      const k = 0.65 * t + 0.35 * sm(t); // continuous non-zero velocity at shot tails so camera never goes static!
      return {
        pos: lerp3(A.pos, B.pos, k),
        target: lerp3(A.target, B.target, k),
        fov: lerp(A.fov, B.fov, k),
        roll: lerp(A.roll, B.roll, k),
      };
    }
  }
  return { pos: last.pos, target: last.target, fov: last.fov, roll: last.roll };
}

/** Camera path in local set coordinates per shot */
export function camLocal(F: number): CamLocal {
  const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
  const sh = shotAt(f);

  switch (sh.id) {
    case "S01_push_ice":
      // Low angle MS push-in on Seth pushing heavy ice slab at frame 0 (face clear top 45%)
      return seg(f, [
        { f: 0, pos: [0.42, 1.82, 2.35], target: [0.35, 2.35, 0.05], fov: 88, roll: -2 },
        { f: 34, pos: [0.18, 1.92, 1.72], target: [0.15, 2.32, 0.02], fov: 82, roll: 0 },
        { f: 57, pos: [-0.05, 1.98, 1.48], target: [-0.05, 2.28, 0.00], fov: 80, roll: 1 },
      ]);

    case "S02_slip_ship":
      // Pull-out WS as ice block slips & Seth sprints left to catch it before ship side
      return seg(f, [
        { f: 58, pos: [-0.45, 2.25, 2.35], target: [-0.75, 2.15, -0.45], fov: 86, roll: 0 },
        { f: 95, pos: [-0.95, 2.65, 3.85], target: [-0.85, 2.25, -1.65], fov: 92, roll: -2 },
        { f: 123, pos: [-0.65, 2.85, 4.45], target: [-0.55, 2.35, -2.55], fov: 94, roll: 0 },
      ]);

    case "S03_cap_refuse":
      // Eye-level MS: Jahazwala left shaking head, Seth right
      return seg(f, [
        { f: 124, pos: [0.0, 2.62, 1.95], target: [-0.05, 2.60, -0.50], fov: 84, roll: 0 },
        { f: 179, pos: [0.08, 2.66, 1.62], target: [-0.05, 2.62, -0.50], fov: 80, roll: 0 },
      ]);

    case "S04_coins_sold":
      // Coins tray insert (3.2, 2.07, 2.4) with SOLD board (3.2, 1.92, -3.05) cleanly visible above tray!
      return seg(f, [
        { f: 180, pos: [3.22, 2.68, 3.85], target: [3.20, 2.18, 0.50], fov: 82, roll: -2 },
        { f: 225, pos: [3.16, 2.52, 3.38], target: [3.20, 2.12, -0.50], fov: 78, roll: 2 },
      ]);

    case "S05_akhbar":
      // Akhbar insert (-2.8, 2.42, 2.65) headline "मज़ाक नहीं है!" + laughing crew behind
      return seg(f, [
        { f: 226, pos: [-2.42, 2.50, 3.88], target: [-2.80, 2.38, 2.65], fov: 78, roll: 2 },
        { f: 271, pos: [-2.52, 2.46, 3.62], target: [-2.80, 2.36, 2.65], fov: 76, roll: -1 },
      ]);

    case "S06_pond_train":
      // Crane up -> high aerial -> back down over snowy pond chute ice train!
      return seg(f, [
        { f: 272, pos: [1.65, 1.45, 2.55], target: [-0.45, 0.65, -3.50], fov: 88, roll: 0 },
        { f: 326, pos: [2.45, 6.45, 1.45], target: [-0.45, 0.35, -5.20], fov: 94, roll: -3 },
        { f: 379, pos: [1.45, 1.95, 2.65], target: [-0.45, 0.65, -2.80], fov: 86, roll: 2 },
      ]);

    case "S07a_seth_dream":
      // MCU Seth amazed wide eyes looking at glowing pond ice
      return seg(f, [
        { f: 380, pos: [1.95, 1.42, 2.35], target: [1.38, 1.42, 1.05], fov: 76, roll: 0 },
        { f: 409, pos: [1.78, 1.44, 1.98], target: [1.38, 1.44, 1.05], fov: 74, roll: 0 },
      ]);

    case "S07b_gold_silli":
      // Insert on gleaming golden ice block & gold coins
      return seg(f, [
        { f: 410, pos: [2.25, 0.92, 2.95], target: [2.00, 0.42, 1.50], fov: 80, roll: -2 },
        { f: 437, pos: [2.10, 0.72, 2.55], target: [2.02, 0.36, 1.52], fov: 76, roll: 1 },
      ]);

    case "S08_dog_run":
      // Wipe into Hot Island: dog bounds forward toward lens; Seth right calling buyers
      return seg(f, [
        { f: 438, pos: [-2.65, 2.55, 2.95], target: [0.25, 1.85, -0.50], fov: 90, roll: 0 },
        { f: 454, pos: [0.15, 2.35, 2.95], target: [-0.05, 1.95, -0.45], fov: 88, roll: -2 },
        { f: 501, pos: [0.25, 2.25, 2.55], target: [-0.15, 1.95, -0.35], fov: 86, roll: 2 },
      ]);

    case "S09_aadmi_shock":
      // MS on Aadmi touching ice and leaping up as if shocked by electric current
      return seg(f, [
        { f: 502, pos: [0.45, 2.48, 2.15], target: [0.42, 2.42, -0.35], fov: 86, roll: 0 },
        { f: 548, pos: [0.48, 2.65, 1.95], target: [0.42, 2.55, -0.35], fov: 82, roll: 2 },
      ]);

    case "S10_dog_lick":
      // Front-left 3/4 MS clearly showing Kutta's face, wide eyes & pink tongue stuck right onto the crystal corner!
      return seg(f, [
        { f: 549, pos: [-1.05, 1.92, 1.12], target: [-0.42, 1.76, -0.25], fov: 82, roll: 0 },
        { f: 585, pos: [-0.94, 1.88, 0.92], target: [-0.42, 1.76, -0.25], fov: 78, roll: 0 },
      ]);

    case "S11_island_melt":
      // Sunset time-lapse with subtle live push-in while block melts & coins wash away
      return seg(f, [
        { f: 586, pos: [0.45, 2.45, 2.08], target: [0.25, 1.80, -0.35], fov: 86, roll: 0 },
        { f: 674, pos: [0.35, 2.28, 1.52], target: [0.28, 1.75, -0.30], fov: 80, roll: 0 },
      ]);

    case "S12a_ship2":
      // Action Cut 1: second cargo ship on pier
      return seg(f, [
        { f: 675, pos: [3.4, 2.85, 1.2], target: [4.5, 2.15, -4.5], fov: 90, roll: -2 },
        { f: 704, pos: [3.8, 2.75, 0.2], target: [4.5, 2.05, -4.5], fov: 86, roll: 0 },
      ]);

    case "S12b_headgrab":
      // Action Cut 2: puddle & Seth clutching his head in despair
      return seg(f, [
        { f: 705, pos: [-2.45, 2.58, 2.05], target: [-2.55, 2.35, 0.05], fov: 86, roll: -2 },
        { f: 727, pos: [-2.52, 2.48, 1.65], target: [-2.58, 2.38, -0.10], fov: 82, roll: 2 },
      ]);

    case "S13_jail_slam": {
      // Push-in through iron bars toward seated slumped Seth + physical gate slam shake at f758..762!
      const shk = (f >= 758 && f <= 762) ? Math.sin(f * 3.1) * 0.07 : 0;
      const base = seg(f, [
        { f: 728, pos: [0.0, 1.48, 2.45], target: [0.0, 1.18, -1.65], fov: 86, roll: 0 },
        { f: 782, pos: [0.0, 1.38, 1.28], target: [0.0, 1.16, -1.65], fov: 80, roll: 0 },
      ]);
      return { ...base, pos: [base.pos[0], base.pos[1] + shk, base.pos[2]] };
    }

    case "S14_jail_dawn":
      // Locked MCU inside cell as light turns night -> dawn golden rays while Seth slowly lifts determined chin
      return seg(f, [
        { f: 783, pos: [0.16, 1.28, -0.35], target: [0.02, 1.24, -1.65], fov: 76, roll: 0 },
        { f: 836, pos: [0.12, 1.32, -0.45], target: [0.00, 1.28, -1.65], fov: 74, roll: 0 },
      ]);

    case "S15_godown_wipe":
      // Travel-wipe behind doorway timber post into godown courtyard (floorY=1.25) -> Seth rolls up sleeves!
      return seg(f, [
        { f: 837, pos: [1.62, 2.65, 2.55], target: [0.15, 2.61, -0.15], fov: 86, roll: 0 },
        { f: 870, pos: [0.35, 2.63, 2.05], target: [0.0, 2.60, -0.15], fov: 84, roll: 0 },
        { f: 930, pos: [-0.05, 2.61, 1.48], target: [0.0, 2.59, -0.15], fov: 80, roll: 0 },
      ]);

    case "S16a_bhusa":
      // Quick Cut 1: BHUSA crate & small wet ice (floorY=1.25)
      return seg(f, [
        { f: 931, pos: [-2.25, 2.60, 0.35], target: [-2.40, 2.17, -1.55], fov: 84, roll: -2 },
        { f: 947, pos: [-2.30, 2.53, 0.12], target: [-2.40, 2.17, -1.55], fov: 80, roll: 0 },
      ]);

    case "S16b_bhusi":
      // Quick Cut 2: BHUSI crate & smaller ice (floorY=1.25)
      return seg(f, [
        { f: 948, pos: [0.15, 2.60, 0.35], target: [0.0, 2.17, -1.55], fov: 84, roll: 2 },
        { f: 970, pos: [0.05, 2.53, 0.10], target: [0.0, 2.17, -1.55], fov: 80, roll: 0 },
      ]);

    case "S16c_koyla":
      // Quick Cut 3: KOYLA crate & tiny melted nub + long hung jaw (floorY=1.25)
      return seg(f, [
        { f: 971, pos: [2.55, 2.60, 0.35], target: [2.40, 2.17, -1.55], fov: 84, roll: -2 },
        { f: 996, pos: [2.42, 2.51, 0.08], target: [2.40, 2.20, -1.55], fov: 78, roll: 0 },
      ]);

    case "S17_sawmill_track":
      // Side tracking across spinning circular sawmill blade -> sawdust waste throw (floorY=1.25)!
      return seg(f, [
        { f: 997, pos: [6.45, 2.80, 2.25], target: [7.65, 2.30, -1.35], fov: 88, roll: 0 },
        { f: 1091, pos: [9.85, 2.73, 2.05], target: [9.85, 2.10, -1.05], fov: 84, roll: 0 },
      ]);

    case "S18_brush_bura":
      // Elevated 3/4 view over low sawdust mound showing both hands sweeping aside bura off solid gleaming ice chunk!
      return seg(f, [
        { f: 1092, pos: [9.85, 2.83, 0.62], target: [9.85, 1.97, -1.05], fov: 82, roll: 0 },
        { f: 1127, pos: [9.85, 2.63, 0.12], target: [9.85, 1.97, -1.05], fov: 78, roll: 0 },
      ]);

    case "S19_cu_smile":
      // Face CU Hold (floorY=1.25): Seth double take + BIG proud smile!
      return seg(f, [
        { f: 1128, pos: [10.35, 2.77, 0.45], target: [10.45, 2.79, -0.55], fov: 74, roll: 0 },
        { f: 1166, pos: [10.38, 2.79, 0.30], target: [10.45, 2.79, -0.55], fov: 74, roll: 0 },
      ]);

    case "S20_belcha_load":
      // Low angle MS on dock (x = -18): Seth left using big belcha dumping sawdust into hold
      return seg(f, [
        { f: 1167, pos: [-19.45, 1.88, 2.75], target: [-18.45, 2.25, -0.85], fov: 88, roll: -2 },
        { f: 1245, pos: [-18.95, 2.25, 2.15], target: [-18.35, 2.18, -1.25], fov: 84, roll: 1 },
      ]);

    case "S21_aerial_cal":
      // Aerial pull-out showing full merchant clipper ship sailing with bold "CALCUTTA" sign!
      return seg(f, [
        { f: 1246, pos: [1.55, 2.65, 3.85], target: [0.85, 2.15, -3.50], fov: 90, roll: 0 },
        { f: 1308, pos: [3.65, 4.95, 10.85], target: [0.65, 2.65, -4.40], fov: 94, roll: -2 },
      ]);

    case "S22_sea_timelapse":
      // Ocean wide shot: rapid sun-moon rotation & Shark cruising visibly in foreground waves beside ship!
      return seg(f, [
        { f: 1309, pos: [3.20, 2.65, 9.20], target: [1.35, 1.95, -2.10], fov: 92, roll: 0 },
        { f: 1374, pos: [3.85, 2.82, 8.20], target: [1.45, 2.02, -1.80], fov: 88, roll: 0 },
      ]);

    case "S23_deck_drip":
      // Inside ship deck rail (z <= -2.55) so rail NEVER blocks frame: sparkling water drops falling beside recoiling Seth!
      return seg(f, [
        { f: 1375, pos: [1.95, 2.38, -2.52], target: [1.05, 2.22, -4.05], fov: 84, roll: 2 },
        { f: 1431, pos: [1.85, 2.34, -2.78], target: [1.05, 2.22, -4.05], fov: 80, roll: -2 },
      ]);

    case "S24_cutaway_heat":
      // Cross-section at x=+26 framing Fiery RED Heat Arrows (left) -> Golden Sawdust & Air Bubbles (center) -> 180T Ice Wall (right)!
      return seg(f, [
        { f: 1432, pos: [26 - 2.85, 3.05, -10.8], target: [26 - 1.95, 2.90, -16.5], fov: 92, roll: 0 },
        { f: 1485, pos: [26 - 2.62, 2.98, -11.9], target: [26 - 1.85, 2.90, -17.0], fov: 90, roll: -2 },
        { f: 1538, pos: [26 - 2.38, 2.94, -12.9], target: [26 - 1.72, 2.90, -17.5], fov: 88, roll: 1 },
      ]);

    case "S25_cal_door":
      // Calcutta sunset MS: Seth left, Chaiwala+Crowd right, ship cargo hold doors opening slowly!
      return seg(f, [
        { f: 1539, pos: [-0.85, 2.55, 3.15], target: [-1.15, 2.45, -0.40], fov: 88, roll: 0 },
        { f: 1588, pos: [-1.05, 2.52, 2.55], target: [-1.25, 2.45, -0.45], fov: 86, roll: 0 },
      ]);

    case "S26_water_trickle":
      // Zameen puddle insert ("sirf paani behta hai") tilting up to laughing crowd & worried Seth
      return seg(f, [
        { f: 1589, pos: [-1.45, 1.88, 2.05], target: [-1.50, 1.32, 0.55], fov: 82, roll: 0 },
        { f: 1636, pos: [-1.15, 2.38, 2.65], target: [-0.85, 2.45, 0.45], fov: 86, roll: -2 },
      ]);

    case "S27a_mist_clear":
      // Push-in into shadowed threshold: half second suspense, then cold vapor fog parts!
      return seg(f, [
        { f: 1637, pos: [-1.50, 2.65, 2.15], target: [-1.50, 2.55, -1.25], fov: 84, roll: 0 },
        { f: 1684, pos: [-1.50, 2.58, 0.95], target: [-1.50, 2.55, -1.45], fov: 80, roll: 0 },
      ]);

    case "S27b_payoff_chai":
      // Crane up WS payoff: gleaming 100 TON ice mountain, shocked crowd, Chaiwala spilling masala tea!
      return seg(f, [
        { f: 1685, pos: [-1.45, 2.42, 2.35], target: [-1.25, 2.45, -0.85], fov: 88, roll: 0 },
        { f: 1735, pos: [-0.65, 3.25, 4.35], target: [-1.10, 2.45, -0.45], fov: 92, roll: 0 },
        { f: 1763, pos: [-0.35, 3.55, 4.85], target: [-1.05, 2.48, -0.40], fov: 92, roll: 0 },
      ]);
  }
}

/** Pure frame -> world animation state across all 7 sets */
export function animAt(F: number): SetAnimState {
  const f = Math.max(0, Math.min(FRAMES - 1, Math.floor(F)));
  const t = f / FPS;

  const harborIceX = f <= 57 ? lerp(0.0, -0.58, ramp(f, 0, 57)) : lerp(-0.58, -1.42, ramp(f, 58, 92));
  const coinDropK = ramp(f, 182, 220);
  const trainSlide = (f >= 272 ? (f - 272) * 0.14 : 0);
  const meltK = ramp(f, 588, 670);
  const sunsetMix = ramp(f, 592, 672);

  // Island Dog kinematics
  const runK = ramp(f, 442, 496);
  const isRun = f >= 438 && f <= 501;
  const isLick = f >= 549 && f <= 585;
  const dogPos: [number, number, number] = isRun
    ? [-0.55 + Math.sin(f * 0.1) * 0.12, 1.25, lerp(-2.6, 1.25, runK)]
    : isLick
    ? [-0.84, 1.25, 0.08]
    : [-1.65, 1.25, -0.85];
  const dogYaw = isRun ? 0.08 : isLick ? Math.PI * 0.62 : 0.4;
  const dogPhase = isRun ? t * 14 : isLick ? t * 4 : t * 2;
  const dogSpeed = isRun ? 1.0 : 0.1;
  const dogTongue = isLick ? clamp01(0.45 + 0.55 * ramp(f, 554, 572)) : 0;
  const dogPull = isLick ? Math.max(0, Math.sin((f - 562) * 0.35)) : 0;

  // Jail door slams shut ("dhadaam") f745..760
  const jailDoorClose = f < 745 ? 0 : ramp(f, 745, 760);
  const dawnMix = ramp(f, 785, 834);

  // Sawmill saw spin & throw
  const sawSpin = t * 18.0;
  const wasteThrowK = ramp(f, 1020, 1068);
  const sawdustBrushK = ramp(f, 1094, 1122);

  // Voyage ocean & cutaway
  const celestialPhase = f >= 1309 && f <= 1374 ? ((f - 1309) / 65) * Math.PI * 4.2 : 0.85;
  const sharkZ = f >= 1309 ? (f - 1309) * 0.09 : 0;
  const dripDrop = t * 1.1;
  const heatPulse = (t * 0.72) % 1.0;

  // Calcutta dock reveal
  const calDoorOpen = f < 1539 ? 0 : f < 1588 ? ramp(f, 1542, 1586) * 0.55 : ramp(f, 1588, 1682) * 0.45 + 0.55;
  const calWaterTrickle = ramp(f, 1589, 1628);
  const calMistClear = f < 1648 ? 0 : ramp(f, 1648, 1682);
  const chaiSplashK = f < 1694 ? 0 : Math.min(1, Math.sin(ramp(f, 1694, 1732) * Math.PI * 0.9) * 1.15);

  return {
    t,
    harborIceX,
    coinDropK,
    trainSlide,
    meltK,
    sunsetMix,
    dogPhase,
    dogSpeed,
    dogPos,
    dogYaw,
    dogTongue,
    dogPull,
    jailDoorClose,
    dawnMix,
    sawSpin,
    wasteThrowK,
    sawdustBrushK,
    sailBob: t * 1.8,
    celestialPhase,
    sharkZ,
    dripDrop,
    heatPulse,
    calDoorOpen,
    calWaterTrickle,
    calMistClear,
    chaiSplashK,
  };
}

export const WORD_COUNT = WORDS_HI.length;
