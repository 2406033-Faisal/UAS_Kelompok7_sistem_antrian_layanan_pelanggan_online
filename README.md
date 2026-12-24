# Sistem Antrian Layanan Pelanggan Online

Proyek Tugas Besar Praktikum Pemrograman Web — **Kelompok 7**

Aplikasi web berbasis **Next.js (App Router)** dan **MySQL** untuk mengelola pengambilan nomor antrian oleh pengunjung, pemanggilan antrian oleh petugas loket, layar monitor ruang tunggu secara *real-time*, serta rekap laporan harian.

## Anggota Kelompok 7
1. **Cecep Faisal Ahmad**
2. **Yusrina Fauziyyah**
3. **Muhamad Rojaka**

## Teknologi yang Digunakan
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Database:** MySQL (via Laragon / XAMPP) dengan driver `mysql2`
- **Autentikasi & Keamanan:** JWT (`jose`) via HttpOnly Cookie + `bcryptjs` + Proteksi Rute (`middleware.ts`)

## Fitur Utama
- **Autentikasi & Otorisasi (`/login`, `/register`):** Pemisahan hak akses antara **Admin** dan **Petugas Loket**.
- **Dashboard Admin (`/admin`):** Statistik antrian *real-time*, grafik beban per layanan, serta CRUD **Jenis Layanan** dan **Loket**.
- **Halaman Ambil Antrian (`/`):** Untuk pengunjung memilih layanan dan mendapatkan nomor antrian otomatis yang **reset setiap pergantian hari**, dilengkapi estimasi waktu tunggu dan cetak tiket.
- **Panel Kendali Petugas (`/petugas`):** Memilih loket yang dijaga serta tombol aksi **Panggil Berikutnya**, **Panggil Ulang**, **Selesai**, dan **Lewati**.
- **Layar Monitor Publik (`/display`):** Menampilkan nomor aktif di setiap loket dengan *auto-polling* setiap 3 detik dan fitur suara panggilan otomatis (*Text-to-Speech*).
- **Laporan Harian (`/laporan`):** Rekap riwayat antrian dengan filter tanggal dan layanan serta cetak laporan.

---

## Panduan Instalasi (Dari Awal Sampai Jalan)

### 1. Prasyarat
Pastikan di laptop sudah terpasang:
- [Node.js](https://nodejs.org/) (disarankan versi 18 atau terbaru)
- [Laragon](https://laragon.org/) atau [XAMPP](https://www.apachefriends.org/) (untuk menjalankan MySQL & phpMyAdmin)
- [Git](https://git-scm.com/)

### 2. Clone Repository
Buka terminal (CMD / PowerShell / Git Bash), lalu jalankan:
```bash
git clone [https://github.com/2406033-Faisal/UAS_Kelompok7_sistem_antrian_layanan_pelanggan_online.git](https://github.com/2406033-Faisal/UAS_Kelompok7_sistem_antrian_layanan_pelanggan_online.git)
cd UAS_Kelompok7_sistem_antrian_layanan_pelanggan_online


This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
