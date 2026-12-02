import { getVoidPickHistory } from "@/lib/statistics/void-history";
import "server-only";

import {
  createAdminSupabaseClient,
} from "@/lib/supabase/admin";
import {
  sofiaMonthKey,
  summarizePerformance,
  type PerformanceRow,
} from "@/lib/statistics/helpers";

export type StatisticsAccessTier =
  | "free"
  | "paid";

type RecommendationRow =
  PerformanceRow & {
    id: string;
    access_tier:
      StatisticsAccessTier;
    market:
      | "ou25"
      | "btts"
      | "one_x_two"
      | "double_chance";
    selection: string;
  };

function db() {
  return createAdminSupabaseClient() as any;
}

function marketBreakdown(
  rows: RecommendationRow[],
) {
  const markets = [
    "ou25",
    "btts",
    "double_chance",
  ] as const;

  return markets.map(
    (market) => ({
      market,
      ...summarizePerformance(
        rows.filter(
          (row) =>
            row.market ===
            market,
        ),
      ),
    }),
  );
}

function monthBreakdown(
  rows: RecommendationRow[],
) {
  const monthMap =
    new Map<
      string,
      RecommendationRow[]
    >();

  for (const row of rows) {
    const month =
      sofiaMonthKey(
        row.published_at,
      );

    const bucket =
      monthMap.get(month) ??
      [];

    bucket.push(row);

    monthMap.set(
      month,
      bucket,
    );
  }

  return Array.from(
    monthMap.entries(),
  )
    .sort(
      ([first], [second]) =>
        first.localeCompare(second),
    )
    .map(
      ([month, monthRows]) => ({
        month,
        ...summarizePerformance(
          monthRows,
        ),
      }),
    );
}

async function loadRows(tier: StatisticsAccessTier): Promise<RecommendationRow[]> {
  const rows: RecommendationRow[] = [];
  const client = db();
  for (let offset = 0; ; offset += 500) {
    let query = client.from(tier === "paid" ? "recommendations" : "free_pick_publications")
      .select("id,market,selection,odds,published_at,result_status,unit_profit")
      .order("published_at", { ascending: true }).order("id", { ascending: true })
      .range(offset, offset + 499);
    if (tier === "paid") query = query.eq("access_tier", "paid");
    const { data, error } = await query;
    if (error) throw new Error(`Could not load ${tier} statistics: ${error.message}`);
    rows.push(...(data ?? []).map((row: Omit<RecommendationRow, "access_tier">) => ({ ...row, access_tier: tier })));
    if (!data || data.length < 500) break;
  }
  return rows;
}
const loadPaidRecommendations = () => loadRows("paid");
const loadFreePicks = () => loadRows("free");

export async function getRecommendationStatistics(
  accessTier:
    StatisticsAccessTier,
) {
  const rows =
    accessTier === "free"
      ? await loadFreePicks()
      : await loadPaidRecommendations();

  return {
    generatedAt:
      new Date().toISOString(),
    timezone:
      "Europe/Sofia",
    accessTier,
    stakingModel:
      "1 unit per pick",
    definitions: {
      winRate:
        "wins / (wins + losses); voids excluded",
      roi:
        "net unit profit / priced won-or-lost stakes; voids and pending picks excluded",
      unitsProfit:
        "win = odds - 1, loss = -1, void = 0; unpriced Free Picks excluded from unit/ROI calculations",
    },
    overall:
      summarizePerformance(rows),
    byMarket:
      marketBreakdown(rows),
    byMonth:
      monthBreakdown(rows),
    voidPicks: await getVoidPickHistory(accessTier),
  };
}

export async function getCombinedStatistics() {
  const [
    freeRows,
    paidRows,
  ] = await Promise.all([
    loadFreePicks(),
    loadPaidRecommendations(),
  ]);

  const rows = [
    ...freeRows,
    ...paidRows,
  ];

  return {
    generatedAt:
      new Date().toISOString(),
    timezone:
      "Europe/Sofia",
    combined:
      summarizePerformance(rows),
    free:
      summarizePerformance(
        freeRows,
      ),
    paid:
      summarizePerformance(
        paidRows,
      ),
    byMonth:
      monthBreakdown(rows),
  };
}
