# INVENTORY.md — Peta Lengkap Fitur, Tombol & API

> **Tujuan dokumen ini:** referensi desain ulang UI/UX. Setiap halaman didaftarkan apa adanya
> (section → tombol → input → modal → API) supaya saat meredesain tidak ada yang terlewat.
>
> **Cara baca:** `[tombol]` = interaktif · `[input]` = field · `[list]` = data dari server ·
> `→ /api/...` = endpoint yang dipanggil.
>
> **Dicatat:** 2026-12-03 · Branch `alternate-version` · `main` tidak disentuh.
> Angka di bawah diukur langsung dari kode (bukan estimasi).

---

## 0. Skala Proyek

| Metrik | Jumlah |
|---|---|
| File halaman (`page.tsx`) | **9** (root, login, kasir×4, guru, audit×2) |
| Layout | **4** (root + `(pos)` + `(supervisor)` + `(owner)`) |
| Komponen | **23** |
| Total baris `src/**` | **8.005** dalam 36 file `.tsx` |
| `<button>` | **114** |
| Field (`<input>` 44 · `<select>` 8 · `<textarea>` 6) | **58** |
| `<label>` | 46 — **`htmlFor`: 0** |
| Overlay modal (`fixed inset-0`) | **14** |
| Endpoint API | **26 file / 29 handler** — **PUT: 0 · DELETE: 0** |
| Model Prisma | **8** · Enum: **10** |
| `loading.tsx` / `error.tsx` / `not-found.tsx` | **0** |

---

## 1. Peta Navigasi & Akses Peran

```
/  →  (redirect sesuai role)
│
├── /login .................. publik (redirect bila sudah login)
│
├── ADMIN   → /kasir
│              ├── /kasir/katalog
│              ├── /kasir/barang-rusak
│              └── /kasir/riwayat
│
├── TEACHER → /guru              [3 tab: Shift | Void | Audit]
│              + juga boleh ke /kasir/* (sebagai kasir)
│
└── AUDIT   → /audit             [4 tab: Finansial | Shift | Log | Users]
               └── /audit/laporan-print   (cetak A4)
```

**Guard ganda:** `src/middleware.ts` (client-side redirect) **dan** `getCurrentUser()` di tiap `layout.tsx`
(`kasir/layout.tsx:13` · `guru/layout.tsx:13` · `audit/layout.tsx:13`).

**RBAC API** — satu-satunya sumber kebenaran: `src/middleware.ts:33-57` (`API_ACCESS_RULES`),
urut atas-ke-bawah, **default deny** (baris 56) → route baru otomatis `403` sampai didaftarkan.

---

## 2. SHELL GLOBAL (dipakai semua halaman)

### 2.1 `/login` — `src/app/(auth)/login/page.tsx` (185 baris)

| # | Elemen | Tipe | Perilaku |
|---|---|---|---|
| 1 | Ikon logo `Printer` (14×14, `rounded-2xl bg-slate-900`) | display | — |
| 2 | `h1` "Sistem Kasir TeFa Percetakan" | display | `text-xl sm:text-2xl` |
| 3 | Sub "Unit Produksi & Bisnis Percetakan & Fotocopy Siswa SMK" | display | `text-xs` |
| 4 | `h2` "Masuk ke Sistem" + instruksi 3 akun | display | — |
| 5 | Banner `error` (merah) | display | muncul bila `error !== null` |
| 6 | **Username** | input `text`, icon `User` | `required` |
| 7 | **Password** | input `password`, icon `Lock` | `required` |
| 8 | **[tombol]** "Masuk ke Aplikasi" + `ArrowRight` | submit | `disabled` saat loading; label → "Memproses Autentikasi..." |
| 9 | Panel Akun Demo (3 tombol 1-klik) | conditional | hanya bila `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS === "true"` |
| 10 | Footer copyright | display | `© {tahun}` |

**State:** `username` · `password` · `isLoading` · `error`.
**Flow:** `POST /api/auth/login` → `router.push(redirectUrl || "/kasir")` + `router.refresh()`.

**Yang perlu diperhatikan saat meredesain:**
- `label` **tidak punya `htmlFor`** dan input **tidak punya `id`** → klik label tidak fokus ke input.
- `autoComplete` tidak di-set (username/password sebaiknya `username` / `current-password`).
- Tidak ada `aria-invalid` / `role="alert"` pada banner error.
- Tombol demo `kasir123` / `guru123` / `audit123` berbeda dengan kredensial seed di docs.
- Ikon `Printer`, `Shield`, `GraduationCap`, `UserCheck` di-import tapi **hanya dipakai panel demo**;
  `ArrowRight`, `Lock`, `User`, `AlertCircle` dipakai form.

---

### 2.2 `AppNavbar` — `src/components/layout/AppNavbar.tsx` (117 baris)

Dipanggil dari **3 layout** (satu file, 117 baris, dipakai semua role).

| Prop | Nilai |
|---|---|
| `user` | `{ username, fullName, role }` (server component → client) |
| `showTerminalSwitcher` | `true` hanya di `kasir/layout.tsx` |

| # | Elemen (kiri) | Perilaku |
|---|---|---|
| 1 | Ikon logo + teks **"TEFA KASIR"** | display |
| 2 | Pill versi **"v1.0"** | `hidden sm:inline` — pakai `py-0.2` (**class mati**, padding 0) |
| 3 | Sub "SMK Unit Produksi & Bisnis" | `hidden sm:block` |
| 4 | `<TerminalSwitcher />` | conditional (`showTerminalSwitcher`) |

