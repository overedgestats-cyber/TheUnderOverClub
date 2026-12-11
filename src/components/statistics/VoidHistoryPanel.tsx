"use client";
import { ClubBadge, CompetitionBadges } from "@/components/football/FootballBadges";

import type { VoidPickHistoryRow } from "@/lib/statistics/void-history";
import styles from "./VoidHistoryPanel.module.css";

const MARKET_NAMES: Record<string, string> = {
  ou25: "O/U 2.5",
  btts: "BTTS",
  one_x_two: "1X2",
  double_chance: "DOUBLE CHANCE",
};

function dateCentral(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    timeZoneName: "short",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export default function VoidHistoryPanel({ picks }: { picks: VoidPickHistoryRow[] }) {
  return (
    <section className={styles.panel} aria-label="VOID games history">
      <h3 className={styles.title}>◇ VOID GAMES HISTORY ({picks.length})</h3>
      {picks.length === 0 ? (
        <p className={styles.empty}>NO VOID PICKS RECORDED.</p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">KICKOFF (CET / CEST)</th>
                <th scope="col">MATCH / LEAGUE</th>
                <th scope="col">PICK</th>
                <th scope="col">ODDS</th>
                <th scope="col">RESULT</th>
              </tr>
            </thead>
            <tbody>
              {picks.map((pick) => (
                <tr key={pick.id}>
                  <td>{dateCentral(pick.kickoffAt ?? pick.publishedAt)}</td>
                  <td>
                    <strong><ClubBadge logo={pick.homeLogo}/><ClubBadge logo={pick.awayLogo}/>{pick.match}</strong>
                    <small><CompetitionBadges id={pick.leagueId} country={pick.country} size={20}/>{pick.competition}</small>
                  </td>
                  <td>
                    {MARKET_NAMES[pick.market] ?? pick.market.toUpperCase()}
                    <small>{pick.selection.replaceAll("_", " ").toUpperCase()}</small>
                  </td>
                  <td>{pick.odds === null ? "—" : pick.odds.toFixed(2)}</td>
                  <td className={styles.result}>
                    VOID
                    <small>Stake refunded · 0.00 units</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
