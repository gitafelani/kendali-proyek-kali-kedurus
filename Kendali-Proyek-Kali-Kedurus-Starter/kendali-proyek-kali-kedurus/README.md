# Kendali Proyek Kali Kedurus

Starter aplikasi monitoring proyek berbasis Next.js, disiapkan untuk deployment ke Vercel dan integrasi database Supabase.

## Isi saat ini
- Dashboard ringkasan progres, rencana, deviasi, status, dan kendala.
- Menu laporan kendala dengan formulir input dan ekspor CSV.
- Menu laporan mingguan dengan alur Draft, Diajukan, Diperiksa, Disetujui.
- Menu realisasi fisik dengan input progres demo.
- Menu prognosis keuangan, rekapitulasi, master data, dan manajemen pengguna.
- Layout responsif untuk desktop dan ponsel.

**Penting:** versi paket ini adalah prototipe frontend. Angka dashboard dan kendala awal adalah data contoh di browser, belum tersimpan bersama di server. Jangan gunakan untuk pelaporan resmi sebelum Supabase, autentikasi, aturan hak akses, dan validasi data diaktifkan.

## Menjalankan di komputer
1. Install Node.js versi LTS.
2. Ekstrak ZIP ini.
3. Buka terminal pada folder proyek.
4. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
5. Buka http://localhost:3000

## Menyiapkan Supabase
1. Buat project baru di https://supabase.com.
2. Buka SQL Editor dan jalankan isi `supabase/schema.sql`.
3. Buka Project Settings > API, salin Project URL dan anon/public key.
4. Salin `.env.example` menjadi `.env.local`, lalu isi:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
5. Buat bucket Storage bernama `dokumentasi-lapangan`.
6. Sebelum produksi, tinjau dan perketat Row Level Security (RLS) sesuai role pengguna.

## Deploy ke Vercel
1. Push folder proyek ke repository GitHub.
2. Login ke https://vercel.com dan pilih Add New > Project.
3. Import repository tersebut.
4. Tambahkan environment variables dari `.env.local` pada pengaturan proyek Vercel.
5. Klik Deploy.
6. Setiap push ke branch produksi akan memicu deployment baru.

## Data proyek yang masih perlu dilengkapi
- Nama paket/pekerjaan resmi dan lokasi administratif.
- Nama PPK/owner, kontraktor, konsultan supervisi.
- Nilai kontrak, tanggal mulai, tanggal selesai.
- Daftar segmen dan item pekerjaan, volume, satuan, bobot, serta HPS.
- Kurva S rencana dan realisasi yang disahkan.
- Daftar akun pengguna dan pembagian role.

## Keamanan
Jangan pernah memasukkan `service_role` key Supabase ke variabel `NEXT_PUBLIC_*` atau ke kode frontend. Gunakan anon key dengan RLS yang benar. Buat akun pengguna melalui Supabase Auth dan tetapkan role secara aman di sisi server.
