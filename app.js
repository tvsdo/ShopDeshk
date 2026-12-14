// ============================================================================
// ShopDeshk Local-First Runtime (app.js) — Zero-Lag Sync & Image Auto-Host
// ============================================================================
const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbwRaHOQ5VHJwE9B-smBxtaUpURmvtoWXCYk0iYz3Etq7DrNCpXj7e2WArTX8aGrIdXG/exec';
const DEFAULT_MERCHANT_UPI = 'mobileandmoreshop@ibl';
const COFFEE_DONATION_UPI = 'mobileandmoreshop@ibl';

if (!localStorage.getItem('shopdeshk_api_url') || localStorage.getItem('shopdeshk_api_url').includes('YOUR_GOOGLE_APPS_SCRIPT')) {
  localStorage.setItem('shopdeshk_api_url', DEFAULT_API_URL);
}

const state = {
  apiUrl: localStorage.getItem('shopdeshk_api_url') || DEFAULT_API_URL,
  token: localStorage.getItem('shopdeshk_token') || '',
  user: JSON.parse(localStorage.getItem('shopdeshk_user') || 'null'),
  business: JSON.parse(localStorage.getItem('shopdeshk_biz') || 'null'),
  branch: JSON.parse(localStorage.getItem('shopdeshk_branch') || 'null'),
  branches: JSON.parse(localStorage.getItem('shopdeshk_branches') || '[]'),
  settings: JSON.parse(localStorage.getItem('shopdeshk_settings') || '{}'),
  cache: {
    products: JSON.parse(localStorage.getItem('shopdeshk_cache_products') || '[]'),
    customers: JSON.parse(localStorage.getItem('shopdeshk_cache_customers') || '[]'),
    suppliers: JSON.parse(localStorage.getItem('shopdeshk_cache_suppliers') || '[]'),
    sales: JSON.parse(localStorage.getItem('shopdeshk_cache_sales') || '[]'),
    dashboard: JSON.parse(localStorage.getItem('shopdeshk_cache_dashboard') || 'null'),
    employees: []
  },
  posCart: JSON.parse(localStorage.getItem('shopdeshk_pos_cart') || '[]'),
  syncQueue: JSON.parse(localStorage.getItem('shopdeshk_sync_queue') || '[]')
};

function saveCartState() {
  localStorage.setItem('shopdeshk_pos_cart', JSON.stringify(state.posCart));
}

function saveCache(key, data) {
  state.cache[key] = data;
  try { localStorage.setItem('shopdeshk_cache_' + key, JSON.stringify(data)); } catch (e) {}
}

function saveSyncQueue() {
  try { localStorage.setItem('shopdeshk_sync_queue', JSON.stringify(state.syncQueue)); } catch (e) {}
  updateSyncIndicator();
}

function updateSyncIndicator() {
  const el = document.getElementById('syncStatusPill');
  if (!el) return;
  if (state.syncQueue.length > 0) {
    el.textContent = `⏳ Syncing (${state.syncQueue.length})`;
    el.style.background = '#fef3c7';
    el.style.color = '#92400e';
  } else {
    el.textContent = '● Synced';
    el.style.background = 'rgba(255,255,255,0.16)';
    el.style.color = '#a7f3d0';
  }
}

// Enqueue write operations for instant UI + background Google Sheets sync
function enqueueBackgroundSync(action, data) {
  state.syncQueue.push({
    id: 'Q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    action,
    data,
    createdAt: Date.now()
  });
  saveSyncQueue();
  setTimeout(processSyncQueue, 400);
}

let _isSyncingQueue = false;
async function processSyncQueue() {
  if (_isSyncingQueue || !state.syncQueue.length || !state.token) return;
  _isSyncingQueue = true;
  updateSyncIndicator();

  while (state.syncQueue.length > 0) {
    const job = state.syncQueue[0];
    const res = await apiCall(job.action, job.data, true);
    if (res && res.success) {
      if (job.action === 'saveProduct' && res.data && res.data.ProductID && job._tempId) {
        const idx = state.cache.products.findIndex(p => p.ProductID === job._tempId);
        if (idx !== -1) {
          const curStk = state.cache.products[idx].CurrentStock;
          state.cache.products[idx] = Object.assign({}, res.data, { CurrentStock: curStk });
          saveCache('products', state.cache.products);
        }
        state.syncQueue.forEach(qJob => {
          if (qJob.action === 'createSale' && Array.isArray(qJob.data.items)) {
            qJob.data.items.forEach(it => {
              if (it.productId === job._tempId) it.productId = res.data.ProductID;
            });
          }
        });
      }
      state.syncQueue.shift();
      saveSyncQueue();
      if (state.syncQueue.length === 0) {
        apiCall('getProducts', {}, true).then(pRes => {
          if (pRes && pRes.success) saveCache('products', pRes.data);
        });
      }
    } else if (res && res.code === 'UNAUTHORIZED') {
      break;
    } else {
      // Retry later silently without blocking user
      break;
    }
  }
  _isSyncingQueue = false;
  updateSyncIndicator();
}

// Auto-sync background worker every 8 seconds
setInterval(processSyncQueue, 8000);
window.addEventListener('online', processSyncQueue);

const INVOICE_TEMPLATES = [
  { id: 'TPL-01', name: 'FinFlow Indigo Pro', accent: '#4f46e5', style: 'clean' },
  { id: 'TPL-02', name: 'Thermal 80mm Receipt', accent: '#0f172a', style: 'thermal' },
  { id: 'TPL-03', name: 'Modern Corporate Blue', accent: '#1d4ed8', style: 'boxed' },
  { id: 'TPL-04', name: 'Minimalist Monochrome', accent: '#334155', style: 'minimal' },
  { id: 'TPL-05', name: 'Royal Emerald Ledger', accent: '#047857', style: 'striped' },
  { id: 'TPL-06', name: 'Amber Wholesale Bill', accent: '#b45309', style: 'boxed' },
  { id: 'TPL-07', name: 'Compact A5 Half-Page', accent: '#4338ca', style: 'compact' },
  { id: 'TPL-08', name: 'Detailed Tax Breakdown', accent: '#0f766e', style: 'taxheavy' },
  { id: 'TPL-09', name: 'Elegant Crimson Boutique', accent: '#be123c', style: 'clean' },
  { id: 'TPL-10', name: 'Bold Vyapar Executive', accent: '#1e293b', style: 'striped' }
];

