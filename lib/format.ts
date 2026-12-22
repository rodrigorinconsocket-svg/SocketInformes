export function fmtNum(
  value: number | null | undefined,
  digits = 1
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(digits);
}

export function fmtDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtClub(club: string): string {
  if (!club) return "—";
  // "7Iron" → "Hierro 7", "Driver" → "Driver", "PitchingWedge" → "PW"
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
}
