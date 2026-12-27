/**
 * PRINGGONDANI FARM — Modul Dashboard Statistik & Grafik Admin
 */
PF_ADMIN.modules.dashboard = {
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <label style="font-size:0.84rem;font-weight:600;color:var(--pf-text-2)">Dari</label>
        <input type="date" id="dashFrom" class="input">
        <label style="font-size:0.84rem;font-weight:600;color:var(--pf-text-2)">Sampai</label>
        <input type="date" id="dashTo" class="input">
        <button type="button" id="dashFilterBtn" class="btn btn-primary btn-sm">Terapkan</button>
        <button type="button" id="dashResetBtn" class="btn btn-outline btn-sm">Reset</button>
      </div>
      <div id="dashContent"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat ringkasan bisnis...</div></div>
    `;

    const load = async () => {
      const target = container.querySelector('#dashContent');
      target.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat data...</div>';
      try {
        const res = await PF_API.adminCall('admin.reports.dashboard', {
          dateFrom: container.querySelector('#dashFrom').value,
          dateTo: container.querySelector('#dashTo').value
        });
        PF_ADMIN.runCleanup();
        this.draw(target, res);
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        target.innerHTML = `<div class="alert alert-error">${PF_FMT.esc(err.message)}</div>`;
      }
    };

    container.querySelector('#dashFilterBtn').addEventListener('click', load);
    container.querySelector('#dashResetBtn').addEventListener('click', () => {
      container.querySelector('#dashFrom').value = '';
      container.querySelector('#dashTo').value = '';
      load();
    });
    load();
  },

  draw(target, res) {
    const s = res.stats;
    const c = res.charts;
    target.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Total Penjualan (Nota Terkonfirmasi)</div>
          <div class="kpi-value">${PF_FMT.idr(s.total_sales)}</div>
          <div class="kpi-sub">${PF_FMT.num(s.total_transactions)} transaksi aktif</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Stok Tersedia</div>
          <div class="kpi-value">${PF_FMT.num(s.total_stock)}</div>
          <div class="kpi-sub">+${PF_FMT.num(s.stock_in)} masuk • -${PF_FMT.num(s.stock_out)} keluar</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Transaksi Belum Lunas</div>
          <div class="kpi-value">${PF_FMT.num(s.unpaid_count)}</div>
          <div class="kpi-sub" style="color:var(--pf-amber-700)">Sisa: ${PF_FMT.idr(s.unpaid_amount)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Pre-Order & Pengiriman</div>
          <div class="kpi-value">${PF_FMT.num(s.total_shipments)}</div>
          <div class="kpi-sub">${PF_FMT.num(s.total_preorders)} pre-order tercatat</div>
        </div>
      </div>

      <div class="chart-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Tren Penjualan</h3>
            <select id="salesModeSel" class="select" style="width:auto;min-height:32px;padding:4px 10px">
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
            </select>
          </div>
          <div class="card-body"><div class="chart-wrap"><canvas id="chartSales"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Penjualan per Produk</h3></div>
          <div class="card-body"><div class="chart-wrap"><canvas id="chartProduct"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Pergerakan Stok (Masuk vs Keluar)</h3></div>
          <div class="card-body"><div class="chart-wrap"><canvas id="chartStock"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Distribusi Status Pengiriman</h3></div>
          <div class="card-body"><div class="chart-wrap"><canvas id="chartShip"></canvas></div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Pesanan Terbaru</h3>
          <button type="button" class="btn btn-soft btn-sm" id="dashGoOrders">Lihat Semua Pesanan</button>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>No. Pesanan</th><th>Tanggal</th><th>Customer</th><th>Jenis</th><th>Status</th><th class="table-num">Estimasi</th></tr></thead>
            <tbody>
              ${res.recent_orders.length === 0 ? `<tr><td colspan="6"><div class="empty-state">Belum ada pesanan masuk pada rentang tanggal ini.</div></td></tr>` :
                res.recent_orders.map((o) => `
                  <tr>
                    <td class="mono"><strong>${PF_FMT.esc(o.order_no)}</strong></td>
                    <td>${PF_FMT.dateID(o.created_at)}</td>
                    <td>${PF_FMT.esc(o.customer_name)}</td>
                    <td>${o.is_preorder ? '<span class="badge badge-amber">Pre-Order</span>' : '<span class="badge badge-green">Reguler</span>'}</td>
                    <td>${PF_FMT.statusBadge(o.status)}</td>
                    <td class="table-num"><strong>${PF_FMT.idr(o.subtotal_est)}</strong></td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    target.querySelector('#dashGoOrders').addEventListener('click', () => PF_ADMIN.navigate('orders'));
    if (typeof Chart === 'undefined') return;

    const renderSales = (mode) => {
      const src = mode === 'weekly' ? c.weekly_sales : mode === 'monthly' ? c.monthly_sales : c.daily_sales;
      if (this._salesChart) this._salesChart.destroy();
      this._salesChart = new Chart(target.querySelector('#chartSales'), {
        type: 'line',
        data: {
          labels: src.map((x) => x.label),
          datasets: [{
            label: 'Penjualan (IDR)',
            data: src.map((x) => x.value),
            borderColor: '#15803d',
            backgroundColor: 'rgba(22, 163, 74, 0.14)',
            tension: 0.3,
            fill: true
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      });
      PF_ADMIN.charts.push(this._salesChart);
    };
    renderSales('daily');
    target.querySelector('#salesModeSel').addEventListener('change', (e) => renderSales(e.target.value));

    PF_ADMIN.charts.push(new Chart(target.querySelector('#chartProduct'), {
      type: 'bar',
      data: {
        labels: c.sales_by_product.map((x) => x.label),
        datasets: [{ label: 'Omzet (IDR)', data: c.sales_by_product.map((x) => x.value), backgroundColor: ['#14532d', '#16a34a', '#22c55e', '#b45309', '#1d4ed8'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    }));

    PF_ADMIN.charts.push(new Chart(target.querySelector('#chartStock'), {
      type: 'bar',
      data: {
        labels: c.stock_movements.map((x) => x.label),
        datasets: [
          { label: 'Barang Masuk', data: c.stock_movements.map((x) => x.inQty), backgroundColor: '#16a34a' },
          { label: 'Barang Keluar', data: c.stock_movements.map((x) => x.outQty), backgroundColor: '#dc2626' }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    }));

    PF_ADMIN.charts.push(new Chart(target.querySelector('#chartShip'), {
      type: 'doughnut',
      data: {
        labels: c.shipments_by_status.map((x) => PF_FMT.statusLabel(x.label)),
        datasets: [{ data: c.shipments_by_status.map((x) => x.value), backgroundColor: ['#1d4ed8', '#f59e0b', '#16a34a', '#14532d', '#dc2626'] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    }));
  }
};
