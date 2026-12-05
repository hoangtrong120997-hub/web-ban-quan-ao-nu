const API_BASE = window.location.origin + '/api';

const state = {
  categories: [],
  collections: [],
  products: [],
  slideIdx: 0,
  heroCount: 0,
  activeTab: 'hot',
  activeCollection: null,
  searchQuery: '',
  visibleCount: 16,
  cart: JSON.parse(localStorage.getItem('n2s_cart') || '[]'),
  selectedColor: '',
  selectedSize: '',
  selectedQty: 1,
  currentProduct: null,
  currentVariants: [],
  payMethod: 'COD',
};

const fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

const CAT_ICONS = {
  dam: `<svg viewBox="0 0 48 48"><path d="M18 7l2 6h8l2-6"/><path d="M16 7l-3 5 4 5-5 24h24l-5-24 4-5-3-5"/><path d="M17 17h14"/><path d="M21 17l-2 24M27 17l2 24"/></svg>`,
  'vay-body': `<svg viewBox="0 0 48 48"><path d="M18 7v7M30 7v7"/><path d="M16 14h16l-1 9c1.5 3.5 2 8 1 17H16c-1-9-.5-13.5 1-17l-1-9Z"/><path d="M17 21h14"/></svg>`,
  'vay-ngan': `<svg viewBox="0 0 48 48"><path d="M18 8l6 4 6-4"/><path d="M16 8l-3 7 4 4-6 18h26l-6-18 4-4-3-7"/><path d="M17 19h14"/></svg>`,
  ao: `<svg viewBox="0 0 48 48"><path d="M18 8l6 5 6-5"/><path d="M18 8l-8 5 3 8 4-2v21h14V19l4 2 3-8-8-5"/><path d="M24 13v27"/><rect x="27" y="21" width="4" height="4" rx=".5"/></svg>`,
  quan: `<svg viewBox="0 0 48 48"><path d="M15 9h18l2 31h-8l-3-19-3 19h-8l2-31Z"/><path d="M15 14h18M24 9v6"/></svg>`,
  'chan-vay': `<svg viewBox="0 0 48 48"><path d="M16 11h16l5 27H11l5-27Z"/><path d="M16 15h16M21 15l-2 23M27 15l2 23M24 15v23"/></svg>`,
  'ao-khoac': `<svg viewBox="0 0 48 48"><path d="M17 8l7 10 7-10"/><path d="M17 8l-7 5-2 18 5 1 2-12v20h18V20l2 12 5-1-2-18-7-5"/><path d="M24 18v22M18 28h3M27 28h3"/></svg>`,
  'phu-kien': `<svg viewBox="0 0 48 48"><path d="M18 18v-3a6 6 0 0 1 12 0v3"/><rect x="11" y="18" width="26" height="20" rx="2"/><path d="M11 25h26M22 25v3h4v-3"/></svg>`,
  sale: `<svg viewBox="0 0 48 48"><path d="M11 23V11h12l15 15-12 12L11 23Z"/><circle cx="18" cy="18" r="2"/><path d="M23 30l7-7"/></svg>`,
};

const SWATCH_SETS = [
  ['#E8DFD3', '#1C1C1C'],
  ['#F6F3EC', '#E8C5C8'],
  ['#8C6A54', '#141414'],
  ['#7A1F2B', '#F4F1EA'],
  ['#BFD2DC', '#1C1C1C'],
];

function showToast(msg, isError = false) {
  const el = document.getElementById('globalToast');
  el.textContent = msg;
  el.className = 'global-toast show' + (isError ? ' error' : '');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
}

function saveCart() {
  localStorage.setItem('n2s_cart', JSON.stringify(state.cart));
  const count = state.cart.reduce((s, i) => s + i.soLuong, 0);
  document.getElementById('cartCount').textContent = count;
}

