/* कुंडली AI — app bootstrap, routing, share, premium, toast */
window.KAI = window.KAI || {};
(function () {
  'use strict';

  const VIEWS = ['home', 'kundali', 'rashifal'];
  const LAST_KEY = 'kundaliAi.last';
  const PREMIUM_PREFIX = 'kundaliAi.premium.';
  const SHARE_ORIGIN = 'https://abhijain21-z.github.io/kundaliai';
  const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if (isNativeApp) document.documentElement.classList.add('native-app');
  let toastTimer = null;
  let lastInput = null;
  let lastFocused = null;

  function $(id) { return document.getElementById(id); }

  /* ---------- toast ---------- */
  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  /* ---------- view routing ---------- */
  function showView(name) {
    if (VIEWS.indexOf(name) < 0) name = 'home';
    VIEWS.forEach(function (v) {
      const section = $('view-' + v);
      if (section) section.hidden = v !== name;
    });
    document.querySelectorAll('#mainNav a[data-view]').forEach(function (a) {
      const active = a.dataset.view === name;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    closeMenu();
    if (name === 'rashifal' && window.KAI.rashifal) window.KAI.rashifal.init();
    updateMobileCta();
  }

  function go(name, opts) {
    showView(name);
    if (name === 'kundali' && opts && opts.form) {
      const report = $('report');
      const formWrap = $('formWrap');
      const kundaliView = $('view-kundali');
      if (report) report.hidden = true;
      if (formWrap) formWrap.hidden = false;
      if (kundaliView) kundaliView.classList.remove('report-mode');
    }
    try {
      history.replaceState(null, '', '#' + name);
    } catch (e) { /* ignore */ }
    updateMobileCta();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- mobile menu ---------- */
  function closeMenu() {
    const nav = $('mainNav');
    const btn = $('menuBtn');
    if (nav) nav.classList.remove('open');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'मेन्यू खोलें');
    }
  }

  function initMenu() {
    const btn = $('menuBtn');
    const nav = $('mainNav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'मेन्यू बंद करें' : 'मेन्यू खोलें');
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#mainNav') && !e.target.closest('#menuBtn')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu();
        btn.focus();
      }
    });
  }

  /* ---------- premium modal ---------- */
  function openPremium() {
    const modal = $('premiumModal');
    if (!modal || !modal.hidden) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const first = modal.querySelector('#unlockBtn') || modal.querySelector('button');
    if (first) setTimeout(function () { first.focus(); }, 30);
  }

  function closePremium() {
    const modal = $('premiumModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
      lastFocused = null;
    }
  }

  function trapModalFocus(e) {
    const modal = $('premiumModal');
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') { closePremium(); return; }
    if (e.key !== 'Tab') return;
    const focusables = modal.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function initPremium() {
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-open-premium]')) { openPremium(); return; }
      if (e.target.closest('[data-close-modal]')) { closePremium(); return; }
    });
    document.addEventListener('keydown', trapModalFocus);
    const btn = $('unlockBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      const reading = window.KAI.reportView && window.KAI.reportView.getReading();
      if (!reading) {
        closePremium();
        go('kundali');
        toast('पहले अपनी कुंडली बनाएं — फिर प्रीव्यू खोलें।');
        return;
      }
      window.KAI.reportView.unlock();
      closePremium();
      toast('प्रीमियम प्रीव्यू अनलॉक हो गया — सभी 12 क्षेत्र अब खुले हैं।');
    });
  }

  /* ---------- mobile sticky CTA ---------- */
  function updateMobileCta() {
    const cta = $('mobileCta');
    if (!cta) return;
    const isMobile = window.matchMedia('(max-width: 820px)').matches;
    const home = $('view-home');
    const onHome = home && !home.hidden;
    const heroCta = document.querySelector('#view-home .hero-cta');
    const pastHero = heroCta ? heroCta.getBoundingClientRect().bottom < 0 : window.scrollY > 520;
    const show = isMobile && onHome && pastHero;
    cta.hidden = !show;
    document.body.classList.toggle('has-mobile-cta', show);
  }

  /* ---------- share ---------- */
  function b64uEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64uDecode(str) {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function encodeInput(input) {
    const slim = {
      n: input.name, dob: input.dob, tob: input.tob, ut: input.unknownTime ? 1 : 0,
      lat: input.lat, lng: input.lng, tz: input.tz, p: input.placeName || '',
      g: input.gender || '', m: input.marital || ''
    };
    return b64uEncode(JSON.stringify(slim));
  }

  function decodeInput(code) {
    try {
      const slim = JSON.parse(b64uDecode(code));
      if (!slim || !slim.dob) return null;
      const input = {
        name: slim.n || 'मित्र', dob: slim.dob, tob: slim.tob || '12:00',
        unknownTime: !!slim.ut, placeName: slim.p || '',
        lat: Number(slim.lat), lng: Number(slim.lng), tz: Number(slim.tz),
        gender: slim.g || '', marital: slim.m || ''
      };
      if (!isFinite(input.lat) || !isFinite(input.lng) || !isFinite(input.tz)) return null;
      return input;
    } catch (e) { return null; }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('लिंक कॉपी हो गया — अब किसी को भेजें।');
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('लिंक कॉपी हो गया।'); }
    catch (e) { window.prompt('यह लिंक कॉपी करें:', text); }
    document.body.removeChild(ta);
  }

  function shareReading(reading) {
    const r = reading || (window.KAI.reportView && window.KAI.reportView.getReading());
    if (!r) { toast('पहले कुंडली बनाएं।'); return; }
    const base = isNativeApp ? SHARE_ORIGIN + '/' : location.origin + location.pathname;
    const url = base + '?d=' + encodeInput(r.input);
    copyText(url);
  }

  /* ---------- flow ---------- */
  function saveLast(input) {
    lastInput = input;
    try { localStorage.setItem(LAST_KEY, JSON.stringify(input)); } catch (e) {}
  }

  function startReading(input) {
    if (!input) return;
    saveLast(input);
    go('kundali');
    const kundaliView = $('view-kundali');
    if (kundaliView) kundaliView.classList.add('report-mode');
    window.KAI.form.progress(function () {
      let reading;
      try {
        reading = window.KAI.report.buildReading(input);
      } catch (e) {
        if ($('processing')) $('processing').hidden = true;
        if ($('formWrap')) $('formWrap').hidden = false;
        if (kundaliView) kundaliView.classList.remove('report-mode');
        toast('गणना में समस्या आई — विवरण जाँचकर फिर कोशिश करें।');
        return;
      }
      window.KAI.reportView.setReading(reading);
      window.KAI.reportView.resetTab();
      window.KAI.reportView.render();
    });
  }

  function newReading() {
    const report = $('report');
    const formWrap = $('formWrap');
    const proc = $('processing');
    const kundaliView = $('view-kundali');
    if (report) report.hidden = true;
    if (proc) proc.hidden = true;
    if (formWrap) formWrap.hidden = false;
    if (kundaliView) kundaliView.classList.remove('report-mode');
    go('kundali', { form: true });
    const reading = window.KAI.reportView && window.KAI.reportView.getReading();
    const prefill = (reading && reading.input) || lastInput;
    if (prefill && window.KAI.form) window.KAI.form.fillForm(prefill);
    toast('नई कुंडली के लिए विवरण बदलें।');
  }

  /* ---------- anchor links (pricing / faq / disclaimer) ---------- */
  function initAnchors() {
    document.addEventListener('click', function (e) {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const view = a.getAttribute('data-view');
      const href = a.getAttribute('href') || '';
      if (view) {
        e.preventDefault();
        go(view, { form: view === 'kundali' });
        return;
      }
      const id = href.slice(1);
      if (!id) return;
      // Section anchors live on the home view
      const target = document.getElementById(id);
      if (!target) return;
      if (target.closest('#view-home')) {
        const home = document.getElementById('view-home');
        if (home && home.hidden) showView('home');
        e.preventDefault();
        setTimeout(function () {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 30);
      }
    });
  }

  /* ---------- boot ---------- */
  function init() {
    homeInit();
    if (window.KAI.form) window.KAI.form.init();
    if (window.KAI.rashifal) window.KAI.rashifal.init();
    initMenu();
    initPremium();
    initAnchors();
    window.addEventListener('scroll', updateMobileCta, { passive: true });
    window.addEventListener('resize', updateMobileCta);
    updateMobileCta();

    const yearEl = $('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const params = new URLSearchParams(location.search);
    const code = params.get('d');
    if (code) {
      const input = decodeInput(code);
      if (input) {
        showView('kundali');
        startReading(input);
        return;
      }
    }

    const hash = (location.hash || '').replace('#', '');
    if (VIEWS.indexOf(hash) >= 0) {
      showView(hash);
    } else {
      showView('home');
      if (hash) {
        const target = document.getElementById(hash);
        if (target) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth' }); }, 60);
      }
    }
  }

  function homeInit() {
    if (window.KAI.home && typeof window.KAI.home.init === 'function') {
      window.KAI.home.init();
    }
  }

  window.addEventListener('hashchange', function () {
    const hash = (location.hash || '').replace('#', '');
    if (VIEWS.indexOf(hash) >= 0) showView(hash);
  });

  window.KAI.go = go;
  window.KAI.startReading = startReading;
  window.KAI.newReading = newReading;
  window.KAI.shareReading = shareReading;
  window.KAI.openPremium = openPremium;
  window.KAI.closePremium = closePremium;
  window.KAI.toast = toast;
  window.KAI.encodeInput = encodeInput;
  window.KAI.decodeInput = decodeInput;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
