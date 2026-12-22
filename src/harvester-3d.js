// ---------- BE AN ANT: the colony seen from the ground, in 3D ----------
// The same colony as on the map, with an ant about a centimeter long. You choose an ant on the map, follow it,
// look through its eyes, or steer it yourself. It works for both kinds of ants:
// - harvester ants live in meters, so this is their true size, on ground about twelve meters across;
// - the playground's own ants live in screen pixels, so one ant-length on the map is taken as one centimeter,
//   which makes their whole ground about as big as a sheet of paper.
// three.js is fetched only when this view is first opened. Grown from merge/prototype/view.js.
// Scene units are centimeters. East is the scene's X, and north is the scene's -Z.
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const ant3d = {
  on: false, choosing: false, ready: false, failed: false, id: 0, steer: false, eyes: false, keys: {},
  cam: { smYaw: 0, fYaw: 0, fPitch: 0.36, fDist: 7 }, toastT: 0, deepT: 0, hotT: 0, loading: null, gl: null, mapSpeed: null,
};
// M: centimeters for one unit of the ant drawing. CX, CZ: where the middle of the playground ants' ground is put,
// away from the harvester ants' mound. NEST_PX: the playground nest's hole on the map, in pixels.
// HI: the most ants drawn close up (src/harvester-model.js), HI_DIST: how near the camera, in centimeters, they must be.
const A3 = { HI: 120, HI_DIST: 26, M: 0.23, MAXA: 760, MAXSEED: 3000, STEER_SPEED: 4, START_SPEED: 2, CX: -380, CZ: 300, NEST_PX: 15, TURN: 2.4 };
// every ant needs a number to be known by: harvester ants have one, the playground's ants are given one here
const a3Ids = new WeakMap(); let a3IdN = 0;
const a3Key = a => a.id !== undefined ? a.id : (a3Ids.get(a) ?? (a3Ids.set(a, --a3IdN), a3IdN));
const a3cm = () => 1 / (ANT_LEN * colony.sizeMul);                       // centimeters to a pixel of the playground ants' map

