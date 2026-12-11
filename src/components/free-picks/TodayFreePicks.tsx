import { CompetitionBadges } from "@/components/football/FootballBadges";
import Link from "next/link";
import { Suspense } from "react";
import PreMatchProfile, { ProfileLoading } from "./PreMatchProfile";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";

import { AddToBetslip } from "@/components/betslip/Betslip";
import { predictionArchivePath, predictionPath } from "@/lib/free-picks/prediction-url";

import RetroHero from "@/components/retro/RetroHero";

import styles from "./TodayFreePicks.module.css";

type Pick = {
  id: string;
  date: string;
  rank: number;
  fixtureId: number | null;
  leagueId?: number | null;
  competition: string;
  country: string | null;
  kickoffAt: string | null;
  home: string;
  away: string;
  homeLogo: string | null;
  awayLogo: string | null;
  selection: string;
  modelProbabilityPct: number;
  confidencePct: number;
  confidenceBand: "75_plus" | "fallback";
  odds: number | null;
  bookmakerName: string | null;
  oddsSource: "bet365" | "market_median_fallback" | null;
  resultStatus: "pending" | "won" | "lost" | "void";
  finalHomeScore: number | null;
  finalAwayScore: number | null;
  settledAt: string | null;
  publishedAt: string;
  analysisReasons: string[];
};

type Data = {
  requestedDate: string | null;
  today: string;
  displayDate: string;
  dateMode: "today" | "future" | "past" | "none";
  picks: Pick[];
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(
    new Date(
      `${date}T12:00:00Z`,
    ),
  );
}

function formatKickoff(
  value: string | null,
) {
  if (!value) return "TBC";

  return new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Europe/Berlin",
      timeZoneName: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    },
  ).format(new Date(value));
}

function statusLabel(
  status: Pick["resultStatus"],
) {
  if (status === "won") return "WIN";
  if (status === "lost") return "LOSS";
  if (status === "void") return "VOID";
  return "PENDING";
}

function statusClass(
  status: Pick["resultStatus"],
) {
  if (status === "won") return styles.statusWon;
  if (status === "lost") return styles.statusLost;
  if (status === "void") return styles.statusVoid;
  return styles.statusPending;
}

