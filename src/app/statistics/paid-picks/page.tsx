import StatisticsDashboard from "@/components/statistics/StatisticsDashboard";
import {pageMetadata} from "@/lib/seo/metadata";
import {getRecommendationStatistics} from "@/lib/statistics/recommendation-statistics";
export const metadata = pageMetadata("Premium Picks Statistics | ROI & Results","Historical premium football picks performance, ROI, unit profit, published odds and monthly results.","/statistics/paid-picks");
export const dynamic = "force-dynamic";
export default async function Page(){const data=await getRecommendationStatistics("paid");return <StatisticsDashboard data={data} view="paid" />;}
