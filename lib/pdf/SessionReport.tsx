import {
  Document,
  Page,
  Text,
  View,
  Image,
  Svg,
  Circle,
  Line,
  Rect,
  G,
  Link,
  Path,
  Text as SvgText,
} from "@react-pdf/renderer";
import { styles, colors } from "./styles";
import { fmtClub, fmtDate, fmtNum } from "@/lib/format";
import {
  staticLoftFor,
  faceDimensionsFor,
  faceToPathInterpretation,
  pathDirection,
  faceDirection,
} from "./club-reference";

export interface PdfClub {
  club: string;
  shotCount: number;
  avgCarry: number | null;
  avgTotal: number | null;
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
}

export interface PdfShot {
  index: number;
  carry: number | null;
  total: number | null;
  carrySide: number | null;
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

export interface SessionReportData {
  studentName: string;
  hcp: number | null;
  sessionNumber: number;
  sessionDate: string;
  focus: string | null;
  notes: string | null;
  clubs: PdfClub[];
  shotsByClub: Record<string, PdfShot[]>;
  trackmanUrl: string | null;
  trackmanQrDataUrl?: string;
  generatedAt: string;
  coachName: string;
  previous?: {
    sessionNumber: number;
    sessionDate: string;
    focus: string | null;
    clubs: PdfClub[];
  };
  recommendation?: {
    goal: string;
    summary: string | null;
    diagnosis: string | null;
    exercises: Array<{
      title: string;
      description: string;
      how_often: string;
    }>;
    metricTargets: Array<{
      metric: string;
      current: string;
      target: string;
      why: string;
    }>;
    model: string | null;
    createdAt: string;
  };
}

export function SessionReport({ data }: { data: SessionReportData }) {
  const totalShots = data.clubs.reduce((a, c) => a + c.shotCount, 0);
  const bestCarry = data.clubs.reduce<number>(
    (a, c) => (c.avgCarry !== null && c.avgCarry > a ? c.avgCarry : a),
    0
  );

  return (
    <Document
      title={`Informe sesion ${data.sessionNumber} - ${data.studentName}`}
      author={data.coachName}
    >
      {/* --- Portada --- */}
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <CoverPage
          data={data}
          totalShots={totalShots}
          bestCarry={bestCarry}
        />
        <Footer coachName={data.coachName} />
      </Page>

      {/* --- Una(s) página(s) por palo --- */}
      {data.clubs.map((c) => (
        <Page key={c.club} size="A4" style={styles.page}>
          <View style={styles.brandStrip} fixed />
          <ClubSection
            club={c}
            shots={data.shotsByClub[c.club] ?? []}
            studentName={data.studentName}
            sessionNumber={data.sessionNumber}
          />
          <Footer coachName={data.coachName} />
        </Page>
      ))}

      {/* --- Final --- */}
      <Page size="A4" style={styles.page} wrap={false}>
        <View style={styles.brandStrip} />
        <FinalPage data={data} />
        <Footer coachName={data.coachName} />
      </Page>
    </Document>
  );
}

// ---------------------------------------------------------------------------

export function BrandBadge({ coachName }: { coachName: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View
        style={{
          width: 10,
          height: 10,
          backgroundColor: colors.accent,
          borderRadius: 2,
        }}
      />
      <Text
        style={{
          fontSize: 10,
          fontFamily: "Helvetica-Bold",
          color: colors.text,
        }}
      >
        Informe personal · {coachName}
      </Text>
    </View>
  );
}

export function Footer({ coachName }: { coachName: string }) {
  return (
    <View style={styles.pageFooter} fixed>
      <BrandBadge coachName={coachName} />
      <Text
        render={({ pageNumber, totalPages }) =>
          `${pageNumber} / ${totalPages}`
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------

export function CoverPage({
  data,
  totalShots,
  bestCarry,
}: {
  data: SessionReportData;
  totalShots: number;
  bestCarry: number;
}) {
  const subParts: string[] = [];
  if (data.hcp !== null && data.hcp !== undefined) {
    subParts.push(`HCP ${data.hcp}`);
  }
  subParts.push(
    `${data.clubs.length} ${
      data.clubs.length === 1 ? "palo trabajado" : "palos trabajados"
    }`
  );
  subParts.push(
    `${totalShots} ${totalShots === 1 ? "tiro" : "tiros"}`
  );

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
      <Text style={styles.coverSub}>{subParts.join("  ·  ")}</Text>

      {data.focus && (
        <View style={styles.focusBox}>
          <Text style={styles.focusLabel}>En qué hemos trabajado</Text>
          <Text style={styles.focusText}>{data.focus}</Text>
        </View>
      )}

      {data.clubs.length > 0 && (
        <>
          <View style={styles.heroRow}>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Tiros totales</Text>
              <Text style={styles.heroValueBig}>{totalShots}</Text>
            </View>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Mejor carry (medio)</Text>
              <Text style={styles.heroValueBig}>
                {fmtNum(bestCarry)}{" "}
                <Text style={{ fontSize: 14 }}>m</Text>
              </Text>
            </View>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Palos</Text>
              <Text style={styles.heroValueBig}>{data.clubs.length}</Text>
              <Text style={styles.heroHint}>
                {data.clubs.map((c) => fmtClub(c.club)).join(" · ")}
              </Text>
            </View>
          </View>

          <View style={{ marginTop: 28 }}>
            <Text style={styles.sectionLabel}>Resumen por palo</Text>
            <View
              style={{
                borderRadius: 6,
                border: `1pt solid ${colors.border}`,
                overflow: "hidden",
              }}
            >
              <SummaryRow
                header
                cols={[
                  "Palo",
                  "Tiros",
                  "Carry (m)",
                  "Club Speed",
                  "Face",
                  "Path",
                  "F→P",
                ]}
              />
              {data.clubs.map((c, i) => (
                <SummaryRow
                  key={c.club}
                  zebra={i % 2 === 1}
                  cols={[
                    fmtClub(c.club),
                    String(c.shotCount),
                    fmtNum(c.avgCarry),
                    `${fmtNum(c.avgClubSpeed)}`,
                    `${fmtNum(c.avgFaceToPath !== null && c.avgClubPath !== null ? c.avgFaceToPath + c.avgClubPath : null)}°`,
                    `${fmtNum(c.avgClubPath)}°`,
                    `${fmtNum(c.avgFaceToPath)}°`,
                  ]}
                />
              ))}
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function SummaryRow({
  cols,
  header,
  zebra,
}: {
  cols: string[];
  header?: boolean;
  zebra?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        paddingVertical: 7,
        paddingHorizontal: 10,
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
            flex: i === 0 ? 2 : 1,
            fontSize: header ? 8 : 9,
            fontFamily: header ? "Helvetica-Bold" : "Helvetica",
            color: header ? colors.muted : colors.text,
            textTransform: header ? "uppercase" : "none",
            letterSpacing: header ? 0.8 : 0,
            textAlign: i === 0 ? "left" : "right",
          }}
        >
          {c}
        </Text>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------

function ClubSection({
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
  const dynamicLoftAvg =
    shots.length > 0
      ? mean(shots.map((s) => s.dynamicLoft).filter((v): v is number => v !== null))
      : null;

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

      {/* --- Datos protagonistas --- */}
      <Text style={styles.sectionLabel}>Datos clave</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <KeyStat
          label="Club Speed"
          main={`${fmtNum(club.avgClubSpeed)} mph`}
          sub={`σ ${fmtNum(stdev(shots.map((s) => s.clubSpeed)))}`}
        />
        <KeyStat
          label="Club Path"
          main={`${fmtNum(club.avgClubPath)}°`}
          sub={pathDirection(club.avgClubPath)}
        />
        <KeyStat
          label="Face Angle"
          main={`${fmtNum(meanOrNull(shots.map((s) => s.faceAngle)))}°`}
          sub={faceDirection(meanOrNull(shots.map((s) => s.faceAngle)))}
        />
        <KeyStat
          label="Face to Path"
          main={`${fmtNum(club.avgFaceToPath)}°`}
          sub={faceToPathInterpretation(club.avgFaceToPath)}
        />
      </View>

      {/* --- Loft + Impacto en la cara (lado a lado) --- */}
      <View style={{ flexDirection: "row", gap: 12, marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionLabel}>Loft dinámico vs estático</Text>
          <LoftComparison
            dynamicLoft={dynamicLoftAvg}
            staticLoft={staticLoft}
            clubLabel={fmtClub(club.club)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionLabel}>Impacto en la cara del palo</Text>
          <ImpactFace club={club.club} shots={shots} />
        </View>
      </View>

      {/* --- Dispersión estilo campo --- */}
      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>
        Dispersión (vista de campo)
      </Text>
      <View
        style={{
          padding: 6,
          borderRadius: 6,
          border: `1pt solid ${colors.border}`,
        }}
      >
        <GolfCourseDispersion shots={shots} />
      </View>

      {/* --- Métricas secundarias --- */}
      <Text style={[styles.sectionLabel, { marginTop: 14 }]}>
        Otras métricas
      </Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <MiniStat label="Carry" value={`${fmtNum(club.avgCarry)} m`} />
        <MiniStat label="Total" value={`${fmtNum(club.avgTotal)} m`} />
        <MiniStat label="Ball Speed" value={`${fmtNum(club.avgBallSpeed)} mph`} />
        <MiniStat label="Smash" value={fmtNum(club.avgSmash, 2)} />
        <MiniStat label="Spin" value={`${fmtNum(club.avgSpin, 0)} rpm`} />
        <MiniStat label="Launch" value={`${fmtNum(club.avgLaunchAngle)}°`} />
        <MiniStat label="Attack Ang." value={`${fmtNum(club.avgAttackAngle)}°`} />
      </View>

      {/* --- Tabla de tiros --- */}
      <Text style={[styles.sectionLabel, { marginTop: 14 }]} break>
        Tiros
      </Text>
      <ShotTable shots={shots} />
    </View>
  );
}

export function KeyStat({
  label,
  main,
  sub,
}: {
  label: string;
  main: string;
  sub?: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 110,
        padding: 10,
        borderRadius: 6,
        backgroundColor: colors.accentSoft,
        borderLeft: `3pt solid ${colors.accent}`,
      }}
    >
      <Text
        style={{
          fontSize: 7,
          color: colors.accentDark,
          textTransform: "uppercase",
          letterSpacing: 0.9,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          marginTop: 4,
          fontSize: 16,
          fontFamily: "Helvetica-Bold",
          color: colors.text,
        }}
      >
        {main}
      </Text>
      {sub && (
        <Text style={{ marginTop: 2, fontSize: 8, color: colors.textSoft }}>
          {sub}
        </Text>
      )}
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        width: "23%",
        padding: 8,
        borderRadius: 5,
        border: `1pt solid ${colors.border}`,
        backgroundColor: colors.surface,
      }}
    >
      <Text
        style={{
          fontSize: 7,
          color: colors.muted,
          textTransform: "uppercase",
          letterSpacing: 0.8,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          marginTop: 3,
          fontSize: 12,
          fontFamily: "Helvetica-Bold",
          color: colors.text,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------

export function LoftComparison({
  dynamicLoft,
  staticLoft,
  clubLabel,
}: {
  dynamicLoft: number | null;
  staticLoft: number | null;
  clubLabel: string;
}) {
  const W = 230;
  const H = 110;

  if (dynamicLoft === null && staticLoft === null) {
    return (
      <View
        style={{
          height: H,
          borderRadius: 6,
          border: `1pt solid ${colors.border}`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 9, color: colors.muted }}>
          Sin datos de loft.
        </Text>
      </View>
    );
  }

  const maxVal = Math.max(dynamicLoft ?? 0, staticLoft ?? 0, 10);
  const barMax = W - 90;
  const dynW =
    dynamicLoft !== null ? (dynamicLoft / maxVal) * barMax : 0;
  const statW = staticLoft !== null ? (staticLoft / maxVal) * barMax : 0;
  const delta =
    dynamicLoft !== null && staticLoft !== null
      ? dynamicLoft - staticLoft
      : null;

  return (
    <View
      style={{
        padding: 10,
        borderRadius: 6,
        border: `1pt solid ${colors.border}`,
        backgroundColor: colors.surface,
      }}
    >
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {/* Loft dinámico */}
        <SvgText
          x={0}
          y={16}
          fontSize={8}
          fill={colors.muted}
          fontFamily="Helvetica-Bold"
        >
          Dinámico
        </SvgText>
        <Rect
          x={70}
          y={6}
          width={dynW}
          height={14}
          fill={colors.accent}
          rx={2}
        />
        <SvgText
          x={76 + dynW}
          y={17}
          fontSize={9}
          fill={colors.text}
          fontFamily="Helvetica-Bold"
        >
          {dynamicLoft !== null ? `${dynamicLoft.toFixed(1)}°` : "—"}
        </SvgText>

        {/* Loft estático */}
        <SvgText
          x={0}
          y={46}
          fontSize={8}
          fill={colors.muted}
          fontFamily="Helvetica-Bold"
        >
          Estático
        </SvgText>
        <Rect
          x={70}
          y={36}
          width={statW}
          height={14}
          fill={colors.muted}
          rx={2}
        />
        <SvgText
          x={76 + statW}
          y={47}
          fontSize={9}
          fill={colors.text}
          fontFamily="Helvetica-Bold"
        >
          {staticLoft !== null ? `${staticLoft.toFixed(1)}°` : "—"}
        </SvgText>
      </Svg>

      {delta !== null && (
        <View style={{ marginTop: 6 }}>
          <Text style={{ fontSize: 9, color: colors.textSoft }}>
            Delofting:{" "}
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {delta > 0 ? "+" : ""}
              {delta.toFixed(1)}°
            </Text>
          </Text>
          <Text
            style={{ fontSize: 7, color: colors.muted, marginTop: 2 }}
          >
            Referencia: loft estático típico de {clubLabel} (puede variar
            ±1° según fabricante).
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------

export function ImpactFace({ club, shots }: { club: string; shots: PdfShot[] }) {
  const dims = faceDimensionsFor(club);
  const W = 230;
  const H = 110;
  const padX = 20;
  const padY = 16;
  const faceW = W - 2 * padX;
  const faceH = H - 2 * padY;

  // Offset / Height vienen en metros desde el centro. Convertimos a mm.
  const widthMm = dims.widthMm;
  const heightMm = dims.heightMm;
  const mapX = (offsetM: number) =>
    padX + ((offsetM * 1000 + widthMm / 2) / widthMm) * faceW;
  const mapY = (heightM: number) =>
    H - padY - ((heightM * 1000 + heightMm / 2) / heightMm) * faceH;

  const valid = shots.filter(
    (s) =>
      typeof s.impactOffset === "number" &&
      typeof s.impactHeight === "number"
  );

  // Centro ideal (0,0) y media
  const meanOffset = meanOrNull(valid.map((s) => s.impactOffset));
  const meanHeight = meanOrNull(valid.map((s) => s.impactHeight));
  const centeredCount = valid.filter(
    (s) =>
      Math.abs(s.impactOffset ?? 0) * 1000 < 8 &&
      Math.abs(s.impactHeight ?? 0) * 1000 < 8
  ).length;
  const centeredPct =
    valid.length > 0 ? Math.round((centeredCount / valid.length) * 100) : 0;

  return (
    <View
      style={{
        padding: 10,
        borderRadius: 6,
        border: `1pt solid ${colors.border}`,
        backgroundColor: colors.surface,
      }}
    >
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {/* Cara del palo */}
        <Rect
          x={padX}
          y={padY}
          width={faceW}
          height={faceH}
          fill={colors.faceBg}
          stroke={colors.faceLines}
          strokeWidth={1}
          rx={6}
        />
        {/* Grooves horizontales */}
        {[0.2, 0.4, 0.6, 0.8].map((t) => (
          <Line
            key={t}
            x1={padX}
            x2={padX + faceW}
            y1={padY + t * faceH}
            y2={padY + t * faceH}
            stroke={colors.faceLines}
            strokeWidth={0.3}
          />
        ))}
        {/* Cross centro */}
        <Line
          x1={padX + faceW / 2 - 5}
          x2={padX + faceW / 2 + 5}
          y1={padY + faceH / 2}
          y2={padY + faceH / 2}
          stroke={colors.textSoft}
          strokeWidth={0.6}
        />
        <Line
          x1={padX + faceW / 2}
          x2={padX + faceW / 2}
          y1={padY + faceH / 2 - 5}
          y2={padY + faceH / 2 + 5}
          stroke={colors.textSoft}
          strokeWidth={0.6}
        />

        {/* Punto por tiro */}
        {valid.map((s) => {
          const off = s.impactOffset ?? 0;
          const hgt = s.impactHeight ?? 0;
          const distMm = Math.sqrt(off * off + hgt * hgt) * 1000;
          const color =
            distMm < 8
              ? colors.impactOk
              : distMm < 15
              ? colors.impactWarm
              : colors.impactHot;
          return (
            <Circle
              key={s.index}
              cx={mapX(off)}
              cy={mapY(hgt)}
              r={3.2}
              fill={color}
              fillOpacity={0.75}
            />
          );
        })}

        {/* Centroide */}
        {meanOffset !== null && meanHeight !== null && (
          <Circle
            cx={mapX(meanOffset)}
            cy={mapY(meanHeight)}
            r={4.5}
            fill="none"
            stroke={colors.text}
            strokeWidth={1}
          />
        )}

        {/* Labels */}
        <SvgText
          x={padX + faceW / 2}
          y={10}
          fontSize={6}
          textAnchor="middle"
          fill={colors.muted}
        >
          TOE ←                 TALÓN
        </SvgText>
      </Svg>

      {valid.length > 0 && (
        <View style={{ marginTop: 6 }}>
          <Text style={{ fontSize: 9, color: colors.text }}>
            Impactos centrados:{" "}
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {centeredCount}/{valid.length} ({centeredPct}%)
            </Text>
          </Text>
          <Text style={{ fontSize: 7, color: colors.muted, marginTop: 2 }}>
            Verde = &lt;8 mm del centro · Ámbar &lt;15 mm · Rojo &gt;15 mm
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------

export function GolfCourseDispersion({ shots }: { shots: PdfShot[] }) {
  const W = 500;
  const H = 300;
  const valid = shots.filter(
    (s): s is PdfShot & { carry: number; carrySide: number } =>
      s.carry !== null && s.carrySide !== null
  );

  if (valid.length === 0) {
    return (
      <View
        style={{
          height: 120,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 9, color: colors.muted }}>
          Sin datos de dispersión para este palo.
        </Text>
      </View>
    );
  }

  // Escala vertical: de 0m (tee) a maxCarry+10%
  const maxCarry = Math.max(...valid.map((s) => s.carry));
  const yTop = Math.ceil((maxCarry * 1.08) / 50) * 50; // redondear a múltiplo de 50
  const sideMax =
    Math.max(10, ...valid.map((s) => Math.abs(s.carrySide))) * 1.3;

  const padY = 14;
  const roughW = 30;
  const fairwayX1 = roughW;
  const fairwayX2 = W - roughW;
  const fairwayW = fairwayX2 - fairwayX1;

  const mapX = (side: number) =>
    fairwayX1 + ((side + sideMax) / (2 * sideMax)) * fairwayW;
  const mapY = (carry: number) =>
    H - padY - (carry / yTop) * (H - 2 * padY);

  // Líneas de distancia cada 50m
  const distanceLines: number[] = [];
  for (let d = 50; d <= yTop; d += 50) distanceLines.push(d);

  // Centroide
  const meanCarry = mean(valid.map((s) => s.carry));
  const meanSide = mean(valid.map((s) => s.carrySide));

  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {/* Rough derecha e izquierda (tan) */}
      <Rect x={0} y={0} width={roughW} height={H} fill={colors.rough} />
      <Rect
        x={W - roughW}
        y={0}
        width={roughW}
        height={H}
        fill={colors.rough}
      />
      {/* Fairway (verde) */}
      <Rect
        x={fairwayX1}
        y={0}
        width={fairwayW}
        height={H}
        fill={colors.fairway}
      />
      {/* Rayado horizontal del fairway para dar textura */}
      {Array.from({ length: 20 }).map((_, i) => (
        <Rect
          key={i}
          x={fairwayX1}
          y={(i * H) / 20}
          width={fairwayW}
          height={H / 40}
          fill={colors.fairwayDark}
          fillOpacity={0.14}
        />
      ))}

      {/* Líneas de distancia */}
      {distanceLines.map((d) => (
        <G key={d}>
          <Line
            x1={fairwayX1}
            x2={fairwayX2}
            y1={mapY(d)}
            y2={mapY(d)}
            stroke="#ffffff"
            strokeOpacity={0.55}
            strokeWidth={0.5}
          />
          <SvgText
            x={W - 2}
            y={mapY(d) - 2}
            fontSize={7}
            fill={colors.text}
            textAnchor="end"
            fontFamily="Helvetica-Bold"
          >
            {d}m
          </SvgText>
          <SvgText
            x={roughW + 2}
            y={mapY(d) - 2}
            fontSize={7}
            fill={colors.text}
            fontFamily="Helvetica-Bold"
          >
            {d}m
          </SvgText>
        </G>
      ))}

      {/* Línea objetivo central (dashed blanca) */}
      <Line
        x1={mapX(0)}
        y1={padY}
        x2={mapX(0)}
        y2={H - padY}
        stroke="#ffffff"
        strokeDasharray="4 4"
        strokeWidth={1}
      />

      {/* Tee marker (triángulo al origen) */}
      <Path
        d={`M${mapX(0) - 4} ${H - padY} L${mapX(0) + 4} ${H - padY} L${mapX(0)} ${H - padY + 6} Z`}
        fill={colors.tee}
      />

      {/* Centroide (óvalo tenue con desviaciones) */}
      {meanCarry !== null && meanSide !== null && (
        <Circle
          cx={mapX(meanSide)}
          cy={mapY(meanCarry)}
          r={14}
          fill="#ffffff"
          fillOpacity={0.15}
          stroke="#ffffff"
          strokeOpacity={0.4}
          strokeDasharray="3 3"
        />
      )}

      {/* Tiros */}
      {valid.map((s) => (
        <G key={s.index}>
          <Circle
            cx={mapX(s.carrySide)}
            cy={mapY(s.carry)}
            r={8}
            fill="#ffffff"
            stroke={colors.text}
            strokeWidth={0.8}
          />
          <SvgText
            x={mapX(s.carrySide)}
            y={mapY(s.carry) + 3}
            textAnchor="middle"
            fill={colors.text}
            fontSize={8}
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

export function ShotTable({ shots }: { shots: PdfShot[] }) {
  if (shots.length === 0) {
    return (
      <Text style={{ fontSize: 9, color: colors.muted }}>
        Sin tiros registrados.
      </Text>
    );
  }
  const headers = [
    "#",
    "Carry",
    "Total",
    "Club Sp",
    "Ball Sp",
    "Smash",
    "Face",
    "Path",
    "F→P",
    "D-Loft",
    "Spin",
  ];
  const widths = [0.5, 1, 1, 1.1, 1.1, 0.8, 1, 1, 1, 1, 1.1];
  const totalFlex = widths.reduce((a, b) => a + b, 0);

  return (
    <View
      style={{
        borderRadius: 6,
        border: `1pt solid ${colors.border}`,
        overflow: "hidden",
      }}
    >
      <TableRow
        header
        widths={widths}
        totalFlex={totalFlex}
        cols={headers}
      />
      {shots.map((s, i) => (
        <TableRow
          key={s.index}
          zebra={i % 2 === 1}
          widths={widths}
          totalFlex={totalFlex}
          cols={[
            String(s.index),
            fmtNum(s.carry),
            fmtNum(s.total),
            fmtNum(s.clubSpeed),
            fmtNum(s.ballSpeed),
            fmtNum(s.smash, 2),
            fmtNum(s.faceAngle, 1),
            fmtNum(s.clubPath, 1),
            fmtNum(s.faceToPath, 1),
            fmtNum(s.dynamicLoft, 1),
            fmtNum(s.spin, 0),
          ]}
        />
      ))}
    </View>
  );
}

function TableRow({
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
        paddingVertical: 5,
        paddingHorizontal: 6,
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
            fontSize: header ? 7 : 8,
            fontFamily: header ? "Helvetica-Bold" : "Helvetica",
            color: header ? colors.muted : colors.text,
            textTransform: header ? "uppercase" : "none",
            letterSpacing: header ? 0.6 : 0,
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

// ---------------------------------------------------------------------------

export function FinalPage({ data }: { data: SessionReportData }) {
  return (
    <View>
      <View style={styles.coverHeader}>
        <Text style={styles.coverEyebrow}>Siguiente paso</Text>
        <BrandBadge coachName={data.coachName} />
      </View>

      <Text style={styles.clubTitle}>Plan hasta la próxima sesión</Text>
      <Text style={{ marginTop: 6, fontSize: 11, color: colors.muted }}>
        Trabaja los ejercicios que te marque la próxima semana y vuelve con
        el swing bien calentado.
      </Text>

      <View style={styles.finalGrid}>
        {data.trackmanQrDataUrl && (
          <View style={styles.qrBlock}>
            <Image src={data.trackmanQrDataUrl} style={{ width: 140, height: 140 }} />
            <Text style={styles.qrCaption}>
              Reporte dinámico en Trackman
            </Text>
            {data.trackmanUrl && (
              <Link
                src={data.trackmanUrl}
                style={{ fontSize: 8, color: colors.accent, marginTop: 4 }}
              >
                Abrir en Trackman →
              </Link>
            )}
          </View>
        )}

        <View style={styles.planBox}>
          <Text style={styles.planTitle}>Notas de la sesión</Text>
          <Text style={{ marginTop: 10, fontSize: 11, lineHeight: 1.5 }}>
            {data.notes || "—"}
          </Text>
          <View
            style={{
              marginTop: 20,
              borderTop: `1pt solid ${colors.border}`,
              paddingTop: 12,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontFamily: "Helvetica-Bold",
                color: colors.text,
              }}
            >
              Informe personal creado por {data.coachName}
            </Text>
            <Text
              style={{
                fontSize: 9,
                color: colors.muted,
                marginTop: 4,
              }}
            >
              {fmtDate(data.generatedAt)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// utilidades

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function meanOrNull(values: Array<number | null | undefined>): number | null {
  const nums = values.filter((v): v is number => typeof v === "number");
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function stdev(values: Array<number | null>): number | null {
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length < 2) return null;
  const m = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance =
    nums.reduce((a, b) => a + (b - m) ** 2, 0) / (nums.length - 1);
  return Math.sqrt(variance);
}
