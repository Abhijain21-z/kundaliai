/* Kundali form: city search, validation, processing */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data;
  const cities = window.KAI.cities || [];
  const state = { selectedCity: null, prevTime: '06:30' };

  function el(id) { return document.getElementById(id); }
  function setErr(name, msg) {
    const e = document.querySelector('[data-err="' + name + '"]');
    if (e) e.textContent = msg || '';
  }
  function clearErrs() {
    document.querySelectorAll('[data-err]').forEach(function (e) { e.textContent = ''; });
  }

  function search(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return cities.slice(0, 8);
    return cities.filter(function (c) {
      return c.name.toLowerCase().indexOf(q) >= 0 || c.region.toLowerCase().indexOf(q) >= 0 || (c.hi && c.hi.indexOf(q) >= 0);
    }).slice(0, 8);
  }

  function showSuggestions() {
    const box = el('citySuggest');
    const q = el('place').value;
    const list = search(q);
    if (!list.length) { box.hidden = true; return; }
    box.innerHTML = list.map(function (c, i) {
      return '<button type="button" data-city="' + i + '">' + c.hi + ' <small>' + c.name + ', ' + c.region + '</small></button>';
    }).join('');
    box.hidden = false;
    box.querySelectorAll('[data-city]').forEach(function (b) {
      b.addEventListener('click', function () { choose(list[Number(b.dataset.city)]); });
    });
  }

  function choose(c) {
    state.selectedCity = c;
    el('place').value = c.name + ', ' + c.region;
    el('lat').value = c.lat;
    el('lng').value = c.lng;
    el('tz').value = c.tz;
    el('citySuggest').hidden = true;
    const note = el('coordsNote');
    note.textContent = 'निर्देशांक: ' + c.lat.toFixed(3) + ', ' + c.lng.toFixed(3) + ' · समय क्षेत्र UTC' + (c.tz >= 0 ? '+' : '') + c.tz;
    note.hidden = false;
    setErr('place', '');
  }

  function toggleTime() {
    const unknown = el('unknownTime').checked;
    const tob = el('tob');
    if (unknown) { state.prevTime = tob.value || '06:30'; tob.value = '12:00'; tob.disabled = true; }
    else { tob.disabled = false; tob.value = state.prevTime; }
  }

  function initForm() {
    const form = el('kundaliForm');
    if (!form) return;

    el('tob').addEventListener('input', function () { state.prevTime = el('tob').value; });
    el('unknownTime').addEventListener('change', toggleTime);

    const place = el('place');
    place.addEventListener('input', function () {
      state.selectedCity = null;
      el('coordsNote').hidden = true;
      showSuggestions();
    });
    place.addEventListener('focus', showSuggestions);
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.place-field')) el('citySuggest').hidden = true;
    });

    el('manualToggle').addEventListener('click', function () {
      const m = el('manualFields');
      m.hidden = !m.hidden;
      if (!m.hidden && el('lat').value && el('lng').value) {
        const note = el('coordsNote');
        note.textContent = 'स्वयं दर्ज: ' + Number(el('lat').value).toFixed(3) + ', ' + Number(el('lng').value).toFixed(3) + ' · UTC' + el('tz').value;
        note.hidden = false;
      }
    });

    const d = new Date();
    el('dob').max = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

    try {
      const last = localStorage.getItem('kundaliAi.last');
      if (last) {
        const v = JSON.parse(last);
        el('name').value = v.name || '';
        el('dob').value = v.dob || '';
        el('tob').value = v.tob || '06:30';
        state.prevTime = el('tob').value;
        if (v.unknownTime) { el('unknownTime').checked = true; toggleTime(); }
        if (v.placeName) el('place').value = v.placeName;
        if (typeof v.lat === 'number') { el('lat').value = v.lat; el('lng').value = v.lng; el('tz').value = v.tz; }
      }
    } catch (e) {}

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrs();
      const name = el('name').value.trim();
      const dob = el('dob').value;
      let ok = true;
      if (!name) { setErr('name', 'कृपया अपना नाम लिखें।'); ok = false; }
      if (!dob) { setErr('dob', 'जन्म तिथि चुनें।'); ok = false; }
      if (dob && dob > el('dob').max) { setErr('dob', 'जन्म तिथि भविष्य की नहीं हो सकती।'); ok = false; }
      if (!el('consent').checked) { setErr('consent', 'आगे बढ़ने के लिए सहमति दें।'); ok = false; }
      let lat = Number(el('lat').value), lng = Number(el('lng').value), tz = Number(el('tz').value);
      if (!state.selectedCity) {
        if (!el('place').value.trim() || !isFinite(lat) || !isFinite(lng) || el('lat').value === '' || el('lng').value === '') {
          setErr('place', 'सुझाव से शहर चुनें या “निर्देशांक स्वयं दर्ज करें” में अक्षांश-देशांतर भरें।'); ok = false;
        }
      }
      if (!isFinite(tz)) tz = 5.5;
      if (!ok) return;
      const input = {
        name: name, dob: dob,
        tob: el('unknownTime').checked ? '12:00' : (el('tob').value || '06:30'),
        unknownTime: el('unknownTime').checked,
        placeName: el('place').value.trim(),
        lat: lat, lng: lng, tz: tz,
        gender: el('gender').value, marital: el('marital').value
      };
      window.KAI.startReading(input);
    });
  }

  function fillForm(input) {
    if (!input) return;
    el('name').value = input.name || '';
    el('dob').value = input.dob || '';
    el('tob').value = input.tob || '06:30';
    state.prevTime = el('tob').value;
    if (input.unknownTime) { el('unknownTime').checked = true; toggleTime(); }
    el('place').value = input.placeName || '';
    el('lat').value = input.lat;
    el('lng').value = input.lng;
    el('tz').value = input.tz;
    if (input.lat != null) {
      const note = el('coordsNote');
      note.textContent = 'निर्देशांक: ' + Number(input.lat).toFixed(3) + ', ' + Number(input.lng).toFixed(3) + ' · UTC' + (input.tz >= 0 ? '+' : '') + input.tz;
      note.hidden = false;
    }
  }

  function progress(done) {
    const wrap = el('processing'), form = el('formWrap'), report = el('report');
    form.hidden = true; report.hidden = true; wrap.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const steps = Array.prototype.slice.call(document.querySelectorAll('.proc-step'));
    steps.forEach(function (s) { s.classList.remove('done'); });
    const pctEl = el('procPct'), ring = wrap.querySelector('.proc-ring');
    const start = performance.now(), total = 3200;
    function tick() {
      const t = Math.min(1, (performance.now() - start) / total);
      const p = Math.round((1 - Math.pow(1 - t, 2.2)) * 100);
      pctEl.textContent = p + '%';
      ring.style.setProperty('--p', p + '%');
      const doneCount = Math.ceil(t * steps.length);
      steps.forEach(function (s, i) { s.classList.toggle('done', i < doneCount); });
      if (t < 1) requestAnimationFrame(tick);
      else {
        steps.forEach(function (s) { s.classList.add('done'); });
        setTimeout(function () { wrap.hidden = true; done(); }, 380);
      }
    }
    requestAnimationFrame(tick);
  }

  window.KAI.form = { init: initForm, fillForm: fillForm, progress: progress, choose: choose };
})();
