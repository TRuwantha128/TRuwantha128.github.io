(function(){
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(pointer:fine)").matches;

  /* ---------- theme ---------- */
  /* data-theme is already set by the bootstrap in <head>. */
  function isDark(){
    var t = root.getAttribute("data-theme");
    if (t === "dark") return true;
    if (t === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  document.getElementById("modeBtn").addEventListener("click", function(){
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("pv-theme", next); } catch(e){}
    if (window.paintThemeColor) window.paintThemeColor();
    setTimeout(function(){ sporeCol = cv("--spore") || sporeCol; }, 60);
  });
  function cv(n){ return getComputedStyle(root).getPropertyValue(n).trim(); }

  /* ---------- nav / progress ---------- */
  var navShell = document.getElementById("navShell");
  var sprog = document.getElementById("sprog");
  var links = [].slice.call(document.querySelectorAll("#navLinks a"));
  var secs = links.map(function(a){ return document.querySelector(a.getAttribute("href")); });
  var hero = document.getElementById("rig");

  function onScroll(){
    var y = window.scrollY || 0;
    navShell.classList.toggle("shrunk", y > 40);
    navShell.classList.toggle("past-hero", y > hero.offsetHeight - 90);
    var h = document.body.scrollHeight - window.innerHeight;
    sprog.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    var best = 0;
    for (var i = 0; i < secs.length; i++){
      if (secs[i] && secs[i].getBoundingClientRect().top <= window.innerHeight * 0.35) best = i;
    }
    links.forEach(function(a, i){ a.classList.toggle("active", i === best); });
    epochScroll();
  }
  window.addEventListener("scroll", onScroll, { passive:true });

  /* ---------- drawer ---------- */
  var burger = document.getElementById("burger"), drawer = document.getElementById("drawer");
  burger.addEventListener("click", function(){
    var open = document.body.classList.toggle("menu-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) drawer.querySelectorAll("nav a").forEach(function(el, i){ el.style.animationDelay = (0.05 + i * 0.055) + "s"; });
  });
  drawer.addEventListener("click", function(e){
    if (e.target.tagName === "A"){ document.body.classList.remove("menu-open"); burger.setAttribute("aria-expanded","false"); }
  });
  (function(){
    var host = document.getElementById("drawerSpores"), frag = document.createDocumentFragment();
    for (var i = 0; i < 28; i++){
      var s = document.createElement("i"), sc = 3 + Math.random() * 5;
      s.style.left = (Math.random() * 100).toFixed(2) + "%";
      s.style.bottom = "-12px";
      s.style.width = s.style.height = sc.toFixed(1) + "px";
      s.style.animationDuration = (9 + Math.random() * 12).toFixed(1) + "s";
      s.style.animationDelay = (-Math.random() * 16).toFixed(1) + "s";
      s.style.opacity = (0.3 + Math.random() * 0.6).toFixed(2);
      frag.appendChild(s);
    }
    host.appendChild(frag);
  })();

  /* ---------- reveals ---------- */
  var rv = [].slice.call(document.querySelectorAll(".rv"));
  if ("IntersectionObserver" in window && !RM){
    var io = new IntersectionObserver(function(en){
      en.forEach(function(x){
        if (!x.isIntersecting) return;
        var sibs = [].slice.call(x.target.parentNode.children).filter(function(c){ return c.classList.contains("rv"); });
        x.target.style.transitionDelay = Math.min(Math.max(0, sibs.indexOf(x.target)) * 70, 340) + "ms";
        x.target.classList.add("in");
        io.unobserve(x.target);
      });
    }, { rootMargin:"0px 0px -8% 0px", threshold:0.05 });
    rv.forEach(function(el){ io.observe(el); });
    setTimeout(function(){ rv.forEach(function(el){ el.classList.add("in"); }); }, 2800);
  } else rv.forEach(function(el){ el.classList.add("in"); });

  /* ---------- magnetic ---------- */
  if (!RM && FINE){
    document.querySelectorAll(".mag").forEach(function(el){
      el.addEventListener("mousemove", function(e){
        var r = el.getBoundingClientRect();
        el.style.transform = "translate(" + (((e.clientX - (r.left + r.width/2)) / r.width) * 11).toFixed(2) + "px," +
                                            (((e.clientY - (r.top + r.height/2)) / r.height) * 8).toFixed(2) + "px)";
      });
      el.addEventListener("mouseleave", function(){ el.style.transform = ""; });
    });
  }

  /* ---------- counters ---------- */
  function fmt(v, dec, comma){
    var s = dec > 0 ? v.toFixed(dec) : String(Math.round(v));
    return comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s;
  }
  var nums = [].slice.call(document.querySelectorAll(".num"));
  function run(el){
    var to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0,
        sfx = el.dataset.suffix || "", comma = el.dataset.comma === "1";
    if (RM){ el.textContent = fmt(to, dec, comma) + sfx; return; }
    var t0 = performance.now();
    (function step(t){
      var p = Math.min(1, (t - t0) / 1700), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e, dec, comma) + sfx;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  if ("IntersectionObserver" in window){
    var io2 = new IntersectionObserver(function(en){
      en.forEach(function(x){ if (x.isIntersecting){ run(x.target); io2.unobserve(x.target); } });
    }, { threshold:0.4 });
    nums.forEach(function(n){ io2.observe(n); });
  } else nums.forEach(run);

  /* ============================================================
     3D carousel
     ============================================================ */
  var PLATES = [
    { img:"img/plate-01-cranium.webp",        t:"Tyrannosaurid cranium",  k:"Cast specimen \u00b7 Late Cretaceous",  alt:"Fossil tyrannosaurid skull mounted against a black background" },
    { img:"img/plate-02-amber.webp",          t:"Baltic amber nodule",    k:"Fossil resin \u00b7 circa 44 Ma",       alt:"Polished orange amber stone resting on pale sand" },
    { img:"img/plate-03-fern.webp",           t:"Fern understory",        k:"Temperate rainforest analogue",         alt:"Sword ferns beneath tall conifers in fog" },
    { img:"img/plate-04-strata.webp",         t:"Layered strata",         k:"Plateau section \u00b7 270 Ma record",  alt:"Red and grey sedimentary layers exposed in a canyon wall" },
    { img:"img/plate-05-vent.webp",           t:"Active vent",            k:"Basaltic eruption \u00b7 night pass",   alt:"Volcano erupting at night with incandescent lava on its flanks" },
    { img:"img/plate-06-canopy.webp",         t:"Canopy interior",        k:"Cretaceous flora analogue",             alt:"Dense green ferns in a humid forest interior" },
    { img:"img/plate-07-wetland.webp",        t:"Coastal wetland",        k:"Spinosaurid habitat analogue",          alt:"Still mangrove channel with submerged roots and open sky" },
    { img:"img/plate-08-stratovolcano.webp",  t:"Stratovolcano at dawn",  k:"Above the inversion layer",             alt:"Volcanic cone lit red at sunrise above a sea of cloud" },
    { img:"img/plate-09-globe.webp",          t:"Cartographic record",    k:"Terrestrial globe \u00b7 engraved",     alt:"Detail of an antique engraved terrestrial globe" }
  ];
  var ring = document.getElementById("ring"), stage = document.getElementById("stage");
  var dots = document.getElementById("dots"), nowT = document.getElementById("nowTitle"), nowK = document.getElementById("nowKind");
  var N = PLATES.length, STEP = 360 / N, cards = [];

  PLATES.forEach(function(p, i){
    var fig = document.createElement("figure");
    fig.className = "ring-card";
    fig.style.setProperty("--i", i);
    fig.innerHTML = '<img src="' + p.img + '" alt="' + p.alt + '" width="500" height="670" loading="lazy" decoding="async" draggable="false">' +
                    '<div class="cap"><b>' + p.t + '</b><span>' + p.k + '</span></div>';
    ring.appendChild(fig); cards.push(fig);
    var d = document.createElement("i");
    d.addEventListener("click", function(){ goTo(i); });
    dots.appendChild(d);
  });
  var dotEls = [].slice.call(dots.children);

  function sizeRing(){
    var w = stage.clientWidth;
    var cw = Math.max(140, Math.min(248, w * 0.20));
    var rad = Math.round((cw / 2) / Math.tan(Math.PI / N) * 1.14);
    stage.style.setProperty("--cw", cw + "px");
    stage.style.setProperty("--rad", rad + "px");
    stage.style.setProperty("--step", STEP + "deg");
    ring.style.setProperty("--cw", cw + "px");
    ring.style.setProperty("--rad", rad + "px");
    ring.style.setProperty("--step", STEP + "deg");
  }

  var rot = 0, target = 0, vel = 0, drag = false, lastX = 0, auto = !RM, active = -1, idle = 0;

  function norm(a){ a %= 360; if (a > 180) a -= 360; if (a < -180) a += 360; return a; }

  function render(){
    ring.style.transform = "rotateY(" + rot.toFixed(2) + "deg)";
    var bestI = 0, bestA = 1e9;
    for (var i = 0; i < N; i++){
      var a = norm(i * STEP + rot);
      var ab = Math.abs(a);
      var face = Math.cos(a * Math.PI / 180);
      var op = 0.22 + 0.78 * Math.max(0, (face + 0.35) / 1.35);
      cards[i].style.opacity = op.toFixed(3);
      cards[i].style.filter = "blur(" + (ab > 48 ? Math.min(4.5, (ab - 48) / 22).toFixed(2) : 0) + "px) saturate(" + (0.6 + 0.5 * Math.max(0, face)).toFixed(2) + ")";
      cards[i].style.zIndex = Math.round(face * 100);
      if (ab < bestA){ bestA = ab; bestI = i; }
    }
    if (bestI !== active){
      active = bestI;
      cards.forEach(function(c, j){ c.classList.toggle("is-front", j === bestI); });
      dotEls.forEach(function(d, j){ d.classList.toggle("on", j === bestI); });
      nowT.textContent = PLATES[bestI].t;
      nowK.textContent = "Plate " + String(bestI + 1).padStart(2, "0") + " \u2014 " + PLATES[bestI].k;
    }
  }

  function goTo(i){ target = -i * STEP; auto = false; idle = 0; }
  document.getElementById("nextBtn").addEventListener("click", function(){ target -= STEP; auto = false; idle = 0; });
  document.getElementById("prevBtn").addEventListener("click", function(){ target += STEP; auto = false; idle = 0; });

  stage.addEventListener("pointerdown", function(e){
    drag = true; lastX = e.clientX; vel = 0; auto = false; idle = 0;
    stage.classList.add("dragging");
    try { stage.setPointerCapture(e.pointerId); } catch(err){}
  });
  stage.addEventListener("pointermove", function(e){
    if (!drag) return;
    var dx = e.clientX - lastX; lastX = e.clientX;
    rot += dx * 0.32; target = rot; vel = dx * 0.32;
  });
  function endDrag(){
    if (!drag) return;
    drag = false; stage.classList.remove("dragging");
    target = Math.round((rot + vel * 6) / STEP) * STEP;
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("pointerleave", endDrag);

  function tick(){
    if (!drag){
      if (auto) target -= 0.13;
      else {
        idle++;
        if (idle > 420) auto = true;
      }
      rot += (target - rot) * (auto ? 0.09 : 0.11);
    }
    render();
    requestAnimationFrame(tick);
  }

  /* ---------- epochs ---------- */
  var epochs = document.getElementById("epochs"), track = document.getElementById("epochTrack"), bar = document.getElementById("epochBar");
  var horiz = false;
  function layoutEpochs(){
    horiz = window.innerWidth > 1080;
    if (!horiz){ epochs.style.height = ""; track.style.transform = ""; return; }
    var over = track.scrollWidth - window.innerWidth + 80;
    epochs.style.height = (window.innerHeight + Math.max(over, 0) * 1.15) + "px";
    epochScroll();
  }
  function epochScroll(){
    if (!horiz) return;
    var total = epochs.offsetHeight - window.innerHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -epochs.getBoundingClientRect().top / total)) : 0;
    var over = Math.max(0, track.scrollWidth - window.innerWidth + 80);
    track.style.transform = "translate3d(" + (-p * over).toFixed(1) + "px,0,0)";
    if (bar) bar.style.width = (12 + p * 88) + "%";
  }

  /* ---------- ambient spores ---------- */
  var field = document.getElementById("field"), fctx = field.getContext("2d");
  var spores = [], dpr = Math.min(window.devicePixelRatio || 1, 2), sporeCol = cv("--spore") || "rgba(15,27,21,.3)";
  function seed(){
    spores = [];
    var n = Math.round(Math.min(80, (innerWidth * innerHeight) / 26000));
    for (var i = 0; i < n; i++) spores.push({
      x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2,
      vy: -(0.00008 + Math.random() * 0.0002), vx: (Math.random() - 0.5) * 0.0001,
      ph: Math.random() * 6.28, glow: Math.random() < 0.3
    });
  }
  function sizeField(){
    field.width = Math.floor(innerWidth * dpr); field.height = Math.floor(innerHeight * dpr);
    field.style.width = innerWidth + "px"; field.style.height = innerHeight + "px";
  }
  function drawField(t){
    var w = field.width, h = field.height;
    fctx.clearRect(0, 0, w, h);
    for (var i = 0; i < spores.length; i++){
      var s = spores[i];
      if (!RM){
        s.y += s.vy; s.x += s.vx + Math.sin(t / 4200 + s.ph) * 0.00007;
        if (s.y < -0.05){ s.y = 1.05; s.x = Math.random(); }
      }
      var px = s.x * w, py = s.y * h, rr = s.r * dpr, a = 0.32 + 0.34 * Math.sin(t / 1500 + s.ph);
      if (s.glow){
        var g = fctx.createRadialGradient(px, py, 0, px, py, rr * 7);
        g.addColorStop(0, "rgba(6,182,212," + (0.42 * a).toFixed(3) + ")");
        g.addColorStop(0.4, "rgba(230,126,34," + (0.16 * a).toFixed(3) + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        fctx.fillStyle = g; fctx.beginPath(); fctx.arc(px, py, rr * 7, 0, 6.2832); fctx.fill();
      }
      fctx.fillStyle = sporeCol; fctx.globalAlpha = a;
      fctx.beginPath(); fctx.arc(px, py, rr, 0, 6.2832); fctx.fill();
      fctx.globalAlpha = 1;
    }
  }

  /* ---------- boot ---------- */
  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    sizeField(); seed(); sizeRing(); layoutEpochs(); onScroll();
  }
  var rt;
  window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(resize, 140); });

  resize(); render();
  if (RM){ drawField(0); }
  else (function loop(t){ drawField(t); requestAnimationFrame(loop); })(0);
  tick();
})();
