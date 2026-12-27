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

  /* Indikator loading global, muncul bila proses lebih dari 0,25 detik */
  let pending = 0;
  let pill = null;
  let showTimer = null;
  function busy(delta) {
    pending += delta;
    if (pending > 0 && !showTimer && !pill) {
      showTimer = setTimeout(() => {
        showTimer = null;
        // Halaman/tombol sudah punya loading sendiri: jangan tambah lagi
        const own = Array.from(document.querySelectorAll('.loading-bar, .spinner'));
        if (own.some((el) => el.getClientRects().length)) return;
        pill = document.createElement('div');
        pill.className = 'no-print';
        pill.setAttribute('role', 'status');
        pill.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;background:#14532d;color:#fff;font-size:0.85rem;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none';
        pill.innerHTML = '<span class="spinner" style="width:16px;height:16px;animation:pf-spin .8s linear infinite"></span> Memuat...';
        document.body.appendChild(pill);
      }, 250);
    } else if (pending <= 0) {
      clearTimeout(showTimer);
      showTimer = null;
      if (pill) { pill.remove(); pill = null; }
    }
  }
  async function tracked(action, payload, opts) {
    busy(1);
    try { return await request(action, payload, opts); }
    finally { busy(-1); }
  }

  /* Cache data admin: tampil langsung dari simpanan, lalu diperbarui diam-diam */
  const CACHEABLE = /^admin\.(orders\.list|products\.list|invoices\.(list|detail)|stock\.overview|reports\.dashboard|audit\.list|settings\.list|vehicles\.list)$/;
  const LIVE = /(\.list|\.detail|\.overview|\.dashboard|adminMe)$/;
  const MAX_AGE = 60000;
  const cache = new Map();
  let generation = 0;
  const clearCache = () => { generation += 1; cache.clear(); };

  async function adminRequest(action, payload, opts) {
    if (!CACHEABLE.test(action)) {
      if (LIVE.test(action)) return tracked(action, payload, opts);
      // Aksi yang mengubah data: buang simpanan sebelum dan sesudahnya
      clearCache();
      try { return await tracked(action, payload, opts); }
      finally { clearCache(); }
    }
    const key = action + JSON.stringify(payload || {});
    const gen = generation;
    const store = (data) => {
      if (gen === generation) cache.set(key, { at: Date.now(), json: JSON.stringify(data) });
      return data;
    };
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < MAX_AGE) {
      request(action, payload, opts).then(store).catch(() => {});
      return JSON.parse(hit.json);
    }
    return store(await tracked(action, payload, opts));
  }

  return {
    clearCache,
    publicCall: (action, payload, opts) => tracked(action, payload, Object.assign({ role: 'public' }, opts)),
    adminCall: (action, payload, opts) => adminRequest(action, payload, Object.assign({ role: 'admin' }, opts)),
    customerCall: (action, payload, opts) => tracked(action, payload, Object.assign({ role: 'customer' }, opts)),
    driverCall: (action, payload, opts) => (action === 'driver.logLocation' ? request : tracked)(action, payload, Object.assign({ role: 'driver' }, opts)),
    request
  };
})();