| # | Elemen (kanan) | Perilaku |
|---|---|---|
| 5 | Nama lengkap + `@username` | `hidden md:block` |
| 6 | Badge role (`ADMIN KASIR` / `GURU PEMBIMBING` / `ROLE AUDIT`) | teks beda di mobile |
| 7 | **[tombol]** Logout (ikon `LogOut` + teks) | `POST /api/auth/logout` → `/login` |

**Detail:** `h-14`, `sticky top-0 z-30`, `px-2.5 sm:px-4`, shadow inline `0_1px_2px_rgba(0,0,0,0.03)` (sudah pakai `shadow-xs`).
Badge role pakai `py-0.5` — **bukan** `py-0.2`.
Logout punya `title=` tapi **tidak punya `aria-label`** (icon-only di mobile).

---

### 2.3 `PosSubNav` — `src/components/pos/PosSubNav.tsx` (60 baris)

Hanya di area `/kasir/*`. **0 `<button>`** (semua `<Link>`).

| Label | href | Ikon | Kondisi |
|---|---|---|---|
| Layar Kasir POS | `/kasir` | `ShoppingCart` | `pathname === "/kasir"` |
| Katalog & Stok | `/kasir/katalog` | `Package` | prefix match |
| Lapor Salah Print (Spoilage) | `/kasir/barang-rusak` | `AlertTriangle` | ikon `text-amber-600` |
| Riwayat Transaksi | `/kasir/riwayat` | `History` | prefix match |

Gaya: container `rounded-lg border p-1 shadow-xs`, item aktif `bg-slate-900 text-white` `rounded-md`.
**Tidak ada `aria-current="page"`.** (Kontras dengan tab `/guru` & `/audit` — lihat §7.2)

---

### 2.4 Shell layout

```tsx
// ketiganya identik, hanya guard & showTerminalSwitcher yang beda
<div className="min-h-screen bg-background flex flex-col">
  <AppNavbar user={user} showTerminalSwitcher={...} />
  <main className="flex-1 flex flex-col">{children}</main>
</div>
```

**Container halaman** (6 varian berbeda — lihat §7.1):

| Halaman | Class |
|---|---|
| `audit/laporan-print` | `p-4 sm:p-6 max-w-7xl ... space-y-5` |
| `guru` | `p-3 sm:p-4 max-w-7xl ... space-y-4` |
| `audit` | `p-3 sm:p-4 max-w-7xl ... space-y-4` |
| `kasir/riwayat` | `p-3 sm:p-4 max-w-7xl ... space-y-4` |
| `kasir/barang-rusak` | `p-3 sm:p-5 max-w-7xl ... space-y-4` |
| `PosMainScreen` (POS) | `p-2.5 sm:p-4 max-w-7xl ... space-y-3` |

---

## 3. ROLE ADMIN — `kasir_tefa`

### 3.1 `/kasir` — Layar POS
`src/app/(pos)/kasir/page.tsx` (23, wrapper) → `PosMainScreen.tsx` (149) → `CartPanel.tsx` (506) + `ProductCatalog.tsx` (156)

**Struktur:** `ShiftStatusBar` → `PosSubNav` → toggle mobile → split [katalog | keranjang] → floating bar → `ReceiptModal`

| # | Elemen | Tipe | Perilaku / API |
|---|---|---|---|
| 1 | Toggle mobile **"Katalog Produk" / "Keranjang Belanja (+N)"** | tombol ×2 | `setMobileView` |
| 2 | `ShiftStatusBar` — banner shift aktif (kode, tim, pengawas) | list | polling `GET /api/shifts/active` tiap **8 dtk** |
| 3 | **[tombol]** "Buka Shift Kasir" / "Tutup Shift" / "Riwayat & Reprint" | tombol ×3 | modal terkait |
| 4 | **[tombol]** Refresh (`RefreshCw`) | ikon | reload data shift |
| 5 | **Search** produk + tombol clear (X) | input | filter lokal |
| 6 | **Pill kategori** (Semua + kategori) | tombol | filter `item_type`/kategori |
| 7 | **Grid kartu produk** — nama, tipe badge, harga, stok | klik | tambah ke keranjang |
| 8 | **Empty state** "Tidak ada produk yang cocok" | display | — |
| 9 | **List keranjang** — item, **[tombol]** hapus, **[tombol]** `−`, input qty, **[tombol]** `+` | list + input | — |
| 10 | **[tombol]** "Reset" keranjang | tombol | — |
| 11 | Subtotal · Total Tagihan | display | — |
| 12 | **Tab CASH / QRIS** | tombol ×2 | ganti metode bayar |
| 13 | Input **"Uang Diterima"** | input `number` | — |
| 14 | Preset **Uang Pas / 10rb / 20rb / 50rb / 100rb** | tombol ×5 | isi input |
| 15 | **Kembalian** (merah bila kurang) | display | — |
| 16 | Panel **QRIS Statik** — gambar QR, "NMID: ID1020261015001" | display | — |
| 17 | Banner **"Shift Belum Dibuka"** + tombol "Buka Shift Kasir" | conditional | — |
| 18 | **[tombol] "BAYAR & CETAK STRUK (F9)"** | submit | `POST /api/transactions` → `ReceiptModal` |
| 19 | Floating bar mobile + **[tombol]** "Bayar Sekarang**" | fixed `z-40` | — |

