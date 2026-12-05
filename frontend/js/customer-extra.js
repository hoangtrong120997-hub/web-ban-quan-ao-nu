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
  const ORD_LABELS = {
    ChoXacNhan: ['Chờ xác nhận', 'amber'],
    DaXacNhan: ['Đã xác nhận', 'blue'],
    DangGiao: ['Đang giao hàng', 'blue'],
    HoanThanh: ['Hoàn thành', 'green'],
    DaHuy: ['Đã hủy', 'red']
  };
  const ORD_STEPS = [
    { key: 'ChoXacNhan', label: 'Chờ xác nhận' },
    { key: 'DaXacNhan', label: 'Đã xác nhận' },
    { key: 'DangGiao', label: 'Đang giao' },
    { key: 'HoanThanh', label: 'Hoàn thành' }
  ];

  // ---------------- AUTH TOKEN & USER HELPERS ----------------
  function getCustomerToken() {
    const preferred = ['gc_customer_token', 'n2s_customer_token', 'n2s_user_token', 'n2s_token', 'customer_token', 'user_token', 'token'];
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

  function getCachedCustomer() {
    const keys = ['gc_customer_user', 'n2s_customer_user', 'n2s_user', 'customer_user', 'user'];
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const u = JSON.parse(raw);
        if (u && (u.hoTen || u.HoTen || u.tenDangNhap || u.TenDangNhap || u.email)) return u;
      } catch {}
    }
    return null;
  }

  function saveCustomerSession(token, userObj) {
    try {
      if (token && JWT_RE.test(token)) {
        localStorage.setItem('gc_customer_token', token);
        sessionStorage.setItem('n2s_cust_extra_tok', token);
      }
      if (userObj) {
        localStorage.setItem('gc_customer_user', JSON.stringify(userObj));
      }
    } catch {}
  }

  function logoutCustomer() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || /admin|cart|giohang/i.test(k)) continue;
        if (/token|user|cust|auth|account|taikhoan/i.test(k)) toRemove.push(k);
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem('n2s_cust_extra_tok');
    } catch {}
    window.location.href = '/';
  }
  window.gcLogoutCustomer = logoutCustomer;

  // ---------------- GLOBAL STYLES ----------------
  const style = document.createElement('style');
  style.id = 'gc-cust-extra-style';
  style.textContent = `
    /* Nut Dang nhap / Dang ky noi bat canh Gio hang */
    #gcHeaderAuth {
      display: inline-flex; align-items: center; gap: 6px;
      margin-right: 4px; flex-shrink: 0; position: relative;
      font-family: 'Be Vietnam Pro', sans-serif;
    }
    .gc-hbtn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600;
      text-decoration: none; white-space: nowrap; line-height: 1.2; cursor: pointer;
      transition: all 160ms ease; border: 1.4px solid #1c1917;
    }
    .gc-hbtn.login { background: #fff; color: #1c1917; }
    .gc-hbtn.login:hover { background: #f5f2ec; }
    .gc-hbtn.register { background: #1c1917; color: #fff; }
    .gc-hbtn.register:hover { background: #9f1239; border-color: #9f1239; }

    .gc-user-chip {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 5px 11px 5px 6px; border-radius: 999px;
      background: #faf6f0; border: 1.4px solid #d6cbb9; color: #1c1917;
      font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap;
      font-family: inherit;
    }
    .gc-user-chip:hover { border-color: #1c1917; background: #f3ece1; }
    .gc-user-dot {
      width: 22px; height: 22px; border-radius: 50%;
      background: #1c1917; color: #fef3c7; font-size: 11px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .gc-user-menu {
      position: absolute; top: calc(100% + 8px); right: 0; min-width: 215px;
      background: #fff; border: 1px solid #e7e2da; border-radius: 12px;
      box-shadow: 0 12px 32px rgba(28,25,23,0.14); padding: 6px; z-index: 9998;
      display: none; flex-direction: column; gap: 2px;
    }
    .gc-user-menu.open { display: flex; }
    .gc-user-menu a, .gc-user-menu button {
      display: flex; align-items: center; gap: 8px; width: 100%;
      padding: 9px 11px; border: none; border-radius: 8px; background: transparent;
      color: #292524; text-decoration: none; font-size: 13px; font-weight: 500;
      text-align: left; cursor: pointer; font-family: inherit;
    }
    .gc-user-menu a:hover, .gc-user-menu button:hover { background: #f5f2ec; color: #1c1917; }
    .gc-user-menu button.out { color: #b91c1c; border-top: 1px solid #f0ebe3; margin-top: 4px; padding-top: 10px; }
    .gc-user-menu button.out:hover { background: #fee2e2; }

    /* Giu header 1 hang gon dep khi co them nut Dang nhap / Dang ky */
    @media (min-width: 1025px) and (max-width: 1480px) {
      header nav, .main-nav, .nav-links { gap: 11px !important; }
      header nav a, .main-nav a, .nav-links a { font-size: 12px !important; }
    }
    @media (max-width: 640px) {
      .gc-hbtn { padding: 5px 9px; font-size: 11px; }
      .gc-user-name-txt { max-width: 72px; overflow: hidden; text-overflow: ellipsis; }
    }

    /* Modal yeu cau dang nhap truoc khi mua hang */
    #gcLoginReqOverlay {
      position: fixed; inset: 0; background: rgba(17, 15, 13, 0.56);
      display: flex; align-items: center; justify-content: center;
      z-index: 99999; padding: 16px; backdrop-filter: blur(2px);
    }
    .gc-lreq-box {
      background: #fff; border-radius: 16px; max-width: 430px; width: 100%;
      padding: 28px 24px 24px; text-align: center; position: relative;
      box-shadow: 0 20px 50px rgba(0,0,0,0.25); font-family: 'Be Vietnam Pro', sans-serif;
    }
    .gc-lreq-close {
      position: absolute; top: 12px; right: 14px; border: none; background: transparent;
      font-size: 22px; color: #78716c; cursor: pointer; line-height: 1;
    }
    .gc-lreq-ico {
      width: 56px; height: 56px; border-radius: 50%; margin: 0 auto 12px;
      background: #fef2f2; color: #9f1239; font-size: 26px;
      display: flex; align-items: center; justify-content: center;
    }
    .gc-lreq-box h3 { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 26px; margin: 0 0 8px; color: #1c1917; }
    .gc-lreq-box p { font-size: 13.5px; color: #57534e; line-height: 1.55; margin: 0 0 20px; }
    .gc-lreq-acts { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
    .gc-lreq-acts a {
      flex: 1; min-width: 150px; padding: 11px 16px; border-radius: 9px;
      font-size: 13.5px; font-weight: 600; text-decoration: none; text-align: center;
    }
    .gc-lreq-acts a.primary { background: #1c1917; color: #fff; }
    .gc-lreq-acts a.primary:hover { background: #9f1239; }
    .gc-lreq-acts a.secondary { background: #fff; color: #1c1917; border: 1.5px solid #1c1917; }
    .gc-lreq-acts a.secondary:hover { background: #f5f2ec; }

    /* Shared Forms & Tracking Cards */
    .n2s-cex-form { display: grid; gap: 13px; }
    .n2s-cex-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
    .n2s-cex-field { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; font-weight: 500; color: #44403c; }
    .n2s-cex-field input { padding: 10px 12px; border: 1px solid #d6d3d1; border-radius: 8px; font-size: 13.5px; font-family: inherit; outline: none; background: #fafaf9; }
    .n2s-cex-field input:focus { border-color: #1c1917; background: #fff; }
    .n2s-cex-btn { padding: 10px 18px; border: none; border-radius: 8px; background: #1c1917; color: #fff; font-size: 13.5px; font-weight: 600; cursor: pointer; font-family: inherit; }
    .n2s-cex-btn:hover { background: #44403c; }
    .n2s-cex-msg { font-size: 13px; padding: 9px 12px; border-radius: 8px; display: none; }
    .n2s-cex-msg.ok { display: block; background: #dcfce7; color: #166534; }
    .n2s-cex-msg.err { display: block; background: #fee2e2; color: #991b1b; }

    .n2s-track-box { margin-top: 12px; padding: 16px 18px; border: 1px solid #e7e2da; border-radius: 12px; background: #faf8f5; font-size: 13px; color: #1c1917; text-align: left; }
    .n2s-track-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding-bottom: 10px; border-bottom: 1px dashed #d6d3d1; margin-bottom: 12px; }
    .n2s-track-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px 0 14px; }
    @media (max-width: 600px) { .n2s-track-steps { grid-template-columns: repeat(2, 1fr); } }
    .n2s-step { text-align: center; padding: 7px 4px; border-radius: 8px; font-size: 11.5px; font-weight: 600; background: #edeae4; color: #78716c; }
    .n2s-step.done { background: #1c1917; color: #fff; }
    .n2s-step.cancel { grid-column: 1 / -1; background: #fee2e2; color: #991b1b; }
    .n2s-track-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    .n2s-track-sub { background: #fff; border: 1px solid #ece7df; border-radius: 9px; padding: 11px 13px; }
    .n2s-track-sub h4 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.4px; color: #78716c; }
    .n2s-track-line { margin: 4px 0; font-size: 12.8px; line-height: 1.45; }
    .n2s-pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
    .n2s-pill.green { background: #dcfce7; color: #166534; }
    .n2s-pill.blue { background: #dbeafe; color: #1e40af; }
    .n2s-pill.amber { background: #fef3c7; color: #92400e; }
    .n2s-pill.red { background: #fee2e2; color: #991b1b; }
    .n2s-pill.gray { background: #f3f4f6; color: #374151; }
    .n2s-ord-items { margin-top: 10px; border-top: 1px solid #ece7df; padding-top: 8px; font-size: 12.8px; }
    .n2s-ord-items div { display: flex; justify-content: space-between; gap: 10px; padding: 4px 0; }
    .n2s-ord-foot { margin-top: 12px; padding-top: 10px; border-top: 1px solid #ece7df; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

    .gc-cart-auth-banner {
      background: #fffbeb; border: 1px solid #fde68a; color: #92400e;
      padding: 9px 12px; border-radius: 8px; font-size: 12.5px; margin: 8px 0;
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .gc-cart-auth-banner a { color: #9f1239; font-weight: 700; text-decoration: underline; white-space: nowrap; }
  `;
  document.head.appendChild(style);

  // ---------------- TRACKING CARD RENDERER ----------------
  function renderTrackingCard({ order, items = [], shipping = null, payments = [], invoice = null }, opts = {}) {
    const { showHeader = true, allowActions = false } = opts;
    const st = order.TrangThaiDH || 'ChoXacNhan';
    const isCancel = st === 'DaHuy';
    const stepIdx = ORD_STEPS.findIndex((x) => x.key === st);
    const ordMeta = ORD_LABELS[st] || [st, 'gray'];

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
      : `<div class="n2s-track-line" style="color:#78716c;">Cửa hàng đang chuẩn bị hàng — mã vận đơn sẽ tự động đồng bộ ngay khi Admin bàn giao cho đơn vị vận chuyển.</div>`;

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

    const footHtml = allowActions
      ? `<div class="n2s-ord-foot">
           <span style="font-size:12px;color:#78716c;">Người nhận: <strong>${esc(order.HoTenNguoiNhan)}</strong> (${esc(order.SoDienThoai)}) • ${esc(order.DiaChiGiaoHang)}</span>
           <div style="display:flex;gap:8px;flex-wrap:wrap;">
             ${st === 'ChoXacNhan' ? `<button class="gc-btn danger sm" data-cancel-ord="${esc(order.MaDH)}">Hủy đơn hàng</button>` : ''}
             ${st === 'HoanThanh' ? `<a class="gc-btn outline sm" href="/hoan-hang.html">Yêu cầu đổi / trả</a>` : ''}
           </div>
         </div>`
      : '';

    return `
      <div class="n2s-track-box" data-n2s-track="${esc(order.MaDH)}">
        ${showHeader ? `
          <div class="n2s-track-head">
            <div>
              <strong>Đơn hàng ${esc(order.MaDH)}</strong>
              <span class="n2s-pill ${ordMeta[1]}" style="margin-left:6px;">${esc(ordMeta[0])}</span>
              <span style="color:#78716c;font-size:12px;margin-left:6px;">• ${fmtDt(order.NgayDat)}</span>
            </div>
            <strong style="color:#9f1239;font-size:15px;">${fmtVnd(order.TongTien)}</strong>
          </div>` : ''}
        <div class="n2s-track-steps">
          ${isCancel
            ? '<div class="n2s-step cancel">✖ Đơn hàng đã bị hủy</div>'
            : ORD_STEPS.map((s, i) => `<div class="n2s-step ${i <= stepIdx ? 'done' : ''}">${i + 1}. ${s.label}</div>`).join('')}
        </div>
        <div class="n2s-track-cols">
          <div class="n2s-track-sub">
            <h4>🚚 Vận chuyển (đồng bộ Admin)</h4>
            ${shipHtml}
          </div>
          <div class="n2s-track-sub">
            <h4>💳 Thanh toán &amp; Hóa đơn</h4>
            ${payHtml}
            ${invHtml}
          </div>
        </div>
        ${showHeader ? itemsHtml : ''}
        ${footHtml}
      </div>`;
  }

  // ---------------- MODAL BAT BUOC DANG NHAP MUA HANG ----------------
  function showLoginRequiredModal(reasonText) {
    if (document.getElementById('gcLoginReqOverlay')) return;
    const redir = encodeURIComponent(location.pathname + location.search);
    const ov = document.createElement('div');
    ov.id = 'gcLoginReqOverlay';
    ov.innerHTML = `
      <div class="gc-lreq-box" role="dialog" aria-modal="true">
        <button class="gc-lreq-close" type="button" aria-label="Đóng">&times;</button>
        <div class="gc-lreq-ico">🔒</div>
        <h3>Yêu Cầu Đăng Nhập</h3>
        <p>${esc(reasonText || 'Vui lòng đăng nhập tài khoản GIANG’S CLOSET trước khi mua hàng để dễ dàng theo dõi đơn hàng, vận đơn và tích lũy lịch sử mua sắm.')}</p>
        <div class="gc-lreq-acts">
          <a class="primary" href="/tai-khoan.html?mode=login&redirect=${redir}">Đăng nhập ngay</a>
          <a class="secondary" href="/tai-khoan.html?mode=register&redirect=${redir}">Đăng ký tài khoản</a>
        </div>
      </div>`;
    ov.querySelector('.gc-lreq-close').onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);
  }
  window.gcRequireCustomerLogin = showLoginRequiredModal;

  // ---------------- 1. NUT DANG NHAP / DANG KY CANH GIO HANG ----------------
  function mountHeaderAuth(userObj) {
    const tok = getCustomerToken();
    const u = userObj || getCachedCustomer();
    const redir = encodeURIComponent(location.pathname + location.search);

    let box = document.getElementById('gcHeaderAuth');
    if (!box) {
      box = document.createElement('div');
      box.id = 'gcHeaderAuth';

      // Tim nut Gio hang hoac link tai-khoan.html trong thanh header
      const header = document.querySelector('header, .site-header, .header');
      if (!header) return;

      const accLink = header.querySelector('a[href*="tai-khoan"]');
      const cartBtn = header.querySelector(
        '#cartBtn, #openCartBtn, .cart-btn, .header-cart, [onclick*="Cart"], [onclick*="cart"], [aria-label*="Giỏ"], [title*="Giỏ"]'
      );

      if (accLink) {
        accLink.style.display = 'none';
        accLink.parentNode.insertBefore(box, accLink);
      } else if (cartBtn && cartBtn.parentNode) {
        cartBtn.parentNode.insertBefore(box, cartBtn);
      } else {
        const host = header.querySelector('.header-actions, .hdr-actions, .nav-actions, .gc-hdr-in > div:last-child');
        if (host) host.prepend(box);
        else return;
      }
    }

    if (tok) {
      const displayName = (u && (u.hoTen || u.HoTen || u.tenDangNhap || u.TenDangNhap)) || 'Tài khoản';
      const shortName = String(displayName).trim().split(/\s+/).slice(-2).join(' ');
      const initial = String(displayName).trim().charAt(0).toUpperCase() || 'K';

      box.innerHTML = `
        <button type="button" class="gc-user-chip" id="gcUserChipBtn" title="Thông tin cá nhân & Đơn hàng">
          <span class="gc-user-dot">${esc(initial)}</span>
          <span class="gc-user-name-txt">${esc(shortName)}</span>
          <span style="font-size:10px;opacity:0.7;">▾</span>
        </button>
        <div class="gc-user-menu" id="gcUserMenuDrop">
          <a href="/thong-tin-ca-nhan.html">👤 Thông tin cá nhân</a>
          <a href="/thong-tin-ca-nhan.html#don-hang">📦 Lịch sử đơn hàng</a>
          <a href="/thong-tin-ca-nhan.html#tra-cuu">🔍 Tra cứu vận đơn</a>
          <a href="/thong-tin-ca-nhan.html#bao-mat">🔒 Đổi mật khẩu</a>
          <button type="button" class="out" id="gcDropLogoutBtn">🚪 Đăng xuất</button>
        </div>`;

      const chip = box.querySelector('#gcUserChipBtn');
      const menu = box.querySelector('#gcUserMenuDrop');
      chip.onclick = (e) => {
        e.stopPropagation();
        menu.classList.toggle('open');
      };
      box.querySelector('#gcDropLogoutBtn').onclick = logoutCustomer;
      if (!window.__gcDocDropBound) {
        window.__gcDocDropBound = true;
        document.addEventListener('click', () => {
          const m = document.getElementById('gcUserMenuDrop');
          if (m) m.classList.remove('open');
        });
      }
    } else {
      box.innerHTML = `
        <a class="gc-hbtn login" href="/tai-khoan.html?mode=login&redirect=${redir}">Đăng nhập</a>
        <a class="gc-hbtn register" href="/tai-khoan.html?mode=register&redirect=${redir}">Đăng ký</a>`;
    }
  }

  // ---------------- 2. FETCH INTERCEPTOR (LUU TOKEN + CHAN POST /api/orders) ----------------
  const prevFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const method = (init && init.method ? init.method : 'GET').toUpperCase();

    // Chan dat hang neu chua dang nhap + tu dong dinh kem Bearer token khi da dang nhap
    if (method === 'POST' && /\/api\/orders(\?|$)/.test(urlStr)) {
      const tok = getCustomerToken();
      if (!tok) {
        showLoginRequiredModal('Bạn cần đăng nhập tài khoản trước khi xác nhận đặt mua hàng.');
        return Promise.resolve(
          new Response(JSON.stringify({ message: 'Vui lòng đăng nhập tài khoản trước khi đặt hàng!', requireLogin: true }), {
            status: 401,
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
          })
        );
      }
      const nextInit = { ...(init || {}) };
      const hdrs = new Headers(nextInit.headers || {});
      if (!hdrs.has('Authorization')) hdrs.set('Authorization', `Bearer ${tok}`);
      nextInit.headers = hdrs;
      return prevFetch(input, nextInit);
    }

    const promise = prevFetch(input, init);

    // Tu dong luu session khi khach dang nhap / dang ky thanh cong
    if (method === 'POST' && /\/api\/auth\/(login|register)(\?|$)/.test(urlStr)) {
      promise.then(async (res) => {
        if (!res.ok) return;
        const data = await res.clone().json().catch(() => null);
        const tok = data && data.token;
        const usr = data && (data.user || data.account);
        const role = String(usr && (usr.vaiTro || usr.VaiTro) || '').toLowerCase();
        if (tok && !['admin', 'nhan_vien_ban_hang', 'nhan_vien_kho'].includes(role)) {
          saveCustomerSession(tok, usr);
          mountHeaderAuth(usr);
          const redir = new URLSearchParams(location.search).get('redirect');
          if (redir && redir.startsWith('/') && !redir.startsWith('/tai-khoan')) {
            setTimeout(() => { window.location.href = redir; }, 450);
          } else if (/tai-khoan\.html$/i.test(location.pathname)) {
            setTimeout(() => { window.location.href = '/thong-tin-ca-nhan.html'; }, 550);
          }
        }
      }).catch(() => {});
    }

    // Bo sung Van don + Thanh toan khi tra cuu don hang
    if (method === 'GET' && /\/api\/orders\/lookup(\?|$)/.test(urlStr)) {
      promise.then(async (res) => {
        if (!res.ok) return;
        const data = await res.clone().json().catch(() => null);
        const list = [];
        if (Array.isArray(data)) list.push(...data);
        else if (data && Array.isArray(data.orders)) list.push(...data.orders);
        else if (data && data.order) list.push(data.order);
        else if (data && data.MaDH) list.push(data);
        if (list.length) setTimeout(() => enrichLookupDom(list), 220);
      }).catch(() => {});
    }

    return promise;
  };

  // ---------------- 3. CHAN NUT MUA HANG / THANH TOAN & TU DIEN FORM ----------------
  function isPurchaseActionEl(el) {
    if (!el || el.closest('#gcLoginReqOverlay, #gcHeaderAuth, .admin-shell')) return false;
    const btn = el.closest('button, a, input[type="submit"]');
    if (!btn) return false;
    const idCls = `${btn.id || ''} ${btn.className || ''} ${btn.getAttribute('onclick') || ''}`.toLowerCase();
    const txt = (btn.textContent || btn.value || '').trim().toLowerCase();
    if (/dang nhap|đăng nhập|dang ky|đăng ký|tra cuu|tra cứu|tim kiem|tìm kiếm/.test(txt)) return false;
    return (
      /mua ngay|tiến hành đặt|tiến hành thanh toán|thanh toán ngay|xác nhận đặt hàng|đặt hàng ngay|^đặt hàng$|^thanh toán$/i.test(txt) ||
      /checkout|placeorder|buynow|btncheckout|openCheckout/i.test(idCls)
    );
  }

  document.addEventListener('click', (e) => {
    if (getCustomerToken()) return;
    if (isPurchaseActionEl(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      showLoginRequiredModal('Vui lòng đăng nhập tài khoản trước khi đặt mua sản phẩm tại GIANG’S CLOSET.');
    }
  }, true);

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form || getCustomerToken()) return;
    const idCls = `${form.id || ''} ${form.className || ''}`.toLowerCase();
    if (/checkout|order-form|orderform/.test(idCls)) {
      e.preventDefault();
      e.stopPropagation();
      showLoginRequiredModal('Vui lòng đăng nhập tài khoản trước khi hoàn tất đặt hàng.');
    }
  }, true);

  // Tu dong dien thong tin khach vao form dat hang & hien thong bao trong gio hang
  function syncCheckoutHelper(userObj) {
    const tok = getCustomerToken();
    const u = userObj || getCachedCustomer();
    const redir = encodeURIComponent(location.pathname + location.search);

    // Chen thong bao nho trong gio hang neu chua dang nhap
    if (!tok) {
      const cartFoot = document.querySelector('.cart-footer, .drawer-footer, #cartFooter');
      if (cartFoot && !cartFoot.querySelector('.gc-cart-auth-banner')) {
        const b = document.createElement('div');
        b.className = 'gc-cart-auth-banner';
        b.innerHTML = `<span>🔒 Cần đăng nhập để đặt mua hàng</span><a href="/tai-khoan.html?mode=login&redirect=${redir}">Đăng nhập</a>`;
        cartFoot.prepend(b);
      }
      return;
    }

    if (!u) return;
    const fill = (selectors, val) => {
      if (!val) return;
      document.querySelectorAll(selectors).forEach((inp) => {
        if (inp && !inp.value && !inp.closest('#n2sDirectTrackForm, #gcLookupForm')) {
          inp.value = val;
        }
      });
    };
    fill('#coName, #orderName, input[name="hoTenNguoiNhan"], input[name="hoTen"]', u.hoTen || u.HoTen);
    fill('#coPhone, #orderPhone, input[name="soDienThoai"]', u.soDienThoai || u.SoDienThoai);
    fill('#coEmail, #orderEmail, input[name="email"]', u.email || u.Email);
    fill('#coAddress, #orderAddress, input[name="diaChiGiaoHang"], textarea[name="diaChiGiaoHang"]', u.diaChi || u.DiaChi);
  }

  async function enrichLookupDom(orderList) {
    for (const ord of orderList) {
      if (!ord || !ord.MaDH || !ord.SoDienThoai) continue;
      try {
        const res = await prevFetch(`${API}/orders/lookup-extra?maDH=${encodeURIComponent(ord.MaDH)}&soDienThoai=${encodeURIComponent(ord.SoDienThoai)}`);
        if (!res.ok) continue;
        const detail = await res.json();
        const candidates = document.querySelectorAll('#lookupResult, .lookup-result, #orderLookupResult, .modal, [id*="lookup"], [class*="lookup"]');
        let host = null;
        for (const el of candidates) {
          if (el.offsetParent !== null && (el.textContent || '').includes(ord.MaDH)) host = el;
        }
        if (!host) continue;
        const old = host.querySelector(`[data-n2s-track="${CSS.escape(ord.MaDH)}"]`);
        if (old) old.remove();
        const box = document.createElement('div');
        box.innerHTML = renderTrackingCard(detail, { showHeader: false, allowActions: false });
        host.appendChild(box.firstElementChild);
      } catch {}
    }
  }

  // ---------------- 4. TRANG THONG TIN CA NHAN (thong-tin-ca-nhan.html) ----------------
  async function mountProfilePage() {
    if (!/thong-tin-ca-nhan\.html$/i.test(location.pathname)) return;
    const app = document.getElementById('gcProfileApp');
    if (!app) return;

    const tok = getCustomerToken();
    let data = null;
    if (tok) {
      try {
        const r = await prevFetch(`${API}/customer/me`, { headers: { Authorization: `Bearer ${tok}` } });
        if (r.ok) {
          data = await r.json();
          saveCustomerSession(tok, data.user);
          mountHeaderAuth(data.user);
        }
      } catch {}
    }

    if (!data) {
      const redir = encodeURIComponent('/thong-tin-ca-nhan.html');
      app.innerHTML = `
        <div class="gc-guest-box">
          <div style="font-size:38px;margin-bottom:8px;">👤</div>
          <h1>Thông Tin Cá Nhân</h1>
          <p>Đăng nhập tài khoản <strong>GIANG’S CLOSET</strong> để xem hồ sơ cá nhân, lịch sử đơn hàng, tiến trình vận đơn đồng bộ từ cửa hàng và quản lý đổi/trả hàng.</p>
          <div class="gc-btn-row">
            <a class="gc-btn" href="/tai-khoan.html?mode=login&redirect=${redir}">Đăng nhập ngay</a>
            <a class="gc-btn outline" href="/tai-khoan.html?mode=register&redirect=${redir}">Đăng ký tài khoản mới</a>
          </div>
        </div>
        <div class="gc-card" style="max-width:760px;margin:20px auto;">
          <div class="gc-card-head"><h2>Tra Cứu Đơn Hàng Nhanh</h2></div>
          <form id="gcLookupForm" class="n2s-cex-row" style="align-items:end;">
            <label class="n2s-cex-field">Mã đơn hàng *<input name="maDH" required placeholder="VD: DH2612..." /></label>
            <label class="n2s-cex-field">Số điện thoại nhận hàng *<input name="soDienThoai" required placeholder="09xxxxxxxx" /></label>
            <button class="n2s-cex-btn" type="submit">🔍 Tra cứu đơn</button>
          </form>
          <div id="gcLookupMsg" class="n2s-cex-msg" style="margin-top:10px;"></div>
          <div id="gcLookupResult"></div>
        </div>`;
      bindLookupForm(app);
      return;
    }

    const { user, stats, orders, returns } = data;
    const initial = (user.hoTen || user.tenDangNhap || 'K').trim().charAt(0).toUpperCase();
    let orderFilter = 'ALL';

    app.innerHTML = `
      <div class="gc-shell">
        <aside class="gc-side">
          <div class="gc-avatar-box">
            <div class="gc-avatar">${esc(initial)}</div>
            <div class="gc-uname">${esc(user.hoTen || user.tenDangNhap)}</div>
            <div class="gc-uhandle">@${esc(user.tenDangNhap)}</div>
            <span class="gc-utag">Khách hàng thành viên</span>
          </div>
          <nav class="gc-tabs">
            <button class="gc-tab-btn active" data-ptab="ho-so"><span>👤 Thông tin cá nhân</span></button>
            <button class="gc-tab-btn" data-ptab="don-hang"><span>📦 Lịch sử đơn hàng</span><span class="gc-cnt">${orders.length}</span></button>
            <button class="gc-tab-btn" data-ptab="tra-cuu"><span>🔍 Tra cứu đơn hàng</span></button>
            <button class="gc-tab-btn" data-ptab="doi-tra"><span>↩ Yêu cầu đổi / trả</span><span class="gc-cnt">${returns.length}</span></button>
            <button class="gc-tab-btn" data-ptab="bao-mat"><span>🔒 Đổi mật khẩu</span></button>
            <button class="gc-tab-btn danger" type="button" id="gcSideLogout"><span>🚪 Đăng xuất</span></button>
          </nav>
        </aside>

        <div>
          <div class="gc-kpis">
            <div class="gc-kpi"><div class="gc-kpi-lbl">Tổng đơn hàng</div><div class="gc-kpi-val">${stats.totalOrders}</div></div>
            <div class="gc-kpi"><div class="gc-kpi-lbl">Đang xử lý / giao</div><div class="gc-kpi-val">${stats.processingOrders}</div></div>
            <div class="gc-kpi"><div class="gc-kpi-lbl">Đơn hoàn thành</div><div class="gc-kpi-val">${stats.completedOrders}</div></div>
            <div class="gc-kpi"><div class="gc-kpi-lbl">Tổng chi tiêu</div><div class="gc-kpi-val accent">${fmtVnd(stats.totalSpent)}</div></div>
          </div>

          <!-- TAB 1: HO SO -->
          <section class="gc-pane active" id="ptab-ho-so">
            <div class="gc-card">
              <div class="gc-card-head">
                <h2>Hồ Sơ Cá Nhân</h2>
                <span style="font-size:12px;color:#78716c;">Tham gia: ${fmtDt(user.ngayTao)}</span>
              </div>
              <form id="gcProfileForm" class="n2s-cex-form">
                <div class="n2s-cex-row">
                  <label class="n2s-cex-field">Tên đăng nhập<input value="${esc(user.tenDangNhap)}" disabled style="opacity:0.7;" /></label>
                  <label class="n2s-cex-field">Họ và tên *<input name="hoTen" required value="${esc(user.hoTen)}" /></label>
                </div>
                <div class="n2s-cex-row">
                  <label class="n2s-cex-field">Số điện thoại *<input name="soDienThoai" value="${esc(user.soDienThoai)}" placeholder="09xxxxxxxx" /></label>
                  <label class="n2s-cex-field">Email<input name="email" type="email" value="${esc(user.email)}" placeholder="ban@email.com" /></label>
                </div>
                <label class="n2s-cex-field">Địa chỉ giao hàng mặc định<input name="diaChi" value="${esc(user.diaChi)}" placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành" /></label>
                <div id="gcProfileMsg" class="n2s-cex-msg"></div>
                <div><button class="n2s-cex-btn" type="submit">💾 Lưu thay đổi hồ sơ</button></div>
              </form>
            </div>
          </section>

          <!-- TAB 2: LICH SU DON HANG (DONG BO ADMIN) -->
          <section class="gc-pane" id="ptab-don-hang">
            <div class="gc-card">
              <div class="gc-card-head">
                <h2>Lịch Sử Đơn Hàng</h2>
                <button class="gc-btn outline sm" type="button" id="gcReloadOrders">↻ Đồng bộ mới nhất</button>
              </div>
              <div class="gc-filter-bar" id="gcOrdFilters">
                <button class="gc-chip active" data-of="ALL">Tất cả (${orders.length})</button>
                <button class="gc-chip" data-of="ChoXacNhan">Chờ xác nhận</button>
                <button class="gc-chip" data-of="DaXacNhan">Đã xác nhận</button>
                <button class="gc-chip" data-of="DangGiao">Đang giao</button>
                <button class="gc-chip" data-of="HoanThanh">Hoàn thành</button>
                <button class="gc-chip" data-of="DaHuy">Đã hủy</button>
              </div>
              <div id="gcOrdersList"></div>
            </div>
          </section>

          <!-- TAB 3: TRA CUU DON HANG -->
          <section class="gc-pane" id="ptab-tra-cuu">
            <div class="gc-card">
              <div class="gc-card-head"><h2>Tra Cứu Đơn Hàng &amp; Vận Đơn</h2></div>
              <form id="gcLookupForm" class="n2s-cex-row" style="align-items:end;">
                <label class="n2s-cex-field">Mã đơn hàng *<input name="maDH" required placeholder="VD: DH2612..." /></label>
                <label class="n2s-cex-field">Số điện thoại nhận hàng *<input name="soDienThoai" required value="${esc(user.soDienThoai)}" placeholder="09xxxxxxxx" /></label>
                <button class="n2s-cex-btn" type="submit">🔍 Tra cứu ngay</button>
              </form>
              <div id="gcLookupMsg" class="n2s-cex-msg" style="margin-top:10px;"></div>
              <div id="gcLookupResult"></div>
            </div>
          </section>

          <!-- TAB 4: YEU CAU DOI TRA -->
          <section class="gc-pane" id="ptab-doi-tra">
            <div class="gc-card">
              <div class="gc-card-head">
                <h2>Yêu Cầu Đổi / Trả Hàng</h2>
                <a class="gc-btn sm" href="/hoan-hang.html">+ Tạo yêu cầu mới</a>
              </div>
              ${returns.length ? returns.map((r) => `
                <div class="n2s-track-box">
                  <div class="n2s-track-head">
                    <div><strong>Phiếu ${esc(r.MaYC)}</strong> • Đơn <strong>${esc(r.MaDH)}</strong> <span class="n2s-pill ${r.TrangThai === 'HoanThanh' ? 'green' : 'amber'}" style="margin-left:6px;">${esc(r.TrangThai)}</span></div>
                    <strong style="color:#9f1239;">Hoàn: ${fmtVnd(r.SoTienHoan)}</strong>
                  </div>
                  <div class="n2s-track-line">Loại yêu cầu: <strong>${esc(r.LoaiYeuCau)}</strong> • Lý do: ${esc(r.LyDo)}</div>
                  <div class="n2s-track-line">Ngày gửi: ${fmtDt(r.NgayTao)}${r.NgayXuLy ? ` • Xử lý: ${fmtDt(r.NgayXuLy)}` : ''}</div>
                  ${r.PhanHoiAdmin ? `<div class="n2s-track-line" style="color:#166534;"><strong>Phản hồi cửa hàng:</strong> ${esc(r.PhanHoiAdmin)}</div>` : ''}
                </div>
              `).join('') : '<p style="color:#78716c;font-size:13.5px;">Bạn chưa có yêu cầu đổi hoặc trả hàng nào.</p>'}
            </div>
          </section>

          <!-- TAB 5: DOI MAT KHAU -->
          <section class="gc-pane" id="ptab-bao-mat">
            <div class="gc-card" style="max-width:540px;">
              <div class="gc-card-head"><h2>Đổi Mật Khẩu</h2></div>
              <form id="gcPwdForm" class="n2s-cex-form">
                <label class="n2s-cex-field">Mật khẩu hiện tại *<input name="matKhauCu" type="password" required autocomplete="current-password" /></label>
                <label class="n2s-cex-field">Mật khẩu mới (tối thiểu 6 ký tự) *<input name="matKhauMoi" type="password" required minlength="6" autocomplete="new-password" /></label>
                <label class="n2s-cex-field">Nhập lại mật khẩu mới *<input name="xacNhanMK" type="password" required minlength="6" autocomplete="new-password" /></label>
                <div id="gcPwdMsg" class="n2s-cex-msg"></div>
                <div><button class="n2s-cex-btn" type="submit">🔒 Cập nhật mật khẩu</button></div>
              </form>
            </div>
          </section>
        </div>
      </div>`;

    // Chuyen tab theo click hoac URL hash (#don-hang, #tra-cuu, #bao-mat...)
    const switchProfileTab = (tabKey) => {
      const target = document.getElementById('ptab-' + tabKey) ? tabKey : 'ho-so';
      app.querySelectorAll('.gc-tab-btn[data-ptab]').forEach((b) => b.classList.toggle('active', b.dataset.ptab === target));
      app.querySelectorAll('.gc-pane').forEach((p) => p.classList.toggle('active', p.id === 'ptab-' + target));
    };
    app.querySelectorAll('.gc-tab-btn[data-ptab]').forEach((b) => {
      b.onclick = () => {
        history.replaceState(null, '', '#' + b.dataset.ptab);
        switchProfileTab(b.dataset.ptab);
      };
    });
    const initHash = (location.hash || '').replace('#', '');
    if (initHash) switchProfileTab(initHash);
    window.addEventListener('hashchange', () => switchProfileTab((location.hash || '').replace('#', '')));

    // Render danh sach don hang & bo loc
    const drawOrders = () => {
      const list = orderFilter === 'ALL' ? orders : orders.filter((o) => o.TrangThaiDH === orderFilter);
      const wrap = app.querySelector('#gcOrdersList');
      wrap.innerHTML = list.length
        ? list.map((o) => renderTrackingCard({ order: o, items: o.items, shipping: o.shipping, payments: o.payments, invoice: o.invoice }, { showHeader: true, allowActions: true })).join('')
        : '<p style="color:#78716c;font-size:13.5px;padding:12px 0;">Không có đơn hàng nào ở trạng thái này.</p>';

      wrap.querySelectorAll('[data-cancel-ord]').forEach((btn) => {
        btn.onclick = async () => {
          const maDH = btn.dataset.cancelOrd;
          const lyDo = prompt(`Nhập lý do hủy đơn ${maDH}:`);
          if (!lyDo) return;
          try {
            const r = await prevFetch(`${API}/customer/orders/${encodeURIComponent(maDH)}/cancel`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
              body: JSON.stringify({ lyDo })
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d.message || 'Không thể hủy đơn');
            alert(d.message);
            mountProfilePage();
          } catch (err) { alert(err.message); }
        };
      });
    };
    drawOrders();

    app.querySelectorAll('#gcOrdFilters .gc-chip').forEach((ch) => {
      ch.onclick = () => {
        orderFilter = ch.dataset.of;
        app.querySelectorAll('#gcOrdFilters .gc-chip').forEach((x) => x.classList.toggle('active', x === ch));
        drawOrders();
      };
    });
    app.querySelector('#gcReloadOrders').onclick = () => mountProfilePage();
    app.querySelector('#gcSideLogout').onclick = logoutCustomer;

    // Form cap nhat ho so
    app.querySelector('#gcProfileForm').onsubmit = async (e) => {
      e.preventDefault();
      const msg = app.querySelector('#gcProfileMsg');
      msg.className = 'n2s-cex-msg';
      try {
        const r = await prevFetch(`${API}/customer/profile`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.message || 'Cập nhật thất bại');
        msg.textContent = d.message;
        msg.className = 'n2s-cex-msg ok';
        setTimeout(mountProfilePage, 600);
      } catch (err) {
        msg.textContent = err.message;
        msg.className = 'n2s-cex-msg err';
      }
    };

    // Form doi mat khau
    app.querySelector('#gcPwdForm').onsubmit = async (e) => {
      e.preventDefault();
      const msg = app.querySelector('#gcPwdMsg');
      msg.className = 'n2s-cex-msg';
      const fd = Object.fromEntries(new FormData(e.target));
      if (fd.matKhauMoi !== fd.xacNhanMK) {
        msg.textContent = 'Mật khẩu xác nhận không khớp với mật khẩu mới';
        msg.className = 'n2s-cex-msg err';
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
        msg.textContent = d.message;
        msg.className = 'n2s-cex-msg ok';
        e.target.reset();
      } catch (err) {
        msg.textContent = err.message;
        msg.className = 'n2s-cex-msg err';
      }
    };

    bindLookupForm(app);
  }

  function bindLookupForm(scope) {
    const form = scope.querySelector('#gcLookupForm');
    if (!form) return;
    form.onsubmit = async (e) => {
      e.preventDefault();
      const msg = scope.querySelector('#gcLookupMsg');
      const resBox = scope.querySelector('#gcLookupResult');
      msg.className = 'n2s-cex-msg';
      resBox.innerHTML = '';
      const fd = Object.fromEntries(new FormData(form));
      try {
        const r = await prevFetch(`${API}/orders/lookup-extra?maDH=${encodeURIComponent(fd.maDH)}&soDienThoai=${encodeURIComponent(fd.soDienThoai)}`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.message || 'Không tìm thấy đơn hàng');
        resBox.innerHTML = renderTrackingCard(d, { showHeader: true, allowActions: false });
      } catch (err) {
        msg.textContent = err.message;
        msg.className = 'n2s-cex-msg err';
      }
    };
  }

  // ---------------- 5. HO TRO TRANG tai-khoan.html (?mode=register & chuyen sang trang ca nhan) ----------------
  function enhanceAuthPage() {
    if (!/tai-khoan\.html$/i.test(location.pathname)) return;
    const params = new URLSearchParams(location.search);
    if (params.get('mode') === 'register') {
      setTimeout(() => {
        const regBtn = Array.from(document.querySelectorAll('button, a, [role="tab"]'))
          .find((el) => /đăng ký|dang ky/i.test((el.textContent || '').trim()) && !el.closest('#gcHeaderAuth'));
        if (regBtn) regBtn.click();
      }, 150);
    }
    if (getCustomerToken() && !params.get('mode')) {
      window.location.replace('/thong-tin-ca-nhan.html');
    }
  }

  // ---------------- KHOI TAO ----------------
  async function boot() {
    mountHeaderAuth();
    enhanceAuthPage();
    syncCheckoutHelper();

    // Dong bo thong tin user moi nhat neu da dang nhap
    const tok = getCustomerToken();
    if (tok && !/thong-tin-ca-nhan\.html$/i.test(location.pathname)) {
      prevFetch(`${API}/customer/me`, { headers: { Authorization: `Bearer ${tok}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && d.user) {
            saveCustomerSession(tok, d.user);
            mountHeaderAuth(d.user);
            syncCheckoutHelper(d.user);
          }
        })
        .catch(() => {});
    }

    mountProfilePage();

    // Theo doi khi gio hang/modal dat hang mo len de tu dien hoac hien canh bao
    new MutationObserver(() => syncCheckoutHelper()).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();