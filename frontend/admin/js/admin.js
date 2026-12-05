const API_BASE = window.location.origin + '/api';
const token = localStorage.getItem('n2s_admin_token');
const user = (() => {
  try { return JSON.parse(localStorage.getItem('n2s_admin_user') || 'null'); }
  catch { return null; }
})();

if (!token || !user || !['admin','nhan_vien_ban_hang','nhan_vien_kho'].includes(String(user.vaiTro || '').toLowerCase())) {
  window.location.href = '/admin/login.html';
}

const state = {
  stats: null,
  orders: [],
  products: [],
  categories: [],
  accounts: [],
  subscribers: [],
  returns: [],
};

const fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const fmtDate = (d) => d ? new Date(d).toLocaleString('vi-VN') : '';
const statusLabel = {
  ChoXacNhan: 'Chờ xác nhận',
  DaXacNhan: 'Đã xác nhận',
  DangGiao: 'Đang giao',
  HoanThanh: 'Hoàn thành',
  DaHuy: 'Đã hủy',
  ChuaThanhToan: 'Chưa thanh toán',
  DaThanhToan: 'Đã thanh toán',
};
const returnTypeLabel = {
  HoanTien: 'Hoàn hàng & Hoàn tiền',
  DoiSize: 'Đổi Size',
  DoiSanPham: 'Đổi Sản Phẩm',
};

function toast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(window._admToast);
  window._admToast = setTimeout(() => el.classList.remove('show'), 3200);
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    logoutAdmin();
    throw new Error('Phiên đăng nhập hết hạn');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Lỗi máy chủ');
  return data;
}

function logoutAdmin() {
  localStorage.removeItem('n2s_admin_token');
  localStorage.removeItem('n2s_admin_user');
  window.location.href = '/admin/login.html';
}

const TAB_TITLES = {
  stats: 'Thống Kê Tổng Quan',
  orders: 'Quản Lý Đơn Hàng',
  products: 'Quản Lý Sản Phẩm',
  returns: 'Quản Lý Yêu Cầu Hoàn Hàng',
  customers: 'Khách Hàng & Email Ưu Đãi',
};

