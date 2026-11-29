import type { MediaType } from "./tmdb";

export function watchHref(
  type: MediaType,
  id: number,
  season?: number,
  episode?: number,
) {
  const q = new URLSearchParams({ type, id: String(id) });
  if (type === "tv") {
    q.set("s", String(season ?? 1));
    q.set("e", String(episode ?? 1));
  }
  return `/watch/?${q}`;
}

export function titleHref(type: MediaType, id: number) {
  return `/title/?type=${type}&id=${id}`;
}
