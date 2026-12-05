(function () {
  if (window.__gcStoreLocationsLoaded) return;
  window.__gcStoreLocationsLoaded = true;

  const COMPANY_NAME = 'CÔNG TY CỔ PHẦN THƯƠNG MẠI HT STORE VIỆT NAM';
  const HOTLINE = '0369 092 148';

  const STORES = [
    {
      code: 'CS1',
      name: 'Cơ sở 1 — Cơ sở chính GIANG’S CLOSET',
      isMain: true,
      district: 'Đống Đa',
      address: 'Số 128, Ngõ 404 Đường Láng Hạ, Phường Láng Hạ, Quận Đống Đa, Hà Nội',
      mapQuery: 'Ngõ 404 Đường Láng Hạ, Phường Láng Hạ, Quận Đống Đa, Hà Nội',
      hours: '08:30 – 22:00 (Hàng ngày)'
    },
    {
      code: 'CS2',
      name: 'Cơ sở 2 — GIANG’S CLOSET Smart City',
      isMain: false,
      district: 'Nam Từ Liêm',
      address: 'Toà I4 Imperia Smart City, Phường Tây Mỗ, Quận Nam Từ Liêm, Hà Nội',
      mapQuery: 'Imperia Smart City, Phường Tây Mỗ, Quận Nam Từ Liêm, Hà Nội',
      hours: '08:30 – 22:00 (Hàng ngày)'
    },
    {
      code: 'CS3',
      name: 'Cơ sở 3 — GIANG’S CLOSET Điện Biên Phủ',
      isMain: false,
      district: 'Ba Đình',
      address: '68 Điện Biên Phủ, Quận Ba Đình, Hà Nội',
      mapQuery: '68 Điện Biên Phủ, Quận Ba Đình, Hà Nội',
      hours: '08:30 – 22:00 (Hàng ngày)'
    },
    {
      code: 'CS4',
      name: 'Cơ sở 4 — GIANG’S CLOSET Thái Hà',
      isMain: false,
      district: 'Đống Đa',
      address: '182 Phố Thái Hà, Quận Đống Đa, Hà Nội',
      mapQuery: '182 Phố Thái Hà, Quận Đống Đa, Hà Nội',
      hours: '08:30 – 22:00 (Hàng ngày)'
    },
    {
      code: 'CS5',
      name: 'Cơ sở 5 — GIANG’S CLOSET Aeon Mall Hà Đông',
      isMain: false,
      district: 'Hà Đông',
      address: 'Tầng 2, TTTM Aeon Mall Hà Đông',
      mapQuery: 'TTTM Aeon Mall Hà Đông, Hà Nội',
      hours: '09:00 – 22:00 (Hàng ngày)'
    }
  ];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  // ---------------- STYLES ----------------
  const style = document.createElement('style');
  style.id = 'gc-store-locations-style';
  style.textContent = `
    #gcStoresOverlay {
      position: fixed; inset: 0; z-index: 100000;
      background: rgba(17, 15, 13, 0.62); backdrop-filter: blur(3px);
      display: flex; align-items: center; justify-content: center;
      padding: 18px; font-family: 'Be Vietnam Pro', sans-serif; color: #1c1917;
    }
    .gc-st-modal {
      background: #fff; width: 100%; max-width: 820px; max-height: 88vh;
      border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3); border: 1px solid #e7e2da;
    }
    .gc-st-head {
      background: linear-gradient(135deg, #1c1917 0%, #3b261d 100%);
      color: #fff; padding: 20px 24px; position: relative;
    }
    .gc-st-head h2 {
      margin: 0 0 6px; font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 28px; font-weight: 700; letter-spacing: 0.6px; color: #fff;
    }
    .gc-st-company {
      display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap;
      font-size: 12px; color: #fde68a; background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(253, 230, 138, 0.35); border-radius: 999px;
      padding: 4px 12px; margin-top: 2px;
    }
    .gc-st-close {
      position: absolute; top: 14px; right: 16px; width: 34px; height: 34px;
      border-radius: 50%; border: 1px solid rgba(255,255,255,0.25);
      background: rgba(255,255,255,0.1); color: #fff; font-size: 20px;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      line-height: 1; transition: background .15s;
    }
    .gc-st-close:hover { background: rgba(255,255,255,0.25); }

    .gc-st-filters {
      padding: 12px 24px; background: #faf8f5; border-bottom: 1px solid #ece7df;
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .gc-st-chip {
      padding: 6px 13px; border-radius: 999px; border: 1px solid #d6d3d1;
      background: #fff; color: #44403c; font-size: 12.5px; font-weight: 600;
      cursor: pointer; font-family: inherit; transition: all .15s;
    }
    .gc-st-chip:hover { border-color: #1c1917; color: #1c1917; }
    .gc-st-chip.active { background: #1c1917; color: #fff; border-color: #1c1917; }

    .gc-st-body {
      padding: 18px 24px; overflow-y: auto; display: grid; gap: 13px;
      background: #fff;
    }
    .gc-st-card {
      border: 1px solid #e7e2da; border-radius: 12px; padding: 15px 18px;
      background: #faf8f5; display: flex; justify-content: space-between;
      align-items: flex-start; gap: 14px; flex-wrap: wrap;
      transition: border-color .16s, box-shadow .16s;
    }
    .gc-st-card:hover { border-color: #b48f64; box-shadow: 0 6px 18px rgba(28,25,23,0.06); }
    .gc-st-card.main { background: linear-gradient(180deg, #fffdf9 0%, #faf4eb 100%); border-color: #d6b68a; }
    .gc-st-info { flex: 1; min-width: 240px; }
    .gc-st-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
    .gc-st-code {
      display: inline-block; padding: 2px 9px; border-radius: 6px;
      background: #1c1917; color: #fff; font-size: 11.5px; font-weight: 700;
    }
    .gc-st-card.main .gc-st-code { background: #9f1239; }
    .gc-st-badge {
      display: inline-block; padding: 2px 9px; border-radius: 999px;
      background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 700;
    }
    .gc-st-title { font-size: 15px; font-weight: 700; color: #1c1917; }
    .gc-st-addr { font-size: 13.5px; color: #292524; line-height: 1.5; margin: 4px 0; }
    .gc-st-meta { font-size: 12px; color: #78716c; display: flex; gap: 14px; flex-wrap: wrap; margin-top: 6px; }
    .gc-st-owner { font-size: 11.5px; color: #57534e; margin-top: 6px; font-weight: 500; }

    .gc-st-actions { display: flex; flex-direction: column; gap: 7px; flex-shrink: 0; }
    @media (max-width: 600px) { .gc-st-actions { flex-direction: row; width: 100%; } .gc-st-actions > * { flex: 1; } }
    .gc-st-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      padding: 8px 13px; border-radius: 8px; font-size: 12px; font-weight: 600;
      text-decoration: none; cursor: pointer; font-family: inherit; white-space: nowrap;
      border: 1.3px solid #1c1917; transition: all .15s;
    }
    .gc-st-btn.map { background: #1c1917; color: #fff; }
    .gc-st-btn.map:hover { background: #9f1239; border-color: #9f1239; }
    .gc-st-btn.copy { background: #fff; color: #1c1917; }
    .gc-st-btn.copy:hover { background: #f5f2ec; }

    .gc-st-foot {
      padding: 12px 24px; background: #1c1917; color: #e7e5e4;
      font-size: 12px; line-height: 1.5; text-align: center;
    }
    .gc-st-foot strong { color: #fde68a; }

    .gc-footer-company-note {
      width: 100%;
      flex: 0 0 100%;
      margin: 14px auto 0;
      padding: 14px 190px 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      text-align: center;
      font-size: 12.5px;
      color: #d6d3d1;
      line-height: 1.6;
      letter-spacing: 0.2px;
      box-sizing: border-box;
    }
    .gc-footer-company-note strong { color: #fde68a; font-weight: 600; }
    .gc-footer-company-note .gc-fnote-btn {
      display: inline-block;
      margin-left: 8px;
      color: #ffffff;
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
      font-weight: 500;
    }
    .gc-footer-company-note .gc-fnote-btn:hover { color: #fde68a; }
    @media (max-width: 960px) {
      .gc-footer-company-note {
        padding: 12px 16px 68px;
        font-size: 12px;
      }
    }
    .gc-store-trigger { cursor: pointer; transition: color .15s; }
    .gc-store-trigger:hover { color: #fde68a !important; text-decoration: underline; }
  `;
  document.head.appendChild(style);

  // ---------------- OPEN MODAL ----------------
  function openStoreModal() {
    if (document.getElementById('gcStoresOverlay')) return;
    let activeDistrict = 'ALL';
    const districts = ['ALL', ...Array.from(new Set(STORES.map((s) => s.district)))];

    const ov = document.createElement('div');
    ov.id = 'gcStoresOverlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `
      <div class="gc-st-modal">
        <div class="gc-st-head">
          <button class="gc-st-close" type="button" aria-label="Đóng">&times;</button>
          <h2>Hệ Thống Cửa Hàng GIANG’S CLOSET</h2>
          <div class="gc-st-company">🏢 Đơn vị quản lý: <strong>${esc(COMPANY_NAME)}</strong></div>
        </div>
        <div class="gc-st-filters" id="gcStFilters">
          ${districts.map((d) => {
            const count = d === 'ALL' ? STORES.length : STORES.filter((x) => x.district === d).length;
            return `<button type="button" class="gc-st-chip ${d === 'ALL' ? 'active' : ''}" data-dist="${esc(d)}">${d === 'ALL' ? 'Tất cả cơ sở' : 'Quận ' + esc(d)} (${count})</button>`;
          }).join('')}
        </div>
        <div class="gc-st-body" id="gcStList"></div>
        <div class="gc-st-foot">
          Thương hiệu <strong>GIANG’S CLOSET</strong> (cơ sở chính &amp; toàn bộ 5 cơ sở trên) đều thuộc quyền quản lý trực tiếp của <strong>${esc(COMPANY_NAME)}</strong> • Hotline: <strong>${HOTLINE}</strong>
        </div>
      </div>`;

    const close = () => {
      ov.remove();
      document.removeEventListener('keydown', onEsc);
    };
    const onEsc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onEsc);

    ov.querySelector('.gc-st-close').onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(); };

    const renderList = () => {
      const list = activeDistrict === 'ALL' ? STORES : STORES.filter((s) => s.district === activeDistrict);
      const wrap = ov.querySelector('#gcStList');
      wrap.innerHTML = list.map((s) => {
        const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.mapQuery || s.address);
        return `
          <div class="gc-st-card ${s.isMain ? 'main' : ''}">
            <div class="gc-st-info">
              <div class="gc-st-top">
                <span class="gc-st-code">${esc(s.code)}</span>
                <span class="gc-st-title">${esc(s.name)}</span>
                ${s.isMain ? '<span class="gc-st-badge">★ Trụ sở chính</span>' : ''}
              </div>
              <div class="gc-st-addr">📍 ${esc(s.address)}</div>
              <div class="gc-st-meta">
                <span>🕒 ${esc(s.hours)}</span>
                <span>📞 ${HOTLINE}</span>
              </div>
              <div class="gc-st-owner">🏢 Quản lý bởi: <strong>${esc(COMPANY_NAME)}</strong></div>
            </div>
            <div class="gc-st-actions">
              <a class="gc-st-btn map" href="${mapUrl}" target="_blank" rel="noopener noreferrer">🗺 Xem bản đồ ↗</a>
              <button type="button" class="gc-st-btn copy" data-copy-addr="${esc(s.address)}">📋 Sao chép địa chỉ</button>
            </div>
          </div>`;
      }).join('');

      wrap.querySelectorAll('[data-copy-addr]').forEach((btn) => {
        btn.onclick = async () => {
          const text = btn.dataset.copyAddr;
          try {
            await navigator.clipboard.writeText(text);
          } catch {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          const orig = btn.textContent;
          btn.textContent = '✓ Đã sao chép';
          setTimeout(() => { btn.textContent = orig; }, 1600);
        };
      });
    };

    ov.querySelectorAll('.gc-st-chip').forEach((chip) => {
      chip.onclick = () => {
        activeDistrict = chip.dataset.dist;
        ov.querySelectorAll('.gc-st-chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderList();
      };
    });

    renderList();
    document.body.appendChild(ov);
  }
  window.openStoreLocationsModal = openStoreModal;

  // ---------------- BAT SU KIEN BAM "HE THONG CUA HANG" & GAN TEN CONG TY O FOOTER ----------------
  function isStoreTrigger(el) {
    if (!el || el.closest('#gcStoresOverlay')) return false;
    const node = el.closest('a, button, li, span, p, div');
    if (!node) return false;
    const txt = (node.textContent || '').trim().toLowerCase();
    return txt === 'hệ thống cửa hàng' || txt === 'he thong cua hang';
  }

  document.addEventListener('click', (e) => {
    if (isStoreTrigger(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      openStoreModal();
    }
  }, true);

  function decorateFooter() {
    // Lam noi bat muc "He thong cua hang" co con tro tay khi di chuot vao
    document.querySelectorAll('footer a, footer li, footer button, .site-footer a, .site-footer li').forEach((el) => {
      const txt = (el.textContent || '').trim().toLowerCase();
      if (txt === 'hệ thống cửa hàng') {
        el.classList.add('gc-store-trigger');
        el.title = 'Xem danh sách 5 cơ sở GIANG’S CLOSET';
      }
    });

    // Bo sung dong xac nhan don vi quan ly vao footer (khong trung lap)
        const footer = document.querySelector('footer, .site-footer');
    if (footer && !footer.querySelector('.gc-footer-company-note')) {
      const note = document.createElement('div');
      note.className = 'gc-footer-company-note';
      note.innerHTML = `Cơ sở chính <strong>GIANG’S CLOSET</strong> &amp; toàn bộ hệ thống cửa hàng thuộc quản lý của <strong>${esc(COMPANY_NAME)}</strong>. <span class="gc-fnote-btn" role="button" tabindex="0">Xem 5 cơ sở ↗</span>`;
      note.querySelector('.gc-fnote-btn').onclick = openStoreModal;
      footer.appendChild(note);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorateFooter);
  else decorateFooter();
})();