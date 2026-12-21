/* The one background of the page. It stays still on the screen while the text scrolls over it, moves a little by itself,
   and the scroll drives it. Without WebGL the page keeps its plain colour.
   Two things only a shader that asks for them gets: a photo (canvas data-img -> sampler img, its size ir, il fading in
   once loaded) and a soft pointer (m: x in -1..1 eased with a slow spring, y, and how fast it moved; on a phone the
   scroll speed), and ft: how much of the footer is in view (0..1), for an ending that waits for the footer.
   del (2026-12-14, Axel: "hela sidan hänger inte med"): which part of the page is in the middle of the screen, as a
   smooth number: 0 the hero, 1 the first section after it, and so on, the footer last; 1.5 = halfway from the first
   section to the second. The world can then change with each part (thin the mist over the prices, move the light to
   Om oss, gather in the end) instead of standing still behind it. The same part's id is on <body data-del="..."> so
   the css can follow the world. Shaders that do not declare them are untouched. */
(function () {
  "use strict";
  var canvas = document.getElementById("rum");
  if (!canvas) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gl;
  try { gl = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: "low-power" }); } catch (e) { gl = null; }
  if (!gl) { canvas.style.display = "none"; return; }
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, shader(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, "precision highp float;\n#define KORALL vec3(.79, .38, .34)\n#define DJUP vec3(.58, .24, .21)\n#define KVALL vec3(.40, .15, .14)\n#define DAG vec3(1., .80, .70)\n#define GULD vec3(1., .74, .52)\nuniform vec2 r; uniform float t, pg, y, ys, ft, del; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*n(p); p = p*2.03 + 7.1; a *= .5; } return s; }  float flack(vec2 p, vec2 c, vec2 s){ vec2 d = p - c; d = mat2(.88, -.47, .47, .88) * d; d /= s; return exp(-dot(d, d)); } void main(){ vec2 fc = gl_FragCoord.xy, q = fc / r; bool narrow = r.x / r.y < 1.; float mn = min(r.x, r.y); vec2 p = (fc - .5*r) / mn; float ax = r.x / mn * .5, ay = r.y / mn * .5; float las = smoothstep(.4, 1., del) * (1. - ft); float kv = smoothstep(.1, .95, ft);  float pl = fbm(fc*.0032) * .6 + n(fc*.028) * .25 + n(fc*.2) * .15; vec3 hero = mix(DJUP, KORALL, smoothstep(-1.2, .9, p.y*.55 + p.x*.35 + .2)); vec3 wall = mix(hero, DJUP * (.97 + .06*smoothstep(-1., 1., p.y)), las); wall *= .935 + .11*pl;  float L = 0.; for (int i = 0; i < 3; i++){ float fi = float(i); vec2 c = vec2(sin(del*1.7 + fi*2.3 + t*.035) * ax * .78, cos(del*1.1 + fi*1.9 + t*.028) * ay * .55); if (i == 0) c = mix(narrow ? vec2(-ax*.6, -ay*.55) : vec2(ax*.7, ay*.3), c, smoothstep(.0, .6, del));  float utat = narrow ? 0. : las; c.x = mix(c.x, sign(c.x + .001) * ax * .92, utat); c = mix(c, vec2(0., narrow ? .12 : .06), kv); vec2 s = narrow ? vec2(.34, .22) : vec2(.42, .26); s *= 1. + .12*sin(t*.11 + fi*2.); s = mix(s, narrow ? vec2(.55, .2) : vec2(.62, .22), kv); L += flack(p, c, s) * (i == 0 ? 1. : .7); } L = min(L, 1.25);  L *= .85 + .15*n(vec2(t*.06, 3.));  float mitt = (1. - las) * (1. - kv) * smoothstep(.75, .1, length(p * vec2(.8, 1.4))) * .55; float styrka = mix(narrow ? .13 : .20, narrow ? .05 : .08, las) * (1. - mitt); vec3 c = wall + DAG * L * styrka * (.8 + .3*pl);  vec3 kvall = mix(KVALL, DJUP*.92, smoothstep(-1.1, .7, p.y*.6 + .15)) * (.94 + .1*pl); kvall += GULD * L * .14; c = mix(c, kvall, kv); c *= 1. - .10*smoothstep(.5, 1.4, length(p / vec2(ax, ay))); c += (h(fc) - .5) * (1.5/255.); gl_FragColor = vec4(c, 1.); }"));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.style.display = "none"; return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ["r", "t", "pg", "y", "ys", "img", "ir", "il", "m", "ft", "del"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  var imgW = 1, imgH = 1, loaded = 0, il = 0, src = canvas.getAttribute("data-img");
  if (src && U.img) {
    var tex = gl.createTexture(), im = new Image();
    im.onload = function () {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      /* a power-of-two image gets mipmaps (no shimmer far away, and texture2D's bias can blur it softly) */
      var pot = (im.naturalWidth & (im.naturalWidth - 1)) === 0 && (im.naturalHeight & (im.naturalHeight - 1)) === 0;
      if (pot) gl.generateMipmap(gl.TEXTURE_2D);
      /* a picture seen at a slant (a ceiling, a floor) stays sharp: anisotropic filtering where the device has it */
      var an = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
      if (an && pot) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.uniform1i(U.img, 0);
      imgW = im.naturalWidth; imgH = im.naturalHeight; loaded = 1;
    };
    im.src = src;
  }
  var ftv = 0, mx = 0, my = 0, tx = 0, ty = 0, sp = 0, lastX = null, lastY = null, lastScroll = window.scrollY || 0;
  if (U.m && !reduce) {
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      var nx = e.clientX / window.innerWidth * 2 - 1, ny = e.clientY / window.innerHeight;
      if (lastX !== null) sp = Math.min(1, sp + Math.hypot(nx - lastX, ny - lastY) * 3);
      lastX = nx; lastY = ny; tx = nx; ty = ny;
    }, { passive: true });
  }
  var parts = [], tops = [], delv = 0, delAt = -1, lastId = null;
  function measure() {
    parts = Array.prototype.slice.call(document.querySelectorAll(".hero, main > section, body > section, .site-footer"));
    var sy = window.scrollY || 0;
    tops = parts.map(function (el) { return el.getBoundingClientRect().top + sy; });
  }
  function delNow() {
    if (now0 - delAt > 1000 || !parts.length) { measure(); delAt = now0; }
    var mid = (window.scrollY || 0) + window.innerHeight * 0.5, i = 0;
    while (i < tops.length - 1 && tops[i + 1] <= mid) i++;
    var next = i < tops.length - 1 ? tops[i + 1] : tops[i] + Math.max(1, parts[i].offsetHeight);
    return { v: i + Math.max(0, Math.min(1, (mid - tops[i]) / Math.max(1, next - tops[i]))), el: parts[i] };
  }
  var now0 = 0;
  window.addEventListener("resize", function () { delAt = -1; });
  var smooth = window.scrollY || 0, scale = 0.9, slow = 0, frames = 0, since = 0;
  function frame(now) {
    var d = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 2.5 : 1.75) * scale;   /* a phone's small canvas can afford more of its sharpness */
    var w = Math.round(window.innerWidth * d), h = Math.round(window.innerHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    smooth += ((window.scrollY || 0) - smooth) * (reduce ? 1 : 0.07);
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    gl.uniform2f(U.r, w, h);
    gl.uniform1f(U.t, reduce ? 20 : now / 1000);
    gl.uniform1f(U.pg, Math.max(0, Math.min(1, smooth / max)));
    gl.uniform1f(U.y, smooth / Math.max(1, window.innerHeight));
    /* ys: the real scroll, not eased, for anything that sits at a place on the page (it must move exactly with the text) */
    if (U.ys) gl.uniform1f(U.ys, (window.scrollY || 0) / Math.max(1, window.innerHeight));
    if (U.m) {
      var sc = window.scrollY || 0;
      sp = Math.max(sp * 0.955, Math.min(1, Math.abs(sc - lastScroll) / Math.max(1, window.innerHeight) * 6));
      lastScroll = sc;
      mx += (tx - mx) * 0.035; my += (ty - my) * 0.035;
      gl.uniform3f(U.m, mx, my, sp);
    }
    if (U.ft) {
      var foot = document.querySelector(".site-footer"), fr = foot ? foot.getBoundingClientRect() : null;
      var fv = fr ? Math.max(0, Math.min(1, (window.innerHeight - fr.top) / Math.max(1, Math.min(fr.height, window.innerHeight)))) : 0;
      ftv += (fv - ftv) * (reduce ? 1 : 0.06);
      gl.uniform1f(U.ft, ftv);
    }
    now0 = now;
    if (U.del || frames % 10 === 0) {
      var dn = delNow();
      delv += (dn.v - delv) * (reduce ? 1 : 0.07);
      if (U.del) gl.uniform1f(U.del, delv);
      var id = dn.el ? (dn.el.id || (dn.el.classList.contains("hero") ? "hero" : dn.el.classList.contains("site-footer") ? "slut" : "")) : "";
      if (id !== lastId) { lastId = id; document.body.setAttribute("data-del", id); }
    }
    if (U.ir || U.il) { il += (loaded - il) * 0.04; if (U.ir) gl.uniform2f(U.ir, imgW, imgH); if (U.il) gl.uniform1f(U.il, il); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frames++;
    if (now - since > 1000) {
      var fps = frames * 1000 / (now - since);
      since = now; frames = 0;
      slow = fps < 40 ? slow + 1 : 0;
      if (slow >= 2 && scale > .45) { scale *= .75; slow = 0; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  /* One always-there way to book once the top of the page has gone. */
  var book = document.getElementById("boka-nu");
  if (book) {
    var onScroll = function () {
      var prices = document.getElementById("tjanster"), rr = prices ? prices.getBoundingClientRect() : null;
      var inPrices = rr && rr.top < window.innerHeight * .6 && rr.bottom > window.innerHeight * .3;
      var foot = document.querySelector(".site-footer"), fb = foot ? foot.getBoundingClientRect() : null;
      var atEnd = fb && fb.top < window.innerHeight * .75 && foot.querySelector(".btn-primary");
      book.classList.toggle("syns", (window.scrollY || 0) > window.innerHeight * .7 && !inPrices && !atEnd);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
