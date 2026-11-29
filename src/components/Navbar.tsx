"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import { lock } from "@/lib/auth";
import { resetApiKey } from "@/lib/hooks";
import { hasEnvKey } from "@/lib/tmdb";
import {
  BookmarkIcon,
  CaretDown,
  CodeIcon,
  FilmIcon,
  HistoryIcon,
  HomeIcon,
  KeyIcon,
  LogOutIcon,
  SearchIcon,
  TvIcon,
  UserIcon,
} from "./icons";
import { Logo } from "./Logo";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const links: { href: string; label: string; icon: Icon }[] = [
  { href: "/", label: "Beranda", icon: HomeIcon },
  { href: "/film/", label: "Film", icon: FilmIcon },
  { href: "/series/", label: "Series", icon: TvIcon },
  { href: "/api-info/", label: "API", icon: CodeIcon },
];

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Watch is full-screen; the detail page has its own back/home bar.
  if (pathname.startsWith("/watch") || pathname.startsWith("/title")) return null;

  const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const searchActive = norm === "/search/";

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${scrolled ? "bg-background/80 backdrop-blur-md" : "bg-gradient-to-b from-black/70 to-transparent"}`}
    >
      <div className="flex items-center justify-between gap-3 h-14 md:h-16 px-4 sm:px-12 pt-[env(safe-area-inset-top)] box-content">
        <Link href="/" aria-label="Moviz — Beranda" className="shrink-0 flex items-center h-11">
          <Logo className="text-[1.9rem] md:text-[2.3rem]" />
        </Link>

        {/* Phones use the bottom TabBar instead of this pill. */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl bg-black/55 backdrop-blur-md border border-white/10 shadow-lg"
        >
          {links.map(({ href, label, icon: Icon }) => {
            const active = norm === href;
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 h-10 px-2 sm:px-2.5 md:px-3.5 rounded-lg text-sm font-semibold transition-colors ${active ? "bg-white/15 text-white" : "text-white/65 hover:text-white hover:bg-white/5"}`}
              >
                <Icon className="size-[18px] shrink-0" />
                <span className="hidden md:inline">{label}</span>
              </Link>
            );
          })}

          <span aria-hidden className="hidden sm:block w-px h-5 bg-white/15 mx-1" />

          <Link
            href="/search/"
            aria-label="Cari"
            aria-current={searchActive ? "page" : undefined}
            className={`size-10 grid place-items-center rounded-lg transition-colors ${searchActive ? "bg-white/15 text-white" : "text-white/65 hover:text-white hover:bg-white/5"}`}
          >
            <SearchIcon className="size-[18px]" />
          </Link>
          <ProfileMenu pathname={norm} />
        </nav>
      </div>
    </header>
  );
}

function ProfileMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const inMenu = pathname === "/history/" || pathname === "/list/";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Menu"
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center justify-center gap-0.5 h-10 min-w-10 sm:pl-2 sm:pr-1.5 rounded-lg transition-colors ${open || inMenu ? "bg-white/15 text-white" : "text-white/65 hover:text-white hover:bg-white/5"}`}
      >
        <UserIcon className="size-[18px]" />
        <CaretDown className={`hidden sm:block size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-56 p-1.5 rounded-xl bg-surface/95 backdrop-blur-md border border-white/10 shadow-2xl animate-fade-up"
        >
          <MenuLink href="/history/" icon={HistoryIcon} onClick={close}>
            Riwayat
          </MenuLink>
          <MenuLink href="/list/" icon={BookmarkIcon} onClick={close}>
            Daftar Saya
          </MenuLink>
          <div className="h-px bg-white/10 my-1.5" />
          {!hasEnvKey() && (
            <MenuButton
              icon={KeyIcon}
              onClick={() => {
                close();
                if (confirm("Ganti TMDB API key?")) resetApiKey();
              }}
            >
              Ganti API key
            </MenuButton>
          )}
          <MenuButton
            icon={LogOutIcon}
            danger
            onClick={() => {
              close();
              lock();
            }}
          >
            Keluar
          </MenuButton>
        </div>
      )}
    </div>
  );
}

const itemCls =
  "flex w-full items-center gap-3 h-10 px-3 rounded-lg text-sm font-semibold text-white/85 hover:text-white hover:bg-white/10 transition-colors";

function MenuLink({
  href,
  icon: Icon,
  onClick,
  children,
}: {
  href: string;
  icon: Icon;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} role="menuitem" onClick={onClick} className={itemCls}>
      <Icon className="size-[18px] text-white/60" />
      {children}
    </Link>
  );
}

function MenuButton({
  icon: Icon,
  danger,
  onClick,
  children,
}: {
  icon: Icon;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={
        danger
          ? "flex w-full items-center gap-3 h-10 px-3 rounded-lg text-sm font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/15 transition-colors"
          : itemCls
      }
    >
      <Icon className={`size-[18px] ${danger ? "text-current" : "text-white/60"}`} />
      {children}
    </button>
  );
}
