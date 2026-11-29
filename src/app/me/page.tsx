"use client";

import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  BookmarkIcon,
  ChevronRight,
  CodeIcon,
  HistoryIcon,
  KeyIcon,
  LogOutIcon,
} from "@/components/icons";
import { lock } from "@/lib/auth";
import { resetApiKey } from "@/lib/hooks";
import { useHistory, useMyList } from "@/lib/storage";
import { hasEnvKey } from "@/lib/tmdb";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** "Saya" tab: secondary destinations for phones (desktop uses the menu). */
export default function MePage() {
  const history = useHistory();
  const list = useMyList();

  return (
    <main className="min-h-dvh pt-20 md:pt-24 pb-10 px-4 md:px-12">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Saya</h1>
      <div className="max-w-xl space-y-6">
        <Group>
          <Row href="/history/" icon={HistoryIcon} label="Riwayat" meta={history.length || undefined} />
          <Row href="/list/" icon={BookmarkIcon} label="Daftar Saya" meta={list.length || undefined} />
          <Row href="/api-info/" icon={CodeIcon} label="Info API" />
        </Group>

        {!hasEnvKey() && (
          <Group>
            <Action
              icon={KeyIcon}
              label="Ganti API key TMDB"
              onClick={() => confirm("Ganti TMDB API key?") && resetApiKey()}
            />
          </Group>
        )}

        <Group>
          <Action icon={LogOutIcon} label="Keluar" danger onClick={lock} />
        </Group>
      </div>
    </main>
  );
}

function Group({ children }: { children: ReactNode }) {
  return (
    <ul className="rounded-xl bg-surface border border-white/10 divide-y divide-white/[0.06] overflow-hidden">
      {children}
    </ul>
  );
}

const rowCls =
  "flex items-center gap-4 w-full min-h-14 px-4 text-left text-base font-medium transition-colors active:bg-white/10 hover:bg-white/5";

function Row({
  href,
  icon: Icon,
  label,
  meta,
}: {
  href: string;
  icon: Icon;
  label: string;
  meta?: number;
}) {
  return (
    <li>
      <Link href={href} className={rowCls}>
        <Icon className="size-5 text-white/60" />
        <span className="flex-1">{label}</span>
        {meta !== undefined && <span className="text-sm text-muted">{meta}</span>}
        <ChevronRight className="size-5 text-white/40" />
      </Link>
    </li>
  );
}

function Action({
  icon: Icon,
  label,
  danger,
  onClick,
}: {
  icon: Icon;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button onClick={onClick} className={`${rowCls} ${danger ? "text-red-400" : ""}`}>
        <Icon className={`size-5 ${danger ? "" : "text-white/60"}`} />
        {label}
      </button>
    </li>
  );
}
