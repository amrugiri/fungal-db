import Link from "next/link";
import { Header } from "@/components/Frame";
export default function NotFound() { return <><Header /><main id="main" className="flex min-h-[70svh] flex-col justify-center gap-4 px-5 md:px-8"><h1 className="text-4xl font-semibold tracking-[-0.03em]">There is no page here</h1><p className="mut">The species may not have been researched yet.</p><p><Link className="lk hit" href="/#species">See the species we have</Link></p></main></>; }