function switchTab(tab, btn) {
  document.querySelectorAll('.side-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.querySelectorAll('.view-pane').forEach((p) => p.classList.remove('active'));
  document.getElementById(`pane-${tab}`)?.classList.add('active');
  document.getElementById('pageTitle').textContent = TAB_TITLES[tab] || 'Quản Trị';
}

function renderStats() {
  if (!state.stats) return;
  document.getElementById('kpiRev').textContent = fmt(state.stats.doanhThu);
  document.getElementById('kpiOrders').textContent = state.stats.tongDon;
  document.getElementById('kpiProducts').textContent = state.stats.tongSP;
  document.getElementById('kpiEmails').textContent = state.stats.tongEmail;

  const tbody = document.getElementById('recentOrdersBody');
  const rows = state.stats.recentOrders || [];
  tbody.innerHTML = rows.length ? rows.map((o) => `
    <tr>
      <td><strong>#${o.MaDH}</strong></td>
      <td>${o.HoTenNguoiNhan}<br><small style="color:var(--muted)">${o.SoDienThoai}</small></td>
      <td>${o.PhuongThucTT} • <span class="pill ${o.TrangThaiTT}">${statusLabel[o.TrangThaiTT] || o.TrangThaiTT}</span></td>
      <td><span class="pill ${o.TrangThaiDH}">${statusLabel[o.TrangThaiDH] || o.TrangThaiDH}</span></td>
      <td><strong>${fmt(o.TongTien)}</strong></td>
      <td>${fmtDate(o.NgayDat)}</td>
    </tr>
  `).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">Chưa có đơn hàng nào.</td></tr>';
}

function renderOrders() {
  const q = (document.getElementById('orderSearch').value || '').trim().toLowerCase();
  const st = document.getElementById('orderStatusFilter').value;
  const list = state.orders.filter((o) => {
    const matchQ = !q || o.MaDH.toLowerCase().includes(q) || (o.HoTenNguoiNhan || '').toLowerCase().includes(q) || (o.SoDienThoai || '').includes(q);
    const matchSt = !st || o.TrangThaiDH === st;
    return matchQ && matchSt;
  });

  document.getElementById('ordersTableBody').innerHTML = list.length ? list.map((o) => `
    <tr>
      <td><strong>#${o.MaDH}</strong><br><small style="color:var(--muted)">${fmtDate(o.NgayDat)}</small></td>
      <td>
        <strong>${o.HoTenNguoiNhan}</strong> — ${o.SoDienThoai}
        <div style="font-size:12px;color:var(--muted)">${o.DiaChiGiaoHang}</div>
        ${o.GhiChu ? `<div style="font-size:11.5px;color:var(--warn)">Ghi chú: ${o.GhiChu}</div>` : ''}
      </td>
      <td>
        <div class="order-items-mini">
          ${(o.items || []).map((i) => `<span>• <strong>${i.MaSP}</strong> ${i.TenSP} (${i.MauSac}/${i.KichThuoc}) × ${i.SoLuong}</span>`).join('')}
        </div>
      </td>
      <td><strong style="color:var(--danger)">${fmt(o.TongTien)}</strong></td>
      <td>
        <div style="font-size:11.5px;margin-bottom:4px;font-weight:600">${o.PhuongThucTT}</div>
        <select class="inline-select" onchange="updateOrder('${o.MaDH}', null, this.value)">
          <option value="ChuaThanhToan" ${o.TrangThaiTT === 'ChuaThanhToan' ? 'selected' : ''}>Chưa thanh toán</option>
          <option value="DaThanhToan" ${o.TrangThaiTT === 'DaThanhToan' ? 'selected' : ''}>Đã thanh toán</option>
        </select>
      </td>
      <td>
        <select class="inline-select" onchange="updateOrder('${o.MaDH}', this.value, null)">
          <option value="ChoXacNhan" ${o.TrangThaiDH === 'ChoXacNhan' ? 'selected' : ''}>Chờ xác nhận</option>
          <option value="DangGiao" ${o.TrangThaiDH === 'DangGiao' ? 'selected' : ''}>Đang giao</option>
          <option value="HoanThanh" ${o.TrangThaiDH === 'HoanThanh' ? 'selected' : ''}>Hoàn thành</option>
          <option value="DaHuy" ${o.TrangThaiDH === 'DaHuy' ? 'selected' : ''}>Đã hủy</option>
        </select>
      </td>
    </tr>
  `).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">Không tìm thấy đơn hàng.</td></tr>';
}

async function updateOrder(maDH, trangThaiDH, trangThaiTT) {
  try {
    await apiFetch(`/admin/orders/${maDH}`, {
      method: 'PATCH',
      body: JSON.stringify({ trangThaiDH, trangThaiTT }),
    });
    toast(`Đã cập nhật đơn #${maDH}`);
    await loadAllData();
  } catch (err) {
    toast(err.message, true);
  }
}

function renderReturns() {
  const pendingCount = state.returns.filter((r) => r.TrangThai === 'ChoDuyet').length;
  const badge = document.getElementById('pendingReturnBadge');
  if (badge) {
    badge.textContent = pendingCount;
    badge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
  }

  const q = (document.getElementById('retSearch')?.value || '').trim().toLowerCase();
  const st = document.getElementById('retStatusFilter')?.value || '';
  const list = state.returns.filter((r) => {
    const matchQ = !q || r.MaYC.toLowerCase().includes(q) || r.MaDH.toLowerCase().includes(q) || (r.SoDienThoai || '').includes(q) || (r.HoTen || '').toLowerCase().includes(q);
    const matchSt = !st || r.TrangThai === st;
    return matchQ && matchSt;
  });

  const cntEl = document.getElementById('retCountLabel');
  if (cntEl) cntEl.textContent = list.length;

  const tbody = document.getElementById('returnsTableBody');
  if (!tbody) return;
  tbody.innerHTML = list.length ? list.map((r) => `
    <tr>
      <td><strong>#${r.MaYC}</strong><br><small style="color:var(--muted)">${fmtDate(r.NgayTao)}</small></td>
      <td>
        <strong>Đơn #${r.MaDH}</strong> — ${r.HoTen} (${r.SoDienThoai})
        <div class="order-items-mini">
          ${(r.items || []).map((i) => `<span>• ${i.MaSP} ${i.TenSP} (${i.MauSac}/${i.KichThuoc}) × ${i.SoLuong}</span>`).join('')}
        </div>
      </td>
      <td>
        <span class="pill customer" style="margin-bottom:4px;">${returnTypeLabel[r.LoaiYeuCau] || r.LoaiYeuCau}</span>
        <div><strong>${r.LyDo}</strong></div>
        ${r.MoTaChiTiet ? `<div style="font-size:12px;color:var(--muted)">${r.MoTaChiTiet}</div>` : ''}
      </td>
      <td>
        <strong style="color:var(--danger)">${fmt(r.SoTienHoan)}</strong>
        ${r.LoaiYeuCau === 'HoanTien' ? `
          <div style="font-size:12px;color:var(--muted);margin-top:3px;">
            ${r.NganHangHoan || ''}<br>STK: <strong>${r.SoTaiKhoanHoan || ''}</strong><br>${r.ChuTaiKhoanHoan || ''}
          </div>
        ` : `<div style="font-size:12px;color:var(--muted)">Không hoàn tiền (đổi hàng)</div>`}
      </td>
      <td style="min-width:210px;">
        <select id="retSt_${r.MaYC}" class="inline-select" style="width:100%;margin-bottom:6px;">
          <option value="ChoDuyet" ${r.TrangThai === 'ChoDuyet' ? 'selected' : ''}>Chờ duyệt</option>
          <option value="DaDuyet" ${r.TrangThai === 'DaDuyet' ? 'selected' : ''}>Đã duyệt (chờ nhận hàng)</option>
          <option value="DaHoanThanh" ${r.TrangThai === 'DaHoanThanh' ? 'selected' : ''}>Đã hoàn thành</option>
          <option value="TuChoi" ${r.TrangThai === 'TuChoi' ? 'selected' : ''}>Từ chối</option>
        </select>
        <input id="retNote_${r.MaYC}" value="${(r.PhanHoiAdmin || '').replace(/"/g, '&quot;')}" placeholder="Nhập phản hồi cho khách..." style="width:100%;padding:6px 8px;border:1px solid #d5cfc6;font-size:12px;margin-bottom:6px;" />
        <button class="btn-primary" style="padding:6px 12px;width:100%;font-size:11px;" onclick="saveReturnUpdate('${r.MaYC}')">Lưu cập nhật</button>
      </td>
    </tr>
  `).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">Chưa có yêu cầu hoàn hàng nào.</td></tr>';
}

async function saveReturnUpdate(maYC) {
  const trangThai = document.getElementById(`retSt_${maYC}`)?.value;
  const phanHoiAdmin = document.getElementById(`retNote_${maYC}`)?.value || '';
  try {
    await apiFetch(`/admin/returns/${maYC}`, {
      method: 'PATCH',
      body: JSON.stringify({ trangThai, phanHoiAdmin }),
    });
    toast(`Đã cập nhật yêu cầu hoàn hàng #${maYC}`);
    await loadAllData();
  } catch (err) {
    toast(err.message, true);
  }
}

function populateCategorySelects() {
  const filterSel = document.getElementById('prodCatFilter');
  const formSel = document.getElementById('pMaDM');
  const opts = state.categories.map((c) => `<option value="${c.MaDM}">${c.TenDM}</option>`).join('');
  filterSel.innerHTML = `<option value="">Tất cả danh mục</option>${opts}`;
  formSel.innerHTML = opts;
}

function renderProducts() {
  const q = (document.getElementById('prodSearch').value || '').trim().toLowerCase();
  const cat = document.getElementById('prodCatFilter').value;
  const list = state.products.filter((p) => {
    const matchQ = !q || p.MaSP.toLowerCase().includes(q) || p.TenSP.toLowerCase().includes(q);
    const matchCat = !cat || p.MaDM === cat;
    return matchQ && matchCat;
  });

  document.getElementById('prodCountLabel').textContent = list.length;
  document.getElementById('productsTableBody').innerHTML = list.length ? list.map((p) => `
    <tr>
      <td><img referrerpolicy="no-referrer" class="thumb" src="${p.AnhChinh}" alt="${p.TenSP}" /></td>
      <td><strong>${p.MaSP}</strong></td>
      <td>${p.TenSP}<br><small style="color:var(--muted)">${p.ChatLieu || ''}</small></td>
      <td>${p.TenDM || p.MaDM}</td>
      <td>${fmt(p.GiaGoc)}${Number(p.PhanTramGiam) > 0 ? ` <span style="color:var(--danger);font-weight:600">(-${p.PhanTramGiam}%)</span>` : ''}</td>
      <td><strong>${fmt(p.GiaBan)}</strong></td>
      <td>${p.DaBan}</td>
      <td style="white-space:nowrap;">
        <button class="btn-outline" style="padding:5px 10px;margin-right:4px;" onclick="openProductModal('${p.MaSP}')">Sửa</button>
        <button class="btn-danger" onclick="deleteProduct('${p.MaSP}')">Xóa</button>
      </td>
    </tr>
  `).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--muted)">Không có sản phẩm nào.</td></tr>';
}