**Shortcut global:** **F9** = bayar (`CartPanel.tsx:144-153`, `window.addEventListener("keydown")`).
Hanya satu shortcut di seluruh aplikasi; **tanpa indikator UI** selain label "(F9)".

**Modal terkait:** `OpenShiftModal` (221) · `CloseShiftModal` (296) · `TransactionHistoryModal` (243) · `ReceiptModal` (344) · `VoidTransactionModal` (329) · `TerminalSwitcher` dropdown (97)

---

### 3.2 `/kasir/katalog` — `src/app/(pos)/kasir/katalog/page.tsx` (308)

**Struktur:** `PosSubNav` → 4 kartu statistik → panel tabel → 3 modal

| # | Elemen | Tipe | API |
|---|---|---|---|
| 1 | Kartu **"Layanan Jasa"** (∞) | display | lokal |
| 2 | Kartu **"Barang Fisik"** | display | lokal |
| 3 | Kartu **"Nilai Aset Modal"** / "Total HPP Stok Tersedia" | display | lokal |
| 4 | Kartu **"Alert Stok Menipis"** / "Kuantitas di bawah 15 unit" | display | lokal |
| 5 | **Search** "Nama Produk / Layanan" + tombol clear | input | `GET /api/products` |
| 6 | **Select kategori** | select | filter lokal |
| 7 | **[tombol]** Refresh (`RefreshCw`) | ikon | reload |
| 8 | **[tombol] "+ Tambah Produk Baru"** | tombol | `POST /api/products` |
| 9 | Tabel 7 kolom: Nama · Tipe · Kategori · Harga Modal (HPP) · Harga Jual Kasir · Stok · Aksi | table | — |
| 10 | **[tombol] "Edit"** per baris | tombol | `PATCH /api/products/[id]` |
| 11 | **[tombol] "Restock"** per baris (hanya `GOODS`) | tombol | `POST /api/stock/restock` |

> **Tidak ada `h1`** di halaman ini (satu-satunya halaman tanpa judul utama).

**Modal:**
- `CreateProductModal` — toggle JASA/BARANG, nama, kategori (5 opsi: Print & Fotocopy · Kertas & ATK · Jilid & Finishing · Merchandise & Kartu · Lainnya), satuan, HPP, harga jual (**`confirm()`** bila jual < modal), stok awal.
- `EditProductModal` — banner `WARNING` audit + panel **"Lama vs Baru"** (`old_values`/`new_values`).
- `RestockModal` — preview **"Stok Saat Ini" → "+ Masuk" → "Stok Akhir"**, qty, catatan supplier.

---

### 3.3 `/kasir/riwayat` — `src/app/(pos)/kasir/riwayat/page.tsx` (349)

**Struktur:** `PosSubNav` → banner + 3 kartu → filter bar → tabel → 2 modal

| # | Elemen | Tipe | API |
|---|---|---|---|
| 1 | Kartu **"Total Transaksi"** / **"Total Omzet"** / metode (CASH/QRIS/Void) | display | lokal |
| 2 | **Search** "No Struk / Invoice" | input | filter lokal |
| 3 | **Select Metode** ("Semua Pembayaran" / "Tunai (CASH)" / "Non-Tunai (QRIS)") | select | filter lokal |
| 4 | **Select Status** ("Semua Status" / "Berhasil (Selesai)" / "Dibatalkan (Void)") | select | filter lokal |
| 5 | **[tombol]** Refresh (`RefreshCw`) | ikon | `GET /api/transactions` |
| 6 | Tabel **8 kolom**: No Struk · Waktu · Terminal · Ringkasan Item Belanja · Total · Metode · Status · Aksi | table | — |
| 7 | **[tombol] "Cetak Struk"** per baris | tombol | `ReceiptModal` |
| 8 | **[tombol] "Void"** per baris (hanya `PAID`) | tombol | `VoidTransactionModal` |

Baris void → `bg-red-50/30` + coret total.

> **Duplikasi:** logika fetch + filter + render juga ada di `TransactionHistoryModal` (UI list kartu vs tabel).
> Dua implementasi berbeda untuk data yang sama.

---

### 3.4 `/kasir/barang-rusak` — `src/app/(pos)/kasir/barang-rusak/page.tsx` (426)

**Struktur:** `PosSubNav` → banner edukasi → 2 kartu → grid 5/12 [form] | 7/12 [rekap]

| # | Elemen | Tipe | API |
|---|---|---|---|
| 1 | Kartu **"Total Rusak Shift Ini"** | display | lokal |
| 2 | Kartu **"Estimasi Nilai HPP"** (merah) | display | lokal |
| 3 | **Select "Barang Fisik"** — opsi `Nama (Tersedia: N unit)` | select | `GET /api/products` |
| 4 | Input **"Jumlah Rusak"** (max = stok) + teks "Stok tersedia" / "Kerugian HPP" | input `number` | lokal |
| 5 | **4 radio-card alasan**: Kertas Nyangkut (Paper Jam) · Salah Setting / Cetak · Bahan Cacat Produksi · Alasan Lainnya | radio | `PAPER_JAM` · `SALAH_PRINT` · `BARANG_CACAT` · `LAINNYA` |
| 6 | Textarea **Keterangan Detail** (wajib ≥5 char) | textarea | — |
| 7 | **[tombol] "Catat Barang Rusak (Kurangi Stok)"** | submit | `POST /api/stock/spoilage` |
| 8 | Rekap kanan — **[tombol]** Refresh + list kartu (badge reason, catatan, qty, rugi) | list | `GET /api/stock/spoilage/recent` |

