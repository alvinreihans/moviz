"use client";

import { Browse, discover, type RowDef } from "@/components/Browse";

const ROWS: RowDef[] = [
  { title: "Series Populer", path: "/tv/popular", type: "tv" },
  { title: "Top 10 Series Hari Ini", path: "/trending/tv/day", type: "tv", variant: "top10" },
  { title: "Sedang Tayang", path: "/tv/on_the_air", type: "tv" },
  { title: "Rating Tertinggi", path: "/tv/top_rated", type: "tv" },
  discover("Drama Korea", "tv", { with_original_language: "ko", "vote_count.gte": 50 }),
  discover("Aksi & Petualangan", "tv", { with_genres: 10759 }),
  discover("Komedi", "tv", { with_genres: 35 }),
  discover("Kriminal", "tv", { with_genres: 80 }),
  discover("Drama", "tv", { with_genres: 18 }),
  discover("Sci-Fi & Fantasi", "tv", { with_genres: 10765 }),
  discover("Misteri", "tv", { with_genres: 9648 }),
  discover("Reality Show", "tv", { with_genres: 10764 }),
  discover("Dokumenter", "tv", { with_genres: 99 }),
];

export default function SeriesPage() {
  return <Browse heroPath="/trending/tv/week" heroType="tv" heroLabel="Series trending" rows={ROWS} />;
}
