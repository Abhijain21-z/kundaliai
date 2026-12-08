/* SVG visuals: north-indian chart + zodiac wheel */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data;
  const SIGN_POS = [[150, 58], [78, 22], [22, 78], [58, 150], [22, 222], [78, 278], [150, 242], [222, 278], [278, 222], [242, 150], [278, 78], [222, 22]];
  const GOLD = 'rgba(245,194,66,.55)';
  const GOLD_DIM = 'rgba(245,194,66,.28)';
  const DV = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  function dv(n) { return String(n).split('').map(function (c) { return DV[Number(c)] || c; }).join(''); }

  function chartSVG(ch) {
    const lagna = ch.lagna;
    const groups = {};
    D.PLANET_KEYS.forEach(function (k) {
      const p = ch.planets[k];
      const h = ((p.sign - lagna + 12) % 12) + 1;
      (groups[h] = groups[h] || []).push({ t: D.PLANETS[k].abbr + (p.retro ? '*' : ''), key: k });
    });
    let svg = '<svg viewBox="0 0 300 300" role="img" aria-label="उत्तर भारतीय कुंडली चक्र">';
    svg += '<defs><radialGradient id="chartBg" cx="50%" cy="40%" r="75%"><stop offset="0%" stop-color="#241547"/><stop offset="100%" stop-color="#0e0722"/></radialGradient></defs>';
    svg += '<rect x="1" y="1" width="298" height="298" rx="12" fill="url(#chartBg)" stroke="' + GOLD + '" stroke-width="1.4"/>';
    svg += '<path d="M150 1 L299 150 L150 299 L1 150 Z" fill="none" stroke="' + GOLD + '" stroke-width="1.1"/>';
    svg += '<path d="M1 1 L299 299 M299 1 L1 299" fill="none" stroke="' + GOLD_DIM + '" stroke-width="1"/>';
    for (let h = 1; h <= 12; h++) {
      const pos = SIGN_POS[h - 1];
      const signNo = ((lagna + h - 1) % 12) + 1;
      svg += '<text x="' + pos[0] + '" y="' + pos[1] + '" text-anchor="middle" font-size="10" fill="rgba(245,194,66,.7)" font-family="Noto Sans Devanagari, sans-serif">' + dv(signNo) + '</text>';
      const list = groups[h] || [];
      list.forEach(function (p, i) {
        const row = Math.floor(i / 2), col = i % 2;
        const dx = list.length === 1 ? 0 : (col === 0 ? -13 : 13);
        const x = pos[0] + dx, y = pos[1] + 15 + row * 13;
        svg += '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="9.5" fill="#f4ecff" font-family="Noto Sans Devanagari, sans-serif">' + p.t + '</text>';
      });
    }
    if (groups[1] && groups[1].length === 0) { /* noop */ }
    svg += '<text x="150" y="16" text-anchor="middle" font-size="8" fill="rgba(245,194,66,.8)" font-family="Noto Sans Devanagari, sans-serif">लग्न</text>';
    svg += '</svg>';
    return svg;
  }

  function wheelSVG() {
    let s = '<svg viewBox="0 0 400 400" role="img" aria-label="राशि चक्र">';
    s += '<defs>';
    s += '<radialGradient id="sunG" cx="38%" cy="32%" r="70%"><stop offset="0%" stop-color="#ffe9a3"/><stop offset="45%" stop-color="#f5c242"/><stop offset="100%" stop-color="#b97718"/></radialGradient>';
    s += '<radialGradient id="haloG" cx="50%" cy="50%" r="50%"><stop offset="55%" stop-color="rgba(168,85,247,.35)"/><stop offset="100%" stop-color="rgba(168,85,247,0)"/></radialGradient>';
    s += '<filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    s += '</defs>';
    s += '<circle cx="200" cy="200" r="196" fill="url(#haloG)"/>';
    s += '<circle cx="200" cy="200" r="188" fill="none" stroke="rgba(245,194,66,.5)" stroke-width=".8"/>';
    s += '<g class="wheel-spin"><circle cx="200" cy="200" r="176" fill="none" stroke="rgba(245,194,66,.32)" stroke-width=".9" stroke-dasharray="2 7"/></g>';
    s += '<circle cx="200" cy="200" r="158" fill="none" stroke="rgba(245,194,66,.3)" stroke-width=".8"/>';
    s += '<circle cx="200" cy="200" r="126" fill="none" stroke="rgba(245,194,66,.22)" stroke-width=".8"/>';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 - 90) * Math.PI / 180;
      const x1 = 200 + 126 * Math.cos(a), y1 = 200 + 126 * Math.sin(a);
      const x2 = 200 + 188 * Math.cos(a), y2 = 200 + 188 * Math.sin(a);
      s += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="rgba(245,194,66,.16)" stroke-width=".8"/>';
      const gx = 200 + 143 * Math.cos(a), gy = 200 + 143 * Math.sin(a) + 5;
      s += '<text x="' + gx.toFixed(1) + '" y="' + gy.toFixed(1) + '" text-anchor="middle" font-size="17" fill="#f3d98d" filter="url(#glow)" font-family="serif">' + D.SIGNS[i].sym + '</text>';
      const dx = 200 + 183 * Math.cos(a - Math.PI / 12), dy = 200 + 183 * Math.sin(a - Math.PI / 12);
      s += '<circle cx="' + dx.toFixed(1) + '" cy="' + dy.toFixed(1) + '" r="1.6" fill="#f5c242" opacity=".8"/>';
    }
    s += '<g class="wheel-spin-rev">';
    for (let i = 0; i < 9; i++) {
      const a = i * 40 * Math.PI / 180;
      s += '<circle cx="' + (200 + 112 * Math.cos(a)).toFixed(1) + '" cy="' + (200 + 112 * Math.sin(a)).toFixed(1) + '" r="1.4" fill="#c084fc" opacity=".7"/>';
    }
    s += '</g>';
    for (let i = 0; i < 24; i++) {
      const a = i * 15 * Math.PI / 180;
      s += '<line x1="' + (200 + 92 * Math.cos(a)).toFixed(1) + '" y1="' + (200 + 92 * Math.sin(a)).toFixed(1) + '" x2="' + (200 + 101 * Math.cos(a)).toFixed(1) + '" y2="' + (200 + 101 * Math.sin(a)).toFixed(1) + '" stroke="rgba(245,194,66,.7)" stroke-width="1.4"/>';
    }
    s += '<circle cx="200" cy="200" r="92" fill="url(#sunG)" filter="url(#glow)"/>';
    s += '<circle cx="200" cy="200" r="78" fill="#1c0f38" stroke="rgba(245,194,66,.65)" stroke-width="1.4"/>';
    s += '<circle cx="200" cy="200" r="70" fill="none" stroke="rgba(245,194,66,.28)" stroke-width=".8" stroke-dasharray="1 5"/>';
    s += '<text x="200" y="222" text-anchor="middle" font-size="56" fill="#f5c242" font-family="Tiro Devanagari Hindi, serif">ॐ</text>';
    s += '</svg>';
    return s;
  }

  window.KAI.chart = { chartSVG: chartSVG, wheelSVG: wheelSVG };
})();
