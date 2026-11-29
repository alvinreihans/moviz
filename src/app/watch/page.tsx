"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { ArrowLeft } from "@/components/icons";
import { useDetails } from "@/lib/hooks";
import { useBack } from "@/lib/nav";
import { findEntry, getHistory, saveProgress } from "@/lib/storage";
import type { Media, MediaType } from "@/lib/tmdb";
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
  const { data: details } = useDetails(type, id);

  // Resume where we left off, but only for the same episode. Computed once
  // per mount so progress updates don't reload the iframe.
  const src = useMemo(() => {
    const entry = findEntry(getHistory(), type, id);
    const sameEp =
      type === "movie" ||
      (entry?.season === season && entry?.episode === episode);
    return vidyUrl({
      type,
      id,
      season,
      episode,
      progress: entry && sameEp ? entry.progress : undefined,
    });
  }, [type, id, season, episode]);

  const mediaRef = useRef<Media | null>(null);
  useEffect(() => {
    if (details) {
      // Strip detail-only fields before persisting.
      const { id, media_type, title, overview, poster_path, backdrop_path, vote_average, date } =
        details;
      mediaRef.current = { id, media_type, title, overview, poster_path, backdrop_path, vote_average, date };
    }
  }, [details]);

  useEffect(() => {
    if (details) document.title = `${details.title} · Moviz`;
    return () => {
      document.title = "Moviz";
    };
  }, [details]);

  // Vidy posts JSON strings: { type: "PLAYER_EVENT", ... currentTime, duration }.
  useEffect(() => {
    let lastSave = 0;
    let cur = { s: season, e: episode };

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

      // If the player auto-advanced episodes, follow it.
      if (type === "tv") {
        const s = Number(p.season);
        const e = Number(p.episode);
        if (s > 0 && e > 0) cur = { s, e };
      }

      const now = Date.now();
      const important = p.event === "pause" || p.event === "ended";
      if (!important && now - lastSave < 5000) return;
      lastSave = now;
      const media = mediaRef.current;
      if (!media) return;
      saveProgress({
        media,
        season: type === "tv" ? cur.s : undefined,
        episode: type === "tv" ? cur.e : undefined,
        progress: p.event === "ended" && type === "tv" ? 0 : t,
        duration: dur,
      });
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [type, season, episode]);

  // Even without player events, remember that this was opened.
  useEffect(() => {
    if (!details) return;
    const existing = findEntry(getHistory(), type, id);
    const sameEp =
      existing && existing.season === season && existing.episode === episode;
    if (!sameEp) {
      saveProgress({
        media: mediaRef.current ?? details,
        season,
        episode,
        progress: 0,
        duration: existing?.duration ?? 0,
      });
    }
  }, [details, type, id, season, episode]);

  return (
    <main className="fixed inset-0 bg-black">
      <iframe
        src={src}
        title={details?.title ?? "Player"}
        className="absolute inset-0 size-full border-0"
        allow="encrypted-media; autoplay *; fullscreen *; picture-in-picture"
        allowFullScreen
        referrerPolicy="origin"
      />
      {/* Icon-only so it doesn't cover the player's own top-left UI. */}
      <button
        onClick={back}
        aria-label="Kembali"
        title={
          details
            ? `Kembali · ${details.title}${type === "tv" && season ? ` S${season}:E${episode}` : ""}`
            : "Kembali"
        }
        className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-10 size-10 grid place-items-center rounded-full bg-black/50 text-white/80 hover:text-white hover:bg-black/85 transition opacity-50 hover:opacity-100 focus-visible:opacity-100"
      >
        <ArrowLeft className="size-5" />
      </button>
    </main>
  );
}
/* eslint-enable @typescript-eslint/no-explicit-any */
