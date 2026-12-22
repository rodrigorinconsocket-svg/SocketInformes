/**
 * Cliente para la API dinámica de reportes de Trackman.
 *
 * Trackman expone un endpoint público (sin autenticación) detrás de los enlaces
 * `https://web-dynamic-reports.trackmangolf.com/?r=<reportId>&...`.
 * Con sólo el `reportId` (UUID tras el parámetro `r=`) obtenemos todos los datos
 * crudos de la sesión en JSON.
 */

const TRACKMAN_API =
  "https://golf-player-activities.trackmangolf.com/api/reports/getreport";

export interface TrackmanPlayer {
  Id: string;
  Name: string;
  Hcp: number;
  Gender: "Male" | "Female" | string;
}

export interface TrackmanTrajectoryPoint {
  X: number;
  Y: number;
  Z: number;
}

export interface TrackmanMeasurement {
  ClubSpeed?: number | null;
  AttackAngle?: number | null;
  ClubPath?: number | null;
  DynamicLoft?: number | null;
  FaceAngle?: number | null;
  SpinLoft?: number | null;
  FaceToPath?: number | null;
  BallSpeed?: number | null;
  SmashFactor?: number | null;
  LaunchAngle?: number | null;
  LaunchDirection?: number | null;
  SpinRate?: number | null;
  SpinAxis?: number | null;
  Curve?: number | null;
  MaxHeight?: number | null;
  Carry?: number | null;
  Total?: number | null;
  CarrySide?: number | null;
  TotalSide?: number | null;
  LandingAngle?: number | null;
  HangTime?: number | null;
  BallTrajectory?: TrackmanTrajectoryPoint[] | null;
}

export interface TrackmanImpactLocation {
  ImpactOffset?: number | null;
  ImpactHeight?: number | null;
  DynamicLie?: number | null;
}

export interface TrackmanStroke {
  Id: string;
  Time: string;
  Club: string;
  Ball?: string;
  ImpactLocation?: TrackmanImpactLocation | null;
  Measurement?: TrackmanMeasurement | null;
  NormalizedMeasurement?: TrackmanMeasurement | null;
}

export interface TrackmanStrokeGroup {
  Date: string;
  Club: string;
  Ball?: string;
  Target?: string;
  Player: TrackmanPlayer;
  Tags?: string[];
  Strokes: TrackmanStroke[];
}

export interface TrackmanReport {
  Kind: string;
  StrokeGroups: TrackmanStrokeGroup[];
}

export class TrackmanError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "TrackmanError";
  }
}

/**
 * Extrae el UUID del parámetro `r=` de una URL de reporte Trackman.
 * Acepta la URL completa, un UUID pelado, o cualquier cosa intermedia.
 */
export function extractReportId(input: string): string {
  const trimmed = input.trim();
  const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  try {
    const url = new URL(trimmed);
    const r = url.searchParams.get("r");
    if (r && uuidRegex.test(r)) return r.toLowerCase();
  } catch {
    // no es una URL válida, lo tratamos como texto suelto
  }

  const match = trimmed.match(uuidRegex);
  if (match) return match[0].toLowerCase();

  throw new TrackmanError(
    "No se ha encontrado un reportId válido en la URL. Pega el enlace completo de Trackman."
  );
}

/**
 * Llama a la API de Trackman con el reportId y devuelve el JSON crudo.
 */
export async function fetchTrackmanReport(
  reportId: string
): Promise<TrackmanReport> {
  const res = await fetch(TRACKMAN_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ReportId: reportId }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new TrackmanError(
      `Trackman respondió con status ${res.status}`,
      res.status
    );
  }

  const data = (await res.json()) as TrackmanReport;
  if (!data || !Array.isArray(data.StrokeGroups)) {
    throw new TrackmanError("La respuesta de Trackman no tiene el formato esperado.");
  }
  return data;
}

// -----------------------------------------------------------------------------
// Transformación: Trackman → modelo nuestro
// -----------------------------------------------------------------------------

