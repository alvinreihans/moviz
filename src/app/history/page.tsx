"use client";

import Link from "next/link";
import { ContinueCard } from "@/components/Row";
import { clearHistory, useHistory } from "@/lib/storage";

export default function HistoryPage() {
  const entries = useHistory();
  return (
    <main className="min-h-dvh pt-20 md:pt-24 pb-16 px-4 md:px-12">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Riwayat</h1>
        {entries.length > 0 && (
          <button
            onClick={() => confirm("Hapus semua riwayat tontonan?") && clearHistory()}
            className="h-10 px-4 rounded-md border border-white/20 text-sm text-white/80 hover:text-white hover:border-white/50 transition"
          >
            Hapus semua
          </button>
        )}
      </div>
      {entries.length ? (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {entries.map((e) => (
            <ContinueCard key={`${e.media.media_type}-${e.media.id}`} e={e} className="w-full" />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center text-muted">
          <p className="mb-4">Belum ada yang ditonton di browser ini.</p>
          <Link href="/" className="text-white underline underline-offset-4 hover:text-accent">
            Mulai nonton
          </Link>
        </div>
      )}
    </main>
  );
}
