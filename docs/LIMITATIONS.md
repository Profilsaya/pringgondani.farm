# Daftar Keterbatasan Teknis & Strategi Mitigasi Transparan

1. **Background GPS pada PWA / Browser Android**
   - Browser web tidak dapat menjamin Geolocation API terus berjalan ketika layar dimatikan, tab diminimalkan, atau dihentikan paksa oleh manajemen baterai Android.
   - *Mitigasi*: interval otomatis 10 menit saat halaman aktif, Screen Wake Lock opsional, kirim ulang otomatis saat halaman dibuka kembali (`visibilitychange`), tombol **Update Lokasi Manual**, antrean offline `localStorage` yang dikirim saat sinyal pulih, dan peringatan **Lokasi Tidak Diperbarui** di panel admin & customer bila melebihi batas waktu (`gps_stale_minutes`).

2. **Pesan WhatsApp**
   - Tanpa WhatsApp Business API berbayar, pesan tidak bisa terkirim otomatis dari server tanpa tindakan pengguna.
   - *Mitigasi*: pesanan disimpan terlebih dahulu ke Google Sheets, lalu customer diarahkan ke `https://wa.me/6288802704987?text=...` dengan seluruh detail pesanan sudah terisi otomatis; customer tinggal menekan tombol **Kirim**.

3. **Peta & Rute Pengiriman**
   - Menggunakan OpenStreetMap + Leaflet.js tanpa Google Maps API berbayar. Garis yang ditampilkan di peta tracking adalah **polyline penghubung titik GPS yang benar-benar tercatat**, bukan rute jalan turn-by-turn otomatis.
   - *Mitigasi*: tombol **Navigasi** driver membuka Google Maps langsung menggunakan koordinat tujuan (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`).

4. **Akses Foto Bukti Pengiriman di Google Drive (Opsi B)**
   - Sesuai keputusan pemilik bisnis, folder induk dan subfolder Google Drive tetap **privat** (tidak dibuka untuk umum), sedangkan setiap file gambar diberi izin view-only per file menggunakan ID acak panjang Drive agar dapat tampil cepat di `<img>` tanpa membebani kuota GAS.

5. **CORS & Batas Eksekusi Google Apps Script**
   - GAS tidak mendukung HTTP `OPTIONS` preflight untuk `application/json`, sehingga frontend memakai `POST` dengan `Content-Type: text/plain;charset=utf-8`.
   - Batas payload foto dibatasi **3 MB** setelah kompresi browser (WebP/JPEG max 1440px, kualitas 0.84) agar foto tetap tajam namun stabil diunggah.

6. **Password Hashing di Google Apps Script**
   - GAS tidak menyediakan `bcrypt`/`argon2` native, sehingga sistem menggunakan **iterated salted SHA-256** (1200 iterasi + salt unik per user + pepper di Script Properties).

7. **Penyimpanan Skala Besar**
   - Google Spreadsheet ideal untuk ribuan hingga puluhan ribu baris per sheet. Aplikasi menggunakan pagination, debounce pencarian, caching statis di Service Worker, serta `LockService` pada semua operasi stok dan nomor urut transaksi agar bebas konflik.
