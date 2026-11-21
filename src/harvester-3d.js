// ---------- BE AN ANT: the harvester colony seen from the ground, in 3D ----------
// The same colony as on the map, at true size: an ant is about a centimeter long and the ground about twelve
// meters across. You choose an ant on the map, follow it, look through its eyes, or steer it yourself.
// three.js is fetched only when this view is first opened. Grown from merge/prototype/view.js.
// Scene units are centimeters. The engine's x (east) is the scene's X, and its y (north) is the scene's -Z.
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const ant3d = {
  on: false, choosing: false, ready: false, failed: false, id: -1, steer: false, eyes: false, keys: {},
  cam: { smYaw: 0, fYaw: 0, fPitch: 0.36, fDist: 7 }, toastT: 0, deepT: 0, hotT: 0, loading: null, gl: null, mapSpeed: null,
};
const A3 = { M: 0.23, MAXA: 170, MAXSEED: 3000, STEER_SPEED: 4, START_SPEED: 2 };       // M: centimeters for one unit of the ant drawing
const a3Ant = () => colony.kind === "harvester" ? colony.world.ants.find(a => a.id === ant3d.id) : null;
// how fast the clock may run: every ant must walk while this view is open, and a steered ant needs time to steer
const hClockSpeed = () => !ant3d.on ? hSpeed : Math.min(hSpeed, ant3d.steer && a3Ant() && colony.world.isOut(a3Ant()) ? A3.STEER_SPEED : H_ANT_TIME);

