"use client";

import Link from "next/link";
import { useRef } from "react";
import { titleHref, watchHref } from "@/lib/links";
import { removeFromHistory, type WatchEntry } from "@/lib/storage";
import { formatRuntime, img, year, type Media } from "@/lib/tmdb";
import { useIsDesktop } from "@/lib/useMedia";
import { ChevronLeft, ChevronRight, InfoIcon, PlayIcon, StarIcon, XIcon } from "./icons";

type Variant = "backdrop" | "top10";

/** Horizontal, swipeable row. Arrow buttons only where a mouse can hover. */
export function Rail({
  title,
  busy,
  children,
}: {
  title: string;
  busy?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  const arrow =
    "hidden [@media(hover:hover)]:md:grid absolute top-0 bottom-0 w-11 place-items-center bg-black/50 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 hover:bg-black/70 transition z-10";
  return (
    <section aria-busy={busy || undefined} className="group/row relative my-5 md:my-9">
      <h2 className="px-4 md:px-12 mb-2 md:mb-3 text-base md:text-xl font-bold tracking-tight">
        {title}
      </h2>
      <div className="relative">
        <div
          ref={ref}
          className="no-scrollbar flex gap-2 md:gap-2.5 overflow-x-auto scroll-smooth snap-x snap-mandatory px-4 md:px-12 py-3 -my-3 scroll-px-4 md:scroll-px-12 overscroll-x-contain"
        >
          {children}
        </div>
        <button aria-label="Geser kiri" onClick={() => scroll(-1)} className={`${arrow} left-0`}>
          <ChevronLeft className="size-8" />
        </button>
        <button aria-label="Geser kanan" onClick={() => scroll(1)} className={`${arrow} right-0`}>
          <ChevronRight className="size-8" />
        </button>
      </div>
    </section>
  );
}

// Phones get portrait posters (~3.3 per screen); md+ gets landscape cards.
const posterWidth = "w-[29vw] sm:w-[22vw] max-w-[180px]";
const cardWidth = "w-[42vw] md:w-[23vw] lg:w-[18.5vw] xl:w-[15.5vw]";
const top10Width = "w-[40vw] sm:w-[30vw] md:w-[22vw] lg:w-[17vw]";
const continueWidth = "w-[64vw] sm:w-[40vw] md:w-[26vw] lg:w-[21vw] xl:w-[17vw]";

function Skeletons({ variant, desktop }: { variant: Variant; desktop: boolean }) {
  const cls =
    variant === "top10"
      ? `${top10Width} aspect-[1.35]`
      : desktop
        ? `${cardWidth} aspect-video`
        : `${posterWidth} aspect-[2/3]`;
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className={`shrink-0 skeleton rounded-md ${cls}`} />
      ))}
    </>
  );
}

export function MediaRow({
  title,
  items,
  loading,
  variant = "backdrop",
}: {
  title: string;
  items?: Media[];
  loading?: boolean;
  variant?: Variant;
}) {
  const desktop = useIsDesktop();
  const visible = (items ?? []).filter((m) => m.backdrop_path || m.poster_path);
  if (!loading && visible.length === 0) return null;
  return (
    <Rail title={title} busy={loading && !items}>
      {loading && !items ? (
        <Skeletons variant={variant} desktop={desktop} />
      ) : variant === "top10" ? (
        visible.slice(0, 10).map((m, i) => <Top10Card key={m.id} m={m} rank={i + 1} />)
      ) : desktop ? (
        visible.map((m) => <BackdropCard key={`${m.media_type}-${m.id}`} m={m} />)
      ) : (
        visible.map((m) => <PosterCard key={`${m.media_type}-${m.id}`} m={m} />)
      )}
    </Rail>
  );
}

