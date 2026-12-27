# Rencana & Checklist 27 Skenario Pengujian Wajib

Status:
- `[x]` Teruji otomatis secara lokal (logika bisnis murni, rumus nota, terbilang, hash password, QR 1x pakai, kunci tanggal stok, RBAC, sintaks JS/GAS, dan verifikasi UI halaman statis).
- `[ ]` Wajib diuji langsung secara end-to-end setelah Google Apps Script di-deploy & terhubung ke Spreadsheet/Drive produksi.

| # | Skenario Pengujian | Verifikasi Lokal | End-to-End Online |
| :-: | :--- | :-: | :-: |
| 1 | Admin pertama berhasil dibuat via `BOOTSTRAP_SETUP_KEY` & terkunci setelahnya | [x] Unit logic | [ ] Online |
| 2 | Admin dapat login dan menerima token sesi | [x] Unit logic | [ ] Online |
| 3 | Admin dapat menambahkan produk baru tanpa ubah kode | [x] UI/API map | [ ] Online |
| 4 | Admin dapat menambahkan stok masuk & stok bertambah otomatis | [x] Ledger logic | [ ] Online |
| 5 | Foto stok/produk/bukti tersimpan di folder Drive sesuai kategori | [ ] Perlu Drive | [ ] Online |
| 6 | Customer dapat melihat katalog produk | [x] UI render | [ ] Online |
| 7 | Customer dapat membeli multi-produk & mendapat nomor pesanan + link WA | [x] Unit logic | [ ] Online |
| 8 | Customer dapat pre-order saat stok 0 (status HABIS/PRE-ORDER) | [x] Unit logic | [ ] Online |
| 9 | Pesanan masuk ke dashboard admin | [x] API map | [ ] Online |
| 10 | Admin dapat mengubah harga, jumlah, ongkir, biaya lain, diskon, DP | [x] UI/formula | [ ] Online |
| 11 | Admin mengonfirmasi nota → nomor terkunci | [x] Unit logic | [ ] Online |
| 12 | Stok berkurang sesuai jumlah yang dikonfirmasi (tanpa pengurangan ganda) | [x] Idempotency | [ ] Online |
| 13 | Rumus total, DP, sisa tagihan, dan terbilang dihitung benar | [x] Automated | [ ] Online |
| 14 | Barcode Code 128 ter-render untuk nomor nota/resi | [x] SVG/lib hook | [ ] Scan fisik |
| 15 | QR Code dapat mengaktifkan tugas driver | [x] Unit logic | [ ] Online |
| 16 | QR yang sudah diaktifkan (`USED`) ditolak saat dipakai ulang | [x] Automated | [ ] Online |
| 17 | Driver dapat mengirim lokasi GPS (auto 10m + manual + offline queue) | [x] Code review | [ ] HP Android |
| 18 | Admin dapat melihat lokasi armada & peringatan sinyal stale | [x] UI/API map | [ ] Online |
| 19 | Customer dapat melihat lokasi pengiriman (token/owner tervalidasi) | [x] RBAC logic | [ ] Online |
| 20 | Driver dapat mengunggah foto tiba/bongkar/selesai terkompresi | [x] Canvas logic | [ ] HP Android |
| 21 | Driver dapat mencatat jumlah aktual, selisih, dan kerusakan | [x] Form/API | [ ] Online |
| 22 | Driver dapat menyelesaikan tugas pengiriman | [x] Unit logic | [ ] Online |
| 23 | Token tugas (`REVOKED`) tidak bisa digunakan lagi setelah selesai | [x] Automated | [ ] Online |
| 24 | Admin dapat memperbaiki data pengiriman secara manual + Audit Log | [x] Unit logic | [ ] Online |
| 25 | Customer dapat mengunduh PDF / mencetak nota | [x] Layout/print | [ ] Online |
| 26 | Customer terdaftar dapat melihat riwayat transaksi miliknya saja | [x] RBAC logic | [ ] Online |
| 27 | Aplikasi responsif di desktop dan HP | [x] CSS/Browser | [ ] Perangkat nyata |
