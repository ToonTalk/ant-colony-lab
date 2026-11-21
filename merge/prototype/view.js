/* 3D view of the ant model. Needs global THREE (r128) and AntModel. Units: mm. */
(function () {
  'use strict';
  var MODE = AntModel.MODE, GARDEN = AntModel.GARDEN;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('scene');

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  } catch (e) {
    $('nogl').style.display = 'flex';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  function C(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
  var SKY = 0xc9d6dc;
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(C(SKY), 600, 2200);
  var camera = new THREE.PerspectiveCamera(42, 1, 0.2, 4000);

  var hemi = new THREE.HemisphereLight(C(0xe6eef5), C(0x8a7458), 1.0);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(C(0xfff1dc), 1.25);
  var SUN_DIR = new THREE.Vector3(-0.45, 1, 0.35).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun); scene.add(sun.target);

  // ---------- small deterministic random for scenery ----------
  var sr = 12345;
  function rnd() { sr = (sr * 1664525 + 1013904223) >>> 0; return sr / 4294967296; }

  // ---------- ground ----------
  function soilTextures() {
    var S = 1024, c = document.createElement('canvas'), b = document.createElement('canvas');
    c.width = c.height = b.width = b.height = S;
    var g = c.getContext('2d'), h = b.getContext('2d'), i, x, y, r, l;
    g.fillStyle = '#58483a'; g.fillRect(0, 0, S, S);
    h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
    function dot(x, y, r, col, hgt) {
      for (var ox = -S; ox <= S; ox += S) for (var oy = -S; oy <= S; oy += S) {
        if (x + ox < -r || x + ox > S + r || y + oy < -r || y + oy > S + r) continue;
        g.fillStyle = col; g.beginPath(); g.arc(x + ox, y + oy, r, 0, 6.3); g.fill();
        h.fillStyle = hgt; h.beginPath(); h.arc(x + ox, y + oy, r, 0, 6.3); h.fill();
      }
    }
    for (i = 0; i < 26000; i++) {
      x = rnd() * S; y = rnd() * S; r = 0.8 + rnd() * rnd() * 7; l = rnd();
      var hue = 24 + rnd() * 14, sat = 14 + rnd() * 18, lig = 16 + l * 26;
      var v = Math.round(70 + l * 150);
      dot(x, y, r, 'hsla(' + hue + ',' + sat + '%,' + lig + '%,0.85)', 'rgba(' + v + ',' + v + ',' + v + ',0.8)');
    }
    for (i = 0; i < 900; i++) {                       // pale mineral grains
      x = rnd() * S; y = rnd() * S; r = 1 + rnd() * 3.5;
      dot(x, y, r, 'hsla(35,' + (10 + rnd() * 20) + '%,' + (48 + rnd() * 25) + '%,0.9)', 'rgba(235,235,235,0.9)');
    }
    var map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(b);
    [map, bump].forEach(function (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(50, 50); t.anisotropy = 8; });
    map.encoding = THREE.sRGBEncoding;
    return { map: map, bump: bump };
  }
  (function () {
    var tex = soilTextures();
    var geo = new THREE.PlaneGeometry(3000, 3000, 60, 60);
    geo.rotateX(-Math.PI / 2);
    var n = geo.attributes.position.count, col = new Float32Array(n * 3), i, v;
    for (i = 0; i < n; i++) { v = 0.82 + rnd() * 0.3; col[i * 3] = v; col[i * 3 + 1] = v * (0.96 + rnd() * 0.06); col[i * 3 + 2] = v * (0.92 + rnd() * 0.08); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: 0.55, roughness: 1, metalness: 0, vertexColors: true }));
    ground.receiveShadow = true;
    scene.add(ground);
  })();

  var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
  var Y_AXIS = new THREE.Vector3(0, 1, 0), tmpE = new THREE.Euler(), tmpC = new THREE.Color();

  // ---------- stones, gravel, grass ----------
  (function () {
    var geo = new THREE.IcosahedronGeometry(1, 2), pos = geo.attributes.position, i;
    for (i = 0; i < pos.count; i++) {
      var k = 1 + (Math.sin(pos.getX(i) * 5.1) * Math.cos(pos.getY(i) * 4.3) + Math.sin(pos.getZ(i) * 6.7)) * 0.06;
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k);
    }
    geo.computeVertexNormals();
    var stones = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), GARDEN.stones.length);
    GARDEN.stones.forEach(function (s, i) {
      tmpE.set(0, rnd() * 6.3, 0); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpP.set(s.x, s.r * 0.18, s.y), tmpQ, tmpS.set(s.r, s.r * (0.5 + rnd() * 0.2), s.r));
      stones.setMatrixAt(i, tmpM);
      var v = 0.42 + rnd() * 0.22; stones.setColorAt(i, tmpC.setRGB(v, v * 0.97, v * 0.92).convertSRGBToLinear());
    });
    stones.castShadow = stones.receiveShadow = true; stones.frustumCulled = false;
    scene.add(stones);

    var N = 1500, gravel = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), N);
    for (i = 0; i < N; i++) {
      var r = 0.35 + rnd() * rnd() * 1.6;
      tmpE.set(rnd() * 6, rnd() * 6, rnd() * 6); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpP.set((rnd() - 0.5) * 760, r * 0.25, (rnd() - 0.5) * 760), tmpQ, tmpS.set(r, r * 0.7, r * (0.7 + rnd() * 0.5)));
      gravel.setMatrixAt(i, tmpM);
      var g = 0.3 + rnd() * 0.4; gravel.setColorAt(i, tmpC.setRGB(g, g * 0.94, g * 0.86).convertSRGBToLinear());
    }
    gravel.receiveShadow = true; gravel.frustumCulled = false;
    scene.add(gravel);

    // A blade of grass: a tapering, bending strip one unit tall.
    var blade = new THREE.PlaneGeometry(1, 1, 1, 6);
    blade.translate(0, 0.5, 0);
    pos = blade.attributes.position;
    for (i = 0; i < pos.count; i++) {
      var y = pos.getY(i);
      pos.setX(i, pos.getX(i) * (1 - y * 0.92));
      pos.setZ(i, y * y * 0.28);
    }
    blade.computeVertexNormals();
    var spots = [];
    GARDEN.stems.forEach(function (s) { spots.push({ x: s.x, y: s.y, h: 70 + rnd() * 70, w: 2.6 }); });
    for (i = 0; i < 2600; i++) {                      // the lawn around the bare patch
      var x = (rnd() - 0.5) * 1500, z = (rnd() - 0.5) * 1500;
      if (Math.abs(x) < 312 && Math.abs(z) < 312) continue;
      spots.push({ x: x, y: z, h: 45 + rnd() * 110, w: 2 + rnd() * 2.5 });
    }
    var grass = new THREE.InstancedMesh(blade, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), spots.length);
    spots.forEach(function (s, i) {
      tmpE.set((rnd() - 0.5) * 0.25, rnd() * 6.3, (rnd() - 0.5) * 0.25); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpP.set(s.x, 0, s.y), tmpQ, tmpS.set(s.w, s.h, s.h));
      grass.setMatrixAt(i, tmpM);
      grass.setColorAt(i, tmpC.setHSL(0.24 + rnd() * 0.06, 0.45 + rnd() * 0.2, 0.3 + rnd() * 0.16).convertSRGBToLinear());
    });
    grass.castShadow = true; grass.frustumCulled = false;
    scene.add(grass);
  })();

  // ---------- nest: a crater of dug-out soil pellets around the entrance ----------
  (function () {
    var pts = [], i, r;
    var prof = [[5.2, 0.0], [5.5, 0.9], [6.4, 1.9], [8, 2.6], [10, 2.7], [13, 2.0], [17, 0.9], [21, 0.25], [24, 0.0]];
    for (i = 0; i < prof.length; i++) pts.push(new THREE.Vector2(prof[i][0], prof[i][1]));
    var mound = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshStandardMaterial({ color: C(0x6f5b46), roughness: 1 }));
    var pos = mound.geometry.attributes.position;
    for (i = 0; i < pos.count; i++) { r = 1 + (rnd() - 0.5) * 0.05; pos.setXYZ(i, pos.getX(i) * r, pos.getY(i), pos.getZ(i) * r); }
    mound.geometry.computeVertexNormals();
    mound.castShadow = mound.receiveShadow = true;
    scene.add(mound);
    var hole = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
    hole.rotation.x = -Math.PI / 2; hole.position.y = 0.1;
    scene.add(hole);
    var NP = 1400, pellets = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), NP);
    for (i = 0; i < NP; i++) {
      var a = rnd() * 6.3, d = 5.6 + rnd() * 17 * Math.sqrt(rnd()), s = 0.14 + rnd() * 0.3;
      var hgt = d < 10 ? 0.9 + (d - 5.5) * 0.4 : Math.max(0, 2.7 - (d - 10) * 0.21);
      tmpE.set(rnd() * 6, rnd() * 6, 0); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpP.set(Math.cos(a) * d, hgt + s * 0.4, Math.sin(a) * d), tmpQ, tmpS.set(s, s * 0.8, s));
      pellets.setMatrixAt(i, tmpM);
      var v = 0.34 + rnd() * 0.2; pellets.setColorAt(i, tmpC.setRGB(v * 1.08, v * 0.92, v * 0.72).convertSRGBToLinear());
    }
    pellets.castShadow = true; pellets.receiveShadow = true; pellets.frustumCulled = false;
    scene.add(pellets);
  })();

  // ---------- food: seeds lying on the ground, and (for another species later) drops of sugar water ----------
  var MAXSEED = 1200, SEED_L = 1.45, SEED_W = 0.55, ns = 0;
  var seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), MAXSEED);
  seeds.castShadow = true; seeds.receiveShadow = true; seeds.frustumCulled = false;
  scene.add(seeds);
  var SEED_SHADES = [C(0xe9d59a), C(0xdcc27e), C(0xf1e2b4), C(0xcfb26c)];
  function putSeed(x, y, z, yaw, roll, shade) {
    if (ns >= MAXSEED) return;
    tmpE.set(0, yaw, roll, 'YXZ'); tmpQ.setFromEuler(tmpE);
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(SEED_L, SEED_W, SEED_W * 1.15));
    seeds.setMatrixAt(ns, tmpM); seeds.setColorAt(ns, SEED_SHADES[shade]); ns++;
  }
  function drawGroundSeeds() {
    var i, k, f, it;
    for (i = 0; i < world.foods.length; i++) {
      f = world.foods[i]; if (f.kind !== 'seed') continue;
      for (k = 0; k < f.items.length; k++) { it = f.items[k]; if (!it.taken) putSeed(it.x, SEED_W * 0.85, it.y, it.rot, (it.tilt - 0.5) * 0.3, k & 3); }
    }
  }
  var dropGeo = new THREE.SphereGeometry(1, 28, 18);
  var dropMat = new THREE.MeshPhongMaterial({ color: C(0xffd98f), specular: C(0xffffff), shininess: 160, transparent: true, opacity: 0.78 });
  var wetGeo = new THREE.CircleGeometry(1, 28); wetGeo.rotateX(-Math.PI / 2);
  var wetMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false });
  var dropMeshes = [], wetMeshes = [];
  function syncDrops() {
    var i, f, m, w;
    for (i = 0; i < world.foods.length; i++) {
      f = world.foods[i]; if (f.kind === 'seed') continue;
      m = dropMeshes[i]; w = wetMeshes[i];
      if (!m) {
        m = new THREE.Mesh(dropGeo, dropMat); m.castShadow = true; scene.add(m); dropMeshes[i] = m;
        w = new THREE.Mesh(wetGeo, wetMat); w.position.set(f.x, 0.06, f.y); var wr = AntModel.foodRadius(f.start) * 1.35; w.scale.set(wr, 1, wr); scene.add(w); wetMeshes[i] = w;
      }
      m.visible = f.amount >= 1;
      if (m.visible) { m.position.set(f.x, f.r * 0.12, f.y); m.scale.set(f.r, f.r * 0.5, f.r); }
    }
  }

  // ---------- smell goggles: the world goes dim and the scent on the ground glows ----------
  var scentData, scentTex, scentMesh, scentSeen = -1;
  var DAY = new THREE.Color(SKY), DUSK = new THREE.Color(0x191428);
  function buildScent() {
    var n = world.n, h = world.half;
    scentData = new Uint8Array(n * n * 4);
    scentTex = new THREE.DataTexture(scentData, n, n, THREE.RGBAFormat);
    scentTex.magFilter = THREE.LinearFilter; scentTex.minFilter = THREE.LinearFilter;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-h, 0, -h, h, 0, -h, h, 0, h, -h, 0, h]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    geo.setIndex([0, 2, 1, 0, 3, 2]);
    if (scentMesh) scene.remove(scentMesh);
    scentMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: scentTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    scentMesh.position.y = 0.35; scentMesh.renderOrder = 2;
    scene.add(scentMesh);
    scentSeen = -1;
  }
  function applyGoggles() {
    var on = state.goggles;
    hemi.intensity = on ? 0.3 : 1.0; sun.intensity = on ? 0.32 : 1.25;
    scene.background.copy(on ? DUSK : DAY);
    scene.fog.color.copy(on ? DUSK : DAY).convertSRGBToLinear();
    if (scentMesh) scentMesh.visible = on;
    scentSeen = -1;
  }
  function updateScent() {
    if (!state.goggles || scentSeen === world.scentVersion) return;
    scentSeen = world.scentVersion;
    var s = world.scent, d = scentData, i, a;
    for (i = 0; i < s.length; i++) {
      if (s[i] <= 0) { d[i * 4 + 3] = 0; continue; }
      // One ant's trail already shows; many ants make it blaze.
      a = 1 - Math.exp(-s[i] * 0.25);
      d[i * 4] = 120 + 110 * a; d[i * 4 + 1] = 25 + 85 * a * a; d[i * 4 + 2] = 215 + 40 * a;
      d[i * 4 + 3] = 255 * Math.min(0.85, 0.34 + a * 0.5) * Math.min(1, s[i] * 30);
    }
    scentTex.needsUpdate = true;
  }

  // ---------- ants ----------
  var MAXA = 120;
  var bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 });
  var limbMat = new THREE.MeshStandardMaterial({ color: C(0x2e211b), roughness: 0.5 });
  var bodies = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), bodyMat, MAXA * 6);
  var limbs = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.7, 1, 6, 1), limbMat, MAXA * 16);
  bodies.castShadow = limbs.castShadow = true; bodies.frustumCulled = limbs.frustumCulled = false;
  scene.add(bodies); scene.add(limbs);
  var COL_BODY = C(0x231915), COL_GASTER = C(0x1a1310), COL_EYE = C(0x060505), COL_REDHEAD = C(0x6e2414), headC = new THREE.Color();

  var HIP = [[0.78, 0.2], [0.45, 0.24], [0.12, 0.2]];           // along the body, out to the side
  var FOOT = [[2.0, 1.45], [0.35, 2.15], [-1.75, 1.7]];
  var STRIDE = 2.6, STEP = 1.3;
  var vA = new THREE.Vector3(), vB = new THREE.Vector3(), vK = new THREE.Vector3(), vD = new THREE.Vector3();
  var nb = 0, nl = 0, renderH = new Float32Array(400), yawQ = new THREE.Quaternion();

  function putBody(x, y, z, sx, sy, sz, col) {
    tmpM.compose(tmpP.set(x, y, z), yawQ, tmpS.set(sx, sy, sz));
    bodies.setMatrixAt(nb, tmpM); bodies.setColorAt(nb, col); nb++;
  }
  function putLimb(a, b, radius) {
    vD.subVectors(b, a); var len = vD.length(); if (len < 1e-6) return;
    tmpQ.setFromUnitVectors(Y_AXIS, vD.multiplyScalar(1 / len));
    tmpM.compose(tmpP.addVectors(a, b).multiplyScalar(0.5), tmpQ, tmpS.set(radius, len, radius));
    limbs.setMatrixAt(nl++, tmpM);
  }
  function drawAnt(a, h, tNow) {
    var fx = Math.cos(h), fz = Math.sin(h), lx = -fz, lz = fx;      // forward and left on the ground
    var m = a.size, x = a.x, z = a.y, by = 0.95 * m, i, side;
    var crop = a.carry === 'seed' ? 0 : a.crop;
    yawQ.setFromAxisAngle(Y_AXIS, -h);
    var dip = (a.mode === MODE.DRINK || a.mode === MODE.PICK ? 0.22 : 0) * m;
    // Bigger workers have bigger, redder heads.
    var big = (m - 1) / 0.9, hs = 1 + 0.25 * big;
    headC.copy(COL_BODY).lerp(COL_REDHEAD, Math.max(0, big * 1.2 - 0.2));
    var own = state.eyes && state.view === 'ant' && a.id === state.follow;   // seen through its own eyes: no head in the way
    if (!own) putBody(x + fx * 1.47 * m, by - dip, z + fz * 1.47 * m, 0.5 * m * hs, 0.4 * m * hs, 0.45 * m * hs, headC);   // head
    putBody(x + fx * 0.45 * m, by, z + fz * 0.45 * m, 0.78 * m, 0.34 * m, 0.33 * m, COL_BODY);                    // middle (mesosoma)
    putBody(x - fx * 0.4 * m, by - 0.05 * m, z - fz * 0.4 * m, 0.15 * m, 0.24 * m, 0.15 * m, COL_BODY);           // waist (petiole)
    var gl = (0.82 + 0.16 * crop) * m, gw = (0.54 + 0.16 * crop) * m;
    putBody(x - fx * (0.5 * m + gl), by - 0.02 * m + 0.05 * crop * m, z - fz * (0.5 * m + gl), gl, gw * 0.95, gw, COL_GASTER);
    var ef = 1.62 * m, el = 0.36 * m * hs, es = 0.1 * m;
    if (!own) {
      putBody(x + fx * ef + lx * el, by + 0.12 * m - dip, z + fz * ef + lz * el, es, es, es * 0.8, COL_EYE);
      putBody(x + fx * ef - lx * el, by + 0.12 * m - dip, z + fz * ef - lz * el, es, es, es * 0.8, COL_EYE);
    }

    // The seed it carries, held crosswise in its jaws.
    // (Seen through its own eyes, the seed sits low so it does not block the view.)
    if (a.carry === 'seed' && a.fed) putSeed(x + fx * (own ? 2.75 : 2.6) * m, by - (own ? 0.72 : 0.15) * m, z + fz * (own ? 2.75 : 2.6) * m, -h + Math.PI / 2, 0.1, a.id & 3);
    else if (a.mode === MODE.PICK) putSeed(x + fx * 2.6 * m, SEED_W * 0.85 + (by - 0.15 * m - SEED_W * 0.85) * Math.max(0, 1 - a.t / world.p.pickTime), z + fz * 2.6 * m, -h + Math.PI / 2, 0.1, a.id & 3);

    var phase = a.walked / (STRIDE * m);
    for (i = 0; i < 3; i++) for (side = -1; side <= 1; side += 2) {
      // Legs move as two tripods: front-left, middle-right, back-left together, then the other three.
      var tripod = ((i + (side > 0 ? 0 : 1)) % 2) * 0.5;
      var c = phase + tripod; c -= Math.floor(c);
      var along, lift = 0;
      if (c < 0.5) along = STEP * (0.5 - c * 2);                     // foot planted, body moves over it
      else { var s = (c - 0.5) * 2; along = STEP * (s - 0.5); lift = Math.sin(s * Math.PI) * 0.55; }
      var hf = HIP[i][0] * m, hl = HIP[i][1] * side * m, ff = (FOOT[i][0] + along) * m, fl = FOOT[i][1] * side * m;
      vA.set(x + fx * hf + lx * hl, by - 0.15 * m, z + fz * hf + lz * hl);
      vB.set(x + fx * ff + lx * fl, (0.05 + lift) * m, z + fz * ff + lz * fl);
      vK.set(vA.x + (vB.x - vA.x) * 0.5, by + (0.32 + lift * 0.3) * m, vA.z + (vB.z - vA.z) * 0.5);
      putLimb(vA, vK, 0.075 * m); putLimb(vK, vB, 0.055 * m);
    }
    // Elbowed antennae. They tap the ground more when there is scent to follow.
    for (side = -1; side <= 1; side += 2) {
      var busy = a.onTrail || a.mode === MODE.DRINK || a.mode === MODE.PICK ? 1 : 0.35;
      var w = Math.sin(tNow * (busy > 0.5 ? 17 : 6) + a.id * 1.7 + side) * 0.5 + 0.5;
      vA.set(x + fx * 1.82 * m + lx * 0.2 * side * m, by + 0.1 * m - dip, z + fz * 1.82 * m + lz * 0.2 * side * m);
      vK.set(x + fx * 2.35 * m + lx * 0.95 * side * m, by + 0.5 * m - dip, z + fz * 2.35 * m + lz * 0.95 * side * m);
      var tipF = (3.5 + 0.15 * w) * m, tipL = (1.15 + 0.35 * (1 - w)) * side * m, tipY = (0.25 + (1 - busy) * 0.55 + w * 0.45 * (busy > 0.5 ? 1 : 0.6)) * m;
      vB.set(x + fx * tipF + lx * tipL, tipY, z + fz * tipF + lz * tipL);
      putLimb(vA, vK, 0.045 * m); putLimb(vK, vB, 0.035 * m);
    }
  }
  function drawAnts(tNow, simDt) {
    nb = 0; nl = 0;
    var k = simDt > 0 ? 1 - Math.exp(-simDt / 0.14) : 0, i, a, d;
    for (i = 0; i < world.ants.length; i++) {
      a = world.ants[i];
      if (a.mode === MODE.NEST || a.mode === MODE.UNLOAD) { renderH[i] = a.h; continue; }
      d = Math.atan2(Math.sin(a.h - renderH[i]), Math.cos(a.h - renderH[i]));
      renderH[i] += d * (a.manual || Math.abs(d) > 1.5 ? 1 : k);
      if (nb / 6 >= MAXA) break;
      drawAnt(a, renderH[i], tNow);
    }
    bodies.count = nb; limbs.count = nl;
    bodies.instanceMatrix.needsUpdate = true; limbs.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  }

  // ---------- state ----------
  var world, state = { speed: 4, paused: false, goggles: false, view: 'colony', follow: -1, steer: false, drop: false, choosing: false, eyes: false, gogglesBefore: false };
  var cam = { yaw: -0.9, pitch: 0.86, dist: 340, tx: -25, tz: -20, fYaw: 0, fPitch: 0.36, fDist: 12, smYaw: 0 };
  var acc = 0, DT = 0.05;

  function reset() {
    world = new AntModel.World(GARDEN.options());
    world.run(30, DT);                       // open with the first scouts already out
    world.ants.forEach(function (a, i) { renderH[i] = a.h; });
    dropMeshes.concat(wetMeshes).forEach(function (m) { if (m) scene.remove(m); });
    dropMeshes = []; wetMeshes = [];
    buildScent(); syncDrops();
    state.follow = -1; state.steer = false; state.choosing = false; state.eyes = false;
    state.view = 'colony';
    applyGoggles(); refreshHud();
  }

  function isOut(a) { return a.mode !== MODE.NEST && a.mode !== MODE.UNLOAD; }

  function releaseAnt() {
    var a = state.follow >= 0 ? world.ants[state.follow] : null;
    if (a && a.manual) {
      a.manual = false; a.inFwd = 0; a.inTurn = 0;
      // hand the ant back: a loaded ant goes home, a hungry one carries on searching
      if (isOut(a) && a.mode !== MODE.DRINK && a.mode !== MODE.PICK) { if (a.fed) a.mode = MODE.HOME; else { a.mode = MODE.SEARCH; a.t = 120; } }
    }
    if (state.steer) { state.steer = false; state.goggles = state.gogglesBefore; applyGoggles(); }
  }

  function followAnt(i) {
    releaseAnt();
    state.follow = i; state.choosing = false; state.view = 'ant'; state.eyes = false;
    cam.smYaw = world.ants[i].h; cam.fYaw = 0; cam.fPitch = 0.36; cam.fDist = 9 + 3 * world.ants[i].size;
    refreshHud();
  }

  function startChoosing() {
    releaseAnt();
    state.view = 'colony'; state.choosing = true; state.drop = false;
    refreshHud();
  }

  function showColony() {
    releaseAnt();
    state.view = 'colony'; state.choosing = false;
    refreshHud();
  }

  function newScout() {
    var idle = world.ants.filter(function (a) { return a.mode === MODE.NEST && !a.mem; });
    if (!idle.length) idle = world.ants.filter(function (a) { return a.mode === MODE.NEST; });
    if (!idle.length) return toast('Every ant is out already. Tap one of them.');
    var a = idle[0];
    a.t = 0; world._emerge(a);
    renderH[a.id] = a.h;
    followAnt(a.id);
    toast('A new scout leaves the nest.');
  }

  function setSteer(on) {
    var a = state.follow >= 0 ? world.ants[state.follow] : null;
    if (!a) return;
    if (on) {
      state.steer = true; state.gogglesBefore = state.goggles; state.goggles = true;   // an ant finds its way by smell
      a.manual = true; a.inFwd = 0; a.inTurn = 0;
      if (a.mode === MODE.TOFOOD || a.mode === MODE.HOME && !a.fed) { a.mode = MODE.SEARCH; a.t = 200; }
      cam.fYaw = 0; cam.fPitch = 0.34; cam.fDist = 5.5 + 3.2 * a.size;
      applyGoggles();
      try { canvas.focus({ preventScroll: true }); } catch (e) {}
    } else releaseAnt();
    refreshHud();
  }

  // ---------- markers for choosing an ant ----------
  var markGeo = new THREE.BufferGeometry();
  markGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXA * 3), 3));
  markGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAXA * 3), 3));
  var marks = new THREE.Points(markGeo, new THREE.PointsMaterial({ size: 30, sizeAttenuation: false, map: (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, 6.3); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    return new THREE.CanvasTexture(c);
  })(), transparent: true, depthTest: false, depthWrite: false, vertexColors: true, fog: false }));
  marks.frustumCulled = false; marks.renderOrder = 5; marks.visible = false;
  scene.add(marks);
  function updateMarks() {
    marks.visible = state.choosing;
    if (!state.choosing) return;
    var p = markGeo.attributes.position, c = markGeo.attributes.color, n = 0, i, a;
    for (i = 0; i < world.ants.length && n < MAXA; i++) {
      a = world.ants[i]; if (!isOut(a)) continue;
      p.setXYZ(n, a.x, 1.5 * a.size, a.y);
      if (a.fed) c.setXYZ(n, 1, 0.78, 0.25); else if (a.onTrail) c.setXYZ(n, 0.75, 0.45, 1); else c.setXYZ(n, 1, 1, 1);
      n++;
    }
    markGeo.setDrawRange(0, n); p.needsUpdate = true; c.needsUpdate = true;
  }

  // ---------- camera ----------
  var keys = {};
  function updateCamera(realDt) {
    var a = state.view === 'ant' && state.follow >= 0 ? world.ants[state.follow] : null, px, py, pz, tx, ty, tz;
    camera.fov = 42;
    if (a) {
      var out = isOut(a), m = a.size;
      var h = out ? renderH[state.follow] : cam.smYaw;
      var d = Math.atan2(Math.sin(h - cam.smYaw), Math.cos(h - cam.smYaw));
      cam.smYaw += d * (1 - Math.exp(-realDt / (state.eyes ? 0.07 : state.steer ? 0.16 : 0.45)));
      if (state.eyes) cam.fYaw = Math.max(-1.5, Math.min(1.5, cam.fYaw));          // an ant cannot look at its own face
      if (state.steer && (keys.w || keys.a || keys.d)) cam.fYaw *= Math.exp(-realDt / 0.2);   // walking brings the view back to straight ahead
      var ax = out ? a.x : 0, az = out ? a.y : 0, yaw = cam.smYaw + cam.fYaw;
      if (state.eyes) {
        // Just above the ant's own head, looking where it looks. Its antennae wave in front of you.
        var fx = Math.cos(cam.smYaw), fz = Math.sin(cam.smYaw);
        var front = (1.47 + 0.5 * (1 + 0.25 * (m - 1) / 0.9) + 0.1) * m;      // just in front of its face
        px = ax + fx * front; py = 1.25 * m; pz = az + fz * front;
        tx = px + Math.cos(yaw) * 10; ty = py - 2.4 - (cam.fPitch - 0.36) * 8; tz = pz + Math.sin(yaw) * 10;
        camera.fov = 78; camera.near = 0.05; camera.far = 2500;
      } else {
        var cp = Math.cos(cam.fPitch), sp = Math.sin(cam.fPitch);
        tx = ax + Math.cos(cam.smYaw) * 2 * m; ty = 1.2 * m; tz = az + Math.sin(cam.smYaw) * 2 * m;
        px = ax - Math.cos(yaw) * cam.fDist * cp; py = 1.2 * m + cam.fDist * sp; pz = az - Math.sin(yaw) * cam.fDist * cp;
        camera.near = 0.2; camera.far = 2500;
      }
      scene.fog.near = 260; scene.fog.far = 1500;
      shadowBox(ax, az, Math.max(16, cam.fDist * 2.4));
    } else {
      var c = Math.cos(cam.pitch), s = Math.sin(cam.pitch);
      tx = cam.tx; ty = 0; tz = cam.tz;
      px = tx - Math.cos(cam.yaw) * cam.dist * c; py = cam.dist * s; pz = tz - Math.sin(cam.yaw) * cam.dist * c;
      camera.near = Math.max(0.3, cam.dist * 0.02); camera.far = 4500;
      scene.fog.near = cam.dist * 1.6 + 300; scene.fog.far = cam.dist * 3 + 1900;
      shadowBox(tx, tz, Math.max(20, Math.min(360, cam.dist * 0.75)));
    }
    camera.position.set(px, Math.max(0.5, py), pz);
    camera.lookAt(tx, ty, tz);
    camera.updateProjectionMatrix();
  }
  function shadowBox(x, z, half) {
    sun.target.position.set(x, 0, z);
    sun.position.set(x + SUN_DIR.x * 900, SUN_DIR.y * 900, z + SUN_DIR.z * 900);
    var sc = sun.shadow.camera;
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 100; sc.far = 1800;
    sc.updateProjectionMatrix();
  }

  // ---------- pointer: drag to look around, wheel or pinch to zoom, tap to act ----------
  var ptrs = {}, dragMoved = 0, pinch0 = 0;
  var ray = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2(), proj = new THREE.Vector3();
  function groundAt(ev) {
    var r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(groundPlane, hit) ? hit : null;
  }
  // The ant nearest a point on the screen, within `reach` pixels.
  function antAt(ev, reach) {
    var r = canvas.getBoundingClientRect(), best = -1, bd = reach * reach, i, a, sx, sy, dd;
    for (i = 0; i < world.ants.length; i++) {
      a = world.ants[i]; if (!isOut(a) || (state.view === 'ant' && i === state.follow)) continue;
      proj.set(a.x, a.size, a.y).project(camera);
      if (proj.z > 1) continue;
      sx = (proj.x + 1) / 2 * r.width + r.left; sy = (1 - proj.y) / 2 * r.height + r.top;
      dd = (sx - ev.clientX) * (sx - ev.clientX) + (sy - ev.clientY) * (sy - ev.clientY);
      if (dd < bd) { bd = dd; best = i; }
    }
    return best;
  }
  canvas.addEventListener('pointerdown', function (ev) {
    canvas.setPointerCapture(ev.pointerId);
    ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY }; dragMoved = 0;
    var ids = Object.keys(ptrs);
    if (ids.length === 2) pinch0 = Math.hypot(ptrs[ids[0]].x - ptrs[ids[1]].x, ptrs[ids[0]].y - ptrs[ids[1]].y);
  });
  canvas.addEventListener('pointermove', function (ev) {
    var p = ptrs[ev.pointerId]; if (!p) return;
    var dx = ev.clientX - p.x, dy = ev.clientY - p.y; p.x = ev.clientX; p.y = ev.clientY;
    var ids = Object.keys(ptrs);
    if (ids.length === 2) {
      var dd = Math.hypot(ptrs[ids[0]].x - ptrs[ids[1]].x, ptrs[ids[0]].y - ptrs[ids[1]].y);
      if (pinch0 > 0) zoom(pinch0 / dd); pinch0 = dd; dragMoved += 10; return;
    }
    dragMoved += Math.abs(dx) + Math.abs(dy);
    if (state.view === 'ant') { cam.fYaw += dx * 0.006; cam.fPitch = Math.max(0.06, Math.min(1.45, cam.fPitch + dy * 0.005)); }
    else if (ev.shiftKey || ev.buttons === 2) {
      var k = cam.dist * 0.0016, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
      cam.tx += (sy * dx + cy * dy) * k; cam.tz += (-cy * dx + sy * dy) * k;
      cam.tx = Math.max(-320, Math.min(320, cam.tx)); cam.tz = Math.max(-320, Math.min(320, cam.tz));
    } else { cam.yaw += dx * 0.006; cam.pitch = Math.max(0.12, Math.min(1.5, cam.pitch + dy * 0.005)); }
  });
  function endPtr(ev) {
    var wasTap = ptrs[ev.pointerId] && dragMoved < 6 && Object.keys(ptrs).length === 1;
    delete ptrs[ev.pointerId];
    if (!wasTap) return;
    if (state.drop) { var g = groundAt(ev); if (g) scatterSeeds(g.x, g.z); return; }
    if (state.steer) return;
    var i = antAt(ev, state.choosing ? 46 : 28);
    if (i >= 0) followAnt(i);
    else if (state.choosing) toast('Tap one of the ringed ants.');
  }
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', function (ev) { delete ptrs[ev.pointerId]; });
  canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  canvas.addEventListener('wheel', function (ev) { ev.preventDefault(); zoom(Math.exp(ev.deltaY * 0.0012)); }, { passive: false });
  function zoom(f) {
    if (state.view === 'ant') cam.fDist = Math.max(4, Math.min(90, cam.fDist * f));
    else cam.dist = Math.max(30, Math.min(900, cam.dist * f));
  }

  function scatterSeeds(x, y) {
    var lim = world.half - 20, i, o;
    if (Math.abs(x) > lim || Math.abs(y) > lim) return toast('Scatter them on the bare soil, inside the grass.');
    if (Math.hypot(x, y) < 30) return toast('That is right on the nest. Try a little further away.');
    for (i = 0; i < world.obstacles.length; i++) { o = world.obstacles[i]; if (Math.hypot(x - o.x, y - o.y) < o.r + 8) return toast('There is a stone or a stem there.'); }
    world.addFood(x, y, 10, 'seed');
    toast('Ten seeds. Who will find them?');
  }

  var KEYMAP = { KeyW: 'w', ArrowUp: 'w', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', w: 'w', a: 'a', d: 'd', arrowup: 'w', arrowleft: 'a', arrowright: 'd' };
  function keyName(ev) { return KEYMAP[ev.code] || KEYMAP[(ev.key || '').toLowerCase()] || null; }
  canvas.tabIndex = 0; canvas.style.outline = 'none';
  window.addEventListener('keydown', function (ev) {
    if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    var k = keyName(ev); if (!k) return;
    keys[k] = true;
    if (state.steer) ev.preventDefault();
  });
  window.addEventListener('keyup', function (ev) { var k = keyName(ev); if (k) keys[k] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  function hold(id, key) {
    var el = $(id);
    el.addEventListener('pointerdown', function (ev) { ev.preventDefault(); keys[key] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { keys[key] = false; }); });
  }
  hold('padL', 'a'); hold('padF', 'w'); hold('padR', 'd');

  // ---------- HUD ----------
  var toastTimer = 0;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.add('show'); toastTimer = 3.2; }
  function fmtTime(s) { var m = Math.floor(s / 60), ss = Math.floor(s % 60); return m + ':' + (ss < 10 ? '0' : '') + ss; }

  function antStory(a) {
    if (a.manual) {
      if (a.mode === MODE.PICK) return 'You grip a seed in your jaws.';
      if (a.mode === MODE.DRINK) return 'Drinking. Your crop is ' + Math.round(a.crop * 100) + '% full.';
      if (!isOut(a)) return 'Inside the nest, storing your seed.';
      if (a.fed) return a.lays ? 'You have a seed, and there are more. Walk home: you lay scent as you go.' : 'You have a seed. It was the only one there, so no scent. Walk home.';
      return 'You are the scout. Find some seeds.';
    }
    switch (a.mode) {
      case MODE.NEST: return 'Inside the nest. It may stay in for a while.';
      case MODE.UNLOAD: return a.carry === 'seed' ? 'Inside the nest, putting its seed in the store.' : 'Inside the nest, sharing food with nestmates.';
      case MODE.PICK: return 'Gripping a seed in its jaws.';
      case MODE.DRINK: return 'Drinking sugar water. Crop ' + Math.round(a.crop * 100) + '% full.';
      case MODE.TOFOOD: return 'Going back to the seeds it remembers.';
      case MODE.SEARCH: return a.onTrail ? 'Following a scent trail with its antennae.' : 'Searching. Nobody told it where the food is.';
      case MODE.HOME:
        if (a.fed) return a.lays ? 'Carrying a seed home, dabbing scent on the ground.' : 'Carrying home the only seed it found. No scent for one seed.';
        return a.lost ? 'Looking for the nest entrance.' : 'Found nothing. Walking home.';
    }
    return '';
  }

  function refreshHud() {
    var ant = state.view === 'ant';
    $('vColony').setAttribute('aria-pressed', String(!ant && !state.choosing));
    $('vAnt').setAttribute('aria-pressed', String(ant || state.choosing));
    $('goggles').setAttribute('aria-pressed', String(state.goggles));
    $('drop').setAttribute('aria-pressed', String(state.drop));
    $('pause').textContent = state.paused ? 'Play' : 'Pause';
    $('steer').setAttribute('aria-pressed', String(state.steer));
    $('eyes').setAttribute('aria-pressed', String(state.eyes));
    $('antBar').style.display = ant ? 'flex' : 'none';
    $('chooseBar').style.display = state.choosing ? 'flex' : 'none';
    $('pad').style.display = ant && state.steer ? 'flex' : 'none';
    $('hint').textContent = state.drop ? 'Tap the soil to scatter some seeds.' :
      state.choosing ? 'Each ant outside has a ring. Yellow rings are carrying a seed.' :
      ant ? (state.steer ? 'W or the up arrow walks. A and D, or the side arrows, turn. Smell goggles are on, because an ant finds its way by smell. Time runs at 1×.' : 'Drag to look around. Scroll or pinch to zoom. Tap another ant to switch to it.') :
      'Drag to look around. Scroll or pinch to zoom. Tap an ant to follow it.';
    [1, 4, 16, 60].forEach(function (s) { $('sp' + s).setAttribute('aria-pressed', String(state.speed === s)); });
    canvas.style.cursor = state.drop ? 'crosshair' : state.choosing ? 'pointer' : 'grab';
  }

  $('vColony').onclick = showColony;
  $('vAnt').onclick = function () { if (state.view !== 'ant') startChoosing(); };
  $('goggles').onclick = function () { state.goggles = !state.goggles; if (state.steer) state.gogglesBefore = state.goggles; applyGoggles(); refreshHud(); };
  $('drop').onclick = function () { state.drop = !state.drop; if (state.drop) state.choosing = false; refreshHud(); };
  $('pause').onclick = function () { state.paused = !state.paused; refreshHud(); };
  $('again').onclick = function () { reset(); toast('A fresh patch of ground.'); };
  $('another').onclick = startChoosing;
  $('newScout').onclick = newScout;
  $('cancelChoose').onclick = showColony;
  $('steer').onclick = function () { setSteer(!state.steer); };
  $('eyes').onclick = function () { state.eyes = !state.eyes; cam.fYaw = 0; cam.fPitch = state.eyes ? 0.36 : 0.34; refreshHud(); };
  [1, 4, 16, 60].forEach(function (s) { $('sp' + s).onclick = function () { state.speed = s; state.paused = false; refreshHud(); }; });
  $('about').onclick = function () { $('panel').classList.toggle('open'); };
  $('closePanel').onclick = function () { $('panel').classList.remove('open'); };

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function smellBar(id, c) { $(id).style.width = Math.round(100 * (c > 0 ? Math.min(1, 0.12 + (1 - Math.exp(-c * 1.2)) * 0.88) : 0)) + '%'; }

  // ---------- main loop ----------
  var last = performance.now(), hudClock = 0, tNow = 0;
  function frame(now) {
    var realDt = Math.min(0.1, (now - last) / 1000); last = now;
    var simDt = 0;
    if (!state.paused) {
      if (state.follow >= 0 && state.steer) {
        var a = world.ants[state.follow];
        a.inFwd = keys.w ? 1 : 0;
        a.inTurn = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
        if (a.atEdge && a.inFwd && toastTimer <= 0) toast('The grass is too thick to walk through. Turn round.');
      }
      acc += realDt * (state.steer ? 1 : state.speed);          // real time while you steer
      var steps = Math.min(40, Math.floor(acc / DT));
      for (var i = 0; i < steps; i++) world.step(DT);
      acc -= steps * DT; if (acc > DT * 4) acc = 0;
      simDt = steps * DT;
    }
    tNow += realDt * (state.paused ? 0 : 1);

    ns = 0;
    drawGroundSeeds();
    drawAnts(tNow, simDt);
    seeds.count = ns; seeds.instanceMatrix.needsUpdate = true; if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    syncDrops();
    updateScent();
    updateMarks();
    updateCamera(realDt);
    renderer.render(scene, camera);

    hudClock += realDt;
    if (hudClock > 0.12) {
      hudClock = 0;
      var c = world.counts();
      $('sTime').textContent = fmtTime(world.time);
      $('sOut').textContent = c.out;
      $('sHome').textContent = world.delivered;
      $('sLeft').textContent = Math.round(world.foodLeft());
      if (state.view === 'ant' && state.follow >= 0) {
        var f = world.ants[state.follow];
        $('story').textContent = antStory(f);
        var sm = isOut(f) ? world.sense(f) : { L: 0, R: 0 };
        smellBar('smL', sm.L); smellBar('smR', sm.R);
      }
    }
    if (toastTimer > 0) { toastTimer -= realDt; if (toastTimer <= 0) $('toast').classList.remove('show'); }
    requestAnimationFrame(frame);
  }

  reset(); resize();
  window.__ants = { world: function () { return world; }, state: state, cam: cam, followAnt: followAnt, startChoosing: startChoosing, setSteer: setSteer, refreshHud: refreshHud,
    screenOf: function (i) { var a = world.ants[i], r = canvas.getBoundingClientRect(); proj.set(a.x, a.size, a.y).project(camera); return { x: (proj.x + 1) / 2 * r.width + r.left, y: (1 - proj.y) / 2 * r.height + r.top }; } };
  requestAnimationFrame(frame);
})();
