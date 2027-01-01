// The owner's side of contributions. The password signs a cookie; the database key never leaves the server.
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Sent } from "./contribute";

const COOKIE = "mycoprot_admin", DAY = 86400;
const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const key = () => process.env.ADMIN_DB_KEY ?? "", password = () => process.env.ADMIN_PASSWORD ?? "";
export const adminReady = () => !!key() && !!password();
const sign = (until: string) => createHmac("sha256", `${key()}:${password()}`).update(until).digest("hex"); // a new password ends every session

export async function rpc<T>(name: string, body: object): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, pub = process.env.NEXT_PUBLIC_SUPABASE_KEY; if (!url || !pub) throw new Error("Supabase is not set up");
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: pub, "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const t = await r.text(); if (!r.ok) throw new Error(`${name}: ${r.status} ${(JSON.parse(t || "{}") as { message?: string }).message ?? ""}`); return (t ? JSON.parse(t) : null) as T;
}
export async function isAdmin() {
  const [until = "", mac = ""] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return adminReady() && Number(until) > Date.now() && same(mac, sign(until));
}
/* "" when signed in, otherwise what to tell the person. */
export async function signIn(given: string): Promise<string> {
  if (!adminReady()) return "Admin is not set up on this server.";
  const h = await headers(), who = createHash("sha256").update(h.get("x-real-ip") ?? "local").digest("hex");
  if (!(await rpc<boolean>("admin_try", { k: key(), who_hash: who }))) return "Too many tries. Wait 15 minutes.";
  if (!same(given, password())) return "Wrong password.";
  const until = String(Date.now() + DAY * 1000);
  (await cookies()).set(COOKIE, `${until}.${sign(until)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/admin", maxAge: DAY });
  return "";
}
export const signOut = async () => { (await cookies()).set(COOKIE, "", { path: "/admin", maxAge: 0 }); };

export type Contribution = Sent & { id: string; sent_at: string; status: "new" | "accepted" | "declined"; admin_note: string; files: { id: string; name: string; bytes: number }[] };
export const contributions = () => rpc<Contribution[]>("admin_list", { k: key() });
export const contributionFile = (file: string) => rpc<{ name: string; type: string; data: string } | null>("admin_file", { k: key(), file });
export const decide = (which: string, to_status: string, say: string) => rpc<null>("admin_decide", { k: key(), which, to_status, say });
export const remove = (which: string) => rpc<null>("admin_delete", { k: key(), which });
