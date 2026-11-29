"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { unlock, useUnlocked } from "@/lib/auth";
import { setApiKey, useApiKey } from "@/lib/hooks";
import { SOURCES, TMDB_NOTICE } from "@/lib/sources";
import { validateKey } from "@/lib/tmdb";
import { Logo } from "./Logo";
import { KeyIcon } from "./icons";

/** Passphrase → TMDB key (only if none baked in) → app. */
export function Gate({ children }: { children: ReactNode }) {
  const unlocked = useUnlocked();
  const apiKey = useApiKey();

  // Before hydration we can't read localStorage; render a quiet black screen
  // instead of flashing the lock screen.
  if (unlocked === null || apiKey === null) {
    return <div className="min-h-dvh bg-background" />;
  }
  if (!unlocked) return <PassphraseScreen />;
  if (!apiKey) return <KeyScreen />;
  return <>{children}</>;
}

function Backdrop({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-dvh flex items-center justify-center px-4 overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(229,9,20,0.35),transparent_70%),radial-gradient(ellipse_60%_50%_at_100%_110%,rgba(229,9,20,0.18),transparent_70%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(transparent_95%,#fff_95%),linear-gradient(90deg,transparent_95%,#fff_95%)] bg-[length:48px_48px]"
      />
      <div className="relative w-full max-w-sm animate-fade-up py-10">
        {children}
        <ApiInfo />
      </div>
    </main>
  );
}

function ApiInfo() {
  return (
    <section aria-label="API yang dipakai" className="mt-6">
      <p className="text-[11px] uppercase tracking-[0.14em] text-white/55 font-semibold mb-2 text-center">
        Sumber data
      </p>
      <ul className="rounded-xl border border-white/10 bg-black/30 divide-y divide-white/5 text-sm">
        {SOURCES.map((s) => (
          <li key={s.name}>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/5 transition rounded-xl"
            >
              <span className="font-semibold">{s.name}</span>
              <span className="text-white/50 text-xs">{s.role}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] leading-relaxed text-white/55 text-center">
        {TMDB_NOTICE}
      </p>
    </section>
  );
}

function PassphraseScreen() {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value || busy) return;
    setBusy(true);
    const ok = await unlock(value);
    setBusy(false);
    if (!ok) {
      setError(true);
      setShakeKey((k) => k + 1);
      setValue("");
    }
  }

  return (
    <Backdrop>
      <div className="text-center mb-10">
        <Logo className="text-7xl" />
        <p className="mt-3 text-muted text-sm">Masukkan passphrase untuk mulai nonton.</p>
      </div>
      <form
        key={shakeKey}
        onSubmit={onSubmit}
        className={`rounded-xl bg-surface/80 backdrop-blur border border-white/10 p-6 shadow-2xl ${error ? "animate-shake" : ""}`}
      >
        <label htmlFor="pass" className="block text-sm font-medium mb-2">
          Passphrase
        </label>
        <input
          id="pass"
          type="password"
          autoFocus
          autoComplete="current-password"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
          className="w-full h-12 rounded-md bg-black/50 border border-white/15 px-4 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/40 transition"
          placeholder="••••••••••"
        />
        <p
          role="alert"
          className={`text-sm text-red-400 mt-2 h-5 ${error ? "visible" : "invisible"}`}
        >
          Passphrase salah, coba lagi.
        </p>
        <button
          type="submit"
          disabled={busy || !value}
          className="mt-2 w-full h-12 rounded-md bg-accent hover:bg-accent-hover disabled:opacity-50 font-semibold transition-colors"
        >
          {busy ? "Memeriksa…" : "Masuk"}
        </button>
      </form>
    </Backdrop>
  );
}

function KeyScreen() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const key = value.trim();
    if (!key || busy) return;
    setBusy(true);
    setError("");
    const ok = await validateKey(key);
    setBusy(false);
    if (ok) setApiKey(key);
    else setError("Key ditolak TMDB. Cek lagi ya.");
  }

  return (
    <Backdrop>
      <div className="text-center mb-8">
        <Logo className="text-6xl" />
      </div>
      <form
        onSubmit={onSubmit}
        className="rounded-xl bg-surface/80 backdrop-blur border border-white/10 p-6 shadow-2xl"
      >
        <div className="flex items-center gap-2 mb-1">
          <KeyIcon className="size-5 text-accent" />
          <h1 className="font-semibold">Satu langkah lagi</h1>
        </div>
        <p className="text-sm text-muted mb-4 leading-relaxed">
          Katalog film diambil dari TMDB. Tempel API key (v3) atau Read Access
          Token gratis dari{" "}
          <a
            href="https://www.themoviedb.org/settings/api"
            target="_blank"
            rel="noreferrer"
            className="text-foreground underline underline-offset-2 hover:text-accent"
          >
            themoviedb.org/settings/api
          </a>
          . Disimpan di browser ini saja.
        </p>
        <label htmlFor="tmdb-key" className="block text-sm font-medium mb-2">
          API key / token
        </label>
        <input
          id="tmdb-key"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          className="w-full h-12 rounded-md bg-black/50 border border-white/15 px-4 font-mono text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/40 transition"
          placeholder="API key / token"
        />
        <p role="alert" className="text-sm text-red-400 mt-2 min-h-5">
          {error}
        </p>
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="mt-2 w-full h-12 rounded-md bg-accent hover:bg-accent-hover disabled:opacity-50 font-semibold transition-colors"
        >
          {busy ? "Mengecek…" : "Simpan & lanjut"}
        </button>
      </form>
    </Backdrop>
  );
}
