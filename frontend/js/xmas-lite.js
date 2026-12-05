(function () {
  if (window.__n2sXmasLiteLoaded) return;
  window.__n2sXmasLiteLoaded = true;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  // Tiêm CSS gọn nhẹ (chỉ dùng transform & opacity để chạy thuần GPU)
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
      background: #1c1917; color: #fef3c7; border: 1px solid rgba(254, 243, 199, 0.28);
      border-radius: 10px; padding: 7px 12px; cursor: pointer; text-align: left;
      font-family: inherit; line-height: 1.25; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    #n2sSantaBtn small { display: block; font-size: 9px; letter-spacing: 0.8px; color: #f59e0b; font-weight: 700; }
    #n2sSantaBtn b { font-size: 12px; font-weight: 600; color: #fff; }
    #n2sSantaBtn:hover { background: #292524; }

    .n2s-sleigh-fly {
      position: fixed; top: 54px; left: 0; z-index: 9995;
      font-size: 28px; white-space: nowrap; pointer-events: none;
      animation: n2sFlyAcross 5.5s linear forwards;
    }
    @keyframes n2sFlyAcross {
      from { transform: translate3d(-220px, 0, 0); }
      to { transform: translate3d(calc(100vw + 220px), 18px, 0); }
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

  // 2. Nút gọi Ông Già Noel (chỉ chạy hiệu ứng khi bấm)
  const btn = document.createElement('button');
  btn.id = 'n2sSantaBtn';
  btn.type = 'button';
  btn.innerHTML = '<small>MERRY CHRISTMAS</small><b>Bấm gọi Ông Già Noel 🦌</b>';
  let flying = false;
  btn.addEventListener('click', () => {
    if (flying) return;
    flying = true;
    const sleigh = document.createElement('div');
    sleigh.className = 'n2s-sleigh-fly';
    sleigh.textContent = '🎅🛷🦌🦌';
    sleigh.addEventListener('animationend', () => {
      sleigh.remove();
      flying = false;
    });
    document.body.appendChild(sleigh);
  });
  document.body.appendChild(btn);

  if (prefersReduced) return;

  // 3. Tuyết rơi bằng 1 Canvas khóa 24 FPS, tự dừng khi cuộn hoặc ẩn tab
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
  const FRAME_MS = 42; // Khóa ~24 FPS để tiết kiệm CPU/GPU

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