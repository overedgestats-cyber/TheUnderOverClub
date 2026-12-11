import Link from "next/link";
import {pageMetadata} from "@/lib/seo/metadata";
import {statisticsLinks} from "@/lib/seo-stats/navigation";
import styles from "./centre.module.css";
export const metadata = pageMetadata("Football Statistics & Prediction Results | ROI and League Stats","Explore free and premium picks performance, football league Over 2.5, Under 2.5 and BTTS statistics.","/statistics");
export default function StatisticsCentre(){
  return <main className={styles.page}>
    <header className={styles.hero}><span className={styles.eyebrow}>FOOTBALL DATA & ANALYTICS</span><h1>Football Statistics &amp; Prediction Results</h1><p>Explore current-season football league statistics, goal trends, BTTS rates and historical prediction results with transparent ROI.</p></header>
    <section><h2 className={styles.heading}>Team Statistics</h2><div className={styles.grid}><Link className={styles.card} href="/statistics/teams"><h3>Football Team Statistics</h3><p>Season goal trends, BTTS, home and away form and recent results for 15 European domestic leagues.</p><span className={styles.arrow}>Explore teams →</span></Link></div></section>
    {([{name:"Picks Performance",cards:statisticsLinks.slice(0,2)},{name:"League Statistics",cards:statisticsLinks.slice(2)}]).map(group=><section key={group.name}><h2 className={styles.heading}>{group.name}</h2><div className={styles.grid}>{group.cards.map(card=><Link className={styles.card} key={card.href} href={card.href}><h3>{card.name}</h3><p>{card.description}</p><span className={styles.arrow}>View statistics →</span></Link>)}</div></section>)}
  </main>;
}