// the mound: a low ring of dug-out soil and gravel round the entrance (cm out from the middle, cm high)
const A3_MOUND = [[0, 0], [2.2, 0], [2.7, 0.5], [4, 1.3], [7, 2], [12, 2.3], [20, 1.8], [32, 1], [45, 0.3], [56, 0]];
function a3Ground(x, z) {
  const r = Math.hypot(x, z), P = A3_MOUND;
  if (r >= P[P.length - 1][0]) return 0;
  for (let i = 1; i < P.length; i++) if (r <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (r - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
  return 0;
}

function a3Load() {
  if (ant3d.loading) return ant3d.loading;
  ant3d.loading = new Promise((res, rej) => {
    if (window.THREE) return res();
    const s = document.createElement("script");
    s.src = THREE_URL; s.onload = res; s.onerror = () => rej(new Error("three.js did not load"));
    document.head.appendChild(s);
  }).then(() => { a3Build(); ant3d.ready = true; }).catch(e => { ant3d.failed = true; ant3d.loading = null; throw e; });
  return ant3d.loading;
}

// ---- the scene, built once ----
function a3Build() {
  const T = THREE, canvas = $("scene3d"), G = ant3d.gl = {};
  const renderer = G.renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const C = hex => new T.Color(hex).convertSRGBToLinear();
  const scene = G.scene = new T.Scene();
  scene.background = new T.Color(0xcfe0ea);
  scene.fog = new T.Fog(C(0xcfe0ea), 150, 2600);
  G.camera = new T.PerspectiveCamera(42, 1, 0.05, 6000);
  G.hemi = new T.HemisphereLight(C(0xe6eef5), C(0x9a7c58), 1); scene.add(G.hemi);
  const sun = G.sun = new T.DirectionalLight(C(0xfff1dc), 1.25);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  G.DAY = new T.Color(0xcfe0ea); G.NIGHT = new T.Color(0x10152c); G.sunDir = new T.Vector3(0.5, 1, 0.3).normalize();

  let sr = 12345;                             // scenery has its own random numbers, so it never touches the colony's
  const rnd = () => { sr = (sr * 1664525 + 1013904223) >>> 0; return sr / 4294967296; };
  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3(), tmpP = new T.Vector3(), tmpE = new T.Euler(), tmpC = new T.Color();
  const Y_AXIS = new T.Vector3(0, 1, 0);

  // desert soil: a picture of grains that repeats every six centimeters
  (() => {
    const S = 1024, c = document.createElement("canvas"), b = document.createElement("canvas");
    c.width = c.height = b.width = b.height = S;
    const g = c.getContext("2d"), h = b.getContext("2d");
    g.fillStyle = "#9a7b55"; g.fillRect(0, 0, S, S); h.fillStyle = "#808080"; h.fillRect(0, 0, S, S);
    const dot = (x, y, r, col, hgt) => {
      for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) {
        if (x + ox < -r || x + ox > S + r || y + oy < -r || y + oy > S + r) continue;
        g.fillStyle = col; g.beginPath(); g.arc(x + ox, y + oy, r, 0, 6.3); g.fill();
        h.fillStyle = hgt; h.beginPath(); h.arc(x + ox, y + oy, r, 0, 6.3); h.fill();
      }
    };
    for (let i = 0; i < 26000; i++) {
      const x = rnd() * S, y = rnd() * S, r = 0.8 + rnd() * rnd() * 7, l = rnd(), v = Math.round(70 + l * 150);
      dot(x, y, r, `hsla(${28 + rnd() * 12},${24 + rnd() * 20}%,${34 + l * 26}%,0.85)`, `rgba(${v},${v},${v},0.8)`);
    }
    for (let i = 0; i < 900; i++) dot(rnd() * S, rnd() * S, 1 + rnd() * 3.5, `hsla(38,${14 + rnd() * 20}%,${62 + rnd() * 22}%,0.9)`, "rgba(235,235,235,0.9)");
    const map = new T.CanvasTexture(c), bump = new T.CanvasTexture(b);
    for (const t of [map, bump]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(600, 600); t.anisotropy = 8; }
    map.encoding = T.sRGBEncoding;
    const geo = new T.PlaneGeometry(3600, 3600, 60, 60); geo.rotateX(-Math.PI / 2);
    const n = geo.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = 0.82 + rnd() * 0.3; col[i * 3] = v; col[i * 3 + 1] = v * (0.96 + rnd() * 0.06); col[i * 3 + 2] = v * (0.92 + rnd() * 0.08); }
    geo.setAttribute("color", new T.BufferAttribute(col, 3));
    const ground = new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.05, roughness: 1, metalness: 0, vertexColors: true }));
    ground.receiveShadow = true; scene.add(ground);
  })();

  // pebbles all over, thicker on the mound; grass in tufts, and thick beyond the edge of the ground
  (() => {
    const N = 9000, pebbles = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), N);
    for (let i = 0; i < N; i++) {
      let x, z, r;
      if (i < 2600) { const a = rnd() * 6.3, d = 2.6 + 52 * Math.sqrt(rnd()); x = Math.cos(a) * d; z = Math.sin(a) * d; r = 0.08 + rnd() * rnd() * 0.5; }
      else { x = (rnd() - 0.5) * 1500; z = (rnd() - 0.5) * 1500; r = 0.1 + rnd() * rnd() * rnd() * 2.2; }
      tmpE.set(rnd() * 6, rnd() * 6, rnd() * 6); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpP.set(x, a3Ground(x, z) + r * 0.25, z), tmpQ, tmpS.set(r, r * 0.7, r * (0.7 + rnd() * 0.5)));
      pebbles.setMatrixAt(i, tmpM);
      const v = 0.42 + rnd() * 0.4; pebbles.setColorAt(i, tmpC.setRGB(v, v * 0.93, v * 0.82).convertSRGBToLinear());
    }
    pebbles.castShadow = pebbles.receiveShadow = true; pebbles.frustumCulled = false; scene.add(pebbles);

    const blade = new T.PlaneGeometry(1, 1, 1, 6); blade.translate(0, 0.5, 0);
    const pos = blade.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setX(i, pos.getX(i) * (1 - y * 0.92)); pos.setZ(i, y * y * 0.28); }
    blade.computeVertexNormals();
    const spots = [];
    for (let t = 0; t < 70; t++) {             // tufts on the open ground, none on the mound
      const x = (rnd() - 0.5) * 1150, z = (rnd() - 0.5) * 1150; if (Math.hypot(x, z) < 90) continue;
      for (let k = 0; k < 9; k++) spots.push({ x: x + (rnd() - 0.5) * 5, z: z + (rnd() - 0.5) * 5, h: 9 + rnd() * 22, w: 0.5 + rnd() * 0.5, dry: true });
    }
    for (let i = 0; i < 5200; i++) {
      const x = (rnd() - 0.5) * 2600, z = (rnd() - 0.5) * 2600; if (Math.abs(x) < 640 && Math.abs(z) < 640) continue;
      spots.push({ x, z, h: 14 + rnd() * 40, w: 0.7 + rnd() * 0.9, dry: rnd() < 0.6 });
    }
    const grass = new T.InstancedMesh(blade, new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), spots.length);
    spots.forEach((s, i) => {
      tmpE.set((rnd() - 0.5) * 0.4, rnd() * 6.3, (rnd() - 0.5) * 0.4); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpP.set(s.x, 0, s.z), tmpQ, tmpS.set(s.w, s.h, s.h)); grass.setMatrixAt(i, tmpM);
      grass.setColorAt(i, (s.dry ? tmpC.setHSL(0.115 + rnd() * 0.03, 0.3 + rnd() * 0.15, 0.42 + rnd() * 0.14) : tmpC.setHSL(0.19 + rnd() * 0.06, 0.32 + rnd() * 0.18, 0.3 + rnd() * 0.12)).convertSRGBToLinear());
    });
    grass.castShadow = true; grass.frustumCulled = false; scene.add(grass);

    const pts = A3_MOUND.slice(1).map(p => new T.Vector2(p[0], p[1]));
    const mound = new T.Mesh(new T.LatheGeometry(pts, 64), new T.MeshStandardMaterial({ color: C(0xa98a62), roughness: 1 }));
    mound.castShadow = mound.receiveShadow = true; mound.position.y = 0.02; scene.add(mound);
    const hole = new T.Mesh(new T.CircleGeometry(2.55, 40), new T.MeshBasicMaterial({ color: 0x000000, fog: false }));
    hole.rotation.x = -Math.PI / 2; hole.position.y = 0.36; scene.add(hole);
  })();

  // seeds
  const SEED_L = 0.14, SEED_W = 0.06;
  const seeds = G.seeds = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), A3.MAXSEED);
  seeds.castShadow = seeds.receiveShadow = true; seeds.frustumCulled = false; scene.add(seeds);
  const SHADES = [C(0xf0dea6), C(0xe2c988), C(0xf6e9c0), C(0xd6ba74)];
  let ns = 0;
  const putSeed = (x, y, z, yaw, roll, shade) => {
    if (ns >= A3.MAXSEED) return;
    tmpE.set(0, yaw, roll, "YXZ"); tmpQ.setFromEuler(tmpE);
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(SEED_L, SEED_W, SEED_W * 1.15));
    seeds.setMatrixAt(ns, tmpM); seeds.setColorAt(ns, SHADES[shade & 3]); ns++;
  };

  // the scent of a trail to a dropped pile: the only scent these ants lay. Drawn as a glow on the ground.
  let scentTex = null, scentData = null, scentMesh = null, scentFor = null, scentT = 0;
  G.scent = (w, dt) => {
    if (scentFor !== w.scent) {
      if (scentMesh) scene.remove(scentMesh);
      scentFor = w.scent; scentData = new Uint8Array(w.sw * w.sh * 4);
      scentTex = new T.DataTexture(scentData, w.sw, w.sh, T.RGBAFormat); scentTex.magFilter = scentTex.minFilter = T.LinearFilter;
      const W = w.sw * Harvester.SCENT * 50, H = w.sh * Harvester.SCENT * 50, x0 = -w.w * 50, z0 = w.h * 50, geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(new Float32Array([x0, 0, z0, x0 + 2 * W, 0, z0, x0 + 2 * W, 0, z0 - 2 * H, x0, 0, z0 - 2 * H]), 3));
      geo.setAttribute("uv", new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
      scentMesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: scentTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
      scentMesh.position.y = 0.12; scentMesh.renderOrder = 2; scene.add(scentMesh); scentT = 1;
    }
    scentMesh.visible = w.scentTotal > 0.3;
    scentT += dt; if (!scentMesh.visible || scentT < 0.4) return;
    scentT = 0;
    for (let i = 0, s = w.scent, d = scentData; i < s.length; i++) {
      if (s[i] <= 0) { d[i * 4 + 3] = 0; continue; }
      const a = 1 - Math.exp(-s[i] * 0.8);
      d[i * 4] = 120 + 110 * a; d[i * 4 + 1] = 25 + 85 * a * a; d[i * 4 + 2] = 215 + 40 * a; d[i * 4 + 3] = 200 * Math.min(0.7, 0.2 + a * 0.5);
    }
    scentTex.needsUpdate = true;
  };

  // ants: six rounded parts and sixteen stretches of leg and antenna each, all drawn in two batches
  const bodies = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 }), A3.MAXA * 6 + 4);
  const limbs = new T.InstancedMesh(new T.CylinderGeometry(1, 0.7, 1, 6, 1), new T.MeshStandardMaterial({ color: C(0x3a1710), roughness: 0.5 }), A3.MAXA * 16 + 20);
  bodies.castShadow = limbs.castShadow = true; bodies.frustumCulled = limbs.frustumCulled = false; scene.add(bodies); scene.add(limbs);
  const COL_BODY = C(0x7a2a14), COL_GASTER = C(0x4a1a0f), COL_EYE = C(0x060505), COL_SPIDER = C(0x1b1512);
  const HIP = [[0.78, 0.2], [0.45, 0.24], [0.12, 0.2]], FOOT = [[2.0, 1.45], [0.35, 2.15], [-1.75, 1.7]], STRIDE = 2.6, STEP = 1.3;
  const vA = new T.Vector3(), vB = new T.Vector3(), vK = new T.Vector3(), vD = new T.Vector3(), yawQ = new T.Quaternion();
  let nb = 0, nl = 0;
  const putBody = (x, y, z, sx, sy, sz, col) => { tmpM.compose(tmpP.set(x, y, z), yawQ, tmpS.set(sx, sy, sz)); bodies.setMatrixAt(nb, tmpM); bodies.setColorAt(nb, col); nb++; };
  const putLimb = (a, b, radius) => {
    vD.subVectors(b, a); const len = vD.length(); if (len < 1e-6) return;
    tmpQ.setFromUnitVectors(Y_AXIS, vD.multiplyScalar(1 / len));
    tmpM.compose(tmpP.addVectors(a, b).multiplyScalar(0.5), tmpQ, tmpS.set(radius, len, radius)); limbs.setMatrixAt(nl++, tmpM);
  };
  const S = Harvester.S;
  function drawAnt(a, h, tNow, p) {
    const m = A3.M, fx = Math.cos(h), fz = -Math.sin(h), lx = fz, lz = -fx;       // forward and left on the ground
    const x = a.x * 100, z = -a.y * 100, g = a3Ground(x, z), by = g + 0.95 * m;
    yawQ.setFromAxisAngle(Y_AXIS, h);
    const dip = (a.state === S.PICK ? 0.22 : 0) * m;
    const own = ant3d.eyes && a.id === ant3d.id;                                 // through its own eyes: no head in the way
    if (!own) putBody(x + fx * 1.47 * m, by - dip, z + fz * 1.47 * m, 0.56 * m, 0.44 * m, 0.5 * m, COL_BODY);
    putBody(x + fx * 0.45 * m, by, z + fz * 0.45 * m, 0.78 * m, 0.34 * m, 0.33 * m, COL_BODY);
    putBody(x - fx * 0.4 * m, by - 0.05 * m, z - fz * 0.4 * m, 0.15 * m, 0.24 * m, 0.15 * m, COL_BODY);
    const gl = 0.82 * m, gw = 0.54 * m;
    putBody(x - fx * (0.5 * m + gl), by - 0.02 * m, z - fz * (0.5 * m + gl), gl, gw * 0.95, gw, COL_GASTER);
    if (!own) for (const side of [-1, 1]) putBody(x + fx * 1.66 * m + lx * 0.4 * side * m, by + 0.12 * m - dip, z + fz * 1.66 * m + lz * 0.4 * side * m, 0.1 * m, 0.1 * m, 0.08 * m, COL_EYE);
    // the one seed it can carry, held in its jaws
    if (a.carrying) putSeed(x + fx * (own ? 2.75 : 2.6) * m, by - (own ? 0.72 : 0.15) * m, z + fz * (own ? 2.75 : 2.6) * m, h + Math.PI / 2, 0.1, a.id);
    else if (a.state === S.PICK) putSeed(x + fx * 2.6 * m, g + SEED_W * 0.85 + (0.8 * m - SEED_W * 0.85) * Math.max(0, 1 - a.t / p.pickTime), z + fz * 2.6 * m, h + Math.PI / 2, 0.1, a.id);
    const phase = a.walked * 100 / (STRIDE * m);
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      // legs move as two tripods: front-left, middle-right, back-left together, then the other three
      let c = phase + ((i + (side > 0 ? 0 : 1)) % 2) * 0.5; c -= Math.floor(c);
      let along, lift = 0;
      if (c < 0.5) along = STEP * (0.5 - c * 2); else { const s = (c - 0.5) * 2; along = STEP * (s - 0.5); lift = Math.sin(s * Math.PI) * 0.55; }
      const hf = HIP[i][0] * m, hl = HIP[i][1] * side * m, ff = (FOOT[i][0] + along) * m, fl = FOOT[i][1] * side * m;
      vA.set(x + fx * hf + lx * hl, by - 0.15 * m, z + fz * hf + lz * hl);
      vB.set(x + fx * ff + lx * fl, g + (0.05 + lift) * m, z + fz * ff + lz * fl);
      vK.set(vA.x + (vB.x - vA.x) * 0.5, by + (0.32 + lift * 0.3) * m, vA.z + (vB.z - vA.z) * 0.5);
      putLimb(vA, vK, 0.075 * m); putLimb(vK, vB, 0.055 * m);
    }
    for (const side of [-1, 1]) {          // elbowed antennae, tapping the ground harder while it searches
      const busy = a.state === S.SEARCH || a.state === S.PICK || a.state === S.PATROL ? 1 : 0.35;
      const w = Math.sin(tNow * (busy > 0.5 ? 17 : 6) + a.id * 1.7 + side) * 0.5 + 0.5;
      vA.set(x + fx * 1.82 * m + lx * 0.2 * side * m, by + 0.1 * m - dip, z + fz * 1.82 * m + lz * 0.2 * side * m);
      vK.set(x + fx * 2.35 * m + lx * 0.95 * side * m, by + 0.5 * m - dip, z + fz * 2.35 * m + lz * 0.95 * side * m);
      const tipF = (3.5 + 0.15 * w) * m, tipL = (1.15 + 0.35 * (1 - w)) * side * m, tipY = g + (0.25 + (1 - busy) * 0.55 + w * 0.45 * (busy > 0.5 ? 1 : 0.6)) * m;
      vB.set(x + fx * tipF + lx * tipL, tipY, z + fz * tipF + lz * tipL);
      putLimb(vA, vK, 0.045 * m); putLimb(vK, vB, 0.035 * m);
    }
  }
  // the storybook spider of the map, a few centimeters across
  function drawSpider(sp) {
    const R = 2.2, x = sp.x * 100, z = -sp.y * 100, fx = Math.cos(sp.h), fz = -Math.sin(sp.h), lx = fz, lz = -fx, up = sp.drop * 60 + 1.6;
    yawQ.setFromAxisAngle(Y_AXIS, sp.h);
    putBody(x - fx * R * 0.9, up + 0.4, z - fz * R * 0.9, R, R * 0.8, R * 0.85, COL_SPIDER);
    putBody(x + fx * R * 0.5, up, z + fz * R * 0.5, R * 0.6, R * 0.45, R * 0.55, COL_SPIDER);
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
      const along = (1.1 - i * 0.75) * R, swing = Math.sin(sp.walked * 40 + i * 1.6 + side) * 0.5;
      vA.set(x + fx * R * 0.5 + lx * side * R * 0.4, up, z + fz * R * 0.5 + lz * side * R * 0.4);
      vB.set(x + fx * (along + swing) * 1.6 + lx * side * R * 3, sp.drop * 60, z + fz * (along + swing) * 1.6 + lz * side * R * 3);
      vK.set((vA.x + vB.x) / 2, up + R * 1.1, (vA.z + vB.z) / 2);
      putLimb(vA, vK, 0.16); putLimb(vK, vB, 0.11);
    }
  }
  const renderH = new Map();
  G.draw = (w, tNow, simDt) => {
    nb = 0; nl = 0; ns = 0;
    for (const s of w.seeds) { const x = s.x * 100, z = -s.y * 100; putSeed(x, a3Ground(x, z) + SEED_W * 0.85, z, s.rot, 0, s.variant); }
    const k = simDt > 0 ? 1 - Math.exp(-simDt / 0.14) : 0;
    let drawn = 0;
    for (const a of w.ants) {
      if (!w.isOut(a)) { renderH.delete(a.id); continue; }
      let h = renderH.get(a.id); if (h === undefined) h = a.h;
      const d = Math.atan2(Math.sin(a.h - h), Math.cos(a.h - h));
      h += d * (a.manual || Math.abs(d) > 1.5 ? 1 : k); renderH.set(a.id, h);       // turns are smoothed, so ants do not twitch
      if (drawn++ < A3.MAXA) drawAnt(a, h, tNow, w.p);
    }
    for (const sp of w.spiders) drawSpider(sp);
    bodies.count = nb; limbs.count = nl; seeds.count = ns;
    bodies.instanceMatrix.needsUpdate = limbs.instanceMatrix.needsUpdate = seeds.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    return drawn;
  };
  G.heading = id => renderH.get(id);

  // ---- look around by dragging; wheel or pinch to come closer; tap another ant to follow it ----
  const ptrs = {}, proj = new T.Vector3(); let dragMoved = 0, pinch0 = 0;
  const zoom = f => { ant3d.cam.fDist = Math.max(2.5, Math.min(500, ant3d.cam.fDist * f)); };
  G.screenOf = a => { const r = canvas.getBoundingClientRect(); proj.set(a.x * 100, A3.M, -a.y * 100).project(G.camera); return { x: (proj.x + 1) / 2 * r.width + r.left, y: (1 - proj.y) / 2 * r.height + r.top, behind: proj.z > 1 }; };
  canvas.addEventListener("pointerdown", e => {
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; dragMoved = 0;
    const ids = Object.keys(ptrs);
    if (ids.length === 2) pinch0 = Math.hypot(ptrs[ids[0]].x - ptrs[ids[1]].x, ptrs[ids[0]].y - ptrs[ids[1]].y);
  });
  canvas.addEventListener("pointermove", e => {
    const q = ptrs[e.pointerId]; if (!q) return;
    const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
    const ids = Object.keys(ptrs);
    if (ids.length === 2) { const dd = Math.hypot(ptrs[ids[0]].x - ptrs[ids[1]].x, ptrs[ids[0]].y - ptrs[ids[1]].y); if (pinch0 > 0) zoom(pinch0 / dd); pinch0 = dd; dragMoved += 10; return; }
    dragMoved += Math.abs(dx) + Math.abs(dy);
    ant3d.cam.fYaw -= dx * 0.006; ant3d.cam.fPitch = Math.max(0.04, Math.min(1.45, ant3d.cam.fPitch + dy * 0.005));
  });
  canvas.addEventListener("pointerup", e => {
    const tap = ptrs[e.pointerId] && dragMoved < 6 && Object.keys(ptrs).length === 1;
    delete ptrs[e.pointerId];
    if (!tap || ant3d.steer || colony.kind !== "harvester") return;
    let best = null, bd = 28 * 28;
    for (const a of colony.world.ants) {
      if (!colony.world.isOut(a) || a.id === ant3d.id) continue;
      const s = G.screenOf(a); if (s.behind) continue;
      const dd = (s.x - e.clientX) ** 2 + (s.y - e.clientY) ** 2; if (dd < bd) { bd = dd; best = a; }
    }
    if (best) a3Follow(best.id);
  });
  canvas.addEventListener("pointercancel", e => { delete ptrs[e.pointerId]; });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
}

