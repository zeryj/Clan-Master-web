# clans_manage

Clash of Clans Management Dashboard - Next.js 16.4.3 Application

## Project Overview

**clans_manage** is a web application for managing Clash of Clans clans, featuring:
- Clan detail pages with member lists
- Legend League leaderboard with division filters
- CWL (Clan War League) roster management
- Current war status tracking
- API integration with ClashKing and Official CoC APIs

## Technology Stack

- **Framework**: Next.js 16.4.3 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4
- **State Management**: React Hooks (useState, useMemo, useEffect)
- **Icons**: react-icons
- **HTTP Client**: axios with interceptors
- **Lint/Format**: Biome.js
- **Build**: Turbopack

## Project Structure

```
src/
├── app/              # Next.js App Router
│   ├── api/          # API Routes (cwl, leagues/members)
│   ├── clans/        # Clan detail pages [tag]
│   ├── layout.tsx    # Root layout dengan Navbar
│   └── page.tsx      # Home page
├── containers/       # Reusable React components
│   ├── Clan.tsx
│   ├── ClanMemberList.tsx
│   ├── CwlMemberManager.tsx
│   ├── currentwar.tsx
│   ├── CwlMemberPopup.tsx
│   └── LegendLeaderboard.tsx
├── hooks/            # Custom React hooks
│   ├── clans.ts
│   ├── cwl.ts
│   └── useLegendLeaderboard.ts
├── lib/              # Library & data
│   └── type.ts       # TypeScript interfaces
├── service/          # API Services
│   ├── axios.ts
│   └── endpoints.ts
└── utility/          # Utility components
    └── navbar.tsx
```

## Key Features

| Feature | Description |
|---------|-------------|
| **Home Page** | Menampilkan 3 clan (Clan Master, CM Family, indi klan tan) dengan card member |
| **Legend Leaderboard** | Leaderboard lengkap dengan filter divisi (Legend I/II/III), search player/tag/clan, auto-refresh pukul 12 siang WIB |
| **Clan Detail** | Halaman `/clans/[tag]/` menampilkan detail clan, member list, dan CWL roster |
| **CWL Roster** | Menampilkan member CWL dari data.json per-clan |
| **Current War** | Status perang clan saat ini dengan statistik attacks dan destruction |
| **API Integration** | Dual API: ClashKing (api.clashk.ing) + Official CoC API |

## Getting Started

### Prerequisites

- Node.js 20+
- npm atau yarn

### Installation

```bash
# Install dependencies
npm install

# Atau dengan yarn
yarn 
```

### Setup ENV

Buatlah .env di clans_manage dan tempelkan ini:

```bash

CLASHKING_URL=
COC_URL=
API_COC=

```

Untuk COC_URL anda dapat mengambil di
- https://developer.clashofclans.com/

untuk API_COC anda dapat mengambil di website yang sama dan anda harus register dan login
setelah login anda masuk ke bagian profile, dan di situ ada "Create Api", setelah membuat API nya copy dan paste
di API_COC pada file .env yang telah anda buat

### Development Server

```bash
# Menjalankan development server di http://localhost:3000
npm run dev

# Atau menggunakan Turbopack
npx next dev
```

### Build for Production

```bash
npm run build
```

### Lint and Format

```bash
# Menjalankan lint
npm run lint

# Format code
npm run format
```

### Notes 

- ini website hanya untuk Clan Saya dan membernya pada game Clash of Clans
## Tampilan (redesign)

Tampilan mengikuti `clan-master-dashboard.html`. CSS desain ada di `src/app/globals.css`; halaman:

| Menu | Route | Sumber data |
| --- | --- | --- |
| Dashboard | `/` | Supabase `clans` + API clan/war/raid |
| Roster | `/clans`, `/clans/[tag]` | API clan + Supabase `cwl_members` (Starter = terdaftar CWL) |
| War | `/war` | API current war tiap clan |
| CWL | `/cwl`, `/clans/0826` (kelola) | Supabase `cwl_members` |
| Raid | `/raid` | API capital raid seasons |
| Ranked | `/leagues/legends/1..3` | route `/api/leagues/legends/*` |

Maskot hero menggunakan `public/maskot.webp` (format WebP direkomendasikan untuk ukuran file lebih kecil).

## Admin CWL

Kelola peserta CWL dan tambah clan dilakukan di `/cwl` setelah masuk dengan password admin.
Tambahkan ke `.env`:

```
ADMIN_PASSWORD=ganti-dengan-password-kuat
# opsional, kunci penanda sesi (default: memakai ADMIN_PASSWORD)
ADMIN_SESSION_SECRET=string-acak-panjang
```

Password dicek di server; sesi disimpan di cookie httpOnly selama 8 jam. Endpoint `POST/DELETE /api/cwl` dan `POST /api/clans` menolak request tanpa sesi admin.
Tombol "Tambah clan" menyimpan ke tabel Supabase `clans` (`name`, `tag`, `logo`), jadi tabel itu harus mengizinkan insert dengan kunci yang dipakai aplikasi. Daftar anggota yang dipilih dari API clan tidak otomatis masuk roster CWL; admin tetap memilih pemain yang akan didaftarkan.


## Admin roster: sumber anggota clan dan tambah pemain

- Admin dapat menambahkan clan dari tab Roster menggunakan **Clan Tag**. Nama dan badge clan diambil dari API Clash of Clans/ClashKing, lalu disimpan ke tabel `clans`.
- Saat admin membuka panel roster clan, tombol **Tambah pemain** memuat daftar anggota clan tersebut dari API. Admin dapat mencari berdasarkan nama atau Player Tag, memilih satu atau beberapa pemain, lalu menambahkannya sekaligus ke roster CWL website.
- Jika pemain tidak ada dalam daftar anggota clan, admin dapat membuka tab **Add by Player Tag**. Tekan **Ambil data** untuk mengisi nama dan Town Hall dari API, lalu simpan ke roster clan yang sedang dipilih. Pemain boleh berasal dari clan lain atau tidak sedang berada di clan mana pun.
- Untuk menghindari kegagalan insert karena kebijakan RLS Supabase, tambahkan `SUPABASE_SERVICE_ROLE_KEY` di environment server (mis. `.env.local` atau environment deployment). Jangan gunakan prefix `NEXT_PUBLIC_` untuk key ini. Jika tidak disetel, aplikasi tetap mencoba menggunakan anon key dan policy RLS yang sudah ada.

```bash
SUPABASE_SERVICE_ROLE_KEY=isi_service_role_secret_dari_supabase
```


## Optimasi produksi (tambahan)

- Set `NEXT_PUBLIC_SITE_URL` ke URL produksi penuh (contoh `https://domain-kamu.com`) agar metadata canonical base dan sitemap dapat dibuat dengan URL yang benar.
- Endpoint pencarian roster menggunakan `GET /api/cwl?q=nama-atau-tag` dan membatasi hasil pencarian maksimal 30 pemain.
- Endpoint `GET /api/players` dan `GET /api/clan-members` hanya dapat dipakai saat sesi admin valid.
- Untuk operasi tulis Supabase di server, gunakan `SUPABASE_SERVICE_ROLE_KEY` sebagai environment variable server-only. Jangan pernah memakai prefix `NEXT_PUBLIC_` untuk service role key.
- Rate limit login bawaan berjalan per proses. Untuk deployment multi-instance/serverless, tambahkan rate limiter terdistribusi (Redis atau layanan edge) agar batas percobaan berlaku konsisten lintas instance.
- Gambar maskot menggunakan WebP (`public/maskot.webp`) untuk mengurangi transfer awal; file PNG sumber tetap dipertahankan.
