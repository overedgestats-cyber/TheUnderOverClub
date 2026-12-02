/**
 * The Under Over Club - Paid 1X2 V4 production candidate.
 * Team-strength probabilities are taken exclusively from V3B's pre-price
 * rawOpponentAdjusted vector. Bookmaker odds are used only for bet valuation.
 * Integrated only into 1X2 recommendations when PAID_1X2_V4_ENABLED is not false.
 */

const OUTCOMES = ["home", "draw", "away"];
const FINITE = (x) => typeof x === "number" && Number.isFinite(x);
const round = (x, digits = 6) => x === null ? null : Number(x.toFixed(digits));
const bounded = (n, min, max) => Math.max(min, Math.min(max, n));

/** Conservative launch safety thresholds. These are not statistically optimized or proven profitable. */
export const V4_LIVE_RULES = Object.freeze({
  minDataQuality: 0.7,
  minHistoricalMatchesPerTeam: 8,
  minOpponentStandingsCoverage: 0.5,
  minExpectedReturn: 0.08,
  minEdgeOverBreakEven: 0.045,
  maxFairMarketDifference: 0.12,
  lowFairMarketProbability: 0.18,
  maxLowProbabilityRatio: 2.25,
  maxPoissonEmpiricalDifference: 0.15,
});

function asThree(raw) {
  if (!raw || OUTCOMES.some((key) => !FINITE(raw[key]) || raw[key] < 0)) {
    return null;
  }
  const sum = OUTCOMES.reduce((value, key) => value + raw[key], 0);
  if (sum <= 0) return null;
  return Object.fromEntries(OUTCOMES.map((key) => [key, raw[key] / sum]));
}

function sampleSize(team, field) {
  const n = team?.[field]?.sampleSize;
  return FINITE(n) ? n : 0;
}

function coverage(team) {
  const metrics = [team?.overall?.standingsCoverage, team?.venue?.standingsCoverage]
    .filter((n) => FINITE(n));
  if (!metrics.length) return 0;
  return bounded(metrics.reduce((sum, n) => sum + n, 0) / metrics.length, 0, 1);
}

function exactOdds(consensusOdds, selection) {
  const found = Array.isArray(consensusOdds)
    ? consensusOdds.find((row) => row?.market === "one_x_two" && row?.selection === selection)
    : null;
  if (!found || !FINITE(found.odds) || found.odds <= 1) return null;
  const fair = FINITE(found.fairProbability) && found.fairProbability > 0 && found.fairProbability < 1
    ? found.fairProbability : null;
  return {
    odds: found.odds,
    source: found.source ?? null,
    fairProbability: fair,
    fairProbabilitySource: found.fairProbabilitySource ?? null,
  };
}

/**
 * Candidate = independently eligible Home, Draw or Away outcome.
 * Bookmaker prices do not enter the estimated probability function.
 * Each prediction is associated with exactly one captured pre-kickoff slate.
 */