export interface ParsedShot {
  club: string;
  shotIndex: number;
  time: Date | null;
  carry: number | null;
  total: number | null;
  curve: number | null;
  ballSpeed: number | null;
  clubSpeed: number | null;
  smash: number | null;
  spin: number | null;
  launchAngle: number | null;
  launchDirection: number | null;
  attackAngle: number | null;
  clubPath: number | null;
  faceToPath: number | null;
  faceAngle: number | null;
  dynamicLoft: number | null;
  spinAxis: number | null;
  landingAngle: number | null;
  maxHeight: number | null;
  hangTime: number | null;
  carrySide: number | null;
  totalSide: number | null;
  impactOffset: number | null;
  impactHeight: number | null;
  trajectory: TrackmanTrajectoryPoint[] | null;
}

export interface ParsedClub {
  club: string;
  shotCount: number;
  avgCarry: number | null;
  avgTotal: number | null;
  avgCurve: number | null;
  avgBallSpeed: number | null;
  avgClubSpeed: number | null;
  avgSmash: number | null;
  avgSpin: number | null;
  avgLaunchAngle: number | null;
  avgAttackAngle: number | null;
  avgClubPath: number | null;
  avgFaceToPath: number | null;
  stdevCarry: number | null;
  stdevTotal: number | null;
  stdevSmash: number | null;
  stdevSpin: number | null;
}

export interface ParsedReport {
  player: TrackmanPlayer;
  sessionDate: string; // YYYY-MM-DD (del StrokeGroup más temprano)
  clubs: ParsedClub[];
  shots: ParsedShot[];
  /** IDs de Trackman por club: {clubName: [measurementId, ...]} */
  measurementIdsByClub: Record<string, string[]>;
  raw: TrackmanReport;
}

// -----------------------------------------------------------------------------
// Trackman Optimizer (sus recomendaciones de launch/spin/AoA ideales)
// -----------------------------------------------------------------------------

export type OptimizerType = "low" | "medium" | "high";

export interface OptimizerRange {
  Value: number;
  Lower: number;
  Upper: number;
}

export interface OptimizerResult {
  Carry: OptimizerRange;
  Total: OptimizerRange;
  AttackAngle: OptimizerRange;
  SpinLoft: OptimizerRange;
  BallSpeed: OptimizerRange;
  LaunchAngle: OptimizerRange;
  SpinRate: OptimizerRange;
  Height: OptimizerRange;
}

export type OptimizerByClub = Record<
  string,
  Partial<Record<OptimizerType, OptimizerResult>>
>;

const TRACKMAN_OPTIMIZE =
  "https://golf-player-activities.trackmangolf.com/api/reports/Optimize";

export async function fetchTrackmanOptimizer(
  reportId: string,
  measurementIds: string[],
  type: OptimizerType
): Promise<OptimizerResult | null> {
  if (measurementIds.length === 0) return null;
  const res = await fetch(TRACKMAN_OPTIMIZE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ReportId: reportId,
      MeasurementIds: measurementIds,
      SessionIds: [],
      OptimizationType: type,
    }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as OptimizerResult;
  return data;
}

export async function fetchOptimizerForAllClubs(
  reportId: string,
  measurementIdsByClub: Record<string, string[]>
): Promise<OptimizerByClub> {
  const out: OptimizerByClub = {};
  const types: OptimizerType[] = ["low", "medium", "high"];
  await Promise.all(
    Object.entries(measurementIdsByClub).map(async ([club, ids]) => {
      if (ids.length === 0) return;
      const perType: Partial<Record<OptimizerType, OptimizerResult>> = {};
      for (const t of types) {
        try {
          const r = await fetchTrackmanOptimizer(reportId, ids, t);
          if (r) perType[t] = r;
        } catch {
          // skip errores puntuales (trayectoria no soportada para ese palo)
        }
      }
      if (Object.keys(perType).length > 0) out[club] = perType;
    })
  );
  return out;
}

const toNum = (v: number | null | undefined): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

// Trackman devuelve velocidades en m/s. Trackman UI muestra mph.
const MPS_TO_MPH = 2.2369362920544;
const toMph = (v: number | null | undefined): number | null => {
  const n = toNum(v);
  return n === null ? null : n * MPS_TO_MPH;
};

