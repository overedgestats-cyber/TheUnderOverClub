import "server-only";

const API_FOOTBALL_BASE_URL =
  "https://v3.football.api-sports.io";

type ApiErrors =
  | unknown[]
  | Record<string, unknown>
  | string
  | null;

type ApiEnvelope<T> = {
  errors?: ApiErrors;
  results?: number;
  paging?: {
    current?: number;
    total?: number;
  };
  response?: T;
};

export type ApiFootballFixture = {
  fixture: {
    id: number;
    date: string;
    timestamp?: number;
    timezone?: string;
    venue?: { name?: string | null };
    status?: {
      long?: string;
      short?: string;
      elapsed?: number | null;
    };
  };
  league: {
    id: number;
    name: string;
    country?: string | null;
    season?: number;
    round?: string | null;
    logo?: string | null;
    flag?: string | null;
  };
  teams: {
    home: {
      id: number;
      name: string;
      logo?: string | null;
      winner?: boolean | null;
    };
    away: {
      id: number;
      name: string;
      logo?: string | null;
      winner?: boolean | null;
    };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
  score?: { halftime?: { home?: number | null; away?: number | null } };
};

export type ApiFootballOddsResponse = {
  league?: {
    id?: number;
    name?: string;
  };
  fixture?: {
    id?: number;
    timezone?: string;
    date?: string;
    timestamp?: number;
  };
  update?: string;
  bookmakers?: Array<{
    id?: number;
    name?: string;
    bets?: Array<{
      id?: number;
      name?: string;
      values?: Array<{
        value?: string;
        odd?: string;
      }>;
    }>;
  }>;
};

export type ApiFootballStanding = {
  rank: number;
  team: {
    id: number;
    name: string;
  };
  points: number;
  goalsDiff?: number;
  all: {
    played: number;
    win?: number;
    draw?: number;
    lose?: number;
    goals?: {
      for?: number;
      against?: number;
    };
  };
};

type ApiFootballStandingsResponse = {
  league?: {
    id?: number;
    name?: string;
    country?: string;
    season?: number;
    standings?: ApiFootballStanding[][];
  };
};

type ApiFootballStatus = {
  subscription?: {
    plan?: string;
    end?: string;
    active?: boolean;
  };
  requests?: {
    current?: number;
    limit_day?: number;
  };
};

function formatApiErrors(
  errors: ApiErrors | undefined,
): string | null {
  if (!errors) {
    return null;
  }

  if (typeof errors === "string") {
    return errors || null;
  }

  if (Array.isArray(errors)) {
    return errors.length
      ? JSON.stringify(errors)
      : null;
  }

  if (typeof errors === "object") {
    return Object.keys(errors).length
      ? JSON.stringify(errors)
      : null;
  }

  return String(errors);
}

const API_FOOTBALL_MIN_INTERVAL_MS = 250;

const API_FOOTBALL_RATE_LIMIT_RETRY_DELAYS_MS = [
  5_000,
  15_000,
  30_000,
];

let apiFootballThrottleTail: Promise<void> =
  Promise.resolve();

let apiFootballNextRequestAt = 0;

function apiFootballSleep(
  milliseconds: number,
) {
  return new Promise<void>(
    (resolve) => {
      setTimeout(
        resolve,
        milliseconds,
      );
    },
  );
}

async function reserveApiFootballRequestSlot() {
  const reservation =
    apiFootballThrottleTail.then(
      async () => {
        const now =
          Date.now();

        const waitMs =
          Math.max(
            0,
            apiFootballNextRequestAt -
              now,
          );

        if (waitMs > 0) {
          await apiFootballSleep(
            waitMs,
          );
        }

        apiFootballNextRequestAt =
          Date.now() +
          API_FOOTBALL_MIN_INTERVAL_MS;
      },
    );

  apiFootballThrottleTail =
    reservation.catch(
      () => undefined,
    );

  await reservation;
}

function isApiFootballRateLimitPayload(
  payload: unknown,
) {
  if (
    !payload ||
    typeof payload !== "object"
  ) {
    return false;
  }

  const errors =
    (
      payload as {
        errors?: unknown;
      }
    ).errors;

  if (!errors) {
    return false;
  }

  const text =
    typeof errors === "string"
      ? errors
      : JSON.stringify(
          errors,
        );

  return /rate\s*limit|ratelimit|too many requests|requests per minute|requests per second/i.test(
    text,
  );
}

function retryAfterMilliseconds(
  response: Response,
  fallback: number,
) {
  const raw =
    response.headers.get(
      "retry-after",
    );

  if (!raw) {
    return fallback;
  }

  const seconds =
    Number(raw);

  if (
    Number.isFinite(seconds) &&
    seconds > 0
  ) {
    return Math.ceil(
      seconds * 1000,
    );
  }

  const date =
    Date.parse(raw);

  if (
    Number.isFinite(date)
  ) {
    return Math.max(
      0,
      date - Date.now(),
    );
  }

  return fallback;
}

async function apiFootballFetchWithRateLimit(
  url: URL,
  apiKey: string,
): Promise<Response> {
  const totalAttempts =
    API_FOOTBALL_RATE_LIMIT_RETRY_DELAYS_MS.length +
    1;

  for (
    let attempt = 0;
    attempt < totalAttempts;
    attempt += 1
  ) {
    await reserveApiFootballRequestSlot();

    const response =
      await fetch(
        url,
        {
          method: "GET",
          headers: {
            "x-apisports-key":
              apiKey,
          },
          cache:
            "no-store",
        },
      );

    let rateLimited =
      response.status === 429;

    if (!rateLimited) {
      const contentType =
        response.headers.get(
          "content-type",
        ) ?? "";

      if (
        contentType.includes(
          "application/json",
        )
      ) {
        try {
          const payload =
            await response
              .clone()
              .json();

          rateLimited =
            isApiFootballRateLimitPayload(
              payload,
            );
        }
        catch {
          // The normal parser below will handle malformed responses.
        }
      }
    }

    if (!rateLimited) {
      return response;
    }

    const isLastAttempt =
      attempt ===
      totalAttempts - 1;

    if (isLastAttempt) {
      return response;
    }

    const fallbackDelay =
      API_FOOTBALL_RATE_LIMIT_RETRY_DELAYS_MS[
        attempt
      ];

    const waitMs =
      retryAfterMilliseconds(
        response,
        fallbackDelay,
      );

    console.warn(
      `[API-Football] Rate limit reached. Retrying in ${waitMs}ms.`,
    );

    await apiFootballSleep(
      waitMs,
    );
  }

  throw new Error(
    "API-Football request retry loop exited unexpectedly.",
  );
}
async function apiFootballEnvelope<T>(
  path: string,
  params: Record<string, string | number> = {},
): Promise<ApiEnvelope<T>> {
  const apiKey =
    process.env.API_FOOTBALL_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      "Missing API_FOOTBALL_KEY in .env.local",
    );
  }

  const url = new URL(
    `${API_FOOTBALL_BASE_URL}${path}`,
  );

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const response =
    await apiFootballFetchWithRateLimit(
      url,
      apiKey,
    );

  const data =
    (await response.json()) as ApiEnvelope<T>;

  const apiError = formatApiErrors(data.errors);

  if (!response.ok) {
    throw new Error(
      `API-Football HTTP ${response.status}: ${
        apiError ?? "Unknown error"
      }`,
    );
  }

  if (apiError) {
    throw new Error(
      `API-Football error: ${apiError}`,
    );
  }

  return data;
}

