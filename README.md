# Moviz

Web pribadi buat cari & nonton film/series. Static site (Next.js export) → GitHub Pages.

- **Katalog / metadata:** [TMDB API](https://developer.themoviedb.org/) (ID-nya sama dengan yang dipakai Vidy; link IMDb muncul di detail).
- **Player:** [Vidy embed](https://www.vidy.st/#docs) — `/movie/{tmdbId}` dan `/tv/{tmdbId}/{season}/{episode}`.
- **Akses:** passphrase (dicek di browser, yang disimpan di kode cuma hash SHA-256-nya).
- "Daftar Saya" dan "Lanjutkan Menonton" disimpan di localStorage browser masing-masing.

## Jalanin lokal

```bash
npm install
cp .env.example .env.local   # isi NEXT_PUBLIC_TMDB_API_KEY (opsional)
npm run dev
```

Kalau key TMDB nggak diisi, app bakal minta key waktu pertama dibuka (disimpan di browser).

## Deploy ke GitHub Pages

1. Push repo ke GitHub (branch `main` atau `master`).
2. **Settings → Pages → Source: GitHub Actions.**
3. (Opsional) **Settings → Secrets and variables → Actions → New repository secret**
   `TMDB_API_KEY` = API key v3 / Read Access Token dari https://www.themoviedb.org/settings/api
4. Workflow `.github/workflows/deploy.yml` jalan otomatis tiap push. `basePath` diset otomatis dari nama repo.

## Ganti passphrase

Hitung SHA-256 passphrase baru lalu ganti `PASSPHRASE_SHA256` di `src/lib/auth.ts`:

```bash
node -e "console.log(require('crypto').createHash('sha256').update(process.argv[1]).digest('hex'))" 'passphrase-baru'
```

> Catatan: ini gate di sisi client. Cukup buat nahan pengunjung iseng, tapi bukan keamanan beneran — semua file di GitHub Pages bisa diakses publik, termasuk key TMDB kalau di-bake lewat secret.
