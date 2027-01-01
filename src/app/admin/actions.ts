"use server";
import { redirect } from "next/navigation";
import { decide, isAdmin, remove, signIn, signOut } from "@/data/admin";

const STATUS = ["new", "accepted", "declined"];
export async function enter(_: string, f: FormData): Promise<string> { const bad = await signIn(String(f.get("password") ?? "")); if (bad) return bad; redirect("/admin"); }
export async function leave() { await signOut(); redirect("/admin"); }
export async function save(f: FormData) {
  if (!(await isAdmin())) redirect("/admin"); const id = String(f.get("id")), to = String(f.get("to"));
  if (to === "delete") await remove(id); else if (STATUS.includes(to)) await decide(id, to, String(f.get("say") ?? ""));
  redirect(`/admin?show=${STATUS.includes(String(f.get("show"))) ? f.get("show") : "new"}`);
}
