import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  sessions as sessionsTable,
  sessionClubs as sessionClubsTable,
  shots as shotsTable,
  students as studentsTable,
  sessionImages as sessionImagesTable,
  sessionRecommendations as sessionRecsTable,
} from "@/db/schema";
import { fmtClub, fmtDate, fmtNum } from "@/lib/format";
import {
  staticLoftFor,
  faceToPathInterpretation,
  curveInterpretation,
} from "@/lib/pdf/club-reference";
import type { OptimizerByClub, OptimizerResult } from "@/lib/trackman";
import { AnimatedNumber } from "./AnimatedNumber";
import { Reveal } from "./Reveal";
import { ClubCharts, type LandingShot } from "./ClubCharts";
import { Beacon } from "./Beacon";
import "./landing.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: PageProps<"/r/[token]">): Promise<Metadata> {
  const { token } = await params;
  if (!token || token.length < 10) {
    return { title: "Informe de sesión" };
  }
  const [row] = await db
    .select({
      sessionNumber: sessionsTable.sessionNumber,
      sessionDate: sessionsTable.sessionDate,
      firstName: studentsTable.firstName,
      lastName: studentsTable.lastName,
    })
    .from(sessionsTable)
    .innerJoin(studentsTable, eq(sessionsTable.studentId, studentsTable.id))
    .where(eq(sessionsTable.publicToken, token))
    .limit(1);
  if (!row) return { title: "Informe de sesión" };
  const hasLast = row.lastName && row.lastName !== "—";
  const name = `${row.firstName}${hasLast ? " " + row.lastName : ""}`;
  return {
    title: `Informe · ${name} · Sesión #${row.sessionNumber}`,
    description: `Informe personal de la sesión del ${row.sessionDate}.`,
  };
}

