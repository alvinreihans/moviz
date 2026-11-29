"use client";

import type { ReactNode } from "react";
import useSWR from "swr";
import { ExternalIcon } from "@/components/icons";
import { TMDB_NOTICE } from "@/lib/sources";
import { getApiKey, hasEnvKey, validateKey } from "@/lib/tmdb";
import { ACCENT_HEX } from "@/lib/vidy";

const TMDB_ENDPOINTS = [
  ["/trending/{all|movie|tv}/{day|week}", "Trending & Top 10"],
  ["/movie/{popular|now_playing|top_rated}", "Daftar film"],
  ["/tv/{popular|on_the_air|top_rated}", "Daftar series"],
  ["/discover/{movie|tv}", "Row per genre / bahasa"],
  ["/search/multi", "Pencarian"],
  ["/{movie|tv}/{id}", "Detail + pemeran, rekomendasi, logo, IMDb id"],
  ["/tv/{id}/season/{n}", "Daftar episode & tanggal tayang"],
];

const VIDY_PARAMS = [
  ["color", ACCENT_HEX, "Warna aksen player"],
  ["autoplay", "true", "Langsung putar"],
  ["progress", "detik", "Lanjut dari posisi terakhir"],
  ["nextEpisode", "true", "Tombol episode berikutnya (series)"],
  ["episodeSelector", "true", "Panel pilih episode (series)"],
  ["autoplayNextEpisode", "true", "Lanjut otomatis ke episode berikutnya"],
];

export default function ApiInfoPage() {
  const status = useSWR(["tmdb-status"], () => validateKey(getApiKey()), {
    dedupingInterval: 60_000,
  });

  return (
    <main className="min-h-dvh pt-20 md:pt-24 pb-8 px-4 md:px-12">
      <div className="max-w-3xl">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">API yang dipakai</h1>
        <p className="text-muted mb-8">
          Moviz cuma frontend statis. Semua data diambil langsung dari browser
          ke layanan di bawah, nggak ada server sendiri.
        </p>

        <div className="space-y-4">
          <Card
            title="TMDB"
            subtitle="Katalog, info film, poster, dan episode"
            href="https://developer.themoviedb.org/docs"
            linkLabel="Dokumentasi"
            badge={
              status.isLoading ? (
                <Badge tone="neutral">Mengecek…</Badge>
              ) : status.data ? (
                <Badge tone="ok">Terhubung</Badge>
              ) : (
                <Badge tone="bad">Gagal</Badge>
              )
            }
          >
            <Facts
              items={[
                ["Base URL", <Code key="b">https://api.themoviedb.org/3</Code>],
                ["Gambar", <Code key="i">https://image.tmdb.org/t/p/…</Code>],
                [
                  "API key",
                  hasEnvKey()
                    ? "Ditanam saat build (secret TMDB_API_KEY)"
                    : "Disimpan di browser ini",
                ],
              ]}
            />
            <Table
              head={["Endpoint", "Dipakai untuk"]}
              rows={TMDB_ENDPOINTS.map(([p, d]) => [<Code key={p}>{p}</Code>, d])}
            />
            <p className="text-xs text-white/55 mt-4">{TMDB_NOTICE}</p>
          </Card>

          <Card
            title="Vidy"
            subtitle="Embed video player (iframe)"
            href="https://www.vidy.st/#docs"
            linkLabel="Dokumentasi"
          >
            <Facts
              items={[
                ["Film", <Code key="m">https://vidy.st/movie/{"{tmdbId}"}</Code>],
                [
                  "Series",
                  <Code key="t">
                    https://vidy.st/tv/{"{tmdbId}"}/{"{season}"}/{"{episode}"}
                  </Code>,
                ],
                [
                  "Progress",
                  <>
                    Event <Code>PLAYER_EVENT</Code> lewat postMessage → disimpan
                    untuk &ldquo;Lanjutkan Menonton&rdquo;
                  </>,
                ],
              ]}
            />
            <Table
              head={["Parameter", "Nilai", "Fungsi"]}
              rows={VIDY_PARAMS.map(([p, v, d]) => [<Code key={p}>{p}</Code>, v, d])}
            />
          </Card>

        </div>
      </div>
    </main>
  );
}

function Card({
  title,
  subtitle,
  href,
  linkLabel,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  href?: string;
  linkLabel?: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl bg-surface border border-white/10 p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold">{title}</h2>
            {badge}
          </div>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white"
          >
            {linkLabel}
            <ExternalIcon className="size-3.5" />
          </a>
        )}
      </header>
      {children}
    </section>
  );
}

function Badge({ tone, children }: { tone: "ok" | "bad" | "neutral"; children: ReactNode }) {
  const cls =
    tone === "ok"
      ? "bg-green-500/15 text-green-400"
      : tone === "bad"
        ? "bg-red-500/15 text-red-400"
        : "bg-white/10 text-white/60";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 text-sm mb-4">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted border-b border-white/10">
            {head.map((h) => (
              <th key={h} className="font-medium py-2 px-1 pr-4">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-white/5 last:border-0">
              {r.map((c, j) => (
                <td key={j} className="py-2 px-1 pr-4 align-top text-white/85">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return (
    <code className="font-mono text-[12.5px] px-1.5 py-0.5 rounded bg-white/[0.07] text-white/90 whitespace-nowrap">
      {children}
    </code>
  );
}
