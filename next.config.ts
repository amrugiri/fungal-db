import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pictures never change under the same name, so browsers may keep them and need not ask again.
  headers: async () => [
    { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    { source: "/:dir(species|models)/:file*.:ext(jpg|webp|glb)", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
  ],
  // Lets the dev server be opened from other machines. Set DEV_ORIGINS in .env.local, separated by commas.
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",") ?? [],
};

export default nextConfig;
