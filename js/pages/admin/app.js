/**
 * PRINGGONDANI FARM — Controller & Router Dashboard Admin
 */
window.PF_ADMIN = {
  modules: {},
  currentRoute: 'dashboard',
  charts: [],
  cleanupCallbacks: [],
  registerCleanup(fn) { this.cleanupCallbacks.push(fn); },
  runCleanup() {
    while (this.charts.length) {
      try { this.charts.pop().destroy(); } catch (e) {}
    }
    while (this.cleanupCallbacks.length) {
      try { this.cleanupCallbacks.pop()(); } catch (e) {}
    }
  },
  navigate(route, params) {
    this.runCleanup();
    this.currentRoute = route;
    document.querySelectorAll('#adminNav .sidebar-link').forEach((b) => {
      b.classList.toggle('active', b.dataset.route === route);
    });
    const titles = {
      dashboard: 'Dashboard Statistik',
      products: 'Manajemen Produk',
      inventory: 'Inventaris & Stok Masuk',
      orders: 'Manajemen Pesanan',
      invoices: 'Nota Digital',
      fleet: 'Armada & Pemantauan GPS',
      reports: 'Laporan Bisnis',
      audit: 'Audit Log Aktivitas',
      settings: 'Pengaturan Aplikasi'
    };
    document.getElementById('adminPageTitle').textContent = titles[route] || 'Dashboard';
    document.getElementById('adminSidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');

    const mod = this.modules[route];
    const container = document.getElementById('adminView');
    if (!mod) {
      container.innerHTML = '<div class="empty-state"><h3>Modul tidak ditemukan</h3></div>';
      return;
    }
    mod.render(container, params || {});
  },
  handleAuthError(err) {
    if (err && (err.code === 'UNAUTHORIZED' || err.code === 'SESSION_EXPIRED')) {
      PF_AUTH.clearAdminSession();
      PF_UI.toast(err.message || 'Sesi berakhir. Silakan login kembali.', 'warn');
      showAuthView();
      return true;
    }
    return false;
  }
};

function showAuthView() {
  PF_API.clearCache();
  document.getElementById('adminShell').classList.add('hidden');
  document.getElementById('adminAuthView').classList.remove('hidden');
  const apiUrl = window.PF_GET_API_URL();
  document.getElementById('authApiNotice').classList.toggle('hidden', Boolean(apiUrl));
  if (apiUrl) checkBootstrapAvailability();
}

async function checkBootstrapAvailability() {
  try {
    const h = await PF_API.publicCall('system.health');
    const btn = document.getElementById('tabBootstrapBtn');
    if (h && h.bootstrapCompleted) {
      btn.classList.add('hidden');
    } else {
      btn.classList.remove('hidden');
    }
  } catch (e) {
    // Biarkan tab tetap bisa diakses jika health gagal sementara
  }
}

function showAdminShell(user) {
  document.getElementById('adminAuthView').classList.add('hidden');
  document.getElementById('adminShell').classList.remove('hidden');
  document.getElementById('adminUserLabel').textContent = `${user.full_name || user.username} (Admin)`;
  PF_ADMIN.navigate(PF_ADMIN.currentRoute || 'dashboard');
  PF_API.prefetch();
}

