/**
 * PRINGGONDANI FARM — Kompresi Gambar Browser (Canvas -> WebP/JPEG) + Komponen Uploader Kamera/Galeri
 * Menjaga kualitas visual tinggi untuk foto bukti pengiriman & stok sebelum diunggah ke Google Drive.
 */
window.PF_IMG = (function () {
  function detectWebpSupport() {
    try {
      const c = document.createElement('canvas');
      return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (e) {
      return false;
    }
  }

  async function compressFile(file, opts) {
    const options = Object.assign({
      maxDim: 1440,      // Cukup tajam agar teks nota/kondisi barang tetap terbaca jelas
      quality: 0.84,     // Kualitas visual tinggi
      preferWebp: true
    }, opts || {});

    if (!file || !file.type.startsWith('image/')) {
      throw new Error('File yang dipilih harus berupa gambar (JPG, PNG, atau WebP).');
    }

    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        el.src = imgUrl;
      });

      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > options.maxDim || h > options.maxDim) {
        if (w >= h) {
          h = Math.round((h * options.maxDim) / w);
          w = options.maxDim;
        } else {
          w = Math.round((w * options.maxDim) / h);
          h = options.maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const useWebp = options.preferWebp && detectWebpSupport();
      const mimeType = useWebp ? 'image/webp' : 'image/jpeg';
      let dataUrl = canvas.toDataURL(mimeType, options.quality);

      // Jika ukuran base64 masih > 2.2MB, turunkan kualitas sedikit secara bertahap
      let q = options.quality;
      while (dataUrl.length > 2.9 * 1024 * 1024 && q > 0.55) {
        q -= 0.08;
        dataUrl = canvas.toDataURL(mimeType, q);
      }

      const approxBytes = Math.round((dataUrl.length * 3) / 4);
      return {
        dataUrl,
        mimeType,
        width: w,
        height: h,
        originalBytes: file.size,
        compressedBytes: approxBytes
      };
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  function formatKB(bytes) {
    if (!bytes) return '0 KB';
    return bytes >= 1024 * 1024
      ? (bytes / (1024 * 1024)).toFixed(2) + ' MB'
      : Math.round(bytes / 1024) + ' KB';
  }

  /**
   * Membangun widget upload foto dual-mode (Kamera + Galeri) dengan pratinjau & indikator ukuran.
   */
  function mountUploader(container, opts) {
    const options = opts || {};
    const state = { result: null };
    const idCam = 'cam_' + Math.random().toString(36).slice(2, 8);
    const idGal = 'gal_' + Math.random().toString(36).slice(2, 8);

    container.innerHTML = `
      <div class="photo-uploader">
        <div class="photo-uploader-actions">
          <label for="${idCam}" class="btn btn-soft btn-sm" style="cursor:pointer">Ambil dari Kamera</label>
          <input id="${idCam}" type="file" accept="image/*" capture="environment" class="sr-only">
          <label for="${idGal}" class="btn btn-outline btn-sm" style="cursor:pointer">Pilih dari Galeri</label>
          <input id="${idGal}" type="file" accept="image/*" class="sr-only">
          <button type="button" class="btn btn-outline btn-sm hidden js-clear-photo">Hapus</button>
        </div>
        <div class="upload-progress hidden js-prog"><div></div></div>
        <div class="hint js-info">${PF_FMT.esc(options.hint || 'Gambar otomatis dioptimalkan sebelum diunggah (WebP/JPEG berkualitas tinggi).')}</div>
        <img class="photo-preview hidden js-prev" alt="Pratinjau foto">
      </div>
    `;

    const prev = container.querySelector('.js-prev');
    const info = container.querySelector('.js-info');
    const prog = container.querySelector('.js-prog');
    const progBar = prog.querySelector('div');
    const clearBtn = container.querySelector('.js-clear-photo');

    if (options.initialUrl) {
      prev.src = options.initialUrl;
      prev.classList.remove('hidden');
    }

    async function handleFile(file) {
      if (!file) return;
      prog.classList.remove('hidden');
      progBar.style.width = '35%';
      info.textContent = 'Mengoptimalkan foto...';
      try {
        const res = await compressFile(file, options.compressOptions);
        progBar.style.width = '100%';
        state.result = res;
        prev.src = res.dataUrl;
        prev.classList.remove('hidden');
        clearBtn.classList.remove('hidden');
        info.textContent = `Siap diunggah (${res.width}×${res.height} px • ${formatKB(res.originalBytes)} → ${formatKB(res.compressedBytes)})`;
        setTimeout(() => prog.classList.add('hidden'), 400);
        if (options.onChange) options.onChange(res);
      } catch (err) {
        prog.classList.add('hidden');
        info.textContent = err.message || 'Gagal memproses foto.';
        PF_UI.toast(err.message || 'Gagal memproses foto.', 'error');
      }
    }

    container.querySelector(`#${idCam}`).addEventListener('change', (e) => handleFile(e.target.files[0]));
    container.querySelector(`#${idGal}`).addEventListener('change', (e) => handleFile(e.target.files[0]));
    clearBtn.addEventListener('click', () => {
      state.result = null;
      prev.src = '';
      prev.classList.add('hidden');
      clearBtn.classList.add('hidden');
      info.textContent = options.hint || 'Gambar dihapus.';
      if (options.onChange) options.onChange(null);
    });

    return {
      getValue: () => state.result,
      clear: () => clearBtn.click()
    };
  }

  return { compressFile, mountUploader, formatKB };
})();
