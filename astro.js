/* Vedic astronomy engine (client-side, Meeus/Schlyter approximations) */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const sin = function (d) { return Math.sin(d * D2R); };
  const cos = function (d) { return Math.cos(d * D2R); };
  const tan = function (d) { return Math.tan(d * D2R); };
  function norm(d) { return ((d % 360) + 360) % 360; }
  function atan2d(y, x) { return Math.atan2(y, x) * R2D; }
  function round(n, p) { const f = Math.pow(10, p || 0); return Math.round(n * f) / f; }

  function gregorianJD(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function toJD(dob, tob, tz) {
    const p = dob.split('-').map(Number);
    const t = (tob || '12:00').split(':').map(Number);
    const frac = ((t[0] || 0) + (t[1] || 0) / 60 - (tz || 5.5)) / 24;
    return gregorianJD(p[0], p[1], p[2] + frac);
  }

  const ayanamsa = function (jd) { return 23.85313 + ((jd - 2451545) / 365.25) * 0.0139691; };

  function sunData(jd) {
    const T = (jd - 2451545) / 36525;
    const L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = norm(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
    const v = M + C;
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
    const R = 1.000001018 * (1 - e * e) / (1 + e * cos(v));
    return { lon: norm(L0 + C), R: R };
  }

  function moonLon(jd) {
    const T = (jd - 2451545) / 36525, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    const L = norm(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = norm(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = norm(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = norm(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
    const s = 6.288774 * sin(Mp) + 1.274027 * sin(2 * D - Mp) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * Mp)
      - 0.185116 * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * Mp) + 0.057066 * sin(2 * D - M - Mp)
      + 0.053322 * sin(2 * D + Mp) + 0.045758 * sin(2 * D - M) - 0.040923 * sin(M - Mp) - 0.034720 * sin(D)
      - 0.030383 * sin(M + Mp) + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(Mp + 2 * F) + 0.010980 * sin(Mp - 2 * F)
      + 0.010675 * sin(4 * D - Mp) + 0.010034 * sin(3 * Mp) + 0.008548 * sin(4 * D - 2 * Mp) - 0.007888 * sin(2 * D + M - Mp);
    return norm(L + s / 1000000);
  }

  const EL = {
    mercury: [48.3313, 3.24587e-5, 7.0047, 5.0e-8, 29.1241, 1.01444e-5, 0.387098, 0, 0.205635, 5.59e-10, 168.6562, 4.0923344368],
    venus: [76.6799, 2.46590e-5, 3.3946, 2.75e-8, 54.8910, 1.38374e-5, 0.723330, 0, 0.006773, -1.302e-9, 48.0052, 1.6021302244],
    mars: [49.5574, 2.11081e-5, 1.8497, -1.78e-8, 286.5016, 2.92961e-5, 1.523688, 0, 0.093405, 2.516e-9, 18.6021, 0.5240207766],
    jupiter: [100.4542, 2.76854e-5, 1.3030, -1.557e-7, 273.8777, 1.64505e-5, 5.20256, 0, 0.048498, 4.469e-9, 19.8950, 0.0830853001],
    saturn: [113.6634, 2.38980e-5, 2.4886, -1.081e-7, 339.3939, 2.97661e-5, 9.55475, 0, 0.055546, -9.499e-9, 316.9670, 0.0334442282]
  };

  function helio(key, d) {
    const e = EL[key];
    const N = norm(e[0] + e[1] * d), inc = e[2] + e[3] * d, w = e[4] + e[5] * d;
    const a = e[6] + e[7] * d, ec = e[8] + e[9] * d, M = norm(e[10] + e[11] * d);
    const Mr = M * D2R;
    let E = Mr + ec * Math.sin(Mr) * (1 + ec * Math.cos(Mr));
    for (let i = 0; i < 5; i++) E = E - (E - ec * Math.sin(E) - Mr) / (1 - ec * Math.cos(E));
    const xv = a * (Math.cos(E) - ec);
    const yv = a * Math.sqrt(1 - ec * ec) * Math.sin(E);
    const cN = cos(N), sN = sin(N), cw = cos(w), sw = sin(w), ci = cos(inc), si = sin(inc);
    const x = (cw * cN - sw * sN * ci) * xv + (-sw * cN - cw * sN * ci) * yv;
    const y = (cw * sN + sw * cN * ci) * xv + (-sw * sN + cw * cN * ci) * yv;
    const z = (sw * si) * xv + (cw * si) * yv;
    return { x: x, y: y, z: z };
  }

  function geoLon(jd, key) {
    const d = jd - 2451543.5;
    const sun = sunData(jd);
    const ex = -sun.R * cos(sun.lon), ey = -sun.R * sin(sun.lon);
    const h = helio(key, d);
    return norm(atan2d(h.y - ey, h.x - ex));
  }

  function retrograde(jd, key) {
    const a = geoLon(jd - 0.5, key), b = geoLon(jd + 0.5, key);
    let diff = ((b - a + 540) % 360) - 180;
    return diff < 0;
  }

  function ascendant(jd, lat, lng) {
    const T = (jd - 2451545) / 36525;
    const gmst = norm(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - T * T * T / 38710000);
    const ramc = norm(gmst + lng);
    const eps = 23.439291 - 0.0130042 * T;
    const y = cos(ramc);
    const x = -(sin(ramc) * cos(eps) + tan(lat) * sin(eps));
    return norm(atan2d(y, x));
  }

  function addDays(dt, days) { return new Date(dt.getTime() + days * 86400000); }

  function computeDasha(moonSid, birthUTC, now) {
    const span = 360 / 27;
    const nak = Math.floor(moonSid / span) % 27;
    const idx = nak % 9;
    const frac = (moonSid % span) / span;
    const firstBalance = window.KAI.data.DASHA_YEARS[window.KAI.data.DASHA_ORDER[idx]] * (1 - frac);
    const periods = [];
    let cur = new Date(birthUTC.getTime());
    let end = addDays(cur, firstBalance * 365.2425);
    periods.push({ key: window.KAI.data.DASHA_ORDER[idx], start: cur, end: end });
    cur = end;
    for (let i = 1; i <= 9; i++) {
      const k = window.KAI.data.DASHA_ORDER[(idx + i) % 9];
      end = addDays(cur, window.KAI.data.DASHA_YEARS[k] * 365.2425);
      periods.push({ key: k, start: cur, end: end });
      cur = end;
    }
    let current = periods[periods.length - 1];
    for (let i = 0; i < periods.length; i++) {
      if (now >= periods[i].start && now < periods[i].end) { current = periods[i]; break; }
    }
    const subs = subPeriods(current);
    let antar = subs[subs.length - 1];
    for (let i = 0; i < subs.length; i++) { if (now >= subs[i].start && now < subs[i].end) { antar = subs[i]; break; } }
    return { nak: nak, periods: periods, current: current, antardashas: subs, antardasha: antar };
  }

  function subPeriods(period) {
    const total = period.end.getTime() - period.start.getTime();
    const idx = window.KAI.data.DASHA_ORDER.indexOf(period.key);
    let cur = new Date(period.start.getTime());
    const out = [];
    for (let i = 0; i < 9; i++) {
      const k = window.KAI.data.DASHA_ORDER[(idx + i) % 9];
      const yrs = window.KAI.data.DASHA_YEARS[k];
      const end = new Date(cur.getTime() + total * (yrs / 120));
      out.push({ key: k, start: cur, end: end });
      cur = end;
    }
    return out;
  }

  function computeChart(input) {
    const data = window.KAI.data;
    const jd = toJD(input.dob, input.tob, input.tz);
    if (!isFinite(jd)) throw new Error('bad date');
    const ay = ayanamsa(jd);
    const sunTrop = sunData(jd).lon;
    const moonTrop = moonLon(jd);
    const ascTrop = ascendant(jd, input.lat, input.lng);
    const sid = function (x) { return norm(x - ay); };
    const sunSid = sid(sunTrop), moonSid = sid(moonTrop), ascSid = sid(ascTrop);
    const lagna = Math.floor(ascSid / 30);
    const span = 360 / 27;

    const planets = {};
    data.PLANET_KEYS.forEach(function (key) {
      let lon, retro;
      if (key === 'sun') { lon = sunSid; retro = false; }
      else if (key === 'moon') { lon = moonSid; retro = false; }
      else if (key === 'rahu') {
        const T = (jd - 2451545) / 36525;
        lon = sid(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000);
        retro = true;
      } else if (key === 'ketu') {
        const T = (jd - 2451545) / 36525;
        lon = sid(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000 + 180);
        retro = true;
      } else {
        lon = sid(geoLon(jd, key));
        retro = retrograde(jd, key);
      }
      const sign = Math.floor(lon / 30);
      const deg = lon % 30;
      const nk = Math.floor(lon / span) % 27;
      planets[key] = {
        key: key, lon: lon, sign: sign, deg: deg,
        signName: data.SIGNS[sign].hi,
        house: ((sign - lagna + 12) % 12) + 1,
        nakshatra: nk, pada: Math.floor((lon % span) / (span / 4)) + 1,
        retro: retro
      };
    });

    const elong = norm(moonTrop - sunTrop);
    const tithi = Math.min(30, Math.floor(elong / 12) + 1);
    const yoga = Math.floor(norm(moonSid + sunSid) / span) % 27;
    const weekdays = data.VAAR;
    const p = input.dob.split('-').map(Number);
    const weekday = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    const birthUTC = new Date(Date.UTC(p[0], p[1] - 1, p[2], 0, 0, 0));
    const dasha = computeDasha(moonSid, birthUTC, new Date());

    return {
      jd: jd, ayanamsa: ay, lagna: lagna, lagnaDeg: ascSid % 30,
      moonSign: Math.floor(moonSid / 30), moonDeg: moonSid % 30,
      sunSign: Math.floor(sunSid / 30), sunDeg: sunSid % 30,
      nakshatra: Math.floor(moonSid / span) % 27,
      nakshatraDeg: moonSid % span,
      pada: Math.floor((moonSid % span) / (span / 4)) + 1,
      tithi: tithi, paksha: tithi <= 15 ? 'शुक्ल' : 'कृष्ण',
      pakshaTithi: ((tithi - 1) % 15) + 1,
      yoga: yoga, weekday: weekday,
      moonPhase: Math.round((1 - Math.cos(elong * D2R)) / 2 * 100),
      planets: planets, dasha: dasha,
      ascendant: { lon: ascSid, sign: lagna, deg: ascSid % 30 }
    };
  }

  window.KAI.astro = {
    computeChart: computeChart,
    subPeriods: subPeriods,
    norm: norm,
    toJD: toJD,
    ayanamsa: ayanamsa,
    sunData: sunData,
    moonLon: moonLon
  };
})();
