// Called by scripts/load.mjs after new data is published. Old values must never linger, so nothing stale is served.
import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

export async function POST(request: Request) {
  const want = Buffer.from(process.env.REFRESH_SECRET ?? ""), got = Buffer.from(request.headers.get("x-refresh-secret") ?? "");
  if (!want.length || want.length !== got.length || !timingSafeEqual(want, got)) return new Response("Not allowed", { status: 401 });
  revalidateTag("species", { expire: 0 });
  return Response.json({ refreshed: true });
}
