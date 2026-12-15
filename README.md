# Sistem Monitoring NUFReP (Next.js + Tailwind + Supabase/LocalStorage)

Aplikasi web pemantauan pelaksanaan proyek konstruksi (**Pengendali Banjir Kali Kedurus Di Kota Surabaya**) dengan mode hibrida otomatis:
- **Mode Standalone (LocalStorage):** Langsung berjalan tanpa konfigurasi backend tambahan.
- **Mode Cloud (Supabase):** Otomatis aktif jika variabel `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` diisi.

## Cara Menjalankan Lokal
```bash
npm install
npm run dev
```

## Cara Deploy ke Vercel
1. Ekstrak file `.zip` ini dan unggah ke repositori GitHub Anda (atau gunakan Vercel CLI `npx vercel`).
2. Import proyek di Dashboard **Vercel** (Framework Preset: **Next.js**).
3. *(Opsional - untuk Supabase)*:
   - Jalankan isi file `supabase/schema.sql` di **SQL Editor** Supabase Anda.
   - Tambahkan Environment Variables di Vercel:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**.
