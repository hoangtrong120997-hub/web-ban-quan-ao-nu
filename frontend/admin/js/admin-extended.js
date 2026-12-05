(function () {
  const API = window.location.origin + '/api';
  const admToken = localStorage.getItem('n2s_admin_token');
  const fmtVnd = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const fmtDt = (d) => (d ? new Date(d).toLocaleString('vi-VN') : '—');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  const extState = {
    me: null,
    categories: [],
    suppliers: [],
    imports: [],
    inventory: [],
    history: [],
    importCart: [],
    invoices: [],
    eligibleOrders: [],
    payments: [],
    ordersEx: [],
    shippings: [],
    staff: [],
    permData: null
  };

  function notify(msg, isErr = false) {
    if (typeof window.toast === 'function') return window.toast(msg, isErr);
    alert(msg);
  }

  async function extFetch(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admToken}`,
        ...(opts.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Lỗi máy chủ');
    return data;
  }

  // CSS bo sung khop tong mau Admin Panel
  const style = document.createElement('style');
  style.textContent = `
    .ext-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; margin-bottom: 18px; }
    .ext-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; align-items: end; }
    .ext-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #57534e; }
    .ext-field input, .ext-field select { padding: 8px 10px; border: 1px solid #d6d3d1; border-radius: 6px; font-size: 13px; background: #fff; }
    .ext-btn { padding: 8px 14px; border: none; border-radius: 6px; background: #1c1917; color: #fff; font-size: 13px; font-weight: 600; cursor: pointer; }
    .ext-btn:hover { background: #44403c; }
    .ext-btn.secondary { background: #f5f5f4; color: #1c1917; border: 1px solid #d6d3d1; }
    .ext-btn.danger { background: #dc2626; }
    .ext-btn.ok { background: #15803d; }
    .ext-btn.sm { padding: 4px 9px; font-size: 11.5px; }
    .ext-badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; }
    .ext-badge.green { background: #dcfce7; color: #166534; }
    .ext-badge.red { background: #fee2e2; color: #991b1b; }
    .ext-badge.amber { background: #fef3c7; color: #92400e; }
    .ext-badge.blue { background: #dbeafe; color: #1e40af; }
    .ext-badge.gray { background: #f3f4f6; color: #374151; }
    .ext-low-row { background: #fff1f2; }
    .ext-perm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px; margin: 10px 0; }
    .ext-perm-item { display: flex; align-items: center; gap: 6px; font-size: 12.5px; padding: 6px 8px; border: 1px solid #e7e5e4; border-radius: 6px; background: #fafaf9; }
    .ext-modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px; }
    .ext-modal { background: #fff; border-radius: 10px; max-width: 680px; width: 100%; max-height: 85vh; overflow: auto; padding: 20px; box-shadow: 0 12px 36px rgba(0,0,0,0.22); }
  `;
  document.head.appendChild(style);

  // An/hien menu sidebar theo quyen RBAC (Bang 2.2)
  const TAB_PERMS = {
    stats: 'THONG_KE',
    orders: 'DON_HANG',
    products: 'SAN_PHAM',
    categories: 'DANH_MUC',
    imports: 'NHAP_HANG',
    inventory: 'KHO',
    invoices: 'HOA_DON',
    logistics: 'VAN_CHUYEN',
    returns: 'DOI_TRA',
    customers: 'KHACH_HANG',
    staff: 'NHAN_VIEN',
    reports: 'THONG_KE'
  };

  async function initRBAC() {
    try {
      const me = await extFetch('/admin/me');
      extState.me = me;
      const nameEl = document.getElementById('adminName');
      if (nameEl) nameEl.textContent = `${me.hoTen} (${me.roleUpper})`;

      const perms = new Set(me.permissions || []);
      let firstAllowedBtn = null;
      document.querySelectorAll('.side-btn[data-tab]').forEach((btn) => {
        const tab = btn.getAttribute('data-tab');
        const reqP = TAB_PERMS[tab];
        const allowed = !reqP || perms.has(reqP) || (tab === 'logistics' && perms.has('THANH_TOAN'));
        btn.style.display = allowed ? '' : 'none';
        if (allowed && !firstAllowedBtn) firstAllowedBtn = btn;
      });

      const activeBtn = document.querySelector('.side-btn.active');
      if (activeBtn && activeBtn.style.display === 'none' && firstAllowedBtn) {
        firstAllowedBtn.click();
      }
    } catch (e) {
      console.warn('RBAC init:', e.message);
    }
  }

  // Hook switchTab de tu dong tai du lieu cho 7 tab moi
  const EXT_TITLES = {
    categories: 'Quản Lý Danh Mục',
    imports: 'Nhà Cung Cấp & Nhập Hàng',
    inventory: 'Tồn Kho & Lịch Sử Kho',
    invoices: 'Quản Lý Hóa Đơn',
    logistics: 'Điều Phối Đơn, Thanh Toán & Vận Chuyển',
    staff: 'Nhân Viên, Tài Khoản & Phân Quyền',
    reports: 'Báo Cáo Doanh Thu & Tồn Kho'
  };

  const origSwitchTab = window.switchTab;
  window.switchTab = function (tab, btn) {
    if (typeof origSwitchTab === 'function') {
      origSwitchTab(tab, btn);
    } else {
      document.querySelectorAll('.side-btn').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      document.querySelectorAll('.view-pane').forEach((p) => p.classList.remove('active'));
      const pane = document.getElementById('pane-' + tab);
      if (pane) pane.classList.add('active');
    }
    if (EXT_TITLES[tab]) {
      const titleEl = document.getElementById('pageTitle');
      if (titleEl) titleEl.textContent = EXT_TITLES[tab];
      loadExtTab(tab);
    }
  };

  async function loadExtTab(tab) {
    try {
      if (tab === 'categories') await renderCategoriesTab();
      else if (tab === 'imports') await renderImportsTab();
      else if (tab === 'inventory') await renderInventoryTab();
      else if (tab === 'invoices') await renderInvoicesTab();
      else if (tab === 'logistics') await renderLogisticsTab();
      else if (tab === 'staff') await renderStaffTab();
      else if (tab === 'reports') await renderReportsTab();
    } catch (err) {
      notify(err.message, true);
    }
  }

  // ==================== TAB DANH MUC (F09) ====================
  async function renderCategoriesTab() {
    const pane = document.getElementById('pane-categories');
    extState.categories = await extFetch('/admin/categories');
    pane.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Thêm / Cập nhật danh mục sản phẩm</h3></div>
        <form id="extCatForm" class="ext-form">
          <input type="hidden" name="editId" value="" />
          <label class="ext-field">Tên danh mục *<input name="tenDM" required placeholder="VD: Áo sơ mi công sở" /></label>
          <label class="ext-field">Slug (tùy chọn)<input name="slug" placeholder="ao-so-mi-cong-so" /></label>
          <label class="ext-field">Thứ tự<input name="thuTu" type="number" value="10" /></label>
          <label class="ext-field">Mô tả<input name="moTa" placeholder="Mô tả ngắn danh mục" /></label>
          <div>
            <button class="ext-btn" type="submit" id="extCatSubmit">➕ Thêm danh mục</button>
            <button class="ext-btn secondary" type="button" id="extCatReset" style="display:none;">Hủy sửa</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Danh sách danh mục (${extState.categories.length})</h3></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Mã DM</th><th>Tên danh mục</th><th>Slug</th><th>Số SP</th><th>Thứ tự</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${extState.categories.map((c) => `
                <tr>
                  <td><strong>${esc(c.MaDM)}</strong></td>
                  <td>${esc(c.TenDM)}<div style="font-size:11px;color:#78716c">${esc(c.MoTa || '')}</div></td>
                  <td>${esc(c.Slug)}</td>
                  <td>${c.SoSanPham || 0}</td>
                  <td>${c.ThuTu ?? 0}</td>
                  <td><span class="ext-badge ${Number(c.TrangThai ?? 1) ? 'green' : 'gray'}">${Number(c.TrangThai ?? 1) ? 'Đang dùng' : 'Ngừng dùng'}</span></td>
                  <td>
                    <button class="ext-btn secondary sm" data-edit-cat="${esc(c.MaDM)}">Sửa</button>
                    <button class="ext-btn ${Number(c.TrangThai ?? 1) ? 'danger' : 'ok'} sm" data-toggle-cat="${esc(c.MaDM)}" data-next="${Number(c.TrangThai ?? 1) ? 0 : 1}">
                      ${Number(c.TrangThai ?? 1) ? 'Ngừng dùng' : 'Mở lại'}
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    const form = pane.querySelector('#extCatForm');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form).entries());
      try {
        if (fd.editId) {
          await extFetch(`/admin/categories/${encodeURIComponent(fd.editId)}`, { method: 'PUT', body: JSON.stringify(fd) });
          notify('Đã cập nhật danh mục');
        } else {
          await extFetch('/admin/categories', { method: 'POST', body: JSON.stringify(fd) });
          notify('Đã thêm danh mục mới');
        }
        renderCategoriesTab();
      } catch (err) { notify(err.message, true); }
    };
    pane.querySelector('#extCatReset').onclick = () => {
      form.reset();
      form.editId.value = '';
      pane.querySelector('#extCatSubmit').textContent = '➕ Thêm danh mục';
      pane.querySelector('#extCatReset').style.display = 'none';
    };
    pane.querySelectorAll('[data-edit-cat]').forEach((b) => {
      b.onclick = () => {
        const c = extState.categories.find((x) => String(x.MaDM) === b.dataset.editCat);
        if (!c) return;
        form.editId.value = c.MaDM;
        form.tenDM.value = c.TenDM || '';
        form.slug.value = c.Slug || '';
        form.thuTu.value = c.ThuTu ?? 0;
        form.moTa.value = c.MoTa || '';
        pane.querySelector('#extCatSubmit').textContent = '💾 Lưu thay đổi';
        pane.querySelector('#extCatReset').style.display = '';
      };
    });
    pane.querySelectorAll('[data-toggle-cat]').forEach((b) => {
      b.onclick = async () => {
        try {
          await extFetch(`/admin/categories/${encodeURIComponent(b.dataset.toggleCat)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ trangThai: Number(b.dataset.next) })
          });
          notify('Đã đổi trạng thái danh mục');
          renderCategoriesTab();
        } catch (err) { notify(err.message, true); }
      };
    });
  }

  // ==================== TAB NHA CUNG CAP & NHAP HANG (F10, UC11, UC20) ====================
  async function renderImportsTab() {
    const pane = document.getElementById('pane-imports');
    const [suppliers, imports, inv] = await Promise.all([
      extFetch('/admin/suppliers'),
      extFetch('/admin/imports'),
      extFetch('/admin/inventory')
    ]);
    extState.suppliers = suppliers;
    extState.imports = imports;
    extState.inventory = inv;

    const cartTotal = extState.importCart.reduce((s, x) => s + x.soLuong * x.giaNhap, 0);

    pane.innerHTML = `
      <div class="ext-grid-2">
        <div class="panel">
          <div class="panel-head"><h3>1. Thêm nhà cung cấp mới (UC20)</h3></div>
          <form id="extSupForm" class="ext-form">
            <label class="ext-field">Tên nhà cung cấp *<input name="tenNCC" required placeholder="Tên xưởng / công ty" /></label>
            <label class="ext-field">Số điện thoại<input name="soDienThoai" placeholder="09xxxxxxxx" /></label>
            <label class="ext-field">Email<input name="email" type="email" placeholder="email@ncc.vn" /></label>
            <label class="ext-field">Địa chỉ<input name="diaChi" placeholder="Địa chỉ NCC" /></label>
            <button class="ext-btn" type="submit">➕ Lưu NCC</button>
          </form>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>2. Thêm dòng hàng vào phiếu nhập (UC11)</h3></div>
          <form id="extAddImpLine" class="ext-form">
            <label class="ext-field" style="grid-column:1/-1">Biến thể sản phẩm *
              <select name="maBT" required>
                <option value="">-- Chọn sản phẩm (Màu / Size - Tồn hiện tại) --</option>
                ${inv.map((v) => `<option value="${v.MaBT}">[${esc(v.MaSP)}] ${esc(v.TenSP)} — ${esc(v.MauSac)} / ${esc(v.KichThuoc)} (Tồn: ${v.SoLuongTon})</option>`).join('')}
              </select>
            </label>
            <label class="ext-field">Số lượng nhập (>0) *<input name="soLuong" type="number" min="1" value="10" required /></label>
            <label class="ext-field">Giá nhập (>0) *<input name="giaNhap" type="number" min="1000" step="1000" value="250000" required /></label>
            <button class="ext-btn secondary" type="submit">➕ Đưa vào phiếu</button>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>Phiếu nhập đang lập (${extState.importCart.length} dòng — Tổng: <span style="color:#b91c1c">${fmtVnd(cartTotal)}</span>)</h3>
        </div>
        <div class="ext-form" style="margin-bottom:12px;">
          <label class="ext-field">Chọn nhà cung cấp *
            <select id="extImpSupplier">
              ${suppliers.map((s) => `<option value="${esc(s.MaNCC)}">${esc(s.MaNCC)} — ${esc(s.TenNCC)}</option>`).join('')}
            </select>
          </label>
          <label class="ext-field">Ghi chú phiếu nhập<input id="extImpNote" placeholder="VD: Nhập bổ sung đợt mùa lễ" /></label>
          <button class="ext-btn ok" type="button" id="extSaveImport">✅ Xác nhận lưu phiếu &amp; Cộng kho</button>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Biến thể</th><th>SL nhập</th><th>Giá nhập</th><th>Thành tiền</th><th></th></tr></thead>
            <tbody>
              ${extState.importCart.length ? extState.importCart.map((x, i) => `
                <tr>
                  <td>${esc(x.label)}</td>
                  <td>${x.soLuong}</td>
                  <td>${fmtVnd(x.giaNhap)}</td>
                  <td><strong>${fmtVnd(x.soLuong * x.giaNhap)}</strong></td>
                  <td><button class="ext-btn danger sm" data-rm-imp="${i}">Xóa</button></td>
                </tr>
              `).join('') : '<tr><td colspan="5" style="text-align:center;color:#78716c;">Chưa có dòng hàng nào trong phiếu</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Lịch sử phiếu nhập hàng (${imports.length})</h3></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Mã PN</th><th>Nhà cung cấp</th><th>Người lập</th><th>Ngày nhập</th><th>Chi tiết</th><th>Tổng tiền</th></tr></thead>
            <tbody>
              ${imports.length ? imports.map((p) => `
                <tr>
                  <td><strong>${esc(p.MaPN)}</strong></td>
                  <td>${esc(p.TenNCC || p.MaNCC)}</td>
                  <td>${esc(p.NguoiLap || '')}</td>
                  <td>${fmtDt(p.NgayNhap)}</td>
                  <td>${(p.items || []).map((it) => `<div>• ${esc(it.TenSP)} (${esc(it.MauSac)}/${esc(it.KichThuoc)}) × ${it.SoLuong} @ ${fmtVnd(it.GiaNhap)}</div>`).join('')}</td>
                  <td><strong>${fmtVnd(p.TongTien)}</strong></td>
                </tr>
              `).join('') : '<tr><td colspan="6" style="text-align:center;color:#78716c;">Chưa có phiếu nhập nào</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    pane.querySelector('#extSupForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await extFetch('/admin/suppliers', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
        notify('Đã thêm nhà cung cấp');
        renderImportsTab();
      } catch (err) { notify(err.message, true); }
    };

    pane.querySelector('#extAddImpLine').onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const maBT = Number(fd.get('maBT'));
      const soLuong = Number(fd.get('soLuong'));
      const giaNhap = Number(fd.get('giaNhap'));
      if (!maBT || soLuong <= 0 || giaNhap <= 0) return notify('Số lượng và giá nhập phải > 0', true);
      const v = extState.inventory.find((x) => Number(x.MaBT) === maBT);
      extState.importCart.push({
        maBT,
        soLuong,
        giaNhap,
        label: v ? `[${v.MaSP}] ${v.TenSP} (${v.MauSac}/${v.KichThuoc})` : `#${maBT}`
      });
      renderImportsTab();
    };

    pane.querySelectorAll('[data-rm-imp]').forEach((b) => {
      b.onclick = () => { extState.importCart.splice(Number(b.dataset.rmImp), 1); renderImportsTab(); };
    });

    pane.querySelector('#extSaveImport').onclick = async () => {
      if (!extState.importCart.length) return notify('Hãy thêm ít nhất 1 sản phẩm vào phiếu nhập', true);
      try {
        const res = await extFetch('/admin/imports', {
          method: 'POST',
          body: JSON.stringify({
            maNCC: pane.querySelector('#extImpSupplier').value,
            ghiChu: pane.querySelector('#extImpNote').value,
            items: extState.importCart
          })
        });
        extState.importCart = [];
        notify(res.message);
        renderImportsTab();
      } catch (err) { notify(err.message, true); }
    };
  }

  // ==================== TAB TON KHO & LICH SU KHO (F10, F20, UC12, UC24) ====================
  async function renderInventoryTab(filterType = '') {
    const pane = document.getElementById('pane-inventory');
    const [inv, hist] = await Promise.all([
      extFetch('/admin/inventory'),
      extFetch('/admin/inventory/history' + (filterType ? `?loai=${encodeURIComponent(filterType)}` : ''))
    ]);
    extState.inventory = inv;
    extState.history = hist;
    const lowCount = inv.filter((x) => Number(x.SoLuongTon) <= 5).length;

    pane.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Tổng biến thể</div><div class="kpi-value">${inv.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng số lượng tồn</div><div class="kpi-value">${inv.reduce((s, x) => s + Number(x.SoLuongTon || 0), 0)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Cảnh báo sắp hết (≤ 5)</div><div class="kpi-value accent">${lowCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Bản ghi lịch sử kho</div><div class="kpi-value">${hist.length}</div></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>Tồn kho theo biến thể (Cảnh báo đỏ khi tồn ≤ 5)</h3>
          <div class="toolbar-row">
            <input id="extInvSearch" placeholder="Tìm mã/tên SP, màu, size..." />
            <label style="font-size:12.5px;display:flex;align-items:center;gap:5px;"><input type="checkbox" id="extOnlyLow" /> Chỉ hiện sắp hết</label>
          </div>
        </div>
        <div class="table-scroll" style="max-height:360px;">
          <table>
            <thead><tr><th>Mã BT</th><th>Sản phẩm</th><th>Màu / Size</th><th>Giá nhập</th><th>Giá bán</th><th>Tồn kho</th><th>Cảnh báo</th></tr></thead>
            <tbody id="extInvBody"></tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>Lịch sử biến động kho — LICHSUKHO (Chỉ đọc, bất biến)</h3>
          <select id="extHistFilter">
            <option value="">Tất cả loại giao dịch</option>
            ${['NHAP_HANG', 'XAC_NHAN_DON', 'HUY_DON', 'HUY_HOA_DON', 'DOI_TRA'].map((t) => `<option value="${t}" ${filterType === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Thời điểm</th><th>Sản phẩm / Biến thể</th><th>Loại GD</th><th>Chứng từ</th><th>Thay đổi</th><th>Tồn trước → Sau</th><th>Người thực hiện</th><th>Ghi chú</th></tr></thead>
            <tbody>
              ${hist.length ? hist.map((h) => `
                <tr>
                  <td>${fmtDt(h.NgayGhi)}</td>
                  <td><strong>${esc(h.TenSP || h.MaSP)}</strong><div style="font-size:11px;color:#78716c">${esc(h.BienTheLabel)} (#${h.MaBT})</div></td>
                  <td><span class="ext-badge ${h.SoLuongThayDoi > 0 ? 'green' : 'amber'}">${esc(h.LoaiGiaoDich)}</span></td>
                  <td>${esc(h.MaThamChieu || '—')}</td>
                  <td><strong style="color:${h.SoLuongThayDoi > 0 ? '#15803d' : '#b91c1c'}">${h.SoLuongThayDoi > 0 ? '+' : ''}${h.SoLuongThayDoi}</strong></td>
                  <td>${h.TonTruoc} → <strong>${h.TonSau}</strong></td>
                  <td>${esc(h.NguoiThucHien || '—')}</td>
                  <td>${esc(h.GhiChu || '')}</td>
                </tr>
              `).join('') : '<tr><td colspan="8" style="text-align:center;color:#78716c;">Chưa có biến động kho nào</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    const drawInv = () => {
      const q = (pane.querySelector('#extInvSearch').value || '').toLowerCase();
      const onlyLow = pane.querySelector('#extOnlyLow').checked;
      const list = extState.inventory.filter((x) => {
        if (onlyLow && Number(x.SoLuongTon) > 5) return false;
        if (!q) return true;
        return `${x.MaSP} ${x.TenSP} ${x.MauSac} ${x.KichThuoc}`.toLowerCase().includes(q);
      });
      pane.querySelector('#extInvBody').innerHTML = list.map((x) => `
        <tr class="${Number(x.SoLuongTon) <= 5 ? 'ext-low-row' : ''}">
          <td>#${x.MaBT}</td>
          <td><strong>${esc(x.TenSP)}</strong><div style="font-size:11px;color:#78716c">${esc(x.MaSP)} • ${esc(x.TenDM || '')}</div></td>
          <td>${esc(x.MauSac)} / ${esc(x.KichThuoc)}</td>
          <td>${fmtVnd(x.GiaNhap)}</td>
          <td>${fmtVnd(x.GiaBan)}</td>
          <td><strong>${x.SoLuongTon}</strong></td>
          <td>${Number(x.SoLuongTon) === 0 ? '<span class="ext-badge red">Hết hàng</span>' : Number(x.SoLuongTon) <= 5 ? '<span class="ext-badge amber">Sắp hết</span>' : '<span class="ext-badge green">An toàn</span>'}</td>
        </tr>`).join('');
    };
    drawInv();
    pane.querySelector('#extInvSearch').oninput = drawInv;
    pane.querySelector('#extOnlyLow').onchange = drawInv;
    pane.querySelector('#extHistFilter').onchange = (e) => renderInventoryTab(e.target.value);
  }

  // ==================== TAB DIEU PHOI DON, THANH TOAN & VAN CHUYEN (F11, F17, F18) ====================
  async function renderLogisticsTab() {
    const pane = document.getElementById('pane-logistics');
    const [payData, ships] = await Promise.all([
      extFetch('/admin/payments'),
      extFetch('/admin/shippings')
    ]);
    extState.payments = payData.payments || [];
    extState.ordersEx = payData.orders || [];
    extState.shippings = ships || [];

    const activeOrders = extState.ordersEx.filter((o) => o.TrangThaiDH !== 'DaHuy');

    pane.innerHTML = `
      <div class="ext-grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Ghi nhận thanh toán (UC21)</h3></div>
          <form id="extPayForm" class="ext-form">
            <label class="ext-field" style="grid-column:1/-1">Đơn hàng *
              <select name="maDH" required>
                <option value="">-- Chọn đơn hàng --</option>
                ${activeOrders.map((o) => `<option value="${esc(o.MaDH)}">${esc(o.MaDH)} — ${esc(o.HoTenNguoiNhan)} (Tổng ${fmtVnd(o.TongTien)} | Đã trả ${fmtVnd(o.DaThanhToan)})</option>`).join('')}
              </select>
            </label>
            <label class="ext-field">Phương thức
              <select name="phuongThuc"><option>Chuyển khoản</option><option>Tiền mặt (COD)</option><option>Ví điện tử</option></select>
            </label>
            <label class="ext-field">Số tiền *<input name="soTien" type="number" min="1000" required placeholder="VD: 590000" /></label>
            <label class="ext-field">Mã giao dịch<input name="maGiaoDich" placeholder="FT2612..." /></label>
            <label class="ext-field">Trạng thái
              <select name="trangThai"><option value="DA_THANH_TOAN">DA_THANH_TOAN</option><option value="CHO_THANH_TOAN">CHO_THANH_TOAN</option><option value="THAT_BAI">THAT_BAI</option></select>
            </label>
            <button class="ext-btn ok" type="submit">💳 Ghi nhận thanh toán</button>
          </form>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Tạo vận đơn 1-1 cho đơn hàng (UC22)</h3></div>
          <form id="extShipForm" class="ext-form">
            <label class="ext-field" style="grid-column:1/-1">Đơn hàng chưa có vận đơn *
              <select name="maDH" required>
                <option value="">-- Chọn đơn hàng --</option>
                ${activeOrders.filter((o) => !o.MaVanDon).map((o) => `<option value="${esc(o.MaDH)}">${esc(o.MaDH)} — ${esc(o.HoTenNguoiNhan)} (${esc(o.TrangThaiDH)})</option>`).join('')}
              </select>
            </label>
            <label class="ext-field">Đơn vị vận chuyển *
              <select name="donViVanChuyen"><option>Giao Hàng Nhanh (GHN)</option><option>Giao Hàng Tiết Kiệm (GHTK)</option><option>Viettel Post</option><option>J&amp;T Express</option></select>
            </label>
            <label class="ext-field">Mã vận đơn (duy nhất) *<input name="maVanDon" required placeholder="VD: GHN2026001" /></label>
            <label class="ext-field">Phí ship<input name="phiVanChuyen" type="number" value="30000" /></label>
            <label class="ext-field">Ngày giao dự kiến<input name="ngayGiaoDuKien" type="date" /></label>
            <button class="ext-btn" type="submit">🚚 Tạo vận đơn</button>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Điều phối trạng thái đơn hàng chuẩn nghiệp vụ (Trừ kho khi xác nhận • Hoàn kho khi hủy)</h3></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Tổng / Đã trả</th><th>Vận đơn</th><th>Trạng thái ĐH</th><th>Chuyển bước chuẩn (UC13)</th></tr></thead>
            <tbody>
              ${extState.ordersEx.map((o) => `
                <tr>
                  <td><strong>${esc(o.MaDH)}</strong><div style="font-size:11px;color:#78716c">${esc(o.PhuongThucTT || '')}</div></td>
                  <td>${esc(o.HoTenNguoiNhan)}<div style="font-size:11px;color:#78716c">${esc(o.SoDienThoai)}</div></td>
                  <td>${fmtVnd(o.TongTien)}<div style="font-size:11px;color:#15803d">Đã trả: ${fmtVnd(o.DaThanhToan)}</div></td>
                  <td>${o.MaVanDon ? `<strong>${esc(o.MaVanDon)}</strong><div style="font-size:11px">${esc(o.TrangThaiVanChuyen)}</div>` : '<span style="color:#a8a29e">Chưa có</span>'}</td>
                  <td><span class="ext-badge ${o.TrangThaiDH === 'HoanThanh' ? 'green' : o.TrangThaiDH === 'DaHuy' ? 'red' : 'blue'}">${esc(o.TrangThaiDH)}</span></td>
                  <td style="display:flex;gap:4px;flex-wrap:wrap;">
                    ${o.TrangThaiDH === 'ChoXacNhan' ? `<button class="ext-btn ok sm" data-wf="${esc(o.MaDH)}" data-next="DaXacNhan">✔ Xác nhận (Trừ kho)</button>` : ''}
                    ${o.TrangThaiDH === 'DaXacNhan' ? `<button class="ext-btn sm" data-wf="${esc(o.MaDH)}" data-next="DangGiao">🚚 Bàn giao ship</button>` : ''}
                    ${o.TrangThaiDH === 'DangGiao' ? `<button class="ext-btn ok sm" data-wf="${esc(o.MaDH)}" data-next="HoanThanh">✔ Hoàn thành</button>` : ''}
                    ${!['HoanThanh', 'DaHuy'].includes(o.TrangThaiDH) ? `<button class="ext-btn danger sm" data-wf="${esc(o.MaDH)}" data-next="DaHuy">✖ Hủy đơn</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="ext-grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Tiến trình vận chuyển (${extState.shippings.length})</h3></div>
          <div class="table-scroll">
            <table>
              <thead><tr><th>Mã đơn / Vận đơn</th><th>ĐVVC</th><th>Trạng thái</th><th>Cập nhật</th></tr></thead>
              <tbody>
                ${extState.shippings.length ? extState.shippings.map((s) => `
                  <tr>
                    <td><strong>${esc(s.MaDH)}</strong><div style="font-size:11px">${esc(s.MaVanDon)}</div></td>
                    <td>${esc(s.DonViVanChuyen)}</td>
                    <td><span class="ext-badge ${s.TrangThai === 'DA_GIAO' ? 'green' : s.TrangThai === 'DANG_GIAO' ? 'blue' : 'amber'}">${esc(s.TrangThai)}</span></td>
                    <td>
                      <select data-ship-status="${s.Id}" style="font-size:12px;padding:4px;">
                        ${['CHO_LAY_HANG', 'DANG_GIAO', 'DA_GIAO', 'GIAO_THAT_BAI', 'HOAN_VE'].map((st) => `<option value="${st}" ${s.TrangThai === st ? 'selected' : ''}>${st}</option>`).join('')}
                      </select>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="4" style="text-align:center;color:#78716c;">Chưa có vận đơn nào</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Lịch sử giao dịch thanh toán (${extState.payments.length})</h3></div>
          <div class="table-scroll">
            <table>
              <thead><tr><th>Mã đơn</th><th>Số tiền / PT</th><th>Trạng thái</th><th></th></tr></thead>
              <tbody>
                ${extState.payments.length ? extState.payments.map((p) => `
                  <tr>
                    <td><strong>${esc(p.MaDH)}</strong><div style="font-size:11px;color:#78716c">${esc(p.MaGiaoDich || fmtDt(p.NgayTao))}</div></td>
                    <td><strong>${fmtVnd(p.SoTien)}</strong><div style="font-size:11px">${esc(p.PhuongThuc)}</div></td>
                    <td><span class="ext-badge ${p.TrangThai === 'DA_THANH_TOAN' ? 'green' : p.TrangThai === 'DA_HOAN_TIEN' ? 'red' : 'amber'}">${esc(p.TrangThai)}</span></td>
                    <td>${p.TrangThai === 'DA_THANH_TOAN' ? `<button class="ext-btn danger sm" data-refund="${p.Id}">Hoàn tiền</button>` : ''}</td>
                  </tr>
                `).join('') : '<tr><td colspan="4" style="text-align:center;color:#78716c;">Chưa có giao dịch nào</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;

    pane.querySelector('#extPayForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await extFetch('/admin/payments', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
        notify(res.message);
        renderLogisticsTab();
      } catch (err) { notify(err.message, true); }
    };
    pane.querySelector('#extShipForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await extFetch('/admin/shippings', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
        notify(res.message);
        renderLogisticsTab();
      } catch (err) { notify(err.message, true); }
    };
    pane.querySelectorAll('[data-wf]').forEach((b) => {
      b.onclick = async () => {
        const nextStatus = b.dataset.next;
        const ghiChu = nextStatus === 'DaHuy' ? (prompt('Nhập lý do hủy đơn:') || '') : '';
        if (nextStatus === 'DaHuy' && !ghiChu) return;
        try {
          const res = await extFetch(`/admin/orders/${encodeURIComponent(b.dataset.wf)}/workflow`, {
            method: 'POST',
            body: JSON.stringify({ nextStatus, ghiChu })
          });
          notify(res.message);
          renderLogisticsTab();
        } catch (err) { notify(err.message, true); }
      };
    });
    pane.querySelectorAll('[data-ship-status]').forEach((sel) => {
      sel.onchange = async () => {
        try {
          const res = await extFetch(`/admin/shippings/${sel.dataset.shipStatus}`, {
            method: 'PATCH',
            body: JSON.stringify({ trangThai: sel.value })
          });
          notify(res.message);
          renderLogisticsTab();
        } catch (err) { notify(err.message, true); renderLogisticsTab(); }
      };
    });
    pane.querySelectorAll('[data-refund]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Chuyển khoản thanh toán này sang Đã hoàn tiền (DA_HOAN_TIEN)?')) return;
        try {
          const res = await extFetch(`/admin/payments/${b.dataset.refund}/refund`, { method: 'PATCH' });
          notify(res.message);
          renderLogisticsTab();
        } catch (err) { notify(err.message, true); }
      };
    });
  }

  // ==================== TAB HOA DON & HOAN TAT DOI TRA (F12, F19, UC14, UC23) ====================
  async function renderInvoicesTab() {
    const pane = document.getElementById('pane-invoices');
    const [invData, rets] = await Promise.all([
      extFetch('/admin/invoices'),
      extFetch('/admin/returns').catch(() => [])
    ]);
    extState.invoices = invData.invoices || [];
    extState.eligibleOrders = invData.eligibleOrders || [];

    pane.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Lập hóa đơn từ đơn hàng Hoàn thành (UC14 — mỗi đơn tối đa 1 hóa đơn)</h3></div>
        <form id="extInvCreate" class="ext-form">
          <label class="ext-field" style="grid-column:span 2">Chọn đơn hàng Hoàn thành chưa lập hóa đơn *
            <select name="maDH" required>
              <option value="">-- ${extState.eligibleOrders.length ? 'Chọn đơn hàng' : 'Hiện chưa có đơn Hoàn thành nào chờ lập HĐ'} --</option>
              ${extState.eligibleOrders.map((o) => `<option value="${esc(o.MaDH)}">${esc(o.MaDH)} — ${esc(o.HoTenNguoiNhan)} (${fmtVnd(o.TongTien)})</option>`).join('')}
            </select>
          </label>
          <label class="ext-field">Ghi chú<input name="ghiChu" placeholder="Ghi chú hóa đơn" /></label>
          <button class="ext-btn ok" type="submit">🧾 Lập hóa đơn</button>
        </form>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Danh sách hóa đơn (${extState.invoices.length})</h3></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Mã HĐ</th><th>Mã đơn</th><th>Khách hàng</th><th>NV lập / Ngày</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${extState.invoices.length ? extState.invoices.map((h) => `
                <tr>
                  <td><strong>${esc(h.MaHD)}</strong></td>
                  <td>${esc(h.MaDH)}</td>
                  <td>${esc(h.HoTenKhach)}<div style="font-size:11px;color:#78716c">${esc(h.SoDienThoai || '')}</div></td>
                  <td>${esc(h.NhanVienLap || '')}<div style="font-size:11px;color:#78716c">${fmtDt(h.NgayLap)}</div></td>
                  <td><strong>${fmtVnd(h.TongTien)}</strong></td>
                  <td><span class="ext-badge ${h.TrangThai === 'HOAN_THANH' ? 'green' : 'red'}">${esc(h.TrangThai)}</span></td>
                  <td style="display:flex;gap:5px;">
                    <button class="ext-btn secondary sm" data-view-hd="${esc(h.MaHD)}">Xem / In</button>
                    ${h.TrangThai === 'HOAN_THANH' ? `<button class="ext-btn danger sm" data-cancel-hd="${esc(h.MaHD)}">Hủy HĐ (Hoàn kho)</button>` : ''}
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="7" style="text-align:center;color:#78716c;">Chưa có hóa đơn nào</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Hoàn tất phiếu đổi/trả &amp; Nhập lại kho (UC23)</h3></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Mã YC</th><th>Mã đơn</th><th>Khách / Loại</th><th>Tiền hoàn</th><th>Trạng thái</th><th>Xử lý nhập kho</th></tr></thead>
            <tbody>
              ${rets.length ? rets.map((r) => `
                <tr>
                  <td><strong>${esc(r.MaYC)}</strong></td>
                  <td>${esc(r.MaDH)}</td>
                  <td>${esc(r.HoTen)} — <em>${esc(r.LoaiYeuCau)}</em></td>
                  <td><strong>${fmtVnd(r.SoTienHoan)}</strong></td>
                  <td><span class="ext-badge ${r.TrangThai === 'HoanThanh' ? 'green' : 'amber'}">${esc(r.TrangThai)}</span></td>
                  <td style="display:flex;gap:5px;">
                    ${r.TrangThai !== 'HoanThanh' ? `
                      <button class="ext-btn ok sm" data-fin-ret="${esc(r.MaYC)}" data-restock="1">✔ Hoàn thành + Nhập kho</button>
                      <button class="ext-btn secondary sm" data-fin-ret="${esc(r.MaYC)}" data-restock="0">✔ Hoàn thành (Hàng lỗi)</button>
                    ` : '<span style="font-size:12px;color:#15803d">Đã xử lý</span>'}
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="6" style="text-align:center;color:#78716c;">Chưa có phiếu đổi/trả nào</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    pane.querySelector('#extInvCreate').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await extFetch('/admin/invoices', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
        notify(res.message);
        renderInvoicesTab();
      } catch (err) { notify(err.message, true); }
    };

    pane.querySelectorAll('[data-cancel-hd]').forEach((b) => {
      b.onclick = async () => {
        const lyDo = prompt(`Nhập lý do hủy hóa đơn ${b.dataset.cancelHd}:`);
        if (!lyDo) return;
        try {
          const res = await extFetch(`/admin/invoices/${encodeURIComponent(b.dataset.cancelHd)}/cancel`, {
            method: 'POST',
            body: JSON.stringify({ lyDo })
          });
          notify(res.message);
          renderInvoicesTab();
        } catch (err) { notify(err.message, true); }
      };
    });

    pane.querySelectorAll('[data-fin-ret]').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await extFetch(`/admin/returns/${encodeURIComponent(b.dataset.finRet)}/complete`, {
            method: 'POST',
            body: JSON.stringify({ nhapLaiKho: Number(b.dataset.restock) })
          });
          notify(res.message);
          renderInvoicesTab();
        } catch (err) { notify(err.message, true); }
      };
    });

    pane.querySelectorAll('[data-view-hd]').forEach((b) => {
      b.onclick = () => {
        const hd = extState.invoices.find((x) => x.MaHD === b.dataset.viewHd);
        if (!hd) return;
        const bg = document.createElement('div');
        bg.className = 'ext-modal-bg';
        bg.innerHTML = `
          <div class="ext-modal">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <h3>HÓA ĐƠN BÁN HÀNG — ${esc(hd.MaHD)}</h3>
              <button class="ext-btn secondary sm" id="closeHdModal">Đóng</button>
            </div>
            <p><strong>GIANG’S CLOSET</strong> • Mã đơn: ${esc(hd.MaDH)} • Ngày lập: ${fmtDt(hd.NgayLap)}</p>
            <p>Khách hàng: <strong>${esc(hd.HoTenKhach)}</strong> (${esc(hd.SoDienThoai)}) • Trạng thái: <strong>${esc(hd.TrangThai)}</strong></p>
            <table style="margin:12px 0;width:100%;">
              <thead><tr><th>Sản phẩm</th><th>Biến thể</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
              <tbody>
                ${(hd.items || []).map((it) => `<tr><td>${esc(it.TenSP)}</td><td>${esc(it.MauSac)} / ${esc(it.KichThuoc)}</td><td>${it.SoLuong}</td><td>${fmtVnd(it.DonGia)}</td><td>${fmtVnd(it.ThanhTien)}</td></tr>`).join('')}
              </tbody>
            </table>
            <h3 style="text-align:right;color:#9f1239;">TỔNG CỘNG: ${fmtVnd(hd.TongTien)}</h3>
            <div style="text-align:right;margin-top:14px;"><button class="ext-btn" onclick="window.print()">🖨 In hóa đơn</button></div>
          </div>`;
        bg.querySelector('#closeHdModal').onclick = () => bg.remove();
        bg.onclick = (ev) => { if (ev.target === bg) bg.remove(); };
        document.body.appendChild(bg);
      };
    });
  }

  // ==================== TAB NHAN VIEN & PHAN QUYEN (F14, F15, UC16, UC17) ====================
  async function renderStaffTab() {
    const pane = document.getElementById('pane-staff');
    const [staff, permData] = await Promise.all([
      extFetch('/admin/staff'),
      extFetch('/admin/permissions')
    ]);
    extState.staff = staff;
    extState.permData = permData;

    const renderRoleBox = (roleKey, title) => {
      const checked = new Set(permData.matrix[roleKey] || []);
      return `
        <div style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${title} (${roleKey})</strong>
            <button class="ext-btn sm" data-save-perm="${roleKey}">💾 Lưu quyền ${roleKey}</button>
          </div>
          <div class="ext-perm-grid" data-perm-box="${roleKey}">
            ${permData.allPermissions.map((p) => `
              <label class="ext-perm-item">
                <input type="checkbox" value="${p}" ${checked.has(p) ? 'checked' : ''} /> ${p}
              </label>
            `).join('')}
          </div>
        </div>`;
    };

    pane.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Thêm nhân viên &amp; cấp tài khoản đăng nhập (1-1)</h3></div>
        <form id="extStaffForm" class="ext-form">
          <label class="ext-field">Họ tên *<input name="hoTen" required placeholder="Nguyễn Văn A" /></label>
          <label class="ext-field">Tên đăng nhập *<input name="tenDangNhap" required placeholder="nv_banhang1" /></label>
          <label class="ext-field">Mật khẩu *<input name="matKhau" type="password" required minlength="6" placeholder="Tối thiểu 6 ký tự" /></label>
          <label class="ext-field">Vai trò
            <select name="vaiTro">
              <option value="nhan_vien_ban_hang">Nhân viên bán hàng</option>
              <option value="nhan_vien_kho">Nhân viên kho</option>
              <option value="admin">Quản trị viên (Admin)</option>
            </select>
          </label>
          <label class="ext-field">Chức vụ<input name="chucVu" placeholder="NV Bán hàng / Thủ kho" /></label>
          <label class="ext-field">Số điện thoại<input name="soDienThoai" /></label>
          <label class="ext-field">Email<input name="email" type="email" /></label>
          <button class="ext-btn" type="submit">➕ Tạo tài khoản</button>
        </form>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Danh sách nhân viên nội bộ (${staff.length})</h3></div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Tài khoản</th><th>Họ tên / Chức vụ</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${staff.map((s) => `
                <tr>
                  <td><strong>${esc(s.TenDangNhap)}</strong></td>
                  <td>${esc(s.HoTen)}<div style="font-size:11px;color:#78716c">${esc(s.ChucVu || '')}</div></td>
                  <td>${esc(s.SoDienThoai || '—')}<div style="font-size:11px;color:#78716c">${esc(s.Email || '')}</div></td>
                  <td><span class="ext-badge blue">${esc(String(s.VaiTro).toUpperCase())}</span></td>
                  <td><span class="ext-badge ${Number(s.TrangThai ?? 1) ? 'green' : 'red'}">${Number(s.TrangThai ?? 1) ? 'Hoạt động' : 'Đã khóa'}</span></td>
                  <td style="display:flex;gap:5px;">
                    <button class="ext-btn secondary sm" data-pwd-staff="${esc(s.MaTK)}">Đổi MK</button>
                    <button class="ext-btn ${Number(s.TrangThai ?? 1) ? 'danger' : 'ok'} sm" data-lock-staff="${esc(s.MaTK)}" data-next="${Number(s.TrangThai ?? 1) ? 0 : 1}">
                      ${Number(s.TrangThai ?? 1) ? 'Khóa TK' : 'Mở khóa'}
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Ma trận phân quyền theo vai trò (Bảng 2.2)</h3></div>
        ${renderRoleBox('NHAN_VIEN_BAN_HANG', 'Nhân viên bán hàng')}
        ${renderRoleBox('NHAN_VIEN_KHO', 'Nhân viên kho')}
      </div>`;

    pane.querySelector('#extStaffForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await extFetch('/admin/staff', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
        notify(res.message);
        renderStaffTab();
      } catch (err) { notify(err.message, true); }
    };

    pane.querySelectorAll('[data-lock-staff]').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await extFetch(`/admin/staff/${encodeURIComponent(b.dataset.lockStaff)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ trangThai: Number(b.dataset.next) })
          });
          notify(res.message);
          renderStaffTab();
        } catch (err) { notify(err.message, true); }
      };
    });

    pane.querySelectorAll('[data-pwd-staff]').forEach((b) => {
      b.onclick = async () => {
        const matKhauMoi = prompt('Nhập mật khẩu mới (tối thiểu 6 ký tự):');
        if (!matKhauMoi) return;
        try {
          const res = await extFetch(`/admin/staff/${encodeURIComponent(b.dataset.pwdStaff)}/password`, {
            method: 'PATCH',
            body: JSON.stringify({ matKhauMoi })
          });
          notify(res.message);
        } catch (err) { notify(err.message, true); }
      };
    });

    pane.querySelectorAll('[data-save-perm]').forEach((b) => {
      b.onclick = async () => {
        const roleKey = b.dataset.savePerm;
        const box = pane.querySelector(`[data-perm-box="${roleKey}"]`);
        const permissions = Array.from(box.querySelectorAll('input:checked')).map((i) => i.value);
        try {
          const res = await extFetch('/admin/permissions', {
            method: 'PUT',
            body: JSON.stringify({ vaiTro: roleKey, permissions })
          });
          notify(res.message);
        } catch (err) { notify(err.message, true); }
      };
    });
  }

  // ==================== TAB BAO CAO DOANH THU (F16, UC18) ====================
  async function renderReportsTab(fromVal, toVal) {
    const pane = document.getElementById('pane-reports');
    const today = new Date().toISOString().slice(0, 10);
    const from = fromVal || (today.slice(0, 8) + '01');
    const to = toVal || today;
    const rep = await extFetch(`/admin/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

    pane.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Lọc khoảng thời gian thống kê (UC18)</h3></div>
        <form id="extRepFilter" class="ext-form">
          <label class="ext-field">Từ ngày<input name="from" type="date" value="${esc(rep.from)}" required /></label>
          <label class="ext-field">Đến ngày<input name="to" type="date" value="${esc(rep.to)}" required /></label>
          <button class="ext-btn" type="submit">📊 Xem báo cáo</button>
        </form>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Doanh thu thực (Hóa đơn − Hoàn)</div><div class="kpi-value accent">${fmtVnd(rep.doanhThuThucHoaDon)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng hóa đơn hoàn thành (${rep.soHoaDon})</div><div class="kpi-value">${fmtVnd(rep.tongHoaDon)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tiền hoàn đổi trả (${rep.soPhieuHoan})</div><div class="kpi-value" style="color:#dc2626">−${fmtVnd(rep.tongTienHoan)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Đơn hoàn thành trong kỳ (${rep.soDonHoanThanh})</div><div class="kpi-value">${fmtVnd(rep.tongDonHoanThanh)}</div></div>
      </div>

      <div class="ext-grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Top sản phẩm bán chạy trong kỳ</h3></div>
          <div class="table-scroll">
            <table>
              <thead><tr><th>Mã SP</th><th>Tên sản phẩm</th><th>SL bán</th><th>Doanh số</th></tr></thead>
              <tbody>
                ${rep.topProducts.length ? rep.topProducts.map((p) => `
                  <tr><td>${esc(p.MaSP)}</td><td>${esc(p.TenSP)}</td><td><strong>${p.TongBan}</strong></td><td>${fmtVnd(p.DoanhSo)}</td></tr>
                `).join('') : '<tr><td colspan="4" style="text-align:center;color:#78716c;">Không có dữ liệu trong khoảng thời gian này</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Cảnh báo tồn kho thấp (≤ 5)</h3></div>
          <div class="table-scroll">
            <table>
              <thead><tr><th>Sản phẩm</th><th>Màu / Size</th><th>Tồn còn</th></tr></thead>
              <tbody>
                ${rep.lowStock.length ? rep.lowStock.map((x) => `
                  <tr class="ext-low-row"><td>${esc(x.TenSP)}</td><td>${esc(x.MauSac)} / ${esc(x.KichThuoc)}</td><td><strong style="color:#b91c1c">${x.SoLuongTon}</strong></td></tr>
                `).join('') : '<tr><td colspan="3" style="text-align:center;color:#15803d;">Tất cả biến thể đều đủ tồn kho</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;

    pane.querySelector('#extRepFilter').onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      renderReportsTab(fd.get('from'), fd.get('to'));
    };
  }

  initRBAC();
})();