**Judul halaman** memakai `h1` `text-xs` — paling kecil dari semua halaman.

**Temuan tampilan:**
- Badge `reason_category` menampilkan **kode mentah** (`PAPER_JAM`) padahal daftar di form memakai label manusia.
- `qty_change` negatif tampil `-3 unit` sedangkan labelnya "unit".

---

## 4. ROLE TEACHER (Guru Pembimbing) — `guru_tefa`

### `/guru` — `src/app/(supervisor)/guru/page.tsx` (383) + 3 komponen

**Struktur:** banner header → 3 kartu KPI → bar tab → konten tab → `ChangePinModal`
**Polling:** `setInterval` 15 dtk.

| # | Elemen | Tipe | Perilaku / API |
|---|---|---|---|
| 1 | `h1` **"Portal Guru Pembimbing TeFa"** | display | — |
| 2 | Panel **"PIN Supervisor Aktif"** | display | — |
| 3 | **[tombol] "Ubah PIN"** | tombol | `ChangePinModal` → `POST /api/supervisor/change-pin` |
| 4 | **[tombol]** Refresh (`RefreshCw`) | ikon | `GET /api/supervisor/alerts`, `/pending-shifts`, `/api/audit-logs?take=25` |
| 5 | Kartu KPI **"Verifikasi Tutup Shift (N)"** | klik | `setActiveTab("SHIFTS")` |
| 6 | Kartu KPI **"Antrean Void Kasir (N)"** | klik | `setActiveTab("VOID")` |
| 7 | Kartu KPI **"Perubahan Harga & Spoilage (N Alert)"** | klik | `setActiveTab("AUDIT")` + filter WARNING |
| 8 | **Tab bar** 3 tab (SHIFTS · VOID · AUDIT) | tombol | gaya pill `rounded-xl` |
| 9 | **`PendingShiftsList`** — per shift: kode, jam, badge selisih, nama piket, pill Tunai/QRIS/Fisik Laci, **[tombol] "Tinjau & Beri Nilai"** | list | `VerifyShiftModal` → `POST /api/shifts/[id]/verify` |
| 10 | **`VoidQueuePanel`** — per item: invoice, badge terminal/pembayaran, total, item, alasan kasir, **[tombol] "Setujui Void & Kembalikan Stok"** / **[tombol] "Tolak"** (form alasan opsional) | list | `POST /api/transactions/[id]/void-approve` |
| 11 | **Tabel audit** — 3 filter (Semua / Warning / Info) + kolom Waktu · Tingkat · Role · Aksi · Deskripsi | table + select | `GET /api/audit-logs` |

**Empty state:** "Semua shift telah diverifikasi." · "Tidak ada antrean pembatalan transaksi."

**Modal:**
- `VerifyShiftModal` (401 baris — komponen ter-2 terbesar): **4 kartu petugas** (Petugas 1-3 + Pengawas) → rekonsiliasi 10 metrik ("Target Kas Sistem" vs "Uang Fisik Dihitung", "Selisih Kas Akhir", "Selisih QRIS") → form skor 0-100 dengan preset **0 (Kurang) / 70 (Standar KKM) / 85 (Baik) / 100 (Sempurna)**, slider, grade, textarea "Catatan Evaluasi / Berita Acara".
- `ChangePinModal` (186): PIN lama / baru / konfirmasi.

**Temuan:** filter tab AUDIT hanya punya Semua/Warning/Info — **tidak ada opsi `CRITICAL`**
padahal enum `Severity { INFO WARNING CRITICAL }` ada dan `ForensicLogExplorer` menawarkannya.

---

## 5. ROLE AUDIT (Kepala Unit / Sekolah) — `audit_sekolah`

### 5.1 `/audit` — `src/app/(owner)/audit/page.tsx` (307) + 4 komponen

**Struktur:** banner + 3 aksi cepat → banner status → bar tab → konten tab
**Polling:** 15 dtk.

| # | Elemen | Tipe | API |
|---|---|---|---|
| 1 | `h1` **"Dashboard Eksekutif & Audit Sekolah"** | display | — |
| 2 | **[tombol] "Refresh"** (ikon + teks) | tombol | `GET /api/audit/analytics` + `/logs` + `/users` |
| 3 | **[tombol] "Export Excel (.xlsx)"** | tombol | `GET /api/reports/export` → `download blob` |
| 4 | **[link] "Cetak PDF Resmi"** | link | `target="_blank"` → `/audit/laporan-print` |
| 5 | **Bar tab** 4 tab: Analisis Finansial & HPP · Finalisasi Tutup Shift · Manajemen Akun & PIN · Audit Forensik (Append-Only) | tombol | gaya **underline `border-b-2`** |

**Tab FINANSIAL** → `ExecutiveAnalyticsCards.tsx` (268 baris, **0 `<button>`** — murni tampilan):

