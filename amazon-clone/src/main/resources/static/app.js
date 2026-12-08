/* Amazon Clone storefront — talks to the real backend on the same origin.
   API: GET /api/products, GET /api/categories, GET/POST /api/cart,
   DELETE /api/cart/{id}, POST/GET /api/orders. Demo user id is 1 (no login). */

const DEMO_USER_ID = 1;
const state = { products: [], cart: [], category: 'all', query: '', detailQty: 1, detailId: null };

const $ = (id) => document.getElementById(id);
const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n || 0));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function starsFor(rating) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(rating || 0))));
  return '★★★★★'.slice(0, filled) + '☆☆☆☆☆'.slice(0, 5 - filled);
}

/* ---------- API helpers ---------- */
async function api(path, options) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) {
    const msg = (data && (data.message || data.error)) || text || ('Request failed: ' + res.status);
    throw new Error(msg);
  }
  return data;
}
function showApiError(msg) {
  $('apiError').hidden = false;
  $('apiErrorMsg').textContent = msg;
}
function hideApiError() { $('apiError').hidden = true; }

let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- Views ---------- */
function showView(name) {
  ['home', 'product', 'cart', 'orders', 'success'].forEach((v) => { $('view-' + v).hidden = v !== name; });
  $('banner').style.display = name === 'home' ? '' : 'none';
  $('catStrip').style.display = name === 'home' ? '' : 'none';
  window.scrollTo({ top: 0 });
}

