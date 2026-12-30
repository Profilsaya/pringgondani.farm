/**
 * PRINGGONDANI FARM — Halaman Utama Marketplace Customer
 */
document.addEventListener('DOMContentLoaded', () => {
  PF_UI.showApiSetupBannerIfNeeded();
  let allProducts = [];
  let activeCategory = '';

  const grid = document.getElementById('catalogGrid');
  const chips = document.getElementById('catChips');
  const searchInp = document.getElementById('catalogSearch');

  // Drawer Keranjang
  const drawerBackdrop = document.getElementById('cartDrawerBackdrop');
  const renderCartDrawer = () => {
    const cart = PF_AUTH.getCart();
    const body = document.getElementById('cartDrawerBody');
    const subEl = document.getElementById('cartDrawerSub');
    const coLink = document.getElementById('cartCheckoutLink');
    if (!cart.length) {
      body.innerHTML = '<div class="empty-state"><h3>Keranjang kosong</h3><p>Tambahkan pupuk kohe kambing dari katalog.</p></div>';
      subEl.textContent = 'Rp 0';
      coLink.classList.add('disabled');
      coLink.style.pointerEvents = 'none';
      coLink.style.opacity = '0.5';
      return;
    }
    coLink.classList.remove('disabled');
    coLink.style.pointerEvents = '';
    coLink.style.opacity = '';
    let sub = 0;
    body.innerHTML = cart.map((it) => {
      const line = (Number(it.price) || 0) * (Number(it.qty) || 0);
      sub += line;
      return `
        <div class="cart-item">
          <img src="${PF_FMT.esc(it.image_url || './assets/img/kohe-glondongan.jpg')}" alt="${PF_FMT.esc(it.name)}" onerror="this.src='./assets/img/kohe-glondongan.jpg'">
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:0.9rem">${PF_FMT.esc(it.name)}</div>
            <div style="font-size:0.8rem;color:var(--pf-green-900);font-weight:700">${PF_FMT.idr(it.price)} / ${PF_FMT.esc(it.unit)}</div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
              <div class="qty-stepper" style="transform:scale(0.88);transform-origin:left">
                <button type="button" data-qdec="${PF_FMT.esc(it.product_id)}">−</button>
                <input type="number" value="${it.qty}" min="1" inputmode="numeric" data-qty="${PF_FMT.esc(it.product_id)}">
                <button type="button" data-qinc="${PF_FMT.esc(it.product_id)}">+</button>
              </div>
              <button type="button" class="btn btn-outline btn-sm" style="margin-left:auto" data-qrem="${PF_FMT.esc(it.product_id)}">Hapus</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
    subEl.textContent = PF_FMT.idr(sub);

    body.querySelectorAll('[data-qty]').forEach((i) => i.onchange = () => {
      PF_AUTH.updateCartQty(i.dataset.qty, Math.max(1, Math.floor(Number(i.value)) || 1));
      renderCartDrawer();
    });
    body.querySelectorAll('[data-qdec]').forEach((b) => b.onclick = () => {
      const item = PF_AUTH.getCart().find((i) => i.product_id === b.dataset.qdec);
      if (item) PF_AUTH.updateCartQty(item.product_id, item.qty - 1);
      renderCartDrawer();
    });
    body.querySelectorAll('[data-qinc]').forEach((b) => b.onclick = () => {
      const item = PF_AUTH.getCart().find((i) => i.product_id === b.dataset.qinc);
      if (item) PF_AUTH.updateCartQty(item.product_id, item.qty + 1);
      renderCartDrawer();
    });
    body.querySelectorAll('[data-qrem]').forEach((b) => b.onclick = () => {
      PF_AUTH.updateCartQty(b.dataset.qrem, 0);
      renderCartDrawer();
    });
  };

  document.getElementById('openCartBtn').addEventListener('click', () => { renderCartDrawer(); drawerBackdrop.classList.remove('hidden'); });
  document.getElementById('closeCartBtn').addEventListener('click', () => drawerBackdrop.classList.add('hidden'));
  drawerBackdrop.addEventListener('click', (e) => { if (e.target === drawerBackdrop) drawerBackdrop.classList.add('hidden'); });

  const renderGrid = () => {
    const q = searchInp.value.trim().toLowerCase();
    const list = allProducts.filter((p) => {
      const okCat = !activeCategory || String(p.category).toLowerCase() === activeCategory;
      const okQ = !q || [p.name, p.category, p.description].join(' ').toLowerCase().indexOf(q) !== -1;
      return okCat && okQ;
    });
    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><h3>Produk tidak ditemukan</h3><p>Coba kata kunci pencarian lain.</p></div>';
      return;
    }
    grid.innerHTML = list.map((p) => {
      const isOut = Number(p.stock_available) <= 0;
      return `
        <article class="product-card">
          <a href="./product.html?id=${encodeURIComponent(p.product_id)}" class="product-media">
            <img src="${PF_FMT.esc(p.image_url || './assets/img/kohe-glondongan.jpg')}" alt="${PF_FMT.esc(p.name)}" loading="lazy" onerror="this.src='./assets/img/kohe-glondongan.jpg'">
            <div class="product-status-badge">${isOut ? '<span class="badge badge-amber">HABIS • PRE-ORDER</span>' : '<span class="badge badge-green">TERSEDIA</span>'}</div>
          </a>
          <div class="product-body">
            <div class="product-cat">${PF_FMT.esc(p.category)}</div>
            <a href="./product.html?id=${encodeURIComponent(p.product_id)}" class="product-title">${PF_FMT.esc(p.name)}</a>
            <p class="product-desc">${PF_FMT.esc(p.description)}</p>
            <div class="product-price-row">
              <div><span class="product-price">${PF_FMT.idr(p.price)}</span> <span class="product-unit">/ ${PF_FMT.esc(p.unit)}</span></div>
              <div class="product-stock">Stok: ${PF_FMT.num(p.stock_available)}</div>
            </div>
            <div class="product-actions">
              <button type="button" class="btn ${isOut ? 'btn-amber' : 'btn-primary'} btn-sm js-buy-now" data-id="${PF_FMT.esc(p.product_id)}">${isOut ? 'Pre-Order' : 'Beli Sekarang'}</button>
              <button type="button" class="btn btn-soft btn-sm js-add-cart" data-id="${PF_FMT.esc(p.product_id)}" title="Tambah ke keranjang">+ Keranjang</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.js-add-cart').forEach((b) => b.onclick = () => {
      const p = allProducts.find((x) => x.product_id === b.dataset.id);
      if (!p) return;
      PF_AUTH.addToCart(p, 1);
      PF_UI.toast(`"${p.name}" ditambahkan ke keranjang.`, 'success');
    });
    grid.querySelectorAll('.js-buy-now').forEach((b) => b.onclick = () => {
      const p = allProducts.find((x) => x.product_id === b.dataset.id);
      if (!p) return;
      PF_AUTH.addToCart(p, 1);
      location.href = './checkout.html';
    });
  };

  searchInp.addEventListener('input', PF_UI.debounce(renderGrid, 220));

  async function loadProducts() {
    if (!window.PF_GET_API_URL()) {
      grid.innerHTML = `
        <div class="card" style="grid-column:1/-1;max-width:680px;margin:10px auto">
          <div class="card-body" style="text-align:center;padding:30px 24px">
            <h3 style="margin-bottom:8px">Hubungkan Backend Google Apps Script</h3>
            <p style="color:var(--pf-text-2);font-size:0.92rem;margin-bottom:16px">Katalog produk mengambil data langsung dari Google Sheets (tanpa data dummy). Setelah Web App Google Apps Script di-deploy, masukkan URL <code>/exec</code> di pengaturan.</p>
            <button type="button" class="btn btn-primary" id="btnGridCfgApi">Atur URL API Sekarang</button>
          </div>
        </div>
      `;
      grid.querySelector('#btnGridCfgApi').onclick = () => PF_UI.promptApiUrlModal(() => location.reload());
      return;
    }

    try {
      const res = await PF_API.publicCall('products.list');
      allProducts = res.items || [];
      const cats = res.categories || [];
      chips.innerHTML = '<button type="button" class="chip active" data-cat="">Semua</button>' +
        cats.map((c) => `<button type="button" class="chip" data-cat="${PF_FMT.esc(c.toLowerCase())}">${PF_FMT.esc(c)}</button>`).join('');
      chips.querySelectorAll('.chip').forEach((ch) => ch.onclick = () => {
        chips.querySelectorAll('.chip').forEach((x) => x.classList.remove('active'));
        ch.classList.add('active');
        activeCategory = ch.dataset.cat;
        renderGrid();
      });
      renderGrid();
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1"><div>Gagal memuat katalog produk: ${PF_FMT.esc(err.message)}</div></div>`;
    }
  }

  loadProducts();
});
