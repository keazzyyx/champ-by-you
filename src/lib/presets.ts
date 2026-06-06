import type { GearKey } from "./labels";

type Role = "primary" | "secondary" | "accent" | "trim" | "dark" | "light";

/** Maps each editable zone to a semantic role so a small palette can theme the whole product. */
const ROLES: Record<GearKey, Record<string, Role>> = {
  pad: {
    INSTEP: "primary",
    KNEE_BOLSTER: "secondary",
    SHIN_PADDING: "dark",
    KNEE_ROLL: "light",
    SIDE_WINGS: "accent",
    BARS: "dark",
    TOP_STRAP: "secondary",
    MID_STRAP: "secondary",
    BOTTOM_STRAP: "accent",
    PIPING: "trim",
    "PIPING-2": "dark",
    TOPI: "accent",
    GEL_TECH: "light",
    FRONT_LOGO_PATCH: "accent",
  },
  glove: {
    FIRST_FINGER: "primary",
    SECOND_FINGER: "secondary",
    THIRD_FINGER: "primary",
    FOURTH_FINGER: "secondary",
    BACK_FINGER: "dark",
    PALM: "light",
    LEFT_HAND_THUMB: "light",
    THUMB_HEAD: "light",
    THUMB_PIECES: "accent",
    WRIST_BAND: "secondary",
    PANNEL: "dark",
    LOGO_BOX_SIDE_PANNEL: "accent",
  },
};

export interface Preset {
  id: string;
  name: string;
  description: string;
  palette: Record<Role, string>;
  /** Up to four chips for the preview swatch. */
  swatch: string[];
}

export const PRESETS: Preset[] = [
  {
    id: "traditional-white",
    name: "Traditional White",
    description: "Classic match-day whites",
    palette: {
      primary: "#FFFFFF",
      secondary: "#EDEEF0",
      light: "#FFFFFF",
      dark: "#1F2937",
      accent: "#C0202F",
      trim: "#9CA3AF",
    },
    swatch: ["#FFFFFF", "#EDEEF0", "#C0202F", "#1F2937"],
  },
  {
    id: "champ-pro-blue",
    name: "CHAMP Pro Blue",
    description: "Bold tournament blue",
    palette: {
      primary: "#1E3A8A",
      secondary: "#2563EB",
      light: "#FFFFFF",
      dark: "#0B1220",
      accent: "#38BDF8",
      trim: "#93C5FD",
    },
    swatch: ["#1E3A8A", "#2563EB", "#38BDF8", "#0B1220"],
  },
  {
    id: "black-gold-elite",
    name: "Black Gold Elite",
    description: "Premium blackout with gold",
    palette: {
      primary: "#0A0A0A",
      secondary: "#1C1C1C",
      light: "#2A2A2A",
      dark: "#000000",
      accent: "#D4AF37",
      trim: "#B8860B",
    },
    swatch: ["#0A0A0A", "#1C1C1C", "#D4AF37", "#B8860B"],
  },
  {
    id: "royal-champs",
    name: "Royal Champs",
    description: "Regal purple & amber",
    palette: {
      primary: "#4C1D95",
      secondary: "#6D28D9",
      light: "#EDE9FE",
      dark: "#2E1065",
      accent: "#F59E0B",
      trim: "#C4B5FD",
    },
    swatch: ["#4C1D95", "#6D28D9", "#F59E0B", "#EDE9FE"],
  },
  {
    id: "test-series",
    name: "Test Series Edition",
    description: "Heritage green & gold",
    palette: {
      primary: "#006A4E",
      secondary: "#0E8A66",
      light: "#F4FBF8",
      dark: "#043A2B",
      accent: "#FACC15",
      trim: "#A7F3D0",
    },
    swatch: ["#006A4E", "#0E8A66", "#FACC15", "#043A2B"],
  },
];

/** Resolve a preset into a concrete id→hex map for the given gear's editable zones. */
export function buildPresetColors(
  gear: GearKey,
  preset: Preset,
  layerIds: string[]
): Record<string, string> {
  const roles = ROLES[gear];
  const out: Record<string, string> = {};
  for (const id of layerIds) {
    const role = roles[id] ?? "primary";
    out[id] = preset.palette[role];
  }
  return out;
}