const EXPENSE_CATEGORIES = [
  'Rent', 'Electricity', 'Internet', 'Salary', 'Transport',
  'Marketing', 'Maintenance', 'Packaging', 'Miscellaneous'
];

// ============================================================================
// NON-BLOCKING UI HELPERS (TOAST, MODAL, CONFIRM)
// ============================================================================
function showToast(msg, type = 'info') {
  const wrap = document.getElementById('toastWrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.remove(); }, 2800);
}

// Kept for backward compatibility; defaults to silent/non-blocking so UI never freezes
function setLoading(flag) {
  const el = document.getElementById('loader');
  if (el && !flag) el.classList.add('hidden');
}

function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalBackdrop').classList.remove('hidden');
}

function closeModal() {
  stopCameraScanner();
  const mb = document.getElementById('modalBackdrop');
  if (mb) mb.classList.add('hidden');
}

function showConfirmDialog(title, message, onConfirm) {
  openModal(title, `
    <p style="font-size:14px;color:var(--text);margin-bottom:16px;">${escapeHtml(message)}</p>
    <div class="grid-2">
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button id="confirmYesBtn" class="btn btn-danger">Confirm</button>
    </div>
  `);
  document.getElementById('confirmYesBtn').onclick = () => {
    closeModal();
    onConfirm();
  };
}

function escapeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtMoney(num) {
  const cur = (state.settings && state.settings.currency_symbol) || '₹';
  return cur + (Number(num) || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// ============================================================================
// SILENT BACKGROUND API CLIENT
// ============================================================================
async function apiCall(action, data = {}, silent = true) {
  if (!state.apiUrl || !state.apiUrl.startsWith('https://')) {
    return { success: false, message: 'API URL not configured.' };
  }
  const loaderEl = document.getElementById('loader');
  if (!silent && loaderEl) loaderEl.classList.remove('hidden');

  try {
    const payload = Object.assign({}, data, { action, token: state.token });
    const bodyStr = JSON.stringify(payload);
    let text = '';

    try {
      const res = await fetch(state.apiUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyStr
      });
      text = await res.text();
    } catch (postErr) {
      if (bodyStr.length < 3500) {
        const qs = new URLSearchParams();
        Object.keys(payload).forEach(k => {
          const v = payload[k];
          qs.append(k, (typeof v === 'object' && v !== null) ? JSON.stringify(v) : String(v ?? ''));
        });
        const getRes = await fetch(`${state.apiUrl}?${qs.toString()}`, { method: 'GET', redirect: 'follow' });
        text = await getRes.text();
      } else {
        throw postErr;
      }
    }

    const json = JSON.parse(text);
    if (!silent && loaderEl) loaderEl.classList.add('hidden');

    if (json.code === 'UNAUTHORIZED') {
      clearSessionAndGoLogin();
      return json;
    }
    return json;
  } catch (err) {
    if (!silent && loaderEl) loaderEl.classList.add('hidden');
    return { success: false, message: err.message || 'Offline mode' };
  }
}

// ============================================================================
// SESSION & INSTANT SHELL INITIALIZATION
// ============================================================================
function persistSession(data) {
  state.token = data.token;
  state.user = data.user;
  state.business = data.business || null;
  state.branch = data.branch || null;
  state.branches = data.branches || (data.branch ? [data.branch] : []);

  localStorage.setItem('shopdeshk_token', state.token);
  localStorage.setItem('shopdeshk_user', JSON.stringify(state.user));
  localStorage.setItem('shopdeshk_biz', JSON.stringify(state.business));
  localStorage.setItem('shopdeshk_branch', JSON.stringify(state.branch));
  localStorage.setItem('shopdeshk_branches', JSON.stringify(state.branches));
}

function clearSessionAndGoLogin() {
  localStorage.removeItem('shopdeshk_token');
  localStorage.removeItem('shopdeshk_user');
  localStorage.removeItem('shopdeshk_biz');
  localStorage.removeItem('shopdeshk_branch');
  window.location.href = 'index.html';
}

async function logoutUser() {
  apiCall('logout', {}, true);
  clearSessionAndGoLogin();
}

function initAppShell(activeTab, onBackgroundDataReady = null) {
  if (!state.token || !state.user) {
    window.location.href = 'index.html';
    return false;
  }
  const shopEl = document.getElementById('hdrShopName');
  const brEl = document.getElementById('hdrBranchName');
  if (shopEl) shopEl.textContent = state.business ? state.business.BusinessName : 'ShopDeshk';
  if (brEl) brEl.textContent = state.branch ? state.branch.BranchName : 'Main Branch';

  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.getAttribute('data-tab') === activeTab);
  });

  updateSyncIndicator();
  processSyncQueue();

  // Silent background refresh (never blocks UI)
  Promise.all([
    apiCall('getProducts', {}, true),
    apiCall('getSettings', {}, true),
    apiCall('getSales', {}, true)
  ]).then(([pRes, sRes, salesRes]) => {
    if (pRes && pRes.success && Array.isArray(pRes.data) && state.syncQueue.length === 0) {
      saveCache('products', pRes.data);
    }
    if (salesRes && salesRes.success && Array.isArray(salesRes.data)) {
      const unsyncedSales = state.cache.sales.filter(s => String(s.SaleID).startsWith('LOCAL-'));
      saveCache('sales', [...unsyncedSales, ...salesRes.data]);
    }
    if (sRes && sRes.success && sRes.data) {
      state.settings = sRes.data;
      localStorage.setItem('shopdeshk_settings', JSON.stringify(sRes.data));
      if (sRes.data.business) {
        state.business = sRes.data.business;
        localStorage.setItem('shopdeshk_biz', JSON.stringify(sRes.data.business));
        if (shopEl) shopEl.textContent = state.business.BusinessName;
      }
    }
    if (typeof onBackgroundDataReady === 'function') onBackgroundDataReady();
  });

  return true;
}