function openProductModal(maSP = null) {
  const modal = document.getElementById('productModal');
  const form = document.getElementById('productForm');
  form.reset();
  if (maSP) {
    const p = state.products.find((x) => x.MaSP === maSP);
    if (!p) return;
    document.getElementById('editMode').value = 'edit';
    document.getElementById('prodModalTitle').textContent = `Chỉnh Sửa Sản Phẩm #${p.MaSP}`;
    document.getElementById('pMaSP').value = p.MaSP;
    document.getElementById('pMaSP').disabled = true;
    document.getElementById('pMaDM').value = p.MaDM;
    document.getElementById('pTenSP').value = p.TenSP;
    document.getElementById('pGiaGoc').value = p.GiaGoc;
    document.getElementById('pGiam').value = p.PhanTramGiam || 0;
    document.getElementById('pChatLieu').value = p.ChatLieu || '';
    document.getElementById('pAnhChinh').value = p.AnhChinh || '';
    document.getElementById('pMoTa').value = p.MoTa || '';
  } else {
    document.getElementById('editMode').value = 'create';
    document.getElementById('prodModalTitle').textContent = 'Thêm Sản Phẩm Mới';
    document.getElementById('pMaSP').disabled = false;
    document.getElementById('pAnhChinh').value = '/images/dam_01.jpg';
  }
  modal.classList.add('open');
}

