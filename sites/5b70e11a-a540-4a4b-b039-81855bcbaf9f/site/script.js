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
  gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, "precision highp float;    uniform vec2 r; uniform float t, pg, y, ys, ft, del; uniform vec3 m; uniform sampler2D img; uniform vec2 ir; uniform float il;\n#define LASYR vec3(.955, .944, .922)\n#define SLITEN vec3(.800, .776, .742)\n#define FOG vec3(.56, .52, .47)\nfloat h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); } float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }  float tra(vec2 p){ float o = lum(texture2D(img, p, -.6).rgb); float v = lum(texture2D(img, p - vec2(.0055, 0.), -.4).rgb), h = lum(texture2D(img, p + vec2(.0055, 0.), -.4).rgb); return max(o, min(v, h)); } float ruta(float x, float w, float s){ return smoothstep(-w - s, -w + s, x) * smoothstep(w + s, w - s, x); } void main(){ vec2 fc = gl_FragCoord.xy, q = fc / r; float asp = r.x / r.y; bool narrow = asp < 1.; float S = narrow ? r.y*.70 : max(r.y*1.12, r.x*.70); vec2 uv = vec2(fc.x, fc.y - ys*r.y) / S + vec2(.40, .19); float las = smoothstep(.35, .95, del) * (1. - ft); float kvall = clamp(del / 5.5, 0., 1.); vec2 ld = normalize(mix(vec2(-.55, 1.), vec2(1., .35), kvall) + .12*vec2(sin(t*.19), cos(t*.15))); float a = tra(uv); float b = tra(uv + ld*.0012); float me = lum(texture2D(img, uv, 4.5).rgb); float fin = a - me, stor = me - .505, bump = a - b;  fin = mix(fin, max(fin, -.045), las); bump = mix(bump, clamp(bump, -.03, .03), las); float w = vn(vec2(uv.x*2.6, uv.y*19.))*.6 + vn(vec2(uv.x*9., uv.y*60.) + 9.)*.4; w = smoothstep(.48, .92, w + stor*1.4 - fin*1.2); vec3 c = mix(LASYR, SLITEN, w * mix(.50, .20, las)); c *= 1. + (fin*.46 + stor*.40) * mix(1., .55, las); c = mix(c, FOG, smoothstep(.13, .28, -fin) * .30); c *= 1. + bump * mix(.85, .55, las); c = mix(LASYR, c, il);   vec2 p = vec2((q.x - .5)*asp, q.y - .5); float inn = 1. - smoothstep(.2, 4.6, t); float vag = .5 - .5*cos(del*1.25); float bw = narrow ? .25 : .60; float cx = (narrow ? -.02 : -.18) + (narrow ? .07 : .16)*sin(t*.21) + (narrow ? .10 : .42)*vag - inn*(narrow ? .8 : 1.7); float cy = .06 - .16*kvall + .02*sin(t*.17); float sk = mix(.62, .30, kvall); float mj = mix(.035, .085, las); float u = p.x + p.y*sk - cx, v = p.y - p.x*mix(.10, .22, kvall) - cy; float bh = narrow ? .40 : .37; float sol = ruta(u, bw, mj*1.3) * ruta(v, bh, mj);  float lov = vn(vec2(u*3.2 + sin(t*.33)*.25, v*3.6 + cos(t*.27)*.2) + 3.) * .65 + vn(vec2(u*7.5 - t*.10, v*8. + sin(t*.4)*.3)) * .35; sol *= mix(1., smoothstep(.22, .62, lov), mix(.42, .30, las)); vec3 skugga = mix(vec3(.880, .872, .860), vec3(.905, .880, .845), kvall); skugga = mix(skugga, skugga*1.035, las); vec3 ljus = mix(vec3(1.045, 1.035, 1.005), vec3(1.055, 1.005, .935), kvall); vec3 dag = c * mix(skugga, ljus, sol * mix(1., .80, las)); dag += max(bump, 0.) * sol * .55 * vec3(1., .95, .86);  dag *= mix(vec3(1.), vec3(.74, .715, .69), inn); dag = min(dag, vec3(.988, .980, .964));   vec2 g = (q - vec2(.5, narrow ? .70 : .68)) * vec2(narrow ? 1.0 : 1.10, narrow ? 1.9 : 1.55); float andas = 1. + .07*sin(t*.55); vec3 K = vec3(.140, .121, .106) + vec3(.62, .48, .33) * exp(-dot(g, g)*4.6) * .50 * andas; float e = ft * 1.6; float natt = (1. - smoothstep(e - .6, e, q.y)) * smoothstep(.02, .15, ft) * smoothstep(1., 2.2, ys);  vec3 ut = mix(dag, c, natt) * pow(K, vec3(natt)) * (1. + vec3(.05, .0, -.06) * 4.*natt*(1. - natt)); ut += (h1(fc) - .5) * (1.5/255.); gl_FragColor = vec4(ut, 1.); }"));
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
  var smooth = window.scrollY || 0, scale = 1, slow = 0, frames = 0, since = 0;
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

