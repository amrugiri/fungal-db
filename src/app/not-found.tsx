import Link from "next/link";
import { Header } from "@/components/Frame";
export default function NotFound() { return <><Header /><main id="main" className="side flex min-h-[70svh] flex-col justify-center gap-4"><h1 className="text-4xl font-semibold tracking-[-0.03em]">Page not found</h1><p className="mut">This species is not in the database yet.</p><p><Link className="lk hit" href="/#all">Back to species list</Link></p></main></>; }
