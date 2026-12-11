import { MatchNames, CompetitionBadges } from "@/components/football/FootballBadges";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import {
  getFreePredictionPage,
  predictionsPerPage,
} from "@/lib/free-picks/public-free-picks";
import {
  predictionArchivePage,
  predictionDate,
  predictionPath,
  predictionResultLabels,
  predictionScore,
} from "@/lib/free-picks/prediction-url";
import { pageMetadata } from "@/lib/seo/metadata";

import styles from "../statistics/centre.module.css";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ page?: string | string[] }> };

async function readPage({ searchParams }: Props) {
  const { page } = await searchParams;
  if (page === undefined) return 1;
  if (page === "1") permanentRedirect(predictionArchivePage(1));
  if (typeof page !== "string" || !/^[1-9]\d*$/.test(page)) notFound();

  const number = Number(page);
  if (!Number.isSafeInteger(number * predictionsPerPage) ||
      number * predictionsPerPage > 2_147_483_647) notFound();
  return number;
}

export async function generateMetadata(props: Props) {
  const page = await readPage(props);
  const title = page === 1 ? "Football Match Predictions & Analysis" : `Football Match Predictions & Analysis – Page ${page}`;
  return pageMetadata(
    title,
    "Browse football match predictions and statistical pre-match analysis, including Over/Under 2.5 selections, original odds, final scores and results.",
    predictionArchivePage(page),
  );
}

export default async function PredictionsArchive(props: Props) {
  const page = await readPage(props);
  const { picks, hasNext } = await getFreePredictionPage(page);
  if (page > 1 && picks.length === 0) notFound();

  return (
    <div className={styles.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-current="page">Free Pick archive</span>
      </nav>

      <header className={styles.hero}>
        <h1>Football Match Predictions & Analysis</h1>
        <p>Explore our published free football predictions, with pre-match team statistics, model probabilities and original odds. Select a match to read its analysis and follow its live score or final result.</p>
      </header>

      <nav className={styles.nav}><Link href="/analysis">Explore all top-five league fixtures and match analysis</Link><Link href="/statistics/teams">Football team statistics</Link></nav>
      <nav className={styles.nav} aria-label="Football prediction markets"><Link href="/predictions/over-2-5">Over 2.5 goals predictions</Link><Link href="/predictions/under-2-5">Under 2.5 goals predictions</Link><Link href="/predictions/btts">BTTS analysis</Link></nav>
      <section className={styles.panel} aria-labelledby="archive-heading">
        <h2 id="archive-heading">Free football predictions and match results</h2>
        {picks.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Match</th>
                  <th scope="col">Match date</th>
                  <th scope="col">Pick</th>
                  <th scope="col">Odds</th>
                  <th scope="col">Final score</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {picks.map((pick) => (
                  <tr key={pick.id}>
                    <th scope="row">
                      <Link href={predictionPath(pick)}><MatchNames home={pick.home} away={pick.away} homeLogo={pick.homeLogo} awayLogo={pick.awayLogo} size={24}/> prediction</Link>
                      <br />
                      <small><CompetitionBadges id={pick.leagueId} country={pick.country} size={20}/>{pick.competition}</small>
                    </th>
                    <td><time dateTime={predictionDate(pick)}>{predictionDate(pick)}</time></td>
                    <td>{pick.selection}</td>
                    <td>{pick.odds?.toFixed(2) ?? "—"}</td>
                    <td>{predictionScore(pick) ?? "—"}</td>
                    <td>{predictionResultLabels[pick.resultStatus]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>No free predictions have been published yet.</p>}
      </section>

      {(hasNext || page > 1) && (
        <nav className={styles.nav} aria-label="Archive pages">
          {page > 1 && <Link href={predictionArchivePage(page - 1)}>Newer picks</Link>}
          {hasNext && <Link href={predictionArchivePage(page + 1)}>Older picks</Link>}
        </nav>
      )}

      <nav className={styles.nav} aria-label="Free Picks">
        <Link href="/today">Today’s free football predictions &amp; tips</Link>
        <Link href="/statistics/leagues">Football league statistics</Link>
        <Link href="/statistics/free-picks">Free Picks performance</Link>
      </nav>
    </div>
  );
}