// What the view asks of a colony, whichever kind it is. Places are in the scene's centimeters, headings in radians.
const A3_HARVESTER = {
  ants: () => colony.world.ants, out: a => colony.world.isOut(a),
  x: a => a.x * 100, z: a => -a.y * 100, h: a => a.manual || a.face === undefined ? a.h : a.face, walked: a => a.walked * 100,      // face: the way it is drawn to face, see hSync
  land: () => ({ x: 0, z: 0, s: 1, ex: colony.world.w * 50 - 10, ez: colony.world.h * 50 - 10 }),      // a steered ant is held 10 cm inside the ground's rim: thick grass begins there
  item: "seed",
  pick: a => a.state === Harvester.S.PICK ? Math.max(0, 1 - a.t / colony.world.p.pickTime) : -1,       // 0 to 1 as a seed is lifted; -1 when not
  busy: a => a.state === Harvester.S.SEARCH || a.state === Harvester.S.PICK || a.state === Harvester.S.PATROL,
  food(put) {
    const w = colony.world;
    for (const q of w.seeds) { const x = q.x * 100, z = -q.y * 100; put(x, a3Top(x, z) + 0.051, z, q.rot, 0, q.variant, "seed"); }
    for (let i = 0; i < w.debris.length; i++) { const q = w.debris[i]; if (q.at === 1) continue; const x = q.x * 100, z = -q.y * 100; put(x, a3Top(x, z) + 0.1, z, q.rot, 0, i, "stick"); }
    // what the nest maintenance workers have put down: soil by the entrance, husks heaped on the midden
    // (a load here stands for five real ones, so a load of husks is shown as three flakes)
    for (let i = 0; i < w.litter.length; i++) {
      const q = w.litter[i], x = q.x * 100, z = -q.y * 100;
      if (q.kind === "soil") { put(x, a3Top(x, z) + 0.04, z, q.rot, 0, i, "soil"); continue; }
      for (let k = 0; k < 3; k++) { const fx = x + (hash01(i * 3 + k) - 0.5) * 1.6, fz = z + (hash01(i * 7 + k * 5) - 0.5) * 1.6; put(fx, a3Top(fx, fz) + 0.03 + ((i + k) % 6) * 0.03, fz, q.rot + k * 2.1, (k - 1) * 0.35, i + k, "husk"); }
    }
  },
  spiders: () => colony.world.spiders.map(sp => ({ x: sp.x * 100, z: -sp.y * 100, h: sp.h, drop: sp.drop, walked: sp.walked, r: 2.2 })),
  intruders: () => colony.world.intruders,
  scent() { const w = colony.world, W = w.sw * Harvester.SCENT * 100, D = w.sh * Harvester.SCENT * 100; return { grid: w.scent, gw: w.sw, gh: w.sh, x0: -w.w * 50, z0: w.h * 50, w: W, d: -D, on: w.scentTotal > 0.3, every: 0.4, amber: false }; },
  light() { const w = colony.world; return { light: hLight(w), sun: Math.PI * Math.max(0.04, Math.min(0.96, (w.clock - w.p.sunrise) / (w.p.dusk - w.p.sunrise))) }; },
  clock: () => hClockSpeed(),
  take: a => colony.world.take(a), release: a => colony.world.release(a),
  nudge: (a, x, z, short) => colony.world.nudge(a, x / 100, -z / 100, short / 100), speed: a => colony.world.p.speed * 100 * a.pace * (a.carrying ? 0.9 : 1),
  input(a, k) { a.inFwd = k.w ? a3Pace(a, this) : 0; a.inTurn = ((k.a ? 1 : 0) - (k.d ? 1 : 0)) * A3.TURN / hClockSpeed(); },     // a turn takes the same time on the screen whatever the clock
  story: a => a3Story(a, colony.world),
  // It has just touched antennae with another ant: what that tells it. Said for meetings since you came to this ant,
  // and not more than one every six seconds.
  touch(a) {
    if (a.metT === ant3d.metT && a.id === ant3d.metFor) return null;
    const mine = a.id === ant3d.metFor; ant3d.metT = a.metT; ant3d.metFor = a.id;
    if (!mine || a.metT < 0 || performance.now() - (ant3d.metShown || 0) < 6000) return null;
    ant3d.metShown = performance.now();
    return a3TouchWords(a, a.metWho);
  },
  home(a) { const w = colony.world, far = Math.hypot(a.hx, a.hy);
    if (a.role === "maint" && a.load === "husk") { const dx = w.middenXY.x - a.x, dy = w.middenXY.y - a.y, d = Math.hypot(dx, dy);
      return { rel: Math.atan2(dy, dx) - a.h, words: d < 0.1 ? "right here" : `about ${Math.round(d * 100)} cm`, label: "The way to the midden", guess: false, why: "The midden is the heap of husks on the mound. Where on the mound it lies is this page's guess." }; }
    return { rel: Math.atan2(a.hy, a.hx) - a.h, words: Math.hypot(a.x, a.y) < w.p.nestCue ? "the mound is right here" : far < 1 ? `about ${Math.round(far * 100)} cm` : `about ${far.toFixed(1)} m`, label: "Your sense of the way home", guess: true }; },
  gone: () => colony.world.dead ? "The colony has died." : "That ant is gone: eaten, starved or wished away.",
  newcomer() {            // a forager waiting in the nest, or one brought up to wait
    const w = colony.world, S = Harvester.S;
    const a = w.ants.find(a => a.role === "forager" && a.state === S.CHAMBER) || w.ants.find(a => a.role === "forager" && a.state === S.UNLOAD) || w.ants.find(a => a.role === "forager" && a.state === S.DEEP);
    if (a) w.comeUp(a);
    return a;
  },
  words: { start: "Start in the nest as a forager", startTip: "Be a forager waiting in the entrance chamber, and steer it yourself when it goes out", none: "Every forager is out. Tap one of them on the map.", choose: "Tap a ringed ant on the map to go down beside it." },
};
const A3_CLASSIC = {
  ants: () => colony.ants, out: () => true,
  x: a => A3.CX + (a.x - colony.W / 2) * a3cm(), z: a => A3.CZ + (a.y - colony.H / 2) * a3cm(), h: a => a.dir * Math.PI / 180, walked: a => a.walked * a3cm(),
  land() { const n = nestXY(), k = a3cm(); return { x: A3.CX + (n.x - colony.W / 2) * k, z: A3.CZ + (n.y - colony.H / 2) * k, s: A3.NEST_PX * k / 2.55 }; },
  item: "crumb",
  pick: () => -1,
  busy: a => !a.carrying,
  // a crumb on the map is a little cluster here, and a pile is a heap that shrinks from the outside as it is carried off
  food(put) {
    const k = a3cm();
    for (const c of colony.crumbs) {
      const cx = A3.CX + (c.x - colony.W / 2) * k, cz = A3.CZ + (c.y - colony.H / 2) * k, R = Math.max(0.12, crumbSize(c) * 0.4 * k), up = c.fall * c.fall * 70 * k;
      const n = Math.min(Math.ceil(c.amount), 500), of = Math.max(1, Math.min(c.max, 500));
      for (let i = 0; i < n; i++) {
        const rr = R * Math.sqrt((i + 0.5) / of), ang = i * 2.39996 + c.rot, x = cx + Math.cos(ang) * rr, z = cz + Math.sin(ang) * rr;
        put(x, a3Top(x, z) + 0.09 + up + hash01(i * 7 + 3) * R * 0.4 * (1 - rr * rr / (R * R)), z, hash01(i * 3 + 1) * 6.3, hash01(i * 5 + 2) - 0.5, i + c.variant, "crumb");
      }
    }
  },
  spiders() { const k = a3cm(); return colony.spiders.map(sp => ({ x: A3.CX + (sp.x - colony.W / 2) * k, z: A3.CZ + (sp.y - colony.H / 2) * k, h: sp.dir * Math.PI / 180, drop: sp.drop, walked: sp.walked * k / 100, r: EXTRAS.spider.abdomen_px * spiderScale() * k / 2 })); },
  scent() { const k = a3cm(); return { grid: colony.trail, gw: colony.gw, gh: colony.gh, x0: A3.CX - colony.W / 2 * k, z0: A3.CZ - colony.H / 2 * k, w: colony.gw * GRID * k, d: colony.gh * GRID * k, on: showTrails, every: 0.12, amber: true }; },
  light: () => ({ light: 1, sun: Math.PI * 0.3 }),
  clock: () => timeMul,
  take(a) { a.manual = true; a.inFwd = 0; a.inTurn = 0; a.flee = 0; a.atEdge = false; },
  release(a) { a.manual = false; a.atEdge = false; },
  input(a, k) { a.inFwd = k.w ? a3Pace(a, this) : 0; a.inTurn = ((k.a ? 1 : 0) - (k.d ? 1 : 0)) * A3.TURN * 180 / Math.PI / timeMul; },
  story: a => a3ClassicStory(a),
  home(a) { const n = nestXY(), far = Math.hypot(n.x - a.x, n.y - a.y) * a3cm(); return { rel: Math.atan2(a.y - n.y, n.x - a.x) - a.dir * Math.PI / 180, words: far < 1.5 ? "the nest is right here" : `about ${Math.round(far)} ant-lengths`, label: "The way home", guess: false }; },
  gone: () => colony.dead ? "The colony has died." : "That ant is gone: eaten, starved or wished away.",
  newcomer() { const n = nestXY(); let best = null, bd = Infinity; for (const a of colony.ants) { const d = Math.hypot(a.x - n.x, a.y - n.y); if (d < bd) { bd = d; best = a; } } return best; },
  words: { start: "Start as the ant nearest the nest", startTip: "Go down beside the ant nearest the nest and steer it yourself", none: "There are no ants left.", choose: "Tap a ringed ant on the map to go down beside it." },
};
const A3_GUESS = "An ant here keeps a running sense of the way home that drifts as it walks. That is known for other ants; for these it is a guess.";
const A3_EDGE = "The grass is too thick to push through here. This page's ground ends at it: turn round.";
const a3K = () => colony.kind === "harvester" ? A3_HARVESTER : A3_CLASSIC;
const a3Ant = () => a3K().ants().find(a => a3Key(a) === ant3d.id) || null;
// how fast the clock may run: every ant must walk while this view is open, and a steered ant needs time to steer
// and while the ant you follow waits underground, Skip the wait runs it as fast as every ant can still be shown
function hClockSpeed() {
  if (!ant3d.on) return hSpeed;
  const a = a3Ant(), out = a && colony.world.isOut(a);
  if (ant3d.rush && a && !out) return H_ANT_TIME;
  return Math.min(hSpeed, ant3d.steer && out ? A3.STEER_SPEED : H_ANT_TIME);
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
  scene.fog = new T.Fog(C(0xcfe0ea), 260, 3000);
  G.camera = new T.PerspectiveCamera(42, 1, 0.05, 6000);
  G.hemi = new T.HemisphereLight(new T.Color(0.62, 0.72, 0.9), new T.Color(0.40, 0.29, 0.19), 1); scene.add(G.hemi);
  const sun = G.sun = new T.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.012;
  scene.add(sun); scene.add(sun.target);
  G.sunDir = new T.Vector3(0.5, 1, 0.3).normalize(); G.day = C(0xfff3e0); G.dawn = C(0xffb478);
  // the ground, stones, grass and sky (src/harvester-ground.js). A phone gets a plainer one.
  const world = G.world = a3World(T, renderer, scene, !matchMedia("(pointer: coarse)").matches);

  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3(), tmpP = new T.Vector3(), tmpE = new T.Euler(), tmpC = new T.Color();
  const Y_AXIS = new T.Vector3(0, 1, 0);

  // seeds for the harvester ants, crumbs for the playground's ants: half-lengths in centimeters, and shades
  const SEED_W = 0.06, ITEMS = { seed: { l: 0.15, h: 0.058, w: 0.066, shades: [C(0xdcc07c), C(0xcdac66), C(0xe6cd90), C(0xbf9c56)] },
    crumb: { l: 0.12, h: 0.085, w: 0.1, shades: [C(0xd9a85b), C(0xc48f44), C(0xe6bf7c), C(0xb47c36)] },
    husk: { l: 0.2, h: 0.025, w: 0.09, shades: [C(0xe9dcb8), C(0xdccb9c), C(0xf1e7c9), C(0xcdb98a)] },       // a papery flake
    soil: { l: 0.075, h: 0.06, w: 0.07, shades: [C(0x5a4630), C(0x4a3824), C(0x6b543a), C(0x3f2f1e)] },
    stick: { l: 3.2, h: 0.1, w: 0.1, shades: [C(0xf0e2bd), C(0xe6d3a4), C(0xf5ead0), C(0xdcc793)] } };          // a toothpick, six and a half centimeters long
  const seeds = G.seeds = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), A3.MAXSEED);
  seeds.castShadow = seeds.receiveShadow = true; seeds.frustumCulled = false; scene.add(seeds);
  // A seed is a grain: a spindle with a point at each end and a darker crease along its top, so that one held in an
  // ant's jaws is not taken for a white pebble. Everything else an ant carries stays a rounded lump.
  const grainShape = (() => {
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector2(Math.pow(Math.sin(Math.PI * t), 0.7), 1 - 2 * t)); }
    const g = new T.LatheGeometry(pts, 14); g.rotateZ(Math.PI / 2);                 // its length along x, as the lumps' sizes are given
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const round = Math.atan2(p.getY(i), p.getZ(i)) - Math.PI / 2, crease = Math.exp(-round * round / 0.16), tip = Math.abs(p.getX(i)) > 0.78 ? 0.72 : 1;
      const v = tip * (1 - 0.55 * crease); c[i * 3] = v; c[i * 3 + 1] = v * 0.96; c[i * 3 + 2] = v * 0.86;
    }
    g.setAttribute("color", new T.BufferAttribute(c, 3)); return g;
  })();
  const grains = G.grains = new T.InstancedMesh(grainShape, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, vertexColors: true }), A3.MAXSEED);
  grains.castShadow = grains.receiveShadow = true; grains.frustumCulled = false; scene.add(grains);
  let ns = 0, ng = 0;
  const putSeed = (x, y, z, yaw, roll, shade, kind, size = 1) => {
    const it = ITEMS[kind], grain = kind === "seed";
    if ((grain ? ng : ns) >= A3.MAXSEED) return;
    tmpE.set(0, yaw, roll, "YXZ"); tmpQ.setFromEuler(tmpE);
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(it.l * size, it.h * size, it.w * size));
    if (grain) { grains.setMatrixAt(ng, tmpM); grains.setColorAt(ng, it.shades[shade & 3]); ng++; }
    else { seeds.setMatrixAt(ns, tmpM); seeds.setColorAt(ns, it.shades[shade & 3]); ns++; }
  };

  // Scent, drawn as a glow on the ground. Harvester ants lay it only to a dropped pile. The playground's ants lay
  // it whenever they carry food home, in the amber of the map's trails. q: the grid and where it lies (see scent()).
  let scentTex = null, scentData = null, scentKey = "", scentT = 0;
  G.scent = (q, dt) => {
    const key = [q.gw, q.gh, q.x0, q.z0, q.w, q.d].join(), on = world.scent;
    if (scentKey !== key) {
      if (scentTex) scentTex.dispose();
      scentKey = key; scentData = new Uint8Array(q.gw * q.gh * 4);
      scentTex = new T.DataTexture(scentData, q.gw, q.gh, T.RGBAFormat); scentTex.magFilter = scentTex.minFilter = T.LinearFilter;
      on.a3Scent.value = scentTex; on.a3ScentBox.value.set(q.x0, q.z0, q.w, q.d); scentT = 1;
    }
    on.a3ScentOn.value = q.on ? 1 : 0;
    scentT += dt; if (!q.on || scentT < q.every) return;
    scentT = 0;
    const s = q.grid, d = scentData;
    if (q.amber) for (let i = 0; i < s.length; i++) {
      const a = Math.min(1, s[i] / 1.6);
      d[i * 4] = 255; d[i * 4 + 1] = 176; d[i * 4 + 2] = 64; d[i * 4 + 3] = a < 0.02 ? 0 : 28 + 92 * a;
    } else for (let i = 0; i < s.length; i++) {
      if (s[i] <= 0) { d[i * 4 + 3] = 0; continue; }
      const a = 1 - Math.exp(-s[i] * 0.8);
      d[i * 4] = 120 + 110 * a; d[i * 4 + 1] = 25 + 85 * a * a; d[i * 4 + 2] = 215 + 40 * a; d[i * 4 + 3] = 200 * Math.min(0.7, 0.2 + a * 0.5);
    }
    scentTex.needsUpdate = true;
  };

  // ants: up to seven rounded parts and eighteen stretches of leg, antenna and spine each, all drawn in two batches
  const bodies = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 }), A3.MAXA * 7 + 4);
  const limbs = new T.InstancedMesh(new T.CylinderGeometry(1, 0.7, 1, 6, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), A3.MAXA * 18 + 20);
  bodies.castShadow = limbs.castShadow = true; bodies.frustumCulled = limbs.frustumCulled = false; scene.add(bodies); scene.add(limbs);
  // harvester ants near the camera: the close-up ant of src/harvester-model.js, in four batches of its own
  // (its colors were chosen before this view had film's way with light, which makes a red redder: `hue` takes that back)
  const hue = new T.Color(0.74, 1.12, 1.3), HM = a3HarvesterModel(T), hiMat = new T.MeshStandardMaterial({ color: hue, vertexColors: true, roughness: 0.46, metalness: 0, normalMap: HM.grooves, normalScale: new T.Vector2(0.4, 0.4) });
  const hiHead = new T.InstancedMesh(HM.head, hiMat, A3.HI), hiTrunk = new T.InstancedMesh(HM.trunk, hiMat, A3.HI);
  const hiGaster = new T.InstancedMesh(HM.gaster, new T.MeshStandardMaterial({ color: hue, vertexColors: true, roughness: 0.27, metalness: 0, normalMap: HM.grooves, normalScale: new T.Vector2(0.4, 0.4) }), A3.HI);   // shining
  const legMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const hiLimbs = new T.InstancedMesh(HM.limb, legMat, A3.HI * 30), hiJoints = new T.InstancedMesh(HM.joint, legMat, A3.HI * 20);
  // (a color store is made the size of the batch when first asked for, so before its count is set to nothing)
  hiLimbs.setColorAt(0, C(0x5c2614)); hiJoints.setColorAt(0, C(0x5c2614));
  for (const k of [hiHead, hiTrunk, hiGaster, hiLimbs, hiJoints]) { k.castShadow = true; k.frustumCulled = false; k.count = 0; scene.add(k); }
  for (const k of [hiMat, hiGaster.material, legMat, bodies.material, limbs.material, seeds.material, grains.material]) world.under(k);
  G.hi = { head: hiHead, trunk: hiTrunk, gaster: hiGaster, limbs: hiLimbs, joints: hiJoints, triangles: HM.triangles };
  const COL_EYE = C(0x060505), COL_SPIDER = C(0x1b1512), COL_LEG = C(0x3a1710);
  // What an ant looks like. Each rounded part is [forward of its middle, up, half its length, half its height, half its
  // width], in ant units (A3.M); the eyes are [forward, up, out to the side].
  // The playground's ant is slim, with a dark gaster, like its sprite. The harvester ant has the sizes of the close-up
  // ant of src/harvester-model.js (the middle of AntWiki's measurements of workers, 14 December 2026; before that they
  // were measured from the walking sprite sheet, which agreed in shape): one rust-red all over, a head broader than
  // long, the mesosoma with two spines at the back, two knobs at the waist and an oval gaster.
  // Ants of another species are the playground's slim ant, dark, as they are on the map.
  const LOOK_PLAY = { head: [1.47, 0, 0.56, 0.44, 0.5], thorax: [0.45, 0, 0.78, 0.34, 0.33], waist: [[-0.4, -0.05, 0.15, 0.24, 0.15]], gaster: [-1.32, -0.02, 0.82, 0.513, 0.54], eye: [1.66, 0.12, 0.4],
    body: C(0x7a2a14), tail: C(0x4a1a0f), leg: COL_LEG };
  const LOOK_HARV = { head: [1.33, 0.08, 0.49, 0.31, 0.52], thorax: [0.2, 0.04, 0.58, 0.3, 0.33], waist: [[-0.5, -0.03, 0.13, 0.15, 0.12], [-0.74, -0.06, 0.12, 0.13, 0.16]], gaster: [-1.55, -0.07, 0.75, 0.44, 0.57], eye: [1.36, 0.15, 0.49],
    spines: [[-0.3, 0.5, 0.17], [-0.18, 0.16, 0.12]], body: C(0x6c2713), tail: C(0x6c2713), leg: C(0x5c2614) };
  const LOOK_ALIEN = { ...LOOK_PLAY, body: C(0x241c18), tail: C(0x15100d) };
  let LOOK = LOOK_PLAY;                                                         // set for each batch of ants drawn
  const HIP = [[0.78, 0.2], [0.45, 0.24], [0.12, 0.2]], FOOT = [[2.0, 1.45], [0.35, 2.15], [-1.75, 1.7]], STRIDE = 2.6, STEP = 1.3;
  const vA = new T.Vector3(), vB = new T.Vector3(), vK = new T.Vector3(), vD = new T.Vector3(), yawQ = new T.Quaternion();
  // the ant being drawn: its forward, up and right, and the middle of its body. at() is a place given along those, in cm.
  const BX = new T.Vector3(), BY = new T.Vector3(), BZ = new T.Vector3(), BO = new T.Vector3(), vP = new T.Vector3();
  const stand = (h, pitch, roll, x, g, z) => {
    yawQ.setFromEuler(tmpE.set(roll, h, pitch, "YZX")); BX.set(1, 0, 0).applyQuaternion(yawQ); BY.set(0, 1, 0).applyQuaternion(yawQ); BZ.set(0, 0, 1).applyQuaternion(yawQ);
    BO.set(x, g, z).addScaledVector(BY, 0.95 * A3.M);
  };
  const at = (v, f, u, r) => v.copy(BO).addScaledVector(BX, f).addScaledVector(BY, u).addScaledVector(BZ, r);
  let nb = 0, nl = 0, limbCol = COL_LEG;
  const putBody = (x, y, z, sx, sy, sz, col) => { tmpM.compose(tmpP.set(x, y, z), yawQ, tmpS.set(sx, sy, sz)); bodies.setMatrixAt(nb, tmpM); bodies.setColorAt(nb, col); nb++; };
  const putLimb = (a, b, radius) => {
    vD.subVectors(b, a); const len = vD.length(); if (len < 1e-6) return;
    tmpQ.setFromUnitVectors(Y_AXIS, vD.multiplyScalar(1 / len));
    tmpM.compose(tmpP.addVectors(a, b).multiplyScalar(0.5), tmpQ, tmpS.set(radius, len, radius)); limbs.setMatrixAt(nl, tmpM); limbs.setColorAt(nl, limbCol); nl++;
  };
  let nh = 0, nhl = 0, nhj = 0, hiCut = 0;                                                 // close-up ants and their pieces this frame
  const vW = new T.Vector3(), vW2 = new T.Vector3();
  // the ant's own units (x forward, y up from its middle, z to its right) to the scene's centimeters
  const toWorld = (v, p) => at(v, p[0] * A3.M, p[1] * A3.M, p[2] * A3.M);
  const putHi = (mesh, n, dip) => { tmpM.compose(at(tmpP, 0, -dip, 0), yawQ, tmpS.set(A3.M, A3.M, A3.M)); mesh.setMatrixAt(n, tmpM); };
  const putHiLimb = (seg, col) => {
    toWorld(vW, seg[0]); toWorld(vW2, seg[1]);
    if (seg[3]) { const r = seg[2] * A3.M * 0.95; tmpM.compose(vW2, yawQ, tmpS.set(r, r, r)); hiJoints.setMatrixAt(nhj, tmpM); hiJoints.setColorAt(nhj, col); nhj++; }
    vD.subVectors(vW2, vW); if (vD.lengthSq() < 1e-12) return;
    vD.setLength(seg[2] * A3.M * 0.25); vW.sub(vD); vW2.add(vD);                   // each piece reaches a little past its joints, so they close
    vD.subVectors(vW2, vW); const len = vD.length();
    tmpQ.setFromUnitVectors(Y_AXIS, vD.multiplyScalar(1 / len));
    tmpM.compose(vW, tmpQ, tmpS.set(seg[2] * A3.M, len, seg[2] * A3.M)); hiLimbs.setMatrixAt(nhl, tmpM); hiLimbs.setColorAt(nhl, col); nhl++;
  };
  // a harvester ant close up: head, trunk and gaster as shaped in src/harvester-model.js, legs and antennae in pieces
  // Where a foot is: in the ant's own units, along its forward, up and right. Legs move as two tripods: front-left,
  // middle-right, back-left together, then the other three. side: -1 is the ant's left. A foot on the ground stays
  // where it was put while the body goes over it, and one in the air comes down on whatever is there: soil or stone.
  const FT = [0, 0, 0, 0];
  const footAt = (s, i, side) => {
    const m = A3.M, phase = s.walk / (STRIDE * m); let c = phase + ((i + (side > 0 ? 0 : 1)) % 2) * 0.5; c -= Math.floor(c);
    const air = c >= 0.5, t = air ? (c - 0.5) * 2 : 0, along = air ? STEP * (t - 0.5) : STEP * (0.5 - c * 2), lift = air ? Math.sin(t * Math.PI) * 0.55 : 0, f = FOOT[i][0] + along, r = -FOOT[i][1] * side;
    let u = 0.05 + lift - 0.95;
    if (s.feet) {
      const high = f => { const x = s.x + (BX.x * f + BZ.x * r) * m, z = s.z + (BX.z * f + BZ.z * r) * m, y = a3Top(x, z), plane = BO.y - BY.y * 0.95 * m + (BX.y * f + BZ.y * r) * m; return (y - plane) / m; };
      const up = air ? high(f - STEP * t * 1 - STEP * (t - 0.5) - STEP * 0.5) * (1 - t) + high(FOOT[i][0] + STEP * (1.5 - t)) * t : high(f);
      u += Math.max(-1.5, Math.min(1.1, up));
    }
    FT[0] = f; FT[1] = u; FT[2] = r; FT[3] = lift; return FT;
  };
  function drawAntHi(a, tNow, K, s, id, dip, own) {
    const m = A3.M, L = LOOK;
    if (!own) putHi(hiHead, nh, dip); else { tmpM.makeScale(0, 0, 0); hiHead.setMatrixAt(nh, tmpM); }
    putHi(hiTrunk, nh, 0); putHi(hiGaster, nh, 0); nh++;
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      const [f, u, r, lift] = footAt(s, i, side), leg = harvLeg(i, -side, [HARV_BODY.hips[i][0], -0.2, -HARV_BODY.hips[i][1] * side], [f, u, r], lift);
      for (const seg of leg) putHiLimb(seg, L.leg);
    }
    if (own) return;
    for (const side of [-1, 1]) {
      const busy = K.busy(a) ? 1 : 0.35, w = Math.sin(tNow * (busy > 0.5 ? 17 : 6) + id * 1.7 + side) * 0.5 + 0.5;
      const tipY = 0.25 + (1 - busy) * 0.55 + w * 0.45 * (busy > 0.5 ? 1 : 0.6) - 0.95, dy = -dip / m;
      const ant = harvAntenna(-side, [2.35, 0.5 + dy, -0.95 * side], [3.5 + 0.15 * w, tipY, -(1.15 + 0.35 * (1 - w)) * side], dy);
      for (const seg of ant) putHiLimb(seg, L.leg);
    }
  }
  // Where and how each ant stands, kept from frame to frame: x, z where it is drawn, h the way it faces, g the ground
  // under it, pitch and roll, and walk, how far its legs have carried it.
  const walks = new WeakMap(); let frameN = 0, nShade = 0;
  function gait(a, K, sec) {
    const ex = K.x(a), ez = K.z(a), now = K.h(a), walked = K.walked(a), id = a3Key(a), cam = G.camera.position, me = id === ant3d.id;
    let s = walks.get(a); const fresh = !s || s.frame !== frameN - 1;
    if (fresh) {
      if (!s) walks.set(a, s = { lean: id % 2 ? 1 : -1 });
      const L = a3Lie, out = Math.hypot(ex - L.x, ez - L.z) / L.s;
      Object.assign(s, { x: ex, z: ez, h: now, walk: walked, was: walked, still: 0, round: null, thru: false, side: 1, dx: 0, dz: 0, g: null });
      if (out < 5 && K.item === "seed" && sec < 0.5) { s.x = L.x + (ex - L.x) * 0.2; s.z = L.z + (ez - L.z) * 0.2; }      // it comes up out of the hole
    }
    const gone = Math.max(0, walked - s.was), d2 = (ex - cam.x) ** 2 + (ez - cam.z) ** 2 + (cam.y > 3 ? (cam.y - 1) ** 2 : 0), near = me || d2 < 170 * 170;
    if (near || Math.hypot(ex - s.x, ez - s.z) > 0.05) a3Tread(s, ex, ez, gone, sec, !!a.manual); else { s.x = ex; s.z = ez; s.dx = s.dz = 0; s.round = null; }
    if (near && !a.manual) { const lag = Math.hypot(ex - s.x, ez - s.z); s.thru = lag > 8 || (s.thru && lag > 0.6) || s.still > 0.4; if (!s.thru) { const x0 = s.x, z0 = s.z; if (!a3Slip(s, s.h)) { s.x = x0; s.z = z0; } } }      // past the stems too, if it has gone in after something
    const own = Math.hypot(s.dx, s.dz), off = Math.hypot(ex - s.x, ez - s.z) > 0.12 && own > 1e-5;
    s.walk += off || s.round ? own : gone;
    // it faces the way it is going while it goes round something, and otherwise the way the colony has it
    const want = near && (off || s.round) && own > 1e-5 ? Math.atan2(-s.dz, s.dx) : now, turn = Math.atan2(Math.sin(want - s.h), Math.cos(want - s.h));
    s.h += turn * (a.manual || (Math.abs(turn) > 1.5 && !s.round) ? 1 : sec > 0 ? 1 - Math.exp(-sec / 0.14) : 0);          // turns are smoothed, so ants do not twitch
    s.was = walked; s.frame = frameN;
    s.tilt = me || d2 < 50 * 50; s.feet = me || d2 < 18 * 18;
    if (!s.tilt) { s.g = near ? a3Top(s.x, s.z) : a3Ground(s.x, s.z); s.pitch = s.roll = 0; return s; }
    const fx = Math.cos(s.h), fz = -Math.sin(s.h), top = (f, r) => a3Top(s.x + fx * f - fz * r, s.z + fz * f + fx * r);
    const hF = top(0.36, 0), hB = top(-0.32, 0), hL = top(0, -0.26), hR = top(0, 0.26), mid = top(0, 0);
    const g = Math.max(mid, (hF + hB) / 2, (hL + hR) / 2), pitch = Math.max(-1.15, Math.min(1.15, Math.atan2(hF - hB, 0.68))), roll = Math.max(-0.8, Math.min(0.8, Math.atan2(hL - hR, 0.52)));
    const k = s.g === null || fresh ? 1 : 1 - Math.exp(-sec / 0.07);
    s.g = s.g === null ? g : s.g + (g - s.g) * k; s.pitch = fresh ? pitch : s.pitch + (pitch - s.pitch) * k; s.roll = fresh ? roll : s.roll + (roll - s.roll) * k;
    return s;
  }
  function drawAnt(a, tNow, K, sec) {
    const s = gait(a, K, sec), m = A3.M, id = a3Key(a), pick = K.pick(a), h = s.h;
    stand(h, s.pitch, s.roll, s.x, s.g, s.z);
    if (id === ant3d.id) { s.O = BO.toArray(); s.F = BX.toArray(); s.U = BY.toArray(); }
    if (s.tilt && nShade < 280 && s.g - a3Ground(s.x, s.z) < 0.12) world.putShade(nShade++, s.x - BX.x * 0.05, s.z - BX.z * 0.05, h, 0.72, 0.36);
    const dip = (pick >= 0 ? 0.22 : 0) * m;
    const own = ant3d.eyes && id === ant3d.id;                                   // through its own eyes: no head in the way
    const cam = G.camera.position;
    const hi = LOOK === LOOK_HARV && nh < A3.HI && (id === ant3d.id || BO.distanceToSquared(cam) < hiCut);
    if (hi) drawAntHi(a, tNow, K, s, id, dip, own);
    const L = LOOK, part = (p, col, drop = 0) => { at(vP, p[0] * m, p[1] * m - drop, 0); putBody(vP.x, vP.y, vP.z, p[2] * m, p[3] * m, p[4] * m, col); };
    limbCol = L.leg;
    if (!hi) {
      if (!own) part(L.head, L.body, dip);
      part(L.thorax, L.body); for (const w of L.waist) part(w, L.body);
      part(L.gaster, L.tail);
      if (!own) for (const side of [-1, 1]) { at(vP, L.eye[0] * m, L.eye[1] * m - dip, L.eye[2] * side * m); putBody(vP.x, vP.y, vP.z, 0.1 * m, 0.1 * m, 0.08 * m, COL_EYE); }
      if (L.spines) for (const side of [-1, 1]) {                                 // two spines at the back of the mesosoma, pointing up
        const [[tx, ty, to], [bx, by0, bo]] = L.spines;
        putLimb(at(vA, tx * m, ty * m, to * side * m), at(vB, bx * m, by0 * m, bo * side * m), 0.06 * m);
      }
    }
    // the one seed or crumb it can carry, held in its jaws
    // (through its own eyes the load is held a little further out and lower than it is, or it would be under the chin and out of
    // the picture, and it is drawn at about half its size, or a seed a few millimeters from the eye would fill the picture)
    const low = own ? Math.tan(G.camera.fov * Math.PI / 360) * (ant3d.clear ?? 1) * 0.97 * 0.95 : 0;      // at the bottom edge of what shows of the picture: its top half is seen
    const holdF = (own ? 3.1 : hi ? HARV_BODY.hold : 2.85) * m, holdU = own ? (Math.max(0.25, 1.25 - low) - 0.95) * m : -0.05 * m, held = own ? 0.55 : 1;       // and never sunk into the ground
    at(vP, holdF, holdU, 0);
    if (own) ant3d.heldAt = a.carrying || a.load ? vP.toArray() : null;      // for the checks
    if (a.carrying) putSeed(vP.x, vP.y - (own && K.item === "crumb" ? 0.15 * m : 0), vP.z, h + Math.PI / 2, 0.1, id, K.item, held);
    else if (a.load) putSeed(vP.x, vP.y, vP.z, h + Math.PI / 2, 0.1, id, a.load, a.load === "stick" ? 1 : held);
    else if (pick >= 0) { at(vP, 2.6 * m, 0, 0); putSeed(vP.x, s.g + SEED_W * 0.85 + (0.8 * m - SEED_W * 0.85) * pick, vP.z, h + Math.PI / 2, 0.1, id, K.item); }
    for (let i = 0; i < 3 && !hi; i++) for (const side of [-1, 1]) {                // (close up, its legs are drawn in pieces)
      const [f, u, r, lift] = footAt(s, i, side);
      at(vA, HIP[i][0] * m, -0.15 * m, -HIP[i][1] * side * m); at(vB, f * m, u * m, r * m);
      at(vK, (HIP[i][0] + f) / 2 * m, (0.32 + lift * 0.3) * m, (r - HIP[i][1] * side) / 2 * m);
      putLimb(vA, vK, 0.075 * m); putLimb(vK, vB, 0.055 * m);
    }
    for (const side of [-1, 1]) {          // elbowed antennae, tapping the ground harder while it searches
      const busy = K.busy(a) ? 1 : 0.35;
      const w = Math.sin(tNow * (busy > 0.5 ? 17 : 6) + id * 1.7 + side) * 0.5 + 0.5;
      const tipU = (0.25 + (1 - busy) * 0.55 + w * 0.45 * (busy > 0.5 ? 1 : 0.6) - 0.95) * m;
      if (own) {
        // Seen from between them, real antennae would be out at the edges of what a wide eye takes in. The picture is
        // narrower than an ant's eye, on a phone much narrower, so they are drawn reaching forward where it can show them.
        const cam = G.camera, halfW = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, ahead = 2.3 * m;      // the camera is 2.15 units in front of the ant's middle
        const out = Math.min(1.15 + 0.35 * (1 - w), halfW * 0.5 * 2.3) * side * m, elbow = 0.6 * side * m;
        at(vK, 2.4 * m, 0.17 * m, -elbow);          // beside the eye, a little below it
        at(vB, 2.15 * m + ahead + 0.15 * w * m, tipU, -out);
        putLimb(vK, vB, 0.03 * m);
        (ant3d.tips ||= [])[side > 0 ? 1 : 0] = [vB.x, vB.y, vB.z];             // for the checks: where its antennae end
        continue;
      }
      if (hi) continue;                                                         // close up, drawn in pieces
      at(vA, 1.82 * m, 0.1 * m - dip, -0.2 * side * m); at(vK, 2.35 * m, 0.5 * m - dip, -0.95 * side * m);
      at(vB, (3.5 + 0.15 * w) * m, tipU, -(1.15 + 0.35 * (1 - w)) * side * m);
      putLimb(vA, vK, 0.045 * m); putLimb(vK, vB, 0.035 * m);
    }
  }
  // the storybook spider of the map, a few centimeters across
  function drawSpider(sp) {
    const R = sp.r, k = R / 2.2, x = sp.x, z = sp.z, fx = Math.cos(sp.h), fz = -Math.sin(sp.h), lx = fz, lz = -fx, fall = sp.drop * 60 * k, up = fall + 1.6 * k, ground = a3Ground(x, z);
    yawQ.setFromAxisAngle(Y_AXIS, sp.h); limbCol = COL_LEG;
    putBody(x - fx * R * 0.9, ground + up + 0.4 * k, z - fz * R * 0.9, R, R * 0.8, R * 0.85, COL_SPIDER);
    putBody(x + fx * R * 0.5, ground + up, z + fz * R * 0.5, R * 0.6, R * 0.45, R * 0.55, COL_SPIDER);
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
      const along = (1.1 - i * 0.75) * R, swing = Math.sin(sp.walked * 40 / k + i * 1.6 + side) * 0.5 * k;
      vA.set(x + fx * R * 0.5 + lx * side * R * 0.4, ground + up, z + fz * R * 0.5 + lz * side * R * 0.4);
      vB.set(x + fx * (along + swing) * 1.6 + lx * side * R * 3, ground + fall, z + fz * (along + swing) * 1.6 + lz * side * R * 3);
      vK.set((vA.x + vB.x) / 2, ground + up + R * 1.1, (vA.z + vB.z) / 2);
      putLimb(vA, vK, 0.16 * k); putLimb(vK, vB, 0.11 * k);
    }
  }
  G.draw = (K, tNow, simDt) => {
    nb = 0; nl = 0; ns = 0; ng = 0; nh = 0; nhl = 0; nhj = 0; nShade = 0; frameN++; a3Settle();
    LOOK = K.item === "seed" ? LOOK_HARV : LOOK_PLAY;
    // which ants are near enough to be drawn close up: within HI_DIST of the camera, and if more than HI are, the nearest
    hiCut = A3.HI_DIST ** 2;
    if (LOOK === LOOK_HARV) {
      const cam = G.camera.position, d2 = [];
      for (const a of K.ants()) if (K.out(a)) { const dx = K.x(a) - cam.x, dz = K.z(a) - cam.z, dy = a3Ground(K.x(a), K.z(a)) - cam.y; const d = dx * dx + dy * dy + dz * dz; if (d < hiCut) d2.push(d); }
      if (d2.length > A3.HI - 1) { d2.sort((p, q) => p - q); hiCut = d2[A3.HI - 2]; }      // room is kept for the ant being followed
    }
    K.food(putSeed);
    let drawn = 0;
    for (const a of K.ants()) if (K.out(a) && drawn++ < A3.MAXA) drawAnt(a, tNow, K, simDt);
    if (K.intruders) {                                                          // ants of another species: slim and dark
      LOOK = LOOK_ALIEN;
      for (const q of K.intruders()) if (drawn++ < A3.MAXA) drawAnt(q, tNow, K, simDt);
    }
    for (const sp of K.spiders()) drawSpider(sp);
    world.shadeDone(nShade);
    bodies.count = nb; limbs.count = nl; seeds.count = ns; grains.count = ng;
    hiHead.count = hiTrunk.count = hiGaster.count = nh; hiLimbs.count = nhl; hiJoints.count = nhj;
    for (const k of [hiHead, hiTrunk, hiGaster, hiLimbs, hiJoints]) k.instanceMatrix.needsUpdate = true;
    for (const k of [hiLimbs, hiJoints]) if (k.instanceColor) k.instanceColor.needsUpdate = true;
    G.hiDrawn = nh;
    bodies.instanceMatrix.needsUpdate = limbs.instanceMatrix.needsUpdate = seeds.instanceMatrix.needsUpdate = grains.instanceMatrix.needsUpdate = true;
    if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    if (limbs.instanceColor) limbs.instanceColor.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    return drawn;
  };
  G.place = a => { const s = walks.get(a); return s && s.frame === frameN ? s : null; };      // where and how an ant is drawn

  // ---- look around by dragging; wheel or pinch to come closer; tap another ant to follow it ----
  const ptrs = {}, proj = new T.Vector3(); let dragMoved = 0, pinch0 = 0;
  const zoom = f => { ant3d.cam.fDist = Math.max(2.5, Math.min(500, ant3d.cam.fDist * f)); };
  G.screenOf = a => { const r = canvas.getBoundingClientRect(), K = a3K(); const s = G.place(a), x = s ? s.x : K.x(a), z = s ? s.z : K.z(a); proj.set(x, (s ? s.g : a3Ground(x, z)) + A3.M, z).project(G.camera); return { x: (proj.x + 1) / 2 * r.width + r.left, y: (1 - proj.y) / 2 * r.height + r.top, behind: proj.z > 1 }; };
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
    if (!tap || ant3d.steer) return;
    let best = null, bd = 28 * 28; const K = a3K();
    for (const a of K.ants()) {
      if (!K.out(a) || a3Key(a) === ant3d.id) continue;
      const s = G.screenOf(a); if (s.behind) continue;
      const dd = (s.x - e.clientX) ** 2 + (s.y - e.clientY) ** 2; if (dd < bd) { bd = dd; best = a; }
    }
    if (best) a3Follow(a3Key(best));
  });
  canvas.addEventListener("pointercancel", e => { delete ptrs[e.pointerId]; });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
}