export default async function LandingPage({
  params,
}: PageProps<"/r/[token]">) {
  const { token } = await params;
  if (!token || token.length < 10) notFound();

  const [row] = await db
    .select({ session: sessionsTable, student: studentsTable })
    .from(sessionsTable)
    .innerJoin(studentsTable, eq(sessionsTable.studentId, studentsTable.id))
    .where(eq(sessionsTable.publicToken, token))
    .limit(1);
  if (!row) notFound();

  const { session, student } = row;
  const clubs = await db
    .select()
    .from(sessionClubsTable)
    .where(eq(sessionClubsTable.sessionId, session.id))
    .orderBy(asc(sessionClubsTable.club));

  const shotsRows = await db
    .select()
    .from(shotsTable)
    .where(eq(shotsTable.sessionId, session.id))
    .orderBy(asc(shotsTable.club), asc(shotsTable.shotIndex));

  const images = await db
    .select()
    .from(sessionImagesTable)
    .where(eq(sessionImagesTable.sessionId, session.id))
    .orderBy(asc(sessionImagesTable.position));

  const [rec] = await db
    .select()
    .from(sessionRecsTable)
    .where(eq(sessionRecsTable.sessionId, session.id))
    .orderBy(desc(sessionRecsTable.createdAt))
    .limit(1);

  const optimizer = (session.optimizer ?? null) as OptimizerByClub | null;

  const shotsByClub: Record<string, LandingShot[]> = {};
  for (const s of shotsRows) {
    (shotsByClub[s.club] ??= []).push({
      index: s.shotIndex,
      carry: s.carry,
      total: s.total,
      carrySide: s.carrySide,
      curve: s.curve,
      clubSpeed: s.clubSpeed,
      ballSpeed: s.ballSpeed,
      smash: s.smash,
      spin: s.spin,
      launchAngle: s.launchAngle,
      attackAngle: s.attackAngle,
      clubPath: s.clubPath,
      faceAngle: s.faceAngle,
      faceToPath: s.faceToPath,
      dynamicLoft: s.dynamicLoft,
      impactOffset: s.impactOffset,
      impactHeight: s.impactHeight,
      trajectory:
        (s.trajectory as Array<{ X: number; Y: number; Z: number }> | null) ??
        null,
    });
  }

  const totalShots = clubs.reduce((a, c) => a + c.shotCount, 0);
  const bestCarry = clubs.reduce<number>(
    (a, c) => (c.avgCarry !== null && c.avgCarry > a ? c.avgCarry : a),
    0
  );

  const coachName = process.env.COACH_NAME || "Rodrigo";
  const hasLast =
    student.lastName && student.lastName !== "—";
  const fullName = `${student.firstName}${hasLast ? " " + student.lastName : ""}`;

  return (
    <div className="landing">
      <Beacon token={token} />
      {/* ------------------- HERO ------------------- */}
      <section className="hero">
        <div className="hero-inner">
          <p className="eyebrow">
            Sesión #{session.sessionNumber} · {fmtDate(session.sessionDate)}
          </p>
          <h1 className="serif">{fullName}</h1>
          <p className="sub">
            Un resumen personal de tu sesión en Socket, con los datos reales
            de Trackman.
          </p>

          <div className="hero-chips">
            <div className="chip">
              <span className="k">Tiros</span>
              <span className="v">
                <AnimatedNumber value={totalShots} />
              </span>
            </div>
            <div className="chip">
              <span className="k">Palos</span>
              <span className="v">
                <AnimatedNumber value={clubs.length} />
              </span>
            </div>
            <div className="chip">
              <span className="k">Mejor carry</span>
              <span className="v">
                <AnimatedNumber value={bestCarry} decimals={1} />
                <span className="u">m</span>
              </span>
            </div>
          </div>
        </div>
        <div className="scroll-hint">Scroll ↓</div>
      </section>

      {/* ------------------- FOCO ------------------- */}
      {session.focus && (
        <section className="block">
          <div className="wrap">
            <Reveal>
              <p className="section-label">Qué trabajamos</p>
              <h2 className="serif">El foco de hoy</h2>
            </Reveal>
            <Reveal delay={120}>
              <div className="focus-quote">
                <div className="quote-mark">&ldquo;</div>
                <p>{session.focus}</p>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ------------------- POR PALO ------------------- */}
      <section className="block">
        <div className="wrap">
          <Reveal>
            <p className="section-label">Por palo</p>
            <h2 className="serif">Lo que dicen los datos</h2>
            <p className="lead">
              Cada tiro, cada métrica, cada centímetro de dispersión. Pasa el
              cursor (o toca) sobre los tiros para ver sus datos.
            </p>
          </Reveal>

          {clubs.map((c) => {
            const shots = shotsByClub[c.club] ?? [];
            const clubOpt = optimizer?.[c.club];
            const dynLoftAvg = (() => {
              const lofts = shots
                .map((s) => s.dynamicLoft)
                .filter((v): v is number => v !== null);
              return lofts.length
                ? lofts.reduce((a, b) => a + b, 0) / lofts.length
                : null;
            })();
            const stat = staticLoftFor(c.club);
            return (
              <div key={c.club} className="club">
                <Reveal>
                  <div className="club-title">
                    <h3 className="serif">{fmtClub(c.club)}</h3>
                    <span className="shots">{c.shotCount} tiros</span>
                  </div>
                </Reveal>

                <Reveal delay={80}>
                  <div className="big-stats">
                    <BigStat
                      label="Carry medio"
                      value={c.avgCarry}
                      unit="m"
                      decimals={1}
                    />
                    <BigStat
                      label="Club speed"
                      value={c.avgClubSpeed}
                      unit="mph"
                      decimals={1}
                    />
                    <BigStat
                      label="Smash"
                      value={c.avgSmash}
                      decimals={2}
                    />
                    <BigStat
                      label="Face→Path"
                      value={c.avgFaceToPath}
                      unit="°"
                      decimals={1}
                      hint={faceToPathInterpretation(c.avgFaceToPath)}
                    />
                  </div>
                </Reveal>

                <Reveal delay={160}>
                  <div className="big-stats" style={{ marginTop: 8 }}>
                    <BigStat
                      label="Spin"
                      value={c.avgSpin}
                      unit="rpm"
                      decimals={0}
                    />
                    <BigStat
                      label="Launch"
                      value={c.avgLaunchAngle}
                      unit="°"
                      decimals={1}
                    />
                    <BigStat
                      label="AoA"
                      value={c.avgAttackAngle}
                      unit="°"
                      decimals={1}
                    />
                    <BigStat
                      label="Curva"
                      value={c.avgCurve}
                      unit="m"
                      decimals={1}
                      hint={curveInterpretation(c.avgCurve)}
                    />
                  </div>
                </Reveal>

                {dynLoftAvg !== null && stat !== null && (
                  <Reveal delay={200}>
                    <div className="big-stats" style={{ marginTop: 8 }}>
                      <BigStat
                        label="Loft dinámico"
                        value={dynLoftAvg}
                        unit="°"
                        decimals={1}
                      />
                      <BigStat
                        label="Loft estático"
                        value={stat}
                        unit="°"
                        decimals={1}
                        hint="Típico de fábrica"
                      />
                      <BigStat
                        label="Delofting"
                        value={dynLoftAvg - stat}
                        unit="°"
                        decimals={1}
                        hint="Manos adelante al impacto"
                      />
                    </div>
                  </Reveal>
                )}

                <Reveal delay={240}>
                  <ClubCharts club={c.club} shots={shots} />
                </Reveal>

                {clubOpt && Object.keys(clubOpt).length > 0 && (
                  <Reveal delay={280}>
                    <OptimizerPanel clubOpt={clubOpt} />
                  </Reveal>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ------------------- RECOMENDACIÓN ------------------- */}
      {rec && (
        <section className="block">
          <div className="wrap">
            <Reveal>
              <p className="section-label">Plan personalizado</p>
              <h2 className="serif">Tu próximo paso</h2>
            </Reveal>

            <Reveal delay={100}>
              <div className="rec-card">
                <div className="goal">Objetivo · {rec.goal}</div>
                {rec.summary && (
                  <p className="summary">{rec.summary}</p>
                )}
                {rec.diagnosis && <div className="diag">{rec.diagnosis}</div>}

                {Array.isArray(rec.exercises) && rec.exercises.length > 0 && (
                  <div className="exercises">
                    {(rec.exercises as Array<{
                      title: string;
                      description: string;
                      how_often: string;
                    }>).map((ex, i) => (
                      <div key={i} className="exercise">
                        <h4>
                          <span className="num">{i + 1}</span>
                          {ex.title}
                        </h4>
                        <p>{ex.description}</p>
                        <span className="freq">{ex.how_often}</span>
                      </div>
                    ))}
                  </div>
                )}

                {Array.isArray(rec.metricTargets) &&
                  rec.metricTargets.length > 0 && (
                    <div className="targets">
                      {(rec.metricTargets as Array<{
                        metric: string;
                        current: string;
                        target: string;
                        why: string;
                      }>).map((m, i) => (
                        <div key={i} className="target">
                          <span className="m">{m.metric}</span>
                          <span className="cur">{m.current}</span>
                          <span className="tgt">→ {m.target}</span>
                          <span className="why">{m.why}</span>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ------------------- IMÁGENES ------------------- */}
      {images.length > 0 && (
        <section className="block">
          <div className="wrap">
            <Reveal>
              <p className="section-label">Fotos</p>
              <h2 className="serif">De la sesión</h2>
            </Reveal>
            <Reveal delay={80}>
              <div className="gallery">
                {images.map((img) => (
                  <a
                    key={img.id}
                    href={img.driveUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {img.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img.thumbnailUrl} alt={img.caption ?? "foto"} />
                    ) : (
                      <div
                        style={{
                          aspectRatio: "1",
                          background: "#e5e7eb",
                          borderRadius: 16,
                        }}
                      />
                    )}
                  </a>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ------------------- CTA ------------------- */}
      <footer className="cta">
        <div className="wrap">
          <Reveal>
            <h2 className="serif">Nos vemos en la próxima</h2>
            <p style={{ color: "#ecfdf5a0", maxWidth: 520, margin: "0 auto" }}>
              ¿Preguntas sobre algún dato? Escríbeme y lo repasamos en la
              próxima clase.
            </p>
            <div className="buttons">
              <a
                href={`/sessions/${session.id}/pdf?from=landing`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn primary"
              >
                Descargar PDF
              </a>
              {session.trackmanUrl && (
                <a
                  href={session.trackmanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn secondary"
                >
                  Ver en Trackman ↗
                </a>
              )}
            </div>
            <p className="signature">— {coachName}</p>
            <p className="copyline">
              Informe personal preparado para {fullName}
            </p>
          </Reveal>
        </div>
      </footer>

      <SocialFooter />
    </div>
  );
}

function SocialFooter() {
  return (
    <section className="social-footer">
      <div className="social-inner">
        <div className="social-brand">
          Socket Clubhouse
          <span className="tag">Donde entrenamos</span>
        </div>
        <div className="social-links">
          <a
            href="https://instagram.com/socketclubhouse"
            target="_blank"
            rel="noopener noreferrer"
            className="social-link"
          >
            <InstagramIcon />
            <span className="label">
              <span className="who">Socket Clubhouse</span>
              <span className="handle">@socketclubhouse</span>
            </span>
          </a>
          <a
            href="https://instagram.com/rodrigorparra"
            target="_blank"
            rel="noopener noreferrer"
            className="social-link"
          >
            <InstagramIcon />
            <span className="label">
              <span className="who">Tu coach</span>
              <span className="handle">@rodrigorparra</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function BigStat({
  label,
  value,
  unit,
  decimals = 1,
  hint,
}: {
  label: string;
  value: number | null;
  unit?: string;
  decimals?: number;
  hint?: string;
}) {
  if (value === null) {
    return (
      <div className="big-stat">
        <div className="k">{label}</div>
        <div className="v">—</div>
      </div>
    );
  }
  return (
    <div className="big-stat">
      <div className="k">{label}</div>
      <div className="v">
        <AnimatedNumber value={value} decimals={decimals} />
        {unit && <span className="u">{unit}</span>}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

function OptimizerPanel({
  clubOpt,
}: {
  clubOpt: Partial<Record<"low" | "medium" | "high", OptimizerResult>>;
}) {
  const types: Array<["low" | "medium" | "high", string]> = [
    ["low", "Trayectoria baja"],
    ["medium", "Trayectoria media"],
    ["high", "Trayectoria alta"],
  ];
  return (
    <div className="opt-panel">
      <p
        style={{
          fontSize: 11,
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          color: "var(--l-green)",
          fontWeight: 700,
          margin: "0 0 4px",
        }}
      >
        Optimizer de Trackman
      </p>
      <p
        style={{
          color: "var(--l-muted)",
          fontSize: 13,
          margin: "0 0 20px",
        }}
      >
        Los números ideales que Trackman recomienda para cada tipo de
        trayectoria, basados en tus datos.
      </p>
      <div className="opt-head">
        <span></span>
        <span>Carry</span>
        <span>AoA</span>
        <span>Launch</span>
        <span>Spin</span>
        <span>Altura</span>
      </div>
      {types.map(([k, label]) => {
        const opt = clubOpt[k];
        if (!opt) return null;
        return (
          <div key={k} className="opt-row">
            <span className="trg">{label}</span>
            <span>
              <span className="val">{opt.Carry.Value.toFixed(0)} m</span>
              <span className="rng">
                {opt.Carry.Lower.toFixed(0)}–{opt.Carry.Upper.toFixed(0)}
              </span>
            </span>
            <span>
              <span className="val">
                {opt.AttackAngle.Value.toFixed(1)}°
              </span>
              <span className="rng">
                {opt.AttackAngle.Lower.toFixed(1)}–{opt.AttackAngle.Upper.toFixed(1)}
              </span>
            </span>
            <span>
              <span className="val">{opt.LaunchAngle.Value.toFixed(1)}°</span>
              <span className="rng">
                {opt.LaunchAngle.Lower.toFixed(1)}–{opt.LaunchAngle.Upper.toFixed(1)}
              </span>
            </span>
            <span>
              <span className="val">{opt.SpinRate.Value.toFixed(0)}</span>
              <span className="rng">
                {opt.SpinRate.Lower.toFixed(0)}–{opt.SpinRate.Upper.toFixed(0)}
              </span>
            </span>
            <span>
              <span className="val">{opt.Height.Value.toFixed(0)} m</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
