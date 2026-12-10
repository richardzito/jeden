/* PROMA Jacek Daniel — interakcje strony: konfigurator (stan dla sceny 3D), karuzela realizacji, podgląd zdjęć,
   ujawnianie przy przewijaniu, FAQ, WhatsApp, wycena (modal / arkusz), pasek CTA na telefonie, zdarzenia dataLayer. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const PHONE = '48601568161';
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* tryb prywatny */ } },
  };
  window.dataLayer = window.dataLayer || [];
  const track = (event, data = {}) => window.dataLayer.push({ event, ...data });

  // w wersji jednoplikowej obrazy siedzą w mapie window.PROMA_IMG
  if (window.PROMA_IMG) {
    $$('img[src^="assets/img/"]').forEach((im) => { const k = im.getAttribute('src').replace('assets/img/', ''); if (window.PROMA_IMG[k]) im.src = window.PROMA_IMG[k]; });
  }

  // ---------- komunikat ----------
  const toastEl = $('.toast');
  let toastT = 0;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 3200);
  };

  // ---------- nagłówek: materiał po zjechaniu z góry ----------
  const hd = $('.hd');
  let hdTick = false;
  const onScroll = () => {
    if (hdTick) return;
    hdTick = true;
    requestAnimationFrame(() => { hd.classList.toggle('is-solid', scrollY > 8); hdTick = false; });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- zdarzenia kontaktu ----------
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ev]');
    if (a) track(a.dataset.ev, { location: a.dataset.loc || '' });
  });

  // =====================================================================
  // Konfigurator — stan wspólny ze sceną 3D (zdarzenie proma:cfg)
  // =====================================================================
  const cfg = { type: 'zpr', load: 250, reach: 900, mat: '316', depth: 3.5 };
  window.PROMA_CFG = { ...cfg };
  let touched = false;
  const TYPES = {
    zpr: { name: 'ŻPR', loads: [150, 250, 400, 650], chip: 'Żuraw stały' },
    zprp: { name: 'ŻPR/P', loads: [150, 250, 400], chip: 'Żuraw przenośny' },
    trp: { name: 'TRP 150', loads: [150], chip: 'Trójnóg' },
  };
  const ROPE = { 150: 5, 250: 5, 400: 6, 650: 8 };
  const HEAVY = { 150: 12, 250: 18, 400: 25 };
  const MATN = { galv: 'Ocynk ogniowy', 304: 'AISI 304', 316: 'AISI 316' };
  const num = (v) => String(v).replace('.', ',');
  const panel = $('.cfg');

  const model = () => (cfg.type === 'trp' ? 'TRP 150' : `${TYPES[cfg.type].name} ${cfg.load}`);
  const matName = () => (cfg.type === 'trp' ? 'aluminium' : MATN[cfg.mat]);
  const cfgText = () => (cfg.type === 'trp'
    ? `TRP 150 (aluminium), studnia ${num(cfg.depth)} m`
    : `${model()}, ${MATN[cfg.mat]}, wysięg ${cfg.reach} mm, studnia ${num(cfg.depth)} m`);

  function setOut(key, text) {
    const el = $(`[data-out="${key}"]`, panel);
    if (!el || el.textContent === text) return;
    el.textContent = text;
    if (!reduce && el.closest('.cfg__sum')) { el.classList.remove('is-tick'); void el.offsetWidth; el.classList.add('is-tick'); }
  }
  function render() {
    // dostępne opcje
    const loads = TYPES[cfg.type].loads;
    $$('[data-key="load"] button', panel).forEach((b) => {
      const ok = loads.includes(+b.dataset.v);
      b.setAttribute('aria-disabled', String(!ok));
      b.tabIndex = -1;
    });
    $('[data-row="reach"]', panel).classList.toggle('is-off', cfg.type === 'trp');
    $('[data-row="mat"]', panel).classList.toggle('is-off', cfg.type === 'trp');
    $('#cfg-reach').disabled = cfg.type === 'trp';
    $$('[data-key="mat"] button', panel).forEach((b) => { b.disabled = cfg.type === 'trp'; });
    // zaznaczenia
    $$('[role="radiogroup"]', panel).forEach((g) => {
      const key = g.dataset.key;
      $$('button', g).forEach((b) => {
        const on = String(cfg[key]) === b.dataset.v;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      placePill(g);
    });
    // suwaki
    const r = $('#cfg-reach');
    const d = $('#cfg-depth');
    r.value = cfg.reach; d.value = cfg.depth;
    [r, d].forEach((inp) => inp.style.setProperty('--p', `${((inp.value - inp.min) / (inp.max - inp.min)) * 100}%`));
    setOut('reach', `${cfg.reach} mm`);
    setOut('depth', `${num(cfg.depth)} m`);
    // podsumowanie
    setOut('model', model());
    setOut('matname', matName());
    setOut('l1', cfg.type === 'trp' ? 'Wysokość 2,3 m · lina Ø5 mm' : `Wysięg ${cfg.reach} mm · lina Ø${ROPE[cfg.load]} mm`);
    setOut('l2', `Prowadnice PR ${cfg.load >= 400 ? 100 : 50} · ${num(cfg.depth)} m`);
    setOut('l3', cfg.type === 'zpr' ? 'Bez UDT · CE · obrót 360°' : cfg.type === 'zprp' ? `Najcięższa część ${HEAVY[cfg.load]} kg · CE` : 'Mieści się w busie · CE');
  }
  function placePill(g) {
    const pill = $('.seg__pill', g);
    const on = $('button[aria-checked="true"]', g);
    if (!pill || !on) return;
    pill.style.width = `${on.offsetWidth}px`;
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  function set(key, value, source) {
    if (cfg[key] === value) return;
    cfg[key] = value;
    if (key === 'type') {
      const loads = TYPES[value].loads;
      if (!loads.includes(cfg.load)) cfg.load = loads.reduce((best, l) => (Math.abs(l - cfg.load) < Math.abs(best - cfg.load) ? l : best), loads[0]);
    }
    touched = true;
    window.PROMA_CFG = { ...cfg };
    render();
    document.dispatchEvent(new CustomEvent('proma:cfg', { detail: { ...cfg } }));
    if (source !== 'input') track('configurator_change', { key, value: String(value), config: cfgText() });
  }
  if (panel) {
    // pigułka startuje bez animacji
    $$('.seg__pill', panel).forEach((p) => { p.style.transition = 'none'; });
    render();
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.seg__pill', panel).forEach((p) => { p.style.transition = ''; })));
    addEventListener('resize', () => $$('[role="radiogroup"]', panel).forEach(placePill));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => $$('.seg', panel).forEach(placePill));

    $$('[role="radiogroup"]', panel).forEach((g) => {
      const key = g.dataset.key;
      const val = (b) => (key === 'load' ? +b.dataset.v : b.dataset.v);
      g.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || b.getAttribute('aria-disabled') === 'true' || b.disabled) return;
        set(key, val(b));
      });
      // strzałki w grupie (bez animacji — klawiatura)
      g.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const bs = $$('button', g).filter((b) => b.getAttribute('aria-disabled') !== 'true' && !b.disabled);
        const i = bs.findIndex((b) => b.getAttribute('aria-checked') === 'true');
        const n = bs[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length];
        const pill = $('.seg__pill', g);
        if (pill) pill.style.transition = 'none';
        set(key, val(n));
        n.focus();
        if (pill) requestAnimationFrame(() => { pill.style.transition = ''; });
      });
    });
    [['#cfg-reach', 'reach', (v) => +v], ['#cfg-depth', 'depth', (v) => +v]].forEach(([sel, key, f]) => {
      const inp = $(sel);
      inp.addEventListener('input', () => set(key, f(inp.value), 'input'));
      inp.addEventListener('change', () => track('configurator_change', { key, value: inp.value, config: cfgText() }));
    });
  }

  // scena 3D: zdarzenia do analityki
  const stage = $('[data-crane]');
  if (stage) {
    stage.addEventListener('crane:lift', () => track('configurator_lift', { config: cfgText() }));
    stage.addEventListener('crane:phase', (e) => { if (e.detail && e.detail.phase === 'done') track('configurator_lift_done', { config: cfgText() }); });
    stage.addEventListener('crane:hotspot', (e) => track('configurator_hotspot', { part: e.detail && e.detail.k }));
  }

  // =====================================================================
  // Realizacje: karuzela — przeciąganie 1:1, rzut pędem, sprężyna do najbliższego kadru
  // =====================================================================
  const car = $('.car');
  const ctrack = $('.car__track');
  if (car && ctrack) {
    const items = () => $$('.car__item', ctrack);
    const maxScroll = () => car.scrollWidth - car.clientWidth;
    const snaps = () => {
      const pad = parseFloat(getComputedStyle(car).paddingLeft) || 0;
      const base = car.getBoundingClientRect().left;
      const m = maxScroll();
      return items().map((it) => Math.max(0, Math.min(m, car.scrollLeft + it.getBoundingClientRect().left - base - pad)));
    };
    const nearest = (x) => snaps().reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), 0);
    const rubber = (o, dim) => (o * dim * 0.55) / (dim + 0.55 * Math.abs(o));
    let anim = 0;
    const stop = () => { cancelAnimationFrame(anim); anim = 0; };
    // sprężyna krytycznie tłumiona (response 0,45 s); przejmuje prędkość ręki
    const springTo = (target, v0 = 0, over0 = 0) => {
      stop();
      if (reduce) { car.scrollLeft = target; ctrack.style.transform = ''; car.classList.remove('is-drag'); return; }
      const k = (2 * Math.PI / 0.45) ** 2;
      const c = 2 * Math.sqrt(k);
      let x = car.scrollLeft; let v = v0; let o = over0; let ov = 0;
      let last = performance.now();
      car.classList.add('is-drag');
      const tick = (now) => {
        const dt = Math.min(1 / 30, (now - last) / 1000);
        last = now;
        const n = Math.ceil(dt / (1 / 240)); const h = dt / n;
        for (let i = 0; i < n; i++) { v += (-(x - target) * k - v * c) * h; x += v * h; ov += (-o * k - ov * c) * h; o += ov * h; }
        car.scrollLeft = x;
        ctrack.style.transform = Math.abs(o) > 0.5 ? `translateX(${-o}px)` : '';
        if (Math.abs(x - target) < 0.5 && Math.abs(v) < 8 && Math.abs(o) < 0.5) {
          car.scrollLeft = target; ctrack.style.transform = ''; car.classList.remove('is-drag'); anim = 0; return;
        }
        anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    };
    let drag = null;
    car.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return; // dotyk: natywne przewijanie z przyciąganiem
      stop();
      drag = { id: e.pointerId, x: e.clientX, left: car.scrollLeft, moved: false, over: 0, hist: [{ x: e.clientX, t: e.timeStamp }] };
    });
    car.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        drag.moved = true;
        car.setPointerCapture(e.pointerId);
        car.classList.add('is-drag');
      }
      const m = maxScroll();
      const want = drag.left - dx;
      const cl = Math.max(0, Math.min(m, want));
      car.scrollLeft = cl;
      drag.over = rubber(want - cl, car.clientWidth);
      ctrack.style.transform = drag.over ? `translateX(${-drag.over}px)` : '';
      drag.hist.push({ x: e.clientX, t: e.timeStamp });
      if (drag.hist.length > 6) drag.hist.shift();
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.moved) return;
      const a = d.hist[0]; const b = d.hist[d.hist.length - 1];
      const fresh = e.timeStamp - b.t < 90;
      const v = fresh ? (-(b.x - a.x) / Math.max(1, b.t - a.t)) * 1000 : 0;
      const projected = car.scrollLeft + ((v / 1000) * 0.998) / (1 - 0.998);
      springTo(nearest(projected), d.over ? 0 : v, d.over);
    };
    car.addEventListener('pointerup', release);
    car.addEventListener('pointercancel', release);
    $$('.js-car').forEach((b) => b.addEventListener('click', () => {
      const s = snaps();
      const cur = s.reduce((bi, x, i) => (Math.abs(x - car.scrollLeft) < Math.abs(s[bi] - car.scrollLeft) ? i : bi), 0);
      springTo(s[Math.max(0, Math.min(s.length - 1, cur + Number(b.dataset.d)))]);
    }));
    car.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const s = snaps();
      const cur = s.reduce((bi, x, i) => (Math.abs(x - car.scrollLeft) < Math.abs(s[bi] - car.scrollLeft) ? i : bi), 0);
      stop();
      car.scrollLeft = s[Math.max(0, Math.min(s.length - 1, cur + (e.key === 'ArrowRight' ? 1 : -1)))];
    });
  }

  // =====================================================================
  // Podgląd zdjęć realizacji
  // =====================================================================
  const lb = $('#lb');
  const shots = $$('.car__img').map((b) => {
    const im = $('img', b);
    const cap = b.parentElement.querySelector('.car__cap');
    return { src: im.currentSrc || im.src, alt: im.alt, cap: cap ? [...cap.children].map((c) => c.textContent.trim()).join(' · ') : im.alt };
  });
  let lbI = 0; let lbOpener = null; let lbT = 0;
  const lbImg = $('.lb__img', lb);
  const lbShow = (i) => {
    lbI = (i + shots.length) % shots.length;
    const s = shots[lbI];
    lbImg.src = s.src; lbImg.alt = s.alt;
    $('.lb__cap', lb).textContent = `${s.cap} · ${lbI + 1}/${shots.length}`;
    if (!reduce) { lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = ''; }
  };
  const openLb = (i, opener) => {
    clearTimeout(lbT);
    lbOpener = opener;
    lb.classList.remove('is-leaving');
    lbShow(i);
    lb.hidden = false;
    lock(true);
    $('.js-lb-close', lb).focus({ preventScroll: true });
    track('view_realizacja', { item: shots[lbI].cap });
  };
  const closeLb = () => {
    if (lb.hidden || lb.classList.contains('is-leaving')) return;
    lb.classList.add('is-leaving');
    lbT = setTimeout(() => { lb.hidden = true; lb.classList.remove('is-leaving'); }, 200);
    lock(false);
    lbOpener && lbOpener.focus({ preventScroll: true });
  };
  $$('.car__img').forEach((b, i) => b.addEventListener('click', () => openLb(i, b)));
  $('.js-lb-close', lb).addEventListener('click', closeLb);
  $('.lb__prev', lb).addEventListener('click', () => lbShow(lbI - 1));
  $('.lb__next', lb).addEventListener('click', () => lbShow(lbI + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  let lbSwipe = null;
  lb.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') lbSwipe = { x: e.clientX, y: e.clientY }; });
  lb.addEventListener('pointerup', (e) => {
    if (!lbSwipe) return;
    const dx = e.clientX - lbSwipe.x; const dy = e.clientY - lbSwipe.y;
    lbSwipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) lbShow(lbI + (dx < 0 ? 1 : -1));
    else if (dy > 80) closeLb();
  });

  let locks = 0;
  function lock(on) {
    locks = Math.max(0, locks + (on ? 1 : -1));
    document.documentElement.classList.toggle('is-locked', locks > 0);
  }

  // =====================================================================
  // Ujawnianie przy przewijaniu (raz) + liczby + linia procesu
  // =====================================================================
  $$('.rev').forEach((el) => {
    const sib = $$(':scope > .rev', el.parentElement);
    el.style.setProperty('--d', String(Math.max(0, sib.indexOf(el))));
  });
  const countUp = (el) => {
    const to = +el.dataset.count;
    if (reduce) { el.textContent = to; return; }
    const t0 = performance.now();
    const dur = 900;
    const step = (now) => {
      const u = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - u, 4);
      el.textContent = Math.round(to * e);
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const revealEls = [...$$('.rev'), ...$$('[data-proc]')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        $$('[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  // =====================================================================
  // FAQ: wysokość + przezroczystość, przerywalne (startuje z bieżącej wysokości)
  // =====================================================================
  $$('.faq__list details').forEach((d) => {
    const sum = $('summary', d);
    const body = $('div', d);
    let anim = null;
    sum.addEventListener('click', (e) => {
      if (!d.open) track('faq_open', { question: sum.textContent.trim() });
      if (reduce || !body.animate) return;
      e.preventDefault();
      const closing = d.classList.contains('is-closing');
      const opening = !d.open || closing;
      const start = d.open ? body.getBoundingClientRect().height : 0;
      if (anim) anim.cancel();
      if (opening) {
        d.classList.remove('is-closing');
        d.open = true;
        const end = body.scrollHeight;
        anim = body.animate([{ height: `${start}px`, opacity: start ? 1 : 0 }, { height: `${end}px`, opacity: 1 }], { duration: 260, easing: EASE_OUT });
      } else {
        d.classList.add('is-closing');
        anim = body.animate([{ height: `${start}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 220, easing: EASE_OUT });
      }
      const a = anim;
      a.onfinish = () => {
        if (anim !== a) return;
        anim = null;
        if (!opening) { d.open = false; d.classList.remove('is-closing'); }
      };
    });
  });

  // =====================================================================
  // WhatsApp
  // =====================================================================
  const show = (el) => { clearTimeout(el._t); el.classList.remove('is-leaving'); el.hidden = false; };
  const hide = (el, ms = 150) => {
    if (el.hidden) return;
    el.classList.add('is-leaving');
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.hidden = true; el.classList.remove('is-leaving'); }, ms);
  };
  const waText = () => `Dzień dobry, piszę ze strony PROMA.${touched ? ` Moja konfiguracja: ${cfgText()}.` : ''} Przesyłam zdjęcie studni.`;
  const waHref = () => `https://wa.me/${PHONE}?text=${encodeURIComponent(waText())}`;
  const wa = $('[data-wa]');
  if (wa) {
    const card = $('.wa__card', wa);
    const nudge = $('.wa__nudge', wa);
    const btn = $('.js-wa', wa);
    const link = $('.js-wa-link', wa);
    const isOpen = () => !card.hidden && !card.classList.contains('is-leaving');
    const open = () => {
      link.href = waHref();
      hide(nudge);
      show(card);
      btn.setAttribute('aria-expanded', 'true');
      store.set('pr-wa', '1');
      track('whatsapp_open');
    };
    const close = () => {
      if (card.contains(document.activeElement)) btn.focus({ preventScroll: true });
      hide(card); btn.setAttribute('aria-expanded', 'false');
    };
    btn.addEventListener('click', () => (isOpen() ? close() : open()));
    nudge.addEventListener('click', open);
    $('.js-wa-close', wa).addEventListener('click', close);
    link.addEventListener('click', () => { link.href = waHref(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { close(); btn.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !wa.contains(e.target)) close(); });
    // jedna podpowiedź na sesję: po chwili oglądania i dopiero poza hero (nie zasłania CTA konfiguratora)
    if (!store.get('pr-wa')) {
      let heroIn = true; let due = false;
      const heroEl = $('#top');
      const tryNudge = () => {
        if (!due || heroIn || isOpen() || !$('#lead').hidden || store.get('pr-wa')) return;
        due = false;
        show(nudge);
        store.set('pr-wa', '1');
        setTimeout(() => hide(nudge), 8000);
      };
      if (heroEl && 'IntersectionObserver' in window) {
        new IntersectionObserver(([en]) => { heroIn = en.intersectionRatio > 0.35; tryNudge(); }, { threshold: [0, 0.35, 1] }).observe(heroEl);
      } else heroIn = false;
      setTimeout(() => { due = true; tryNudge(); }, 20000);
    }
  }
  $$('.js-wa-open').forEach((a) => a.addEventListener('click', () => { a.href = waHref(); }));

  // =====================================================================
  // Wycena: modal (komputer) / arkusz od dołu z przeciąganiem (telefon), 2 kroki
  // =====================================================================
  const sheet = $('#lead');
  const spanel = $('.sheet__panel', sheet);
  const form = spanel;
  const formBox = $('.sheet__form', sheet);
  const doneBox = $('.sheet__done', sheet);
  const step1 = $('[data-step="1"]', sheet);
  const step2 = $('[data-step="2"]', sheet);
  const note = $('.cfgnote', sheet);
  const mobile = matchMedia('(max-width: 760px)');
  let opener = null; let sheetT = 0; let leadLoc = '';
  const goStep = (n) => {
    step1.hidden = n !== 1; step2.hidden = n !== 2;
    $('[data-stepn]', sheet).textContent = n;
    const f = n === 1 ? $('input[name="what"]', step1) : $('input[name="name"]', step2);
    if (f && !mobile.matches) f.focus({ preventScroll: true });
  };
  const openSheet = (b) => {
    clearTimeout(sheetT);
    opener = b;
    leadLoc = (b && b.dataset.loc) || '';
    sheet.classList.remove('is-leaving');
    spanel.style.transform = ''; spanel.style.transition = '';
    formBox.hidden = false; doneBox.hidden = true;
    step2.classList.remove('is-err');
    // podpowiedź: produkt z przycisku albo typ z konfiguratora
    const pre = (b && b.dataset.product) || (b && b.hasAttribute('data-with-cfg') ? TYPES[cfg.type].chip : (touched ? TYPES[cfg.type].chip : ''));
    $$('input[name="what"]', sheet).forEach((c) => { c.checked = c.value === pre; });
    const withCfg = (b && b.hasAttribute('data-with-cfg')) || touched;
    note.hidden = !withCfg;
    if (withCfg) $('[data-cfgtxt]', note).textContent = cfgText();
    goStep(1);
    const was = sheet.hidden;
    sheet.hidden = false;
    if (was) lock(true);
    if (mobile.matches) setTimeout(() => $('.sheet__x', sheet).focus({ preventScroll: true }), 60);
    track('lead_open', { location: leadLoc, config: withCfg ? cfgText() : '' });
  };
  const closeSheet = (fromDrag) => {
    if (sheet.hidden || sheet.classList.contains('is-leaving')) return;
    if (!fromDrag) { spanel.style.transform = ''; spanel.style.transition = ''; }
    sheet.classList.add('is-leaving');
    sheetT = setTimeout(() => {
      sheet.hidden = true;
      sheet.classList.remove('is-leaving');
      spanel.style.transform = ''; spanel.style.transition = '';
    }, mobile.matches ? 280 : 180);
    lock(false);
    opener && opener.focus && opener.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.js-lead');
    if (b) { e.preventDefault(); openSheet(b); return; }
    if (e.target.closest('.js-lead-close')) closeSheet();
  });
  $('.js-next', sheet).addEventListener('click', () => { goStep(2); track('lead_step2', { location: leadLoc }); });
  $('.js-back', sheet).addEventListener('click', () => goStep(1));
  addEventListener('keydown', (e) => {
    if (sheet.hidden) {
      if (!lb.hidden) {
        if (e.key === 'Escape') closeLb();
        if (e.key === 'ArrowRight') lbShow(lbI + 1);
        if (e.key === 'ArrowLeft') lbShow(lbI - 1);
      }
      return;
    }
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Tab') {
      const f = $$('button, input, a[href]', spanel).filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  const okName = (v) => v.trim().length > 1;
  const okTel = (v) => v.replace(/\D/g, '').replace(/^48(?=\d{9}$)/, '').length >= 9;
  $$('.field input', sheet).forEach((inp) => inp.addEventListener('input', () => { inp.closest('.field').classList.remove('is-error'); if (inp.name === 'tel') step2.classList.remove('is-err'); }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!step1.hidden) { goStep(2); return; }
    const n = form.elements.name; const t = form.elements.tel;
    const nOk = okName(n.value); const tOk = okTel(t.value);
    n.closest('.field').classList.toggle('is-error', !nOk); n.setAttribute('aria-invalid', String(!nOk));
    t.closest('.field').classList.toggle('is-error', !tOk); t.setAttribute('aria-invalid', String(!tOk));
    step2.classList.toggle('is-err', !tOk);
    if (!nOk) { n.focus(); return; }
    if (!tOk) { t.focus(); return; }
    const what = $$('input[name="what"]:checked', sheet).map((c) => c.value);
    const withCfg = !note.hidden && form.elements.cfg.checked;
    const digits = t.value.replace(/\D/g, '').slice(-9).replace(/(\d{3})(?=\d)/g, '$1 ');
    $('.js-done-txt', sheet).textContent = `Oddzwonimy na ${digits} z wyceną${what.length ? ` (${what.join(', ').toLowerCase()})` : ''}.${withCfg ? ' Mamy Twoją konfigurację.' : ''}`;
    track('generate_lead', { location: leadLoc, products: what.join(', '), config: withCfg ? cfgText() : '', pump: form.elements.pump.value });
    formBox.hidden = true; doneBox.hidden = false;
    $('.sheet__x', sheet).focus({ preventScroll: true });
    form.reset();
  });
  // telefon: przeciągnij arkusz w dół, by zamknąć (1:1, prędkość decyduje, opór w górę)
  let sd = null;
  spanel.addEventListener('pointerdown', (e) => {
    if (!mobile.matches || e.button > 0) return;
    if (e.target.closest('input, label, button, a')) return;
    sd = { id: e.pointerId, y: e.clientY, dy: 0, last: [{ y: e.clientY, t: e.timeStamp }] };
    spanel.setPointerCapture(e.pointerId);
    spanel.style.transition = 'none';
  });
  spanel.addEventListener('pointermove', (e) => {
    if (!sd || e.pointerId !== sd.id) return;
    const raw = e.clientY - sd.y;
    sd.dy = raw >= 0 ? raw : -((-raw * 60) / (60 + -raw));
    spanel.style.transform = `translateY(${sd.dy}px)`;
    sd.last.push({ y: e.clientY, t: e.timeStamp });
    if (sd.last.length > 5) sd.last.shift();
  });
  const sheetRelease = (e) => {
    if (!sd || e.pointerId !== sd.id) return;
    const d = sd; sd = null;
    const a = d.last[0]; const b = d.last[d.last.length - 1];
    const v = (b.y - a.y) / Math.max(1, b.t - a.t);
    if (d.dy > spanel.offsetHeight * 0.3 || (v > 0.11 && d.dy > 10)) {
      spanel.style.transition = `transform 240ms ${EASE_OUT}`;
      spanel.style.transform = 'translateY(100%)';
      closeSheet(true);
    } else {
      spanel.style.transition = 'transform 420ms cubic-bezier(0.32, 0.72, 0, 1)';
      spanel.style.transform = '';
    }
  };
  spanel.addEventListener('pointerup', sheetRelease);
  spanel.addEventListener('pointercancel', sheetRelease);

  // =====================================================================
  // Pasek CTA na telefonie: gdy przyciski z hero znikną z ekranu, a przed finałem
  // =====================================================================
  const mbar = $('.mbar');
  if (mbar && 'IntersectionObserver' in window) {
    const vis = { hero: true, final: false };
    const upd = () => { const on = !vis.hero && !vis.final; mbar.classList.toggle('is-on', on); document.body.classList.toggle('has-mbar', on); };
    const watch = (el, key) => { if (el) new IntersectionObserver(([en]) => { vis[key] = en.isIntersecting; upd(); }).observe(el); };
    watch($('[data-hero-ctas]'), 'hero');
    watch($('[data-final-ctas]'), 'final');
  }

  void toast;
})();
