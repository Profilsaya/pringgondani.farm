/**
 * PRINGGONDANI FARM — Pelacakan Pesanan, Peta GPS Aktual, Bukti Foto & Nota Digital Customer
 */
document.addEventListener('DOMContentLoaded', () => {
  PF_UI.showApiSetupBannerIfNeeded();
  const form = document.getElementById('trackForm');
  const resultEl = document.getElementById('trackResult');
  const codeInp = document.getElementById('trCode');
  const tokenInp = document.getElementById('trToken');
  let trackMap = null;

  // Tampilkan shortcut pesanan terbaru dari perangkat ini
  const recents = PF_AUTH.getRecentOrderTokens();
  const chipsEl = document.getElementById('recentOrderChips');
  if (recents.length) {
    chipsEl.innerHTML = '<span style="font-size:0.78rem;color:var(--pf-text-muted);align-self:center">Pesanan di perangkat ini:</span>' +
      recents.slice(0, 5).map((r) => `<button type="button" class="chip" style="padding:4px 10px;font-size:0.78rem" data-code="${PF_FMT.esc(r.order_no)}" data-tok="${PF_FMT.esc(r.tracking_token)}">${PF_FMT.esc(r.order_no)}</button>`).join('');
    chipsEl.querySelectorAll('button').forEach((b) => b.onclick = () => {
      codeInp.value = b.dataset.code;
      tokenInp.value = b.dataset.tok;
      lookup();
    });
  }

  const STEPS = [
    'PESANAN_DITERIMA',
    'MENUNGGU_KONFIRMASI',
    'NOTA_DIKONFIRMASI',
    'MENUNGGU_PENGIRIMAN',
    'DRIVER_DITUGASKAN',
    'DALAM_PERJALANAN',
    'SAMPAI_TUJUAN',
    'BONGKAR_MUAT',
    'SELESAI'
  ];

  async function lookup() {
    const code = codeInp.value.trim();
    if (!code) return;
    const btn = document.getElementById('btnTrackSubmit');
    PF_UI.setBtnLoading(btn, true, 'Mencari...');
    resultEl.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Mengambil status transaksi...</div>';
    try {
      const data = await PF_API.customerCall('track.lookup', {
        code,
        trackingToken: tokenInp.value.trim()
      });
      renderResult(data);
    } catch (err) {
      const old = !tokenInp.value.trim() && /token/i.test(err.message);
      resultEl.innerHTML = `<div class="alert alert-error">${PF_FMT.esc(err.message)}${old ? '<br><strong>Server Apps Script masih versi lama. Admin perlu Deploy > New version.</strong>' : ''}</div>`;
    } finally {
      PF_UI.setBtnLoading(btn, false);
    }
  }

  function renderResult(data) {
    const ord = data.order;
    const cancelled = ord.status === 'DIBATALKAN' || (data.invoice && data.invoice.status === 'DIBATALKAN');
    const inv = cancelled ? null : data.invoice;
    const sh = data.shipment;
    const pts = data.tracking_points || [];
    const proofs = data.proofs || [];
    const currentIdx = STEPS.indexOf(ord.status);

    const timelineHtml = STEPS.map((st, idx) => {
      const cls = currentIdx === -1 ? '' : (idx < currentIdx ? 'done' : (idx === currentIdx ? 'current' : ''));
      return `
        <div class="timeline-step ${cls}">
          <div class="timeline-dot">${idx < currentIdx ? '✓' : (idx + 1)}</div>
          <div><div class="timeline-label">${PF_FMT.statusLabel(st)}</div></div>
        </div>
      `;
    }).join('');

    const showMap = sh && (pts.length > 0 || (ord.dest_lat !== null && ord.dest_lng !== null));
    const isStale = sh && sh.last_location_at && sh.status !== 'SELESAI' &&
      ((Date.now() - new Date(sh.last_location_at).getTime()) / 60000 > (sh.stale_minutes_threshold || 15));

    resultEl.innerHTML = `
      <div class="checkout-grid no-print" style="margin-top:0">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Status: ${PF_FMT.esc(inv ? inv.invoice_no : ord.order_no)}</h2>
            ${PF_FMT.statusBadge(ord.status)}
          </div>
          <div class="card-body">
            <div style="margin-bottom:14px;font-size:0.9rem">
              <div><strong>Penerima:</strong> ${PF_FMT.esc(ord.customer_name)}</div>
              <div><strong>Alamat:</strong> ${PF_FMT.esc(ord.delivery_address)}</div>
              ${sh ? `<div><strong>Armada:</strong> <span class="mono">${PF_FMT.esc(sh.plate_number)}</span> ${sh.driver_name ? '• ' + PF_FMT.esc(sh.driver_name) : ''}</div>` : ''}
              ${sh && sh.arrived_at ? `<div><strong>Waktu Tiba:</strong> ${PF_FMT.dateTimeID(sh.arrived_at)}</div>` : ''}
              ${sh && sh.completed_at ? `<div><strong>Waktu Selesai:</strong> ${PF_FMT.dateTimeID(sh.completed_at)}</div>` : ''}
            </div>
            ${sh && (sh.actual_qty_received || sh.discrepancy_notes || sh.damage_notes) ? `
              <div class="alert alert-warn" style="margin-bottom:14px">
                <div>
                  ${sh.actual_qty_received ? `<div><strong>Jumlah Aktual Diterima:</strong> ${PF_FMT.esc(sh.actual_qty_received)}</div>` : ''}
                  ${sh.discrepancy_notes ? `<div><strong>Catatan Selisih:</strong> ${PF_FMT.esc(sh.discrepancy_notes)}</div>` : ''}
                  ${sh.damage_notes ? `<div><strong>Keterangan Kerusakan:</strong> ${PF_FMT.esc(sh.damage_notes)}</div>` : ''}
                </div>
              </div>
            ` : ''}
            <h3 style="font-size:0.95rem;margin-bottom:10px">Riwayat Tahapan</h3>
            <div class="timeline">${timelineHtml}</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px">
          ${showMap ? `
            <div class="card">
              <div class="card-header">
                <h2 class="card-title">Peta Posisi Armada</h2>
                <button type="button" id="btnRefreshTrack" class="btn btn-soft btn-sm">Segarkan</button>
              </div>
              <div class="card-body" style="padding:12px">
                ${isStale ? '<div class="alert alert-warn" style="margin-bottom:10px"><div>Lokasi terakhir driver sudah tidak diperbarui sementara waktu (kendala sinyal / halaman diminimalkan).</div></div>' : ''}
                <div id="custTrackMap" class="map-box"></div>
                <div style="font-size:0.78rem;color:var(--pf-text-muted);margin-top:8px">
                  Update terakhir: <strong>${sh.last_location_at ? PF_FMT.dateTimeID(sh.last_location_at) + ' (' + PF_FMT.minutesAgoText(sh.last_location_at) + ')' : 'Belum ada titik GPS'}</strong>.
                  Garis menghubungkan titik GPS yang benar-benar tercatat (bukan klaim rute jalan otomatis).
                </div>
              </div>
            </div>
          ` : ''}

          <div class="card">
            <div class="card-header"><h2 class="card-title">Foto Bukti Pengiriman (${proofs.length})</h2></div>
            <div class="card-body">
              ${proofs.length === 0 ? '<p class="hint">Belum ada foto bukti pengiriman yang diunggah.</p>' : `
                <div class="proof-grid">
                  ${proofs.map((p) => `
                    <details class="proof-card"><summary style="cursor:pointer;padding:10px;font-weight:700">${PF_FMT.esc(p.proof_stage)} (lihat foto)</summary>
                      <img loading="lazy" src="${PF_FMT.esc(p.file_url)}" alt="${PF_FMT.esc(p.proof_stage)}" class="js-zoom" data-url="${PF_FMT.esc(p.file_url)}">
                      <div class="proof-meta"><strong>${PF_FMT.esc(p.proof_stage)}</strong><br>${PF_FMT.dateTimeID(p.created_at)}</div>
                    </details>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        </div>
      </div>

      ${inv ? `
        <div class="card" style="margin-bottom:40px">
          <div class="card-header no-print">
            <h2 class="card-title">Nota Digital Resmi (${PF_FMT.esc(inv.invoice_no)})</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-soft btn-sm" href="${PF_INVOICE_VIEW.buildWhatsAppShareUrl(inv, tokenInp.value.trim())}" target="_blank" rel="noopener">Kirim WhatsApp</a>
              <button type="button" id="btnPrintInv" class="btn btn-outline btn-sm">Cetak</button>
              <button type="button" id="btnPdfInv" class="btn btn-primary btn-sm">Unduh PDF</button>
            </div>
          </div>
          <div class="card-body" id="custInvoiceMount">${PF_INVOICE_VIEW.buildHtml(inv, data.business)}</div>
        </div>
      ` : '<div class="alert alert-info no-print" style="margin-bottom:40px"><div>Nota digital akan muncul di sini setelah dikonfirmasi oleh admin PRINGGONDANI FARM.</div></div>'}
    `;

    resultEl.querySelectorAll('.js-zoom').forEach((img) => img.onclick = () => PF_UI.previewImageModal(img.dataset.url, 'Foto Bukti Pengiriman'));
    const refBtn = document.getElementById('btnRefreshTrack');
    if (refBtn) refBtn.onclick = lookup;

    if (inv) {
      const mount = document.getElementById('custInvoiceMount');
      PF_INVOICE_VIEW.hydrateBarcodes(mount);
      document.getElementById('btnPrintInv').onclick = () => window.print();
      document.getElementById('btnPdfInv').onclick = async (e) => {
        PF_UI.setBtnLoading(e.currentTarget, true, 'PDF...');
        try { await PF_INVOICE_VIEW.downloadPdf(mount, `${inv.invoice_no}.pdf`); }
        finally { PF_UI.setBtnLoading(e.currentTarget, false); }
      };
    }

    if (showMap && typeof L !== 'undefined') {
      if (trackMap) { try { trackMap.remove(); } catch (e) {} }
      trackMap = L.map('custTrackMap').setView(window.PF_CONFIG.DEFAULT_MAP_CENTER, 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(trackMap);

      const bounds = [];
      if (ord.dest_lat !== null && ord.dest_lng !== null) {
        L.marker([ord.dest_lat, ord.dest_lng]).addTo(trackMap).bindPopup(`<strong>Tujuan Pengiriman</strong><br>${PF_FMT.esc(ord.customer_name)}`);
        bounds.push([ord.dest_lat, ord.dest_lng]);
      }
      if (pts.length > 0) {
        const latlngs = pts.map((p) => [p.lat, p.lng]);
        L.polyline(latlngs, { color: '#15803d', weight: 4, dashArray: '6,6' }).addTo(trackMap);
        const last = pts[pts.length - 1];
        L.circleMarker([last.lat, last.lng], { radius: 9, color: '#ffffff', weight: 2, fillColor: '#16a34a', fillOpacity: 1 })
          .addTo(trackMap)
          .bindPopup(`<strong>Posisi Terakhir Armada</strong><br>${PF_FMT.dateTimeID(last.recorded_at)}`);
        latlngs.forEach((ll) => bounds.push(ll));
      }
      if (bounds.length) trackMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); lookup(); });

  const params = new URLSearchParams(location.search);
  if (params.get('code')) {
    codeInp.value = params.get('code');
    if (params.get('token')) tokenInp.value = params.get('token');
    lookup();
  }
});
