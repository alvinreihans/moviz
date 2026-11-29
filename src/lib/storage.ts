"use client";

import { useSyncExternalStore } from "react";
import type { Media, MediaType } from "./tmdb";

// Tiny localStorage-backed stores. Everything is per-browser; there are no
// accounts, so "My List" and "Continue Watching" live on this device only.

type Listener = () => void;

function createStore<T>(key: string, fallback: T) {
  const listeners = new Set<Listener>();
  let cache: T | undefined;

  function read(): T {
    if (cache !== undefined) return cache;
    try {
      const raw = localStorage.getItem(key);
      cache = raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      cache = fallback;
    }
    return cache;
  }

  function write(next: T) {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    listeners.forEach((l) => l());
  }

  function subscribe(l: Listener) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = undefined;
        l();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useStore(): T {
    return useSyncExternalStore(subscribe, read, () => fallback);
  }

  return { read, write, useStore };
}

// ---------- My List ----------

const EMPTY_LIST: Media[] = [];
const myList = createStore<Media[]>("moviz:my-list", EMPTY_LIST);

export const useMyList = myList.useStore;

export function isInList(list: Media[], m: { id: number; media_type: MediaType }) {
  return list.some((x) => x.id === m.id && x.media_type === m.media_type);
}

export function toggleMyList(m: Media) {
  const list = myList.read();
  myList.write(
    isInList(list, m)
      ? list.filter((x) => !(x.id === m.id && x.media_type === m.media_type))
      : [m, ...list],
  );
}

// ---------- Continue Watching ----------

export interface WatchEntry {
  media: Media;
  season?: number;
  episode?: number;
  progress: number; // seconds
  duration: number; // seconds
  updatedAt: number;
}

const EMPTY_HISTORY: WatchEntry[] = [];
const history = createStore<WatchEntry[]>("moviz:history", EMPTY_HISTORY);

export const useHistory = history.useStore;
export const getHistory = history.read;

export function findEntry(
  entries: WatchEntry[],
  type: MediaType,
  id: number,
) {
  return entries.find((e) => e.media.id === id && e.media.media_type === type);
}

export function saveProgress(entry: Omit<WatchEntry, "updatedAt">) {
  const list = history.read().filter(
    (e) =>
      !(e.media.id === entry.media.id &&
        e.media.media_type === entry.media.media_type),
  );
  // Movies that are basically finished drop out of "continue watching".
  const done =
    entry.media.media_type === "movie" &&
    entry.duration > 0 &&
    entry.progress / entry.duration > 0.95;
  history.write(
    (done ? list : [{ ...entry, updatedAt: Date.now() }, ...list]).slice(0, 40),
  );
}

export function clearHistory() {
  history.write([]);
}

export function removeFromHistory(type: MediaType, id: number) {
  history.write(
    history.read().filter(
      (e) => !(e.media.id === id && e.media.media_type === type),
    ),
  );
}
