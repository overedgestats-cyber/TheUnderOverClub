import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "The Under Over Club",
    short_name: "Under Over Club",
    description: "Daily football picks and transparent performance statistics.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#071218",
    theme_color: "#071218",
    icons: [
      { src: "/_next/image?url=%2Ficon.png&w=256&q=75", sizes: "256x256", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
