(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  var root = document.documentElement;

  /* ==========================================================
     ── YOUR DETAILS ─────────────────────────────────────────
     Fill these in and the footer links appear. Leave one empty
     and that link is simply left out.
     ========================================================== */
  var YOU = {
    name:     "Tharindu Ruwantha",
    role:     "Java · Python · C++ · AI & ML · UI",
    site:     "https://tharinduruwantha.me/",
    github:   "https://github.com/TRuwantha128",
    linkedin: "https://www.linkedin.com/in/tharindu-ruwantha-1a342a308",
    email:    "tharinduruwantha128@gmail.com"
  };

  /* ── YOUR IMAGES ──────────────────────────────────────────
     Each card can take either a plain picture URL — paste one
     and it is used as-is — or an object naming a file in img/
     without its extension, plus the intrinsic size of the
     fallback. An object is served as AVIF, then WebP, then the
     .jpg of the same name, so every browser gets the smallest
     file it can decode and none of them reflow on load.
     Leave an entry out and that card keeps its drawn plate.    */
  var IMAGES = {
    "Peter Parker":   { base:"img/peter-parker",   w:554, h:554  },
    "Miles Morales":  { base:"img/miles-morales",  w:734, h:1100 },
    "Gwen Stacy":     { base:"img/gwen-stacy",     w:597, h:335  },
    "Green Goblin":   { base:"img/green-goblin",   w:452, h:678  },
    "Doctor Octopus": { base:"img/doctor-octopus", w:668, h:1100 },
    "Venom":          { base:"img/venom",          w:880, h:1036 }
  };

  /* Build the markup for one card plate. Objects become a
     <picture>; a bare string stays a single <img>. */
  function plateImage(name, spec){
    if(!spec) return "";
    if(typeof spec === "string")
      return '<img src="'+spec+'" alt="'+name+'" loading="lazy" decoding="async">';
    return '<picture>'+
             '<source srcset="'+spec.base+'.avif" type="image/avif">'+
             '<source srcset="'+spec.base+'.webp" type="image/webp">'+
             '<img src="'+spec.base+'.jpg" alt="'+name+'" width="'+spec.w+'" height="'+spec.h+'" '+
                  'loading="lazy" decoding="async">'+
           '</picture>';
  }

  /* ── YOUR IMAGE, IN 3D ────────────────────────────────────
     Put a picture here and it becomes a floating panel inside
     the 3D rig in section 04 — lit, banked, turning with the
     scene, with the cable swinging in front of it.
     A local file beside index.html always works. A remote URL
     only works if that server allows cross-origin loading.     */
  var HERO_IMAGE = "img/rig-poster.webp";

  /* WebGL textures cannot negotiate a format the way <picture>
     does, so the rig asks for the WebP first and drops back to
     the JPEG of the same name if the browser cannot decode it. */
  var HERO_IMAGE_FALLBACK = "img/rig-poster.jpg";

  /* ── HERO BACKGROUND ──────────────────────────────────────
     Fills the top of the page behind the headline, with a
     gradient scrim so the type stays readable.               */
  var HERO_BG = "";

  /* ==========================================================
     THEME
     ========================================================== */
  var PALETTE = {
    dark:  { fog:0x05070E, city:0x060A14, edge:0x1B2C57, win:0xFFD9A8, winOp:0.85,
             rain:0x6F86C4, rainOp:0.30, web:0xD6202F, node:0xE9EDF7, mesh:0x9FB0D8, meshOp:0.10,
             moon:0xFFF3DC },
    light: { fog:0xE4E8F1, city:0xB9C4DA, edge:0x7E8FB4, win:0xFFFFFF, winOp:0.45,
             rain:0x8FA0C6, rainOp:0.34, web:0xC4111F, node:0x33405E, mesh:0x5F76A6, meshOp:0.18,
             moon:0xFFFFFF }
  };

  var themeListeners = [];
  function currentTheme(){ return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function pal(){ return PALETTE[currentTheme()]; }
  function applyTheme(next){
    root.setAttribute("data-theme", next);
    var btn = document.getElementById("theme");
    btn.setAttribute("aria-label", next === "light" ? "Switch to night" : "Switch to daylight");
    try{ localStorage.setItem("spider-theme", next); }catch(e){}
    if (window.paintThemeColor) window.paintThemeColor();
    themeListeners.forEach(function(fn){ try{ fn(next); }catch(e){} });
  }
  (function initTheme(){
    var saved = null;
    try{ saved = localStorage.getItem("spider-theme"); }catch(e){}
    applyTheme(saved === "light" ? "light" : "dark");
  })();
  document.getElementById("theme").addEventListener("click", function(){
    applyTheme(currentTheme() === "light" ? "dark" : "light");
  });

  /* read a CSS token as canvas-ready rgb channels */
  function rgb(token, alpha){
    var v = getComputedStyle(root).getPropertyValue(token).trim() || "233,237,247";
    return "rgba(" + v + "," + alpha + ")";
  }

  /* ==========================================================
     CONTENT
     ========================================================== */
  var SUITS = [
    { n:"Classic Red & Blue", a:"#D6202F", d:"The build everything else is measured against. Thin, loud, and nothing between you and the wind but stitched spandex.", m:{ Mobility:96, Armour:22, Stealth:14 } },
    { n:"Symbiote Black", a:"#8B93AD", d:"Weighs nothing, repairs itself, and answers questions you did not ask. The strength is real. So is the cost.", m:{ Mobility:92, Armour:71, Stealth:88 } },
    { n:"Iron Spider", a:"#E09428", d:"Nano-alloy plate and four articulated waldos off the spine. Excellent for a fight, terrible for a fire escape.", m:{ Mobility:64, Armour:97, Stealth:11 } },
    { n:"Stealth Rig", a:"#2FA9A1", d:"Light-bending weave with sound damping at the joints. Built for the nights the job is a room, not a rooftop.", m:{ Mobility:78, Armour:38, Stealth:99 } },
    { n:"Scarlet Sweater", a:"#C4353F", d:"A hoodie, a vest of web cartridges, and no pretence. Improvised in a week and somehow never retired.", m:{ Mobility:88, Armour:34, Stealth:26 } },
    { n:"Advanced Weave", a:"#3B6BE8", d:"Reinforced impact panels, chest lamp, and a rebuilt shooter housing. Good at everything, best at nothing.", m:{ Mobility:85, Armour:69, Stealth:41 } },
    { n:"Integrated Kit", a:"#7B5BD6", d:"Field-repairable segments that swap in under a minute. Ugly on the shelf, invisible at forty metres.", m:{ Mobility:82, Armour:76, Stealth:52 } },
    { n:"Winter Layer", a:"#4A87BE", d:"Thermal underweave for January rooftops. Adds eleven millimetres and takes the shiver out of a two-hour stakeout.", m:{ Mobility:74, Armour:48, Stealth:35 } }
  ];

  var FILES = [
    { k:"ally", tag:"Ally", n:"Peter Parker", alias:"Callsign · Web-head", a:"#D6202F",
      d:"Photographer, chronic apologiser, first on scene. Runs the rig on a science-teacher budget and still makes the 3 a.m. calls.",
      rows:[["Borough","Queens → Manhattan"],["Status","On patrol"],["Signature","Improvised chemistry"]] },
    { k:"ally", tag:"Ally", n:"Miles Morales", alias:"Callsign · Bright side", a:"#7B5BD6",
      d:"Brooklyn's second answer. Carries a charge in both hands and can drop out of the visible spectrum mid-swing when it counts.",
      rows:[["Borough","Brooklyn"],["Status","On patrol"],["Signature","Bio-electric surge"]] },
    { k:"ally", tag:"Ally", n:"Gwen Stacy", alias:"Callsign · Off-key", a:"#2FA9A1",
      d:"Drummer first, vigilante second, and better than both of them on a ledge. Visits from a city that runs on different rules.",
      rows:[["Borough","Elsewhere"],["Status","Intermittent"],["Signature","Ballet-grade footing"]] },
    { k:"threat", tag:"At large", n:"Green Goblin", alias:"Threat level · Critical", a:"#3FA84F",
      d:"A chemist who solved his own problem and lost the man in the process. Fights from the air and aims for the people, not the target.",
      rows:[["Last seen","East River spans"],["Status","At large"],["Signature","Airborne ordnance"]] },
    { k:"threat", tag:"At large", n:"Doctor Octopus", alias:"Threat level · Severe", a:"#E09428",
      d:"Four tonnes of tool steel wired straight into the base of a brilliant skull. Thinks eight moves out and reaches eight metres further than you do.",
      rows:[["Last seen","Hudson yard labs"],["Status","At large"],["Signature","Neural actuators"]] },
    { k:"threat", tag:"Contained", n:"Venom", alias:"Threat level · Severe", a:"#8B93AD",
      d:"The suit that got returned, and the host who wanted it back. Immune to the threat-sense, which is the part that keeps you up.",
      rows:[["Last seen","Ravencroft wing C"],["Status","Contained"],["Signature","Sense-blind approach"]] }
  ];

  var HEADLINES = [
    ["03:02","Cable snaps on the Queensboro; span held by hand for four minutes."],
    ["03:11","Armoured van recovered on 2nd Ave. Driver unhurt, tyres webbed to the kerb."],
    ["03:24","Threat-sense spike over Midtown. Source unidentified."],
    ["03:40","Fire escape collapse, W 46th. All six residents clear."],
    ["04:05","Lab break-in at Hudson Yards. Nothing taken but a centrifuge."],
    ["04:31","Someone left coffee on the water tower again. Still warm."]
  ];

  /* ==========================================================
     DRAWN GRAPHICS
     ========================================================== */
  function webEmblem(color){
    var s = "", r = "", i, a, j, pts;
    for(i=0;i<8;i++){
      a = i*Math.PI/4;
      s += '<line x1="26" y1="26" x2="'+(26+Math.cos(a)*24).toFixed(1)+'" y2="'+(26+Math.sin(a)*24).toFixed(1)+'"/>';
    }
    for(j=8;j<=24;j+=8){
      pts = [];
      for(i=0;i<8;i++){ a=i*Math.PI/4; pts.push((26+Math.cos(a)*j).toFixed(1)+","+(26+Math.sin(a)*j).toFixed(1)); }
      r += '<polygon points="'+pts.join(" ")+'"/>';
    }
    return '<svg class="emblem" viewBox="0 0 52 52" fill="none" aria-hidden="true">'+
      '<g stroke="'+color+'" stroke-width="1" opacity=".85">'+s+'</g>'+
      '<g stroke="'+color+'" stroke-width="1" fill="none" opacity=".55">'+r+'</g></svg>';
  }

  function cornerWeb(color, cls){
    var g = "", i, a, r, d;
    for(i=0;i<5;i++){
      a = i*(Math.PI/2/4);
      g += '<line x1="0" y1="0" x2="'+(Math.cos(a)*44).toFixed(1)+'" y2="'+(Math.sin(a)*44).toFixed(1)+'"/>';
    }
    for(r=12;r<=42;r+=10){
      d = "M "+r+" 0";
      for(i=1;i<=4;i++){ a=i*(Math.PI/2/4); d += " L "+(Math.cos(a)*r*0.96).toFixed(1)+" "+(Math.sin(a)*r*0.96).toFixed(1); }
      g += '<path d="'+d+'" fill="none"/>';
    }
    return '<svg class="webcorner '+cls+'" viewBox="0 0 44 44" aria-hidden="true"><g stroke="'+color+'" stroke-width=".8" opacity=".7">'+g+'</g></svg>';
  }

  var plateId = 0;
  function webPlate(color){
    var id = "pg"+(plateId++), spokes="", rings="", i, j, a, a2, r, pts;
    for(i=0;i<14;i++){
      a = i*(Math.PI*2/14);
      spokes += '<line x1="50" y1="46" x2="'+(50+Math.cos(a)*62).toFixed(1)+'" y2="'+(46+Math.sin(a)*62).toFixed(1)+'"/>';
    }
    for(j=1;j<=6;j++){
      r = j*9.5; pts = [];
      for(i=0;i<14;i++){
        a = i*(Math.PI*2/14); a2 = (i+.5)*(Math.PI*2/14);
        pts.push((50+Math.cos(a)*r).toFixed(1)+","+(46+Math.sin(a)*r).toFixed(1));
        pts.push((50+Math.cos(a2)*r*.955).toFixed(1)+","+(46+Math.sin(a2)*r*.955).toFixed(1));
      }
      rings += '<polygon points="'+pts.join(" ")+'"/>';
    }
    return '<svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
      '<defs><radialGradient id="'+id+'" cx="50%" cy="46%" r="52%">'+
      '<stop offset="0%" stop-color="'+color+'" stop-opacity=".34"/>'+
      '<stop offset="100%" stop-color="'+color+'" stop-opacity="0"/></radialGradient></defs>'+
      '<rect width="100" height="75" fill="url(#'+id+')"/>'+
      '<g stroke="'+color+'" stroke-width=".38" opacity=".5">'+spokes+'</g>'+
      '<g stroke="currentColor" stroke-width=".3" fill="none" opacity=".3">'+rings+'</g>'+
      '<circle cx="50" cy="46" r="2.1" fill="'+color+'"/></svg>';
  }

  /* Pick whichever of ink/white reads better on a given accent, so the
     filled tags stay legible whatever colour a character carries. */
  function onAccent(hex){
    var c = hex.replace("#",""), v = [0,2,4].map(function(i){
      var ch = parseInt(c.substr(i,2),16) / 255;
      return ch <= 0.03928 ? ch/12.92 : Math.pow((ch+0.055)/1.055, 2.4);
    });
    var L = 0.2126*v[0] + 0.7152*v[1] + 0.0722*v[2];
    /* contrast against --ink #05070E (L = 0.002159) vs against #fff */
    return ((L + 0.05) / 0.052159) >= (1.05 / (L + 0.05)) ? "#05070E" : "#fff";
  }

  /* ==========================================================
     RENDER
     ========================================================== */
  var sg = document.getElementById("suits-grid");
  SUITS.forEach(function(s,i){
    var el = document.createElement("article");
    el.className = "suit tilt";
    el.style.setProperty("--accent", s.a);
    el.style.setProperty("--on-accent", onAccent(s.a));
    var meters = "";
    Object.keys(s.m).forEach(function(k){
      meters += '<div class="meter"><span>'+k+'</span><span class="bar"><i data-v="'+s.m[k]+'"></i></span><span>'+s.m[k]+'</span></div>';
    });
    el.innerHTML = cornerWeb(s.a,"tl") +
      '<div class="suit-top">'+webEmblem(s.a)+'<span class="idx">'+String(i+1).padStart(2,"0")+" / "+String(SUITS.length).padStart(2,"0")+'</span></div>'+
      '<h3>'+s.n+'</h3><p>'+s.d+'</p><div class="meters">'+meters+'</div>';
    sg.appendChild(el);
  });

  var fg = document.getElementById("files-grid");
  var plateEls = {};        /* card name -> its picture plate, for the loader */
  FILES.forEach(function(f){
    var el = document.createElement("article");
    el.className = "file tilt";
    el.style.setProperty("--accent", f.a);
    el.style.setProperty("--on-accent", onAccent(f.a));
    var rows = "";
    f.rows.forEach(function(r){ rows += "<div><dt>"+r[0]+"</dt><dd>"+r[1]+"</dd></div>"; });
    var src = IMAGES[f.n];
    el.innerHTML =
      '<div class="plate">'+(src ? plateImage(f.n, src) : webPlate(f.a))+'</div>'+
      cornerWeb(f.a,"br")+
      '<span class="tag" data-kind="'+f.k+'">'+f.tag+'</span>'+
      '<h3>'+f.n+'</h3><p class="alias">'+f.alias+'</p><p>'+f.d+'</p>'+
      '<dl class="rows">'+rows+'</dl>';
    plateEls[f.n] = el.querySelector(".plate");
    plateEls[f.n].dataset.fallback = plateEls[f.n].innerHTML;
    fg.appendChild(el);
  });

  function setCardImage(name, src){
    var plate = plateEls[name]; if(!plate) return;
    if(src){
      plate.innerHTML = '<img alt="'+name+'" decoding="async">';
      plate.firstChild.src = src;
    } else {
      plate.innerHTML = plate.dataset.fallback;
    }
  }

  /* three most recent wire items, left-aligned, no scroll */
  document.getElementById("wire").innerHTML = HEADLINES.slice().reverse().slice(0,3)
    .map(function(h){ return "<li><b>"+h[0]+"</b><span>"+h[1]+"</span></li>"; }).join("");

  /* footer links */
  (function footer(){
    document.getElementById("me-name").textContent = YOU.name;
    document.getElementById("me-role").textContent = YOU.role;
    var box = document.getElementById("me-links");
    var ICON = {
      github:'<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.18-.89-1.18-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
      linkedin:'<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M3.6 5.3H.9V15h2.7V5.3zM2.25 1A1.55 1.55 0 1 0 2.25 4.1 1.55 1.55 0 0 0 2.25 1zM15 9.7c0-2.9-1.55-4.25-3.62-4.25-1.67 0-2.42.92-2.84 1.56V5.3H5.85c.04.76 0 9.7 0 9.7h2.69V9.58c0-.24.02-.48.09-.66.19-.49.63-.99 1.38-.99.97 0 1.36.74 1.36 1.83V15H15V9.7z"/></svg>',
      email:'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1" y="3" width="14" height="10" rx="1.4"/><path d="M1.6 4l6.4 4.6L14.4 4"/></svg>',
      site:'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="8" cy="8" r="6.6"/><ellipse cx="8" cy="8" rx="2.9" ry="6.6"/><path d="M1.7 8h12.6"/></svg>'
    };
    function add(href, label, icon){
      if(!href) return;
      var a = document.createElement("a");
      a.href = href; a.textContent = "";
      if(href.indexOf("mailto:") !== 0){ a.target = "_blank"; a.rel = "noopener noreferrer"; }
      a.innerHTML = icon + "<span>" + label + "</span>";
      box.appendChild(a);
    }
    add(YOU.site, "Portfolio", ICON.site);
    add(YOU.github, "GitHub", ICON.github);
    add(YOU.linkedin, "LinkedIn", ICON.linkedin);
    add(YOU.email ? "mailto:"+YOU.email : "", "Email", ICON.email);
  })();

  /* ==========================================================
     NAV, PROGRESS, REVEALS, CLOCK
     ========================================================== */
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("settled"); io.unobserve(e.target); } });
  }, { threshold:.2 });
  document.querySelectorAll(".rise").forEach(function(n){ io.observe(n); });

  var barIo = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.style.setProperty("--v", e.target.dataset.v+"%"); barIo.unobserve(e.target); } });
  }, { threshold:.4 });
  document.querySelectorAll(".bar i").forEach(function(n){ barIo.observe(n); });

  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a"));
  var ids = ["patrol","suits","files","swing","rig","game"];
  var navIo = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var i = ids.indexOf(e.target.id);
      if(i > -1 && e.isIntersecting){
        navLinks.forEach(function(l,j){ l.setAttribute("aria-current", j===i ? "true" : "false"); });
      }
    });
  }, { threshold:.3 });
  ids.forEach(function(id){ var el = document.getElementById(id); if(el) navIo.observe(el); });

  var progress = document.getElementById("progress");
  window.addEventListener("scroll", function(){
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (window.scrollY/h*100) : 0).toFixed(2) + "%";
  }, { passive:true });

  var clockEl = document.getElementById("clock");
  var t0 = new Date(2026,0,1,3,14,7);
  setInterval(function(){
    t0 = new Date(t0.getTime()+1000);
    clockEl.textContent = String(t0.getHours()).padStart(2,"0")+":"+String(t0.getMinutes()).padStart(2,"0")+":"+String(t0.getSeconds()).padStart(2,"0");
  }, 1000);

  /* only run heavy canvases while they are on screen */
  function whenVisible(el, on, off){
    var v = false;
    new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting && !v){ v = true; on(); }
        else if(!e.isIntersecting && v){ v = false; if(off) off(); }
      });
    }, { threshold:.05 }).observe(el);
  }

  /* ==========================================================
     GLOBAL WEB LINE — silk that follows the hand
     ========================================================== */
  (function webline(){
    if(reduced || !fine) return;
    var cv = document.getElementById("weblines"), ctx = cv.getContext("2d");
    var ret = document.getElementById("reticle");
    root.setAttribute("data-reticle","on");

    var W=0,H=0,dpr=1, anchors=[], trail=[], bursts=[];
    var px=-999, py=-999, has=false, hot=false;
    var spider = { x:-999, y:-999, ph:0 };

    function build(){
      dpr = Math.min(window.devicePixelRatio||1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
      cv.style.width = W+"px"; cv.style.height = H+"px";
      ctx.setTransform(dpr,0,0,dpr,0,0);
      anchors.length = 0;
      var cols = Math.max(5, Math.round(W/175)), rows = Math.max(4, Math.round(H/175));
      for(var i=0;i<cols;i++) for(var j=0;j<rows;j++)
        anchors.push({ hx:(i+.5)/cols*W, hy:(j+.5)/rows*H, ox:(Math.random()-.5)*68, oy:(Math.random()-.5)*68,
                       sp:.00018+Math.random()*.0003, ph:Math.random()*6.283, x:0, y:0 });
    }

    window.addEventListener("pointermove", function(e){
      px=e.clientX; py=e.clientY; has=true;
      ret.style.transform = "translate("+px+"px,"+py+"px)" + (hot ? " scale(1.6)" : " scale(1)");
      trail.push({x:px,y:py}); if(trail.length>30) trail.shift();
    }, { passive:true });

    window.addEventListener("pointerdown", function(e){
      for(var i=0;i<6;i++){
        var a=Math.random()*6.283, d=130+Math.random()*260;
        bursts.push({ x:e.clientX, y:e.clientY, tx:e.clientX+Math.cos(a)*d, ty:e.clientY+Math.sin(a)*d, t:0 });
      }
      if(bursts.length>40) bursts.splice(0, bursts.length-40);
    }, { passive:true });

    document.addEventListener("pointerover", function(e){
      hot = !!(e.target.closest && e.target.closest("a,button,.suit,.file,.stage,.rig-stage"));
    }, { passive:true });

    function drawSpider(x,y,ang,walk){
      ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
      ctx.strokeStyle = rgb("--rgb-silk", .62); ctx.lineWidth = 1;
      for(var s=-1;s<=1;s+=2) for(var L=0;L<4;L++){
        var base=(L-1.5)*2.6, sw=Math.sin(walk+L*.9+(s>0?0:Math.PI))*2.4, re=7+L*.6;
        ctx.beginPath(); ctx.moveTo(base,0);
        ctx.quadraticCurveTo(base+sw*.5, s*re*.55, base+sw, s*re); ctx.stroke();
      }
      ctx.fillStyle = rgb("--rgb-crimson",.9);
      ctx.beginPath(); ctx.ellipse(1.6,0,3.4,2.5,0,0,6.283); ctx.fill();
      ctx.fillStyle = rgb("--rgb-silk",.85);
      ctx.beginPath(); ctx.ellipse(-2.6,0,1.9,1.6,0,0,6.283); ctx.fill();
      ctx.restore();
    }

    var last=0;
    function frame(now){
      requestAnimationFrame(frame);
      if(document.hidden) return;
      var dt = Math.min(.05,(now-last)/1000||.016); last=now;
      ctx.clearRect(0,0,W,H);

      var i,j,a;
      for(i=0;i<anchors.length;i++){
        a=anchors[i];
        a.x = a.hx + Math.cos(now*a.sp+a.ph)*a.ox;
        a.y = a.hy + Math.sin(now*a.sp*1.3+a.ph)*a.oy;
      }

      ctx.lineWidth = 1;
      for(i=0;i<anchors.length;i++) for(j=i+1;j<anchors.length;j++){
        var dx=anchors[i].x-anchors[j].x, dy=anchors[i].y-anchors[j].y, d2=dx*dx+dy*dy;
        if(d2 < 42000){
          ctx.strokeStyle = rgb("--rgb-mesh", (.055*(1-d2/42000)).toFixed(3));
          ctx.beginPath(); ctx.moveTo(anchors[i].x,anchors[i].y); ctx.lineTo(anchors[j].x,anchors[j].y); ctx.stroke();
        }
      }

      if(has){
        for(i=0;i<anchors.length;i++){
          a=anchors[i];
          var ddx=a.x-px, ddy=a.y-py, dist=Math.sqrt(ddx*ddx+ddy*ddy);
          if(dist<235){
            var f=1-dist/235;
            ctx.strokeStyle = rgb("--rgb-silk", (.42*f*f).toFixed(3));
            ctx.lineWidth = .6+f*.9;
            var mx=(px+a.x)/2, my=(py+a.y)/2+dist*.07;
            ctx.beginPath(); ctx.moveTo(px,py); ctx.quadraticCurveTo(mx,my,a.x,a.y); ctx.stroke();
            ctx.fillStyle = rgb("--rgb-crimson", (.55*f).toFixed(3));
            ctx.fillRect(a.x-1.1,a.y-1.1,2.2,2.2);
          }
        }
        if(trail.length>2){
          ctx.lineWidth=1.2;
          for(i=1;i<trail.length;i++){
            ctx.strokeStyle = rgb("--rgb-silk", (.30*(i/trail.length)).toFixed(3));
            ctx.beginPath(); ctx.moveTo(trail[i-1].x,trail[i-1].y); ctx.lineTo(trail[i].x,trail[i].y); ctx.stroke();
          }
          var tgt = trail[Math.max(0,trail.length-12)];
          var sdx = tgt.x-spider.x, sdy = tgt.y-spider.y;
          if(Math.abs(sdx)>400||Math.abs(sdy)>400){ spider.x=tgt.x; spider.y=tgt.y; }
          else { spider.x += sdx*.14; spider.y += sdy*.14; }
          spider.ph += .14 + Math.min(.5, Math.sqrt(sdx*sdx+sdy*sdy)*.02);
          drawSpider(spider.x, spider.y, Math.atan2(sdy,sdx), spider.ph);
        }
      }

      for(i=bursts.length-1;i>=0;i--){
        var b=bursts[i]; b.t += dt*2.6;
        if(b.t>=1.6){ bursts.splice(i,1); continue; }
        var p=Math.min(1,b.t), fade=Math.max(0,1-(b.t-1)/.6);
        ctx.strokeStyle = rgb("--rgb-crimson", (.7*fade).toFixed(3));
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(b.x,b.y);
        ctx.lineTo(b.x+(b.tx-b.x)*p, b.y+(b.ty-b.y)*p); ctx.stroke();
      }
    }
    window.addEventListener("resize", build);
    build(); requestAnimationFrame(frame);
  })();

  /* ==========================================================
     CARD TILT
     ========================================================== */
  (function tilt(){
    if(reduced || !fine) return;
    document.querySelectorAll(".tilt").forEach(function(card){
      card.addEventListener("pointermove", function(e){
        var r = card.getBoundingClientRect();
        var rx = ((e.clientY-r.top)/r.height-.5)*-5, ry = ((e.clientX-r.left)/r.width-.5)*5;
        card.style.transform = "perspective(900px) rotateX("+rx.toFixed(2)+"deg) rotateY("+ry.toFixed(2)+"deg) translateY(-3px)";
      });
      card.addEventListener("pointerleave", function(){ card.style.transform=""; });
    });
  })();

  /* ==========================================================
     WEB-SHOOTER RIG
     ========================================================== */
  (function shooter(){
    var stage = document.getElementById("stage"), cv = document.getElementById("shooter");
    var ctx = cv.getContext("2d"), hint = document.getElementById("hint"), cartsEl = document.getElementById("carts");
    var W=0,H=0,dpr=1, MAX=6, ammo=MAX, shots=0, longest=0, anchors=0;
    var strands=[], splats=[], motes=[], running=false;

    for(var c=0;c<MAX;c++){ var d=document.createElement("div"); d.className="cart"; d.setAttribute("data-full","1"); cartsEl.appendChild(d); }
    var cartNodes = Array.prototype.slice.call(cartsEl.children);

    function resize(){
      var r = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio||1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      motes.length = 0;
      for(var i=0;i<40;i++) motes.push({ x:Math.random()*W, y:Math.random()*H, s:Math.random()*1.1+.3, v:Math.random()*.16+.04 });
    }
    function origin(){ return { x:34, y:H-34 }; }

    function fire(tx,ty){
      if(ammo<=0) return;
      ammo--; shots++;
      var o = origin(), dx=tx-o.x, dy=ty-o.y, dist=Math.sqrt(dx*dx+dy*dy), m=dist/6.4;
      if(m>longest) longest=m;
      anchors++;
      strands.push({ ox:o.x, oy:o.y, tx:tx, ty:ty, t:0, life:0, sag:Math.min(46,dist*.12), hot:Math.random()<.12 });
      if(strands.length>7) strands.shift();
      splats.push({ x:tx, y:ty, t:0, seed:Math.random()*6.28 });
      if(splats.length>7) splats.shift();
      if(hint) hint.style.opacity="0";
      sync();
    }
    function sync(){
      cartNodes.forEach(function(n,i){ n.setAttribute("data-full", i<ammo ? "1":"0"); });
      document.getElementById("r-shots").textContent = shots;
      document.getElementById("r-long").textContent = longest.toFixed(1)+" m";
      document.getElementById("r-fluid").textContent = Math.round(ammo/MAX*100)+"%";
      document.getElementById("r-anchor").textContent = anchors;
    }
    setInterval(function(){ if(ammo<MAX){ ammo++; sync(); } }, 1600);

    function path(s,p){
      var ex=s.ox+(s.tx-s.ox)*p, ey=s.oy+(s.ty-s.oy)*p;
      ctx.beginPath(); ctx.moveTo(s.ox,s.oy);
      ctx.quadraticCurveTo((s.ox+ex)/2, (s.oy+ey)/2+s.sag*p, ex, ey); ctx.stroke();
    }
    function splat(sp){
      var a = Math.max(0, 1-sp.t/9); if(a<=0) return;
      ctx.save(); ctx.translate(sp.x,sp.y);
      ctx.strokeStyle = rgb("--rgb-silk", (a*.85).toFixed(3)); ctx.lineWidth=1;
      var g = Math.min(1, sp.t*4), i, an;
      for(i=0;i<9;i++){
        an = sp.seed+i*(6.283/9);
        ctx.beginPath(); ctx.moveTo(0,0);
        ctx.lineTo(Math.cos(an)*(9+(i%3)*5)*g, Math.sin(an)*(9+(i%3)*5)*g); ctx.stroke();
      }
      ctx.beginPath();
      for(i=0;i<9;i++){
        an = sp.seed+i*(6.283/9);
        var px2=Math.cos(an)*7*g, py2=Math.sin(an)*7*g;
        if(i===0) ctx.moveTo(px2,py2); else ctx.lineTo(px2,py2);
      }
      ctx.closePath(); ctx.strokeStyle = rgb("--rgb-silk", (a*.5).toFixed(3)); ctx.stroke();
      ctx.restore();
    }

    var last=0;
    function frame(now){
      if(!running) return;
      requestAnimationFrame(frame);
      var dt = Math.min(.05,(now-last)/1000||.016); last=now;
      ctx.clearRect(0,0,W,H);

      ctx.fillStyle = rgb("--rgb-mesh", .5);
      motes.forEach(function(m){ m.y+=m.v; if(m.y>H){ m.y=-4; m.x=Math.random()*W; } ctx.fillRect(m.x,m.y,m.s,m.s); });

      var o = origin();
      ctx.strokeStyle = rgb("--rgb-mesh",.35); ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(o.x,o.y,13,0,6.283); ctx.stroke();
      ctx.fillStyle = rgb("--rgb-crimson",1);
      ctx.beginPath(); ctx.arc(o.x,o.y,4,0,6.283); ctx.fill();
      ctx.strokeStyle = rgb("--rgb-crimson",.35);
      ctx.beginPath(); ctx.arc(o.x,o.y,20+Math.sin(now/420)*3,0,6.283); ctx.stroke();

      splats.forEach(function(s){ s.t+=dt; splat(s); });

      strands.forEach(function(s){
        s.t = Math.min(1, s.t+dt*4.5); s.life += dt;
        var fade = Math.max(0, 1-s.life/9); if(fade<=0) return;
        ctx.strokeStyle = s.hot ? rgb("--rgb-crimson",fade) : rgb("--rgb-silk",fade);
        ctx.lineWidth = 1.6; path(s,s.t);
        ctx.strokeStyle = s.hot ? rgb("--rgb-crimson",fade*.28) : rgb("--rgb-silk",fade*.28);
        ctx.lineWidth = 4.5; path(s,s.t);
      });
      strands = strands.filter(function(s){ return s.life<9; });
      splats = splats.filter(function(s){ return s.t<9; });
    }

    stage.addEventListener("pointerdown", function(e){
      var r = stage.getBoundingClientRect(); fire(e.clientX-r.left, e.clientY-r.top);
    });
    stage.addEventListener("pointermove", function(e){
      if(e.buttons===1 && Math.random()<.06){ var r=stage.getBoundingClientRect(); fire(e.clientX-r.left, e.clientY-r.top); }
    });
    document.getElementById("fire-btn").addEventListener("click", function(){
      fire(W*(.35+Math.random()*.55), H*(.12+Math.random()*.5));
    });
    window.addEventListener("resize", resize);
    resize(); sync();
    whenVisible(stage, function(){ running=true; last=performance.now(); requestAnimationFrame(frame); }, function(){ running=false; });
  })();

  /* ==========================================================
     THE RUN — playable web-swing game
     ========================================================== */
  (function run(){
    var host = document.getElementById("game-stage");
    var cv = document.getElementById("game-cv"), ctx = cv.getContext("2d");
    var over = document.getElementById("g-over"), title = document.getElementById("g-title"), msg = document.getElementById("g-msg");
    var startBtn = document.getElementById("g-start"), resetBtn = document.getElementById("g-reset");
    var W=0,H=0,dpr=1, playing=false, holding=false, raf=0;
    var best = 0;
    try{ best = parseInt(localStorage.getItem("spider-best")||"0",10) || 0; }catch(e){}

    var P, camX, anchorPts, towers, lines, topSpeed, air, lastT;

    function resize(){
      var r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio||1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      if(!playing) draw();
    }

    function seedWorld(){
      anchorPts = []; towers = [];
      for(var i=0;i<400;i++){
        var x = 420 + i*230 + (Math.random()-.5)*70;
        anchorPts.push({ x:x, y:52 + Math.random()*70 });
        if(i>1 && Math.random()<.62){
          var tw = 46 + Math.random()*44, th = 70 + Math.random()*150;
          towers.push({ x:x - 115 + (Math.random()-.5)*60, w:tw, h:th });
        }
      }
    }

    function reset(){
      P = { x:160, y:110, vx:6.2, vy:0, rope:null, len:0 };
      camX = 0; lines = 0; topSpeed = 0; air = 0; lastT = 0;
      seedWorld();
      document.getElementById("g-dist").textContent = "0";
      document.getElementById("g-d2").textContent = "0 m";
      document.getElementById("g-lines").textContent = "0";
      document.getElementById("g-speed").textContent = "0 km/h";
      document.getElementById("g-air").textContent = "0.0 s";
      document.getElementById("g-best").textContent = best + " m";
    }

    function nearestAnchor(){
      var bestA = null, bestD = 1e9;
      for(var i=0;i<anchorPts.length;i++){
        var a = anchorPts[i];
        if(a.x < P.x - 40) continue;
        if(a.x > P.x + 400) break;
        var dx = a.x-P.x, dy = a.y-P.y, d = Math.sqrt(dx*dx+dy*dy);
        if(d < 400 && d < bestD){ bestD = d; bestA = a; }
      }
      return bestA;
    }

    function attach(){
      if(!playing || P.rope) return;
      var a = nearestAnchor();
      if(!a) return;
      P.rope = a;
      P.len = Math.sqrt((a.x-P.x)*(a.x-P.x) + (a.y-P.y)*(a.y-P.y));
      lines++;
      document.getElementById("g-lines").textContent = lines;
    }
    function release(){ P.rope = null; }

    function crash(reason){
      playing = false;
      var d = Math.round(P.x/10);
      if(d > best){ best = d; try{ localStorage.setItem("spider-best", String(best)); }catch(e){} }
      document.getElementById("g-best").textContent = best + " m";
      title.textContent = d >= best && d > 0 ? "New best · " + d + " m" : "Run ended · " + d + " m";
      msg.textContent = reason;
      startBtn.textContent = "Run again";
      over.style.display = "";
    }

    function step(dt){
      /* gravity + integrate */
      P.vy += 0.30 * dt;
      P.vx += 0.012 * dt;                       /* a little forward will */
      P.x += P.vx * dt; P.y += P.vy * dt;

      /* rope constraint: keep the swinger on the circle, keep tangential speed */
      if(P.rope){
        var dx = P.x - P.rope.x, dy = P.y - P.rope.y;
        var d = Math.sqrt(dx*dx+dy*dy) || 1;
        P.len = Math.max(70, P.len - 0.32*dt);   /* reel in for lift */
        if(d > P.len){
          var nx = dx/d, ny = dy/d;
          P.x = P.rope.x + nx*P.len; P.y = P.rope.y + ny*P.len;
          var radial = P.vx*nx + P.vy*ny;
          P.vx -= radial*nx; P.vy -= radial*ny;
          P.vx *= 0.999; P.vy *= 0.999;
        }
      } else {
        air += dt/60;
      }

      var spd = Math.sqrt(P.vx*P.vx + P.vy*P.vy);
      if(spd > topSpeed) topSpeed = spd;

      camX = P.x - W*0.34;

      /* collisions */
      if(P.y > H - 26){ crash("You hit the street. Fire the next line before the arc bottoms out."); return; }
      if(P.y < -400){ P.y = -400; P.vy = 0; }
      for(var i=0;i<towers.length;i++){
        var t = towers[i];
        if(t.x > P.x + 60) break;
        if(P.x > t.x && P.x < t.x + t.w && P.y > H - t.h - 26){
          crash("Clipped a tower. Swing wider, or release later to clear the roofline."); return;
        }
      }

      var m = Math.round(P.x/10);
      document.getElementById("g-dist").textContent = m;
      document.getElementById("g-d2").textContent = m + " m";
      document.getElementById("g-speed").textContent = Math.round(spd*11) + " km/h";
      document.getElementById("g-air").textContent = air.toFixed(1) + " s";
    }

    function draw(){
      ctx.clearRect(0,0,W,H);
      var sx = camX||0;

      /* skyline haze band */
      ctx.fillStyle = rgb("--rgb-mesh", .07);
      ctx.fillRect(0, H-150, W, 150);

      /* street */
      ctx.strokeStyle = rgb("--rgb-mesh", .5); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, H-26); ctx.lineTo(W, H-26); ctx.stroke();

      /* towers */
      var i, t, a;
      for(i=0;i<towers.length;i++){
        t = towers[i];
        var tx = t.x - sx;
        if(tx + t.w < -40) continue;
        if(tx > W + 40) break;
        ctx.fillStyle = rgb("--rgb-mesh", .20);
        ctx.fillRect(tx, H-26-t.h, t.w, t.h);
        ctx.strokeStyle = rgb("--rgb-mesh", .7);
        ctx.strokeRect(tx+.5, H-26-t.h+.5, t.w-1, t.h-1);
        for(var wy = H-26-t.h+12; wy < H-40; wy += 16){
          for(var wx = tx+8; wx < tx+t.w-6; wx += 13){
            ctx.fillStyle = rgb("--rgb-crimson", ((wx+wy)%7===0) ? .30 : .10);
            ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }

      /* anchors */
      for(i=0;i<anchorPts.length;i++){
        a = anchorPts[i];
        var ax = a.x - sx;
        if(ax < -20) continue;
        if(ax > W+20) break;
        var near = P && !P.rope && Math.abs(a.x-P.x) < 400 && a.x > P.x - 40;
        ctx.strokeStyle = rgb(near ? "--rgb-crimson" : "--rgb-mesh", near ? .8 : .35);
        ctx.beginPath(); ctx.arc(ax, a.y, near ? 6 : 3.2, 0, 6.283); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, a.y); ctx.stroke();
      }

      if(!P) return;

      /* the line */
      if(P.rope){
        ctx.strokeStyle = rgb("--rgb-silk", .9); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(P.rope.x - sx, P.rope.y); ctx.lineTo(P.x - sx, P.y); ctx.stroke();
        ctx.strokeStyle = rgb("--rgb-silk", .22); ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(P.rope.x - sx, P.rope.y); ctx.lineTo(P.x - sx, P.y); ctx.stroke();
        ctx.lineWidth = 1;
      }

      /* the swinger: a web knot, tilted into the arc */
      var px = P.x - sx, ang = Math.atan2(P.vy, P.vx);
      ctx.save(); ctx.translate(px, P.y); ctx.rotate(ang);
      ctx.strokeStyle = rgb("--rgb-crimson", 1); ctx.lineWidth = 1.4;
      for(i=0;i<8;i++){
        var an = i*Math.PI/4;
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(an)*9, Math.sin(an)*9); ctx.stroke();
      }
      ctx.beginPath();
      for(i=0;i<8;i++){
        var an2 = i*Math.PI/4;
        if(i===0) ctx.moveTo(Math.cos(an2)*5.5, Math.sin(an2)*5.5);
        else ctx.lineTo(Math.cos(an2)*5.5, Math.sin(an2)*5.5);
      }
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = rgb("--rgb-silk", 1);
      ctx.beginPath(); ctx.arc(0,0,2.6,0,6.283); ctx.fill();
      ctx.restore();
    }

    function loop(now){
      if(!playing) return;
      raf = requestAnimationFrame(loop);
      var dt = Math.min(2.4, (now - lastT)/16.67 || 1); lastT = now;
      if(holding) attach();
      step(dt);
      if(playing) draw();
    }

    function start(){
      reset(); over.style.display = "none"; playing = true;
      attach();                                   /* start already on a line */
      lastT = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }

    startBtn.addEventListener("click", start);
    resetBtn.addEventListener("click", function(){
      best = 0; try{ localStorage.removeItem("spider-best"); }catch(e){}
      document.getElementById("g-best").textContent = "0 m";
    });

    host.addEventListener("pointerdown", function(e){ if(playing){ e.preventDefault(); holding = true; attach(); } });
    window.addEventListener("pointerup", function(){ holding = false; if(playing) release(); });
    window.addEventListener("keydown", function(e){
      if(e.code === "Space"){
        if(!playing){ start(); e.preventDefault(); return; }
        if(!holding){ holding = true; attach(); }
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", function(e){ if(e.code === "Space"){ holding = false; if(playing) release(); } });

    window.addEventListener("resize", resize);
    reset(); resize(); draw();
    document.getElementById("g-best").textContent = best + " m";
    themeListeners.push(function(){ if(!playing) draw(); });
  })();

  /* ==========================================================
     BOOT SCREEN — counts up, then lifts once the page is ready
     ========================================================== */
  (function boot(){
    var el = document.getElementById("boot");
    if(!el) return;
    var fill = document.getElementById("boot-fill");
    var pct = document.getElementById("boot-pct");
    var done = false, shown = 0, target = 8, t0 = performance.now();

    /* real signals: fonts, the 3D library, the window load event */
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ target = Math.max(target, 55); });
    var libTimer = setInterval(function(){
      if(typeof THREE !== "undefined"){ target = Math.max(target, 80); clearInterval(libTimer); }
    }, 100);
    function ready(){ target = 100; }
    if(document.readyState === "complete") ready(); else window.addEventListener("load", ready);
    setTimeout(ready, 2600);              /* never hold the page hostage */
    setTimeout(function(){ clearInterval(libTimer); }, 4000);

    function finish(){
      if(done) return; done = true;
      el.classList.add("gone");
      setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 800);
    }

    (function tick(){
      /* creep forward so it always feels alive, but never overtake the truth */
      var creep = Math.min(target, shown + (target - shown) * 0.14 + 0.6);
      shown = Math.min(100, creep);
      fill.style.width = shown.toFixed(1) + "%";
      pct.textContent = String(Math.floor(shown)).padStart(2, "0");
      if(shown >= 99.4 && performance.now() - t0 > 700){ pct.textContent = "100"; fill.style.width = "100%"; finish(); return; }
      requestAnimationFrame(tick);
    })();

    setTimeout(finish, 5000);             /* hard backstop */
  })();

  /* set by the cable-rig scene once it is up */
  var rigApi = null;

  /* ==========================================================
     LOAD-YOUR-IMAGE CONTROL
     Reads the file in the browser with FileReader. Nothing is
     uploaded; the picture never leaves this machine.
     ========================================================== */
  (function imageLoader(){
    var status = document.getElementById("hero-status");
    var bgLayer = document.getElementById("hero-bg");
    var bgImg = bgLayer.querySelector("i");
    var K = { bg:"spider-img-bg", rig:"spider-img-rig", cards:"spider-img-cards" };
    var DEFAULT_NOTE = 'Load pictures from this device into the page. Case-file photos take up to six at once, filling the cards in order. Images are resized and kept in this browser only — <b>nothing is uploaded</b>, and they are remembered next time you open the page.';

    function say(html){ status.innerHTML = html; }
    function save(key, val){
      try{ localStorage.setItem(key, val); return true; }
      catch(e){ say('Loaded, but this browser had no room to remember it — it will be gone on refresh.'); return false; }
    }

    /* shrink before storing: a 4000px photo has no business in localStorage */
    function shrink(file, maxW, cb, fail){
      var fr = new FileReader();
      fr.onerror = fail;
      fr.onload = function(){
        var img = new Image();
        img.onerror = fail;
        img.onload = function(){
          var w = img.naturalWidth, h = img.naturalHeight;
          if(!w || !h){ fail(); return; }
          var scale = Math.min(1, maxW/w);
          var cw = Math.max(1, Math.round(w*scale)), ch = Math.max(1, Math.round(h*scale));
          var c = document.createElement("canvas");
          c.width = cw; c.height = ch;
          c.getContext("2d").drawImage(img, 0, 0, cw, ch);
          var out;
          try{ out = c.toDataURL("image/jpeg", 0.82); }
          catch(e){ out = String(fr.result); }
          cb(out);
        };
        img.src = String(fr.result);
      };
      fr.readAsDataURL(file);
    }

    /* ---- hero background ---- */
    function applyBg(src){
      if(src){ bgImg.style.backgroundImage = 'url("'+src+'")'; bgLayer.classList.add("on"); }
      else { bgImg.style.backgroundImage = ""; bgLayer.classList.remove("on"); }
    }
    document.getElementById("bg-file").addEventListener("change", function(e){
      var f = e.target.files && e.target.files[0]; if(!f) return;
      say("Resizing " + f.name + "…");
      shrink(f, 1800, function(url){
        applyBg(url);
        save(K.bg, url);
        say('Hero background set from <b>' + f.name + '</b>. Scroll to the top to see it behind the headline.');
      }, function(){ say('That file could not be read as an image. Try a JPG or PNG.'); });
    });

    /* ---- the 3D rig panel ---- */
    document.getElementById("hero-file").addEventListener("change", function(e){
      var f = e.target.files && e.target.files[0]; if(!f) return;
      if(!rigApi){
        say(typeof THREE === "undefined"
          ? 'The 3D engine did not load — check your internet connection and refresh.'
          : 'This browser could not start WebGL, so the 3D rig is unavailable.');
        return;
      }
      say("Resizing " + f.name + "…");
      shrink(f, 1400, function(url){
        rigApi.set(url, function(){
          save(K.rig, url);
          say('<b>' + f.name + '</b> is now turning inside the rig. Drag the right-hand panel to spin it.');
        }, function(){ say('That image could not be used as a texture. Try a JPG or PNG.'); });
      }, function(){ say('That file could not be read as an image. Try a JPG or PNG.'); });
    });

    /* ---- the six case-file cards ---- */
    document.getElementById("cards-file").addEventListener("change", function(e){
      var files = Array.prototype.slice.call(e.target.files || []).slice(0, FILES.length);
      if(!files.length) return;
      say("Resizing " + files.length + " image" + (files.length>1?"s":"") + "…");
      var out = [], done = 0;
      files.forEach(function(f, i){
        shrink(f, 900, function(url){
          out[i] = url; done++;
          if(done === files.length) finish();
        }, function(){ out[i] = null; done++; if(done === files.length) finish(); });
      });
      function finish(){
        var used = 0;
        out.forEach(function(url, i){
          if(!url) return;
          setCardImage(FILES[i].n, url); used++;
        });
        save(K.cards, JSON.stringify(out));
        say(used ? 'Filled <b>' + used + '</b> case-file card' + (used>1?"s":"") + ', in the order you picked them.'
                 : 'None of those files could be read as images.');
      }
    });

    /* ---- clear everything ---- */
    document.getElementById("img-clear").addEventListener("click", function(){
      applyBg("");
      if(rigApi) rigApi.clear();
      FILES.forEach(function(f){ setCardImage(f.n, null); });
      ["bg-file","hero-file","cards-file"].forEach(function(id){ document.getElementById(id).value = ""; });
      try{ localStorage.removeItem(K.bg); localStorage.removeItem(K.rig); localStorage.removeItem(K.cards); }catch(e){}
      say('All images cleared. ' + DEFAULT_NOTE);
    });

    /* ---- bring back what was loaded last time ---- */
    var savedBg = null, savedRig = null, savedCards = null;
    try{
      savedBg = localStorage.getItem(K.bg);
      savedRig = localStorage.getItem(K.rig);
      savedCards = JSON.parse(localStorage.getItem(K.cards) || "null");
    }catch(e){}

    if(HERO_BG){ applyBg(HERO_BG); }
    else if(savedBg) applyBg(savedBg);
    if(savedCards) savedCards.forEach(function(url,i){ if(url && FILES[i]) setCardImage(FILES[i].n, url); });
    if(savedRig) setTimeout(function(){ if(rigApi && !HERO_IMAGE) rigApi.set(savedRig); }, 700);
  })();

  /* ==========================================================
     WEBGL — shared helpers
     ========================================================== */
  function makeRenderer(canvas){
    try{
      var r = new THREE.WebGLRenderer({ canvas:canvas, antialias:true, alpha:true, powerPreference:"high-performance" });
      r.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.75));
      return r;
    }catch(e){ return null; }
  }

  /* ==========================================================
     WEBGL 1 — the night city behind everything
     ========================================================== */
  (function city(){
    if(typeof THREE === "undefined") return;
    var canvas = document.getElementById("scene");
    var renderer = makeRenderer(canvas); if(!renderer) return;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(pal().fog, .030);
    var camera = new THREE.PerspectiveCamera(52, 1, .1, 260);
    camera.position.set(0, 7.5, 26);

    /* the moon, sitting behind the skyline where a moon belongs */
    var moonMat = new THREE.MeshBasicMaterial({ color:pal().moon, transparent:true, opacity:.5, fog:false });
    var moon = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), moonMat);
    moon.position.set(-30, 40, -110); scene.add(moon);
    var haloMats = [];
    [11, 16, 23].forEach(function(r, i){
      var hm = new THREE.MeshBasicMaterial({ color:pal().moon, transparent:true, opacity:.055 - i*.014, fog:false });
      var h = new THREE.Mesh(new THREE.CircleGeometry(r, 40), hm);
      h.position.copy(moon.position); h.position.z -= .1 + i*.1;
      scene.add(h); haloMats.push(hm);
    });

    /* a stray drifting group, kept for the parallax the page expects */
    var group = new THREE.Group(); group.position.set(0, 8.5, 0); scene.add(group);

    var webMat = new THREE.LineBasicMaterial({ color:pal().mesh, transparent:true, opacity:pal().meshOp });
    var radial = (function(){
      var S=16, R=9, RAD=22, p=[], i, j, a, a2, mid, r1;
      for(i=0;i<S;i++){ a=i*(Math.PI*2/S); p.push(0,0,0, Math.cos(a)*RAD, Math.sin(a)*RAD, 0); }
      for(j=1;j<=R;j++){
        r1=(j/R)*RAD;
        for(i=0;i<S;i++){
          a=i*(Math.PI*2/S); a2=(i+1)*(Math.PI*2/S); mid=(a+a2)/2;
          p.push(Math.cos(a)*r1, Math.sin(a)*r1, 0, Math.cos(mid)*r1*.955, Math.sin(mid)*r1*.955, 0);
          p.push(Math.cos(mid)*r1*.955, Math.sin(mid)*r1*.955, 0, Math.cos(a2)*r1, Math.sin(a2)*r1, 0);
        }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p,3));
      var m = new THREE.LineSegments(g, webMat);
      m.position.set(14, 15, -34); m.rotation.z = .35; m.scale.set(1.5, 1.5, 1);
      scene.add(m); return m;
    })();

    var COUNT = 260, box = new THREE.BoxGeometry(1,1,1);
    var cityMat = new THREE.MeshBasicMaterial({ color:pal().city });
    var solid = new THREE.InstancedMesh(box, cityMat, COUNT);
    var edgePts = [], winPts = [], dummy = new THREE.Object3D();
    for(var b=0;b<COUNT;b++){
      var ring=6+Math.random()*74, ang=Math.random()*Math.PI*2;
      var bx=Math.cos(ang)*ring, bz=Math.sin(ang)*ring-10;
      var bw=2+Math.random()*3.4, bd=2+Math.random()*3.4, bh=3+Math.pow(Math.random(),2.1)*30;
      dummy.position.set(bx, bh/2-2, bz); dummy.scale.set(bw,bh,bd); dummy.updateMatrix();
      solid.setMatrixAt(b, dummy.matrix);
      var hx=bw/2, hz=bd/2, y0=-2, y1=bh-2;
      edgePts.push(bx-hx,y0,bz-hz, bx-hx,y1,bz-hz, bx+hx,y0,bz-hz, bx+hx,y1,bz-hz,
                   bx-hx,y0,bz+hz, bx-hx,y1,bz+hz, bx+hx,y0,bz+hz, bx+hx,y1,bz+hz,
                   bx-hx,y1,bz-hz, bx+hx,y1,bz-hz, bx+hx,y1,bz-hz, bx+hx,y1,bz+hz,
                   bx+hx,y1,bz+hz, bx-hx,y1,bz+hz, bx-hx,y1,bz+hz, bx-hx,y1,bz-hz);
      for(var w=0, lights=Math.floor(bh*1.4); w<lights; w++){
        var side = Math.random()<.5, wy = -1.6+Math.random()*(bh-2), off = (Math.random()-.5)*(side?bw*.82:bd*.82);
        if(side) winPts.push(bx+off, wy, bz+(Math.random()<.5?-hz-.02:hz+.02));
        else winPts.push(bx+(Math.random()<.5?-hx-.02:hx+.02), wy, bz+off);
      }
    }
    solid.instanceMatrix.needsUpdate = true; scene.add(solid);

    var eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.Float32BufferAttribute(edgePts,3));
    var edgeMat = new THREE.LineBasicMaterial({ color:pal().edge, transparent:true, opacity:.55 });
    scene.add(new THREE.LineSegments(eg, edgeMat));

    var wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(winPts,3));
    var winMat = new THREE.PointsMaterial({ color:pal().win, size:.115, transparent:true, opacity:pal().winOp });
    scene.add(new THREE.Points(wg, winMat));

    var rainCount=900, rainPos=new Float32Array(rainCount*6);
    for(var r2=0;r2<rainCount;r2++){
      var rx=(Math.random()-.5)*130, ry=Math.random()*70-4, rz=(Math.random()-.5)*130-10;
      rainPos[r2*6]=rx; rainPos[r2*6+1]=ry; rainPos[r2*6+2]=rz;
      rainPos[r2*6+3]=rx+.09; rainPos[r2*6+4]=ry-.85; rainPos[r2*6+5]=rz;
    }
    var rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rainPos,3));
    var rainMat = new THREE.LineBasicMaterial({ color:pal().rain, transparent:true, opacity:pal().rainOp });
    var rain = new THREE.LineSegments(rg, rainMat); scene.add(rain);

    themeListeners.push(function(){
      var p = pal();
      scene.fog.color.setHex(p.fog);
      moonMat.color.setHex(p.moon);
      moonMat.opacity = (currentTheme() === "light") ? .28 : .5;
      haloMats.forEach(function(hm){ hm.color.setHex(p.moon); });
      webMat.color.setHex(p.mesh); webMat.opacity = p.meshOp;
      cityMat.color.setHex(p.city); edgeMat.color.setHex(p.edge);
      winMat.color.setHex(p.win); rainMat.color.setHex(p.rain); rainMat.opacity = p.rainOp;
    });

    var mx=0,my=0,tmx=0,tmy=0;
    window.addEventListener("pointermove", function(e){
      tmx = e.clientX/window.innerWidth-.5; tmy = e.clientY/window.innerHeight-.5;
    }, { passive:true });

    function resize(){
      var w=window.innerWidth, h=window.innerHeight;
      renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize); resize();

    var scroll=0, frames=0, fpsT=performance.now(), fpsEl=document.getElementById("fps");
    function tick(now){
      requestAnimationFrame(tick);
      if(document.hidden) return;
      var maxS = Math.max(1, window.innerHeight*2.6);
      scroll += (Math.min(1,(window.scrollY||0)/maxS) - scroll)*.06;
      var op = Math.max(0, 1 - Math.max(0, scroll-.55)/.4);
      canvas.style.opacity = op.toFixed(3);
      if(op < .02) return;

      mx += (tmx-mx)*.045; my += (tmy-my)*.045;
      camera.position.x = mx*6;
      camera.position.y = 7.5 - scroll*5.4 + (-my*2.4);
      camera.position.z = 26 - scroll*13;
      camera.lookAt(0, 8.5-scroll*6.5, -8);

      if(!reduced){
        group.rotation.y = now*.00013;
        radial.rotation.z = .35 + Math.sin(now*.00006)*.02;   /* the web breathes in the wind */
        var pos = rain.geometry.attributes.position.array;
        for(var i=0;i<pos.length;i+=6){
          pos[i+1]-=.42; pos[i+4]-=.42;
          if(pos[i+4]<-6){ var top=62+Math.random()*8; pos[i+1]=top; pos[i+4]=top-.85; }
        }
        rain.geometry.attributes.position.needsUpdate = true;
      }
      renderer.render(scene,camera);
      frames++;
      if(now-fpsT>1000){ if(fpsEl) fpsEl.textContent = Math.round(frames*1000/(now-fpsT))+" fps"; frames=0; fpsT=now; }
    }
    requestAnimationFrame(tick);
  })();

  /* ==========================================================
     WEBGL 2 — first-person swing ride
     ========================================================== */
  (function ride(){
    if(typeof THREE === "undefined") return;
    var host = document.getElementById("ride"), canvas = document.getElementById("ride-cv");
    var note = document.getElementById("ride-note");
    var renderer = makeRenderer(canvas); if(!renderer) return;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(pal().fog, .017);
    var camera = new THREE.PerspectiveCamera(72, 1, .1, 400);

    /* the canyon: two walls of towers running away down -Z */
    var COUNT = 220, box = new THREE.BoxGeometry(1,1,1);
    var cityMat = new THREE.MeshBasicMaterial({ color:pal().city });
    var solid = new THREE.InstancedMesh(box, cityMat, COUNT);
    var edgePts = [], winPts = [], dummy = new THREE.Object3D(), spans = [];
    for(var i=0;i<COUNT;i++){
      var side = (i%2===0) ? -1 : 1;
      var z = -i*11 - 20 + (Math.random()-.5)*6;
      var x = side*(26 + Math.random()*16);
      var w = 12+Math.random()*9, d = 12+Math.random()*9, h = 40+Math.random()*90;
      dummy.position.set(x, h/2-30, z); dummy.scale.set(w,h,d); dummy.updateMatrix();
      solid.setMatrixAt(i, dummy.matrix);
      var hx=w/2, hz=d/2, y0=-30, y1=h-30;
      edgePts.push(x-hx,y0,z-hz, x-hx,y1,z-hz, x+hx,y0,z-hz, x+hx,y1,z-hz,
                   x-hx,y0,z+hz, x-hx,y1,z+hz, x+hx,y0,z+hz, x+hx,y1,z+hz,
                   x-hx,y1,z-hz, x+hx,y1,z-hz, x+hx,y1,z-hz, x+hx,y1,z+hz,
                   x+hx,y1,z+hz, x-hx,y1,z+hz, x-hx,y1,z+hz, x-hx,y1,z-hz);
      for(var k=0;k<26;k++){
        winPts.push(x + (side<0 ? hx+.05 : -hx-.05), -26+Math.random()*(h-6), z + (Math.random()-.5)*d*.85);
      }
      /* a usable anchor high on the inner corner of every tower, both sides */
      spans.push({ x:x - side*hx*0.7, y:h-32, z:z, side:side });
    }
    solid.instanceMatrix.needsUpdate = true; scene.add(solid);

    var eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.Float32BufferAttribute(edgePts,3));
    var edgeMat = new THREE.LineBasicMaterial({ color:pal().edge, transparent:true, opacity:.6 });
    scene.add(new THREE.LineSegments(eg, edgeMat));

    var wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(winPts,3));
    var winMat = new THREE.PointsMaterial({ color:pal().win, size:.5, transparent:true, opacity:pal().winOp });
    scene.add(new THREE.Points(wg, winMat));

    /* street below */
    var groundMat = new THREE.LineBasicMaterial({ color:pal().edge, transparent:true, opacity:.28 });
    var gp = [];
    for(var g2=0;g2<80;g2++){ var gz = -g2*30; gp.push(-60,-30,gz, 60,-30,gz); }
    gp.push(-6,-30,0, -6,-30,-2400, 6,-30,0, 6,-30,-2400);
    var gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(gp,3));
    scene.add(new THREE.LineSegments(gg, groundMat));

    /* the two cables — a sagging 14-segment line each */
    var SEG = 14;
    function makeCable(){
      var p = new Float32Array((SEG+1)*3);
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(p,3));
      var m = new THREE.LineBasicMaterial({ color:pal().node, transparent:true, opacity:.95 });
      var line = new THREE.Line(g, m);
      scene.add(line);
      return { line:line, mat:m, pos:p };
    }
    var cable = makeCable();
    var anchorDot = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8),
      new THREE.MeshBasicMaterial({ color:pal().web }));
    scene.add(anchorDot);

    themeListeners.push(function(){
      var p = pal();
      scene.fog.color.setHex(p.fog);
      cityMat.color.setHex(p.city); edgeMat.color.setHex(p.edge);
      winMat.color.setHex(p.win); winMat.opacity = p.winOp;
      groundMat.color.setHex(p.edge);
      cable.mat.color.setHex(p.node);
      anchorDot.material.color.setHex(p.web);
    });

    var running = false, z = 0, t = 0, anchor = spans[0], nextIdx = 1, raf = 0;

    function resize(){
      var r = host.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width/Math.max(1,r.height); camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);

    function frame(now){
      if(!running) return;
      raf = requestAnimationFrame(frame);
      t += reduced ? 0 : .016;

      /* the arc: forward always, sway side to side, rise and fall with the swing */
      z -= 0.62;
      var phase = t * 0.9;
      var sway = Math.sin(phase) * 15;
      var lift = Math.abs(Math.cos(phase)) * 9;

      camera.position.set(sway, -4 + lift, z);
      camera.rotation.set(0,0,0);
      camera.lookAt(sway * 0.35, -2 + lift * 0.5, z - 40);
      camera.rotation.z = -Math.cos(phase) * 0.22;   /* bank into the turn */

      /* pick the anchor on the side we are swinging toward */
      var want = Math.sin(phase + Math.PI/2) > 0 ? 1 : -1;
      if(!anchor || anchor.z > z + 6 || anchor.side !== -want){
        for(var i=nextIdx;i<spans.length;i++){
          if(spans[i].z < z - 34 && spans[i].side === -want){ anchor = spans[i]; nextIdx = i+1; break; }
        }
      }

      camera.updateMatrixWorld(true);

      if(anchor){
        anchorDot.position.set(anchor.x, anchor.y, anchor.z);
        /* the cable leaves from just below and ahead of the eye — the hand */
        var hand = new THREE.Vector3(0.9, -1.5, -1.6).applyMatrix4(camera.matrixWorld);
        for(var s=0;s<=SEG;s++){
          var u = s/SEG;
          var sagv = Math.sin(u*Math.PI) * 1.8;
          cable.pos[s*3]   = hand.x + (anchor.x-hand.x)*u;
          cable.pos[s*3+1] = hand.y + (anchor.y-hand.y)*u - sagv;
          cable.pos[s*3+2] = hand.z + (anchor.z-hand.z)*u;
        }
        cable.line.geometry.attributes.position.needsUpdate = true;
        cable.line.geometry.computeBoundingSphere();
      }

      if(z < -2100){ z = 0; t = 0; nextIdx = 1; anchor = spans[0]; }

      renderer.render(scene, camera);
    }

    resize();
    whenVisible(host, function(){
      running = true; resize(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
      if(note) note.style.opacity = ".7";
    }, function(){ running = false; cancelAnimationFrame(raf); });
  })();

  /* ==========================================================
     WEBGL 3 — the cable rig, slowed down and draggable
     ========================================================== */
  (function cablerig(){
    if(typeof THREE === "undefined") return;
    var host = document.getElementById("cablerig"), canvas = document.getElementById("rig-cv");
    var renderer = makeRenderer(canvas); if(!renderer) return;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, .1, 120);

    var grp = new THREE.Group(); scene.add(grp);

    /* the tower the cable is pinned to */
    var towerMat = new THREE.LineBasicMaterial({ color:pal().edge, transparent:true, opacity:.7 });
    var tg = new THREE.EdgesGeometry(new THREE.BoxGeometry(5,22,5));
    var tower = new THREE.LineSegments(tg, towerMat); tower.position.set(0,3,0); grp.add(tower);

    /* the anchor */
    var anchorMat = new THREE.MeshBasicMaterial({ color:pal().web });
    var anchor = new THREE.Mesh(new THREE.SphereGeometry(.55,12,10), anchorMat);
    anchor.position.set(0,14,0); grp.add(anchor);

    /* the cable + the weight on the end */
    var SEG = 20, cp = new Float32Array((SEG+1)*3);
    var cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cp,3));
    var cableMat = new THREE.LineBasicMaterial({ color:pal().node, transparent:true, opacity:.95 });
    grp.add(new THREE.Line(cg, cableMat));

    var weightMat = new THREE.LineBasicMaterial({ color:pal().web });
    var weight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.1,0)), weightMat);
    grp.add(weight);

    /* the arc the weight traces */
    var ARC = 60, ap = new Float32Array(ARC*3);
    var ag = new THREE.BufferGeometry(); ag.setAttribute("position", new THREE.BufferAttribute(ap,3));
    var arcMat = new THREE.LineDashedMaterial({ color:pal().mesh, dashSize:.6, gapSize:.5, transparent:true, opacity:.55 });
    var arc = new THREE.Line(ag, arcMat); grp.add(arc);

    var LEN = 11, SWING = 0.85;
    for(var i=0;i<ARC;i++){
      var th = -SWING + (i/(ARC-1))*SWING*2;
      ap[i*3] = Math.sin(th)*LEN; ap[i*3+1] = 14 - Math.cos(th)*LEN; ap[i*3+2] = 0;
    }
    ag.attributes.position.needsUpdate = true;
    arc.computeLineDistances();

    themeListeners.push(function(){
      var p = pal();
      towerMat.color.setHex(p.edge); anchorMat.color.setHex(p.web);
      cableMat.color.setHex(p.node); weightMat.color.setHex(p.web); arcMat.color.setHex(p.mesh);
    });

    /* ---- the picture panel: a framed plane turning inside the rig ---- */
    var poster = null, posterFrame = null;
    var loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    function clearPoster(){
      if(poster){ grp.remove(poster); poster.geometry.dispose(); if(poster.material.map) poster.material.map.dispose(); poster.material.dispose(); poster = null; }
      if(posterFrame){ grp.remove(posterFrame); posterFrame.geometry.dispose(); posterFrame.material.dispose(); posterFrame = null; }
    }

    function setPoster(src, onOk, onFail){
      loader.load(src, function(tex){
        clearPoster();
        var iw = (tex.image && tex.image.width) || 3, ih = (tex.image && tex.image.height) || 4;
        var ph = 16, pw = ph * (iw/ih);
        if(pw > 22){ pw = 22; ph = pw * (ih/iw); }
        poster = new THREE.Mesh(
          new THREE.PlaneGeometry(pw, ph),
          new THREE.MeshBasicMaterial({ map:tex, transparent:true, opacity:.95, side:THREE.DoubleSide })
        );
        poster.position.set(0, 10, -9);
        grp.add(poster);
        posterFrame = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.PlaneGeometry(pw+.5, ph+.5)),
          new THREE.LineBasicMaterial({ color:pal().web, transparent:true, opacity:.9 })
        );
        posterFrame.position.copy(poster.position);
        grp.add(posterFrame);
        if(onOk) onOk();
      }, undefined, function(){ if(onFail) onFail(); });
    }

    /* expose the control to the page */
    rigApi = {
      set:function(src, ok, fail){ setPoster(src, ok, fail); },
      clear:function(){ clearPoster(); },
      themeSync:function(){ if(posterFrame) posterFrame.material.color.setHex(pal().web); }
    };
    themeListeners.push(function(){ rigApi.themeSync(); });

    if(HERO_IMAGE) setPoster(HERO_IMAGE, null, function(){
      if(HERO_IMAGE_FALLBACK) setPoster(HERO_IMAGE_FALLBACK);
    });

    var yaw = 0.6, targetYaw = 0.6, dragging = false, lastX = 0, running = false, t = 0, raf = 0;

    host.addEventListener("pointerdown", function(e){ dragging = true; lastX = e.clientX; host.setPointerCapture(e.pointerId); });
    host.addEventListener("pointermove", function(e){
      if(!dragging) return;
      targetYaw += (e.clientX - lastX) * 0.008; lastX = e.clientX;
    });
    window.addEventListener("pointerup", function(){ dragging = false; });

    function resize(){
      var r = host.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width/Math.max(1,r.height); camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);

    function frame(){
      if(!running) return;
      raf = requestAnimationFrame(frame);
      if(!reduced) t += .014;
      if(!dragging) targetYaw += .0022;
      yaw += (targetYaw - yaw) * .09;
      grp.rotation.y = yaw;

      var th = Math.sin(t) * SWING;
      var wx = Math.sin(th)*LEN, wy = 14 - Math.cos(th)*LEN;
      weight.position.set(wx, wy, 0);
      weight.rotation.set(t*.7, t*.5, 0);

      for(var s=0;s<=SEG;s++){
        var u = s/SEG;
        cp[s*3]   = wx*u;
        cp[s*3+1] = 14 + (wy-14)*u - Math.sin(u*Math.PI)*0.35;
        cp[s*3+2] = 0;
      }
      cg.attributes.position.needsUpdate = true;
      cg.computeBoundingSphere();

      if(poster){
        var bob = 10 + Math.sin(t*.6)*.5;
        poster.position.y = bob;
        if(posterFrame) posterFrame.position.y = bob;
      }

      camera.position.set(0, 8, 34);
      camera.lookAt(0, 6, 0);
      renderer.render(scene, camera);
    }

    resize();
    whenVisible(host, function(){ running = true; resize(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
                      function(){ running = false; cancelAnimationFrame(raf); });
  })();

})();
