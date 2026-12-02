export const leagueLinks = [
  { key: "england-premier-league", slug: "premier-league", name: "Premier League", country: "England" },
  { key: "germany-bundesliga", slug: "bundesliga", name: "Bundesliga", country: "Germany" },
  { key: "netherlands-eredivisie", slug: "eredivisie", name: "Eredivisie", country: "Netherlands" },
  { key: "spain-la-liga", slug: "la-liga", name: "La Liga", country: "Spain" },
  { key: "italy-serie-a", slug: "serie-a", name: "Serie A", country: "Italy" },
  { key: "france-ligue-1", slug: "ligue-1", name: "Ligue 1", country: "France" },
  { key: "portugal-primeira-liga", slug: "primeira-liga", name: "Primeira Liga", country: "Portugal" },
  { key: "belgium-pro-league", slug: "belgian-pro-league", name: "Belgian Pro League", country: "Belgium" },
  { key: "switzerland-super-league", slug: "swiss-super-league", name: "Swiss Super League", country: "Switzerland" },
  { key: "turkey-super-lig", slug: "super-lig", name: "Süper Lig", country: "Turkey" },
] as const;
export const marketLinks = [
  {slug: "over-2-5", key: "over25", name: "Over 2.5 Goals", description: "Rank leagues by the share of matches with three or more goals."},
  {slug: "under-2-5", key: "under25", name: "Under 2.5 Goals", description: "Rank leagues by the share of matches with at most two goals."},
  {slug: "btts", key: "btts", name: "Both Teams to Score", description: "Rank leagues by the share of matches where both teams score."},
] as const;
export const statisticsLinks = [
  {href:"/statistics/free-picks",name:"Free Picks Performance",description:"Published free selections, ROI, profit, average odds and monthly results."},
  {href:"/statistics/paid-picks",name:"Paid Picks Performance",description:"Published premium model results, ROI and performance by market."},
  ...marketLinks.map(m=>({href:"/statistics/leagues/"+m.slug,name:m.name,description:m.description})),
  {href:"/statistics/leagues",name:"Explore All Leagues",description:"Season statistics for each of the ten covered competitions."},
];
