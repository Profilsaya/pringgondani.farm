# Dokumentasi API — PRINGGONDANI FARM (Google Apps Script)

Semua request mutasi/autentikasi dikirim melalui `POST` ke URL Web App `/exec` dengan header `Content-Type: text/plain;charset=utf-8` berisi JSON string (menghindari CORS preflight browser ke Google Apps Script).

## Format Respons Standar

**Sukses:**
```json
{ "ok": true, "message": "OK", "data": { ... }, "serverTime": "2026-12-27T10:00:00+07:00" }
```
**Gagal:**
```json
{ "ok": false, "error": { "code": "ERROR_CODE", "message": "Pesan jelas Bahasa Indonesia", "status": 400 }, "serverTime": "..." }
```

## Endpoint `GET` (Read-Only)
- `?action=system.health` — Cek koneksi Spreadsheet, kelengkapan 15 sheet, status bootstrap.
- `?action=settings.public` — Profil publik usaha & interval GPS.
- `?action=products.list` — Katalog produk aktif (mendukung `q`, `category`).
- `?action=products.detail&productId=...` — Detail satu produk.
- `?action=track.lookup&code=...&trackingToken=...` — Lacak transaksi aman.

## Endpoint `POST` (Router `action`)

### 1. Sistem & Autentikasi
| Action | Akses | Parameter Utama |
| :--- | :--- | :--- |
| `system.health` | Publik | — |
| `auth.bootstrapAdmin` | Setup Key 1x | `setupKey`, `username`, `fullName`, `phone`, `password` |
| `auth.adminLogin` | Publik | `username`, `password` → `{ token, user }` |
| `auth.adminLogout` | Admin | `authToken` |
| `auth.adminMe` | Admin | `authToken` |
| `auth.customerRegister` | Publik | `fullName`, `whatsapp`, `password`, `defaultAddress` |
| `auth.customerLogin` | Publik | `whatsapp`, `password` → `{ token, customer }` |
| `auth.customerLogout` | Customer | `authToken` |
| `auth.customerMe` | Customer | `authToken` |

### 2. Marketplace & Tracking
| Action | Akses | Parameter Utama |
| :--- | :--- | :--- |
| `products.list` | Publik | `q?`, `category?` |
| `products.detail` | Publik | `productId` atau `slug` |
| `orders.create` | Publik / Customer | `customerName`, `whatsapp`, `deliveryAddress`, `addressNotes?`, `destLat?`, `destLng?`, `paymentMethod`, `items:[{product_id, qty}]` → `{ order_no, tracking_token, wa_url }` |
| `customer.orders` | Customer | `authToken` |
| `track.lookup` | Token / Owner | `code` (`INV-...` / `ORD-...` / Barcode), `trackingToken?` |

### 3. Admin — Produk & Inventaris
| Action | Akses | Catatan |
| :--- | :--- | :--- |
| `admin.products.list` | Admin | Semua produk termasuk nonaktif |
| `admin.products.save` | Admin | Create/update produk + `imageBase64?` (Drive per-file view-only) |
| `admin.stock.overview` | Admin | Filter `productId?`, `dateFrom?`, `dateTo?`, `q?` |
| `admin.stock.addBatch` | Admin | `LockService`; simpan `recorded_date` permanen + `STOCK_MOVEMENTS` |
| `admin.stock.updateBatch` | Admin | Tolak perubahan `recorded_date`; perubahan qty buat jurnal `ADJUST_CORRECTION` |

### 4. Admin — Pesanan, Nota & Pembayaran
| Action | Akses | Catatan |
| :--- | :--- | :--- |
| `admin.orders.list` | Admin | Filter `q?`, `status?`, `dateFrom?`, `dateTo?` |
| `admin.orders.reject` | Admin | Tolak pesanan belum terkunci + Audit Log |
| `admin.invoices.list` | Admin | Filter `q?`, `paymentStatus?` |
| `admin.invoices.detail` | Admin | Rincian nota + profil bisnis + pembayaran + shipment |
| `admin.invoices.saveDraft` | Admin | Edit harga/qty/ongkir/biaya tambahan/diskon/DP sebelum konfirmasi |
| `admin.invoices.confirm` | Admin | `LockService`; kunci nomor nota, kurangi stok otomatis (`OUT_INVOICE`), catat DP |
| `admin.invoices.correct` | Admin | Wajib `reason`; hitung delta qty → `ADJUST_CORRECTION`, naikkan `revision_no`, Audit Log |
| `admin.invoices.cancel` | Admin | Wajib `reason`; pulihkan stok (`ADJUST_CANCEL`), cabut QR aktif |
| `admin.payments.record` | Admin | Tambah DP/pelunasan + bukti foto opsional |

### 5. Admin — Armada, Kendaraan & Pengiriman
| Action | Akses | Catatan |
| :--- | :--- | :--- |
| `admin.vehicles.list` / `save` | Admin | Kelola kendaraan & driver default |
| `admin.shipments.list` / `detail` | Admin | Pantau GPS, flag `is_location_stale`, bukti foto, riwayat titik |
| `admin.shipments.assign` | Admin | Buat shipment & kembalikan `qr_token` (disimpan hashed, 1x pakai) |
| `admin.shipments.revokeQr` | Admin | Cabut QR & sesi driver aktif |
| `admin.shipments.override` | Admin | Edit manual status/koordinat/catatan/foto + wajib `reason` |

### 6. Admin — Laporan, Pengaturan & Audit
| Action | Akses | Catatan |
| :--- | :--- | :--- |
| `admin.reports.dashboard` | Admin | KPI & data grafik (harian, mingguan, bulanan, produk, stok, pengiriman) |
| `admin.settings.list` / `update` | Admin | Pengaturan bisnis, WA, interval GPS, batas stale, masa berlaku QR |
| `admin.audit.list` | Admin | Filter `entityType?`, `q?`, `limit?` |

### 7. Driver (Tanpa Akun Login)
| Action | Akses | Catatan |
| :--- | :--- | :--- |
| `driver.activateQr` | QR 1x | `qrToken` → `ACTIVE` → `USED`, kembalikan `driverSessionToken` |
| `driver.task` | Driver Session | Ambil detail tugas aktif |
| `driver.startDelivery` | Driver Session | Status `DALAM_PERJALANAN` + foto armada opsional + GPS |
| `driver.logLocation` | Driver Session | Catat `TRACKING_LOGS` (`AUTO_10M` / `MANUAL_DRIVER`) |
| `driver.markArrived` | Driver Session | Status `SAMPAI_TUJUAN` + foto armada tiba + GPS |
| `driver.completeUnloading` | Driver Session | Status `BONGKAR_MUAT` + foto barang + qty aktual + selisih + kerusakan |
| `driver.completeDelivery` | Driver Session | Status `SELESAI` + foto akhir + cabut token QR & sesi |
