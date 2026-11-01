"use client";
// PROTOTYPE tool — flips ?variant= on the current route. Not rendered in production.
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

type Props = { variants: { key: string; name: string }[]; current: string };

export function PrototypeSwitcher({ variants, current }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const idx = Math.max(0, variants.findIndex((v) => v.key === current));
  const go = useCallback(
    (step: number) => {
      const next = variants[(idx + step + variants.length) % variants.length]!;
      router.replace(`${pathname}?variant=${next.key}`, { scroll: false });
    },
    [idx, pathname, router, variants],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [contenteditable]"))) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const v = variants[idx]!;
  const btn: React.CSSProperties = { all: "unset", cursor: "pointer", padding: "0 14px", height: 40, display: "grid", placeItems: "center", fontSize: 18 };
  return (
    <div role="toolbar" aria-label="Prototype variant" style={{ position: "fixed", left: "50%", bottom: 20, transform: "translateX(-50%)", zIndex: 1000, display: "flex", alignItems: "center", background: "#111", color: "#fff", borderRadius: 999, boxShadow: "0 8px 30px rgba(0,0,0,.35)", font: "500 14px/1 system-ui, sans-serif" }}>
      <button style={btn} onClick={() => go(-1)} aria-label="Previous variant">←</button>
      <span style={{ padding: "0 6px", minWidth: 190, textAlign: "center" }}>{v.key} · {v.name}</span>
      <button style={btn} onClick={() => go(1)} aria-label="Next variant">→</button>
    </div>
  );
}
