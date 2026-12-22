import type { ReactElement } from "react";
import { SessionReport, type SessionReportData } from "./SessionReport";
import {
  FacePathReport,
  ImpactReport,
  LoftReport,
  DriverReport,
  CompareReport,
  RecommendationReport,
} from "./templates";

export type PdfTemplateKey =
  | "full"
  | "face-path"
  | "impact"
  | "loft"
  | "driver"
  | "compare"
  | "recommendation";

export interface PdfTemplateInfo {
  key: PdfTemplateKey;
  label: string;
  description: string;
  recommended?: boolean;
  slug: string; // para incluir en el filename
  render: (data: SessionReportData) => ReactElement;
}

export const PDF_TEMPLATES: Record<PdfTemplateKey, PdfTemplateInfo> = {
  full: {
    key: "full",
    label: "Completo",
    description:
      "Todo el detalle: portada, cada palo con datos clave, loft, impacto, dispersión estilo campo y tabla de tiros.",
    recommended: true,
    slug: "completo",
    render: (data) => <SessionReport data={data} />,
  },
  "face-path": {
    key: "face-path",
    label: "Face & Path",
    description:
      "Enfoque en Face Angle, Club Path y Face to Path: la primera causa de curva de la bola.",
    slug: "face-path",
    render: (data) => <FacePathReport data={data} />,
  },
  impact: {
    key: "impact",
    label: "Impacto en la cara",
    description:
      "Dónde cae la bola en la cara del palo: visual completa, por palo y tiro a tiro (talón/punta/alto/bajo).",
    slug: "impacto",
    render: (data) => <ImpactReport data={data} />,
  },
  loft: {
    key: "loft",
    label: "Loft dinámico vs estático",
    description:
      "Delofting por palo comparado con el loft de fábrica, con el detalle de cada tiro.",
    slug: "loft",
    render: (data) => <LoftReport data={data} />,
  },
  driver: {
    key: "driver",
    label: "Zoom en Driver",
    description:
      "Un informe específico sólo del Driver con todo lo que importa: cara, path, impacto, loft y dispersión.",
    slug: "driver",
    render: (data) => <DriverReport data={data} />,
  },
  compare: {
    key: "compare",
    label: "Comparativa con anterior",
    description:
      "Esta sesión vs. la sesión anterior del mismo alumno, con delta por métrica y por palo.",
    slug: "comparativa",
    render: (data) => <CompareReport data={data} />,
  },
  recommendation: {
    key: "recommendation",
    label: "Recomendación (IA)",
    description:
      "Diagnóstico, ejercicios y objetivos de métrica basados en los datos reales de la sesión y un objetivo que tú eliges.",
    slug: "recomendacion",
    render: (data) => <RecommendationReport data={data} />,
  },
};

export function listTemplates(): PdfTemplateInfo[] {
  return Object.values(PDF_TEMPLATES);
}

export function resolveTemplate(
  key: string | null | undefined
): PdfTemplateInfo {
  if (key && key in PDF_TEMPLATES) {
    return PDF_TEMPLATES[key as PdfTemplateKey];
  }
  return PDF_TEMPLATES.full;
}

/**
 * Sugerencia de plantilla basada en el foco escrito por el coach.
 */
export function recommendFromFocus(focus: string | null | undefined): PdfTemplateKey[] {
  if (!focus) return ["full"];
  const t = focus.toLowerCase();
  const recs: PdfTemplateKey[] = [];
  if (/(driver)/.test(t)) recs.push("driver");
  if (/(path|cara|face|slice|hook|draw|fade|curv)/.test(t))
    recs.push("face-path");
  if (/(impacto|centrado|centro|golpeo|toe|talón|talon|punta)/.test(t))
    recs.push("impact");
  if (/(loft|delofting|manos adelante|forward press)/.test(t))
    recs.push("loft");
  if (recs.length === 0) recs.push("full");
  return recs;
}