async function apiFootballRequest<T>(
  path: string,
  params: Record<string, string | number> = {},
): Promise<T> {
  const data =
    await apiFootballEnvelope<T>(
      path,
      params,
    );

  if (data.response === undefined) {
    throw new Error(
      "API-Football returned no response data",
    );
  }

  return data.response;
}

export function getApiFootballStatus() {
  return apiFootballRequest<ApiFootballStatus>(
    "/status",
  );
}

export function getFixturesByDate(
  date: string,
  timezone = "Europe/Sofia",
) {
  return apiFootballRequest<ApiFootballFixture[]>(
    "/fixtures",
    {
      date,
      timezone,
    },
  );
}

export function getRecentTeamFixtures(
  teamId: number,
  last = 24,
) {
  return apiFootballRequest<ApiFootballFixture[]>(
    "/fixtures",
    {
      team: teamId,
      last,
      status: "FT-AET-PEN",
    },
  );
}

export function getHeadToHeadFixtures(
  firstTeamId: number,
  secondTeamId: number,
  last = 8,
) {
  return apiFootballRequest<ApiFootballFixture[]>(
    "/fixtures/headtohead",
    {
      h2h: `${firstTeamId}-${secondTeamId}`,
      last,
      status: "FT-AET-PEN",
    },
  );
}