| Blok | Isi |
|---|---|
| 4 KPI | Total Omzet Kotor · Total Modal HPP · Kerugian Salah Print · Laba Bersih Riil (Net Profit) + Net Profit Margin |
| Metode Pembayaran | Tunai vs QRIS |
| Kontribusi Terminal Kasir | Perangkat Kasir 1 (POS_1) · Perangkat Kasir 2 (POS_2) |
| Kesehatan Kas Fisik Laci | Kas Awal · Akumulasi Selisih Laci · Akurasi Rekonsiliasi · Volume Transaksi · Shift Telah Ditutup |
| Rincian beban | Beban Bahan & Kertas · Beban Spoilage Kasir |

**Tab SHIFTS** → `FinalizeShiftsPanel.tsx` (237):
- Panel **"Shift Menunggu Finalisasi Tutup Buku"** → **[tombol] "Finalisasi & Kunci Laporan"** → `POST /api/shifts/[id]/audit-close`
- Panel **"Riwayat Shift Selesai & Terkunci Permanen"** (badge "Disahkan Audit"), **tanpa aksi**
- Empty: "Tidak ada shift yang menunggu finalisasi audit."

**Tab LOGS** → `ForensicLogExplorer.tsx` (242):
- **Search** input · **Select Severity** ("Semua Tingkat" / INFO / WARNING / **CRITICAL**) · **Select Role** (semua / ADMIN / TEACHER / AUDIT)
- Tabel 6 kolom: Waktu (WIB) · Tingkat · Role / Terminal · Aksi · Deskripsi Aktivitas · **[tombol] "Detail"**
- Tombol Detail → modal komparasi **`old_values` vs `new_values`**

**Tab USERS** → `UserManagementPanel.tsx` (451 — komponen terbesar ke-2):
- **[tombol] "Tambah Akun Baru"**
- Tabel 6 kolom: Username · Nama Lengkap · Role / Peran Sistem · Status · Fitur Tambahan · Aksi
- Per baris: **[tombol] "Reset Password"** · **[tombol] "Nonaktifkan/Aktifkan"**
- Kolom Fitur Tambahan: "Multi-Perangkat POS" · "Full Access" · "*Untuk otorisasi void di kasir"

**Modal:** Tambah Akun (Username Login · Nama Lengkap & Gelar · Role RBAC · Password Awal · PIN bila TEACHER) · Reset Kredensial (Password Baru (Opsional) · PIN baru)

---

### 5.2 `/audit/laporan-print` — `src/app/(owner)/audit/laporan-print/page.tsx` (352)

| # | Elemen | Tipe | Perilaku |
|---|---|---|---|
| 1 | **[link] "Kembali ke Dashboard Audit"** | link | `print:hidden` |
| 2 | **[tombol] "Cetak Laporan / PDF"** | tombol | `window.print()` · `print:hidden` |
| 3 | **Kop surat** | print | — |
| 4 | **Section I — Finansial**: Total Pendapatan Kotor · Harga Pokok Penjualan (HPP) · Kerugian Spoilage · Laba Bersih Operasional TeFa · Rincian Metode Pembayaran (Tunai / Non-Tunai QRIS) · Akurasi Kas Laci · Kumulatif Selisih Kas · Tingkat Kepatuhan Balance | table | — |
| 5 | **Section II — Tabel Shift** 6 kolom: No. Shift · Kasir Siswa / Pengawas · Status Audit · Kas Fisik · Selisih | table | — |
| 6 | Catatan auditor | print | — |
| 7 | **Blok 3 tanda tangan** | print | label per blok |

**Tanda tangan HARD-CODED di kode:** "Drs. H. Mulyono, M.T." · "NIP. 19720415 199802 1 004" ·
"Pak Pembimbing TeFa, S.Pd" · "NIP. 19850312 201001 1 012" · "Kepala Unit Produksi TeFa" · "NIS. Praktik Kejuruan".

---

## 6. KATALOG MODAL (14 overlay)

| # | Modal | File | Baris | Backdrop | z | Escape | Klik-out | Portal | `role="dialog"` |
|---|---|---|---|---|---|---|---|---|---|
| 1 | OpenShift | `shift/OpenShiftModal.tsx` | 221 | `/50` | 50 | ✗ | ✗ | ✗ | ✗ |
| 2 | CloseShift | `shift/CloseShiftModal.tsx` | 296 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 3 | Receipt | `pos/ReceiptModal.tsx` | 344 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 4 | TransactionHistory | `pos/TransactionHistoryModal.tsx` | 243 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 5 | VoidTransaction | `pos/VoidTransactionModal.tsx` | 329 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 6 | TerminalSwitcher (dropdown) | `pos/TerminalSwitcher.tsx` | 97 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 7 | CreateProduct | `inventory/CreateProductModal.tsx` | 291 | `/50` | 50 | ✗ | ✗ | ✗ | ✗ |
| 8 | EditProduct | `inventory/EditProductModal.tsx` | 226 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 9 | Restock | `inventory/RestockModal.tsx` | 182 | `/50` | 50 | ✗ | ✗ | ✗ | ✗ |
| 10 | ChangePin | `supervisor/ChangePinModal.tsx` | 186 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 11 | VerifyShift | `supervisor/VerifyShiftModal.tsx` | 401 | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 12 | Tambah Akun (inline) | `audit/UserManagementPanel.tsx:279` | — | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 13 | Reset Kredensial (inline) | `audit/UserManagementPanel.tsx:384` | — | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |
| 14 | Detail Log (inline) | `audit/ForensicLogExplorer.tsx:188` | — | `/60` | 50 | ✗ | ✗ | ✗ | ✗ |

