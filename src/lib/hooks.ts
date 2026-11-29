"use client";

import { useSyncExternalStore } from "react";
import useSWR from "swr";
import {
  clearApiKey,
  fetchDetails,
  fetchList,
  fetchSeason,
  getApiKey,
  saveApiKey,
  type MediaType,
} from "./tmdb";

// ---------- API key presence (env key or one pasted into the app) ----------

const keyListeners = new Set<() => void>();
function subscribeKey(l: () => void) {
  keyListeners.add(l);
  return () => {
    keyListeners.delete(l);
  };
}

export function useApiKey(): string | null {
  return useSyncExternalStore<string | null>(
    subscribeKey,
    getApiKey,
    () => null,
  );
}

export function setApiKey(key: string) {
  saveApiKey(key);
  keyListeners.forEach((l) => l());
}

export function resetApiKey() {
  clearApiKey();
  keyListeners.forEach((l) => l());
}

// ---------- data hooks ----------

type Params = Record<string, string | number | undefined>;

export function useMediaList(
  path: string | null,
  params: Params = {},
  fallbackType?: MediaType,
) {
  return useSWR(
    path ? ["list", path, JSON.stringify(params), fallbackType] : null,
    () => fetchList(path!, params, fallbackType),
  );
}

export function useDetails(type: MediaType | null, id: number | null) {
  return useSWR(type && id ? ["details", type, id] : null, () =>
    fetchDetails(type!, id!),
  );
}

export function useSeason(id: number | null, season: number | null) {
  return useSWR(id && season ? ["season", id, season] : null, () =>
    fetchSeason(id!, season!),
  );
}
