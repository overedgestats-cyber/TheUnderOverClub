"use client";

import { useState } from "react";
import styles from "@/app/statistics/centre.module.css";

type Row = { label: string; home: string; away: string };

export default function MatchComparison({ home, away, overall, venue }: {
  home: string;
  away: string;
  overall: Row[];
  venue: Row[];
}) {
  const [split, setSplit] = useState(false);
  if (!overall.length && !venue.length) return (
    <section className={styles.panel} id="match-comparison">
      <h2>Match comparison</h2>
      <p>Team form was unavailable in the saved analysis.</p>
    </section>
  );

  const showVenue = (split && venue.length > 0) || overall.length === 0;
  return (
    <section className={styles.panel} id="match-comparison">
      <h2>Match comparison</h2>
      <p>Compare the team records saved when this pick was published.</p>
      {showVenue && <p>The model uses overall form for a team when it has fewer than three matches at the relevant venue.</p>}
      {overall.length > 0 && venue.length > 0 && (
        <div className={styles.nav} role="group" aria-label="Team form sample">
          <button type="button" aria-pressed={!showVenue} onClick={() => setSplit(false)}>Overall form</button>
          <button type="button" aria-pressed={showVenue} onClick={() => setSplit(true)}>Home and away form</button>
        </div>
      )}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th scope="col">Metric</th><th scope="col">{home}{showVenue && " at home"}</th><th scope="col">{away}{showVenue && " away"}</th></tr></thead>
          <tbody>{(showVenue ? venue : overall).map(row => (
            <tr key={row.label}><th scope="row">{row.label}</th><td>{row.home}</td><td>{row.away}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}
