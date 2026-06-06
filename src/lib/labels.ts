export type GearKey = "pad" | "glove";

/** Zones that stay on the product but are never customizable (always default colour). */
export const EXCLUDED_LAYER_IDS = new Set<string>([
  "TOP_4_FINGER",
  "TOP_4_FINGER-2",
]);

/** The zone that receives an uploaded team logo, per gear. */
export const LOGO_TARGET: Record<GearKey, string> = {
  glove: "LOGO_BOX_SIDE_PANNEL",
  pad: "FRONT_LOGO_PATCH",
};

/** Curated, human-friendly names so the UI never shows raw SVG ids. */
export const LAYER_LABELS: Record<string, string> = {
  // Pads
  PIPING: "Outer Piping",
  "PIPING-2": "Inner Piping",
  INSTEP: "Instep",
  KNEE_BOLSTER: "Knee Bolster",
  BOTTOM_STRAP: "Bottom Strap",
  MID_STRAP: "Mid Strap",
  TOP_STRAP: "Top Strap",
  BARS: "Vertical Bars",
  SIDE_WINGS: "Side Wings",
  KNEE_ROLL: "Knee Roll",
  FRONT_LOGO_PATCH: "Front Logo Patch",
  TOPI: "Top Cap",
  GEL_TECH: "Gel Tech Badge",
  SHIN_PADDING: "Shin Padding",
  // Gloves
  WRIST_BAND: "Wrist Band",
  PALM: "Palm",
  LEFT_HAND_THUMB: "Thumb",
  THUMB_PIECES: "Thumb Pieces",
  THUMB_HEAD: "Thumb Head",
  BACK_FINGER: "Back Finger",
  LOGO_BOX_SIDE_PANNEL: "Logo Box Side Panel",
  PANNEL: "Side Panel",
  FOURTH_FINGER: "Fourth Finger",
  THIRD_FINGER: "Third Finger",
  SECOND_FINGER: "Second Finger",
  FIRST_FINGER: "First Finger",
};

export function labelFor(id: string, fallback: string): string {
  return LAYER_LABELS[id] ?? fallback;
}

/** Logical groupings shown as sections in the panel (controls the order too). */
export const GROUPS: Record<GearKey, { title: string; ids: string[] }[]> = {
  pad: [
    {
      title: "Body & Padding",
      ids: ["INSTEP", "KNEE_BOLSTER", "SHIN_PADDING", "KNEE_ROLL", "SIDE_WINGS", "BARS"],
    },
    { title: "Straps", ids: ["TOP_STRAP", "MID_STRAP", "BOTTOM_STRAP"] },
    {
      title: "Trims & Branding",
      ids: ["PIPING", "PIPING-2", "TOPI", "GEL_TECH", "FRONT_LOGO_PATCH"],
    },
  ],
  glove: [
    {
      title: "Fingers",
      ids: ["FIRST_FINGER", "SECOND_FINGER", "THIRD_FINGER", "FOURTH_FINGER", "BACK_FINGER"],
    },
    {
      title: "Hand & Palm",
      ids: ["PALM", "LEFT_HAND_THUMB", "THUMB_HEAD", "THUMB_PIECES", "WRIST_BAND"],
    },
    { title: "Panels & Branding", ids: ["PANNEL", "LOGO_BOX_SIDE_PANNEL"] },
  ],
};
