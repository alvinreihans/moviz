"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import {
  CheckIcon,
  ChevronDown,
  ChevronLeft,
  GridIcon,
  HomeIcon,
  ListIcon,
  PlayIcon,
  PlusIcon,
  SearchIcon,
  SortIcon,
  StarIcon,
  XIcon,
} from "@/components/icons";
import { PosterCard, Rail } from "@/components/Row";
import { useDetails, useSeason } from "@/lib/hooks";
import { useBack } from "@/lib/nav";
import { useIsDesktop } from "@/lib/useMedia";
import { titleHref, watchHref } from "@/lib/links";
import {
  findEntry,
  isInList,
  toggleMyList,
  useHistory,
  useMyList,
  type WatchEntry,
} from "@/lib/storage";
import {
  basicMedia,
  formatDate,
  formatRuntime,
  img,
  isReleased,
  year,
  type CastMember,
  type Details,
  type Episode,
  type Media,
  type MediaType,
  type SeasonSummary,
} from "@/lib/tmdb";

export default function TitlePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <TitleRoute />
    </Suspense>
  );
}

function TitleRoute() {
  const params = useSearchParams();
  const type = params.get("type") as MediaType | null;
  const id = Number(params.get("id"));
  if ((type !== "movie" && type !== "tv") || !(id > 0)) {
    return (
      <main className="min-h-dvh grid place-items-center text-center px-6">
        <div>
          <p className="mb-4 text-lg">Judul nggak ditemukan.</p>
          <Link href="/" className="underline underline-offset-4 hover:text-accent">
            Balik ke beranda
          </Link>
        </div>
      </main>
    );
  }
  // Keyed so season/search state resets when jumping to another title.
  return <TitleDetail key={`${type}-${id}`} type={type} id={id} />;
}

