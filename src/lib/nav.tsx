"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect } from "react";

// Tracks how deep we are in *this app's* history, so "back" never leaves
// the site when a page was opened from a direct link.
let depth = 0;
let lastKey = "";
let popped = false;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    popped = true;
  });
}

/** Mount once (inside Suspense). */
export function NavTracker() {
  const pathname = usePathname();
  const params = useSearchParams();
  const key = `${pathname}?${params}`;
  useEffect(() => {
    if (key === lastKey) return; // ignore StrictMode re-runs
    lastKey = key;
    depth = popped ? Math.max(1, depth - 1) : depth + 1;
    popped = false;
  }, [key]);
  return null;
}

export function useBack() {
  const router = useRouter();
  return useCallback(() => {
    if (depth > 1) router.back();
    else router.push("/");
  }, [router]);
}
