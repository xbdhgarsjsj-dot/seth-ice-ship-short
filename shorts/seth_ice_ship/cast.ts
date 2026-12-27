// Cast definitions for seth_ice_ship (Frederic Tudor / Ice King Hindi short):
// Differentiated skin tones, face proportions, and matte textured 1830s period fabrics so every character has unique identity!
import type { CharStyle3D } from "./char3d";

/** Hero: Seth (Ice Trader) — warm olive-tan skin, noble narrow nose, burgundy brocade waistcoat over clean ivory cotton */
export const SETH: CharStyle3D = {
  id: "seth",
  height: 1.02,
  skinCol: "#d49870",
  kurtaCol: "#f2ead8",
  kurtaPattern: "plain",
  dhotiCol: "#ebe1cc",
  dhotiType: "dhoti",
  vestCol: "#7a2330",
  vestPattern: "brocade",
  shawlCol: "#e6b85c",
  shawlStripe: "#9c241b",
  clothRough: 0.88,
  faceShape: { jawW: 0.96, cheek: 0.98, noseW: 0.82, noseLen: 1.04, browThick: 0.95 },
  headwear: { t: "pagdi", color: "#d98d2b", stripe: "#801e18", jewel: true },
  mustache: { color: "#221712", style: "handlebar" },
  seed: 11,
};

/** Harbor Ship Captain (Jahazwala) — weathered ruddy-fair sailor skin, wide square jaw, stout navy tweed wool coat */
export const JAHAZWALA: CharStyle3D = {
  id: "jahazwala",
  height: 1.04,
  skinCol: "#dfab8c",
  kurtaCol: "#274166",
  kurtaPattern: "tweed",
  dhotiCol: "#c8bca6",
  dhotiType: "trousers",
  vestCol: "#1b2c47",
  vestPattern: "plain",
  clothRough: 0.92,
  faceShape: { jawW: 1.16, cheek: 1.08, noseW: 1.12, noseLen: 1.08, browThick: 1.25 },
  headwear: { t: "captain", color: "#1d3152", trim: "#d4a63a" },
  mustache: { color: "#4a433f", style: "thick" },
  beard: true,
  seed: 23,
};

/** Skeptical Tropical Island Buyer (Aadmi) — warm deep bronze skin, slim youthful jaw, mustard check kurta */
export const AADMI: CharStyle3D = {
  id: "aadmi",
  height: 0.99,
  skinCol: "#b5744a",
  kurtaCol: "#db9734",
  kurtaPattern: "check",
  kurtaStripe: "#8f4a19",
  dhotiCol: "#ede4d2",
  dhotiType: "dhoti",
  vestCol: "#1c5e63",
  vestPattern: "tweed",
  clothRough: 0.85,
  faceShape: { jawW: 0.86, cheek: 0.92, noseW: 0.92, noseLen: 0.95, browThick: 0.88 },
  headwear: { t: "hair", color: "#231a16" },
  mustache: { color: "#231a16", style: "trim" },
  seed: 37,
};

/** Sawmill Worker (Mazdoor) — sunbaked caramel skin, broad cheekbones, faded indigo workshirt & tough apron */
export const MAZDOOR: CharStyle3D = {
  id: "mazdoor",
  height: 0.98,
  skinCol: "#c07d52",
  kurtaCol: "#4e6d8c",
  kurtaPattern: "check",
  dhotiCol: "#705b46",
  dhotiType: "pajama",
  apronCol: "#8f5f36",
  clothRough: 0.93,
  faceShape: { jawW: 1.08, cheek: 1.06, noseW: 1.05, noseLen: 0.96, browThick: 1.12 },
  headwear: { t: "pagdi", color: "#c9b38c", stripe: "#6e4e2a" },
  mustache: { color: "#261b15", style: "thick" },
  seed: 41,
};

/** Debtors' Prison Guard — pale slate-olive skin, heavy brow & square chin, heavy wool coat */
export const GUARD: CharStyle3D = {
  id: "guard",
  height: 1.05,
  skinCol: "#d8a888",
  kurtaCol: "#303b4d",
  kurtaPattern: "tweed",
  dhotiCol: "#272f3d",
  dhotiType: "trousers",
  vestCol: "#1d2430",
  clothRough: 0.91,
  faceShape: { jawW: 1.18, cheek: 1.05, noseW: 1.05, noseLen: 1.02, browThick: 1.3 },
  headwear: { t: "cap", color: "#252e3d" },
  mustache: { color: "#362c28", style: "handlebar" },
  seed: 53,
};

/** Calcutta Ghat Chaiwala — rich umber skin, round merry cheeks, terracotta plaid kurta & crimson waistcoat */
export const CHAIWALA: CharStyle3D = {
  id: "chaiwala",
  height: 0.96,
  skinCol: "#a96b45",
  kurtaCol: "#d16236",
  kurtaPattern: "check",
  dhotiCol: "#e6dcc8",
  dhotiType: "dhoti",
  vestCol: "#8f2720",
  vestPattern: "plain",
  apronCol: "#d9c6a3",
  clothRough: 0.87,
  faceShape: { jawW: 0.94, cheek: 1.12, noseW: 1.02, noseLen: 0.92, browThick: 0.95 },
  headwear: { t: "pagdi", color: "#e3b856", stripe: "#85281c" },
  mustache: { color: "#211612", style: "thick" },
  seed: 61,
};

/** Calcutta Bystander A — golden-wheat skin, tall lean frame, emerald brocade bandi */
export const CROWD_A: CharStyle3D = {
  id: "crowd_a",
  height: 1.01,
  skinCol: "#cfa078",
  kurtaCol: "#f0e8d6",
  kurtaPattern: "plain",
  dhotiCol: "#ebe0cb",
  dhotiType: "dhoti",
  vestCol: "#22664a",
  vestPattern: "brocade",
  clothRough: 0.85,
  faceShape: { jawW: 0.90, cheek: 0.94, noseW: 0.88, noseLen: 1.06, browThick: 0.92 },
  headwear: { t: "pagdi", color: "#d64833", stripe: "#f0cc75" },
  mustache: { color: "#231814", style: "trim" },
  seed: 71,
};

/** Calcutta Bystander B — warm mahogany skin, full beard & handlebar mustache, royal blue kurta */
export const CROWD_B: CharStyle3D = {
  id: "crowd_b",
  height: 0.98,
  skinCol: "#b2724c",
  kurtaCol: "#34598c",
  kurtaPattern: "check",
  dhotiCol: "#e4dbc7",
  dhotiType: "dhoti",
  vestCol: "#8c5c32",
  vestPattern: "tweed",
  clothRough: 0.90,
  faceShape: { jawW: 1.08, cheek: 1.04, noseW: 1.06, noseLen: 1.00, browThick: 1.10 },
  headwear: { t: "hair", color: "#241915" },
  mustache: { color: "#241915", style: "handlebar" },
  beard: true,
  seed: 83,
};
