(function(){
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(pointer:fine)").matches;

  /* ---------- options: theme + accent ---------- */
  var ACCENTS = [
    { id:"blue",   hex:"#3B82F6" },
    { id:"violet", hex:"#8B5CF6" },
    { id:"rose",   hex:"#F43F5E" },
    { id:"amber",  hex:"#F59E0B" },
    { id:"teal",   hex:"#0D9488" }
  ];
  var sw = document.getElementById("swatches");
  /* data-theme and data-accent are already set by the bootstrap in <head>. */

  function currentAccent(){ return root.getAttribute("data-accent") || "blue"; }
  ACCENTS.forEach(function(a){
    var b = document.createElement("button");
    b.className = "sw"; b.style.background = a.hex; b.type = "button";
    b.setAttribute("aria-label", a.id + " accent");
    b.setAttribute("aria-pressed", currentAccent() === a.id ? "true" : "false");
    b.addEventListener("click", function(){
      root.setAttribute("data-accent", a.id);
      try { localStorage.setItem("tr-accent", a.id); } catch(e){}
      [].slice.call(sw.children).forEach(function(c, i){ c.setAttribute("aria-pressed", ACCENTS[i].id === a.id ? "true" : "false"); });
      recolour();
    });
    sw.appendChild(b);
  });
  document.getElementById("themeBtn").addEventListener("click", function(){
    var t = root.getAttribute("data-theme"), dark;
    if (t === "dark") dark = true; else if (t === "light") dark = false;
    else dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var next = dark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("tr-theme", next); } catch(e){}
    if (window.paintThemeColor) window.paintThemeColor();
    setTimeout(recolour, 60);
  });

  /* ---------- live local time ---------- */
  (function(){
    var el = document.getElementById("clock");
    if (!el) return;
    function tick(){
      var d = new Date();
      var lk = new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 5.5 * 3600000);
      var h = lk.getHours(), m = lk.getMinutes();
      el.textContent = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + " LK";
    }
    tick(); setInterval(tick, 20000);
  })();

  /* ---------- nav + reveals ---------- */
  var bar = document.getElementById("bar");
  window.addEventListener("scroll", function(){ bar.classList.toggle("past", (window.scrollY || 0) > 6); }, { passive:true });

  var rv = [].slice.call(document.querySelectorAll(".rv"));
  if ("IntersectionObserver" in window && !RM){
    var io = new IntersectionObserver(function(en){
      en.forEach(function(x){
        if (!x.isIntersecting) return;
        var sibs = [].slice.call(x.target.parentNode.children).filter(function(c){ return c.classList.contains("rv"); });
        x.target.style.transitionDelay = Math.min(Math.max(0, sibs.indexOf(x.target)) * 60, 260) + "ms";
        x.target.classList.add("in"); io.unobserve(x.target);
      });
    }, { rootMargin:"0px 0px -5% 0px", threshold:0.05 });
    rv.forEach(function(el){ io.observe(el); });
    setTimeout(function(){ rv.forEach(function(el){ el.classList.add("in"); }); }, 2400);
  } else rv.forEach(function(el){ el.classList.add("in"); });

  /* ---------- hover preview on rows ---------- */
  var peek = document.getElementById("peek"), peekImg = document.getElementById("peekImg");
  if (!RM && FINE){
    var px = 0, py = 0, tx = 0, ty = 0, on = false, raf = 0;
    function loop(){
      px += (tx - px) * 0.18; py += (ty - py) * 0.18;
      peek.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0) translate(-50%,-50%)";
      raf = requestAnimationFrame(loop);
    }
    document.querySelectorAll("[data-peek]").forEach(function(a){
      a.addEventListener("mouseenter", function(){
        peekImg.src = a.dataset.peek; on = true; peek.classList.add("on");
        if (!raf) raf = requestAnimationFrame(loop);
      });
      a.addEventListener("mouseleave", function(){ on = false; peek.classList.remove("on"); });
      a.addEventListener("mousemove", function(e){
        tx = e.clientX + 210; ty = e.clientY;
        if (tx > window.innerWidth - 180) tx = e.clientX - 210;
      });
    });
  }

  /* ---------- contact: copy the address ----------
     Everything below this point is behind the WebGL guard, so this has
     to stay above it. The button is hidden until .js is on the root,
     which means a visitor without scripting never sees a dead control
     and reads the plain address instead. */
  (function(){
    var btn = document.getElementById("copyMail");
    if (!btn) return;

    var live  = document.getElementById("copyLive");
    var label = btn.querySelector(".copybtn-t");
    var mail  = btn.getAttribute("data-mail") || "";
    var rest  = label ? label.textContent : "";
    var timer;

    function say(text, ok){
      if (label) label.textContent = text;
      if (ok) btn.classList.add("done"); else btn.classList.remove("done");
      /* Screen readers get the address itself; the button only has room
         for the short form. */
      if (live) live.textContent = ok ? mail + " copied to the clipboard"
                                      : "Could not copy. The address is " + mail;
      clearTimeout(timer);
      timer = setTimeout(function(){
        if (label) label.textContent = rest;
        btn.classList.remove("done");
        if (live) live.textContent = "";
      }, 2800);
    }

    /* navigator.clipboard is absent on http:// and in older Safari. */
    function legacyCopy(){
      var ta = document.createElement("textarea");
      ta.value = mail;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:-300px;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch(e){ ok = false; }
      document.body.removeChild(ta);
      return ok;
    }

    /* Last resort: select the printed address so Ctrl+C still works. */
    function selectPlain(){
      var el = document.querySelector(".mailplain");
      if (!el || !window.getSelection || !document.createRange) return;
      try {
        var r = document.createRange();
        r.selectNodeContents(el);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
      } catch(e){}
    }

    function fallback(){
      if (legacyCopy()) { say("Copied", true); return; }
      selectPlain();
      say("Press Ctrl+C", false);
    }

    btn.addEventListener("click", function(){
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(mail).then(function(){ say("Copied", true); }, fallback);
      } else {
        fallback();
      }
    });
  })();

  /* ============================================================
     hero - a field that ripples where the cursor passes
     ============================================================ */
  var canvas = document.getElementById("gl"), THREE = window.THREE;
  var hero = document.querySelector(".hero");
  var hasGL = (function(){ try { return !!document.createElement("canvas").getContext("webgl"); } catch(e){ return false; } })();
  function recolour(){}
  if (!THREE || !hasGL) return;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
  var renderer = new THREE.WebGLRenderer({ canvas:canvas, antialias:true, alpha:true });
  renderer.setClearColor(0x000000, 0);

  var COLS = 96, ROWS = 46, SP = 0.42;
  var count = COLS * ROWS;
  var gpos = new Float32Array(count * 3);
  var gcol = new Float32Array(count * 3);
  var gsz  = new Float32Array(count);
  for (var j = 0, i = 0; j < ROWS; j++){
    for (var k = 0; k < COLS; k++, i++){
      gpos[i*3]   = (k - COLS / 2) * SP;
      gpos[i*3+1] = 0;
      gpos[i*3+2] = (j - ROWS / 2) * SP;
    }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(gpos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(gcol, 3));
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.075, vertexColors: true, transparent: true, opacity: 0.9,
    depthWrite: false, sizeAttenuation: true
  }));
  pts.rotation.x = -0.86;
  pts.position.y = -1.2;
  scene.add(pts);

  var cA = new THREE.Color(), cB = new THREE.Color(), cT = new THREE.Color();
  function readColours(){
    var cs = getComputedStyle(root);
    cA.set((cs.getPropertyValue("--a") || "#3B82F6").trim());
    var dark = (function(){
      var t = root.getAttribute("data-theme");
      if (t === "dark") return true; if (t === "light") return false;
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    })();
    cB.set(dark ? "#2A313A" : "#C9CED6");
  }
  recolour = readColours;
  readColours();

  var ripples = [];
  var lastAdd = 0;
  if (FINE && !RM){
    hero.addEventListener("mousemove", function(e){
      var now = performance.now();
      if (now - lastAdd < 90) return;
      lastAdd = now;
      var r = hero.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      ripples.push({ x: nx * (COLS * SP * 0.5), z: ny * (ROWS * SP * 0.42), t: 0 });
      if (ripples.length > 14) ripples.shift();
    }, { passive:true });
  }

  function resize(){
    var r = hero.getBoundingClientRect();
    var w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 3.4, 11.5);
    camera.lookAt(0, -0.6, 0);
    camera.updateProjectionMatrix();
  }

  var t0 = performance.now();
  function frame(now){
    var t = (now - t0) / 1000;
    var pos = geo.attributes.position.array, col = geo.attributes.color.array;
    for (var q = ripples.length - 1; q >= 0; q--){
      ripples[q].t += 0.016;
      if (ripples[q].t > 3.4) ripples.splice(q, 1);
    }
    for (var i2 = 0; i2 < count; i2++){
      var x = pos[i2*3], z = pos[i2*3+2];
      var y = Math.sin(x * 0.34 + t * 0.75) * 0.30
            + Math.sin(z * 0.42 - t * 0.55) * 0.24
            + Math.sin((x + z) * 0.22 + t * 0.4) * 0.16;
      for (var q2 = 0; q2 < ripples.length; q2++){
        var rp = ripples[q2];
        var d = Math.sqrt((x - rp.x) * (x - rp.x) + (z - rp.z) * (z - rp.z));
        var w2 = rp.t * 5.2;
        var band = Math.max(0, 1 - Math.abs(d - w2) / 1.5);
        y += Math.sin((d - w2) * 1.7) * band * 0.85 * Math.max(0, 1 - rp.t / 3.4);
      }
      pos[i2*3+1] = y;
      var m = Math.min(1, Math.max(0, (y + 0.7) / 1.6));
      cT.copy(cB).lerp(cA, m * m);
      col[i2*3] = cT.r; col[i2*3+1] = cT.g; col[i2*3+2] = cT.b;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  var rt;
  window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(resize, 140); });
  resize();
  if (RM){ renderer.render(scene, camera); } else requestAnimationFrame(frame);
})();
