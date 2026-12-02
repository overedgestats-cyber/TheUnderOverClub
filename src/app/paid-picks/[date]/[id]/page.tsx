import Link from "next/link";
import { notFound } from "next/navigation";

import { requirePaidPageAccess } from "@/lib/auth/entitlement";
import { getPaidPickDetail } from "@/lib/paid-picks/public-paid-picks";

import styles from "../../../statistics/centre.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ date: string; id: string }> };
type Detail = NonNullable<Awaited<ReturnType<typeof getPaidPickDetail>>>;
type Pick = Detail["pick"];

const kickoffFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Sofia",
  dateStyle: "long",
  timeStyle: "short",
});

function numberAt(value: unknown, ...keys: string[]): number | null {
  for (const key of keys) {
    if (!value || typeof value !== "object" || !Object.prototype.hasOwnProperty.call(value, key)) return null;
    value = (value as Record<string, unknown>)[key];
  }
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatNumber(value: number) {
  return value.toFixed(2);
}

function rate(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function signed(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}`;
}

function sofiaTime(value: string | null) {
  const millis = Date.parse(value ?? "");
  return Number.isFinite(millis) ? kickoffFormat.format(millis) : null;
}

function describeSelection(pick: Pick) {
  switch (pick.selection.toLowerCase()) {
    case "over 2.5": return "the match finishes with at least three goals";
    case "under 2.5": return "the match finishes with two goals or fewer";
    case "btts yes": return "both teams score";
    case "btts no": return "at least one team finishes without scoring";
    case "1x": return `${pick.home} win or draw`;
    case "x2": return `${pick.away} win or draw`;
    case "12": return "either team wins";
    default: return null;
  }
}

function marketEvidence({ pick, snapshot }: Detail) {
  const selection = pick.selection.toLowerCase();
  if (pick.market === "O/U 2.5" || pick.market === "BTTS") {
    const overUnder = pick.market === "O/U 2.5";
    const metric = overUnder
      ? (selection.startsWith("over") ? "over25Rate" : "under25Rate")
      : (selection === "btts no" ? "failedToScoreRate" : "scoredRate");
    const home = numberAt(snapshot, "home", "overall", metric);
    const away = numberAt(snapshot, "away", "overall", metric);
    if (home !== null && away !== null) {
      if (overUnder) {
        const goals = metric === "over25Rate" ? "at least three goals" : "two goals or fewer";
        return `There were ${goals} in ${rate(home)} of ${pick.home}’s recent matches and ${rate(away)} of ${pick.away}’s.`;
      }
      const trend = metric === "scoredRate" ? "scored" : "failed to score";
      return `${pick.home} ${trend} in ${rate(home)} of their recent sample, and ${pick.away} ${trend} in ${rate(away)} of theirs.`;
    }
  }
  if (pick.market === "Double Chance") {
    const home = numberAt(snapshot, "home", "venue", "unbeatenRate");
    const away = numberAt(snapshot, "away", "venue", "unbeatenRate");
    if (selection === "1x" && home !== null) return `${pick.home} avoided defeat in ${rate(home)} of their home sample.`;
    if (selection === "x2" && away !== null) return `${pick.away} avoided defeat in ${rate(away)} of their away sample.`;
    if (selection === "12") {
      const homeDraw = numberAt(snapshot, "home", "venue", "drawRate");
      const awayDraw = numberAt(snapshot, "away", "venue", "drawRate");
      if (homeDraw !== null && awayDraw !== null) return `Draws accounted for ${rate(homeDraw)} of ${pick.home}’s home sample and ${rate(awayDraw)} of ${pick.away}’s away sample.`;
    }
  }
  return null;
}

const teamMetrics = [
  ["sampleSize", "Matches sampled", String],
  ["wins", "Wins", String],
  ["draws", "Draws", String],
  ["losses", "Losses", String],
  ["goalsForAverage", "Goals scored per match", formatNumber],
  ["goalsAgainstAverage", "Goals conceded per match", formatNumber],
  ["over25Rate", "Over 2.5 goals", rate],
  ["under25Rate", "Under 2.5 goals", rate],
  ["bttsRate", "Both teams scored", rate],
  ["scoredRate", "Scored at least once", rate],
  ["cleanSheetRate", "Clean sheets", rate],
  ["failedToScoreRate", "Failed to score", rate],
  ["pointsPerGame", "Points per match", formatNumber],
] as const;

function TeamForm({ detail, venue }: { detail: Detail; venue: "overall" | "venue" }) {
  const { pick, snapshot } = detail;
  const homeSample = numberAt(snapshot, "home", venue, "sampleSize");
  const awaySample = numberAt(snapshot, "away", venue, "sampleSize");
  const rows = teamMetrics.flatMap(([key, label, format]) => {
    const read = (team: "home" | "away", sample: number | null) =>
      sample === 0 && key !== "sampleSize" ? null : numberAt(snapshot, team, venue, key);
    const home = read("home", homeSample);
    const away = read("away", awaySample);
    return home === null && away === null ? [] : [{
      label,
      home: home === null ? "—" : format(home),
      away: away === null ? "—" : format(away),
    }];
  });
  if (!rows.length) return null;

  return (
    <section className={styles.panel}>
      <h2>{venue === "overall" ? "Recent team form" : "Home and away form"}</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">{pick.home}{venue === "venue" && " at home"}</th>
              <th scope="col">{pick.away}{venue === "venue" && " away"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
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

export default async function PaidPickPage({ params }: Props) {
  const { date, id } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const dateValue = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(dateValue.getTime()) || dateValue.toISOString().slice(0, 10) !== date) notFound();

  await requirePaidPageAccess(date);
  const detail = await getPaidPickDetail(date, id);
  if (!detail) notFound();

  const { pick, snapshot, publishedAt } = detail;
  const kickoff = sofiaTime(pick.kickoffAt);
  const published = sofiaTime(publishedAt);
  const outcome = describeSelection(pick);
  const evidence = marketEvidence(detail);
  const homeProjection = numberAt(snapshot, "expectedGoals", "home");
  const awayProjection = numberAt(snapshot, "expectedGoals", "away");
  const h2hSample = numberAt(snapshot, "headToHead", "sampleSize");
  const h2hOver = numberAt(snapshot, "headToHead", "over25Rate");
  const h2hBtts = numberAt(snapshot, "headToHead", "bttsRate");
  const confidenceFactors = [
    ["dataQuality", "Data quality"],
    ["modelAgreement", "Agreement between model estimates"],
    ["formConsistency", "Consistency of team form"],
    ["headToHeadSupport", "Support from previous meetings"],
  ].flatMap(([key, label]) => {
    const value = numberAt(snapshot, "candidate", "confidenceBreakdown", key);
    return value === null ? [] : [{ label, value }];
  });
  const result = pick.resultStatus;
  const score = pick.finalHomeScore !== null && pick.finalAwayScore !== null
    ? `${pick.finalHomeScore}–${pick.finalAwayScore}`
    : null;

  return (
    <article className={styles.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/paid-picks">Paid Picks board</Link></nav>
      <header className={styles.hero}>
        <p>{pick.competition}{pick.country && ` · ${pick.country}`}</p>
        <h1>{pick.home} vs {pick.away}</h1>
        <p>{pick.market} · {pick.selection} · Published odds {pick.odds.toFixed(2)}{pick.bookmakerName && ` · ${pick.bookmakerName}`}</p>
        {kickoff && <p>Kickoff <time dateTime={pick.kickoffAt ?? undefined}>{kickoff}</time> (Sofia time)</p>}
        {published && <p>Published <time dateTime={publishedAt ?? undefined}>{published}</time> (Sofia time)</p>}
      </header>

      <section className={styles.panel}>
        <h2>Why we picked this bet</h2>
        <p>We picked {pick.selection} for {pick.home} vs {pick.away}.
          {outcome && ` The bet wins if ${outcome}.`}
          {` Our model gave that outcome a ${pick.modelProbabilityPct.toFixed(1)}% chance.`}
          {evidence && ` ${evidence}`}
        </p>
        {pick.fairBookmakerProbabilityPct !== null && (
          <p>At publication, the fair market estimate was {pick.fairBookmakerProbabilityPct.toFixed(1)}%.
            {pick.fairValueEdgePct !== null && ` The gap between our estimate and the market was ${signed(pick.fairValueEdgePct)} percentage points.`}
            {pick.odds > 1 && ` At the published price of ${pick.odds.toFixed(2)}, the bet would need to win ${rate(1 / pick.odds)} of the time to break even.`}
          </p>
        )}
        <p>The model rated its confidence at {pick.confidencePct.toFixed(1)}%. Confidence reflects how consistent the model signals and underlying data were at publication.</p>
        {confidenceFactors.length > 0 && (
          <ul>{confidenceFactors.map(({ label, value }) => <li key={label}>{label} {rate(value)}</li>)}</ul>
        )}
      </section>

      {pick.expectedGoalsTotal !== null && (
        <section className={styles.panel}>
          <h2>Projected goals</h2>
          <p>The model’s pre-match estimate was {formatNumber(pick.expectedGoalsTotal)} goals in total.
            {homeProjection !== null && awayProjection !== null &&
              ` That breaks down to ${formatNumber(homeProjection)} for ${pick.home} and ${formatNumber(awayProjection)} for ${pick.away}.`}
          </p>
        </section>
      )}

      <TeamForm detail={detail} venue="overall" />
      <TeamForm detail={detail} venue="venue" />

      {h2hSample !== null && h2hSample > 0 && (
        <section className={styles.panel}>
          <h2>Previous meetings</h2>
          <p>The model had {h2hSample} previous {h2hSample === 1 ? "meeting" : "meetings"} in its sample.
            {h2hOver !== null && ` At least three goals were scored in ${rate(h2hOver)} of those matches.`}
            {h2hBtts !== null && ` Both teams scored in ${rate(h2hBtts)} of them.`}
          </p>
        </section>
      )}

      <section className={styles.panel}>
        <h2>Result and settlement</h2>
        {score && <p>Final score <strong>{pick.home} {score} {pick.away}</strong></p>}
        <p>Pick result <strong>{result.charAt(0).toUpperCase() + result.slice(1)}</strong></p>
        {pick.unitProfit !== null && <p>Net return {pick.unitProfit.toFixed(2)} units</p>}
      </section>
    </article>
  );
}
