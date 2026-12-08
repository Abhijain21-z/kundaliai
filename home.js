/* Home page rendering */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data;

  function stars() {
    const box = document.querySelector('.stars');
    if (!box) return;
    let html = '';
    for (let i = 0; i < 46; i++) {
      html += '<i style="left:' + (Math.random() * 100).toFixed(2) + '%;top:' + (Math.random() * 100).toFixed(2) + '%;animation-delay:' + (Math.random() * 4).toFixed(2) + 's;opacity:' + (0.2 + Math.random() * 0.6).toFixed(2) + '"></i>';
    }
    box.innerHTML = html;
  }

  function renderBhav() {
    const grid = document.getElementById('bhavGrid');
    if (!grid) return;
    grid.innerHTML = D.BHAV.map(function (b) {
      return '<button class="bhav-card" type="button" data-bhav="' + b.n + '" aria-expanded="false" aria-controls="bhavDetail">' +
        '<span class="bhav-no">' + b.glyph + '</span>' +
        '<h3>' + b.hi + '</h3><p>' + b.short + '</p></button>';
    }).join('') + '<div class="bhav-detail" id="bhavDetail" role="region" aria-label="भाव विवरण" hidden></div>';
    grid.addEventListener('click', function (e) {
      const card = e.target.closest('[data-bhav]');
      const detail = document.getElementById('bhavDetail');
      if (!card || !detail) return;
      const b = D.BHAV[Number(card.dataset.bhav) - 1];
      const isSame = card.getAttribute('aria-expanded') === 'true';
      grid.querySelectorAll('.bhav-card').forEach(function (c) {
        c.classList.remove('active');
        c.setAttribute('aria-expanded', 'false');
      });
      if (isSame) { detail.hidden = true; return; }
      card.classList.add('active');
      card.setAttribute('aria-expanded', 'true');
      detail.innerHTML = '<strong>' + b.glyph + ' ' + b.hi + ' —</strong> ' + b.detail;
      detail.hidden = false;
    });
  }

  function renderLife() {
    const grid = document.getElementById('homeLifeGrid');
    if (!grid) return;
    grid.innerHTML = D.LIFE_AREAS.map(function (a) {
      return '<div class="life-tile"><span class="life-glyph">' + a.glyph + '</span>' + a.hi + '</div>';
    }).join('');
  }

  function renderRashi() {
    const grid = document.getElementById('homeRashiGrid');
    if (!grid) return;
    grid.innerHTML = D.SIGNS.map(function (s, i) {
      return '<button class="rashi-card" type="button" data-home-rashi="' + i + '"><span class="sym">' + s.sym + '</span><b>' + s.hi + '</b></button>';
    }).join('');
    grid.addEventListener('click', function (e) {
      const b = e.target.closest('[data-home-rashi]');
      if (!b) return;
      window.KAI.go('rashifal');
      window.KAI.rashifal.pickSign(Number(b.dataset.homeRashi));
      const panel = document.getElementById('rashifalPanel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function renderFaq() {
    const list = document.getElementById('faqList');
    if (!list) return;
    list.innerHTML = D.FAQ.map(function (f, i) {
      return '<div class="faq-item"><button class="faq-q" type="button" id="faq-q-' + i + '" aria-expanded="false" aria-controls="faq-a-' + i + '">' +
        f[0] + '<span aria-hidden="true">+</span></button>' +
        '<div class="faq-a" id="faq-a-' + i + '" role="region" aria-labelledby="faq-q-' + i + '" aria-hidden="true">' + f[1] + '</div></div>';
    }).join('');
    list.addEventListener('click', function (e) {
      const q = e.target.closest('.faq-q');
      if (!q) return;
      const item = q.parentElement;
      const open = item.classList.toggle('open');
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      const answer = document.getElementById(q.getAttribute('aria-controls'));
      if (answer) answer.setAttribute('aria-hidden', open ? 'false' : 'true');
    });
  }

  function renderSample() {
    const el = document.getElementById('sampleChart');
    if (!el) return;
    const demo = {
      lagna: 11,
      planets: {
        sun: { sign: 9, retro: false }, moon: { sign: 3, retro: false }, mars: { sign: 8, retro: false },
        mercury: { sign: 10, retro: true }, jupiter: { sign: 4, retro: false }, venus: { sign: 1, retro: false },
        saturn: { sign: 0, retro: true }, rahu: { sign: 5, retro: true }, ketu: { sign: 11, retro: true }
      }
    };
    el.innerHTML = window.KAI.chart.chartSVG(demo);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'नमूना उत्तर-भारतीय कुंडली चक्र');
  }

  function initReveal() {
    const items = document.querySelectorAll(
      '#view-home .section-head, #view-home .step-card, #view-home .teaser, ' +
      '#view-home .life-tile, #view-home .price-card, #view-home .trust-card, ' +
      '#view-home .method-strip, #view-home .faq-item, #view-home .final-cta'
    );
    if (!items.length) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('revealed'); });
      return;
    }
    items.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (i % 5) * 45 + 'ms';
    });
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('revealed');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  function init() {
    stars();
    renderBhav();
    renderLife();
    renderRashi();
    renderFaq();
    renderSample();
    if (window.KAI.heroKundali) window.KAI.heroKundali.init();
    initReveal();
  }

  window.KAI.home = { init: init };
})();
