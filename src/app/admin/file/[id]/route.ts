// One attached file. Always a download, so nothing a stranger sent can run as a page of this site.
import { contributionFile, isAdmin } from "@/data/admin";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Not allowed", { status: 401 });
  const { id } = await params, f = /^[0-9a-f-]{36}$/.test(id) ? await contributionFile(id) : null; if (!f) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(f.data, "base64"), { headers: { "content-type": f.type, "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, "x-content-type-options": "nosniff", "cache-control": "private, no-store" } });
}
