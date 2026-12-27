/**
 * PRINGGONDANI FARM — Konfigurasi Publik Frontend
 * CATATAN KEAMANAN: Jangan pernah menaruh password, API key rahasia, atau setup key di file ini.
 */
window.PF_CONFIG = {
  APP_NAME: 'PRINGGONDANI FARM',
  TAGLINE: 'Pupuk Organik Kohe Kambing Berkualitas',
  BUSINESS_WA: '6288802704987',
  TIMEZONE: 'Asia/Jakarta',
  CURRENCY: 'IDR',
  GPS_INTERVAL_MINUTES: 10,

  /**
   * Tempelkan URL Web App Google Apps Script hasil deploy (berakhiran /exec) di bawah ini.
   * Alternatif: Anda juga dapat mengaturnya melalui halaman Admin tanpa mengubah kode.
   */
  API_URL: 'https://script.google.com/macros/s/AKfycbwnr9ejTR_26CDpVd_E2LFa3t14iEETnop4I1IAwtfiXGqLGLk1udmrbGA9u-KiFD-r/exec',

  /**
   * Koordinat default peta Leaflet (Jawa Tengah / Indonesia) saat lokasi pengguna belum dipilih.
   */
  DEFAULT_MAP_CENTER: [-7.55, 110.82],
  DEFAULT_MAP_ZOOM: 10
};

/**
 * Mengambil API URL aktif (prioritas: konfigurasi file, lalu localStorage).
 */
window.PF_GET_API_URL = function () {
  const fromConfig = String(window.PF_CONFIG.API_URL || '').trim();
  if (fromConfig) return fromConfig;
  try {
    return String(localStorage.getItem('pf_api_url') || '').trim();
  } catch (e) {
    return '';
  }
};
