/**
 * Lofts estáticos "típicos" por palo. Son referencias de fabricación estándar
 * (pueden variar 1-2° según fabricante), usados para comparar con el loft
 * dinámico medido por Trackman en cada tiro.
 */
export const STATIC_LOFT_DEG: Record<string, number> = {
  Driver: 10.5,
  "3Wood": 15,
  "5Wood": 18,
  "7Wood": 21,
  "2Hybrid": 17,
  "3Hybrid": 19,
  "4Hybrid": 22,
  "5Hybrid": 25,
  "2Iron": 18,
  "3Iron": 21,
  "4Iron": 24,
  "5Iron": 27,
  "6Iron": 31,
  "7Iron": 34,
  "8Iron": 38,
  "9Iron": 42,
  PitchingWedge: 46,
  GapWedge: 50,
  SandWedge: 54,
  LobWedge: 58,
};

export function staticLoftFor(club: string): number | null {
  return STATIC_LOFT_DEG[club] ?? null;
}

/**
 * Tipo de palo para decidir anchura de cara en la visualización de impacto
 * (los drivers son mucho más anchos que los hierros).
 */
export type ClubFaceDims = { widthMm: number; heightMm: number };

export function faceDimensionsFor(club: string): ClubFaceDims {
  if (club === "Driver") return { widthMm: 120, heightMm: 60 };
  if (/Wood|Hybrid/i.test(club)) return { widthMm: 100, heightMm: 55 };
  if (/Wedge/i.test(club)) return { widthMm: 80, heightMm: 55 };
  if (/Iron/i.test(club)) return { widthMm: 85, heightMm: 55 };
  if (club === "Putter") return { widthMm: 110, heightMm: 35 };
  return { widthMm: 90, heightMm: 55 };
}

/**
 * Trackman (diestros): Face→Path positivo = cara abierta al path = bola a la
 * DERECHA (fade/slice). Negativo = cara cerrada al path = bola a la IZQUIERDA
 * (draw/hook).
 */
export function faceToPathInterpretation(faceToPath: number | null): string {
  if (faceToPath === null) return "—";
  const a = Math.abs(faceToPath);
  if (a < 1) return "Neutro";
  if (faceToPath > 0) return a < 3 ? "Fade suave" : "Fade/Slice";
  return a < 3 ? "Draw suave" : "Draw/Hook";
}

/**
 * Trackman: Curve positivo = bola curva a la DERECHA (fade/slice para diestros).
 * Negativo = bola curva a la IZQUIERDA (draw/hook).
 */
export function curveInterpretation(curve: number | null): string {
  if (curve === null) return "—";
  const a = Math.abs(curve);
  if (a < 3) return "Recto o curva muy leve";
  if (curve > 0) return a < 10 ? "Fade (derecha)" : "Slice fuerte (derecha)";
  return a < 10 ? "Draw (izquierda)" : "Hook fuerte (izquierda)";
}

export function pathDirection(path: number | null): string {
  if (path === null) return "—";
  const a = Math.abs(path);
  if (a < 0.5) return "Recto";
  return path > 0 ? "A dentro (in-to-out)" : "A fuera (out-to-in)";
}

export function faceDirection(face: number | null): string {
  if (face === null) return "—";
  const a = Math.abs(face);
  if (a < 0.5) return "Cuadrada";
  return face > 0 ? "Abierta" : "Cerrada";
}
