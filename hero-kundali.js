/* Home hero: cinematic 3D kundali forming from light (silent, canvas only) */
window.KAI = window.KAI || {};
(function () {
  'use strict';
  const D = window.KAI.data;
  const TAU = Math.PI * 2;
  const LOOP = 14.6;
  const GOLD = '245,194,66';
  const FONT = '"Noto Sans Devanagari","Tiro Devanagari Hindi",serif';

  const HOUSES = [
    { x: 500, y: 250, no: '१', dy: 70 },
    { x: 250, y: 165, no: '२', dy: 62 },
    { x: 165, y: 250, no: '३', dy: 62 },
    { x: 250, y: 500, no: '४', dy: 62 },
    { x: 165, y: 750, no: '५', dy: 58 },
    { x: 250, y: 835, no: '६', dy: -58 },
    { x: 500, y: 750, no: '७', dy: -68 },
    { x: 750, y: 835, no: '८', dy: -58 },
    { x: 835, y: 750, no: '९', dy: -58 },
    { x: 750, y: 500, no: '१०', dy: 64 },
    { x: 835, y: 250, no: '११', dy: 62 },
    { x: 750, y: 165, no: '१२', dy: 62 }
  ];
  const OUTER = [
    [80, 80, 920, 80], [920, 80, 920, 920],
    [920, 920, 80, 920], [80, 920, 80, 80]
  ];
  const DIAG = [[80, 80, 920, 920], [920, 80, 80, 920]];
  const DIAMOND = [
    [500, 80, 920, 500], [920, 500, 500, 920],
    [500, 920, 80, 500], [80, 500, 500, 80]
  ];
  const BEAMS = [
    [80, 80], [500, 80], [920, 80], [920, 500],
    [920, 920], [500, 920], [80, 920], [80, 500]
  ];
  const PLANETS = [
    { text: 'के', house: 0 }, { text: 'श', house: 1 },
    { text: 'शु', house: 2 }, { text: 'चं', house: 3 },
    { text: 'गु', house: 4 }, { text: 'रा', house: 5 },
    { text: 'मं', house: 6 }, { text: 'सू', house: 9 },
    { text: 'बु', house: 10 }
  ];
  const STATUS = [
    [0.0, 'ऊर्जा जाग रही है…'],
    [1.1, 'प्रकाश-रेखाएँ फूट रही हैं…'],
    [1.9, 'भाव-रेखाएँ जुड़ रही हैं…'],
    [3.3, 'भाव संख्या लिखी जा रही है…'],
    [4.9, 'ग्रह अपनी जगह पर आ रहे हैं…'],
    [6.55, 'कुंडली सिद्ध — रिपोर्ट तैयार']
  ];

  let canvas, ctx, stageStatus, io;
  let W = 0, H = 0, DPR = 1, base = 1, originX = 0, originY = 0;
  let rotX = -0.28, rotY = -0.18, zoom = 0.9;
  let raf = null, running = false, visible = true, reduced = false, startTime = 0, lastT = 0;
  let stars = [], sparks = [], nebula = null, glowGold = null, glowCyan = null;
  let written = [], planetShown = [];

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function smooth(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }
  function easeIn(x) { return clamp(x, 0, 1) * clamp(x, 0, 1); }

  function project(x, y, z) {
    const X = (x - 500) * zoom, Y = (y - 500) * zoom;
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const x1 = X * cy + (z || 0) * sy;
    const z1 = -X * sy + (z || 0) * cy;
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const y1 = Y * cx - z1 * sx;
    const z2 = Y * sx + z1 * cx;
    const persp = 1700 / (1700 + z2);
    return { x: originX + x1 * base * persp, y: originY + y1 * base * persp, s: persp, z: z2 };
  }

  function setStatus(text) {
    if (stageStatus && stageStatus.textContent !== text) stageStatus.textContent = text;
  }

  function makeGlow(r, g, b) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(' + r + ',' + g + ',' + b + ',.95)');
    grad.addColorStop(0.55, 'rgba(' + r + ',' + g + ',' + b + ',.32)');
    grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = grad;
    x.fillRect(0, 0, 64, 64);
    return c;
  }

  function makeNebula() {
    const c = document.createElement('canvas');
    c.width = c.height = 640;
    const x = c.getContext('2d');
    const cols = [
      '80,120,220', '120,80,220', '40,160,210',
      '150,90,240', '60,100,190', '190,120,90'
    ];
    for (let i = 0; i < 12; i++) {
      const cx = Math.random() * 640, cy = Math.random() * 640;
      const r = 100 + Math.random() * 210;
      const col = cols[i % cols.length];
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(' + col + ',' + (0.14 + Math.random() * 0.12).toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(' + col + ',.04)');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 640, 640);
    }
    return c;
  }

  function makeStars() {
    stars = [];
    const count = W < 520 ? 70 : 120;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.4 + Math.random() * 1.5,
        a: 0.15 + Math.random() * 0.65,
        ph: Math.random() * TAU,
        sp: 0.4 + Math.random() * 1.6,
        blue: Math.random() > 0.72
      });
    }
  }

  function makeDust() {
    sparks = [];
    for (let i = 0; i < (W < 520 ? 36 : 58); i++) {
      const a = Math.random() * TAU;
      const d = 40 + Math.random() * Math.max(W, H) * 0.62;
      sparks.push({
        x: originX + Math.cos(a) * d,
        y: originY + Math.sin(a) * d * 0.9,
        vx: (Math.random() - 0.5) * 7,
        vy: -4 - Math.random() * 10,
        life: 2.5 + Math.random() * 4,
        max: 6,
        size: 0.7 + Math.random() * 1.7,
        gold: Math.random() > 0.28,
        tw: Math.random() * TAU
      });
    }
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    W = rect.width;
    H = rect.height;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    originX = W / 2;
    originY = H * 0.485;
    base = Math.min(W, H) * 0.86 / 1000;
    nebula = makeNebula();
    glowGold = makeGlow(255, 208, 96);
    glowCyan = makeGlow(120, 220, 255);
    makeStars();
    makeDust();
    if (reduced) draw(9.4);
  }

  function spawn(x, y, n, gold, speed) {
    if (sparks.length > 190) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = (speed || 40) * (0.25 + Math.random() * 0.9);
      sparks.push({
        x: x, y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 8,
        life: 0.35 + Math.random() * 0.8,
        max: 1.1,
        size: 0.6 + Math.random() * 1.6,
        gold: gold !== false,
        tw: Math.random() * TAU
      });
    }
  }

  function drawBackground(t, fade) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07041a');
    g.addColorStop(0.5, '#04020f');
    g.addColorStop(1, '#02010a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (nebula) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.72 * fade;
      ctx.translate(originX, originY);
      ctx.rotate(t * 0.008);
      const size = Math.max(W, H) * 1.55;
      ctx.drawImage(nebula, -size / 2, -size / 2, size, size);
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = fade * s.a * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.blue ? 'rgba(150,220,255,1)' : 'rgba(255,238,200,1)';
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLensStreak(t, fade) {
    const flash = smooth(1.0, 1.45, t) * (1 - smooth(1.7, 2.5, t));
    if (flash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = flash * 0.55 * fade;
      const g = ctx.createLinearGradient(0, originY, W, originY);
      g.addColorStop(0, 'rgba(120,200,255,0)');
      g.addColorStop(0.28, 'rgba(160,220,255,.25)');
      g.addColorStop(0.5, 'rgba(255,245,210,.9)');
      g.addColorStop(0.72, 'rgba(160,220,255,.25)');
      g.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, originY - 1.5, W, 3);
      ctx.restore();
    }

    const glow = (0.028 + 0.014 * Math.sin(t * 0.7)) * (1 - smooth(6.6, 8.4, t));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = glow * fade;
    ctx.translate(originX, originY);
    ctx.rotate(-0.62);
    const g2 = ctx.createLinearGradient(-W * 0.75, 0, W * 0.75, 0);
    g2.addColorStop(0, 'rgba(245,194,66,0)');
    g2.addColorStop(0.38, 'rgba(245,194,66,.18)');
    g2.addColorStop(0.5, 'rgba(255,240,190,.5)');
    g2.addColorStop(0.62, 'rgba(245,194,66,.18)');
    g2.addColorStop(1, 'rgba(245,194,66,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(-W * 0.75, -2, W * 1.5, 4);
    ctx.restore();
  }

  function drawCore(t, fade) {
    const c = project(500, 500, 0);
    const grow = smooth(0.15, 0.9, t);
    if (grow <= 0) return;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    const calm = 1 - 0.45 * smooth(6.1, 7.4, t);
    const R = (W < 520 ? 42 : 54) * grow * (1 + 0.05 * pulse);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = calm;

    const aura = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R * 2.1);
    aura.addColorStop(0, 'rgba(255,246,214,' + (0.82 * fade).toFixed(3) + ')');
    aura.addColorStop(0.2, 'rgba(255,210,110,' + (0.52 * fade).toFixed(3) + ')');
    aura.addColorStop(0.46, 'rgba(255,150,50,' + (0.16 * fade).toFixed(3) + ')');
    aura.addColorStop(0.74, 'rgba(190,80,235,' + (0.06 * fade).toFixed(3) + ')');
    aura.addColorStop(1, 'rgba(120,40,200,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(c.x, c.y, R * 2.1, 0, TAU);
    ctx.fill();

    // rotating fire rays
    const rays = 16;
    ctx.globalAlpha = fade * calm * (0.45 + 0.18 * pulse);
    ctx.strokeStyle = 'rgba(255,205,110,.7)';
    ctx.shadowColor = 'rgba(255,185,75,.9)';
    ctx.shadowBlur = 13;
    for (let i = 0; i < rays; i++) {
      const a = t * 0.28 + i * TAU / rays;
      const len = R * (0.3 + 0.28 * Math.abs(Math.sin(t * 1.3 + i * 1.7)));
      ctx.lineWidth = i % 2 ? 0.9 : 1.5;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * R * 0.62, c.y + Math.sin(a) * R * 0.62);
      ctx.lineTo(c.x + Math.cos(a) * (R * 0.62 + len), c.y + Math.sin(a) * (R * 0.62 + len));
      ctx.stroke();
    }

    // hot core
    const core = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R * 0.6);
    core.addColorStop(0, 'rgba(255,252,238,' + (0.95 * fade) + ')');
    core.addColorStop(0.24, 'rgba(255,226,142,' + (0.8 * fade) + ')');
    core.addColorStop(0.55, 'rgba(255,168,54,' + (0.4 * fade) + ')');
    core.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(c.x, c.y, R * 0.6, 0, TAU);
    ctx.fill();

    // fine flame ring
    ctx.globalAlpha = fade * calm * 0.55;
    ctx.strokeStyle = 'rgba(255,236,180,.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c.x, c.y, R * 0.74 + Math.sin(t * 2.4) * 2, 0, TAU);
    ctx.stroke();

    // licking flame arcs
    ctx.globalAlpha = fade * calm * 0.42;
    ctx.strokeStyle = 'rgba(255,182,70,.85)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const a = t * 0.55 + i * TAU / 8;
      const rr = R * (0.86 + 0.14 * Math.sin(t * 2.7 + i * 1.9));
      ctx.beginPath();
      ctx.arc(c.x, c.y, rr, a, a + 0.32);
      ctx.stroke();
    }

    // expanding energy rings
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.5 + i * 0.5) % 1;
      const rr = R * (0.9 + ph * 2.1);
      ctx.globalAlpha = fade * calm * (1 - ph) * 0.3;
      ctx.strokeStyle = 'rgba(255,220,140,.9)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rr, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBeams(t, fade) {
    const c = project(500, 500, 0);
    for (let i = 0; i < BEAMS.length; i++) {
      const t0 = 1.0 + i * 0.055;
      const p = easeOut((t - t0) / 0.38);
      if (p <= 0) continue;
      const b = project(BEAMS[i][0], BEAMS[i][1], 0);
      const x = c.x + (b.x - c.x) * p;
      const y = c.y + (b.y - c.y) * p;
      const fadeOut = 1 - smooth(2.35, 3.05, t);
      const alpha = fade * fadeOut;
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      const g = ctx.createLinearGradient(c.x, c.y, b.x, b.y);
      g.addColorStop(0, 'rgba(255,250,230,.95)');
      g.addColorStop(0.45, 'rgba(255,220,140,.8)');
      g.addColorStop(1, 'rgba(255,180,80,.35)');
      ctx.strokeStyle = g;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4.5;
      ctx.shadowColor = 'rgba(255,210,120,1)';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = 'rgba(255,255,245,.95)';
      ctx.lineWidth = 1.4;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(x, y);
      ctx.stroke();

      if (p < 1) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fffdf2';
        ctx.shadowColor = 'rgba(255,210,120,1)';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(x, y, 3.4, 0, TAU);
        ctx.fill();
        if (Math.random() < 0.5) spawn(x, y, 1, true, 30);
      } else if (t - t0 < 0.55) {
        const q = (t - t0) / 0.55;
        ctx.globalAlpha = alpha * (1 - q) * 0.8;
        ctx.strokeStyle = 'rgba(255,235,170,.9)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4 + q * 26, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawEnergyLine(a, b, start, dur, t, fade, width) {
    const p = easeOut((t - start) / dur);
    if (p <= 0) return;
    const A = project(a[0], a[1], 0);
    const B = project(b[0], b[1], 0);
    const x = A.x + (B.x - A.x) * p;
    const y = A.y + (B.y - A.y) * p;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // wide soft bloom
    ctx.globalAlpha = fade * 0.19;
    ctx.strokeStyle = 'rgba(245,180,70,1)';
    ctx.lineWidth = width * 4.2;
    ctx.shadowColor = 'rgba(255,190,80,.9)';
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    // main gold line
    const g = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
    g.addColorStop(0, 'rgba(245,194,66,.45)');
    g.addColorStop(0.5, 'rgba(255,238,180,.95)');
    g.addColorStop(1, 'rgba(245,194,66,.45)');
    ctx.globalAlpha = fade * 0.92;
    ctx.strokeStyle = g;
    ctx.lineWidth = width;
    ctx.shadowColor = 'rgba(245,194,66,.95)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    // white hot center
    ctx.globalAlpha = fade * 0.7;
    ctx.strokeStyle = 'rgba(255,252,235,.95)';
    ctx.lineWidth = Math.max(0.55, width * 0.32);
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    if (p < 1) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#fffdf4';
      ctx.shadowColor = 'rgba(255,210,120,1)';
      ctx.shadowBlur = 28;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2, width * 1.25), 0, TAU);
      ctx.fill();
      if (Math.random() < 0.42) spawn(x, y, 1, true, 34);
    }
    ctx.restore();
  }

  function drawChart(t, fade) {
    for (let i = 0; i < OUTER.length; i++) {
      drawEnergyLine([OUTER[i][0], OUTER[i][1]], [OUTER[i][2], OUTER[i][3]], 1.75 + i * 0.14, 0.4, t, fade, 2.0);
    }
    for (let i = 0; i < DIAMOND.length; i++) {
      drawEnergyLine([DIAMOND[i][0], DIAMOND[i][1]], [DIAMOND[i][2], DIAMOND[i][3]], 2.3 + i * 0.12, 0.38, t, fade, 1.7);
    }
    for (let i = 0; i < DIAG.length; i++) {
      drawEnergyLine([DIAG[i][0], DIAG[i][1]], [DIAG[i][2], DIAG[i][3]], 2.82 + i * 0.14, 0.4, t, fade, 1.2);
    }
  }

  function drawGlints(t, fade) {
    if (t < 7.2) return;
    const per = 3.6;
    const q = ((t - 7.2) % per) / per;
    const corners = [[80, 80], [920, 80], [920, 920], [80, 920], [80, 80]];
    const total = 3;
    const seg = q * total;
    const i = Math.floor(seg);
    const f = seg - i;
    if (i >= 3) return;
    const a = corners[i], b = corners[i + 1];
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f;
    const p = project(x, y, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade * 0.9;
    ctx.fillStyle = glowGold;
    ctx.drawImage(glowGold, p.x - 13, p.y - 13, 26, 26);
    ctx.restore();
  }

  function drawTextOnPlane(text, x, y, size, color, alpha, clipP, glow, scale, stroke) {
    if (alpha <= 0.01 || !text) return;
    const o = project(x, y, 0);
    const ex = project(x + 10, y, 0);
    const ey = project(x, y + 10, 0);
    const sc = scale == null ? 1 : scale;
    const a = (ex.x - o.x) / 10 * sc;
    const b = (ex.y - o.y) / 10 * sc;
    const c = (ey.x - o.x) / 10 * sc;
    const d = (ey.y - o.y) / 10 * sc;
    ctx.save();
    ctx.transform(a, b, c, d, o.x, o.y);
    ctx.globalAlpha = alpha;
    ctx.font = '600 ' + size + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width;
    if (clipP < 1) {
      ctx.beginPath();
      ctx.rect(-w / 2 - 8, -size * 0.82, (w + 16) * clipP, size * 1.64);
      ctx.clip();
    }
    ctx.shadowColor = glow || 'rgba(255,200,90,.95)';
    ctx.shadowBlur = Math.min(16, size * 0.24);
    if (stroke) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.085;
      ctx.strokeStyle = stroke;
      ctx.strokeText(text, 0, 0);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();

    if (clipP > 0 && clipP < 1) {
      const sx = project(x + (-w / 2 + (w + 16) * clipP), y, 0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fffdf4';
      ctx.shadowColor = glow || 'rgba(255,210,120,1)';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(sx.x, sx.y, 2.7, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawNumbers(t, fade) {
    for (let i = 0; i < HOUSES.length; i++) {
      const h = HOUSES[i];
      const t0 = 3.4 + i * 0.14;
      const p = smooth(t0, t0 + 0.38, t);
      if (p <= 0) continue;
      drawTextOnPlane(h.no, h.x, h.y, 62, 'rgba(255,244,204,1)', fade * p, p, 'rgba(255,200,90,.9)', 1);
      if (p >= 1 && !written[i]) {
        written[i] = true;
        const pt = project(h.x, h.y, 0);
        spawn(pt.x, pt.y, 2, true, 26);
      }
    }
  }

  function drawPlanets(t, fade) {
    for (let i = 0; i < PLANETS.length; i++) {
      const pl = PLANETS[i];
      const t0 = 4.95 + i * 0.14;
      const prog = smooth(t0, t0 + 0.3, t);
      if (prog <= 0) continue;
      const h = HOUSES[pl.house];
      const py = h.y + (h.dy || 62);
      const pr = project(h.x, py, 0);
      const pop = 1 + 0.18 * (1 - prog);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * prog * 0.5;
      ctx.fillStyle = glowGold;
      ctx.drawImage(glowGold, pr.x - 10 * prog, pr.y - 10 * prog, 20 * prog, 20 * prog);
      ctx.globalAlpha = fade * prog * 0.95;
      ctx.fillStyle = 'rgba(255,244,205,.95)';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 1.8, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = fade * (1 - prog) * 0.55;
      ctx.strokeStyle = 'rgba(255,225,150,.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 4 + (1 - prog) * 16, 0, TAU);
      ctx.stroke();
      ctx.restore();
      drawTextOnPlane(pl.text, h.x, py, 42, 'rgba(252,247,255,1)', fade * prog, 1, 'rgba(200,150,255,.8)', pop);
      if (prog >= 1 && !planetShown[i]) {
        planetShown[i] = true;
        spawn(pr.x, pr.y, 2, Math.random() > 0.4, 22);
      }
    }
  }

  function drawOm(t, fade) {
    const p = smooth(5.9, 6.55, t);
    if (p <= 0) return;
    const c = project(500, 500, 0);
    const flash = smooth(5.9, 6.05, t) * (1 - smooth(6.05, 6.5, t));
    if (flash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * flash * 0.7;
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(W, H) * 0.55);
      g.addColorStop(0, 'rgba(255,255,245,1)');
      g.addColorStop(0.25, 'rgba(255,225,150,.6)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    const sc = 0.7 + 0.3 * easeOut(p);
    drawTextOnPlane('ॐ', 500, 500, 112, 'rgba(255,247,214,1)', fade * p, 1, 'rgba(255,215,120,.95)', sc, 'rgba(30,10,48,.86)');
  }

  function updateSparks(t) {
    let dt = t - lastT;
    if (dt < 0 || dt > 0.2) dt = 0.016;
    lastT = t;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.985;
      s.vy = s.vy * 0.985 + 6 * dt;
    }
    if (t > 1 && t < 12 && sparks.length < 140 && Math.random() < 0.6) {
      const a = Math.random() * TAU;
      const d = 20 + Math.random() * 30;
      sparks.push({
        x: originX + Math.cos(a) * d,
        y: originY + Math.sin(a) * d,
        vx: Math.cos(a) * (12 + Math.random() * 36),
        vy: Math.sin(a) * (12 + Math.random() * 36) - 4,
        life: 0.7 + Math.random() * 1.6,
        max: 2.3,
        size: 0.6 + Math.random() * 1.5,
        gold: Math.random() > 0.22,
        tw: Math.random() * TAU
      });
    }
  }

  function drawSparks(t, fade) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const a = clamp(s.life / s.max, 0, 1);
      const tw = 0.65 + 0.35 * Math.sin(t * 7 + s.tw);
      ctx.globalAlpha = fade * a * tw;
      const size = s.size * (W / 420) * 7;
      ctx.drawImage(s.gold ? glowGold : glowCyan, s.x - size / 2, s.y - size / 2, size, size);
    }
    ctx.restore();
  }

  function draw(t) {
    if (!ctx || !W) return;
    const fadeIn = smooth(0, 0.5, t);
    const fadeOut = 1 - smooth(13.3, 14.45, t);
    const fade = Math.min(fadeIn, fadeOut);

    zoom = 0.9 + 0.13 * smooth(0, 5.4, t) + 0.008 * Math.sin(t * 0.4);
    rotY = -0.22 + 0.255 * smooth(0, 5, t) + 0.018 * Math.sin(t * 0.31);
    rotX = -0.3 + 0.17 * smooth(0, 4.6, t) + 0.014 * Math.sin(t * 0.23);

    updateSparks(t);
    ctx.clearRect(0, 0, W, H);
    drawBackground(t, fade);
    drawLensStreak(t, fade);
    drawCore(t, fade);
    drawBeams(t, fade);
    drawChart(t, fade);
    drawGlints(t, fade);
    drawNumbers(t, fade);
    drawPlanets(t, fade);
    drawOm(t, fade);
    drawSparks(t, fade);

    let label = STATUS[0][1];
    for (let i = 0; i < STATUS.length; i++) if (t >= STATUS[i][0]) label = STATUS[i][1];
    setStatus(label);
    if (window.KAI.heroKundali) window.KAI.heroKundali.t = t;
  }

  function frame(now) {
    if (!running) return;
    if (!startTime) { startTime = now; lastT = 0; }
    const t = ((now - startTime) / 1000) % LOOP;
    if (t < lastT) {
      written = []; planetShown = [];
      makeDust();
    }
    draw(t);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduced || !ctx) return;
    running = true;
    startTime = 0;
    lastT = 0;
    written = []; planetShown = [];
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function init() {
    canvas = document.getElementById('kundaliCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    stageStatus = document.getElementById('stageStatus');
    reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resize();
    if (reduced) {
      draw(9.4);
      return;
    }
    const wrap = canvas.closest('.stage-canvas-wrap') || canvas;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible) start(); else stop();
        });
      }, { threshold: 0.12 });
      io.observe(wrap);
    } else {
      start();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (visible) start();
    });
    window.addEventListener('resize', resize);
    start();
  }

  window.KAI.heroKundali = { init: init };
})();
