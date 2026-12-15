import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Let a production build use its own folder so it does not erase the
  // `next dev` compile cache in `.next/dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // "standalone" is for Docker. `npm run preview` turns it off so that
  // `next start` runs locally without the standalone warning.
  output: process.env.NEXT_STANDALONE === "0" ? undefined : "standalone",
  outputFileTracingRoot: __dirname,
  turbopack: {},
  outputFileTracingExcludes: {
    "*": ["./.agents/**", "./.claude/**", "./.freebuff/**", "./agent/**"],
  },
  webpack: (config) => {
    config.resolve.alias["@"] = path.resolve(__dirname, "src");
    config.resolve.alias["better-sqlite3"] = false;
    return config;
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.r2.dev" },
      { protocol: "https", hostname: "*.r2.cloudflarestorage.com" },
    ],
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // No X-Frame-Options: host panels show the app in an iframe.
          { key: "X-XSS-Protection", value: "1; mode=block" },
        ],
      },
    ];
  },
};

export default nextConfig;