function findProductByCode(rawCode) {
  const clean = String(rawCode || '').trim().toLowerCase();
  if (!clean) return null;
  const noLeadingZeros = clean.replace(/^0+/, '');
  return state.cache.products.find(p => {
    const b = String(p.Barcode || '').trim().toLowerCase();
    const s = String(p.SKU || '').trim().toLowerCase();
    const id = String(p.ProductID || '').trim().toLowerCase();
    return b === clean || s === clean || id === clean ||
      (noLeadingZeros && (b.replace(/^0+/, '') === noLeadingZeros || s.replace(/^0+/, '') === noLeadingZeros));
  }) || null;
}

function openProfileModal() {
  openModal('Account & Sync Status', `
    <div style="font-size:13px;margin-bottom:14px;background:var(--surface-soft);padding:12px;border-radius:12px;">
      <div style="margin-bottom:4px;"><strong>User:</strong> ${escapeHtml(state.user?.name || state.user?.email || '')}</div>
      <div style="margin-bottom:4px;"><strong>Shop:</strong> ${escapeHtml(state.business?.BusinessName || 'ShopDeshk')}</div>
      <div style="margin-bottom:4px;"><strong>Branch:</strong> ${escapeHtml(state.branch?.BranchName || 'Main Branch')}</div>
      <div style="font-size:11px;color:var(--success);font-weight:700;margin-top:6px;">
        ${state.syncQueue.length ? `⏳ ${state.syncQueue.length} items waiting to sync in background` : '● All local data synced with Google Sheets'}
      </div>
    </div>
    <button class="btn btn-outline btn-block" style="margin-bottom:8px;" onclick="processSyncQueue();showToast('Background sync triggered','info');closeModal();">🔄 Force Sync Now</button>
    <a class="btn btn-outline btn-block" style="margin-bottom:8px;" href="more.html?mod=settings">Shop & QR Settings</a>
    <button class="btn btn-danger btn-block" onclick="logoutUser()">Logout Safely</button>
  `);
}

// ============================================================================
// CUSTOM UPI PAYMENT QR & COFFEE DONATION ENGINE
// ============================================================================
function getActiveMerchantUpi() {
  return (state.settings && state.settings.merchant_upi_id && state.settings.merchant_upi_id.trim())
    ? state.settings.merchant_upi_id.trim()
    : DEFAULT_MERCHANT_UPI;
}

function buildUpiUri(upiId, payeeName, amount = 0, note = 'Bill Payment') {
  const pa = encodeURIComponent(upiId || DEFAULT_MERCHANT_UPI);
  const pn = encodeURIComponent(payeeName || 'ShopDeshk');
  const tn = encodeURIComponent(note);
  const am = Number(amount) > 0 ? `&am=${Number(amount).toFixed(2)}` : '';
  return `upi://pay?pa=${pa}&pn=${pn}${am}&cu=INR&tn=${tn}`;
}

function renderUpiQrCode(elementId, upiId, payeeName, amount = 0, note = 'Payment', size = 140) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.innerHTML = '';
  const upiString = buildUpiUri(upiId, payeeName, amount, note);
  if (typeof QRCode !== 'undefined') {
    new QRCode(el, {
      text: upiString,
      width: size,
      height: size,
      colorDark: '#0f172a',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    el.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(upiString)}" width="${size}" height="${size}" alt="UPI QR" />`;
  }
}

function trackBillAndCheckDonationPopup() {
  let billCount = parseInt(localStorage.getItem('shopdeshk_bill_counter') || '0', 10) + 1;
  localStorage.setItem('shopdeshk_bill_counter', String(billCount));
  if (billCount === 2 || (billCount > 2 && (billCount - 2) % 3 === 0)) {
    setTimeout(() => openCoffeeDonationModal(true), 700);
  }
}

function openCoffeeDonationModal(isAutoPrompt = false) {
  openModal('☕ Donate for Coffee — Support ShopDeshk', `
    <div style="text-align:center;">
      <div style="font-size:34px;margin-bottom:4px;">☕💛</div>
      <div style="font-size:16px;font-weight:800;color:#78350f;">
        ${isAutoPrompt ? 'Enjoying Instant Billing on ShopDeshk?' : 'Buy the Developer a Coffee!'}
      </div>
      <p style="font-size:12px;color:var(--text-secondary);margin:6px 0 12px;line-height:1.45;">
        ShopDeshk gives you POS, Barcode Scanner, Thermal Print, Khata & Inventory <strong>Free</strong>.
        Your coffee support keeps this app fast and free for every shopkeeper!
      </p>
      <div style="display:flex;justify-content:center;gap:6px;margin-bottom:10px;">
        <button type="button" class="btn btn-sm btn-outline" onclick="updateCoffeeQrAmount(29)">₹29</button>
        <button type="button" class="btn btn-sm btn-amber" onclick="updateCoffeeQrAmount(49)">₹49 ☕</button>
        <button type="button" class="btn btn-sm btn-outline" onclick="updateCoffeeQrAmount(99)">₹99</button>
        <button type="button" class="btn btn-sm btn-outline" onclick="updateCoffeeQrAmount(0)">Any ₹</button>
      </div>
      <div class="qr-canvas-box"><div id="modalCoffeeQrCanvas"></div></div>
      <div style="font-size:12px;font-weight:800;color:var(--text);margin-top:4px;">
        UPI ID: <span style="color:var(--primary);">${COFFEE_DONATION_UPI}</span>
      </div>
      <div id="coffeeQrAmtLabel" style="font-size:11px;color:var(--muted);margin-bottom:12px;">Scan with PhonePe, GPay, Paytm or BHIM</div>
      <div class="grid-2">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Continue App →</button>
        <a id="coffeeUpiDeepLink" class="btn btn-primary" href="${buildUpiUri(COFFEE_DONATION_UPI, 'ShopDeshk Coffee', 49, 'Donate for Coffee')}">Pay via UPI App</a>
      </div>
    </div>
  `);
  setTimeout(() => renderUpiQrCode('modalCoffeeQrCanvas', COFFEE_DONATION_UPI, 'ShopDeshk Coffee', 49, 'Donate for Coffee', 165), 80);
}

