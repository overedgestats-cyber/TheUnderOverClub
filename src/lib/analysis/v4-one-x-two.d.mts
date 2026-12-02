export type V4Selection = "home" | "draw" | "away";
export type V4Probabilities = Record<V4Selection, number>;
export type V4MarketOdd = {
  market: string;
  selection: string;
  odds: number;
  source?: string | null;
  fairProbability?: number | null;
  fairProbabilitySource?: string | null;
};
export type V4TeamView = {
  overall?: { sampleSize?: number; standingsCoverage?: number };
  venue?: { sampleSize?: number; standingsCoverage?: number };
};
export type V4StrengthModel = {
  oneXTwo?: {
    rawOpponentAdjusted?: V4Probabilities;
    poisson?: V4Probabilities;
    empirical?: V4Probabilities;
  };
  home?: V4TeamView;
  away?: V4TeamView;
};
export type V4Candidate = {
  selection: V4Selection;
  modelProbability: number | null;
  odds: number | null;
  bookmakerFairProbability: number | null;
  breakEvenProbability: number | null;
  edgeOverBreakEven: number | null;
  fairEdge: number | null;
  expectedReturn: number | null;
  qualifies: boolean;
  rejectionReasons: string[];
};
export type V4Live = {
  version: string;
  productionImpact: "one_x_two_only_when_enabled";
  modelBasis: string;
  bookmakerUsage: "valuation_only";
  dataQuality: number;
  homeHistoricalMatches: number;
  awayHistoricalMatches: number;
  opponentStandingsCoverage: number;
  capturedAt: string | null;
  fixtureKickoff: string | null;
  preKickoff: boolean;
  probabilities: V4Probabilities | null;
  poisson: V4Probabilities | null;
  empirical: V4Probabilities | null;
  selectionRules: Readonly<Record<string, number>>;
  candidates: V4Candidate[];
  bestValuePick: V4Candidate | null;
  trackingCandidate: V4Candidate | null;
  warning: string;
};
export const V4_LIVE_RULES: Readonly<Record<string, number>>;
export function buildOneXTwoV4Live(args: {
  v3b: V4StrengthModel | null;
  consensusOdds: V4MarketOdd[];
  dataQuality: number;
  capturedAt?: string | null;
  fixtureKickoff?: string | null;
}): V4Live;
