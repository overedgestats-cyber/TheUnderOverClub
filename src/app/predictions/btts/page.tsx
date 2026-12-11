import MarketPage, { marketMetadata } from "@/components/seo/MarketPage";
export const dynamic = "force-dynamic";
export const metadata = marketMetadata("btts");
export default function Page(){return <MarketPage market="btts" />;}
