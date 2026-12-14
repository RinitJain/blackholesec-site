/* Blackhole Sec — interactions and the real-time black hole.
   No dependencies, no network calls. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Nav state ---------- */
  var nav = document.querySelector(".nav");
  function onScroll() { nav.classList.toggle("is-scrolled", window.scrollY > 24); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Logo goes back to the top ---------- */
  var brand = document.querySelector(".brand");
  if (brand) {
    brand.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    // stagger siblings
    var groups = new Map();
    reveals.forEach(function (el) {
      var p = el.parentElement, i = groups.get(p) || 0;
      el.style.setProperty("--d", Math.min(i * 0.08, 0.4) + "s");
      groups.set(p, i + 1);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Cursor spotlight on cards ---------- */
  document.querySelectorAll(".spot").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- Feature selector: one capability at a time ---------- */
  document.querySelectorAll("[data-orbit]").forEach(function (root) {
    var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j, panel = document.getElementById(t.getAttribute("aria-controls"));
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (panel) panel.hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, j = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = n - 1;
        if (j >= 0) { e.preventDefault(); select(j, true); }
      });
    });
    select(0, false);
    root.classList.add("is-ready");
  });

  /* ---------- Static starfield (painted once) ---------- */
  (function paintStars() {
    var host = document.querySelector(".starfield");
    if (!host) return;
    var c = document.createElement("canvas");
    var w = 1600, h = 1000;
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    for (var i = 0; i < 900; i++) {
      var x = rnd() * w, y = rnd() * h, m = Math.pow(rnd(), 3);
      var r = 0.3 + m * 1.3, a = 0.15 + m * 0.75;
      var hue = rnd();
      g.fillStyle = hue < 0.15 ? "rgba(255,214,170," + a + ")" : hue < 0.4 ? "rgba(190,210,255," + a + ")" : "rgba(255,255,255," + a + ")";
      g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
    var url = c.toDataURL("image/png");
    host.style.backgroundImage =
      "url(" + url + "), radial-gradient(1200px 800px at 85% -10%, rgba(155,123,255,.10), transparent 60%), radial-gradient(900px 700px at -10% 40%, rgba(143,184,255,.07), transparent 60%)";
    host.style.backgroundSize = "1600px 1000px, cover, cover";
  })();

  /* ---------- The black hole (WebGL ray-bent geodesics) ---------- */
  var canvas = document.getElementById("singularity");
  if (!canvas) return;
  var gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return; // CSS fallback stays visible

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec2 uLook;uniform vec2 uCenter;uniform float uZoom;",
    "float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}",
    "float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);",
    " return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),",
    "            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}",
    "float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}",
    "vec3 stars(vec3 d,float sc){vec3 p=d*sc;vec3 id=floor(p);float h=hash(id);vec3 f=fract(p)-.5;",
    " vec3 o=vec3(hash(id+1.3),hash(id+2.7),hash(id+4.1))-.5;float dd=length(f-o*.6);",
    " float s=smoothstep(.09,0.,dd)*step(.93,h)*(h-.93)*14.;",
    " vec3 tint=mix(vec3(.65,.78,1.),vec3(1.,.82,.62),hash(id+7.));return tint*s;}",
    "vec3 sky(vec3 d){vec3 c=stars(d,90.)+stars(d,190.)*.6;",
    " float n=fbm(d*2.2+vec3(0.,0.,uTime*.004));float m=fbm(d*4.5+vec3(5.));",
    " float band=exp(-pow(d.y*2.2+d.x*.6,2.));",
    " c+=vec3(.28,.14,.52)*pow(n,2.6)*1.4*(.35+band);",
    " c+=vec3(.06,.22,.42)*pow(m,3.2)*1.6*(.25+band);",
    " c+=vec3(.55,.24,.12)*pow(fbm(d*3.1+11.),4.)*1.2*band;",
    " return c;}",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "void main(){",
    " vec2 uv=(gl_FragCoord.xy-uCenter*uRes)/uRes.y;uv/=uZoom;",
    " vec3 ro=vec3(0.,1.05+uLook.y*.6,-15.);",
    " ro.xz=rot(uLook.x*.35+sin(uTime*.05)*.08)*ro.xz;",
    " vec3 fw=normalize(-ro),rt=normalize(cross(vec3(0.,1.,0.),fw)),up=cross(fw,rt);",
    " rt=normalize(rt*cos(.08)+up*sin(.08));up=cross(fw,rt);",       // slight roll for drama
    " vec3 rd=normalize(fw*1.15+uv.x*rt+uv.y*up);",
    " vec3 pos=ro,vel=rd,col=vec3(0.);float a=0.;float esc=0.;",
    " for(int i=0;i<180;i++){",
    "  float r=length(pos);",
    "  vec3 h=cross(pos,vel);float h2=dot(h,h);",
    "  float st=clamp(.11*r-.06,.02,1.2);",
    "  vec3 acc=-1.5*h2*pos/(r*r*r*r*r);",
    "  vec3 prev=pos;vel+=acc*st;pos+=vel*st;",
    "  if(dot(pos,pos)<1.){a=1.;col*=1.;break;}",
    "  if(prev.y*pos.y<0.){",
    "   vec3 cp=mix(prev,pos,prev.y/(prev.y-pos.y));float cr=length(cp.xz);",
    "   if(cr>2.2&&cr<10.){",
    "    float spin=uTime*2.2/pow(cr,1.5);",
    "    vec2 q=rot(spin)*cp.xz;",
    "    float n=fbm(vec3(q*1.15,cr*.9));float n2=noise(vec3(cr*7.,q*3.));",
    "    float dens=smoothstep(2.2,3.,cr)*smoothstep(10.,4.5,cr)*(.45+.95*n*n+.18*n2);",
    "    float temp=pow(3./cr,1.1);",
    "    vec3 vd=normalize(vec3(-cp.z,0.,cp.x));float beta=sqrt(.5/cr);",
    "    float dop=1./(1.-beta*dot(vd,normalize(vel)));dop=pow(clamp(dop,.35,2.6),3.);",
    "    vec3 hot=vec3(1.,.95,.88),warm=vec3(1.,.62,.3),cool=vec3(.55,.7,1.);",
    "    vec3 c=mix(warm,hot,clamp(temp*1.2,0.,1.));c=mix(c,cool,clamp(dop-1.6,0.,1.)*.45);",
    "    c*=dens*(.35+temp)*dop*2.6;",
    "    float al=clamp(dens*.85,0.,1.);",
    "    col+=c*(1.-a);a+=al*(1.-a);if(a>.985)break;",
    "   }",
    "  }",
    "  if(r>40.){esc=1.;break;}",
    " }",
    " if(a<1.)col+=sky(normalize(vel))*(1.-a)*esc;",
    " vec2 sc=(gl_FragCoord.xy-uCenter*uRes)/uRes.y;",
    " col+=vec3(1.,.6,.32)*.05*exp(-dot(sc,sc)*3.);",
    " col=1.-exp(-col*1.35);col=pow(col,vec3(.92));",
    " vec2 v=gl_FragCoord.xy/uRes-.5;col*=1.-dot(v,v)*.55;",
    " gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {
    res: gl.getUniformLocation(prog, "uRes"), time: gl.getUniformLocation(prog, "uTime"),
    look: gl.getUniformLocation(prog, "uLook"), center: gl.getUniformLocation(prog, "uCenter"),
    zoom: gl.getUniformLocation(prog, "uZoom")
  };

  var scale = 0.75, W = 0, H = 0;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = canvas.clientWidth, ch = canvas.clientHeight;
    var px = cw * ch * dpr * dpr;
    // cap total pixels for steady frame rate
    var budget = 1.1e6;
    var s = Math.min(scale * dpr, Math.sqrt(budget / Math.max(1, cw * ch)));
    W = Math.max(2, Math.round(cw * s)); H = Math.max(2, Math.round(ch * s));
    canvas.width = W; canvas.height = H;
    gl.viewport(0, 0, W, H);
  }

  // Layout: hole sits right of the copy on wide screens, above it on narrow ones.
  function layout() {
    var wide = canvas.clientWidth > 760;
    return wide ? { cx: 0.70, cy: 0.52, zoom: 1.0 } : { cx: 0.5, cy: 1 - 200 / canvas.clientHeight, zoom: 0.34 };
  }

  var look = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  window.addEventListener("pointermove", function (e) {
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  var visible = true, running = false, t0 = performance.now(), last = t0, slow = 0, frames = 0;
  function draw(now) {
    var L = layout();
    look.x += (target.x - look.x) * 0.03;
    look.y += (target.y - look.y) * 0.03;
    gl.uniform2f(U.res, W, H);
    gl.uniform1f(U.time, (now - t0) / 1000 + 40.0);
    gl.uniform2f(U.look, look.x * 0.5, -look.y * 0.25);
    gl.uniform2f(U.center, L.cx, L.cy);
    gl.uniform1f(U.zoom, L.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    var dt = now - last; last = now;
    // adaptive resolution: if frames are slow, render fewer pixels
    if (frames++ > 20) {
      if (dt > 34) slow++; else slow = Math.max(0, slow - 1);
      if (slow > 12 && scale > 0.4) { scale -= 0.12; slow = 0; resize(); }
    }
    draw(now);
    requestAnimationFrame(loop);
  }
  function start() { if (!running && !reduceMotion) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

  resize();
  draw(performance.now());
  canvas.classList.add("is-live");
  window.__bhReady = true;

  window.addEventListener("resize", function () { resize(); draw(performance.now()); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(canvas);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  start();
})();
