import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // The root layout lives under [lang], so unmatched URLs need their own document.
    globalNotFound: true
  }
};

export default nextConfig;