function TeamBadge({
  name,
  logo,
}: {
  name: string;
  logo: string | null;
}) {
  return (
    <span className={styles.teamBadge}>
      {logo ? (
        <img
          src={logo}
          alt={`${name} badge`}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        name.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

export default function TodayFreePicks({
  data,
}: {
  data: Data;
}) {
  const isFuture =
    data.dateMode === "future";

  const pageTitle =
    isFuture
      ? "NEXT FREE PICKS"
      : "TODAY'S FREE PICKS";

  return (
    <div className={styles.page}>
      <RetroHero
        eyebrow="FREE PICKS"
        title={
          <>
            <span className={styles.green}>
              {isFuture ? "NEXT" : "TODAY'S"}
            </span>{" "}
            FREE FOOTBALL{" "}
            <span className={styles.red}>
              PREDICTIONS
            </span>
          </>
        }
        subtitle="Free football tips for Over/Under 2.5 goals, with statistical match analysis, published odds and live match scores."
        badge={formatDate(
          data.displayDate,
        )}
      />

      <div className={styles.contentGrid}>
        <section className={styles.mainPanel}>
          <div className={styles.panelHeader}>
            <div>
              <span>◆</span>
              <h2>{pageTitle}</h2>
            </div>
            <strong>
              {data.picks.length} / 2
            </strong>
          </div>

          {data.picks.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyBall}>
                ●
              </div>
              <div>
                <h3>
                  NO FREE PICKS PUBLISHED YET
                </h3>
                <p>
                  The next genuine published slate will appear here automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className={styles.pickGrid}>
              {data.picks.map((pick) => {
                const score =
                  pick.finalHomeScore !== null &&
                  pick.finalAwayScore !== null
                    ? `${pick.finalHomeScore} - ${pick.finalAwayScore}`
                    : null;

                const under =
                  pick.selection
                    .toLowerCase()
                    .includes("under");

                return (
                  <article
                    className={`${styles.pickCard} ${
                      under
                        ? styles.under
                        : styles.over
                    }`}
                    key={pick.id}
                  >
                    <div className={styles.pickTop}>
                      <span>
                        <CompetitionBadges id={pick.leagueId} country={pick.country} size={24}/>{pick.competition.toUpperCase()}
                      </span>

                      <span
                        className={`${styles.status} ${statusClass(
                          pick.resultStatus,
                        )}`}
                      >
                        {statusLabel(
                          pick.resultStatus,
                        )}
                      </span>
                    </div>

                    <div className={styles.kickoff}>
                      PICK #{pick.rank} ·{" "}
                      {formatKickoff(
                        pick.kickoffAt,
                      )}
                    </div>

                    <div className={styles.teams}>
                      <div>
                        <TeamBadge
                          name={pick.home}
                          logo={pick.homeLogo}
                        />
                        <strong>
                          {pick.home}
                        </strong>
                      </div>

                      <span className={styles.vs}>
                        VS
                      </span>

                      <div>
                        <TeamBadge
                          name={pick.away}
                          logo={pick.awayLogo}
                        />
                        <strong>
                          {pick.away}
                        </strong>
                      </div>
                    </div>

                    {score ? (
                      <div className={styles.finalScore}>
                        FT {score}
                      </div>
                    ) : (
                      <LiveMatchScore fixtureId={pick.fixtureId} kickoffAt={pick.kickoffAt} resultStatus={pick.resultStatus} />
                    )}

                    <div className={styles.selection}>
                      <span>PICK:</span>
                      <strong>
                        {pick.selection.toUpperCase()}
                      </strong>
                    </div>

                    <div className={styles.metrics}>
                      <div>
                        <span>
                          MODEL PROB.
                        </span>
                        <strong>
                          {pick.modelProbabilityPct}%
                        </strong>
                      </div>

                      <div>
                        <span>
                          CONFIDENCE
                        </span>
                        <strong>
                          {pick.confidencePct}%
                        </strong>
                      </div>

                      <div>
                        <span>ODDS</span>
                        <strong>
                          {pick.odds !== null
                            ? pick.odds.toFixed(2)
                            : "—"}
                        </strong>
                      </div>
                    </div>

                    <div className={styles.confidenceBar}>
                      <span
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              pick.confidencePct,
                            ),
                          )}%`,
                        }}
                      />
                    </div>

                    <div className={styles.analysisPanel}>
                      <div className={styles.analysisTitle}>
                        <span>WHY THIS PICK?</span>
                        <small>
                          PUBLICATION-TIME DATA
                        </small>
                      </div>

                      <ul>
                        {pick.analysisReasons.map(
                          (reason) => (
                            <li key={reason}>
                              {reason}
                            </li>
                          ),
                        )}
                      </ul>
                    </div>

                    <Suspense fallback={<ProfileLoading />}>
                      <PreMatchProfile pick={pick} />
                    </Suspense>

                    <Link href={predictionPath(pick)}>
                      View {pick.home} vs {pick.away} prediction
                    </Link>

                    <AddToBetslip pick={pick} />

                    <div className={styles.cardFooter}>
                      <span>
                        {pick.odds !== null
                          ? pick.bookmakerName ??
                            "PUBLISHED PRICE"
                          : "ODDS PENDING"}
                      </span>

                      <strong>
                        {pick.confidenceBand ===
                        "75_plus"
                          ? "HIGH CONFIDENCE"
                          : "DAILY FALLBACK"}
                      </strong>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className={styles.conversionCta}>
            <div>
              <span>READY FOR MORE?</span>
              <strong>WANT THE FULL BOARD?</strong>
              <p>
                See every official premium selection across O/U 2.5, BTTS,
                Double Chance — or check the transparent ROI record
                first.
              </p>
            </div>

            <div className={styles.conversionButtons}>
              <Link
                className={styles.primaryCta}
                href="/paid-picks"
              >
                VIEW PREMIUM PICKS ▶
              </Link>

              <Link
                className={styles.secondaryCta}
                href="/statistics"
              >
                VIEW STATISTICS
              </Link>
            </div>
          </div>

          <div className={styles.premiumGate}>
            <div className={styles.premiumGateHeader}>
              <div>
                <span>◆</span>
                <strong>
                  UNLOCK THE FULL PREMIUM BOARD
                </strong>
              </div>

              <Link href="/subscription">
                GO PREMIUM
              </Link>
            </div>

            <div className={styles.lockedSlots}>
              {[
                "O/U 2.5",
                "BTTS",
                "DOUBLE CHANCE",
              ].map((market) => (
                <div key={market}>
                  <span>■</span>
                  <strong>{market}</strong>
                  <small>
                    MEMBER ONLY
                  </small>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className={styles.sideRail}>
          <article className={styles.sideCard}>
            <span className={styles.goldTitle}>
              MODEL RULES
            </span>

            <div className={styles.ruleList}>
              <div>
                <span>●</span>
                <p>MARKET</p>
                <strong>O/U 2.5</strong>
              </div>
              <div>
                <span>●</span>
                <p>DAILY TARGET</p>
                <strong>2 PICKS</strong>
              </div>
              <div>
                <span>●</span>
                <p>RECORD</p>
                <strong>IMMUTABLE</strong>
              </div>
            </div>
          </article>
        </aside>
      </div>

      <div className={styles.infoStrip}>
        <span>
          Picks are published before kickoff and remain immutable.
        </span>
        <Link href={predictionArchivePath}>Football match predictions and analysis</Link>
        <Link href="/statistics/leagues">Football league statistics</Link>
        <Link href="/statistics">
          VIEW PERFORMANCE ▶
        </Link>
      </div>
    </div>
  );
}