function TitleDetail({ type, id }: { type: MediaType; id: number }) {
  const { data: d, error } = useDetails(type, id);
  const history = useHistory();
  const list = useMyList();
  const entry = findEntry(history, type, id);
  const inList = isInList(list, { id, media_type: type });
  const desktop = useIsDesktop();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (d) document.title = `${d.title} · Moviz`;
    return () => {
      document.title = "Moviz";
    };
  }, [d]);

  const isTv = type === "tv";
  const playHref = isTv
    ? watchHref("tv", id, entry?.season, entry?.episode)
    : watchHref("movie", id);
  const playLabel = entry
    ? isTv
      ? `Lanjutkan S${entry.season}:E${entry.episode}`
      : "Lanjutkan"
    : "Putar";

  const heroProps = { d, error, isTv, playHref, playLabel, inList };

  return (
    <main className="pb-8">
      <TopBar desktop={desktop} title={d?.title} />
      {desktop ? <DesktopHero {...heroProps} /> : <MobileHero {...heroProps} />}

      {d && isTv && d.seasons && d.seasons.length > 0 && (
        <EpisodesSection id={id} seasons={d.seasons} entry={entry} desktop={desktop} />
      )}

      {d && d.cast.length > 0 && (
        <Rail title="Pemeran">
          {d.cast.map((c) => (
            <CastCard key={c.id} c={c} />
          ))}
        </Rail>
      )}

      {d && d.recommendations.length > 0 && (
        <section className="px-4 md:px-12 mt-8 md:mt-10">
          <h2 className="text-base md:text-xl font-bold tracking-tight mb-3 md:mb-4">Mungkin kamu suka</h2>
          {desktop ? (
            <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 gap-y-6">
              {d.recommendations.map((r) => (
                <RecCard key={`${r.media_type}-${r.id}`} m={r} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {d.recommendations
                .filter((r) => r.poster_path)
                .map((r) => (
                  <PosterCard key={`${r.media_type}-${r.id}`} m={r} className="w-full" />
                ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

type HeroProps = {
  d?: Details;
  error: unknown;
  isTv: boolean;
  playHref: string;
  playLabel: string;
  inList: boolean;
};

function MetaLine({ d, isTv }: { d: Details; isTv: boolean }) {
  return (
    <>
      {d.vote_average > 0 && (
        <span className="inline-flex items-center gap-1 font-semibold text-white">
          <StarIcon className="size-4 text-yellow-400" />
          {d.vote_average.toFixed(1)}
        </span>
      )}
      {year(d.date) && <span>{year(d.date)}</span>}
      {d.runtime ? <span>{formatRuntime(d.runtime)}</span> : null}
      {isTv && d.number_of_seasons ? <span>{d.number_of_seasons} Season</span> : null}
      <span className="uppercase text-[11px] tracking-wide border border-white/40 px-1.5 rounded">
        {isTv ? "Series" : "Film"}
      </span>
    </>
  );
}

/** Phone: image on top, content below on solid background, full-width primary action. */
function MobileHero({ d, error, isTv, playHref, playLabel, inList }: HeroProps) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section>
      <div className="relative aspect-video w-full bg-surface-2 overflow-hidden">
        {d?.backdrop_path ? (
          <img src={img(d.backdrop_path, "w780")!} alt="" className="size-full object-cover animate-fade-in" />
        ) : (
          !error && <div className="absolute inset-0 skeleton" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background to-transparent" />
      </div>

      <div className="relative px-4 -mt-4">
        {error ? (
          <p className="text-lg pt-6">Gagal memuat judul ini.</p>
        ) : d ? (
          <div className="animate-fade-up">
            {d.logo_path ? (
              <img
                src={img(d.logo_path, "w500")!}
                alt={d.title}
                className="max-h-16 max-w-[70%] object-contain object-left mb-3"
              />
            ) : (
              <h1 className="font-display text-4xl leading-[0.95] text-accent mb-3 [text-wrap:balance]">
                {d.title}
              </h1>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/80 mb-4">
              <MetaLine d={d} isTv={isTv} />
            </div>

            <Link
              href={playHref}
              className="flex items-center justify-center gap-2 w-full h-12 rounded-md bg-white text-black text-base font-semibold active:bg-white/80"
            >
              <PlayIcon className="size-5" />
              {playLabel}
            </Link>

            <p className={`mt-4 text-[15px] leading-relaxed text-white/90 ${expanded ? "" : "line-clamp-4"}`}>
              {d.overview || "Belum ada sinopsis."}
            </p>
            {d.overview.length > 180 && (
              <button
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                className="mt-1 -ml-2 h-10 px-2 text-sm font-semibold text-white/70"
              >
                {expanded ? "Tutup" : "Selengkapnya"}
              </button>
            )}

            {(d.genres.length > 0 || d.creators.length > 0) && (
              <dl className="mt-2 space-y-1 text-[13px]">
                {d.genres.length > 0 && (
                  <div>
                    <dt className="inline text-muted">Genre: </dt>
                    <dd className="inline text-white/85">{d.genres.map((g) => g.name).join(", ")}</dd>
                  </div>
                )}
                {d.creators.length > 0 && (
                  <div>
                    <dt className="inline text-muted">{isTv ? "Kreator" : "Sutradara"}: </dt>
                    <dd className="inline text-white/85">{d.creators.join(", ")}</dd>
                  </div>
                )}
              </dl>
            )}

            {/* Secondary actions: icon-over-label, thumb sized. */}
            <div className="flex gap-2 mt-4 -ml-2">
              <button
                onClick={() => toggleMyList(basicMedia(d))}
                aria-pressed={inList}
                className="flex flex-col items-center justify-center gap-1 min-w-20 h-16 rounded-lg text-xs font-medium text-white/85 active:bg-white/10"
              >
                {inList ? <CheckIcon className="size-6" /> : <PlusIcon className="size-6" />}
                Daftar Saya
              </button>
              {d.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${d.imdb_id}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center justify-center gap-1 min-w-20 h-16 rounded-lg text-xs font-medium text-white/85 active:bg-white/10"
                >
                  <span className="h-6 grid place-items-center px-1.5 rounded bg-[#f5c518] text-black text-[11px] font-black">
                    IMDb
                  </span>
                  Lihat di IMDb
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-6">
            <div className="skeleton h-12 w-2/3 rounded" />
            <div className="skeleton h-4 w-1/2 rounded" />
            <div className="skeleton h-12 w-full rounded" />
            <div className="skeleton h-16 w-full rounded" />
          </div>
        )}
      </div>
    </section>
  );
}

/** Tablet/desktop billboard. */
function DesktopHero({ d, error, isTv, playHref, playLabel, inList }: HeroProps) {
  return (
    <section className="relative w-full min-h-[max(520px,82vh)] flex flex-col justify-end overflow-hidden">
      {d?.backdrop_path ? (
        <img
          src={img(d.backdrop_path, "original")!}
          alt=""
          className="absolute inset-0 size-full object-cover object-top animate-fade-in"
        />
      ) : (
        !error && <div className="absolute inset-0 skeleton" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-background via-background/60 to-transparent" />

      <div className="relative box-content max-w-2xl px-12 pt-24 pb-12">
        {error ? (
          <p className="text-lg">Gagal memuat judul ini.</p>
        ) : d ? (
          <div className="animate-fade-up">
            {d.logo_path ? (
              <img
                src={img(d.logo_path, "w500")!}
                alt={d.title}
                className="max-h-32 lg:max-h-36 max-w-[85%] object-contain object-left mb-5 drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
              />
            ) : (
              <h1 className="font-display text-7xl leading-[0.9] text-accent mb-5 drop-shadow-lg [text-wrap:balance]">
                {d.title}
              </h1>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-white/80 mb-3">
              <MetaLine d={d} isTv={isTv} />
              {d.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${d.imdb_id}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-1.5 py-px rounded bg-[#f5c518] text-black text-[11px] font-black tracking-tight hover:brightness-110"
                >
                  IMDb
                </a>
              )}
            </div>

            {d.genres.length > 0 && (
              <p className="text-sm text-white/60 mb-3">
                {d.genres.map((g) => g.name).join(" · ")}
                {d.creators.length > 0 && (
                  <>
                    <span className="mx-2 text-white/30">|</span>
                    {isTv ? "Kreator" : "Sutradara"}: {d.creators.join(", ")}
                  </>
                )}
              </p>
            )}

            <p className="text-base text-white/90 leading-relaxed line-clamp-4 mb-6 drop-shadow">
              {d.overview || "Belum ada sinopsis."}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href={playHref}
                className="inline-flex items-center gap-2 h-11 px-7 rounded-md bg-white text-black font-semibold hover:bg-white/80 transition"
              >
                <PlayIcon className="size-5" />
                {playLabel}
              </Link>
              <button
                onClick={() => toggleMyList(basicMedia(d))}
                aria-pressed={inList}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-md bg-white/20 backdrop-blur font-semibold hover:bg-white/30 transition"
              >
                {inList ? <CheckIcon className="size-5" /> : <PlusIcon className="size-5" />}
                {inList ? "Di Daftar Saya" : "Daftar Saya"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="skeleton h-16 w-2/3 rounded" />
            <div className="skeleton h-4 w-1/2 rounded" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-11 w-64 rounded" />
          </div>
        )}
      </div>
    </section>
  );
}

function TopBar({ desktop, title }: { desktop: boolean; title?: string }) {
  const back = useBack();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (desktop) return;
    const onScroll = () => setScrolled(window.scrollY > 180);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [desktop]);

  if (!desktop) {
    // Phones: an app bar that turns solid (and shows the title) once the
    // image scrolls away, so it never floats over content. Home is in the tab bar.
    return (
      <header
        className={`fixed top-0 inset-x-0 z-40 flex items-center gap-1 h-14 px-2 pt-[env(safe-area-inset-top)] box-content transition-colors duration-200 ${scrolled ? "bg-background/95 backdrop-blur-md border-b border-white/10" : ""}`}
      >
        <button
          onClick={back}
          aria-label="Kembali"
          className={`size-11 shrink-0 grid place-items-center rounded-full text-white active:bg-white/15 transition-colors ${scrolled ? "" : "bg-black/60 backdrop-blur-md border border-white/15"}`}
        >
          <ChevronLeft className="size-6" />
        </button>
        <p
          aria-hidden={!scrolled}
          className={`min-w-0 truncate font-semibold transition-opacity duration-200 ${scrolled ? "opacity-100" : "opacity-0"}`}
        >
          {title}
        </p>
      </header>
    );
  }
  return (
    <div className="fixed top-4 left-12 z-40 flex items-center p-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 shadow-lg">
      <button
        onClick={back}
        aria-label="Kembali"
        className="size-10 grid place-items-center rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
      >
        <ChevronLeft className="size-5" />
      </button>
      <Link
        href="/"
        aria-label="Beranda"
        className="size-10 grid place-items-center rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
      >
        <HomeIcon className="size-[18px]" />
      </Link>
    </div>
  );
}

// ---------- episodes ----------

type View = "list" | "grid";

function EpisodesSection({
  id,
  seasons,
  entry,
  desktop,
}: {
  id: number;
  seasons: SeasonSummary[];
  entry?: WatchEntry;
  desktop: boolean;
}) {
  const [season, setSeason] = useState(
    entry?.season && seasons.some((s) => s.season_number === entry.season)
      ? entry.season
      : seasons[0].season_number,
  );
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [desc, setDesc] = useState(false);
  const [view, setView] = useState<View>("list");
  const { data: episodes, isLoading } = useSeason(id, season);

  const current = seasons.find((s) => s.season_number === season) ?? seasons[0];
  const q = query.trim().toLowerCase();
  let shown = (episodes ?? []).filter(
    (e) =>
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.overview.toLowerCase().includes(q) ||
      String(e.episode_number) === q,
  );
  if (desc) shown = [...shown].reverse();
  const upcoming = (episodes ?? []).filter((e) => !isReleased(e.air_date)).length;
  const last = entry ? { s: entry.season, e: entry.episode } : undefined;
  const mode: View = desktop ? view : "list";

  return (
    <section className="px-4 md:px-12 mt-6 md:mt-4">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 mb-3 md:mb-4">
        <div>
          <div className={`relative inline-flex items-center gap-1.5 rounded-md focus-within:ring-2 focus-within:ring-white ${seasons.length > 1 ? "h-11 md:h-auto px-3 md:px-1.5 -mx-0 md:-mx-1.5 bg-surface-2 md:bg-transparent hover:text-white/80" : ""}`}>
            <h2 className="text-lg md:text-2xl font-bold tracking-tight">{current.name}</h2>
            {seasons.length > 1 && <ChevronDown className="size-5" />}
            {seasons.length > 1 && (
              <select
                value={season}
                onChange={(e) => {
                  setSeason(Number(e.target.value));
                  setQuery("");
                }}
                aria-label="Pilih season"
                className="absolute inset-0 opacity-0 cursor-pointer"
              >
                {seasons.map((s) => (
                  <option key={s.season_number} value={s.season_number}>
                    {s.name}
                    {isReleased(s.air_date) ? "" : " · belum tayang"}
                  </option>
                ))}
              </select>
            )}
          </div>
          <p className="text-sm text-muted mt-1 md:mt-0">
            {current.episode_count} episode
            {upcoming > 0 && (
              <span className="text-amber-400">
                {" · "}
                {upcoming === current.episode_count ? "belum tayang" : `${upcoming} belum tayang`}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {searchOpen ? (
            <div className="relative">
              <SearchIcon className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && (setQuery(""), setSearchOpen(false))}
                placeholder="Cari episode…"
                aria-label="Cari episode"
                className="h-10 md:h-9 w-44 md:w-56 pl-9 pr-9 rounded-full bg-white/10 border border-white/15 text-base md:text-sm outline-none focus:border-white/50 focus:ring-2 focus:ring-white/25"
              />
              <button
                onClick={() => {
                  setQuery("");
                  setSearchOpen(false);
                }}
                aria-label="Tutup pencarian"
                className="absolute right-0.5 top-1/2 -translate-y-1/2 size-9 md:size-7 grid place-items-center rounded-full text-white/60 hover:text-white"
              >
                <XIcon className="size-4" />
              </button>
            </div>
          ) : (
            <ToolButton label="Cari episode" onClick={() => setSearchOpen(true)}>
              <SearchIcon className="size-4" />
            </ToolButton>
          )}
          <ToolButton
            label={desc ? "Urutkan dari awal" : "Urutkan dari terbaru"}
            active={desc}
            onClick={() => setDesc((v) => !v)}
          >
            <SortIcon className="size-4" />
          </ToolButton>
          <div className="hidden md:flex items-center p-0.5 rounded-full bg-white/10">
            <SegButton label="Tampilan list" active={view === "list"} onClick={() => setView("list")}>
              <ListIcon className="size-4" />
            </SegButton>
            <SegButton label="Tampilan grid" active={view === "grid"} onClick={() => setView("grid")}>
              <GridIcon className="size-4" />
            </SegButton>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-24 sm:h-28 rounded-lg" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <p className="py-8 text-muted">
          {q ? "Nggak ada episode yang cocok." : "Belum ada info episode."}
        </p>
      ) : (
        <Scroller
          key={`${season}-${mode}-${q}-${desc}`}
          enabled={desktop}
          hint={shown.length > (mode === "list" ? 5 : 8)}
        >
          {mode === "list" ? (
            <ol className="space-y-2">
              {shown.map((ep) => (
                <li key={ep.id}>
                  <EpisodeLink id={id} ep={ep}>
                    <EpisodeRow ep={ep} isCurrent={last?.s === ep.season_number && last?.e === ep.episode_number} />
                  </EpisodeLink>
                </li>
              ))}
            </ol>
          ) : (
            <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {shown.map((ep) => (
                <li key={ep.id}>
                  <EpisodeLink id={id} ep={ep}>
                    <EpisodeTile ep={ep} isCurrent={last?.s === ep.season_number && last?.e === ep.episode_number} />
                  </EpisodeLink>
                </li>
              ))}
            </ol>
          )}
        </Scroller>
      )}
    </section>
  );
}

/** Fixed-height scroll area with a "scroll for more" hint, like a panel. */
function Scroller({
  hint,
  enabled,
  children,
}: {
  hint: boolean;
  enabled: boolean;
  children: ReactNode;
}) {
  const [atBottom, setAtBottom] = useState(false);
  // Phones: let the page scroll; nested scroll regions fight the main one.
  if (!enabled) return <>{children}</>;
  const showHint = hint && !atBottom;
  return (
    <div className="relative">
      <div
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollTop + el.clientHeight >= el.scrollHeight - 8);
        }}
        className="max-h-[36rem] overflow-y-auto pr-1 -mr-1 overscroll-contain [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]"
      >
        {children}
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background to-transparent flex items-end justify-center pb-1 transition-opacity ${showHint ? "opacity-100" : "opacity-0"}`}
      >
        <span className="inline-flex items-center gap-1 text-xs text-white/60">
          <ChevronDown className="size-3.5" /> Scroll untuk episode lainnya
        </span>
      </div>
    </div>
  );
}

function EpisodeLink({ id, ep, children }: { id: number; ep: Episode; children: ReactNode }) {
  if (!isReleased(ep.air_date)) {
    return (
      <div aria-disabled="true" className="cursor-not-allowed">
        {children}
      </div>
    );
  }
  return (
    <Link
      href={watchHref("tv", id, ep.season_number, ep.episode_number)}
      className="group block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      {children}
    </Link>
  );
}

function EpisodeMeta({ ep }: { ep: Episode }) {
  if (!isReleased(ep.air_date)) {
    return (
      <p className="text-xs font-semibold text-amber-400">
        {ep.air_date ? `Tayang ${formatDate(ep.air_date)}` : "Tanggal tayang belum diumumkan"}
      </p>
    );
  }
  return (
    <p className="text-xs text-muted">
      {[formatRuntime(ep.runtime), formatDate(ep.air_date)].filter(Boolean).join(" · ")}
    </p>
  );
}

function Thumb({ ep, className }: { ep: Episode; className: string }) {
  const released = isReleased(ep.air_date);
  return (
    <div className={`relative shrink-0 aspect-video rounded-md overflow-hidden bg-surface-2 ${className}`}>
      {ep.still_path && (
        <img
          src={img(ep.still_path, "w300")!}
          alt=""
          loading="lazy"
          className={`size-full object-cover ${released ? "" : "opacity-30 grayscale"}`}
        />
      )}
      {released ? (
        <>
          {ep.vote_average > 0 && (
            <span className="absolute left-1.5 bottom-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/70 text-[11px] font-semibold">
              <StarIcon className="size-2.5 text-yellow-400" />
              {ep.vote_average.toFixed(1)}
            </span>
          )}
          <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 group-hover:opacity-100 transition">
            <span className="size-10 grid place-items-center rounded-full bg-white text-black">
              <PlayIcon className="size-4 ml-0.5" />
            </span>
          </span>
        </>
      ) : (
        <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[11px] font-semibold uppercase tracking-wide">
          Belum tayang
        </span>
      )}
    </div>
  );
}

function EpisodeRow({ ep, isCurrent }: { ep: Episode; isCurrent: boolean }) {
  const released = isReleased(ep.air_date);
  return (
    <div
      className={`p-2.5 md:p-3 rounded-lg transition-colors active:bg-surface-2 ${isCurrent ? "bg-white/[0.09]" : "bg-surface"} ${released ? "group-hover:bg-surface-2" : "opacity-60"}`}
    >
      <div className="flex items-center gap-3 md:gap-4">
        <span className="hidden md:block w-8 shrink-0 text-center text-xl text-white/50">
          {ep.episode_number}
        </span>
        <Thumb ep={ep} className="w-36 md:w-44" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug line-clamp-2 md:line-clamp-1">
            <span className="md:hidden">{ep.episode_number}. </span>
            {ep.name}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 mt-0.5 md:mb-1">
            <EpisodeMeta ep={ep} />
            {isCurrent && (
              <span className="text-[11px] font-semibold text-accent">· Terakhir ditonton</span>
            )}
          </div>
          <p className="hidden md:block text-sm text-white/70 line-clamp-2 max-w-3xl">{ep.overview}</p>
        </div>
      </div>
      {ep.overview && (
        <p className="md:hidden mt-2 text-sm leading-relaxed text-white/70 line-clamp-3">{ep.overview}</p>
      )}
    </div>
  );
}

function EpisodeTile({ ep, isCurrent }: { ep: Episode; isCurrent: boolean }) {
  const released = isReleased(ep.air_date);
  return (
    <div className={released ? "" : "opacity-60"}>
      <Thumb
        ep={ep}
        className={`w-full ${isCurrent ? "ring-2 ring-accent" : ""} ${released ? "group-hover:ring-2 group-hover:ring-white/50" : ""}`}
      />
      <p className="mt-2 text-sm font-semibold line-clamp-1">
        {ep.episode_number}. {ep.name}
      </p>
      <EpisodeMeta ep={ep} />
    </div>
  );
}

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`size-10 md:size-9 grid place-items-center rounded-full transition-colors ${active ? "bg-white text-black" : "bg-white/10 text-white/80 hover:text-white hover:bg-white/20"}`}
    >
      {children}
    </button>
  );
}

function SegButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`h-8 w-9 grid place-items-center rounded-full transition-colors ${active ? "bg-white text-black" : "text-white/70 hover:text-white"}`}
    >
      {children}
    </button>
  );
}

// ---------- cast & recommendations ----------

function CastCard({ c }: { c: CastMember }) {
  const initials = c.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
  return (
    <div className="shrink-0 snap-start w-24 md:w-36">
      <div className="aspect-[3/4] rounded-md overflow-hidden bg-surface-2 grid place-items-center">
        {c.profile_path ? (
          <img src={img(c.profile_path, "w185")!} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="text-2xl font-bold text-white/30">{initials}</span>
        )}
      </div>
      <p className="mt-2 text-sm font-semibold leading-tight line-clamp-2">{c.name}</p>
      {c.character && (
        <p className="mt-0.5 text-xs text-muted leading-tight line-clamp-2">{c.character}</p>
      )}
    </div>
  );
}

function RecCard({ m }: { m: Media }) {
  return (
    <Link href={titleHref(m.media_type, m.id)} className="group block outline-none">
      <div className="aspect-video rounded-md overflow-hidden bg-surface-2 transition group-hover:ring-2 group-hover:ring-white/50 group-focus-visible:ring-2 group-focus-visible:ring-white">
        {m.backdrop_path && (
          <img
            src={img(m.backdrop_path, "w500")!}
            alt=""
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <p className="mt-2 text-sm font-semibold line-clamp-1">{m.title}</p>
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {m.vote_average > 0 && (
          <span className="inline-flex items-center gap-0.5">
            <StarIcon className="size-3 text-yellow-400" />
            {m.vote_average.toFixed(1)}
          </span>
        )}
        {year(m.date) && <span>· {year(m.date)}</span>}
        <span>· {m.media_type === "tv" ? "Series" : "Film"}</span>
      </p>
    </Link>
  );
}
