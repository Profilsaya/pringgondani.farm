/**
 * PRINGGONDANI FARM — Akun Customer (WA + Password) & Riwayat Transaksi
 */
document.addEventListener('DOMContentLoaded', async () => {
  PF_UI.showApiSetupBannerIfNeeded();
  const authCard = document.getElementById('custAuthCard');
  const dashArea = document.getElementById('custDashArea');

  document.querySelectorAll('[data-ctab]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-ctab]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isReg = btn.dataset.ctab === 'register';
      document.getElementById('custLoginForm').classList.toggle('hidden', isReg);
      document.getElementById('custRegForm').classList.toggle('hidden', !isReg);
    };
  });

  async function loadDashboard() {
    authCard.classList.add('hidden');
    dashArea.classList.remove('hidden');
    const wrap = document.getElementById('custOrdersWrap');
    wrap.innerHTML = '<div class="loading-bar"><span class="spinner spinner-dark"></span> Memuat riwayat transaksi...</div>';
    try {
      const res = await PF_API.customerCall('customer.orders');
      document.getElementById('custWelcome').textContent = `Halo, ${res.customer.full_name}`;
      document.getElementById('custWaLabel').textContent = res.customer.whatsapp;
      const list = res.orders || [];
      if (!list.length) {
        wrap.innerHTML = '<div class="empty-state"><h3>Belum ada riwayat transaksi</h3><a href="./index.html" class="btn btn-primary btn-sm" style="margin-top:10px">Mulai Belanja</a></div>';
        return;
      }
      wrap.innerHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>No. Pesanan / Nota</th><th>Tanggal</th><th>Produk</th><th>Status</th><th class="table-num">Total</th><th>Aksi</th></tr></thead>
            <tbody>
              ${list.map((o) => `
                <tr>
                  <td><strong class="mono">${PF_FMT.esc(o.invoice_no || o.order_no)}</strong>${o.invoice_no ? `<div class="mono" style="font-size:0.75rem;color:var(--pf-text-muted)">${PF_FMT.esc(o.order_no)}</div>` : ''}</td>
                  <td>${PF_FMT.dateID(o.created_at)}</td>
                  <td style="font-size:0.84rem">${o.items.map((it) => `${PF_FMT.esc(it.product_name_snapshot)} (${it.qty_requested})`).join('<br>')}</td>
                  <td>${PF_FMT.statusBadge(o.status)}</td>
                  <td class="table-num"><strong>${PF_FMT.idr(o.total_amount)}</strong></td>
                  <td><a class="btn btn-soft btn-sm" href="./track.html?code=${encodeURIComponent(o.invoice_no || o.order_no)}">Lacak / Nota</a></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        PF_AUTH.clearCustomerSession();
        authCard.classList.remove('hidden');
        dashArea.classList.add('hidden');
      } else {
        wrap.innerHTML = `<div class="alert alert-error" style="margin:16px">${PF_FMT.esc(err.message)}</div>`;
      }
    }
  }

  document.getElementById('custLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnCustLogin');
    PF_UI.setBtnLoading(btn, true, 'Masuk...');
    try {
      const res = await PF_API.publicCall('auth.customerLogin', {
        whatsapp: document.getElementById('clWa').value.trim(),
        password: document.getElementById('clPass').value
      });
      PF_AUTH.setCustomerSession(res.token, res.customer);
      PF_UI.toast('Login berhasil.', 'success');
      loadDashboard();
    } catch (err) { PF_UI.toast(err.message, 'error'); }
    finally { PF_UI.setBtnLoading(btn, false); }
  });

  document.getElementById('custRegForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnCustReg');
    PF_UI.setBtnLoading(btn, true, 'Mendaftar...');
    try {
      const res = await PF_API.publicCall('auth.customerRegister', {
        fullName: document.getElementById('crName').value.trim(),
        whatsapp: document.getElementById('crWa').value.trim(),
        defaultAddress: document.getElementById('crAddr').value.trim(),
        password: document.getElementById('crPass').value
      });
      PF_AUTH.setCustomerSession(res.token, res.customer);
      PF_UI.toast('Akun berhasil dibuat!', 'success');
      loadDashboard();
    } catch (err) { PF_UI.toast(err.message, 'error'); }
    finally { PF_UI.setBtnLoading(btn, false); }
  });

  document.getElementById('btnCustLogout').addEventListener('click', async () => {
    try { await PF_API.customerCall('auth.customerLogout'); } catch (e) {}
    PF_AUTH.clearCustomerSession();
    dashArea.classList.add('hidden');
    authCard.classList.remove('hidden');
  });

  if (PF_AUTH.getCustomerToken() && window.PF_GET_API_URL()) {
    loadDashboard();
  }
});
