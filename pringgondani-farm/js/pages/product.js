/**
 * PRINGGONDANI FARM — Halaman Detail Produk
 */
document.addEventListener('DOMContentLoaded', async () => {
  PF_UI.showApiSetupBannerIfNeeded();
  const wrap = document.getElementById('productDetailWrap');
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (!id) {
    wrap.innerHTML = '<div class="empty-state"><h3>Produk tidak dipilih</h3><a href="./index.html" class="btn btn-primary" style="margin-top:10px">Kembali ke Katalog</a></div>';
    return;
  }

  try {
    const p = await PF_API.publicCall('products.detail', { productId: id });
    document.title = `${p.name} — PRINGGONDANI FARM`;
    const isOut = Number(p.stock_available) <= 0;
    wrap.innerHTML = `
      <div class="product-detail-grid">
        <div class="product-detail-img">
          <img src="${PF_FMT.esc(p.image_url || './assets/img/kohe-glondongan.jpg')}" alt="${PF_FMT.esc(p.name)}" onerror="this.src='./assets/img/kohe-glondongan.jpg'">
        </div>
        <div class="card">
          <div class="card-body">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
              <span class="badge badge-gray">${PF_FMT.esc(p.category)}</span>
              ${isOut ? '<span class="badge badge-amber">HABIS • PRE-ORDER</span>' : '<span class="badge badge-green">TERSEDIA</span>'}
            </div>
            <h1 style="font-size:1.6rem;font-weight:800;margin-bottom:8px">${PF_FMT.esc(p.name)}</h1>
            <div style="margin-bottom:14px">
              <span style="font-size:1.75rem;font-weight:800;color:var(--pf-green-900)">${PF_FMT.idr(p.price)}</span>
              <span style="color:var(--pf-text-muted)">/ ${PF_FMT.esc(p.unit)}</span>
            </div>
            <div class="alert ${isOut ? 'alert-warn' : 'alert-ok'}" style="margin-bottom:16px">
              <div>${isOut ? 'Stok saat ini sedang habis. Anda tetap dapat melakukan <strong>PRE-ORDER</strong> dan admin akan mengonfirmasi jadwal pengiriman.' : `Stok tersedia: <strong>${PF_FMT.num(p.stock_available)} ${PF_FMT.esc(p.unit)}</strong>. Stok akan dikurangi otomatis saat admin mengonfirmasi nota.`}</div>
            </div>
            <p style="color:var(--pf-text-2);margin-bottom:20px;white-space:pre-line">${PF_FMT.esc(p.description)}</p>
            <div class="field">
              <label>Jumlah Pembelian (${PF_FMT.esc(p.unit)})</label>
              <div class="qty-stepper">
                <button type="button" id="qDec">−</button>
                <input type="number" id="qVal" value="1" min="1">
                <button type="button" id="qInc">+</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px">
              <button type="button" id="btnAdd" class="btn btn-soft btn-lg">+ Keranjang</button>
              <button type="button" id="btnBuy" class="btn ${isOut ? 'btn-amber' : 'btn-primary'} btn-lg">${isOut ? 'Pre-Order Sekarang' : 'Beli Sekarang'}</button>
            </div>
          </div>
        </div>
      </div>
    `;
    const qVal = document.getElementById('qVal');
    document.getElementById('qDec').onclick = () => { qVal.value = Math.max(1, Number(qVal.value) - 1); };
    document.getElementById('qInc').onclick = () => { qVal.value = Math.max(1, Number(qVal.value) + 1); };
    document.getElementById('btnAdd').onclick = () => {
      PF_AUTH.addToCart(p, Number(qVal.value) || 1);
      PF_UI.toast(`${qVal.value} ${p.unit} "${p.name}" ditambahkan ke keranjang.`, 'success');
    };
    document.getElementById('btnBuy').onclick = () => {
      PF_AUTH.addToCart(p, Number(qVal.value) || 1);
      location.href = './checkout.html';
    };
  } catch (err) {
    wrap.innerHTML = `<div class="alert alert-error" style="margin-top:20px">${PF_FMT.esc(err.message)}</div>`;
  }
});
