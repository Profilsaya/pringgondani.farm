/**
 * PRINGGONDANI FARM — Logika Portal Driver (QR Sekali Pakai, GPS 10 Menit + Fallback, Bukti Foto)
 */
document.addEventListener('DOMContentLoaded', () => {
  PF_UI.showApiSetupBannerIfNeeded();
  const scanView = document.getElementById('driverScanView');
  const taskView = document.getElementById('driverTaskView');
  const doneView = document.getElementById('driverDoneView');

  let scanner = null;
  let gpsTimer = null;
  let lastGpsAttempt = 0;
  let wakeLock = null;
  let currentTask = null;
  let lastGpsStatus = 'Menunggu izin GPS';
  let lastGpsClass = '';
  const GPS_QUEUE_KEY = 'pf_driver_gps_queue';

  /* ================= OFFLINE GPS QUEUE ================= */
  function readQueue() {
    try { return JSON.parse(localStorage.getItem(GPS_QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveQueue(q) {
    try { localStorage.setItem(GPS_QUEUE_KEY, JSON.stringify(q.slice(-50))); } catch (e) {}
  }
  async function flushGpsQueue() {
    if (!navigator.onLine || !PF_AUTH.getDriverToken()) return;
    const q = readQueue();
    if (!q.length) return;
    const remaining = [];
    for (const pt of q) {
      try {
        await PF_API.driverCall('driver.logLocation', pt);
      } catch (e) {
        if (e.code === 'TASK_CLOSED' || e.code === 'DRIVER_UNAUTHORIZED') { saveQueue([]); return; }
        remaining.push(pt);
      }
    }
    saveQueue(remaining);
  }

  /* ================= QR SCANNER ================= */
  async function stopScanner() {
    if (scanner) {
      try { await scanner.stop(); } catch (e) {}
      try { scanner.clear(); } catch (e) {}
      scanner = null;
    }
  }

  async function activateQrToken(rawToken) {
    const token = String(rawToken || '').trim();
    if (!token) return;
    await stopScanner();
    PF_UI.toast('Memvalidasi QR tugas ke server...', 'success', 2200);
    try {
      const res = await PF_API.publicCall('driver.activateQr', { qrToken: token });
      PF_AUTH.setDriverSession(res.driverSessionToken, res.task);
      currentTask = res.task;
      PF_UI.toast('QR valid! Tugas pengiriman diaktifkan.', 'success');
      renderTask();
    } catch (err) {
      PF_UI.toast(err.message, 'error', 5000);
    }
  }

  document.getElementById('btnStartCam').addEventListener('click', async () => {
    if (typeof Html5Qrcode === 'undefined') {
      PF_UI.toast('Library scanner QR belum termuat. Gunakan opsi unggah gambar QR.', 'error');
      return;
    }
    await stopScanner();
    scanner = new Html5Qrcode('qrReader');
    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => activateQrToken(decodedText),
        () => {}
      );
    } catch (err) {
      PF_UI.toast('Kamera tidak dapat diakses. Gunakan tombol Unggah Gambar QR.', 'warn', 4500);
    }
  });

  document.getElementById('qrFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file || typeof Html5Qrcode === 'undefined') return;
    await stopScanner();
    try {
      const fileScanner = new Html5Qrcode('qrReader');
      const decoded = await fileScanner.scanFile(file, true);
      activateQrToken(decoded);
    } catch (err) {
      PF_UI.toast('QR tidak terbaca dari gambar tersebut. Pastikan foto tajam dan terang.', 'error');
    }
  });

  document.getElementById('btnManualActivate').addEventListener('click', () => {
    activateQrToken(document.getElementById('qrManualToken').value.trim());
  });

  /* ================= GPS TRACKING (10 MENIT + FALLBACK) ================= */
  function readPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('GPS tidak didukung browser ini.'));
        return;
      }
      const ok = (pos) => resolve({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
        accuracy: Math.round(pos.coords.accuracy || 0),
        recordedAt: new Date().toISOString()
      });
      // Bila GPS akurat gagal, coba lagi dengan lokasi dari jaringan
      navigator.geolocation.getCurrentPosition(ok, (err) => {
        if (err.code === 1) { reject(new Error('Izin lokasi ditolak. Aktifkan di pengaturan browser.')); return; }
        navigator.geolocation.getCurrentPosition(ok,
          () => reject(new Error('Lokasi tidak didapat. Nyalakan GPS lalu coba di area terbuka.')),
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 });
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    });
  }

  function updateGpsIndicator(text, cls) {
    lastGpsStatus = text;
    lastGpsClass = cls || '';
    const dot = document.getElementById('drvGpsDot');
    const lbl = document.getElementById('drvGpsText');
    const net = document.getElementById('drvNetBadge');
    if (dot) dot.className = `gps-dot ${lastGpsClass}`;
    if (lbl) lbl.textContent = lastGpsStatus;
    if (net) {
      net.className = `badge ${navigator.onLine ? 'badge-green' : 'badge-red'}`;
      net.textContent = navigator.onLine ? 'ONLINE' : 'OFFLINE';
    }
  }

  async function sendGpsNow(source) {
    lastGpsAttempt = Date.now();
    try {
      const pos = await readPosition();
      const payload = Object.assign({}, pos, {
        source: source || 'AUTO_10M',
        connectionStatus: navigator.onLine ? 'ONLINE' : 'OFFLINE'
      });
      if (!navigator.onLine) {
        const q = readQueue();
        q.push(payload);
        saveQueue(q);
        updateGpsIndicator(`Offline — lokasi disimpan sementara (${q.length} antre)`, 'warn');
        return pos;
      }
      await PF_API.driverCall('driver.logLocation', payload);
      await flushGpsQueue();
      if (currentTask) {
        currentTask.last_lat = pos.lat;
        currentTask.last_lng = pos.lng;
        currentTask.last_location_at = pos.recordedAt;
        PF_AUTH.updateDriverTaskCache(currentTask);
      }
      updateGpsIndicator(`Terkirim ${PF_FMT.dateTimeID(pos.recordedAt)} (±${pos.accuracy} m)`, 'active');
      return pos;
    } catch (err) {
      if (err.code === 'TASK_CLOSED' || err.code === 'DRIVER_UNAUTHORIZED') {
        stopGpsLoop();
        PF_AUTH.clearDriverSession();
        PF_UI.toast(err.message, 'warn');
        showScanView();
        return null;
      }
      updateGpsIndicator(`Gagal GPS: ${err.message || 'Izin ditolak / sinyal lemah'}`, 'error');
      return null;
    }
  }

  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) {}
  }

  function startGpsLoop() {
    stopGpsLoop();
    if (!currentTask || currentTask.status === 'SELESAI') return;
    const intervalMin = Math.max(1, Number(currentTask.gps_interval_minutes) || 10);
    requestWakeLock();
    if (currentTask.status === 'DALAM_PERJALANAN' || currentTask.status === 'SAMPAI_TUJUAN') {
      sendGpsNow('AUTO_10M');
    }
    // Cek tiap 30 detik, supaya jadwal yang tertunda (tab sempat dibekukan) segera dikirim
    if (!lastGpsAttempt) lastGpsAttempt = Date.now();
    gpsTimer = setInterval(() => {
      if (Date.now() - lastGpsAttempt >= intervalMin * 60 * 1000) sendGpsNow('AUTO_10M');
    }, 30000);
  }

  function stopGpsLoop() {
    if (gpsTimer) { clearInterval(gpsTimer); gpsTimer = null; }
    if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && currentTask && currentTask.status === 'DALAM_PERJALANAN') {
      requestWakeLock();
      flushGpsQueue();
      sendGpsNow('AUTO_10M');
    }
  });
  window.addEventListener('online', () => { updateGpsIndicator(lastGpsStatus, lastGpsClass); flushGpsQueue(); });
  window.addEventListener('offline', () => updateGpsIndicator('Koneksi terputus — lokasi masuk antrean', 'warn'));

  /* ================= RENDER TAMPILAN TUGAS ================= */
  function showScanView() {
    stopGpsLoop();
    scanView.classList.remove('hidden');
    taskView.classList.add('hidden');
    doneView.classList.add('hidden');
  }

  function showDoneView() {
    stopGpsLoop();
    PF_AUTH.clearDriverSession();
    currentTask = null;
    scanView.classList.add('hidden');
    taskView.classList.add('hidden');
    doneView.classList.remove('hidden');
  }

  function renderTask() {
    scanView.classList.add('hidden');
    doneView.classList.add('hidden');
    taskView.classList.remove('hidden');
    const t = currentTask;
    const inv = t.invoice || {};
    const hasDest = inv.dest_lat !== null && inv.dest_lng !== null && inv.dest_lat !== undefined;
    const mapsUrl = hasDest ? PF_FMT.mapsDirUrl(inv.dest_lat, inv.dest_lng) : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.delivery_address || '')}`;
    const itemsList = (inv.items || []).map((i) => `<div>• <strong>${PF_FMT.esc(i.name)}</strong>: ${PF_FMT.num(i.qty)} ${PF_FMT.esc(i.unit)}</div>`).join('');

    taskView.innerHTML = `
      <div class="gps-status-card">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <span id="drvGpsDot" class="gps-dot ${lastGpsClass}"></span>
          <div style="min-width:0">
            <div style="font-size:0.82rem;font-weight:700">Tracking GPS (tiap ${t.gps_interval_minutes || 10} menit saat aktif)</div>
            <div id="drvGpsText" style="font-size:0.77rem;color:var(--pf-text-muted)">${PF_FMT.esc(t.last_location_at ? 'Terakhir: ' + PF_FMT.dateTimeID(t.last_location_at) : lastGpsStatus)}</div>
          </div>
        </div>
        <span id="drvNetBadge" class="badge ${navigator.onLine ? 'badge-green' : 'badge-red'}">${navigator.onLine ? 'ONLINE' : 'OFFLINE'}</span>
      </div>

      <div class="alert alert-warn" style="font-size:0.8rem">
        <div><strong>Catatan GPS Browser:</strong> Pengiriman lokasi otomatis berjalan optimal saat layar/tab ini tetap terbuka. Jika aplikasi diminimalkan/ditutup Android, tekan <em>Kirim Lokasi Manual</em> saat kembali membuka halaman.</div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title mono">${PF_FMT.esc(inv.invoice_no || t.shipment_id)}</h2>
          ${PF_FMT.statusBadge(t.status)}
        </div>
        <div class="card-body">
          <div class="driver-kv"><span>Penerima</span><strong>${PF_FMT.esc(inv.recipient_name || '-')}</strong></div>
          <div class="driver-kv"><span>WhatsApp</span><strong><a class="mono" href="https://wa.me/${PF_FMT.esc(inv.recipient_wa || '')}" target="_blank" rel="noopener">${PF_FMT.esc(inv.recipient_wa || '-')}</a></strong></div>
          <div class="driver-kv"><span>Armada / Plat</span><strong class="mono">${PF_FMT.esc(t.plate_number || '-')}</strong></div>
          <div class="driver-kv"><span>Barang</span><div style="text-align:right">${itemsList || '-'}</div></div>
          <div class="driver-kv" style="flex-direction:column;gap:4px">
            <span>Alamat Tujuan</span>
            <a href="${PF_FMT.esc(mapsUrl)}" target="_blank" rel="noopener" style="font-weight:700;text-align:left">${PF_FMT.esc(inv.delivery_address || '-')}</a>
            ${hasDest ? `<span class="mono" style="font-size:0.75rem;color:var(--pf-text-muted)">${inv.dest_lat}, ${inv.dest_lng}</span>` : ''}
          </div>
          ${t.delivery_notes ? `<div class="alert alert-info" style="margin-top:10px"><div><strong>Catatan:</strong> ${PF_FMT.esc(t.delivery_notes)}</div></div>` : ''}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px">
        <a href="${PF_FMT.esc(mapsUrl)}" target="_blank" rel="noopener" class="btn btn-soft driver-action-btn">NAVIGASI GOOGLE MAPS</a>
        <button type="button" id="btnManualGps" class="btn btn-outline driver-action-btn">UPDATE LOKASI MANUAL</button>

        ${t.status === 'DRIVER_DITUGASKAN' ? `<button type="button" id="btnStartDel" class="btn btn-primary driver-action-btn">MULAI PENGIRIMAN</button>` : ''}
        ${t.status === 'DALAM_PERJALANAN' ? `<button type="button" id="btnArrived" class="btn btn-emerald driver-action-btn">SUDAH SAMPAI (Foto Armada)</button>` : ''}
        ${t.status === 'SAMPAI_TUJUAN' ? `<button type="button" id="btnUnload" class="btn btn-amber driver-action-btn">SELESAI BONGKAR MUAT</button>` : ''}
        ${(t.status === 'BONGKAR_MUAT' || t.status === 'SAMPAI_TUJUAN') ? `<button type="button" id="btnComplete" class="btn btn-primary driver-action-btn">SELESAI PENGIRIMAN</button>` : ''}
      </div>

      ${(t.proofs && t.proofs.length) ? `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Bukti Foto Terunggah (${t.proofs.length})</h3></div>
          <div class="card-body"><div class="proof-grid">
            ${t.proofs.map((p) => `<div class="proof-card"><img src="${PF_FMT.esc(p.file_url)}" alt="${PF_FMT.esc(p.proof_stage)}"><div class="proof-meta">${PF_FMT.esc(p.proof_stage)}</div></div>`).join('')}
          </div></div>
        </div>
      ` : ''}
    `;

    document.getElementById('btnManualGps').onclick = async (e) => {
      const btn = e.currentTarget;
      PF_UI.setBtnLoading(btn, true, 'Mengambil GPS...');
      const pos = await sendGpsNow('MANUAL_DRIVER');
      PF_UI.setBtnLoading(btn, false);
      if (pos) PF_UI.toast(navigator.onLine ? 'Lokasi terkirim.' : 'Offline, lokasi disimpan dulu.', 'success');
      else PF_UI.toast(lastGpsStatus, 'error', 7000);
    };

    const btnStart = document.getElementById('btnStartDel');
    if (btnStart) btnStart.onclick = () => openPhotoStepModal({
      title: 'Mulai Pengiriman',
      hint: 'Ambil foto armada sebelum berangkat (opsional, disarankan).',
      actionLabel: 'Berangkat Sekarang',
      requirePhoto: false,
      onSubmit: async (photo) => {
        const pos = await readPosition().catch(() => ({}));
        const res = await PF_API.driverCall('driver.startDelivery', {
          lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy,
          photoBase64: photo ? photo.dataUrl : '', photoMimeType: photo ? photo.mimeType : ''
        });
        currentTask = res.task;
        PF_AUTH.updateDriverTaskCache(currentTask);
        PF_UI.toast('Pengiriman dimulai! GPS tracking aktif.', 'success');
        renderTask();
      }
    });

    const btnArrived = document.getElementById('btnArrived');
    if (btnArrived) btnArrived.onclick = () => openPhotoStepModal({
      title: 'Konfirmasi Sudah Sampai',
      hint: 'Ambil foto armada yang tiba di lokasi tujuan.',
      actionLabel: 'Simpan Status Sampai',
      requirePhoto: true,
      onSubmit: async (photo) => {
        const pos = await readPosition().catch(() => ({}));
        const res = await PF_API.driverCall('driver.markArrived', {
          lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy,
          photoBase64: photo ? photo.dataUrl : '', photoMimeType: photo ? photo.mimeType : ''
        });
        currentTask = res.task;
        PF_AUTH.updateDriverTaskCache(currentTask);
        PF_UI.toast('Status tiba & foto armada tersimpan.', 'success');
        renderTask();
      }
    });

    const btnUnload = document.getElementById('btnUnload');
    if (btnUnload) btnUnload.onclick = () => openUnloadModal();

    const btnComplete = document.getElementById('btnComplete');
    if (btnComplete) btnComplete.onclick = () => openPhotoStepModal({
      title: 'Selesai Pengiriman',
      hint: 'Foto bukti akhir penyerahan barang. Setelah selesai, token QR akan langsung dinonaktifkan.',
      actionLabel: 'Selesaikan Pengiriman',
      requirePhoto: false,
      onSubmit: async (photo) => {
        const ok = await PF_UI.confirmModal({
          title: 'Konfirmasi Selesai',
          message: 'Akhiri tugas pengiriman ini? Akses perangkat ini akan langsung dicabut setelah tersimpan.',
          confirmText: 'Ya, Selesai'
        });
        if (!ok) return;
        const pos = await readPosition().catch(() => ({}));
        await PF_API.driverCall('driver.completeDelivery', {
          lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy,
          photoBase64: photo ? photo.dataUrl : '', photoMimeType: photo ? photo.mimeType : ''
        });
        PF_UI.toast('Pengiriman selesai!', 'success');
        showDoneView();
      }
    });

    startGpsLoop();
  }

  function openPhotoStepModal(opts) {
    const m = PF_UI.openModal({
      title: opts.title,
      bodyHtml: `<p style="font-size:0.88rem;color:var(--pf-text-2);margin-bottom:12px">${PF_FMT.esc(opts.hint)}</p><div id="drvPhotoMount"></div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-act="cancel">Batal</button><button type="button" class="btn btn-primary" data-act="go">${PF_FMT.esc(opts.actionLabel)}</button>`
    });
    const up = PF_IMG.mountUploader(m.body.querySelector('#drvPhotoMount'), { compressOptions: { maxDim: 1440, quality: 0.84 } });
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="go"]').onclick = async () => {
      const photo = up.getValue();
      if (opts.requirePhoto && !photo) { PF_UI.toast('Ambil atau pilih foto bukti terlebih dahulu.', 'error'); return; }
      const btn = m.footer.querySelector('[data-act="go"]');
      PF_UI.setBtnLoading(btn, true, 'Mengunggah...');
      try {
        await opts.onSubmit(photo);
        m.close();
      } catch (err) {
        PF_UI.toast(err.message, 'error');
      } finally {
        PF_UI.setBtnLoading(btn, false);
      }
    };
  }

  function openUnloadModal() {
    const m = PF_UI.openModal({
      title: 'Bongkar Muat & Catatan Barang',
      bodyHtml: `
        <div class="field"><label>Foto Barang Setelah Dibongkar *</label><div id="unlPhoto"></div></div>
        <div class="field"><label>Jumlah Aktual Diterima</label><input id="unlQty" class="input" placeholder="Contoh: 50 karung (lengkap)"></div>
        <div class="field"><label>Catatan Selisih (jika ada)</label><textarea id="unlDisc" class="textarea" placeholder="Kosongkan bila sesuai nota"></textarea></div>
        <div class="field"><label>Keterangan Kerusakan (jika ada)</label><textarea id="unlDmg" class="textarea" placeholder="Contoh: 1 karung sobek di sudut"></textarea></div>
      `,
      footerHtml: `<button type="button" class="btn btn-outline" data-act="cancel">Batal</button><button type="button" class="btn btn-amber" data-act="save">Simpan Bongkar Muat</button>`
    });
    const up = PF_IMG.mountUploader(m.body.querySelector('#unlPhoto'), { compressOptions: { maxDim: 1440, quality: 0.85 } });
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = async () => {
      const photo = up.getValue();
      if (!photo) { PF_UI.toast('Foto barang setelah dibongkar wajib diunggah.', 'error'); return; }
      const btn = m.footer.querySelector('[data-act="save"]');
      PF_UI.setBtnLoading(btn, true, 'Menyimpan...');
      try {
        const pos = await readPosition().catch(() => ({}));
        const res = await PF_API.driverCall('driver.completeUnloading', {
          lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy,
          photoBase64: photo.dataUrl, photoMimeType: photo.mimeType,
          actualQtyReceived: m.body.querySelector('#unlQty').value.trim(),
          discrepancyNotes: m.body.querySelector('#unlDisc').value.trim(),
          damageNotes: m.body.querySelector('#unlDmg').value.trim()
        });
        currentTask = res.task;
        PF_AUTH.updateDriverTaskCache(currentTask);
        PF_UI.toast('Data bongkar muat tersimpan.', 'success');
        m.close();
        renderTask();
      } catch (err) {
        PF_UI.toast(err.message, 'error');
      } finally {
        PF_UI.setBtnLoading(btn, false);
      }
    };
  }

  document.getElementById('btnScanNextTask').onclick = () => showScanView();

  // Pulihkan sesi tugas aktif bila perangkat sebelumnya sudah memindai QR
  (async () => {
    if (PF_AUTH.getDriverToken() && window.PF_GET_API_URL()) {
      try {
        const res = await PF_API.driverCall('driver.task');
        currentTask = res.task;
        PF_AUTH.updateDriverTaskCache(currentTask);
        renderTask();
      } catch (err) {
        if (err.code === 'TASK_CLOSED' || err.code === 'DRIVER_UNAUTHORIZED' || err.code === 'DRIVER_SESSION_EXPIRED') {
          PF_AUTH.clearDriverSession();
          showScanView();
        } else if (PF_AUTH.getDriverTaskCache()) {
          currentTask = PF_AUTH.getDriverTaskCache();
          renderTask();
        }
      }
    }
  })();
});
