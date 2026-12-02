"use client";



import type { VoidPickHistoryRow } from "@/lib/statistics/void-history";
import VoidHistoryPanel from "@/components/statistics/VoidHistoryPanel";
import Link from "next/link";

import RetroHero from "@/components/retro/RetroHero";

import styles from "./StatisticsDashboard.module.css";

type Streak = {
  result: "won" | "lost" | null;
  count: number;
};

type PerformanceSummary = {
  totalPicks: number;
  settledPicks: number;
  resolvedPicks: number;
  pendingPicks: number;
  won: number;
  lost: number;
  void: number;
  unitsProfit: number;
  roiPct: number;
  averageOdds: number | null;
  currentStreak: Streak;
};

type MarketSummary = PerformanceSummary & {
  market: string;
};

type MonthSummary = PerformanceSummary & {
  month: string;
};

type StatisticsPayload = {
  voidPicks?: VoidPickHistoryRow[];
  overall: PerformanceSummary;
  byMarket?: MarketSummary[];
  byMonth?: MonthSummary[];
};

type Props = {
  data: StatisticsPayload;
  view: "free" | "paid";
};

type Tone =
  | "green"
  | "gold"
  | "blue"
  | "purple"
  | "orange"
  | "neutral";

const MARKET_LABELS: Record<string, string> = {
  ou25: "O/U 2.5",
  btts: "BTTS",
  one_x_two: "1X2",
  double_chance: "DOUBLE CHANCE",
};

