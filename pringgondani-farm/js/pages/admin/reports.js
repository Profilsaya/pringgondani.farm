/**
 * PRINGGONDANI FARM — Modul Laporan Bisnis & Ekspor CSV/PDF
 */
PF_ADMIN.modules.reports = {
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <label style="font-size:0.84rem;font-weight:600">Dari</label>
        <input type="date" id="repFrom" class="input">
        <label style="font-size:0.84rem;font-weight:600">Sampai</label>
        <input type="date" id="repTo" class="input">
        <button type="button" id="repLoadBtn" class="btn btn-primary btn-sm">Tampilkan Laporan</button>
        <div class="toolbar-spacer"></div>
        <button type="button" id="repCsvSales" class="btn btn-soft btn-sm">Ekspor CSV Penjualan</button>
        <button type="button" id="repCsvStock" class="btn btn-outline btn-sm">Ekspor CSV Stok</button>
        <button type="button" id="repPdf" class="btn btn-outline btn-sm">Cetak / PDF</button>
      </div>
      <div id="repArea"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat laporan...</div></div>
    `;

    let latestInv = [];
    let latestMov = [];

    const load = async () => {
      const area = container.querySelector('#repArea');
      area.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Menghitung laporan...</div>';
      const dateFrom = container.querySelector('#repFrom').value;
      const dateTo = container.querySelector('#repTo').value;
      try {
        const [dash, invRes, stkRes] = await Promise.all([
          PF_API.adminCall('admin.reports.dashboard', { dateFrom, dateTo }),
          PF_API.adminCall('admin.invoices.list', {}),
          PF_API.adminCall('admin.stock.overview', { dateFrom, dateTo })
        ]);
        latestInv = (invRes.items || []).filter((i) => {
          const d = String(i.invoice_date || '').substring(0, 10);
          return (!dateFrom || d >= dateFrom) && (!dateTo || d <= dateTo);
        });
        latestMov = stkRes.movements || [];

        const s = dash.stats;
        area.innerHTML = `
          <div id="printArea">
            <div class="card" style="margin-bottom:16px">
              <div class="card-header"><h3 class="card-title">Ringkasan Laporan PRINGGONDANI FARM</h3><span style="font-size:0.82rem;color:var(--pf-text-muted)">${dateFrom ? PF_FMT.dateID(dateFrom) : 'Awal'} s.d. ${dateTo ? PF_FMT.dateID(dateTo) : 'Sekarang'}</span></div>
              <div class="card-body">
                <div class="kpi-grid" style="margin-bottom:0">
                  <div class="kpi-card"><div class="kpi-label">Total Penjualan</div><div class="kpi-value">${PF_FMT.idr(s.total_sales)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Jumlah Transaksi</div><div class="kpi-value">${PF_FMT.num(s.total_transactions)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Stok Masuk / Keluar</div><div class="kpi-value">+${PF_FMT.num(s.stock_in)} / -${PF_FMT.num(s.stock_out)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Belum Lunas</div><div class="kpi-value">${PF_FMT.idr(s.unpaid_amount)}</div></div>
                </div>
              </div>
            </div>
            <div class="card" style="margin-bottom:16px">
              <div class="card-header"><h3 class="card-title">Rincian Nota (${latestInv.length})</h3></div>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>No. Nota</th><th>Tanggal</th><th>Penerima</th><th class="table-num">Total</th><th class="table-num">DP</th><th class="table-num">Sisa</th><th>Status</th></tr></thead>
                  <tbody>
                    ${latestInv.length === 0 ? '<tr><td colspan="7"><div class="empty-state">Tidak ada nota pada periode ini.</div></td></tr>' :
                      latestInv.map((i) => `<tr><td class="mono">${PF_FMT.esc(i.invoice_no)}</td><td>${PF_FMT.dateID(i.invoice_date)}</td><td>${PF_FMT.esc(i.recipient_name)}</td><td class="table-num">${PF_FMT.idr(i.total_amount)}</td><td class="table-num">${PF_FMT.idr(i.dp_amount)}</td><td class="table-num">${PF_FMT.idr(i.remaining_balance)}</td><td>${PF_FMT.statusBadge(i.payment_status)}</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        area.innerHTML = `<div class="alert alert-error">${PF_FMT.esc(err.message)}</div>`;
      }
    };

    container.querySelector('#repLoadBtn').onclick = load;
    container.querySelector('#repCsvSales').onclick = () => {
      PF_FMT.downloadCsv(
        'laporan-penjualan-pringgondani.csv',
        ['No Nota', 'Tanggal', 'Penerima', 'WhatsApp', 'Subtotal', 'Ongkir', 'Biaya Lain', 'Diskon', 'Total', 'DP', 'Sisa', 'Status Bayar', 'Status Nota'],
        latestInv.map((i) => [i.invoice_no, PF_FMT.dateID(i.invoice_date), i.recipient_name, i.recipient_wa, i.subtotal, i.shipping_fee, i.extra_fee, i.discount, i.total_amount, i.dp_amount, i.remaining_balance, i.payment_status, i.status])
      );
    };
    container.querySelector('#repCsvStock').onclick = () => {
      PF_FMT.downloadCsv(
        'laporan-stok-pringgondani.csv',
        ['Waktu', 'Produk', 'Jenis', 'Perubahan', 'Saldo Sebelum', 'Saldo Sesudah', 'Referensi', 'Alasan'],
        latestMov.map((m) => [PF_FMT.dateTimeID(m.created_at), m.product_name, m.movement_type, m.qty_delta, m.balance_before, m.balance_after, m.reference_code, m.reason])
      );
    };
    container.querySelector('#repPdf').onclick = () => window.print();
    load();
  }
};
