import MarketPage, { marketMetadata } from "@/components/seo/MarketPage";
export const dynamic = "force-dynamic";
export const metadata = marketMetadata("under-2-5");
export default function Page(){return <MarketPage market="under-2-5" />;}
