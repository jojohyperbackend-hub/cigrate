# 🚭 cigrate

Cigrate adalah web app buat tracking konsumsi rokok harian + ngitung progress quit lo secara realtime.
Stack utama: Next.js + Firebase Auth + Supabase (database + realtime subscription).

---

## 🔥 Features Breakdown

### 1️⃣ CRUD Entries

Fitur utama buat logging rokok harian.

#### ✅ Create
User bisa tambah entry lewat form dengan field:
- `jumlah batang` → berapa batang hari itu
- `timestamp` → otomatis tersimpan berdasarkan tanggal
- `notes` → opsional, bisa isi alasan/stress/trigger

Data langsung masuk ke Supabase dan update realtime.

#### 📖 Read
- Dashboard nampilin list entry per hari
- Sorting by tanggal
- Query difilter by `uid`
- Realtime via Supabase subscription (kalau ada perubahan, auto refresh tanpa reload)

#### ✏️ Update
- Inline edit langsung di dashboard
- User bisa ubah jumlah atau notes
- Perubahan langsung reflect ke database & UI realtime

#### 🗑 Delete
- Delete entry pakai confirmation modal (biar gak salah hapus)
- Setelah confirm, data dihapus dari Supabase
- UI langsung update

---

### 📅 Calendar Stats

Monthly calendar view buat visual tracking.

- Setiap hari punya warna beda sesuai intensitas rokok
  - 0 batang → hijau
  - sedikit → kuning
  - banyak → merah
- Realtime update via Supabase subscription
- Bisa langsung kelihatan pola habit lo per bulan

---

### 🌍 Public Profile + Quit %

User punya public profile yang bisa diakses orang lain.

#### 📊 Quit Percentage Formula

```
(hari dengan 0 batang / total hari tracking) × 100
```

Contoh:
- Tracking 30 hari
- 12 hari gak ngerokok
→ Quit % = 40%

Semua ini realtime.
Kalau user lagi update entry, profil publik langsung berubah tanpa reload.

---

## 🧱 Database Setup (Supabase)

Buka Supabase Dashboard → SQL Editor → paste query ini:

```sql
create extension if not exists "uuid-ossp";

create table cigratelog (
  id         uuid primary key default uuid_generate_v4(),
  uid        text not null,
  email      text not null,
  username   text not null,
  count      int  not null default 0,
  notes      text,
  smoked_at  date not null,
  created_at timestamp with time zone default now()
);

-- Index biar query by uid & username cepet
create index idx_cigratelog_uid      on cigratelog (uid);
create index idx_cigratelog_username on cigratelog (username);
create index idx_cigratelog_smoked_at on cigratelog (smoked_at);

-- RLS on tapi public bisa read (untuk public profile)
alter table cigratelog enable row level security;

-- Siapapun bisa SELECT (public profile)
create policy "public can read"
  on cigratelog for select
  using (true);

-- Insert, update, delete hanya lewat service key (route.ts)
-- Karena kita pakai SUPABASE_SERVICE_KEY di server, RLS di-bypass otomatis
```

---

## ⚙️ Environment Variables

Bikin file:

```
.env.local
```

Isi sesuai kebutuhan lo.

Contoh `.env.local.example`:

```env
# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_KEY=
```

⚠️ Jangan commit `.env.local` ke repo.

---

## 🛠 Cara Clone & Run Project

```bash
git clone https://github.com/jojohyperbackend-hub/cigrate.git

cd cigrate
npm install
npm run dev
```

Buka:

```
http://localhost:3000
```

---

## 🚀 Realtime Architecture (Singkatnya)

- Firebase → Auth user
- Supabase → Database + Realtime subscription
- Server route pakai service key buat bypass RLS
- Client subscribe ke perubahan table

Jadi tiap ada perubahan data:
- Dashboard update otomatis
- Calendar update otomatis
- Public profile update otomatis

No manual refresh. Clean.

---

## 📌 Future Improvement (Optional)

- Add streak counter 🔥
- Add analytics chart (weekly average)
- Add export CSV
- Add dark mode

---

Kalau ada bug atau mau contribute, feel free bikin PR.

# developer
izzi van satoru => ziel
jojo hyperbackend my second akun

