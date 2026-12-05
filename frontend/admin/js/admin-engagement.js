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