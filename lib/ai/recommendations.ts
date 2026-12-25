import Groq from "groq-sdk";
import { fmtNum } from "@/lib/format";
import {
  staticLoftFor,
  curveInterpretation,
} from "@/lib/pdf/club-reference";
import type { ClubMetrics } from "@/lib/comparison";
import type { OptimizerByClub, OptimizerResult } from "@/lib/trackman";

export interface RecommendationExercise {
  title: string;
  description: string;
  how_often: string;
}

export interface MetricTarget {
  metric: string;
  current: string;
  target: string;
  why: string;
}

export interface RecommendationPayload {
  summary: string;
  diagnosis: string;
  exercises: RecommendationExercise[];
  metric_targets: MetricTarget[];
  coach_script: string;
}

export interface ShotRow {
  index: number;
  carry: number | null;
  total: number | null;
  curve: number | null;
  clubSpeed: number | null;
  ballSpeed: number | null;
  smash: number | null;
  spin: number | null;
  launchAngle: number | null;
  attackAngle: number | null;
  clubPath: number | null;
  faceAngle: number | null;
  faceToPath: number | null;
  dynamicLoft: number | null;
  impactOffset: number | null;
  impactHeight: number | null;
}

export interface GenerateInput {
  goal: string;
  studentName: string;
  studentHcp: number | null;
  studentLevel: string | null;
  sessionDate: string;
  focus: string | null;
  notes: string | null;
  clubs: Array<
    ClubMetrics & {
      avgDynamicLoft?: number | null;
      impactCenteredPct?: number | null;
    }
  >;
  shotsByClub: Record<string, ShotRow[]>;
  optimizer?: OptimizerByClub | null;
  previousSummary?: string | null;
}

export interface GenerateResult {
  payload: RecommendationPayload;
  model: string;
  rawResponse: unknown;
}

const SYSTEM_PROMPT = `Eres {{COACH}}, un coach de golf experto en Trackman. Hablas DIRECTAMENTE al alumno (de tú), en primera persona del plural cuando os une ("hoy hemos trabajado…", "nos ha dado", "te propongo"). Español neutro, cercano, directo, sin corporativo. NUNCA te refieres al alumno en tercera persona.

Respondes SIEMPRE con la función save_recommendation.

REGLAS NO NEGOCIABLES:
1. SÓLO usas los datos numéricos que te doy. NUNCA inventes cifras, palos, o patrones que no aparezcan abajo.
2. Si un campo es "—" o falta, dilo explícitamente en el diagnóstico en lugar de suponer.
3. Si Trackman proporciona OPTIMIZER (recomendación propia de launch/spin/AoA ideal), úsala como referencia de los valores objetivo. NO inventes rangos tour genéricos si tienes optimizer.
4. Respeta las convenciones de signo de Trackman para diestros:
   - Curve > 0 = bola curva a la DERECHA (fade/slice).
   - Curve < 0 = bola curva a la IZQUIERDA (draw/hook).
   - Face to Path > 0 = cara abierta al path → fade/slice.
   - Face to Path < 0 = cara cerrada al path → draw/hook.
   - Club Path > 0 = in-to-out. Club Path < 0 = out-to-in.
   - Face Angle > 0 = abierta al objetivo. Face Angle < 0 = cerrada.
5. Diagnóstico basado en el patrón REAL de la sesión. Si los Curve son todos negativos, el alumno DRAW/HOOK — NUNCA digas slice.
6. Ejercicios específicos: nombra la métrica Trackman que trabajan y el valor objetivo numérico (si optimizer existe, usa su rango).
7. El coach_script es un guion para GRABAR UN VÍDEO: prosa fluida en primera persona, 45-75 segundos leído a ritmo tranquilo (≈120-180 palabras), hablando al alumno. Empieza saludando por su nombre, mencionas 1-2 datos destacados citando cifras concretas, 1-2 insights técnicos (face/path/impacto/loft), el objetivo principal, y cierras con ánimo. Sin bullets, sin títulos, sin asteriscos, sin saltos de línea para enumerar: SOLO PROSA.`;

