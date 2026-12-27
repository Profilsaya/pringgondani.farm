/**
 * PRINGGONDANI FARM — Renderer Nota Digital Profesional (dipakai bersama Admin & Customer)
 */
window.PF_INVOICE_VIEW = (function () {
  function buildHtml(inv, business) {
    const biz = business || {};
    const items = Array.isArray(inv.items) ? inv.items : [];
    const ship = inv.shipment || null;
    const rowsHtml = items.map((it, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${PF_FMT.esc(it.name)}</strong></td>
        <td class="num">${PF_FMT.num(it.qty)} ${PF_FMT.esc(it.unit)}</td>
        <td class="num">${PF_FMT.idr(it.unit_price)}</td>
        <td class="num">${PF_FMT.idr(it.subtotal)}</td>
      </tr>
    `).join('');

    const coordsText = (inv.dest_lat !== '' && inv.dest_lat !== null && inv.dest_lat !== undefined && inv.dest_lng !== '' && inv.dest_lng !== null && inv.dest_lng !== undefined)
      ? `${inv.dest_lat}, ${inv.dest_lng}`
      : '-';

    return `
      <div class="invoice-paper" id="printArea">
        <div class="inv-head">
          <div class="inv-brand">
            <img src="./assets/icons/icon-192.png" alt="Logo PRINGGONDANI FARM">
            <div>
              <h2>${PF_FMT.esc(biz.name || 'PRINGGONDANI FARM')}</h2>
              <p>${PF_FMT.esc(biz.address || 'Pupuk Organik Kohe Kambing Berkualitas')}</p>
              <p>WhatsApp: <span class="mono">${PF_FMT.esc(biz.wa || '6288802704987')}</span></p>
            </div>
          </div>
          <div class="inv-title-block">
            <div class="inv-label">NOTA PENJUALAN</div>
            <div class="inv-no">${PF_FMT.esc(inv.invoice_no)}</div>
            <div style="margin-top:4px">${PF_FMT.statusBadge(inv.payment_status)} ${inv.revision_no > 0 ? `<span class="badge badge-amber">Rev. ${inv.revision_no}</span>` : ''}</div>
            <div class="inv-barcode"><svg class="js-inv-barcode" data-code="${PF_FMT.esc(inv.barcode_value || inv.invoice_no)}"></svg></div>
          </div>
        </div>

        <div class="inv-meta-grid">
          <div class="inv-meta-box">
            <h4>Kepada / Penerima</h4>
            <div><strong>${PF_FMT.esc(inv.recipient_name)}</strong></div>
            <div>WhatsApp: <span class="mono">${PF_FMT.esc(inv.recipient_wa)}</span></div>
            <div style="margin-top:4px">${PF_FMT.esc(inv.delivery_address)}</div>
            <div style="font-size:0.78rem;color:#4b5563;margin-top:3px">Koordinat: <span class="mono">${PF_FMT.esc(coordsText)}</span></div>
          </div>
          <div class="inv-meta-box">
            <h4>Detail Nota & Pengiriman</h4>
            <div>Tanggal Nota: <strong>${PF_FMT.dateID(inv.invoice_date)}</strong></div>
            <div>Jadwal Kirim: <strong>${inv.scheduled_delivery_date ? PF_FMT.dateID(inv.scheduled_delivery_date) : 'Dikonfirmasi'}</strong></div>
            <div>Metode Bayar: <strong>${PF_FMT.esc(inv.payment_method)}</strong></div>
            ${ship ? `<div>Armada / Plat: <strong class="mono">${PF_FMT.esc(ship.plate_number_snapshot || ship.plate_number || '-')}</strong></div>` : ''}
            ${ship && ship.driver_name ? `<div>Petugas/Driver: <strong>${PF_FMT.esc(ship.driver_name)}</strong></div>` : ''}
          </div>
        </div>

        <table class="inv-table">
          <thead>
            <tr>
              <th style="width:38px">No</th>
              <th>Nama Produk</th>
              <th class="num">Jumlah</th>
              <th class="num">Harga Satuan</th>
              <th class="num">Subtotal</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="inv-bottom-grid">
          <div>
            <div class="inv-terbilang">Terbilang: ${PF_FMT.esc(inv.terbilang || PF_FMT.terbilang(inv.total_amount))}</div>
            ${biz.bank_info ? `<div style="font-size:0.82rem;color:#374151;margin-bottom:6px"><strong>Info Pembayaran:</strong><br>${PF_FMT.esc(biz.bank_info)}</div>` : ''}
            ${inv.payment_notes ? `<div style="font-size:0.82rem;color:#374151"><strong>Keterangan:</strong> ${PF_FMT.esc(inv.payment_notes)}</div>` : ''}
          </div>
          <div>
            <table class="inv-totals-table">
              <tr><td>Subtotal Produk</td><td>${PF_FMT.idr(inv.subtotal)}</td></tr>
              <tr><td>Biaya Transportasi</td><td>${PF_FMT.idr(inv.shipping_fee)}</td></tr>
              <tr><td>Biaya Tambahan</td><td>${PF_FMT.idr(inv.extra_fee)}</td></tr>
              ${Number(inv.discount) > 0 ? `<tr><td>Diskon</td><td>- ${PF_FMT.idr(inv.discount)}</td></tr>` : ''}
              <tr class="grand"><td>TOTAL</td><td>${PF_FMT.idr(inv.total_amount)}</td></tr>
              <tr><td>Nominal DP / Dibayar</td><td>${PF_FMT.idr(inv.dp_amount)}</td></tr>
              <tr><td><strong>Sisa Tagihan</strong></td><td><strong>${PF_FMT.idr(inv.remaining_balance)}</strong></td></tr>
            </table>
          </div>
        </div>

        <div class="inv-sign-row">
          <div>
            <div>Penerima,</div>
            <div class="inv-sign-space"></div>
            <div><strong>(${PF_FMT.esc(inv.recipient_name)})</strong></div>
          </div>
          <div>
            <div>Hormat Kami,</div>
            <div class="inv-sign-space"></div>
            <div><strong>${PF_FMT.esc(biz.name || 'PRINGGONDANI FARM')}</strong></div>
          </div>
        </div>
        <div class="inv-footer-note">${PF_FMT.esc(biz.footer_note || 'Dokumen nota digital resmi PRINGGONDANI FARM.')}</div>
      </div>
    `;
  }

  function hydrateBarcodes(container) {
    if (!container) return;
    container.querySelectorAll('.js-inv-barcode').forEach((svg) => {
      PF_BARCODE.renderCode128(svg, svg.dataset.code);
    });
  }

  function buildWhatsAppShareUrl(inv, trackingToken) {
    const waDigits = String(inv.recipient_wa || '').replace(/\D/g, '');
    const msg = [
      `Halo ${inv.recipient_name}, berikut rincian nota dari PRINGGONDANI FARM:`,
      `No. Nota: ${inv.invoice_no}`,
      `Tanggal: ${PF_FMT.dateID(inv.invoice_date)}`,
      `Total: ${PF_FMT.idr(inv.total_amount)}`,
      `DP/Dibayar: ${PF_FMT.idr(inv.dp_amount)}`,
      `Sisa Tagihan: ${PF_FMT.idr(inv.remaining_balance)}`,
      `Status Pembayaran: ${PF_FMT.statusLabel(inv.payment_status)}`,
      trackingToken ? `Token Lacak: ${trackingToken}` : '',
      'Terima kasih atas kepercayaan Anda.'
    ].filter(Boolean).join('\n');
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
  }

  async function downloadPdf(container, filename) {
    const target = container.querySelector('#printArea') || container;
    if (typeof window.html2pdf === 'function') {
      await window.html2pdf().set({
        margin: [8, 8, 8, 8],
        filename: filename || 'nota-pringgondani-farm.pdf',
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      }).from(target).save();
    } else {
      window.print();
    }
  }

  return { buildHtml, hydrateBarcodes, buildWhatsAppShareUrl, downloadPdf };
})();
