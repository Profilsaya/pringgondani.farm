/**
 * PRINGGONDANI FARM — Manajemen Sesi Peran & Keranjang Belanja Lokal
 */
window.PF_AUTH = (function () {
  const KEYS = {
    adminToken: 'pf_admin_token',
    adminUser: 'pf_admin_user',
    customerToken: 'pf_customer_token',
    customerUser: 'pf_customer_user',
    driverToken: 'pf_driver_token',
    driverTask: 'pf_driver_task',
    cart: 'pf_cart_items',
    lastOrders: 'pf_recent_order_tokens'
  };

  function getJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function setJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  return {
    // Admin
    getAdminToken: () => localStorage.getItem(KEYS.adminToken) || '',
    getAdminUser: () => getJson(KEYS.adminUser, null),
    setAdminSession: (token, user) => { localStorage.setItem(KEYS.adminToken, token); setJson(KEYS.adminUser, user); },
    clearAdminSession: () => { localStorage.removeItem(KEYS.adminToken); localStorage.removeItem(KEYS.adminUser); },

    // Customer
    getCustomerToken: () => localStorage.getItem(KEYS.customerToken) || '',
    getCustomerUser: () => getJson(KEYS.customerUser, null),
    setCustomerSession: (token, user) => { localStorage.setItem(KEYS.customerToken, token); setJson(KEYS.customerUser, user); },
    clearCustomerSession: () => { localStorage.removeItem(KEYS.customerToken); localStorage.removeItem(KEYS.customerUser); },

    // Driver (sesi tugas QR)
    getDriverToken: () => localStorage.getItem(KEYS.driverToken) || '',
    getDriverTaskCache: () => getJson(KEYS.driverTask, null),
    setDriverSession: (token, task) => { localStorage.setItem(KEYS.driverToken, token); if (task) setJson(KEYS.driverTask, task); },
    updateDriverTaskCache: (task) => setJson(KEYS.driverTask, task),
    clearDriverSession: () => { localStorage.removeItem(KEYS.driverToken); localStorage.removeItem(KEYS.driverTask); },

    // Simpan riwayat token lacak guest di perangkat customer
    saveRecentOrderToken: (orderNo, trackingToken) => {
      const list = getJson(KEYS.lastOrders, []).filter((x) => x.order_no !== orderNo);
      list.unshift({ order_no: orderNo, tracking_token: trackingToken, saved_at: new Date().toISOString() });
      setJson(KEYS.lastOrders, list.slice(0, 15));
    },
    getRecentOrderTokens: () => getJson(KEYS.lastOrders, []),

    // Keranjang Belanja
    getCart: () => getJson(KEYS.cart, []),
    saveCart: (items) => {
      setJson(KEYS.cart, items);
      window.dispatchEvent(new CustomEvent('pf:cart-updated', { detail: items }));
    },
    addToCart: (product, qty) => {
      const q = Math.max(1, Number(qty) || 1);
      const cart = getJson(KEYS.cart, []);
      const idx = cart.findIndex((i) => i.product_id === product.product_id);
      if (idx >= 0) {
        cart[idx].qty += q;
        cart[idx].price = Number(product.price);
        cart[idx].stock_available = Number(product.stock_available);
        cart[idx].image_url = product.image_url;
      } else {
        cart.push({
          product_id: product.product_id,
          name: product.name,
          unit: product.unit,
          price: Number(product.price),
          image_url: product.image_url,
          stock_available: Number(product.stock_available),
          qty: q
        });
      }
      setJson(KEYS.cart, cart);
      window.dispatchEvent(new CustomEvent('pf:cart-updated', { detail: cart }));
    },
    updateCartQty: (productId, qty) => {
      let cart = getJson(KEYS.cart, []);
      const q = Number(qty) || 0;
      if (q <= 0) {
        cart = cart.filter((i) => i.product_id !== productId);
      } else {
        const it = cart.find((i) => i.product_id === productId);
        if (it) it.qty = q;
      }
      setJson(KEYS.cart, cart);
      window.dispatchEvent(new CustomEvent('pf:cart-updated', { detail: cart }));
    },
    clearCart: () => {
      setJson(KEYS.cart, []);
      window.dispatchEvent(new CustomEvent('pf:cart-updated', { detail: [] }));
    },
    cartCount: () => getJson(KEYS.cart, []).reduce((sum, i) => sum + (Number(i.qty) || 0), 0)
  };
})();