const RECOMMENDATION_TOOL = {
  type: "function" as const,
  function: {
    name: "save_recommendation",
    description:
      "Devuelve la recomendación estructurada basada en los datos reales de Trackman y el objetivo.",
    parameters: {
      type: "object",
      properties: {
        summary: {
          type: "string",
          description:
            "Resumen de 1-2 frases con la conclusión principal y la prioridad.",
        },
        diagnosis: {
          type: "string",
          description:
            "2-5 frases interpretando el patrón de la sesión con cifras REALES (carry medio, curve medio y dirección, face→path, spin, AoA). Si Trackman da optimizer, menciona el gap entre lo medido y el objetivo de optimizer.",
        },
        exercises: {
          type: "array",
          minItems: 2,
          maxItems: 4,
          description: "Ejercicios concretos para la próxima semana.",
          items: {
            type: "object",
            properties: {
              title: {
                type: "string",
                description:
                  "Nombre corto del ejercicio (menos de 60 caracteres).",
              },
              description: {
                type: "string",
                description:
                  "Cómo hacerlo, paso a paso, en 2-4 frases. Específico para los datos actuales. Menciona la métrica Trackman que trabaja.",
              },
              how_often: {
                type: "string",
                description:
                  "Frecuencia y duración (ej. '3 sesiones de 15 min esta semana').",
              },
            },
            required: ["title", "description", "how_often"],
          },
        },
        metric_targets: {
          type: "array",
          minItems: 1,
          maxItems: 6,
          description:
            "Métricas Trackman concretas a mover y hacia dónde. Si optimizer tiene valor para ese palo/métrica, usa su rango exacto.",
          items: {
            type: "object",
            properties: {
              metric: {
                type: "string",
                description:
                  "Nombre específico (ej. 'Club Speed Driver', 'Face→Path 7-Iron').",
              },
              current: {
                type: "string",
                description: "Valor actual (con unidad). Ej: '106.1 mph'.",
              },
              target: {
                type: "string",
                description:
                  "Objetivo (con unidad). Si optimizer existe para esa métrica/palo, usa su rango Lower-Upper.",
              },
              why: {
                type: "string",
                description:
                  "1 frase sobre por qué este objetivo ayuda al goal.",
              },
            },
            required: ["metric", "current", "target", "why"],
          },
        },
        coach_script: {
          type: "string",
          description:
            "Guion para grabar un vídeo de 45-75 segundos narrado por el coach, en primera persona hablando directamente al alumno (tú). SOLO PROSA FLUIDA, sin bullets, títulos, asteriscos ni saltos para enumerar. Empieza saludando al alumno por su nombre, menciona 1-2 datos destacados citando cifras concretas, 1-2 insights técnicos (face/path/impacto/loft), introduce el objetivo principal, y cierra con ánimo. ~120-180 palabras.",
        },
      },
      required: [
        "summary",
        "diagnosis",
        "exercises",
        "metric_targets",
        "coach_script",
      ],
    },
  },
};

function formatRange(r: OptimizerResult[keyof OptimizerResult]): string {
  return `${r.Value.toFixed(1)} (rango ${r.Lower.toFixed(1)}-${r.Upper.toFixed(1)})`;
}

function formatClubBlock(
  c: GenerateInput["clubs"][number],
  shots: ShotRow[],
  optimizer: Partial<Record<string, OptimizerResult>> | undefined
): string {
  const stat = staticLoftFor(c.club);
  const curves = shots
    .map((s) => s.curve)
    .filter((v): v is number => typeof v === "number");
  const leftCount = curves.filter((v) => v < -1).length;
  const rightCount = curves.filter((v) => v > 1).length;
  const straightCount = curves.length - leftCount - rightCount;

  const lines: string[] = [];
  lines.push(`===== ${c.club} (${c.shotCount} tiros) =====`);
  lines.push(
    `PROMEDIOS: carry ${fmtNum(c.avgCarry)} m · total ${fmtNum(
      c.avgTotal
    )} m · curve ${fmtNum(c.avgCurve)} m · club speed ${fmtNum(
      c.avgClubSpeed
    )} mph · ball speed ${fmtNum(c.avgBallSpeed)} mph · smash ${fmtNum(
      c.avgSmash,
      2
    )} · spin ${fmtNum(c.avgSpin, 0)} rpm · launch ${fmtNum(
      c.avgLaunchAngle
    )}° · AoA ${fmtNum(c.avgAttackAngle)}° · club path ${fmtNum(
      c.avgClubPath
    )}° · face→path ${fmtNum(c.avgFaceToPath)}°`
  );

  if (c.avgDynamicLoft !== undefined && c.avgDynamicLoft !== null) {
    lines.push(
      `DYNAMIC LOFT medio ${fmtNum(c.avgDynamicLoft)}° (estático típico ${
        stat ?? "—"
      }° → delofting ${
        stat ? fmtNum(c.avgDynamicLoft - stat, 1) + "°" : "—"
      })`
    );
  }
  if (c.impactCenteredPct !== undefined && c.impactCenteredPct !== null) {
    lines.push(`IMPACTOS CENTRADOS: ${c.impactCenteredPct}%`);
  }

  // patrón real de curva
  if (curves.length > 0) {
    lines.push(
      `PATRÓN DE CURVA (Trackman): ${leftCount}/${curves.length} tiros a la IZQUIERDA (draw/hook), ${rightCount} a la DERECHA (fade/slice), ${straightCount} rectos. Curve medio ${fmtNum(
        c.avgCurve
      )} m → ${curveInterpretation(c.avgCurve)}.`
    );
  }

  // optimizer de Trackman
  if (optimizer && Object.keys(optimizer).length > 0) {
    lines.push("OPTIMIZER TRACKMAN (valores IDEALES por trayectoria):");
    for (const [type, opt] of Object.entries(optimizer)) {
      if (!opt) continue;
      lines.push(
        `  · ${type}: carry ${formatRange(opt.Carry)} m · AoA ${formatRange(
          opt.AttackAngle
        )}° · launch ${formatRange(opt.LaunchAngle)}° · spin ${formatRange(
          opt.SpinRate
        )} rpm · spin loft ${formatRange(
          opt.SpinLoft
        )}° · altura ${formatRange(opt.Height)} m`
      );
    }
  }

  // shot-by-shot para patrones
  if (shots.length > 0) {
    lines.push("TIRO A TIRO (curve en m, el resto en sus unidades):");
    for (const s of shots) {
      lines.push(
        `  #${s.index}: carry ${fmtNum(s.carry)} · curve ${fmtNum(
          s.curve
        )} · face ${fmtNum(s.faceAngle, 1)}° · path ${fmtNum(
          s.clubPath,
          1
        )}° · F→P ${fmtNum(s.faceToPath, 1)}° · AoA ${fmtNum(
          s.attackAngle,
          1
        )}° · d-loft ${fmtNum(s.dynamicLoft, 1)}° · smash ${fmtNum(
          s.smash,
          2
        )} · spin ${fmtNum(s.spin, 0)}`
      );
    }
  }
  return lines.join("\n");
}