function mean(values: Array<number | null>): number | null {
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function stdev(values: Array<number | null>): number | null {
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length < 2) return null;
  const m = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance =
    nums.reduce((a, b) => a + (b - m) ** 2, 0) / (nums.length - 1);
  return Math.sqrt(variance);
}

export function parseTrackmanReport(report: TrackmanReport): ParsedReport {
  if (!report.StrokeGroups.length) {
    throw new TrackmanError("El reporte no contiene tiros.");
  }

  const player = report.StrokeGroups[0].Player;
  const sessionDate = report.StrokeGroups
    .map((g) => g.Date)
    .sort()[0];

  const clubs: ParsedClub[] = [];
  const shots: ParsedShot[] = [];
  const measurementIdsByClub: Record<string, string[]> = {};

  for (const group of report.StrokeGroups) {
    const club = group.Club;
    const groupShots: ParsedShot[] = [];
    measurementIdsByClub[club] = group.Strokes.map((s) => s.Id);

    group.Strokes.forEach((stroke, i) => {
      // usar NormalizedMeasurement si está disponible (valores corregidos a 25°C, nivel del mar)
      const m = stroke.NormalizedMeasurement ?? stroke.Measurement ?? null;
      const impact = stroke.ImpactLocation ?? null;
      const parsed: ParsedShot = {
        club,
        shotIndex: i + 1,
        time: stroke.Time ? new Date(stroke.Time) : null,
        carry: toNum(m?.Carry),
        total: toNum(m?.Total),
        curve: toNum(m?.Curve),
        ballSpeed: toMph(m?.BallSpeed),
        clubSpeed: toMph(m?.ClubSpeed),
        smash: toNum(m?.SmashFactor),
        spin: toNum(m?.SpinRate),
        launchAngle: toNum(m?.LaunchAngle),
        launchDirection: toNum(m?.LaunchDirection),
        attackAngle: toNum(m?.AttackAngle),
        clubPath: toNum(m?.ClubPath),
        faceToPath: toNum(m?.FaceToPath),
        faceAngle: toNum(m?.FaceAngle),
        dynamicLoft: toNum(m?.DynamicLoft),
        spinAxis: toNum(m?.SpinAxis),
        landingAngle: toNum(m?.LandingAngle),
        maxHeight: toNum(m?.MaxHeight),
        hangTime: toNum(m?.HangTime),
        carrySide: toNum(m?.CarrySide),
        totalSide: toNum(m?.TotalSide),
        impactOffset: toNum(impact?.ImpactOffset),
        impactHeight: toNum(impact?.ImpactHeight),
        trajectory: m?.BallTrajectory ?? null,
      };
      groupShots.push(parsed);
      shots.push(parsed);
    });

    clubs.push({
      club,
      shotCount: groupShots.length,
      avgCarry: mean(groupShots.map((s) => s.carry)),
      avgTotal: mean(groupShots.map((s) => s.total)),
      avgCurve: mean(groupShots.map((s) => s.curve)),
      avgBallSpeed: mean(groupShots.map((s) => s.ballSpeed)),
      avgClubSpeed: mean(groupShots.map((s) => s.clubSpeed)),
      avgSmash: mean(groupShots.map((s) => s.smash)),
      avgSpin: mean(groupShots.map((s) => s.spin)),
      avgLaunchAngle: mean(groupShots.map((s) => s.launchAngle)),
      avgAttackAngle: mean(groupShots.map((s) => s.attackAngle)),
      avgClubPath: mean(groupShots.map((s) => s.clubPath)),
      avgFaceToPath: mean(groupShots.map((s) => s.faceToPath)),
      stdevCarry: stdev(groupShots.map((s) => s.carry)),
      stdevTotal: stdev(groupShots.map((s) => s.total)),
      stdevSmash: stdev(groupShots.map((s) => s.smash)),
      stdevSpin: stdev(groupShots.map((s) => s.spin)),
    });
  }

  return {
    player,
    sessionDate,
    clubs,
    shots,
    measurementIdsByClub,
    raw: report,
  };
}
