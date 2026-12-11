import { CompetitionBadges, MatchNames } from "@/components/football/FootballBadges";
import Link from "next/link";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";

import { AddToBetslip } from "@/components/betslip/Betslip";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

import { getFreePrediction } from "@/lib/free-picks/public-free-picks";
import {
  predictionArchivePath,
  predictionDate,
  predictionId,
  predictionPath,
  predictionResultLabels,
  predictionScore,
} from "@/lib/free-picks/prediction-url";
import { pageMetadata, SITE_URL } from "@/lib/seo/metadata";
import { leagueLinks } from "@/lib/seo-stats/navigation";

import styles from "../../statistics/centre.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };
type Prediction = NonNullable<Awaited<ReturnType<typeof getFreePrediction>>>;
type TeamMetrics = NonNullable<NonNullable<Prediction["teamMetrics"]>["home"]>;

const readPrediction = cache(async (slug: string) => {
  const id = predictionId(slug);
  if (!id) notFound();

  const pick = await getFreePrediction(id);
  if (!pick) notFound();

  const path = predictionPath(pick);
  if (path !== `${predictionArchivePath}/${slug}`) permanentRedirect(path);
  return { pick, path };
});

export async function generateMetadata({ params }: Props) {
  const { pick, path } = await readPrediction((await params).slug);
  return pageMetadata(
    `${pick.home} vs ${pick.away} Prediction | ${predictionDate(pick)}`,
    `${pick.home} vs ${pick.away} on ${predictionDate(pick)}. See the published ${pick.selection} free football pick, pre-match analysis and settlement.`,
    path,
  );
}

const kickoffFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  year: "numeric", month: "long", day: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
});

const metrics = [
  { key: "games", label: "Matches in sample", format: (value: number) => String(value) },
  { key: "over25Rate", label: "Over 2.5 goals", format: (value: number) => `${(value * 100).toFixed(1)}%` },
  { key: "under25Rate", label: "Under 2.5 goals", format: (value: number) => `${(value * 100).toFixed(1)}%` },
  { key: "avgFor", label: "Goals scored per match", format: (value: number) => value.toFixed(2) },
  { key: "avgAg", label: "Goals conceded per match", format: (value: number) => value.toFixed(2) },
] as const;

