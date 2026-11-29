"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useDetails } from "@/lib/hooks";
import { titleHref, watchHref } from "@/lib/links";
import { findEntry, isInList, toggleMyList, useHistory, useMyList } from "@/lib/storage";
import { img, year, type Details, type Media } from "@/lib/tmdb";
import { useIsDesktop } from "@/lib/useMedia";
import { CheckIcon, InfoIcon, PlayIcon, PlusIcon, StarIcon } from "./icons";

export type HeroItem = Media & { rank: number };

const SLIDE_MS = 8000;

export function Hero({ items, rankLabel }: { items?: HeroItem[]; rankLabel: string }) {
  const desktop = useIsDesktop();

  if (!items?.length) {
    return desktop ? (
      <div className="min-h-[max(520px,80vh)] skeleton" />
    ) : (
      <div className="pt-[calc(4.5rem+env(safe-area-inset-top))] pb-4">
        <div className="mx-auto w-[min(300px,42dvh)] aspect-[2/3] rounded-xl skeleton" />
        <div className="mx-auto w-[min(300px,42dvh)] mt-10 h-12 rounded-md skeleton" />
      </div>
    );
  }

  return desktop ? (
    <DesktopHero items={items} rankLabel={rankLabel} />
  ) : (
    <MobileHero items={items} rankLabel={rankLabel} />
  );
}

function usePlay(item: Media) {
  const history = useHistory();
  const entry = findEntry(history, item.media_type, item.id);
  return {
    href: watchHref(item.media_type, item.id, entry?.season, entry?.episode),
    label: entry ? "Lanjutkan" : "Putar",
  };
}

/** "★ 6.3 · 2026 · Film · Action · Fantasy" */
function metaParts(item: Media, d?: Details) {
  return [
    year(item.date),
    item.media_type === "tv" ? "Series" : "Film",
    ...(d?.genres.slice(0, 2).map((g) => g.name) ?? []),
  ].filter(Boolean);
}

