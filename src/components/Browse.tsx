"use client";

import type { ReactNode } from "react";
import { useMediaList } from "@/lib/hooks";
import type { MediaType } from "@/lib/tmdb";
import { Hero, type HeroItem } from "./Hero";
import { MediaRow } from "./Row";

export type RowDef = {
  title: string;
  path: string;
  params?: Record<string, string | number>;
  type?: MediaType;
  variant?: "top10";
};

/** Hero billboard + a stack of TMDB-backed rows. */
export function Browse({
  heroPath,
  heroType,
  heroLabel = "Trending minggu ini",
  rows,
  top,
}: {
  heroPath: string;
  heroType?: MediaType;
  heroLabel?: string;
  rows: RowDef[];
  top?: ReactNode;
}) {
  const heroList = useMediaList(heroPath, {}, heroType);
  // Top trending titles, keeping their real rank for the "#n" chip.
  const pool: HeroItem[] = (heroList.data ?? [])
    .map((m, i) => ({ ...m, rank: i + 1 }))
    .filter((m) => m.backdrop_path && m.poster_path)
    .slice(0, 6);

  if (heroList.error) return <LoadError />;

  return (
    <main className="pb-8">
      <Hero items={pool.length ? pool : undefined} rankLabel={heroLabel} />
      <div className="relative z-10 md:-mt-32">
        {top}
        {rows.map((r) => (
          <ListRow key={r.title} def={r} />
        ))}
      </div>
    </main>
  );
}

function ListRow({ def }: { def: RowDef }) {
  const { data, isLoading } = useMediaList(def.path, def.params, def.type);
  return (
    <MediaRow title={def.title} items={data} loading={isLoading} variant={def.variant} />
  );
}

/** Shorthand for a /discover row sorted by popularity. */
export function discover(
  title: string,
  type: MediaType,
  params: Record<string, string | number>,
): RowDef {
  return {
    title,
    path: `/discover/${type}`,
    type,
    params: { sort_by: "popularity.desc", ...params },
  };
}

function LoadError() {
  return (
    <main className="min-h-dvh grid place-items-center px-6 text-center">
      <div>
        <p className="text-xl font-semibold mb-2">Gagal memuat katalog.</p>
        <p className="text-muted mb-6">Cek koneksi atau API key TMDB kamu.</p>
        <button
          onClick={() => location.reload()}
          className="h-11 px-6 rounded-md bg-accent hover:bg-accent-hover font-semibold"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}