function metricValue(team: TeamMetrics | undefined, key: keyof TeamMetrics) {
  if (team?.games === 0 && key !== "games") return undefined;
  const value = team?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function describeGoalTrend(name: string, team: TeamMetrics | undefined, over: boolean) {
  const rate = metricValue(team, over ? "over25Rate" : "under25Rate");
  if (rate === undefined || rate < 0 || rate > 1) return null;

  const games = metricValue(team, "games");
  const goals = over ? "at least three goals" : "two goals or fewer";
  if (games !== undefined && Number.isInteger(games) && games > 0) {
    const matches = Math.round(rate * games);
    if (Math.abs(matches / games - rate) < 0.001) {
      return `${matches} of the ${games} ${name} matches in our pre-match sample finished with ${goals}.`;
    }
  }

  return `${(rate * 100).toFixed(1)}% of ${name}’s matches in our pre-match sample finished with ${goals}.`;
}

function PickExplanation({ pick }: { pick: Prediction }) {
  const selection = pick.selection.toLowerCase();
  const over = selection.startsWith("over");
  const under = selection.startsWith("under");
  const trends = over || under ? [
    describeGoalTrend(pick.home, pick.teamMetrics?.home, over),
    describeGoalTrend(pick.away, pick.teamMetrics?.away, over),
  ].filter(Boolean) : [];

  const rank = pick.rank === 1
    ? "This was our highest-ranked free pick among the matches our model analysed for that day’s slate."
    : "This was our second-highest-ranked free pick among the matches our model analysed for that day’s slate.";

  return (
    <section className={styles.panel} aria-labelledby="why-picked">
      <h2 id="why-picked">Why we picked this match</h2>
      <p>
        We picked {pick.selection} goals for {pick.home} vs {pick.away}.
        {trends.length > 0 ? ` ${trends.join(" ")}` : ""}
        {" "}The model estimated a {pick.modelProbabilityPct}% chance of the pick landing.
      </p>
      <p>
        {rank} We ranked candidates by model confidence and used the estimated probability to break ties.
        {pick.confidenceBand === "fallback"
          ? ` At ${pick.confidencePct}% confidence, it was below our usual 75% threshold but still ranked high enough to make the slate.`
          : ""}
      </p>
    </section>
  );
}

function TeamStatistics({ pick }: { pick: Prediction }) {
  const home = pick.teamMetrics?.home;
  const away = pick.teamMetrics?.away;
  const rows = metrics.flatMap(({ key, label, format }) => {
    const homeValue = metricValue(home, key);
    const awayValue = metricValue(away, key);
    if (homeValue === undefined && awayValue === undefined) return [];
    return [{
      key,
      label,
      home: homeValue === undefined ? "—" : format(homeValue),
      away: awayValue === undefined ? "—" : format(awayValue),
    }];
  });

  if (!rows.length) return null;

  return (
    <section className={styles.panel} aria-labelledby="team-stats">
      <h2 id="team-stats">Pre-match team statistics</h2>
      <p>These are the match samples recorded when the pick was published.</p>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">{pick.home}</th>
              <th scope="col">{pick.away}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.label}</th>
                <td>{row.home}</td>
                <td>{row.away}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function FreePredictionPage({ params }: Props) {
  const { pick, path } = await readPrediction((await params).slug);
  const name = `${pick.home} vs ${pick.away} Prediction`;
  const breadcrumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{name:"Home",item:SITE_URL+"/"},{name:"Football predictions",item:SITE_URL+predictionArchivePath},{name,item:SITE_URL+path}].map((item,i)=>({"@type":"ListItem",position:i+1,...item})) };
  const kickoff = Date.parse(pick.kickoffAt ?? "");
  const score = predictionScore(pick);
  const league = leagueLinks.find(({ country, name }) =>
    pick.country?.toLowerCase() === country.toLowerCase() &&
    pick.competition.toLowerCase() === name.toLowerCase(),
  );

  return (
    <article className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, "\\u003c") }} />
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <Link href={predictionArchivePath}>Football predictions</Link><span aria-current="page">{name}</span>
      </nav>

      <header className={styles.hero}>
        <p><CompetitionBadges id={pick.leagueId} country={pick.country} size={30}/>{pick.competition}{pick.country && ` · ${pick.country}`}</p>
        <h1><MatchNames home={pick.home} away={pick.away} homeLogo={pick.homeLogo} awayLogo={pick.awayLogo} size={42}/> Prediction</h1>
        {pick.kickoffAt && Number.isFinite(kickoff) && (
          <p>Kickoff <time dateTime={pick.kickoffAt}>{kickoffFormat.format(kickoff)}</time></p>
        )}
        <p>Published <time dateTime={pick.publishedAt}>{kickoffFormat.format(new Date(pick.publishedAt))}</time></p>
      </header>

      <section className={styles.panel} aria-labelledby="published-pick">
        <h2 id="published-pick">Official free pick · {pick.selection}</h2>
        <dl className={styles.metrics}>
          <div className={styles.metric}>
            <dt>Published odds</dt>
            <dd><strong>{pick.odds?.toFixed(2) ?? "Unavailable"}</strong></dd>
            {pick.odds !== null && pick.bookmakerName && <dd>{pick.bookmakerName}</dd>}
          </div>
          <div className={styles.metric}>
            <dt>Model probability</dt>
            <dd><strong>{pick.modelProbabilityPct}%</strong></dd>
          </div>
          <div className={styles.metric}>
            <dt>Model confidence</dt>
            <dd><strong>{pick.confidencePct}%</strong></dd>
          </div>
        </dl>
        <AddToBetslip pick={pick} />
      </section>

      <PickExplanation pick={pick} />

      <TeamStatistics pick={pick} />

      <section className={styles.panel} aria-labelledby="match-result">
        <h2 id="match-result">Match result and settlement</h2>
        {!score && <LiveMatchScore fixtureId={pick.fixtureId} kickoffAt={pick.kickoffAt} resultStatus={pick.resultStatus} />}
        {score && <p>Final score <strong>{pick.home} {score} {pick.away}</strong></p>}
        <p>Pick result <strong>{predictionResultLabels[pick.resultStatus]}</strong></p>
      </section>

      <nav className={styles.nav} aria-label="Related pages">
        <Link href={predictionArchivePath}>Browse more free predictions</Link>
        <Link href="/today">Today’s Free Picks</Link>
        <Link href={league ? `/statistics/leagues/${league.slug}` : "/statistics/leagues"}>
          {league ? `${league.name} statistics` : "League statistics"}
        </Link>
      </nav>
    </article>
  );
}