document.addEventListener('DOMContentLoaded', async () => {
  // Auth tab toggle
  document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isBs = btn.dataset.authTab === 'bootstrap';
      document.getElementById('adminLoginForm').classList.toggle('hidden', isBs);
      document.getElementById('adminBootstrapForm').classList.toggle('hidden', !isBs);
    });
  });

  // Konfigurasi URL API
  const openCfg = (e) => {
    e.preventDefault();
    PF_UI.promptApiUrlModal(() => location.reload());
  };
  document.getElementById('authSetApiBtn').addEventListener('click', openCfg);
  document.getElementById('authApiConfigLink').addEventListener('click', openCfg);

  // Login Admin
  document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnAdminLogin');
    PF_UI.setBtnLoading(btn, true, 'Memverifikasi...');
    try {
      const res = await PF_API.publicCall('auth.adminLogin', {
        username: document.getElementById('loginUsername').value.trim(),
        password: document.getElementById('loginPassword').value
      });
      PF_AUTH.setAdminSession(res.token, res.user);
      PF_UI.toast(`Selamat datang, ${res.user.full_name}.`, 'success');
      showAdminShell(res.user);
    } catch (err) {
      PF_UI.toast(err.message, 'error');
    } finally {
      PF_UI.setBtnLoading(btn, false);
    }
  });

  // Bootstrap Admin Pertama
  document.getElementById('adminBootstrapForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnBootstrap');
    PF_UI.setBtnLoading(btn, true, 'Membuat admin...');
    try {
      const res = await PF_API.publicCall('auth.bootstrapAdmin', {
        setupKey: document.getElementById('bsSetupKey').value.trim(),
        fullName: document.getElementById('bsFullName').value.trim(),
        username: document.getElementById('bsUsername').value.trim(),
        phone: document.getElementById('bsPhone').value.trim(),
        password: document.getElementById('bsPassword').value
      });
      PF_UI.toast(`Admin pertama "${res.username}" berhasil dibuat! Setup key otomatis dikunci.`, 'success', 5000);
      document.getElementById('adminBootstrapForm').reset();
      document.getElementById('tabBootstrapBtn').classList.add('hidden');
      document.querySelector('[data-auth-tab="login"]').click();
      document.getElementById('loginUsername').value = res.username;
    } catch (err) {
      PF_UI.toast(err.message, 'error');
    } finally {
      PF_UI.setBtnLoading(btn, false);
    }
  });

  // Navigasi Sidebar
  document.querySelectorAll('#adminNav .sidebar-link').forEach((btn) => {
    btn.addEventListener('click', () => PF_ADMIN.navigate(btn.dataset.route));
  });
  document.getElementById('hamburgerBtn').addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.add('open');
    document.getElementById('sidebarBackdrop').classList.add('open');
  });
  document.getElementById('sidebarBackdrop').addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  });
  document.getElementById('btnAdminRefresh').addEventListener('click', () => {
    PF_API.clearCache();
    PF_ADMIN.navigate(PF_ADMIN.currentRoute);
  });

  // Logout
  document.getElementById('btnAdminLogout').addEventListener('click', async () => {
    const ok = await PF_UI.confirmModal({ title: 'Keluar Dashboard', message: 'Akhiri sesi admin saat ini?', confirmText: 'Keluar', danger: true });
    if (!ok) return;
    try { await PF_API.adminCall('auth.adminLogout'); } catch (e) {}
    PF_AUTH.clearAdminSession();
    showAuthView();
  });

  // Cek sesi tersimpan
  const token = PF_AUTH.getAdminToken();
  const cachedUser = PF_AUTH.getAdminUser();
  if (token && cachedUser && window.PF_GET_API_URL()) {
    try {
      const me = await PF_API.adminCall('auth.adminMe');
      PF_AUTH.setAdminSession(token, me.user);
      showAdminShell(me.user);
    } catch (err) {
      PF_AUTH.clearAdminSession();
      showAuthView();
    }
  } else {
    showAuthView();
  }
});

PF_ADMIN.addDeleteButton = (m, type, id, onDone) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-outline';
  btn.style.cssText = 'color:#b91c1c;margin-right:auto';
  btn.textContent = 'Hapus';
  btn.onclick = async () => {
    if (!window.confirm('Hapus data ini beserta fotonya? Baris di Sheet tidak bisa dikembalikan.')) return;
    PF_UI.setBtnLoading(btn, true, 'Menghapus...');
    try {
      await PF_API.adminCall('admin.data.delete', { type, id });
      PF_UI.toast('Data dihapus.', 'success');
      m.close();
      if (onDone) onDone();
    } catch (err) {
      PF_UI.toast(err.message, 'error', 7000);
      PF_UI.setBtnLoading(btn, false);
    }
  };
  m.footer.prepend(btn);
};

/* Angka pesanan baru yang belum dibuka */
(function () {
  const KEY = 'pf_seen_orders';
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  async function refresh() {
    const link = document.querySelector('.sidebar-link[data-route="orders"]');
    if (!link || !PF_AUTH.getAdminToken()) return;
    try {
      const res = await PF_API.adminCall('admin.orders.list', { q: '', status: '', dateFrom: '', dateTo: '' });
      const read = seen();
      const count = res.items.filter((o) => o.status === 'PESANAN_DITERIMA' && !read.includes(o.order_id)).length;
      let badge = link.querySelector('.pf-count');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'pf-count';
        badge.style.cssText = 'margin-left:auto;background:#dc2626;color:#fff;border-radius:999px;padding:0 8px;font-size:0.75rem;font-weight:700';
        link.appendChild(badge);
      }
      badge.textContent = count;
      badge.style.display = count ? '' : 'none';
    } catch (e) {}
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.js-detail, .js-inv');
    if (!b || !b.dataset.id) return;
    try { localStorage.setItem(KEY, JSON.stringify([...new Set([...seen(), b.dataset.id])].slice(-500))); } catch (err) {}
    refresh();
  }, true);
  document.addEventListener('DOMContentLoaded', () => { setTimeout(refresh, 2000); setInterval(refresh, 60000); });
})();
