import StatisticsDashboard from "@/components/statistics/StatisticsDashboard";
import {pageMetadata} from "@/lib/seo/metadata";
import {getRecommendationStatistics} from "@/lib/statistics/recommendation-statistics";
export const metadata = pageMetadata("Free Picks Statistics | ROI & Results","Historical free football picks performance, ROI, unit profit, published odds and monthly results.","/statistics/free-picks");
export const dynamic = "force-dynamic";
export default async function Page(){const data=await getRecommendationStatistics("free");return <StatisticsDashboard data={data} view="free" />;}
