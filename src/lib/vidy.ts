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
  // Vidy's own nextEpisode / episodeSelector / autoplayNextEpisode stay off:
  // episode changes go through our app (end screen + "next episode" button),
  // so history always knows which episode is playing and unreleased episodes
  // are labelled instead of being playable dead ends.
  const params = new URLSearchParams({ color: ACCENT_HEX, autoplay: "true" });
  // Always pass an explicit start: without it Vidy resumes from its own saved
  // position, which after a finished episode is the very end.
  if (opts.progress !== undefined) {
    params.set("progress", String(Math.max(1, Math.floor(opts.progress))));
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
