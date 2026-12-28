/**
 * PRINGGONDANI FARM — Modul Manajemen Produk Admin
 */
PF_ADMIN.modules.products = {
  items: [],
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <input id="prdSearch" class="input" placeholder="Cari nama atau SKU produk..." style="min-width:240px">
        <div class="toolbar-spacer"></div>
        <button type="button" id="btnAddProduct" class="btn btn-primary">+ Tambah Produk</button>
      </div>
      <div class="card">
        <div id="prdTableWrap"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat daftar produk...</div></div>
      </div>
    `;
    const load = async () => {
      try {
        const res = await PF_API.adminCall('admin.products.list');
        this.items = (res.items || []).filter((x) => x.is_active || Number(x.price) > 0);
        this.drawTable(container);
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        container.querySelector('#prdTableWrap').innerHTML = `<div class="alert alert-error" style="margin:16px">${PF_FMT.esc(err.message)}</div>`;
      }
    };
    container.querySelector('#prdSearch').addEventListener('input', PF_UI.debounce(() => this.drawTable(container), 220));
    container.querySelector('#btnAddProduct').addEventListener('click', () => this.openFormModal(null, load));
    load();
  },

  drawTable(container) {
    const q = container.querySelector('#prdSearch').value.trim().toLowerCase();
    const list = this.items.filter((p) => !q || [p.name, p.sku, p.category].join(' ').toLowerCase().indexOf(q) !== -1);
    const wrap = container.querySelector('#prdTableWrap');
    if (list.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><h3>Belum ada produk</h3><p>Tambahkan produk pertama menggunakan tombol "+ Tambah Produk".</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Foto</th><th>Produk</th><th>Kategori</th><th class="table-num">Harga</th><th class="table-num">Stok</th><th>Status</th><th>Tampil</th><th>Aksi</th></tr></thead>
          <tbody>
            ${list.map((p) => `
              <tr>
                <td><img class="tbl-thumb" src="${PF_FMT.esc(p.image_url || './assets/img/kohe-glondongan.jpg')}" alt="${PF_FMT.esc(p.name)}" onerror="this.src='./assets/img/kohe-glondongan.jpg'"></td>
                <td><strong>${PF_FMT.esc(p.name)}</strong><div class="mono" style="font-size:0.75rem;color:var(--pf-text-muted)">${PF_FMT.esc(p.sku)}</div></td>
                <td>${PF_FMT.esc(p.category)}</td>
                <td class="table-num"><strong>${PF_FMT.idr(p.price)}</strong> / ${PF_FMT.esc(p.unit)}</td>
                <td class="table-num"><strong>${PF_FMT.num(p.stock_available)}</strong></td>
                <td>${PF_FMT.statusBadge(p.stock_status)}</td>
                <td>${p.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>'}</td>
                <td><button type="button" class="btn btn-outline btn-sm js-edit" data-id="${PF_FMT.esc(p.product_id)}">Edit</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    wrap.querySelectorAll('.js-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = this.items.find((x) => x.product_id === btn.dataset.id);
        this.openFormModal(p, () => this.render(container));
      });
    });
  },

  openFormModal(product, onSaved) {
    const p = product || { is_active: true, unit: 'Karung', display_order: 10 };
    const m = PF_UI.openModal({
      title: product ? 'Edit Produk' : 'Tambah Produk Baru',
      bodyHtml: `
        <form id="prdForm">
          <div class="field">
            <label>Nama Produk *</label>
            <input id="pName" class="input" required value="${PF_FMT.esc(p.name || '')}" placeholder="Contoh: Pupuk Kohe Kambing Fermentasi">
          </div>
          <div class="form-row">
            <div class="field">
              <label>Kategori</label>
              <input id="pCat" class="input" value="${PF_FMT.esc(p.category || 'Kohe Kambing')}" placeholder="Kohe Glondongan / Kohe Halus">
            </div>
            <div class="field">
              <label>SKU (opsional)</label>
              <input id="pSku" class="input mono" value="${PF_FMT.esc(p.sku || '')}" placeholder="Otomatis jika kosong">
            </div>
          </div>
          <div class="form-row-3">
            <div class="field">
              <label>Harga Satuan (IDR) *</label>
              <input id="pPrice" type="number" min="0" class="input" required value="${PF_FMT.esc(p.price !== undefined ? p.price : '')}">
            </div>
            <div class="field">
              <label>Satuan *</label>
              <input id="pUnit" class="input" required value="${PF_FMT.esc(p.unit || 'Karung')}">
            </div>
            <div class="field">
              <label>Urutan Tampil</label>
              <input id="pOrder" type="number" class="input" value="${PF_FMT.esc(p.display_order || 10)}">
            </div>
          </div>
          <div class="field">
            <label>Deskripsi Produk</label>
            <textarea id="pDesc" class="textarea" placeholder="Jelaskan manfaat, kualitas, dan cara aplikasi pupuk...">${PF_FMT.esc(p.description || '')}</textarea>
          </div>
          <div class="field">
            <label>Foto Produk (disimpan di Google Drive)</label>
            <div id="pPhotoMount"></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer">
            <input id="pActive" type="checkbox" ${p.is_active ? 'checked' : ''}>
            Tampilkan produk ini kepada customer di marketplace
          </label>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-act="cancel">Batal</button>
        <button type="button" class="btn btn-primary" data-act="save">Simpan Produk</button>
      `
    });

    if (product) PF_ADMIN.addDeleteButton(m, 'product', product.product_id, onSaved);
    else {
      // Produk baru dipilih dari jenis yang sudah dicatat di Inventaris & Stok
      m.body.querySelector('#prdForm').insertAdjacentHTML('afterbegin',
        '<div class="field"><label>Ambil dari Stok Inventaris *</label><select id="pSource" class="select"><option value="">Memuat...</option></select></div>');
      const sel = m.body.querySelector('#pSource');
      PF_API.adminCall('admin.products.list').then((res) => {
        const list = (res.items || []).filter((x) => !x.is_active && !Number(x.price));
        sel.innerHTML = `<option value="">${list.length ? '-- Pilih jenis --' : 'Belum ada, tambahkan di Inventaris & Stok'}</option>` +
          list.map((x) => `<option value="${PF_FMT.esc(x.product_id)}">${PF_FMT.esc(x.category)} (stok ${x.stock_available} ${PF_FMT.esc(x.unit)})</option>`).join('');
        sel.onchange = () => {
          const x = list.find((i) => i.product_id === sel.value);
          if (!x) return;
          m.body.querySelector('#pName').value = x.name;
          m.body.querySelector('#pCat').value = x.category;
          m.body.querySelector('#pUnit').value = x.unit;
          m.body.querySelector('#pSku').value = x.sku;
          m.body.querySelector('#pActive').checked = true;
        };
      }).catch((e) => PF_UI.toast(e.message, 'error'));
    }

    const uploader = PF_IMG.mountUploader(m.body.querySelector('#pPhotoMount'), {
      initialUrl: p.image_url || '',
      compressOptions: { maxDim: 1080, quality: 0.84 }
    });

    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = async () => {
      const btn = m.footer.querySelector('[data-act="save"]');
      const source = m.body.querySelector('#pSource');
      if (source && !source.value) { PF_UI.toast('Pilih jenis dari stok inventaris dulu.', 'warn'); return; }
      const photo = uploader.getValue();
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        await PF_API.adminCall('admin.products.save', {
          product_id: source ? source.value : (p.product_id || ''),
          name: m.body.querySelector('#pName').value.trim(),
          category: m.body.querySelector('#pCat').value.trim(),
          sku: m.body.querySelector('#pSku').value.trim(),
          price: Number(m.body.querySelector('#pPrice').value),
          unit: m.body.querySelector('#pUnit').value.trim(),
          display_order: Number(m.body.querySelector('#pOrder').value || 10),
          description: m.body.querySelector('#pDesc').value.trim(),
          is_active: m.body.querySelector('#pActive').checked,
          image_url: p.image_url || '',
          imageBase64: photo ? photo.dataUrl : '',
          imageMimeType: photo ? photo.mimeType : ''
        });
        PF_UI.toast('Produk berhasil disimpan.', 'success');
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
