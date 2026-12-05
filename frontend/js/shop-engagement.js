(function () {
  if (window.__gcShopEngagementLoaded) return;
  window.__gcShopEngagementLoaded = true;

  const API = window.location.origin + '/api';
  const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const fmtDt = (d) => (d ? new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
  const starsStr = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(Math.max(0, 5 - Math.round(n)));

  function getCustToken() {
    const keys = ['gc_customer_token', 'n2s_customer_token', 'n2s_user_token', 'n2s_token', 'customer_token', 'user_token', 'token'];
    for (const k of keys) {
      const v = localStorage.getItem(k);
      if (v && JWT_RE.test(v.trim())) return v.trim();
    }
    const ss = sessionStorage.getItem('n2s_cust_extra_tok');
    return ss && JWT_RE.test(ss) ? ss : null;
  }

  function getCustUser() {
    for (const k of ['gc_customer_user', 'n2s_customer_user', 'n2s_user']) {
      try {
        const u = JSON.parse(localStorage.getItem(k) || 'null');
        if (u && (u.hoTen || u.HoTen || u.tenDangNhap)) return u;
      } catch {}
    }
    return null;
  }

  function getGuestSessionId() {
    let id = localStorage.getItem('gc_chat_guest_id');
    if (!id) {
      id = 'GUEST_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { localStorage.setItem('gc_chat_guest_id', id); } catch {}
    }
    return id;
  }

  // ---------------- STYLES ----------------
  const css = document.createElement('style');
  css.id = 'gc-engagement-style';
  css.textContent = `
    /* Chat Widget */
    #gcChatFab {
      position: fixed; right: 20px; bottom: 78px; z-index: 9993;
      width: 48px; height: 48px; border-radius: 50%;
      background: #fff; color: #1c1917; border: 1.5px solid #e7e2da;
      box-shadow: 0 6px 20px rgba(28,25,23,0.16); cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: transform .18s, background .18s;
    }
    #gcChatFab:hover { transform: translateY(-2px); background: #1c1917; color: #fff; }
    .gc-chat-badge {
      position: absolute; top: -4px; right: -4px; min-width: 19px; height: 19px;
      border-radius: 999px; background: #e11d48; color: #fff;
      font-size: 10.5px; font-weight: 700; padding: 0 5px;
      display: none; align-items: center; justify-content: center;
      box-shadow: 0 2px 6px rgba(225,29,72,0.45);
    }
    .gc-chat-badge.show { display: inline-flex; }

    #gcChatPanel {
      position: fixed; right: 20px; bottom: 82px; z-index: 9996;
      width: 360px; max-width: calc(100vw - 24px); height: 495px; max-height: calc(100vh - 110px);
      background: #fff; border-radius: 16px; border: 1px solid #e7e2da;
      box-shadow: 0 18px 48px rgba(28,25,23,0.22);
      display: none; flex-direction: column; overflow: hidden;
      font-family: 'Be Vietnam Pro', sans-serif; color: #1c1917;
    }
    #gcChatPanel.open { display: flex; }
    .gc-ch-head {
      background: linear-gradient(135deg, #1c1917, #3f2b22); color: #fff;
      padding: 13px 16px; display: flex; justify-content: space-between; align-items: center;
    }
    .gc-ch-head strong { display: block; font-size: 14px; letter-spacing: 0.4px; }
    .gc-ch-head small { font-size: 11px; color: #bbf7d0; }
    .gc-ch-close { background: transparent; border: none; color: #e7e5e4; font-size: 22px; cursor: pointer; line-height: 1; }
    .gc-ch-guest { padding: 8px 12px; background: #faf8f5; border-bottom: 1px solid #ece7df; display: flex; gap: 6px; }
    .gc-ch-guest input { flex: 1; min-width: 0; padding: 6px 8px; border: 1px solid #d6d3d1; border-radius: 6px; font-size: 12px; font-family: inherit; }
    .gc-ch-body { flex: 1; overflow-y: auto; padding: 14px 12px; background: #faf8f5; display: flex; flex-direction: column; gap: 9px; }
    .gc-msg { max-width: 82%; padding: 9px 12px; border-radius: 13px; font-size: 13px; line-height: 1.45; word-break: break-word; }
    .gc-msg.shop { align-self: flex-start; background: #fff; border: 1px solid #e7e2da; border-bottom-left-radius: 4px; }
    .gc-msg.khach { align-self: flex-end; background: #1c1917; color: #fff; border-bottom-right-radius: 4px; }
    .gc-msg-meta { font-size: 10px; opacity: 0.65; margin-top: 4px; }
    .gc-ch-quick { padding: 6px 10px; background: #fff; border-top: 1px solid #f0ebe3; display: flex; gap: 6px; overflow-x: auto; }
    .gc-ch-quick button { white-space: nowrap; font-size: 11px; padding: 4px 9px; border-radius: 999px; border: 1px solid #d6d3d1; background: #fafaf9; cursor: pointer; font-family: inherit; }
    .gc-ch-quick button:hover { background: #1c1917; color: #fff; border-color: #1c1917; }
    .gc-ch-form { display: flex; gap: 7px; padding: 10px 12px; background: #fff; border-top: 1px solid #ece7df; }
    .gc-ch-form input { flex: 1; padding: 9px 11px; border: 1px solid #d6d3d1; border-radius: 999px; font-size: 13px; outline: none; font-family: inherit; }
    .gc-ch-form input:focus { border-color: #1c1917; }
    .gc-ch-form button { padding: 0 15px; border: none; border-radius: 999px; background: #1c1917; color: #fff; font-size: 12.5px; font-weight: 600; cursor: pointer; font-family: inherit; }
    .gc-ch-form button:hover { background: #9f1239; }

    /* Product Reviews */
    .gc-rev-wrap { margin-top: 20px; padding-top: 18px; border-top: 1px solid #ece7df; text-align: left; font-family: 'Be Vietnam Pro', sans-serif; }
    .gc-rev-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
    .gc-rev-head h4 { margin: 0; font-size: 16px; font-weight: 700; color: #1c1917; }
    .gc-rev-score { display: inline-flex; align-items: center; gap: 6px; background: #fffbeb; border: 1px solid #fde68a; padding: 4px 10px; border-radius: 999px; font-size: 13px; font-weight: 700; color: #92400e; }
    .gc-stars { color: #f59e0b; letter-spacing: 1px; }
    .gc-star-picker { display: inline-flex; gap: 4px; font-size: 24px; cursor: pointer; user-select: none; }
    .gc-star-picker span { color: #d6d3d1; transition: color .12s; }
    .gc-star-picker span.on { color: #f59e0b; }
    .gc-rev-form { background: #faf8f5; border: 1px solid #e7e2da; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px; display: grid; gap: 9px; }
    .gc-rev-form textarea { width: 100%; min-height: 66px; padding: 9px 10px; border: 1px solid #d6d3d1; border-radius: 8px; font-family: inherit; font-size: 13px; resize: vertical; }
    .gc-rev-note { font-size: 12.5px; padding: 9px 12px; border-radius: 8px; background: #f5f5f4; color: #57534e; margin-bottom: 12px; }
    .gc-rev-note.ok { background: #dcfce7; color: #166534; }
    .gc-rev-item { padding: 11px 0; border-bottom: 1px dashed #ece7df; font-size: 13px; }
    .gc-rev-item:last-child { border-bottom: none; }
    .gc-rev-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
    .gc-verified { display: inline-block; padding: 1px 7px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 10.5px; font-weight: 600; margin-left: 5px; }
    .gc-shop-rep { margin-top: 7px; padding: 8px 11px; border-radius: 8px; background: #faf5f0; border-left: 3px solid #9f1239; font-size: 12.3px; color: #44403c; }

    /* Review Modal from Order History */
    #gcOrderRevModal { position: fixed; inset: 0; background: rgba(17,15,13,0.56); z-index: 99998; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .gc-orev-box { background: #fff; border-radius: 14px; max-width: 560px; width: 100%; max-height: 86vh; overflow-y: auto; padding: 22px; box-shadow: 0 20px 50px rgba(0,0,0,0.25); font-family: 'Be Vietnam Pro', sans-serif; }

    /* Return Policy Banner */
    .gc-ret-policy { max-width: 820px; margin: 14px auto; padding: 13px 16px; border-radius: 10px; background: #fffbeb; border: 1px solid #fde68a; color: #78350f; font-size: 13px; line-height: 1.5; font-family: 'Be Vietnam Pro', sans-serif; }
    .gc-ret-picker { margin-top: 9px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .gc-ret-picker select { flex: 1; min-width: 220px; padding: 7px 10px; border: 1px solid #d97706; border-radius: 7px; font-size: 12.5px; background: #fff; }
  `;
  document.head.appendChild(css);

  // ============================================================
  // 1. LIVE CHAT WIDGET (MUC 3)
  // ============================================================
  let chatOpen = false;
  let chatPollTimer = null;
  let lastMsgCount = 0;

  function buildChatWidget() {
    if (document.getElementById('gcChatPanel')) return;

    const panel = document.createElement('div');
    panel.id = 'gcChatPanel';
    panel.innerHTML = `
      <div class="gc-ch-head">
        <div>
          <strong>💬 Chat cùng GIANG’S CLOSET</strong>
          <small>● Trực tuyến — Tư vấn size &amp; đơn hàng</small>
        </div>
        <button class="gc-ch-close" type="button" aria-label="Đóng">&times;</button>
      </div>
      <div class="gc-ch-guest" id="gcChatGuestBar" style="display:none;">
        <input id="gcChatGuestName" placeholder="Tên của bạn" />
        <input id="gcChatGuestPhone" placeholder="SĐT (tùy chọn)" />
      </div>
      <div class="gc-ch-body" id="gcChatBody">
        <div class="gc-msg shop">
          Xin chào bạn đến với <strong>GIANG’S CLOSET</strong>! Bạn cần tư vấn chọn size, màu sắc hay kiểm tra đơn hàng cứ nhắn trực tiếp tại đây nhé ✨
        </div>
      </div>
      <div class="gc-ch-quick">
        <button type="button" data-q="Tư vấn chọn size giúp mình nhé!">Tư vấn chọn size</button>
        <button type="button" data-q="Mình muốn hỏi tình trạng đơn hàng của mình.">Kiểm tra đơn hàng</button>
        <button type="button" data-q="Chính sách đổi trả của shop như thế nào ạ?">Chính sách đổi trả</button>
      </div>
      <form class="gc-ch-form" id="gcChatForm">
        <input id="gcChatInput" placeholder="Nhập tin nhắn gửi shop..." autocomplete="off" />
        <button type="submit">Gửi</button>
      </form>`;
    document.body.appendChild(panel);

    // Tim nut chat san co o goc duoi phai de ket noi (khong tao 2 nut trung nhau)
    let badge = null;
    const existingBtn = findExistingChatButton();
    if (existingBtn) {
      if (getComputedStyle(existingBtn).position === 'static') existingBtn.style.position = 'relative';
      badge = document.createElement('span');
      badge.className = 'gc-chat-badge';
      existingBtn.appendChild(badge);
      existingBtn.title = 'Nhắn tin trực tiếp với GIANG’S CLOSET';
      existingBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        toggleChat();
      }, true);
    } else {
      const fab = document.createElement('button');
      fab.id = 'gcChatFab';
      fab.type = 'button';
      fab.title = 'Chat trực tiếp với GIANG’S CLOSET';
      fab.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span class="gc-chat-badge"></span>`;
      badge = fab.querySelector('.gc-chat-badge');
      fab.onclick = toggleChat;
      document.body.appendChild(fab);
    }

    // Lien ket ca link "Chăm sóc khách hàng" tren topbar vao hop chat
    document.querySelectorAll('a, button').forEach((el) => {
      const t = (el.textContent || '').trim().toLowerCase();
      if (t === 'chăm sóc khách hàng' && !el.closest('#gcChatPanel')) {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          toggleChat(true);
        });
      }
    });

    panel.querySelector('.gc-ch-close').onclick = () => toggleChat(false);
    panel.querySelectorAll('[data-q]').forEach((b) => {
      b.onclick = () => {
        panel.querySelector('#gcChatInput').value = b.dataset.q;
        panel.querySelector('#gcChatForm').requestSubmit();
      };
    });

    panel.querySelector('#gcChatForm').onsubmit = async (e) => {
      e.preventDefault();
      const inp = panel.querySelector('#gcChatInput');
      const text = inp.value.trim();
      if (!text) return;
      const tok = getCustToken();
      const payload = {
        noiDung: text,
        phienChat: getGuestSessionId(),
        tenKhach: panel.querySelector('#gcChatGuestName').value.trim() || 'Khách ghé thăm',
        soDienThoai: panel.querySelector('#gcChatGuestPhone').value.trim()
      };
      if (!tok && payload.tenKhach !== 'Khách ghé thăm') {
        try {
          localStorage.setItem('gc_chat_guest_name', payload.tenKhach);
          localStorage.setItem('gc_chat_guest_phone', payload.soDienThoai);
        } catch {}
      }
      inp.value = '';
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (tok) headers.Authorization = `Bearer ${tok}`;
        const r = await fetch(`${API}/chat/messages`, { method: 'POST', headers, body: JSON.stringify(payload) });
        if (!r.ok) {
          const d = await r.json().catch(() => ({}));
          alert(d.message || 'Gửi tin nhắn thất bại');
          return;
        }
        await loadChatMessages(true);
      } catch {}
    };

    function syncGuestBar() {
      const bar = panel.querySelector('#gcChatGuestBar');
      const tok = getCustToken();
      bar.style.display = tok ? 'none' : 'flex';
      if (!tok) {
        panel.querySelector('#gcChatGuestName').value = localStorage.getItem('gc_chat_guest_name') || '';
        panel.querySelector('#gcChatGuestPhone').value = localStorage.getItem('gc_chat_guest_phone') || '';
      }
    }

    async function loadChatMessages(markRead = false) {
      try {
        const tok = getCustToken();
        const phien = getGuestSessionId();
        const headers = tok ? { Authorization: `Bearer ${tok}` } : {};
        const r = await fetch(`${API}/chat/messages?phienChat=${encodeURIComponent(phien)}&markRead=${markRead ? '1' : '0'}`, { headers });
        if (!r.ok) return;
        const d = await r.json();
        if (badge) {
          const cnt = chatOpen ? 0 : Number(d.unreadFromShop || 0);
          badge.textContent = cnt > 9 ? '9+' : String(cnt);
          badge.classList.toggle('show', cnt > 0);
        }
        if (!chatOpen) return;
        const body = panel.querySelector('#gcChatBody');
        const list = d.messages || [];
        if (list.length === 0) return;
        const shouldScroll = list.length !== lastMsgCount;
        lastMsgCount = list.length;
        body.innerHTML =
          `<div class="gc-msg shop">Xin chào bạn đến với <strong>GIANG’S CLOSET</strong>! Bạn cần tư vấn cứ nhắn tại đây nhé ✨</div>` +
          list.map((m) => `
            <div class="gc-msg ${m.NguoiGui === 'SHOP' ? 'shop' : 'khach'}">
              <div>${esc(m.NoiDung)}</div>
              <div class="gc-msg-meta">${m.NguoiGui === 'SHOP' ? 'GIANG’S CLOSET' : 'Bạn'} • ${fmtDt(m.NgayGui)}</div>
            </div>
          `).join('');
        if (shouldScroll) body.scrollTop = body.scrollHeight;
      } catch {}
    }

    function toggleChat(forceState) {
      chatOpen = typeof forceState === 'boolean' ? forceState : !chatOpen;
      panel.classList.toggle('open', chatOpen);
      syncGuestBar();
      clearInterval(chatPollTimer);
      if (chatOpen) {
        lastMsgCount = -1;
        loadChatMessages(true);
        chatPollTimer = setInterval(() => {
          if (!document.hidden && chatOpen) loadChatMessages(true);
        }, 4000);
        setTimeout(() => panel.querySelector('#gcChatInput').focus(), 100);
      }
    }

    // Kiem tra tin chua doc 1 lan khi moi mo trang
    setTimeout(() => loadChatMessages(false), 1200);
  }

  function findExistingChatButton() {
    const direct = document.querySelector('#chatBtn, #openChatBtn, .chat-btn, .fab-chat, button[title*="Chat"], button[aria-label*="Chat"], button[title*="Hỗ trợ"]');
    if (direct && !direct.closest('#gcChatPanel')) return direct;
    // Tim nut tron co dinh goc duoi phai (khong phai nut cuon len dau trang)
    const btns = Array.from(document.querySelectorAll('button, a')).filter((el) => {
      if (el.id === 'gcChatFab' || el.id === 'n2sSantaBtn') return false;
      const st = getComputedStyle(el);
      if (st.position !== 'fixed') return false;
      const rect = el.getBoundingClientRect();
      return rect.width >= 34 && rect.width <= 64 && rect.right > window.innerWidth - 90 && rect.bottom > window.innerHeight - 170 && rect.bottom < window.innerHeight - 50;
    });
    return btns[0] || null;
  }

  // ============================================================
  // 2. DANH GIA SAN PHAM TRONG CHI TIET SP & TRANG CA NHAN (MUC 4)
  // ============================================================
  const prevFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const method = (init && init.method ? init.method : 'GET').toUpperCase();
    const p = prevFetch(input, init);

    // Khi khach mo chi tiet 1 san pham (GET /api/products/:maSP) -> tu dong chen khung Danh gia SP
    const m = method === 'GET' ? urlStr.match(/\/api\/products\/([^/?#]+)(?:\?|$)/) : null;
    if (m && !urlStr.includes('/reviews')) {
      const maSP = decodeURIComponent(m[1]);
      p.then((res) => {
        if (res.ok) setTimeout(() => injectProductReviewsIntoModal(maSP), 260);
      }).catch(() => {});
    }
    return p;
  };

  async function renderReviewsBlock(container, maSP, fixedMaDH = '') {
    const tok = getCustToken();
    const headers = tok ? { Authorization: `Bearer ${tok}` } : {};
    container.innerHTML = '<div class="gc-rev-wrap"><p style="font-size:13px;color:#78716c;">Đang tải đánh giá sản phẩm...</p></div>';
    try {
      const r = await prevFetch(`${API}/products/${encodeURIComponent(maSP)}/reviews`, { headers });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Lỗi tải đánh giá');

      let formHtml = '';
      if (d.canReview) {
        const orderId = fixedMaDH && d.eligibleOrders.includes(fixedMaDH) ? fixedMaDH : d.eligibleOrders[0];
        formHtml = `
          <form class="gc-rev-form" data-rev-form="${esc(maSP)}" data-ord="${esc(orderId)}">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <strong style="font-size:13px;">Đánh giá của bạn (Đơn ${esc(orderId)}):</strong>
              <div class="gc-star-picker" data-stars="5">
                ${[1, 2, 3, 4, 5].map((i) => `<span class="on" data-val="${i}">★</span>`).join('')}
              </div>
            </div>
            <textarea name="noiDung" required placeholder="Chia sẻ cảm nhận về chất liệu, form dáng, màu sắc sản phẩm..."></textarea>
            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" class="n2s-cex-btn" style="padding:8px 16px;font-size:12.5px;">⭐ Gửi đánh giá</button>
            </div>
          </form>`;
      } else if (d.alreadyReviewed) {
        formHtml = `<div class="gc-rev-note ok">✓ Bạn đã gửi đánh giá cho sản phẩm này. Cảm ơn bạn đã tin yêu GIANG’S CLOSET!</div>`;
      } else if (tok) {
        formHtml = `<div class="gc-rev-note">🔒 Chỉ khách hàng đã mua và có đơn hàng <strong>Hoàn thành</strong> chứa sản phẩm này mới có thể viết đánh giá.</div>`;
      } else {
        formHtml = `<div class="gc-rev-note">🔒 <a href="/tai-khoan.html?mode=login" style="color:#9f1239;font-weight:600;">Đăng nhập</a> để viết đánh giá nếu bạn đã mua sản phẩm này.</div>`;
      }

      const listHtml = d.reviews.length
        ? d.reviews.map((rv) => `
            <div class="gc-rev-item">
              <div class="gc-rev-top">
                <div><strong>${esc(rv.HoTen)}</strong><span class="gc-verified">✓ Đã mua hàng</span></div>
                <span style="font-size:11.5px;color:#78716c;">${fmtDt(rv.NgayTao)}</span>
              </div>
              <div class="gc-stars" style="font-size:14px;margin-bottom:4px;">${starsStr(rv.SoSao)}</div>
              <div style="color:#292524;line-height:1.5;">${esc(rv.NoiDung)}</div>
              ${rv.PhanHoiShop ? `<div class="gc-shop-rep"><strong>Phản hồi từ GIANG’S CLOSET:</strong> ${esc(rv.PhanHoiShop)}</div>` : ''}
            </div>
          `).join('')
        : '<p style="font-size:13px;color:#78716c;">Chưa có đánh giá nào cho sản phẩm này.</p>';

      container.innerHTML = `
        <div class="gc-rev-wrap">
          <div class="gc-rev-head">
            <h4>Đánh giá từ khách đã mua (${d.totalReviews})</h4>
            <div class="gc-rev-score"><span class="gc-stars">${d.totalReviews ? starsStr(d.avgRating) : '☆☆☆☆☆'}</span> ${d.totalReviews ? `${d.avgRating}/5` : 'Chưa có'}</div>
          </div>
          ${formHtml}
          <div>${listHtml}</div>
        </div>`;

      const form = container.querySelector('[data-rev-form]');
      if (form) {
        const picker = form.querySelector('.gc-star-picker');
        let selected = 5;
        picker.querySelectorAll('span').forEach((s) => {
          s.onclick = () => {
            selected = Number(s.dataset.val);
            picker.querySelectorAll('span').forEach((x) => x.classList.toggle('on', Number(x.dataset.val) <= selected));
          };
        });
        form.onsubmit = async (e) => {
          e.preventDefault();
          const noiDung = form.noiDung.value.trim();
          try {
            const res = await prevFetch(`${API}/products/${encodeURIComponent(maSP)}/reviews`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
              body: JSON.stringify({ soSao: selected, noiDung, maDH: form.dataset.ord })
            });
            const resp = await res.json();
            if (!res.ok) throw new Error(resp.message || 'Gửi đánh giá thất bại');
            alert(resp.message);
            renderReviewsBlock(container, maSP, fixedMaDH);
          } catch (err) {
            alert(err.message);
          }
        };
      }
    } catch (err) {
      container.innerHTML = `<div class="gc-rev-wrap"><p style="color:#b91c1c;font-size:13px;">${esc(err.message)}</p></div>`;
    }
  }

  function injectProductReviewsIntoModal(maSP) {
    const selectors = '#productModal .modal-body, #productModal .modal-content, #productDetailModal .modal-body, .product-modal .modal-body, .product-modal .modal-card, .modal.open .modal-box, .modal.show .modal-content, .modal[style*="flex"] > div, .modal[style*="block"] > div';
    const candidates = Array.from(document.querySelectorAll(selectors)).filter((el) => {
      if (el.closest('#gcOrderRevModal, #gcLoginReqOverlay, #gcChatPanel')) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 260 && rect.height > 180;
    });
    const host = candidates[0];
    if (!host) return;
    let box = host.querySelector('#gcProductReviewsHost');
    if (!box) {
      box = document.createElement('div');
      box.id = 'gcProductReviewsHost';
      host.appendChild(box);
    }
    renderReviewsBlock(box, maSP);
  }

  // Gan nut "⭐ Đánh giá sản phẩm" vao cac don HoanThanh tren thong-tin-ca-nhan.html
  function enhanceProfileOrderReviews() {
    if (!/thong-tin-ca-nhan\.html$/i.test(location.pathname)) return;
    const tok = getCustToken();
    if (!tok) return;

    const attach = () => {
      document.querySelectorAll('.n2s-track-box[data-n2s-track]').forEach((card) => {
        const foot = card.querySelector('.n2s-ord-foot > div:last-child');
        if (!foot || foot.querySelector('[data-open-ord-rev]')) return;
        const retLink = foot.querySelector('a[href*="hoan-hang"]');
        if (!retLink) return; // Chi don HoanThanh moi co link hoan-hang

        const maDH = card.dataset.n2sTrack;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gc-btn sm';
        btn.style.background = '#b45309';
        btn.dataset.openOrdRev = maDH;
        btn.textContent = '⭐ Đánh giá sản phẩm';
        btn.onclick = () => openOrderReviewModal(maDH);
        foot.prepend(btn);
      });
    };

    attach();
    new MutationObserver(attach).observe(document.body, { childList: true, subtree: true });
  }

  async function openOrderReviewModal(maDH) {
    const tok = getCustToken();
    if (!tok) return;
    const old = document.getElementById('gcOrderRevModal');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'gcOrderRevModal';
    ov.innerHTML = `<div class="gc-orev-box"><p style="text-align:center;color:#78716c;">Đang tải sản phẩm trong đơn ${esc(maDH)}...</p></div>`;
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov);

    try {
      const r = await prevFetch(`${API}/customer/me`, { headers: { Authorization: `Bearer ${tok}` } });
      const d = await r.json();
      const ord = (d.orders || []).find((o) => o.MaDH === maDH);
      if (!ord || !ord.items || !ord.items.length) {
        ov.querySelector('.gc-orev-box').innerHTML = `<p>Không tìm thấy sản phẩm trong đơn ${esc(maDH)}.</p>`;
        return;
      }

      // Loc trung MaSP trong cung 1 don
      const uniqueItems = [];
      const seen = new Set();
      for (const it of ord.items) {
        if (!seen.has(it.MaSP)) {
          seen.add(it.MaSP);
          uniqueItems.push(it);
        }
      }

      const box = ov.querySelector('.gc-orev-box');
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;">Đánh Giá Đơn Hàng ${esc(maDH)}</h3>
          <button type="button" id="gcCloseORev" style="border:none;background:none;font-size:24px;cursor:pointer;">&times;</button>
        </div>
        ${uniqueItems.map((it) => `
          <div style="border:1px solid #ece7df;border-radius:10px;padding:12px 14px;margin-bottom:14px;">
            <strong style="font-size:14px;">${esc(it.TenSP)}</strong>
            <div style="font-size:12px;color:#78716c;margin-bottom:6px;">Mã SP: ${esc(it.MaSP)} • ${esc(it.MauSac || '')} / ${esc(it.KichThuoc || '')}</div>
            <div data-orev-sp="${esc(it.MaSP)}"></div>
          </div>
        `).join('')}`;

      box.querySelector('#gcCloseORev').onclick = () => ov.remove();
      uniqueItems.forEach((it) => {
        const host = box.querySelector(`[data-orev-sp="${CSS.escape(it.MaSP)}"]`);
        if (host) renderReviewsBlock(host, it.MaSP, maDH);
      });
    } catch (err) {
      ov.querySelector('.gc-orev-box').innerHTML = `<p style="color:#b91c1c;">${esc(err.message)}</p>`;
    }
  }

  // ============================================================
  // 3. QUY DINH HOAN HANG CHI KHI DON HOAN THANH (hoan-hang.html) (MUC 5)
  // ============================================================
  async function enhanceReturnPage() {
    if (!/hoan-hang\.html$/i.test(location.pathname)) return;
    const form = document.querySelector('form');
    if (!form || document.getElementById('gcReturnPolicyBox')) return;

    const banner = document.createElement('div');
    banner.id = 'gcReturnPolicyBox';
    banner.className = 'gc-ret-policy';
    banner.innerHTML = `
      <div><strong>📌 Điều kiện hoàn / đổi hàng:</strong> Yêu cầu hoàn hàng chỉ được tiếp nhận sau khi <strong>GIANG’S CLOSET</strong> đã bấm xác nhận <strong>Hoàn thành đơn hàng</strong>. Các đơn đang chờ xác nhận, đang giao hoặc đã hủy sẽ không thể gửi yêu cầu hoàn hàng.</div>
      <div id="gcEligibleRetSlot"></div>`;
    form.parentNode.insertBefore(banner, form);

    const tok = getCustToken();
    if (!tok) return;
    try {
      const r = await prevFetch(`${API}/customer/me`, { headers: { Authorization: `Bearer ${tok}` } });
      if (!r.ok) return;
      const d = await r.json();
      const doneOrders = (d.orders || []).filter((o) => o.TrangThaiDH === 'HoanThanh');
      const slot = banner.querySelector('#gcEligibleRetSlot');
      if (!doneOrders.length) {
        slot.innerHTML = `<div style="margin-top:7px;color:#991b1b;">Hiện tài khoản của bạn chưa có đơn hàng nào ở trạng thái <strong>Hoàn thành</strong> đủ điều kiện hoàn/đổi.</div>`;
        return;
      }
      slot.innerHTML = `
        <div class="gc-ret-picker">
          <span style="font-weight:600;">Chọn nhanh đơn đã hoàn thành:</span>
          <select id="gcRetOrderSelect">
            <option value="">-- Chọn đơn hàng (${doneOrders.length} đơn đủ điều kiện) --</option>
            ${doneOrders.map((o) => `<option value="${esc(o.MaDH)}" data-name="${esc(o.HoTenNguoiNhan)}" data-phone="${esc(o.SoDienThoai)}">${esc(o.MaDH)} — ${Number(o.TongTien || 0).toLocaleString('vi-VN')}đ (${fmtDt(o.NgayDat)})</option>`).join('')}
          </select>
        </div>`;

      slot.querySelector('#gcRetOrderSelect').onchange = (e) => {
        const opt = e.target.selectedOptions[0];
        if (!opt || !opt.value) return;
        const setVal = (sel, v) => {
          const inp = form.querySelector(sel);
          if (inp && v) inp.value = v;
        };
        setVal('input[name="maDH"], #maDH, #retOrderCode, input[placeholder*="DH"]', opt.value);
        setVal('input[name="hoTen"], #hoTen, #retName', opt.dataset.name);
        setVal('input[name="soDienThoai"], #soDienThoai, #retPhone', opt.dataset.phone);
      };
    } catch {}
  }

  function boot() {
    buildChatWidget();
    enhanceProfileOrderReviews();
    enhanceReturnPage();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();