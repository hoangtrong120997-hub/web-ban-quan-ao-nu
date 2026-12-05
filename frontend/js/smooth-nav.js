(function () {
  const CACHE_PREFIX = 'n2s_api_cache_v5:';
  const FRESH_MS = 120 * 1000;
  const BG_REFRESH_MS = 35 * 1000;
  const CACHEABLE_API = /\/api\/(storefront|albums(\/[^/?#]+)?|products\/[^/?#]+)$/;

  // Đăng ký Service Worker lưu đệm riêng cho ảnh (0ms khi xem lại)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw-img.js').catch(() => {});
    });
  }

  // Tự động tối ưu link ảnh pos.nvncdn.com sang WebP nhẹ + đúng kích thước
  function toFastWebp(url, width, quality) {
    if (typeof url !== 'string') return url;
    if (!/^https:\/\/pos\.nvncdn\.com\//i.test(url)) return url;
    return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width}&q=${quality}&output=webp&we`;
  }

  function optimizePayload(data) {
    if (Array.isArray(data)) return data.map(optimizePayload);
    if (!data || typeof data !== 'object') return data;

    const out = {};
    for (const [k, v] of Object.entries(data)) {
      if (k === 'AnhBanner' && typeof v === 'string') {
        out[k] = toFastWebp(v, 1920, 82);
      } else if ((k === 'AnhChinh' || k === 'AnhPhu') && typeof v === 'string') {
        out[k] = toFastWebp(v, 560, 78);
      } else if (k === 'AnhGallery') {
        if (Array.isArray(v)) {
          out[k] = v.map((u) => toFastWebp(u, 840, 80));
        } else if (typeof v === 'string' && v.trim().startsWith('[')) {
          try {
            const arr = JSON.parse(v);
            out[k] = Array.isArray(arr)
              ? JSON.stringify(arr.map((u) => toFastWebp(u, 840, 80)))
              : v;
          } catch {
            out[k] = v;
          }
        } else {
          out[k] = v;
        }
      } else if (/^Anh/i.test(k) && typeof v === 'string') {
        out[k] = toFastWebp(v, 720, 78);
      } else if (v && typeof v === 'object') {
        out[k] = optimizePayload(v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  // Tự động hồi về ảnh gốc pos.nvncdn.com nếu proxy gặp sự cố (chống vỡ ảnh 100%)
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || img.dataset.n2sFallback) return;
    const src = img.getAttribute('src') || '';
    if (src.startsWith('https://wsrv.nl/')) {
      try {
        const orig = new URL(src).searchParams.get('url');
        if (orig) {
          img.dataset.n2sFallback = '1';
          img.src = orig;
        }
      } catch {}
    }
  }, true);

  // Tải ưu tiên ảnh Hero đầu tiên ngay khi có dữ liệu storefront
  function preloadHeroFromText(jsonText) {
    try {
      const m = jsonText.match(/"AnhBanner"\s*:\s*"(https:\/\/[^"]+)"/);
      if (m && m[1]) {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = m[1];
        link.setAttribute('fetchpriority', 'high');
        document.head.appendChild(link);
      }
    } catch {}
  }

  const nativeFetch = window.fetch.bind(window);
  const inflight = new Map();
  const prefetchedPages = new Set();

  function makeJsonResponse(body) {
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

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
          .filter((k) => k.startsWith('n2s_api_cache_'))
          .forEach((k) => sessionStorage.removeItem(k));
        sessionStorage.setItem(CACHE_PREFIX + url, JSON.stringify({ ts: Date.now(), body: text }));
      } catch {}
    }
  }

  function fetchAndStore(url) {
    if (inflight.has(url)) {
      return inflight.get(url).then((body) => makeJsonResponse(body));
    }
    const p = nativeFetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const rawText = await res.text();
        let finalText = rawText;
        try {
          finalText = JSON.stringify(optimizePayload(JSON.parse(rawText)));
        } catch {}
        setCached(url, finalText);
        if (url.endsWith('/api/storefront')) preloadHeroFromText(finalText);
        inflight.delete(url);
        return finalText;
      })
      .catch((err) => {
        inflight.delete(url);
        throw err;
      });
    inflight.set(url, p);
    return p.then((body) => makeJsonResponse(body));
  }

  window.fetch = function (input, init) {
    const method = (init && init.method ? init.method : 'GET').toUpperCase();
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');

    if (method === 'GET' && CACHEABLE_API.test(urlStr)) {
      const cached = getCached(urlStr);
      if (cached && Date.now() - cached.ts < FRESH_MS) {
        if (Date.now() - cached.ts > BG_REFRESH_MS) {
          fetchAndStore(urlStr).catch(() => {});
        }
        return Promise.resolve(makeJsonResponse(cached.body));
      }
      return fetchAndStore(urlStr);
    }
    return nativeFetch(input, init);
  };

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

  // Tạm dừng animation khi đang cuộn chuột để giữ 60fps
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

  // Phân luồng ưu tiên ảnh: Hero đầu tiên tải ngay (high), ảnh dưới tải lười (lazy + async)
  let heroPrioritySet = false;
  function optimizeImgElement(img) {
    if (!img || img.tagName !== 'IMG') return;
    if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');

    const isHero = !!img.closest('.hero');
    if (isHero && !heroPrioritySet) {
      heroPrioritySet = true;
      img.setAttribute('fetchpriority', 'high');
      img.setAttribute('loading', 'eager');
    } else if (!img.hasAttribute('loading')) {
      img.setAttribute('loading', 'lazy');
    }
  }

  document.querySelectorAll('img').forEach(optimizeImgElement);

  new MutationObserver((muts) => {
    for (const m of muts) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1) {
          if (n.tagName === 'IMG') {
            optimizeImgElement(n);
          } else if (n.querySelectorAll) {
            n.querySelectorAll('img').forEach(optimizeImgElement);
          }
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();