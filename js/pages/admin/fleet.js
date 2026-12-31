/**
 * PRINGGONDANI FARM — Modul Armada, Peta Pemantauan GPS Live, dan Kendaraan
 */
PF_ADMIN.modules.fleet = {
  activeTab: 'map',
  shipments: [],
  vehicles: [],
  map: null,
  async render(container) {
    container.innerHTML = `
      <div class="tab-bar">
        <button type="button" class="tab-btn ${this.activeTab === 'map' ? 'active' : ''}" data-ftab="map">Peta & Pengiriman Aktif</button>
        <button type="button" class="tab-btn ${this.activeTab === 'vehicles' ? 'active' : ''}" data-ftab="vehicles">Data Kendaraan</button>
      </div>
      <div id="fleetBody"><div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat data armada...</div></div>
    `;

    container.querySelectorAll('[data-ftab]').forEach((b) => b.addEventListener('click', () => {
      this.activeTab = b.dataset.ftab;
      container.querySelectorAll('[data-ftab]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      this.loadTab(container);
    }));
    this.loadTab(container);
  },

  async loadTab(container) {
    const body = container.querySelector('#fleetBody');
    body.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat...</div>';
    try {
      if (this.activeTab === 'map') {
        const res = await PF_API.adminCall('admin.shipments.list');
        this.shipments = res.items || [];
        this.drawFleetMap(body, res.stale_threshold_minutes || 15, () => this.loadTab(container));
      } else {
        const res = await PF_API.adminCall('admin.vehicles.list');
        this.vehicles = res.items || [];
        this.drawVehicles(body, () => this.loadTab(container));
      }
    } catch (err) {
      if (PF_ADMIN.handleAuthError(err)) return;
      body.innerHTML = `<div class="alert alert-error">${PF_FMT.esc(err.message)}</div>`;
    }
  },

  drawFleetMap(body, staleThreshold, reload) {
    body.innerHTML = `
      <div class="alert alert-info" style="margin-bottom:14px">
        <div>Garis perjalanan menampilkan hubungan titik GPS yang benar-benar tercatat dari perangkat driver (bukan klaim rute jalan otomatis). Pengiriman yang tidak mengirim GPS lebih dari <strong>${staleThreshold} menit</strong> akan ditandai peringatan.</div>
      </div>
      <div class="fleet-split">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Peta Armada (OpenStreetMap)</h3><button type="button" class="btn btn-soft btn-sm" id="btnFleetPoll">Segarkan Lokasi</button></div>
          <div class="card-body" style="padding:12px"><div id="adminFleetMap" class="map-box map-box-lg"></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Daftar Pengiriman (${this.shipments.length})</h3></div>
          <div style="max-height:468px;overflow-y:auto" id="fleetList">
            ${this.shipments.length === 0 ? '<div class="empty-state"><h3>Belum ada pengiriman</h3><p>Terbitkan QR tugas dari menu Nota Digital.</p></div>' :
              this.shipments.map((s) => `
                <div class="fleet-item" data-sid="${PF_FMT.esc(s.shipment_id)}">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
                    <strong class="mono">${PF_FMT.esc(s.invoice_no || s.shipment_id)}</strong>
                    ${PF_FMT.statusBadge(s.status)}
                  </div>
                  <div style="font-size:0.86rem;margin-top:3px"><strong>${PF_FMT.esc(s.recipient_name || '-')}</strong></div>
                  <div style="font-size:0.78rem;color:var(--pf-text-2)">Armada: <span class="mono">${PF_FMT.esc(s.plate_number_snapshot)}</span> ${s.driver_name ? '• ' + PF_FMT.esc(s.driver_name) : ''}</div>
                  <div style="font-size:0.76rem;color:${s.is_location_stale ? 'var(--pf-red-700)' : 'var(--pf-text-muted)'};margin-top:3px;font-weight:${s.is_location_stale ? '700' : '500'}">
                    GPS: ${s.last_location_at ? PF_FMT.minutesAgoText(s.last_location_at) : 'Belum ada sinyal'} ${s.is_location_stale ? '⚠ Perlu dicek' : ''}
                  </div>
                  <div style="display:flex;gap:6px;margin-top:8px">
                    <button type="button" class="btn btn-outline btn-sm js-sdetail" data-id="${PF_FMT.esc(s.shipment_id)}">Detail / Bukti</button>
                    <button type="button" class="btn btn-outline btn-sm js-sdl" data-id="${PF_FMT.esc(s.shipment_id)}">Unduh</button>
                    <button type="button" class="btn btn-soft btn-sm js-sover" data-id="${PF_FMT.esc(s.shipment_id)}">Edit Manual</button>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
      </div>
    `;
    body.querySelector('#btnFleetPoll').addEventListener('click', reload);
    body.querySelectorAll('.js-sdl').forEach((b) => b.addEventListener('click', () => this.downloadProof(b.dataset.id)));
    body.querySelectorAll('.js-sdetail').forEach((b) => b.addEventListener('click', async (e) => { e.stopPropagation(); PF_UI.setBtnLoading(b, true, 'Membuka...'); await this.openShipmentDetail(b.dataset.id, reload); PF_UI.setBtnLoading(b, false); }));
    body.querySelectorAll('.js-sover').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = this.shipments.find((x) => x.shipment_id === b.dataset.id);
      this.openOverrideModal(s, reload);
    }));

    if (typeof L === 'undefined') return;
    if (this.map) { try { this.map.remove(); } catch (e) {} }
    this.map = L.map('adminFleetMap').setView(window.PF_CONFIG.DEFAULT_MAP_CENTER, window.PF_CONFIG.DEFAULT_MAP_ZOOM);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(this.map);
    PF_ADMIN.registerCleanup(() => { if (this.map) { try { this.map.remove(); } catch (e) {} this.map = null; } });

    const bounds = [];
    this.shipments.forEach((s) => {
      if (s.last_lat !== null && s.last_lng !== null) {
        const mk = L.marker([s.last_lat, s.last_lng]).addTo(this.map);
        mk.bindPopup(`<strong>${PF_FMT.esc(s.invoice_no)}</strong><br>${PF_FMT.esc(s.recipient_name)}<br>Armada: ${PF_FMT.esc(s.plate_number_snapshot)}<br>Status: ${PF_FMT.statusLabel(s.status)}<br>Update: ${PF_FMT.dateTimeID(s.last_location_at)}`);
        bounds.push([s.last_lat, s.last_lng]);
      } else if (s.dest_lat !== null && s.dest_lng !== null) {
        L.circleMarker([s.dest_lat, s.dest_lng], { radius: 7, color: '#14532d', fillOpacity: 0.7 }).addTo(this.map)
          .bindPopup(`Tujuan: <strong>${PF_FMT.esc(s.recipient_name)}</strong><br>${PF_FMT.esc(s.invoice_no)}`);
        bounds.push([s.dest_lat, s.dest_lng]);
      }
    });
    if (bounds.length) this.map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    body.querySelectorAll('.fleet-item').forEach((row) => {
      row.addEventListener('click', () => {
        const s = this.shipments.find((x) => x.shipment_id === row.dataset.sid);
        if (s && s.last_lat !== null && s.last_lng !== null) this.map.setView([s.last_lat, s.last_lng], 15);
        else if (s && s.dest_lat !== null && s.dest_lng !== null) this.map.setView([s.dest_lat, s.dest_lng], 15);
      });
    });
  },

  // Buka lembar A4 lalu dialog cetak (pilih "Simpan sebagai PDF")
  async downloadProof(shipmentId) {
    const win = window.open('', '_blank');
    if (!win) { PF_UI.toast('Izinkan pop-up untuk mengunduh.', 'warn'); return; }
    win.document.write('Menyiapkan bukti pengiriman...');
    try {
      const res = await PF_API.adminCall('admin.shipments.detail', { shipment_id: shipmentId });
      const s = res.shipment, inv = res.invoice || {}, e = PF_FMT.esc;
      const time = (v) => (v ? PF_FMT.dateTimeID(v) : '-');
      const rows = [['No. Nota', inv.invoice_no], ['Penerima', inv.recipient_name], ['WhatsApp', inv.recipient_wa], ['Alamat', inv.delivery_address],
        ['Barang', (inv.items || []).map((i) => `${i.product_name || i.name || i.product_name_snapshot || ''} ${i.qty} ${i.unit || ''}`).join(', ')],
        ['Driver / Plat', `${s.driver_name || '-'} / ${s.plate_number_snapshot || '-'}`], ['Status', PF_FMT.statusLabel(s.status)],
        ['Berangkat', time(s.departure_at)], ['Sampai', time(s.arrived_at)], ['Selesai bongkar', time(s.unloading_done_at)], ['Selesai', time(s.completed_at)],
        ['Catatan', [s.delivery_notes, s.discrepancy_notes, s.damage_notes].filter(Boolean).join('; ') || '-']];
      const n = res.proofs.length, cols = n > 4 ? 3 : 2, height = n > 6 ? 42 : (n > 4 ? 60 : 70);
      win.document.open();
      win.document.write(`<!doctype html><title>Bukti ${e(inv.invoice_no || shipmentId)}</title><meta name="viewport" content="width=device-width">
        <style>@page{size:A4;margin:10mm}body{font:11px sans-serif;margin:0}h2{margin:0 0 8px}td{padding:2px 8px 2px 0;vertical-align:top}
        .g{display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;margin-top:10px}figure{margin:0;border:1px solid #ccc;padding:4px;break-inside:avoid}
        img{width:100%;height:${height}mm;object-fit:contain}</style>
        <h2>Bukti Pengiriman - PRINGGONDANI FARM</h2><table>${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${e(v || '-')}</td></tr>`).join('')}</table>
        <div class="g">${res.proofs.map((p) => `<figure><img src="${e(p.file_url)}"><figcaption>${e(p.proof_stage)} - ${time(p.created_at)}</figcaption></figure>`).join('')}</div>`);
      win.document.close();
      const imgs = Array.from(win.document.images).map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
      await Promise.all(imgs);
      win.focus();
      win.print();
    } catch (err) {
      win.close();
      PF_UI.toast(err.message, 'error');
    }
  },

  async openShipmentDetail(shipmentId, reload) {
    try {
      const res = await PF_API.adminCall('admin.shipments.detail', { shipment_id: shipmentId });
      const s = res.shipment;
      const m = PF_UI.openModal({
        title: `Detail Pengiriman ${res.invoice ? res.invoice.invoice_no : s.shipment_id}`,
        large: true,
        bodyHtml: `
          <div class="form-row" style="margin-bottom:14px">
            <div>
              <div><strong>Status:</strong> ${PF_FMT.statusBadge(s.status)} ${s.manual_override_flag ? '<span class="badge badge-amber">Edit Manual</span>' : ''}</div>
              <div><strong>Armada:</strong> <span class="mono">${PF_FMT.esc(s.plate_number_snapshot)}</span></div>
              <div><strong>Driver:</strong> ${PF_FMT.esc(s.driver_name || '-')}</div>
              <div><strong>Status QR:</strong> ${PF_FMT.statusBadge(s.qr_token_status)}</div>
            </div>
            <div>
              <div><strong>Berangkat:</strong> ${PF_FMT.dateTimeID(s.departure_at)}</div>
              <div><strong>Tiba:</strong> ${PF_FMT.dateTimeID(s.arrived_at)}</div>
              <div><strong>Selesai Bongkar:</strong> ${PF_FMT.dateTimeID(s.unloading_done_at)}</div>
              <div><strong>Selesai:</strong> ${PF_FMT.dateTimeID(s.completed_at)}</div>
            </div>
          </div>
          ${s.actual_qty_received || s.discrepancy_notes || s.damage_notes ? `
            <div class="alert alert-warn" style="margin-bottom:12px">
              <div>
                ${s.actual_qty_received ? `<div><strong>Jumlah Aktual Diterima:</strong> ${PF_FMT.esc(s.actual_qty_received)}</div>` : ''}
                ${s.discrepancy_notes ? `<div><strong>Catatan Selisih:</strong> ${PF_FMT.esc(s.discrepancy_notes)}</div>` : ''}
                ${s.damage_notes ? `<div><strong>Catatan Kerusakan:</strong> ${PF_FMT.esc(s.damage_notes)}</div>` : ''}
              </div>
            </div>
          ` : ''}
          <h4 style="margin:10px 0 8px">Foto Bukti Pengiriman (${res.proofs.length})</h4>
          <div class="proof-grid" style="margin-bottom:14px">
            ${res.proofs.length === 0 ? '<div class="hint">Belum ada foto bukti.</div>' :
              res.proofs.map((p) => `<details class="proof-card"><summary style="cursor:pointer;padding:10px;font-weight:700">${PF_FMT.esc(p.proof_stage)} (lihat foto)</summary><img loading="lazy" src="${PF_FMT.esc(p.file_url)}" alt="${PF_FMT.esc(p.proof_stage)}" class="js-zoom" data-url="${PF_FMT.esc(p.file_url)}"><div class="proof-meta"><strong>${PF_FMT.esc(p.proof_stage)}</strong><br>${PF_FMT.dateTimeID(p.created_at)}</div></details>`).join('')}
          </div>
          <h4 style="margin:10px 0 8px">Riwayat Titik GPS (${res.tracking_points.length})</h4>
          <div class="table-wrap" style="max-height:180px;overflow-y:auto">
            <table class="table">
              <thead><tr><th>Waktu</th><th>Koordinat</th><th>Akurasi</th><th>Sumber</th></tr></thead>
              <tbody>
                ${res.tracking_points.length === 0 ? '<tr><td colspan="4" class="hint">Belum ada titik GPS tercatat.</td></tr>' :
                  res.tracking_points.slice().reverse().map((t) => `<tr><td>${PF_FMT.dateTimeID(t.recorded_at)}</td><td class="mono">${t.lat}, ${t.lng}</td><td>${t.accuracy_m || '-'} m</td><td>${PF_FMT.esc(t.source)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        `,
        footerHtml: `
          ${s.qr_token_status !== 'REVOKED' && s.status !== 'SELESAI' ? '<button type="button" class="btn btn-danger" data-act="revoke">Cabut Token QR</button>' : ''}
          <button type="button" class="btn btn-outline" data-act="close">Tutup</button>
        `
      });
      m.body.querySelectorAll('.js-zoom').forEach((img) => img.addEventListener('click', () => PF_UI.previewImageModal(img.dataset.url, 'Foto Bukti Pengiriman')));
      m.footer.querySelector('[data-act="close"]').onclick = () => m.close();
      const rev = m.footer.querySelector('[data-act="revoke"]');
      if (rev) rev.onclick = async () => {
        const ok = await PF_UI.confirmModal({ title: 'Cabut Akses QR', message: 'Cabut akses driver pada tugas pengiriman ini? Driver tidak akan bisa mengirim pembaruan lagi.', confirmText: 'Ya, Cabut', danger: true });
        if (!ok) return;
        try {
          await PF_API.adminCall('admin.shipments.revokeQr', { shipment_id: s.shipment_id, reason: 'Dicabut manual dari panel armada' });
          PF_UI.toast('Token QR berhasil dicabut.', 'success');
          m.close();
          if (reload) reload();
        } catch (err) { PF_UI.toast(err.message, 'error'); }
      };
    } catch (err) { PF_UI.toast(err.message, 'error'); }
  },

  openOverrideModal(s, reload) {
    const m = PF_UI.openModal({
      title: `Edit Manual Pengiriman — ${s.invoice_no || s.shipment_id}`,
      bodyHtml: `
        <div class="alert alert-warn" style="margin-bottom:12px"><div>Gunakan bila driver mengalami kendala perangkat/jaringan. Setiap perubahan manual wajib disertai alasan dan dicatat ke Audit Log.</div></div>
        <div class="form-row">
          <div class="field"><label>Status Pengiriman</label>
            <select id="ovStatus" class="select">
              ${['DRIVER_DITUGASKAN', 'DALAM_PERJALANAN', 'SAMPAI_TUJUAN', 'BONGKAR_MUAT', 'SELESAI', 'DIBATALKAN'].map((st) => `<option value="${st}" ${s.status === st ? 'selected' : ''}>${PF_FMT.statusLabel(st)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Jumlah Aktual Diterima</label><input id="ovQty" class="input" value="${PF_FMT.esc(s.actual_qty_received || '')}"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Update Latitude (opsional)</label><input id="ovLat" class="input mono" placeholder="-7.55"></div>
          <div class="field"><label>Update Longitude (opsional)</label><input id="ovLng" class="input mono" placeholder="110.82"></div>
        </div>
        <div class="field"><label>Catatan Selisih / Kerusakan</label><input id="ovDisc" class="input" value="${PF_FMT.esc(s.discrepancy_notes || '')}"></div>
        <div class="field"><label>Unggah Foto Bukti Manual (opsional)</label><div id="ovPhoto"></div></div>
        <div class="field"><label>Alasan Perubahan Manual *</label><input id="ovReason" class="input" placeholder="Misal: HP driver mati / sinyal hilang di lokasi"></div>
      `,
      footerHtml: `<button type="button" class="btn btn-outline" data-act="cancel">Batal</button><button type="button" class="btn btn-primary" data-act="save">Simpan Perubahan</button>`
    });
    const up = PF_IMG.mountUploader(m.body.querySelector('#ovPhoto'));
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = async () => {
      const reason = m.body.querySelector('#ovReason').value.trim();
      if (!reason) { PF_UI.toast('Alasan perubahan manual wajib diisi.', 'error'); return; }
      const btn = m.footer.querySelector('[data-act="save"]');
      const photo = up.getValue();
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        await PF_API.adminCall('admin.shipments.override', {
          shipment_id: s.shipment_id,
          status: m.body.querySelector('#ovStatus').value,
          actual_qty_received: m.body.querySelector('#ovQty').value.trim(),
          discrepancy_notes: m.body.querySelector('#ovDisc').value.trim(),
          lat: m.body.querySelector('#ovLat').value.trim(),
          lng: m.body.querySelector('#ovLng').value.trim(),
          photoBase64: photo ? photo.dataUrl : '',
          photoMimeType: photo ? photo.mimeType : '',
          reason
        });
        PF_UI.toast('Data pengiriman diperbarui & tercatat di Audit Log.', 'success');
        m.close();
        if (reload) reload();
      } catch (err) { PF_UI.toast(err.message, 'error'); }
      finally { PF_UI.setBtnLoading(btn, false); }
    };
  },

  drawVehicles(body, reload) {
    body.innerHTML = `
      <div class="toolbar"><div class="toolbar-spacer"></div><button type="button" id="btnAddVhc" class="btn btn-primary">+ Tambah Kendaraan</button></div>
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Plat Nomor</th><th>Nama Armada</th><th>Jenis / Kapasitas</th><th>Driver Default</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${this.vehicles.length === 0 ? '<tr><td colspan="6"><div class="empty-state"><h3>Belum ada data kendaraan</h3></div></td></tr>' :
                this.vehicles.map((v) => `
                  <tr>
                    <td class="mono"><strong>${PF_FMT.esc(v.plate_number)}</strong></td>
                    <td>${PF_FMT.esc(v.vehicle_name)}</td>
                    <td>${PF_FMT.esc(v.vehicle_type)} ${v.capacity ? '• ' + PF_FMT.esc(v.capacity) : ''}</td>
                    <td>${PF_FMT.esc(v.default_driver_name || '-')} <div class="mono" style="font-size:0.75rem">${PF_FMT.esc(v.default_driver_phone || '')}</div></td>
                    <td>${v.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>'}</td>
                    <td><button type="button" class="btn btn-outline btn-sm js-ev" data-id="${PF_FMT.esc(v.vehicle_id)}">Edit</button></td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    body.querySelector('#btnAddVhc').onclick = () => this.openVehicleModal(null, reload);
    body.querySelectorAll('.js-ev').forEach((b) => b.onclick = () => {
      const v = this.vehicles.find((x) => x.vehicle_id === b.dataset.id);
      this.openVehicleModal(v, reload);
    });
  },

  openVehicleModal(v, reload) {
    const isEdit = Boolean(v);
    const m = PF_UI.openModal({
      title: isEdit ? 'Edit Kendaraan' : 'Tambah Kendaraan',
      bodyHtml: `
        <div class="form-row">
          <div class="field"><label>Plat Nomor *</label><input id="vPlate" class="input mono" value="${isEdit ? PF_FMT.esc(v.plate_number) : ''}" placeholder="AD 1234 XY"></div>
          <div class="field"><label>Nama Armada</label><input id="vName" class="input" value="${isEdit ? PF_FMT.esc(v.vehicle_name) : ''}" placeholder="Grand Max Box 1"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Jenis Kendaraan</label><input id="vType" class="input" value="${isEdit ? PF_FMT.esc(v.vehicle_type) : 'Pick-up'}"></div>
          <div class="field"><label>Kapasitas</label><input id="vCap" class="input" value="${isEdit ? PF_FMT.esc(v.capacity) : ''}" placeholder="Misal: 100 karung"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Driver Default (tanpa akun login)</label><input id="vDn" class="input" value="${isEdit ? PF_FMT.esc(v.default_driver_name) : ''}"></div>
          <div class="field"><label>WhatsApp Driver</label><input id="vDp" class="input mono" value="${isEdit ? PF_FMT.esc(v.default_driver_phone) : ''}"></div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-weight:600"><input id="vAct" type="checkbox" ${!isEdit || v.is_active ? 'checked' : ''}> Kendaraan aktif</label>
      `,
      footerHtml: `<button type="button" class="btn btn-outline" data-act="cancel">Batal</button><button type="button" class="btn btn-primary" data-act="save">Simpan</button>`
    });
    if (isEdit) PF_ADMIN.addDeleteButton(m, 'vehicle', v.vehicle_id, reload);
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = async () => {
      const btn = m.footer.querySelector('[data-act="save"]');
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        await PF_API.adminCall('admin.vehicles.save', {
          vehicle_id: isEdit ? v.vehicle_id : '',
          plate_number: m.body.querySelector('#vPlate').value.trim(),
          vehicle_name: m.body.querySelector('#vName').value.trim(),
          vehicle_type: m.body.querySelector('#vType').value.trim(),
          capacity: m.body.querySelector('#vCap').value.trim(),
          default_driver_name: m.body.querySelector('#vDn').value.trim(),
          default_driver_phone: m.body.querySelector('#vDp').value.trim(),
          is_active: m.body.querySelector('#vAct').checked
        });
        PF_UI.toast('Data kendaraan tersimpan.', 'success');
        m.close();
        reload();
      } catch (err) { PF_UI.toast(err.message, 'error'); }
      finally { PF_UI.setBtnLoading(btn, false); }
    };
  }
};
