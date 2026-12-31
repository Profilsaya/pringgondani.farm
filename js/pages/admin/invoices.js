/**
 * PRINGGONDANI FARM — Modul Nota Digital (Barcode Code 128, Terbilang, DP, Sisa, PDF, Cetak, WA, Assign QR Driver)
 */
PF_ADMIN.modules.invoices = {
  items: [],
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <input id="invSearch" class="input" placeholder="Cari no. nota, penerima, WA..." style="min-width:230px">
        <select id="invPayStatus" class="select">
          <option value="">Semua Status Bayar</option>
          <option value="LUNAS">Lunas</option>
          <option value="DP">DP / Sebagian</option>
          <option value="BELUM_LUNAS">Belum Lunas</option>
        </select>
        <button type="button" id="invFilterBtn" class="btn btn-primary btn-sm">Filter</button>
      </div>
      <div class="card">
        <div id="invTableWrap"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat daftar nota...</div></div>
      </div>
    `;

    const load = async () => {
      const wrap = container.querySelector('#invTableWrap');
      wrap.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat...</div>';
      try {
        const res = await PF_API.adminCall('admin.invoices.list', {
          q: container.querySelector('#invSearch').value.trim(),
          paymentStatus: container.querySelector('#invPayStatus').value
        });
        this.items = res.items || [];
        this.drawTable(container, load);
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        wrap.innerHTML = `<div class="alert alert-error" style="margin:16px">${PF_FMT.esc(err.message)}</div>`;
      }
    };

    container.querySelector('#invFilterBtn').addEventListener('click', load);
    container.querySelector('#invSearch').addEventListener('input', PF_UI.debounce(load, 320));
    container.querySelector('#invPayStatus').addEventListener('change', load);
    load();
  },

  drawTable(container, reload) {
    const wrap = container.querySelector('#invTableWrap');
    if (!this.items.length) {
      wrap.innerHTML = '<div class="empty-state"><h3>Belum ada nota</h3><p>Buat nota dari menu "Pesanan Masuk".</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>No. Nota / Tgl</th><th>Penerima</th><th class="table-num">Total</th><th class="table-num">DP</th><th class="table-num">Sisa</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${this.items.map((inv) => `
              <tr>
                <td><strong class="mono">${PF_FMT.esc(inv.invoice_no)}</strong><div style="font-size:0.76rem;color:var(--pf-text-muted)">${PF_FMT.dateID(inv.invoice_date)}</div></td>
                <td><strong>${PF_FMT.esc(inv.recipient_name)}</strong><div class="mono" style="font-size:0.76rem">${PF_FMT.esc(inv.recipient_wa)}</div></td>
                <td class="table-num"><strong>${PF_FMT.idr(inv.total_amount)}</strong></td>
                <td class="table-num">${PF_FMT.idr(inv.dp_amount)}</td>
                <td class="table-num">${PF_FMT.idr(inv.remaining_balance)}</td>
                <td>${PF_FMT.statusBadge(inv.status)}<div style="margin-top:3px">${PF_FMT.statusBadge(inv.payment_status)}</div></td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn btn-outline btn-sm js-prev" data-id="${PF_FMT.esc(inv.invoice_id)}">Lihat/Cetak</button>
                    <button type="button" class="btn btn-outline btn-sm js-del" style="color:#b91c1c" data-id="${PF_FMT.esc(inv.invoice_id)}">Hapus</button>
                    ${/BELUM/.test(inv.payment_status || 'BELUM') ? '' : `<button type="button" class="btn btn-soft btn-sm js-proof" data-id="${PF_FMT.esc(inv.invoice_id)}">Bukti Bayar</button>`}
                    ${inv.is_locked && inv.status !== 'DIBATALKAN' ? `
                      <button type="button" class="btn btn-soft btn-sm js-assign" data-id="${PF_FMT.esc(inv.invoice_id)}">QR Driver</button>
                      <button type="button" class="btn btn-outline btn-sm js-pay" data-id="${PF_FMT.esc(inv.invoice_id)}">Bayar</button>
                      <button type="button" class="btn btn-outline btn-sm js-correct" data-id="${PF_FMT.esc(inv.invoice_id)}">Koreksi</button>
                    ` : (!inv.is_locked ? `
                      <button type="button" class="btn btn-primary btn-sm js-edit" data-id="${PF_FMT.esc(inv.invoice_id)}">Edit/Konfirmasi</button>
                    ` : '')}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    wrap.querySelectorAll('.js-prev').forEach((b) => b.addEventListener('click', async () => {
      PF_UI.setBtnLoading(b, true, 'Membuka...');
      await this.openPreviewModal(b.dataset.id);
      PF_UI.setBtnLoading(b, false);
    }));
    wrap.querySelectorAll('.js-edit').forEach((b) => b.addEventListener('click', () => {
      const inv = this.items.find((x) => x.invoice_id === b.dataset.id);
      this.openEditorModal({ order_id: inv.order_id, existingInvoice: inv }, reload);
    }));
    wrap.querySelectorAll('.js-assign').forEach((b) => b.addEventListener('click', async () => {
      const inv = this.items.find((x) => x.invoice_id === b.dataset.id);
      PF_UI.setBtnLoading(b, true, 'Membuka...');
      await this.openAssignQrModal(inv, reload);
      PF_UI.setBtnLoading(b, false);
    }));
    wrap.querySelectorAll('.js-proof').forEach((b) => b.addEventListener('click', async () => {
      PF_UI.setBtnLoading(b, true, 'Membuka...');
      try {
        const res = await PF_API.adminCall('admin.invoices.detail', { invoice_id: b.dataset.id });
        const list = res.payments || [];
        PF_UI.openModal({
          title: 'Bukti Pembayaran',
          bodyHtml: list.length ? list.map((p) => `<div style="margin-bottom:14px"><strong>${PF_FMT.idr(p.amount)}</strong> - ${PF_FMT.esc(p.method)} - ${PF_FMT.esc(String(p.payment_date).substring(0, 10))}<br>${p.proof_url ? `<img src="${PF_FMT.esc(p.proof_url)}" alt="Bukti bayar" style="width:100%;margin-top:6px">` : '<span class="hint">Tanpa foto bukti.</span>'}</div>`).join('') : '<p class="hint">Belum ada catatan pembayaran.</p>'
        });
      } catch (err) { PF_UI.toast(err.message, 'error'); }
      PF_UI.setBtnLoading(b, false);
    }));
    wrap.querySelectorAll('.js-del').forEach((b) => b.addEventListener('click', async () => {
      if (!window.confirm('Hapus nota beserta pesanan, pembayaran, pengiriman, dan semua fotonya? Tidak bisa dikembalikan.')) return;
      PF_UI.setBtnLoading(b, true, 'Menghapus...');
      try {
        await PF_API.adminCall('admin.data.delete', { type: 'invoice', id: b.dataset.id });
        PF_UI.toast('Data dihapus.', 'success');
        reload();
      } catch (err) {
        PF_UI.toast(err.message, 'error', 7000);
        PF_UI.setBtnLoading(b, false);
      }
    }));
    wrap.querySelectorAll('.js-pay').forEach((b) => b.addEventListener('click', () => {
      const inv = this.items.find((x) => x.invoice_id === b.dataset.id);
      this.openPaymentModal(inv, reload);
    }));
    wrap.querySelectorAll('.js-correct').forEach((b) => b.addEventListener('click', () => {
      const inv = this.items.find((x) => x.invoice_id === b.dataset.id);
      this.openEditorModal({ order_id: inv.order_id, existingInvoice: inv, correctionMode: true }, reload);
    }));
  },

  async openEditorForOrder(order, onDone) {
    if (order.invoice) {
      try {
        const res = await PF_API.adminCall('admin.invoices.detail', { invoice_id: order.invoice.invoice_id });
        if (res.invoice.is_locked) {
          this.openPreviewModal(res.invoice.invoice_id);
        } else {
          this.openEditorModal({ order, existingInvoice: res.invoice }, onDone);
        }
      } catch (err) {
        PF_UI.toast(err.message, 'error');
      }
    } else {
      this.openEditorModal({ order, existingInvoice: null }, onDone);
    }
  },

  openEditorModal(opts, onDone) {
    const inv = opts.existingInvoice;
    const ord = opts.order;
    const correctionMode = Boolean(opts.correctionMode);
    const todayIso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

    const seedItems = inv ? inv.items : (ord ? ord.items.map((it) => ({
      product_id: it.product_id,
      name: it.product_name_snapshot,
      unit: it.unit_snapshot,
      qty: Number(it.qty_requested),
      unit_price: Number(it.unit_price_snapshot)
    })) : []);

    const m = PF_UI.openModal({
      title: correctionMode ? `Koreksi Nota Terkunci (${inv.invoice_no})` : (inv ? `Edit Draft Nota (${inv.invoice_no})` : `Buat Nota Baru (${ord.order_no})`),
      large: true,
      closeOnBackdrop: false,
      bodyHtml: `
        ${correctionMode ? '<div class="alert alert-warn" style="margin-bottom:12px"><div>Perubahan pada nota terkunci akan dicatat di <strong>Audit Log</strong> dan membuat penyesuaian stok otomatis sesuai selisih jumlah barang.</div></div>' : ''}
        <div class="form-row-3">
          <div class="field"><label>Tanggal Nota</label><input id="ivDate" type="date" class="input" value="${PF_FMT.esc(inv ? String(inv.invoice_date).substring(0, 10) : todayIso)}" ${correctionMode ? 'disabled' : ''}></div>
          <div class="field"><label>Jadwal Pengiriman</label><input id="ivSched" type="date" class="input" value="${PF_FMT.esc(inv && inv.scheduled_delivery_date ? String(inv.scheduled_delivery_date).substring(0, 10) : '')}"></div>
          <div class="field"><label>Metode Pembayaran</label><select id="ivMethod" class="select"><option value="TRANSFER" ${(inv ? inv.payment_method : ord.payment_method) === 'TRANSFER' ? 'selected' : ''}>TRANSFER</option><option value="TUNAI" ${(inv ? inv.payment_method : ord.payment_method) === 'TUNAI' ? 'selected' : ''}>TUNAI</option></select></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Kepada / Nama Penerima</label><input id="ivName" class="input" value="${PF_FMT.esc(inv ? inv.recipient_name : ord.customer_name)}" ${correctionMode ? 'readonly' : ''}></div>
          <div class="field"><label>Nomor WhatsApp</label><input id="ivWa" class="input mono" value="${PF_FMT.esc(inv ? inv.recipient_wa : ord.whatsapp)}" ${correctionMode ? 'readonly' : ''}></div>
        </div>
        <div class="field"><label>Alamat Tujuan</label><input id="ivAddr" class="input" value="${PF_FMT.esc(inv ? inv.delivery_address : ord.delivery_address)}" ${correctionMode ? 'readonly' : ''}></div>

        <h4 style="margin:12px 0 8px;font-size:0.9rem">Detail Produk & Harga Aktual</h4>
        <div class="table-wrap" style="margin-bottom:12px">
          <table class="table">
            <thead><tr><th>Produk</th><th style="width:110px">Jumlah</th><th style="width:150px">Harga Satuan</th><th class="table-num">Subtotal</th></tr></thead>
            <tbody id="ivItemsBody"></tbody>
          </table>
        </div>

        <div class="form-row-3">
          <div class="field"><label>Biaya Transportasi / Ongkir</label><input id="ivShip" type="number" min="0" class="input" value="${PF_FMT.esc(inv ? inv.shipping_fee : 0)}"></div>
          <div class="field"><label>Biaya Tambahan</label><input id="ivExtra" type="number" min="0" class="input" value="${PF_FMT.esc(inv ? inv.extra_fee : 0)}"></div>
          <div class="field"><label>Diskon</label><input id="ivDisc" type="number" min="0" class="input" value="${PF_FMT.esc(inv ? inv.discount : 0)}"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Nominal DP / Sudah Dibayar</label><input id="ivDp" type="number" min="0" class="input" value="${PF_FMT.esc(inv ? inv.dp_amount : 0)}"></div>
          <div class="field"><label>Keterangan Pembayaran</label><input id="ivNotes" class="input" value="${PF_FMT.esc(inv ? inv.payment_notes : '')}" placeholder="Misal: DP transfer BCA tgl ..."></div>
        </div>
        ${correctionMode ? '<div class="field"><label>Alasan Koreksi (WAJIB untuk Audit Log) *</label><input id="ivReason" class="input" placeholder="Contoh: penyesuaian jumlah aktual di lapangan"></div>' : ''}

        <div class="card" style="background:var(--pf-green-50);border-color:var(--pf-green-200)">
          <div class="card-body" style="padding:14px 16px">
            <div class="summary-line"><span>Subtotal Produk</span><strong id="calcSub">Rp 0</strong></div>
            <div class="summary-line summary-total"><span>Total Keseluruhan</span><span id="calcTotal">Rp 0</span></div>
            <div class="summary-line"><span>Sisa Tagihan (Total − DP)</span><strong id="calcRem">Rp 0</strong></div>
            <div style="font-size:0.82rem;font-style:italic;color:var(--pf-green-900);margin-top:6px" id="calcTerb"></div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-act="cancel">Tutup</button>
        ${correctionMode ? `
          <button type="button" class="btn btn-danger" data-act="cancelInv">Batalkan Nota</button>
          <button type="button" class="btn btn-amber" data-act="saveCorrection">Simpan Koreksi</button>
        ` : `
          <button type="button" class="btn btn-soft" data-act="saveDraft">Simpan Draft</button>
          <button type="button" class="btn btn-primary" data-act="confirm">Simpan & Konfirmasi Nota</button>
        `}
      `
    });

    const tbody = m.body.querySelector('#ivItemsBody');
    const draftItems = seedItems.map((it) => Object.assign({}, it));
    const recalc = () => {
      let sub = 0;
      draftItems.forEach((it, idx) => {
        const line = Math.round((Number(it.qty) || 0) * (Number(it.unit_price) || 0));
        sub += line;
        const cell = tbody.querySelector(`[data-sub="${idx}"]`);
        if (cell) cell.textContent = PF_FMT.idr(line);
      });
      const ship = Number(m.body.querySelector('#ivShip').value) || 0;
      const extra = Number(m.body.querySelector('#ivExtra').value) || 0;
      const disc = Number(m.body.querySelector('#ivDisc').value) || 0;
      const dp = Number(m.body.querySelector('#ivDp').value) || 0;
      const total = Math.max(0, sub + ship + extra - disc);
      const rem = Math.max(0, total - dp);
      m.body.querySelector('#calcSub').textContent = PF_FMT.idr(sub);
      m.body.querySelector('#calcTotal').textContent = PF_FMT.idr(total);
      m.body.querySelector('#calcRem').textContent = PF_FMT.idr(rem);
      m.body.querySelector('#calcTerb').textContent = `Terbilang: ${PF_FMT.terbilang(total)}`;
    };

    tbody.innerHTML = draftItems.map((it, idx) => `
      <tr>
        <td><strong>${PF_FMT.esc(it.name)}</strong><div style="font-size:0.75rem;color:var(--pf-text-muted)">Satuan: ${PF_FMT.esc(it.unit)}</div></td>
        <td><input type="number" min="1" step="1" class="input js-qty" data-i="${idx}" value="${PF_FMT.esc(it.qty)}"></td>
        <td><input type="number" min="0" class="input js-price" data-i="${idx}" value="${PF_FMT.esc(it.unit_price)}"></td>
        <td class="table-num"><strong data-sub="${idx}">${PF_FMT.idr(it.qty * it.unit_price)}</strong></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.js-qty').forEach((inp) => inp.addEventListener('input', () => { draftItems[inp.dataset.i].qty = Number(inp.value) || 0; recalc(); }));
    tbody.querySelectorAll('.js-price').forEach((inp) => inp.addEventListener('input', () => { draftItems[inp.dataset.i].unit_price = Number(inp.value) || 0; recalc(); }));
    ['#ivShip', '#ivExtra', '#ivDisc', '#ivDp'].forEach((sel) => m.body.querySelector(sel).addEventListener('input', recalc));
    recalc();

    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();

    const saveDraftApi = async () => PF_API.adminCall('admin.invoices.saveDraft', {
      order_id: inv ? inv.order_id : ord.order_id,
      invoice_date: m.body.querySelector('#ivDate').value,
      scheduled_delivery_date: m.body.querySelector('#ivSched').value,
      recipient_name: m.body.querySelector('#ivName').value.trim(),
      recipient_wa: m.body.querySelector('#ivWa').value.trim(),
      delivery_address: m.body.querySelector('#ivAddr').value.trim(),
      items: draftItems,
      shipping_fee: Number(m.body.querySelector('#ivShip').value) || 0,
      extra_fee: Number(m.body.querySelector('#ivExtra').value) || 0,
      discount: Number(m.body.querySelector('#ivDisc').value) || 0,
      dp_amount: Number(m.body.querySelector('#ivDp').value) || 0,
      payment_method: m.body.querySelector('#ivMethod').value,
      payment_notes: m.body.querySelector('#ivNotes').value.trim()
    });

    if (correctionMode) {
      m.footer.querySelector('[data-act="saveCorrection"]').onclick = async () => {
        const reason = m.body.querySelector('#ivReason').value.trim();
        if (!reason) { PF_UI.toast('Alasan koreksi wajib diisi.', 'error'); return; }
        const btn = m.footer.querySelector('[data-act="saveCorrection"]');
        PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
        try {
          await PF_API.adminCall('admin.invoices.correct', {
            invoice_id: inv.invoice_id,
            reason,
            items: draftItems,
            shipping_fee: Number(m.body.querySelector('#ivShip').value) || 0,
            extra_fee: Number(m.body.querySelector('#ivExtra').value) || 0,
            discount: Number(m.body.querySelector('#ivDisc').value) || 0,
            dp_amount: Number(m.body.querySelector('#ivDp').value) || 0,
            payment_notes: m.body.querySelector('#ivNotes').value.trim()
          });
          PF_UI.toast('Koreksi nota tersimpan & penyesuaian stok tercatat.', 'success');
          m.close();
          if (onDone) onDone();
        } catch (err) { PF_UI.toast(err.message, 'error'); }
        finally { PF_UI.setBtnLoading(btn, false); }
      };
      m.footer.querySelector('[data-act="cancelInv"]').onclick = async () => {
        const reason = m.body.querySelector('#ivReason').value.trim() || prompt('Masukkan alasan pembatalan nota:');
        if (!reason) return;
        const ok = await PF_UI.confirmModal({ title: 'Batalkan Nota', message: `Batalkan nota ${inv.invoice_no}? Stok akan dikembalikan ke inventaris melalui jurnal ADJUST_CANCEL.`, confirmText: 'Ya, Batalkan', danger: true });
        if (!ok) return;
        try {
          await PF_API.adminCall('admin.invoices.cancel', { invoice_id: inv.invoice_id, reason });
          PF_UI.toast('Nota dibatalkan dan stok dikembalikan tercatat.', 'success');
          m.close();
          if (onDone) onDone();
        } catch (err) { PF_UI.toast(err.message, 'error'); }
      };
    } else {
      m.footer.querySelector('[data-act="saveDraft"]').onclick = async () => {
        const btn = m.footer.querySelector('[data-act="saveDraft"]');
        PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
        try {
          await saveDraftApi();
          PF_UI.toast('Draft nota disimpan.', 'success');
          m.close();
          if (onDone) onDone();
        } catch (err) { PF_UI.toast(err.message, 'error'); }
        finally { PF_UI.setBtnLoading(btn, false); }
      };
      m.footer.querySelector('[data-act="confirm"]').onclick = async () => {
        const ok = await PF_UI.confirmModal({
          title: 'Konfirmasi & Kunci Nota',
          message: 'Setelah dikonfirmasi, nomor nota dikunci permanen dan stok produk akan berkurang otomatis. Lanjutkan?',
          confirmText: 'Konfirmasi Nota'
        });
        if (!ok) return;
        const btn = m.footer.querySelector('[data-act="confirm"]');
        PF_UI.setBtnLoading(btn, true, 'Mengonfirmasi...');
        try {
          const saved = await saveDraftApi();
          await PF_API.adminCall('admin.invoices.confirm', { invoice_id: saved.invoice_id });
          PF_UI.toast(`Nota ${saved.invoice_no} dikonfirmasi & stok berkurang otomatis.`, 'success', 4500);
          m.close();
          if (onDone) onDone();
          this.openPreviewModal(saved.invoice_id);
        } catch (err) { PF_UI.toast(err.message, 'error'); }
        finally { PF_UI.setBtnLoading(btn, false); }
      };
    }
  },

  async openPreviewModal(invoiceId) {
    try {
      const res = await PF_API.adminCall('admin.invoices.detail', { invoice_id: invoiceId });
      const inv = res.invoice;
      const m = PF_UI.openModal({
        title: `Pratinjau Nota ${inv.invoice_no}`,
        large: true,
        bodyHtml: PF_INVOICE_VIEW.buildHtml(inv, res.business),
        footerHtml: `
          <a class="btn btn-soft no-print" href="${PF_INVOICE_VIEW.buildWhatsAppShareUrl(inv)}" target="_blank" rel="noopener">Kirim WhatsApp</a>
          <button type="button" class="btn btn-outline no-print" data-act="print">Cetak</button>
          <button type="button" class="btn btn-primary no-print" data-act="pdf">Unduh PDF</button>
        `
      });
      PF_INVOICE_VIEW.hydrateBarcodes(m.body);
      m.footer.querySelector('[data-act="print"]').onclick = () => window.print();
      m.footer.querySelector('[data-act="pdf"]').onclick = async () => {
        const b = m.footer.querySelector('[data-act="pdf"]');
        PF_UI.setBtnLoading(b, true, 'Membuat PDF...');
        try { await PF_INVOICE_VIEW.downloadPdf(m.body, `${inv.invoice_no}.pdf`); }
        finally { PF_UI.setBtnLoading(b, false); }
      };
    } catch (err) {
      PF_UI.toast(err.message, 'error');
    }
  },

  openPaymentModal(inv, reload) {
    const m = PF_UI.openModal({
      title: `Catat Pembayaran — ${inv.invoice_no}`,
      bodyHtml: `
        <div class="alert alert-info" style="margin-bottom:12px"><div>Sisa tagihan saat ini: <strong>${PF_FMT.idr(inv.remaining_balance)}</strong></div></div>
        <div class="form-row">
          <div class="field"><label>Nominal (IDR) *</label><input id="payAmt" type="number" min="1" class="input" value="${PF_FMT.esc(inv.remaining_balance)}"></div>
          <div class="field"><label>Jenis</label><select id="payType" class="select"><option value="PELUNASAN">Pelunasan</option><option value="DP">DP / Angsuran</option></select></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Metode</label><select id="payMethod" class="select"><option value="TRANSFER">Transfer</option><option value="TUNAI">Tunai</option></select></div>
          <div class="field"><label>Tanggal</label><input id="payDate" type="date" class="input" value="${new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })}"></div>
        </div>
        <div class="field"><label>Catatan</label><input id="payNotes" class="input" placeholder="Referensi transfer / penerima tunai"></div>
        <div class="field"><label>Bukti Pembayaran (opsional)</label><div id="payProofMount"></div></div>
      `,
      footerHtml: `<button type="button" class="btn btn-outline" data-act="cancel">Batal</button><button type="button" class="btn btn-primary" data-act="save">Simpan Pembayaran</button>`
    });
    const up = PF_IMG.mountUploader(m.body.querySelector('#payProofMount'));
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = async () => {
      const btn = m.footer.querySelector('[data-act="save"]');
      const photo = up.getValue();
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        await PF_API.adminCall('admin.payments.record', {
          invoice_id: inv.invoice_id,
          amount: Number(m.body.querySelector('#payAmt').value),
          payment_type: m.body.querySelector('#payType').value,
          method: m.body.querySelector('#payMethod').value,
          payment_date: m.body.querySelector('#payDate').value,
          notes: m.body.querySelector('#payNotes').value.trim(),
          proofBase64: photo ? photo.dataUrl : '',
          proofMimeType: photo ? photo.mimeType : ''
        });
        PF_UI.toast('Pembayaran berhasil dicatat.', 'success');
        m.close();
        if (reload) reload();
      } catch (err) { PF_UI.toast(err.message, 'error'); }
      finally { PF_UI.setBtnLoading(btn, false); }
    };
  },

  async openAssignQrModal(inv, reload) {
    let vehicles = [];
    try { vehicles = (await PF_API.adminCall('admin.vehicles.list')).items || []; } catch (e) {}

    const m = PF_UI.openModal({
      title: `Penugasan Driver & QR Tugas — ${inv.invoice_no}`,
      bodyHtml: `
        <div id="qrFormArea">
          <div class="alert alert-info" style="margin-bottom:12px"><div>QR Code tugas ini <strong>berbeda dari Barcode Code 128</strong>. Token bersifat sekali pakai untuk mengaktifkan tugas driver tanpa akun login.</div></div>
          <div class="field">
            <label>Pilih Kendaraan</label>
            <select id="qVeh" class="select">
              <option value="">-- Input plat manual --</option>
              ${vehicles.filter((v) => v.is_active).map((v) => `<option value="${PF_FMT.esc(v.vehicle_id)}" data-dn="${PF_FMT.esc(v.default_driver_name)}" data-dp="${PF_FMT.esc(v.default_driver_phone)}">${PF_FMT.esc(v.plate_number)} — ${PF_FMT.esc(v.vehicle_name)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Plat Nomor Kendaraan *</label><input id="qPlate" class="input mono" placeholder="Contoh: AD 1234 XY" value="${PF_FMT.esc(inv.shipment ? inv.shipment.plate_number_snapshot : '')}"></div>
          <div class="form-row">
            <div class="field"><label>Nama Driver / Petugas</label><input id="qDriver" class="input" value="${PF_FMT.esc(inv.shipment ? inv.shipment.driver_name : '')}"></div>
            <div class="field"><label>WA Driver (opsional)</label><input id="qPhone" class="input mono" value="${PF_FMT.esc(inv.shipment ? inv.shipment.driver_phone : '')}"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Masa Berlaku QR (Jam)</label><input id="qExp" type="number" min="2" max="240" class="input" value="72"></div>
            <div class="field"><label>Catatan Pengiriman</label><input id="qNotes" class="input" placeholder="Info bongkar muat / akses jalan"></div>
          </div>
        </div>
        <div id="qrResultArea" class="hidden"></div>
      `,
      footerHtml: `<button type="button" class="btn btn-outline" data-act="close">Tutup</button><button type="button" class="btn btn-primary" data-act="gen">Terbitkan QR Tugas</button>`
    });

    const vehSel = m.body.querySelector('#qVeh');
    vehSel.addEventListener('change', () => {
      const opt = vehSel.options[vehSel.selectedIndex];
      if (opt && opt.value) {
        m.body.querySelector('#qPlate').value = opt.text.split(' — ')[0].trim();
        if (opt.dataset.dn) m.body.querySelector('#qDriver').value = opt.dataset.dn;
        if (opt.dataset.dp) m.body.querySelector('#qPhone').value = opt.dataset.dp;
      }
    });

    m.footer.querySelector('[data-act="close"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="gen"]').onclick = async () => {
      const btn = m.footer.querySelector('[data-act="gen"]');
      PF_UI.setBtnLoading(btn, true, 'Membuat QR...');
      try {
        const res = await PF_API.adminCall('admin.shipments.assign', {
          invoice_id: inv.invoice_id,
          vehicle_id: vehSel.value,
          plate_number: m.body.querySelector('#qPlate').value.trim(),
          driver_name: m.body.querySelector('#qDriver').value.trim(),
          driver_phone: m.body.querySelector('#qPhone').value.trim(),
          qr_expiry_hours: Number(m.body.querySelector('#qExp').value) || 72,
          delivery_notes: m.body.querySelector('#qNotes').value.trim()
        });
        m.body.querySelector('#qrFormArea').classList.add('hidden');
        const area = m.body.querySelector('#qrResultArea');
        area.classList.remove('hidden');
        area.innerHTML = `
          <div class="qr-panel">
            <strong>QR Code Tugas Driver — ${PF_FMT.esc(inv.invoice_no)}</strong>
            <div class="qr-canvas-box" id="pfQrMount"></div>
            <div style="font-size:0.82rem;color:var(--pf-text-2)">Plat: <strong class="mono">${PF_FMT.esc(res.shipment.plate_number_snapshot)}</strong> • Berlaku s.d. ${PF_FMT.dateTimeID(res.qr_expires_at)}</div>
            <div class="alert alert-warn" style="text-align:left"><div>Simpan atau serahkan QR ini kepada driver. Token hanya tampil <strong>satu kali</strong> di layar ini dan tidak dapat dipakai mengaktifkan tugas dua kali.</div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
              <button type="button" class="btn btn-primary btn-sm" id="btnDlQr">Unduh Gambar QR</button>
              <a class="btn btn-outline btn-sm" href="./driver.html" target="_blank">Buka Scanner Driver</a>
            </div>
          </div>
        `;
        PF_QR.renderQr(area.querySelector('#pfQrMount'), res.qr_token, 220);
        area.querySelector('#btnDlQr').onclick = () => {
          const canvas = area.querySelector('#pfQrMount canvas');
          const img = area.querySelector('#pfQrMount img');
          const url = canvas ? canvas.toDataURL('image/png') : (img ? img.src : '');
          if (!url) return;
          const a = document.createElement('a');
          a.href = url;
          a.download = `QR-TUGAS-${inv.invoice_no}.png`;
          a.click();
        };
        btn.classList.add('hidden');
        if (reload) reload();
      } catch (err) {
        PF_UI.toast(err.message, 'error');
      } finally {
        PF_UI.setBtnLoading(btn, false);
      }
    };
  }
};