// ---- choosing, following, steering ----
function a3Toast(msg) { const t = $("a-toast"); t.textContent = msg; t.classList.add("show"); ant3d.toastT = 3.5; }
function a3Show() {
  const on = ant3d.on, row = $("view-colony");
  row.classList.toggle("ant-view", on); row.classList.toggle("ant-choosing", ant3d.choosing); if (!on) row.classList.remove("ant-out");
  $("scene3d").style.display = on ? "" : "none";
  $("antbar").style.display = on ? "" : "none";
  $("a-choose").style.display = ant3d.choosing ? "" : "none";
  $("a-pad").style.display = on && ant3d.steer ? "" : "none";
  $("a-steer").setAttribute("aria-pressed", String(ant3d.steer)); $("a-steer").textContent = ant3d.steer ? "Let it go its own way" : "Steer it yourself";
  $("a-eyes").setAttribute("aria-pressed", String(ant3d.eyes));
  $("a-hint").textContent = !on ? "" : ant3d.steer ? `W or the up arrow walks. A and D, or the side arrows, turn. While you walk, the clock runs no faster than ${A3.STEER_SPEED} times real time.`
    : "Drag to look around. Scroll or pinch to come closer. Tap another ant to follow it instead.";
  hillaryLock(on);
  setCursor(); showClock();
  if (on) requestAnimationFrame(a3Resize);
}
// While you are an ant you cannot talk to Aunt Hillary: one ant knows nothing of the colony's thoughts.
function hillaryLock(on) {
  const was = gQ.disabled;
  gQ.disabled = on; gSend.disabled = on || asking; $("g-mic").disabled = on; $("g-ideas").disabled = on;
  gQ.placeholder = on ? "You are down among the ants now. Go back to the map to talk to Aunt Hillary." : "Say something to Aunt Hillary…";
  if (on && !was) addNote("You are down among the ants now. One ant cannot talk with the whole colony, any more than one nerve cell can talk with you, so Aunt Hillary can't hear you until you go back to the map.");
}
function a3Choose() {
  if (colony.kind !== "harvester") return;
  a3Release(); ant3d.on = false; ant3d.choosing = true; ant3d.id = -1;
  a3Show();
}
function a3Cancel() { a3Close(); }
// a tap on the map while choosing: the nearest ant that is out
function a3Pick(p) {
  let best = null, bd = 34 * 34;
  for (const a of colony.world.ants) {
    if (!colony.world.isOut(a)) continue;
    const dd = (hX(a.x) - p.x) ** 2 + (hY(a.y) - p.y) ** 2; if (dd < bd) { bd = dd; best = a; }
  }
  if (best) a3Open(best.id); else flashTip("Tap one of the ringed ants, or start in the nest.");
}
function a3Rings(g) {
  g.strokeStyle = "rgba(255, 244, 214, .9)"; g.lineWidth = 2;
  for (const a of colony.ants) if (!a.hidden) { g.beginPath(); g.arc(a.x, a.y, 13, 0, 7); g.stroke(); }
}
// a forager waiting in the nest, or one brought up to wait
function a3Newcomer() {
  const w = colony.world, S = Harvester.S;
  const a = w.ants.find(a => a.role === "forager" && a.state === S.CHAMBER) || w.ants.find(a => a.role === "forager" && a.state === S.UNLOAD) || w.ants.find(a => a.role === "forager" && a.state === S.DEEP);
  if (!a) return flashTip("Every forager is out. Tap one of them on the map.");
  w.comeUp(a);
  a3Open(a.id, true);
}
function a3Open(id, steer) {
  if (colony.kind !== "harvester") return Promise.resolve(false);
  // Beside an ant a centimeter long, the map's ten times real time is a blur, so the clock starts at twice real
  // time here. The clock on the picture changes it, and the map gets its own speed back afterwards.
  if (ant3d.mapSpeed === null) ant3d.mapSpeed = hSpeed;
  if (!ant3d.on && hSpeed > A3.START_SPEED) { hSpeed = A3.START_SPEED; hShowSpeed(); }
  ant3d.choosing = false; ant3d.on = true; ant3d.failed = false;
  a3Follow(id);
  if (steer) a3Steer(true);
  a3Show();
  $("a-story").textContent = ant3d.ready ? "" : "Fetching the 3D view…";
  return a3Load().then(() => { a3Resize(); return true; }, () => { $("a-story").textContent = "The 3D view could not start. It needs to be online the first time, and 3D graphics (WebGL) switched on in this browser."; return false; });
}
function a3Follow(id) {
  a3Release();
  ant3d.id = id; ant3d.eyes = false;
  const a = a3Ant(); if (a) ant3d.cam.smYaw = a.h;
  ant3d.cam.fYaw = 0; ant3d.cam.fPitch = 0.36; ant3d.cam.fDist = 7;
  if (ant3d.on) a3Show();
}
function a3Release() { const a = a3Ant(); if (a && a.manual) colony.world.release(a); ant3d.steer = false; ant3d.keys = {}; }
function a3Steer(on) {
  const a = a3Ant(); if (!a) return;
  if (on) { colony.world.take(a); ant3d.steer = true; ant3d.cam.fYaw = 0; ant3d.cam.fPitch = 0.34; ant3d.cam.fDist = 5; try { $("scene3d").focus({ preventScroll: true }); } catch {} }
  else a3Release();
  a3Show();
}
function a3Close() {
  a3Release(); ant3d.on = false; ant3d.choosing = false; ant3d.id = -1;
  if (ant3d.mapSpeed !== null) { hSpeed = ant3d.mapSpeed; ant3d.mapSpeed = null; hShowSpeed(); }
  a3Show(); setTool(tool);
}
function a3Resize() {
  const G = ant3d.gl, c = $("scene3d"); if (!G || !c.clientWidth || !c.clientHeight) return;
  G.renderer.setSize(c.clientWidth, c.clientHeight, false);
  G.camera.aspect = c.clientWidth / c.clientHeight; G.camera.updateProjectionMatrix();
}
addEventListener("resize", () => { if (ant3d.on) a3Resize(); });

