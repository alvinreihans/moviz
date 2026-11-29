"use client";

import Link from "next/link";
import { MediaGrid } from "@/components/Grid";
import { useMyList } from "@/lib/storage";

export default function MyListPage() {
  const list = useMyList();
  return (
    <main className="min-h-dvh pt-20 md:pt-24 pb-16 px-4 md:px-12">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Daftar Saya</h1>
      {list.length ? (
        <MediaGrid items={list} />
      ) : (
        <div className="py-20 text-center text-muted">
          <p className="mb-4">Belum ada apa-apa. Tekan + di detail film buat nyimpen.</p>
          <Link href="/search/" className="text-white underline underline-offset-4 hover:text-accent">
            Cari tontonan
          </Link>
        </div>
      )}
    </main>
  );
}