function updateCoffeeQrAmount(amt) {
  renderUpiQrCode('modalCoffeeQrCanvas', COFFEE_DONATION_UPI, 'ShopDeshk Coffee', amt, 'Donate for Coffee', 165);
  const lbl = document.getElementById('coffeeQrAmtLabel');
  if (lbl) lbl.textContent = amt > 0 ? `Selected Support Amount: ₹${amt}` : 'Scan & enter any amount in your UPI app';
  const link = document.getElementById('coffeeUpiDeepLink');
  if (link) link.href = buildUpiUri(COFFEE_DONATION_UPI, 'ShopDeshk Coffee', amt, 'Donate for Coffee');
}

// ============================================================================
// CAMERA BARCODE SCANNER & THERMAL PRINT 58MM/80MM ENGINE
// ============================================================================
let activeScanner = null;

function playScanBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch (e) {}
}

function stopCameraScanner() {
  if (activeScanner) {
    try { activeScanner.stop().then(() => activeScanner.clear()).catch(() => {}); } catch (e) {}
    activeScanner = null;
  }
}

function openCameraBarcodeScanner(onCodeDetected, title = '📷 Scan Product Barcode') {
  openModal(title, `
    <div id="qrReaderBox"></div>
    <p style="font-size:12px;color:var(--muted);text-align:center;margin:10px 0;">
      Point your phone camera at the barcode (EAN-13, UPC, Code-128, QR)
    </p>
    <div class="grid-2" style="margin-top:8px;">
      <input id="manualBarcodeInput" class="form-control" placeholder="Or type barcode manually..." onkeydown="if(event.key==='Enter'){event.preventDefault();document.getElementById('manualBarcodeBtn').click();}" />
      <button class="btn btn-primary" id="manualBarcodeBtn">Add Code</button>
    </div>
  `);

  document.getElementById('manualBarcodeBtn').onclick = () => {
    const code = document.getElementById('manualBarcodeInput')?.value.trim();
    if (!code) return;
    closeModal();
    onCodeDetected(code);
  };

  setTimeout(() => {
    try {
      if (typeof Html5Qrcode === 'undefined') {
        document.getElementById('qrReaderBox').innerHTML = '<div style="color:#fff;padding:24px;text-align:center;font-size:13px;">Enter barcode manually below.</div>';
        return;
      }
      activeScanner = new Html5Qrcode('qrReaderBox');
      let lastScanTime = 0;
      activeScanner.start(
        { facingMode: 'environment' },
        { fps: 14, qrbox: { width: 250, height: 140 } },
        (decodedText) => {
          const now = Date.now();
          if (now - lastScanTime < 1300) return;
          lastScanTime = now;
          onCodeDetected(decodedText);
        },
        () => {}
      ).catch(() => {
        document.getElementById('qrReaderBox').innerHTML = '<div style="color:#fca5a5;padding:20px;text-align:center;font-size:13px;">Camera unavailable or blocked. Type barcode below.</div>';
      });
    } catch (e) {}
  }, 120);
}

function calcCartGrandTotal() {
  let tot = 0;
  state.posCart.forEach(it => {
    const base = it.qty * it.price;
    tot += base + (base * ((Number(it.gstRate) || 0) / 100));
  });
  return +tot.toFixed(2);
}

function addToPosCart(productId, addQty = 1) {
  const prod = state.cache.products.find(p => p.ProductID === productId);
  if (!prod) return false;
  const availStock = Number(prod.CurrentStock) || 0;
  if (availStock <= 0) {
    showToast(`Out of stock: ${prod.Name} (0 available)`, 'error');
    return false;
  }
  const existing = state.posCart.find(c => c.productId === productId);
  const currentInCart = existing ? Number(existing.qty) : 0;
  if (currentInCart + addQty > availStock) {
    showToast(`Only ${availStock} ${prod.Unit || 'pc'} available for ${prod.Name}!`, 'error');
    return false;
  }
  if (existing) {
    existing.qty = +(currentInCart + addQty).toFixed(3);
  } else {
    state.posCart.push({
      productId: prod.ProductID,
      barcode: prod.Barcode || '',
      sku: prod.SKU || '',
      name: prod.Name,
      unit: prod.Unit || 'pc',
      qty: addQty,
      price: Number(prod.SellingPrice) || 0,
      discount: 0,
      gstRate: Number(prod.GSTRate) || 0
    });
  }
  saveCartState();
  return true;
}

// Local-First Instant Product Save (Updates localStorage immediately + queues Google Sheets sync)
function saveProductLocalFirst(prodData) {
  const tempId = 'LOCAL-PRD-' + Date.now();
  const newProd = Object.assign({
    ProductID: tempId,
    CurrentStock: Number(prodData.OpeningStock) || 0,
    MinStock: Number(prodData.MinStock) || 5,
    GSTRate: Number(prodData.GSTRate) || 0,
    Unit: prodData.Unit || 'PCS',
    Category: prodData.Category || 'General',
    ImageURL: prodData.ImageURL || ''
  }, prodData);

  state.cache.products.unshift(newProd);
  saveCache('products', state.cache.products);
  state.syncQueue.push({
    id: 'Q-' + Date.now(),
    action: 'saveProduct',
    _tempId: tempId,
    data: prodData,
    createdAt: Date.now()
  });
  saveSyncQueue();
  setTimeout(processSyncQueue, 300);
  return newProd;
}

