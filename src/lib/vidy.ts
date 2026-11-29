// Vidy embed player — https://www.vidy.st/#docs
// Routes: /movie/{tmdbId}, /tv/{tmdbId}/{season}/{episode}

export const ACCENT_HEX = "E50914";

export function vidyUrl(opts: {
  type: "movie" | "tv";
  id: number;
  season?: number;
  episode?: number;
  progress?: number;
}) {
  const path =
    opts.type === "movie"
      ? `/movie/${opts.id}`
      : `/tv/${opts.id}/${opts.season ?? 1}/${opts.episode ?? 1}`;
  const params = new URLSearchParams({ color: ACCENT_HEX, autoplay: "true" });
  if (opts.type === "tv") {
    params.set("nextEpisode", "true");
    params.set("episodeSelector", "true");
    params.set("autoplayNextEpisode", "true");
  }
  if (opts.progress && opts.progress > 5) {
    params.set("progress", String(Math.floor(opts.progress)));
  }
  return `https://vidy.st${path}?${params}`;
}

export function isVidyOrigin(origin: string) {
  try {
    const host = new URL(origin).hostname;
    return host === "vidy.st" || host.endsWith(".vidy.st");
  } catch {
    return false;
  }
}