// what the ant is doing, in words. "You" when you are steering it.
function a3Story(a, w) {
  const S = Harvester.S, p = w.p, d = w.today, you = a.manual, forager = a.role === "forager";
  const met = `${Math.min(p.leaveAt, Math.floor(a.e))} of the ${p.leaveAt}`;
  if (you) {
    switch (a.state) {
      case S.DEEP: return d.over ? "The day's foraging is over. You stay deep in the nest until the next sunrise." : "You are deep in the nest, on your way up to the entrance chamber.";
      case S.CHAMBER: return d.firstForager === null && !d.tpReturns ? "You are waiting in the entrance chamber. Nobody forages until the patrollers come back safely."
        : `You are waiting in the entrance chamber. You have met ${met} returning foragers you need. You don't decide when to go: the meetings do.`;
      case S.LEAVING: return "You have met enough foragers coming in with seeds. Up the tunnel you go.";
      case S.UNLOAD: return "You are in the entrance chamber, putting your seed down. The foragers waiting here have felt you come in.";
      case S.ENTER: return a.carrying ? "Down the tunnel with your seed." : "Down the tunnel.";
      case S.PICK: return "You grip a seed in your jaws.";
    }
    if (a.atEdge) return "This is as far as the ground on this page goes. Turn round.";
    if (!forager) return "You are a patroller. Look about, then go home down the entrance: foragers go out only when patrollers come back safely.";
    if (a.carrying) return "You have a seed, and one is all you can carry. Take it home. The needle shows your own sense of the way.";
    if (d.over) return "The ground is too hot now. Go home, down the entrance in the middle of the mound.";
    return "You are a forager. Walk out and find a seed. Seeds are the pale specks, and you must almost touch one to notice it.";
  }
  if (a.flee > 0) return "Running from danger.";
  switch (a.state) {
    case S.DEEP: return "Deep in the nest. It will come up to the entrance chamber later.";
    case S.CHAMBER: return `Waiting in the entrance chamber. It has met ${met} returning foragers it needs before it goes out.`;
    case S.LEAVING: return "It has met enough foragers coming in with seeds, and is on its way up the tunnel.";
    case S.UNLOAD: return "In the entrance chamber, putting its seed down.";
    case S.ENTER: return a.carrying ? "Going down the tunnel with its seed." : "Going down the tunnel.";
    case S.REST: return "A patroller, inside the nest for now.";
    case S.PICK: return "Gripping a seed in its jaws.";
    case S.OUT: return !forager ? "A trail patroller, walking out along one of the colony's directions." : a.follow ? "Following the scent to a pile of seeds." : a.mem ? "Walking back to where it found a seed last time." : "Walking out along one of today's directions, to search where it has not been before.";
    case S.SEARCH: return `Searching for a seed. It has been looking for ${Math.max(1, Math.round((w.time - a.searchT0) / 60))} minutes. Nobody told it where the seeds are.`;
    case S.PATROL: return a.plan === "mound" ? "A nest mound patroller, looking round the entrance." : a.plan === "circuit" ? "A trail patroller, zigzagging round the mound." : "A trail patroller, looking about at the far end of its direction.";
    case S.HOME: return a.carrying ? "Carrying its one seed home." : !forager ? "A patroller on its way home. When it is safely back, others can go out." : d.over ? "Too hot to stay out. Walking home." : a.lost ? "Looking for the nest entrance." : "Found nothing this time. Walking home.";
  }
  return "";
}

