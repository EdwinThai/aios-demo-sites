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
  gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, "precision highp float;   uniform vec2 r; uniform float t, pg, y, ys, ft, del; uniform vec3 m;  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1.,0.)), f.x), mix(h21(i+vec2(0.,1.)), h21(i+vec2(1.,1.)), f.x), f.y); } float bx(vec2 p, vec2 h, float b){ vec2 d = abs(p)-h; return smoothstep(b, -b, d.x)*smoothstep(b, -b, d.y); } float sdb(vec2 p, vec2 h){ vec2 d = abs(p)-h; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }  float led(float a, float b, float c, float d, float e, float f){ float k = clamp(del, 0., 5.); float v = mix(a, b, smoothstep(0., 1., k)); v = mix(v, c, smoothstep(1., 2., k)); v = mix(v, d, smoothstep(2., 3., k)); v = mix(v, e, smoothstep(3., 4., k)); return mix(v, f, smoothstep(4., 5., k)); }  float par(vec2 p, float hx, float hy, float th, float arm){ vec2 a = vec2(abs(p.x), abs(p.y)); float st = sdb(vec2(a.x-hx+th*.5, p.y), vec2(th*.5, hy)); float ar = sdb(vec2(a.x-hx+arm*.5, a.y-hy+th*.5), vec2(arm*.5, th*.5)); return min(st, ar); }  void main(){ vec2 fc = gl_FragCoord.xy, P = (fc-.5*r)/r.y; float asp = r.x/r.y, px = .75/r.y; bool nar = asp < 1.;   float varm = led(0., .55, 1., .7, .5, .25)*(1.-ft); vec3 bas = mix(vec3(.150,.112,.127), vec3(.196,.122,.150), varm); vec3 c = bas*(1.08 - .30*P.y*-.6 - .16*length(P*vec2(.7/max(asp,.6),.8)));   vec2 kr = vec2(sin(P.y*5.+t*.13)+.6*sin(P.y*11.3-t*.10+1.7), sin(P.x*6.-t*.11))*.0052; kr += (vec2(ns(P*5.+3.), ns(P*5.+9.))-.5)*.022; float gx = led(.40, -.52, .46, -.40, .42, -.44)*(nar ? .34 : 1.); gx = mix(gx, 0., ft) + .055*sin(t*.16); float gy = led(.10, .04, .02, .08, .0, .06) + .02*cos(t*.13); vec2 s = P - vec2(gx, gy) + kr; s.x += s.y*.34; float sk = nar ? .62 : 1.; s /= sk; float bl = .010 + .012*abs(s.y); float f = 0.; for(int i=0;i<2;i++){ vec2 u = s - vec2(i==0 ? -.165 : .165, 0.); float g = bx(u, vec2(.142,.50), bl); g *= 1. - .92*smoothstep(.006+bl, .004, abs(u.y-.17)); f += g*(.62+.38*smoothstep(-.55,.5,u.y))*(i==0 ? 1. : .80); } float glid = .74 + .26*sin(P.y*2.6 - P.x*1.4 - t*.34); float sty = led(1., .50, .62, .55, .60, .50)*mix(1., .75, ft); c += vec3(.108,.084,.088)*f*glid*sty; c += vec3(.050,.036,.040)*exp(-3.2*dot(s*vec2(1.1,.8), s*vec2(1.1,.8)))*sty;   float L = nar ? asp*.80 : min(.43*asp, .74); float Ls = nar ? asp*.74 : min(.38*asp, .66); float ut = 1. - pow(1.-clamp((t-.45)/1.9, 0., 1.), 4.); float kant = nar ? asp*.5-.0135 : asp*.5-.044; float hxM = nar ? kant : asp*led(.5, .385, .355, .395, .355, .385); hxM = nar ? kant : min(hxM, kant); float hyM = nar ? led(.462,.462,.40,.44,.38,.45) : led(.440,.440,.34,.405,.32,.425); float hx = mix(L*.496, hxM, ut), hy = mix(L*.1547, hyM, ut); float th = mix(L*.0164, nar ? .0030 : .0044, ut), arm = mix(L*.047, nar ? .021 : .040, ut); float sl = smoothstep(.45, .985, ft); hx = mix(hx, Ls*.496, sl); hy = mix(hy, Ls*.1547, sl); th = mix(th, Ls*.0164, sl); arm = mix(arm, Ls*.047, sl); vec2 q = P - vec2(0., mix(mix(.05, 0., ut), .05, sl));  float d = par(q, hx, hy, th, arm);  float ds = par(q-vec2(.004,-.007), hx, hy, th, arm); c *= 1. - .34*exp(-max(ds,0.)*max(ds,0.)*5200.);  float bor = .95 + .09*(ns(vec2(fc.x*.9, fc.y*.035))-.5); float g1 = pow(.5+.5*sin(q.y*3.4 + sign(q.x)*1.1 - t*.42), 5.); float svep = smoothstep(.10,.0,abs(q.x/Ls + 1.1 - 2.4*smoothstep(.80,1.,ft)))*sl; vec3 stal = mix(vec3(.60,.545,.53), vec3(1.,.965,.93), clamp(g1 + svep, 0., 1.))*bor; stal = mix(vec3(.985,.955,.925), stal, ut); stal = mix(stal, vec3(.968,.941,.918), smoothstep(.93, 1., ft)*(1.-.0*svep)); c = mix(c, stal, smoothstep(px, -px, d));  c += (h21(fc)-.5)*(1.6/255.); gl_FragColor = vec4(c, 1.); }"));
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