**Semua 14 modal** memakai `fixed inset-0 ... backdrop-blur-sm animate-in fade-in duration-150`.
`animate-in` + `fade-in` = **class mati** (lihat §7.3) → **tidak ada animasi sama sekali hari ini.**
`duration-150` tetap ter-generate tapi tanpa `transition-property` yang berarti → tidak berefek.

**Gap global:** `role="dialog"` 0 · `onKeyDown` 0 · `createPortal` 0 · focus trap 0 · scroll lock 0.

---

## 7. TEMUAN DESAIN

### 7.1 Inconsistency yang harus dipilih standarnya

| Aspek | Varian yang ada sekarang | Jumlah |
|---|---|---|
| Padding container halaman | `p-2.5 sm:p-4` · `p-3 sm:p-4` · `p-3 sm:p-5` · `p-4 sm:p-6` | **4** |
| Spacing antar section | `space-y-3` · `space-y-4` · `space-y-5` | **3** |
| Panel padding | `p-2` · `p-2.5` · `p-3` · `p-3.5` · `p-4` · `p-5` · `p-6` · `p-8` | **8** |
| Tab bar | pill `rounded-lg` (PosSubNav) · pill `rounded-xl` (/guru) · underline `border-b` (/audit) | **3** |
| Radius | `rounded-lg` 196 · `rounded-xl` 73 · `rounded-full` 40 · `rounded-md` 24 · `rounded-2xl` 2 | **5** |
| Shadow terpakai | `shadow-sm` 14 · `shadow-2xl` 14 · `shadow` 5 · `shadow-md` 4 · `shadow-lg` 2 · inline shadow Navbar | **6** |
| Backdrop modal | `bg-black/50` · `bg-black/60` | **2** (13 modal) |
| z-index modal | `z-50` (14) · `z-40` (floating bar POS) | **2** |
| `h1` halaman | `text-xl sm:text-2xl` (login) · `text-base sm:text-lg font-black uppercase` (laporan) · `text-base font-bold` (audit, guru) · `text-xs font-bold` (riwayat, barang-rusak) · **tidak ada** (katalog) | **5** |
| Refresh | ikon saja (4 file) · ikon + teks "Refresh" (audit) | **2** |
| Filter kategori | `<select>` (katalog, riwayat ×2, forensic, users, create-product) · pill button (POS) | **2** |
| Ukuran teks kecil | `text-[10px]` 160 · `text-[11px]` 104 · `text-[9px]` 14 · `text-[8px]` 3 | **4** |

### 7.2 Duplikasi → kandidat jadi 1 komponen

| Pola | Terulang di | Catatan |
|---|---|---|
| Panel putih `bg-white rounded-xl border border-subtle p-N shadow-xs` | ~20 tempat | `shadow-xs` mati |
| Kartu statistik | ~14 tempat | beda-beda padding & warna |
| Header strip panel `border-b bg-neutral-50 p-3.5` | 6 tempat | — |
| Banner feedback (success/error/warning) | 7 nama state berbeda | `success`/`error`/`message`/`notice`/`warning` |
| Badge status / role | 40+ | — |
| Struktur modal (overlay + panel + header + footer) | 14 | — |
| `PageHeader` (h1 + sub + tombol aksi) | 4 halaman | — |
| Search input + clear | 4 tempat | — |
| Refresh button | 7 file | — |
| Logika riwayat transaksi | `riwayat/page.tsx` **dan** `TransactionHistoryModal.tsx` | dobel |

`clsx` + `tailwind-merge` **terpasang** di `package.json` tapi **0× di-import** → `cn()` belum ada.

### 7.3 Class mati — TIDAK menghasilkan CSS sama pun

Diverifikasi dengan mengkompilasi Tailwind (`tailwindcss@3.4.19`, `plugins: []`) terhadap class-class ini:

| Class | Kemunculan | CSS dihasilkan | Efek sekarang |
|---|---|---|---|
| `shadow-xs` | **105** | ❌ kosong | **tidak ada bayangan sama sekali** |
| `shadow-2xs` | **6** | ❌ kosong | tidak ada bayangan |
| `py-0.2` | **13** | ❌ kosong | padding vertikal 0 |
| `animate-in` | **14** | ❌ kosong | **modal tanpa animasi** |
| `fade-in` | **14** | ❌ kosong | modal tanpa animasi |
| `no-scrollbar` | **3** | ❌ kosong | scrollbar tetap muncul |
| `duration-150` | 14 | ✅ ada | percuma (tanpa `transition-property`) |

**Total: 141 kemunculan class mati.** Penyebab: `tailwindcss-animate` tidak terpasang dan
skala `boxShadow` Tailwind 3.4 hanya `sm/DEFAULT/md/lg/xl/2xl/inner/none`.

> Opsi perbaikan tanpa dependency: tambah `boxShadow.xs`/`2xs` + `padding '0.2'` + class `.no-scrollbar`
> ke `tailwind.config.ts`/`globals.css` — **atau** ganti ke `shadow-sm`/`py-0.5`/transisi CSS.
> Kedua opsi **hanya menyentuh token**, tidak menyentuh logika.

