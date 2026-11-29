// =========================================================================
// BLM48 Membership — 🎨 ธีมของแอปตามช่วงวัน (เช่น ธีมซิงเกิล / Magic Hour) + ของตกแต่งบนจอ
// Loaded in <head> of every member-facing page, right after festivals.css.
// Picks the festival whose window contains today's date and adds
// html.theme-festival + html.theme-<id> (which activate the rules in
// festivals.css). Outside every window nothing happens, so the pages fall
// back to the normal theme without touching them again.
//
// ⚠️ ตั้งแต่ 2026-10-20 ทำงานเฉพาะหน้า Home (index) — หน้าอื่นไม่ใส่ธีมแล้ว
//    (ยกเว้นธีมที่มี tabBarEverywhere: หน้าอื่นได้แถบเมนูล่างของธีมอย่างเดียว)
//    ธีมเทศกาลตามปฏิทิน (วันเด็ก ตรุษจีน สงกรานต์ วาเลนไทน์ ลอยกระทง ฮาโลวีน คริสต์มาส ปีใหม่) ถูกเอาออกแล้ว
//
// ⚙️ ตั้งแต่ 2026-11-29 ตารางธีมจริงอยู่ในฐานข้อมูล (app_themes) แก้ได้ที่หน้า Admin "App Theme & Banners"
//    (admin_app_themes) — ธีมแบบ Custom สร้าง CSS จากสี/รูปที่ตั้งไว้ (buildCustomCss), ธีมแบบ preset ใช้ CSS ใน festivals.css
//    รายการ FESTIVALS ด้านล่าง = แบบสำเร็จรูป (preset) + ตารางสำรองตอนโหลดจากฐานข้อมูลไม่ได้
//
// ดูตัวอย่างธีมไหนก็ได้ทุกเวลา: เปิดหน้า Home พร้อม ?festival=<id>
//   เช่น index?festival=magichour  (จำไว้จนปิดแท็บ)
//   ?festival=none = ปิดธีมทั้งหมด, ?festival=auto = กลับไปใช้ตามวันที่จริง
// =========================================================================

