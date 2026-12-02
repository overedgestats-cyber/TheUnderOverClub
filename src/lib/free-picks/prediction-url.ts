import type { PublicFreePick } from "./public-free-picks";

export const predictionArchivePath = "/predictions";

const pickIdPattern = /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function predictionId(slug: string) {
  return slug.match(pickIdPattern)?.[0].toLowerCase();
}

function teamSlug(name: string, fallback: string) {
  return name.normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "") || fallback;
}

export function predictionDate(pick: Pick<PublicFreePick, "date" | "kickoffAt">) {
  const kickoff = Date.parse(pick.kickoffAt ?? "");
  if (!Number.isFinite(kickoff)) return pick.date;

  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(kickoff);
}

export function predictionPath(pick: Pick<PublicFreePick, "id" | "date" | "kickoffAt" | "home" | "away">) {
  const home = teamSlug(pick.home, "home");
  const away = teamSlug(pick.away, "away");
  return `${predictionArchivePath}/${home}-vs-${away}-${predictionDate(pick)}-${pick.id}`;
}

export function predictionArchivePage(page: number) {
  return page === 1 ? predictionArchivePath : `${predictionArchivePath}?page=${page}`;
}

export const predictionResultLabels = {
  pending: "Pending",
  won: "Won",
  lost: "Lost",
  void: "Void",
} as const;

export function predictionScore(pick: Pick<PublicFreePick, "finalHomeScore" | "finalAwayScore">) {
  if (pick.finalHomeScore == null || pick.finalAwayScore == null) return null;
  return `${pick.finalHomeScore}–${pick.finalAwayScore}`;
}
