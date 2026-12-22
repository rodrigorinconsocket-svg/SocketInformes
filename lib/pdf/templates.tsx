import {
  Document,
  Page,
  Text,
  View,
  Svg,
  Circle,
  Line,
  G,
  Text as SvgText,
} from "@react-pdf/renderer";
import { styles, colors } from "./styles";
import { fmtClub, fmtDate, fmtNum } from "@/lib/format";
import {
  staticLoftFor,
  faceDirection,
  pathDirection,
  faceToPathInterpretation,
} from "./club-reference";
import {
  BrandBadge,
  Footer,
  KeyStat,
  LoftComparison,
  ImpactFace,
  GolfCourseDispersion,
  meanOrNull,
  type PdfClub,
  type PdfShot,
  type SessionReportData,
} from "./SessionReport";

// ---------------------------------------------------------------------------
// Bloque de portada común reducido para plantillas focalizadas
// ---------------------------------------------------------------------------

function FocusCover({
  data,
  focusTitle,
  focusSubtitle,
}: {
  data: SessionReportData;
  focusTitle: string;
  focusSubtitle: string;
}) {
  return (
    <View>
      <View style={styles.coverHeader}>
        <BrandBadge coachName={data.coachName} />
        <Text style={{ fontSize: 9, color: colors.muted }}>
          {fmtDate(data.generatedAt)}
        </Text>
      </View>

      <Text style={styles.coverEyebrow}>
        Sesión #{data.sessionNumber} · {fmtDate(data.sessionDate)}
      </Text>
      <Text style={styles.coverTitle}>{data.studentName}</Text>
      <Text style={styles.coverSub}>
        {data.hcp !== null && data.hcp !== undefined
          ? `HCP ${data.hcp} · `
          : ""}
        {data.clubs.length}{" "}
        {data.clubs.length === 1 ? "palo trabajado" : "palos trabajados"}
      </Text>

      {data.focus && (
        <View style={styles.focusBox}>
          <Text style={styles.focusLabel}>En qué hemos trabajado</Text>
          <Text style={styles.focusText}>{data.focus}</Text>
        </View>
      )}

      <View style={{ marginTop: 22 }}>
        <Text style={{ fontSize: 9, color: colors.muted, textTransform: "uppercase", letterSpacing: 1 }}>
          Enfoque del informe
        </Text>
        <Text style={{ fontSize: 20, fontFamily: "Helvetica-Bold", marginTop: 4, color: colors.text }}>
          {focusTitle}
        </Text>
        <Text style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>
          {focusSubtitle}
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// FACE / PATH
// ---------------------------------------------------------------------------

export function FacePathReport({ data }: { data: SessionReportData }) {
  return (
    <Document
      title={`Face & Path - sesion ${data.sessionNumber} - ${data.studentName}`}
      author={data.coachName}
    >
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FocusCover
          data={data}
          focusTitle="Face Angle · Club Path · Face to Path"
          focusSubtitle="Dónde apunta la cara, por dónde entra el palo y su diferencia — la primera causa de curvatura de la bola."
        />
        <Footer coachName={data.coachName} />
      </Page>

      {data.clubs.map((c) => (
        <Page key={c.club} size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <FacePathClubSection
            club={c}
            shots={data.shotsByClub[c.club] ?? []}
            studentName={data.studentName}
            sessionNumber={data.sessionNumber}
          />
          <Footer coachName={data.coachName} />
        </Page>
      ))}
    </Document>
  );
}

function FacePathClubSection({
  club,
  shots,
  studentName,
  sessionNumber,
}: {
  club: PdfClub;
  shots: PdfShot[];
  studentName: string;
  sessionNumber: number;
}) {
  const meanFace = meanOrNull(shots.map((s) => s.faceAngle));
  const meanPath = meanOrNull(shots.map((s) => s.clubPath));
  const meanF2P = meanOrNull(shots.map((s) => s.faceToPath));

  return (
    <View>
      <View style={styles.coverHeader}>
        <Text style={styles.coverEyebrow}>
          {studentName} · Sesión #{sessionNumber}
        </Text>
      </View>
      <View style={styles.clubHeader}>
        <Text style={styles.clubTitle}>{fmtClub(club.club)}</Text>
        <Text style={styles.clubSub}>
          {club.shotCount} {club.shotCount === 1 ? "tiro" : "tiros"}
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Datos clave</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <KeyStat
          label="Face Angle"
          main={`${fmtNum(meanFace)}°`}
          sub={faceDirection(meanFace)}
        />
        <KeyStat
          label="Club Path"
          main={`${fmtNum(meanPath)}°`}
          sub={pathDirection(meanPath)}
        />
        <KeyStat
          label="Face to Path"
          main={`${fmtNum(meanF2P)}°`}
          sub={faceToPathInterpretation(meanF2P)}
        />
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>
        Face vs Path por tiro
      </Text>
      <View
        style={{
          padding: 8,
          borderRadius: 6,
          border: `1pt solid ${colors.border}`,
          backgroundColor: colors.surface,
        }}
      >
        <FacePathScatter shots={shots} />
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>
        Tiros (ángulos en grados)
      </Text>
      <SimpleTable
        headers={["#", "Face", "Path", "F→P", "D-Loft", "Carry (m)"]}
        widths={[0.5, 1, 1, 1, 1, 1]}
        rows={shots.map((s) => [
          String(s.index),
          fmtNum(s.faceAngle, 1),
          fmtNum(s.clubPath, 1),
          fmtNum(s.faceToPath, 1),
          fmtNum(s.dynamicLoft, 1),
          fmtNum(s.carry),
        ])}
      />
    </View>
  );
}

function FacePathScatter({ shots }: { shots: PdfShot[] }) {
  const W = 500;
  const H = 240;
  const valid = shots.filter(
    (s) => s.clubPath !== null && s.faceAngle !== null
  );
  if (valid.length === 0) {
    return (
      <View style={{ height: 120, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 9, color: colors.muted }}>
          Sin datos para este gráfico.
        </Text>
      </View>
    );
  }

  const paths = valid.map((s) => s.clubPath as number);
  const faces = valid.map((s) => s.faceAngle as number);
  const maxAbs = Math.max(
    5,
    Math.max(...paths.map(Math.abs), ...faces.map(Math.abs))
  ) * 1.2;

  const padX = 36;
  const padY = 14;
  const mapX = (v: number) =>
    padX + ((v + maxAbs) / (2 * maxAbs)) * (W - 2 * padX);
  const mapY = (v: number) =>
    H - padY - ((v + maxAbs) / (2 * maxAbs)) * (H - 2 * padY);

  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {/* ejes */}
      <Line
        x1={padX}
        x2={W - padX}
        y1={mapY(0)}
        y2={mapY(0)}
        stroke={colors.border}
        strokeWidth={0.8}
      />
      <Line
        x1={mapX(0)}
        x2={mapX(0)}
        y1={padY}
        y2={H - padY}
        stroke={colors.border}
        strokeWidth={0.8}
      />
      {/* labels ejes */}
      <SvgText x={W - padX + 2} y={mapY(0) + 3} fontSize={7} fill={colors.muted}>
        Path →
      </SvgText>
      <SvgText x={mapX(0) + 3} y={padY + 7} fontSize={7} fill={colors.muted}>
        Face ↑
      </SvgText>
      <SvgText x={mapX(0) + 3} y={H - padY - 2} fontSize={7} fill={colors.muted}>
        Face ↓
      </SvgText>
      {/* banda "ideal" cuadrado (±1°) */}
      <Line
        x1={mapX(-1)}
        x2={mapX(-1)}
        y1={padY}
        y2={H - padY}
        stroke={colors.accent}
        strokeOpacity={0.3}
        strokeDasharray="2 3"
      />
      <Line
        x1={mapX(1)}
        x2={mapX(1)}
        y1={padY}
        y2={H - padY}
        stroke={colors.accent}
        strokeOpacity={0.3}
        strokeDasharray="2 3"
      />
      {/* puntos */}
      {valid.map((s) => (
        <G key={s.index}>
          <Circle
            cx={mapX(s.clubPath as number)}
            cy={mapY(s.faceAngle as number)}
            r={7}
            fill={colors.accent}
            fillOpacity={0.3}
            stroke={colors.accent}
            strokeWidth={1}
          />
          <SvgText
            x={mapX(s.clubPath as number)}
            y={mapY(s.faceAngle as number) + 3}
            fontSize={8}
            textAnchor="middle"
            fill={colors.text}
            fontFamily="Helvetica-Bold"
          >
            {String(s.index)}
          </SvgText>
        </G>
      ))}
    </Svg>
  );
}

// ---------------------------------------------------------------------------
// IMPACT
// ---------------------------------------------------------------------------

export function ImpactReport({ data }: { data: SessionReportData }) {
  return (
    <Document
      title={`Impacto - sesion ${data.sessionNumber} - ${data.studentName}`}
      author={data.coachName}
    >
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FocusCover
          data={data}
          focusTitle="Impacto centrado en la cara"
          focusSubtitle="Dónde está golpeando la bola en la cara del palo. Impactos centrados = mejor transferencia de energía y menos efecto gear."
        />
        <Footer coachName={data.coachName} />
      </Page>

      {data.clubs.map((c) => (
        <Page key={c.club} size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <ImpactClubSection
            club={c}
            shots={data.shotsByClub[c.club] ?? []}
            studentName={data.studentName}
            sessionNumber={data.sessionNumber}
          />
          <Footer coachName={data.coachName} />
        </Page>
      ))}
    </Document>
  );
}

function ImpactClubSection({
  club,
  shots,
  studentName,
  sessionNumber,
}: {
  club: PdfClub;
  shots: PdfShot[];
  studentName: string;
  sessionNumber: number;
}) {
  return (
    <View>
      <View style={styles.coverHeader}>
        <Text style={styles.coverEyebrow}>
          {studentName} · Sesión #{sessionNumber}
        </Text>
      </View>
      <View style={styles.clubHeader}>
        <Text style={styles.clubTitle}>{fmtClub(club.club)}</Text>
        <Text style={styles.clubSub}>
          {club.shotCount} {club.shotCount === 1 ? "tiro" : "tiros"}
        </Text>
      </View>

      <View style={{ marginTop: 6 }}>
        <ImpactFace club={club.club} shots={shots} />
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>
        Impacto por tiro (mm desde el centro)
      </Text>
      <SimpleTable
        headers={["#", "Horizontal", "Vertical", "Smash", "Ball Speed", "Carry"]}
        widths={[0.5, 1.2, 1.2, 0.9, 1.1, 1]}
        rows={shots.map((s) => [
          String(s.index),
          s.impactOffset !== null
            ? `${(s.impactOffset * 1000).toFixed(1)} mm ${
                s.impactOffset > 0 ? "talón" : s.impactOffset < 0 ? "punta" : ""
              }`
            : "—",
          s.impactHeight !== null
            ? `${(s.impactHeight * 1000).toFixed(1)} mm ${
                s.impactHeight > 0 ? "alto" : s.impactHeight < 0 ? "bajo" : ""
              }`
            : "—",
          fmtNum(s.smash, 2),
          `${fmtNum(s.ballSpeed)} mph`,
          `${fmtNum(s.carry)} m`,
        ])}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// LOFT
// ---------------------------------------------------------------------------

export function LoftReport({ data }: { data: SessionReportData }) {
  return (
    <Document
      title={`Loft - sesion ${data.sessionNumber} - ${data.studentName}`}
      author={data.coachName}
    >
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FocusCover
          data={data}
          focusTitle="Loft dinámico vs estático"
          focusSubtitle="Cuánto manos-adelante llegas al impacto comparado con el loft de fábrica. Clave para controlar altura de vuelo, spin y distancia."
        />
        <Footer coachName={data.coachName} />
      </Page>

      {data.clubs.map((c) => (
        <Page key={c.club} size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <LoftClubSection
            club={c}
            shots={data.shotsByClub[c.club] ?? []}
            studentName={data.studentName}
            sessionNumber={data.sessionNumber}
          />
          <Footer coachName={data.coachName} />
        </Page>
      ))}
    </Document>
  );
}

function LoftClubSection({
  club,
  shots,
  studentName,
  sessionNumber,
}: {
  club: PdfClub;
  shots: PdfShot[];
  studentName: string;
  sessionNumber: number;
}) {
  const staticLoft = staticLoftFor(club.club);
  const dynamicLoftAvg = meanOrNull(shots.map((s) => s.dynamicLoft));
  return (
    <View>
      <View style={styles.coverHeader}>
        <Text style={styles.coverEyebrow}>
          {studentName} · Sesión #{sessionNumber}
        </Text>
      </View>
      <View style={styles.clubHeader}>
        <Text style={styles.clubTitle}>{fmtClub(club.club)}</Text>
        <Text style={styles.clubSub}>
          {club.shotCount} {club.shotCount === 1 ? "tiro" : "tiros"}
        </Text>
      </View>

      <View style={{ marginTop: 6 }}>
        <LoftComparison
          dynamicLoft={dynamicLoftAvg}
          staticLoft={staticLoft}
          clubLabel={fmtClub(club.club)}
        />
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>
        Loft dinámico por tiro
      </Text>
      <SimpleTable
        headers={["#", "D-Loft", "Delofting", "AoA", "Launch", "Spin"]}
        widths={[0.5, 1, 1.2, 1, 1, 1.1]}
        rows={shots.map((s) => {
          const delofting =
            s.dynamicLoft !== null && staticLoft !== null
              ? s.dynamicLoft - staticLoft
              : null;
          return [
            String(s.index),
            `${fmtNum(s.dynamicLoft, 1)}°`,
            delofting !== null
              ? `${delofting > 0 ? "+" : ""}${delofting.toFixed(1)}°`
              : "—",
            `${fmtNum(s.attackAngle, 1)}°`,
            `${fmtNum(s.launchAngle, 1)}°`,
            `${fmtNum(s.spin, 0)} rpm`,
          ];
        })}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// DRIVE-ONLY (zoom sobre un único palo)
// ---------------------------------------------------------------------------

export function DriverReport({ data }: { data: SessionReportData }) {
  const driver = data.clubs.find((c) => c.club === "Driver");
  return (
    <Document
      title={`Driver - sesion ${data.sessionNumber} - ${data.studentName}`}
      author={data.coachName}
    >
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FocusCover
          data={data}
          focusTitle="Driver"
          focusSubtitle="Zoom completo sobre el driver de esta sesión: cara, path, impacto, loft y dispersión."
        />
        <Footer coachName={data.coachName} />
      </Page>

      {driver ? (
        <Page size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <DriverClubSection
            club={driver}
            shots={data.shotsByClub["Driver"] ?? []}
            studentName={data.studentName}
            sessionNumber={data.sessionNumber}
          />
          <Footer coachName={data.coachName} />
        </Page>
      ) : (
        <Page size="A4" style={styles.page} wrap={false}>
          <View style={styles.brandStrip} />
          <View
            style={{
              marginTop: 60,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 14, color: colors.muted }}>
              No se trabajó el Driver en esta sesión.
            </Text>
          </View>
          <Footer coachName={data.coachName} />
        </Page>
      )}
    </Document>
  );
}

function DriverClubSection({
  club,
  shots,
  studentName,
  sessionNumber,
}: {
  club: PdfClub;
  shots: PdfShot[];
  studentName: string;
  sessionNumber: number;
}) {
  const staticLoft = staticLoftFor(club.club);
  const dynamicLoftAvg = meanOrNull(shots.map((s) => s.dynamicLoft));
  const meanFace = meanOrNull(shots.map((s) => s.faceAngle));
  return (
    <View>
      <View style={styles.coverHeader}>
        <Text style={styles.coverEyebrow}>
          {studentName} · Sesión #{sessionNumber}
        </Text>
      </View>
      <View style={styles.clubHeader}>
        <Text style={styles.clubTitle}>Driver</Text>
        <Text style={styles.clubSub}>
          {club.shotCount} {club.shotCount === 1 ? "tiro" : "tiros"}
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Datos clave</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <KeyStat
          label="Club Speed"
          main={`${fmtNum(club.avgClubSpeed)} mph`}
        />
        <KeyStat
          label="Club Path"
          main={`${fmtNum(club.avgClubPath)}°`}
          sub={pathDirection(club.avgClubPath)}
        />
        <KeyStat
          label="Face Angle"
          main={`${fmtNum(meanFace)}°`}
          sub={faceDirection(meanFace)}
        />
        <KeyStat
          label="Face to Path"
          main={`${fmtNum(club.avgFaceToPath)}°`}
          sub={faceToPathInterpretation(club.avgFaceToPath)}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 12, marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionLabel}>Loft</Text>
          <LoftComparison
            dynamicLoft={dynamicLoftAvg}
            staticLoft={staticLoft}
            clubLabel="Driver"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionLabel}>Impacto en la cara</Text>
          <ImpactFace club={club.club} shots={shots} />
        </View>
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>Dispersión</Text>
      <View
        style={{
          padding: 6,
          borderRadius: 6,
          border: `1pt solid ${colors.border}`,
        }}
      >
        <GolfCourseDispersion shots={shots} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// RECOMMENDATION (IA)
// ---------------------------------------------------------------------------

export function RecommendationReport({
  data,
}: {
  data: SessionReportData;
}) {
  const rec = data.recommendation;
  return (
    <Document
      title={`Recomendacion - ${data.studentName} - ${data.sessionNumber}`}
      author={data.coachName}
    >
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FocusCover
          data={data}
          focusTitle={rec ? rec.goal : "Recomendación personalizada"}
          focusSubtitle={
            rec
              ? "Plan basado en los datos reales de la sesión: diagnóstico, ejercicios y objetivos de métrica."
              : "Genera una recomendación desde la app y vuelve a descargar este PDF."
          }
        />
        <Footer coachName={data.coachName} />
      </Page>

      {rec && (
        <Page size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <View style={styles.coverHeader}>
            <Text style={styles.coverEyebrow}>
              {data.studentName} · Sesión #{data.sessionNumber}
            </Text>
          </View>

          <Text style={styles.clubTitle}>Resumen</Text>
          <Text
            style={{
              marginTop: 6,
              fontSize: 12,
              lineHeight: 1.5,
              color: colors.text,
            }}
          >
            {rec.summary ?? "—"}
          </Text>

          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
            Diagnóstico
          </Text>
          <View
            style={{
              padding: 12,
              borderRadius: 6,
              backgroundColor: colors.surface,
              border: `1pt solid ${colors.border}`,
            }}
          >
            <Text style={{ fontSize: 10.5, lineHeight: 1.5 }}>
              {rec.diagnosis ?? "—"}
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
            Ejercicios
          </Text>
          <View style={{ flexDirection: "column", gap: 8 }}>
            {rec.exercises.map((ex, i) => (
              <View
                key={i}
                style={{
                  padding: 10,
                  borderRadius: 6,
                  border: `1pt solid ${colors.border}`,
                  backgroundColor: colors.surface,
                  borderLeft: `3pt solid ${colors.accent}`,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontFamily: "Helvetica-Bold",
                    color: colors.text,
                  }}
                >
                  {i + 1}. {ex.title}
                </Text>
                <Text style={{ marginTop: 4, fontSize: 10, lineHeight: 1.4 }}>
                  {ex.description}
                </Text>
                <Text
                  style={{
                    marginTop: 4,
                    fontSize: 9,
                    color: colors.accentDark,
                    fontFamily: "Helvetica-Bold",
                  }}
                >
                  {ex.how_often}
                </Text>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
            Objetivos de métrica
          </Text>
          <View
            style={{
              borderRadius: 6,
              border: `1pt solid ${colors.border}`,
              overflow: "hidden",
            }}
          >
            <SimpleTable
              headers={["Métrica", "Actual", "Objetivo", "Por qué"]}
              widths={[1.3, 1, 1, 2.2]}
              rows={rec.metricTargets.map((m) => [
                m.metric,
                m.current,
                m.target,
                m.why,
              ])}
            />
          </View>

          {rec.model && (
            <Text
              style={{
                marginTop: 14,
                fontSize: 8,
                color: colors.muted,
                textAlign: "right",
              }}
            >
              Generado por IA ({rec.model}) · interpretado y validado por{" "}
              {data.coachName}
            </Text>
          )}

          <Footer coachName={data.coachName} />
        </Page>
      )}
    </Document>
  );
}

// ---------------------------------------------------------------------------
// COMPARE (sesión actual vs anterior del mismo alumno)
// ---------------------------------------------------------------------------

export function CompareReport({ data }: { data: SessionReportData }) {
  const prev = data.previous;
  return (
    <Document
      title={`Comparativa - sesion ${data.sessionNumber} - ${data.studentName}`}
      author={data.coachName}
    >
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FocusCover
          data={data}
          focusTitle="Comparativa con sesión anterior"
          focusSubtitle={
            prev
              ? `Esta sesión (#${data.sessionNumber}, ${fmtDate(
                  data.sessionDate
                )}) vs. la anterior (#${prev.sessionNumber}, ${fmtDate(
                  prev.sessionDate
                )}).`
              : "Este alumno aún no tiene sesiones previas con datos."
          }
        />
        <Footer coachName={data.coachName} />
      </Page>

      {prev && (
        <Page size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <View style={styles.coverHeader}>
            <Text style={styles.coverEyebrow}>
              {data.studentName} · Comparativa
            </Text>
          </View>

          {data.clubs
            .filter((c) => prev.clubs.some((p) => p.club === c.club))
            .map((c) => {
              const p = prev.clubs.find((x) => x.club === c.club)!;
              return (
                <View key={c.club} style={{ marginBottom: 14 }}>
                  <Text style={styles.clubTitle}>{fmtClub(c.club)}</Text>
                  <CompareTable current={c} previous={p} />
                </View>
              );
            })}

          {data.clubs.every((c) => !prev.clubs.some((p) => p.club === c.club)) && (
            <View style={{ marginTop: 20 }}>
              <Text style={{ fontSize: 11, color: colors.muted }}>
                La sesión anterior no trabajó ninguno de los palos de hoy. Sin
                comparativa posible.
              </Text>
            </View>
          )}

          <Footer coachName={data.coachName} />
        </Page>
      )}
    </Document>
  );
}

function CompareTable({
  current,
  previous,
}: {
  current: PdfClub;
  previous: PdfClub;
}) {
  const rows: Array<{
    label: string;
    cur: number | null;
    prev: number | null;
    unit: string;
    digits: number;
    directionGood?: "up" | "down" | null;
  }> = [
    { label: "Carry", cur: current.avgCarry, prev: previous.avgCarry, unit: "m", digits: 1, directionGood: "up" },
    { label: "Total", cur: current.avgTotal, prev: previous.avgTotal, unit: "m", digits: 1, directionGood: "up" },
    { label: "Club Speed", cur: current.avgClubSpeed, prev: previous.avgClubSpeed, unit: "mph", digits: 1, directionGood: "up" },
    { label: "Ball Speed", cur: current.avgBallSpeed, prev: previous.avgBallSpeed, unit: "mph", digits: 1, directionGood: "up" },
    { label: "Smash", cur: current.avgSmash, prev: previous.avgSmash, unit: "", digits: 2, directionGood: "up" },
    { label: "Spin", cur: current.avgSpin, prev: previous.avgSpin, unit: "rpm", digits: 0 },
    { label: "Launch", cur: current.avgLaunchAngle, prev: previous.avgLaunchAngle, unit: "°", digits: 1 },
    { label: "Attack", cur: current.avgAttackAngle, prev: previous.avgAttackAngle, unit: "°", digits: 1 },
    { label: "Club Path", cur: current.avgClubPath, prev: previous.avgClubPath, unit: "°", digits: 1 },
    { label: "Face→Path", cur: current.avgFaceToPath, prev: previous.avgFaceToPath, unit: "°", digits: 1 },
  ];
  return (
    <SimpleTable
      headers={["Métrica", "Anterior", "Ahora", "Δ"]}
      widths={[1.5, 1, 1, 1]}
      rows={rows.map((r) => {
        const delta =
          r.cur !== null && r.prev !== null ? r.cur - r.prev : null;
        const unit = r.unit ? ` ${r.unit}` : "";
        const arrow =
          delta === null ? "" : delta > 0 ? "↑ " : delta < 0 ? "↓ " : "→ ";
        return [
          r.label,
          r.prev !== null ? `${r.prev.toFixed(r.digits)}${unit}` : "—",
          r.cur !== null ? `${r.cur.toFixed(r.digits)}${unit}` : "—",
          delta !== null
            ? `${arrow}${Math.abs(delta).toFixed(r.digits)}${unit}`
            : "—",
        ];
      })}
    />
  );
}

// ---------------------------------------------------------------------------
// Tabla genérica reutilizable
// ---------------------------------------------------------------------------

function SimpleTable({
  headers,
  widths,
  rows,
}: {
  headers: string[];
  widths: number[];
  rows: string[][];
}) {
  const totalFlex = widths.reduce((a, b) => a + b, 0);
  return (
    <View
      style={{
        borderRadius: 6,
        border: `1pt solid ${colors.border}`,
        overflow: "hidden",
      }}
    >
      <TR cols={headers} widths={widths} totalFlex={totalFlex} header />
      {rows.map((r, i) => (
        <TR
          key={i}
          cols={r}
          widths={widths}
          totalFlex={totalFlex}
          zebra={i % 2 === 1}
        />
      ))}
    </View>
  );
}

function TR({
  cols,
  widths,
  totalFlex,
  header,
  zebra,
}: {
  cols: string[];
  widths: number[];
  totalFlex: number;
  header?: boolean;
  zebra?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        paddingVertical: 6,
        paddingHorizontal: 8,
        backgroundColor: header
          ? colors.surface2
          : zebra
          ? colors.surface
          : "#ffffff",
        borderBottom: header ? `1pt solid ${colors.border}` : undefined,
      }}
    >
      {cols.map((c, i) => (
        <Text
          key={i}
          style={{
            flex: widths[i] / totalFlex,
            fontSize: header ? 8 : 9,
            fontFamily: header ? "Helvetica-Bold" : "Helvetica",
            color: header ? colors.muted : colors.text,
            textTransform: header ? "uppercase" : "none",
            letterSpacing: header ? 0.8 : 0,
            textAlign: i === 0 ? "left" : "right",
            paddingHorizontal: 2,
          }}
        >
          {c}
        </Text>
      ))}
    </View>
  );
}
