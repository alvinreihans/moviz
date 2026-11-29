"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowLeft, ChevronRight, PlayIcon, XIcon } from "@/components/icons";
import { useDetails, useSeason } from "@/lib/hooks";
import { titleHref, watchHref } from "@/lib/links";
import { useBack } from "@/lib/nav";
import { findEntry, getHistory, removeFromHistory, saveProgress } from "@/lib/storage";
import {
  basicMedia,
  formatDate,
  formatRuntime,
  img,
  isReleased,
  type Details,
  type Episode,
  type MediaType,
} from "@/lib/tmdb";
import { isVidyOrigin, vidyUrl } from "@/lib/vidy";

export default function WatchPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
      <Watch />
    </Suspense>
  );
}

function Watch() {
  const params = useSearchParams();
  const type = params.get("type") as MediaType | null;
  const id = Number(params.get("id"));
  const valid = (type === "movie" || type === "tv") && id > 0;
  const season = Number(params.get("s")) || 1;
  const episode = Number(params.get("e")) || 1;

  if (!valid) {
    return (
      <main className="min-h-dvh grid place-items-center text-center px-6">
        <div>
          <p className="mb-4 text-lg">Link tontonan nggak valid.</p>
          <Link href="/" className="underline underline-offset-4 hover:text-accent">
            Balik ke beranda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <Player
      key={`${type}-${id}-${season}-${episode}`}
      type={type}
      id={id}
      season={type === "tv" ? season : undefined}
      episode={type === "tv" ? episode : undefined}
    />
  );
}

// ---------- what comes after this episode ----------

type Next =
  | { status: "loading" }
  | { status: "next"; ep: Episode } // released, playable
  | { status: "upcoming"; ep?: Episode; label: string; date: string | null } // exists, not out yet
  | { status: "finale" }; // nothing after this

function useNextEpisode(
  details: Details | undefined,
  id: number,
  season?: number,
  episode?: number,
): Next {
  const isTv = season !== undefined && episode !== undefined;
  const { data: current } = useSeason(isTv ? id : null, season ?? null);
  const sameSeason = current?.find((e) => e.episode_number === (episode ?? 0) + 1);
  const laterSeason =
    current && !sameSeason
      ? details?.seasons?.find((s) => s.season_number > (season ?? 0))
      : undefined;
  const { data: later } = useSeason(laterSeason ? id : null, laterSeason?.season_number ?? null);

  if (!isTv) return { status: "finale" };
  if (!current || !details) return { status: "loading" };
  const ep = sameSeason ?? later?.[0];
  if (ep) {
    return isReleased(ep.air_date)
      ? { status: "next", ep }
      : { status: "upcoming", ep, label: `S${ep.season_number}:E${ep.episode_number}`, date: ep.air_date };
  }
  if (laterSeason) {
    if (!later) return { status: "loading" };
    return { status: "upcoming", label: laterSeason.name, date: laterSeason.air_date };
  }
  return { status: "finale" };
}

// ---------- fullscreen / visibility ----------

// Vidy's own fullscreen button makes only the <iframe> fullscreen, which hides
// anything we draw (end screen, next-episode button). Our toggle (sitting on
// Vidy's own fullscreen icon) makes the whole page fullscreen instead, so overlays stay visible and it survives the
// jump to the next episode (client-side navigation keeps <html> fullscreen).
function subscribeFs(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
}
function useFullscreenElement() {
  return useSyncExternalStore(subscribeFs, () => document.fullscreenElement, () => null);
}
function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}
function usePageVisible() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => true,
  );
}
const isIframe = (el: Element | null) => el?.tagName === "IFRAME";

// ---------- player ----------

type Phase = "playing" | "credits" | "ended";
const CREDITS_SECONDS = 30; // show "next episode" this close to the end
const COUNTDOWN = 10;

