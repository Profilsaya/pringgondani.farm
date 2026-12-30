/**
 * PRINGGONDANI FARM — Logika Checkout Customer + Peta Leaflet + Redirect WhatsApp
 */
document.addEventListener('DOMContentLoaded', () => {
  PF_UI.showApiSetupBannerIfNeeded();
  const sumEl = document.getElementById('checkoutCartSummary');
  const form = document.getElementById('checkoutForm');
  const successArea = document.getElementById('orderSuccessArea');

  // Pre-fill jika customer login
  const cust = PF_AUTH.getCustomerUser();
  if (cust) {
    const info = document.getElementById('custLoggedInfo');
    info.classList.remove('hidden');
    info.innerHTML = `<div>Masuk sebagai <strong>${PF_FMT.esc(cust.full_name)}</strong> (${PF_FMT.esc(cust.whatsapp)}). Pesanan ini otomatis masuk ke riwayat akun Anda.</div>`;
    document.getElementById('coName').value = cust.full_name || '';
    document.getElementById('coWa').value = cust.whatsapp || '';
    if (cust.default_address) document.getElementById('coAddr').value = cust.default_address;
  }

  const renderCart = () => {
    const cart = PF_AUTH.getCart();
    if (!cart.length) {
      sumEl.innerHTML = '<div class="empty-state"><h3>Keranjang masih kosong</h3><p style="margin-bottom:14px">Pilih pupuk kohe kambing terlebih dahulu.</p><a href="./index.html" class="btn btn-primary btn-sm">Lihat Katalog</a></div>';
      document.getElementById('btnSubmitOrder').disabled = true;
      return;
    }
    document.getElementById('btnSubmitOrder').disabled = false;
    let total = 0;
    let hasPreorder = false;
    sumEl.innerHTML = cart.map((it) => {
      const sub = (Number(it.price) || 0) * (Number(it.qty) || 0);
      total += sub;
      const po = Number(it.stock_available) < Number(it.qty);
      if (po) hasPreorder = true;
      return `
        <div class="cart-item">
          <img src="${PF_FMT.esc(it.image_url || './assets/img/kohe-glondongan.jpg')}" alt="${PF_FMT.esc(it.name)}" onerror="this.src='./assets/img/kohe-glondongan.jpg'">
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:0.9rem">${PF_FMT.esc(it.name)}</div>
            <div style="font-size:0.79rem;color:var(--pf-text-muted)">${PF_FMT.idr(it.price)} / ${PF_FMT.esc(it.unit)} ${po ? '• <span style="color:var(--pf-amber-700);font-weight:700">Pre-Order</span>' : ''}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px">
              <div class="qty-stepper" style="transform:scale(0.86);transform-origin:left">
                <button type="button" data-dec="${PF_FMT.esc(it.product_id)}">−</button>
                <input type="number" value="${it.qty}" min="1" inputmode="numeric" data-qty="${PF_FMT.esc(it.product_id)}">
                <button type="button" data-inc="${PF_FMT.esc(it.product_id)}">+</button>
              </div>
              <strong>${PF_FMT.idr(sub)}</strong>
            </div>
          </div>
        </div>
      `;
    }).join('') + `
      <div style="margin-top:12px">
        ${hasPreorder ? '<div class="alert alert-warn" style="margin-bottom:10px"><div>Sebagian jumlah pesanan melebihi stok tersedia sehingga akan dicatat sebagai <strong>PRE-ORDER</strong>.</div></div>' : ''}
        <div class="summary-line summary-total"><span>Subtotal Sementara</span><span>${PF_FMT.idr(total)}</span></div>
        <p style="font-size:0.78rem;color:var(--pf-text-muted);margin-top:6px">Ongkos kirim dan total final dikonfirmasi admin melalui nota digital.</p>
      </div>
    `;
    sumEl.querySelectorAll('[data-qty]').forEach((i) => i.onchange = () => {
      PF_AUTH.updateCartQty(i.dataset.qty, Math.max(1, Math.floor(Number(i.value)) || 1));
      renderCart();
    });
    sumEl.querySelectorAll('[data-dec]').forEach((b) => b.onclick = () => {
      const it = PF_AUTH.getCart().find((i) => i.product_id === b.dataset.dec);
      if (it) PF_AUTH.updateCartQty(it.product_id, it.qty - 1);
      renderCart();
    });
    sumEl.querySelectorAll('[data-inc]').forEach((b) => b.onclick = () => {
      const it = PF_AUTH.getCart().find((i) => i.product_id === b.dataset.inc);
      if (it) PF_AUTH.updateCartQty(it.product_id, it.qty + 1);
      renderCart();
    });
  };
  renderCart();

  // Inisialisasi Peta Leaflet + Draggable Marker
  let map = null;
  let marker = null;
  const setPoint = (lat, lng, zoom) => {
    const la = Number(lat).toFixed(6);
    const ln = Number(lng).toFixed(6);
    document.getElementById('coLat').value = la;
    document.getElementById('coLng').value = ln;
    document.getElementById('gpsPickLabel').textContent = `Koordinat: ${la}, ${ln}`;
    if (!map) return;
    if (!marker) {
      marker = L.marker([lat, lng], { draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        document.getElementById('coLat').value = pos.lat.toFixed(6);
        document.getElementById('coLng').value = pos.lng.toFixed(6);
        document.getElementById('gpsPickLabel').textContent = `Koordinat: ${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}`;
      });
    } else {
      marker.setLatLng([lat, lng]);
    }
    if (zoom) map.setView([lat, lng], zoom);
  };

  if (typeof L !== 'undefined') {
    map = L.map('checkoutMap').setView(window.PF_CONFIG.DEFAULT_MAP_CENTER, window.PF_CONFIG.DEFAULT_MAP_ZOOM);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    map.on('click', (e) => setPoint(e.latlng.lat, e.latlng.lng));
    if (cust && cust.default_lat && cust.default_lng) {
      setPoint(cust.default_lat, cust.default_lng, 14);
    }
  }

  document.getElementById('btnUseGps').addEventListener('click', () => {
    if (!navigator.geolocation) {
      PF_UI.toast('Browser ini tidak mendukung GPS. Cari nama tempat atau isi koordinat.', 'warn');
      return;
    }
    PF_UI.toast('Mengambil lokasi perangkat...', 'success', 2000);
    const ok = (pos) => {
      setPoint(pos.coords.latitude, pos.coords.longitude, 16);
      PF_UI.toast(`Lokasi diambil (akurasi ±${Math.round(pos.coords.accuracy)} m). Geser pin jika perlu.`, 'success');
    };
    const fail = (err) => {
      const why = err.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di browser'
        : err.code === 2 ? 'Lokasi tidak tersedia. Nyalakan GPS/layanan lokasi perangkat'
        : 'Waktu pengambilan lokasi habis';
      PF_UI.toast(why + '. Anda juga bisa mencari nama tempat atau mengisi koordinat.', 'warn', 7000);
    };
    navigator.geolocation.getCurrentPosition(ok, (err) => {
      if (err.code === 1) { fail(err); return; }
      navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 });
    }, { enableHighAccuracy: true, timeout: 15000 });
  });

  // Cari lokasi berdasarkan nama (Nominatim / OpenStreetMap)
  const queryEl = document.getElementById('placeQuery');
  const resultsEl = document.getElementById('placeResults');
  const searchPlace = async () => {
    const q = queryEl.value.trim();
    if (!q) return;
    const btn = document.getElementById('btnSearchPlace');
    btn.disabled = true;
    resultsEl.textContent = 'Mencari...';
    try {
      const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&accept-language=id&q=' + encodeURIComponent(q));
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const list = await res.json();
      resultsEl.textContent = list.length ? '' : 'Tempat tidak ditemukan. Coba nama desa atau kecamatan.';
      list.forEach((item) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-soft btn-sm';
        b.style.cssText = 'text-align:left;white-space:normal';
        b.textContent = item.display_name;
        b.onclick = () => { setPoint(item.lat, item.lon, 16); resultsEl.textContent = ''; };
        resultsEl.appendChild(b);
      });
    } catch (e) {
      resultsEl.textContent = 'Pencarian gagal. Periksa internet lalu coba lagi.';
    } finally {
      btn.disabled = false;
    }
  };

  // Isi koordinat manual, format "lat, lng" (bisa disalin dari Google Maps)
  const coordEl = document.getElementById('coordInput');
  const applyCoord = () => {
    const m = coordEl.value.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (!m || Math.abs(Number(m[1])) > 90 || Math.abs(Number(m[2])) > 180) {
      PF_UI.toast('Format koordinat salah. Contoh: -7.5666, 110.8166', 'warn');
      return;
    }
    setPoint(m[1], m[2], 16);
  };

  document.getElementById('btnSearchPlace').addEventListener('click', searchPlace);
  document.getElementById('btnSetCoord').addEventListener('click', applyCoord);
  // Enter pada kolom lokasi tidak boleh ikut mengirim pesanan
  [[queryEl, searchPlace], [coordEl, applyCoord]].forEach(([el, fn]) => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); fn(); }
    });
  });

  // Submit Pesanan
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cart = PF_AUTH.getCart();
    if (!cart.length) { PF_UI.toast('Keranjang masih kosong.', 'error'); return; }
    const btn = document.getElementById('btnSubmitOrder');
    PF_UI.setBtnLoading(btn, true, 'Menyimpan pesanan...');

    try {
      const res = await PF_API.customerCall('orders.create', {
        customerName: document.getElementById('coName').value.trim(),
        whatsapp: document.getElementById('coWa').value.trim(),
        deliveryAddress: document.getElementById('coAddr').value.trim(),
        addressNotes: document.getElementById('coAddrNotes').value.trim(),
        destLat: document.getElementById('coLat').value,
        destLng: document.getElementById('coLng').value,
        paymentMethod: document.getElementById('coPay').value,
        notes: document.getElementById('coNotes').value.trim(),
        items: cart.map((i) => ({ product_id: i.product_id, qty: i.qty }))
      });

      PF_AUTH.saveRecentOrderToken(res.order_no, res.tracking_token);
      PF_AUTH.clearCart();
      document.getElementById('checkoutArea').classList.add('hidden');
      successArea.classList.remove('hidden');
      successArea.innerHTML = `
        <div class="card">
          <div class="card-body" style="text-align:center;padding:30px 24px">
            <div class="badge badge-green" style="margin-bottom:10px;font-size:0.84rem">PESANAN BERHASIL DISIMPAN</div>
            <h2 style="font-size:1.5rem;font-weight:800;margin-bottom:6px">Nomor Pesanan: <span class="mono">${PF_FMT.esc(res.order_no)}</span></h2>
            <p style="color:var(--pf-text-2);margin-bottom:16px">Pesanan Anda sudah masuk ke sistem admin PRINGGONDANI FARM ${res.is_preorder ? 'sebagai <strong>PRE-ORDER</strong>' : ''}.</p>
            <div class="alert alert-warn" style="text-align:left;margin-bottom:18px">
              <div>
                <strong>Simpan Token Pelacakan Anda:</strong>
                <div class="mono" style="font-size:1rem;font-weight:800;margin-top:4px;word-break:break-all">${PF_FMT.esc(res.tracking_token)}</div>
                <div style="font-size:0.8rem;margin-top:4px">Token ini menjaga agar data transaksi Anda hanya dapat dilihat oleh Anda. Token juga otomatis tersimpan di perangkat ini.</div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              <a href="${PF_FMT.esc(res.wa_url)}" target="_blank" rel="noopener" class="btn btn-emerald btn-lg">Kirim Konfirmasi via WhatsApp</a>
              <p style="font-size:0.78rem;color:var(--pf-text-muted)">Pesan WhatsApp sudah terisi otomatis — silakan tekan tombol <strong>Kirim</strong> di WhatsApp.</p>
              <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:6px">
                <a href="./track.html?code=${encodeURIComponent(res.order_no)}&token=${encodeURIComponent(res.tracking_token)}" class="btn btn-primary btn-sm">Lacak Pesanan Ini</a>
                <a href="./index.html" class="btn btn-outline btn-sm">Kembali ke Katalog</a>
              </div>
            </div>
          </div>
        </div>
      `;
      PF_UI.toast(`Pesanan ${res.order_no} berhasil dibuat!`, 'success');
    } catch (err) {
      PF_UI.toast(err.message, 'error');
    } finally {
      PF_UI.setBtnLoading(btn, false);
    }
  });
});