/* ---------- Category art (inline SVG, one per category) ---------- */
function tileClass(category) {
  const c = (category || '').toLowerCase();
  if (c.includes('electronic')) return 'tile-electronics';
  if (c.includes('fashion')) return 'tile-fashion';
  if (c.includes('home')) return 'tile-home';
  if (c.includes('book')) return 'tile-books';
  return 'tile-default';
}
function categoryArt(category) {
  const c = (category || '').toLowerCase();
  if (c.includes('electronic')) return '<svg viewBox="0 0 24 24" fill="#1565c0"><path d="M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm-5 18.5a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zM18 14H6V4h12v10z"/></svg>';
  if (c.includes('fashion')) return '<svg viewBox="0 0 24 24" fill="#ad1457"><path d="M21.4 11.05 18 7.5V6a1 1 0 0 0-1-1h-.5A3.5 3.5 0 0 0 13 8.5V9h-2V8.5A3.5 3.5 0 0 0 7.5 5H7a1 1 0 0 0-1 1v1.5L2.6 11.05A1 1 0 0 0 2.5 12.6l1.4 1.4V20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6l1.4-1.4a1 1 0 0 0-.1-1.55z"/></svg>';
  if (c.includes('home')) return '<svg viewBox="0 0 24 24" fill="#ef6c00"><path d="M12 3 2 12h3v8h6v-6h2v6h6v-8h3L12 3z"/></svg>';
  if (c.includes('book')) return '<svg viewBox="0 0 24 24" fill="#2e7d32"><path d="M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/></svg>';
  return '<svg viewBox="0 0 24 24" fill="#5e35b1"><path d="M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>';
}
function tileHTML(p) {
  if (p.imageUrl) {
    return '<img src="' + esc(p.imageUrl) + '" alt="' + esc(p.name) + '" onerror="this.outerHTML=\'<div class=&quot;tile ' + tileClass(p.category) + '&quot;>' + categoryArt(p.category).replace(/"/g, '&quot;') + '</div>\'">';
  }
  return '<div class="tile ' + tileClass(p.category) + '">' + categoryArt(p.category) + '</div>';
}
function stockHTML(p) {
  if (p.stockQuantity <= 0) return '<div class="stock low">Out of stock</div>';
  if (p.stockQuantity <= 20) return '<div class="stock low">Only ' + p.stockQuantity + ' left in stock - order soon.</div>';
  return '<div class="stock">In Stock</div>';
}

/* ---------- Products ---------- */
async function loadProducts() {
  try {
    let url = '/api/products?size=100';
    if (state.category !== 'all') url += '&category=' + encodeURIComponent(state.category);
    const data = await api(url);
    state.products = Array.isArray(data) ? data : (data.content || []);
    hideApiError();
    renderGrid();
  } catch (e) {
    showApiError('Backend not reachable (' + e.message + '). Start it with: docker compose up -d --build (this store runs on port 8081)');
    $('productGrid').innerHTML = '';
    $('emptyState').hidden = true;
  }
}
function filteredProducts() {
  const q = state.query.trim().toLowerCase();
  if (!q) return state.products;
  return state.products.filter((p) => (p.name + ' ' + (p.description || '') + ' ' + (p.category || '')).toLowerCase().includes(q));
}
function renderGrid() {
  const list = filteredProducts();
  $('resultCount').textContent = list.length + (list.length === 1 ? ' product' : ' products');
  $('sectionTitle').textContent = state.category === 'all' ? 'Deals of the Day' : state.category.charAt(0).toUpperCase() + state.category.slice(1);
  $('emptyState').hidden = list.length > 0;
  $('productGrid').innerHTML = list.map((p) => `
    <article class="card" data-id="${p.id}">
      ${tileHTML(p)}
      <div class="card-name">${esc(p.name)}</div>
      <div class="rating-row"><span class="stars">${starsFor(p.rating)}</span><span class="rating-num">${Number(p.rating).toFixed(1)}</span></div>
      <div class="card-price">${usd(p.price)}</div>
      <div class="delivery">FREE delivery</div>
      ${stockHTML(p)}
      <div class="card-actions">
        <button class="btn btn-cart" data-act="cart" ${p.stockQuantity <= 0 ? 'disabled' : ''}>Add to Cart</button>
        <button class="btn btn-buy" data-act="buy" ${p.stockQuantity <= 0 ? 'disabled' : ''}>Buy Now</button>
      </div>
    </article>`).join('');
}

async function refreshCartCount() {
  try {
    const items = await api('/api/cart?userId=' + DEMO_USER_ID);
    state.cart = Array.isArray(items) ? items : [];
    $('cartCount').textContent = state.cart.reduce((n, it) => n + (it.quantity || 0), 0);
  } catch (e) { /* cart count stays; the grid error banner already explains */ }
}

async function addToCart(productId, qty) {
  try {
    await api('/api/cart', { method: 'POST', body: JSON.stringify({ userId: DEMO_USER_ID, productId, quantity: qty || 1 }) });
    await refreshCartCount();
    toast('Added to cart');
  } catch (e) { toast(e.message); }
}

/* ---------- Product detail ---------- */
function showProduct(id) {
  const p = state.products.find((x) => x.id === id);
  if (!p) return;
  state.detailId = id;
  state.detailQty = 1;
  $('productDetail').innerHTML = `
    ${tileHTML(p)}
    <div>
      <h2>${esc(p.name)}</h2>
      <div class="rating-row"><span class="stars">${starsFor(p.rating)}</span><span class="rating-num">${Number(p.rating).toFixed(1)}</span></div>
      <div class="card-price">${usd(p.price)}</div>
      <p class="desc">${esc(p.description || '')}</p>
      ${stockHTML(p)}
      <div class="qty-row">Quantity
        <button id="qtyMinus" aria-label="Decrease quantity">&minus;</button>
        <strong id="qtyVal">1</strong>
        <button id="qtyPlus" aria-label="Increase quantity">+</button>
      </div>
      <div class="detail-actions">
        <button class="btn btn-cart" id="detailAdd">Add to Cart</button>
        <button class="btn btn-buy" id="detailBuy">Buy Now</button>
      </div>
    </div>`;
  $('qtyMinus').onclick = () => { state.detailQty = Math.max(1, state.detailQty - 1); $('qtyVal').textContent = state.detailQty; };
  $('qtyPlus').onclick = () => { state.detailQty = Math.min(p.stockQuantity || 99, state.detailQty + 1); $('qtyVal').textContent = state.detailQty; };
  $('detailAdd').onclick = () => addToCart(p.id, state.detailQty);
  $('detailBuy').onclick = async () => { await addToCart(p.id, state.detailQty); renderCart(); showView('cart'); };
  showView('product');
}

/* ---------- Cart ---------- */
function productById(id) { return state.products.find((p) => p.id === id); }
async function renderCart() {
  try {
    const items = await api('/api/cart?userId=' + DEMO_USER_ID);
    state.cart = Array.isArray(items) ? items : [];
    hideApiError();
  } catch (e) { showApiError('Could not load cart: ' + e.message); return; }
  const box = $('cartItems');
  if (state.cart.length === 0) {
    box.innerHTML = '<div class="cart-empty">Your cart is empty.<br>Add something from the deals above.</div>';
    $('priceCard').innerHTML = '';
    return;
  }
  let total = 0;
  box.innerHTML = state.cart.map((it) => {
    const p = productById(it.productId);
    const name = p ? p.name : ('Product #' + it.productId);
    const price = p ? Number(p.price) : 0;
    total += price * (it.quantity || 0);
    return `<div class="cart-line">
      ${p ? tileHTML(p) : '<div class="tile tile-default"></div>'}
      <div>
        <div class="name">${esc(name)}</div>
        <div class="price">${usd(price)} &times; ${it.quantity}</div>
        <button class="remove-btn" data-remove="${it.id}">Remove</button>
      </div>
      <div class="price">${usd(price * (it.quantity || 0))}</div>
    </div>`;
  }).join('');
  const count = state.cart.reduce((n, it) => n + (it.quantity || 0), 0);
  $('priceCard').innerHTML = `
    <div class="price-row total"><span>Subtotal (${count} item${count === 1 ? '' : 's'})</span><span>${usd(total)}</span></div>
    <div class="price-row"><span>Delivery</span><span class="free">FREE</span></div>
    <button class="btn btn-cart place-order" id="placeOrderBtn">Proceed to checkout</button>
    <p style="font-size:12px;color:#565959;margin:10px 0 0;">Demo checkout &mdash; places a real order in the backend, no payment is taken.</p>`;
  $('placeOrderBtn').onclick = placeOrder;
  box.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api('/api/cart/' + btn.getAttribute('data-remove') + '?userId=' + DEMO_USER_ID, { method: 'DELETE' });
        await refreshCartCount();
        renderCart();
        toast('Removed from cart');
      } catch (e) { toast(e.message); }
    };
  });
}
async function placeOrder() {
  try {
    const order = await api('/api/orders?userId=' + DEMO_USER_ID, { method: 'POST' });
    await refreshCartCount();
    await loadProducts();
    $('successBox').innerHTML = `
      <div class="tick">&#10003;</div>
      <h2>Order placed successfully</h2>
      <p>Order ID: <strong>#${order.id}</strong> &middot; Status: <strong>${esc(order.status || 'PLACED')}</strong></p>
      <p>Total amount: <strong>${usd(order.totalAmount)}</strong> &middot; ${(order.items || []).length} item(s)</p>
      <p>Stock has been updated &mdash; check any product to see the reduced quantity.</p>
      <div class="detail-actions" style="margin: 22px auto 0;">
        <button class="btn btn-blue" id="successShop">Continue Shopping</button>
        <button class="btn btn-outline" id="successOrders">View My Orders</button>
      </div>`;
    $('successShop').onclick = () => showView('home');
    $('successOrders').onclick = () => { renderOrders(); showView('orders'); };
    showView('success');
  } catch (e) { toast(e.message); }
}

