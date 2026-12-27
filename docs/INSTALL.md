# Dokumentasi Instalasi & Deployment (Non-Programmer Friendly)

Panduan ini menjelaskan langkah demi langkah dari nol sampai **PRINGGONDANI FARM** aktif secara online secara **gratis**.

---

## Bagian 1 — Memasang Backend Google Apps Script

1. Buka Google Spreadsheet Anda (`1bgZ4dEnnr71pOvG7wj5HkDtyvPMoFy9RIzY-Vkw3t6Q`).
2. Klik menu **Ekstensi → Apps Script**.
3. Di proyek Apps Script, salin semua file dari folder `apps-script/` dengan nama yang sama:
   - `appsscript.json` *(aktifkan Project Settings → "Show appsscript.json manifest file in editor" jika belum terlihat)*
   - `Config.gs`
   - `Utils.gs`
   - `Security.gs`
   - `AuditService.gs`
   - `DriveService.gs`
   - `Setup.gs`
   - `InventoryService.gs`
   - `OrderInvoiceService.gs`
   - `DeliveryService.gs`
   - `ReportService.gs`
   - `Main.gs`
4. **Simpan** seluruh file (`Ctrl+S`).

## Bagian 2 — Audit Read-Only & Instalasi Database + Folder Drive

1. Di toolbar atas Apps Script, pilih fungsi **`inspectExistingResources`** lalu klik **Jalankan**.
   - Saat pertama kali berjalan, Google akan meminta izin akses ke Spreadsheet & Drive Anda. Setujui izin tersebut.
   - Lihat panel **Execution log** untuk memastikan isi Spreadsheet dan folder Drive yang sudah ada aman.
2. Pilih fungsi **`installPringgondaniFarm`** lalu klik **Jalankan**.
   - Skrip ini **bersifat idempotent**: membuat 15 sheet dengan header kanonik, validasi dasar, folder `PRINGGONDANI_FARM/` di Drive, pengaturan default, dan 2 produk awal (*Pupuk Kohe Kambing Glondongan* dan *Pupuk Kohe Kambing Halus*) **tanpa menghapus atau menimpa data yang sudah ada**.

## Bagian 3 — Menyiapkan Setup Key untuk Admin Pertama

1. Di Apps Script, buka **Project Settings (ikon roda gigi)** → gulir ke **Script Properties** → klik **Add script property**.
2. Isi:
   - **Property**: `BOOTSTRAP_SETUP_KEY`
   - **Value**: kode acak rahasia minimal 12 karakter (contoh: `PFarm-2026-KunciUtama!`)
3. Klik **Save script properties**. *(Setup key ini akan otomatis dihapus & dikunci permanen setelah akun admin pertama berhasil dibuat).*

## Bagian 4 — Deploy Web App Google Apps Script

1. Di pojok kanan atas Apps Script, klik **Deploy → New deployment**.
2. Pilih jenis: **Web app**.
3. Isi konfigurasi:
   - **Description**: `PRINGGONDANI FARM API v1`
   - **Execute as**: **Me** (akun pemilik Spreadsheet/Drive)
   - **Who has access**: **Anyone** *(dibutuhkan agar frontend GitHub Pages dapat memanggil endpoint publik & login; seluruh aksi penting tetap terproteksi token & RBAC di server).*
4. Klik **Deploy**, lalu salin **Web App URL** yang berakhiran `/exec`.

## Bagian 5 — Hubungkan Frontend & Deploy ke GitHub Pages

1. Buka file `js/config.js`, tempelkan URL Web App `/exec` pada bagian:
   ```js
   API_URL: 'https://script.google.com/macros/s/XXXX/exec',
   ```
   *(Opsional: pengguna juga bisa memasukkannya langsung melalui tautan "Atur URL API" di halaman Admin tanpa mengedit kode).*
2. Unggah isi folder `pringgondani-farm/` (kecuali folder `apps-script/` bila tidak ingin disimpan di repo publik) ke repositori GitHub Anda.
3. Di repositori GitHub, buka **Settings → Pages**.
   - **Source**: Deploy from a branch
   - **Branch**: `main` / `/ (root)`
4. Klik **Save**. Tunggu 1–2 menit hingga alamat `https://USERNAME.github.io/NAMA-REPO/` aktif.

## Bagian 6 — Membuat Akun Admin Pertama

1. Buka `https://USERNAME.github.io/NAMA-REPO/admin.html`.
2. Pilih tab **Setup Admin Pertama**.
3. Masukkan `BOOTSTRAP_SETUP_KEY` yang Anda buat di Bagian 3, nama lengkap, username, nomor WhatsApp, dan password (min. 8 karakter).
4. Klik **Buat Akun Admin Pertama**.
5. Setelah berhasil, tab bootstrap langsung terkunci & tidak bisa digunakan ulang. Login menggunakan tab **Login Admin**.

## Bagian 7 — Mengatur Pengaturan Bisnis & Pasang PWA di Android

1. Di dashboard admin, buka menu **Pengaturan** lalu isi alamat lengkap usaha dan nomor rekening pembayaran agar tampil rapi di setiap nota.
2. Buka menu **Produk** untuk memeriksa foto/harga, lalu gunakan **Inventaris & Stok → Input Barang Masuk** untuk mencatat stok awal.
3. Di HP Android (Chrome), buka halaman toko/admin/driver → klik tombol **Pasang App** (atau menu Chrome → **Tambahkan ke layar utama**).

## Pembaruan Kode Apps Script di Masa Mendatang

Jika Anda mengubah kode `.gs`, gunakan **Deploy → Manage deployments → Edit (ikon pensil) → New version → Deploy** agar URL `/exec` tetap sama.
