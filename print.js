/* "Made to feel like you": a fingerprint that draws itself, fed by the
   creator's own material (voice, photos, know-how, name). Canvas 2D. */
(function () {
  var wrap = document.getElementById('print');
  if (!wrap) return;
  var cv = wrap.querySelector('canvas'), g = cv.getContext('2d');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LABELS = ['your voice', 'your photos', 'your know-how', 'your name on it'];
  var W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), cx = 0, cy = 0, R = 100, sc = 1;
  var arcs = [], born = 0, t = 0, last = 0, active = false, px = -1e4, py = -1e4;

  // small deterministic random, so the print is the same on every visit
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function build() {
    arcs = []; seed = 7;
    var N = 17;
    for (var i = 1; i <= N; i++) {
      var k = i / N;
      // inner rings sit higher, giving the loop of a real print
      var oy = (1 - k) * 0.2, ph = rnd() * 6.28;
      var cuts = 1 + ((rnd() * 3) | 0), start = rnd() * 6.28, span = 6.28 / cuts;
      for (var c = 0; c < cuts; c++) {
        var a0 = start + c * span + 0.18 + rnd() * 0.2, a1 = start + (c + 1) * span - 0.18 - rnd() * 0.2;
        arcs.push({ k: k, oy: oy, ph: ph, a0: a0, a1: a1, d: (i - 1) * 0.07 + c * 0.05 });
      }
    }
  }
  function pt(a, arc, wob) {
    var k = arc.k, r = R * k * (1 + 0.03 * Math.sin(3 * a + arc.ph + wob) + 0.02 * Math.sin(5 * a - arc.ph));
    var x = cx + Math.cos(a) * r * 0.82, y = cy - arc.oy * R + Math.sin(a) * r * 1.02;
    // flatten the bottom like a fingertip
    var floor = cy + R * 0.9; if (y > floor) y = floor + (y - floor) * 0.35;
    // a soft ripple where the pointer is
    var dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
    if (d2 < 6400) { var f = (1 - d2 / 6400) * 5; var dl = Math.sqrt(d2) || 1; x += dx / dl * f; y += dy / dl * f; }
    return [x, y];
  }
  function size() {
    W = wrap.clientWidth; H = wrap.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc = W > 600 ? 1.2 : 1;
    cx = W / 2; cy = H * 0.5;
    R = Math.min(W * (W > 600 ? 0.22 : 0.24), H * (W > 600 ? 0.38 : 0.33));
    build();
  }
  function label(txt, x, y, ax, ay, a) {
    if (a <= 0) return;
    g.globalAlpha = a;
    g.font = '500 ' + Math.round(13 * sc) + 'px "Inter Tight", system-ui, sans-serif';
    var w = g.measureText(txt).width + 22 * sc, h = 28 * sc;
    var bx = Math.max(4, Math.min(W - w - 4, x - w / 2)), by = y - h / 2;
    // dashed leader to the print
    g.strokeStyle = 'rgba(27,27,29,0.35)'; g.lineWidth = 1; g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(bx + w / 2, y); g.lineTo(ax, ay); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#8b7fd6'; g.beginPath(); g.arc(ax, ay, 3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(bx + h / 2, by); g.arcTo(bx + w, by, bx + w, by + h, h / 2); g.arcTo(bx + w, by + h, bx, by + h, h / 2);
    g.arcTo(bx, by + h, bx, by, h / 2); g.arcTo(bx, by, bx + w, by, h / 2); g.closePath();
    g.fillStyle = '#1b1b1d'; g.fill();
    g.fillStyle = '#ecE9e2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, bx + w / 2, y + 0.5);
    g.globalAlpha = 1;
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    var e = reduced ? 99 : t - born, wob = reduced ? 0 : t * 0.35;
    // soft halo behind the print
    var halo = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6);
    halo.addColorStop(0, 'rgba(139,127,214,0.13)'); halo.addColorStop(1, 'rgba(139,127,214,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, R * 1.6, 0, Math.PI * 2); g.fill();
    g.lineCap = 'round'; g.lineWidth = 1.5 * sc;
    arcs.forEach(function (arc) {
      var p = Math.max(0, Math.min(1, (e - arc.d) / 1.1));
      if (p <= 0) return;
      p = 1 - Math.pow(1 - p, 3);
      var a1 = arc.a0 + (arc.a1 - arc.a0) * p, steps = Math.max(8, ((a1 - arc.a0) * (W > 600 ? 30 : 16)) | 0);
      g.strokeStyle = 'rgba(27,27,29,' + (0.45 + arc.k * 0.35) + ')';
      g.beginPath();
      for (var s = 0; s <= steps; s++) {
        var q = pt(arc.a0 + (a1 - arc.a0) * s / steps, arc, wob);
        s ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
      }
      g.stroke();
    });
    // a light that traces one ridge, like it's being finished by hand
    if (!reduced && e > 1.6) {
      var arc = arcs[arcs.length - 4], f = ((t * 0.12) % 1), a = arc.a0 + (arc.a1 - arc.a0) * f, q = pt(a, arc, wob);
      var gl = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], 14);
      gl.addColorStop(0, 'rgba(139,127,214,0.55)'); gl.addColorStop(1, 'rgba(139,127,214,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(q[0], q[1], 14, 0, Math.PI * 2); g.fill();
    }
    // the creator's own material, feeding in from the corners
    var ox = Math.min(W * 0.36, R * (W > 600 ? 1.75 : 1.55)), oyy = Math.min(H * 0.38, R * 1.25);
    var spots = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    spots.forEach(function (s, i) {
      var la = reduced ? 1 : Math.max(0, Math.min(1, (e - 1.2 - i * 0.18) / 0.5));
      var lx = cx + s[0] * ox, ly = cy + s[1] * oyy;
      var ax = cx + s[0] * R * 0.62, ay = cy + s[1] * R * 0.62;
      label(LABELS[i], lx, ly, ax, ay, la);
    });
  }
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    var on = document.body.getAttribute('data-s') === '3' && !document.body.classList.contains('more-open');
    if (on && !active) born = t; // draw it fresh each time the slide opens
    active = on;
    if (!on || document.hidden) return;
    t += dt; draw();
  }
  addEventListener('pointermove', function (e) { var b = cv.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; }, { passive: true });
  new ResizeObserver(function () { size(); draw(); }).observe(wrap);
  size();
  if (reduced) { draw(); }
  requestAnimationFrame(loop);
})();