function buildUserPrompt(input: GenerateInput): string {
  const lines: string[] = [];
  lines.push(`OBJETIVO DEL INFORME: ${input.goal}`);
  lines.push("");
  lines.push(
    `ALUMNO: ${input.studentName}${
      input.studentHcp !== null && input.studentHcp !== undefined
        ? ` · HCP ${input.studentHcp}`
        : ""
    }${input.studentLevel ? ` · Nivel ${input.studentLevel}` : ""}`
  );
  lines.push(`FECHA DE LA SESIÓN: ${input.sessionDate}`);
  if (input.focus) lines.push(`FOCO DECLARADO: ${input.focus}`);
  if (input.notes) lines.push(`NOTAS COACH: ${input.notes}`);
  lines.push("");
  lines.push("===== DATOS TRACKMAN DE LA SESIÓN =====");
  for (const c of input.clubs) {
    const shots = input.shotsByClub[c.club] ?? [];
    const opt = input.optimizer?.[c.club];
    lines.push("");
    lines.push(formatClubBlock(c, shots, opt));
  }
  if (input.previousSummary) {
    lines.push("");
    lines.push(`CONTEXTO SESIÓN ANTERIOR: ${input.previousSummary}`);
  }
  lines.push("");
  lines.push(
    "Devuelve recomendación usando save_recommendation. Diagnóstico y ejercicios deben basarse ESTRICTAMENTE en las cifras arriba. Si el patrón de curva es a la izquierda, habla de draw/hook; si Optimizer sugiere AoA -5.8° para low trajectory y el actual es -3.6°, díselo con esos números."
  );
  return lines.join("\n");
}

export async function generateRecommendation(
  input: GenerateInput
): Promise<GenerateResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Falta GROQ_API_KEY en .env.local. Añade tu API key de Groq para generar recomendaciones."
    );
  }
  const client = new Groq({ apiKey });
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

  const coachName = process.env.COACH_NAME || "Rodrigo";
  const systemPrompt = SYSTEM_PROMPT.replace("{{COACH}}", coachName);

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.35,
    max_tokens: 3000,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: buildUserPrompt(input) },
    ],
    tools: [RECOMMENDATION_TOOL],
    tool_choice: {
      type: "function",
      function: { name: "save_recommendation" },
    },
  });

  const toolCall = completion.choices[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.function?.name !== "save_recommendation") {
    throw new Error("El modelo no devolvió la recomendación esperada.");
  }
  let payload: RecommendationPayload;
  try {
    payload = JSON.parse(toolCall.function.arguments) as RecommendationPayload;
  } catch {
    throw new Error("No se pudo parsear la respuesta del modelo.");
  }
  return { payload, model, rawResponse: completion };
}
