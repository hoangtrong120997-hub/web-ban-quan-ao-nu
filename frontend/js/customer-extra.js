(function () {
  if (window.__n2sCustomerExtraLoaded) return;
  window.__n2sCustomerExtraLoaded = true;

  const API = window.location.origin + '/api';
  const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  const fmtVnd = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const fmtDt = (d) => (d ? new Date(d).toLocaleString('vi-VN') : '—');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  const SHIP_LABELS = {
    CHO_LAY_HANG: ['Chờ lấy hàng', 'amber'],
    DANG_GIAO: ['Đang giao hàng', 'blue'],
    DA_GIAO: ['Đã giao thành công', 'green'],
    GIAO_THAT_BAI: ['Giao thất bại', 'red'],
    HOAN_VE: ['Đang hoàn về shop', 'red']
  };

  const PAY_LABELS = {
    CHO_THANH_TOAN: ['Chờ thanh toán', 'amber'],
    DA_THANH_TOAN: ['Đã thanh toán', 'green'],
    THAT_BAI: ['Thất bại', 'red'],
    DA_HOAN_TIEN: ['Đã hoàn tiền', 'red']
  };

  const ORD_STEPS = [
    { key: 'ChoXacNhan', label: 'Chờ xác nhận' },
    { key: 'DaXacNhan', label: 'Đã xác nhận' },
    { key: 'DangGiao', label: 'Đang giao' },
    { key: 'HoanThanh', label: 'Hoàn thành' }
  ];

  // Tim JWT cua khach hang trong localStorage/sessionStorage (bo qua token admin)
  function getCustomerToken() {
    const preferred = ['n2s_customer_token', 'n2s_user_token', 'n2s_token', 'customer_token', 'user_token', 'token'];
    for (const k of preferred) {
      const v = localStorage.getItem(k);
      if (v && JWT_RE.test(v.trim())) return v.trim();
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || /admin/i.test(k)) continue;
      const v = localStorage.getItem(k) || '';
      if (JWT_RE.test(v.trim())) return v.trim();
      if (v.startsWith('{')) {
        try {
          const obj = JSON.parse(v);
          if (obj && typeof obj.token === 'string' && JWT_RE.test(obj.token)) return obj.token;
        } catch {}
      }
    }
    const ss = sessionStorage.getItem('n2s_cust_extra_tok');
    return ss && JWT_RE.test(ss) ? ss : null;
  }

  // CSS dong bo phong cach GIANG’S CLOSET
  const style = document.createElement('style');
  style.id = 'n2s-cust-extra-style';
  style.textContent = `
    .n2s-cex-wrap { max-width: 1120px; margin: 28px auto 48px; padding: 0 18px; font-family: 'Be Vietnam Pro', sans-serif; color: #1c1917; }
    .n2s-cex-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 20px; margin-bottom: 24px; }
    .n2s-cex-card { background: #fff; border: 1px solid #e7e2da; border-radius: 12px; padding: 22px; box-shadow: 0 4px 18px rgba(28,25,23,0.04); margin-bottom: 20px; }
    .n2s-cex-title { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: 700; margin: 0 0 6px; color: #1c1917; }
    .n2s-cex-sub { font-size: 13px; color: #78716c; margin: 0 0 16px; }
    .n2s-cex-form { display: grid; gap: 12px; }
    .n2s-cex-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
    .n2s-cex-field { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; font-weight: 500; color: #44403c; }
    .n2s-cex-field input { padding: 10px 12px; border: 1px solid #d6d3d1; border-radius: 8px; font-size: 13.5px; font-family: inherit; outline: none; background: #fafaf9; }
    .n2s-cex-field input:focus { border-color: #1c1917; background: #fff; }
    .n2s-cex-btn { padding: 10px 18px; border: none; border-radius: 8px; background: #1c1917; color: #fff; font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background .18s; }
    .n2s-cex-btn:hover { background: #44403c; }
    .n2s-cex-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .n2s-cex-msg { font-size: 13px; padding: 9px 12px; border-radius: 8px; display: none; }
    .n2s-cex-msg.ok { display: block; background: #dcfce7; color: #166534; }
    .n2s-cex-msg.err { display: block; background: #fee2e2; color: #991b1b; }

    .n2s-track-box { margin-top: 12px; padding: 14px 16px; border: 1px solid #e7e2da; border-radius: 10px; background: #faf8f5; font-size: 13px; color: #1c1917; text-align: left; }
    .n2s-track-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding-bottom: 10px; border-bottom: 1px dashed #d6d3d1; margin-bottom: 12px; }
    .n2s-track-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px 0 14px; }
    .n2s-step { text-align: center; padding: 7px 4px; border-radius: 8px; font-size: 11.5px; font-weight: 600; background: #edeae4; color: #78716c; }
    .n2s-step.done { background: #1c1917; color: #fff; }
    .n2s-step.cancel { grid-column: 1 / -1; background: #fee2e2; color: #991b1b; }
    .n2s-track-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    .n2s-track-sub { background: #fff; border: 1px solid #ece7df; border-radius: 8px; padding: 10px 12px; }
    .n2s-track-sub h4 { margin: 0 0 6px; font-size: 12.5px; text-transform: uppercase; letter-spacing: 0.4px; color: #78716c; }
    .n2s-track-line { margin: 4px 0; font-size: 12.8px; line-height: 1.45; }
    .n2s-pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
    .n2s-pill.green { background: #dcfce7; color: #166534; }
    .n2s-pill.blue { background: #dbeafe; color: #1e40af; }
    .n2s-pill.amber { background: #fef3c7; color: #92400e; }
    .n2s-pill.red { background: #fee2e2; color: #991b1b; }
    .n2s-pill.gray { background: #f3f4f6; color: #374151; }
    .n2s-ord-items { margin-top: 10px; border-top: 1px solid #ece7df; padding-top: 8px; font-size: 12.5px; }
    .n2s-ord-items div { display: flex; justify-content: space-between; gap: 10px; padding: 3px 0; }
  `;
  document.head.appendChild(style);

  // Render khoi Van don + Thanh toan + Hoa don cho 1 don hang
  function renderTrackingCard({ order, items = [], shipping = null, payments = [], invoice = null }, showHeader = true) {
    const st = order.TrangThaiDH || 'ChoXacNhan';
    const isCancel = st === 'DaHuy';
    const stepIdx = ORD_STEPS.findIndex((x) => x.key === st);

    const shipMeta = shipping ? (SHIP_LABELS[shipping.TrangThai] || [shipping.TrangThai, 'gray']) : null;
    const shipHtml = shipping
      ? `
        <div class="n2s-track-line">Đơn vị VC: <strong>${esc(shipping.DonViVanChuyen)}</strong></div>
        <div class="n2s-track-line">Mã vận đơn: <strong style="color:#9f1239;letter-spacing:0.3px;">${esc(shipping.MaVanDon)}</strong></div>
        <div class="n2s-track-line">Trạng thái: <span class="n2s-pill ${shipMeta[1]}">${esc(shipMeta[0])}</span></div>
        <div class="n2s-track-line">Phí ship: ${fmtVnd(shipping.PhiVanChuyen)}</div>
        <div class="n2s-track-line">Ngày gửi: ${fmtDt(shipping.NgayGuiHang)}</div>
        ${shipping.NgayGiaoDuKien ? `<div class="n2s-track-line">Dự kiến giao: ${fmtDt(shipping.NgayGiaoDuKien)}</div>` : ''}
        ${shipping.NgayGiaoThucTe ? `<div class="n2s-track-line">Đã giao lúc: <strong>${fmtDt(shipping.NgayGiaoThucTe)}</strong></div>` : ''}
      `
      : `<div class="n2s-track-line" style="color:#78716c;">Cửa hàng đang chuẩn bị hàng — mã vận đơn sẽ tự động hiển thị ngay khi bàn giao cho đơn vị vận chuyển.</div>`;

    const payHtml = payments && payments.length
      ? payments.map((p) => {
          const pm = PAY_LABELS[p.TrangThai] || [p.TrangThai, 'gray'];
          return `<div class="n2s-track-line">• <strong>${fmtVnd(p.SoTien)}</strong> (${esc(p.PhuongThuc)}) <span class="n2s-pill ${pm[1]}">${esc(pm[0])}</span>${p.MaGiaoDich ? ` <span style="color:#78716c">[${esc(p.MaGiaoDich)}]</span>` : ''}</div>`;
        }).join('')
      : `<div class="n2s-track-line">Hình thức: <strong>${esc(order.PhuongThucTT || 'COD')}</strong> — <span class="n2s-pill ${order.TrangThaiTT === 'DaThanhToan' ? 'green' : 'amber'}">${order.TrangThaiTT === 'DaThanhToan' ? 'Đã thanh toán' : 'Chưa thanh toán'}</span></div>`;

    const invHtml = invoice
      ? `<div class="n2s-track-line" style="margin-top:6px;padding-top:6px;border-top:1px dashed #e7e2da;">Hóa đơn: <strong>${esc(invoice.MaHD)}</strong> <span class="n2s-pill ${invoice.TrangThai === 'HOAN_THANH' ? 'green' : 'red'}">${invoice.TrangThai === 'HOAN_THANH' ? 'Đã xuất' : 'Đã hủy'}</span></div>`
      : '';

    const itemsHtml = items && items.length
      ? `<div class="n2s-ord-items">${items.map((it) => `<div><span>• ${esc(it.TenSP)} (${esc(it.MauSac || '-')} / ${esc(it.KichThuoc || '-')}) × ${it.SoLuong}</span><strong>${fmtVnd(Number(it.DonGia || 0) * Number(it.SoLuong || 1))}</strong></div>`).join('')}</div>`
      : '';

    return `
      <div class="n2s-track-box" data-n2s-track="${esc(order.MaDH)}">
        ${showHeader ? `
          <div class="n2s-track-head">
            <div><strong>Đơn hàng ${esc(order.MaDH)}</strong> <span style="color:#78716c;font-size:12px;">• ${fmtDt(order.NgayDat)}</span></div>
            <strong style="color:#9f1239;font-size:14.5px;">${fmtVnd(order.TongTien)}</strong>
          </div>` : ''}
        <div class="n2s-track-steps">
          ${isCancel
            ? '<div class="n2s-step cancel">✖ Đơn hàng đã bị hủy</div>'
            : ORD_STEPS.map((s, i) => `<div class="n2s-step ${i <= stepIdx ? 'done' : ''}">${i + 1}. ${s.label}</div>`).join('')}
        </div>
        <div class="n2s-track-cols">
          <div class="n2s-track-sub">
            <h4>🚚 Thông tin vận chuyển</h4>
            ${shipHtml}
          </div>
          <div class="n2s-track-sub">
            <h4>💳 Thanh toán &amp; Hóa đơn</h4>
            ${payHtml}
            ${invHtml}
          </div>
        </div>
        ${showHeader ? itemsHtml : ''}
      </div>`;
  }

  // ============================================================
  // A. NANG CAP KHUNG TRA CUU DON HANG TREN TOAN BO TRANG KHACH
  // ============================================================
  const prevFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const method = (init && init.method ? init.method : 'GET').toUpperCase();
    const promise = prevFetch(input, init);

    // Ghi nhan token khi khach hang dang nhap tren tai-khoan.html
    if (method === 'POST' && /\/api\/auth\/login(\?|$)/.test(urlStr)) {
      promise.then(async (res) => {
        if (!res.ok) return;
        const data = await res.clone().json().catch(() => null);
        const tok = data && data.token;
        const role = String(data && data.user && (data.user.vaiTro || data.user.VaiTro) || '').toLowerCase();
        if (tok && !['admin', 'nhan_vien_ban_hang', 'nhan_vien_kho'].includes(role)) {
          try { sessionStorage.setItem('n2s_cust_extra_tok', tok); } catch {}
          if (location.pathname.includes('tai-khoan')) setTimeout(mountAccountCenter, 300);
        }
      }).catch(() => {});
    }

    // Tu dong bo sung Van don + Thanh toan khi khach tra cuu don qua /api/orders/lookup
    if (method === 'GET' && /\/api\/orders\/lookup(\?|$)/.test(urlStr)) {
      promise.then(async (res) => {
        if (!res.ok) return;
        const data = await res.clone().json().catch(() => null);
        const list = [];
        if (Array.isArray(data)) list.push(...data);
        else if (data && Array.isArray(data.orders)) list.push(...data.orders);
        else if (data && data.order) list.push(data.order);
        else if (data && data.MaDH) list.push(data);
        if (!list.length) return;

        setTimeout(() => enrichLookupDom(list), 220);
      }).catch(() => {});
    }

    return promise;
  };

  async function enrichLookupDom(orderList) {
    for (const ord of orderList) {
      if (!ord || !ord.MaDH || !ord.SoDienThoai) continue;
      try {
        const res = await prevFetch(`${API}/orders/lookup-extra?maDH=${encodeURIComponent(ord.MaDH)}&soDienThoai=${encodeURIComponent(ord.SoDienThoai)}`);
        if (!res.ok) continue;
        const detail = await res.json();

        // Tim khung ket qua dang hien thi MaDH nay
        const candidates = document.querySelectorAll('#lookupResult, .lookup-result, #orderLookupResult, .modal, [id*="lookup"], [class*="lookup"]');
        let host = null;
        for (const el of candidates) {
          if (el.offsetParent !== null && (el.textContent || '').includes(ord.MaDH)) {
            host = el;
          }
        }
        if (!host) continue;
        const old = host.querySelector(`[data-n2s-track="${CSS.escape(ord.MaDH)}"]`);
        if (old) old.remove();

        const box = document.createElement('div');
        box.innerHTML = renderTrackingCard(detail, false);
        host.appendChild(box.firstElementChild);
      } catch {}
    }
  }

  // ============================================================
  // B. TRUNG TAM TAI KHOAN, DOI MAT KHAU & VAN DON (tai-khoan.html)
  // ============================================================
  async function mountAccountCenter() {
    if (!/tai-khoan\.html$/i.test(location.pathname)) return;

    let root = document.getElementById('n2sCustomerExtraRoot');
    if (!root) {
      root = document.createElement('section');
      root.id = 'n2sCustomerExtraRoot';
      root.className = 'n2s-cex-wrap';
      const footer = document.querySelector('footer, .site-footer');
      if (footer && footer.parentNode) footer.parentNode.insertBefore(root, footer);
      else document.body.appendChild(root);
    }

    const tok = getCustomerToken();
    let meData = null;
    if (tok) {
      try {
        const r = await prevFetch(`${API}/customer/me`, {
          headers: { Authorization: `Bearer ${tok}` }
        });
        if (r.ok) meData = await r.json();
      } catch {}
    }

    const loggedInHtml = meData ? `
      <div class="n2s-cex-grid">
        <div class="n2s-cex-card">
          <h3 class="n2s-cex-title">Thông Tin Cá Nhân</h3>
          <p class="n2s-cex-sub">Cập nhật thông tin giao hàng mặc định cho tài khoản <strong>${esc(meData.user.tenDangNhap)}</strong></p>
          <form id="n2sProfileForm" class="n2s-cex-form">
            <label class="n2s-cex-field">Họ và tên *<input name="hoTen" required value="${esc(meData.user.hoTen)}" /></label>
            <div class="n2s-cex-row">
              <label class="n2s-cex-field">Số điện thoại<input name="soDienThoai" value="${esc(meData.user.soDienThoai)}" /></label>
              <label class="n2s-cex-field">Email<input name="email" type="email" value="${esc(meData.user.email)}" /></label>
            </div>
            <label class="n2s-cex-field">Địa chỉ giao hàng<input name="diaChi" value="${esc(meData.user.diaChi)}" placeholder="Số nhà, đường, quận/huyện, tỉnh/thành" /></label>
            <div id="n2sProfileMsg" class="n2s-cex-msg"></div>
            <button class="n2s-cex-btn" type="submit">Lưu thông tin cá nhân</button>
          </form>
        </div>

        <div class="n2s-cex-card">
          <h3 class="n2s-cex-title">Đổi Mật Khẩu</h3>
          <p class="n2s-cex-sub">Bảo mật tài khoản của bạn bằng mật khẩu tối thiểu 6 ký tự</p>
          <form id="n2sPwdForm" class="n2s-cex-form">
            <label class="n2s-cex-field">Mật khẩu hiện tại *<input name="matKhauCu" type="password" required autocomplete="current-password" /></label>
            <label class="n2s-cex-field">Mật khẩu mới (≥ 6 ký tự) *<input name="matKhauMoi" type="password" required minlength="6" autocomplete="new-password" /></label>
            <label class="n2s-cex-field">Nhập lại mật khẩu mới *<input name="xacNhanMK" type="password" required minlength="6" autocomplete="new-password" /></label>
            <div id="n2sPwdMsg" class="n2s-cex-msg"></div>
            <button class="n2s-cex-btn" type="submit">Cập nhật mật khẩu</button>
          </form>
        </div>
      </div>

      <div class="n2s-cex-card">
        <h3 class="n2s-cex-title">Đơn Hàng &amp; Vận Đơn Của Tôi (${meData.orders.length})</h3>
        <p class="n2s-cex-sub">Theo dõi trực tiếp trạng thái xử lý, mã vận đơn, thanh toán và hóa đơn điện tử</p>
        ${meData.orders.length
          ? meData.orders.map((o) => renderTrackingCard({ order: o, items: o.items, shipping: o.shipping, payments: o.payments, invoice: o.invoice }, true)).join('')
          : '<p style="font-size:13.5px;color:#78716c;">Chưa có đơn hàng nào gắn với số điện thoại / email của tài khoản này.</p>'}
      </div>
    ` : '';

    const lookupCardHtml = `
      <div class="n2s-cex-card">
        <h3 class="n2s-cex-title">Tra Cứu Vận Đơn &amp; Thanh Toán</h3>
        <p class="n2s-cex-sub">Nhập mã đơn hàng và số điện thoại người nhận để xem chi tiết hành trình giao hàng (không cần đăng nhập)</p>
        <form id="n2sDirectTrackForm" class="n2s-cex-row" style="align-items:end;">
          <label class="n2s-cex-field">Mã đơn hàng *<input name="maDH" required placeholder="VD: DH2612..." /></label>
          <label class="n2s-cex-field">Số điện thoại nhận hàng *<input name="soDienThoai" required placeholder="09xxxxxxxx" /></label>
          <button class="n2s-cex-btn" type="submit">🔍 Tra cứu vận đơn</button>
        </form>
        <div id="n2sDirectTrackMsg" class="n2s-cex-msg" style="margin-top:10px;"></div>
        <div id="n2sDirectTrackResult"></div>
      </div>`;

    root.innerHTML = loggedInHtml + lookupCardHtml;

    // Xu ly cap nhat ho so
    const profForm = root.querySelector('#n2sProfileForm');
    if (profForm) {
      profForm.onsubmit = async (e) => {
        e.preventDefault();
        const msgEl = root.querySelector('#n2sProfileMsg');
        msgEl.className = 'n2s-cex-msg';
        try {
          const r = await prevFetch(`${API}/customer/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
            body: JSON.stringify(Object.fromEntries(new FormData(profForm)))
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.message || 'Cập nhật thất bại');
          msgEl.textContent = d.message;
          msgEl.className = 'n2s-cex-msg ok';
          setTimeout(mountAccountCenter, 700);
        } catch (err) {
          msgEl.textContent = err.message;
          msgEl.className = 'n2s-cex-msg err';
        }
      };
    }

    // Xu ly doi mat khau
    const pwdForm = root.querySelector('#n2sPwdForm');
    if (pwdForm) {
      pwdForm.onsubmit = async (e) => {
        e.preventDefault();
        const msgEl = root.querySelector('#n2sPwdMsg');
        msgEl.className = 'n2s-cex-msg';
        const fd = Object.fromEntries(new FormData(pwdForm));
        if (fd.matKhauMoi !== fd.xacNhanMK) {
          msgEl.textContent = 'Mật khẩu xác nhận không khớp với mật khẩu mới';
          msgEl.className = 'n2s-cex-msg err';
          return;
        }
        try {
          const r = await prevFetch(`${API}/customer/password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
            body: JSON.stringify({ matKhauCu: fd.matKhauCu, matKhauMoi: fd.matKhauMoi })
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.message || 'Đổi mật khẩu thất bại');
          msgEl.textContent = d.message;
          msgEl.className = 'n2s-cex-msg ok';
          pwdForm.reset();
        } catch (err) {
          msgEl.textContent = err.message;
          msgEl.className = 'n2s-cex-msg err';
        }
      };
    }

    // Xu ly tra cuu van don truc tiep (UC06)
    const trackForm = root.querySelector('#n2sDirectTrackForm');
    if (trackForm) {
      trackForm.onsubmit = async (e) => {
        e.preventDefault();
        const msgEl = root.querySelector('#n2sDirectTrackMsg');
        const resBox = root.querySelector('#n2sDirectTrackResult');
        msgEl.className = 'n2s-cex-msg';
        resBox.innerHTML = '';
        const fd = Object.fromEntries(new FormData(trackForm));
        try {
          const r = await prevFetch(`${API}/orders/lookup-extra?maDH=${encodeURIComponent(fd.maDH)}&soDienThoai=${encodeURIComponent(fd.soDienThoai)}`);
          const d = await r.json();
          if (!r.ok) throw new Error(d.message || 'Không tìm thấy đơn hàng');
          resBox.innerHTML = renderTrackingCard(d, true);
        } catch (err) {
          msgEl.textContent = err.message;
          msgEl.className = 'n2s-cex-msg err';
        }
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountAccountCenter);
  } else {
    mountAccountCenter();
  }
})();