function formatEditorialTitle(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/(^|\s|—)([a-zà-ỹ])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function productCardHtml(sp, idx = 0) {
  const hasSale = Number(sp.PhanTramGiam) > 0;
  const dots = SWATCH_SETS[idx % SWATCH_SETS.length];
  return `
    <article class="product-card">
      <div class="product-media" onclick="openQuickView('${sp.MaSP}')">
        ${hasSale ? `<span class="badge-discount">-${sp.PhanTramGiam}%</span>` : ''}
        ${sp.LaHangMoi ? `<span class="badge-new">New</span>` : ''}
        <img referrerpolicy="no-referrer" class="img-primary" src="${sp.AnhChinh}" alt="${sp.TenSP}" loading="lazy" />
        <img referrerpolicy="no-referrer" class="img-secondary" src="${sp.AnhPhu || sp.AnhChinh}" alt="${sp.TenSP}" loading="lazy" />
        <div class="card-quick" onclick="event.stopPropagation()">
          <button type="button" onclick="openQuickView('${sp.MaSP}')">Xem nhanh</button>
          <button type="button" onclick="quickAdd('${sp.MaSP}')">+ Giỏ hàng</button>
        </div>
      </div>
      <div class="product-info">
        <div class="product-swatches">
          ${dots.map((hex) => `<span class="dot-swatch" style="background:${hex}"></span>`).join('')}
        </div>
        <div class="product-title" onclick="openQuickView('${sp.MaSP}')">${sp.TenSP}</div>
        <div class="product-price">
          <span class="price-now ${hasSale ? 'is-sale' : ''}">${fmt(sp.GiaBan)}</span>
          ${hasSale ? `<span class="price-old">${fmt(sp.GiaGoc)}</span>` : ''}
        </div>
        <div class="product-meta">
          <span>${sp.TenDM || ''}</span>
          <span>(${sp.DaBan} đã bán)</span>
        </div>
      </div>
    </article>
  `;
}

function renderHero() {
  const heroes = state.collections.filter((c) => c.LaHero);
  state.heroCount = heroes.length;
  document.getElementById('heroSlides').innerHTML = heroes.map((h, idx) => `
    <div class="hero-slide ${idx === 0 ? 'active' : ''}" onclick="window.location.href='/album.html?id=${h.MaBST}'">
      <img src="${h.AnhBanner}" alt="${h.TenBST}" referrerpolicy="no-referrer" />
    </div>
  `).join('');

  document.getElementById('heroDots').innerHTML = heroes.map((_, i) =>
    `<button class="hero-dot ${i === 0 ? 'active' : ''}" onclick="event.stopPropagation(); goSlide(${i})" aria-label="Slide ${i + 1}"></button>`
  ).join('');

  clearInterval(window._heroTimer);
  window._heroTimer = setInterval(() => moveSlide(1), 4200);
}

function goSlide(i) {
  if (!state.heroCount) return;
  state.slideIdx = (i + state.heroCount) % state.heroCount;
  document.getElementById('heroSlides').style.transform = `translateX(-${state.slideIdx * 100}%)`;
  document.querySelectorAll('.hero-slide').forEach((s, idx) => s.classList.toggle('active', idx === state.slideIdx));
  document.querySelectorAll('.hero-dot').forEach((d, idx) => d.classList.toggle('active', idx === state.slideIdx));
}
function moveSlide(step) { goSlide(state.slideIdx + step); }

function renderCategories() {
  const items = [
    ...state.categories.map((c) => ({ slug: c.Slug, name: c.TenDM, isSale: false })),
    { slug: 'sale', name: 'Sale -50%', isSale: true },
  ];

  document.getElementById('categoryGrid').innerHTML = items.map((c) => `
    <button type="button" class="cat-circle-item ${c.isSale ? 'is-sale' : ''}" onclick="jumpToTab('${c.slug}')">
      <div class="cat-circle-inner">
        ${CAT_ICONS[c.slug] || CAT_ICONS.dam}
        <span>${c.name}</span>
      </div>
    </button>
  `).join('');
}

function renderLookbooks() {
  const looks = state.collections;
  document.getElementById('lookbookGrid').innerHTML = looks.map((lb) => `
    <article class="lookbook-banner clean-banner" onclick="window.location.href='/album.html?id=${lb.MaBST}'">
      <img src="${lb.AnhBanner}" alt="${lb.TenBST}" loading="lazy" referrerpolicy="no-referrer" />
      <span class="lookbook-hover-pill">${lb.TenBST} &rarr;</span>
    </article>
  `).join('');
}

function renderBestsellers() {
  const best = state.products.filter((p) => p.LaBanChay).slice(0, 8);
  document.getElementById('bestsellerGrid').innerHTML = best.map((p, i) => productCardHtml(p, i)).join('');
}

function renderTabs() {
  const tabs = [
    { key: 'hot', label: 'Tất cả / Hot' },
    ...state.categories.map((c) => ({ key: c.Slug, label: c.TenDM })),
    { key: 'sale', label: 'Sale -50%' },
  ];
  document.getElementById('catalogTabs').innerHTML = tabs.map((t) => `
    <button class="tab-btn ${state.activeTab === t.key ? 'active' : ''}" type="button" onclick="setTab('${t.key}')">${t.label}</button>
  `).join('');
}

function renderCatalog() {
  const sort = document.getElementById('sortSelect').value;
  let list = [...state.products];

  if (state.activeCollection) {
    const byCol = list.filter((p) => p.MaBST === state.activeCollection.id); if (byCol.length) list = byCol;
  } else if (state.activeTab === 'sale') {
    list = list.filter((p) => Number(p.PhanTramGiam) >= 15);
  } else if (state.activeTab !== 'hot') {
    list = list.filter((p) => p.DanhMucSlug === state.activeTab);
  }

  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    list = list.filter((p) =>
      p.TenSP.toLowerCase().includes(q) || (p.TenDM || '').toLowerCase().includes(q)
    );
  }

  if (sort === 'discount') list.sort((a, b) => b.PhanTramGiam - a.PhanTramGiam);
  else if (sort === 'price_asc') list.sort((a, b) => a.GiaBan - b.GiaBan);
  else if (sort === 'price_desc') list.sort((a, b) => b.GiaBan - a.GiaBan);
  else list.sort((a, b) => b.DaBan - a.DaBan);

  const pills = [];
  if (state.activeCollection) pills.push(`Bộ sưu tập: <strong>${state.activeCollection.name}</strong>`);
  if (state.searchQuery) pills.push(`Tìm kiếm: <strong>"${state.searchQuery}"</strong>`);
  document.getElementById('activeFilterWrap').innerHTML = pills.length
    ? `<div class="active-filter-pill">${pills.join(' • ')} <button onclick="resetFilters()">✕ Xóa lọc</button></div>`
    : '';

  const shown = list.slice(0, state.visibleCount);
  document.getElementById('catalogGrid').innerHTML = shown.length
    ? shown.map((p, i) => productCardHtml(p, i)).join('')
    : '<p style="grid-column:1/-1; text-align:center; padding:40px; color:var(--muted);">Không tìm thấy sản phẩm phù hợp.</p>';

  document.getElementById('loadMoreWrap').innerHTML = list.length > state.visibleCount
    ? `<button class="btn-outline" type="button" onclick="loadMore()">Xem thêm (${list.length - state.visibleCount} sản phẩm)</button>`
    : '';
}

