// Takes one contribution. It is stored for the owner to review; nothing reaches the site from here.
import { after } from "next/server";
import { rpc } from "@/data/admin";
import { readForm } from "@/data/contribute";
import { allSpecies } from "@/data/db";
import { notify } from "@/data/notify";

const no = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(request: Request) {
  const from = request.headers.get("origin"); if (from && new URL(from).host !== (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) return no("Send this from the site's own form.", 403);
  let f: FormData; try { f = await request.formData(); } catch { return no("The form could not be read. If you attached files, try smaller ones."); }
  if (f.get("website")) return Response.json({ ok: true }); // a field people never see; only bots fill it in
  const sent = readForm(f, new Map((await allSpecies()).map((s) => [s.slug, s.name]))); if (typeof sent === "string") return no(sent);
  const files = await Promise.all((f.getAll("files").filter((x) => x instanceof File && x.size > 0) as File[]).map(async (x) => ({ name: x.name.slice(-200), type: x.type, data: Buffer.from(await x.arrayBuffer()).toString("base64") })));
  try { await rpc<string>("contribute", { p: sent, files }); } catch (e) { console.error("contribute", e); return String(e).includes("busy") ? no("Too many submissions right now. Try again in an hour.", 429) : no("It could not be saved. Your entries are still here, so please try again.", 502); }
  after(() => notify(sent.species, sent.name, new URL(request.url).origin).catch((e) => console.error("notify", e))); // it is already saved, so a failed email loses nothing
  return Response.json({ ok: true });
}
