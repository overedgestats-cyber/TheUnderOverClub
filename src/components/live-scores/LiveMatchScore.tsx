"use client";

import { useEffect, useSyncExternalStore } from "react";

type Score = {
  fixtureId: number;
  status: string;
  elapsed: number | null;
  home: number | null;
  away: number | null;
  updatedAt: string;
};

type Snapshot = {
  scores: ReadonlyMap<number, Score>;
  failed: boolean;
  clock: number;
};

const empty: Snapshot = { scores: new Map(), failed: false, clock: 0 };
let snapshot = empty;
const listeners = new Set<() => void>();
const watches = new Set<{ id: number; kickoff: number }>();
const terminal = new Set(["FT", "AET", "PEN", "CANC", "ABD", "AWD", "WO", "PST"]);
const active = new Set(["1H", "2H", "ET", "P", "LIVE"]);
let timer: ReturnType<typeof setInterval> | null = null;
let lastAttempt = 0;
let loading = false;
const refreshMs = 60_000;
const maxWatchMs = 8 * 60 * 60_000;

function notify(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
const getSnapshot = () => snapshot;
const getServerSnapshot = () => empty;

async function poll() {
  if (typeof document === "undefined" || document.visibilityState === "hidden") return;
  const now = Date.now();
  const due = [...watches].some(({ id, kickoff }) =>
    now >= kickoff && now - kickoff < maxWatchMs &&
    !terminal.has(snapshot.scores.get(id)?.status ?? ""),
  );
  if (!due || loading || now - lastAttempt < refreshMs) return;
  lastAttempt = now;
  loading = true;
  try {
    const response = await fetch("/api/live-scores", { credentials: "same-origin", signal: AbortSignal.timeout(55_000) });
    if (!response.ok) throw new Error("Score feed unavailable");
    const payload = await response.json() as { scores?: Score[]; partial?: boolean };
    if (!Array.isArray(payload.scores)) throw new Error("Invalid score feed");
    const scores = new Map(snapshot.scores);
    for (const score of payload.scores) {
      if (!Number.isSafeInteger(score.fixtureId) || typeof score.status !== "string" ||
          !Number.isFinite(Date.parse(score.updatedAt))) continue;
      const previous = scores.get(score.fixtureId);
      if (!previous || Date.parse(score.updatedAt) >= Date.parse(previous.updatedAt)) scores.set(score.fixtureId, score);
    }
    notify({ scores, failed: false, clock: Date.now() });
  } catch {
    // Preserve the last known score, but do not label it as current.
    notify({ ...snapshot, failed: true, clock: Date.now() });
  } finally {
    loading = false;
  }
}

function watch(id: number, kickoff: number) {
  const item = { id, kickoff };
  watches.add(item);
  if (!timer) {
    timer = setInterval(() => { void poll(); }, 15_000);
    document.addEventListener("visibilitychange", poll);
  }
  void poll();
  return () => {
    watches.delete(item);
    if (!watches.size && timer) {
      clearInterval(timer);
      timer = null;
      document.removeEventListener("visibilitychange", poll);
    }
  };
}

export function useLiveScoreSnapshot() { return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot); }
export function watchLiveScore(id:number, kickoff:number) { return watch(id,kickoff); }

function statusText(status: string, elapsed: number | null) {
  if (active.has(status)) {
    if (status === "P") return "PENALTIES";
    return elapsed === null ? "LIVE" : "LIVE · " + elapsed + "'";
  }
  return ({
    HT: "HALF-TIME", BT: "BREAK", FT: "FULL-TIME", AET: "AFTER EXTRA TIME",
    PEN: "AFTER PENALTIES", PST: "POSTPONED", CANC: "CANCELLED",
    ABD: "ABANDONED", AWD: "AWARDED", WO: "WALKOVER", SUSP: "SUSPENDED", INT: "INTERRUPTED",
  } as Record<string, string>)[status] ?? null;
}

export default function LiveMatchScore({
  fixtureId, kickoffAt, resultStatus = "pending",
  finalHomeScore = null, finalAwayScore = null, fullWidth = false,
}: {
  fixtureId: number | null;
  kickoffAt?: string | null;
  resultStatus?: string;
  finalHomeScore?: number | null;
  finalAwayScore?: number | null;
  fullWidth?: boolean;
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const kickoff = Date.parse(kickoffAt ?? "");
  useEffect(() => {
    if (fixtureId === null || !Number.isFinite(kickoff) || resultStatus !== "pending") return;
    return watch(fixtureId, kickoff);
  }, [fixtureId, kickoff, resultStatus]);

  const settled = resultStatus !== "pending";
  const score = fixtureId === null ? undefined : state.scores.get(fixtureId);
  const official = settled && finalHomeScore !== null && finalAwayScore !== null;
  if (settled && !official) return null;
  if (!official && !score) return null;

  const stale = !official && !!score && !terminal.has(score.status) &&
    (state.failed || state.clock - Date.parse(score.updatedAt) > 180_000);
  const label = official ? "FINAL" : stale ? "LAST KNOWN SCORE" : statusText(score!.status, score!.elapsed);
  if (!label) return null;
  const home = official ? finalHomeScore : score!.home;
  const away = official ? finalAwayScore : score!.away;
  const live = !official && !stale && !!score && (active.has(score.status) || score.status === "HT");
  return (
    <span style={{
      display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center",
      gap: "4px 8px", gridColumn: fullWidth ? "1 / -1" : undefined,
      marginTop: 6, padding: "5px 8px", borderRadius: 6,
      border: "1px solid #2a404b", background: "#142630",
      color: live ? "#00e676" : "#b9c9d4", fontSize: 11,
      fontWeight: 700, textAlign: "center", lineHeight: 1.4,
    }} title={score ? "Provider score updated " + score.updatedAt : "Settled match score"}>
      <span>{live ? "● " : ""}{label}</span>
      {home !== null && away !== null && <span style={{ fontSize: 15, fontVariantNumeric: "tabular-nums" }}>{home} – {away}</span>}
    </span>
  );
}
