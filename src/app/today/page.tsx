import TodayFreePicks from "@/components/free-picks/TodayFreePicks";
import { pageMetadata } from "@/lib/seo/metadata";
import { getPublicFreePicks } from "@/lib/free-picks/public-free-picks";

export const metadata = pageMetadata(
  "Today's Free Football Predictions & Tips",
  "See today's published free football tips for Over/Under 2.5 goals, with match analysis, model probabilities, original odds, live scores and results.",
  "/today",
);

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TodayPage() {
  const data = await getPublicFreePicks();
  return <TodayFreePicks data={data} />;
}