### 7.4 Gap aksesibilitas (angka absolut)

| Metric | Jumlah | |
|---|---|---|
| `aria-label` | **0** | semua tombol ikon (Refresh ×7, clear ×4, hapus item) tanpa label |
| `htmlFor` | **0** | 46 label tidak terhubung ke input |
| `id` pada input | **0** | — |
| `autoComplete` | **0** | login & form |
| `role="dialog"` / `"status"` / `"alert"` | **0 / 0 / 0** | — |
| `aria-current` | **0** | tab & nav aktif hanya dibedakan warna |
| `onKeyDown` | **0** | Escape tidak berfungsi di modal mana pun |
| `useEffect` | 25 | — |
| `Suspense` / `dynamic()` | **0** | — |
| `loading.tsx` / `error.tsx` / `not-found.tsx` | **0** | halaman kosong saat error |
| Toast / notification lib | **tidak ada** | — |
| Test / ESLint config | **tidak ada** | `npm run lint` masih menampilkan prompt |
| Dark mode | **tidak ada** | — |

### 7.5 File terbesar (kandidat pecah saat redesain)

| File | Baris | `<button>` | Field |
|---|---|---|---|
| `components/pos/CartPanel.tsx` | 506 | 13 | 2 |
| `components/audit/UserManagementPanel.tsx` | 451 | 10 | 7 |
| `app/(pos)/kasir/barang-rusak/page.tsx` | 426 | 2 | 7 |
| `components/supervisor/VerifyShiftModal.tsx` | 401 | 3 | 3 |
| `app/(supervisor)/guru/page.tsx` | 383 | 9 | 0 |
| `app/(owner)/audit/laporan-print/page.tsx` | 352 | 1 | 0 |
| `app/(pos)/kasir/riwayat/page.tsx` | 349 | 3 | 3 |
| `components/pos/ReceiptModal.tsx` | 344 | 3 | 0 |

---

## 8. BACKEND

### 8.1 RBAC Matrix (`src/middleware.ts:33-57`)

Dicocokkan **atas-ke-bawah**, aturan pertama menang, **default deny**.

| `#` | Pattern | ADMIN | TEACHER | AUDIT |
|---|---|:-:|:-:|:-:|
| 1 | `/api/auth/me` | ✅ | ✅ | ✅ |
| 2 | `/api/audit/*` | ❌ | ❌ | ✅ |
| 3 | `/api/reports/*` | ❌ | ❌ | ✅ |
| 4 | `/api/supervisor/*` | ❌ | ✅ | ❌ |
| 5 | `/api/audit-logs` | ❌ | ✅ | ✅ |
| 6 | `/api/shifts/*/audit-close` | ❌ | ❌ | ✅ |
| 7 | `/api/shifts/*/verify` | ❌ | ✅ | ❌ |
| 8 | `/api/shifts/*` | ✅ | ✅ | ❌ |
| 9 | `/api/transactions/*/void-approve` | ❌ | ✅ | ❌ |
| 10 | `/api/(products\|stock\|transactions)` | ✅ | ✅ | ❌ |
| 11 | `/api/*` **DEFAULT DENY** | ❌ | ❌ | ❌ |

`/api/auth/login` & `/api/auth/logout` lolos sebelum aturan (baris 70-76) — publik.
Semua `/api/*` butuh cookie valid, kalau tidak `401` (baris 95-100).

### 8.2 Endpoint Lengkap (29 handler / 26 file)

| Method | Endpoint | Role | Dipakai oleh |
|---|---|---|---|
| POST | `/api/auth/login` | publik | Login |
| POST | `/api/auth/logout` | publik | Navbar |
| GET | `/api/auth/me` | semua | — |
| GET | `/api/products` | ADMIN, TEACHER | Katalog, Barang Rusak |
| POST | `/api/products` | ADMIN, TEACHER | CreateProductModal |
| PATCH | `/api/products/[id]` | ADMIN, TEACHER | EditProductModal |
| GET | `/api/transactions` | ADMIN, TEACHER | Riwayat, TransactionHistoryModal |
| POST | `/api/transactions` | ADMIN, TEACHER | **CartPanel (bayar)** |
| POST | `/api/transactions/[id]/void-with-pin` | ADMIN, TEACHER | VoidTransactionModal mode 1 |
| POST | `/api/transactions/[id]/void-request` | ADMIN, TEACHER | VoidTransactionModal mode 2 |
| POST | `/api/transactions/[id]/void-approve` | **TEACHER** | VoidQueuePanel |
| POST | `/api/shifts/open` | ADMIN, TEACHER | OpenShiftModal |
| GET | `/api/shifts/active` | ADMIN, TEACHER | ShiftStatusBar (8 dtk) |
| POST | `/api/shifts/[id]/close` | ADMIN, TEACHER | CloseShiftModal |
| POST | `/api/shifts/[id]/verify` | **TEACHER** | VerifyShiftModal |
| POST | `/api/shifts/[id]/audit-close` | **AUDIT** | FinalizeShiftsPanel |
| POST | `/api/stock/restock` | ADMIN, TEACHER | RestockModal |
| POST | `/api/stock/spoilage` | ADMIN, TEACHER | Form barang-rusak |
| GET | `/api/stock/spoilage/recent` | ADMIN, TEACHER | Rekap barang-rusak |
| GET | `/api/supervisor/alerts` | **TEACHER** | Guru header (15 dtk) |
| GET | `/api/supervisor/pending-shifts` | **TEACHER** | PendingShiftsList |
| POST | `/api/supervisor/change-pin` | **TEACHER** | ChangePinModal |
| GET | `/api/audit/users` | **AUDIT** | UserManagementPanel |
| POST | `/api/audit/users` | **AUDIT** | Tambah Akun |
| PATCH | `/api/audit/users/[id]` | **AUDIT** | Reset PW / toggle aktif |
| GET | `/api/audit/analytics` | **AUDIT** | ExecutiveAnalyticsCards |
| GET | `/api/audit/logs` | **AUDIT** | ForensicLogExplorer |
| GET | `/api/audit-logs` | TEACHER, AUDIT | Guru tab audit (⚠ kirim `?take=25`, route hanya kenal `limit`) |
| GET | `/api/reports/export` | **AUDIT** | Export Excel (4 sheet) |

