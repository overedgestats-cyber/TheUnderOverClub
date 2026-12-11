import { CompetitionBadges } from "@/components/football/FootballBadges";
import Link from "next/link";
import { predictionArchivePath, predictionPath } from "@/lib/free-picks/prediction-url";
import { pageMetadata, SITE_URL } from "@/lib/seo/metadata";

import { getPublicFreePicks } from "@/lib/free-picks/public-free-picks";

import RetroHero from "@/components/retro/RetroHero";
import styles from "./home.module.css";

export const metadata = pageMetadata(
  "Football Predictions, Tips, Analysis & Statistics",
  "Explore daily football predictions, free tips, pre-match analysis, live scores, football league statistics and transparent prediction results.",
  "/",
);

export const dynamic = "force-dynamic";
export const revalidate = 0;

type AnyRecord = Record<string, any>;

function numberValue(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function pickSelection(pick: AnyRecord) {
  const raw = stringValue(pick.selection ?? pick.pick);
  const normalized = raw.toLowerCase();

  if (normalized === "over_2_5" || normalized === "over 2.5") {
    return "OVER 2.5";
  }

  if (normalized === "under_2_5" || normalized === "under 2.5") {
    return "UNDER 2.5";
  }

  return raw.toUpperCase() || "O/U 2.5";
}

function pickTeams(pick: AnyRecord) {
  return {
    home: stringValue(
      pick.home ?? pick.homeTeam ?? pick.home_name,
      "Home",
    ),
    away: stringValue(
      pick.away ?? pick.awayTeam ?? pick.away_name,
      "Away",
    ),
  };
}

function formatKickoff(value: unknown) {
  if (typeof value !== "string" || !value) {
    return "TBC";
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    timeZoneName: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export default async function Home() {
  const freeData = await getPublicFreePicks();

  const picks = freeData.picks;
  const structuredData = { "@context": "https://schema.org", "@graph": [
    { "@type": "Organization", "@id": SITE_URL + "/#organization", name: "The Under Over Club", url: SITE_URL + "/", logo: SITE_URL + "/brand/under-over-club-logo.png", email: "theunderoverclub@gmail.com", sameAs: ["https://www.facebook.com/profile.php?id=61591927651376", "https://www.youtube.com/@theunderoverclub"] },
    { "@type": "WebSite", "@id": SITE_URL + "/#website", name: "The Under Over Club", url: SITE_URL + "/", inLanguage: "en", publisher: { "@id": SITE_URL + "/#organization" } },
  ] };

  return (
    <div className={styles.dashboard}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <RetroHero
        home
        eyebrow="THE UNDER OVER CLUB"
        title={
          <>
            Football Predictions,{" "}
            <span className={styles.heroAccent}>Tips &amp; Statistics</span>
          </>
        }
        subtitle="Daily football tips, data-driven match analysis and transparent results. Stats. Goals. Profit. In that order."
      />

      <section className={styles.panel}>
        <div className={styles.panelTitle}>
          <div>
            <span>★</span>
            <h2>TODAY&apos;S FREE FOOTBALL PREDICTIONS</h2>
          </div>

          <Link href="/today">TODAY&apos;S TIPS</Link>
        </div>

        <div className={styles.pickDeck}>
          {picks.slice(0, 2).map((pick, index) => {
            const teams = pickTeams(pick);
            const confidence = numberValue(
              pick.confidencePct,
            );
            const isUnder = pickSelection(pick).includes("UNDER");

            return (
              <article
                key={
                  stringValue(pick.id) ||
                  `${teams.home}-${teams.away}-${index}`
                }
                className={`${styles.pickCard} ${
                  isUnder ? styles.pickUnder : styles.pickOver
                }`}
              >
                <div className={styles.cardHeader}>
                  <span>O/U 2.5</span>
                  <strong>FREE</strong>
                </div>

                <div className={styles.match}>
                  <small>
                    <CompetitionBadges id={pick.leagueId} country={pick.country} size={24}/>
                    {stringValue(
                      pick.competition,
                      "FOOTBALL",
                    ).toUpperCase()}
                    {" · "}
                    {formatKickoff(pick.kickoffAt)}
                  </small>

                  <div className={styles.teamRow}>
                    <span className={styles.teamBadge}>
                      {pick.homeLogo ? (
                        <img
                          className={styles.teamLogo}
                          src={stringValue(pick.homeLogo)}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                        />
                      ) : (
                        teams.home.slice(0, 2).toUpperCase()
                      )}
                    </span>
                    <strong>{teams.home}</strong>
                  </div>

                  <div className={styles.vs}>VS</div>

                  <div className={styles.teamRow}>
                    <span className={styles.teamBadge}>
                      {pick.awayLogo ? (
                        <img
                          className={styles.teamLogo}
                          src={stringValue(pick.awayLogo)}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                        />
                      ) : (
                        teams.away.slice(0, 2).toUpperCase()
                      )}
                    </span>
                    <strong>{teams.away}</strong>
                  </div>
                </div>

                <div className={styles.pickSelection}>
                  {pickSelection(pick)}
                </div>

                <div className={styles.cardMetrics}>
                  <div>
                    <span>ODDS</span>
                    <strong>
                      {pick.odds === null || pick.odds === undefined
                        ? "—"
                        : numberValue(pick.odds).toFixed(2)}
                    </strong>
                  </div>
                  <div>
                    <span>CONFIDENCE</span>
                    <strong>{Math.round(confidence)}%</strong>
                  </div>
                </div>

                <div className={styles.progress}>
                  <span
                    style={{
                      width: `${Math.max(0, Math.min(100, confidence))}%`,
                    }}
                  />
                </div>

                <Link className={styles.pickButton} href={predictionPath(pick)} aria-label={`View ${teams.home} vs ${teams.away} prediction`}>
                  VIEW PICK
                </Link>
              </article>
            );
          })}

          {[1, 2].map((slot) => (
            <article key={slot} className={styles.lockedCard}>
              <div className={styles.lockIcon}>◆</div>
              <span>PREMIUM BOARD</span>
              <strong>MEMBER ONLY</strong>
              <p>
                Access the members-only Over/Under 2.5, BTTS and
                Double Chance prediction board.
              </p>
              <Link href="/subscription">UNLOCK</Link>
            </article>
          ))}
        </div>
        <nav aria-label="Football predictions and statistics" style={{display:"flex",flexWrap:"wrap",gap:"10px 20px",padding:"12px 16px"}}><Link href="/analysis">Football match analysis &amp; live scores</Link><Link href={predictionArchivePath}>Football predictions archive</Link><Link href="/predictions/over-2-5">Over 2.5 predictions</Link><Link href="/predictions/under-2-5">Under 2.5 predictions</Link><Link href="/predictions/btts">BTTS analysis</Link><Link href="/statistics/leagues">Football league statistics</Link><Link href="/statistics/teams">Football team statistics</Link><Link href="/statistics">Prediction results &amp; ROI</Link><Link href="/guides">Football betting guides</Link></nav>
      </section>

      <section>
        <article className={styles.widget}>
          <span className={styles.widgetTitlePurple}>MEMBERSHIP</span>
          <div className={styles.crown}>♛</div>
          <strong className={styles.membershipPrice}>FROM €2.49</strong>
          <p>
            Daily, Weekly, Monthly and Yearly access to the same Premium Picks.
          </p>
          <Link href="/subscription" className={styles.widgetButton}>
            SEE PLANS
          </Link>
        </article>
      </section>
    </div>
  );
}