// ---- every frame ----
// before the colony steps: what the keys ask of the steered ant
function a3Input() {
  const a = a3Ant(), w = colony.world; if (!a) return;
  if (ant3d.steer && a.manual) {
    const k = ant3d.keys, sp = hClockSpeed();
    a.inFwd = k.w ? 1 : 0;
    a.inTurn = ((k.a ? 1 : 0) - (k.d ? 1 : 0)) * 2.4 / sp;                // a turn takes the same time on the screen whatever the clock
  }
}
function a3Frame(dt) {
  if (colony.kind !== "harvester") return a3Close();
  const w = colony.world, a = a3Ant(), G = ant3d.gl, S = Harvester.S;
  if (!a) { a3Toast(w.dead ? "The colony has died." : "That ant is gone: eaten, starved or wished away."); a3Choose(); return; }
  if (ant3d.toastT > 0) { ant3d.toastT -= dt; if (ant3d.toastT <= 0) $("a-toast").classList.remove("show"); }
  // a steered ant deep in the nest comes straight up while there is foraging to do, and is taken home if it stays out in the heat
  if (a.manual && a.state === S.DEEP && w.today.nmpOut && !w.today.over) { ant3d.deepT += dt; if (ant3d.deepT > 2) { ant3d.deepT = 0; w.comeUp(a); } }
  if (a.manual && w.today.over && w.isOut(a)) { ant3d.hotT += dt * hClockSpeed(); if (ant3d.hotT > 900) { ant3d.hotT = 0; a3Steer(false); a3Toast("Too hot to stay out any longer: your ant has turned for home by itself."); } } else ant3d.hotT = 0;
  $("a-story").textContent = a3Story(a, w);
  const out = w.isOut(a), needle = ant3d.steer && out;
  $("view-colony").classList.toggle("ant-out", out);          // on a small screen the entrance chamber picture shows only while it is inside
  $("a-home").style.display = needle ? "" : "none";
  if (needle) {
    const far = Math.hypot(a.hx, a.hy), rel = Math.atan2(a.hy, a.hx) - a.h;
    $("a-needle").style.transform = `rotate(${-rel}rad)`;
    $("a-far").textContent = Math.hypot(a.x, a.y) < w.p.nestCue ? "the mound is right here" : far < 1 ? `about ${Math.round(far * 100)} cm` : `about ${far.toFixed(1)} m`;
  }
  if (!G) return;
  // light and sky by the time of day
  const light = hLight(w), ang = Math.PI * Math.max(0.04, Math.min(0.96, (w.clock - w.p.sunrise) / (w.p.dusk - w.p.sunrise)));
  G.sunDir.set(Math.cos(ang), Math.sin(ang) * 0.95 + 0.08, 0.32).normalize();
  G.sun.intensity = 0.1 + 1.2 * light; G.hemi.intensity = 0.22 + 0.8 * light;
  G.scene.background.copy(G.NIGHT).lerp(G.DAY, light); G.scene.fog.color.copy(G.scene.background).convertSRGBToLinear();
  ant3d.tNow = (ant3d.tNow || 0) + (paused ? 0 : dt);
  ant3d.drawn = G.draw(w, ant3d.tNow, paused ? 0 : dt * hClockSpeed());
  G.scent(w, dt);
  // the camera: behind and above the ant, or just in front of its face
  const cam = ant3d.cam, m = A3.M, h = out ? (G.heading(a.id) ?? a.h) : cam.smYaw, camera = G.camera;
  const dYaw = Math.atan2(Math.sin(h - cam.smYaw), Math.cos(h - cam.smYaw));
  cam.smYaw += dYaw * (1 - Math.exp(-dt / (ant3d.eyes ? 0.07 : ant3d.steer ? 0.16 : 0.45)));
  if (ant3d.eyes) cam.fYaw = Math.max(-1.5, Math.min(1.5, cam.fYaw));          // an ant cannot look at its own face
  if (ant3d.steer && (ant3d.keys.w || ant3d.keys.a || ant3d.keys.d)) cam.fYaw *= Math.exp(-dt / 0.2);     // walking brings the view back to straight ahead
  const ax = out ? a.x * 100 : 0, az = out ? -a.y * 100 : 0, gy = a3Ground(ax, az), yaw = cam.smYaw + cam.fYaw;
  let px, py, pz, tx, ty, tz;
  if (ant3d.eyes && out) {
    const front = 2.15 * m;
    px = ax + Math.cos(cam.smYaw) * front; py = gy + 1.25 * m; pz = az - Math.sin(cam.smYaw) * front;
    tx = px + Math.cos(yaw) * 10; ty = py - 0.6 - (cam.fPitch - 0.36) * 8; tz = pz - Math.sin(yaw) * 10;
    camera.fov = 78; camera.near = 0.012;
  } else {
    const cp = Math.cos(cam.fPitch), sp = Math.sin(cam.fPitch), dist = out ? cam.fDist : Math.max(cam.fDist, 14);
    tx = ax + Math.cos(cam.smYaw) * 2 * m; ty = gy + 1.2 * m; tz = az - Math.sin(cam.smYaw) * 2 * m;
    px = ax - Math.cos(yaw) * dist * cp; py = gy + 1.2 * m + dist * sp; pz = az + Math.sin(yaw) * dist * cp;
    camera.fov = 42; camera.near = Math.max(0.05, dist * 0.02);
  }
  camera.far = 6000;
  // the bar of words and buttons covers the bottom of the picture, so the picture is slid up by half the bar's height
  const el = $("scene3d"), cw = el.clientWidth, ch = el.clientHeight;
  if (cw && ch) camera.setViewOffset(cw, ch, 0, Math.round(($("antbar").offsetHeight + 24) / 2), cw, ch);
  camera.position.set(px, Math.max(a3Ground(px, pz) + 0.12, py), pz); camera.lookAt(tx, ty, tz); camera.updateProjectionMatrix();
  const half = Math.max(6, (ant3d.eyes ? 10 : cam.fDist) * 2.4);
  G.sun.target.position.set(ax, 0, az); G.sun.position.set(ax + G.sunDir.x * 900, G.sunDir.y * 900, az + G.sunDir.z * 900);
  const sc = G.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 100; sc.far = 1800; sc.updateProjectionMatrix();
  G.renderer.render(G.scene, camera);
}
// for the checks: draw now and say how varied the picture is
ant3d.look = () => {
  const G = ant3d.gl; if (!G) return null;
  a3Frame(0);
  const gl = G.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4), seen = new Set();
  for (let i = 0; i < 400; i++) { gl.readPixels((i * 7919) % w, (i * 104729) % h, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); seen.add((px[0] >> 3) << 10 | (px[1] >> 3) << 5 | px[2] >> 3); }
  return { width: w, height: h, colors: seen.size, drawn: ant3d.drawn };
};

