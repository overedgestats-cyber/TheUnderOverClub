import "server-only";
import { automationDates } from "@/lib/automation/dates";
import { settleFreePicks } from "@/lib/free-picks/free-picks-settlement";
import { settlePaidAnalysis } from "@/lib/settlement/settle-paid-analysis";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

async function historicalDates(before: string): Promise<string[]> {
  const client = createAdminSupabaseClient();
  const dates = new Set<string>();
  const runIds = new Set<string>();
  async function pagePending(table: string, columns: string, fn: (row: any) => void) {
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await client.from(table).select(columns)
        .eq('result_status', 'pending').order('id')
        .range(offset, offset + 499);
      if (error) throw new Error(`Could not audit pending ${table}: ${error.message}`);
      for (const row of data ?? []) fn(row);
      if (!data || data.length < 500) break;
    }
  }
  await pagePending('free_pick_publications', 'id,publication_date', (row) => {
    if (row.publication_date && row.publication_date < before) dates.add(row.publication_date);
  });
  await pagePending('recommendations', 'id,publication_run_id', (row) => {
    if (row.publication_run_id) runIds.add(row.publication_run_id);
  });
  await pagePending('market_analysis_snapshots', 'id,publication_run_id', (row) => {
    if (row.publication_run_id) runIds.add(row.publication_run_id);
  });
  const ids = [...runIds];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await client.from('publication_runs')
      .select('id,publication_date').in('id', ids.slice(i, i + 100))
      .lt('publication_date', before);
    if (error) throw new Error(`Could not resolve pending paid dates: ${error.message}`);
    for (const row of data ?? []) if (row.publication_date) dates.add(row.publication_date);
  }
  return [...dates].sort();
}

export async function runSettlementReconciliation() {
  const { today, yesterday, twoDaysAgo } = automationDates();
  const dates = [twoDaysAgo, yesterday, today];
  const historical = await historicalDates(twoDaysAgo);
  // Rotate through older dates, including postponed fixtures, without letting an
  // unresolved old match permanently block the rest. Manual backfill handles bulk recovery.
  const day = Math.floor(Date.parse(`${today}T12:00:00Z`) / 86400000);
  for (let i = 0; i < Math.min(4, historical.length); i++) {
    dates.push(historical[(day * 4 + i) % historical.length]);
  }
  const results = [];
  const failures: Array<{ date: string; tier: string; error: string }> = [];
  for (const date of dates) {
    const result: Record<string, unknown> = { date };
    for (const [tier, settle] of [["paid", settlePaidAnalysis], ["free", settleFreePicks]] as const) {
      try { result[tier] = await settle({ date, commit: true }); }
      catch (error) {
        const message = error instanceof Error ? error.message : "Settlement failed";
        console.error(`[settlement] ${tier} ${date}:`, message);
        failures.push({ date, tier, error: message });
      }
    }
    results.push(result);
  }
  return { job: "settlement-reconciliation", timezone: "Europe/Sofia", ranAt: new Date().toISOString(), dates, results, failures };
}
