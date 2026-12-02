import TodayFreePicks from "@/components/free-picks/TodayFreePicks";
import { pageMetadata } from "@/lib/seo/metadata";
import { getPublicFreePicks } from "@/lib/free-picks/public-free-picks";

export const metadata = pageMetadata(
  "Today’s Free Football Picks | Over/Under 2.5 Goals",
  "View today's free Over/Under 2.5 football predictions, published odds and model confidence. Explore transparent historical ROI and settled results.",
  "/today",
);

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TodayPage() {
  const data = await getPublicFreePicks();
  return <TodayFreePicks data={data} />;
}
