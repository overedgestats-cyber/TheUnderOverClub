import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return ["/account/:path*", "/paid-picks/:path*", "/premium/:path*", "/sign-in/:path*", "/sign-up/:path*", "/game/:path*"].map(source => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default nextConfig;
