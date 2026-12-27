/**
 * PRINGGONDANI FARM — Utilitas QR Code (khusus aktivasi satu kali tugas driver)
 */
window.PF_QR = (function () {
  function renderQr(containerEl, text, size) {
    if (!containerEl || !text) return;
    containerEl.innerHTML = '';
    const sz = size || 220;
    if (typeof window.QRCode === 'function') {
      new window.QRCode(containerEl, {
        text: String(text),
        width: sz,
        height: sz,
        colorDark: '#0c2f1a',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      containerEl.innerHTML = `<div class="alert alert-warn">Library QRCode belum termuat. Salin token: <code class="mono">${PF_FMT.esc(text)}</code></div>`;
    }
  }

  return { renderQr };
})();
