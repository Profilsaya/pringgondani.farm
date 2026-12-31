/**
 * PRINGGONDANI FARM — Modul Manajemen Pesanan Masuk Admin
 */
PF_ADMIN.modules.orders = {
  items: [],
  page: 1,
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <input id="ordSearch" class="input" placeholder="Cari no. pesanan, nama, WA..." style="min-width:230px">
        <select id="ordStatus" class="select">
          <option value="">Semua Status</option>
          <option value="PESANAN_DITERIMA">Pesanan Diterima</option>
          <option value="MENUNGGU_KONFIRMASI">Menunggu Konfirmasi</option>
          <option value="NOTA_DIKONFIRMASI">Nota Dikonfirmasi</option>
          <option value="DRIVER_DITUGASKAN">Driver Ditugaskan</option>
          <option value="DALAM_PERJALANAN">Dalam Perjalanan</option>
          <option value="SAMPAI_TUJUAN">Sampai Tujuan</option>
          <option value="BONGKAR_MUAT">Bongkar Muat</option>
          <option value="SELESAI">Selesai</option>
          <option value="DITOLAK">Ditolak</option>
          <option value="DIBATALKAN">Dibatalkan</option>
        </select>
        <input type="date" id="ordFrom" class="input" title="Dari tanggal">
        <input type="date" id="ordTo" class="input" title="Sampai tanggal">
        <button type="button" id="ordFilterBtn" class="btn btn-primary btn-sm">Filter</button>
        <button type="button" class="btn btn-outline btn-sm js-manual">+ Pesanan Manual</button>
      </div>
      <div class="card">
        <div id="ordTableWrap"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat pesanan...</div></div>
        <div id="ordPager"></div>
      </div>
    `;

    container.querySelector('.js-manual').onclick = () => this.openManualModal(() => load());
    const load = async () => {
      const wrap = container.querySelector('#ordTableWrap');
      wrap.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat...</div>';
      try {
        const res = await PF_API.adminCall('admin.orders.list', {
          q: container.querySelector('#ordSearch').value.trim(),
          status: container.querySelector('#ordStatus').value,
          dateFrom: container.querySelector('#ordFrom').value,
          dateTo: container.querySelector('#ordTo').value
        });
        this.items = res.items || [];
        this.page = 1;
        this.drawTable(container, load);
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        wrap.innerHTML = `<div class="alert alert-error" style="margin:16px">${PF_FMT.esc(err.message)}</div>`;
      }
    };

    container.querySelector('#ordFilterBtn').addEventListener('click', load);
    container.querySelector('#ordSearch').addEventListener('input', PF_UI.debounce(load, 320));
    container.querySelector('#ordStatus').addEventListener('change', load);
    load();
  },

  drawTable(container, reload) {
    const wrap = container.querySelector('#ordTableWrap');
    const pager = container.querySelector('#ordPager');
    if (!this.items.length) {
      wrap.innerHTML = '<div class="empty-state"><h3>Belum ada pesanan sesuai filter</h3></div>';
      pager.innerHTML = '';
      return;
    }
    const meta = PF_UI.paginate(this.items, this.page, 15);
    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>No. Pesanan / Tanggal</th><th>Customer</th><th>Produk</th><th>Pembayaran</th><th>Status</th><th class="table-num">Est. Total</th><th>Aksi</th></tr></thead>
          <tbody>
            ${meta.slice.map((o) => {
              const prodSum = o.items.map((it) => `${PF_FMT.esc(it.product_name_snapshot)} (${it.qty_requested})`).join('<br>');
              return `
                <tr>
                  <td><strong class="mono">${PF_FMT.esc(o.order_no)}</strong><div style="font-size:0.77rem;color:var(--pf-text-muted)">${PF_FMT.dateID(o.created_at)}</div></td>
                  <td><strong>${PF_FMT.esc(o.customer_name)}</strong><div class="mono" style="font-size:0.78rem;color:var(--pf-text-2)">${PF_FMT.esc(o.whatsapp)}</div></td>
                  <td style="font-size:0.83rem">${prodSum || '-'} ${o.is_preorder ? '<div><span class="badge badge-amber">Pre-Order</span></div>' : ''}</td>
                  <td>${PF_FMT.esc(o.payment_method)}</td>
                  <td>${PF_FMT.statusBadge(o.status)} ${o.invoice ? `<div class="mono" style="font-size:0.74rem;margin-top:3px">${PF_FMT.esc(o.invoice.invoice_no)}</div>` : ''}</td>
                  <td class="table-num"><strong>${PF_FMT.idr(o.subtotal_est)}</strong></td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="btn btn-outline btn-sm js-detail" data-id="${PF_FMT.esc(o.order_id)}">Detail</button>
                      <button type="button" class="btn btn-primary btn-sm js-inv" data-id="${PF_FMT.esc(o.order_id)}">${o.invoice ? 'Buka Nota' : 'Buat Nota'}</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
    PF_UI.renderPaginationBar(pager, meta, (p) => { this.page = p; this.drawTable(container, reload); });

    wrap.querySelectorAll('.js-detail').forEach((btn) => btn.addEventListener('click', () => {
      const o = this.items.find((x) => x.order_id === btn.dataset.id);
      this.openDetailModal(o, reload);
    }));
    wrap.querySelectorAll('.js-inv').forEach((btn) => btn.addEventListener('click', async () => {
      const o = this.items.find((x) => x.order_id === btn.dataset.id);
      PF_UI.setBtnLoading(btn, true, 'Membuka...');
      await PF_ADMIN.modules.invoices.openEditorForOrder(o, () => reload());
      PF_UI.setBtnLoading(btn, false);
    }));
  },

  async openManualModal(onSaved) {
    let products = [];
    try { products = ((await PF_API.adminCall('admin.products.list')).items || []).filter((p) => p.is_active); }
    catch (e) { PF_UI.toast(e.message, 'error'); return; }
    const field = (label, html) => `<div class="field"><label>${label}</label>${html}</div>`;
    const m = PF_UI.openModal({
      title: 'Buat Pesanan Manual',
      bodyHtml: field('Nama Pemesan *', '<input id="mName" class="input">') +
        field('No. WhatsApp *', '<input id="mWa" class="input" inputmode="tel">') +
        field('Alamat Kirim *', '<textarea id="mAddr" class="textarea"></textarea>') +
        field('Titik Lokasi (koordinat atau link Google Maps)', '<div style="display:flex;gap:8px;margin-bottom:8px"><input id="mCoord" class="input" placeholder="-7.5666, 110.8166 atau nama tempat"><button type="button" id="mFind" class="btn btn-outline btn-sm">Cari</button></div><div id="mMap" class="map-box"></div>') +
        field('Pembayaran', '<select id="mPay" class="select"><option>TRANSFER</option><option>TUNAI</option></select>') +
        field('Jumlah per produk (kosongkan jika tidak dipesan)', products.map((p) => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><span style="flex:1">${PF_FMT.esc(p.name)} (${PF_FMT.idr(p.price)})</span><input type="number" min="0" class="input m-qty" data-id="${PF_FMT.esc(p.product_id)}" style="width:90px"></div>`).join('')),
      footerHtml: '<button type="button" class="btn btn-primary" data-act="save">Simpan Pesanan</button>'
    });
    const btn = m.footer.querySelector('[data-act="save"]');
    let point = null, marker = null;
    const map = L.map(m.body.querySelector('#mMap')).setView([-7.5666, 110.8166], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    setTimeout(() => map.invalidateSize(), 300);
    const coord = m.body.querySelector('#mCoord');
    const setPoint = (lat, lng) => {
      point = { lat: Number(Number(lat).toFixed(6)), lng: Number(Number(lng).toFixed(6)) };
      coord.value = `${point.lat}, ${point.lng}`;
      if (marker) marker.setLatLng(point);
      else {
        marker = L.marker(point, { draggable: true }).addTo(map);
        marker.on('dragend', () => { const p = marker.getLatLng(); setPoint(p.lat, p.lng); });
      }
      map.setView(point, 16);
    };
    map.on('click', (e) => setPoint(e.latlng.lat, e.latlng.lng));
    m.body.querySelector('#mFind').onclick = async () => {
      const q = coord.value.trim();
      const hit = q.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || q.match(/(-?\d{1,2}\.\d+)\s*(?:,|%2C)\s*(-?\d{1,3}\.\d+)/);
      if (hit) { setPoint(hit[1], hit[2]); return; }
      if (/^https?:/.test(q)) { PF_UI.toast('Link pendek tidak bisa dibaca. Salin koordinatnya dari Google Maps.', 'warn', 6000); return; }
      try {
        const list = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&q=' + encodeURIComponent(q))).json();
        if (list.length) setPoint(list[0].lat, list[0].lon);
        else PF_UI.toast('Tempat tidak ditemukan.', 'warn');
      } catch (e) { PF_UI.toast('Pencarian gagal.', 'error'); }
    };
    btn.onclick = async () => {
      const val = (id) => m.body.querySelector(id).value.trim();
      const items = Array.from(m.body.querySelectorAll('.m-qty')).map((i) => ({ product_id: i.dataset.id, qty: Number(i.value) })).filter((i) => i.qty > 0);
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        const res = await PF_API.adminCall('orders.create', { customerName: val('#mName'), whatsapp: val('#mWa'), deliveryAddress: val('#mAddr'), paymentMethod: val('#mPay'), destLat: point ? point.lat : '', destLng: point ? point.lng : '', items });
        PF_UI.toast(`Pesanan ${res.order_no} dibuat.`, 'success');
        m.close();
        onSaved();
      } catch (err) {
        PF_UI.toast(err.message, 'error');
        PF_UI.setBtnLoading(btn, false);
      }
    };
  },

  openDetailModal(o, reload) {
    const hasCoords = o.dest_lat !== '' && o.dest_lat !== null && o.dest_lng !== '' && o.dest_lng !== null;
    const canReject = !o.invoice || !o.invoice.is_locked;
    const m = PF_UI.openModal({
      title: `Detail Pesanan ${o.order_no}`,
      large: true,
      bodyHtml: `
        <div class="form-row" style="margin-bottom:14px">
          <div>
            <div><strong>Customer:</strong> ${PF_FMT.esc(o.customer_name)}</div>
            <div><strong>WhatsApp:</strong> <a class="mono" href="https://wa.me/${PF_FMT.esc(o.whatsapp)}" target="_blank" rel="noopener">${PF_FMT.esc(o.whatsapp)}</a></div>
            <div><strong>Status:</strong> ${PF_FMT.statusBadge(o.status)} ${o.is_preorder ? '<span class="badge badge-amber">Pre-Order</span>' : ''}</div>
          </div>
          <div>
            <div><strong>Tanggal:</strong> ${PF_FMT.dateTimeID(o.created_at)}</div>
            <div><strong>Metode Bayar:</strong> ${PF_FMT.esc(o.payment_method)}</div>
            <div><strong>Lokasi:</strong> ${PF_FMT.esc(o.delivery_address)}</div>
            ${o.address_notes ? `<div style="font-size:0.84rem;color:var(--pf-text-muted)">Catatan alamat: ${PF_FMT.esc(o.address_notes)}</div>` : ''}
            ${hasCoords ? `<a class="btn btn-soft btn-sm" style="margin-top:6px" href="${PF_FMT.mapsDirUrl(o.dest_lat, o.dest_lng)}" target="_blank" rel="noopener">Buka Titik di Google Maps</a>` : ''}
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Produk</th><th class="table-num">Jumlah</th><th class="table-num">Harga Snapshot</th><th class="table-num">Subtotal</th></tr></thead>
            <tbody>
              ${o.items.map((it) => `<tr><td>${PF_FMT.esc(it.product_name_snapshot)}</td><td class="table-num">${PF_FMT.num(it.qty_requested)} ${PF_FMT.esc(it.unit_snapshot)}</td><td class="table-num">${PF_FMT.idr(it.unit_price_snapshot)}</td><td class="table-num">${PF_FMT.idr(it.subtotal_snapshot)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${o.notes ? `<div class="alert alert-info" style="margin-top:12px"><div><strong>Catatan:</strong> ${PF_FMT.esc(o.notes)}</div></div>` : ''}
      `,
      footerHtml: `
        ${canReject && o.status !== 'DITOLAK' ? '<button type="button" class="btn btn-danger" data-act="reject">Tolak Pesanan</button>' : ''}
        <button type="button" class="btn btn-outline" data-act="close">Tutup</button>
        <button type="button" class="btn btn-primary" data-act="invoice">${o.invoice ? 'Buka / Edit Nota' : 'Buat Nota Digital'}</button>
      `
    });
    m.footer.querySelector('[data-act="close"]').onclick = () => m.close();
    PF_ADMIN.addDeleteButton(m, 'order', o.order_id, reload);
    m.footer.querySelector('[data-act="invoice"]').onclick = async (e) => {
      PF_UI.setBtnLoading(e.currentTarget, true, 'Membuka...');
      await PF_ADMIN.modules.invoices.openEditorForOrder(o, reload);
      m.close();
    };
    const rej = m.footer.querySelector('[data-act="reject"]');
    if (rej) {
      rej.onclick = async () => {
        const reason = prompt('Masukkan alasan penolakan pesanan:');
        if (!reason) return;
        PF_UI.setBtnLoading(rej, true, 'Menolak...');
        try {
          await PF_API.adminCall('admin.orders.reject', { order_id: o.order_id, reason });
          PF_UI.toast('Pesanan ditolak.', 'success');
          m.close();
          reload();
        } catch (err) {
          PF_UI.toast(err.message, 'error');
        } finally {
          PF_UI.setBtnLoading(rej, false);
        }
      };
    }
  }
};
