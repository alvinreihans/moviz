"use client";

import { Browse, discover, type RowDef } from "@/components/Browse";

const ROWS: RowDef[] = [
  { title: "Film Populer", path: "/movie/popular", type: "movie" },
  { title: "Top 10 Film Hari Ini", path: "/trending/movie/day", type: "movie", variant: "top10" },
  { title: "Baru di Bioskop", path: "/movie/now_playing", type: "movie" },
  { title: "Rating Tertinggi", path: "/movie/top_rated", type: "movie" },
  discover("Film Indonesia", "movie", { with_original_language: "id", "vote_count.gte": 10 }),
  discover("Aksi", "movie", { with_genres: 28 }),
  discover("Petualangan", "movie", { with_genres: 12 }),
  discover("Komedi", "movie", { with_genres: 35 }),
  discover("Horor", "movie", { with_genres: 27 }),
  discover("Thriller", "movie", { with_genres: 53 }),
  discover("Sci-Fi", "movie", { with_genres: 878 }),
  discover("Romantis", "movie", { with_genres: 10749 }),
  discover("Kriminal", "movie", { with_genres: 80 }),
  discover("Animasi", "movie", { with_genres: 16 }),
  discover("Keluarga", "movie", { with_genres: 10751 }),
  discover("Fantasi", "movie", { with_genres: 14 }),
  discover("Misteri", "movie", { with_genres: 9648 }),
  discover("Dokumenter", "movie", { with_genres: 99 }),
];

export default function FilmPage() {
  return <Browse heroPath="/trending/movie/week" heroType="movie" heroLabel="Film trending" rows={ROWS} />;
}
