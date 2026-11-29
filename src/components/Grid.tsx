"use client";

import type { Media } from "@/lib/tmdb";
import { useIsDesktop } from "@/lib/useMedia";
import { BackdropCard, PosterCard } from "./Row";

// Phones: 3-up portrait posters. md+: landscape cards with titles.
const phoneGrid = "grid grid-cols-3 sm:grid-cols-4 gap-2";
const desktopGrid = "grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-2.5 gap-y-6";

export function MediaGrid({ items }: { items: Media[] }) {
  const desktop = useIsDesktop();
  return (
    <div className={desktop ? desktopGrid : phoneGrid}>
      {items.map((m) =>
        desktop ? (
          <BackdropCard key={`${m.media_type}-${m.id}`} m={m} className="w-full" />
        ) : (
          <PosterCard key={`${m.media_type}-${m.id}`} m={m} className="w-full" />
        ),
      )}
    </div>
  );
}

export function GridSkeleton() {
  const desktop = useIsDesktop();
  return (
    <div aria-busy="true" className={desktop ? desktopGrid : phoneGrid}>
      {Array.from({ length: 15 }).map((_, i) => (
        <div key={i} className={`skeleton rounded-md ${desktop ? "aspect-video" : "aspect-[2/3]"}`} />
      ))}
    </div>
  );
}