/* ---------- Orders ---------- */
async function renderOrders() {
  try {
    const orders = await api('/api/orders?userId=' + DEMO_USER_ID);
    hideApiError();
    const list = Array.isArray(orders) ? orders : [];
    if (list.length === 0) {
      $('ordersList').innerHTML = '<div class="empty">No orders yet. Place your first order from the cart.</div>';
      return;
    }
    $('ordersList').innerHTML = list.map((o) => `
      <div class="order-card">
        <div class="order-head">
          <span>Order <strong>#${o.id}</strong> &middot; ${o.createdAt ? esc(String(o.createdAt).replace('T', ' ').slice(0, 19)) : ''}</span>
          <span class="status-badge">${esc(o.status || 'PLACED')}</span>
        </div>
        ${(o.items || []).map((it) => {
          const p = productById(it.productId);
          return `<div class="order-line">${esc(p ? p.name : ('Product #' + it.productId))} &times; ${it.quantity} &mdash; ${usd(it.priceAtPurchase)} each</div>`;
        }).join('')}
        <div class="price-row total"><span>Total Amount</span><span>${usd(o.totalAmount)}</span></div>
      </div>`).join('');
  } catch (e) { showApiError('Could not load orders: ' + e.message); }
}

/* ---------- Wiring ---------- */
$('productGrid').addEventListener('click', (ev) => {
  const card = ev.target.closest('.card');
  if (!card) return;
  const id = Number(card.getAttribute('data-id'));
  const act = ev.target.getAttribute('data-act');
  if (act === 'cart') { ev.stopPropagation(); addToCart(id, 1); return; }
  if (act === 'buy') { ev.stopPropagation(); addToCart(id, 1).then(() => { renderCart(); showView('cart'); }); return; }
  showProduct(id);
});
document.querySelectorAll('.cat-btn').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.category = btn.getAttribute('data-cat').replace(/&amp;/g, '&');
    $('searchCat').value = state.category;
    loadProducts();
  };
});
let searchTimer = null;
$('searchInput').addEventListener('input', (ev) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.query = ev.target.value; renderGrid(); }, 250);
});
$('searchBtn').onclick = () => { state.query = $('searchInput').value; renderGrid(); };
$('searchInput').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { state.query = ev.target.value; renderGrid(); } });
$('logoHome').onclick = (ev) => { ev.preventDefault(); showView('home'); };
$('cartBtn').onclick = () => { renderCart(); showView('cart'); };
$('ordersBtn').onclick = () => { renderOrders(); showView('orders'); };
$('loginBtn').onclick = () => toast('Demo mode: signed in as Demo User (user id 1). No real login in this build.');
$('backFromProduct').onclick = () => showView('home');
$('backFromCart').onclick = () => showView('home');
$('backFromOrders').onclick = () => showView('home');
$('searchCat').addEventListener('change', (ev) => {
  const val = ev.target.value;
  document.querySelectorAll('.cat-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-cat') === val));
  state.category = val;
  loadProducts();
});
document.querySelectorAll('.subnav-link').forEach((btn) => {
  btn.onclick = () => toast(btn.getAttribute('data-demo') + ' is not wired up in this demo — browsing categories works.');
});
$('deliverBtn').onclick = () => toast('Deliver to Seattle 98105 (demo address).');
$('retryBtn').onclick = () => { loadProducts(); refreshCartCount(); };

/* ---------- Boot ---------- */
loadProducts();
refreshCartCount();
