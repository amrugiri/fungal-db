import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be opened from other machines. Set DEV_ORIGINS in .env.local, separated by commas.
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",") ?? [],
};

export default nextConfig;