// Local-First Instant Sale Creation (Generates bill & thermal print in 0ms + syncs to Sheets in background)
function createSaleLocalFirst(salePayload) {
  const now = new Date().toISOString();
  const invNum = 'INV-' + String(Date.now()).slice(-6);
  let subTotal = 0, taxTotal = 0;

  const processedItems = salePayload.items.map(it => {
    const qty = Number(it.qty) || 1;
    const price = Number(it.price) || 0;
    const gst = Number(it.gstRate) || 0;
    const base = qty * price;
    const taxAmt = +(base * (gst / 100)).toFixed(2);
    subTotal += base;
    taxTotal += taxAmt;

    // Deduct stock locally right away
    const prod = state.cache.products.find(p => p.ProductID === it.productId);
    if (prod) {
      prod.CurrentStock = Math.max(0, (Number(prod.CurrentStock) || 0) - qty);
    }

    return {
      ProductID: it.productId,
      ProductName: it.name,
      Qty: qty,
      UnitPrice: price,
      Discount: 0,
      GSTRate: gst,
      TaxAmount: taxAmt,
      LineTotal: +(base + taxAmt).toFixed(2)
    };
  });

  saveCache('products', state.cache.products);

  const disc = Number(salePayload.discountTotal) || 0;
  const grandTotal = Math.max(0, +(subTotal - disc + taxTotal).toFixed(2));
  const mode = salePayload.paymentMode || 'Cash';
  const paidAmount = mode === 'Credit' ? 0 : (salePayload.paidAmount !== undefined ? Number(salePayload.paidAmount) : grandTotal);
  const dueAmount = +(grandTotal - paidAmount).toFixed(2);

  const saleObj = {
    SaleID: 'LOCAL-SALE-' + Date.now(),
    InvoiceNo: invNum,
    SaleDate: now.slice(0, 10),
    CustomerID: salePayload.customerId || 'WALK-IN',
    CustomerName: salePayload.customerName || 'Walk-in Customer',
    CustomerMobile: salePayload.customerMobile || '',
    SubTotal: +subTotal.toFixed(2),
    DiscountTotal: disc,
    TaxTotal: +taxTotal.toFixed(2),
    GrandTotal: grandTotal,
    PaidAmount: paidAmount,
    DueAmount: dueAmount,
    PaymentMode: mode,
    Status: dueAmount > 0 ? 'Credit' : 'Paid'
  };

  state.cache.sales.unshift(saleObj);
  saveCache('sales', state.cache.sales);
  enqueueBackgroundSync('createSale', salePayload);

  return { sale: saleObj, items: processedItems };
}

