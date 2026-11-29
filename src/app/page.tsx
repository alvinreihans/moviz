"use client";

import { Browse, discover, type RowDef } from "@/components/Browse";
import { ContinueRow, MediaRow } from "@/components/Row";
import { useMediaList } from "@/lib/hooks";
import { useHistory, useMyList } from "@/lib/storage";

const ROWS: RowDef[] = [
  { title: "Top 10 Film Hari Ini", path: "/trending/movie/day", type: "movie", variant: "top10" },
  { title: "Series Populer", path: "/tv/popular", type: "tv" },
  { title: "Film Populer", path: "/movie/popular", type: "movie" },
  { title: "Baru di Bioskop", path: "/movie/now_playing", type: "movie" },
  { title: "Top 10 Series Hari Ini", path: "/trending/tv/day", type: "tv", variant: "top10" },
  discover("Drama Korea", "tv", { with_original_language: "ko", "vote_count.gte": 50 }),
  discover("Film Indonesia", "movie", { with_original_language: "id", "vote_count.gte": 10 }),
  { title: "Rating Tertinggi", path: "/movie/top_rated", type: "movie" },
  discover("Aksi", "movie", { with_genres: 28 }),
  discover("Komedi", "movie", { with_genres: 35 }),
  discover("Horor", "movie", { with_genres: 27 }),
];

export default function Home() {
  const trending = useMediaList("/trending/all/week");
  const history = useHistory();
  const myList = useMyList();

  return (
    <Browse
      heroPath="/trending/all/week"
      rows={ROWS}
      top={
        <>
          <ContinueRow entries={history} />
          <MediaRow
            title="Trending Minggu Ini"
            items={trending.data}
            loading={trending.isLoading}
          />
          {myList.length > 0 && <MediaRow title="Daftar Saya" items={myList} />}
        </>
      }
    />
  );
}
