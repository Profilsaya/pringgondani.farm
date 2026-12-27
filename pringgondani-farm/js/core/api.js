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

  return {
    publicCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'public' }, opts)),
    adminCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'admin' }, opts)),
    customerCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'customer' }, opts)),
    driverCall: (action, payload, opts) => request(action, payload, Object.assign({ role: 'driver' }, opts)),
    request
  };
})();