// ---- choosing, following, steering ----
function a3Toast(msg) { const t = $("a-toast"); t.textContent = msg; t.classList.add("show"); ant3d.toastT = 3.5; }
function a3Show() {
  const on = ant3d.on, row = $("view-colony");
  row.classList.toggle("ant-view", on); row.classList.toggle("ant-choosing", ant3d.choosing);
  $("scene3d").style.display = on ? "" : "none";
  $("antbar").style.display = on ? "" : "none";
  $("a-choose").style.display = ant3d.choosing ? "" : "none";
  $("a-steer").setAttribute("aria-pressed", String(ant3d.steer)); $("a-steer").textContent = ant3d.steer ? "Let it go its own way" : "Steer it yourself";
  $("a-steer").title = ant3d.steer ? "Hand the ant back to its own rules" : "Walk this ant yourself, with the keys or the buttons";
  $("a-eyes").setAttribute("aria-pressed", String(ant3d.eyes));
  a3Hint();
  hillaryLock(on);
  setCursor(); showClock(); showView();
  if (on) requestAnimationFrame(a3Resize);
}
// Underground there is no 3D picture, only the nest cut open with your ant marked in it. An ant in the nest goes by
// the colony's rules, so the arrows are put away and Ant's eyes is switched off, and the words say why. The wait can
// be long (a patroller before sunrise, a forager with few coming home), so there is a button to run the clock fast.
function a3Hint() {
  const on = ant3d.on, a = on && a3Ant(), under = !!(a && !a3K().out(a));
  if (!under && ant3d.rush) ant3d.rush = false;
  $("a-hint").textContent = !on ? "" : under ? (ant3d.steer
      ? "Your ant is underground. Down here it goes by the colony's rules, so there is nothing to steer: the arrows come back when it goes out. Skip the wait runs the clock fast until then."
      : "Your ant is underground, so this is the nest cut open, like an ant farm, with your ant marked. Skip the wait runs the clock fast until it goes out. Or tap another ant to follow it.")
    : ant3d.steer ? `W or the up arrow walks. A and D, or the side arrows, turn. While you walk, the clock runs no faster than ${A3.STEER_SPEED} times real time.`
    : "Drag to look around. Scroll or pinch to come closer. Tap another ant to follow it instead.";
  ant3d.under = under;
  $("a-pad").style.display = on && ant3d.steer && !under ? "" : "none";
  $("a-eyes").disabled = under;
  $("a-eyes").title = under ? "It is dark in the nest. The view through its eyes comes back when your ant goes out." : "Look out from just in front of the ant's face";
  $("a-skip").style.display = on && under ? "" : "none";
  $("a-skip").setAttribute("aria-pressed", String(!!ant3d.rush));
  showClock();
}
// While you are an ant you cannot talk to Aunt Hillary: one ant knows nothing of the colony's thoughts.
function hillaryLock(on) {
  const was = gQ.disabled;
  gQ.disabled = on; gSend.disabled = on || asking; $("g-mic").disabled = on; $("g-ideas").disabled = on;
  gQ.placeholder = on ? "You are down among the ants now. Go back to the map to talk to Aunt Hillary." : "Say something to Aunt Hillary…";
  if (on && !was) addNote("You are down among the ants now. One ant cannot talk with the whole colony, any more than one nerve cell can talk with you, so Aunt Hillary can't hear you until you go back to the map.");
}
function a3Choose() {
  a3Release(); ant3d.on = false; ant3d.choosing = true; ant3d.id = 0;
  $("a-new").textContent = a3K().words.start; $("a-new").title = a3K().words.startTip;
  a3Show();
}
function a3Cancel() { a3Close(); }
// a tap on the map while choosing: the nearest ant that is out
// On the map the colony's ants are pictures with a place in pixels (colony.ants), in step with the ants themselves.
function a3Pick(p) {
  const ants = a3K().ants(), reach = a3RingSize() + 21;
  let best = null, bd = reach * reach;
  colony.ants.forEach((v, i) => {
    if (v.hidden) return;
    const dd = (v.x - p.x) ** 2 + (v.y - p.y) ** 2; if (dd < bd) { bd = dd; best = ants[i]; }
  });
  if (best) a3Open(a3Key(best)); else a3Toast("Tap one of the ringed ants.");
}
const a3RingSize = () => colony.kind === "harvester" ? 13 : Math.max(13, ANT_LEN * colony.sizeMul * 0.45);
function a3Rings(g) {
  const r = a3RingSize();
  g.strokeStyle = "rgba(255, 244, 214, .9)"; g.lineWidth = 2;
  for (const a of colony.ants) if (!a.hidden) { g.beginPath(); g.arc(a.x, a.y, r, 0, 7); g.stroke(); }
}
function a3Newcomer() {
  const K = a3K(), a = K.newcomer();
  if (!a) return a3Toast(K.words.none);
  a3Open(a3Key(a), true);
}
function a3Open(id, steer) {
  // Beside a harvester ant a centimeter long, the map's ten times real time is a blur, so the clock starts at twice
  // real time here. The clock on the picture changes it, and the map gets its own speed back afterwards.
  if (colony.kind === "harvester") {
    if (ant3d.mapSpeed === null) ant3d.mapSpeed = hSpeed;
    if (!ant3d.on && hSpeed > A3.START_SPEED) { hSpeed = A3.START_SPEED; hShowSpeed(); }
  }
  ant3d.choosing = false; ant3d.on = true; ant3d.failed = false;
  a3Follow(id);
  if (steer) a3Steer(true);
  a3Show();
  $("a-story").textContent = ant3d.ready ? "" : "Fetching the 3D view…";
  return a3Load().then(() => { a3Resize(); return true; }, () => { $("a-story").textContent = "The 3D view could not start. It needs to be online the first time, and 3D graphics (WebGL) switched on in this browser."; return false; });
}
function a3Follow(id) {
  a3Release();
  ant3d.id = id; ant3d.eyes = false; ant3d.rush = false;
  const a = a3Ant(); if (a) ant3d.cam.smYaw = a3K().h(a);
  ant3d.cam.fYaw = 0; ant3d.cam.fPitch = 0.36; ant3d.cam.fDist = 7;
  if (ant3d.on) a3Show();
}
function a3Release() { const a = a3Ant(); if (a && a.manual) a3K().release(a); ant3d.steer = false; ant3d.keys = {}; }
function a3Steer(on) {
  const a = a3Ant(); if (!a) return;
  if (on) { a3K().take(a); ant3d.steer = true; ant3d.cam.fYaw = 0; ant3d.cam.fPitch = 0.34; ant3d.cam.fDist = 5; try { $("scene3d").focus({ preventScroll: true }); } catch {} }
  else a3Release();
  a3Show();
}
function a3Close() {
  a3Release(); ant3d.on = false; ant3d.choosing = false; ant3d.id = 0; ant3d.rush = false;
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
function a3MaintStory(a, w) {
  const S = Harvester.S, d = w.today, what = a.load === "soil" ? "loose soil" : "seed husks", far = Math.round(w.p.middenAt * 100), edge = Math.round(w.p.moundEdge * 100);
  if (a.load === "stick") return a.manual ? `You have a piece of debris. Carry it away from the entrance. At the edge of the mound, about ${edge} cm out, you put it down.` : "Carrying a piece of debris to the edge of the mound. It will leave it there.";
  if (a.job) return a.state === S.UP ? "A nest maintenance worker, coming up the tunnel to clear debris from the entrance." : "Going to a piece of debris, to carry it off.";
  if (a.manual && w.isOut(a) && !a.load && w.debrisWaiting > 0 && !d.over) return "There is debris by the entrance. Walk onto a piece and you pick it up. Then carry it to the edge of the mound.";
  if (a.manual) {
    switch (a.state) {
      case S.IDLE: return d.over ? "The day's work outside is over. You stay below until the next sunrise."
        : w._burst ? "You are a nest maintenance worker, by the heap just inside the entrance. When you come upon a load you carry it out. The bigger the heap, the sooner."
        : "You are a nest maintenance worker. Most of your work is inside the nest. Carrying out comes in two bursts: soon after sunrise, and as the morning ends.";
      case S.UP: return `Up the tunnel with a load of ${what}.`;
      case S.ENTER: return "Down the tunnel. There may be more to carry.";
      case S.CARRY: return a.load === "soil" ? "You have a load of loose soil. Walk a few centimeters from the entrance and you put it down."
        : `You have a load of seed husks. Carry it to the midden, the pale heap on the mound about ${far} cm from the entrance. The needle shows the way.`;
    }
    return a.atEdge ? A3_EDGE : "Your load is down. Go back to the entrance and down it: you are not a forager yet, and seeds are not your work.";
  }
  if (a.flee > 0) return "Running from danger.";
  switch (a.state) {
    case S.IDLE: return w._burst && !d.over ? "A nest maintenance worker, by the heap just inside the entrance. It will carry out the next load it comes upon." : "A nest maintenance worker, at work inside the nest. It carries things out only twice a day.";
    case S.UP: return `A nest maintenance worker, coming up the tunnel with a load of ${what}.`;
    case S.ENTER: return "A nest maintenance worker, going straight back down.";
    case S.CARRY: return a.load === "soil" ? "Carrying loose soil out of the nest. It will put it down a few centimeters from the entrance." : "Carrying seed husks to the midden, the heap of rubbish on the mound.";
  }
  return "Its load is down. It is going straight back in.";
}
// What one ant learns of another when their antennae touch (Wagner et al. 1998; Greene & Gordon 2003): whether it is a
// nestmate, and from the wax on its skin whether it works out in the open or mostly inside. Foragers and patrollers
// smell alike. A seed in its jaws tells the rest.
function a3TouchWords(a, o) {
  const lead = a.manual ? "Antennae touch. " : "It touched antennae with another ant. ";
  if (!o || o.role === undefined) return lead + "That one does not smell of the colony: it is not a nestmate.";
  if (o.role === "maint") return lead + "By the wax on its skin, that one works mostly inside: a nest maintenance worker.";
  const seed = o.carrying || (o.role === "forager" && o.state === Harvester.S.UNLOAD);
  return lead + "By the wax on its skin, that one works out in the open: a forager or a patroller. They smell alike." + (seed ? " It has a seed, so it is a forager." : "");
}
// An ant that has changed task: one more sentence, saying what it was and why it changed.
const A3_WAS = { maint: "a nest maintenance worker", mound: "a nest mound patroller", trail: "a trail patroller" };
function a3Past(a, w) {
  const you = a.manual, who = you ? "you were" : "it was", was = A3_WAS[a.was], today = a.since === w.day;
  if (a.why === "alarm") return today ? `Until this morning ${who} ${was}. Patrollers coming in from the intruders stirred ${you ? "you" : "it"}, and ${you ? "you" : "it"} went out to patrol.` : `Until day ${a.since} ${who} ${was}. Intruders on the mound drew ${you ? "you" : "it"} out.`;
  if (a.why === "food") return today ? `Until this morning ${who} ${was}. Meeting so many foragers coming in from the pile sent ${you ? "you" : "it"} out, and ${you ? "you" : "it"} will not go back.` : `Until day ${a.since} ${who} ${was}. A pile of seeds drew ${you ? "you" : "it"} out.`;
  if (a.why === "place") return today ? `Until this morning ${who} ${was}. A patroller was lost, and ${you ? "you have" : "it has"} taken its place.` : `Until day ${a.since} ${who} ${was}.`;
  return today ? `Until today ${who} ${was}. A younger ant came up from inside to take ${you ? "your" : "its"} place.` : `Until day ${a.since} ${who} ${was}.`;
}
function a3Story(a, w) {
  const now = a3StoryNow(a, w);
  return a.was && now ? now + " " + a3Past(a, w) : now;
}
function a3StoryNow(a, w) {
  if (a.role === "maint") return a3MaintStory(a, w);
  if (w.intruders.length && a.role !== "forager" && w.isOut(a)) {
    if (a.manual) return "Ants of another species are on the mound: the dark ones. Go for one. An intruder that is chased for long enough leaves.";
    if (a.chase > 0) return a.state === Harvester.S.HOME ? "A patroller that has met an intruder, going in. Those inside will be stirred, and no forager will go out on its word." : "A patroller, going for an intruder.";
  }
  const S = Harvester.S, p = w.p, d = w.today, you = a.manual, forager = a.role === "forager";
  const need = p.leaveAt === 1 ? "one ant coming in from outside" : `${p.leaveAt} ants coming in from outside, close together`, lately = Math.floor(a.e) === 1 ? "one" : Math.floor(a.e) || "none",
    again = p.leaveAgain === 0.5 ? "an even chance" : `a chance of ${Math.round(p.leaveAgain * 100)} in 100`;
  if (you) {
    switch (a.state) {
      case S.DEEP: return d.over ? "The day's foraging is over. You rest below the entrance chamber until the next sunrise."
        : a.wentDown && a.tripsToday ? "Nobody you met sent you out, so you have gone back down. You will come up to the entrance chamber again soon."
        : "You are resting below the entrance chamber, and will come up to it soon.";
      case S.REST: return d.over ? "The day's work outside is over. You rest below the entrance chamber until the next sunrise."
        : a.role === "mound" ? "You are a nest mound patroller, resting just below the entrance chamber. Soon after sunrise the mound patrollers go out first. You don't decide when."
        : a.tripsToday ? "You are a trail patroller, back inside for a moment before your next walk."
        : "You are a trail patroller, resting just below the entrance chamber. You go out when mound patrollers have come back safely. You don't decide when.";
      case S.CHAMBER: return d.firstForager === null && !d.tpReturns ? "You are waiting in the entrance chamber. Nobody forages until the patrollers come back safely."
        : p.leaveRule === "rate" ? "You are waiting in the entrance chamber. Each forager that comes in with a seed makes it likelier that someone goes out. The more of them you meet, the likelier it is to be you."
        : a.tripsToday ? `You are back in the entrance chamber. Each ant you meet coming in from outside has ${again} of sending you out again. If none does within half a minute, you most likely go back down for a while, and now and then you go out all the same. You don't decide.`
        : `You are waiting in the entrance chamber. You go out when you have met ${need}. In the last ${p.exciteLife} seconds you have met ${lately}. You don't decide when to go: the meetings do.`;
      case S.LEAVING: return a.alone ? "Nobody you met sent you out, and you are going out all the same. Now and then a forager does. Up the tunnel you go." : a.tripsToday ? "An ant coming in from outside has sent you out again. Up the tunnel you go." : "You have met enough ants coming in from outside. Up the tunnel you go.";
      case S.UNLOAD: return "You are in the entrance chamber, putting your seed down. The foragers waiting here have felt you come in.";
      case S.ENTER: return a.carrying ? "Down the tunnel with your seed." : "Down the tunnel.";
      case S.PICK: return "You grip a seed in your jaws.";
    }
    if (a.atEdge) return A3_EDGE;
    if (!forager) return "You are a patroller. Look about, then go home down the entrance: foragers go out only when patrollers come back safely.";
    if (a.carrying) return "You have a seed, and one is all you can carry. Take it home. The needle shows your own sense of the way.";
    if (d.over) return "The ground is too hot now. Go home, down the entrance in the middle of the mound.";
    return "You are a forager. Walk out and find a seed. Seeds are the pale specks, and you must almost touch one to notice it.";
  }
  if (a.flee > 0) return "Running from danger.";
  switch (a.state) {
    case S.DEEP: return a.wentDown && a.tripsToday && !d.over ? "Nobody it met sent it out, so it went back down. It will come up to the entrance chamber again." : "Resting below the entrance chamber. It will come up to it later.";
    case S.CHAMBER: return p.leaveRule === "rate" ? "Waiting in the entrance chamber. The more returning foragers it meets, the likelier it is to be the next to go." : a.tripsToday ? `Back in the entrance chamber. Each ant it meets coming in from outside has ${again} of sending it out again. If none does within half a minute, it goes back down for a while.` : `Waiting in the entrance chamber. It goes out when it has met ${need}. In the last ${p.exciteLife} seconds it has met ${lately}.`;
    case S.LEAVING: return a.alone ? "Nobody it met sent it out, and it is going out all the same, as some real foragers were filmed doing. It is on its way up the tunnel." : a.tripsToday ? "An ant coming in from outside has sent it out again, and it is on its way up the tunnel." : "It has met enough ants coming in from outside, and is on its way up the tunnel.";
    case S.UNLOAD: return "In the entrance chamber, putting its seed down.";
    case S.ENTER: return a.carrying ? "Going down the tunnel with its seed." : "Going down the tunnel.";
    case S.REST: return a.role === "mound" ? "A nest mound patroller, resting just below the entrance chamber." : "A trail patroller, resting just below the entrance chamber.";
    case S.PICK: return "Gripping a seed in its jaws.";
    case S.OUT: return !forager ? "A trail patroller, walking out along one of the colony's directions." : a.follow ? "Following the scent to a pile of seeds." : a.mem ? "Walking back to where it found a seed last time." : "Walking out along one of today's directions, to search where it has not been before.";
    case S.SEARCH: return `Searching for a seed. It has been looking for ${Math.max(1, Math.round((w.time - a.searchT0) / 60))} minutes. Nobody told it where the seeds are.`;
    case S.PATROL: return a.plan === "mound" ? "A nest mound patroller, looking round the entrance." : a.plan === "circuit" ? "A trail patroller, zigzagging round the mound." : "A trail patroller, looking about at the far end of its direction.";
    case S.HOME: return a.carrying ? "Carrying its one seed home." : !forager ? "A patroller on its way home. When it is safely back, others can go out." : d.over ? "Too hot to stay out. Walking home." : a.lost ? "Looking for the nest entrance." : "Found nothing this time. Walking home.";
  }
  return "";
}

// What a playground ant is doing, in words. Its rules are made up, and few: run from danger, carry food straight
// home, turn to food it can smell, follow scent, or else wander. This reads the same things the rules read.
function a3ClassicDoing(a) {
  const n = nestXY(), m = 24;
  if (a.flee > 0) return "flee";
  if (a.carrying) return "carry";
  if (a.x < m || a.y < m || a.x > colony.W - m || a.y > colony.H - m) return "edge";
  for (const c of colony.crumbs) if (c.fall <= 0 && Math.hypot(c.x - a.x, c.y - a.y) < colony.rules.smell * ANT_LEN) return "smell";
  for (const off of [-32, 0, 32]) {
    const ang = (a.dir + off) * Math.PI / 180;
    if (trailAt(a.x + Math.cos(ang) * 22, a.y - Math.sin(ang) * 22) > 0.06) return "scent";
  }
  return "wander";
}
function a3ClassicStory(a) {
  const doing = a3ClassicDoing(a), lays = colony.rules.scent, smell = colony.rules.smell + (colony.rules.smell === 1 ? " ant-length" : " ant-lengths");
  if (a.manual) {
    if (a.atEdge) return "This is as far as the ground on this page goes. Turn round.";
    if (a.carrying) return lays ? "You have a crumb. Take it home to the nest. You leave scent as you walk, and other ants will follow it to the food."
      : "You have a crumb. Take it home to the nest. Scent is switched off in the ants' rules, so you leave no trail.";
    if (doing === "smell") return "You smell food close by. Walk into it to pick up a crumb.";
    if (doing === "scent") return "You are on a scent trail, the glow on the ground. Ants carrying food laid it, so the food lies along it, away from the nest.";
    return `Walk about and look for food. A playground ant smells a crumb only from ${smell} away.`;
  }
  switch (doing) {
    case "flee": return "Running from danger.";
    case "carry": return lays ? "Carrying a crumb straight home, and leaving scent behind it as it goes." : "Carrying a crumb straight home. Scent is switched off, so it leaves no trail.";
    case "edge": return "At the edge of the ground, turning back toward the middle.";
    case "smell": return "It smells food close by and is turning toward it.";
    case "scent": return "Following a scent trail that other ants left as they carried food home.";
  }
  return "Wandering, with nothing to go on. It turns a little at random as it walks.";
}

// ---- stones and grass, for the ant you steer ----
// It may climb any stone, but uphill is slow (a3Footing). It may push into a bunch of grass, but the stems are solid and
// it has to slip between them. When it is over a stone or through the grass it is told what that cost.
function a3Pace(a, K) {
  if (!ant3d.ready || !K.out(a)) return 1;
  const f = a3Footing(K.x(a), K.z(a), K.h(a)) * (a3InGrass(K.x(a), K.z(a)) ? A3_THICK : 1); ant3d.pace = (ant3d.pace ?? 1) + (f - (ant3d.pace ?? 1)) * 0.35; return ant3d.pace;
}
// The colony has moved it, knowing nothing of stems. Go the same way again from where it was, in short steps, slipping
// past each stem it meets or stopping there, and tell the colony where it got to. held: how much of its way the stems are stopping, 0 to 1. stuck: for how long, in seconds.
function a3Press(a, K, sec) {
  const x = K.x(a), z = K.z(a), h = K.h(a), was = ant3d.press;
  if (!K.nudge || !was || was.a !== a || Math.hypot(x - was.x, z - was.z) > 8) { ant3d.press = { a, x, z, held: 0, stuck: 0 }; return; }
  const dx = x - was.x, dz = z - was.z, far = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(far / 0.06)), p = { x: was.x, z: was.z };
  for (let i = 0; i < n; i++) { const x0 = p.x, z0 = p.z; p.x += dx / n; p.z += dz / n; if (!a3Slip(p, h)) { const deep = a3Lap(p, h); if (deep >= a3Lap({ x: x0, z: z0 }, h)) { p.x = x0; p.z = z0; } } }
  const got = Math.hypot(p.x - was.x, p.z - was.z), on = far > 1e-6 ? Math.max(0, ((p.x - was.x) * dx + (p.z - was.z) * dz) / far / far) : 1;
  if (Math.hypot(p.x - x, p.z - z) > 1e-6) K.nudge(a, p.x, p.z, Math.max(0, far - got));
  was.held += ((ant3d.keys.w && far > 1e-6 ? 1 - Math.min(1, on) : 0) - was.held) * (1 - Math.exp(-sec / 0.25)); was.stuck = was.held > 0.6 ? was.stuck + sec : Math.max(0, was.stuck - sec * 0.7); was.x = p.x; was.z = p.z;
}
const a3Secs = t => t < 9.5 ? (Math.round(t * 10) / 10) + (Math.round(t * 10) === 10 ? " second" : " seconds") : Math.round(t) + " seconds";
function a3Climb(a, K, sec) {
  const x = K.x(a), z = K.z(a), y = a3Top(x, z), q = a3Under && a3Under.up > A3_TALL ? a3Under : a3InGrass(x, z), w = K.walked(a); let R = ant3d.rock;
  if (R && R.a !== a) R = ant3d.rock = null;
  if (q && (!R || R.q !== q)) R = ant3d.rock = { a, q, t: 0, flat: 0, w0: w, x0: x, z0: z, high: 0, off: 0 };
  if (!R) return;
  if (ant3d.keys.w) { R.t += sec; R.flat += sec * a.inFwd; }
  R.up = y - a3Ground(x, z); R.high = Math.max(R.high, R.up);
  if (q === R.q) { R.off = 0; return; }
  if ((R.off += sec) < 0.15) return;
  ant3d.rock = null;
  // over it, not just across a corner: the way round is the arc from where it went on to where it came off
  const p = R.q, a0 = Math.atan2(R.z0 - p.z, R.x0 - p.x), a1 = Math.atan2(z - p.z, x - p.x), arc = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));
  if (arc < 1.7 || R.flat < 0.05 || (!p.stems && R.high < p.up * 0.5)) return;
  const pace = K.speed ? K.speed(a) : (w - R.w0) / R.flat, round = arc * p.R / pace;
  ant3d.lastRock = { over: R.t, round, grass: !!p.stems };       // for the checks
  if (R.t > 1.2) a3Toast(`${p.stems ? "Through the grass" : "Over the stone"} in ${a3Secs(R.t)}. Walking round it would have taken about ${a3Secs(round)}.`);
}
function a3RockStory(a) {
  const R = ant3d.rock, s = ant3d.gl && ant3d.gl.place(a); if (!R || !s || R.a !== a || R.off) return "";
  if (R.q.stems) return ant3d.press && ant3d.press.held > 0.6 ? (ant3d.press.stuck > 2 ? "The stems still hold you. Keep turning the same way until you come free." : "A stem is in your way. Turn a little and slip past it.") : `You are in among grass stems, some of them ${Math.round(R.q.h)} cm tall. You cannot see far, and you have to slip between them.`;
  if (R.up < 0.12) return "";
  const mm = Math.max(1, Math.round(R.q.up * 10));
  if (s.pitch > 0.3) return `You are climbing a stone about ${mm} mm high. Your claws grip the rough rock, but uphill is slow going.`;
  if (s.pitch < -0.3) return "Down the stone, head first.";
  return `You are up on the stone. You can see farther from here.`;
}

