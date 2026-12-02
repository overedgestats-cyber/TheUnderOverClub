import StatisticsDashboard from "@/components/statistics/StatisticsDashboard";
import { pageMetadata } from "@/lib/seo/metadata";
import {
  getCombinedStatistics,
  getRecommendationStatistics,
} from "@/lib/statistics/recommendation-statistics";

export const metadata = pageMetadata(
  "Football Picks ROI & Results | Free and Paid Statistics",
  "Explore tracked football prediction results with separate Free Picks and Paid Picks ROI, unit profit, settled picks, average odds and monthly performance.",
  "/statistics",
);

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function StatisticsPage() {
  const [free, paid, overview] =
    await Promise.all([
      getRecommendationStatistics("free"),
      getRecommendationStatistics("paid"),
      getCombinedStatistics(),
    ]);

  return (
    <StatisticsDashboard
      free={free}
      paid={paid}
      overview={overview}
    />
  );
}
