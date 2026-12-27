# PRINGGONDANI FARM — Web App Manajemen Penjualan, Inventaris, Nota & Pengiriman

Aplikasi web produksi berbasis **HTML5 / CSS3 / ES6+ PWA** (GitHub Pages) dan **Google Apps Script + Google Sheets + Google Drive** (tanpa layanan hosting/database/Maps API berbayar).

## Fitur Utama

- **Marketplace Customer (`index.html`, `product.html`, `checkout.html`)**: katalog produk real-time dari Google Sheets, status `TERSEDIA` / `HABIS • PRE-ORDER`, keranjang multi-produk, pemilihan titik lokasi Leaflet/OpenStreetMap + tombol GPS perangkat, guest checkout maupun akun WA+password, serta redirect WhatsApp (`wa.me/6288802704987`) dengan pesan terisi otomatis.
- **Pelacakan & Nota Customer (`track.html`, `account.html`)**: pencarian aman dengan nomor resi/nota + token pelacakan (atau akun pemilik), timeline 9 tahap, peta posisi GPS aktual (polyline jujur), galeri bukti foto, catatan selisih, serta unduh PDF / cetak nota ber-barcode **Code 128**.
- **Dashboard Admin (`admin.html`)**: bootstrap akun admin pertama satu kali, statistik & grafik Chart.js (harian, mingguan, bulanan, per produk, pergerakan stok, pengiriman), manajemen produk dinamis, inventaris batch stok dengan **tanggal pencatatan awal permanen** + ledger `STOCK_MOVEMENTS`, manajemen pesanan, nota digital (rumus subtotal/ongkir/biaya tambahan/diskon/DP/sisa/terbilang, kunci nota, pengurangan stok otomatis via `LockService`, koreksi/pembatalan ber-audit log), kendaraan & peta armada live dengan peringatan sinyal GPS stale, override manual, laporan CSV/PDF, pengaturan, dan audit log.
- **Portal Driver tanpa Akun Login (`driver.html`)**: akses melalui **QR Code tugas sekali pakai** (kamera scanner / unggah gambar QR / input token), navigasi ke Google Maps, pengiriman GPS otomatis tiap 10 menit (dengan indikator jelas, Wake Lock, antrean offline, dan fallback tombol manual), foto armada tiba, foto bongkar muat + selisih/kerusakan, serta pencabutan token otomatis saat pengiriman selesai.
- **PWA Installable (`manifest.json`, `sw.js`, `offline.html`)**: dapat dipasang di Android/desktop tanpa meng-cache transaksi sensitif.

## Resource Terhubung

- **Spreadsheet ID**: `1bgZ4dEnnr71pOvG7wj5HkDtyvPMoFy9RIzY-Vkw3t6Q`
- **Google Drive Folder ID**: `19rEjjGeuNRIFQJsBICWJPZEjhD0H63fJ`
- **WhatsApp Bisnis**: `6288802704987`
- **Zona Waktu / Mata Uang**: `Asia/Jakarta` / `IDR` (`DD/MM/YYYY`)

## Struktur Proyek

```text
pringgondani-farm/
├── index.html, product.html, checkout.html, track.html, account.html
├── admin.html, driver.html, offline.html
├── manifest.json, sw.js
├── assets/
│   ├── icons/          # Ikon PWA PNG (64, 180, 192, 512) & logo
│   └── img/            # Hero banner & foto awal produk (dioptimasi)
├── css/                # tokens, base, marketplace, admin, driver, invoice-print
├── js/
│   ├── config.js       # Konfigurasi publik (API URL)
│   ├── core/           # api, auth, format, ui, image-compress, barcode, qrcode, invoice-view
│   └── pages/          # marketplace, product, checkout, track, account, driver, admin/*
├── apps-script/        # Backend GAS lengkap (Config, Utils, Security, Setup, Services, Main)
└── docs/               # API.md, INSTALL.md, USER_GUIDE.md, TEST_PLAN.md, LIMITATIONS.md
```

## Dokumentasi Lengkap

1. [Panduan Instalasi & Deployment (GAS + Admin Pertama + GitHub Pages)](./docs/INSTALL.md)
2. [Dokumentasi API Backend](./docs/API.md)
3. [Panduan Penggunaan Admin, Customer & Driver](./docs/USER_GUIDE.md)
4. [Daftar 27 Skenario Pengujian](./docs/TEST_PLAN.md)
5. [Keterbatasan Teknis & Mitigasi](./docs/LIMITATIONS.md)