/** Portrait poster — the phone card, with title + meta underneath for quick scanning. */
export function PosterCard({ m, className = posterWidth }: { m: Media; className?: string }) {
  const src = img(m.poster_path, "w342");
  return (
    <Link
      href={titleHref(m.media_type, m.id)}
      className={`group block shrink-0 snap-start transition-transform active:scale-[0.97] ${className}`}
    >
      <div className="relative aspect-[2/3] rounded-md overflow-hidden bg-surface-2">
        {src ? (
          <img src={src} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center p-2 text-center text-sm font-semibold">
            {m.title}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[13px] font-semibold leading-tight line-clamp-1">{m.title}</p>
      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
        {m.vote_average > 0 && (
          <>
            <StarIcon className="size-3 text-yellow-400" />
            <span className="text-white/80">{m.vote_average.toFixed(1)}</span>
            <span aria-hidden>·</span>
          </>
        )}
        <span>{year(m.date) || (m.media_type === "tv" ? "Series" : "Film")}</span>
      </p>
    </Link>
  );
}

export function BackdropCard({ m, className = cardWidth }: { m: Media; className?: string }) {
  const src = img(m.backdrop_path, "w500") ?? img(m.poster_path, "w500");
  return (
    <Link
      href={titleHref(m.media_type, m.id)}
      className={`group relative shrink-0 snap-start aspect-video rounded-md overflow-hidden bg-surface-2 text-left transition duration-300 hover:scale-[1.04] hover:z-10 hover:shadow-[0_10px_30px_rgba(0,0,0,0.6)] ${className}`}
    >
      {src && (
        <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3">
        <p className="font-semibold text-[15px] leading-tight line-clamp-2 drop-shadow">{m.title}</p>
        <div className="mt-1 hidden group-hover:flex group-focus-visible:flex items-center gap-2 text-xs text-white/80">
          {m.vote_average > 0 && (
            <span className="inline-flex items-center gap-0.5 text-green-400 font-semibold">
              <StarIcon className="size-3 text-yellow-400" />
              {m.vote_average.toFixed(1)}
            </span>
          )}
          <span>{year(m.date)}</span>
          <span className="uppercase tracking-wide text-[11px] border border-white/40 px-1 rounded">
            {m.media_type === "tv" ? "Series" : "Film"}
          </span>
        </div>
      </div>
    </Link>
  );
}

function Top10Card({ m, rank }: { m: Media; rank: number }) {
  return (
    <Link
      href={titleHref(m.media_type, m.id)}
      aria-label={`#${rank} ${m.title}`}
      className={`group relative shrink-0 snap-start flex items-end aspect-[1.35] rounded-md active:scale-[0.97] transition-transform ${top10Width}`}
    >
      <span
        aria-hidden
        className="font-display text-outline absolute left-0 bottom-[-0.12em] text-[clamp(6.5rem,15vw,13rem)] leading-none tracking-tighter select-none"
      >
        {rank}
      </span>
      <div className="relative ml-auto w-[56%] aspect-[2/3] rounded-md overflow-hidden bg-surface-2 shadow-xl transition duration-300 md:group-hover:scale-[1.04]">
        {m.poster_path && (
          <img src={img(m.poster_path, "w342")!} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </div>
    </Link>
  );
}

export function ContinueRow({ entries }: { entries: WatchEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <Rail title="Lanjutkan Menonton">
      {entries.map((e) => (
        <ContinueCard key={`${e.media.media_type}-${e.media.id}`} e={e} />
      ))}
    </Rail>
  );
}

/** Thumbnail plays; actions live in their own strip so nothing overlaps. */
export function ContinueCard({
  e,
  className = continueWidth,
}: {
  e: WatchEntry;
  className?: string;
}) {
  const m = e.media;
  const pct = e.duration > 0 ? Math.min(100, (e.progress / e.duration) * 100) : 0;
  const left = e.duration > 0 ? Math.max(0, Math.round((e.duration - e.progress) / 60)) : 0;
  const src = img(m.backdrop_path, "w500") ?? img(m.poster_path, "w500");
  const sub = [
    m.media_type === "tv" && e.season ? `S${e.season}:E${e.episode}` : null,
    left > 0 ? `Sisa ${formatRuntime(left)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={`shrink-0 snap-start rounded-md overflow-hidden bg-surface ${className}`}>
      <Link
        href={watchHref(m.media_type, m.id, e.season, e.episode)}
        aria-label={`Lanjutkan ${m.title}${sub ? `, ${sub}` : ""}`}
        className="group block relative aspect-video bg-surface-2"
      >
        {src && <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
        <span className="absolute inset-0 grid place-items-center bg-black/20">
          <span className="size-12 grid place-items-center rounded-full border-2 border-white/90 bg-black/50 group-hover:bg-accent group-hover:border-accent group-active:bg-accent transition">
            <PlayIcon className="size-5 ml-0.5" />
          </span>
        </span>
      </Link>
      <div className="h-1 bg-white/15">
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-1 pl-3 pr-1 py-1">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">{m.title}</p>
          {sub && <p className="text-xs text-muted truncate">{sub}</p>}
        </div>
        <Link
          href={titleHref(m.media_type, m.id)}
          aria-label={`Info ${m.title}`}
          className="size-10 shrink-0 grid place-items-center rounded-full text-white/70 hover:text-white hover:bg-white/10 active:bg-white/15"
        >
          <InfoIcon className="size-5" />
        </Link>
        <button
          onClick={() => removeFromHistory(m.media_type, m.id)}
          aria-label={`Hapus ${m.title} dari Lanjutkan Menonton`}
          className="size-10 shrink-0 grid place-items-center rounded-full text-white/70 hover:text-white hover:bg-white/10 active:bg-white/15"
        >
          <XIcon className="size-5" />
        </button>
      </div>
    </div>
  );
}
