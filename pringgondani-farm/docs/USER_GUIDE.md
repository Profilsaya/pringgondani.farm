# Panduan Penggunaan — PRINGGONDANI FARM

## 1. Panduan Admin (Pemilik Bisnis)

1. **Login**: buka `admin.html` dan masukkan username & password.
2. **Menambah Produk Baru**: buka menu **Produk → + Tambah Produk**. Isi nama, kategori, satuan, harga, deskripsi, dan foto (otomatis terkompresi dan disimpan di Google Drive).
3. **Mencatat Barang Masuk (Stok)**:
   - Buka **Inventaris & Stok → + Input Barang Masuk**.
   - Pilih jenis pupuk, jumlah, tanggal masuk, supplier, harga beli (opsional), catatan, dan foto barang.
   - **Penting**: tanggal pencatatan awal bersifat permanen dan tidak bisa diubah setelah disimpan.
4. **Mengelola Pesanan & Nota Digital**:
   - Pesanan customer masuk ke **Pesanan Masuk**.
   - Klik **Buat Nota** untuk menyesuaikan harga satuan, jumlah aktual, ongkos kirim, biaya tambahan, diskon, dan DP.
   - Klik **Simpan & Konfirmasi Nota** untuk mengunci nomor nota (Code 128) dan mengurangi stok secara otomatis.
   - Jika ada perubahan setelah konfirmasi, gunakan tombol **Koreksi** pada menu **Nota Digital** (wajib isi alasan agar tercatat di Audit Log dan ledger stok).
5. **Menugaskan Driver & QR Tugas**:
   - Dari menu **Nota Digital**, klik **QR Driver** pada nota yang sudah dikonfirmasi.
   - Pilih kendaraan/plat nomor dan nama driver, lalu klik **Terbitkan QR Tugas**.
   - Unduh gambar QR dan serahkan kepada driver. QR hanya bisa mengaktifkan tugas 1 kali.
6. **Memantau Armada & Edit Manual**:
   - Buka **Armada & Peta GPS** untuk melihat seluruh posisi pengiriman dan tanda peringatan bila sinyal GPS driver tidak diperbarui.
   - Bila HP driver mati/tanpa sinyal, klik **Edit Manual** untuk memperbarui status, koordinat, atau unggah foto bukti secara manual (tercatat di Audit Log).
7. **Laporan & Ekspor**: buka **Laporan**, pilih rentang tanggal, lalu klik **Ekspor CSV Penjualan**, **Ekspor CSV Stok**, atau **Cetak / PDF**.

## 2. Panduan Customer (Pembeli)

1. **Melihat & Memilih Produk**: buka halaman utama (`index.html`). Produk yang habis tetap tampil dengan label **HABIS • PRE-ORDER** sehingga tetap bisa dipesan.
2. **Memesan**: masukkan produk ke keranjang → buka **Checkout** → isi nama, nomor WhatsApp, alamat lengkap, lalu tandai lokasi tepat pada peta OpenStreetMap (atau klik **Gunakan Lokasi Perangkat**).
3. **Konfirmasi WhatsApp**: setelah menekan **Buat Pesanan**, pesanan tersimpan dulu ke sistem lalu muncul **Nomor Pesanan**, **Token Pelacakan**, dan tombol **Kirim Konfirmasi via WhatsApp** (tekan tombol Kirim di aplikasi WhatsApp).
4. **Melacak & Mengunduh Nota**: buka **Lacak Pesanan** (`track.html`), masukkan nomor nota/pesanan dan token pelacakan (atau login ke **Akun Saya** jika sudah mendaftar). Anda dapat melihat timeline pengiriman, peta posisi armada, foto bukti, dan mengunduh PDF nota resmi.

## 3. Panduan Driver (Petugas Pengiriman)

1. **Tidak perlu akun login**. Buka halaman `driver.html` di HP.
2. Klik **Buka Kamera Scanner** lalu arahkan ke QR Code tugas dari admin (atau gunakan **Unggah Gambar QR**).
3. Setelah valid, periksa detail penerima, jumlah barang, alamat, dan catatan.
4. Klik **MULAI PENGIRIMAN** (izinkan akses GPS agar posisi terkirim otomatis tiap 10 menit selama layar/tab tetap terbuka).
5. Klik **NAVIGASI GOOGLE MAPS** untuk membuka petunjuk arah menuju titik koordinat tujuan.
6. Saat tiba, tekan **SUDAH SAMPAI** dan ambil foto armada.
7. Setelah bongkar, tekan **SELESAI BONGKAR MUAT**, unggah foto barang, serta catat jumlah aktual / selisih / kerusakan jika ada.
8. Terakhir, tekan **SELESAI PENGIRIMAN**. Bukti akan tersimpan dan akses QR otomatis dinonaktifkan.