/* Scroll-driven motion for a page carried by the logo or the name (2026-11-17, Axel: "det händer något som gör
   wow-faktorn snabbt när man börjar scrolla", then a clean page, and the logo or the name binds it together at the end).
   Two numbers on <html>, eased toward the real scroll with a short spring so a phone's flick stays smooth, written once
   per frame and only when they change:
     --in  0..1  how far the start of the scroll has come (0 at the top, 1 after --in-langd of a screen, default 0.8)
     --ut  0..1  how much of the footer is in view (0 before it, 1 when all of it is, or the page's end is reached)
   and the classes .har-scrollat (left the top) and .vid-slutet (--ut past 0.5). The page's own CSS turns them into
   transform, opacity, filter or clip-path; nothing here moves anything by itself. With reduced motion: --in 1 at once
   (the hero as it ends) only after the first scroll, and --ut 1 (the ending as it ends) once the footer shows. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var len = parseFloat(getComputedStyle(root).getPropertyValue("--in-langd")) || 0.8;
  var foot = document.querySelector(".site-footer");
  var inV = 0, utV = 0, inT = 0, utT = 0, lastIn = -1, lastUt = -1, running = false;
  function targets() {
    var y = window.scrollY || 0, h = window.innerHeight || 1;
    inT = Math.max(0, Math.min(1, y / (h * len)));
    var max = Math.max(1, document.documentElement.scrollHeight - h);
    if (foot) {
      var r = foot.getBoundingClientRect();
      utT = Math.max(0, Math.min(1, (h - r.top) / Math.max(1, Math.min(r.height, h))));
    }
    if (y >= max - 2) utT = 1;
    if (reduce) { inT = inT > 0 ? 1 : 0; utT = utT > 0 ? 1 : 0; }
  }
  function write() {
    if (Math.abs(inV - lastIn) > 0.0005) { root.style.setProperty("--in", inV.toFixed(4)); lastIn = inV; }
    if (Math.abs(utV - lastUt) > 0.0005) { root.style.setProperty("--ut", utV.toFixed(4)); lastUt = utV; }
    root.classList.toggle("har-scrollat", inV > 0.02);
    root.classList.toggle("vid-slutet", utV > 0.5);
  }
  function frame() {
    var k = reduce ? 1 : 0.16;
    inV += (inT - inV) * k; utV += (utT - utV) * k;
    if (Math.abs(inT - inV) < 0.001) inV = inT;
    if (Math.abs(utT - utV) < 0.001) utV = utT;
    write();
    if (inV !== inT || utV !== utT) requestAnimationFrame(frame); else running = false;
  }
  function kick() { targets(); if (!running) { running = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick, { passive: true });
  targets(); inV = inT; utV = utT; write();
})();
