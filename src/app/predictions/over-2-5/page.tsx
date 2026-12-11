import MarketPage, { marketMetadata } from "@/components/seo/MarketPage";
export const dynamic = "force-dynamic";
export const metadata = marketMetadata("over-2-5");
export default function Page(){return <MarketPage market="over-2-5" />;}
