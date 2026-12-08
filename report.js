/* Reading generator: rule-based Vedic interpretation */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const ORD = ['पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें'];
  const MON = D.MONTH_HI;
  const LAGNA_TEXT = [
    'साहस, स्पष्टता और तेज़ी आपकी पहचान है। आप पहल करने वाले हैं, देर तक रुकना आपको रास नहीं आता।',
    'आप स्थिर, सब्र वाले और सुख-सुविधा को महत्व देने वाले हैं। जल्दबाज़ी से ज़्यादा आप धीरे-धीरे बनाई चीज़ों पर भरोसा करते हैं।',
    'आपका मन तेज़ है; बातचीत और जानकारी आपकी ऊर्जा हैं। कभी-कभी सोच की कई शाखाएँ आपको बेचैन कर देती हैं।',
    'आप भीतर से भावुक, रक्षात्मक और अपनों से गहराई से जुड़ने वाले हैं। घर और अपनापन आपकी सबसे बड़ी ताकत है।',
    'आप आत्म-सम्मान और गरिमा को सबसे ऊपर रखते हैं। मंच, नेतृत्व और मान-सम्मान आपको सहज ऊर्जा देते हैं।',
    'आप बारीकी देखने वाले, व्यवस्थित और सेवा भाव वाले हैं। अपने ही मानकों की सख्ती कभी-कभी आपको थका देती है।',
    'आप संबंधों में संतुलन, न्याय और सुंदरता खोजते हैं। अकेले निर्णय लेना चुनौती हो सकता है, पर साथ आपकी असली शक्ति है।',
    'आप गहरे, रहस्यमय और भीतर तक देखने वाले हैं। सतही बातें आपको संतुष्ट नहीं करतीं — आप परिवर्तन से नहीं डरते।',
    'आप सीखने, घूमने और बड़े सपने देखने वाले हैं। स्वतंत्रता और सच बोलने की चाह आपको हर बंधन से आगे ले जाती है।',
    'आप अनुशासन, ज़िम्मेदारी और दीर्घकालिक लक्ष्यों को प्राथमिकता देते हैं। धीमा दिखने वाला आपका काम अंत में सबसे मज़बूत निकलता है।',
    'आप अलग सोचते हैं और भीड़ की राह से कतराते हैं। दोस्ती, समूह और नए विचार आपको जीवंत रखते हैं।',
    'आप संवेदनशील, कल्पनाशील और आध्यात्मिक रूप से गहरे हैं। दूसरों का दुख जल्दी छू जाता है — सीमाएँ सीखना आपका असली पाठ है।'
  ];
  const MOON_TEXT = [
    'मन में उतावलापन और नई चीज़ों की चाह; फैसले भावना से पहले लेते हैं।',
    'मन को स्थिरता और सुरक्षा चाहिए; बदलाव धीरे-धीरे स्वीकार करते हैं।',
    'मन चंचल और जिज्ञासु; बातचीत से भावनाएँ हल्की होती हैं।',
    'मन भावुक और रक्षात्मक; अपनों की परवाह बहुत गहराई से करते हैं।',
    'मन को सम्मान चाहिए; उपेक्षा जल्दी चुभती है।',
    'मन विश्लेषक और सतर्क; गलती से पहले ही सोच लेते हैं।',
    'मन संतुलन और साथी की संगति में सबसे सुकून पाता है।',
    'मन गहरा और रहस्यमय; भीतर की बातें कम ही किसी को बताते हैं।',
    'मन स्वतंत्र और आशावादी; सीखने-घूमने से ऊर्जा मिलती है।',
    'मन गंभीर और ज़िम्मेदार; भावनाओं को काम से पहले नहीं रखते।',
    'मन अलग और दूरदर्शी; भीड़ में भी अकेलापन महसूस होता है।',
    'मन कोमल और कल्पनाशील; दूसरों का दुख जल्दी अपना बना लेते हैं।'
  ];
  function pad(n) { return String(n).padStart(2, '0'); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function smooth(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function formatDateHi(iso) {
    const p = iso.split('-');
    return Number(p[2]) + ' ' + MON[Number(p[1]) - 1] + ' ' + p[0];
  }
  function formatTimeHi(hm) {
    const p = (hm || '12:00').split(':').map(Number);
    const h = p[0], m = p[1] || 0;
    let part = 'रात';
    if (h >= 5 && h < 12) part = 'प्रातः'; else if (h >= 12 && h < 16) part = 'दोपहर'; else if (h >= 16 && h < 20) part = 'शाम';
    const hh = h % 12 === 0 ? 12 : h % 12;
    return part + ' ' + hh + ':' + pad(m);
  }
  function formatMY(dt) {
    try { return dt.toLocaleDateString('hi-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }); }
    catch (e) { return dt.getUTCMonth() + 1 + '/' + dt.getUTCFullYear(); }
  }
  function tzLabel(h) {
    const sign = h >= 0 ? '+' : '-';
    const abs = Math.abs(h);
    const hh = Math.floor(abs), mm = Math.round((abs - hh) * 60);
    return 'UTC' + sign + hh + (mm ? ':' + pad(mm) : '');
  }

  function statementsFor(ch, input, rnd) {
    const moon = D.SIGNS[ch.moonSign], nak = D.NAK[ch.nakshatra];
    const sat = ch.planets.saturn, ven = ch.planets.venus, jup = ch.planets.jupiter;
    const rahu = ch.planets.rahu, ketu = ch.planets.ketu;
    const secondKey = D.SIGN_LORD[(ch.lagna + 1) % 12], secondP = ch.planets[secondKey];
    const tenthKey = D.SIGN_LORD[(ch.lagna + 9) % 12], tenthP = ch.planets[tenthKey];
    const sixthKey = D.SIGN_LORD[(ch.lagna + 5) % 12], sixthP = ch.planets[sixthKey];
    const T = D.HOUSE_THEME;
    const list = [
      'आपकी ' + moon.hi + ' राशि और ' + nak.hi + ' नक्षत्र मिलकर कहते हैं कि भीतर से आप ' + nak.trait + ' हैं — बाहर से लोग आपको अक्सर इससे अलग समझते हैं।',
      'बचपन में ' + T[sat.house - 1] + ' को लेकर आपको उम्र से पहले परिपक्व होना पड़ा; ज़िम्मेदारी उठाने की आदत आज भी बनी हुई है।',
      'आपके ' + D.SIGNS[ch.lagna].hi + ' लग्न के कारण लोग आपसे पहली मुलाकात में ' + D.FIRST_IMPRESSION[ch.lagna] + ' महसूस करते हैं।',
      T[secondP.house - 1] + ' के मामलों में पैसा आता रहा, पर खर्च भी साथ बढ़ता रहा — आपका ' + D.PLANETS[secondKey].hi + ' ' + ORD[secondP.house - 1] + ' भाव में इसी ओर इशारा करता है।',
      'करियर में कम से कम एक बार रास्ता बदला या पहली पसंद छोड़नी पड़ी — ' + D.PLANETS[tenthKey].hi + ' का ' + ORD[tenthP.house - 1] + ' भाव इसका संकेत देता है।',
      'रिश्तों में आपने ' + T[ven.house - 1] + ' को लेकर उतार-चढ़ाव देखा है; इसलिए आप भरोसा धीरे-धीरे बनाते हैं, पर एक बार जुड़ते हैं तो पूरे मन से।',
      'आपकी वाणी में सच्चाई और थोड़ी तीखी स्पष्टता है — कुछ लोग आपसे जलते हैं, तो कुछ आप पर निर्भर रहते हैं।',
      'परिवार में एक ऐसा व्यक्ति रहा जिसकी अपेक्षाएँ आपने चुपचाप पूरी कीं और अपनी इच्छाएँ पीछे रखीं।',
      'अकेले में काम करना आपको सबसे ज़्यादा सूट करता है; भीड़ में होते हुए भी मन से आप अलग रहते हैं।',
      'एक बार कोई अवसर हाथ लगते-लगते रह गया — आज भी उसका हिसाब आप मन में रखते हैं।',
      'आपकी नींद और ऊर्जा तनाव के साथ बदलती रहती है; ' + D.PLANETS[sixthKey].hi + ' की ' + ORD[sixthP.house - 1] + ' भाव स्थिति कहती है कि सेहत को टालना महंगा पड़ता है।',
      D.PLANETS.jupiter.hi + ' के ' + ORD[jup.house - 1] + ' भाव में होने से बड़ों, गुरुओं या किसी शुभचिंतक का सहयोग समय-समय पर मिलता रहा है।',
      'राहु-केतु की ' + ORD[rahu.house - 1] + '-' + ORD[ketu.house - 1] + ' धुरी बताती है कि ' + T[rahu.house - 1] + ' की ओर खिंचाव रहा, जबकि ' + T[ketu.house - 1] + ' की ओर मन कम लगा।',
      'आपकी ' + nak.hi + ' नक्षत्र की मूल आदत — ' + nak.trait + ' — तब सबसे ज़्यादा दिखती है जब आप किसी को अपना मान लेते हैं।',
      'आपके ' + D.SIGNS[ch.lagna].hi + ' लग्न के स्वामी ' + D.PLANETS[D.SIGNS[ch.lagna].lord].hi + ' ' + ORD[ch.planets[D.SIGNS[ch.lagna].lord].house - 1] + ' भाव में हैं — इसलिए ' + T[ch.planets[D.SIGNS[ch.lagna].lord].house - 1] + ' आपके हर बड़े फैसले में छाया की तरह आते हैं।'
    ];
    const out = [];
    const pool = list.map(function (_, i) { return i; });
    while (out.length < 6 && pool.length) {
      const j = Math.floor(rnd() * pool.length);
      out.push(list[pool.splice(j, 1)[0]]);
    }
    return out;
  }

  function bestPlanet(ch) {
    let best = 'jupiter', bestScore = -99;
    D.PLANET_KEYS.forEach(function (k) {
      const p = ch.planets[k];
      let s = 0;
      if ([1, 4, 7, 10].indexOf(p.house) >= 0) s += 4;
      if ([5, 9].indexOf(p.house) >= 0) s += 5;
      if ([6, 8, 12].indexOf(p.house) >= 0) s -= 3;
      if (p.retro) s -= 1;
      if (k === 'jupiter' || k === 'venus') s += 1;
      if (k === 'saturn' || k === 'rahu' || k === 'ketu') s -= 1;
      if (s > bestScore) { bestScore = s; best = k; }
    });
    return best;
  }

  function buildLifeAreas(ch, rnd) {
    const planets = ch.planets;
    return D.LIFE_AREAS.map(function (area, i) {
      const h = i + 1;
      const houseSign = (ch.lagna + i) % 12;
      const lordKey = D.SIGN_LORD[houseSign];
      const lordP = planets[lordKey];
      const occupants = D.PLANET_KEYS.filter(function (k) { return planets[k].house === h; });
      let score = 62;
      if ([1, 4, 7, 10].indexOf(lordP.house) >= 0) score += 12;
      else if ([5, 9].indexOf(lordP.house) >= 0) score += 14;
      else if ([6, 8, 12].indexOf(lordP.house) >= 0) score -= 10;
      if (lordP.retro) score -= 3;
      if (occupants.indexOf('jupiter') >= 0 || occupants.indexOf('venus') >= 0) score += 8;
      if (occupants.indexOf('saturn') >= 0 || occupants.indexOf('mars') >= 0 || occupants.indexOf('rahu') >= 0) score -= 7;
      if (h === 1 || h === 10 || h === 11) score += 4;
      score = clamp(Math.round(score + (rnd() * 7 - 3)), 46, 94);
      const strength = score >= 78 ? 'strong' : score >= 67 ? 'good' : score >= 57 ? 'mixed' : 'low';
      const text = D.AREA_INTRO[i] + ' आपके ' + ORD[h - 1] + ' भाव में ' + D.SIGNS[houseSign].hi +
        ' राशि है और उसके स्वामी ' + D.PLANETS[lordKey].hi + ' ' + D.SIGNS[lordP.sign].hi + ' राशि के ' +
        ORD[lordP.house - 1] + ' भाव में हैं — ' + D.LORD_POS_THEME[lordP.house - 1] + ' ' + D.STRENGTH[strength];
      const teaser = 'भाव-स्वामी ' + D.PLANETS[lordKey].hi + ' ' + ORD[lordP.house - 1] + ' भाव में — ' +
        D.LORD_POS_THEME[lordP.house - 1] + ' ' + D.AREA_TEASER[strength];
      return {
        n: h, hi: area.hi, short: area.hi.split(' व ')[0], glyph: area.glyph, score: score,
        strength: strength, lord: D.PLANETS[lordKey].hi, lordKey: lordKey, lordHouse: lordP.house,
        houseSign: houseSign, occupants: occupants,
        text: text, insight: D.AREA_INSIGHT[i], action: D.AREA_ACTION[i],
        teaser: teaser, remedy: D.AREA_REMEDY[i]
      };
    });
  }

  function buildSelf(ch) {
    const lagna = D.SIGNS[ch.lagna];
    const lagnaLord = ch.planets[lagna.lord];
    const moon = D.SIGNS[ch.moonSign];
    const nak = D.NAK[ch.nakshatra];
    const sat = ch.planets.saturn;
    const cur = ch.dasha.current;
    const antar = ch.dasha.antardasha;
    const best = bestPlanet(ch);
    const bestP = ch.planets[best];
    const traits = [];
    [D.TRAIT_WORD[best], D.TRAIT_WORD[nak.lordKey], D.TRAIT_WORD[lagna.lord]].forEach(function (t) {
      if (t && traits.indexOf(t) < 0) traits.push(t);
    });
    const paragraphs = [
      'आपका ' + lagna.hi + ' लग्न — ' + LAGNA_TEXT[ch.lagna] + ' लग्नेश ' + D.PLANETS[lagna.lord].hi +
        ' ' + D.SIGNS[lagnaLord.sign].hi + ' राशि के ' + ORD[lagnaLord.house - 1] + ' भाव में हैं — ' +
        D.LORD_POS_THEME[lagnaLord.house - 1] + ' ' +
        (lagnaLord.retro ? 'यह ग्रह वक्री है, इसलिए यह गुण थोड़ी देर से, अनुभव के बाद खुलता है।' : 'यह गुण आपके व्यवहार में साफ़ दिखता है।'),
      'चंद्र ' + moon.hi + ' राशि में और ' + nak.hi + ' नक्षत्र में है — ' + MOON_TEXT[ch.moonSign] + ' ' +
        nak.trait + '। इसी वजह से जब लोग आपको सिर्फ़ बाहर से आँकते हैं, तब आपके भीतर की यह परत छूट जाती है।',
      'शनि आपके ' + ORD[sat.house - 1] + ' भाव में है — ' + D.HOUSE_THEME[sat.house - 1] +
        ' के मामले में आपने उम्र से पहले परिपक्वता सीखी। ' + D.PLANETS.saturn.base +
        ' का यह स्थान कहता है कि ' + D.PLANET_LESSON.saturn + ' सीखते ही यही स्थान आपकी सबसे बड़ी ताकत बन जाता है।'
    ];
    const insights = [
      {
        tag: 'आपकी ताकत', icon: '✦', tone: 'strength',
        title: D.PLANETS[best].hi + ' की शक्ति',
        text: 'आपके ' + ORD[bestP.house - 1] + ' भाव में ' + D.PLANETS[best].hi + ' — ' + D.PLANET_GIFT[best] +
          '। ' + D.HOUSE_THEME[bestP.house - 1] + ' से जुड़े कामों में आपको स्वाभाविक बढ़त मिलती है; इसे मेहनत से और निखारें।'
      },
      {
        tag: 'आपकी चुनौती', icon: '◈', tone: 'caution',
        title: 'शनि का पाठ',
        text: 'शनि ' + ORD[sat.house - 1] + ' भाव में — ' + D.HOUSE_THEME[sat.house - 1] +
          ' को लेकर देरी या ज़िम्मेदारी आती है। ' + D.PLANET_LESSON.saturn +
          ' सीखते ही यही स्थान आपकी सबसे बड़ी ताकत बन जाता है।'
      },
      {
        tag: 'अभी का दरवाज़ा', icon: '☾', tone: 'opportunity',
        title: D.PLANETS[antar.key].hi + ' अंतर्दशा',
        text: 'अभी ' + D.PLANETS[cur.key].hi + ' महादशा में ' + D.PLANETS[antar.key].hi + ' अंतर्दशा (' +
          formatMY(antar.start) + ' – ' + formatMY(antar.end) + ') — ' + D.DASHA_FOCUS[antar.key] + ' ' +
          D.DASHA_DO[antar.key]
      }
    ];
    return {
      quote: 'लोग आपको ' + D.FIRST_IMPRESSION[ch.lagna] + ' समझते हैं, जबकि भीतर आप ' + moon.hi +
        ' राशि के मन के साथ जीते हैं — ' + MOON_TEXT[ch.moonSign],
      paragraphs: paragraphs,
      insights: insights,
      traits: traits,
      cautions: [
        'जब ' + D.HOUSE_THEME[sat.house - 1] + ' में देरी हो, तो खुद को कोसना बंद करें — वहाँ समय माँगा जाता है।',
        'अभी ' + D.PLANETS[antar.key].hi + ' अंतर्दशा में ' + D.DASHA_AVOID[antar.key] + ' से बचें।'
      ]
    };
  }

  function pastChapters(ch, input) {
    const now = new Date();
    const dob = new Date(input.dob + 'T00:00:00Z');
    const all = ch.dasha.periods;
    const done = all.filter(function (p) { return p.end <= now; });
    const list = done.slice(-3).map(function (p) {
      const ageStart = Math.max(0, Math.round((p.start - dob) / (365.2425 * 86400000)));
      const ageEnd = Math.max(ageStart, Math.round((p.end - dob) / (365.2425 * 86400000)));
      const lordP = ch.planets[p.key];
      return {
        key: p.key, current: false,
        title: D.PLANETS[p.key].hi + ' महादशा',
        range: formatMY(p.start) + ' – ' + formatMY(p.end),
        age: ageStart + '–' + ageEnd + ' वर्ष',
        text: D.DASHA_FOCUS[p.key] + ' ' + D.HOUSE_THEME[lordP.house - 1] +
          ' से जुड़ा बड़ा मोड़ इस दौर में आया।'
      };
    });
    if (list.length < 3) {
      const cur = ch.dasha.current;
      const lordP = ch.planets[cur.key];
      const ageStart = Math.max(0, Math.round((cur.start - dob) / (365.2425 * 86400000)));
      const ageNow = Math.max(ageStart, Math.round((now - dob) / (365.2425 * 86400000)));
      list.push({
        key: cur.key, current: true,
        title: D.PLANETS[cur.key].hi + ' महादशा',
        range: formatMY(cur.start) + ' – ' + formatMY(cur.end),
        age: ageStart + '–' + ageNow + ' वर्ष (अब तक)',
        text: D.DASHA_FOCUS[cur.key] + ' ' + D.HOUSE_THEME[lordP.house - 1] +
          ' से जुड़ा यह अध्याय अभी चल रहा है — अगला मोड़ अंतर्दशा बदलने पर आएगा।'
      });
    }
    return list;
  }

  function upcomingSteps(ch) {
    const now = new Date();
    const cur = ch.dasha.current;
    const subs = ch.dasha.antardashas || window.KAI.astro.subPeriods(cur);
    let idx = 0;
    for (let i = 0; i < subs.length; i++) {
      if (now >= subs[i].start && now < subs[i].end) { idx = i; break; }
    }
    let queue = subs.slice(idx).map(function (s) {
      return { key: s.key, start: s.start, end: s.end };
    });
    if (queue.length < 3) {
      const curPos = ch.dasha.periods.indexOf(cur);
      for (let p = curPos + 1; p < ch.dasha.periods.length && queue.length < 3; p++) {
        const next = ch.dasha.periods[p];
        window.KAI.astro.subPeriods(next).forEach(function (s) {
          if (queue.length < 3) queue.push({ key: s.key, start: s.start, end: s.end });
        });
      }
    }
    return queue.slice(0, 3).map(function (s, i) {
      return {
        key: s.key, start: s.start, end: s.end, current: i === 0,
        focus: D.DASHA_FOCUS[s.key], do: D.DASHA_DO[s.key], avoid: D.DASHA_AVOID[s.key]
      };
    });
  }

  function roadmapFor(ch) {
    const now = new Date();
    const rows = [];
    for (let i = 0; i < 5; i++) {
      const year = now.getFullYear() + i;
      const t = new Date(Date.UTC(year, now.getMonth(), 15, 12));
      let period = ch.dasha.periods[0], ad = null;
      for (let k = 0; k < ch.dasha.periods.length; k++) {
        if (t >= ch.dasha.periods[k].start && t < ch.dasha.periods[k].end) { period = ch.dasha.periods[k]; break; }
      }
      if (period) {
        const subs = window.KAI.astro.subPeriods(period);
        ad = subs[0];
        for (let k = 0; k < subs.length; k++) { if (t >= subs[k].start && t < subs[k].end) { ad = subs[k]; break; } }
      }
      rows.push({
        year: year,
        md: period ? period.key : 'sun',
        ad: ad ? ad.key : 'sun',
        focus: D.DASHA_FOCUS[period ? period.key : 'sun']
      });
    }
    return rows;
  }

  function buildReading(input) {
    const ch = window.KAI.astro.computeChart(input);
    const seed = hash([input.name, input.dob, input.tob, input.lat, input.lng, input.tz].join('|'));
    const rnd = mulberry32(seed);
    const lifeAreas = buildLifeAreas(ch, rnd);
    const statements = statementsFor(ch, input, rnd);
    const remedy = D.REMEDY[D.SIGNS[ch.lagna].lord];
    const id = 'r' + seed.toString(36) + '-' + hash(input.name + input.dob).toString(36);
    return {
      input: input, chart: ch, id: id, statements: statements,
      self: buildSelf(ch), chapters: pastChapters(ch, input), upcoming: upcomingSteps(ch),
      lifeAreas: lifeAreas, remedy: remedy, remedyPlanet: D.SIGNS[ch.lagna].lord,
      dasha: ch.dasha, roadmap: roadmapFor(ch),
      createdAt: new Date()
    };
  }

  function planetSummary(ch, key) {
    const p = ch.planets[key];
    const group = [1, 4, 7, 10].indexOf(p.house) >= 0 ? 'kendra' : [5, 9].indexOf(p.house) >= 0 ? 'trikona' : [6, 8, 12].indexOf(p.house) >= 0 ? 'dusthana' : 'other';
    const suffix = {
      kendra: 'व्यक्तित्व और निर्णयों पर सीधा असर डालती है; जीवन में स्थिरता देती है।',
      trikona: 'भाग्य और सृजनशीलता को बल देती है; शुभ फल देने वाली स्थिति है।',
      dusthana: 'शुरुआत में बाधा या असंतुलन दे सकती है; बाद में अनुभव से बल देती है।',
      other: 'व्यवहार और दिनचर्या को आकार देती है।'
    }[group];
    return D.PLANETS[key].base + ' से जुड़ी ऊर्जा ' + D.SIGNS[p.sign].hi + ' राशि के ' + ORD[p.house - 1] + ' भाव में सक्रिय है — ' + suffix;
  }

  window.KAI.report = {
    buildReading: buildReading,
    planetSummary: planetSummary,
    formatDateHi: formatDateHi,
    formatTimeHi: formatTimeHi,
    formatMY: formatMY,
    tzLabel: tzLabel,
    hash: hash,
    mulberry32: mulberry32,
    clamp: clamp,
    LAGNA_TEXT: LAGNA_TEXT,
    MOON_TEXT: MOON_TEXT
  };
})();
