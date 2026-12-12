/* Phone hero: "your audience is already talking".
   Followers orbit the creator; now and then one asks something,
   and the question travels to the centre. Canvas 2D. */
(function () {
  var wrap = document.getElementById('echo');
  if (!wrap) return;
  var cv = wrap.querySelector('canvas'), g = cv.getContext('2d');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var Q = ['where do I even start?', 'can you post the full plan?', 'do you have a guide for this?',
    'how did you learn this?', 'please make a course', 'what would you do first?',
    'is there a beginner version?', 'can you break this down?', 'I need this in my life'];
  var sc = 1, W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), cx = 0, cy = 0;
  var rings = [], dots = [], chips = [], pulses = [], qi = 0, nextAt = 0.6, last = 0, t = 0;

  function size() {
    W = wrap.clientWidth; H = wrap.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc = W > 600 ? 1.35 : 1;
    var base = Math.min(W * 0.46, H * 0.56);
    cx = W / 2; cy = Math.max(H * 0.45, base * 0.44 * 0.7 + 66);
    rings = [0.42, 0.7, 1].map(function (k) { return { rx: base * k, ry: base * k * 0.44 }; });
    if (!dots.length) {
      [12, 20, 28].forEach(function (n, r) {
        for (var i = 0; i < n; i++) dots.push({ r: r, a: (i / n) * Math.PI * 2 + r * 0.4 + Math.random() * 0.15, s: 0.05 - r * 0.012, lit: 0 });
      });
    }
  }
  function pos(d) {
    var R = rings[d.r], z = Math.sin(d.a);
    return { x: cx + Math.cos(d.a) * R.rx, y: cy + z * R.ry, z: z };
  }
  function rr(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function ask() {
    // pick a dot on the outer two rings, in front, not already lit
    var up = qi % 2 === 0 && H > 300; // short screens: questions only go below, away from the button
    var pool = dots.filter(function (d) { var p = pos(d); return d.r === 1 && (up ? p.z < -0.3 : p.z > 0.3) && Math.abs(Math.cos(d.a)) > 0.3 && !d.lit; });
    if (!pool.length) return;
    var d = pool[(Math.random() * pool.length) | 0];
    d.lit = 1;
    chips.push({ d: d, q: Q[qi++ % Q.length], t: 0, up: up });
  }
  function drawRings() {
    g.lineWidth = 1;
    rings.forEach(function (R, i) {
      g.strokeStyle = 'rgba(236,233,226,' + (0.07 + i * 0.015) + ')';
      g.setLineDash(i === 2 ? [2, 5] : []);
      g.beginPath(); g.ellipse(cx, cy, R.rx, R.ry, 0, 0, Math.PI * 2); g.stroke();
    });
    g.setLineDash([]);
  }
  function drawDot(d) {
    var p = pos(d), k = (p.z + 1) / 2, r = 1.6 + k * 1.6 + d.lit * 2.2;
    if (d.lit) {
      var gl = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16);
      gl.addColorStop(0, 'rgba(214,200,255,' + 0.5 * d.lit + ')'); gl.addColorStop(1, 'rgba(214,200,255,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(p.x, p.y, 16, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(236,233,226,' + (0.22 + k * 0.4 + d.lit * 0.4) + ')';
    g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
  }
  function drawCentre() {
    pulses.forEach(function (p) {
      var e = p.t / 1.4, rad = (30 + e * 46) * sc;
      g.strokeStyle = 'rgba(236,233,226,' + (0.35 * (1 - e)) + ')'; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke();
    });
    var glow = g.createRadialGradient(cx, cy, 0, cx, cy, 70 * sc);
    glow.addColorStop(0, 'rgba(190,175,255,0.22)'); glow.addColorStop(1, 'rgba(190,175,255,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, 70 * sc, 0, Math.PI * 2); g.fill();
    // the creator's profile ring
    var ring = g.createLinearGradient(cx - 28 * sc, cy - 28 * sc, cx + 28 * sc, cy + 28 * sc);
    ring.addColorStop(0, '#c9bdf5'); ring.addColorStop(0.5, '#f0c9ae'); ring.addColorStop(1, '#b9e3cf');
    g.lineWidth = 2.2; g.strokeStyle = ring;
    g.beginPath(); g.arc(cx, cy, 26 * sc, t * 0.4, t * 0.4 + Math.PI * 2); g.stroke();
    g.fillStyle = '#1b1b1d'; g.beginPath(); g.arc(cx, cy, 22 * sc, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(236,233,226,0.92)'; g.font = '500 ' + Math.round(13 * sc) + 'px "Inter Tight", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('you', cx, cy + 0.5);
  }
  function drawChip(c) {
    var p = pos(c.d), a = c.t < 0.35 ? c.t / 0.35 : c.t > 2.3 ? Math.max(0, 1 - (c.t - 2.3) / 0.45) : 1;
    // the question travels to the centre
    if (c.t > 0.5 && c.t < 1.8) {
      var e = (c.t - 0.5) / 1.3, ee = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
      var dl = Math.hypot(cx - p.x, cy - p.y) || 1, ex = cx - (cx - p.x) / dl * 30 * sc, ey = cy - (cy - p.y) / dl * 30 * sc;
      var qx = p.x + (ex - p.x) * ee, qy = p.y + (ey - p.y) * ee;
      var ln = g.createLinearGradient(p.x, p.y, qx, qy);
      ln.addColorStop(0, 'rgba(214,200,255,0)'); ln.addColorStop(1, 'rgba(214,200,255,' + 0.55 * (1 - e * 0.5) + ')');
      g.strokeStyle = ln; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(qx, qy); g.stroke();
      g.fillStyle = 'rgba(240,236,255,0.95)'; g.beginPath(); g.arc(qx, qy, 2.4, 0, Math.PI * 2); g.fill();
    }
    if (a <= 0) return;
    g.font = '500 ' + Math.round(13 * (sc > 1 ? 1.15 : 1)) + 'px "Inter Tight", system-ui, sans-serif';
    var w = g.measureText(c.q).width + 24 * sc, h = 30 * (sc > 1 ? 1.15 : 1);
    var x = Math.max(6, Math.min(W - w - 6, p.x - w / 2)), y = c.up ? p.y - h - 12 - (1 - a) * 6 : p.y + 12 + (1 - a) * 6;
    y = Math.min(y, H - h - 2);
    g.globalAlpha = a;
    rr(x, y, w, h, h / 2); g.fillStyle = 'rgba(236,233,226,0.95)'; g.fill();
    g.fillStyle = '#1b1b1d'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(c.q, x + 12 * sc, y + h / 2 + 0.5);
    g.globalAlpha = 1;
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    drawRings();
    var back = [], front = [];
    dots.forEach(function (d) { (pos(d).z < 0 ? back : front).push(d); });
    back.forEach(drawDot);
    drawCentre();
    front.forEach(drawDot);
    chips.forEach(drawChip);
    if (cy + rings[2].ry + 52 > H) return;
    g.globalAlpha = 1; g.font = '400 12px "IBM Plex Mono", ui-monospace, monospace';
    g.fillStyle = 'rgba(236,233,226,0.5)'; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText('Your followers are already telling you.', cx, cy + rings[2].ry + 34);
  }
  function step(dt) {
    t += dt;
    dots.forEach(function (d) { d.a += d.s * dt; if (d.lit && !chips.some(function (c) { return c.d === d; })) d.lit = Math.max(0, d.lit - dt * 1.5); });
    chips.forEach(function (c) {
      var before = c.t; c.t += dt;
      if (before < 1.8 && c.t >= 1.8) pulses.push({ t: 0 });
    });
    chips = chips.filter(function (c) { return c.t < 2.8; });
    pulses.forEach(function (p) { p.t += dt; }); pulses = pulses.filter(function (p) { return p.t < 1.4; });
    if (t >= nextAt) { ask(); nextAt = t + (H > 300 ? 2.2 : 3.0); }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (document.hidden || document.body.getAttribute('data-s') !== '0' || document.body.classList.contains('more-open')) return;
    step(dt); draw();
  }
  new ResizeObserver(function () { size(); draw(); }).observe(wrap);
  size();
  if (reduced) { ask(); chips[0].t = 1; draw(); return; }
  requestAnimationFrame(loop);
})();
