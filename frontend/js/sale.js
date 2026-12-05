const API_BASE = window.location.origin + '/api';
const QR_BANK_CODE = 'MB';
const QR_ACCOUNT_NO = '14082007888111';
const QR_ACCOUNT_NAME = 'NGUYEN HOANG TRONG';

const state = {
  allSaleProducts: [],
  selectedDiscount: 'all',
  searchQuery: '',
  cart: JSON.parse(localStorage.getItem('n2s_cart') || '[]'),
  selectedColor: '',
  selectedSize: '',
  currentProduct: null,
  currentVariants: [],
  payMethod: 'COD',
};

const fmtComma = (n) => Number(n || 0).toLocaleString('en-US') + 'đ';
const fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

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

function getSearchFiltered() {
  const q = state.searchQuery.trim().toLowerCase();
  if (!q) return state.allSaleProducts;
  return state.allSaleProducts.filter((p) =>
    p.TenSP.toLowerCase().includes(q) ||
    p.MaSP.toLowerCase().includes(q) ||
    (p.TenDM || '').toLowerCase().includes(q)
  );
}

function renderDiscountPills() {
  const baseList = getSearchFiltered();
  const countMap = new Map();
  for (const p of baseList) {
    const pct = Number(p.PhanTramGiam) || 0;
    if (pct > 0) countMap.set(pct, (countMap.get(pct) || 0) + 1);
  }
  const sortedPcts = [...countMap.keys()].sort((a, b) => b - a);

  if (state.selectedDiscount !== 'all' && !countMap.has(Number(state.selectedDiscount))) {
    state.selectedDiscount = 'all';
  }

  const bar = document.getElementById('discountFilterBar');
  const allBtn = `
    <button type="button" class="discount-pill ${state.selectedDiscount === 'all' ? 'active' : ''}" onclick="selectDiscount('all')">
      Tất cả <span class="cnt">${baseList.length}</span>
    </button>
  `;
  const pctBtns = sortedPcts.map((pct) => `
    <button type="button" class="discount-pill ${String(state.selectedDiscount) === String(pct) ? 'active' : ''}" onclick="selectDiscount(${pct})">
      Giảm ${pct}% <span class="cnt">${countMap.get(pct)}</span>
    </button>
  `).join('');

  bar.innerHTML = `<span class="discount-filter-label">Lọc theo % giảm:</span>${allBtn}${pctBtns}`;
}

function renderSaleGrid() {
  let list = getSearchFiltered();
  if (state.selectedDiscount !== 'all') {
    list = list.filter((p) => Number(p.PhanTramGiam) === Number(state.selectedDiscount));
  }
  list = [...list].sort((a, b) => Number(b.PhanTramGiam) - Number(a.PhanTramGiam) || Number(b.DaBan) - Number(a.DaBan));

  const grid = document.getElementById('saleGrid');
  if (!list.length) {
    grid.innerHTML = '<div class="sale-empty">Không tìm thấy sản phẩm giảm giá phù hợp với từ khóa này.</div>';
    return;
  }

  grid.innerHTML = list.map((sp) => `
    <article class="sale-card">
      <div class="sale-media" onclick="openQuickView('${sp.MaSP}')">
        <span class="sale-badge-red">-${sp.PhanTramGiam}%</span>
        <img referrerpolicy="no-referrer" class="img-primary" src="${sp.AnhChinh}" alt="${sp.TenSP}" loading="lazy" />
        <img referrerpolicy="no-referrer" class="img-secondary" src="${sp.AnhPhu || sp.AnhChinh}" alt="${sp.TenSP}" loading="lazy" />
        <div class="card-quick" onclick="event.stopPropagation()">
          <button type="button" onclick="openQuickView('${sp.MaSP}')">Xem nhanh</button>
          <button type="button" onclick="quickAdd('${sp.MaSP}')">+ Giỏ hàng</button>
        </div>
      </div>
      <div class="sale-card-body">
        <div class="sale-card-title" onclick="openQuickView('${sp.MaSP}')">${sp.TenSP}</div>
        <div class="sale-card-prices">
          <span class="sale-price-now">${fmtComma(sp.GiaBan)}</span>
          <span class="sale-price-old">${fmtComma(sp.GiaGoc)}</span>
        </div>
        <div class="sale-card-sold">
          <span class="sold-num">${sp.DaBan}</span> Sản phẩm đã bán
        </div>
      </div>
    </article>
  `).join('');
}

function selectDiscount(val) {
  state.selectedDiscount = val;
  renderDiscountPills();
  renderSaleGrid();
}

function handleSaleSearch(e) {
  e.preventDefault();
  state.searchQuery = document.getElementById('saleSearchInput').value.trim();
  renderDiscountPills();
  renderSaleGrid();
}

