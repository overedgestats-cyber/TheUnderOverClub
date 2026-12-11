import { CompetitionBadges, ClubBadge } from "@/components/football/FootballBadges";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { getTeamDirectory, summarize, teamPath } from "@/lib/seo-stats/team-stats";
import styles from "../centre.module.css";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("Football Team Statistics | Goals, BTTS & Form","Explore current-season team statistics for 15 European domestic leagues. Compare goals, BTTS, form and home and away records.","/statistics/teams");
const pct = (n: number, total: number) => total ? (100*n/total).toFixed(1)+"%" : "—";

export default async function TeamDirectory() {
  const { groups, partial } = await getTeamDirectory();
  return <main className={styles.page}>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/statistics">Football statistics</Link> / Teams</nav>
    <header className={styles.hero}><span className={styles.eyebrow}>SEASON {groups[0].season}/{String(groups[0].season+1).slice(-2)}</span><h1>Football Team Statistics</h1><p>Compare teams across 15 European domestic leagues using completed domestic league fixtures. Select a team for scoring trends, home and away records and recent results.</p></header>
    <nav className={styles.nav} aria-label="Jump to league">{groups.map(g=><a href={"#"+g.league.slug} key={g.league.id}><CompetitionBadges id={g.league.id} country={g.league.country} size={22}/>{g.league.name}</a>)}</nav>
    {partial && <p className={styles.note}>Some league data is temporarily unavailable.</p>}
    {groups.map(g=><section className={styles.panel} id={g.league.slug} key={g.league.id}><h2><Link href={"/statistics/leagues/"+g.league.slug}><CompetitionBadges id={g.league.id} country={g.league.country} size={30}/>{g.league.name}</Link> team statistics</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Team</th><th scope="col">Played</th><th scope="col">Goals/game</th><th scope="col">Over 2.5</th><th scope="col">Under 2.5</th><th scope="col">BTTS</th></tr></thead><tbody>{g.teams.map(t=>{const s=summarize(t.matches);return <tr key={t.id}><th scope="row"><Link href={teamPath(t)} prefetch={false}><ClubBadge id={t.id} size={24}/>{t.name} statistics</Link></th><td>{s.n}</td><td>{((s.gf+s.ga)/s.n).toFixed(2)}</td><td>{pct(s.over,s.n)}</td><td>{pct(s.under,s.n)}</td><td>{pct(s.btts,s.n)}</td></tr>})}</tbody></table></div></section>)}
    <p className={styles.note}>Source: API-Football. Season rates are descriptive statistics, not predictions. Updated periodically.</p>
    <nav className={styles.nav}><Link href="/statistics/compare">Compare football teams</Link><Link href="/statistics/leagues">Football league statistics</Link><Link href="/predictions">Football match analysis</Link><Link href="/today">Today's free football predictions</Link></nav>
  </main>;
}