function RankChip({ rank, label, className = "" }: { rank: number; label?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-7 pl-1 ${label ? "pr-2.5" : "pr-1"} rounded-full bg-black/55 backdrop-blur border border-white/15 text-xs font-semibold ${className}`}
    >
      <span className="grid place-items-center h-5 min-w-5 px-1 rounded-full bg-accent text-[11px] font-bold leading-none">
        #{rank}
      </span>
      {label}
    </span>
  );
}

// ---------- phone: swipeable poster carousel (user-driven, no autoplay) ----------

function MobileHero({ items, rankLabel }: { items: HeroItem[]; rankLabel: string }) {
  const [idx, setIdx] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const item = items[idx];
  const { data: d } = useDetails(item.media_type, item.id);
  const list = useMyList();
  const inList = isInList(list, item);
  const play = usePlay(item);

  const step = () => {
    const el = strip.current;
    const card = el?.firstElementChild as HTMLElement | null;
    return card ? card.offsetWidth + 16 : 1; // + gap-4
  };
  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / step());
    setIdx(Math.min(items.length - 1, Math.max(0, i)));
  };
  const goTo = (i: number) => strip.current?.scrollTo({ left: i * step(), behavior: "smooth" });

  return (
    <section
      aria-roledescription="carousel"
      aria-label={rankLabel}
      className="relative overflow-hidden pt-[calc(4.5rem+env(safe-area-inset-top))] pb-4 short-land:flex short-land:items-end short-land:gap-6 short-land:px-8"
    >
      {item.poster_path && (
        <img
          key={`blur-${item.id}`}
          src={img(item.poster_path, "w185")!}
          alt=""
          aria-hidden
          className="absolute inset-0 size-full object-cover scale-125 blur-3xl opacity-60 animate-fade-in"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-background/50 to-background" />

      {/* Centered snap strip with neighbours peeking in. */}
      <div
        ref={strip}
        onScroll={onScroll}
        className="relative no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory overscroll-x-contain px-[calc(50%-min(150px,21dvh))] short-land:px-0 short-land:w-36 short-land:shrink-0"
      >
        {items.map((m, i) => (
          <Link
            key={m.id}
            href={titleHref(m.media_type, m.id)}
            aria-label={`${m.title} — info`}
            aria-hidden={i !== idx}
            tabIndex={i === idx ? 0 : -1}
            className={`relative shrink-0 snap-center w-[min(300px,42dvh)] short-land:w-36 aspect-[2/3] rounded-xl overflow-hidden bg-surface-2 ring-1 ring-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-[transform,opacity] duration-300 ${i === idx ? "" : "scale-[0.92] opacity-60"}`}
          >
            <img
              src={img(m.poster_path, "w500")!}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              className="size-full object-cover"
            />
            <RankChip rank={m.rank} className="absolute top-2.5 left-2.5" />
            <div className="absolute inset-x-0 bottom-0 px-4 pt-16 pb-3.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent text-center short-land:hidden">
              <p className="text-[13px] text-white/90">
                {metaParts(m, m.id === item.id ? d : undefined).join(" • ")}
              </p>
            </div>
          </Link>
        ))}
      </div>

      <div className="relative px-8 short-land:px-0 short-land:flex-1 short-land:min-w-0">
        {/* Dots double as controls (no gesture-only navigation). */}
        <div className="flex justify-center gap-1 mt-2 short-land:hidden" role="tablist" aria-label="Pilih judul">
          {items.map((m, i) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={i === idx}
              aria-label={`${i + 1}: ${m.title}`}
              onClick={() => goTo(i)}
              className="h-8 px-1 grid place-items-center"
            >
              <span
                className={`block h-1.5 rounded-full transition-all ${i === idx ? "w-5 bg-white" : "w-1.5 bg-white/35"}`}
              />
            </button>
          ))}
        </div>

        <div className="hidden short-land:block mb-3">
          <p className="text-xl font-bold leading-tight line-clamp-1">{item.title}</p>
          <p className="mt-0.5 text-xs text-white/70">
            #{item.rank} {rankLabel} · {metaParts(item, d).join(" · ")}
          </p>
          <p className="mt-1 text-sm text-white/80 line-clamp-2">{item.overview}</p>
        </div>

        <div className="mx-auto max-w-[min(300px,42dvh)] short-land:max-w-none grid grid-cols-2 gap-3 mt-2 short-land:mt-0">
          <Link
            href={play.href}
            className="inline-flex items-center justify-center gap-2 h-12 rounded-md bg-white text-black font-semibold active:bg-white/80"
          >
            <PlayIcon className="size-5" />
            {play.label}
          </Link>
          <button
            onClick={() => toggleMyList(item)}
            aria-pressed={inList}
            className="inline-flex items-center justify-center gap-2 h-12 rounded-md bg-white/15 backdrop-blur font-semibold active:bg-white/25"
          >
            {inList ? <CheckIcon className="size-5" /> : <PlusIcon className="size-5" />}
            Daftar Saya
          </button>
        </div>
      </div>
    </section>
  );
}

// ---------- tablet/desktop: auto-advancing billboard with pause ----------

function DesktopHero({ items, rankLabel }: { items: HeroItem[]; rankLabel: string }) {
  const [idx, setIdx] = useState(0);
  // Respect reduced motion: start paused, user can still press play.
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hover, setHover] = useState(false);
  const item = items[idx];
  const next = items[(idx + 1) % items.length];
  const { data: d } = useDetails(item.media_type, item.id);
  useDetails(next.media_type, next.id); // warm the next logo
  const play = usePlay(item);
  const running = !paused && !hover && items.length > 1;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % items.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [running, idx, items.length]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={rankLabel}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="relative w-full min-h-[max(520px,80vh)] flex flex-col justify-end overflow-hidden"
    >
      <img
        key={`bg-${item.id}`}
        src={img(item.backdrop_path, "w1280")!}
        alt=""
        className="absolute inset-0 size-full object-cover object-top animate-fade-in"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-background via-background/70 to-transparent" />

      {/* Content in normal flow: long titles grow the section instead of
          running into the rows pulled up underneath. */}
      <div key={`content-${item.id}`} className="relative box-content max-w-2xl px-12 pt-24 pb-44 animate-fade-up">
        {d?.logo_path ? (
          <img
            src={img(d.logo_path, "w500")!}
            alt={item.title}
            className="max-h-32 lg:max-h-36 max-w-[80%] object-contain object-left mb-5 drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
          />
        ) : (
          <h1 className="font-display text-7xl leading-[0.9] mb-5 drop-shadow-lg [text-wrap:balance]">
            {item.title}
          </h1>
        )}
        <RankChip rank={item.rank} label={rankLabel} className="mb-3" />
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/85 mb-3">
          {item.vote_average > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-white">
              <StarIcon className="size-4 text-yellow-400" />
              {item.vote_average.toFixed(1)}
            </span>
          )}
          {metaParts(item, d).map((part) => (
            <span key={part} className="before:content-['·'] before:mr-2 before:text-white/40">
              {part}
            </span>
          ))}
        </p>
        <p className="text-base text-white/90 line-clamp-3 mb-6 drop-shadow">{item.overview}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={play.href}
            className="inline-flex items-center gap-2 h-12 px-8 rounded-md bg-white text-black font-semibold hover:bg-white/80 transition"
          >
            <PlayIcon className="size-6" />
            {play.label}
          </Link>
          <Link
            href={titleHref(item.media_type, item.id)}
            className="inline-flex items-center gap-2 h-12 px-7 rounded-md bg-white/25 backdrop-blur font-semibold hover:bg-white/35 transition"
          >
            <InfoIcon className="size-6" />
            Info
          </Link>
        </div>
      </div>

      {items.length > 1 && (
        <div className="absolute right-12 bottom-44 flex items-center gap-2">
          <div className="flex items-center" role="tablist" aria-label="Pilih judul">
            {items.map((m, i) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={i === idx}
                aria-label={`${i + 1}: ${m.title}`}
                onClick={() => setIdx(i)}
                className="h-10 px-1 grid place-items-center group/dot"
              >
                <span
                  className={`relative block h-1 rounded-full overflow-hidden transition-all ${i === idx ? "w-10 bg-white/30" : "w-5 bg-white/30 group-hover/dot:bg-white/60"}`}
                >
                  {i === idx && (
                    <span
                      key={`${idx}-${running}`}
                      className={`absolute inset-0 bg-white ${running ? "animate-grow-x" : ""}`}
                      style={{ ["--slide-ms" as string]: `${SLIDE_MS}ms` }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <button
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Putar slideshow" : "Jeda slideshow"}
            className="size-10 grid place-items-center rounded-full border border-white/30 text-white/85 hover:text-white hover:border-white/60 transition"
          >
            {paused ? (
              <PlayIcon className="size-4 ml-0.5" />
            ) : (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
