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
  gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, "precision highp float;    uniform vec2 r; uniform float t, pg, y, ys, ft, del; uniform vec3 m;\n#define SISTA 7.\n#define FARG vec3(.665, .637, .608)\n#define BRADA vec3(.932, .914, .892)\n#define STAL vec3(.085, .078, .080)\n#define DAG vec3(1., .965, .905)\nfloat ZM;  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); } float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a*vn(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 3.1; a *= .5; } return s; }  float box(vec2 p, vec2 h, float b){ vec2 d = smoothstep(h + b, h - b, abs(p)); return d.x*d.y; }   float sol(vec2 p, float bl){ float g = sin(t*.16); p -= vec2(.11*g, .025*g); p = vec2(p.x + p.y*.62, p.y - p.x*.10); vec2 k = vec2(abs(p.x) - .155, p.y); float s = box(k - vec2(0., .20), vec2(.135, .15), bl) + box(k + vec2(0., .14), vec2(.135, .15), bl); vec2 q = p*5.2 + vec2(.45*sin(t*.55), .36*cos(t*.43)); float l = smoothstep(.34, .62, fbm(q + .35*vn(q*2. + t*.2))); return s*mix(.30, 1., l); }  vec3 marmor(vec2 p){ float w = fbm(p*1.7 + 4.), f1 = fbm(p*1.5 + 7.), f2 = fbm(p*2.6 - 3.); float v1 = abs(sin(p.x*1.5 + p.y*2.3 + 5.*f1)), v2 = abs(sin(p.x*2.6 + p.y*3.4 + 5.*f2 + 1.)); vec3 c = mix(vec3(.950, .940, .926), vec3(.902, .890, .878), smoothstep(.3, .7, w));  float k1 = smoothstep(.34, .64, f2), k2 = smoothstep(.36, .62, f1); c = mix(c, vec3(.775, .760, .748), .42*k1*smoothstep(.55, .0, v1)); c = mix(c, vec3(.640, .622, .610), .34*k1*smoothstep(.13, .0, v1)); c = mix(c, vec3(.760, .744, .732), .30*k2*smoothstep(.16, .0, v2)); return c; }   vec3 rum(vec2 u, vec2 fp, float bl){ vec3 c = BRADA*(.965 + .05*smoothstep(.6, -.5, abs(u.x - fp.x))); float b = fract(u.y/.082) - .5; c *= 1. - .058*smoothstep(.5 - .055 - bl*2., .5, abs(b)) - .016*b; vec2 q = (u - fp)/ZM; bl /= ZM; c += DAG*.080*exp(-dot(q*vec2(1.5, 1.1), q*vec2(1.5, 1.1))*5.);  float ram = box(q, vec2(.205, .285), .004 + bl); c *= 1. - .13*(box(q - vec2(.006, -.010), vec2(.215, .295), .022 + bl) - ram)*(1. - ram); c = mix(c, vec3(.970, .962, .948), ram); float inn = box(q, vec2(.181, .262), .003 + bl); c = mix(c, vec3(.925, .915, .900), inn); vec2 k = vec2(abs(q.x) - .091, q.y), h = vec2(.081, .078); float rutor = box(k - vec2(0., .174), h, .003 + bl) + box(k, h, .003 + bl) + box(k + vec2(0., .174), h, .003 + bl); float lov = fbm(q*5. + vec2(.14*sin(t*.45), t*.035)); vec3 ute = mix(vec3(.85, .885, .895), vec3(.965, .972, .965), smoothstep(-.25, .3, q.y)); ute = mix(ute, vec3(.725, .765, .700), .75*smoothstep(.40, .70, lov + .30*smoothstep(.14, -.28, q.y) - .10)); return mix(c, ute, rutor); }  void main(){ vec2 fc = gl_FragCoord.xy; float a = r.x/r.y; bool narrow = a < 1.; vec2 p = (fc - .5*r)/r.y; float slut = smoothstep(SISTA - .65, SISTA - .28, del); bool sl = slut > .0; ZM = 1.;   float R = narrow ? min(.225, .466*a) : min(.365, .225*a); float gap = narrow ? 2.22 : 2.5; float s = max(ys, 0.); float z = sl ? 1. : 1. + (narrow ? 13. : 7.)*s*s; vec2 cs = sl ? vec2(0., (narrow ? .06 : .045) - (1. - ft)) : (narrow ? vec2(0., .085) : vec2(-.185*a, .035)) + vec2(0., s); float ihop = smoothstep(.40, .93, ft); vec2 v = (p - cs)/(z*R); float px = 1./(r.y*z*R);   vec3 c = FARG*(.94 + .10*smoothstep(-1., .8, p.x*.5 + p.y*.7))*(.985 + .018*vn(fc*.35) + .02*vn(p*7.)); vec2 sp = sl ? p - vec2(-.24*a, .10) : (p - vec2(narrow ? .02 : .186*a, -.02 + s*.8))/(1. + .5*s); c += DAG*sol(sp*(narrow ? 1.25 : .92), .012)*.175;    float nara = smoothstep(2.3, 2.9, del); vec2 W = vec2(narrow ? mix(.262, .375, smoothstep(.3, 1.1, s)) : .40*a, .04 + .012*sin(t*.09)); W = mix(W, vec2(narrow ? .40 : .33*a, .02), nara); if (del > SISTA - 2.4) W.x = 3.; if (sl) W = vec2(narrow ? .245 : .385, .20 - (1. - ft)); float skift = sl ? 0. : .06*s;  if (sl || s < 1.4) { float glas = 0., kant = 0., inre = 0., skugga = 0.; for (int i = 0; i < 3; i++){ float fi = sl ? float(i) - 1. : float(i); vec2 q = v - vec2(fi*gap*(sl ? 1. - ihop : 1.), 0.); float d = length(q); skugga = max(skugga, .30*smoothstep(1.16, .93, length(q + vec2(.030, .060)))); glas = max(glas, smoothstep(1. + px, 1. - px, d));  float bakom = sl && i != 1 ? smoothstep(1. - px, 1. + px, length(v)) : 1.; kant = max(kant, bakom*smoothstep(.0095 + px, .0095 - px, abs(d - .9905))); inre = max(inre, bakom*smoothstep(.90, 1., d)*step(d, 1.));   float front = -1.205, bak = -1.130, tj = .040; float hw = mix(.90, .852, clamp((q.y - front)/(bak - front), 0., 1.)); float under = smoothstep(1.02, .72, abs(q.x))*smoothstep(-1.10, -1.20, q.y)*smoothstep(-2.6, -1.22, q.y); c *= 1. - .24*under*(sl && i != 1 ? 1. - ihop : 1.); float ner = step(q.y, front - tj); c = mix(c, STAL*2.3, smoothstep(.0065 + px, .0065 - px, abs(abs(q.x) - .826))*ner); c = mix(c, STAL, smoothstep(.0085 + px, .0085 - px, abs(abs(q.x) - .878))*ner); c = mix(c, STAL, smoothstep(px, -px, abs(q.x) - .8865)*smoothstep(front - tj - .020 - px, front - tj - .020 + px, q.y)*ner); float glid = exp(-pow((q.x - .6*sin(t*.17 + fi))*2.2, 2.)); vec2 mp = vec2(q.x*1.05 + fi*3.7, fi*2.3); vec3 mt = marmor(mp + vec2(0., (q.y - front)*4.5))*(.94 + .09*glid); mt *= 1. - .10*smoothstep(bak - .05, bak, q.y); c = mix(c, mt, smoothstep(px, -px, abs(q.x) - hw)*step(front, q.y)*smoothstep(bak + px, bak - px, q.y)); vec3 mk = marmor(mp + vec2(0., (q.y - front)))*(.835 + .06*glid); mk += .10*smoothstep(.006 + px, .0, front - q.y); c = mix(c, mk, smoothstep(px, -px, abs(q.x) - .90)*step(q.y, front)*smoothstep(front - tj - px, front - tj + px, q.y)); } c *= 1. - skugga*(1. - glas); vec3 g = rum(p - vec2(0., skift), W - vec2(0., skift), .004 + .008*smoothstep(0., 1., s));  float bl = p.x*.86 + p.y*.5 - 1.15*sin(t*.21); g += .040*exp(-bl*bl*22.) + .020*sin(p.x*2.4 - p.y*1.4 + t*.3); c = mix(c, g*(1. - .10*inre), glas); c = mix(c, STAL, kant*glas); }   if (slut < 1. && s > .85) { ZM = 1. + .55*nara; vec3 g = rum(p - vec2(0., skift), W - vec2(0., skift), .012); g = mix(g, BRADA, .16); g += DAG*sol((p - vec2(narrow ? .0 : -.22*a, -.10))*.72, .05)*.050 - .010; float bl = p.x*.86 + p.y*.5 - 1.15*sin(t*.21); g += .030*exp(-bl*bl*14.);  float gra = smoothstep(1.51, 1.64, del)*(1. - smoothstep(2.40, 2.70, del)); vec3 gw = FARG*(.96 + .10*smoothstep(-1., .8, p.x*.5 + p.y*.7))*(.99 + .015*vn(p*7.)); gw += DAG*sol((p - vec2(narrow ? 0. : .24*a, .02))*(narrow ? 1.1 : .74), .014)*.175; g = mix(g, gw, gra);  float ma = smoothstep(SISTA - 3.55, SISTA - 3.2, del)*(1. - smoothstep(SISTA - 1.3, SISTA - 1., del)); if (ma > 0.) { vec3 mm = marmor(vec2(p.x, p.y - ys)*(narrow ? 1.6 : 1.05) + vec2(2.3, 0.)); mm = mix(mm, vec3(.93, .92, .905), .22); float gl = p.x + p.y*.6 - .60*a*sin(t*.17); mm += DAG*.065*exp(-gl*gl*6.) - .012; g = mix(g, mm, ma); } c = mix(c, g, sl ? 1. - slut : smoothstep(.85, 1.15, s)); } c += (h21(fc + fract(t)*7.) - .5)*(1.6/255.); gl_FragColor = vec4(c, 1.); }"));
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
