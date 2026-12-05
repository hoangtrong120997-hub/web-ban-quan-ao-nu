(function () {
  if (window.__n2sXmasLiteLoaded) return;
  window.__n2sXmasLiteLoaded = true;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  const wishes = [
    'Ho ho ho! Chúc nàng luôn xinh ✨',
    'Giáng Sinh an lành & ấm áp nhé 🎁',
    'Quà xinh đang bay tới nè ❄️',
    'Chúc mùa lễ thật rạng rỡ nhé 🎄'
  ];

  const miniSantaIcon = `
    <svg width="26" height="26" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="20" r="11" fill="#fed7aa"/>
      <path d="M8 21c0 6 4.5 11 10 11s10-5 10-11c-2.5 2-5.5 2.5-10 2.5S10.5 23 8 21z" fill="#fff"/>
      <circle cx="14" cy="19" r="1.5" fill="#1e293b"/>
      <circle cx="22" cy="19" r="1.5" fill="#1e293b"/>
      <ellipse cx="11.5" cy="21.5" rx="2" ry="1.2" fill="#fb7185" opacity="0.65"/>
      <ellipse cx="24.5" cy="21.5" rx="2" ry="1.2" fill="#fb7185" opacity="0.65"/>
      <circle cx="18" cy="21" r="1.6" fill="#f87171"/>
      <path d="M8 15Q18 3 28 15Z" fill="#e11d48"/>
      <rect x="6.5" y="13.5" width="23" height="4.2" rx="2.1" fill="#fff"/>
      <circle cx="28.5" cy="9.5" r="3" fill="#fff"/>
    </svg>`;

  const cuteSleighSvg = `
    <svg width="210" height="88" viewBox="0 0 230 96" aria-hidden="true">
      <!-- Sao lấp lánh nhẹ phía sau -->
      <g class="n2s-twinkle" fill="#fde047">
        <path d="M12 24l1.5 3.5L17 29l-3.5 1.5L12 34l-1.5-3.5L7 29l3.5-1.5z"/>
        <circle cx="6" cy="46" r="2" opacity="0.8"/>
        <circle cx="18" cy="54" r="1.6" opacity="0.7"/>
      </g>

      <!-- Thanh trượt vàng của xe -->
      <path d="M22 82 Q13 82 15 74 M22 82 L108 82 Q118 82 120 72" stroke="#f59e0b" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <line x1="40" y1="70" x2="40" y2="82" stroke="#d97706" stroke-width="2.6"/>
      <line x1="94" y1="70" x2="94" y2="82" stroke="#d97706" stroke-width="2.6"/>

      <!-- Hộp quà pastel phía sau xe -->
      <g>
        <rect x="31" y="40" width="16" height="16" rx="3" fill="#6ee7b7"/>
        <rect x="37.5" y="40" width="3" height="16" fill="#fb7185"/>
        <rect x="31" y="46.5" width="16" height="3" fill="#fb7185"/>
        <rect x="44" y="36" width="14" height="18" rx="3" fill="#fde047"/>
        <rect x="49.5" y="36" width="3" height="18" fill="#ef4444"/>
      </g>

      <!-- Ông Già Noel Chibi -->
      <g>
        <ellipse cx="75" cy="54" rx="16" ry="13" fill="#dc2626"/>
        <rect x="72" y="46" width="6" height="14" rx="3" fill="#fff"/>
        <!-- Tay vẫy dễ thương -->
        <ellipse cx="92" cy="46" rx="6" ry="3.5" transform="rotate(-28 92 46)" fill="#dc2626"/>
        <circle cx="96" cy="43" r="3.4" fill="#fff"/>
        <!-- Mặt tròn má hồng -->
        <circle cx="75" cy="34" r="13" fill="#fed7aa"/>
        <!-- Râu trắng bông xù -->
        <circle cx="68" cy="42" r="5.5" fill="#fff"/>
        <circle cx="75" cy="45" r="6.8" fill="#fff"/>
        <circle cx="82" cy="42" r="5.5" fill="#fff"/>
        <!-- Mắt long lanh + má hồng + mũi tròn -->
        <circle cx="70.5" cy="32" r="2.1" fill="#1e293b"/>
        <circle cx="71.2" cy="31.2" r="0.7" fill="#fff"/>
        <circle cx="79.5" cy="32" r="2.1" fill="#1e293b"/>
        <circle cx="80.2" cy="31.2" r="0.7" fill="#fff"/>
        <ellipse cx="66.5" cy="35.5" rx="2.7" ry="1.6" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="83.5" cy="35.5" rx="2.7" ry="1.6" fill="#fb7185" opacity="0.65"/>
        <circle cx="75" cy="35" r="1.9" fill="#f87171"/>
        <path d="M72.5 38 Q75 40.5 77.5 38" stroke="#7c2d12" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <!-- Mũ đỏ chóp bông -->
        <path d="M62 27 Q73 10 88 26 Q74 22 62 27 Z" fill="#e11d48"/>
        <path d="M65 21 Q56 17 53 24" stroke="#e11d48" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <rect x="60.5" y="23.5" width="29" height="5.5" rx="2.8" fill="#fff"/>
        <circle cx="52" cy="25" r="4" fill="#fff"/>
      </g>

      <!-- Thân xe trượt tuyết đỏ viền vàng -->
      <path d="M24 51 C26 69 38 73 52 73 L98 73 C110 73 116 63 116 53 C108 53 102 59 94 59 L44 59 C34 59 30 51 24 51 Z" fill="#e11d48" stroke="#fde047" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="74" cy="66" r="2.5" fill="#fde047"/>
      <circle cx="54" cy="66" r="2" fill="#fde047" opacity="0.85"/>
      <circle cx="94" cy="66" r="2" fill="#fde047" opacity="0.85"/>

      <!-- Dây cương vàng -->
      <path d="M115 57 Q136 65 158 54" stroke="#fbbf24" stroke-width="1.8" fill="none" stroke-linecap="round"/>

      <!-- Tuần lộc Rudolf Chibi -->
      <g>
        <!-- Chân đang bay nhảy -->
        <path d="M164 65 L155 76" stroke="#92400e" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M170 67 L166 78" stroke="#78350f" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M185 65 L197 73" stroke="#92400e" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M182 67 L191 77" stroke="#78350f" stroke-width="4.2" stroke-linecap="round"/>
        <!-- Thân tròn + đuôi bông -->
        <circle cx="156" cy="54" r="4.2" fill="#fef3c7"/>
        <ellipse cx="174" cy="58" rx="17" ry="11" fill="#c68642"/>
        <ellipse cx="175" cy="61.5" rx="10" ry="5.5" fill="#fde68a" opacity="0.72"/>
        <!-- Khăn quàng đỏ + chuông vàng -->
        <path d="M181 48 Q188 53 194 49" stroke="#ef4444" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="189" cy="54.5" r="3" fill="#facc15"/>
        <!-- Gạc tuần lộc -->
        <path d="M187 29 L184 18 M185.5 23 L179 21 M195 29 L198 18 M196.5 23 L203 21" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/>
        <!-- Tai + đầu tròn -->
        <ellipse cx="181" cy="34" rx="4.5" ry="2.6" transform="rotate(-25 181 34)" fill="#c68642"/>
        <circle cx="192" cy="40" r="11.5" fill="#c68642"/>
        <ellipse cx="201" cy="43" rx="6" ry="4.5" fill="#f3d0a4"/>
        <!-- Mắt tròn + má hồng + mũi đỏ Rudolf -->
        <circle cx="194.5" cy="38" r="2.2" fill="#1e293b"/>
        <circle cx="195.2" cy="37.2" r="0.8" fill="#fff"/>
        <ellipse cx="191.5" cy="43.5" rx="2.6" ry="1.5" fill="#fb7185" opacity="0.6"/>
        <path d="M197 45.8 Q199.5 47.6 202 45.5" stroke="#7c2d12" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <circle cx="206.5" cy="42" r="3.8" fill="#ef4444"/>
        <circle cx="207.5" cy="40.8" r="1.1" fill="#fff"/>
      </g>
    </svg>`;

  const style = document.createElement('style');
  style.id = 'n2s-xmas-lite-style';
  style.textContent = `
    #n2sXmasLights {
      position: fixed; top: 0; left: 0; right: 0; height: 18px;
      display: flex; justify-content: space-around; align-items: flex-start;
      pointer-events: none; z-index: 9990; overflow: hidden;
    }
    #n2sXmasLights span {
      width: 8px; height: 11px; border-radius: 50%; margin-top: 3px;
      background: var(--c); opacity: 0.9;
      animation: n2sBlink 2.2s ease-in-out infinite alternate;
      animation-delay: var(--d);
    }
    @keyframes n2sBlink { from { opacity: 0.35; } to { opacity: 1; } }
    body.n2s-scrolling #n2sXmasLights span { animation-play-state: paused; }

    #n2sSnowCanvas {
      position: fixed; inset: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 9988;
    }

    #n2sSantaBtn {
      position: fixed; left: 14px; bottom: 16px; z-index: 9992;
      display: inline-flex; align-items: center; gap: 8px;
      background: #fff9f5; color: #7f1d1d;
      border: 1.5px solid #fecdd3; border-radius: 999px;
      padding: 5px 14px 5px 7px; cursor: pointer; text-align: left;
      font-family: inherit; line-height: 1.2;
      box-shadow: 0 4px 14px rgba(159, 18, 57, 0.14);
      transition: transform 180ms ease;
    }
    #n2sSantaBtn:hover { transform: translateY(-2px); }
    #n2sSantaBtn small { display: block; font-size: 9px; letter-spacing: 0.6px; color: #e11d48; font-weight: 700; }
    #n2sSantaBtn b { font-size: 12px; font-weight: 700; color: #292524; }

    .n2s-sleigh-wrap {
      position: fixed; top: 96px; left: 0; z-index: 9995;
      pointer-events: none;
      animation: n2sFlyAcross 10.5s linear forwards;
    }
    .n2s-sleigh-bob {
      display: inline-flex; flex-direction: row; align-items: center; gap: 6px;
      animation: n2sBob 1.5s ease-in-out infinite alternate;
    }
    .n2s-santa-bubble {
      position: relative;
      background: rgba(255, 255, 255, 0.96); color: #9f1239;
      font-size: 13px; font-weight: 700; letter-spacing: 0.2px;
      padding: 7px 14px; border-radius: 999px; white-space: nowrap;
      border: 1.5px solid #fda4af;
      box-shadow: 0 4px 14px rgba(159, 18, 57, 0.16);
    }
    .n2s-santa-bubble::after {
      content: ''; position: absolute; right: -10px; top: 50%;
      width: 10px; height: 2px; background: #fbbf24;
      transform: translateY(-50%);
    }
    .n2s-twinkle { animation: n2sBlink 0.7s ease-in-out infinite alternate; }

    @keyframes n2sFlyAcross {
      from { transform: translate3d(-520px, 0, 0); }
      to { transform: translate3d(calc(100vw + 80px), 10px, 0); }
    }
    @keyframes n2sBob {
      from { transform: translate3d(0, -6px, 0); }
      to { transform: translate3d(0, 6px, 0); }
    }
  `;
  document.head.appendChild(style);

  // 1. Dây đèn Noel nhẹ
  const lights = document.createElement('div');
  lights.id = 'n2sXmasLights';
  const colors = ['#ef4444', '#22c55e', '#facc15', '#38bdf8'];
  const bulbCount = isMobile ? 12 : 22;
  for (let i = 0; i < bulbCount; i++) {
    const b = document.createElement('span');
    b.style.setProperty('--c', colors[i % colors.length]);
    b.style.setProperty('--d', ((i % 4) * 0.45) + 's');
    lights.appendChild(b);
  }
  document.body.appendChild(lights);

  // 2. Nút gọi Ông Già Noel Chibi
  const btn = document.createElement('button');
  btn.id = 'n2sSantaBtn';
  btn.type = 'button';
  btn.innerHTML = `${miniSantaIcon}<span><small>MERRY CHRISTMAS</small><b>Gọi Ông Già Noel</b></span>`;
  let flying = false;
  btn.addEventListener('click', () => {
    if (flying) return;
    flying = true;
    const wish = wishes[Math.floor(Math.random() * wishes.length)];
    const wrap = document.createElement('div');
    wrap.className = 'n2s-sleigh-wrap';
    wrap.innerHTML = `<div class="n2s-sleigh-bob"><div class="n2s-santa-bubble">${wish}</div>${cuteSleighSvg}</div>`;
    wrap.addEventListener('animationend', () => {
      wrap.remove();
      flying = false;
    });
    document.body.appendChild(wrap);
  });
  document.body.appendChild(btn);

  if (prefersReduced) return;

  // 3. Tuyết rơi 1 Canvas khóa 24 FPS, tự dừng khi cuộn hoặc ẩn tab
  const canvas = document.createElement('canvas');
  canvas.id = 'n2sSnowCanvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });

  let w = 0, h = 0;
  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  }, { passive: true });

  const count = isMobile ? 10 : 20;
  const flakes = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.5 + Math.random() * 2.2,
    vy: 0.7 + Math.random() * 1.1,
    vx: (Math.random() - 0.5) * 0.4
  }));

  let isScrolling = false;
  let scrollTimer;
  window.addEventListener('scroll', () => {
    isScrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { isScrolling = false; }, 160);
  }, { passive: true });

  let lastFrame = 0;
  const FRAME_MS = 42;

  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden || isScrolling || now - lastFrame < FRAME_MS) return;
    lastFrame = now;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy;
      f.x += f.vx;
      if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
      if (f.x > w) f.x = 0;
      else if (f.x < 0) f.x = w;
      ctx.moveTo(f.x + f.r, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  requestAnimationFrame(tick);
})();