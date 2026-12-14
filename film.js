/* Blackhole Sec — explainer animation.
   Code orbits inside the event horizon and never leaves; AI power enters
   through one guarded gate. Replaced by the explainer video when present. */
(function () {
  "use strict";
  var canvas = document.getElementById("film-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var caption = document.getElementById("film-caption");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CAPTIONS = [
    "Your code stays inside the horizon.",
    "It can't leave. Every attempt is stopped at the edge.",
    "AI power comes in through one guarded gate.",
    "Every crossing is checked, cleaned and recorded."
  ];
  var SNIPPETS = ["fn auth()", "API_KEY=•••", "class Ledger", "pricing.ts", "{ ip }", "secret.env", "model.pt", "schema.sql", "core/"];

  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, gate = { x: 0, y: 0, a: 0 }, src = { x: 0, y: 0 }, portrait = false;
  var bits = [], beams = [], sparks = [], stars = [];
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // The scene is drawn in a fixed design space and scaled to fit the frame,
  // so it keeps the same proportions on a watch, a phone, a laptop or a TV.
  var PORTRAIT = { w: 360, h: 450 }, LANDSCAPE = { w: 960, h: 540 };
  var lastSize = "", showLabels = true;
  function layout() {
    var r = canvas.getBoundingClientRect();
    var pw = Math.max(2, r.width), ph = Math.max(2, r.height);
    var key = Math.round(pw) + "x" + Math.round(ph);
    if (key === lastSize) return false;
    lastSize = key;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(pw * dpr); canvas.height = Math.round(ph * dpr);
    portrait = ph > pw * 0.9;
    var D = portrait ? PORTRAIT : LANDSCAPE;
    var sc = Math.min(pw / D.w, ph / D.h);
    showLabels = sc >= 0.6;
    var ox = (pw - D.w * sc) / 2, oy = (ph - D.h * sc) / 2;
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    W = D.w; H = D.h;
    if (portrait) {
      cx = W * 0.5; cy = H * 0.52; R = 112;
      gate.a = -Math.PI / 2;
      src.x = W * 0.5; src.y = 58;
    } else {
      cx = W * 0.36; cy = H * 0.5; R = Math.min(H * 0.32, W * 0.2);
      gate.a = 0;
      src.x = W * 0.86; src.y = H * 0.5;
    }
    gate.x = cx + Math.cos(gate.a) * R; gate.y = cy + Math.sin(gate.a) * R;
    stars = [];
    seed = 11;
    for (var i = 0; i < 160; i++) stars.push({ x: rnd() * W, y: rnd() * H, r: rnd() * 1.1 + 0.2, a: rnd() * 0.6 + 0.1 });
    if (!bits.length) {
      for (var j = 0; j < SNIPPETS.length; j++) {
        var ang = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.7;
        bits.push({ t: SNIPPETS[j], x: Math.cos(ang) * d, y: Math.sin(ang) * d, vx: (rnd() - 0.5) * 0.0026, vy: (rnd() - 0.5) * 0.0026 });
      }
    }
    return true;
  }

  function spawnBeam() {
    beams.push({ p: 0, s: 0.006 + Math.random() * 0.004, o: (Math.random() - 0.5) * 0.6 });
  }

  var t0 = performance.now(), last = t0, lastCap = -1, beamClock = 0;

  function bez(p, o) {
    // quadratic curve from the model to the gate
    var mx = (src.x + gate.x) / 2, my = (src.y + gate.y) / 2;
    var nx = -(gate.y - src.y), ny = gate.x - src.x, nl = Math.hypot(nx, ny) || 1;
    var bend = o * Math.min(W, H) * 0.35;
    var qx = mx + nx / nl * bend, qy = my + ny / nl * bend;
    var u = 1 - p;
    return { x: u * u * src.x + 2 * u * p * qx + p * p * gate.x, y: u * u * src.y + 2 * u * p * qy + p * p * gate.y };
  }

  function frame(now) {
    var t = (now - t0) / 1000, dt = Math.min(50, now - last); last = now;
    var phase = Math.floor(t / 4.5) % CAPTIONS.length;
    if (phase !== lastCap && caption) {
      lastCap = phase;
      caption.style.opacity = 0;
      setTimeout(function () { caption.textContent = CAPTIONS[phase]; caption.style.opacity = 1; }, 300);
    }

    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore();
    // stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 1.3 + i));
      ctx.fillStyle = "#dfe6ff";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the AI model (a blue star)
    var gr = portrait ? R * 0.42 : R * 0.7;
    var glow = ctx.createRadialGradient(src.x, src.y, 0, src.x, src.y, gr);
    glow.addColorStop(0, "rgba(220,232,255,.95)"); glow.addColorStop(0.12, "rgba(143,184,255,.65)"); glow.addColorStop(1, "rgba(143,184,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(src.x, src.y, gr, 0, 6.283); ctx.fill();
    if (portrait) label("AI MODEL", src.x + 30, src.y, "#b9d2ff", "left");
    else label("AI MODEL", src.x, src.y + R * 0.32, "#b9d2ff", "center");

    // beams of AI power flowing in
    beamClock += dt;
    var rate = phase >= 2 ? 120 : 260;
    while (beamClock > rate) { beamClock -= rate; spawnBeam(); }
    for (var b = beams.length - 1; b >= 0; b--) {
      var bm = beams[b]; bm.p += bm.s * (dt / 16);
      if (bm.p >= 1) { beams.splice(b, 1); sparkAt(gate.x, gate.y, "143,184,255", 4); continue; }
      for (var k = 0; k < 6; k++) {
        var pp = Math.max(0, bm.p - k * 0.012), pt = bez(pp, bm.o);
        ctx.globalAlpha = (1 - k / 6) * 0.9;
        ctx.fillStyle = "#a9c6ff";
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.2 - k * 0.25, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // inside the gate, AI power fans into the boundary
    for (var f = 0; f < 5; f++) {
      var fa = gate.a + Math.PI + (f - 2) * 0.18, fl = R * (0.35 + 0.1 * Math.sin(t * 3 + f));
      var lg = ctx.createLinearGradient(gate.x, gate.y, gate.x + Math.cos(fa) * fl, gate.y + Math.sin(fa) * fl);
      lg.addColorStop(0, "rgba(143,184,255,.55)"); lg.addColorStop(1, "rgba(143,184,255,0)");
      ctx.strokeStyle = lg; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(gate.x, gate.y); ctx.lineTo(gate.x + Math.cos(fa) * fl, gate.y + Math.sin(fa) * fl); ctx.stroke();
    }

    // the event horizon (boundary)
    var hz = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.5);
    hz.addColorStop(0, "rgba(255,154,82,.0)"); hz.addColorStop(0.08, "rgba(255,170,100,.35)"); hz.addColorStop(0.35, "rgba(165,139,255,.10)"); hz.addColorStop(1, "rgba(165,139,255,0)");
    ctx.fillStyle = hz; ctx.beginPath(); ctx.arc(cx, cy, R * 1.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = "rgba(1,1,4,.92)"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
    for (var ring = 0; ring < 3; ring++) {
      ctx.strokeStyle = ring === 0 ? "rgba(255,214,170,.85)" : "rgba(255,174,107," + (0.25 - ring * 0.07) + ")";
      ctx.lineWidth = ring === 0 ? 1.6 : 1;
      ctx.setLineDash(ring === 2 ? [3, 7] : []);
      ctx.lineDashOffset = -t * 12;
      ctx.beginPath(); ctx.arc(cx, cy, R + ring * 9, 0, 6.283); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (portrait) label("YOUR BOUNDARY", cx, cy + R + 15, "#ffd7a8", "center");
    else label("YOUR BOUNDARY", cx, cy - R - 22, "#ffd7a8", "center");

    // code moving inside; bounces off the horizon
    ctx.font = "500 " + (portrait ? 11 : Math.max(10, Math.round(R * 0.085))) + "px 'JetBrains Mono', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var fs = portrait ? 11 : Math.max(10, Math.round(R * 0.085)), hh = (fs * 0.5 + 3) / R, gap = 6 / R;
    for (var m = 0; m < bits.length; m++) bits[m].hw = (ctx.measureText(bits[m].t).width * 0.5 + 2) / R;
    // keep the code labels apart: treat each as a box and push overlapping boxes away on the cheaper axis
    for (var a1 = 0; a1 < bits.length; a1++) {
      for (var a2 = a1 + 1; a2 < bits.length; a2++) {
        var A = bits[a1], B = bits[a2], ddx = A.x - B.x, ddy = A.y - B.y;
        var ox = A.hw + B.hw + gap - Math.abs(ddx), oy = 2 * hh + gap - Math.abs(ddy);
        if (ox > 0 && oy > 0) {
          var k = Math.min(1, dt / 16) * 0.12;
          if (oy * 2.2 < ox) { var sy0 = ddy >= 0 ? 1 : -1; A.y += sy0 * oy * k; B.y -= sy0 * oy * k; A.vy += sy0 * 0.0004; B.vy -= sy0 * 0.0004; }
          else { var sx0 = ddx >= 0 ? 1 : -1; A.x += sx0 * ox * k; B.x -= sx0 * ox * k; A.vx += sx0 * 0.0004; B.vx -= sx0 * 0.0004; }
        }
      }
    }
    for (var c = 0; c < bits.length; c++) {
      var q = bits[c];
      var sp0 = Math.hypot(q.vx, q.vy), cap = 0.0032;
      if (sp0 > cap) { q.vx *= cap / sp0; q.vy *= cap / sp0; }
      var swirl = 0.0006 * (dt / 16);
      var sx = q.x * Math.cos(swirl) - q.y * Math.sin(swirl), sy = q.x * Math.sin(swirl) + q.y * Math.cos(swirl);
      q.x = sx + q.vx * (dt / 16) * (phase === 1 ? 2.2 : 1);
      q.y = sy + q.vy * (dt / 16) * (phase === 1 ? 2.2 : 1);
      // the whole label stays inside the horizon: test its farthest corner
      var lim = 0.9, cxn = Math.abs(q.x) + q.hw, cyn = Math.abs(q.y) + hh;
      if (Math.hypot(cxn, cyn) > lim) {
        var d = Math.hypot(q.x, q.y) || 1, nx = q.x / d, ny = q.y / d, dot = q.vx * nx + q.vy * ny;
        if (dot > 0) { q.vx -= 2 * dot * nx; q.vy -= 2 * dot * ny; sparkAt(cx + nx * R, cy + ny * R, "255,174,107", 7); }
        for (var it = 0; it < 12 && Math.hypot(Math.abs(q.x) + q.hw, Math.abs(q.y) + hh) > lim; it++) { q.x *= 0.96; q.y *= 0.96; }
      }
      var px = cx + q.x * R, py = cy + q.y * R;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = "#ffb27a";
      ctx.shadowColor = "rgba(255,154,82,.8)"; ctx.shadowBlur = 8;
      ctx.fillText(q.t, px, py);
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;

    // sparks where code hits the edge, or AI arrives at the gate
    for (var sp = sparks.length - 1; sp >= 0; sp--) {
      var z = sparks[sp]; z.l -= dt / 600;
      if (z.l <= 0) { sparks.splice(sp, 1); continue; }
      ctx.strokeStyle = "rgba(" + z.c + "," + z.l + ")";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.m * (1 - z.l) + 2, 0, 6.283); ctx.stroke();
    }

    // the guarded gate
    var pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save(); ctx.translate(gate.x, gate.y); ctx.rotate(gate.a);
    ctx.fillStyle = "rgba(2,2,7,.95)";
    ctx.strokeStyle = "rgba(165,139,255," + (0.7 + 0.3 * pulse) + ")";
    ctx.lineWidth = 2;
    ctx.shadowColor = "rgba(165,139,255,.9)"; ctx.shadowBlur = 14 + 10 * pulse;
    var gs = Math.max(12, R * 0.12);
    ctx.beginPath(); ctx.moveTo(0, -gs); ctx.lineTo(gs * 0.85, -gs * 0.55); ctx.lineTo(gs * 0.85, gs * 0.2); ctx.quadraticCurveTo(gs * 0.7, gs * 0.85, 0, gs * 1.1); ctx.quadraticCurveTo(-gs * 0.7, gs * 0.85, -gs * 0.85, gs * 0.2); ctx.lineTo(-gs * 0.85, -gs * 0.55); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
    if (portrait) label("GUARDED GATE", gate.x + gs + 8, gate.y - 8, "#cdbcff", "left");
    else label("GUARDED GATE", gate.x, gate.y + gs + 26, "#cdbcff", "center");

    if (!reduce && visible) requestAnimationFrame(frame);
    else running = false;
  }

  function sparkAt(x, y, c, m) { if (sparks.length < 60) sparks.push({ x: x, y: y, c: c, m: m * 3, l: 1 }); }
  function label(text, x, y, color, align) {
    if (!showLabels) return;
    ctx.font = "500 " + (portrait ? 10 : 12) + "px 'JetBrains Mono', monospace";
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    ctx.fillStyle = color; ctx.globalAlpha = 0.85;
    // Draw letter by letter with a fixed gap. Space characters such as the
    // hair space render very wide on iPhone, which spread the labels out.
    var gap = portrait ? 1.6 : 2, w = [], total = 0;
    for (var i = 0; i < text.length; i++) { w[i] = ctx.measureText(text[i]).width; total += w[i] + (i ? gap : 0); }
    var cx0 = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    for (var j = 0; j < text.length; j++) { ctx.fillText(text[j], cx0, y); cx0 += w[j] + gap; }
    ctx.globalAlpha = 1;
  }

  var visible = false, running = false;
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  layout();
  function relayout() { if (layout() && reduce) frame(performance.now()); }
  // Only redraw the layout when the frame itself changes size, not when a
  // phone's address bar slides in and out.
  if ("ResizeObserver" in window) new ResizeObserver(relayout).observe(canvas);
  else window.addEventListener("resize", relayout);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }, { threshold: 0.05 }).observe(canvas);
  } else { visible = true; start(); }
  if (reduce) { visible = true; frame(performance.now()); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && visible) start(); });
})();
