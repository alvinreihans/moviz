// Thin TMDB v3 client. Vidy's player is keyed by TMDB ids, so TMDB is the
// metadata source; IMDb ids come along via external_ids for linking out.

export type MediaType = "movie" | "tv";

export interface Media {
  id: number;
  media_type: MediaType;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  date: string; // release_date / first_air_date
  original_language?: string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path: string | null;
}

export interface SeasonSummary {
  season_number: number;
  name: string;
  episode_count: number;
  air_date: string | null;
}

export interface Details extends Media {
  genres: Genre[];
  runtime: number | null; // minutes (movie) / typical episode length (tv)
  tagline?: string;
  number_of_seasons?: number;
  seasons?: SeasonSummary[];
  imdb_id?: string | null;
  cast: CastMember[];
  creators: string[];
  recommendations: Media[];
  logo_path: string | null;
}

export interface Episode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  runtime: number | null;
  air_date: string | null;
  vote_average: number;
}

const API = "https://api.themoviedb.org/3";
const KEY_STORAGE = "moviz:tmdb-key";
const ENV_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY || "";

export function hasEnvKey() {
  return ENV_KEY.length > 0;
}

export function getApiKey(): string {
  if (ENV_KEY) return ENV_KEY;
  try {
    return localStorage.getItem(KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function saveApiKey(key: string) {
  try {
    localStorage.setItem(KEY_STORAGE, key.trim());
  } catch {}
}

export function clearApiKey() {
  try {
    localStorage.removeItem(KEY_STORAGE);
  } catch {}
}

export class TmdbError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** GET a TMDB path. Accepts both a v3 API key and a v4 read-access token. */
export async function tmdbFetch<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  key = getApiKey(),
): Promise<T> {
  const url = new URL(API + path);
  const headers: Record<string, string> = { accept: "application/json" };
  // v4 tokens are JWTs ("eyJ..."); v3 keys are 32-char hex.
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);
  if (!("language" in params)) url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new TmdbError(res.status, `TMDB ${res.status} on ${path}`);
  }
  return res.json();
}

// ---------- normalization ----------

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toMedia(raw: any, fallbackType?: MediaType): Media | null {
  const type: MediaType | undefined =
    raw.media_type === "movie" || raw.media_type === "tv"
      ? raw.media_type
      : fallbackType;
  if (!type) return null; // e.g. "person" results from /search/multi
  return {
    id: raw.id,
    media_type: type,
    title: raw.title ?? raw.name ?? "",
    overview: raw.overview ?? "",
    poster_path: raw.poster_path ?? null,
    backdrop_path: raw.backdrop_path ?? null,
    vote_average: raw.vote_average ?? 0,
    date: raw.release_date ?? raw.first_air_date ?? "",
    original_language: raw.original_language,
  };
}

export async function fetchList(
  path: string,
  params: Record<string, string | number | undefined> = {},
  fallbackType?: MediaType,
): Promise<Media[]> {
  const data = await tmdbFetch<{ results: any[] }>(path, params);
  return data.results
    .map((r) => toMedia(r, fallbackType))
    .filter((m): m is Media => m !== null);
}

export async function fetchDetails(
  type: MediaType,
  id: number,
): Promise<Details> {
  const raw = await tmdbFetch<any>(`/${type}/${id}`, {
    append_to_response: "credits,external_ids,recommendations,similar,images",
    include_image_language: "en,null",
  });
  const base = toMedia(raw, type)!;
  const recs = (raw.recommendations?.results?.length
    ? raw.recommendations.results
    : raw.similar?.results ?? []) as any[];
  const logos = (raw.images?.logos ?? []) as any[];
  const logo =
    logos.find((l) => l.iso_639_1 === "en") ?? logos[0] ?? null;
  return {
    ...base,
    genres: raw.genres ?? [],
    runtime:
      type === "movie"
        ? raw.runtime ?? null
        : raw.episode_run_time?.[0] ?? null,
    tagline: raw.tagline || undefined,
    number_of_seasons: raw.number_of_seasons,
    seasons: (raw.seasons ?? [])
      .filter((s: any) => s.season_number > 0 && s.episode_count > 0)
      .map((s: any) => ({
        season_number: s.season_number,
        name: s.name,
        episode_count: s.episode_count,
        air_date: s.air_date ?? null,
      })),
    imdb_id: raw.imdb_id ?? raw.external_ids?.imdb_id ?? null,
    cast: (raw.credits?.cast ?? []).slice(0, 20).map((c: any) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      profile_path: c.profile_path ?? null,
    })),
    creators:
      type === "tv"
        ? (raw.created_by ?? []).map((c: any) => c.name)
        : (raw.credits?.crew ?? [])
            .filter((c: any) => c.job === "Director")
            .map((c: any) => c.name),
    recommendations: recs
      .map((r) => toMedia(r, type))
      .filter((m): m is Media => m !== null && !!m.backdrop_path)
      .slice(0, 15),
    logo_path: logo?.file_path ?? null,
  };
}

export async function fetchSeason(
  id: number,
  season: number,
): Promise<Episode[]> {
  const raw = await tmdbFetch<any>(`/tv/${id}/season/${season}`);
  return (raw.episodes ?? []).map((e: any) => ({
    id: e.id,
    episode_number: e.episode_number,
    season_number: e.season_number,
    name: e.name,
    overview: e.overview ?? "",
    still_path: e.still_path ?? null,
    runtime: e.runtime ?? null,
    air_date: e.air_date ?? null,
    vote_average: e.vote_average ?? 0,
  }));
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ---------- helpers ----------

export type ImgSize = "w92" | "w185" | "w300" | "w342" | "w500" | "w780" | "w1280" | "original";

export function img(path: string | null | undefined, size: ImgSize = "w500") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function year(date: string | null | undefined) {
  return date ? date.slice(0, 4) : "";
}

/** Aired on or before today (local date). Unknown dates count as unreleased. */
export function isReleased(date: string | null | undefined) {
  if (!date) return false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return date <= today;
}

/** "12 Des 2026" */
export function formatDate(date: string | null | undefined) {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatRuntime(min: number | null | undefined) {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}j ${m}m` : `${m}m`;
}

/** Verify a key by hitting a cheap endpoint. */
export async function validateKey(key: string): Promise<boolean> {
  try {
    await tmdbFetch("/configuration", { language: undefined }, key.trim());
    return true;
  } catch {
    return false;
  }
}

/** Strip detail-only fields so localStorage entries stay small. */
export function basicMedia(m: Media): Media {
  const { id, media_type, title, overview, poster_path, backdrop_path, vote_average, date } = m;
  return { id, media_type, title, overview, poster_path, backdrop_path, vote_average, date };
}