// ---- every frame ----
// before the colony steps: what the keys ask of the steered ant
function a3Input() {
  const a = a3Ant(); if (!a) return;
  if (ant3d.steer && a.manual) a3K().input(a, ant3d.keys);
}
function a3Frame(dt) {
  const K = a3K(), a = a3Ant(), G = ant3d.gl, hv = colony.kind === "harvester";
  if (!a) { a3Toast(K.gone()); a3Choose(); return; }
  if (ant3d.toastT > 0) { ant3d.toastT -= dt; if (ant3d.toastT <= 0) $("a-toast").classList.remove("show"); }
  if (hv) {
    // a steered ant deep in the nest comes straight up while there is foraging to do, and is taken home if it stays out in the heat
    const w = colony.world;
    if (a.manual && a.state === Harvester.S.DEEP && w.today.nmpOut && !w.today.over) { ant3d.deepT += dt; if (ant3d.deepT > 2) { ant3d.deepT = 0; w.comeUp(a); } }
    if (a.manual && w.today.over && w.isOut(a)) { ant3d.hotT += dt * hClockSpeed(); if (ant3d.hotT > 900) { ant3d.hotT = 0; a3Steer(false); a3Toast("Too hot to stay out any longer: your ant has turned for home by itself."); } } else ant3d.hotT = 0;
  }
  if (ant3d.steer && a.manual && K.out(a) && ant3d.ready) { const sec = paused ? 0 : dt * K.clock(); a3Press(a, K, sec); a3Climb(a, K, sec); } else ant3d.rock = ant3d.press = null;
  $("a-story").textContent = (ant3d.rock && a3RockStory(a)) || K.story(a);
  if (K.touch) { const told = K.touch(a); if (told) a3Toast(told); }
  const out = K.out(a), needle = ant3d.steer && out;
  if (ant3d.under === out) a3Hint();                        // it has gone in or come out
  $("a-home").style.display = needle ? "" : "none";
  if (needle) {
    const home = K.home(a);
    $("a-needle").style.transform = `rotate(${-home.rel}rad)`;
    $("a-far").textContent = home.words;
    if ($("a-home-label").textContent !== home.label) { $("a-home-label").textContent = home.label; $("a-guess").style.display = home.guess ? "" : "none"; $("a-home").title = home.why || (home.guess ? A3_GUESS : "The playground's ants are made up, and they always know the way home."); }
  }
  // is the picture keeping up? Told by the time between frames, over ninety of them, once it has settled in
  if (G && !ant3d.looking && dt > 0) { const t = performance.now(), gap = t - (ant3d.paceT || 0); ant3d.paceT = t; if (gap < 300) { ant3d.paceN = (ant3d.paceN || 0) + 1; ant3d.paceSum = (ant3d.paceSum || 0) + (ant3d.paceN > 40 ? gap : 0); if (ant3d.paceN === 130) { if (ant3d.paceSum / 90 > 40) G.world.easier(); ant3d.paceN = ant3d.paceSum = 0; } } }
  if (!G || (hv && !out && !ant3d.looking)) return;         // underground, the nest cut open covers this picture
  // where the nest's mound lies, and how big it is
  const L = a3Lie = K.land(), W = G.world, U = W.U;
  U.a3Nest.value.set(L.x, L.z, L.s); W.mound.position.set(L.x, 0, L.z); W.mound.scale.setScalar(L.s);
  // light and sky by the time of day
  const { light, sun: ang } = K.light();
  G.sunDir.set(Math.cos(ang), Math.sin(ang) * 0.95 + 0.08, 0.32).normalize();
  const warm = W.light(light, G.sunDir);
  G.sun.color.copy(G.day).lerp(G.dawn, warm); G.sun.intensity = 0.05 + 3.1 * light * (1 - 0.35 * warm); G.hemi.intensity = 0.05 + 0.95 * light;
  G.scene.fog.color.setRGB(0.66, 0.76, 0.86).lerp(G.dawn, warm * 0.45).multiplyScalar(Math.max(0.03, light)); if (!W.fancy) G.scene.fog.color.convertLinearToSRGB();
  ant3d.tNow = (ant3d.tNow || 0) + (paused ? 0 : dt);
  ant3d.drawn = G.draw(K, ant3d.tNow, paused ? 0 : dt * K.clock());
  G.scent(K.scent(), dt);
  // the camera: behind and above the ant, or just in front of its face. Where the ant is drawn, not where the colony has it.
  const at = out ? G.place(a) : null;
  const cam = ant3d.cam, m = A3.M, h = at ? at.h : cam.smYaw, camera = G.camera;
  const dYaw = Math.atan2(Math.sin(h - cam.smYaw), Math.cos(h - cam.smYaw));
  cam.smYaw += dYaw * (1 - Math.exp(-dt / (ant3d.eyes ? 0.07 : ant3d.steer ? 0.16 : 0.45)));
  if (ant3d.eyes) cam.fYaw = Math.max(-1.5, Math.min(1.5, cam.fYaw));          // an ant cannot look at its own face
  if (ant3d.steer && (ant3d.keys.w || ant3d.keys.a || ant3d.keys.d)) cam.fYaw *= Math.exp(-dt / 0.2);     // walking brings the view back to straight ahead
  const ax = at ? at.x : L.x, az = at ? at.z : L.z, ease = (was, now, t) => was === undefined || !(dt > 0) ? now : was + (now - was) * (1 - Math.exp(-dt / t)), yaw = cam.smYaw + cam.fYaw;
  const gy = cam.gy = ant3d.camFor === ant3d.id ? ease(cam.gy, at ? at.g : 0, 0.09) : at ? at.g : 0; if (ant3d.camFor !== ant3d.id) { ant3d.camFor = ant3d.id; cam.lift = 0; cam.nod = 0; }
  let px, py, pz, tx, ty, tz;
  if (ant3d.eyes && out) {
    // its eyes go up and down with it: on a steep stone it looks at rock, and over the top it looks down
    cam.nod = ease(cam.nod, at ? at.pitch * 0.85 : 0, 0.12);
    const O = at.O, F = at.F, V = at.U, front = 2.15 * m, up = 0.3 * m, flat = Math.cos(cam.nod);
    px = O[0] + F[0] * front + V[0] * up; pz = O[2] + F[2] * front + V[2] * up; py = Math.max(O[1] + F[1] * front + V[1] * up, a3Top(px, pz) + 0.07);
    const down = -0.06 - (cam.fPitch - 0.36) * 0.8, fwd = Math.cos(cam.fYaw), nx = Math.sin(cam.nod), dirF = fwd * flat - down * nx, dirU = fwd * nx + down * flat, sx = Math.sin(cam.fYaw), cx = Math.cos(cam.smYaw), sz = Math.sin(cam.smYaw);
    tx = px + (cx * dirF - sz * sx) * 10; ty = py + dirU * 10; tz = pz + (-sz * dirF - cx * sx) * 10;
    camera.fov = camera.aspect < 0.8 ? 92 : 78; camera.near = 0.012;        // a tall, narrow picture (a phone held upright) takes a wider look
  } else {
    const cp = Math.cos(cam.fPitch), sp = Math.sin(cam.fPitch), dist = out ? cam.fDist : Math.max(cam.fDist, 14);
    tx = ax + Math.cos(cam.smYaw) * 2 * m; ty = gy + 1.2 * m; tz = az - Math.sin(cam.smYaw) * 2 * m;
    px = ax - Math.cos(yaw) * dist * cp; py = gy + 1.2 * m + dist * sp; pz = az + Math.sin(yaw) * dist * cp;
    camera.fov = 42; camera.near = Math.max(0.05, dist * 0.02);
    let lift = 0; for (let i = 1; i <= 8; i++) { const t = i / 8, qx = tx + (px - tx) * t, qz = tz + (pz - tz) * t; lift = Math.max(lift, (a3Top(qx, qz) + 0.14 - (ty + (py - ty) * t)) / Math.max(0.3, t)); }      // over any stone in between
    cam.lift = ease(cam.lift, lift, 0.18); py += Math.max(cam.lift, a3Top(px, pz) + 0.12 - py);
  }
  camera.far = 6000;
  // where the bar of words and buttons covers the bottom of the picture, the picture is slid up by half of what is
  // covered. On a phone the bar is under the picture and covers none of it.
  const el = $("scene3d"), cw = el.clientWidth, ch = el.clientHeight;
  if (cw && ch) { const covered = Math.max(0, el.getBoundingClientRect().bottom - $("antbar").getBoundingClientRect().top); camera.setViewOffset(cw, ch, 0, covered > 0 ? Math.round((covered + 12) / 2) : 0, cw, ch); ant3d.clear = 1 - covered / ch; }      // clear: how far down from the middle the picture shows, as a share of half its height
  camera.position.set(px, py, pz); camera.up.set(0, 1, 0); camera.lookAt(tx, ty, tz); camera.updateProjectionMatrix();
  // the sun's shadows, over as much ground as the picture needs, moved in steps of one dot so that their edges do not crawl
  const back = Math.hypot(px - ax, py - gy, pz - az), half = Math.max(5, (ant3d.eyes ? 7 : back) * 2.4), D = half * 2 + 40, dot = half / 1024, d = G.sunDir;
  const side = Math.hypot(d.x, d.z) || 1, rx = d.z / side, rz = -d.x / side, u1 = ax * rx + az * rz, u2 = ax * -d.x * d.y / side + gy * side + az * -d.z * d.y / side, e1 = Math.round(u1 / dot) * dot - u1, e2 = Math.round(u2 / dot) * dot - u2;
  const cx = ax + rx * e1 - d.x * d.y / side * e2, cy = gy + side * e2, cz = az + rz * e1 - d.z * d.y / side * e2;
  G.sun.target.position.set(cx, cy, cz); G.sun.position.set(cx + d.x * D, cy + d.y * D, cz + d.z * D);
  const sc = G.sun.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = D * 2; sc.updateProjectionMatrix();
  U.a3Focus.value.set(ax, az); U.a3Ant.value.set(ax, gy + 0.9 * m, az); W.plain.position.set(ax, 0, az); W.lay(px, py, pz, back); W.dome.position.set(px, 0, pz);
  const show = ant3d.eyes ? 1 : Math.max(0, Math.min(1, (46 - back) / 14)); W.grains.show(show); W.straw.show(Math.max(0, Math.min(1, (120 - back) / 30)));
  W.render(camera, ant3d.eyes ? 4 : back, ant3d.eyes ? 1.8 : Math.min(7, 30 / back), 0.82);
}
// for the checks: draw now and say how varied the picture is
ant3d.look = () => {
  const G = ant3d.gl; if (!G) return null;
  ant3d.looking = true; a3Frame(0); ant3d.looking = false;
  const gl = G.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4), seen = new Set();
  for (let i = 0; i < 400; i++) { gl.readPixels((i * 7919) % w, (i * 104729) % h, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); seen.add((px[0] >> 3) << 10 | (px[1] >> 3) << 5 | px[2] >> 3); }
  // where on the picture the ant's own antennae end and its load is held, through its eyes: -1 to 1 across and up, and
  // `floor` is the lowest height that the bar of buttons leaves showing
  const on = p => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(G.camera); return [+v.x.toFixed(2), +v.y.toFixed(2)]; };
  return { width: w, height: h, colors: seen.size, drawn: ant3d.drawn, grains: G.grains.count, lumps: G.seeds.count, floor: +(1 - 2 * (ant3d.clear ?? 1)).toFixed(2),
    tips: ant3d.eyes && ant3d.tips ? ant3d.tips.map(on) : null, held: ant3d.eyes && ant3d.heldAt ? on(ant3d.heldAt) : null };
};

// ---- buttons and keys ----
$("b-be").onclick = () => setView("ant");
$("a-new").onclick = a3Newcomer;
$("a-cancel").onclick = a3Cancel;
$("a-steer").onclick = () => a3Steer(!ant3d.steer);
$("a-skip").onclick = () => { ant3d.rush = !ant3d.rush; a3Hint(); };
$("a-eyes").onclick = () => { if (ant3d.under) return; ant3d.eyes = !ant3d.eyes; ant3d.cam.fYaw = 0; ant3d.cam.fPitch = ant3d.eyes ? 0.36 : 0.34; a3Show(); };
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
