(function initChristmasTheme() {
  const STORAGE_KEY = 'n2s_xmas_mode';
  let isEnabled = localStorage.getItem(STORAGE_KEY) !== 'off';
  let rafId = null;
  let sleighTimer = null;
  let sparkleTimer = null;

  // 1. Thêm mũ Noel lên Logo NHÓM 2 STORE
  const logo = document.querySelector('.brand-logo');
  if (logo && !logo.querySelector('.xmas-logo-hat')) {
    const hat = document.createElement('span');
    hat.className = 'xmas-logo-hat';
    hat.setAttribute('aria-hidden', 'true');
    hat.innerHTML = `
      <svg viewBox="0 0 64 52" width="28" height="24">
        <path d="M10 38 C14 14, 34 6, 52 18 C42 20, 39 28, 42 38 Z" fill="#c81e2b"/>
        <rect x="6" y="34" width="38" height="10" rx="5" fill="#ffffff" stroke="#e5e0d8" stroke-width="1.5"/>
        <circle cx="54" cy="20" r="6" fill="#ffffff" stroke="#e5e0d8" stroke-width="1.5"/>
      </svg>
    `;
    logo.appendChild(hat);
  }

  // 2. Thêm dòng chúc Giáng Sinh nhẹ nhàng ở Topbar
  const topbarMsg = document.querySelector('.topbar-inner > div:first-child');
  if (topbarMsg && !topbarMsg.dataset.origText) {
    topbarMsg.dataset.origText = topbarMsg.textContent;
  }
  function syncTopbarText() {
    if (!topbarMsg) return;
    topbarMsg.textContent = isEnabled
      ? '❄ MERRY CHRISTMAS 2026 — NHÓM 2 STORE • MIỄN PHÍ VẬN CHUYỂN ĐƠN TỪ 500.000Đ ❄'
      : topbarMsg.dataset.origText;
  }

  // 3. Tạo dây đèn nhấp nháy mảnh ngay dưới Header
  const header = document.querySelector('.site-header');
  if (header && !document.getElementById('xmasLights')) {
    const lights = document.createElement('div');
    lights.id = 'xmasLights';
    lights.className = 'xmas-lights';
    const colors = ['gold', 'red', 'warm', 'green'];
    const bulbCount = window.innerWidth < 768 ? 14 : 28;
    const bulbsHtml = Array.from({ length: bulbCount }, (_, i) =>
      `<span class="xmas-bulb ${colors[i % colors.length]}"></span>`
    ).join('');
    lights.innerHTML = `<div class="xmas-lights-wire">${bulbsHtml}</div>`;
    header.insertAdjacentElement('afterend', lights);
  }

  // 4. Tạo cụm Tuần Lộc kéo xe Ông Già Noel (SVG sắc nét hướng bay trái -> phải)
  const sleighWrap = document.createElement('div');
  sleighWrap.id = 'xmasSleigh';
  sleighWrap.className = 'xmas-sleigh-wrap';
  sleighWrap.setAttribute('aria-hidden', 'true');
  sleighWrap.innerHTML = `
    <div class="xmas-sleigh-bob">
      <svg viewBox="0 0 360 115" width="100%" height="auto">
        <!-- Dây cương vàng nối Ông Già Noel và 2 chú tuần lộc -->
        <path d="M118 52 Q165 62 204 54 Q248 60 288 52" fill="none" stroke="#f5cf76" stroke-width="1.8" stroke-dasharray="4 2"/>
        <path d="M118 56 Q165 68 202 60 Q248 66 286 58" fill="none" stroke="#f5cf76" stroke-width="1.3" opacity="0.8"/>

        <!-- Túi quà đầy ắp phía sau xe -->
        <ellipse cx="48" cy="54" rx="19" ry="17" fill="#991b1b"/>
        <rect x="38" y="34" width="12" height="12" rx="1.5" fill="#eab308" transform="rotate(-12 44 40)"/>
        <path d="M44 34 L44 46 M38 40 L50 40" stroke="#dc2626" stroke-width="2" transform="rotate(-12 44 40)"/>
        <rect x="52" y="36" width="11" height="11" rx="1.5" fill="#16a34a" transform="rotate(14 57 41)"/>
        <path d="M57 36 L57 47 M52 41 L63 41" stroke="#fde047" stroke-width="2" transform="rotate(14 57 41)"/>

        <!-- Ông Già Noel ngồi trên xe vẫy tay -->
        <g>
          <path d="M74 62 C74 44, 102 44, 102 62 Z" fill="#dc2626"/>
          <path d="M98 50 L114 40" stroke="#dc2626" stroke-width="6" stroke-linecap="round"/>
          <circle cx="116" cy="39" r="4" fill="#fde2cc"/>
          <circle cx="88" cy="38" r="9.5" fill="#fde2cc"/>
          <!-- Râu trắng bồng bềnh -->
          <path d="M80 41 C80 53, 98 53, 98 41 C95 45, 83 45, 80 41 Z" fill="#ffffff"/>
          <circle cx="91" cy="37" r="1.4" fill="#1f2937"/>
          <!-- Mũ Santa -->
          <path d="M79 34 C80 20, 96 18, 101 28 L77 34 Z" fill="#dc2626"/>
          <rect x="78" y="31" width="20" height="4.5" rx="2.2" fill="#ffffff"/>
          <circle cx="102" cy="27" r="3.5" fill="#ffffff"/>
        </g>

        <!-- Xe trượt tuyết đỏ viền vàng -->
        <path d="M26 54 C30 74, 48 80, 114 80 C124 80, 130 70, 128 60 C118 66, 104 64, 98 58 L38 58 C34 58, 30 56, 26 54 Z" fill="#b91c1c" stroke="#f5cf76" stroke-width="2"/>
        <path d="M22 87 L128 87 C138 87, 144 80, 140 72" fill="none" stroke="#f5cf76" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M46 80 L46 87 M102 80 L102 87" stroke="#f5cf76" stroke-width="2.6"/>

        <!-- Chú tuần lộc số 2 (phía sau) -->
        <g transform="translate(174, 34)">
          <ellipse cx="26" cy="32" rx="18" ry="10" fill="#8b5a2b"/>
          <path d="M38 28 L47 16 L54 19 L46 32 Z" fill="#8b5a2b"/>
          <ellipse cx="53" cy="18" rx="8" ry="5.5" fill="#9c6633"/>
          <circle cx="57" cy="16.5" r="1.2" fill="#111"/>
          <circle cx="61" cy="18.5" r="2" fill="#2c1810"/>
          <!-- Gạc tuần lộc -->
          <path d="M49 13 L45 3 M47 8 L41 6 M52 13 L53 3 M52 8 L57 6" stroke="#5c3a1a" stroke-width="2" stroke-linecap="round"/>
          <!-- Chân đang phi nước đại -->
          <path d="M14 38 L5 52 M20 39 L16 53 M36 38 L46 51 M40 36 L52 46" stroke="#744820" stroke-width="3.2" stroke-linecap="round"/>
          <!-- Khăn quàng đỏ -->
          <path d="M39 25 L48 28" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>
          <!-- Đuôi nhỏ -->
          <circle cx="8" cy="29" r="3" fill="#e5d5c0"/>
        </g>

        <!-- Chú tuần lộc dẫn đầu Rudolph (mũi đỏ phát sáng) -->
        <g transform="translate(260, 26)">
          <ellipse cx="26" cy="32" rx="19" ry="10.5" fill="#9c6633"/>
          <path d="M39 28 L49 15 L56 18 L47 32 Z" fill="#9c6633"/>
          <ellipse cx="55" cy="17" rx="8.5" ry="5.5" fill="#ad733c"/>
          <circle cx="58" cy="15.5" r="1.3" fill="#111"/>
          <!-- Gạc tuần lộc -->
          <path d="M50 12 L46 2 M48 7 L42 5 M54 12 L55 2 M54 7 L60 5" stroke="#5c3a1a" stroke-width="2" stroke-linecap="round"/>
          <!-- Mũi đỏ phát sáng -->
          <circle cx="64" cy="18" r="6" fill="rgba(239,68,68,0.4)" class="xmas-rudolph-glow"/>
          <circle cx="64" cy="18" r="2.8" fill="#ef4444"/>
          <!-- Chân đang bay nhảy -->
          <path d="M13 38 L3 53 M20 39 L15 54 M37 38 L48 50 M42 35 L55 44" stroke="#7e4f23" stroke-width="3.4" stroke-linecap="round"/>
          <!-- Chuông vàng ở cổ -->
          <path d="M40 25 L49 28" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
          <circle cx="48" cy="30" r="2.6" fill="#fde047"/>
          <circle cx="7" cy="29" r="3" fill="#f1e4d1"/>
        </g>
      </svg>
    </div>
  `;
  document.body.appendChild(sleighWrap);

  function spawnSparkles() {
    clearInterval(sparkleTimer);
    sparkleTimer = setInterval(() => {
      if (!isEnabled || !sleighWrap.classList.contains('flying')) return;
      const rect = sleighWrap.getBoundingClientRect();
      if (rect.right < 0 || rect.left > window.innerWidth) return;
      const sp = document.createElement('span');
      sp.className = 'xmas-sparkle';
      sp.style.left = (rect.left + 20 + Math.random() * 60) + 'px';
      sp.style.top = (rect.top + 48 + Math.random() * 28) + 'px';
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 1100);
    }, 130);
  }

  function launchSleigh() {
    if (!isEnabled) return;
    sleighWrap.classList.remove('flying');
    void sleighWrap.offsetWidth;
    sleighWrap.style.top = (86 + Math.floor(Math.random() * 70)) + 'px';
    sleighWrap.classList.add('flying');
    spawnSparkles();
  }

  function scheduleSleigh() {
    clearTimeout(sleighTimer);
    if (!isEnabled) return;
    sleighTimer = setTimeout(() => {
      launchSleigh();
      sleighTimer = setInterval(launchSleigh, 22000);
    }, 1400);
  }

  // 5. Canvas tuyết rơi mượt (hạt tuyết + bông tuyết 6 cánh)
  const canvas = document.createElement('canvas');
  canvas.id = 'xmasSnowCanvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let flakes = [];

  function resizeSnow() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const targetCount = window.innerWidth < 768 ? 42 : 78;
    flakes = Array.from({ length: targetCount }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.8 + Math.random() * 3.8,
      speedY: 0.55 + Math.random() * 1.15,
      swayAmp: 0.35 + Math.random() * 0.85,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.015,
      opacity: 0.5 + Math.random() * 0.45,
      isStar: Math.random() < 0.28,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.018,
    }));
  }

  function drawStarFlake(f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    ctx.strokeStyle = `rgba(255, 255, 255, ${f.opacity})`;
    ctx.shadowColor = 'rgba(110, 145, 190, 0.55)';
    ctx.shadowBlur = 4;
    ctx.lineWidth = 1.2;
    const arm = f.r * 1.7;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -arm);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderSnow() {
    if (!isEnabled) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of flakes) {
      f.swayPhase += f.swaySpeed;
      f.y += f.speedY;
      f.x += Math.sin(f.swayPhase) * f.swayAmp;
      f.angle += f.spin;

      if (f.y > canvas.height + 10) {
        f.y = -10;
        f.x = Math.random() * canvas.width;
      }
      if (f.x > canvas.width + 10) f.x = -10;
      if (f.x < -10) f.x = canvas.width + 10;

      if (f.isStar) {
        drawStarFlake(f);
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
        ctx.shadowColor = 'rgba(110, 145, 190, 0.5)';
        ctx.shadowBlur = 5;
        ctx.fill();
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(renderSnow);
  }

  // 6. Huy hiệu Cây Thông góc dưới trái (bấm vào để gọi tuần lộc bay lại ngay)
  const badge = document.createElement('div');
  badge.className = 'xmas-corner-badge';
  badge.title = 'Bấm để xem Tuần lộc & Ông Già Noel bay ngang';
  badge.innerHTML = `
    <svg class="xmas-tree-ic" viewBox="0 0 40 40">
      <polygon points="20,4 11,17 29,17" fill="#15803d"/>
      <polygon points="20,11 8,26 32,26" fill="#166534"/>
      <polygon points="20,19 6,34 34,34" fill="#14532d"/>
      <rect x="17.5" y="34" width="5" height="5" fill="#78350f"/>
      <polygon points="20,1 21.4,4.2 24.8,4.5 22.2,6.7 23,10 20,8.2 17,10 17.8,6.7 15.2,4.5 18.6,4.2" fill="#fde047"/>
      <circle cx="17" cy="21" r="1.8" fill="#ef4444"/>
      <circle cx="24" cy="24" r="1.8" fill="#fde047"/>
      <circle cx="15" cy="30" r="1.8" fill="#fde047"/>
      <circle cx="25" cy="31" r="1.8" fill="#ef4444"/>
    </svg>
    <div class="xmas-corner-text">
      <strong>Merry Christmas</strong>
      <span>Bấm gọi Ông Già Noel 🦌</span>
    </div>
  `;
  badge.addEventListener('click', launchSleigh);
  document.body.appendChild(badge);

  // 7. Nút Bật/Tắt chế độ Giáng Sinh trong Floating Dock
  let dock = document.querySelector('.floating-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.className = 'floating-dock';
    document.body.appendChild(dock);
  }
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'float-btn xmas-toggle-btn';
  toggleBtn.textContent = '❄';
  toggleBtn.title = 'Bật / Tắt hiệu ứng Giáng Sinh';
  toggleBtn.addEventListener('click', () => {
    isEnabled = !isEnabled;
    localStorage.setItem(STORAGE_KEY, isEnabled ? 'on' : 'off');
    applyState();
    if (typeof window.showToast === 'function') {
      window.showToast(isEnabled ? 'Đã bật không khí Giáng Sinh 🎄' : 'Đã tắt hiệu ứng Giáng Sinh');
    }
  });
  dock.prepend(toggleBtn);

  function applyState() {
    document.body.classList.toggle('xmas-on', isEnabled);
    syncTopbarText();
    cancelAnimationFrame(rafId);
    clearInterval(sleighTimer);
    clearTimeout(sleighTimer);
    clearInterval(sparkleTimer);
    if (isEnabled) {
      resizeSnow();
      renderSnow();
      scheduleSleigh();
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      sleighWrap.classList.remove('flying');
    }
  }

  window.addEventListener('resize', () => { if (isEnabled) resizeSnow(); });
  applyState();
})();