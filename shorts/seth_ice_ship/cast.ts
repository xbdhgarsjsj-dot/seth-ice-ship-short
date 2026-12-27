// Cast definitions for seth_ice_ship (Frederic Tudor / Ice King Hindi short):
// Richly textured 1830s Indian & maritime garments, brocade vests, naval captain jacket, sawmill aprons & Calcutta crowd.
import type { CharStyle3D } from "./char3d";

/** Hero: Seth (Ice Trader) — cream khadi-silk kurta, maroon brocade waistcoat, saffron-gold shawl, plum-striped merchant turban w/ gem */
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
  headwear: { t: "pagdi", color: "#d98d2b", stripe: "#801e18", jewel: true },
  mustache: { color: "#221712", style: "handlebar" },
  seed: 11,
};

/** Harbor Ship Captain (Jahazwala) — deep navy tweed wool peajacket, striped cotton shirt, khaki trousers, peaked gold-band naval cap */
export const JAHAZWALA: CharStyle3D = {
  id: "jahazwala",
  height: 1.04,
  skinCol: "#dca887",
  kurtaCol: "#274166",
  kurtaPattern: "tweed",
  dhotiCol: "#c8bca6",
  dhotiType: "trousers",
  vestCol: "#1b2c47",
  vestPattern: "plain",
  headwear: { t: "captain", color: "#1d3152", trim: "#d4a63a" },
  mustache: { color: "#4a433f", style: "thick" },
  beard: true,
  seed: 23,
};

/** Skeptical Tropical Island Buyer (Aadmi) — bright mustard check kurta, teal bandi waistcoat, crisp cotton dhoti */
export const AADMI: CharStyle3D = {
  id: "aadmi",
  height: 0.99,
  skinCol: "#c4845a",
  kurtaCol: "#db9734",
  kurtaPattern: "check",
  kurtaStripe: "#8f4a19",
  dhotiCol: "#ede4d2",
  dhotiType: "dhoti",
  vestCol: "#1c5e63",
  vestPattern: "tweed",
  headwear: { t: "hair", color: "#231a16" },
  mustache: { color: "#231a16", style: "trim" },
  seed: 37,
};

/** Sawmill Worker (Mazdoor) — faded indigo check shirt, leather workshop apron covered in dust, dusty beige headwrap */
export const MAZDOOR: CharStyle3D = {
  id: "mazdoor",
  height: 0.98,
  skinCol: "#b5744a",
  kurtaCol: "#4e6d8c",
  kurtaPattern: "check",
  dhotiCol: "#705b46",
  dhotiType: "pajama",
  apronCol: "#8f5f36",
  headwear: { t: "pagdi", color: "#c9b38c", stripe: "#6e4e2a" },
  mustache: { color: "#261b15", style: "thick" },
  seed: 41,
};

/** Debtors' Prison Guard — charcoal-slate wool coat, dark uniform cap, stout trim mustache */
export const GUARD: CharStyle3D = {
  id: "guard",
  height: 1.05,
  skinCol: "#d4a17e",
  kurtaCol: "#303b4d",
  kurtaPattern: "tweed",
  dhotiCol: "#272f3d",
  dhotiType: "trousers",
  vestCol: "#1d2430",
  headwear: { t: "cap", color: "#252e3d" },
  mustache: { color: "#362c28", style: "handlebar" },
  seed: 53,
};

/** Calcutta Ghat Chaiwala — terracotta plaid kurta, crimson cotton vest, cream apron, ochre-gold pagdi */
export const CHAIWALA: CharStyle3D = {
  id: "chaiwala",
  height: 0.96,
  skinCol: "#ba7a51",
  kurtaCol: "#d16236",
  kurtaPattern: "check",
  dhotiCol: "#e6dcc8",
  dhotiType: "dhoti",
  vestCol: "#8f2720",
  vestPattern: "plain",
  apronCol: "#d9c6a3",
  headwear: { t: "pagdi", color: "#e3b856", stripe: "#85281c" },
  mustache: { color: "#211612", style: "thick" },
  seed: 61,
};

/** Calcutta Bystander A — emerald brocade bandi over ivory kurta, cream dhoti */
export const CROWD_A: CharStyle3D = {
  id: "crowd_a",
  height: 1.01,
  skinCol: "#c2845b",
  kurtaCol: "#f0e8d6",
  kurtaPattern: "plain",
  dhotiCol: "#ebe0cb",
  dhotiType: "dhoti",
  vestCol: "#22664a",
  vestPattern: "brocade",
  headwear: { t: "pagdi", color: "#d64833", stripe: "#f0cc75" },
  mustache: { color: "#231814", style: "trim" },
  seed: 71,
};

/** Calcutta Bystander B — royal blue check kurta, tan waistcoat, neat black hair */
export const CROWD_B: CharStyle3D = {
  id: "crowd_b",
  height: 0.98,
  skinCol: "#c98b62",
  kurtaCol: "#34598c",
  kurtaPattern: "check",
  dhotiCol: "#e4dbc7",
  dhotiType: "dhoti",
  vestCol: "#8c5c32",
  vestPattern: "tweed",
  headwear: { t: "hair", color: "#241915" },
  mustache: { color: "#241915", style: "handlebar" },
  beard: true,
  seed: 83,
};
