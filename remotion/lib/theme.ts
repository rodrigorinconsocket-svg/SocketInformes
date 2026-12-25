export const COLORS = {
  bg: "#050a07",
  ink: "#ecfdf5",
  dim: "#a7c6b3",
  lime: "#d9f99d",
  emerald: "#10b981",
  emeraldDeep: "#0a6b43",
  warm: "#fde68a",
  magenta: "#fda4af",
};

// Fuentes que suelen existir en Chromium bundled
export const FONT_SERIF =
  "'Playfair Display', 'DM Serif Display', Georgia, 'Times New Roman', serif";
export const FONT_SANS =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

export const fmtClub = (club: string): string => {
  const map: Record<string, string> = {
    Driver: "Driver",
    "3Wood": "Madera 3",
    "5Wood": "Madera 5",
    "3Hybrid": "Híbrido 3",
    "4Hybrid": "Híbrido 4",
    "3Iron": "Hierro 3",
    "4Iron": "Hierro 4",
    "5Iron": "Hierro 5",
    "6Iron": "Hierro 6",
    "7Iron": "Hierro 7",
    "8Iron": "Hierro 8",
    "9Iron": "Hierro 9",
    PitchingWedge: "PW",
    GapWedge: "GW",
    SandWedge: "SW",
    LobWedge: "LW",
    Putter: "Putter",
  };
  return map[club] ?? club;
};