(function festivalTheme() {
  // ธีมเทศกาลใช้เฉพาะหน้า Home (index) เท่านั้น — หน้าอื่นกลับเป็นหน้าตาปกติแบบก่อนมีธีม (ตามคำขอ 2026-10-20)
  // ยกเว้นธีมที่ตั้ง tabBarEverywhere: หน้าอื่นได้แค่แถบเมนูล่างของธีม (html.theme-tabbar-<id>) อย่างเดียว
  const IS_HOME = /^\/(index(\.html)?)?$/.test(window.location.pathname);

  const DAY = 86400000;
  // นับเป็น "เลขวัน" (ไม่สนเวลา) เทียบช่วงวันที่ได้ง่ายและข้ามปีได้
  function dayNum(y, m, d) { return Date.UTC(y, m - 1, d) / DAY; }

  // ---------------------------------------------------------------------
  // รายการธีมของแอป — เรียงตามลำดับความสำคัญ (ถ้าช่วงทับกัน อันที่อยู่บนกว่าชนะ)
  // (ธีมเทศกาลตามปฏิทิน วันเด็ก/ตรุษจีน/สงกรานต์/วาเลนไทน์/ลอยกระทง/ฮาโลวีน/คริสต์มาส/ปีใหม่ ถูกเอาออกแล้ว 2026-10-20)
  // window(y) คืน [วันเริ่ม, วันสุดท้าย] เป็นเลขวันรอบปี y (หรือ null)
  //   barColor: สีแถบสถานะเบราว์เซอร์ / PWA
  //   tabBarEverywhere: หน้าอื่นที่มีแถบเมนูล่างได้แถบเมนูของธีมด้วย
  //   sparkles: ประกายวิบวับอยู่กับที่   floatingCandles: เทียนลอยเหนือป้าย Champ
  //   decorSvgs: เปลี่ยนไอคอนพื้นหลังหลังการ์ดอันดับหน้าแรก (index.html #bg-decorations) เป็นภาพวาด SVG
  // ---------------------------------------------------------------------
  const FESTIVALS = [
    {
      // ธีม "Christmas" ลายเสื้อไหมพรมแดง (ต้นคริสต์มาส ลูกกวาดไม้เท้า ขนมปังขิง โบว์ เกล็ดหิมะ) ตามภาพตัวอย่างที่ผู้ใช้ส่งมา
      // ไม่มีอิโมจิ ไม่มีของร่วงจากด้านบน
      // เปิดใช้ 1-31 ธ.ค. 2026 (เวลาเครื่องผู้ใช้) ตามคำขอ — อยู่บนสุดของรายการเลยชนะ Magic Hour ที่ยังไม่มีวันจบ
      // 1 ม.ค. 2027 จะกลับไปเป็น Magic Hour เอง (ถ้ายังไม่ได้ตั้งวันจบให้ Magic Hour)
      id: 'christmas', name: 'Christmas',
      window: y => [dayNum(2026, 12, 1), dayNum(2026, 12, 31)],
      barColor: '#145236',
      tabBarEverywhere: true, // แถบเมนูล่างคลื่นแดง-ครีม ทุกหน้าที่มีแถบเมนูล่าง
      sparkles: true,         // ประกายเกล็ดหิมะวิบวับอยู่กับที่
      decorSvgs: {
        'fa-crown': 'xmastree',                // ต้นคริสต์มาสมีดาว
        'fa-heart': 'gingerbread',             // ขนมปังขิง
        'fa-star': 'xmasbow',                  // โบว์แดงขอบครีม
        'fa-music': 'candycane',               // ลูกกวาดไม้เท้า
        'fa-wand-magic-sparkles': 'snowflake'  // เกล็ดหิมะ
      }
    },
    {
      // ธีม "Magic Hour" ดำ-แดง (ห้องโถงโกธิก พระจันทร์สีเลือด เทียน กลีบกุหลาบ)
      // เริ่ม 1 พ.ย. 2026 เวลา 00:00 (เวลาเครื่องผู้ใช้) ยังไม่กำหนดวันจบ -> ปลายไว้ไกลๆ จนกว่าจะได้วันจบจริง
      id: 'magichour', name: 'Magic Hour',
      window: y => [dayNum(2026, 11, 1), dayNum(2099, 12, 31)],
      barColor: '#120709',
      tabBarEverywhere: true, // แถบเมนูล่างของธีมใช้กับทุกหน้าที่มีแถบเมนูล่าง
      sparkles: true,         // ฝุ่นเวทสีทองวิบวับอยู่กับที่ ไม่มีของร่วง/อิโมจิ
      floatingCandles: true,  // เทียนลอยกลางอากาศขยับขึ้นลงช้าๆ เหนือป้าย Champ (บรรยากาศห้องโถงโรงเรียนเวทมนตร์)
      // กลิ่นอายโลกเวทมนตร์ (ของทั่วไปในโลกพ่อมด — ไม่ใช้โลโก้/ชื่อ/ตราบ้านของ Harry Potter เพราะติดลิขสิทธิ์)
      decorSvgs: {
        'fa-crown': 'wand',                    // ไม้กายสิทธิ์มีประกาย
        'fa-heart': 'potion',                  // ขวดยาวิเศษสีแดง
        'fa-star': 'candle',                   // เทียน
        'fa-music': 'spellbook',               // ตำราเวท
        'fa-wand-magic-sparkles': 'owl'        // นกฮูก
      }
    },
    {
      // ธีมซิงเกิล BLM48 10th Single "Sustainable" (ชมพูพาสเทล กลีบดอกไม้ ไข่มุก)
      // เปิดใช้ 20-31 ต.ค. 2026 (1 พ.ย. 00:00 เปลี่ยนเป็นธีม Magic Hour ตามคำขอ)
      id: 'sustainable', name: 'BLM48 10th Single Sustainable',
      window: y => [dayNum(2026, 10, 20), dayNum(2026, 10, 31)],
      barColor: '#e98aae',
      tabBarEverywhere: true, // แถบเมนูล่างแบบทิวทัศน์ใช้กับทุกหน้าที่มีแถบเมนูล่าง (fanpost/majorvote/notification/profile)
      sparkles: true, // ไม่ใช้อิโมจิ และไม่มีของร่วงจากด้านบน (ตามคำขอ) -> มีแค่ประกายไข่มุก
      // ไอคอนพื้นหลังหลังการ์ดอันดับ = ภาพวาด SVG หลายสีตามโปสเตอร์ (แทนไอคอน Font Awesome สีเดียว)
      decorSvgs: {
        'fa-crown': 'cosmos',                  // ดอกคอสมอสชมพู
        'fa-heart': 'ribbon',                  // โบว์ริบบิ้น
        'fa-star': 'butterfly',                // ผีเสื้อลาเวนเดอร์
        'fa-music': 'pearl',                   // ไข่มุก
        'fa-wand-magic-sparkles': 'lavender'   // ช่อลาเวนเดอร์
      }
    }
  ];

  // ---------------------------------------------------------------------
  // เลือกเทศกาลของวันนี้ (หรือธีมที่สั่งดูตัวอย่างผ่าน ?festival=)
  // ---------------------------------------------------------------------
  const PREVIEW_KEY = 'blm48_festival_preview';
  function readPreview() {
    try {
      const param = new URLSearchParams(window.location.search).get('festival');
      if (param === 'auto') sessionStorage.removeItem(PREVIEW_KEY);
      else if (param) sessionStorage.setItem(PREVIEW_KEY, param);
      return sessionStorage.getItem(PREVIEW_KEY);
    } catch (e) {
      return null;
    }
  }

  function festivalForToday() {
    const now = new Date();
    const y = now.getFullYear();
    const today = dayNum(y, now.getMonth() + 1, now.getDate());
    // เช็กรอบปีที่แล้วด้วย เผื่อธีมที่ช่วงวันคร่อมปี
    return FESTIVALS.find(f => [y - 1, y].some(yy => {
      const w = f.window(yy);
      return w && today >= w[0] && today <= w[1];
    })) || null;
  }

  // ---------------------------------------------------------------------
  // ธีมจากฐานข้อมูล (หน้า Admin "App Theme & Banners" = admin_app_themes)
  //   ตาราง app_themes ผ่าน RPC get_app_themes — ถ้ามีข้อมูลจากฐานข้อมูล ใช้ตารางนั้นเป็นหลัก
  //   (FESTIVALS ด้านบนเป็น "แบบสำเร็จรูป" ให้แถวที่ตั้ง preset และเป็นตารางสำรองตอนยังโหลดไม่ได้)
  //   แคชไว้ใน localStorage 5 นาที -> ใส่ธีมได้ทันทีใน <head> ไม่กระพริบ แล้วค่อยเช็กของใหม่เบื้องหลัง
  //   ถ้าธีมที่ได้จากฐานข้อมูลต่างจากที่ใส่ไปแล้ว -> ถอดของเดิมแล้วใส่ใหม่ในหน้านั้นเลย
  // ---------------------------------------------------------------------
  const PRESETS = {};
  FESTIVALS.forEach(function (f) { PRESETS[f.id] = f; });
  const CACHE_KEY = 'blm48_app_themes_v1';
  const CACHE_TTL = 5 * 60 * 1000;
  const SB_URL = typeof BLM48_SUPABASE_URL !== 'undefined' ? BLM48_SUPABASE_URL : 'https://rqhwzbrcgnpxtuaeoxml.supabase.co';
  const SB_KEY = typeof BLM48_SUPABASE_ANON_KEY !== 'undefined' ? BLM48_SUPABASE_ANON_KEY
    : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJxaHd6YnJjZ25weHR1YWVveG1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUyMjczNjAsImV4cCI6MjEwMDgwMzM2MH0.J0iiUikxLoJKZ5SF9KSz86yf2LU89z8NdPb9rEB89Gw';

  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      return c && Array.isArray(c.themes) ? c : null;
    } catch (e) { return null; }
  }
  function writeCache(themes) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), themes: themes })); } catch (e) {}
  }
  function fetchThemes() {
    if (typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(SB_URL + '/rest/v1/rpc/get_app_themes', {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) { return Array.isArray(rows) ? rows : null; })
      .catch(function () { return null; });
  }

  // ค่าที่จะเอาไปเขียนเป็น CSS ต้องผ่านตัวกรองก่อน (กันค่าแปลกๆ จากฐานข้อมูลไปพัง CSS)
  function safeColor(v, fallback) { return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : fallback; }
  function safeUrl(v) { return /^https:\/\/[^\s"'()\\<>]+$/.test(String(v || '')) ? String(v) : ''; }
  function rgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbStr(hex) { return rgb(hex).join(', '); }
  // ผสมสี a กับ b (t = สัดส่วนของ b)
  function mix(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return '#' + x.map(function (v, i) {
      return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2);
    }).join('');
  }

  // ช่องไอคอนพื้นหลังการ์ดอันดับ 5 ช่อง (คลาส Font Awesome เดิมใน index.html #bg-decorations)
  const DECOR_SLOTS = { crown: 'fa-crown', heart: 'fa-heart', star: 'fa-star', music: 'fa-music', wand: 'fa-wand-magic-sparkles' };

  // แถวจากฐานข้อมูล -> object ธีมแบบเดียวกับ FESTIVALS
  function fromRow(row) {
    const preset = row.preset && PRESETS[row.preset];
    if (preset) return Object.assign({}, preset, { id: row.id, cssId: preset.id, name: row.name, sig: row.id + '|' + row.preset });
    const c = row.config || {};
    const decor = {};
    Object.keys(DECOR_SLOTS).forEach(function (k) {
      if (c.decor && c.decor[k]) decor[DECOR_SLOTS[k]] = c.decor[k];
    });
    return {
      id: row.id, cssId: row.id, name: row.name, custom: c,
      sig: row.id + '|' + JSON.stringify(c),
      barColor: safeColor(c.barColor, '#ffc107'),
      tabBarEverywhere: c.tabBarEverywhere !== false,
      sparkles: !!c.sparkles,
      floatingCandles: !!c.floatingCandles,
      decorSvgs: decor
    };
  }

  function todayStr() {
    const n = new Date();
    return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  }

  // rows = ธีมจากฐานข้อมูล (null = ยังไม่มีข้อมูล -> ใช้ตาราง FESTIVALS ในโค้ด)
  function resolveFestival(rows, preview) {
    if (preview === 'none') return null;
    if (rows) {
      if (preview) {
        const p = rows.find(function (r) { return r.id === preview; });
        if (p) return fromRow(p);
        if (PRESETS[preview]) return Object.assign({ cssId: preview, sig: preview }, PRESETS[preview]);
      }
      const t = todayStr();
      const live = rows.filter(function (r) { return r.enabled !== false && r.start <= t && t <= r.end; })
        .sort(function (a, b) { return ((b.priority || 0) - (a.priority || 0)) || (a.start < b.start ? 1 : a.start > b.start ? -1 : 0); });
      return live.length ? fromRow(live[0]) : null;
    }
    const f = (preview && PRESETS[preview]) || festivalForToday();
    return f ? Object.assign({ cssId: f.id, sig: f.id }, f) : null;
  }

  // ---------------------------------------------------------------------
  // CSS ของธีมที่ตั้งค่าเอง (ไม่มี preset): สร้างพาเลตต์ --fx-* จากสีหลัก/สีรอง/สีแถบ แล้วใส่หัวหน้า Home, แถบเมนูล่าง, ประกาย
  // ---------------------------------------------------------------------
  function buildCustomCss(f) {
    const c = f.custom || {};
    const id = f.cssId;
    const W = '#ffffff', K = '#000000';
    const P = safeColor(c.primary, '#e8749f');
    const A = safeColor(c.accent, '#a48ad6');
    const B = safeColor(c.barColor, P);
    const S = 'html.theme-festival.theme-' + id;
    const T = 'html.theme-tabbar-' + id;
    let css = 'html.theme-' + id + '{'
      + '--fx-primary:' + P + ';--fx-primary-rgb:' + rgbStr(P) + ';--fx-primary-soft:' + mix(P, W, 0.2) + ';'
      + '--fx-accent:' + A + ';--fx-accent-rgb:' + rgbStr(A) + ';--fx-candy:' + mix(A, W, 0.3) + ';'
      + '--fx-pale:' + mix(P, W, 0.93) + ';--fx-pale-border:' + mix(P, W, 0.8) + ';--fx-pale-hover:' + mix(P, W, 0.88) + ';'
      + '--fx-bar-1:' + B + ';--fx-bar-2:' + mix(B, K, 0.15) + ';--fx-bar-text:#ffffff;--fx-bar-icon:#ffffff;'
      + '--fx-tabbar:rgba(' + rgbStr(B) + ',0.92);--fx-tab-muted:' + mix(B, W, 0.65) + ';--fx-tab-text:' + mix(B, W, 0.45) + ';'
      + '--fx-ink:' + mix(P, K, 0.65) + ';--fx-ink-rgb:' + rgbStr(mix(P, K, 0.65)) + ';--fx-score:' + mix(P, K, 0.2) + ';--fx-price:' + P + ';'
      + '--fx-bg-1:' + mix(P, W, 0.9) + ';--fx-bg-2:' + mix(A, W, 0.85) + ';--fx-bg-3:' + mix(P, W, 0.92) + ';--fx-bg-base:#ffffff;'
      + '--fx-orb:rgba(255,255,255,0.85);--fx-orb-glow:rgba(' + rgbStr(P) + ',0.25);'
      + '--fx-decor-1:' + P + ';--fx-decor-2:' + A + ';--fx-logo:"";--fx-heading:"";--fx-shop-heading:"";}';

    // หัวหน้า Home (โค้งด้านบนของ index.html): รูป + สีพื้นรองรูป / หรือสีล้วน
    const head = safeUrl(c.headerImage);
    const headColor = safeColor(c.headerColor, '');
    if (head || headColor) {
      css += S + ' body.glass-mesh-bg{--home-curve-fill:' + (headColor || B)
        + (head ? ' url("' + head + '") center top / 100% auto no-repeat' : '') + ';'
        + '--home-curve-band:' + safeColor(c.curveBand, mix(P, W, 0.93)) + ';}';
    } else if (c.curveBand) {
      css += S + ' body.glass-mesh-bg{--home-curve-band:' + safeColor(c.curveBand, mix(P, W, 0.93)) + ';}';
    }
    // ตัวอักษร/ไอคอนบน navbar หน้า Home: หัวเป็นรูปโทนมืด -> ขาว
    if (c.navText === 'light') {
      css += S + ' body .navbar :is(.logo-text,.brand),' + S + ' body .navbar .nav-icon{color:#ffffff !important;text-shadow:0 1px 6px rgba(0,0,0,0.45) !important;}';
    }

    // แถบเมนูล่าง (หน้า Home + หน้าอื่นที่มีแถบเมนูล่าง)
    const tabImg = safeUrl(c.tabbarImage);
    const tabColor = safeColor(c.tabbarColor, B);
    const tabIcon = safeColor(c.tabIcon, mix(tabColor, W, 0.65));
    const tabActive = safeColor(c.tabActive, '#ffffff');
    const bar = S + ' .bottom-tab-bar::before,' + T + ' .bottom-tab-bar::before';
    if (tabImg) {
      css += bar + '{top:14px !important;border:none !important;border-radius:0 !important;box-shadow:none !important;'
        + '-webkit-backdrop-filter:none !important;backdrop-filter:none !important;'
        + 'background:url("' + tabImg + '") center top / cover no-repeat,' + tabColor + ' !important;}';
    } else {
      css += bar + '{background:rgba(' + rgbStr(tabColor) + ',0.92) !important;border-top:2px solid ' + P + ' !important;'
        + 'box-shadow:0 -6px 26px rgba(' + rgbStr(P) + ',0.25) !important;}';
    }
    css += S + ' .tab-item,' + T + ' .tab-item{color:' + tabIcon + ';}'
      + S + ' .tab-item.active,' + T + ' .tab-item.active{color:' + tabActive + ';}'
      + S + ' .tab-item.active i,' + T + ' .tab-item.active i{filter:drop-shadow(0 2px 6px rgba(' + rgbStr(tabActive) + ',0.6));}'
      + S + ' #tab-profile-img,' + T + ' #tab-profile-img{border-color:' + tabActive + ' !important;}';

    // สีประกาย
    if (c.sparkles) {
      const sp = safeColor(c.sparkleColor, '#ffffff');
      css += S + ' #fx-deco .fx-sparkle{background:radial-gradient(circle,#ffffff 0 35%,rgba(' + rgbStr(sp) + ',0.7) 55%,transparent 72%);'
        + 'box-shadow:0 0 8px 2px rgba(255,255,255,0.85),0 0 14px 4px rgba(' + rgbStr(sp) + ',0.45);}';
    }
    return css;
  }

  // ---------------------------------------------------------------------
  // ใส่ / ถอดธีม
  // ---------------------------------------------------------------------
  let festival = null;
  let addedClasses = [];
  let originalThemeColor = null;

  function applyFestival(f) {
    festival = f;
    if (!f) return;
    const root = document.documentElement;
    if (f.custom) {
      const style = document.createElement('style');
      style.id = 'fx-custom-style';
      style.textContent = buildCustomCss(f);
      document.head.appendChild(style);
    }
    if (!IS_HOME) {
      if (f.tabBarEverywhere) addedClasses = ['theme-tabbar-' + f.cssId];
    } else {
      // ใส่คลาสทันทีตั้งแต่ใน <head> กันหน้ากระพริบเป็นธีมเดิมก่อนเปลี่ยน
      addedClasses = ['theme-festival', 'theme-' + f.cssId];
      if (f.id !== f.cssId) addedClasses.push('theme-' + f.id);
    }
    addedClasses.forEach(function (k) { root.classList.add(k); });
    if (IS_HOME) whenReady(decorate);
  }

  function removeFestival() {
    const root = document.documentElement;
    addedClasses.forEach(function (k) { root.classList.remove(k); });
    addedClasses = [];
    ['fx-custom-style', 'fx-deco', 'fx-candles'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    document.querySelectorAll('.bg-decorations .decor-item[data-fx-orig]').forEach(function (icon) {
      icon.innerHTML = '';
      icon.classList.remove('fx-decor-svg');
      icon.classList.add('fa-solid', icon.getAttribute('data-fx-orig'));
      icon.removeAttribute('data-fx-orig');
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && originalThemeColor !== null) meta.content = originalThemeColor;
    festival = null;
  }

  function whenReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else setTimeout(fn, 0); // ไม่เรียกทันที: ตัวแปรด้านล่าง (DECOR_SVGS) ยังไม่ถูกประกาศตอนนี้
  }

  const preview = readPreview();
  const cache = readCache();
  applyFestival(resolveFestival(cache ? cache.themes : null, preview));

  // เช็กของใหม่จากฐานข้อมูล: แคชเก่ากว่า 5 นาที / ไม่มีแคช / สั่งดูตัวอย่างธีมที่ยังไม่อยู่ในแคช
  const previewMissing = preview && preview !== 'none' && !(cache && cache.themes.some(function (r) { return r.id === preview; }));
  if (!cache || Date.now() - cache.at > CACHE_TTL || previewMissing) {
    fetchThemes().then(function (rows) {
      if (!rows) return;
      writeCache(rows);
      const next = resolveFestival(rows, preview);
      if ((next && next.sig) === (festival && festival.sig)) return;
      removeFestival();
      applyFestival(next);
    });
  }

  // ให้หน้า Admin ใช้: ล้างแคช (หลังบันทึก) / รายชื่อภาพวาดไอคอน
  window.BLM48Festival = {
    clearCache: function () { try { localStorage.removeItem(CACHE_KEY); } catch (e) {} },
    decorNames: function () { return Object.keys(DECOR_SVGS); },
    decorSvg: function (name) { return DECOR_SVGS[name] || ''; },
    presets: function () { return FESTIVALS.map(function (f) { return { id: f.id, name: f.name }; }); },
    current: function () { return festival; }
  };

  function setThemeColor() {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    if (originalThemeColor === null) originalThemeColor = meta.content || '';
    meta.content = festival.barColor;
  }

  function buildDecorations() {
    if (document.getElementById('fx-deco') || !document.body) return;
    const deco = document.createElement('div');
    deco.id = 'fx-deco';
    deco.setAttribute('aria-hidden', 'true');
    let html = '';

    // ประกายวิบวับอยู่กับที่ (ไม่มีของร่วงจากด้านบน ตามคำขอ) — Sustainable = ไข่มุก, Magic Hour = ฝุ่นเวททอง
    if (festival.sparkles) {
      [[12, 14, 3.2, 0], [78, 9, 4.1, 1.4], [30, 33, 3.6, 2.2], [88, 40, 4.4, 0.6],
       [8, 58, 3.9, 1.9], [62, 22, 4.6, 3.1], [46, 70, 3.4, 0.9], [92, 78, 4.2, 2.6]].forEach(function (s) {
        html += '<div class="fx-sparkle" style="left:' + s[0] + '%;top:' + s[1] + '%;animation-duration:'
          + s[2] + 's;animation-delay:' + s[3] + 's"></div>';
      });
    }

    deco.innerHTML = html;
    document.body.appendChild(deco);
  }

  // ภาพวาดไอคอนพื้นหลังแบบหลายสี (ใช้กับ festival.decorSvgs) — viewBox 24x24
  const DECOR_SVGS = {
    cosmos: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g fill="#f59fbf" stroke="#fff" stroke-width=".6">'
      + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) {
        return '<ellipse cx="12" cy="6.2" rx="2.9" ry="5" transform="rotate(' + a + ' 12 12)"/>';
      }).join('')
      + '</g><circle cx="12" cy="12" r="2.7" fill="#ffd56b" stroke="#f2b84b" stroke-width=".6"/></svg>',
    ribbon: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path fill="#e8749f" d="M11 12l-3.2 8.5 2.2-1 1.4 1.6L12.4 12zM13 12l3.2 8.5-2.2-1-1.4 1.6L11.6 12z"/>'
      + '<path fill="#f590b6" d="M12 11.5C9.5 7 3.5 5.5 3.5 9.2c0 3 2 5 4.5 4.6 1.8-.3 3.2-1.2 4-2.3zM12 11.5c2.5-4.5 8.5-6 8.5-2.3 0 3-2 5-4.5 4.6-1.8-.3-3.2-1.2-4-2.3z"/>'
      + '<circle cx="12" cy="11.6" r="2" fill="#e05f92"/></svg>',
    butterfly: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<g fill="#bba8f0" stroke="#9c86de" stroke-width=".5"><path d="M11.5 11C10 6 5.5 2.5 3 4.5S2.5 11.5 7 12.6c-3 1-4 4-2 5.3s5.3-1 6.5-5.3z"/>'
      + '<path d="M12.5 11C14 6 18.5 2.5 21 4.5S21.5 11.5 17 12.6c3 1 4 4 2 5.3s-5.3-1-6.5-5.3z"/></g>'
      + '<rect x="11.3" y="7" width="1.4" height="11" rx=".7" fill="#7d6bb3"/>'
      + '<path d="M11.6 7.4L9.8 4.2M12.4 7.4l1.8-3.2" stroke="#7d6bb3" stroke-width=".7" stroke-linecap="round" fill="none"/></svg>',
    pearl: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="fxPearl" cx=".38" cy=".34" r=".7">'
      + '<stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f6e3ef"/><stop offset="1" stop-color="#d9c4ec"/></radialGradient></defs>'
      + '<circle cx="12" cy="12" r="7.5" fill="url(#fxPearl)" stroke="#e7cfe3" stroke-width=".6"/>'
      + '<ellipse cx="9.6" cy="9.2" rx="2" ry="1.3" fill="#fff" opacity=".9" transform="rotate(-30 9.6 9.2)"/></svg>',
    lavender: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M12 22.5V7" stroke="#8fb58a" stroke-width="1.4" stroke-linecap="round"/><g fill="#a48ad6">'
      + [[12, 3.6, 0], [10.6, 6.4, -25], [13.4, 6.4, 25], [10.6, 9.4, -25], [13.4, 9.4, 25], [10.8, 12.4, -25], [13.2, 12.4, 25]].map(function (b) {
        return '<ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="1.4" ry="2" transform="rotate(' + b[2] + ' ' + b[0] + ' ' + b[1] + ')"/>';
      }).join('')
      + '</g></svg>',
    // ---- ธีม Magic Hour (ดำ-แดง) ----
    candle: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<ellipse cx="12" cy="5.4" rx="3.2" ry="4" fill="#ffcf6b" opacity=".35"/>'
      + '<path d="M12 2.2c1.4 1.8 1.9 3 1.9 4a1.9 1.9 0 0 1-3.8 0c0-1 .5-2.2 1.9-4z" fill="#ffb627"/>'
      + '<path d="M12 4.4c.6.9.8 1.5.8 2a.8.8 0 0 1-1.6 0c0-.5.2-1.1.8-2z" fill="#fff3c4"/>'
      + '<rect x="9.6" y="9" width="4.8" height="11" rx="1" fill="#f4e9e1"/><path d="M9.6 10.2c1.2.8 2.2-.4 3.2.4.6.5 1.2.2 1.6-.2V9H9.6z" fill="#e6d6cb"/>'
      + '<rect x="7.5" y="19.6" width="9" height="2.2" rx="1.1" fill="#a07d3c"/></svg>',
    wand: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M4 20.5L15.5 9" stroke="#3b2414" stroke-width="2.2" stroke-linecap="round"/>'
      + '<path d="M4 20.5l3.2-3.2" stroke="#6b4423" stroke-width="2.6" stroke-linecap="round"/>'
      + '<path d="M15.5 9l1.2-1.2" stroke="#d4a24c" stroke-width="2" stroke-linecap="round"/>'
      + '<path d="M19 2.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7z" fill="#ffd56b"/>'
      + '<circle cx="21" cy="9.5" r=".9" fill="#ffe7a8"/><circle cx="13.5" cy="3.5" r=".7" fill="#ffe7a8"/></svg>',
    potion: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<rect x="9.6" y="2.5" width="4.8" height="2.6" rx=".8" fill="#8a5a2b"/>'
      + '<path d="M10.2 5h3.6v3.4c3 1 5 3.6 5 6.7a6.8 6.8 0 0 1-13.6 0c0-3.1 2-5.7 5-6.7z" fill="#e9e4f2" opacity=".9"/>'
      + '<path d="M5.6 14.4h12.8a6.6 6.6 0 0 1-6.4 7.3 6.6 6.6 0 0 1-6.4-7.3z" fill="#c1121f"/>'
      + '<circle cx="10" cy="17" r="1" fill="#ff8a8f"/><circle cx="13.6" cy="18.6" r=".7" fill="#ff8a8f"/>'
      + '<path d="M8.4 10.6c-.8.8-1.2 1.8-1.3 2.8" stroke="#fff" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".8"/></svg>',
    spellbook: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M4 5.2C6.8 4 9.6 4.2 12 5.8v14c-2.4-1.6-5.2-1.8-8-.6z" fill="#7a0a12"/>'
      + '<path d="M20 5.2C17.2 4 14.4 4.2 12 5.8v14c2.4-1.6 5.2-1.8 8-.6z" fill="#a4161a"/>'
      + '<path d="M5.4 6.4c2-.7 4-.5 5.6.5v11.2c-1.6-.9-3.6-1.1-5.6-.5z" fill="#f4e9d8"/>'
      + '<path d="M18.6 6.4c-2-.7-4-.5-5.6.5v11.2c1.6-.9 3.6-1.1 5.6-.5z" fill="#efe2cc"/>'
      + '<path d="M15.8 9.2l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" fill="#d4a24c"/>'
      + '<path d="M6.8 9.4h3M6.8 11.4h3M6.8 13.4h2.2" stroke="#b9a07a" stroke-width=".7" stroke-linecap="round"/></svg>',
    owl: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M6 7.5L7.2 3.5 9.6 6M18 7.5l-1.2-4L14.4 6" fill="#6b4a33"/>'
      + '<ellipse cx="12" cy="13" rx="7" ry="8.4" fill="#8a6446"/>'
      + '<ellipse cx="12" cy="15.6" rx="4.2" ry="5" fill="#d9c2a3"/>'
      + '<circle cx="9.1" cy="10.2" r="2.7" fill="#f4e9d8"/><circle cx="14.9" cy="10.2" r="2.7" fill="#f4e9d8"/>'
      + '<circle cx="9.1" cy="10.3" r="1.4" fill="#d4a24c"/><circle cx="14.9" cy="10.3" r="1.4" fill="#d4a24c"/>'
      + '<circle cx="9.1" cy="10.3" r=".7" fill="#1a0a0d"/><circle cx="14.9" cy="10.3" r=".7" fill="#1a0a0d"/>'
      + '<path d="M12 11.6l-1 1.6h2z" fill="#d4a24c"/></svg>',
    // ---- ธีม Christmas ----
    xmastree: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M12 3.6l4 5.4h-2.2l4 5h-2.3l4.3 5.2H4.2L8.5 14H6.2l4-5H8z" fill="#1f7a4d"/>'
      + '<rect x="10.8" y="19.2" width="2.4" height="2.8" rx=".4" fill="#7a4a2a"/>'
      + '<path d="M12 .8l.8 1.7 1.8.2-1.3 1.2.4 1.8-1.7-.9-1.7.9.4-1.8L9.4 2.7l1.8-.2z" fill="#ffc94a"/>'
      + '<circle cx="10.4" cy="10.6" r=".9" fill="#e53935"/><circle cx="13.8" cy="12.4" r=".9" fill="#ffc94a"/>'
      + '<circle cx="9.2" cy="16.6" r=".9" fill="#ffc94a"/><circle cx="14.6" cy="17" r=".9" fill="#e53935"/>'
      + '<circle cx="12" cy="15" r=".8" fill="#8fd0ff"/></svg>',
    gift: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<rect x="3.5" y="9.5" width="17" height="11.5" rx="1.4" fill="#d32f2f"/>'
      + '<rect x="2.5" y="7" width="19" height="4" rx="1.1" fill="#e53935"/>'
      + '<rect x="10.6" y="7" width="2.8" height="14" fill="#ffc94a"/>'
      + '<path d="M12 7C10.4 4.2 6.6 3.6 6.8 5.8 7 7.4 10 7.4 12 7zM12 7c1.6-2.8 5.4-3.4 5.2-1.2C17 7.4 14 7.4 12 7z" fill="#ffc94a" stroke="#e0a82e" stroke-width=".5"/></svg>',
    bauble: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="fxBauble" cx=".35" cy=".35" r=".75">'
      + '<stop offset="0" stop-color="#ff8a80"/><stop offset=".6" stop-color="#d32f2f"/><stop offset="1" stop-color="#9a1b1b"/></radialGradient></defs>'
      + '<path d="M12 2.2v3" stroke="#c9a24a" stroke-width="1" stroke-linecap="round"/>'
      + '<rect x="9.8" y="4.6" width="4.4" height="2.6" rx=".6" fill="#e0b24f"/>'
      + '<circle cx="12" cy="14" r="7.4" fill="url(#fxBauble)"/>'
      + '<path d="M5.2 12.4c2.2 1.4 4.4 1.4 6.8 0s4.6-1.4 6.8 0" stroke="#ffd36b" stroke-width="1" fill="none"/>'
      + '<ellipse cx="9.4" cy="11" rx="1.6" ry="1" fill="#fff" opacity=".7" transform="rotate(-30 9.4 11)"/></svg>',
    candycane: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M9 21.5V8.2a4 4 0 0 1 8 0v1.4" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" fill="none"/>'
      + '<path d="M9 21.5V8.2a4 4 0 0 1 8 0v1.4" stroke="#e53935" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="2.2 2.2" fill="none"/>'
      + '<path d="M9 21.5V8.2a4 4 0 0 1 8 0v1.4" stroke="#d9c8c8" stroke-width=".4" fill="none" opacity=".6"/></svg>',
    gingerbread: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g stroke="#c4895a" stroke-width="3.6" stroke-linecap="round">'
      + '<path d="M5 12h14M9.5 15.5L8 21M14.5 15.5L16 21"/></g>'
      + '<rect x="8.6" y="10" width="6.8" height="7.4" rx="2.6" fill="#c4895a"/><circle cx="12" cy="6.4" r="3.9" fill="#c4895a"/>'
      + '<circle cx="10.7" cy="5.8" r=".6" fill="#3b2418"/><circle cx="13.3" cy="5.8" r=".6" fill="#3b2418"/>'
      + '<path d="M10.5 7.6q1.5 1.2 3 0" stroke="#fff" stroke-width=".6" fill="none" stroke-linecap="round"/>'
      + '<path d="M12 10.6l-2.2-1.3v2.6zM12 10.6l2.2-1.3v2.6z" fill="#d42a2a"/>'
      + '<circle cx="12" cy="13.2" r=".6" fill="#3b2418"/><circle cx="12" cy="15.3" r=".6" fill="#3b2418"/></svg>',
    xmasbow: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
      + '<path d="M11 12.5l-3.4 8.5 2.2-1.2 1.4 1.8 1.4-8.6zM13 12.5l3.4 8.5-2.2-1.2-1.4 1.8-1.4-8.6z" fill="#d42a2a" stroke="#f6ead8" stroke-width=".7" stroke-linejoin="round"/>'
      + '<path d="M12 11.5C9.6 7 3.2 5.6 3.2 9.6c0 3.2 4.4 3.6 8.8 1.9zM12 11.5c2.4-4.5 8.8-5.9 8.8-1.9 0 3.2-4.4 3.6-8.8 1.9z" fill="#d42a2a" stroke="#f6ead8" stroke-width=".8"/>'
      + '<circle cx="12" cy="11.4" r="1.9" fill="#c11f26" stroke="#f6ead8" stroke-width=".7"/></svg>',
    snowflake: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g stroke="#8fc8ea" stroke-width="1.3" stroke-linecap="round" fill="none">'
      + [0, 60, 120].map(function (a) {
        return '<g transform="rotate(' + a + ' 12 12)"><path d="M12 2.5v19"/><path d="M9.6 4.6L12 6.8l2.4-2.2M9.6 19.4L12 17.2l2.4 2.2"/></g>';
      }).join('')
      + '</g><circle cx="12" cy="12" r="1.4" fill="#d6eefc"/></svg>'
  };

  function swapDecorIcons() {
    // แบบภาพวาด SVG: ถอดคลาส Font Awesome ออก แล้วใส่ภาพแทน (คลาส dX-Y ตำแหน่ง/องศาเดิมยังอยู่)
    const svgs = festival.decorSvgs || {};
    document.querySelectorAll('.bg-decorations .decor-item').forEach(function (icon) {
      Object.keys(svgs).forEach(function (from) {
        if (!icon.classList.contains(from) || !DECOR_SVGS[svgs[from]]) return;
        icon.setAttribute('data-fx-orig', from); // จำไว้ เผื่อถอดธีมแล้วคืนไอคอนเดิม
        icon.classList.remove('fa-solid', from);
        icon.classList.add('fx-decor-svg');
        icon.innerHTML = DECOR_SVGS[svgs[from]];
      });
    });
  }

  // เทียนลอยกลางอากาศ (festival.floatingCandles): อยู่ช่วงบนของหน้า Home ลอยหน้าป้าย Champ ขยับขึ้นลงช้าๆ
  // ใช้ position: absolute (เลื่อนหายไปพร้อมหน้า) ไม่ใช่ fixed เลยไม่ลอยทับโพสต์ตอนเลื่อนลง; ไม่รับการแตะ
  function buildFloatingCandles() {
    if (!festival.floatingCandles || document.getElementById('fx-candles') || !document.body) return;
    const wrap = document.createElement('div');
    wrap.id = 'fx-candles';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = [
      // [ซ้าย %, บน px, ขนาด px, ระยะเวลาลอย s, ดีเลย์ s]
      [2, 62, 30, 4.6, 0], [17, 50, 22, 5.4, 1.2], [36, 60, 19, 4.9, 2.1], [56, 48, 21, 5.8, 0.6],
      [75, 56, 25, 5.1, 1.7], [90, 66, 30, 4.4, 2.6], [0, 168, 20, 5.6, 0.9], [94, 160, 20, 5.2, 2.3]
    ].map(function (c) {
      return '<div class="fx-fcandle" style="left:' + c[0] + '%;top:' + c[1] + 'px;width:' + c[2]
        + 'px;animation-duration:' + c[3] + 's;animation-delay:-' + c[4] + 's">' + DECOR_SVGS.candle + '</div>';
    }).join('');
    document.body.appendChild(wrap);
  }

  function decorate() {
    if (!festival || !IS_HOME) return;
    setThemeColor();
    buildDecorations();
    swapDecorIcons();
    buildFloatingCandles();
  }
})();