export async function getOddsForFixture(
  fixtureId: number,
) {
  const combined: ApiFootballOddsResponse[] = [];

  let page = 1;
  let totalPages = 1;

  do {
    const data =
      await apiFootballEnvelope<
        ApiFootballOddsResponse[]
      >(
        "/odds",
        {
          fixture: fixtureId,
          page,
        },
      );

    combined.push(
      ...(data.response ?? []),
    );

    totalPages =
      data.paging?.total ?? 1;

    page += 1;
  } while (page <= totalPages);

  return combined;
}


export async function getStandings(
  leagueId: number,
  season: number,
): Promise<ApiFootballStanding[]> {
  const response =
    await apiFootballRequest<
      ApiFootballStandingsResponse[]
    >(
      "/standings",
      {
        league: leagueId,
        season,
      },
    );

  const groups =
    response.flatMap(
      (item) =>
        item.league?.standings ??
        [],
    );

  return groups.flat();
}

export async function getFixtureById(id: number): Promise<ApiFootballFixture | null> {
  const fixtures = await apiFootballRequest<ApiFootballFixture[]>("/fixtures", { id });
  return fixtures[0] ?? null;
}

// Entire league schedule, including scheduled and completed fixtures.
export function getLeagueSeasonFixtures(leagueId: number, season: number) {
  return apiFootballRequest<ApiFootballFixture[]>("/fixtures", { league: leagueId, season, timezone: "UTC" });
}

export type ApiPlayerLeader = {player:{id:number;name:string;photo?:string};statistics?:Array<{team?:{id:number;name:string;logo?:string};league?:{id:number;season?:number};games?:{appearences?:number|null};goals?:{total?:number|null;assists?:number|null}}>};
export function getPlayerLeaders(league:number,season:number,metric:"topscorers"|"topassists"){
  return apiFootballRequest<ApiPlayerLeader[]>("/players/"+metric,{league,season});
}

export type ApiDetailedFixture = ApiFootballFixture & {statistics?: Array<{team?:{id?:number};statistics?:Array<{type?:string;value?:number|string|null}>}>};
export function getFixtureDetailsByIds(ids:number[]){
  if(!ids.length||ids.length>20||ids.some(id=>!Number.isSafeInteger(id)||id<=0))throw new Error("Invalid fixture batch");
  return apiFootballRequest<ApiDetailedFixture[]>("/fixtures",{ids:ids.join("-")});
}

export async function getCompetitionSeasons(id:number){
 const rows=await apiFootballRequest<Array<{league:{id:number};seasons:Array<{year:number}>}>>("/leagues",{id});
 return [...new Set((rows.find(r=>r.league.id===id)?.seasons??[]).map(s=>s.year).filter(y=>Number.isSafeInteger(y)&&y>=1900))];
}
