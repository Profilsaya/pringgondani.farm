/**
 * PRINGGONDANI FARM — Client API Fetch Wrapper (CORS-safe untuk Google Apps Script)
 * Menggunakan Content-Type text/plain agar browser tidak mengirim OPTIONS preflight ke GAS.
 */
window.PF_API = (function () {
  async function request(action, payload, opts) {
    const options = opts || {};
    const apiUrl = window.PF_GET_API_URL();
    if (!apiUrl) {
      const err = new Error('URL Backend Google Apps Script belum dikonfigurasi. Atur melalui js/config.js atau tombol Konfigurasi API di halaman Admin.');
      err.code = 'API_NOT_CONFIGURED';
      throw err;
    }

    const body = Object.assign({ action }, payload || {});
    if (options.token) {
      body.authToken = options.token;
    } else if (options.role === 'admin' && window.PF_AUTH) {
      const t = window.PF_AUTH.getAdminToken();
      if (t) body.authToken = t;
    } else if (options.role === 'customer' && window.PF_AUTH) {
      const t = window.PF_AUTH.getCustomerToken();
      if (t) body.authToken = t;
    } else if (options.role === 'driver' && window.PF_AUTH) {
      const t = window.PF_AUTH.getDriverToken();
      if (t) body.driverSessionToken = t;
    }

    const timeoutMs = options.timeoutMs || 35000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        redirect: 'follow',
        signal: controller.signal
      });
      clearTimeout(timer);

      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch (e) {
        const parseErr = new Error('Respons server bukan JSON yang valid. Pastikan Web App GAS di-deploy dengan akses "Anyone".');
        parseErr.code = 'INVALID_RESPONSE';
        throw parseErr;
      }

      if (!json.ok) {
        const errInfo = json.error || {};
        const appErr = new Error(errInfo.message || 'Permintaan gagal diproses server.');
        appErr.code = errInfo.code || 'APP_ERROR';
        appErr.status = errInfo.status || 400;
        throw appErr;
      }
      return json.data;
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        const tErr = new Error('Koneksi ke server melewati batas waktu. Periksa jaringan internet dan coba lagi.');
        tErr.code = 'TIMEOUT';
        throw tErr;
      }
      if (!navigator.onLine) {
        const offErr = new Error('Perangkat sedang offline. Periksa koneksi internet Anda.');
        offErr.code = 'OFFLINE';
        throw offErr;
      }
      throw err;
    }
  }

  /* Data admin disimpan selama sesi: tampil langsung, lalu diperbarui diam-diam */
  const CACHEABLE = /^admin\.(orders\.list|products\.list|invoices\.(list|detail)|stock\.overview|reports\.dashboard|audit\.list|settings\.list|vehicles\.list|shipments\.list)$/;
  const READ_ONLY = /(\.list|\.detail|\.overview|\.dashboard|adminMe)$/;
  const DETAIL_MAX_AGE = 60000;
  const cache = new Map();
  const inflight = new Map();
  let generation = 0;
  let prefetchTimer = null;
  const STORE = 'pf_admin_cache';
  try { JSON.parse(localStorage.getItem(STORE) || '[]').forEach(([k, v]) => cache.set(k, v)); } catch (e) {}
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify([...cache])); } catch (e) {} };
  const clearCache = () => { generation += 1; cache.clear(); inflight.clear(); try { localStorage.removeItem(STORE); } catch (e) {} };

  function fetchAndStore(key, action, payload, opts) {
    if (inflight.has(key)) return inflight.get(key);
    const gen = generation;
    const job = request(action, payload, opts).then((data) => {
      if (gen === generation) { cache.set(key, { at: Date.now(), json: JSON.stringify(data) }); persist(); }
      return data;
    }).finally(() => { if (inflight.get(key) === job) inflight.delete(key); });
    inflight.set(key, job);
    return job;
  }

  async function adminRequest(action, payload, opts) {
    if (!CACHEABLE.test(action)) {
      if (READ_ONLY.test(action)) return request(action, payload, opts);
      // Aksi yang mengubah data: buang simpanan, lalu muat ulang di belakang layar
      clearCache();
      try { return await request(action, payload, opts); }
      finally {
        clearCache();
        if (action !== 'auth.adminLogout') schedulePrefetch();
      }
    }
    const key = action + JSON.stringify(payload || {});
    const hit = cache.get(key);
    if (hit && (!/\.detail$/.test(action) || Date.now() - hit.at < DETAIL_MAX_AGE)) {
      if (Date.now() - hit.at > 10000) fetchAndStore(key, action, payload, opts).catch(() => {});
      return JSON.parse(hit.json);
    }
    return fetchAndStore(key, action, payload, opts);
  }

  // Parameter harus sama dengan tampilan awal tiap menu
  const PREFETCH = [
    ['admin.orders.list', { q: '', status: '', dateFrom: '', dateTo: '' }],
    ['admin.invoices.list', { q: '', paymentStatus: '' }],
    ['admin.products.list'],
    ['admin.stock.overview', { productId: '', dateFrom: '', dateTo: '', q: '' }],
    ['admin.shipments.list'],
    ['admin.vehicles.list'],
    ['admin.reports.dashboard', { dateFrom: '', dateTo: '' }]
  ];
  async function prefetch() {
    const gen = generation;
    for (const [action, payload] of PREFETCH) {
      if (gen !== generation || !window.PF_AUTH.getAdminToken()) return;
      try { await adminRequest(action, payload, { role: 'admin' }); } catch (e) {}
    }
  }
  function schedulePrefetch() {
    clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(() => (inflight.size ? schedulePrefetch() : prefetch()), 12000);
  }

  return {
    clearCache,
    prefetch,
    publicCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'public' }, opts)),
    adminCall: (action, payload, opts) => adminRequest(action, payload, Object.assign({ role: 'admin' }, opts)),
    customerCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'customer' }, opts)),
    driverCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'driver' }, opts)),
    request
  };
})();