// ---- buttons and keys ----
$("b-be").onclick = () => (ant3d.choosing ? a3Cancel() : a3Choose());
$("a-new").onclick = a3Newcomer;
$("a-cancel").onclick = a3Cancel;
$("a-steer").onclick = () => a3Steer(!ant3d.steer);
$("a-eyes").onclick = () => { ant3d.eyes = !ant3d.eyes; ant3d.cam.fYaw = 0; ant3d.cam.fPitch = ant3d.eyes ? 0.36 : 0.34; a3Show(); };
$("a-other").onclick = a3Choose;
$("a-map").onclick = a3Close;
const A3_KEYS = { KeyW: "w", ArrowUp: "w", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d" };
addEventListener("keydown", e => {
  if (!ant3d.on || !ant3d.steer || e.target.closest("input, textarea, select, [contenteditable]") || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = A3_KEYS[e.code]; if (!k) return;
  ant3d.keys[k] = true; e.preventDefault();
});
addEventListener("keyup", e => { const k = A3_KEYS[e.code]; if (k) ant3d.keys[k] = false; });
addEventListener("blur", () => { ant3d.keys = {}; });
for (const [id, key] of [["a-left", "a"], ["a-fwd", "w"], ["a-right", "d"]]) {
  $(id).addEventListener("pointerdown", e => { e.preventDefault(); ant3d.keys[key] = true; });
  for (const n of ["pointerup", "pointerleave", "pointercancel"]) $(id).addEventListener(n, () => { ant3d.keys[key] = false; });
}
