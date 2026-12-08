/* Kundali report view */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data, R = window.KAI.report;
  const state = { reading: null, feedback: {}, tab: 'self', bound: false };
  const FREE_AREAS = [0, 1, 5, 6, 9]; // houses 1, 2, 6, 7, 10

  const ICON = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8l7.2-4.2M8.4 13.2l7.2 4.2"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 15h12v6H6z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function premium() {
    if (!state.reading) return false;
    try { return localStorage.getItem('kundaliAi.premium.' + state.reading.id) === '1'; } catch (e) { return false; }
  }

  function identityHTML(r) {
    const ch = r.chart, lagna = D.SIGNS[ch.lagna], moon = D.SIGNS[ch.moonSign];
    const nak = D.NAK[ch.nakshatra];
    const tithiName = D.TITHI[ch.tithi - 1];
    return `
      <div class="report-grid">
        <div class="report-card">
          <h3>लग्न (Ascendant)</h3>
          <div class="big-sign"><span class="sym">${lagna.sym}</span><div><b>${lagna.hi} लग्न</b><small>${ch.lagnaDeg.toFixed(2)}° · स्वामी: ${D.PLANETS[lagna.lord].hi} · तत्व: ${lagna.el}</small></div></div>
          <p class="lead">${R.LAGNA_TEXT[ch.lagna]}</p>
        </div>
        <div class="report-card">
          <h3>चंद्र राशि</h3>
          <div class="big-sign"><span class="sym">${moon.sym}</span><div><b>${moon.hi} (${moon.en})</b><small>${ch.moonDeg.toFixed(2)}° · स्वामी: ${D.PLANETS[moon.lord].hi}</small></div></div>
          <p class="lead">${R.MOON_TEXT[ch.moonSign]}</p>
        </div>
        <div class="report-card">
          <h3>जन्म नक्षत्र</h3>
          <div class="big-sign"><span class="sym">✦</span><div><b>${nak.hi}</b><small>चरण ${ch.pada} · स्वामी: ${D.PLANETS[nak.lordKey].hi}</small></div></div>
          <p class="lead">${nak.trait} — यह आपके स्वभाव की मूल धारा है।</p>
        </div>
        <div class="report-card">
          <h3>आज का पंचांग-संदर्भ</h3>
          <div class="kv-grid">
            <div class="kv"><span>सूर्य राशि</span><b>${D.SIGNS[ch.sunSign].hi}</b></div>
            <div class="kv"><span>तिथि</span><b>${ch.paksha} ${tithiName}</b></div>
            <div class="kv"><span>योग</span><b>${D.YOGA[ch.yoga]}</b></div>
            <div class="kv"><span>वार</span><b>${D.VAAR[ch.weekday]}</b></div>
            <div class="kv"><span>चंद्र प्रकाश</span><b>${ch.moonPhase}%</b></div>
            <div class="kv"><span>लाहिरी अयनांश</span><b>${ch.ayanamsa.toFixed(2)}°</b></div>
          </div>
        </div>
      </div>
      <div class="report-grid">
        <div class="report-card chart-card">
          <h3>उत्तर-भारतीय कुंडली चक्र</h3>
          ${window.KAI.chart.chartSVG(ch)}
          <p class="chart-note">लग्न के अनुसार भाव-स्वामी · * = वक्री ग्रह</p>
        </div>
        <div class="report-card">
          <h3>नवग्रह स्थिति</h3>
          <table class="planet-table">
            <thead><tr><th>ग्रह</th><th>राशि</th><th>भाव</th><th>अंश</th><th>स्थिति</th></tr></thead>
            <tbody>
              ${D.PLANET_KEYS.map(function (k) {
                const p = ch.planets[k];
                return '<tr><td>' + D.PLANETS[k].hi + '</td><td>' + D.SIGNS[p.sign].hi + '</td><td>' + p.house + '</td><td>' + p.deg.toFixed(2) + '°</td><td>' + (p.retro ? '<span class="retro">वक्री</span>' : 'मार्गी') + '</td></tr>';
              }).join('')}
            </tbody>
          </table>
          <p class="chart-note">${R.planetSummary(ch, D.SIGNS[ch.lagna].lord)}</p>
        </div>
      </div>`;
  }

  function premiumStrip(title, text, paid) {
    if (paid) {
      return `<div class="premium-strip unlocked no-print">
        <div><span class="eyebrow">✦ प्रीमियम</span><h3>${title}</h3><p>${text}</p></div>
        <button type="button" class="btn btn-ghost btn-sm2" data-act="print">${ICON.print} प्रिंट / PDF</button>
      </div>`;
    }
    return `<div class="premium-strip no-print">
      <div><span class="eyebrow">✦ प्रीमियम</span><h3>${title}</h3><p>${text}</p></div>
      <button type="button" class="btn btn-gold btn-sm2" data-open-premium>प्रीव्यू खोलें →</button>
    </div>`;
  }

  function selfPanel(r) {
    const s = r.self;
    return `<div class="block-card self-block">
      <div class="block-head"><span class="gold-dot">०</span><h2>आपका व्यक्तित्व — गहरा नक्शा</h2></div>
      <p class="lead">सिर्फ़ लग्न-राशि नहीं — आपके मन, नक्षत्र, शनि और अभी चल रही दशा का एक साथ पढ़ा गया चित्र।</p>
      <div class="insight-grid">
        ${s.insights.map(function (x) {
          return `<div class="insight-card ${x.tone}"><span class="insight-icon">${x.icon}</span><span class="insight-tag">${x.tag}</span><h3>${x.title}</h3><p>${x.text}</p></div>`;
        }).join('')}
      </div>
      <div class="persona-wrap">
        <p class="persona-quote">“${s.quote}”</p>
        <div class="persona-text">${s.paragraphs.map(function (p) { return '<p>' + p + '</p>'; }).join('')}</div>
      </div>
      <div class="trait-row">${s.traits.map(function (t) { return '<span class="trait">✦ ' + t + '</span>'; }).join('')}</div>
      <div class="caution-box"><b>ध्यान दें:</b> ${s.cautions.join(' ')}</div>
      <div class="panel-next no-print"><button type="button" class="btn btn-ghost btn-sm2" data-tab-jump="past">अब अपने अतीत से मिलाएँ →</button></div>
    </div>`;
  }

  function statementHTML(r) {
    return r.statements.map(function (s, i) {
      const sel = state.feedback[i];
      return `<div class="statement"><p>${i + 1}. ${s}</p>
        <div class="feedback">
          <button type="button" data-fb="${i}" data-val="yes" class="${sel === 'yes' ? 'sel-yes' : ''}">✓ हाँ, मेल खाता है</button>
          <button type="button" data-fb="${i}" data-val="no" class="${sel === 'no' ? 'sel-no' : ''}">✕ नहीं</button>
          <span class="fb-note">${sel ? 'दर्ज हुआ' : ''}</span>
        </div></div>`;
    }).join('');
  }

  function matchText() {
    const keys = Object.keys(state.feedback);
    const total = keys.length;
    const yes = keys.filter(function (k) { return state.feedback[k] === 'yes'; }).length;
    if (total < 3) return 'कम से कम 3 उत्तर दें — फिर आपकी कुंडली और अनुभव का मेल स्कोर दिखेगा।';
    const pct = Math.round(yes / total * 100);
    const msg = pct >= 75
      ? 'आपकी कुंडली आपके बताए अनुभवों से गहराई से मेल खा रही है। संकेत साफ़ हैं।'
      : pct >= 50
        ? 'कुछ बातें सटीक हैं, कुछ पर समय के साथ स्पष्टता आएगी। रिपोर्ट के बाकी हिस्से भी देखें।'
        : 'हो सकता है कुछ अनुभव आपने अलग तरह से जिए हों। जो मेल खाया उसी से आगे की दिशा तय करें।';
    return `<b>${pct}%</b> मेल — ${total} में से ${yes} उत्तर “हाँ”। ${msg}`;
  }

  function chapterHTML(r) {
    if (!r.chapters || !r.chapters.length) {
      return '<p class="sub-note">अभी आपकी पहली महादशा चल रही है — आगे के कालखंड दशा टैब में देखें।</p>';
    }
    return `<div class="chapter-list">${r.chapters.map(function (c) {
      return `<div class="chapter${c.current ? ' current' : ''}"><span class="chapter-dot"></span><div class="chapter-body">
        <div class="chapter-top"><b>${c.title}${c.current ? ' <em>अभी</em>' : ''}</b><span>${c.age}</span></div>
        <small>${c.range}</small>
        <p>${c.text}</p>
      </div></div>`;
    }).join('')}</div>`;
  }

  function pastPanel(r) {
    return `<div class="block-card">
      <div class="block-head"><span class="gold-dot">१</span><h2>आपका अतीत — जो आपने जिया</h2></div>
      <p class="lead">आपकी कुंडली के संकेतों से बनी 6 बातें। जो सही लगे उन्हें “हाँ” करें — मेल स्कोर नीचे दिखेगा।</p>
      ${statementHTML(r)}
      <div class="match-box" id="matchBox">${matchText()}</div>
      <h3 class="sub-head">आपके जीवन के प्रमुख कालखंड</h3>
      <p class="sub-note">यह दशा-क्रम आपकी जन्म तिथि से गणना किया गया है — देखें कि कौन-सा दौर आपके अनुभव से सबसे ज़्यादा मिलता है।</p>
      ${chapterHTML(r)}
      <div class="panel-next no-print"><button type="button" class="btn btn-ghost btn-sm2" data-tab-jump="life">अब 12 जीवन-क्षेत्र देखें →</button></div>
    </div>`;
  }

  function scoreMap(r) {
    return `<div class="score-map">${r.lifeAreas.map(function (a) {
      return `<div class="score-tile band-${a.strength}"><span>${a.short}</span><b>${a.score}<small>%</small></b><i style="--w:${a.score}%"></i></div>`;
    }).join('')}</div>`;
  }

  function areaHTML(a, paid) {
    return `<div class="life-area">
      <div class="life-area-top"><span class="life-glyph">${a.glyph}</span><h3>${a.hi}</h3><span class="life-score">${a.score}%</span></div>
      <p class="desc">${a.text}</p>
      <p class="desc"><b class="mini-label">व्यवहार में</b> ${a.insight}</p>
      <p class="remedy"><b class="mini-label">क्या करें</b> ${a.action}</p>
      ${paid ? `<p class="remedy paid-remedy"><b class="mini-label">उपाय</b> ${a.remedy}</p>` : ''}
    </div>`;
  }

  function lockedAreaHTML(a) {
    return `<div class="area-lock-card">
      <div class="area-lock-top"><span class="life-glyph">${a.glyph}</span><h3>${a.hi}</h3><span class="life-score">${a.score}%</span></div>
      <p>${a.teaser}</p>
      <span class="lock-pill">${ICON.lock} गहरा विश्लेषण + उपाय प्रीमियम में</span>
    </div>`;
  }

  function lifePanel(r) {
    const paid = premium();
    const free = r.lifeAreas.filter(function (_, i) { return FREE_AREAS.indexOf(i) >= 0; });
    const locked = r.lifeAreas.filter(function (_, i) { return FREE_AREAS.indexOf(i) < 0; });
    const full = paid
      ? r.lifeAreas.map(function (a) { return areaHTML(a, true); }).join('')
      : free.map(function (a) { return areaHTML(a, false); }).join('');
    return `<div class="block-card">
      <div class="block-head"><span class="gold-dot">२</span><h2>12 जीवन-क्षेत्र विश्लेषण</h2></div>
      <p class="lead">लग्न, भाव-स्वामी, ग्रह-स्थिति और चल रही दशा के आधार पर हर क्षेत्र का आकलन। नीचे पहले पूरा स्कोर-नक्शा देखें।</p>
      ${scoreMap(r)}
      <h3 class="sub-head">${paid ? 'सभी 12 क्षेत्र — पूरा विश्लेषण' : '5 प्रमुख क्षेत्र — पूरा विश्लेषण'}</h3>
      ${full}
      ${paid ? '' : `<h3 class="sub-head">7 और क्षेत्र — एक झलक</h3>
        <p class="sub-note">हर क्षेत्र का स्कोर और सबसे बड़ा संकेत नीचे है। गहराई, समय और उपाय प्रीमियम में खुलते हैं।</p>
        <div class="area-lock-grid">${locked.map(lockedAreaHTML).join('')}</div>`}
      ${premiumStrip(
        paid ? 'प्रीमियम अनलॉक है' : '7 क्षेत्र + उपाय + 5 वर्ष का रोडमैप',
        paid ? 'सभी क्षेत्र, उपाय और 5 वर्ष का रोडमैप आपके लिए खुले हैं।' : 'जानें कि कौन-सा क्षेत्र कब मुड़ेगा, कहाँ धन रुकता है और किस उपाय से रास्ता खुलता है।',
        paid
      )}
      <div class="panel-next no-print"><button type="button" class="btn btn-ghost btn-sm2" data-tab-jump="dasha">अब दशा यात्रा देखें →</button></div>
    </div>`;
  }

  function dashaNow(r) {
    const cur = r.dasha.current, antar = r.dasha.antardasha;
    return `<div class="dasha-now">
      <div class="dasha-now-head"><span class="eyebrow">✦ अभी चल रहा है</span><h3>${D.PLANETS[cur.key].hi} महादशा · ${D.PLANETS[antar.key].hi} अंतर्दशा</h3></div>
      <p>${D.DASHA_FOCUS[cur.key]} अभी ${D.PLANETS[antar.key].hi} की अंतर्दशा ${R.formatMY(antar.start)} – ${R.formatMY(antar.end)} तक — ${D.DASHA_FOCUS[antar.key]}</p>
      <div class="dasha-now-meta"><span>${R.formatMY(cur.start)} – ${R.formatMY(cur.end)}</span><span>${D.PLANETS[cur.key].hi} / ${D.PLANETS[antar.key].hi}</span></div>
      <div class="do-avoid">
        <div class="do-card"><h4>✓ इस दौर में करें</h4><p>${D.DASHA_DO[antar.key]}</p></div>
        <div class="avoid-card"><h4>✕ इससे बचें</h4><p>${D.DASHA_AVOID[antar.key]}</p></div>
      </div>
    </div>`;
  }

  function upnextHTML(r) {
    if (!r.upcoming || !r.upcoming.length) return '';
    return `<h3 class="sub-head">अगले 3 दशा-चरण</h3>
      <div class="upnext">${r.upcoming.map(function (u) {
        return `<div class="upnext-card ${u.current ? 'current' : ''}">
          <span class="upnext-tag">${u.current ? 'अभी' : 'आगे'}</span>
          <h4>${D.PLANETS[u.key].hi}</h4>
          <small>${R.formatMY(u.start)} – ${R.formatMY(u.end)}</small>
          <p>${u.focus}</p>
        </div>`;
      }).join('')}</div>`;
  }

  function dashaPanel(r) {
    const ch = r.chart, cur = r.dasha.current;
    const now = new Date();
    const pct = R.clamp(Math.round((now - cur.start) / (cur.end - cur.start) * 100), 0, 100);
    const segs = r.dasha.periods.map(function (p) {
      const days = (p.end - p.start) / 86400000;
      return '<i style="flex:' + days.toFixed(0) + ';background:' + D.DASHA_COLOR[p.key] + '" title="' + D.PLANETS[p.key].hi + ' महादशा"></i>';
    }).join('');
    const rows = r.dasha.periods.map(function (p) {
      const isCur = p === cur;
      return `<div class="dasha-row ${isCur ? 'current' : ''}"><span><b>${D.PLANETS[p.key].hi}</b><small>${R.formatMY(p.start)} – ${R.formatMY(p.end)}</small></span><span>${isCur ? 'चल रही है' : ''}</span><span>${isCur ? pct + '%' : ''}</span></div>`;
    }).join('');
    const paid = premium();
    const road = r.roadmap.map(function (row) {
      return `<div class="dasha-row"><span><b>${row.year}</b><small>${D.PLANETS[row.md].hi} / ${D.PLANETS[row.ad].hi}</small></span><span style="grid-column:2/4;text-align:left">${row.focus}</span></div>`;
    }).join('');
    const rem = r.remedy;
    const remHTML = `<div class="remedy-grid">
      <div class="remedy-tile"><span>रत्न</span><b>${rem.gem}</b></div>
      <div class="remedy-tile"><span>धातु</span><b>${rem.metal}</b></div>
      <div class="remedy-tile"><span>मंत्र</span><b>${rem.mantra}</b></div>
      <div class="remedy-tile"><span>दिन</span><b>${rem.day}</b></div>
      <div class="remedy-tile"><span>दान</span><b>${rem.daan}</b></div>
      <div class="remedy-tile"><span>शुभ रंग</span><b>${rem.color}</b></div>
    </div><p class="fine-print" style="text-align:left">रत्न धारण करने से पहले योग्य ज्योतिषी से सलाह लें।</p>`;
    return `<div class="block-card">
      <div class="block-head"><span class="gold-dot">३</span><h2>आपकी जीवन यात्रा — दशा</h2></div>
      <p class="lead">विंशोत्तरी महादशा आपके जीवन के बड़े अध्याय तय करती है। नीचे अभी चल रहा दौर, अगले तीन चरण और पूरी दशा-समयरेखा है।</p>
      ${dashaNow(r)}
      ${upnextHTML(r)}
      <h3 class="sub-head">पूरी महादशा समयरेखा</h3>
      <div class="timeline">${segs}</div>
      <div class="timeline-legend">${D.DASHA_ORDER.map(function (k) { return '<span><i style="background:' + D.DASHA_COLOR[k] + '"></i>' + D.PLANETS[k].hi + '</span>'; }).join('')}</div>
      <div class="dasha-wrap">${rows}</div>
      <h3 class="sub-head">5 वर्ष का रोडमैप</h3>
      ${paid ? `<div class="dasha-wrap">${road}</div>` : `<div class="locked-wrap"><div class="locked-content"><div class="dasha-wrap">${road}</div></div>${lockBox('5 वर्ष का दशा-आधारित रोडमैप लॉक है')}</div>`}
      <h3 class="sub-head">आपके उपाय — ${D.PLANETS[r.remedyPlanet].hi} (लग्नेश) आधारित</h3>
      ${paid ? remHTML : `<div class="locked-wrap"><div class="locked-content">${remHTML}</div>${lockBox('व्यक्तिगत उपाय, रत्न व मंत्र प्रीमियम में हैं')}</div>`}
      ${premiumStrip(
        paid ? 'प्रीमियम अनलॉक है' : '5 वर्ष का रोडमैप + व्यक्तिगत उपाय',
        paid ? 'रोडमैप, रत्न, मंत्र और दान — सब आपके लिए खुला है।' : 'जानें अगले 5 वर्षों में कौन-सा क्षेत्र कब मुड़ेगा और किस उपाय से रास्ता आसान होगा।',
        paid
      )}
    </div>`;
  }

  function lockBox(text) {
    return `<div class="lock-overlay"><div><p>${text}</p><button type="button" class="btn btn-gold btn-sm2" data-open-premium>${ICON.lock} प्रीव्यू खोलें</button></div></div>`;
  }

  function render() {
    const r = state.reading;
    if (!r) return;
    const input = r.input, ch = r.chart;
    const report = document.getElementById('report');
    const paid = premium();
    const tzLabel = R.tzLabel(input.tz);
    report.innerHTML = `
      <div class="report-hero">
        <p class="eyebrow" style="justify-content:flex-start">✦ आपकी कुंडली रिपोर्ट</p>
        <h1>नमस्ते, ${esc(input.name)}</h1>
        <p class="birth-line">जन्म ${R.formatDateHi(input.dob)} · समय ${input.unknownTime ? 'दोपहर 12:00 (अनुमानित)' : R.formatTimeHi(input.tob)} · स्थान ${esc(input.placeName || '—')}</p>
        <div class="report-pills">
          <span class="chip gold">लग्न · ${D.SIGNS[ch.lagna].hi}</span>
          <span class="chip">राशि · ${D.SIGNS[ch.moonSign].hi}</span>
          <span class="chip">नक्षत्र · ${D.NAK[ch.nakshatra].hi}</span>
          <span class="chip">लाहिरी · ${ch.ayanamsa.toFixed(2)}°</span>
          <span class="chip">${tzLabel}</span>
          <span class="chip">${Number(input.lat).toFixed(2)}, ${Number(input.lng).toFixed(2)}</span>
          ${paid ? '<span class="chip" style="border-color:rgba(52,211,153,.5);color:#a7f3d0">प्रीमियम अनलॉक</span>' : ''}
        </div>
        <div class="report-actions no-print">
          <button type="button" class="btn btn-ghost btn-sm2" data-act="share">${ICON.share} लिंक कॉपी करें</button>
          <button type="button" class="btn btn-ghost btn-sm2" data-act="print">${ICON.print} प्रिंट करें</button>
          <button type="button" class="btn btn-gold btn-sm2" data-act="new">नई रीडिंग →</button>
        </div>
      </div>
      ${identityHTML(r)}
      <div class="tabbar" role="tablist" aria-label="रिपोर्ट के भाग">
        <button type="button" role="tab" id="tab-self" aria-controls="panel-self" aria-selected="${state.tab === 'self'}" tabindex="${state.tab === 'self' ? '0' : '-1'}" data-tab="self" class="${state.tab === 'self' ? 'active' : ''}">व्यक्तित्व</button>
        <button type="button" role="tab" id="tab-past" aria-controls="panel-past" aria-selected="${state.tab === 'past'}" tabindex="${state.tab === 'past' ? '0' : '-1'}" data-tab="past" class="${state.tab === 'past' ? 'active' : ''}">अतीत</button>
        <button type="button" role="tab" id="tab-life" aria-controls="panel-life" aria-selected="${state.tab === 'life'}" tabindex="${state.tab === 'life' ? '0' : '-1'}" data-tab="life" class="${state.tab === 'life' ? 'active' : ''}">जीवन क्षेत्र</button>
        <button type="button" role="tab" id="tab-dasha" aria-controls="panel-dasha" aria-selected="${state.tab === 'dasha'}" tabindex="${state.tab === 'dasha' ? '0' : '-1'}" data-tab="dasha" class="${state.tab === 'dasha' ? 'active' : ''}">दशा यात्रा</button>
      </div>
      <div class="tab-panel ${state.tab === 'self' ? 'active' : ''}" data-panel="self" id="panel-self" role="tabpanel" aria-labelledby="tab-self" tabindex="0">${selfPanel(r)}</div>
      <div class="tab-panel ${state.tab === 'past' ? 'active' : ''}" data-panel="past" id="panel-past" role="tabpanel" aria-labelledby="tab-past" tabindex="0">${pastPanel(r)}</div>
      <div class="tab-panel ${state.tab === 'life' ? 'active' : ''}" data-panel="life" id="panel-life" role="tabpanel" aria-labelledby="tab-life" tabindex="0">${lifePanel(r)}</div>
      <div class="tab-panel ${state.tab === 'dasha' ? 'active' : ''}" data-panel="dasha" id="panel-dasha" role="tabpanel" aria-labelledby="tab-dasha" tabindex="0">${dashaPanel(r)}</div>
      <div class="report-cta no-print">
        <h3>${paid ? 'यह रिपोर्ट पूरी है — सहेजें या साझा करें' : 'पूरी कुंडली रिपोर्ट — प्रीमियम'}</h3>
        <p>${paid ? 'प्रिंट करें या लिंक कॉपी करके अपने पास सुरक्षित रखें।' : '7 शेष क्षेत्र, 5 वर्ष का रोडमैप और व्यक्तिगत उपाय अनलॉक करें।'}</p>
        ${paid ? `<button type="button" class="btn btn-ghost btn-sm2" data-act="print">${ICON.print} प्रिंट / PDF</button>` : '<button type="button" class="btn btn-gold" data-open-premium>प्रीमियम प्रीव्यू देखें →</button>'}
      </div>
      <p class="report-disclaimer">यह रिपोर्ट पारंपरिक वैदिक ज्योतिष के नियमों और खगोलीय गणना पर आधारित है। यह विज्ञान नहीं है — मनोरंजन के लिए देखें। स्वास्थ्य, कानूनी या वित्तीय निर्णय इसके आधार पर न लें।</p>`;
    report.hidden = false;
    document.getElementById('formWrap').hidden = true;
    const kundaliView = document.getElementById('view-kundali');
    if (kundaliView) kundaliView.classList.add('report-mode');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    bind();
  }

  function activateTab(name) {
    state.tab = name;
    const report = document.getElementById('report');
    if (!report) return;
    report.querySelectorAll('[data-tab]').forEach(function (b) {
      const active = b.dataset.tab === name;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      b.setAttribute('tabindex', active ? '0' : '-1');
    });
    report.querySelectorAll('[data-panel]').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === name); });
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;
    const report = document.getElementById('report');
    report.addEventListener('click', function (e) {
      const tab = e.target.closest('[data-tab]');
      if (tab) {
        activateTab(tab.dataset.tab);
        return;
      }
      const jump = e.target.closest('[data-tab-jump]');
      if (jump) {
        activateTab(jump.dataset.tabJump);
        const bar = report.querySelector('.tabbar');
        if (bar) bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const fb = e.target.closest('[data-fb]');
      if (fb) {
        const i = fb.dataset.fb;
        state.feedback[i] = fb.dataset.val;
        const wrap = fb.closest('.feedback');
        wrap.querySelectorAll('[data-fb]').forEach(function (b) {
          b.classList.toggle('sel-yes', state.feedback[i] === 'yes' && b.dataset.val === 'yes');
          b.classList.toggle('sel-no', state.feedback[i] === 'no' && b.dataset.val === 'no');
        });
        const note = wrap.querySelector('.fb-note');
        if (note) note.textContent = 'दर्ज हुआ';
        const box = document.getElementById('matchBox');
        if (box) box.innerHTML = matchText();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (act) {
        if (act.dataset.act === 'share') window.KAI.shareReading(state.reading);
        if (act.dataset.act === 'print') {
          if (window.AndroidPrint && typeof window.AndroidPrint.printPage === 'function') {
            window.AndroidPrint.printPage();
          } else {
            window.print();
          }
        }
        if (act.dataset.act === 'new') window.KAI.newReading();
      }
    });
    report.addEventListener('keydown', function (e) {
      const tab = e.target.closest('[data-tab]');
      if (!tab) return;
      const tabs = Array.prototype.slice.call(report.querySelectorAll('[data-tab]'));
      const i = tabs.indexOf(tab);
      if (i < 0) return;
      let next = null;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      tabs[next].focus();
      activateTab(tabs[next].dataset.tab);
    });
  }

  function setReading(r) {
    state.reading = r;
    state.feedback = {};
    state.tab = 'self';
  }
  function getReading() { return state.reading; }
  function unlock() {
    if (!state.reading) return false;
    try { localStorage.setItem('kundaliAi.premium.' + state.reading.id, '1'); } catch (e) {}
    render();
    return true;
  }

  window.KAI.reportView = {
    setReading: setReading,
    getReading: getReading,
    render: render,
    renderAfterUnlock: function () { if (state.reading) render(); },
    unlock: unlock,
    resetTab: function () { state.tab = 'self'; }
  };
})();
