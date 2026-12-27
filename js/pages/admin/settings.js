/**
 * PRINGGONDANI FARM — Modul Pengaturan Aplikasi & Audit Log
 */
PF_ADMIN.modules.audit = {
  async render(container) {
    container.innerHTML = `
      <div class="toolbar">
        <input id="audSearch" class="input" placeholder="Cari aktor, aksi, ID entitas..." style="min-width:240px">
        <select id="audEntity" class="select">
          <option value="">Semua Modul</option>
          <option value="USERS">Admin/Login</option>
          <option value="PRODUCTS">Produk</option>
          <option value="STOCK_BATCHES">Batch Stok</option>
          <option value="ORDERS">Pesanan</option>
          <option value="INVOICES">Nota</option>
          <option value="SHIPMENTS">Pengiriman/QR</option>
          <option value="VEHICLES">Kendaraan</option>
          <option value="SETTINGS">Pengaturan</option>
        </select>
        <button type="button" id="audFilterBtn" class="btn btn-primary btn-sm">Filter</button>
      </div>
      <div class="card"><div id="audWrap"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat audit log...</div></div></div>
    `;
    const load = async () => {
      const wrap = container.querySelector('#audWrap');
      try {
        const res = await PF_API.adminCall('admin.audit.list', {
          q: container.querySelector('#audSearch').value.trim(),
          entityType: container.querySelector('#audEntity').value,
          limit: 150
        });
        const items = res.items || [];
        if (!items.length) { wrap.innerHTML = '<div class="empty-state"><h3>Belum ada log aktivitas</h3></div>'; return; }
        wrap.innerHTML = `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Entitas</th><th>Alasan / Keterangan</th></tr></thead>
              <tbody>
                ${items.map((a) => `
                  <tr>
                    <td style="white-space:nowrap">${PF_FMT.dateTimeID(a.created_at)}</td>
                    <td><strong>${PF_FMT.esc(a.actor_name)}</strong><div style="font-size:0.75rem;color:var(--pf-text-muted)">${PF_FMT.esc(a.actor_role)}</div></td>
                    <td><span class="badge badge-gray mono">${PF_FMT.esc(a.action)}</span></td>
                    <td><span class="mono" style="font-size:0.8rem">${PF_FMT.esc(a.entity_type)}: ${PF_FMT.esc(a.entity_id)}</span></td>
                    <td style="font-size:0.84rem">${PF_FMT.esc(a.reason)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      } catch (err) {
        if (PF_ADMIN.handleAuthError(err)) return;
        wrap.innerHTML = `<div class="alert alert-error" style="margin:16px">${PF_FMT.esc(err.message)}</div>`;
      }
    };
    container.querySelector('#audFilterBtn').onclick = load;
    container.querySelector('#audEntity').onchange = load;
    container.querySelector('#audSearch').addEventListener('input', PF_UI.debounce(load, 320));
    load();
  }
};

PF_ADMIN.modules.settings = {
  async render(container) {
    container.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat pengaturan...</div>';
    try {
      const res = await PF_API.adminCall('admin.settings.list');
      const map = {};
      (res.items || []).forEach((it) => { map[it.key] = it.value; });

      container.innerHTML = `
        <div class="card" style="max-width:760px;margin-bottom:18px">
          <div class="card-header"><h3 class="card-title">Identitas Bisnis & Nota</h3></div>
          <div class="card-body">
            <form id="settingsForm">
              <div class="form-row">
                <div class="field"><label>Nama Bisnis</label><input id="stName" class="input" value="${PF_FMT.esc(map.business_name || 'PRINGGONDANI FARM')}"></div>
                <div class="field"><label>Nomor WhatsApp Bisnis (628...)</label><input id="stWa" class="input mono" value="${PF_FMT.esc(map.business_wa || '6288802704987')}"></div>
              </div>
              <div class="field"><label>Tagline Marketplace</label><input id="stTag" class="input" value="${PF_FMT.esc(map.business_tagline || '')}"></div>
              <div class="field"><label>Alamat Lengkap Usaha (tampil di nota)</label><textarea id="stAddr" class="textarea">${PF_FMT.esc(map.business_address || '')}</textarea></div>
              <div class="field"><label>Informasi Pembayaran / Rekening Bank</label><textarea id="stBank" class="textarea">${PF_FMT.esc(map.bank_info || '')}</textarea></div>
              <div class="field"><label>Catatan Kaki Nota</label><input id="stFoot" class="input" value="${PF_FMT.esc(map.invoice_footer_note || '')}"></div>
              <div class="form-row-3">
                <div class="field"><label>Interval GPS Driver (menit)</label><input id="stGps" type="number" min="1" class="input" value="${PF_FMT.esc(map.gps_interval_minutes || 10)}"></div>
                <div class="field"><label>Batas Peringatan Stale GPS (menit)</label><input id="stStale" type="number" min="5" class="input" value="${PF_FMT.esc(map.gps_stale_minutes || 15)}"></div>
                <div class="field"><label>Masa Berlaku QR Default (jam)</label><input id="stQr" type="number" min="2" class="input" value="${PF_FMT.esc(map.qr_expiry_hours || 72)}"></div>
              </div>
              <button type="submit" id="btnSaveSettings" class="btn btn-primary">Simpan Pengaturan</button>
            </form>
          </div>
        </div>

        <div class="card" style="max-width:760px">
          <div class="card-header"><h3 class="card-title">Koneksi Backend Google Apps Script</h3></div>
          <div class="card-body">
            <div class="field">
              <label>URL API Aktif di Perangkat Ini</label>
              <input class="input mono" readonly value="${PF_FMT.esc(window.PF_GET_API_URL() || 'Belum diatur')}">
            </div>
            <button type="button" id="btnChangeApi" class="btn btn-outline btn-sm">Ubah URL API Lokal</button>
          </div>
        </div>
      `;

      container.querySelector('#btnChangeApi').onclick = () => PF_UI.promptApiUrlModal(() => location.reload());
      container.querySelector('#settingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = container.querySelector('#btnSaveSettings');
        PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
        try {
          await PF_API.adminCall('admin.settings.update', {
            settings: {
              business_name: container.querySelector('#stName').value.trim(),
              business_wa: container.querySelector('#stWa').value.trim(),
              business_tagline: container.querySelector('#stTag').value.trim(),
              business_address: container.querySelector('#stAddr').value.trim(),
              bank_info: container.querySelector('#stBank').value.trim(),
              invoice_footer_note: container.querySelector('#stFoot').value.trim(),
              gps_interval_minutes: container.querySelector('#stGps').value,
              gps_stale_minutes: container.querySelector('#stStale').value,
              qr_expiry_hours: container.querySelector('#stQr').value
            }
          });
          PF_UI.toast('Pengaturan aplikasi berhasil diperbarui.', 'success');
        } catch (err) {
          if (PF_ADMIN.handleAuthError(err)) return;
          PF_UI.toast(err.message, 'error');
        } finally {
          PF_UI.setBtnLoading(btn, false);
        }
      });
    } catch (err) {
      if (PF_ADMIN.handleAuthError(err)) return;
      container.innerHTML = `<div class="alert alert-error">${PF_FMT.esc(err.message)}</div>`;
    }
  }
};