function setTab(key) {
  state.activeTab = key;
  state.activeCollection = null;
  state.visibleCount = 16;
  renderTabs();
  const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
}

function jumpToTab(key) {
  if (key === 'sale') { window.location.href = '/sale.html'; return; }
  setTab(key);
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

function selectNavFilter(key, el) {
  document.querySelectorAll('#mainNav a').forEach((a) => a.classList.remove('active'));
  if (el) el.classList.add('active');
  if (key === 'all') resetFilters();
  else setTab(key);
}

function filterByCollection(id, name) {
  state.activeCollection = { id, name };
  state.visibleCount = 16;
  const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

function resetFilters() {
  state.activeTab = 'hot';
  state.activeCollection = null;
  state.searchQuery = '';
  state.visibleCount = 16;
  document.getElementById('searchInput').value = '';
  renderTabs();
  const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
}

function loadMore() {
  state.visibleCount += 16;
  const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
}

function toggleSearch() {
  const bar = document.getElementById('searchBar');
  bar.classList.toggle('open');
  if (bar.classList.contains('open')) document.getElementById('searchInput').focus();
}

function handleHeroSearch(e) {
  e.preventDefault();
  const val = document.getElementById('heroSearchInput').value.trim();
  state.searchQuery = val;
  document.getElementById('searchInput').value = val;
  state.activeCollection = null;
  state.activeTab = 'hot';
  renderTabs();
  const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

function handleSearch(e) {
  e.preventDefault();
  state.searchQuery = document.getElementById('searchInput').value.trim();
  state.activeCollection = null;
  state.activeTab = 'hot';
  renderTabs();
  const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

// ===== QUICK VIEW & CART =====
function closeAllOverlays() {
  document.getElementById('backdrop').classList.remove('open');
  document.getElementById('cartDrawer').classList.remove('open');
  ['quickViewModal', 'checkoutModal', 'lookupModal'].forEach((id) =>
    document.getElementById(id).classList.remove('open')
  );
}

async function openQuickView(maSP) {
  try {
    const res = await fetch(`${API_BASE}/products/${maSP}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    state.currentProduct = data.product;
    state.currentVariants = data.variants || [];
    const colors = [...new Map(state.currentVariants.map((v) => [v.MauSac, v.MaMauHex])).entries()];
    const sizes = [...new Set(state.currentVariants.map((v) => v.KichThuoc))];
    state.selectedColor = colors[0]?.[0] || 'Mặc định';
    state.selectedSize = sizes[0] || 'M';
    state.selectedQty = 1;

    const p = data.product;
    const hasSale = Number(p.PhanTramGiam) > 0;
    document.getElementById('quickViewContent').innerHTML = `
      <div class="qv-grid">
        <div>
          <div class="qv-main-img"><img referrerpolicy="no-referrer" id="qvMainImg" src="${p.AnhChinh}" alt="${p.TenSP}" /></div>
          <div class="qv-thumbs">
            <img referrerpolicy="no-referrer" class="active" src="${p.AnhChinh}" onclick="switchQvImg(this)" />
            ${p.AnhPhu && p.AnhPhu !== p.AnhChinh ? `<img referrerpolicy="no-referrer" src="${p.AnhPhu}" onclick="switchQvImg(this)" />` : ''}
          </div>
        </div>
        <div class="qv-info">
          <div style="font-size:11px; letter-spacing:2px; color:var(--muted); text-transform:uppercase; margin-bottom:6px;">
            ${p.TenDM} • Mã: ${p.MaSP}
          </div>
          <h2>${p.TenSP}</h2>
          <div class="product-price" style="margin:12px 0 8px;">
            <span class="price-now ${hasSale ? 'is-sale' : ''}" style="font-size:20px;">${fmt(p.GiaBan)}</span>
            ${hasSale ? `<span class="price-old" style="font-size:15px;">${fmt(p.GiaGoc)}</span><span class="badge-discount" style="position:static;">-${p.PhanTramGiam}%</span>` : ''}
          </div>
          <div class="product-meta" style="margin-bottom:14px;"><span>Chất liệu: <strong>${p.ChatLieu || 'Cao cấp'}</strong></span><span>(${p.DaBan} đã bán)</span></div>
          <p style="font-size:13.5px; color:#4b4b4b; margin-bottom:16px;">${p.MoTa || ''}</p>

          <div class="option-group">
            <span class="option-label">Màu sắc</span>
            <div class="chip-row" id="qvColors">
              ${colors.map(([m, hex]) => `
                <button type="button" class="chip ${m === state.selectedColor ? 'active' : ''}" onclick="pickColor('${m}', this)">
                  <span class="swatch" style="background:${hex}"></span>${m}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="option-group">
            <span class="option-label">Kích thước</span>
            <div class="chip-row" id="qvSizes">
              ${sizes.map((s) => `
                <button type="button" class="chip ${s === state.selectedSize ? 'active' : ''}" onclick="pickSize('${s}', this)">${s}</button>
              `).join('')}
            </div>
          </div>

          <div style="display:flex; gap:10px; margin-top:22px;">
            <button class="btn-outline" style="flex:1" type="button" onclick="addCurrentToCart(false)">Thêm vào giỏ</button>
            <button class="btn-dark" style="flex:1" type="button" onclick="addCurrentToCart(true)">Mua ngay</button>
          </div>
        </div>
      </div>
    `;
    closeAllOverlays();
    document.getElementById('backdrop').classList.add('open');
    document.getElementById('quickViewModal').classList.add('open');
  } catch (err) {
    showToast(err.message || 'Không tải được chi tiết sản phẩm', true);
  }
}

function switchQvImg(img) {
  document.getElementById('qvMainImg').src = img.src;
  document.querySelectorAll('.qv-thumbs img').forEach((t) => t.classList.remove('active'));
  img.classList.add('active');
}
function pickColor(c, btn) {
  state.selectedColor = c;
  document.querySelectorAll('#qvColors .chip').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
}
function pickSize(s, btn) {
  state.selectedSize = s;
  document.querySelectorAll('#qvSizes .chip').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
}

function pushCartItem(item) {
  const existing = state.cart.find(
    (c) => c.maSP === item.maSP && c.mauSac === item.mauSac && c.kichThuoc === item.kichThuoc
  );
  if (existing) existing.soLuong += item.soLuong;
  else state.cart.push(item);
  saveCart();
}

function quickAdd(maSP) {
  const p = state.products.find((x) => x.MaSP === maSP);
  if (!p) return;
  pushCartItem({
    maSP: p.MaSP,
    tenSP: p.TenSP,
    anhChinh: p.AnhChinh,
    giaBan: Number(p.GiaBan),
    mauSac: 'Kem Be',
    kichThuoc: p.DanhMucSlug === 'phu-kien' ? 'FreeSize' : 'M',
    soLuong: 1,
  });
  showToast(`Đã thêm "${p.TenSP}" vào giỏ hàng`);
}

function addCurrentToCart(goCheckout) {
  const p = state.currentProduct;
  if (!p) return;
  pushCartItem({
    maSP: p.MaSP,
    tenSP: p.TenSP,
    anhChinh: p.AnhChinh,
    giaBan: Number(p.GiaBan),
    mauSac: state.selectedColor,
    kichThuoc: state.selectedSize,
    soLuong: 1,
  });
  if (goCheckout) openCheckoutModal();
  else {
    openCart();
    showToast(`Đã thêm "${p.TenSP}" (${state.selectedColor} / ${state.selectedSize})`);
  }
}

function renderCart() {
  const body = document.getElementById('cartBody');
  if (!state.cart.length) {
    body.innerHTML = '<p style="text-align:center; padding:60px 10px; color:var(--muted);">Giỏ hàng của bạn đang trống.</p>';
    document.getElementById('cartTotal').textContent = '0đ';
    return;
  }
  let total = 0;
  body.innerHTML = state.cart.map((item, idx) => {
    total += item.giaBan * item.soLuong;
    return `
      <div class="cart-item">
        <img referrerpolicy="no-referrer" src="${item.anhChinh}" alt="${item.tenSP}" />
        <div class="cart-item-info">
          <div class="cart-item-title">${item.tenSP}</div>
          <div class="cart-item-var">${item.mauSac} • Size ${item.kichThuoc}</div>
          <div class="qty-row">
            <div class="qty-box">
              <button type="button" onclick="changeQty(${idx}, -1)">−</button>
              <span>${item.soLuong}</span>
              <button type="button" onclick="changeQty(${idx}, 1)">+</button>
            </div>
            <strong>${fmt(item.giaBan * item.soLuong)}</strong>
          </div>
        </div>
      </div>
    `;
  }).join('');
  document.getElementById('cartTotal').textContent = fmt(total);
}

function changeQty(idx, delta) {
  state.cart[idx].soLuong += delta;
  if (state.cart[idx].soLuong <= 0) state.cart.splice(idx, 1);
  saveCart();
  renderCart();
}

function openCart() {
  closeAllOverlays();
  renderCart();
  document.getElementById('backdrop').classList.add('open');
  document.getElementById('cartDrawer').classList.add('open');
}

// ===== CHECKOUT & VIETQR =====
const QR_BANK_CODE = 'MB';
const QR_ACCOUNT_NO = '14082007888111';
const QR_ACCOUNT_NAME = 'NGUYEN HOANG TRONG';

function buildCartQrInfo(maDH = '') {
  const total = state.cart.reduce((s, i) => s + i.giaBan * i.soLuong, 0);
  const codeItems = state.cart.map((i) => `${i.maSP} (x${i.soLuong})`);
  const shortCodes = state.cart.map((i) => `${i.maSP}x${i.soLuong}`).join(' ');
  const prefix = maDH ? maDH : 'GIANG’S CLOSET';
  const transferContent = `${prefix} ${shortCodes}`.trim().slice(0, 50);
  const qrUrl = `https://img.vietqr.io/image/${QR_BANK_CODE}-${QR_ACCOUNT_NO}-compact2.png?amount=${total}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(QR_ACCOUNT_NAME)}`;
  return { total, codeItems, transferContent, qrUrl };
}

function setFieldError(name, msg) {
  const errEl = document.getElementById(`err_${name}`);
  const inputEl = document.querySelector(`#checkoutForm [name="${name}"]`);
  if (errEl) errEl.textContent = msg || '';
  if (inputEl) inputEl.classList.toggle('input-invalid', Boolean(msg));
}

function clearCheckoutErrors() {
  ['hoTen', 'soDienThoai', 'email', 'diaChi'].forEach((n) => setFieldError(n, ''));
}

function openCheckoutModal() {
  if (!state.cart.length) return showToast('Giỏ hàng đang trống!', true);
  closeAllOverlays();
  const { total, codeItems, transferContent, qrUrl } = buildCartQrInfo();
  const totalQty = state.cart.reduce((s, i) => s + i.soLuong, 0);
  state.payMethod = 'COD';

  document.getElementById('checkoutContent').innerHTML = `
    <div class="form-pad">
      <h3>Thông Tin Đặt Hàng</h3>
      <p style="font-size:13px; color:var(--muted); margin-bottom:14px;">
        Tổng cộng <strong>${totalQty} sản phẩm</strong> (${codeItems.join(', ')}) — Thành tiền: <strong style="color:var(--sale)">${fmt(total)}</strong>
      </p>
      <form id="checkoutForm" novalidate onsubmit="submitOrder(event)">
        <div class="field">
          <label>Họ và tên người nhận *</label>
          <input name="hoTen" required placeholder="Nguyễn Minh Anh" oninput="setFieldError('hoTen','')" />
          <div class="field-error" id="err_hoTen"></div>
        </div>
        <div class="field">
          <label>Số điện thoại * (bắt đầu bằng số 0)</label>
          <input name="soDienThoai" type="tel" inputmode="numeric" required placeholder="09xxxxxxxx" oninput="setFieldError('soDienThoai','')" />
          <div class="field-error" id="err_soDienThoai"></div>
        </div>
        <div class="field">
          <label>Email nhận thông báo * (đuôi @gmail.com)</label>
          <input name="email" type="email" required placeholder="tenban@gmail.com" oninput="setFieldError('email','')" />
          <div class="field-error" id="err_email"></div>
        </div>
        <div class="field">
          <label>Địa chỉ giao hàng *</label>
          <input name="diaChi" required placeholder="Số nhà, đường, quận/huyện, tỉnh/thành" oninput="setFieldError('diaChi','')" />
          <div class="field-error" id="err_diaChi"></div>
        </div>
        <div class="field">
          <label>Ghi chú đơn hàng</label>
          <textarea name="ghiChu" rows="2" placeholder="Giao giờ hành chính, gọi trước khi giao..."></textarea>
        </div>

        <label style="display:block; font-size:12px; font-weight:600;">Phương thức thanh toán</label>
        <div class="pay-opts">
          <div class="pay-opt active" id="payCOD" onclick="pickPay('COD')">Thanh toán khi nhận hàng (COD)</div>
          <div class="pay-opt" id="payQR" onclick="pickPay('QR')">Chuyển khoản VietQR</div>
        </div>

        <div class="qr-preview-box" id="qrPreviewBox" style="display:none;">
          <div class="qr-preview-title">QUÉT MÃ VIETQR THANH TOÁN</div>
          <img referrerpolicy="no-referrer" src="${qrUrl}" alt="VietQR MB Bank NGUYEN HOANG TRONG" />
          <div class="qr-info-list">
            <div><span>Ngân hàng:</span><strong>MB Bank</strong></div>
            <div><span>Chủ tài khoản:</span><strong>${QR_ACCOUNT_NAME}</strong></div>
            <div><span>Số tài khoản:</span><strong>${QR_ACCOUNT_NO}</strong></div>
            <div><span>Số tiền mua hàng:</span><strong style="color:var(--sale); font-size:15px;">${fmt(total)}</strong></div>
            <div><span>Mã các sản phẩm:</span><strong>${codeItems.join(', ')}</strong></div>
            <div><span>Nội dung CK:</span><strong>${transferContent}</strong></div>
          </div>
        </div>

        <button class="btn-dark" style="width:100%" type="submit" id="submitOrderBtn">Xác nhận đặt hàng</button>
      </form>
    </div>
  `;
  document.getElementById('backdrop').classList.add('open');
  document.getElementById('checkoutModal').classList.add('open');
}

function pickPay(m) {
  state.payMethod = m;
  document.getElementById('payCOD').classList.toggle('active', m === 'COD');
  document.getElementById('payQR').classList.toggle('active', m === 'QR');
  const qrBox = document.getElementById('qrPreviewBox');
  if (qrBox) qrBox.style.display = m === 'QR' ? 'block' : 'none';
}

async function submitOrder(e) {
  e.preventDefault();
  clearCheckoutErrors();
  const fd = new FormData(e.target);
  const hoTen = String(fd.get('hoTen') || '').trim();
  const soDienThoai = String(fd.get('soDienThoai') || '').replace(/\s+/g, '');
  const email = String(fd.get('email') || '').trim();
  const diaChi = String(fd.get('diaChi') || '').trim();
  const ghiChu = String(fd.get('ghiChu') || '').trim();

  let hasError = false;
  if (!hoTen) {
    setFieldError('hoTen', 'Vui lòng nhập họ và tên người nhận.');
    hasError = true;
  }
  if (!soDienThoai) {
    setFieldError('soDienThoai', 'Vui lòng nhập số điện thoại.');
    hasError = true;
  } else if (!soDienThoai.startsWith('0')) {
    setFieldError('soDienThoai', 'Số điện thoại bắt buộc phải bắt đầu bằng số 0.');
    hasError = true;
  } else if (!/^0\d{9,10}$/.test(soDienThoai)) {
    setFieldError('soDienThoai', 'Số điện thoại phải gồm 10–11 chữ số và chỉ chứa số.');
    hasError = true;
  }
  if (!email) {
    setFieldError('email', 'Vui lòng nhập email nhận thông báo.');
    hasError = true;
  } else if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email)) {
    setFieldError('email', 'Email bắt buộc phải có đuôi @gmail.com (VD: tenban@gmail.com).');
    hasError = true;
  }
  if (!diaChi) {
    setFieldError('diaChi', 'Vui lòng nhập địa chỉ giao hàng.');
    hasError = true;
  }

  if (hasError) {
    showToast('Vui lòng kiểm tra lại các thông tin bắt buộc được báo đỏ!', true);
    return;
  }

  const btn = document.getElementById('submitOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Đang tạo đơn hàng...';

  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hoTen,
        soDienThoai,
        email,
        diaChi,
        ghiChu,
        phuongThucTT: state.payMethod,
        items: state.cart,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    const orderedCodes = (data.productCodes || state.cart.map((i) => `${i.maSP}x${i.soLuong}`)).join(', ');
    state.cart = [];
    saveCart();
    document.getElementById('checkoutContent').innerHTML = `
      <div class="form-pad qr-box">
        <h3>Đặt Hàng Thành Công!</h3>
        <p style="margin:6px 0;">Mã đơn hàng: <strong>${data.maDH}</strong></p>
        <p style="margin:4px 0;">Mã sản phẩm đã mua: <strong>${orderedCodes}</strong></p>
        <p style="margin:6px 0;">Tổng thanh toán: <strong style="color:var(--sale); font-size:18px;">${fmt(data.tongTien)}</strong></p>
        ${data.qrUrl ? `
          <div class="qr-preview-box" style="margin-top:14px; text-align:left;">
            <div class="qr-preview-title">MÃ VIETQR THANH TOÁN ĐƠN HÀNG</div>
            <img referrerpolicy="no-referrer" src="${data.qrUrl}" alt="VietQR GIANG’S CLOSET" />
            <div class="qr-info-list">
              <div><span>Ngân hàng:</span><strong>MB Bank — ${QR_ACCOUNT_NO}</strong></div>
              <div><span>Chủ tài khoản:</span><strong>${QR_ACCOUNT_NAME}</strong></div>
              <div><span>Số tiền:</span><strong style="color:var(--sale)">${fmt(data.tongTien)}</strong></div>
              <div><span>Mã sản phẩm:</span><strong>${orderedCodes}</strong></div>
              <div><span>Nội dung CK:</span><strong>${data.transferContent || data.maDH}</strong></div>
            </div>
          </div>
        ` : `<p style="font-size:13px; color:var(--muted); margin:14px 0;">GIANG’S CLOSET sẽ liên hệ xác nhận và giao hàng tận nơi. Bạn thanh toán trực tiếp khi nhận hàng.</p>`}
        <button class="btn-dark" style="margin-top:14px;" type="button" onclick="closeAllOverlays()">Tiếp tục mua sắm</button>
      </div>
    `;
  } catch (err) {
    showToast(err.message || 'Lỗi đặt hàng', true);
    btn.disabled = false;
    btn.textContent = 'Xác nhận đặt hàng';
  }
}
// ===== TRA CỨU ĐƠN & NEWSLETTER =====
function openLookupModal() {
  closeAllOverlays();
  document.getElementById('lookupResults').innerHTML = '';
  document.getElementById('backdrop').classList.add('open');
  document.getElementById('lookupModal').classList.add('open');
}

const statusMap = {
  ChoXacNhan: 'Chờ xác nhận',
  DangGiao: 'Đang giao hàng',
  HoanThanh: 'Hoàn thành',
  DaHuy: 'Đã hủy',
};

async function handleLookup(e) {
  e.preventDefault();
  const q = document.getElementById('lookupInput').value.trim();
  const box = document.getElementById('lookupResults');
  box.innerHTML = '<p style="color:var(--muted)">Đang tra cứu...</p>';
  try {
    const res = await fetch(`${API_BASE}/orders/lookup?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!data.orders?.length) {
      box.innerHTML = '<p style="color:var(--sale)">Không tìm thấy đơn hàng khớp với mã hoặc số điện thoại này.</p>';
      return;
    }
    box.innerHTML = data.orders.map((o) => `
      <div class="order-card">
        <div class="order-head">
          <span>#${o.MaDH} — ${o.HoTenNguoiNhan}</span>
          <span class="status-pill">${statusMap[o.TrangThaiDH] || o.TrangThaiDH}</span>
        </div>
        <div style="font-size:12.5px; color:var(--muted); margin-bottom:8px;">
          ${o.DiaChiGiaoHang} • ${o.PhuongThucTT} • <strong>${fmt(o.TongTien)}</strong>
        </div>
        ${(o.items || []).map((i) => `<div style="font-size:12.5px;">• ${i.TenSP} (${i.MauSac}/${i.KichThuoc}) × ${i.SoLuong}</div>`).join('')}
        ${o.TrangThaiDH !== 'DaHuy' ? `<div style="margin-top:10px;text-align:right;"><a href="/hoan-hang.html?maDH=${encodeURIComponent(o.MaDH)}&sdt=${encodeURIComponent(o.SoDienThoai || '')}" style="font-size:12px;color:var(--sale);text-decoration:underline;font-weight:600;">Yêu cầu đổi / hoàn hàng &rarr;</a></div>` : ''}
      </div>
    `).join('');
  } catch {
    box.innerHTML = '<p style="color:var(--sale)">Lỗi kết nối máy chủ.</p>';
  }
}

async function handleNewsletter(e) {
  e.preventDefault();
  const input = document.getElementById('newsletterEmail');
  const email = String(input?.value || '').trim();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    try {
      await fetch(`${API_BASE}/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {}
  }
  const query = email ? `?tab=register&email=${encodeURIComponent(email)}` : '?tab=register';
  window.location.href = `/tai-khoan.html${query}`;
}

async function init() {
  saveCart();
  const params = new URLSearchParams(window.location.search);
  if (params.get('err') === 'auth') {
    showToast('sai tài khoản mật khẩu mời bé nhập lại hihi', true);
    window.history.replaceState({}, '', '/');
  }
  try {
    const res = await fetch(`${API_BASE}/storefront`);
    const data = await res.json();
    state.categories = data.categories || [];
    state.collections = data.collections || [];
    state.products = data.products || [];
    renderHero();
    renderCategories();
    renderLookbooks();
    renderBestsellers();
    renderTabs();
    const qParam = new URLSearchParams(window.location.search).get('q'); if (qParam && !state.searchQuery) { state.searchQuery = qParam; const hi = document.getElementById('heroSearchInput'); if (hi) hi.value = qParam; }
    renderCatalog();
  } catch {
    showToast('Không kết nối được Backend API', true);
  }
}

init();