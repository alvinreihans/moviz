"use client";

import { useSyncExternalStore } from "react";

// Client-side passphrase gate. GitHub Pages is static hosting, so this only
// keeps casual visitors out — it is not real access control. Only the
// SHA-256 of the passphrase ships in the bundle, never the passphrase itself.
const PASSPHRASE_SHA256 =
  "ca4ec24a18f3dc735d28aed490c2ce5d27ef39ded5417a4b17b3cc6894128987";
const STORAGE_KEY = "moviz:unlock";

// sessionStorage, not localStorage: the unlock lives only as long as the tab,
// so closing it logs out. (Earlier builds used localStorage — clear that.)
if (typeof window !== "undefined") {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function readUnlocked(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === PASSPHRASE_SHA256;
  } catch {
    return false;
  }
}

export async function unlock(passphrase: string): Promise<boolean> {
  const ok = (await sha256(passphrase)) === PASSPHRASE_SHA256;
  if (ok) {
    try {
      sessionStorage.setItem(STORAGE_KEY, PASSPHRASE_SHA256);
    } catch {}
    notify();
  }
  return ok;
}

export function lock() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
  notify();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** null while unknown (prerender / before hydration). */
export function useUnlocked(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribe,
    readUnlocked,
    () => null,
  );
}
