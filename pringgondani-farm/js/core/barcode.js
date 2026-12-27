/**
 * PRINGGONDANI FARM — Utilitas Barcode Code 128 (1D untuk Nomor Nota / Resi)
 * TIDAK dipakai untuk token akses tugas driver (itu menggunakan QR Code).
 */
window.PF_BARCODE = (function () {
  function renderCode128(svgEl, value, opts) {
    if (!svgEl || !value) return;
    if (typeof window.JsBarcode === 'function') {
      window.JsBarcode(svgEl, String(value), Object.assign({
        format: 'CODE128',
        lineColor: '#111827',
        width: 1.65,
        height: 44,
        displayValue: true,
        fontSize: 11,
        font: 'monospace',
        margin: 2
      }, opts || {}));
    } else {
      svgEl.setAttribute('aria-label', 'Barcode Code 128: ' + value);
    }
  }
  return { renderCode128 };
})();