function closeProductModal() {
  document.getElementById('productModal').classList.remove('open');
}

async function saveProduct(e) {
  e.preventDefault();
  const mode = document.getElementById('editMode').value;
  const payload = {
    maSP: document.getElementById('pMaSP').value.trim(),
    maDM: document.getElementById('pMaDM').value,
    tenSP: document.getElementById('pTenSP').value.trim(),
    giaGoc: Number(document.getElementById('pGiaGoc').value),
    phanTramGiam: Number(document.getElementById('pGiam').value) || 0,
    chatLieu: document.getElementById('pChatLieu').value.trim(),
    anhChinh: document.getElementById('pAnhChinh').value.trim(),
    moTa: document.getElementById('pMoTa').value.trim(),
  };

  const btn = document.getElementById('saveProdBtn');
  btn.disabled = true;
  try {
    if (mode === 'edit') {
      await apiFetch(`/admin/products/${payload.maSP}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast(`Đã cập nhật sản phẩm ${payload.maSP}`);
    } else {
      await apiFetch('/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      toast('Đã thêm sản phẩm mới thành công!');
    }
    closeProductModal();
    await loadAllData();
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
  }
}

async function deleteProduct(maSP) {
  if (!confirm(`Bạn có chắc muốn xóa sản phẩm ${maSP}?`)) return;
  try {
    await apiFetch(`/admin/products/${maSP}`, { method: 'DELETE' });
    toast(`Đã xóa sản phẩm ${maSP}`);
    await loadAllData();
  } catch (err) {
    toast(err.message, true);
  }
}

function renderCustomers() {
  document.getElementById('accountsTableBody').innerHTML = state.accounts.length ? state.accounts.map((a) => `
    <tr>
      <td>#${a.MaTK}</td>
      <td><strong>${a.HoTen}</strong></td>
      <td>${a.TenDangNhap}${a.Email && a.Email !== a.TenDangNhap ? `<br><small style="color:var(--muted)">${a.Email}</small>` : ''}</td>
      <td>${a.SoDienThoai || '—'}</td>
      <td><span class="pill ${a.VaiTro}">${a.VaiTro === 'admin' ? 'Quản trị' : 'Khách hàng'}</span></td>
      <td>${fmtDate(a.NgayTao)}</td>
    </tr>
  `).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">Chưa có tài khoản.</td></tr>';

  document.getElementById('subscribersTableBody').innerHTML = state.subscribers.length ? state.subscribers.map((s, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${s.Email}</strong></td>
      <td>${fmtDate(s.NgayDangKy)}</td>
    </tr>
  `).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--muted)">Chưa có email đăng ký nhận ưu đãi.</td></tr>';
}

async function loadAllData() {
  try {
    const [stats, ordData, sfData, custData, retData] = await Promise.all([
      apiFetch('/admin/stats'),
      apiFetch('/admin/orders'),
      fetch(`${API_BASE}/storefront`).then((r) => r.json()),
      apiFetch('/admin/customers'),
      apiFetch('/admin/returns'),
    ]);
    state.stats = stats;
    state.orders = ordData.orders || [];
    state.categories = sfData.categories || [];
    state.products = sfData.products || [];
    state.accounts = custData.accounts || [];
    state.subscribers = custData.subscribers || [];
    state.returns = retData.returns || [];

    populateCategorySelects();
    renderStats();
    renderOrders();
    renderProducts();
    renderReturns();
    renderCustomers();
  } catch (err) {
    toast(err.message || 'Không tải được dữ liệu quản trị', true);
  }
}

document.getElementById('adminName').textContent = user?.hoTen || 'GIANG’S CLOSET';
loadAllData();