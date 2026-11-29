"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { GridSkeleton, MediaGrid } from "@/components/Grid";
import { SearchIcon, XIcon } from "@/components/icons";
import { useMediaList } from "@/lib/hooks";

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <Search />
    </Suspense>
  );
}

function Search() {
  const router = useRouter();
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const [input, setInput] = useState(params.get("q") ?? "");

  // Debounce typing into the URL so results are shareable/back-button friendly.
  useEffect(() => {
    const next = input.trim();
    if (next === q) return;
    const t = setTimeout(() => {
      router.replace(next ? `/search/?q=${encodeURIComponent(next)}` : "/search/", {
        scroll: false,
      });
    }, 350);
    return () => clearTimeout(t);
  }, [input, q, router]);

  const results = useMediaList(
    q ? "/search/multi" : null,
    { query: q, include_adult: "false" },
  );
  const popular = useMediaList(q ? null : "/trending/all/day");

  const items = (q ? results.data : popular.data)?.filter(
    (m) => m.backdrop_path || m.poster_path,
  );
  const loading = q ? results.isLoading : popular.isLoading;

  return (
    <main className="min-h-dvh pt-20 md:pt-24 pb-16 px-4 md:px-12">
      <form
        onSubmit={(e) => e.preventDefault()}
        role="search"
        className="sticky md:static z-30 top-[calc(3.5rem+env(safe-area-inset-top))] -mx-4 md:mx-0 px-4 md:px-0 py-2 md:py-0 mb-4 md:mb-8 bg-background/95 md:bg-transparent backdrop-blur md:backdrop-blur-none"
      >
        <div className="relative max-w-2xl">
        <SearchIcon className="size-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" />
        <input
          autoFocus
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Judul film atau series…"
          aria-label="Cari"
          className="w-full h-12 md:h-14 pl-12 pr-12 rounded-lg bg-surface border border-white/15 text-base md:text-lg outline-none focus:border-white/50 transition [&::-webkit-search-cancel-button]:hidden"
        />
        {input && (
          <button
            type="button"
            onClick={() => setInput("")}
            aria-label="Hapus"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 size-10 grid place-items-center rounded-full text-white/60 hover:text-white hover:bg-white/10"
          >
            <XIcon className="size-5" />
          </button>
        )}
        </div>
      </form>

      <h1 aria-live="polite" className="text-base md:text-lg font-semibold text-muted mb-3 md:mb-4">
        {q ? <>Hasil untuk “<span className="text-white">{q}</span>”</> : "Lagi rame hari ini"}
      </h1>

      {loading ? (
        <GridSkeleton />
      ) : results.error && q ? (
        <p className="text-red-400">Gagal mencari. Coba lagi.</p>
      ) : items && items.length > 0 ? (
        <MediaGrid items={items} />
      ) : q ? (
        <p className="text-muted">Nggak ketemu apa-apa. Coba judul lain atau ejaan bahasa Inggris.</p>
      ) : null}
    </main>
  );
}
