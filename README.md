# Dani App Web Project

Direktori tautan aplikasi dengan kategori jelas, pencarian cepat (`⌘K` / `/`), favorit lokal, mode gelap dan terang, desain responsif, serta panel admin berbasis Firebase.

## Deploy ke Cloudflare melalui GitHub

### 1. Hubungkan ke GitHub
Push/sinkronkan proyek ini ke repositori GitHub Anda.

### 2. Deploy di Cloudflare

**Opsi A — Cloudflare Pages**
1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Pilih repositori GitHub proyek ini.
3. Gunakan pengaturan build berikut:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Klik **Save and Deploy** (versi Node `22` dan konfigurasi dependensi sudah otomatis terbaca dari `.node-version` dan `.npmrc`).

**Opsi B — Cloudflare Workers (Static Assets)**
1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**.
2. Pilih repositori GitHub proyek ini.
3. Cloudflare akan otomatis membaca konfigurasi dari `wrangler.jsonc`:
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy` (atau default dari dashboard)
4. Klik **Deploy**.

### 3. Wajib untuk Login Admin Google (Firebase)
Agar fitur **Masuk dengan Google** di menu **Admin** berjalan di domain Cloudflare:
1. Buka **Firebase Console** → proyek `deductive-petal-6f4nj`.
2. Masuk ke **Authentication → Settings → Authorized domains**.
3. Tambahkan domain hasil deploy Cloudflare Anda (misalnya `nama-proyek.pages.dev`, `nama-proyek.workers.dev`, atau domain kustom Anda).

### Catatan Keamanan
- Pastikan meninjau `firestore.rules` sebelum membagikan aplikasi secara luas.
- Data password di tab **Admin → Password Aplikasi** disimpan terpisah di koleksi `appCredentials` dan hanya dapat diakses oleh admin terverifikasi.