function signed(value: number, suffix = "") {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}${suffix}`;
}

function streakLabel(streak: Streak) {
  if (!streak.result || streak.count === 0) {
    return "—";
  }

  return `${streak.result === "won" ? "W" : "L"}${streak.count}`;
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: string;
  label: string;
  value: string;
  sub?: string;
  tone: Tone;
}) {
  return (
    <div className={`${styles.metricCard} ${styles[tone]}`}>
      <span className={styles.metricIcon}>{icon}</span>
      <div>
        <span className={styles.metricLabel}>{label}</span>
        <strong className={styles.metricValue}>{value}</strong>
        {sub ? <small>{sub}</small> : null}
      </div>
    </div>
  );
}

function PerformanceSection({
  title,
  eyebrow,
  summary,
  markets,
  months,
  voids,
}: {
  title: string;
  eyebrow: string;
  summary: PerformanceSummary;
  markets?: MarketSummary[];
  months?: MonthSummary[];
  voids?: VoidPickHistoryRow[];
}) {
  const hasSettledPicks = summary.settledPicks > 0;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h2>{title}</h2>
        </div>

        <div className={styles.recordBadge}>
          {summary.settledPicks} SETTLED · {summary.void} VOID · {summary.pendingPicks} PENDING
        </div>
      </div>

      <div className={styles.metricGrid}>
        <MetricCard
          icon="▥"
          label="ROI"
          value={signed(summary.roiPct, "%")}
          sub="Settled priced picks"
          tone="purple"
        />

        <MetricCard
          icon="●"
          label="UNITS PROFIT"
          value={signed(summary.unitsProfit)}
          sub="1 unit per pick"
          tone="gold"
        />

        <MetricCard
          icon="◎"
          label="TOTAL PICKS"
          value={String(summary.totalPicks)}
          sub={`${summary.pendingPicks} pending`}
          tone="blue"
        />

        {title !== "FREE PICKS" && (
        <MetricCard
          icon="▲"
          label="SETTLED PICKS"
          value={String(summary.settledPicks)}
          sub={`${summary.won}W · ${summary.lost}L${
            summary.void > 0 ? ` · ${summary.void}V` : ""
          }`}
          tone="green"
        />
        )}
        <MetricCard
          icon="◇"
          label="VOID PICKS"
          value={String(summary.void)}
          sub="Stake refunded · 0 units P/L"
          tone="neutral"
        />


        <MetricCard
          icon="◆"
          label="AVG ODDS"
          value={
            summary.averageOdds === null
              ? "—"
              : summary.averageOdds.toFixed(2)
          }
          sub="Published odds"
          tone="orange"
        />

        <MetricCard
          icon="■"
          label="CURRENT STREAK"
          value={streakLabel(summary.currentStreak)}
          sub="Resolved picks only"
          tone="neutral"
        />
      </div>

      {hasSettledPicks ? null : (
        <div className={styles.emptyState}>
          <span>▦</span>
          <div>
            <strong>NO SETTLED PICKS YET</strong>
            <p>
              Performance will appear automatically after genuine published
              picks settle.
            </p>
          </div>
        </div>
      )}

      {markets ? (
        <div className={styles.panel}>
          <div className={styles.panelHeading}>
            <span>★</span>
            <h3>PERFORMANCE BY MARKET</h3>
          </div>

          <div className={styles.marketTable}>
            <div className={styles.tableHeader}>
              <span>MARKET</span>
              <span>PICKS</span>
              <span>SETTLED</span>
              <span>UNITS</span>
              <span>ROI</span>
            </div>

            {markets.filter((row) => row.market !== "one_x_two").map((row) => (
              <div className={styles.tableRow} key={row.market}>
                <strong>
                  {MARKET_LABELS[row.market] ?? row.market.toUpperCase()}
                </strong>
                <span>{row.totalPicks}</span>
                <span>{row.settledPicks}</span>
                <span>{signed(row.unitsProfit)}</span>
                <span>{signed(row.roiPct, "%")}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {months ? (
        <div className={styles.panel}>
          <div className={styles.panelHeading}>
            <span>◆</span>
            <h3>MONTHLY PERFORMANCE</h3>
          </div>

          {months.length === 0 ? (
            <div className={styles.panelEmpty}>
              MONTHLY HISTORY WILL APPEAR AFTER THE FIRST SETTLED PICKS.
            </div>
          ) : (
            <div className={styles.marketTable}>
              <div className={styles.tableHeader}>
                <span>MONTH</span>
                <span>PICKS</span>
                <span>SETTLED</span>
                <span>UNITS</span>
                <span>ROI</span>
              </div>

              {[...months].reverse().map((row) => (
                <div className={styles.tableRow} key={row.month}>
                  <strong>{row.month}</strong>
                  <span>{row.totalPicks}</span>
                  <span>{row.settledPicks}</span>
                  <span>{signed(row.unitsProfit)}</span>
                  <span>{signed(row.roiPct, "%")}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
          <VoidHistoryPanel picks={voids ?? []} />
    </section>
  );
}

export default function StatisticsDashboard({data, view}: Props) {
  const free = view === "free";
  return (
    <main className={styles.page}>
      <RetroHero eyebrow="PICKS PERFORMANCE" title={free ? "Free Picks Statistics" : "Paid Picks Statistics"} subtitle="Real published odds and recorded results." badge="1 UNIT PER OFFICIAL PICK" />
      <div className={styles.statsActions}>
        <nav className={styles.tabs} aria-label="Picks performance">
          <Link className={free ? styles.tabActive : styles.tab} href="/statistics/free-picks" aria-current={free ? "page" : undefined}>FREE PICKS</Link>
          <Link className={!free ? styles.tabActive : styles.tab} href="/statistics/paid-picks" aria-current={!free ? "page" : undefined}>PAID PICKS</Link>
        </nav>
        <Link className={styles.leagueStatsLink} href="/statistics">STATISTICS CENTRE</Link>
      </div>
      <PerformanceSection eyebrow={free ? "FREE RECORD" : "MEMBER RECORD"} title={free ? "FREE PICKS" : "PAID PICKS"} summary={data.overall} markets={data.byMarket} months={data.byMonth} voids={data.voidPicks} />
      <div className={styles.disclaimer}>{!free && "Paid statistics cover Over/Under 2.5, BTTS and Double Chance. "}Statistics use settled picks stored in the live database. ROI uses a fixed 1-unit stake per priced won/lost pick; VOID stakes are refunded and excluded from ROI. Units use published odds. Data timezone: Europe/Sofia.</div>
    </main>
  );
}
