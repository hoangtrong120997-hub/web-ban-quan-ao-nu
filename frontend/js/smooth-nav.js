(function () {
  const CACHE_PREFIX = 'n2s_api_cache_v2:';
  const FRESH_MS = 120 * 1000;
  const BG_REFRESH_MS = 35 * 1000;
  const CACHEABLE_API = /\/api\/(storefront|albums(\/[^/?#]+)?|products\/[^/?#]+)$/;

  const nativeFetch = window.fetch.bind(window);
  const inflight = new Map();
  const prefetchedPages = new Set();

  function getCached(url) {
    try {
      const raw = sessionStorage.getItem(CACHE_PREFIX + url);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setCached(url, text) {
    try {
      sessionStorage.setItem(CACHE_PREFIX + url, JSON.stringify({ ts: Date.now(), body: text }));
    } catch {
      try {
        Object.keys(sessionStorage)
          .filter((k) => k.startsWith(CACHE_PREFIX))
          .forEach((k) => sessionStorage.removeItem(k));
        sessionStorage.setItem(CACHE_PREFIX + url, JSON.stringify({ ts: Date.now(), body: text }));
      } catch {}
    }
  }

  function fetchAndStore(url) {
    if (inflight.has(url)) return inflight.get(url);
    const p = nativeFetch(url)
      .then(async (res) => {
        if (res.ok) {
          const text = await res.clone().text();
          setCached(url, text);
        }
        inflight.delete(url);
        return res;
      })
      .catch((err) => {
        inflight.delete(url);
        throw err;
      });
    inflight.set(url, p);
    return p;
  }

  // Cache API đọc dữ liệu (không đụng đơn hàng / đăng nhập / admin)
  window.fetch = function (input, init) {
    const method = (init && init.method ? init.method : 'GET').toUpperCase();
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');

    if (method === 'GET' && CACHEABLE_API.test(urlStr)) {
      const cached = getCached(urlStr);
      if (cached && Date.now() - cached.ts < FRESH_MS) {
        if (Date.now() - cached.ts > BG_REFRESH_MS) {
          fetchAndStore(urlStr).catch(() => {});
        }
        return Promise.resolve(
          new Response(cached.body, {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          })
        );
      }
      return fetchAndStore(urlStr);
    }
    return nativeFetch(input, init);
  };

  // Chỉ prefetch khi chuột dừng trên link >= 120ms (chống bắn request hàng loạt khi lướt chuột)
  let hoverTimer = null;
  function prefetchTarget(rawHref) {
    if (!rawHref || prefetchedPages.size >= 6) return;
    let url;
    try {
      url = new URL(rawHref, window.location.origin);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin || url.pathname.startsWith('/admin')) return;

    const pageKey = url.pathname + url.search;
    if (!prefetchedPages.has(pageKey)) {
      prefetchedPages.add(pageKey);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = pageKey;
      document.head.appendChild(link);
    }

    if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/sale.html') {
      const apiUrl = window.location.origin + '/api/storefront';
      if (!getCached(apiUrl)) fetchAndStore(apiUrl).catch(() => {});
    } else if (url.pathname === '/album.html') {
      const id = url.searchParams.get('id') || 'BST_01';
      const apiUrl = `${window.location.origin}/api/albums/${encodeURIComponent(id)}`;
      if (!getCached(apiUrl)) fetchAndStore(apiUrl).catch(() => {});
    }
  }

  function extractTarget(el) {
    if (!el || !el.closest) return null;
    const a = el.closest('a[href]');
    if (a) {
      const href = a.getAttribute('href') || '';
      if (href && !href.startsWith('#') && !href.startsWith('javascript:') && !href.startsWith('tel:') && !href.startsWith('mailto:')) {
        return href;
      }
    }
    const clickable = el.closest('[onclick*="window.location.href"]');
    if (clickable) {
      const m = (clickable.getAttribute('onclick') || '').match(/window\.location\.href\s*=\s*['"]([^'"]+)['"]/);
      if (m) return m[1];
    }
    return null;
  }

  document.addEventListener('mouseover', (e) => {
    const target = extractTarget(e.target);
    clearTimeout(hoverTimer);
    if (target) {
      hoverTimer = setTimeout(() => prefetchTarget(target), 120);
    }
  }, { passive: true });

  document.addEventListener('mouseout', () => {
    clearTimeout(hoverTimer);
  }, { passive: true });

  // Tạm dừng animation trang trí khi đang cuộn chuột để không tụt FPS
  let scrollTimer = null;
  window.addEventListener('scroll', () => {
    if (!document.body.classList.contains('n2s-scrolling')) {
      document.body.classList.add('n2s-scrolling');
    }
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      document.body.classList.remove('n2s-scrolling');
    }, 140);
  }, { passive: true });

  // Thanh loading mảnh khi bấm chuyển trang
  const bar = document.createElement('div');
  bar.id = 'n2sTopBarLoader';
  document.body.appendChild(bar);

  document.addEventListener('click', (e) => {
    const target = extractTarget(e.target);
    if (!target) return;
    try {
      const u = new URL(target, window.location.origin);
      if (u.origin === window.location.origin && (u.pathname !== window.location.pathname || u.search !== window.location.search)) {
        bar.classList.add('active');
        bar.style.width = '75%';
      }
    } catch {}
  }, { passive: true });

  window.addEventListener('pageshow', () => {
    bar.classList.remove('active');
    bar.style.width = '0';
  });

  // Tự động gắn loading="lazy" + decoding="async" cho ảnh nằm ngoài khung đầu tiên
  function optimizeImgs(root) {
    (root || document).querySelectorAll('img').forEach((img, idx) => {
      if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
      if (!img.hasAttribute('loading') && !img.closest('.hero') && idx > 2) {
        img.setAttribute('loading', 'lazy');
      }
    });
  }
  optimizeImgs(document);

  // Giảm bớt số lượng bông tuyết DOM nếu vượt quá 14 bông để nhẹ CPU
  function trimSnowflakes() {
    const flakes = document.querySelectorAll('.snowflake, .xmas-snowflake, [class*="snowflake"]');
    if (flakes.length > 14) {
      for (let i = 14; i < flakes.length; i++) {
        flakes[i].remove();
      }
    }
  }
  setTimeout(trimSnowflakes, 600);

  // Nút bật/tắt nhanh Chế độ Siêu Mượt (tắt hiệu ứng Noel)
  const LITE_KEY = 'n2s_lite_mode';
  const btn = document.createElement('button');
  btn.id = 'n2sPerfToggle';
  btn.type = 'button';

  function applyLiteMode(isLite) {
    document.body.classList.toggle('n2s-lite-mode', isLite);
    btn.textContent = isLite ? '❄️ Bật hiệu ứng Noel' : '⚡ Tắt hiệu ứng Noel';
    try { localStorage.setItem(LITE_KEY, isLite ? '1' : '0'); } catch {}
  }

  let savedLite = false;
  try { savedLite = localStorage.getItem(LITE_KEY) === '1'; } catch {}
  applyLiteMode(savedLite);

  btn.addEventListener('click', () => {
    applyLiteMode(!document.body.classList.contains('n2s-lite-mode'));
  });
  document.body.appendChild(btn);

  new MutationObserver((muts) => {
    for (const m of muts) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1) {
          if (n.tagName === 'IMG') {
            if (!n.hasAttribute('decoding')) n.setAttribute('decoding', 'async');
            if (!n.hasAttribute('loading') && !n.closest('.hero')) n.setAttribute('loading', 'lazy');
          } else if (n.querySelectorAll) {
            optimizeImgs(n);
          }
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();