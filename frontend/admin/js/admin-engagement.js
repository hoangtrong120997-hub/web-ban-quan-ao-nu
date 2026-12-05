(function () {
  const API = window.location.origin + '/api';
  const admToken = localStorage.getItem('n2s_admin_token');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmtDt = (d) => (d ? new Date(d).toLocaleString('vi-VN') : '—');
  const starsStr = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(Math.max(0, 5 - Math.round(n)));

  let activePhien = null;
  let chatTimer = null;

  function notify(msg, isErr = false) {
    if (typeof window.toast === 'function') return window.toast(msg, isErr);
    alert(msg);
  }

  async function engFetch(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admToken}`,
        ...(opts.headers || {})
      }
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.message || 'Lỗi máy chủ');
    return d;
  }

  const st = document.createElement('style');
  st.textContent = `
    .adm-chat-grid { display: grid; grid-template-columns: 310px 1fr; gap: 16px; min-height: 540px; }
    @media (max-width: 900px) { .adm-chat-grid { grid-template-columns: 1fr; } }
    .adm-chat-list { background: #fff; border: 1px solid #e7e5e4; border-radius: 10px; overflow-y: auto; max-height: 600px; }
    .adm-conv-item { padding: 12px 14px; border-bottom: 1px solid #f5f5f4; cursor: pointer; display: flex; justify-content: space-between; gap: 8px; }
    .adm-conv-item:hover { background: #fafaf9; }
    .adm-conv-item.active { background: #fef3c7; border-left: 3px solid #9f1239; }
    .adm-chat-box { background: #fff; border: 1px solid #e7e5e4; border-radius: 10px; display: flex; flex-direction: column; height: 600px; overflow: hidden; }
    .adm-chat-head { padding: 13px 16px; border-bottom: 1px solid #e7e5e4; background: #fafaf9; display: flex; justify-content: space-between; align-items: center; }
    .adm-chat-msgs { flex: 1; overflow-y: auto; padding: 14px; background: #faf8f5; display: flex; flex-direction: column; gap: 8px; }
    .adm-msg { max-width: 75%; padding: 9px 13px; border-radius: 12px; font-size: 13px; line-height: 1.45; }
    .adm-msg.khach { align-self: flex-start; background: #fff; border: 1px solid #e7e2da; }
    .adm-msg.shop { align-self: flex-end; background: #1c1917; color: #fff; }
    .adm-msg small { display: block; font-size: 10.5px; opacity: 0.65; margin-top: 4px; }
    .adm-chat-form { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #e7e5e4; background: #fff; }
    .adm-chat-form input { flex: 1; padding: 10px 12px; border: 1px solid #d6d3d1; border-radius: 8px; font-size: 13.5px; }
  `;
  document.head.appendChild(st);

  // An tab chat/reviews neu nhan vien khong co quyen KHACH_HANG
  async function syncEngPerm() {
    try {
      const me = await engFetch('/admin/me');
      const allow = (me.permissions || []).includes('KHACH_HANG');
      ['chat', 'reviews'].forEach((t) => {
        const b = document.querySelector(`.side-btn[data-tab="${t}"]`);
        if (b) b.style.display = allow ? '' : 'none';
      });
      if (allow) refreshUnreadBadge();
    } catch {}
  }

  async function refreshUnreadBadge() {
    try {
      const d = await engFetch('/admin/chat/unread-count');
      const badge = document.getElementById('unreadChatBadge');
      if (!badge) return;
      if (d.unread > 0) {
        badge.textContent = d.unread > 99 ? '99+' : String(d.unread);
        badge.style.display = 'inline-block';
      } else {
        badge.style.display = 'none';
      }
    } catch {}
  }

  // Hook switchTab
  const prevSwitch = window.switchTab;
  window.switchTab = function (tab, btn) {
    clearInterval(chatTimer);
    if (typeof prevSwitch === 'function') prevSwitch(tab, btn);
    if (tab === 'chat') {
      const t = document.getElementById('pageTitle');
      if (t) t.textContent = 'Tin Nhắn Khách Hàng (Live Chat)';
      renderChatTab();
      chatTimer = setInterval(() => {
        if (!document.hidden && document.getElementById('pane-chat').classList.contains('active')) {
          refreshChatPane();
        }
      }, 4000);
    } else if (tab === 'reviews') {
      const t = document.getElementById('pageTitle');
      if (t) t.textContent = 'Quản Lý Đánh Giá Sản Phẩm';
      renderReviewsTab();
    }
  };

  // ==================== TAB TIN NHAN KHACH HANG ====================
  async function renderChatTab() {
    const pane = document.getElementById('pane-chat');
    pane.innerHTML = `
      <div class="adm-chat-grid">
        <div class="adm-chat-list" id="admConvList"><div style="padding:20px;color:#78716c;">Đang tải hội thoại...</div></div>
        <div class="adm-chat-box">
          <div class="adm-chat-head" id="admChatHead"><strong>Chọn một khách hàng bên trái để nhắn tin</strong></div>
          <div class="adm-chat-msgs" id="admChatMsgs"><p style="color:#78716c;text-align:center;margin-top:40px;">Chưa chọn cuộc trò chuyện nào.</p></div>
          <form class="adm-chat-form" id="admChatForm">
            <input id="admChatInput" placeholder="Nhập phản hồi gửi khách hàng..." autocomplete="off" />
            <button class="ext-btn" type="submit">Gửi phản hồi</button>
          </form>
        </div>
      </div>`;

    pane.querySelector('#admChatForm').onsubmit = async (e) => {
      e.preventDefault();
      if (!activePhien) return notify('Hãy chọn 1 khách hàng trước khi gửi', true);
      const inp = pane.querySelector('#admChatInput');
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      try {
        await engFetch(`/admin/chat/messages/${encodeURIComponent(activePhien)}`, {
          method: 'POST',
          body: JSON.stringify({ noiDung: txt })
        });
        await refreshChatPane(true);
      } catch (err) { notify(err.message, true); }
    };

    await refreshChatPane(true);
  }

  async function refreshChatPane(forceScroll = false) {
    try {
      const convs = await engFetch('/admin/chat/conversations');
      const listEl = document.getElementById('admConvList');
      if (!listEl) return;

      if (!convs.length) {
        listEl.innerHTML = '<div style="padding:24px;text-align:center;color:#78716c;">Chưa có tin nhắn nào từ khách hàng.</div>';
        refreshUnreadBadge();
        return;
      }

      if (!activePhien || !convs.some((c) => c.PhienChat === activePhien)) {
        activePhien = convs[0].PhienChat;
      }

      listEl.innerHTML = convs.map((c) => `
        <div class="adm-conv-item ${c.PhienChat === activePhien ? 'active' : ''}" data-phien="${esc(c.PhienChat)}">
          <div style="min-width:0;">
            <strong style="font-size:13.5px;display:block;">${esc(c.TenKhach)}</strong>
            <div style="font-size:11.5px;color:#78716c;">${esc(c.SoDienThoai || (c.MaTK ? 'Tài khoản #' + c.MaTK : 'Khách vãng lai'))}</div>
            <div style="font-size:12px;color:#44403c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;margin-top:3px;">
              ${c.NguoiGuiCuoi === 'SHOP' ? 'Bạn: ' : ''}${esc(c.TinCuoi || '')}
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            ${Number(c.ChuaDoc) > 0 ? `<span class="ext-badge red">${c.ChuaDoc} mới</span>` : ''}
          </div>
        </div>`).join('');

      listEl.querySelectorAll('[data-phien]').forEach((item) => {
        item.onclick = () => {
          activePhien = item.dataset.phien;
          refreshChatPane(true);
        };
      });

      const cur = convs.find((c) => c.PhienChat === activePhien);
      const head = document.getElementById('admChatHead');
      if (head && cur) {
        head.innerHTML = `<div><strong>${esc(cur.TenKhach)}</strong> <span style="font-size:12px;color:#78716c;">• ${esc(cur.SoDienThoai || cur.PhienChat)}</span></div><span class="ext-badge green">Đang kết nối</span>`;
      }

      const msgs = await engFetch(`/admin/chat/messages/${encodeURIComponent(activePhien)}`);
      const msgsEl = document.getElementById('admChatMsgs');
      if (msgsEl) {
        const atBottom = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 60;
        msgsEl.innerHTML = msgs.map((m) => `
          <div class="adm-msg ${m.NguoiGui === 'SHOP' ? 'shop' : 'khach'}">
            <div>${esc(m.NoiDung)}</div>
            <small>${esc(m.TenNguoiGui || m.NguoiGui)} • ${fmtDt(m.NgayGui)}</small>
          </div>`).join('');
        if (forceScroll || atBottom) msgsEl.scrollTop = msgsEl.scrollHeight;
      }
      refreshUnreadBadge();
    } catch {}
  }

  // ==================== TAB DANH GIA SAN PHAM ====================
  async function renderReviewsTab() {
    const pane = document.getElementById('pane-reviews');
    try {
      const rows = await engFetch('/admin/reviews');
      pane.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <h3>Danh sách đánh giá từ khách đã mua hàng (${rows.length})</h3>
            <button class="ext-btn secondary sm" id="admRevReload">↻ Làm mới</button>
          </div>
          <div class="table-scroll">
            <table>
              <thead><tr><th>Sản phẩm</th><th>Khách / Mã đơn</th><th>Số sao</th><th>Nội dung &amp; Phản hồi shop</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${rows.length ? rows.map((r) => `
                  <tr>
                    <td><strong>${esc(r.TenSP || r.MaSP)}</strong><div style="font-size:11px;color:#78716c">${esc(r.MaSP)}</div></td>
                    <td><strong>${esc(r.HoTen)}</strong><div style="font-size:11px;color:#166534;">✓ Đơn ${esc(r.MaDH)}</div><div style="font-size:11px;color:#78716c">${fmtDt(r.NgayTao)}</div></td>
                    <td style="color:#f59e0b;font-size:15px;white-space:nowrap;">${starsStr(r.SoSao)} (${r.SoSao})</td>
                    <td style="max-width:340px;">
                      <div>${esc(r.NoiDung)}</div>
                      ${r.PhanHoiShop ? `<div style="margin-top:6px;padding:6px 8px;background:#faf5f0;border-left:3px solid #9f1239;font-size:12px;"><strong>Shop trả lời:</strong> ${esc(r.PhanHoiShop)}</div>` : ''}
                    </td>
                    <td><span class="ext-badge ${Number(r.TrangThai) ? 'green' : 'gray'}">${Number(r.TrangThai) ? 'Hiển thị' : 'Đã ẩn'}</span></td>
                    <td style="display:flex;gap:5px;flex-wrap:wrap;">
                      <button class="ext-btn sm" data-reply-rev="${r.Id}" data-old="${esc(r.PhanHoiShop || '')}">💬 Trả lời</button>
                      <button class="ext-btn ${Number(r.TrangThai) ? 'danger' : 'ok'} sm" data-toggle-rev="${r.Id}" data-next="${Number(r.TrangThai) ? 0 : 1}">${Number(r.TrangThai) ? 'Ẩn' : 'Hiện'}</button>
                    </td>
                  </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:#78716c;">Chưa có đánh giá sản phẩm nào</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      pane.querySelector('#admRevReload').onclick = renderReviewsTab;
      pane.querySelectorAll('[data-reply-rev]').forEach((b) => {
        b.onclick = async () => {
          const ans = prompt('Nhập phản hồi của GIANG’S CLOSET:', b.dataset.old || 'Cảm ơn nàng đã tin tưởng ủng hộ GIANG’S CLOSET ạ!');
          if (ans === null) return;
          try {
            await engFetch(`/admin/reviews/${b.dataset.replyRev}`, { method: 'PATCH', body: JSON.stringify({ phanHoiShop: ans }) });
            notify('Đã gửi phản hồi đánh giá');
            renderReviewsTab();
          } catch (err) { notify(err.message, true); }
        };
      });
      pane.querySelectorAll('[data-toggle-rev]').forEach((b) => {
        b.onclick = async () => {
          try {
            await engFetch(`/admin/reviews/${b.dataset.toggleRev}`, { method: 'PATCH', body: JSON.stringify({ trangThai: Number(b.dataset.next) }) });
            notify('Đã cập nhật trạng thái hiển thị');
            renderReviewsTab();
          } catch (err) { notify(err.message, true); }
        };
      });
    } catch (err) {
      notify(err.message, true);
    }
  }

  syncEngPerm();
  setInterval(() => { if (!document.hidden) refreshUnreadBadge(); }, 15000);
})();
// === PRO_REVENUE_REPORT_UI ===
(function () {
  const API = window.location.origin + '/api';
  const admToken = localStorage.getItem('n2s_admin_token');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmtVnd = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const fmtDt = (d) => (d ? new Date(d).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

  // Tu dong nhan dien chinh xac key data-tab cua nut "Bao cao doanh thu"
  const reportBtn = Array.from(document.querySelectorAll('.side-btn')).find((b) =>
    /báo cáo doanh thu/i.test(b.textContent || '')
  );
  const REPORT_TAB = (reportBtn && reportBtn.dataset.tab) || 'reports';

  const st = document.createElement('style');
  st.textContent = `
    .rep-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px; }
    .rep-presets { display: flex; gap: 6px; flex-wrap: wrap; }
    .rep-chip { padding: 6px 12px; border-radius: 999px; border: 1px solid #d6d3d1; background: #fff; font-size: 12px; font-weight: 600; color: #44403c; cursor: pointer; font-family: inherit; }
    .rep-chip:hover { border-color: #1c1917; color: #1c1917; }
    .rep-chip.active { background: #1c1917; color: #fff; border-color: #1c1917; }

    .rep-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 14px; margin: 16px 0 18px; }
    .rep-kpi { background: #fff; border: 1px solid #e7e2da; border-radius: 12px; padding: 16px 18px; position: relative; border-top: 3px solid #1c1917; box-shadow: 0 4px 14px rgba(28,25,23,0.03); }
    .rep-kpi.net { border-top-color: #15803d; background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 55%); }
    .rep-kpi.gross { border-top-color: #1d4ed8; }
    .rep-kpi.refund { border-top-color: #dc2626; }
    .rep-kpi.exchange { border-top-color: #b45309; }
    .rep-kpi-lbl { font-size: 11.5px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; color: #57534e; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
    .rep-kpi-val { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 31px; font-weight: 700; line-height: 1.15; color: #1c1917; }
    .rep-kpi.net .rep-kpi-val { color: #166534; }
    .rep-kpi.net .rep-kpi-val.neg { color: #b91c1c; }
    .rep-kpi.refund .rep-kpi-val { color: #b91c1c; }
    .rep-kpi-sub { margin-top: 8px; font-size: 12px; color: #57534e; line-height: 1.45; }
    .rep-kpi-warn { margin-top: 6px; padding: 4px 8px; border-radius: 6px; background: #fef3c7; color: #92400e; font-size: 11.5px; font-weight: 600; display: inline-block; }

    .rep-two-col { display: grid; grid-template-columns: 1.35fr 1fr; gap: 16px; margin-bottom: 16px; }
    @media (max-width: 1024px) { .rep-two-col { grid-template-columns: 1fr; } }
    .rep-note-box { background: #faf8f5; border: 1px solid #e7e2da; border-radius: 10px; padding: 13px 16px; font-size: 12.5px; color: #44403c; line-height: 1.6; }
    .rep-note-box strong { color: #1c1917; }
    .rep-bar-wrap { height: 6px; background: #f0ebe3; border-radius: 999px; overflow: hidden; margin-top: 4px; }
    .rep-bar { height: 100%; background: linear-gradient(90deg, #1c1917, #9f1239); border-radius: 999px; }
  `;
  document.head.appendChild(st);

  function todayVN(offsetDays = 0) {
    const d = new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetDays * 86400000);
    return d.toISOString().slice(0, 10);
  }

  let curFrom = todayVN(0).slice(0, 8) + '01';
  let curTo = todayVN(0);
  let curAll = false;
  let curPreset = 'month';

  async function renderProReport() {
    const pane = document.getElementById('pane-' + REPORT_TAB) || document.querySelector('.view-pane.active');
    if (!pane) return;
    pane.innerHTML = `<div class="panel" style="padding:32px;text-align:center;color:#78716c;">Đang tổng hợp báo cáo tài chính &amp; tồn kho...</div>`;

    try {
      const qs = curAll
        ? 'all=1'
        : `from=${encodeURIComponent(curFrom)}&to=${encodeURIComponent(curTo)}`;
      const res = await fetch(`${API}/admin/reports/pro?${qs}`, {
        headers: { Authorization: `Bearer ${admToken}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Không tải được báo cáo');

      const s = data.summary;
      const maxSale = Math.max(1, ...(data.topProducts || []).map((p) => Number(p.DoanhSo || 0)));

      const stageBadge = (r) => {
        if (r.impact === 'DEDUCTED') return `<span class="ext-badge red">Đã trừ doanh thu</span>`;
        if (r.impact === 'PENDING_REFUND') return `<span class="ext-badge amber">Chờ hoàn thành để trừ</span>`;
        if (r.impact === 'EXCHANGE') return `<span class="ext-badge blue">Đổi SP — Không trừ tiền</span>`;
        return `<span class="ext-badge gray">${esc(r.impactLabel)}</span>`;
      };

      pane.innerHTML = `
        <div class="panel" style="margin-bottom:14px;">
          <div class="panel-head" style="margin-bottom:12px;">
            <h3>Lọc khoảng thời gian báo cáo (UC18)</h3>
            <div class="rep-presets">
              <button type="button" class="rep-chip ${curPreset === 'today' ? 'active' : ''}" data-preset="today">Hôm nay</button>
              <button type="button" class="rep-chip ${curPreset === '7d' ? 'active' : ''}" data-preset="7d">7 ngày</button>
              <button type="button" class="rep-chip ${curPreset === 'month' ? 'active' : ''}" data-preset="month">Tháng này</button>
              <button type="button" class="rep-chip ${curPreset === 'all' ? 'active' : ''}" data-preset="all">Toàn thời gian</button>
              <button type="button" class="ext-btn secondary sm" id="repPrintBtn">🖨 In báo cáo</button>
            </div>
          </div>
          <form id="repFilterForm" class="rep-toolbar">
            <div style="display:flex;gap:12px;flex-wrap:wrap;flex:1;">
              <label style="flex:1;min-width:170px;font-size:12px;color:#57534e;display:flex;flex-direction:column;gap:4px;">
                Từ ngày
                <input type="date" name="from" value="${esc(data.range.from)}" style="padding:9px 10px;border:1px solid #d6d3d1;border-radius:8px;font-size:13.5px;" />
              </label>
              <label style="flex:1;min-width:170px;font-size:12px;color:#57534e;display:flex;flex-direction:column;gap:4px;">
                Đến ngày
                <input type="date" name="to" value="${esc(data.range.to)}" style="padding:9px 10px;border:1px solid #d6d3d1;border-radius:8px;font-size:13.5px;" />
              </label>
            </div>
            <button type="submit" class="ext-btn" style="height:40px;padding:0 22px;">📊 Xem báo cáo</button>
          </form>
        </div>

        <div class="rep-kpi-grid">
          <div class="rep-kpi net">
            <div class="rep-kpi-lbl"><span>Doanh thu thuần (Thực thu)</span><span>💰</span></div>
            <div class="rep-kpi-val ${s.netRevenue < 0 ? 'neg' : ''}">${fmtVnd(s.netRevenue)}</div>
            <div class="rep-kpi-sub">
              = Đơn hoàn thành (${fmtVnd(s.grossRevenue)}) − Đã hoàn (${fmtVnd(s.refundedAmount)})
            </div>
          </div>

          <div class="rep-kpi gross">
            <div class="rep-kpi-lbl"><span>Doanh thu đơn hoàn thành (${s.completedOrderCount})</span><span>📦</span></div>
            <div class="rep-kpi-val">${fmtVnd(s.grossRevenue)}</div>
            <div class="rep-kpi-sub">
              Đã xuất hóa đơn: <strong>${s.invoiceCount}/${s.completedOrderCount}</strong> (${fmtVnd(s.invoiceTotal)})
              <br/>Đang xử lý: ${s.processingOrderCount} đơn • Đã hủy: ${s.cancelledOrderCount} đơn
            </div>
          </div>

          <div class="rep-kpi refund">
            <div class="rep-kpi-lbl"><span>Tiền đã hoàn trả khách (${s.refundedCount})</span><span>↩</span></div>
            <div class="rep-kpi-val">${s.refundedAmount > 0 ? '-' + fmtVnd(s.refundedAmount) : '0đ'}</div>
            <div class="rep-kpi-sub">Chỉ tính phiếu <strong>Hoàn tiền</strong> ở trạng thái <strong>Đã hoàn thành</strong></div>
            ${s.pendingRefundCount > 0 ? `<div class="rep-kpi-warn">⏳ Chờ nhận hàng / hoàn tiền: ${s.pendingRefundCount} phiếu (${fmtVnd(s.pendingRefundAmount)})</div>` : ''}
          </div>

          <div class="rep-kpi exchange">
            <div class="rep-kpi-lbl"><span>Đổi sản phẩm hoàn tất (${s.exchangeCount})</span><span>🔄</span></div>
            <div class="rep-kpi-val">${fmtVnd(s.exchangeValue)}</div>
            <div class="rep-kpi-sub">Phiếu <strong>Đổi hàng</strong> không hoàn tiền mặt nên <strong>không trừ</strong> vào doanh thu thực thu.</div>
          </div>
        </div>

        <div class="panel" style="margin-bottom:16px;">
          <div class="panel-head">
            <h3>Đối soát phiếu Hoàn tiền &amp; Đổi sản phẩm trong kỳ (${data.returnsAudit.length})</h3>
            <span style="font-size:12px;color:#78716c;">Chuyển phiếu Hoàn tiền sang <strong>Đã hoàn thành</strong> tại mục <em>Yêu cầu hoàn hàng</em> để hạch toán trừ doanh thu</span>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr><th>Mã YC &amp; Ngày</th><th>Mã đơn hàng</th><th>Hình thức</th><th>Giá trị</th><th>Trạng thái hiện tại</th><th>Tác động doanh thu</th></tr>
              </thead>
              <tbody>
                ${data.returnsAudit.length ? data.returnsAudit.map((r) => `
                  <tr>
                    <td><strong>#${esc(r.maYC)}</strong><div style="font-size:11px;color:#78716c;">${fmtDt(r.ngayTao)}</div></td>
                    <td><strong>#${esc(r.maDH)}</strong></td>
                    <td>${esc(r.loaiYeuCau)}</td>
                    <td><strong>${fmtVnd(r.soTienHoan)}</strong></td>
                    <td>${esc(r.trangThai)}</td>
                    <td>${stageBadge(r)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="6" style="text-align:center;color:#78716c;">Không phát sinh phiếu hoàn / đổi hàng trong khoảng thời gian này</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="rep-two-col">
          <div class="panel">
            <div class="panel-head"><h3>Top sản phẩm bán chạy trong kỳ</h3></div>
            <div class="table-scroll">
              <table>
                <thead><tr><th>Mã SP</th><th>Tên sản phẩm</th><th>SL bán</th><th>Doanh số</th></tr></thead>
                <tbody>
                  ${data.topProducts.length ? data.topProducts.map((p) => {
                    const pct = Math.max(6, Math.round((Number(p.DoanhSo || 0) / maxSale) * 100));
                    return `
                      <tr>
                        <td><strong>${esc(p.MaSP)}</strong></td>
                        <td>
                          <div>${esc(p.TenSP)}</div>
                          <div class="rep-bar-wrap"><div class="rep-bar" style="width:${pct}%;"></div></div>
                        </td>
                        <td><strong>${p.SoLuongBan}</strong></td>
                        <td><strong>${fmtVnd(p.DoanhSo)}</strong></td>
                      </tr>`;
                  }).join('') : '<tr><td colspan="4" style="text-align:center;color:#78716c;">Chưa có dữ liệu bán hàng trong kỳ</td></tr>'}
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
                  ${data.lowStock.length ? data.lowStock.map((v) => `
                    <tr>
                      <td><strong>${esc(v.TenSP || v.MaSP)}</strong><div style="font-size:11px;color:#78716c;">${esc(v.MaSP)}</div></td>
                      <td>${esc(v.MauSac || '-')} / ${esc(v.KichThuoc || '-')}</td>
                      <td><span class="ext-badge ${Number(v.TonKho) === 0 ? 'red' : 'amber'}">${v.TonKho} sp</span></td>
                    </tr>
                  `).join('') : '<tr><td colspan="3" style="text-align:center;color:#166534;padding:18px;">✓ Tất cả biến thể đều đủ tồn kho an toàn</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="rep-note-box">
          <strong>📘 Giải thích chỉ số tài chính:</strong>
          <strong>Doanh thu thuần (Thực thu)</strong> = <em>Tổng tiền đơn hàng đã Hoàn thành</em> − <em>Tổng tiền các phiếu Hoàn tiền đã Hoàn thành</em>.
          Các phiếu <strong>Đổi sản phẩm</strong> không chi tiền mặt nên không khấu trừ doanh thu; các phiếu Hoàn tiền đang ở trạng thái <strong>Đã duyệt (chờ nhận hàng)</strong> được liệt kê riêng ở mục chờ xử lý cho tới khi cửa hàng xác nhận <strong>Đã hoàn thành</strong>.
        </div>
      `;

      pane.querySelector('#repFilterForm').onsubmit = (e) => {
        e.preventDefault();
        curFrom = e.target.from.value;
        curTo = e.target.to.value;
        curAll = false;
        curPreset = 'custom';
        renderProReport();
      };

      pane.querySelectorAll('[data-preset]').forEach((b) => {
        b.onclick = () => {
          curPreset = b.dataset.preset;
          if (curPreset === 'today') { curFrom = todayVN(0); curTo = todayVN(0); curAll = false; }
          else if (curPreset === '7d') { curFrom = todayVN(-6); curTo = todayVN(0); curAll = false; }
          else if (curPreset === 'month') { curFrom = todayVN(0).slice(0, 8) + '01'; curTo = todayVN(0); curAll = false; }
          else { curAll = true; }
          renderProReport();
        };
      });

      pane.querySelector('#repPrintBtn').onclick = () => window.print();
    } catch (err) {
      pane.innerHTML = `<div class="panel" style="padding:24px;color:#b91c1c;">Lỗi tải báo cáo: ${esc(err.message)}</div>`;
    }
  }

  // Ghi de sach se tab Bao cao doanh thu (tranh xung dot render voi admin-extended.js)
  const prevSwitch = window.switchTab;
  window.switchTab = function (tab, btn) {
    if (tab === REPORT_TAB) {
      document.querySelectorAll('.side-btn').forEach((b) => b.classList.remove('active'));
      const activeBtn = btn || document.querySelector(`.side-btn[data-tab="${tab}"]`);
      if (activeBtn) activeBtn.classList.add('active');
      document.querySelectorAll('.view-pane').forEach((p) => p.classList.remove('active'));
      const pane = document.getElementById('pane-' + tab);
      if (pane) pane.classList.add('active');
      const titleEl = document.getElementById('pageTitle');
      if (titleEl) titleEl.textContent = 'Báo Cáo Doanh Thu & Tồn Kho';
      renderProReport();
      return;
    }
    if (typeof prevSwitch === 'function') prevSwitch(tab, btn);
  };
})();