/**
 * PRINGGONDANI FARM — Utilitas Format Indonesia, Escape XSS, Terbilang, dan Label Status
 */
window.PF_FMT = (function () {
  function esc(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function idr(amount) {
    const n = Number(amount);
    if (!isFinite(n)) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(Math.round(n));
  }

  function num(val) {
    const n = Number(val);
    if (!isFinite(n)) return '0';
    return new Intl.NumberFormat('id-ID').format(n);
  }

  function dateID(val) {
    if (!val) return '-';
    // Tangani format YYYY-MM-DD langsung agar tidak bergeser zona waktu
    const s = String(val).trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(d);
  }

  function dateTimeID(val) {
    if (!val) return '-';
    const d = new Date(String(val));
    if (isNaN(d.getTime())) return String(val);
    const tgl = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(d);
    const jam = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(d);
    return `${tgl} ${jam} WIB`;
  }

  function minutesAgoText(val) {
    if (!val) return 'Belum ada lokasi';
    const d = new Date(String(val));
    if (isNaN(d.getTime())) return '-';
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} jam lalu`;
    return `${Math.floor(diffHr / 24)} hari lalu`;
  }

  function terbilangNum(n) {
    const x = Math.floor(Math.abs(Number(n) || 0));
    const sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    if (x < 12) return sat[x];
    if (x < 20) return terbilangNum(x - 10) + ' belas';
    if (x < 100) return terbilangNum(Math.floor(x / 10)) + ' puluh' + (x % 10 ? ' ' + terbilangNum(x % 10) : '');
    if (x < 200) return 'seratus' + (x - 100 ? ' ' + terbilangNum(x - 100) : '');
    if (x < 1000) return terbilangNum(Math.floor(x / 100)) + ' ratus' + (x % 100 ? ' ' + terbilangNum(x % 100) : '');
    if (x < 2000) return 'seribu' + (x - 1000 ? ' ' + terbilangNum(x - 1000) : '');
    if (x < 1000000) return terbilangNum(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + terbilangNum(x % 1000) : '');
    if (x < 1000000000) return terbilangNum(Math.floor(x / 1000000)) + ' juta' + (x % 1000000 ? ' ' + terbilangNum(x % 1000000) : '');
    if (x < 1000000000000) return terbilangNum(Math.floor(x / 1000000000)) + ' miliar' + (x % 1000000000 ? ' ' + terbilangNum(x % 1000000000) : '');
    return terbilangNum(Math.floor(x / 1000000000000)) + ' triliun' + (x % 1000000000000 ? ' ' + terbilangNum(x % 1000000000000) : '');
  }

  function terbilang(amount) {
    const n = Math.floor(Number(amount) || 0);
    if (n === 0) return 'Nol rupiah';
    const w = (n < 0 ? 'Minus ' : '') + terbilangNum(n) + ' rupiah';
    return w.charAt(0).toUpperCase() + w.slice(1).replace(/\s+/g, ' ').trim();
  }

  const STATUS_META = {
    PESANAN_DITERIMA:    { label: 'Pesanan Diterima', cls: 'badge-blue' },
    MENUNGGU_KONFIRMASI: { label: 'Menunggu Konfirmasi', cls: 'badge-amber' },
    NOTA_DIKONFIRMASI:   { label: 'Nota Dikonfirmasi', cls: 'badge-green' },
    MENUNGGU_PENGIRIMAN: { label: 'Menunggu Pengiriman', cls: 'badge-amber' },
    DRIVER_DITUGASKAN:   { label: 'Driver Ditugaskan', cls: 'badge-blue' },
    DALAM_PERJALANAN:    { label: 'Dalam Perjalanan', cls: 'badge-blue' },
    SAMPAI_TUJUAN:       { label: 'Sampai Tujuan', cls: 'badge-green' },
    BONGKAR_MUAT:        { label: 'Bongkar Muat', cls: 'badge-amber' },
    SELESAI:             { label: 'Selesai', cls: 'badge-green' },
    DITOLAK:             { label: 'Ditolak', cls: 'badge-red' },
    DIBATALKAN:          { label: 'Dibatalkan', cls: 'badge-red' },
    DRAFT:               { label: 'Draft', cls: 'badge-gray' },
    DIKONFIRMASI:        { label: 'Dikonfirmasi', cls: 'badge-green' },
    LUNAS:               { label: 'Lunas', cls: 'badge-green' },
    DP:                  { label: 'DP / Sebagian', cls: 'badge-amber' },
    BELUM_LUNAS:         { label: 'Belum Lunas', cls: 'badge-red' },
    ACTIVE:              { label: 'QR Aktif', cls: 'badge-green' },
    USED:                { label: 'QR Terpakai', cls: 'badge-blue' },
    REVOKED:             { label: 'QR Dicabut', cls: 'badge-red' },
    EXPIRED:             { label: 'QR Kedaluwarsa', cls: 'badge-gray' },
    TERSEDIA:            { label: 'Tersedia', cls: 'badge-green' },
    HABIS:               { label: 'Habis / Pre-Order', cls: 'badge-amber' }
  };

  function statusBadge(status) {
    const key = String(status || '').toUpperCase();
    const meta = STATUS_META[key] || { label: key || '-', cls: 'badge-gray' };
    return `<span class="badge ${meta.cls}">${esc(meta.label)}</span>`;
  }

  function statusLabel(status) {
    const key = String(status || '').toUpperCase();
    return (STATUS_META[key] && STATUS_META[key].label) || key || '-';
  }

  function csvCell(val) {
    const s = String(val === null || val === undefined ? '' : val);
    return `"${s.replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [headers.map(csvCell).join(',')];
    rows.forEach((r) => lines.push(r.map(csvCell).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function mapsDirUrl(lat, lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`;
  }

  return { esc, idr, num, dateID, dateTimeID, minutesAgoText, terbilang, statusBadge, statusLabel, downloadCsv, mapsDirUrl };
})();