function handleSaleSearchInput() {
  state.searchQuery = document.getElementById('saleSearchInput').value.trim();
  renderDiscountPills();
  renderSaleGrid();
}

// ===== OVERLAYS, QUICK VIEW, CART & CHECKOUT =====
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
    state.selectedColor = colors[0]?.[0] || 'Kem Be';
    state.selectedSize = sizes[0] || 'M';

    const p = data.product;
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
            <span class="price-now is-sale" style="font-size:20px;">${fmtComma(p.GiaBan)}</span>
            <span class="price-old" style="font-size:15px;">${fmtComma(p.GiaGoc)}</span>
            <span class="sale-badge-red" style="position:static;">-${p.PhanTramGiam}%</span>
          </div>
          <div class="product-meta" style="margin-bottom:14px;"><span>Chất liệu: <strong>${p.ChatLieu || 'Cao cấp'}</strong></span><span>${p.DaBan} đã bán</span></div>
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
  const p = state.allSaleProducts.find((x) => x.MaSP === maSP);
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
  ['hoTen', 'soDienThoai', 'email', 'diaChi'].forEach((n) => setFieldError(n, ''));
  const fd = new FormData(e.target);
  const hoTen = String(fd.get('hoTen') || '').trim();
  const soDienThoai = String(fd.get('soDienThoai') || '').replace(/\s+/g, '');
  const email = String(fd.get('email') || '').trim();
  const diaChi = String(fd.get('diaChi') || '').trim();
  const ghiChu = String(fd.get('ghiChu') || '').trim();

  let hasError = false;
  if (!hoTen) { setFieldError('hoTen', 'Vui lòng nhập họ và tên người nhận.'); hasError = true; }
  if (!soDienThoai) { setFieldError('soDienThoai', 'Vui lòng nhập số điện thoại.'); hasError = true; }
  else if (!soDienThoai.startsWith('0')) { setFieldError('soDienThoai', 'Số điện thoại bắt buộc phải bắt đầu bằng số 0.'); hasError = true; }
  else if (!/^0\d{9,10}$/.test(soDienThoai)) { setFieldError('soDienThoai', 'Số điện thoại phải gồm 10–11 chữ số.'); hasError = true; }
  if (!email) { setFieldError('email', 'Vui lòng nhập email nhận thông báo.'); hasError = true; }
  else if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email)) { setFieldError('email', 'Email bắt buộc phải có đuôi @gmail.com.'); hasError = true; }
  if (!diaChi) { setFieldError('diaChi', 'Vui lòng nhập địa chỉ giao hàng.'); hasError = true; }

  if (hasError) return showToast('Vui lòng kiểm tra lại các thông tin bắt buộc được báo đỏ!', true);

  const btn = document.getElementById('submitOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Đang tạo đơn hàng...';
  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hoTen, soDienThoai, email, diaChi, ghiChu, phuongThucTT: state.payMethod, items: state.cart }),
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
        ` : `<p style="font-size:13px; color:var(--muted); margin:14px 0;">GIANG’S CLOSET sẽ liên hệ xác nhận và giao hàng tận nơi.</p>`}
        <button class="btn-dark" style="margin-top:14px;" type="button" onclick="closeAllOverlays()">Tiếp tục mua sắm</button>
      </div>
    `;
  } catch (err) {
    showToast(err.message || 'Lỗi đặt hàng', true);
    btn.disabled = false;
    btn.textContent = 'Xác nhận đặt hàng';
  }
}

function openLookupModal() {
  closeAllOverlays();
  document.getElementById('lookupResults').innerHTML = '';
  document.getElementById('backdrop').classList.add('open');
  document.getElementById('lookupModal').classList.add('open');
}

const statusMap = { ChoXacNhan: 'Chờ xác nhận', DangGiao: 'Đang giao hàng', HoanThanh: 'Hoàn thành', DaHuy: 'Đã hủy' };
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
  const email = String(document.getElementById('newsletterEmail')?.value || '').trim();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    try {
      await fetch(`${API_BASE}/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {}
  }
  window.location.href = `/tai-khoan.html${email ? '?tab=register&email=' + encodeURIComponent(email) : '?tab=register'}`;
}

async function initSalePage() {
  saveCart();
  try {
    const res = await fetch(`${API_BASE}/storefront`);
    const data = await res.json();
    state.allSaleProducts = (data.products || []).filter((p) => Number(p.PhanTramGiam) > 0);
    renderDiscountPills();
    renderSaleGrid();
  } catch {
    showToast('Không kết nối được Backend API', true);
  }
}

initSalePage();