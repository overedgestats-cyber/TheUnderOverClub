import Link from "next/link";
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
import { pageMetadata } from "@/lib/seo/metadata";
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
  timeZone: "Europe/Sofia",
  dateStyle: "long",
  timeStyle: "short",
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
  const { pick } = await readPrediction((await params).slug);
  const kickoff = Date.parse(pick.kickoffAt ?? "");
  const score = predictionScore(pick);
  const league = leagueLinks.find(({ country, name }) =>
    pick.country?.toLowerCase() === country.toLowerCase() &&
    pick.competition.toLowerCase() === name.toLowerCase(),
  );

  return (
    <article className={styles.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <Link href={predictionArchivePath}>Free Pick archive</Link>
      </nav>

      <header className={styles.hero}>
        <p>{pick.competition}{pick.country && ` · ${pick.country}`}</p>
        <h1>{pick.home} vs {pick.away} Prediction</h1>
        {pick.kickoffAt && Number.isFinite(kickoff) && (
          <p>Kickoff <time dateTime={pick.kickoffAt}>{kickoffFormat.format(kickoff)}</time> (Sofia time)</p>
        )}
        <p>Published <time dateTime={pick.publishedAt}>{kickoffFormat.format(new Date(pick.publishedAt))}</time> (Sofia time)</p>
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
        <ul>
          {pick.analysisReasons.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      </section>

      <TeamStatistics pick={pick} />

      <section className={styles.panel} aria-labelledby="match-result">
        <h2 id="match-result">Match result and settlement</h2>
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
