"use client";

import { useSyncExternalStore } from "react";

// Matches Tailwind's `md` breakpoint. Below it we render phone layouts
// (poster cards, bottom tab bar), not a squeezed desktop.
const DESKTOP = "(min-width: 768px)";

function subscribe(cb: () => void) {
  const m = window.matchMedia(DESKTOP);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}
