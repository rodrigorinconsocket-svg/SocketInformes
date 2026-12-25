import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { wrappedReports } from "@/db/schema";
import { fmtClub, fmtDate } from "@/lib/format";
import type { WrappedStats } from "@/lib/wrapped/compute";
import { WrappedBeacon } from "./WrappedBeacon";
import { CounterReveal } from "./CounterReveal";
import { CalendarPulse } from "./CalendarPulse";
import { ClubsBar } from "./ClubsBar";
import { FadeIn } from "./FadeIn";
import { LongestShotVisual } from "./LongestShotVisual";
import "./wrapped.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: PageProps<"/w/[token]">): Promise<Metadata> {
  const { token } = await params;
  if (!token || token.length < 10) return { title: "Wrapped" };
  const [row] = await db
    .select()
    .from(wrappedReports)
    .where(eq(wrappedReports.publicToken, token))
    .limit(1);
  if (!row) return { title: "Wrapped" };
  const stats = row.stats as WrappedStats;
  const name = stats.student.firstName;
  return {
    title: `Wrapped · ${name} · ${stats.periodLabel}`,
    description: `Tu resumen de ${stats.periodLabel} en Socket.`,
  };
}

export default async function WrappedPage({
  params,
}: PageProps<"/w/[token]">) {
  const { token } = await params;
  if (!token || token.length < 10) notFound();

  const [row] = await db
    .select()
    .from(wrappedReports)
    .where(eq(wrappedReports.publicToken, token))
    .limit(1);
  if (!row) notFound();

  const stats = row.stats as WrappedStats;
  const coachName = process.env.COACH_NAME || "Rodrigo";
  const firstName = stats.student.firstName;
  const hasLast = stats.student.lastName && stats.student.lastName !== "—";
  const fullName = `${firstName}${hasLast ? " " + stats.student.lastName : ""}`;

  const period = stats.periodLabel;
  const isDraft = row.status !== "published";

  return (
    <div className="wrapped">
      <WrappedBeacon token={token} enabled={!isDraft} />
      {isDraft && <DraftBanner />}

      {/* ═══════════════════════════════════════════
          SCENE 1: HERO
          ═══════════════════════════════════════════ */}
      <section className="scene hero">
        <Particles />
        <div className="scene-inner">
          <FadeIn>
            <div className="logo">Socket</div>
          </FadeIn>
          <FadeIn delay={300}>
            <p className="eyebrow">Tu resumen · {period}</p>
          </FadeIn>
          <FadeIn delay={600}>
            <h1 className="headline serif">{firstName}</h1>
          </FadeIn>
          <FadeIn delay={1000}>
            <p className="tagline">
              Lo que hiciste este {isYear(row.periodType) ? "año" : "mes"} en el indoor —
              número a número.
            </p>
          </FadeIn>
        </div>
        <div className="scroll-down">Scroll ↓</div>
      </section>

      {/* ═══════════════════════════════════════════
          SCENE 2: TOTAL TIROS
          ═══════════════════════════════════════════ */}
      <section className="scene alt-lime num-drop">
        <div className="scene-inner">
          <FadeIn>
            <p className="eyebrow">Para empezar</p>
          </FadeIn>
          <FadeIn delay={200}>
            <h2 className="headline serif">Golpeaste</h2>
          </FadeIn>
          <FadeIn delay={400}>
            <div className="big-num">
              <CounterReveal value={stats.shotCount} />
              <span className="u">tiros</span>
            </div>
          </FadeIn>
          <FadeIn delay={700}>
            <p className="sub">
              En {stats.sessionCount}{" "}
              {stats.sessionCount === 1 ? "sesión" : "sesiones"} de datos reales
              de Trackman. Cada uno medido, cada uno importa.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SCENE 3: CALENDARIO DE DÍAS ACTIVOS
          ═══════════════════════════════════════════ */}
      <section className="scene">
        <div className="scene-inner">
          <FadeIn>
            <p className="eyebrow">Tu calendario</p>
          </FadeIn>
          <FadeIn delay={200}>
            <h2 className="headline serif">
              <CounterReveal value={stats.daysActive} /> {stats.daysActive === 1 ? "día" : "días"}
              <br />
              en Socket.
            </h2>
          </FadeIn>
          <FadeIn delay={500}>
            <p className="sub">
              Tu día favorito para venir fue el{" "}
              <strong style={{ color: "var(--w-lime)" }}>
                {stats.mostActiveWeekday}
              </strong>
              .
            </p>
          </FadeIn>
          <FadeIn delay={700}>
            <CalendarPulse
              activeDays={stats.activeDays}
              periodStart={row.periodStart}
              periodEnd={row.periodEnd}
            />
          </FadeIn>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SCENE 4: PALO FAVORITO
          ═══════════════════════════════════════════ */}
      {stats.topClub && (
        <section className="scene alt-warm club-spotlight">
          <div className="scene-inner">
            <FadeIn>
              <p className="eyebrow">Tu palo del {isYear(row.periodType) ? "año" : "mes"}</p>
            </FadeIn>
            <FadeIn delay={200}>
              <h2 className="headline serif">El protagonista fue el</h2>
            </FadeIn>
            <FadeIn delay={500}>
              <div className="club-name">{fmtClub(stats.topClub.club)}</div>
            </FadeIn>
            <FadeIn delay={800}>
              <p className="sub">
                <span className="shot-count">
                  <CounterReveal value={stats.topClub.shots} />
                </span>
                tiros con él. Casi tantos como suspiros al final de una
                clase.
              </p>
            </FadeIn>
            <FadeIn delay={1000}>
              <ClubsBar clubs={stats.clubsBreakdown} />
            </FadeIn>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SCENE 5: TIRO MÁS LARGO
          ═══════════════════════════════════════════ */}
      {stats.longestShot && (
        <section className="scene alt-green">
          <div className="scene-inner">
            <FadeIn>
              <p className="eyebrow">Tu bomba</p>
            </FadeIn>
            <FadeIn delay={200}>
              <h2 className="headline serif">El tiro más largo</h2>
            </FadeIn>
            <FadeIn delay={500}>
              <div className="big-num">
                <CounterReveal
                  value={stats.longestShot.carry}
                  decimals={1}
                />
                <span className="u">m de carry</span>
              </div>
            </FadeIn>
            <FadeIn delay={800}>
              <p className="sub">
                Con el <strong>{fmtClub(stats.longestShot.club)}</strong>, el{" "}
                {fmtDate(stats.longestShot.sessionDate)}.
              </p>
            </FadeIn>
            <FadeIn delay={1100}>
              <LongestShotVisual carry={stats.longestShot.carry} />
            </FadeIn>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SCENE 6: BOLA MÁS RÁPIDA
          ═══════════════════════════════════════════ */}
      {stats.fastestBallSpeed && (
        <section className="scene alt-magenta">
          <div className="scene-inner">
            <FadeIn>
              <p className="eyebrow">A toda velocidad</p>
            </FadeIn>
            <FadeIn delay={200}>
              <h2 className="headline serif">
                Tu bola más rápida fue a
              </h2>
            </FadeIn>
            <FadeIn delay={500}>
              <div className="big-num magenta">
                <CounterReveal
                  value={stats.fastestBallSpeed.value}
                  decimals={1}
                />
                <span className="u">mph</span>
              </div>
            </FadeIn>
            <FadeIn delay={800}>
              <p className="sub">
                Con el <strong>{fmtClub(stats.fastestBallSpeed.club)}</strong>.{" "}
                {stats.bestSmash
                  ? `Tu mejor smash factor fue ${stats.bestSmash.value.toFixed(
                      2
                    )} — limpio como un cristal.`
                  : "Energía pura al impacto."}
              </p>
            </FadeIn>
            {stats.fastestClubSpeed && (
              <FadeIn delay={1100}>
                <div className="micro-stats">
                  <div>
                    <span className="mk">Club speed máx</span>
                    <span className="mv">
                      {stats.fastestClubSpeed.value.toFixed(1)}
                      <span style={{ fontSize: "0.5em", color: "var(--w-dim)" }}>
                        {" "}mph
                      </span>
                    </span>
                  </div>
                  {stats.bestSmash && (
                    <div>
                      <span className="mk">Mejor smash</span>
                      <span className="mv">
                        {stats.bestSmash.value.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </FadeIn>
            )}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SCENE 7: MEJORA
          ═══════════════════════════════════════════ */}
      {stats.improvement && (
        <section className="scene alt-green">
          <div className="scene-inner">
            <FadeIn>
              <p className="eyebrow">Tu progreso</p>
            </FadeIn>
            <FadeIn delay={200}>
              <h2 className="headline serif">
                Con el {fmtClub(stats.improvement.club)}
                {stats.improvement.delta >= 0
                  ? " ganaste distancia."
                  : " exploraste ritmo."}
              </h2>
            </FadeIn>
            <FadeIn delay={600}>
              <div className="delta-block">
                <div className="delta-side">
                  <span className="k">Primera sesión</span>
                  <span className="v">
                    {stats.improvement.firstAvg.toFixed(1)}
                    <span className="u" style={{ fontSize: "0.4em" }}>
                      {" "}
                      m
                    </span>
                  </span>
                </div>
                <div className="delta-arrow">→</div>
                <div className="delta-side">
                  <span className="k">Última sesión</span>
                  <span className="v" style={{ color: "var(--w-lime)" }}>
                    {stats.improvement.lastAvg.toFixed(1)}
                    <span className="u" style={{ fontSize: "0.4em" }}>
                      {" "}
                      m
                    </span>
                  </span>
                </div>
              </div>
            </FadeIn>
            <FadeIn delay={1000}>
              <div
                className={`delta-gain ${
                  stats.improvement.delta < 0 ? "neg" : ""
                }`}
              >
                {stats.improvement.delta > 0 ? "+" : ""}
                {stats.improvement.delta.toFixed(1)} m de carry medio
              </div>
            </FadeIn>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SCENE 8: FOCO DEL PERÍODO
          ═══════════════════════════════════════════ */}
      {stats.focusHighlights.length > 0 && (
        <section className="scene">
          <div className="scene-inner">
            <FadeIn>
              <p className="eyebrow">En qué trabajamos</p>
            </FadeIn>
            <FadeIn delay={200}>
              <h2 className="headline serif">
                Nuestros focos
              </h2>
            </FadeIn>
            <FadeIn delay={500}>
              <p className="sub">
                Las ideas que llevamos a cada sesión. Pequeños
                cambios, grande ganancia.
              </p>
            </FadeIn>
            <div className="focus-list">
              {stats.focusHighlights.map((f, i) => (
                <FadeIn key={i} delay={700 + i * 200}>
                  <div className="focus-item">&ldquo;{f}&rdquo;</div>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SCENE 9: CIERRE
          ═══════════════════════════════════════════ */}
      <section className="scene closing">
        <div className="scene-inner">
          <FadeIn>
            <p className="eyebrow">Hasta el próximo</p>
          </FadeIn>
          <FadeIn delay={300}>
            <h2 className="headline serif">
              Gracias por este
              <br />
              {period}, {firstName}.
            </h2>
          </FadeIn>
          <FadeIn delay={700}>
            <p className="sub" style={{ margin: "20px auto 0" }}>
              Cada tiro cuenta. Nos vemos en Socket para seguir sumando.
            </p>
          </FadeIn>
          <FadeIn delay={1000}>
            <div className="buttons">
              <a
                href={`/w/${token}#top`}
                className="btn primary"
                onClick={undefined}
              >
                Volver al inicio ↑
              </a>
            </div>
          </FadeIn>
          <FadeIn delay={1200}>
            <p className="signature">— {coachName}</p>
            <p className="copyline">
              Wrapped personal preparado para {fullName}
            </p>
          </FadeIn>
        </div>
      </section>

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

function DraftBanner() {
  return (
    <div className="draft-banner">
      <span className="dot" />
      <div className="txt">
        <strong>Vista previa — Borrador.</strong>{" "}
        El alumno aún no puede ver esto. Publícalo desde el portal.
      </div>
    </div>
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

function Particles() {
  const items = Array.from({ length: 12 });
  return (
    <div className="particles">
      {items.map((_, i) => (
        <span
          key={i}
          className="particle"
          style={{
            left: `${(i * 83) % 100}%`,
            top: `${(i * 37) % 90}%`,
            animationDelay: `${(i * 0.9) % 10}s`,
            animationDuration: `${8 + (i % 5)}s`,
          }}
        />
      ))}
    </div>
  );
}

function isYear(t: string): boolean {
  return t === "year";
}