/* eslint-disable @typescript-eslint/no-explicit-any */
function Player({
  type,
  id,
  season,
  episode,
}: {
  type: MediaType;
  id: number;
  season?: number;
  episode?: number;
}) {
  const back = useBack();
  const router = useRouter();
  const { data: details } = useDetails(type, id);
  const next = useNextEpisode(details, id, season, episode);
  const [phase, setPhase] = useState<Phase>("playing");
  const [replays, setReplays] = useState(0);
  const endedRef = useRef(false);
  // Only accept "finished" after we've seen it actually playing away from the
  // end, so a player that resumes at the last second can't loop the end screen.
  const armedRef = useRef(false);

  // Resume where we left off, but only for the same episode. Computed once
  // per mount (and per replay) so progress updates don't reload the iframe.
  const src = useMemo(() => {
    const entry = findEntry(getHistory(), type, id);
    const sameEp =
      type === "movie" || (entry?.season === season && entry?.episode === episode);
    return vidyUrl({
      type,
      id,
      season,
      episode,
      // Resume only a real, unfinished position; otherwise start at the top.
      // "Tonton ulang" (replays > 0) always starts over.
      progress:
        replays === 0 &&
        entry &&
        sameEp &&
        entry.progress > 5 &&
        !(entry.duration > 0 && entry.duration - entry.progress < 30)
          ? entry.progress
          : 1,
    });
  }, [type, id, season, episode, replays]);

  const media = useMemo(() => (details ? basicMedia(details) : null), [details]);
  const mediaRef = useRef(media);
  useEffect(() => {
    mediaRef.current = media;
  }, [media]);

  useEffect(() => {
    if (details) document.title = `${details.title} · Moviz`;
    return () => {
      document.title = "Moviz";
    };
  }, [details]);

  // Vidy posts JSON strings: { type: "PLAYER_EVENT", event, currentTime, duration }.
  useEffect(() => {
    let lastSave = 0;

    function onMessage(ev: MessageEvent) {
      if (!isVidyOrigin(ev.origin) || typeof ev.data !== "string") return;
      let msg: any;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg?.type !== "PLAYER_EVENT") return;
      const p = msg.data && typeof msg.data === "object" ? msg.data : msg;
      const t = Number(p.currentTime);
      const dur = Number(p.duration);
      if (!Number.isFinite(t) || !Number.isFinite(dur) || dur <= 0) return;
      if (endedRef.current) return;

      const left = dur - t;
      if (!armedRef.current) {
        if (left > CREDITS_SECONDS) armedRef.current = true;
        else return;
      }
      // "ended" may not always arrive, so the last ~2s count as finished too.
      if (p.event === "ended" || left <= 2) {
        endedRef.current = true;
        // Leave Vidy's iframe-only fullscreen so the end screen is visible.
        if (isIframe(document.fullscreenElement)) document.exitFullscreen().catch(() => {});
        setPhase("ended");
        return;
      }
      setPhase(left <= CREDITS_SECONDS && dur > 240 ? "credits" : "playing");

      const now = Date.now();
      if (p.event !== "pause" && now - lastSave < 5000) return;
      lastSave = now;
      const m = mediaRef.current;
      if (!m) return;
      saveProgress({ media: m, season, episode, progress: t, duration: dur });
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [season, episode]);

  // Even without player events, remember that this was opened.
  useEffect(() => {
    if (!media) return;
    const existing = findEntry(getHistory(), type, id);
    const sameEp = existing && existing.season === season && existing.episode === episode;
    if (!sameEp) {
      saveProgress({ media, season, episode, progress: 0, duration: existing?.duration ?? 0 });
    }
  }, [media, type, id, season, episode]);

  // Once finished, point "Continue watching" at what's next (or drop it).
  const settledRef = useRef(false);
  useEffect(() => {
    if (phase !== "ended" || !media || settledRef.current) return;
    if (next.status === "loading") return;
    settledRef.current = true;
    if (next.status === "next") {
      saveProgress({
        media,
        season: next.ep.season_number,
        episode: next.ep.episode_number,
        progress: 0,
        duration: 0,
      });
    } else if (next.status === "upcoming") {
      // Caught up: keep it around, marked as fully watched.
      saveProgress({ media, season, episode, progress: 1, duration: 1 });
    } else {
      removeFromHistory(type, id);
    }
  }, [phase, next, media, type, id, season, episode]);

  const nextHref =
    next.status === "next"
      ? watchHref("tv", id, next.ep.season_number, next.ep.episode_number)
      : null;

  // Stable + one-shot, so the countdown can't trigger navigation twice.
  const fsEl = useFullscreenElement();
  const pageFs = fsEl === document.documentElement;
  const canFs = document.fullscreenEnabled;
  const toggleFs = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    document.documentElement
      .requestFullscreen({ navigationUI: "hide" })
      .then(() => {
        // Phones: go landscape like a native player (ignored where unsupported).
        if (window.matchMedia("(pointer: coarse)").matches) {
          (screen.orientation as any)?.lock?.("landscape")?.catch?.(() => {});
        }
      })
      .catch(() => {});
  };

  const navigatedRef = useRef(false);
  const playNext = useCallback(() => {
    if (!nextHref || navigatedRef.current) return;
    navigatedRef.current = true;
    router.replace(nextHref);
  }, [nextHref, router]);

  function replay() {
    endedRef.current = false;
    armedRef.current = false;
    settledRef.current = false;
    setPhase("playing");
    setReplays((r) => r + 1);
  }

  return (
    <main className="fixed inset-0 bg-black flex flex-col">
      {/* Our own bar, outside the iframe: Vidy uses every corner of the video
          (title top-left, quality/subtitles top-right, controls at the bottom),
          so anything floated on top of it would collide. */}
      {/* Hidden in fullscreen: there it's just the video (Esc or Vidy's
          fullscreen icon brings it back). */}
      <header
        className={`shrink-0 items-center gap-1 h-12 pl-1 pr-2 sm:pr-3 pt-[env(safe-area-inset-top)] box-content bg-black border-b border-white/10 short-land:h-10 ${pageFs ? "hidden" : "flex"}`}
      >
        <button
          onClick={back}
          aria-label="Kembali"
          className="size-10 shrink-0 grid place-items-center rounded-full text-white/80 hover:text-white hover:bg-white/10 transition"
        >
          <ArrowLeft className="size-5" />
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">
          {details?.title ?? ""}
          {type === "tv" && season ? (
            <span className="font-normal text-white/55">
              {" "}
              · S{season}:E{episode}
            </span>
          ) : null}
        </p>
        {next.status === "next" && nextHref && (
          <button
            onClick={playNext}
            aria-label={`Episode berikutnya, S${next.ep.season_number}:E${next.ep.episode_number}`}
            className="shrink-0 inline-flex items-center gap-1 h-9 pl-3 pr-2 rounded-md text-sm font-semibold text-white/85 hover:text-white hover:bg-white/10 transition"
          >
            <span className="hidden sm:inline">Berikutnya</span>
            <span className="text-white/55 font-medium">
              S{next.ep.season_number}:E{next.ep.episode_number}
            </span>
            <ChevronRight className="size-4" />
          </button>
        )}
      </header>

      <div className="relative flex-1 min-h-0">
        {/* Fullscreen is deliberately NOT delegated to Vidy: its fullscreen
            only covers the iframe, hides our end screen and ends with every
            episode. Our page-level fullscreen (below) persists. */}
        <iframe
          key={replays}
          src={src}
          title={details?.title ?? "Player"}
          className="absolute inset-0 size-full border-0"
          allow="encrypted-media; autoplay *; picture-in-picture"
          referrerPolicy="origin"
        />

        {/* Invisible hit area over Vidy's own fullscreen icon (bottom-right,
            measured 37–60px from the right / 26–32px from the bottom across
            sizes), so that familiar icon toggles OUR fullscreen. */}
        {canFs && (
          <button
            onClick={toggleFs}
            aria-label={pageFs ? "Keluar layar penuh" : "Layar penuh"}
            title={pageFs ? "Keluar layar penuh" : "Layar penuh"}
            className="absolute z-10 right-4 bottom-1.5 w-16 h-12 rounded-full cursor-pointer bg-transparent focus-visible:ring-2 focus-visible:ring-white"
          />
        )}

        {/* During the credits: a non-blocking jump to the next episode,
            kept clear of Vidy's time label and controls at the bottom. */}
        {phase === "credits" && nextHref && next.status === "next" && (
          <button
            onClick={playNext}
            className="absolute z-10 right-[max(1rem,env(safe-area-inset-right))] bottom-32 short-land:bottom-24 inline-flex items-center gap-2 h-11 pl-4 pr-3 rounded-md bg-white text-black text-sm font-semibold shadow-2xl animate-fade-up hover:bg-white/85"
          >
            <PlayIcon className="size-4" />
            Episode berikutnya
            <span className="text-black/50 font-medium">
              S{next.ep.season_number}:E{next.ep.episode_number}
            </span>
            <ChevronRight className="size-4" />
          </button>
        )}

        {phase === "ended" && details && (
          <EndScreen
            type={type}
            details={details}
            next={next}
            nextHref={nextHref}
            onPlayNext={playNext}
            onReplay={replay}
            onClose={() => setPhase("playing")}
          />
        )}
      </div>
    </main>
  );
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ---------- end screen ----------

function EndScreen({
  type,
  details,
  next,
  nextHref,
  onPlayNext,
  onReplay,
  onClose,
}: {
  type: MediaType;
  details: Details;
  next: Next;
  nextHref: string | null;
  onPlayNext: () => void;
  onReplay: () => void;
  onClose: () => void;
}) {
  const [secs, setSecs] = useState(COUNTDOWN);
  const [counting, setCounting] = useState(true);
  // Only count down while the end screen can actually be seen: not behind
  // Vidy's iframe fullscreen, not in a background tab.
  const fsEl = useFullscreenElement();
  const tabVisible = usePageVisible();
  const shown = tabVisible && !isIframe(fsEl);
  const autoplay = next.status === "next" && counting && shown;

  useEffect(() => {
    if (!autoplay) return;
    const t = setInterval(() => setSecs((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [autoplay]);

  useEffect(() => {
    if (autoplay && secs <= 0) onPlayNext();
  }, [autoplay, secs, onPlayNext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const secondary =
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md bg-white/15 font-semibold hover:bg-white/25 transition";
  const primary =
    "inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md bg-white text-black font-semibold hover:bg-white/85 transition";
  const recs = details.recommendations.filter((r) => r.poster_path).slice(0, 6);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-title"
      className="absolute inset-0 z-20 overflow-y-auto bg-black/90 backdrop-blur-sm animate-fade-in"
    >
      <button
        onClick={onClose}
        aria-label="Tutup, kembali ke player"
        className="sticky float-right z-10 top-3 mr-3 size-11 grid place-items-center rounded-full bg-white/10 hover:bg-white/20 transition"
      >
        <XIcon className="size-5" />
      </button>

      <div className="min-h-full flex items-center justify-center px-5 py-16 sm:px-10">
        <div className="w-full max-w-4xl animate-fade-up">
          {next.status === "next" ? (
            <section>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60 mb-3">
                Episode berikutnya
              </p>
              <div className="grid gap-5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:items-center">
                <button
                  onClick={onPlayNext}
                  aria-label={`Putar S${next.ep.season_number}:E${next.ep.episode_number}`}
                  className="group relative aspect-video rounded-lg overflow-hidden bg-surface-2"
                >
                  {(next.ep.still_path || details.backdrop_path) && (
                    <img
                      src={img(next.ep.still_path ?? details.backdrop_path, "w780")!}
                      alt=""
                      className="size-full object-cover"
                    />
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-black/30 group-hover:bg-black/10 transition">
                    <span className="size-14 grid place-items-center rounded-full bg-white text-black">
                      <PlayIcon className="size-6 ml-0.5" />
                    </span>
                  </span>
                  {counting && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                      <span
                        className="block h-full bg-accent animate-grow-x"
                        style={{
                          ["--slide-ms" as string]: `${COUNTDOWN * 1000}ms`,
                          animationPlayState: shown ? "running" : "paused",
                        }}
                      />
                    </span>
                  )}
                </button>

                <div>
                  <h2 id="end-title" className="text-xl sm:text-2xl font-bold leading-tight">
                    <span className="text-white/60">
                      S{next.ep.season_number}:E{next.ep.episode_number} ·{" "}
                    </span>
                    {next.ep.name}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {details.title}
                    {next.ep.runtime ? ` · ${formatRuntime(next.ep.runtime)}` : ""}
                  </p>
                  {next.ep.overview && (
                    <p className="mt-3 text-[15px] leading-relaxed text-white/80 line-clamp-3">
                      {next.ep.overview}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button onClick={onPlayNext} className={primary}>
                      <PlayIcon className="size-5" />
                      {counting ? `Putar dalam ${Math.max(secs, 0)}` : "Putar sekarang"}
                    </button>
                    {counting ? (
                      <button onClick={() => setCounting(false)} className={secondary}>
                        Batal
                      </button>
                    ) : (
                      <button onClick={onReplay} className={secondary}>
                        Tonton ulang
                      </button>
                    )}
                  </div>
                  <p aria-live="polite" className="sr-only">
                    {counting ? `Episode berikutnya diputar dalam ${secs} detik` : ""}
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section className="text-center">
              <h2 id="end-title" className="text-2xl sm:text-3xl font-bold">
                {next.status === "upcoming"
                  ? "Kamu udah sampai episode terbaru"
                  : type === "tv"
                    ? "Kamu udah nonton semua episode"
                    : "Selesai ditonton"}
              </h2>
              <p className="mt-2 text-muted">
                {next.status === "upcoming"
                  ? `${details.title} ${next.label} ${next.date ? `tayang ${formatDate(next.date)}` : "— tanggal tayang belum diumumkan"}.`
                  : details.title}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href={titleHref(type, details.id)} className={primary}>
                  Ke halaman detail
                </Link>
                <button onClick={onReplay} className={secondary}>
                  Tonton ulang
                </button>
              </div>
            </section>
          )}

          {next.status !== "next" && recs.length > 0 && (
            <section className="mt-12">
              <h3 className="text-base font-bold mb-3 text-left">Tonton selanjutnya</h3>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {recs.map((r) => (
                  <Link
                    key={`${r.media_type}-${r.id}`}
                    href={titleHref(r.media_type, r.id)}
                    className="group block text-left"
                  >
                    <div className="aspect-[2/3] rounded-md overflow-hidden bg-surface-2 transition group-hover:ring-2 group-hover:ring-white/60">
                      <img src={img(r.poster_path, "w342")!} alt="" loading="lazy" className="size-full object-cover" />
                    </div>
                    <p className="mt-1.5 text-[13px] font-semibold line-clamp-1">{r.title}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {nextHref === null && next.status === "loading" && (
            <p className="sr-only" aria-live="polite">Memuat info episode…</p>
          )}
        </div>
      </div>
    </div>
  );
}
