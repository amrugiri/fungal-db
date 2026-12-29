import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pictures never change under the same name, so a resized copy can be kept for a month.
  images: { minimumCacheTTL: 2678400 },
  // Lets the dev server be opened from other machines. Set DEV_ORIGINS in .env.local, separated by commas.
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",") ?? [],
};

export default nextConfig;
