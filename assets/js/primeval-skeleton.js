/* ============================================================
   PRIMEVAL \u2014 scroll-driven skeletal assembly (three.js)
   Parts fly in from an exploded state and lock into an
   articulated theropod skeleton as the section scrolls.
   ============================================================ */
(function(){
  "use strict";
  var rig     = document.getElementById("rig");
  var canvas  = document.getElementById("gl");
  var copy    = document.getElementById("rigCopy");
  var panel   = document.getElementById("rigPanel");
  var barFill = document.getElementById("rigBar");
  var stepNm  = document.getElementById("rigStep");
  var stepNo  = document.getElementById("rigStepNo");
  if (!rig || !canvas) return;

  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var THREE = window.THREE;

  /* ---- graceful fallback if WebGL or the library is unavailable ---- */
  if (!THREE || !(function(){ try { return !!document.createElement("canvas").getContext("webgl"); } catch(e){ return false; } })()){
    rig.classList.add("no-gl");
    if (panel) panel.style.display = "none";
    return;
  }

  var STAGES = [
    { n:"Cranium",             s:"1 unit \u00b7 58 elements" },
    { n:"Cervical vertebrae",  s:"10 units \u00b7 flexion 42\u00b0" },
    { n:"Pectoral girdle",     s:"scapula + coracoid \u00d7 2" },
    { n:"Dorsal vertebrae",    s:"13 units \u00b7 load-bearing" },
    { n:"Rib cage",            s:"11 pairs \u00b7 gastralia set" },
    { n:"Pelvic girdle",       s:"ilium \u00b7 pubis \u00b7 ischium" },
    { n:"Hind limbs",          s:"femur \u2014 tibia \u2014 pes" },
    { n:"Caudal series",       s:"36 units \u00b7 counterbalance" }
  ];
  if (panel){
    panel.innerHTML = STAGES.map(function(s, i){
      return '<li data-i="' + i + '"><b>' + String(i + 1).padStart(2, "0") + '</b>' +
             '<span><em>' + s.n + '</em>' + s.s + '</span></li>';
    }).join("");
  }
  var panelItems = panel ? [].slice.call(panel.children) : [];

  /* ---------------- scene ---------------- */
  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x05080a, 16, 42);

  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(0, 1.1, 17);

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);

  scene.add(new THREE.HemisphereLight(0x93b9a8, 0x080d0e, 0.55));
  var key = new THREE.DirectionalLight(0xffdcaf, 1.55); key.position.set(7, 9, 7); scene.add(key);
  var rim = new THREE.DirectionalLight(0x8fdcc8, 0.8); rim.position.set(-8, 3.5, -6); scene.add(rim);
  var fil = new THREE.DirectionalLight(0xe67e22, 0.75); fil.position.set(-4, -3, 7); scene.add(fil);

  var bone  = new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.74, metalness: 0.05 });
  var bone2 = new THREE.MeshStandardMaterial({ color: 0xc0ae90, roughness: 0.8,  metalness: 0.04 });
  var tooth = new THREE.MeshStandardMaterial({ color: 0xefe6d3, roughness: 0.5,  metalness: 0.02 });

  var world = new THREE.Group(); scene.add(world);
  var body  = new THREE.Group(); world.add(body);
  body.position.x = -2.2;

  /* ---------------- part registry ---------------- */
  var parts = [];
  function part(mesh, order){
    body.add(mesh);
    var hp = mesh.position.clone();
    var dir = hp.clone(); dir.y -= 1.4;
    if (dir.lengthSq() < 0.02) dir.set(1, 0.4, 0.6);
    dir.normalize();
    var d = 5 + Math.random() * 6;
    parts.push({
      m: mesh,
      hp: hp,
      hr: mesh.rotation.clone(),
      ep: hp.clone().addScaledVector(dir, d).add(new THREE.Vector3(
            (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8)),
      er: new THREE.Euler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28),
      o: order
    });
    return mesh;
  }
  function mk(geo, mat, x, y, z, rx, ry, rz){
    var m = new THREE.Mesh(geo, mat || bone);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    return m;
  }

  /* ---------------- spine curve ---------------- */
  var V = THREE.Vector3;
  var spine = new THREE.CatmullRomCurve3([
    new V(-4.10, 3.05, 0), new V(-3.45, 2.78, 0), new V(-2.80, 2.42, 0),
    new V(-2.15, 2.05, 0), new V(-1.55, 1.80, 0), new V(-0.85, 1.72, 0),
    new V( 0.05, 1.70, 0), new V( 1.00, 1.70, 0), new V( 1.90, 1.68, 0),
    new V( 2.85, 1.74, 0), new V( 3.90, 1.88, 0), new V( 5.10, 2.06, 0),
    new V( 6.40, 2.28, 0), new V( 7.70, 2.52, 0), new V( 8.80, 2.74, 0)
  ]);

  var vertBody = new THREE.CylinderGeometry(1, 1, 1, 10);
  var procGeo  = new THREE.BoxGeometry(1, 1, 1);
  var ribGeo   = new THREE.TorusGeometry(1, 0.048, 6, 26, Math.PI * 0.92);

  var NECK_END = 0.255, DORS_END = 0.545;
  var NV = 44;
  var up = new V(0, 1, 0), tmp = new V();

  for (var i = 0; i < NV; i++){
    var u = i / (NV - 1);
    var p = spine.getPointAt(u);
    var tg = spine.getTangentAt(u);
    var ang = Math.atan2(tg.y, tg.x);

    var r, procH, order;
    if (u < NECK_END){          r = 0.20 - u * 0.12; procH = 0.30; order = 0.06 + u * 0.5; }
    else if (u < DORS_END){     r = 0.21;            procH = 0.60; order = 0.34 + (u - NECK_END) * 0.55; }
    else {                      r = 0.20 * (1 - (u - DORS_END) / (1 - DORS_END) * 0.86); procH = 0.34 * (1 - (u - DORS_END)); order = 0.72 + (u - DORS_END) * 0.62; }

    var vb = mk(vertBody, u < DORS_END ? bone : bone2, p.x, p.y, p.z, 0, 0, ang + Math.PI / 2);
    vb.scale.set(r, 0.30, r);
    part(vb, order);

    if (procH > 0.05){
      var pr = mk(procGeo, bone, p.x - Math.sin(ang) * 0.02, p.y + procH * 0.52 + 0.08, 0, 0, 0, ang * 0.5);
      pr.scale.set(0.075, procH, 0.16);
      part(pr, order + 0.01);
    }

    // ribs on the dorsal run
    if (u > NECK_END + 0.03 && u < DORS_END - 0.01 && i % 2 === 0){
      var rl = 0.62 + Math.sin((u - NECK_END) / (DORS_END - NECK_END) * Math.PI) * 0.5;
      for (var s = -1; s <= 1; s += 2){
        var rb = mk(ribGeo, bone2, p.x, p.y - 0.12, s * 0.18, 0, 0, 0);
        rb.scale.set(rl, rl, 1);
        rb.rotation.set(s > 0 ? -0.42 : 0.42, 0, Math.PI * 0.52);
        part(rb, 0.52 + (u - NECK_END) * 0.5);
      }
    }
  }

  /* ---------------- skull ---------------- */
  (function(){
    var head = new V(-4.45, 3.18, 0);
    var upper = mk(new THREE.BoxGeometry(2.05, 0.36, 0.5), bone, head.x - 0.75, head.y - 0.06, 0, 0, 0, -0.10);
    part(upper, 0.0);
    var brain = mk(new THREE.BoxGeometry(0.9, 0.72, 0.62), bone, head.x + 0.2, head.y + 0.06, 0, 0, 0, -0.06);
    part(brain, 0.005);
    var crest = mk(new THREE.BoxGeometry(0.5, 0.2, 0.14), bone2, head.x - 0.05, head.y + 0.44, 0, 0, 0, -0.1);
    part(crest, 0.01);
    var jaw = mk(new THREE.BoxGeometry(1.95, 0.2, 0.42), bone2, head.x - 0.78, head.y - 0.42, 0, 0, 0, -0.05);
    part(jaw, 0.02);
    var jawA = mk(new THREE.BoxGeometry(0.36, 0.34, 0.2), bone2, head.x + 0.16, head.y - 0.30, 0, 0, 0, 0.5);
    part(jawA, 0.022);

    var orbit = new THREE.TorusGeometry(0.19, 0.045, 6, 16);
    for (var s = -1; s <= 1; s += 2) part(mk(orbit, bone, head.x + 0.16, head.y + 0.12, s * 0.30), 0.015);

    var toothGeo = new THREE.ConeGeometry(0.045, 0.24, 6);
    for (var t = 0; t < 9; t++){
      var tx = head.x - 1.60 + t * 0.20;
      var ty = head.y - 0.06 - 0.18 - (t * 0.012);
      for (var s2 = -1; s2 <= 1; s2 += 2){
        part(mk(toothGeo, tooth, tx, ty - 0.06, s2 * 0.19, Math.PI, 0, 0.04), 0.03 + t * 0.004);
        part(mk(toothGeo, tooth, tx + 0.06, ty - 0.30, s2 * 0.16, 0, 0, -0.04), 0.035 + t * 0.004);
      }
    }
  })();

  /* ---------------- girdles + limbs ---------------- */
  (function(){
    var sh = spine.getPointAt(0.30), hip = spine.getPointAt(0.545);

    // scapula
    for (var s = -1; s <= 1; s += 2){
      var sc = mk(new THREE.BoxGeometry(0.24, 1.05, 0.11), bone, sh.x + 0.1, sh.y - 0.45, s * 0.42, 0, 0, s * 0.34);
      part(sc, 0.30);
      var arm = mk(new THREE.CylinderGeometry(0.07, 0.09, 0.78, 8), bone2, sh.x - 0.1, sh.y - 1.28, s * 0.5, 0, 0, s * 0.55);
      part(arm, 0.33);
      var fore = mk(new THREE.CylinderGeometry(0.05, 0.07, 0.6, 8), bone2, sh.x - 0.45, sh.y - 1.72, s * 0.62, 0, 0, s * 0.9);
      part(fore, 0.35);
    }

    // pelvis
    for (var s2 = -1; s2 <= 1; s2 += 2){
      part(mk(new THREE.BoxGeometry(1.25, 0.62, 0.12), bone, hip.x + 0.1, hip.y - 0.34, s2 * 0.34, 0, 0, 0.06), 0.62);
      part(mk(new THREE.BoxGeometry(0.16, 0.9, 0.1), bone2, hip.x + 0.55, hip.y - 1.05, s2 * 0.3, 0, 0, 0.34), 0.64);
      part(mk(new THREE.BoxGeometry(0.16, 0.75, 0.1), bone2, hip.x - 0.35, hip.y - 0.95, s2 * 0.3, 0, 0, -0.3), 0.645);
    }

    // hind limbs
    var femG = new THREE.CylinderGeometry(0.15, 0.19, 1.62, 10);
    var tibG = new THREE.CylinderGeometry(0.11, 0.15, 1.5, 10);
    var mtG  = new THREE.CylinderGeometry(0.085, 0.11, 0.95, 8);
    var toeG = new THREE.BoxGeometry(0.5, 0.11, 0.14);
    for (var s3 = -1; s3 <= 1; s3 += 2){
      var z = s3 * 0.46, off = s3 > 0 ? 0.16 : -0.16;
      part(mk(femG, bone, hip.x + 0.05 + off, hip.y - 1.10, z, 0, 0, 0.30), 0.70);
      part(mk(new THREE.SphereGeometry(0.2, 12, 10), bone, hip.x - 0.20 + off, hip.y - 1.86, z), 0.71);
      part(mk(tibG, bone, hip.x - 0.10 + off, hip.y - 2.62, z, 0, 0, -0.13), 0.735);
      part(mk(mtG, bone2, hip.x + 0.12 + off, hip.y - 3.62, z, 0, 0, -0.16), 0.755);
      for (var t2 = -1; t2 <= 1; t2++){
        part(mk(toeG, bone2, hip.x + 0.42 + off, hip.y - 4.08, z + t2 * 0.16, 0, t2 * 0.32, 0.06), 0.77);
      }
    }
  })();

  /* ---------------- ambient dust ---------------- */
  var dust;
  (function(){
    var n = 340, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    var c1 = new THREE.Color(0xe67e22), c2 = new THREE.Color(0x2ee0bd);
    for (var i = 0; i < n; i++){
      pos[i*3]   = (Math.random() - 0.5) * 34;
      pos[i*3+1] = (Math.random() - 0.5) * 18;
      pos[i*3+2] = (Math.random() - 0.5) * 20 - 2;
      var c = Math.random() < 0.4 ? c1 : c2;
      col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    dust = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.07, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false
    }));
    scene.add(dust);
  })();

  /* ---------------- animation ---------------- */
  var prog = 0, shown = 0, mx = 0, my = 0, tmx = 0, tmy = 0, W = 0, H = 0;

  function resize(){
    var r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    var fit = Math.max(1, 1.72 / camera.aspect);
    camera.position.z = 17.6 * fit;
    world.position.x = camera.aspect > 1.25 ? -1.15 : 0;
    camera.position.y = 0.9 * fit;
    var sc = Math.min(1, camera.aspect / 1.15);
    world.scale.setScalar(0.7 + sc * 0.2);
    camera.updateProjectionMatrix();
  }

  function ease(x){ return 1 - Math.pow(1 - x, 3); }
  function clamp(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }

  function setProgress(p){
    prog = p;
    var t = clamp(p / 0.80);
    for (var i = 0; i < parts.length; i++){
      var q = parts[i];
      var lt = ease(clamp((t - q.o * 0.46) / 0.5));
      q.m.position.lerpVectors(q.ep, q.hp, lt);
      q.m.rotation.set(
        q.er.x + (q.hr.x - q.er.x) * lt,
        q.er.y + (q.hr.y - q.er.y) * lt,
        q.er.z + (q.hr.z - q.er.z) * lt
      );
    }
    if (copy){
      var f = clamp((p - 0.10) / 0.16);
      copy.style.opacity = (1 - f).toFixed(3);
      copy.style.transform = "translateY(" + (-f * 40).toFixed(1) + "px)";
      copy.style.pointerEvents = f > 0.6 ? "none" : "";
    }
    if (panel){
      var pf = clamp((p - 0.14) / 0.14);
      panel.style.opacity = pf.toFixed(3);
      panel.style.transform = "translateY(calc(-50% + " + ((1 - pf) * 24).toFixed(1) + "px))";
      var idx = Math.min(STAGES.length - 1, Math.floor(t * STAGES.length * 0.999));
      if (idx !== shown){
        shown = idx;
        panelItems.forEach(function(li, j){ li.classList.toggle("on", j === idx); li.classList.toggle("done", j < idx); });
        if (stepNm) stepNm.textContent = STAGES[idx].n;
        if (stepNo) stepNo.textContent = "Step " + String(idx + 1).padStart(2, "0") + " / " + String(STAGES.length).padStart(2, "0");
      }
    }
    if (barFill) barFill.style.width = (t * 100).toFixed(1) + "%";
  }

  function onScroll(){
    var r = rig.getBoundingClientRect();
    var total = rig.offsetHeight - window.innerHeight;
    setProgress(total > 0 ? clamp(-r.top / total) : 0);
  }

  if (window.matchMedia("(pointer:fine)").matches && !RM){
    window.addEventListener("mousemove", function(e){
      tmx = (e.clientX / window.innerWidth) * 2 - 1;
      tmy = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  var t0 = performance.now();
  function frame(now){
    var el = (now - t0) / 1000;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    var spin = -0.42 + prog * 1.18 + (RM ? 0 : el * 0.035);
    world.rotation.y = spin + mx * 0.22;
    world.rotation.x = -0.06 + my * 0.10;
    world.position.y = RM ? 0 : Math.sin(el * 0.5) * 0.10;
    if (dust){ dust.rotation.y = el * 0.012; dust.position.y = Math.sin(el * 0.3) * 0.4; }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  var rt;
  window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(function(){ resize(); onScroll(); }, 140); });
  window.addEventListener("scroll", onScroll, { passive: true });

  resize();
  onScroll();
  if (RM){ setProgress(1); renderer.render(scene, camera); }
  else requestAnimationFrame(frame);
})();

