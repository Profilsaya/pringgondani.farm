/**
 * PRINGGONDANI FARM — Modul Inventaris & Manajemen Stok Masuk
 * Tanggal pencatatan awal batch bersifat PERMANEN dan dikunci di UI maupun backend.
 */
PF_ADMIN.modules.inventory = {
  data: null,
  activeTab: 'batches',
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <input id="stkSearch" class="input" placeholder="Cari supplier, batch, catatan..." style="min-width:210px">
        <select id="stkProdFilter" class="select"><option value="">Semua Jenis Pupuk</option></select>
        <input type="date" id="stkFrom" class="input" title="Dari tanggal">
        <input type="date" id="stkTo" class="input" title="Sampai tanggal">
        <button type="button" id="stkFilterBtn" class="btn btn-outline btn-sm">Filter</button>
        <div class="toolbar-spacer"></div>
        <button type="button" id="btnAddStock" class="btn btn-primary">+ Input Barang Masuk</button>
        <button type="button" id="btnAddType" class="btn btn-outline btn-sm">+ Kategori Baru</button>
        <button type="button" id="btnReduce" class="btn btn-outline btn-sm">− Stok Keluar</button>
      </div>
      <div id="stkSummary"></div>
      <div class="card">
        <div class="tab-bar" style="padding:0 16px;margin-bottom:0">
          <button type="button" class="tab-btn active" data-stk-tab="batches">Riwayat Batch Masuk</button>
          <button type="button" class="tab-btn" data-stk-tab="products">Stok per Produk</button>
          <button type="button" class="tab-btn" data-stk-tab="movements">Ledger Pergerakan Stok</button>
        </div>
        <div id="stkBody"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat data stok...</div></div>
      </div>
    `;

    const load = async () => {
      const body = container.querySelector('#stkBody');
      body.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat...</div>';
      try {
        const res = await PF_API.adminCall('admin.stock.overview', {
          productId: container.querySelector('#stkProdFilter').value,
          dateFrom: container.querySelector('#stkFrom').value,
          dateTo: container.querySelector('#stkTo').value,
          q: container.querySelector('#stkSearch').value.trim()
        });
        this.data = res;
        const sel = container.querySelector('#stkProdFilter');
        const cur = sel.value;
        sel.innerHTML = '<option value="">Semua Jenis Pupuk</option>' +
          res.products.map((p) => `<option value="${PF_FMT.esc(p.product_id)}">${PF_FMT.esc(this.productLabel(p, res.products))}</option>`).join('');
        sel.value = cur;
        this.drawSummary(container);
        this.drawTab(container);
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        body.innerHTML = `<div class="alert alert-error" style="margin:16px">${PF_FMT.esc(err.message)}</div>`;
      }
    };

    container.querySelectorAll('[data-stk-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-stk-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeTab = btn.dataset.stkTab;
        if (this.data) this.drawTab(container);
      });
    });
    container.querySelector('#stkFilterBtn').addEventListener('click', load);
    container.querySelector('#stkSearch').addEventListener('input', PF_UI.debounce(load, 320));
    container.querySelector('#btnReduce').addEventListener('click', () => this.openReduceModal(() => this.render(container)));
    container.querySelector('#btnAddType').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const category = (window.prompt('Nama kategori/jenis baru:') || '').trim();
      if (!category) return;
      const unit = (window.prompt('Satuan:', 'Karung') || '').trim() || 'Karung';
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        await PF_API.adminCall('admin.products.save', { name: category, category, unit, price: 0, is_active: false });
        PF_UI.toast('Kategori ditambahkan. Lanjutkan dengan Input Barang Masuk.', 'success');
        this.render(container);
      } catch (err) {
        PF_UI.toast(err.message, 'error');
        PF_UI.setBtnLoading(btn, false);
      }
    });
    container.querySelector('#btnAddStock').addEventListener('click', () => this.openBatchModal(null, load));
    load();
  },

  // Label pilihan = kategori; nama ikut ditulis bila satu kategori berisi beberapa produk
  productLabel(p, all) {
    if (!p.category) return p.name;
    return all.filter((x) => x.category === p.category).length > 1 ? `${p.category} (${p.name})` : p.category;
  },

  drawSummary(container) {
    const s = this.data.summary;
    container.querySelector('#stkSummary').innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Stok Tersedia</div><div class="kpi-value">${PF_FMT.num(s.total_available)}</div><div class="kpi-sub">Total seluruh produk</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Barang Masuk</div><div class="kpi-value">${PF_FMT.num(s.total_in)}</div><div class="kpi-sub">Sesuai filter</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Barang Keluar</div><div class="kpi-value">${PF_FMT.num(s.total_out)}</div><div class="kpi-sub">Sesuai filter</div></div>
        <div class="kpi-card"><div class="kpi-label">Jumlah Batch Tercatat</div><div class="kpi-value">${PF_FMT.num(s.batch_count)}</div><div class="kpi-sub">Tersimpan permanen</div></div>
      </div>
    `;
  },

  drawTab(container) {
    const body = container.querySelector('#stkBody');
    if (this.activeTab === 'batches') {
      const list = this.data.batches;
      if (!list.length) { body.innerHTML = '<div class="empty-state"><h3>Belum ada barang masuk</h3></div>'; return; }
      body.innerHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Foto</th><th>Batch</th><th>Tanggal Masuk (Tetap)</th><th>Produk</th><th class="table-num">Jumlah</th><th>Supplier</th><th class="table-num">Harga Beli</th><th>Aksi</th></tr></thead>
            <tbody>
              ${list.map((b) => `
                <tr>
                  <td>${b.photo_url ? `<img class="tbl-thumb js-zoom" data-url="${PF_FMT.esc(b.photo_url)}" src="${PF_FMT.esc(b.photo_url)}" alt="Foto batch" style="cursor:zoom-in">` : '<span class="badge badge-gray">-</span>'}</td>
                  <td class="mono" style="font-size:0.8rem"><strong>${PF_FMT.esc(b.batch_id)}</strong></td>
                  <td><strong>${PF_FMT.dateID(b.recorded_date_clean)}</strong></td>
                  <td>${PF_FMT.esc(b.product_name)}</td>
                  <td class="table-num"><strong>+${PF_FMT.num(b.qty_in)}</strong> ${PF_FMT.esc(b.unit)}</td>
                  <td>${PF_FMT.esc(b.supplier_name)}</td>
                  <td class="table-num">${b.purchase_price !== '' ? PF_FMT.idr(b.purchase_price) : '-'}</td>
                  <td><button type="button" class="btn btn-outline btn-sm js-edit-b" data-id="${PF_FMT.esc(b.batch_id)}">Edit</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      body.querySelectorAll('.js-zoom').forEach((img) => img.addEventListener('click', () => PF_UI.previewImageModal(img.dataset.url, 'Foto Dokumentasi Stok')));
      body.querySelectorAll('.js-edit-b').forEach((btn) => btn.addEventListener('click', () => {
        const b = list.find((x) => x.batch_id === btn.dataset.id);
        this.openBatchModal(b, () => this.render(container));
      }));
    } else if (this.activeTab === 'products') {
      body.innerHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Produk</th><th>Kategori</th><th class="table-num">Stok Tersedia</th><th>Status Marketplace</th></tr></thead>
            <tbody>
              ${this.data.products.map((p) => `
                <tr>
                  <td><strong>${PF_FMT.esc(p.name)}</strong></td>
                  <td>${PF_FMT.esc(p.category)}</td>
                  <td class="table-num"><strong>${PF_FMT.num(p.stock_available)}</strong> ${PF_FMT.esc(p.unit)}</td>
                  <td>${PF_FMT.statusBadge(p.stock_status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const mov = this.data.movements;
      if (!mov.length) { body.innerHTML = '<div class="empty-state"><h3>Belum ada histori pergerakan stok</h3></div>'; return; }
      body.innerHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th class="table-num">Perubahan</th><th class="table-num">Saldo</th><th>Referensi / Alasan</th></tr></thead>
            <tbody>
              ${mov.map((m) => `
                <tr>
                  <td>${PF_FMT.dateTimeID(m.created_at)}</td>
                  <td>${PF_FMT.esc(m.product_name)}</td>
                  <td><span class="badge ${m.qty_delta >= 0 ? 'badge-green' : 'badge-red'}">${PF_FMT.esc(m.movement_type)}</span></td>
                  <td class="table-num"><strong>${m.qty_delta > 0 ? '+' : ''}${PF_FMT.num(m.qty_delta)}</strong></td>
                  <td class="table-num">${PF_FMT.num(m.balance_before)} → <strong>${PF_FMT.num(m.balance_after)}</strong></td>
                  <td><span class="mono" style="font-size:0.78rem">${PF_FMT.esc(m.reference_code)}</span> — ${PF_FMT.esc(m.reason)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  },

  async openReduceModal(onSaved) {
    let items = [];
    try { items = ((await PF_API.adminCall('admin.products.list')).items || []).filter((p) => Number(p.stock_available) > 0); }
    catch (e) { PF_UI.toast(e.message, 'error'); return; }
    const m = PF_UI.openModal({
      title: 'Stok Keluar (Selain Penjualan)',
      bodyHtml: `<div class="field"><label>Produk</label><select id="rProduct" class="select">${items.map((p) => `<option value="${PF_FMT.esc(p.product_id)}">${PF_FMT.esc(this.productLabel(p, items))} - stok ${p.stock_available}</option>`).join('')}</select></div>
        <div class="field"><label>Jumlah keluar *</label><input id="rQty" type="number" min="1" class="input"></div>
        <div class="field"><label>Alasan *</label><select id="rType" class="select"><option>Rusak/Cacat</option><option>Sample Gratis</option><option>Hilang/Susut</option><option>Pemakaian Sendiri</option><option>Lainnya</option></select></div>
        <div class="field"><label>Keterangan</label><textarea id="rReason" class="textarea" placeholder="Contoh: sample untuk Kelompok Tani"></textarea></div>`,
      footerHtml: '<button type="button" class="btn btn-primary" data-act="save">Kurangi Stok</button>'
    });
    const btn = m.footer.querySelector('[data-act="save"]');
    btn.onclick = async () => {
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        const res = await PF_API.adminCall('admin.stock.reduce', {
          product_id: m.body.querySelector('#rProduct').value,
          qty: m.body.querySelector('#rQty').value,
          reason: [m.body.querySelector('#rType').value, m.body.querySelector('#rReason').value.trim()].filter(Boolean).join(': ')
        });
        PF_UI.toast(`Stok dikurangi. Sisa ${res.balance}.`, 'success');
        m.close();
        onSaved();
      } catch (err) {
        PF_UI.toast(err.message, 'error');
        PF_UI.setBtnLoading(btn, false);
      }
    };
  },

  openBatchModal(batch, onSaved) {
    const isEdit = Boolean(batch);
    const todayIso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
    const products = (this.data && this.data.products) || [];
    const m = PF_UI.openModal({
      title: isEdit ? `Edit Batch ${batch.batch_id}` : 'Input Barang Masuk',
      bodyHtml: `
        ${isEdit ? `<div class="alert alert-warn" style="margin-bottom:12px"><div>Tanggal pencatatan awal bersifat <strong>permanen</strong> dan tidak dapat diubah. Perubahan jumlah akan membuat jurnal penyesuaian otomatis di ledger stok.</div></div>` : ''}
        <div class="form-row">
          <div class="field">
            <label>Jenis Pupuk / Produk *</label>
            <select id="bProd" class="select">
              ${products.map((p) => `<option value="${PF_FMT.esc(p.product_id)}" data-unit="${PF_FMT.esc(p.unit)}" ${isEdit && batch.product_id === p.product_id ? 'selected' : ''}>${PF_FMT.esc(this.productLabel(p, products))}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Tanggal Barang Masuk ${isEdit ? '(PERMANEN)' : '*'}</label>
            <input id="bDate" type="date" class="input" value="${PF_FMT.esc(isEdit ? batch.recorded_date_clean : todayIso)}" ${isEdit ? 'readonly disabled' : ''}>
          </div>
        </div>
        <div class="form-row-3">
          <div class="field">
            <label>Jumlah Barang *</label>
            <input id="bQty" type="number" min="1" step="1" class="input" value="${isEdit ? PF_FMT.esc(batch.qty_in) : ''}" placeholder="0">
          </div>
          <div class="field">
            <label>Satuan *</label>
            <input id="bUnit" class="input" value="${isEdit ? PF_FMT.esc(batch.unit) : 'Karung'}">
          </div>
          <div class="field">
            <label>Harga Beli (opsional)</label>
            <input id="bPrice" type="number" min="0" class="input" value="${isEdit && batch.purchase_price !== '' ? PF_FMT.esc(batch.purchase_price) : ''}" placeholder="IDR">
          </div>
        </div>
        <div class="field">
          <label>Nama Penyetor / Supplier *</label>
          <input id="bSup" class="input" value="${isEdit ? PF_FMT.esc(batch.supplier_name) : ''}" placeholder="Nama penyetor / kandang">
        </div>
        <div class="field">
          <label>Catatan Tambahan</label>
          <textarea id="bNotes" class="textarea" placeholder="Kondisi karung, kadar air, atau keterangan lain...">${isEdit ? PF_FMT.esc(batch.notes) : ''}</textarea>
        </div>
        ${isEdit ? `<div class="field"><label>Alasan Perubahan (jika mengubah jumlah)</label><input id="bReason" class="input" placeholder="Misal: koreksi hitung fisik"></div>` : ''}
        <div class="field">
          <label>Foto Barang (disimpan di Google Drive)</label>
          <div id="bPhotoMount"></div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-act="cancel">Batal</button>
        <button type="button" class="btn btn-primary" data-act="save">${isEdit ? 'Simpan Perubahan' : 'Simpan Barang Masuk'}</button>
      `
    });

    const prodSel = m.body.querySelector('#bProd');
    prodSel.addEventListener('change', () => {
      const opt = prodSel.options[prodSel.selectedIndex];
      if (!isEdit && opt && opt.dataset.unit) m.body.querySelector('#bUnit').value = opt.dataset.unit;
    });
    const uploader = PF_IMG.mountUploader(m.body.querySelector('#bPhotoMount'), {
      initialUrl: isEdit ? (batch.photo_url || '') : ''
    });

    if (batch) PF_ADMIN.addDeleteButton(m, 'batch', batch.batch_id, onSaved);
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = async () => {
      const btn = m.footer.querySelector('[data-act="save"]');
      const photo = uploader.getValue();
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        const common = {
          product_id: prodSel.value,
          qty_in: Number(m.body.querySelector('#bQty').value),
          unit: m.body.querySelector('#bUnit').value.trim(),
          supplier_name: m.body.querySelector('#bSup').value.trim(),
          purchase_price: m.body.querySelector('#bPrice').value,
          notes: m.body.querySelector('#bNotes').value.trim(),
          photoBase64: photo ? photo.dataUrl : '',
          photoMimeType: photo ? photo.mimeType : ''
        };
        if (isEdit) {
          common.batch_id = batch.batch_id;
          common.correction_reason = m.body.querySelector('#bReason').value.trim();
          await PF_API.adminCall('admin.stock.updateBatch', common);
          PF_UI.toast('Batch stok diperbarui (tanggal awal tetap terkunci).', 'success');
        } else {
          common.recorded_date = m.body.querySelector('#bDate').value;
          await PF_API.adminCall('admin.stock.addBatch', common);
          PF_UI.toast('Barang masuk tersimpan dan stok bertambah otomatis.', 'success');
        }
        m.close();
        if (onSaved) onSaved();
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        PF_UI.toast(err.message, 'error');
      } finally {
        PF_UI.setBtnLoading(btn, false);
      }
    };
  }
};
