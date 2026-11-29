// Shared copy about the external services, used on the lock screen,
// the footer and the API page.

export const TMDB_NOTICE =
  "This product uses the TMDB API but is not endorsed or certified by TMDB.";

export const SOURCES = [
  {
    name: "TMDB",
    role: "Katalog, info film, poster",
    url: "https://www.themoviedb.org/",
  },
  {
    name: "Vidy",
    role: "Video player",
    url: "https://www.vidy.st/#docs",
  },
  {
    name: "IMDb",
    role: "Link halaman judul",
    url: "https://www.imdb.com/",
  },
] as const;