export function buildOneXTwoV4Live({
  v3b,
  consensusOdds,
  dataQuality,
  capturedAt = null,
  fixtureKickoff = null,
}) {
  const p = asThree(v3b?.oneXTwo?.rawOpponentAdjusted);
  const poisson = asThree(v3b?.oneXTwo?.poisson);
  const empirical = asThree(v3b?.oneXTwo?.empirical);
  const q = FINITE(dataQuality) ? dataQuality : 0;
  const homeSample = sampleSize(v3b?.home, "overall");
  const awaySample = sampleSize(v3b?.away, "overall");
  const strengthCoverage = (coverage(v3b?.home) + coverage(v3b?.away)) / 2;
  const capturedMs = Date.parse(capturedAt ?? "");
  const kickoffMs = Date.parse(fixtureKickoff ?? "");
  const beforeKickoff = Number.isFinite(capturedMs) && Number.isFinite(kickoffMs)
    ? capturedMs < kickoffMs : false;

  const globalReasons = [];
  if (!p) globalReasons.push("invalid_team_strength_probabilities");
  if (!FINITE(dataQuality) || q < V4_LIVE_RULES.minDataQuality) globalReasons.push("low_data_quality");
  if (homeSample < V4_LIVE_RULES.minHistoricalMatchesPerTeam ||
      awaySample < V4_LIVE_RULES.minHistoricalMatchesPerTeam) globalReasons.push("insufficient_team_history");
  if (strengthCoverage < V4_LIVE_RULES.minOpponentStandingsCoverage) globalReasons.push("insufficient_opponent_strength_coverage");
  if (!beforeKickoff) globalReasons.push("not_pre_kickoff");

  const candidates = OUTCOMES.map((selection) => {
    const price = exactOdds(consensusOdds, selection);
    const probability = p?.[selection] ?? null;
    const breakEvenProbability = price ? 1 / price.odds : null;
    const edgeOverBreakEven = probability !== null && breakEvenProbability !== null
      ? probability - breakEvenProbability : null;
    const expectedReturn = probability !== null && price ? probability * price.odds - 1 : null;
    const fairEdge = probability !== null && price?.fairProbability !== null && price?.fairProbability !== undefined
      ? probability - price.fairProbability : null;
    const modelDifference = poisson && empirical
      ? Math.abs(poisson[selection] - empirical[selection]) : null;

    const rejectionReasons = [...globalReasons];
    if (!price) rejectionReasons.push("missing_exact_1x2_odds");
    if (edgeOverBreakEven === null || edgeOverBreakEven < V4_LIVE_RULES.minEdgeOverBreakEven)
      rejectionReasons.push("insufficient_edge_over_break_even");
    if (expectedReturn === null || expectedReturn < V4_LIVE_RULES.minExpectedReturn)
      rejectionReasons.push("insufficient_expected_return");
    if (fairEdge === null) rejectionReasons.push("missing_fair_bookmaker_probability");
    if (fairEdge !== null && fairEdge >= V4_LIVE_RULES.maxFairMarketDifference)
      rejectionReasons.push("extreme_model_market_disagreement");
    if (price?.fairProbability !== null && price?.fairProbability !== undefined &&
        price.fairProbability < V4_LIVE_RULES.lowFairMarketProbability &&
        probability !== null && probability / price.fairProbability >= V4_LIVE_RULES.maxLowProbabilityRatio)
      rejectionReasons.push("unreliable_longshot_disagreement");
    if (modelDifference === null) rejectionReasons.push("missing_probability_component_comparison");
    if (modelDifference !== null && modelDifference > V4_LIVE_RULES.maxPoissonEmpiricalDifference)
      rejectionReasons.push("model_component_disagreement");

    return {
      selection,
      modelProbability: probability === null ? null : round(probability),
      odds: price ? round(price.odds) : null,
      oddsSource: price?.source ?? null,
      bookmakerFairProbability: price?.fairProbability === null || price?.fairProbability === undefined
        ? null : round(price.fairProbability),
      breakEvenProbability: round(breakEvenProbability),
      edgeOverBreakEven: round(edgeOverBreakEven),
      fairEdge: round(fairEdge),
      expectedReturn: round(expectedReturn),
      componentDisagreement: round(modelDifference),
      qualifies: rejectionReasons.length === 0,
      rejectionReasons,
    };
  });
  const eligible = candidates.filter((c) => c.qualifies)
    .sort((a, b) => b.expectedReturn - a.expectedReturn || b.edgeOverBreakEven - a.edgeOverBreakEven);

  return {
    version: "paid-1x2-v4-live-1",
    productionImpact: "one_x_two_only_when_enabled",
    modelBasis: "v3b_raw_opponent_adjusted_without_bookmaker_prior",
    bookmakerUsage: "valuation_only",
    selectionRules: V4_LIVE_RULES,
    dataQuality: round(q),
    homeHistoricalMatches: homeSample,
    awayHistoricalMatches: awaySample,
    opponentStandingsCoverage: round(strengthCoverage),
    capturedAt,
    fixtureKickoff,
    poisson,
    empirical,
    preKickoff: beforeKickoff,
    probabilities: p ? Object.fromEntries(OUTCOMES.map((s) => [s, round(p[s])])) : null,
    candidates,
    bestValuePick: eligible[0] ?? null,
    trackingCandidate: [...candidates].sort((a,b) =>
      (b.expectedReturn ?? -Infinity) - (a.expectedReturn ?? -Infinity) ||
      (b.edgeOverBreakEven ?? -Infinity) - (a.edgeOverBreakEven ?? -Infinity) ||
      (b.modelProbability ?? 0) - (a.modelProbability ?? 0))[0] ?? null,
    warning: "Selection controls are conservative but not proven profitable. Keep monitoring out-of-sample ROI and calibration.",
  };
}
