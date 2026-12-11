import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Brand aliases preserve existing canonical URLs and all subscription checks.
  async redirects() {
    return [
      {source:"/premium-picks/:path*",destination:"/paid-picks/:path*",permanent:true},
      {source:"/statistics/premium-picks",destination:"/statistics/paid-picks",permanent:true},
    ];
  },
  async headers() {
    return ["/account/:path*", "/paid-picks/:path*", "/premium/:path*", "/sign-in/:path*", "/sign-up/:path*", "/game/:path*"].map(source => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default nextConfig;
