"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { FilmIcon, HomeIcon, SearchIcon, TvIcon, UserIcon } from "./icons";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const tabs: { href: string; label: string; icon: Icon; match: string[] }[] = [
  { href: "/", label: "Beranda", icon: HomeIcon, match: ["/"] },
  { href: "/film/", label: "Film", icon: FilmIcon, match: ["/film/"] },
  { href: "/series/", label: "Series", icon: TvIcon, match: ["/series/"] },
  { href: "/search/", label: "Cari", icon: SearchIcon, match: ["/search/"] },
  {
    href: "/me/",
    label: "Saya",
    icon: UserIcon,
    match: ["/me/", "/history/", "/list/", "/api-info/"],
  },
];

/** Phone-only bottom navigation (thumb zone). Hidden from md up. */
export function TabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;
  const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;

  return (
    <nav
      aria-label="Navigasi utama"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-background/90 backdrop-blur-lg border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, icon: Icon, match }) => {
          const active = match.includes(norm);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col short-land:flex-row items-center justify-center gap-1 short-land:gap-2 h-16 short-land:h-12 text-[11px] short-land:text-xs font-semibold transition-colors active:bg-white/5 ${active ? "text-white" : "text-white/55"}`}
              >
                {active && (
                  <span aria-hidden className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />
                )}
                <Icon className="size-6 short-land:size-5" strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
