// 🃏 การ์ด 3D แบบเลเยอร์ (assets/blm-card-3d) แบบเต็มจอ ใช้ร่วมกันระหว่าง Inventory กับ Collection Book
// ต้องโหลด assets/blm-card-3d/blm-card-3d.js ก่อนไฟล์นี้
// blm48Card3DSrcFor({ name, img }) -> path ของ card.json หรือ null
// blm48OpenCard3D({ name, isSSR }, src) -> เปิดการ์ดเต็มจอ (Flip / Tilt / Close)
(function () {
  // ไอเทมที่มีการ์ด 3D: จับคู่ด้วยรูป (image_url) หรือชื่อไอเทม
  const CARD_3D_ITEMS = [
    { name: 'SSR Emmy Find Your Lucky Leaf',
      img: 'https://rqhwzbrcgnpxtuaeoxml.supabase.co/storage/v1/object/public/post-images/00-108_1795571778841_x6dywr.png',
      src: 'assets/blm-card-3d/cards/emmy-ssr-yukata/card.json' }
  ];

  window.blm48Card3DSrcFor = function (item) {
    if (!item || !window.customElements || !customElements.get('blm-card-3d')) return null;
    const name = String(item.name || '').trim();
    const hit = CARD_3D_ITEMS.find(c => (item.img && c.img === item.img) || (name && c.name === name));
    return hit ? hit.src : null;
  };

  const CSS = `
    .card3d-overlay { position: fixed; inset: 0; z-index: 21000; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: linear-gradient(to bottom, #ececee 0%, #f5f5f6 50%, #ffffff 66%, #ffffff 100%); color: #222;
      font-family: 'Quicksand', 'Google Sans', sans-serif; opacity: 0; transition: opacity 0.25s; }
    .card3d-overlay.show { opacity: 1; }
    .card3d-overlay blm-card-3d { width: min(76vw, 340px, calc((100vh - 200px) * 0.655)); }
    .card3d-title { position: absolute; top: calc(22px + env(safe-area-inset-top)); left: 16px; right: 64px; font-size: 15px; font-weight: 600;
      color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .card3d-title .ssr { display: inline-block; font-size: 11px; font-weight: 700; color: #3b2a00; background: linear-gradient(135deg,#ffe9a3,#f3c548);
      border-radius: 999px; padding: 2px 8px; margin-left: 6px; vertical-align: 1px; }
    .card3d-close { position: absolute; top: calc(14px + env(safe-area-inset-top)); right: 14px; width: 40px; height: 40px; border-radius: 50%;
      border: none; background: #ededef; color: #6e6e73; font-size: 18px; cursor: pointer; }
    .card3d-actions { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px; }
    .card3d-btn { width: 40px; height: 40px; border: none; border-radius: 50%; background: #ededef; color: #8e8e93; font-size: 16px; cursor: pointer; }
    .card3d-btn.on { background: #8e8e93; color: #fff; }
    .card3d-hint { position: absolute; left: 16px; right: 16px; bottom: calc(26px + env(safe-area-inset-bottom)); text-align: center; font-size: 12px; color: #8e8e93; }`;
  function ensureCss() {
    if (document.getElementById('card3d-overlay-css')) return;
    const st = document.createElement('style');
    st.id = 'card3d-overlay-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  window.blm48OpenCard3D = function (item, src) {
    ensureCss();
    const o = document.createElement('div');
    o.className = 'card3d-overlay';
    o.innerHTML = `
      <div class="card3d-title"></div>
      <button type="button" class="card3d-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
      <blm-card-3d></blm-card-3d>
      <div class="card3d-actions">
        <button type="button" class="card3d-btn" data-act="flip" aria-label="Flip"><i class="fa-solid fa-rotate"></i></button>
        <button type="button" class="card3d-btn" data-act="tilt" aria-label="Tilt"><i class="fa-solid fa-mobile-screen"></i></button>
      </div>
      <div class="card3d-hint">Move or drag to tilt · Tap the card to flip</div>`;
    const title = o.querySelector('.card3d-title');
    title.textContent = item.name || '';
    if (item.isSSR) title.insertAdjacentHTML('beforeend', '<span class="ssr">SSR</span>');
    const card = o.querySelector('blm-card-3d');
    card.setAttribute('src', src);
    o.querySelector('[data-act="flip"]').onclick = () => card.flip();
    const tiltBtn = o.querySelector('[data-act="tilt"]');
    if (!window.DeviceOrientationEvent || !('ontouchstart' in window)) tiltBtn.style.display = 'none';
    tiltBtn.onclick = async () => { if (await card.enableGyro()) tiltBtn.classList.add('on'); };
    function close() {
      document.removeEventListener('keydown', onKey);
      o.classList.remove('show');
      setTimeout(() => o.remove(), 250);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    o.querySelector('.card3d-close').onclick = close;
    document.body.appendChild(o);
    requestAnimationFrame(() => o.classList.add('show'));
  };
})();
