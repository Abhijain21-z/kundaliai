/* Daily rashifal generator + page */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data;
  const C = window.KAI.chart;

  const POOLS = {
    career: [
      'कार्यक्षेत्र में आज आपकी मेहनत दिखेगी — कोई पुराना अटका काम आगे बढ़ सकता है।',
      'सीनियर या बॉस की अपेक्षाएँ थोड़ी बढ़ सकती हैं; जवाब देने से पहले सोचें।',
      'नई ज़िम्मेदारी मिल सकती है। जल्दबाज़ी में हाँ न कहें, शर्तें साफ़ करें।',
      'सहकर्मी का सहयोग मिलेगा; टीम वर्क से अधूरा काम पूरा होगा।',
      'कोई अवसर दरवाज़े पर है — आज पहल करने से रास्ता खुलेगा।',
      'मन काम में कम लग सकता है; छोटे-छोटे लक्ष्य बनाकर चलें।'
    ],
    love: [
      'रिश्ते में सामंजस्य बना रहेगा; साथी को थोड़ा समय दें।',
      'पुरानी बात बहस में बदल सकती है — आज शांत रहना फायदेमंद है।',
      'किसी करीबी से मुलाकात या अच्छी खबर मिल सकती है।',
      'दिल की बात कहने का सही दिन है; ईमानदारी रिश्ता मजबूत करेगी।',
      'अकेले रहने का मन करेगा; साथी को दूरी समझाएँ, अनदेखा न करें।',
      'किसी पुराने मित्र का संदेश मन प्रसन्न कर देगा।'
    ],
    money: [
      'आय के नए स्रोत खुल सकते हैं; छोटा निवेश सोच-समझकर करें।',
      'खर्च बढ़ सकता है — बजट से बाहर की खरीद टालें।',
      'पुराना बकाया वसूल हो सकता है; हिसाब साफ़ रखें।',
      'उधार देने से बचें; बाद में मनमुटाव की संभावना है।',
      'धन को लेकर स्थिरता रहेगी; बचत की योजना आज बनेगी।',
      'कोई गैर-ज़रूरी सामान खरीदने का मन करेगा — एक दिन रुकें।'
    ],
    health: [
      'ऊर्जा अच्छी रहेगी; दिनचर्या बनाए रखें।',
      'हल्की थकान या सिर भारी लग सकता है — पानी और आराम ज़रूरी है।',
      'खान-पान में लापरवाही से बचें; बाहर का भोजन कम करें।',
      'मन प्रसन्न रहेगा; व्यायाम या टहलने से दिन बेहतर जाएगा।',
      'नींद का पैटर्न बिगड़ सकता है; स्क्रीन समय घटाएँ।',
      'गर्दन या कमर में हल्का तनाव हो सकता है; स्ट्रेच करें।'
    ],
    advice: [
      'आज जल्दबाज़ी से बड़ा फैसला टालें।',
      'किसी बड़े का आशीर्वाद या सलाह लें।',
      'दान या किसी की छोटी मदद करें — मन हल्का रहेगा।',
      'नई शुरुआत के लिए दिन अनुकूल है; शुभ मुहूर्त देख लें।',
      'मन की बात किसी भरोसेमंद से साझा करें।',
      'सोशल मीडिया पर बहस से बचें।'
    ]
  };
  const COLORS = ['लाल', 'पीला', 'हरा', 'नीला', 'सफेद', 'गुलाबी', 'नारंगी', 'बैंगनी', 'सुनहरा', 'चांदी'];

  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil((((t - y0) / 86400000) + 1) / 7);
  }

  function make(sign, period) {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (period === 'tomorrow') d.setDate(d.getDate() + 1);
    const dateKey = period === 'week'
      ? d.getFullYear() + '-W' + isoWeek(d)
      : d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    const rnd = window.KAI.report.mulberry32(window.KAI.report.hash(dateKey + '|' + sign));
    const pick = function (arr) { return arr[Math.floor(rnd() * arr.length)]; };
    const score = function () { return 55 + Math.floor(rnd() * 40); };
    return {
      career: pick(POOLS.career), love: pick(POOLS.love), money: pick(POOLS.money),
      health: pick(POOLS.health), advice: pick(POOLS.advice),
      scores: { career: score(), love: score(), money: score(), health: score() },
      luckyNumber: 1 + Math.floor(rnd() * 9),
      luckyColor: pick(COLORS),
      luckyTime: pick(['सुबह 9–11', 'सुबह 11–1', 'दोपहर 12–2', 'दोपहर 2–4', 'शाम 4–6', 'शाम 6–8']),
      dateLabel: d.toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long' })
    };
  }

  function signGrid(root, onPick) {
    root.innerHTML = D.SIGNS.map(function (s, i) {
      return '<button class="rashi-card" data-sign="' + i + '" type="button"><span class="sym">' + s.sym + '</span><b>' + s.hi + '</b><small>' + s.en + '</small></button>';
    }).join('');
    root.addEventListener('click', function (e) {
      const b = e.target.closest('[data-sign]');
      if (b) onPick(Number(b.dataset.sign));
    });
  }

  const state = { sign: null, period: 'today' };

  function renderPanel() {
    const panel = document.getElementById('rashifalPanel');
    if (!panel || state.sign === null) return;
    const s = D.SIGNS[state.sign];
    const r = make(state.sign, state.period);
    const scoreRow = [['करियर', r.scores.career], ['प्रेम', r.scores.love], ['धन', r.scores.money], ['स्वास्थ्य', r.scores.health]].map(function (x) {
      return '<div class="rf-score"><span>' + x[0] + '</span><b>' + x[1] + '%</b></div>';
    }).join('');
    panel.innerHTML =
      '<div class="rashifal-head"><span class="sym">' + s.sym + '</span><div><h2>' + s.hi + ' राशि</h2><small>' + r.dateLabel + ' · ' + (state.period === 'today' ? 'आज' : state.period === 'tomorrow' ? 'कल' : 'इस सप्ताह') + '</small></div></div>' +
      '<div class="rf-tabs">' +
        ['today', 'tomorrow', 'week'].map(function (p) {
          return '<button type="button" data-period="' + p + '" class="' + (state.period === p ? 'active' : '') + '">' + (p === 'today' ? 'आज' : p === 'tomorrow' ? 'कल' : 'इस सप्ताह') + '</button>';
        }).join('') +
      '</div>' +
      '<div class="rf-scores">' + scoreRow + '</div>' +
      '<div class="rf-text">' +
        '<div class="rf-sec"><h4>करियर</h4><p>' + r.career + '</p></div>' +
        '<div class="rf-sec"><h4>प्रेम व रिश्ते</h4><p>' + r.love + '</p></div>' +
        '<div class="rf-sec"><h4>धन</h4><p>' + r.money + '</p></div>' +
        '<div class="rf-sec"><h4>स्वास्थ्य</h4><p>' + r.health + '</p></div>' +
        '<div class="rf-sec"><h4>आज का सुझाव</h4><p>' + r.advice + '</p></div>' +
      '</div>' +
      '<div class="lucky-row"><span class="lucky"><i>शुभ अंक</i> ' + r.luckyNumber + '</span><span class="lucky"><i>शुभ रंग</i> ' + r.luckyColor + '</span><span class="lucky"><i>शुभ समय</i> ' + r.luckyTime + '</span></div>';
    panel.hidden = false;
    panel.querySelector('.rf-tabs').addEventListener('click', function (e) {
      const b = e.target.closest('[data-period]');
      if (b) { state.period = b.dataset.period; renderPanel(); }
    });
  }

  function renderPanchang() {
    const el = document.getElementById('panchangCard');
    if (!el) return;
    const now = new Date();
    const iso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    let ch;
    try { ch = window.KAI.astro.computeChart({ dob: iso, tob: '12:00', tz: 5.5, lat: 23.1765, lng: 75.7885 }); }
    catch (e) { el.hidden = true; return; }
    const nak = D.NAK[ch.nakshatra], tithiName = D.TITHI[ch.tithi - 1];
    el.innerHTML = '<h3>आज का पंचांग (उज्जैन, मध्याह्न)</h3><div class="panchang-grid">' +
      '<div class="kv"><span>तिथि</span><b>' + ch.paksha + ' ' + tithiName + '</b></div>' +
      '<div class="kv"><span>नक्षत्र</span><b>' + nak.hi + '</b></div>' +
      '<div class="kv"><span>योग</span><b>' + D.YOGA[ch.yoga] + '</b></div>' +
      '<div class="kv"><span>वार</span><b>' + D.VAAR[ch.weekday] + '</b></div>' +
      '<div class="kv"><span>चंद्र प्रकाश</span><b>' + ch.moonPhase + '%</b></div>' +
      '</div>';
  }

  function init() {
    const grid = document.getElementById('rashiGrid');
    if (!grid) return;
    signGrid(grid, function (i) {
      state.sign = i;
      grid.querySelectorAll('.rashi-card').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.sign) === i); });
      renderPanel();
      document.getElementById('rashifalPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    renderPanchang();
    document.getElementById('rashifalDate').textContent = 'आज ' + new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + D.VAAR[new Date().getDay()];
  }

  window.KAI.rashifal = {
    init: init,
    pickSign: function (i) {
      const grid = document.getElementById('rashiGrid');
      if (!grid) return;
      state.sign = i;
      grid.querySelectorAll('.rashi-card').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.sign) === i); });
      renderPanel();
    }
  };
})();
