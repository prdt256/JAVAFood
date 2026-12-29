# JAVAFood Explorer

**Platform eksplorasi kuliner Nusantara lintas kota & kabupaten se-Pulau Jawa** — Membantu penikmat kuliner menemukan tempat makan autentik melalui peta interaktif, ulasan pengguna, program Membership, serta panel manajemen lengkap bagi Mitra Warung (Merchant) dan Kurator Admin.


---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Tech Stack](#tech-stack)
- [Arsitektur](#arsitektur)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Cara Instalasi](#cara-instalasi)
- [Konfigurasi .env](#konfigurasi-env)
- [Akun Demo](#akun-demo)
- [Rute & API Endpoints](#rute--api-endpoints)
- [Entity Relationship Diagram (ERD)](#entity-relationship-diagram-erd)
- [Screenshot](#screenshot)

---

## Fitur Utama

### Public (Tanpa Login)
- **Beranda & Kurasi Pilihan Jawa** — Sorotan tempat kuliner unggulan dan promosi aktif lintas Pulau Jawa.
- **Jelajah Peta Interaktif (`/jelajah`)** — Peta Leaflet.js dengan pencarian teks, filter wilayah/kota, kategori, tag kuliner, dan rating minimum.
- **Detail Tempat Kuliner (`/spot/{id}`)** — Galeri foto, daftar menu & harga, jam operasional, lokasi peta, kontak langsung (WhatsApp/sosmed), serta ulasan pengunjung.
- **Tentang & Informasi Membership (`/about`, `/membership`)** — Profil platform serta rincian paket langganan untuk Penikmat Kuliner maupun Mitra Warung.

### User / Penikmat Kuliner (Login)
- **Favorit & Folder Koleksi (`/favorites`)** — Simpan tempat favorit dan kelompokkan ke dalam folder kustom (khusus Member aktif / Admin).
- **Ulasan & Rating** — Tulis dan perbarui ulasan lengkap dengan foto.
- **Ruang Member Penikmat Kuliner** — Voucher mitra, rute wisata kuliner, kalkulator tagihan & patungan, perbandingan warung, serta Live Chat CS.
- **Profil & Keamanan (`/profile`)** — Edit profil + avatar, ubah kata sandi, riwayat notifikasi/tanda terima, dan bantuan CS.

### Panel Merchant (`/merchant/*`)
- **Fixed Sidebar & Live Auto-Sync** — Sidebar navigasi tetap di kiri, hanya area konten yang bergulir, dilengkapi sinkronisasi otomatis berkala dan notifikasi real-time dengan pop-up toast.
- **Dashboard Analitik (`/merchant/dashboard`)** — Statistik kunjungan/klik, grafik Recharts, Skor Kesehatan SEO per toko, serta fitur **Balasan Resmi Pemilik Toko** pada ulasan pelanggan.
- **Toko Saya & Tambah/Edit Toko (`/merchant/shops`, `/merchant/shop/create`)** — Pengajuan dan pengelolaan toko lengkap dengan **Peta Interaktif (`LocationPickerMap`)**, dropdown Wilayah, tag kuliner terpisah, editor Daftar Menu & Harga (separator ribuan), dan pelacakan status (`Tayang Publik`, `Menunggu Verifikasi Admin`, `Ditolak Admin`, `Tutup`).
- **Promosi Toko (`/merchant/promotion`)** — Daftar toko yang sudah aktif dipromosikan, status pengajuan menunggu, dan modal wizard paket **Silver / Gold / Platinum** dengan verifikasi langsung Admin.
- **Membership Terintegrasi (`/merchant/membership`)** — Akses langsung Ruang Member (Kalkulator Skor SEO Toko yang terhubung ke data toko asli & dapat menyimpan optimasi langsung, Riset Kata Kunci Lokal, Bank Template Iklan, Voucher Mitra, Klaim Buah Tangan, & Audit VIP Sultan) tanpa meninggalkan panel Merchant.
- **Riwayat Pembayaran & Log Aktivitas (`/merchant/payments`, `/merchant/logs`)** — Pantau seluruh status pembayaran dan riwayat aktivitas toko maupun keputusan Admin.

### Panel Admin (`/admin/dashboard`, `/spot/submit`)
- **Fixed Sidebar, Live Auto-Sync & Notifikasi** — Sidebar tetap di kiri, lonceng notifikasi + toast otomatis saat ada pengajuan toko, pembayaran, atau pesan CS baru.
- **Verifikasi Pembayaran** — Setujui atau tolak transaksi Promosi Toko dan Membership secara langsung (otomatis mengaktifkan layanan, mengirim tanda terima notifikasi, & opsional alert Telegram).
- **Moderasi Pengajuan Tempat Baru** — Dilengkapi tombol **Detail** (modal peninjauan foto, deskripsi penuh, koordinat + Google Maps, wilayah/tag, dan daftar menu) sebelum menekan Setujui / Tolak.
- **Tambah Tempat Langsung (`/spot/submit`)** — Berada di dalam panel Admin lengkap dengan peta interaktif, dropdown wilayah, tag kuliner, dan editor daftar menu.
- **Manajemen Penuh** — Semua Tempat & Owner (assign pemilik, kelola foto, toggle ★ Pilihan Jawa), Kelola Role & User, Kotak Masuk CS, Moderasi Ulasan, CRUD Kategori & Tag (auto-refresh cache katalog), Laporan Penutupan, dan **Log Aktivitas**.

### Fitur Teknis
- **Geocoding & Geofencing** — Pencarian alamat via Nominatim API dan pencarian kuliner terdekat dengan Haversine Formula.
- **PWA & Caching Cerdas** — Service Worker (`public/sw.js`) untuk aset statis & tile peta (dengan pengecualian rute sensitif/terautentikasi) serta `CatalogCache` untuk performa tinggi.
- **Media Management** — Upload & konversi gambar otomatis via Spatie MediaLibrary (`/storage/...`).
- **Keamanan & Rate Limiting** — Proteksi role middleware (`role:admin`, `role:merchant,admin`), throttle API & login, dan validasi kepemilikan toko.

---

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| **Backend** | Laravel 13 (PHP 8.3) |
| **Frontend** | React 19 + TypeScript |
| **Bridge** | Inertia.js 2.0 (`usePoll`, partial reload) |
| **Styling** | Tailwind CSS 4 |
| **Database** | SQLite (default lokal) / MySQL / PostgreSQL via Eloquent |
| **Search** | Laravel Scout (`database` default, Meilisearch opsional) |
| **Maps** | Leaflet.js + React-Leaflet |
| **Charts** | Recharts |
| **Auth** | Laravel Session (Web) & Laravel Sanctum (API) |
| **Media** | Spatie MediaLibrary |
| **Build** | Vite 7 |
| **Monitoring** | Sentry |
| **Testing** | PHPUnit / Pest PHP |

---

## Arsitektur

```
JAVAFood/
├── app/
│   ├── Http/
│   │   ├── Controllers/          # Auth, Admin, Merchant, CulinarySpot, Membership, Review, Transaction, Profile
│   │   │   └── Api/              # Geocode, Geofence, Recommendation, SpotApi
│   │   └── Middleware/           # HandleInertiaRequests, EnsureRole
│   ├── Models/                   # User, CulinarySpot, Category, Tag, Review, Transaction, Favorite, ActivityLog, SupportMessage
│   ├── Notifications/            # PaymentConfirmationNotification
│   └── Support/                  # ActivityLogger, PanelNotifier, CatalogCache, MembershipPlanCatalog, TransactionApprovalService
├── database/
│   ├── migrations/               # Skema database lengkap (spots, menu_items, subscriptions, activity_logs, notifications, dll.)
│   └── seeders/                  # Seeder data kuliner Pulau Jawa, kategori, tag, user, & review
├── resources/js/
│   ├── Components/               # Header, Footer, LocationPickerMap, PanelNotificationBell, MembershipExperience, UserMembershipHub, SpotCard
│   ├── Layouts/                  # AppLayout, AdminLayout, MerchantLayout
│   ├── Pages/                    # Landing, Explorer, CulinarySpotDetail, Favorites, Membership, SubmitSpot, Admin/*, Merchant/*, Auth/*, ProfileSettings/*
│   └── utils/                    # tagHelpers (pemisahan wilayah/tag & separator ribuan)
├── routes/
│   ├── web.php                   # Web routes (Inertia)
│   └── api.php                   # REST API routes
└── tests/Feature/                # Suite pengujian fitur otomatis
```

---

## Persyaratan Sistem

- **PHP** >= 8.3
- **Composer** >= 2.x
- **Node.js** >= 20.x & **NPM** >= 10.x
- **Database** — SQLite (default tanpa instalasi tambahan), MySQL, atau PostgreSQL.

---

## Cara Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/prdt256/JAVAFood.git
cd JAVAFood
```

### 2. Install Dependencies

```bash
composer install
npm install
```

### 3. Konfigurasi Environment

```bash
cp .env.example .env
php artisan key:generate
```

Untuk SQLite (default):
```bash
touch database/database.sqlite
```

Atau ganti bagian `DB_*` di `.env` jika menggunakan MySQL/PostgreSQL.

### 4. Setup Database & Storage Link

```bash
php artisan migrate --seed
php artisan storage:link
```

> **Penting:** Jangan lewatkan `php artisan storage:link` agar foto tempat kuliner dan avatar yang diunggah bisa tampil di browser.

### 5. Build Frontend & Jalankan Server

```bash
# Development mode (hot reload)
npm run dev

# Terminal lain:
php artisan serve
```

Atau untuk production build:

```bash
npm run build
```

Buka browser dan akses: **http://localhost:8000**

---

## Konfigurasi .env

Lihat [.env.production.example](.env.production.example) untuk contoh lengkap deployment production (cPanel / VPS).

| Variable | Deskripsi | Contoh |
|----------|-----------|--------|
| `APP_ENV` / `APP_DEBUG` | Mode aplikasi (`production` & `false` saat deploy) | `local` / `true` |
| `DB_CONNECTION` | Driver database | `sqlite`, `mysql`, atau `pgsql` |
| `FILESYSTEM_PUBLIC_URL` | Base URL file upload publik | `/storage` (default) |
| `PUBLIC_DISK_ROOT` | Path root upload *(khusus shared hosting tanpa symlink)* | `../public_html/storage` |
| `SCOUT_DRIVER` | Search driver | `database` atau `meilisearch` |
| `CACHE_STORE` | Driver cache | `database` |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Alert Telegram persetujuan transaksi *(opsional)* | — |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | Login & Daftar dengan Akun Google (OAuth 2.0) | `${APP_URL}/auth/google/callback` |
| `MAIL_MAILER` / `RESEND_API_KEY` / `MAIL_FROM_ADDRESS` | Pengiriman email bukti struk transaksi (Resend API / SMTP) | `resend` / `noreply@javafood.my.id` |
| `SENTRY_LARAVEL_DSN` | Error monitoring Sentry *(opsional)* | — |

---

## Akun Demo

Setelah menjalankan `php artisan migrate --seed`, akun berikut tersedia (semua password: `password`):

| Role | Nama | Email |
|------|------|-------|
| **Admin** | Admin JAVAFood | `admin@javafood.com` |
| **Merchant** | Pak Lumpia | `merchant1@javafood.com` |
| **Merchant** | Bu Elrina | `merchant2@javafood.com` |
| **User** | Budi Santoso | `budi@example.com` |
| **User** | Siti Aminah | `siti@example.com` |
| **User** | Andi Pratama | `andi@example.com` |
| **User** | Dewi Lestari | `dewi@example.com` |
| **User** | Rizky Ramadhan | `rizky@example.com` |

---

## Rute & API Endpoints

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| `GET` | `/` | Publik | Beranda JAVAFood |
| `GET` | `/jelajah` | Publik | Halaman Jelajah Peta & Direktori |
| `GET` | `/spot/{id}` | Publik | Detail tempat kuliner |
| `GET` | `/membership` | Publik | Halaman informasi & Ruang Member |
| `POST` | `/reviews` | Login | Tambah ulasan & foto |
| `POST` | `/reviews/{id}/reply` | Merchant / Admin | Balasan resmi pemilik toko |
| `GET` / `POST` | `/favorites` | Login | Daftar & kelola favorit + folder |
| `POST` | `/transactions` | Merchant / Admin | Ajukan promosi toko (verifikasi Admin) |
| `GET` | `/merchant/dashboard` | Merchant / Admin | Dashboard analitik & skor SEO |
| `GET` | `/merchant/shops` | Merchant / Admin | Kelola daftar toko milik merchant |
| `GET` / `POST` | `/merchant/shop/create` | Merchant / Admin | Daftarkan toko baru + peta interaktif |
| `GET` | `/merchant/promotion` | Merchant / Admin | Status promosi toko & modal paket |
| `GET` | `/merchant/membership` | Merchant / Admin | Ruang Member di dalam panel Merchant |
| `POST` | `/merchant/membership/apply-seo` | Merchant / Admin | Simpan optimasi nama & deskripsi dari Kalkulator SEO ke toko |
| `GET` | `/merchant/payments` | Merchant / Admin | Riwayat pembayaran promosi & membership |
| `GET` | `/merchant/logs` | Merchant / Admin | Log aktivitas merchant & keputusan Admin |
| `GET` | `/admin/dashboard` | Admin | Panel Admin (moderasi, pembayaran, CS, log, dll.) |
| `GET` / `POST` | `/spot/submit` | Admin | Tambah tempat kuliner langsung + menu |
| `POST` | `/admin/spots/{id}/approve` / `reject` | Admin | Setujui / tolak pengajuan tempat |
| `POST` | `/admin/transactions/{id}/approve` / `reject` | Admin | Setujui / tolak pembayaran |
| `POST` | `/api/analytics` | Publik | Tracking kunjungan & klik |
| `GET` | `/api/geocode` & `/api/geocode/search` | Publik | Reverse & forward geocoding |
| `GET` | `/api/nearby` | Publik | Cari kuliner terdekat (Haversine) |
| `GET` | `/api/recommendations` | Sanctum token | Rekomendasi kuliner |
| `GET/POST/PUT/DELETE` | `/api/spots` | Sanctum token | RESTful API tempat kuliner |

---

## Entity Relationship Diagram (ERD)

<p align="center">
  <img src="docs/screenshots/erd.png" width="900" alt="Entity Relationship Diagram JAVAFood Explorer">
</p>

> Versi interaktif diagram tersedia di [`docs/ERD.html`](docs/ERD.html).

---

## Screenshot

### 1. Beranda JAVAFood (Pengunjung & Member)
<p align="center">
  <img src="docs/screenshots/landing-guest.jpg" width="800" alt="Beranda JAVAFood Guest">
</p>
<p align="center">
  <img src="docs/screenshots/landing-user.jpg" width="800" alt="Beranda JAVAFood Member">
</p>

### 2. Dashboard Merchant (Analitik, SEO & Promosi)
<p align="center">
  <img src="docs/screenshots/merchant-dashboard.jpg" width="800" alt="Dashboard Merchant JAVAFood">
</p>

### 3. Dashboard Admin (Moderasi, Verifikasi & CS)
<p align="center">
  <img src="docs/screenshots/admin-dashboard.jpg" width="800" alt="Dashboard Admin JAVAFood">
</p>


