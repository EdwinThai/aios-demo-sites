/* The one background of the page. It stays still on the screen while the text scrolls over it, moves a little by itself,
   and the scroll drives it. Without WebGL the page keeps its plain colour.
   Two things only a shader that asks for them gets: a photo (canvas data-img -> sampler img, its size ir, il fading in
   once loaded) and a soft pointer (m: x in -1..1 eased with a slow spring, y, and how fast it moved; on a phone the
   scroll speed), and ft: how much of the footer is in view (0..1), for an ending that waits for the footer.
   Shaders that do not declare them are untouched. */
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
  gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, "precision highp float;\n#define KORALL vec3(.74, .32, .29)\n#define SKUGGA vec3(.46, .17, .16)\n#define KALK vec3(.86, .62, .58)\n#define LJUS vec3(1., .88, .80)\nuniform vec2 r; uniform float t, pg, y, ys, ft; float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash2(i), hash2(i+vec2(1,0)), f.x), mix(hash2(i+vec2(0,1)), hash2(i+vec2(1,1)), f.x), f.y); } float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*noise(p); p = p*2.03 + 1.7; a *= .5; } return s; } void main(){ vec2 fc = gl_FragCoord.xy; vec2 q = fc / r; float mn = min(r.x, r.y); bool narrow = r.x / r.y < 1.; vec2 p = (fc - .5*r) / mn; float calm = smoothstep(.0, 1., ft);  float bh = narrow ? .11 : .125; float wy = p.y + ys * (r.y / mn); float row = floor(wy / bh); float f = fract(wy / bh); float off = hash2(vec2(row, 3.1)) * 50.;  vec2 wp = vec2(p.x * 1.1 + off, f * .9); float bend = fbm(vec2(wp.x * .9, row * 1.3)) * 3.5; float rings = sin((wp.y * 9. + bend + fbm(wp * vec2(3., 1.)) * 1.2) * 6.2832); float ring = smoothstep(.55, 1., rings); float fibre = fbm(vec2(p.x * 3. + off, wy * 60.));  vec3 c = KORALL * (.92 + .1*fibre); c = mix(c, KALK, ring * .22 + smoothstep(.62, .9, fibre) * .12); c *= .94 + .08*hash2(vec2(row, 7.7));  c *= .93 + .1*smoothstep(.0, .5, f) * smoothstep(1., .55, f) + .05*smoothstep(.75, .97, f); float groove = smoothstep(.0, .028, f) * smoothstep(1., .972, f); c = mix(SKUGGA, c, mix(.35, 1., groove)); c *= 1. - .18*smoothstep(.08, .0, f);  float sweep = sin(t * .11) * .6 - .1; vec2 lp = mat2(.82, .57, -.57, .82) * (p - vec2(sweep, .05)); float beam = smoothstep(.85, .0, abs(lp.x)) * (.55 + .45*smoothstep(-1.2, .7, lp.y)); float bars = .8 + .2*smoothstep(.015, .045, abs(fract(lp.x * 1.4 + .5) - .5)); bars *= .85 + .15*smoothstep(.015, .045, abs(fract(lp.y * 1.1) - .5)); float live = mix(1., .3, calm); c = mix(c, c * LJUS * 1.16, beam * .6 * bars * live);  float glow = smoothstep(.8, .0, length((q - vec2(.5, .42)) * vec2(1., 1.5))); c = mix(c, c * LJUS * 1.1, glow * calm * .6); c *= .88 + .12*smoothstep(1.3, .3, length(q - .5)); c += (hash2(gl_FragCoord.xy) - .5) * (1.5/255.); gl_FragColor = vec4(c, 1.); }"));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.style.display = "none"; return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ["r", "t", "pg", "y", "ys", "img", "ir", "il", "m", "ft"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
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