function buildThermalReceiptHtml(sale, items, paperWidth = '80mm') {
  const biz = state.business || {};
  const terms = state.settings.invoice_terms || 'Thank you! Visit again.';
  const widthClass = paperWidth === '58mm' ? 'thermal-58' : 'thermal-80';
  const totalQty = items.reduce((a, b) => a + (Number(b.Qty) || 0), 0);
  const upiId = getActiveMerchantUpi();
  const payAmt = Number(sale.DueAmount) > 0 ? Number(sale.DueAmount) : Number(sale.GrandTotal);
  const upiUri = buildUpiUri(upiId, biz.BusinessName || 'ShopDeshk', payAmt, 'Bill ' + sale.InvoiceNo);

  return `
    <div class="thermal-receipt ${widthClass}">
      <div style="text-align:center;">
        <div style="font-size:15px;font-weight:900;text-transform:uppercase;">${escapeHtml(biz.BusinessName || 'SHOPDESHK STORE')}</div>
        ${biz.Address ? `<div>${escapeHtml(biz.Address)} ${escapeHtml(biz.City || '')}</div>` : ''}
        ${biz.Mobile ? `<div>Ph: ${escapeHtml(biz.Mobile)}</div>` : ''}
        ${biz.GSTIN ? `<div>GSTIN: ${escapeHtml(biz.GSTIN)}</div>` : ''}
      </div>
      <div class="thermal-divider"></div>
      <div style="display:flex;justify-content:space-between;">
        <span>Bill: <strong>${escapeHtml(sale.InvoiceNo)}</strong></span>
        <span>${escapeHtml(String(sale.SaleDate).slice(0,10))}</span>
      </div>
      <div>Cust: ${escapeHtml(sale.CustomerName || 'Walk-in')}</div>
      <div>Pay: ${escapeHtml(sale.PaymentMode || 'Cash')}</div>
      <div class="thermal-divider"></div>
      <table style="width:100%;border-collapse:collapse;font-family:'Courier New',monospace;font-size:inherit;">
        <thead>
          <tr style="border-bottom:1px dashed #000;">
            <th style="text-align:left;padding:2px 0;background:none;color:#000;">ITEM</th>
            <th style="text-align:right;padding:2px 0;background:none;color:#000;">QTY</th>
            <th style="text-align:right;padding:2px 0;background:none;color:#000;">RATE</th>
            <th style="text-align:right;padding:2px 0;background:none;color:#000;">AMT</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(it => `
            <tr><td colspan="4" style="padding:3px 0 0;font-weight:700;border:none;">${escapeHtml(it.ProductName)}</td></tr>
            <tr style="border-bottom:1px dotted #999;">
              <td style="padding:0 0 3px;border:none;"></td>
              <td style="text-align:right;padding:0 0 3px;border:none;">${it.Qty}</td>
              <td style="text-align:right;padding:0 0 3px;border:none;">${Number(it.UnitPrice).toFixed(2)}</td>
              <td style="text-align:right;padding:0 0 3px;font-weight:700;border:none;">${Number(it.LineTotal).toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="thermal-divider"></div>
      <div style="display:flex;justify-content:space-between;"><span>Items / Qty:</span><span>${items.length} / ${totalQty}</span></div>
      <div style="display:flex;justify-content:space-between;"><span>Subtotal:</span><span>${fmtMoney(sale.SubTotal)}</span></div>
      ${Number(sale.DiscountTotal) > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Discount:</span><span>-${fmtMoney(sale.DiscountTotal)}</span></div>` : ''}
      ${Number(sale.TaxTotal) > 0 ? `<div style="display:flex;justify-content:space-between;"><span>GST Tax:</span><span>${fmtMoney(sale.TaxTotal)}</span></div>` : ''}
      <div class="thermal-divider"></div>
      <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:900;">
        <span>GRAND TOTAL:</span><span>${fmtMoney(sale.GrandTotal)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;"><span>Paid:</span><span>${fmtMoney(sale.PaidAmount)}</span></div>
      ${Number(sale.DueAmount) > 0 ? `<div style="display:flex;justify-content:space-between;font-weight:700;"><span>Balance Due:</span><span>${fmtMoney(sale.DueAmount)}</span></div>` : ''}
      <div class="thermal-divider"></div>
      <div style="text-align:center;margin:6px 0;">
        <div style="font-size:10px;font-weight:700;">SCAN TO PAY VIA UPI</div>
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(upiUri)}" style="width:96px;height:96px;margin:4px auto;display:block;" alt="UPI QR" />
        <div style="font-size:10px;font-weight:700;">${escapeHtml(upiId)}</div>
      </div>
      <div class="thermal-divider"></div>
      <div style="text-align:center;font-size:10px;margin-top:4px;">
        <div>${escapeHtml(terms)}</div>
        <div style="margin-top:2px;">Powered by ShopDeshk POS</div>
      </div>
    </div>
  `;
}

function triggerDirectThermalPrint(sale, items, paperWidth = '80mm') {
  if (!sale || !items) return;
  const receiptHtml = buildThermalReceiptHtml(sale, items, paperWidth);
  const printArea = document.getElementById('printArea');
  printArea.innerHTML = receiptHtml;
  printArea.classList.remove('hidden');
  setTimeout(() => {
    window.print();
    printArea.classList.add('hidden');
  }, 120);
}

function buildInvoiceHtml(sale, items, tplId) {
  if (tplId === 'TPL-02') return buildThermalReceiptHtml(sale, items, '80mm');
  const tpl = INVOICE_TEMPLATES.find(t => t.id === tplId) || INVOICE_TEMPLATES[0];
  const biz = state.business || {};
  const terms = state.settings.invoice_terms || 'Thank you for your business!';

  return `
    <div style="font-family:sans-serif;color:#0f172a;max-width:100%;margin:0 auto;">
      <div style="border-bottom:2px solid ${tpl.accent};padding-bottom:8px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div style="font-size:18px;font-weight:800;color:${tpl.accent};">${escapeHtml(biz.BusinessName || 'ShopDeshk Store')}</div>
          <div style="font-size:11px;color:#475569;">${escapeHtml(biz.Address || '')} ${escapeHtml(biz.City || '')}</div>
          <div style="font-size:11px;color:#475569;">Phone: ${escapeHtml(biz.Mobile || '')} ${biz.GSTIN ? ' | GSTIN: ' + escapeHtml(biz.GSTIN) : ''}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:13px;font-weight:800;">TAX INVOICE</div>
          <div style="font-size:11px;"><strong>#${escapeHtml(sale.InvoiceNo)}</strong></div>
          <div style="font-size:11px;">Date: ${escapeHtml(String(sale.SaleDate).slice(0,10))}</div>
        </div>
      </div>
      <div style="font-size:12px;margin-bottom:10px;background:#f8fafc;padding:6px 8px;border-radius:6px;">
        <strong>Bill To:</strong> ${escapeHtml(sale.CustomerName)} ${sale.CustomerMobile ? '(' + escapeHtml(sale.CustomerMobile) + ')' : ''}
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">
        <thead>
          <tr style="background:${tpl.accent};color:#fff;">
            <th style="padding:6px;text-align:left;color:#fff;background:${tpl.accent};">Item</th>
            <th style="padding:6px;text-align:right;color:#fff;background:${tpl.accent};">Qty</th>
            <th style="padding:6px;text-align:right;color:#fff;background:${tpl.accent};">Price</th>
            <th style="padding:6px;text-align:right;color:#fff;background:${tpl.accent};">Tax</th>
            <th style="padding:6px;text-align:right;color:#fff;background:${tpl.accent};">Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(it => `
            <tr style="border-bottom:1px solid #e2e8f0;">
              <td style="padding:6px;">${escapeHtml(it.ProductName)}</td>
              <td style="padding:6px;text-align:right;">${it.Qty}</td>
              <td style="padding:6px;text-align:right;">${fmtMoney(it.UnitPrice)}</td>
              <td style="padding:6px;text-align:right;">${fmtMoney(it.TaxAmount)}</td>
              <td style="padding:6px;text-align:right;font-weight:700;">${fmtMoney(it.LineTotal)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:8px;">
        <div style="max-width:55%;">
          <div><strong>Payment Mode:</strong> ${escapeHtml(sale.PaymentMode)}</div>
          <div style="margin-top:6px;color:#64748b;"><strong>Terms:</strong> ${escapeHtml(terms)}</div>
        </div>
        <div style="text-align:right;min-width:140px;">
          <div>Subtotal: ${fmtMoney(sale.SubTotal)}</div>
          <div>Discount: -${fmtMoney(sale.DiscountTotal)}</div>
          <div>Tax: ${fmtMoney(sale.TaxTotal)}</div>
          <div style="font-size:14px;font-weight:800;color:${tpl.accent};border-top:1px solid #cbd5e1;margin-top:3px;padding-top:3px;">Grand Total: ${fmtMoney(sale.GrandTotal)}</div>
          <div>Paid: ${fmtMoney(sale.PaidAmount)}</div>
          <div style="color:#dc2626;font-weight:700;">Due: ${fmtMoney(sale.DueAmount)}</div>
        </div>
      </div>
    </div>
  `;
}

function showInvoiceSuccessModal(sale, items, templateId) {
  window._lastPrintedSale = sale;
  window._lastPrintedItems = items;
  const activeTpl = templateId || state.settings.invoice_template || 'TPL-02';
  const html = buildInvoiceHtml(sale, items, activeTpl);
  const upiId = getActiveMerchantUpi();
  const payAmt = Number(sale.DueAmount) > 0 ? Number(sale.DueAmount) : Number(sale.GrandTotal);
  const upiLink = buildUpiUri(upiId, state.business?.BusinessName || 'ShopDeshk', payAmt, `Bill ${sale.InvoiceNo}`);

  const waText = encodeURIComponent(
    `*${state.business?.BusinessName || 'ShopDeshk'}*\nInvoice: ${sale.InvoiceNo}\nDate: ${String(sale.SaleDate).slice(0,10)}\nTotal: ${fmtMoney(sale.GrandTotal)}\nPaid: ${fmtMoney(sale.PaidAmount)}\nDue: ${fmtMoney(sale.DueAmount)}\nPay UPI: ${upiId}\nThank you for your business!`
  );
  const waPhone = sale.CustomerMobile ? `https://wa.me/91${sale.CustomerMobile.replace(/\D/g,'')}?text=${waText}` : `https://wa.me/?text=${waText}`;

  openModal(`Invoice ${sale.InvoiceNo}`, `
    <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
      <button class="btn btn-sm btn-primary" onclick="triggerDirectThermalPrint(window._lastPrintedSale, window._lastPrintedItems, '80mm')">🖨️ Thermal 80mm</button>
      <button class="btn btn-sm btn-outline" onclick="triggerDirectThermalPrint(window._lastPrintedSale, window._lastPrintedItems, '58mm')">🧾 58mm Mini</button>
      <button class="btn btn-sm btn-outline" onclick="printA4Invoice()">📄 A4 / PDF</button>
      <a class="btn btn-sm btn-success" href="${waPhone}" target="_blank" rel="noopener">💬 WhatsApp</a>
    </div>
    <div class="qr-pay-card">
      <div style="font-size:12px;font-weight:800;color:var(--primary);">📲 Scan & Pay Bill via UPI (${fmtMoney(payAmt)})</div>
      <div class="qr-canvas-box"><div id="invoiceBillQrCanvas"></div></div>
      <div style="font-size:11px;font-weight:700;color:var(--text);">UPI ID: ${escapeHtml(upiId)}</div>
      <a class="btn btn-sm btn-outline" style="margin-top:6px;" href="${upiLink}">Open UPI App to Pay</a>
    </div>
    <div id="invoicePreviewContainer" style="border:1px solid var(--border);border-radius:12px;padding:12px;background:#fff;">${html}</div>
  `);

  setTimeout(() => renderUpiQrCode('invoiceBillQrCanvas', upiId, state.business?.BusinessName || 'ShopDeshk', payAmt, `Bill ${sale.InvoiceNo}`, 135), 80);
}

function printA4Invoice() {
  const pa = document.getElementById('printArea');
  pa.innerHTML = document.getElementById('invoicePreviewContainer').innerHTML;
  pa.classList.remove('hidden');
  window.print();
  pa.classList.add('hidden');
}

function uploadFileToDrive(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await apiCall('uploadFile', { fileName: file.name, mimeType: file.type, base64: reader.result }, true);
      resolve(res.success ? res.data : null);
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// AUTOMATIC MULTI-SOURCE & GOOGLE IMAGE BARCODE LOOKUP (HOSTS IMAGE URL IN SHEET)
// ============================================================================
async function lookupProductByBarcodeOnline(barcode) {
  const cleanCode = String(barcode || '').trim();
  if (!cleanCode) return { found: false, barcode: '' };

  // 1. Parallel Open Catalogs (OpenFoodFacts, OpenProducts, OpenBeauty) -> returns Name + Brand + Category + Hosted Image URL
  const openEndpoints = [
    { url: `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cleanCode)}.json`, src: 'OpenFoodFacts' },
    { url: `https://world.openproductsfacts.org/api/v2/product/${encodeURIComponent(cleanCode)}.json`, src: 'OpenProducts' },
    { url: `https://world.openbeautyfacts.org/api/v2/product/${encodeURIComponent(cleanCode)}.json`, src: 'OpenBeauty' }
  ];

  const openPromises = openEndpoints.map(async (ep) => {
    try {
      const res = await fetch(ep.url);
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.status === 1 && data.product) {
        const p = data.product;
        const name = p.product_name || p.product_name_en || p.generic_name || '';
        const brand = (p.brands || '').split(',')[0].trim();
        const qtyStr = p.quantity || '';
        const fullName = [brand, name, qtyStr].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
        const catRaw = (p.categories_tags && p.categories_tags[0]) ? p.categories_tags[0].replace(/^en:/, '').replace(/-/g, ' ') : 'General';
        const category = catRaw.charAt(0).toUpperCase() + catRaw.slice(1);
        const image = p.image_front_small_url || p.image_front_url || p.image_url || '';
        if (fullName) {
          return { found: true, source: ep.src, name: fullName, brand, category, image, mrp: 0 };
        }
      }
    } catch (e) {}
    return null;
  });

  const openResults = await Promise.all(openPromises);
  const hit = openResults.find(r => r && r.found);
  if (hit) return hit;

  // 2. Backend Apps Script Google + Web Image/Title Auto-Lookup
  try {
    const gsRes = await apiCall('lookupBarcodeGoogle', { barcode: cleanCode }, true);
    if (gsRes && gsRes.success && gsRes.data && gsRes.data.name) {
      return {
        found: true,
        source: gsRes.message || 'Google Auto-Detect',
        name: gsRes.data.name,
        brand: gsRes.data.brand || '',
        category: gsRes.data.category || 'General',
        image: gsRes.data.image || '',
        mrp: Number(gsRes.data.mrp) || 0
      };
    }
  } catch (e) {}

  return { found: false, barcode: cleanCode };
}

function openGoogleBarcodeSearch(barcode) {
  const q = encodeURIComponent(`"${barcode}" product name price`);
  window.open(`https://www.google.com/search?q=${q}`, '_blank', 'noopener');
}

// ============================================================================
// AUTOMATIC BACKGROUND PHOTO FILLER FOR ALL EXISTING PRODUCTS + CAMERA/GALLERY
// ============================================================================
let _isBackfillingPhotos = false;
async function autoBackfillMissingProductPhotos(onEachUpdated = null) {
  if (_isBackfillingPhotos || !state.cache.products.length) return;
  const missing = state.cache.products.filter(p => !p.ImageURL && !p._photoSearched);
  if (!missing.length) return;

  _isBackfillingPhotos = true;
  for (const prod of missing) {
    prod._photoSearched = true;
    try {
      const info = await lookupProductByBarcodeOrNameOnline(prod.Barcode || '', prod.Name || '');
      if (info && info.image) {
        prod.ImageURL = info.image;
        saveCache('products', state.cache.products);
        if (!String(prod.ProductID).startsWith('LOCAL-')) {
          enqueueBackgroundSync('updateProduct', Object.assign({}, prod, { ImageURL: info.image }));
        }
        if (typeof onEachUpdated === 'function') onEachUpdated();
      }
    } catch (e) {}
    await new Promise(r => setTimeout(r, 350)); // Gentle pacing
  }
  _isBackfillingPhotos = false;
}

async function lookupProductByBarcodeOrNameOnline(barcode, name = '') {
  const cleanCode = String(barcode || '').trim();
  const cleanName = String(name || '').trim();

  // 1. Direct Barcode Lookup first
  if (cleanCode) {
    const byCode = await lookupProductByBarcodeOnline(cleanCode);
    if (byCode && byCode.found && byCode.image) return byCode;
  }

  // 2. OpenFoodFacts Name Search (Matches Indian biscuits, oils, masala, snacks by name!)
  if (cleanName) {
    try {
      const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(cleanName)}&search_simple=1&action=process&json=1&page_size=4`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.products) && data.products.length > 0) {
          const hit = data.products.find(x => x.image_front_small_url || x.image_url);
          if (hit) {
            return {
              found: true,
              source: 'Product Photo Catalog',
              name: cleanName,
              image: hit.image_front_small_url || hit.image_front_url || hit.image_url || ''
            };
          }
        }
      }
    } catch (e) {}

    // 3. Backend Apps Script lookup by Name
    try {
      const gsRes = await apiCall('lookupBarcodeGoogle', { barcode: cleanCode, name: cleanName }, true);
      if (gsRes && gsRes.success && gsRes.data && gsRes.data.image) {
        return { found: true, source: 'Auto-Photo', name: cleanName, image: gsRes.data.image };
      }
    } catch (e) {}
  }

  return { found: false, name: cleanName, image: '' };
}

// Compress Camera/Gallery image to fast lightweight DataURL (for instant local display + Google Drive upload)
function processSelectedProductPhoto(file) {
  return new Promise((resolve) => {
    if (!file) { resolve(null); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 360;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
          else { w = Math.round(w * (maxDim / h)); h = maxDim; }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.78);
        resolve({ base64: compressedBase64, fileName: file.name || 'product.jpg', mimeType: 'image/jpeg' });
      };
      img.onerror = () => resolve({ base64: ev.target.result, fileName: file.name, mimeType: file.type });
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}


let _selectedPhotoPayload = null;

function handleProductPhotoInput(inputEl, previewImgId) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  processSelectedProductPhoto(file).then(res => {
    if (!res) return;
    _selectedPhotoPayload = res;
    const prev = document.getElementById(previewImgId);
    if (prev) {
      prev.innerHTML = `<img src="${res.base64}" style="width:100%;height:100%;object-fit:cover;" alt="Preview" />`;
    }
    showToast('Photo selected!', 'success');
  });
}

async function autoFetchPhotoByNameInModal(nameInputId, barcodeInputId, previewImgId, hiddenUrlId) {
  const nameVal = document.getElementById(nameInputId)?.value.trim() || '';
  const codeVal = document.getElementById(barcodeInputId)?.value.trim() || '';
  if (!nameVal && !codeVal) {
    showToast('Enter product name or barcode first', 'info');
    return;
  }
  showToast('Searching product photo...', 'info');
  const info = await lookupProductByBarcodeOrNameOnline(codeVal, nameVal);
  if (info && info.image) {
    _selectedPhotoPayload = null;
    const hid = document.getElementById(hiddenUrlId);
    if (hid) hid.value = info.image;
    const prev = document.getElementById(previewImgId);
    if (prev) prev.innerHTML = `<img src="${escapeHtml(info.image)}" style="width:100%;height:100%;object-fit:contain;" />`;
    showToast('Product photo found!', 'success');
  } else {
    showToast('No online photo found. Use Camera or Gallery below!', 'warning');
  }
}

async function resolveFinalProductImageUrl(existingUrl) {
  if (_selectedPhotoPayload && _selectedPhotoPayload.base64) {
    const localPreviewUrl = _selectedPhotoPayload.base64;
    const payloadToUpload = _selectedPhotoPayload;
    _selectedPhotoPayload = null;
    // Upload to Google Drive in background and return immediate preview URL
    apiCall('uploadFile', payloadToUpload, true).then(upRes => {
      if (upRes && upRes.success && upRes.data && upRes.data.url) {
        // Update cached product with permanent Google Drive URL
        const target = state.cache.products.find(p => p.ImageURL === localPreviewUrl);
        if (target) {
          target.ImageURL = upRes.data.url;
          saveCache('products', state.cache.products);
          if (!String(target.ProductID).startsWith('LOCAL-')) {
            enqueueBackgroundSync('updateProduct', target);
          }
        }
      }
    });
    return localPreviewUrl;
  }
  return existingUrl || '';
}


// ============================================================================
// AUTO-GENERATED BARCODE FOR LOOSE PRODUCTS (21XXXXXX IN-STORE PREFIX)
// ============================================================================
function generateAutoLooseBarcode() {
  // Generate unique 8-digit scannable numeric barcode starting with '21' (In-Store Loose Prefix)
  let maxSeq = 100;
  state.cache.products.forEach(p => {
    const b = String(p.Barcode || '').trim();
    if (/^21\d{6}$/.test(b)) {
      const num = parseInt(b.slice(2), 10);
      if (!isNaN(num) && num > maxSeq) maxSeq = num;
    }
  });
  const nextCode = '21' + String(maxSeq + 1).padStart(6, '0');
  return nextCode;
}

function renderBarcodeSvg(svgId, codeValue) {
  const el = document.getElementById(svgId);
  if (!el || !codeValue) return;
  if (typeof JsBarcode !== 'undefined') {
    try {
      JsBarcode('#' + svgId, String(codeValue), {
        format: 'CODE128',
        lineColor: '#0f172a',
        width: 2,
        height: 48,
        displayValue: true,
        fontSize: 13,
        margin: 4
      });
    } catch (e) {}
  }
}

function printProductBarcodeLabel(productId) {
  const p = state.cache.products.find(x => x.ProductID === productId);
  if (!p) return;
  const code = p.Barcode || p.SKU || p.ProductID;
  const unitLbl = p.Unit === 'kg' ? '/ kg' : '/ pc';
  const pa = document.getElementById('printArea');
  if (!pa) return;

  pa.innerHTML = `
    <div style="width:54mm;padding:6px;text-align:center;font-family:sans-serif;border:1px dashed #999;margin:0 auto;">
      <div style="font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.Name)}</div>
      <div style="font-size:14px;font-weight:900;margin:2px 0;">${fmtMoney(p.SellingPrice)} <span style="font-size:10px;font-weight:600;">${unitLbl}</span></div>
      <svg id="printLabelBarcodeSvg"></svg>
    </div>
  `;
  pa.classList.remove('hidden');
  renderBarcodeSvg('printLabelBarcodeSvg', code);
  setTimeout(() => {
    window.print();
    pa.classList.add('hidden');
  }, 150);
}
