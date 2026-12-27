/**
 * PRINGGONDANI FARM — Komponen UI (Toast, Modal, Konfirmasi, Debounce, Pagination, Setup API Banner, PWA)
 */
window.PF_UI = (function () {
  function getToastContainer() {
    let el = document.getElementById('pfToastContainer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pfToastContainer';
      el.className = 'toast-container';
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, type, durationMs) {
    const c = getToastContainer();
    const div = document.createElement('div');
    div.className = `toast toast-${type || 'success'}`;
    div.textContent = message;
    c.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.2s ease';
      setTimeout(() => div.remove(), 220);
    }, durationMs || 3800);
  }

  function openModal(opts) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal ${opts.large ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${PF_FMT.esc(opts.title || '')}</h3>
          <button type="button" class="modal-close" aria-label="Tutup">&times;</button>
        </div>
        <div class="modal-body">${opts.bodyHtml || ''}</div>
        ${opts.footerHtml !== undefined ? `<div class="modal-footer">${opts.footerHtml}</div>` : ''}
      </div>
    `;
    const close = () => backdrop.remove();
    backdrop.querySelector('.modal-close').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && opts.closeOnBackdrop !== false) close();
    });
    document.body.appendChild(backdrop);
    return { el: backdrop, body: backdrop.querySelector('.modal-body'), footer: backdrop.querySelector('.modal-footer'), close };
  }

  function confirmModal(opts) {
    return new Promise((resolve) => {
      const m = openModal({
        title: opts.title || 'Konfirmasi Tindakan',
        bodyHtml: `<p style="color:var(--pf-text-2)">${PF_FMT.esc(opts.message || 'Apakah Anda yakin?')}</p>`,
        footerHtml: `
          <button type="button" class="btn btn-outline" data-act="cancel">${PF_FMT.esc(opts.cancelText || 'Batal')}</button>
          <button type="button" class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-act="ok">${PF_FMT.esc(opts.confirmText || 'Ya, Lanjutkan')}</button>
        `,
        closeOnBackdrop: false
      });
      m.el.querySelector('.modal-close').onclick = () => { m.close(); resolve(false); };
      m.footer.querySelector('[data-act="cancel"]').onclick = () => { m.close(); resolve(false); };
      m.footer.querySelector('[data-act="ok"]').onclick = () => { m.close(); resolve(true); };
    });
  }

  function promptApiUrlModal(onSaved) {
    const current = window.PF_GET_API_URL();
    const m = openModal({
      title: 'Konfigurasi URL Backend Apps Script',
      bodyHtml: `
        <div class="alert alert-info" style="margin-bottom:14px">
          <div>Tempelkan URL Web App Google Apps Script hasil deploy (berakhiran <code>/exec</code>). Pengaturan ini disimpan lokal di browser perangkat ini, atau dapat ditanam permanen di file <code>js/config.js</code> untuk seluruh pengguna.</div>
        </div>
        <div class="field">
          <label for="pfApiUrlInput">URL Web App Google Apps Script</label>
          <input id="pfApiUrlInput" type="url" class="input mono" placeholder="https://script.google.com/macros/s/.../exec" value="${PF_FMT.esc(current)}">
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-act="cancel">Batal</button>
        <button type="button" class="btn btn-primary" data-act="save">Simpan URL API</button>
      `
    });
    m.footer.querySelector('[data-act="cancel"]').onclick = () => m.close();
    m.footer.querySelector('[data-act="save"]').onclick = () => {
      const val = m.body.querySelector('#pfApiUrlInput').value.trim();
      if (val && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(val)) {
        toast('Format URL tidak sesuai. Pastikan berawal https://script.google.com/macros/s/... dan berakhiran /exec', 'error');
        return;
      }
      localStorage.setItem('pf_api_url', val);
      toast(val ? 'URL API berhasil disimpan.' : 'URL API lokal dihapus.', 'success');
      m.close();
      if (onSaved) onSaved(val);
    };
  }

  function showApiSetupBannerIfNeeded() {
    if (window.PF_GET_API_URL()) return;
    if (document.getElementById('pfSetupNotice')) return;
    const div = document.createElement('div');
    div.id = 'pfSetupNotice';
    div.className = 'setup-notice no-print';
    div.innerHTML = 'Backend Google Apps Script belum dihubungkan. <a href="#" id="pfBannerCfgLink">Atur URL API sekarang</a> untuk mengaktifkan transaksi, stok, dan pelacakan langsung.';
    document.body.prepend(div);
    div.querySelector('#pfBannerCfgLink').addEventListener('click', (e) => {
      e.preventDefault();
      promptApiUrlModal(() => location.reload());
    });
  }

  function debounce(fn, delay) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay || 300);
    };
  }

  function previewImageModal(url, caption) {
    openModal({
      title: caption || 'Pratinjau Foto',
      large: true,
      bodyHtml: `<div style="text-align:center"><img src="${PF_FMT.esc(url)}" alt="${PF_FMT.esc(caption || '')}" style="max-height:70vh;margin:0 auto;border-radius:8px"></div>`,
      footerHtml: `<a class="btn btn-outline" href="${PF_FMT.esc(url)}" target="_blank" rel="noopener">Buka Ukuran Penuh</a>`
    });
  }

  function setBtnLoading(btn, loading, loadingText) {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> ${PF_FMT.esc(loadingText || 'Memproses...')}`;
    } else {
      btn.disabled = false;
      if (btn.dataset.origHtml) btn.innerHTML = btn.dataset.origHtml;
    }
  }

  function updateCartBadges() {
    const count = window.PF_AUTH ? window.PF_AUTH.cartCount() : 0;
    document.querySelectorAll('.js-cart-count').forEach((el) => {
      el.textContent = String(count);
      el.classList.toggle('hidden', count <= 0);
    });
  }

  // PWA Service Worker & Install Prompt
  let deferredInstallPrompt = null;
  function initPwa() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      document.querySelectorAll('.js-install-pwa').forEach((btn) => btn.classList.remove('hidden'));
    });
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('.js-install-pwa');
      if (!btn || !deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') toast('Aplikasi PRINGGONDANI FARM sedang dipasang.', 'success');
      deferredInstallPrompt = null;
      document.querySelectorAll('.js-install-pwa').forEach((b) => b.classList.add('hidden'));
    });
  }

  function paginate(arr, page, perPage) {
    const pp = perPage || 15;
    const total = arr.length;
    const totalPages = Math.max(1, Math.ceil(total / pp));
    const cur = Math.min(Math.max(1, page || 1), totalPages);
    const start = (cur - 1) * pp;
    return { slice: arr.slice(start, start + pp), page: cur, totalPages, total, start, end: Math.min(start + pp, total) };
  }

  function renderPaginationBar(container, meta, onPage) {
    if (!container) return;
    if (meta.total <= 0) { container.innerHTML = ''; return; }
    container.innerHTML = `
      <div class="pagination">
        <span>Menampilkan ${meta.start + 1}–${meta.end} dari ${meta.total} data</span>
        <div class="pagination-btns">
          <button type="button" class="btn btn-outline btn-sm" data-p="${meta.page - 1}" ${meta.page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
          <span style="padding:6px 10px;font-weight:700">${meta.page}/${meta.totalPages}</span>
          <button type="button" class="btn btn-outline btn-sm" data-p="${meta.page + 1}" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Berikutnya</button>
        </div>
      </div>
    `;
    container.querySelectorAll('button[data-p]').forEach((b) => {
      b.addEventListener('click', () => onPage(Number(b.dataset.p)));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateCartBadges();
    window.addEventListener('pf:cart-updated', updateCartBadges);
    initPwa();
  });

  return {
    toast, openModal, confirmModal, promptApiUrlModal,
    showApiSetupBannerIfNeeded, debounce, previewImageModal,
    setBtnLoading, updateCartBadges, paginate, renderPaginationBar
  };
})();