**Tidak ada `PUT` maupun `DELETE` di seluruh API.**

### 8.3 Model & Enum (prisma/schema.prisma)

**8 model:** `User` · `Category` · `Product` · `Shift` · `Transaction` · `TransactionItem` · `StockMovement` · `AuditLog`

**10 enum:**

| Enum | Nilai |
|---|---|
| `Role` | `AUDIT` · `TEACHER` · `ADMIN` |
| `ItemType` | `SERVICE` · `GOODS` |
| `ShiftStatus` | `OPEN` → `PENDING_VERIFICATION` → `VERIFIED_BY_TEACHER` → `CLOSED_AUDITED` |
| `VarianceStatus` | `BALANCE` · `MINUS` · `PLUS` |
| `DeviceTerminal` | `POS_1` · `POS_2` |
| `PaymentMethod` | `CASH` · `QRIS` |
| `TransactionStatus` | `PAID` → `VOID_REQUESTED` → `VOIDED` (reject → kembali `PAID`) |
| `VoidApprovalMethod` | `PIN_ON_SITE` · `DASHBOARD_REMOTE` |
| `MovementType` | `INITIAL` · `RESTOCK` · `SALE` · `VOID_RETURN` · `SPOILAGE_DAMAGE` |
| `Severity` | `INFO` · `WARNING` · `CRITICAL` |

### 8.4 Catatan backend yang mempengaruhi tampilan

| # | Temuan | Implikasi desain |
|---|---|---|
| 1 | `Severity.CRITICAL` **tidak pernah ditulis** ke `audit_logs` | Filter AUDIT tab guru tidak menawarkan CRITICAL; konsisten, tapi heran |
| 2 | `MovementType.INITIAL` tidak pernah ditulis | — |
| 3 | `void_approved_by` kolom ada tapi **tidak pernah diisi** | Riwayat void tidak bisa tampilkan siapa yang menyetujui |
| 4 | `?take=25` di `audit-logs` **tidak dikenal** route (hanya `limit`) | Guru mungkin terima semua log |
| 5 | `getPendingShifts` pakai **store in-memory**, bukan tabel `transactions` | Angka "Verifikasi Tutup Shift (N)" bisa 0 padahal ada data |
| 6 | `audit_logs` bisa **fallback ke memory** (hilang saat restart) | Jumlah log tidak stabil antar-restart |
| 7 | Login punya **fallback akun hardcoded** bila DB mati | Halaman login bisa "sukses" dengan akun lama |
| 8 | Buka/tutup shift & **buat transaksi tidak menulis audit log** | Tab AUDIT kosong untuk aksi paling sering |
| 9 | Spoilage list pakai key `spoilage_reports`, **bukan** `spoilages` | Kalau diganti, rekap barang-rusak jadi kosong |

---

## 9. Checklist Keputusan Sebelum Meredesain

- [ ] **Token:** radius mana saja yang dipakai? (sekarang 5 varian)
- [ ] **Token:** skala shadow mana? (hapus `shadow-xs` → ganti apa — 105 tempat)
- [ ] **Token:** padding container standar (4 varian → 1)
- [ ] **Token:** skala tipografi (4 ukuran arbitrer `text-[8px]`-`[11px]` → pakai `text-2xs/xs/sm`?)
- [ ] **Nav:** tab bar gaya mana — pill / underline? (3 gaya sekarang)
- [ ] **Modal:** backdrop `/50` atau `/60`; z `40` atau `50`
- [ ] **Modal:** Escape + klik backdrop + focus trap + `role="dialog"` — **sekalian di fase primitives?**
- [ ] **Aksesibilitas minimum** untuk Login & Navbar: `htmlFor`/`id`, `aria-label`, `autoComplete`, `aria-current`
- [ ] **Animasi:** pakai transisi CSS bawaan tanpa dependency ✅ (keputusan sudah ada)
- [ ] **Cakupan fase:** Login + Navbar dulu, lalu primitives `src/components/ui/`, lalu adopsi halaman lain

---

*Dokumen ini dihasilkan dari pemeriksaan kode langsung. Angka dapat berubah setiap kali kode diubah —
jalankan ulang pengukuran bila referensinya dibutuhkan lagi.*
