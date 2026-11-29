"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TMDB_NOTICE } from "@/lib/sources";

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;
  return (
    <footer className="px-4 sm:px-12 py-10 mt-6 border-t border-white/5 text-xs text-white/55 leading-relaxed">
      <p>
        Data film & series dari{" "}
        <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer" className="text-white/85 hover:text-white">
          TMDB
        </a>
        . Video diputar lewat{" "}
        <a href="https://www.vidy.st/" target="_blank" rel="noreferrer" className="text-white/85 hover:text-white">
          Vidy
        </a>
        .{" "}
        <Link href="/api-info/" className="underline underline-offset-2 text-white/85 hover:text-white">
          Info API
        </Link>
      </p>
      <p className="mt-1">{TMDB_NOTICE}</p>
    </footer>
  );
}
