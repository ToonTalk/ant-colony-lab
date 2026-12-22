// ---------- THE GROUND IN 3D: its shape, soil, stones, grass and sky, for the view from the ground (harvester-3d.js) ----------
// One rule says how high the ground is, written twice: here for the ants, which stand on it, and in the graphics card's
// own language for the picture. Both are made from the same numbers, so feet and picture agree.
// Scene units are centimeters. East is the scene's X, and north is the scene's -Z.

// The mound: a low ring of dug-out soil and gravel, 56 cm out at its foot and a little over 2 cm high, with the entrance
// in the middle. r: cm from the middle.
const a3Step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const a3Mound = r => 2.3 * (1 - a3Step(9, 56, r)) * (1 - 0.42 * Math.exp(-0.28 * (r - 2))) - 4.6 * (1 - a3Step(1.4, 3.4, r));
// gentle rises and dips all over: [height cm, turn a cm in x, in z, start, length cm] of each wave
const A3_WAVES = [[0.34, 97, 0.4], [0.22, 53, 1.9], [0.15, 29, 3.1], [0.08, 15.7, 5.2], [0.05, 9.1, 0.9], [0.032, 6.3, 2.5], [0.02, 4.4, 4.1]]
  .map(([a, l, t], i) => [a, Math.cos(t) * 2 * Math.PI / l, Math.sin(t) * 2 * Math.PI / l, i * 1.7, l]);
// where the nest is and how big. The playground ants' nest is the same shape, much smaller.
// (ex, ez: how far the ants' ground reaches east and north of the middle, where thick grass begins. None is given for the playground ants.)
let a3Lie = { x: 0, z: 0, s: 1 };
function a3Ground(x, z) {
  let y = 0; for (const w of A3_WAVES) y += w[0] * Math.sin(w[1] * x + w[2] * z + w[3]);
  const L = a3Lie, qx = (x - L.x) / L.s, qz = (z - L.z) / L.s, r = Math.sqrt(qx * qx + qz * qz);
  if (r < 56) { const m = a3Mound(r); y += L.s * (m + Math.max(0, m) * (0.13 * Math.sin(qx * 0.23 + 1) * Math.sin(qz * 0.19 + 2) + 0.07 * Math.sin(qx * 0.61 - qz * 0.37))); }
  return y;
}
// the same, for the graphics card
const a3Num = v => { const s = String(+v.toFixed(6)); return /[.e]/.test(s) ? s : s + ".0"; };
const A3_GLSL = `
uniform vec3 a3Nest; uniform vec2 a3Focus;
float a3MoundH(float r) { return 2.3 * (1.0 - smoothstep(9.0, 56.0, r)) * (1.0 - 0.42 * exp(-0.28 * (r - 2.0))) - 4.6 * (1.0 - smoothstep(1.4, 3.4, r)); }
float a3NestH(vec2 p) {
  vec2 q = (p - a3Nest.xy) / a3Nest.z; float m = a3MoundH(length(q));
  return a3Nest.z * (m + max(0.0, m) * (0.13 * sin(q.x * 0.23 + 1.0) * sin(q.y * 0.19 + 2.0) + 0.07 * sin(q.x * 0.61 - q.y * 0.37)));
}
float a3H(vec2 p) {
  float d = distance(p, a3Focus), y = 0.0;      // far off, the short waves are left out: they would only flicker
${A3_WAVES.map(w => `  y += ${a3Num(w[0])} * (1.0 - smoothstep(${a3Num(w[4] * 3)}, ${a3Num(w[4] * 6)}, d)) * sin(${a3Num(w[1])} * p.x + ${a3Num(w[2])} * p.y + ${a3Num(w[3])});`).join("\n")}
  return y + a3NestH(p);
}`;
const A3_NOISE = `
uniform sampler2D a3Rnd; vec4 a3N4(vec2 p) { return texture2D(a3Rnd, (p + 0.5) / 128.0); }      // smooth random numbers, four at a time
float a3N(vec2 p) { return a3N4(p).x; }`;
// Scenery has its own random numbers, so it never touches the colony's. (Mulberry32: a simpler rule left a weave in the soil.)
const a3Random = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- stones ----
// Each is one of a few shapes, cut by flat faces with worn edges, turned and stretched. A shape comes with a table of
// how high its top is at each place, so that an ant can stand on it.
const A3_TALL = 0.3;            // cm: a stone higher than this is walked round. A third of an ant's length: smaller unevenness hardly slows ants (Clifton et al. 2020, citing earlier work)
const A3_SUNK = 0.12;           // how far above the ground a stone's middle is, as a share of its half-height: it is well sunk in
const a3Rocks = { shapes: null, open: [], nest: [], openAt: new Map(), nestAt: new Map(), key: "" };
const A3_CELL = 4, a3Cell = (i, j) => (i + 4096) * 8192 + j + 4096;
function a3StoneShapes() {
  const rnd = a3Random(4711), out = [], N = 44, HALF = 1.2;
  for (let v = 0; v < 6; v++) {
    const faces = [], n = 13 + v;
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n + (rnd() - 0.5) * 0.25, a = i * 2.39996 + rnd() * 0.9, c = Math.sqrt(Math.max(0, 1 - y * y)), h = 0.7 + rnd() * 0.3;
      faces.push([Math.cos(a) * c / h, y / h, Math.sin(a) * c / h]);
    }
    const power = v < 2 ? 5 : v < 4 ? 8 : 12;                     // how sharp its edges are: from river-worn to freshly broken
    const sum = (x, y, z) => { let s = Math.pow(0.88 * 0.88 * (x * x + y * y + z * z), power / 2); for (const f of faces) { const d = x * f[0] + y * f[1] + z * f[2]; if (d > 0) s += Math.pow(d, power); } return s; };
    const top = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) * 2 - 1) * HALF, z = (j / (N - 1) * 2 - 1) * HALF;
      let y = 1.2; while (y > -0.6 && sum(x, y, z) > 1) y -= 0.08;
      if (y > -0.6) { let a = y, b = y + 0.08; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (sum(x, m, z) > 1) b = m; else a = m; } y = a; } else y = -0.6;
      top[j * N + i] = y;
    }
    out.push({ far: (x, y, z) => Math.pow(sum(x, y, z), -1 / power), top, peak: Math.max(...top) });
  }
  out.at = (v, x, z) => {                                        // the height of shape v's top at x, z: -0.6 where there is none
    const fx = (x / HALF + 1) / 2 * (N - 1), fz = (z / HALF + 1) / 2 * (N - 1); if (!(fx >= 0 && fz >= 0 && fx < N - 1 && fz < N - 1)) return -0.6;
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, t = out[v].top, k = j * N + i;
    return (t[k] * (1 - u) + t[k + 1] * u) * (1 - w) + (t[k + N] * (1 - u) + t[k + N + 1] * u) * w;
  };
  return out;
}
// x, z: its middle. a, b: half its length and breadth, c: half its height. R: how far out it is walked round.
function a3Stone(rnd, x, z, r) {
  const yaw = rnd() * 6.283, v = (rnd() * 6) | 0, b = r * (0.72 + rnd() * 0.28), c = r * (0.55 + rnd() * 0.3);
  return { x, z, r, a: r, b, c, yaw, co: Math.cos(yaw), si: Math.sin(yaw), v, y: 0, up: c * (A3_SUNK + a3Rocks.shapes[v].peak), R: (r + b) / 2 * 1.02 + 0.3, tone: rnd(), shade: rnd(), off: false };
}
// a list for each square of ground of what reaches into it
function a3Enter(at, q, R) {
  for (let i = Math.floor((q.x - R) / A3_CELL); i <= Math.floor((q.x + R) / A3_CELL); i++) for (let j = Math.floor((q.z - R) / A3_CELL); j <= Math.floor((q.z + R) / A3_CELL); j++) {
    const k = a3Cell(i, j); let c = at.get(k); if (!c) at.set(k, c = []); c.push(q);
  }
}
function a3ScatterStones() {
  a3Rocks.shapes = a3StoneShapes();
  const rnd = a3Random(777), put = (list, at, q) => { list.push(q); a3Enter(at, q, q.R); };
  // the open ground: small ones in drifts, and here and there a rock. None where the harvester ants' mound is.
  for (let i = 0; i < 26000; i++) {
    const x = (rnd() - 0.5) * 1500, z = (rnd() - 0.5) * 1500, u = rnd(), r = 0.1 + u * u * u * 1.5;
    const drift = 0.5 + 0.28 * Math.sin(x * 0.031 + 1) * Math.sin(z * 0.027 + 2) + 0.24 * Math.sin(x * 0.083 - z * 0.061);
    if (rnd() > drift * drift * 1.6 + 0.06 || Math.hypot(x, z) < 60) continue;
    put(a3Rocks.open, a3Rocks.openAt, a3Stone(rnd, x, z, r));
  }
  for (let i = 0; i < 260; i++) { const x = (rnd() - 0.5) * 1400, z = (rnd() - 0.5) * 1400, r = 1.5 + rnd() * rnd() * 2.4; if (Math.hypot(x, z) > 66) put(a3Rocks.open, a3Rocks.openAt, a3Stone(rnd, x, z, r)); }
  // the mound: covered in gravel of a size an ant can carry, finer toward the entrance
  for (let i = 0; i < 4200; i++) {
    const t = rnd() * 6.283, d = 3.9 + 50 * Math.sqrt(rnd()), u = rnd();
    put(a3Rocks.nest, a3Rocks.nestAt, a3Stone(rnd, Math.cos(t) * d, Math.sin(t) * d, (0.06 + u * u * 0.3) * Math.min(1, 0.35 + d / 16)));
  }
}
// set every stone on the ground, again whenever the nest is somewhere else (the other kind of ant)
function a3Settle() {
  const L = a3Lie, key = [L.x, L.z, L.s, L.ex, L.ez].join(); if (a3Rocks.key === key) return false;
  a3Rocks.key = key;
  for (const q of a3Rocks.open) { q.y = a3Ground(q.x, q.z) + q.c * A3_SUNK; q.off = Math.hypot(q.x - L.x, q.z - L.z) < 58 * L.s + q.R; }
  for (const q of a3Rocks.nest) q.y = a3Ground(L.x + q.x * L.s, L.z + q.z * L.s) + q.c * L.s * A3_SUNK;
  a3Grow();
  return true;
}
const a3StoneTop = (q, dx, dz) => q.y + q.c * a3Rocks.shapes.at(q.v, (dx * q.co - dz * q.si) / q.a, (dx * q.si + dz * q.co) / q.b);
// How high the ground is with its stones: what an ant stands on. `a3Under` is the stone it was, or null.
let a3Under = null;
function a3Top(x, z) {
  let y = a3Ground(x, z); a3Under = null;
  if (!a3Rocks.shapes) return y;
  const see = (list, px, pz) => { if (list) for (const q of list) { if (q.off) continue; const dx = px - q.x, dz = pz - q.z; if (dx * dx + dz * dz > q.a * q.a * 1.44) continue; const t = a3StoneTop(q, dx, dz); if (t > y) { y = t; a3Under = q; } } };
  see(a3Rocks.openAt.get(a3Cell(Math.floor(x / A3_CELL), Math.floor(z / A3_CELL))), x, z);
  const L = a3Lie;
  if (L.s === 1 && (x - L.x) ** 2 + (z - L.z) ** 2 < 3200) see(a3Rocks.nestAt.get(a3Cell(Math.floor((x - L.x) / A3_CELL), Math.floor((z - L.z) / A3_CELL))), x - L.x, z - L.z);
  return y;
}
// the tall stone or the bunch of grass in the way at this place, if there is one: the one whose edge is furthest off
function a3InWay(x, z) {
  let best = null, deep = 0;
  const see = (list, px, pz) => { if (list) for (const q of list) { if (q.off || q.up < A3_TALL) continue; const d = q.R - Math.hypot(px - q.x, pz - q.z); if (d > deep) { deep = d; best = q; } } };
  const k = a3Cell(Math.floor(x / A3_CELL), Math.floor(z / A3_CELL)); see(a3Rocks.openAt.get(k), x, z); see(a3Grass.at.get(k), x, z);
  return best;
}

// ---- grass ----
// Bunches of stems. Those on the ants' ground are few, and their stems are solid: ants left to themselves are drawn
// going round a bunch, and one you steer has to slip between its stems. Where the ants' ground ends, grass
// grows thick all round, too thick to push into, so that the end of this page's ground is something you can see.
// tufts: every bunch, { x, z, R (how far out it is walked round), n stems beginning at `from`, h, stems: the solid ones, up }.
// place, color: every stem's place and color, as the graphics card wants them. at: the bunches with solid stems, by square of ground.
const a3Grass = { tufts: [], at: new Map(), place: null, color: null };
const A3_BEND = 0.34, A3_THICK = 0.55;      // how far over a stem's tip hangs, as a share of its height. A steered ant's pace among stems, as a share of its pace in the open: a guess
function a3Grow() {
  const L = a3Lie, G = a3Grass, thick = !!L.ex, ex = L.ex || 640, ez = L.ez || 640, rnd = a3Random(2026), beds = [];
  const bed = (x, z, rad, n, h, dry, solid) => { beds.push({ x, z, rad, n: Math.round(n), h, dry, solid }); };
  const room = (x, z, rad) => beds.every(b => !b.solid || Math.hypot(b.x - x, b.z - z) > b.rad + rad + 1.8);
  // here and there on the ground, none on the mound
  for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 1150, z = (rnd() - 0.5) * 1150, rad = 1.7 + rnd() * 1.5, h = 11 + rnd() * 18; if (Math.abs(x) < ex - 8 && Math.abs(z) < ez - 8 && Math.hypot(x, z) > 95 && Math.hypot(x - L.x, z - L.z) > 58 * L.s + 40 && room(x, z, rad)) bed(x, z, rad, 8 + rad * rad * 2.6, h, 0.85, true); }
  // a place along the edge of the ground, u from 0 to 1 all the way round, and d outward from it
  const edge = (u, d) => { const w = 2 * ex, t = 2 * ez; let s = u * 2 * (w + t); if (s < w) return [s - ex, -ez - d]; if ((s -= w) < t) return [ex + d, s - ez]; if ((s -= t) < w) return [ex - s, ez + d]; return [-ex - d, ez - (s - w)]; }, round = 4 * (ex + ez);
  if (thick) {
    for (let u = 0; u < round; u += 16 + rnd() * 30) { const rad = 0.9 + rnd() * 1.3, [x, z] = edge(u / round, -3 - rad - rnd() * rnd() * 30); if (room(x, z, rad)) bed(x, z, rad, 6 + rad * rad * 3, 6 + rnd() * 11, 0.8, true); }      // stragglers in front
    for (const [every, d0, d1, n, h0, h1] of [[4.2, 0, 1.6, 20, 9, 24], [4.6, 4, 8.5, 19, 12, 30], [5.4, 9, 20, 18, 16, 42]]) for (let u = 0; u < round; u += every * (0.7 + rnd() * 0.6)) { const rad = 2.1 + rnd() * 0.9, [x, z] = edge(u / round, 0.75 + rad + d0 + rnd() * (d1 - d0)); bed(x, z, rad, n, h0 + rnd() * (h1 - h0), 0.6, false); }
    for (let i = 0; i < 700; i++) { const [x, z] = edge(rnd(), 18 + 60 * Math.pow(rnd(), 1.4)); bed(x, z, 4, 14, 20 + rnd() * 30, 0.6, false); }
  }
  for (let i = 0; i < 700; i++) { const x = (rnd() - 0.5) * 2600, z = (rnd() - 0.5) * 2600, h = 18 + rnd() * 34, far = thick ? 60 : 0; if (Math.abs(x) > ex + far || Math.abs(z) > ez + far) bed(x, z, 8, 16, h, 0.55, false); }
  // the stems of each: leaning outward, their feet closer together in the middle
  const all = beds.reduce((k, b) => k + b.n, 0); G.place = new Float32Array(all * 16); G.color = new Float32Array(all * 3); G.at = new Map(); let k = 0;
  G.tufts = beds.map((b, i) => {
    const t = { x: b.x, z: b.z, R: b.rad + 0.35, rad: b.rad, n: b.n, from: k, h: b.h, up: 99, off: false, stems: b.solid ? [] : null }, r = a3Random(9000 + i);
    for (let j = 0; j < b.n; j++, k++) {
      const a = r() * 6.2832, q = b.rad * Math.pow(r(), 0.62), x = b.x + Math.cos(a) * q, z = b.z + Math.sin(a) * q, h = b.h * (0.45 + r() * 0.6), w = 0.2 + r() * 0.26;
      const yaw = Math.PI / 2 - a + (r() - 0.5) * 1.6, lean = 0.05 + 0.24 * q / b.rad + (r() - 0.5) * 0.12, tip = (r() - 0.5) * 0.25;
      // width along (1, 0, 0), height along (0, 1, 0) and bend along (0, 0, 1), leaned forward, tipped sideways and then turned
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(tip), st = Math.sin(tip), at = k * 16, m = G.place;
      const put = (c, vx, vy, vz, size) => { m[at + c] = (vx * cy + vz * sy) * size; m[at + c + 1] = vy * size; m[at + c + 2] = (vz * cy - vx * sy) * size; };
      put(0, ct, st, 0, w); put(4, -st * cl, ct * cl, sl, h); put(8, st * sl, -ct * sl, cl, h);
      m[at + 12] = x; m[at + 13] = a3Ground(x, z) - 0.3; m[at + 14] = z; m[at + 15] = 1;
      const dry = r() < b.dry, H = dry ? 0.105 + r() * 0.03 : 0.165 + r() * 0.045, S = dry ? 0.34 + r() * 0.16 : 0.26 + r() * 0.14, V = dry ? 0.5 + r() * 0.14 : 0.36 + r() * 0.12;
      for (let c = 0; c < 3; c++) { const f = (c * 8 + 12 * H) % 12, e = V - S * Math.min(V, 1 - V) * Math.max(-1, Math.min(f - 3, 9 - f, 1)); G.color[k * 3 + c] = Math.pow((e + 0.055) / 1.055, 2.4); }      // from hue, saturation and lightness, for the graphics card
      if (t.stems) t.stems.push([x, z, w / 2]);
    }
    if (t.stems) {
      a3Enter(G.at, t, t.R + 0.7);
      for (let i = Math.floor((t.x - 9) / A3_CELL); i <= Math.floor((t.x + 9) / A3_CELL); i++) for (let j = Math.floor((t.z - 9) / A3_CELL); j <= Math.floor((t.z + 9) / A3_CELL); j++) for (const q of a3Rocks.openAt.get(a3Cell(i, j)) || []) if (q.up > A3_TALL && Math.hypot(q.x - t.x, q.z - t.z) < q.R + t.R + 1) q.off = true;      // no tall stone in a bunch or hard by it
    }
    return t;
  });
}
const a3Near = (x, z) => a3Grass.at.get(a3Cell(Math.floor(x / A3_CELL), Math.floor(z / A3_CELL)));
// the bunch this place is in, if any
function a3InGrass(x, z) { for (const t of a3Near(x, z) || []) if (Math.hypot(x - t.x, z - t.z) < t.rad + 0.1) return t; return null; }
// An ant's body for this: [cm ahead of its middle, half its width there] at the head, the middle and the gaster. Its legs find their way between.
const A3_BODY = [[0.33, 0.11], [0.03, 0.08], [-0.36, 0.13]];
// how deep an ant at p, facing h, is in a stem, cm
function a3Lap(p, h) {
  let deep = 0; const fx = Math.cos(h), fz = -Math.sin(h);
  for (const t of a3Near(p.x, p.z) || []) for (const [sx, sz, r] of t.stems) for (const [f, half] of A3_BODY) deep = Math.max(deep, r + half - Math.hypot(p.x + fx * f - sx, p.z + fz * f - sz));
  return deep;
}
// Move an ant at p, facing h, clear of the stems it touches. False if there is no room for it here.
function a3Slip(p, h) {
  const list = a3Near(p.x, p.z); if (!list) return true;
  const fx = Math.cos(h), fz = -Math.sin(h);
  for (let n = 0; n < 8; n++) {
    let worst = 0;
    for (const t of list) {
      if ((p.x - t.x) ** 2 + (p.z - t.z) ** 2 > (t.rad + 0.8) ** 2) continue;
      for (const [sx, sz, r] of t.stems) for (const [f, half] of A3_BODY) {
        const dx = p.x + fx * f - sx, dz = p.z + fz * f - sz, d = Math.hypot(dx, dz) || 1e-6, lap = r + half - d;
        if (lap > 0) { if (lap > worst) worst = lap; p.x += dx / d * lap; p.z += dz / d * lap; }
      }
    }
    if (worst < 0.015) return true;
  }
  return false;
}

// ---- how an ant gets along on it ----
// Harvester ants and stones: nobody seems to have measured them, so this goes by other ants. Argentine ants walk up to
// 42% slower on ground that is uneven at the scale of their own bodies, and take the flat way when they have the choice
// (Clifton, Holway & Gravish 2020). Desert ants that run 0.4 m/s at best on the level run about 0.1 up a slope of 60 degrees and
// 0.23 down one (Seidl & Wehner 2008). So here a stone taller than a third of an ant is walked round, lower ones are
// walked over, and an ant you steer may climb any of them, at a price.
// What is drawn may stand a little to the side of where the colony has the ant: the colony knows nothing of stones,
// and its numbers stay what they were. The drawn ant goes round and catches up.
// s: where it is drawn. ex, ez: where the colony has it. gone: how far that moved since the last frame, cm. sec: the colony's seconds.
function a3Tread(s, ex, ez, gone, sec, free) {
  s.dx = 0; s.dz = 0;
  const far = Math.hypot(ex - s.x, ez - s.z);
  if (far > 14) { s.x = ex; s.z = ez; s.round = null; return; }
  if (free) {                                                    // steered: it is where you put it (but for the first steps out of the hole)
    const st = Math.min(far, gone + sec * 4); if (far > 1e-6) { s.x += (ex - s.x) / far * st; s.z += (ez - s.z) / far * st; }
    s.round = null; return;
  }
  const still = gone < 1e-5; if (still) s.still += sec; else s.still = 0;
  let left = still ? sec * 1.5 : gone * 1.8, bare = s.still > 0.4 || far > 9;      // standing at something on a stone, or left behind: it climbs
  const x0 = s.x, z0 = s.z;
  for (let n = 0; n < 60 && left > 1e-5; n++) {
    const dx = ex - s.x, dz = ez - s.z, d = Math.hypot(dx, dz); if (d < 1e-4) break;
    const st = Math.min(left, d, 0.12); left -= st;
    let ux = dx / d, uz = dz / d;
    const q = bare ? null : a3InWay(s.x + ux * st, s.z + uz * st);
    if (q) {
      const rx = s.x - q.x, rz = s.z - q.z, rl = Math.hypot(rx, rz) || 1e-6, nx = rx / rl, nz = rz / rl;
      if (rl > q.R - 0.2) {                                       // at its edge, not already on it
        if (s.round !== q) { const c = ux * -nz + uz * nx; s.round = q; s.side = Math.abs(c) > 0.08 ? Math.sign(c) : s.lean; }
        else { const c = rx * (ez - q.z) - rz * (ex - q.x), on = Math.abs(Math.atan2(c, rx * (ex - q.x) + rz * (ez - q.z))); if (c * s.side < 0 && on > 0.3 && on < 2.4) s.side = -s.side; }      // the colony's ant went by on the other side: back that way, if it is clearly shorter
        s.x += -nz * s.side * st; s.z += nx * s.side * st;
        const ox = s.x - q.x, oz = s.z - q.z, ol = Math.hypot(ox, oz); s.x = q.x + ox / ol * (q.R + 0.002); s.z = q.z + oz / ol * (q.R + 0.002);
        continue;
      }
    } else if (s.round && Math.hypot(s.x - s.round.x, s.z - s.round.z) > s.round.R + 0.6) s.round = null;
    s.x += ux * st; s.z += uz * st;
  }
  s.dx = s.x - x0; s.dz = s.z - z0;
}
// A steered ant's pace here, as a share of its pace on the level: 1 on the flat, a quarter straight up a slope of 60 degrees, half down one
function a3Footing(x, z, h) {
  const fx = Math.cos(h), fz = -Math.sin(h), rise = Math.atan2(a3Top(x + fx * 0.42, z + fz * 0.42) - a3Top(x - fx * 0.08, z - fz * 0.08), 0.5);
  const steep = Math.min(1, Math.abs(rise) / (Math.PI / 3));
  return Math.max(0.09, Math.cos(rise) * (1 - (rise > 0 ? 0.75 : 0.5) * steep));       // along the ground; its cosine is how much of that is forward on the map
}

// ---- the picture ----
// a sphere of 20 (n+1)^2 triangles whose corners are shared, so that it is shaded smoothly
function a3Ball(T, n, far) {
  const g = new T.IcosahedronGeometry(1, n), p = g.attributes.position, seen = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map(c => Math.round(c * 2e4)).join();
    let at = seen.get(k); if (at === undefined) { const r = far ? far(...v) : 1; seen.set(k, at = pos.length / 3); pos.push(v[0] * r, v[1] * r, v[2] * r); }
    idx.push(at);
  }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); out.setIndex(idx); out.computeVertexNormals(); return out;
}
const A3_GRAINS = [[166, 143, 114], [154, 131, 103], [136, 114, 89], [176, 157, 129], [144, 122, 97], [148, 116, 93], [122, 108, 93], [102, 93, 84], [196, 184, 162]];
// Soil, as two pictures that repeat every `tile` cm: its color, and its slopes, height and hollows. Rounded grains of
// three sizes are heaped up, the highest showing at each place.
function a3Soil(T, S, tile) {
  const rnd = a3Random(12345), n = S * S, mask = S - 1, H = new Float32Array(n), col = new Uint8Array(n * 4), per = S / tile;
  const blur = (A, r) => {                                       // the average over a square, round the edges, twice over
    let a = A, b = new Float32Array(n);
    for (let pass = 0; pass < 4; pass++) {
      const across = pass % 2 === 0, sx = across ? 1 : S, sy = across ? S : 1, w = 1 / (2 * r + 1);
      for (let j = 0; j < S; j++) { let s = 0; const o = j * sy; for (let i = -r; i <= r; i++) s += a[o + (i & mask) * sx];
        for (let i = 0; i < S; i++) { b[o + i * sx] = s * w; s += a[o + ((i + r + 1) & mask) * sx] - a[o + ((i - r) & mask) * sx]; } }
      if (pass === 0) { const t = new Float32Array(n); a = b; b = t; } else { const t = a; a = b; b = t; }
    }
    return a;
  };
  for (let i = 0; i < n; i++) H[i] = rnd();
  const fine = blur(H, 1), broad = blur(H, Math.round(S / 90));
  for (let i = 0; i < n; i++) {
    H[i] = (fine[i] - 0.5) * 5 + (broad[i] - 0.5) * 160;
    const v = 0.86 + (fine[i] - 0.5) * 1.1 + (broad[i] - 0.5) * 6; col[i * 4] = Math.min(255, 156 * v); col[i * 4 + 1] = Math.min(255, 131 * v); col[i * 4 + 2] = Math.min(255, 101 * v); col[i * 4 + 3] = 250;
  }
  for (const [count, r0, r1] of [[46000, 0.005, 0.016], [5200, 0.014, 0.036], [150, 0.034, 0.06]]) for (let k = Math.round(count * (tile / 7) ** 2); k > 0; k--) {
    const cx = rnd() * S, cy = rnd() * S, u = rnd(), r = (r0 + (r1 - r0) * u * u) * per, e = 0.62 + rnd() * 0.38, t = rnd() * 3.1416, c = Math.cos(t), s = Math.sin(t);
    const tone = A3_GRAINS[Math.min(8, (Math.pow(rnd(), 1.5) * 9) | 0)], light = 0.8 + rnd() * 0.34, sunk = rnd() * 0.45, shine = tone[0] > 195 ? 130 : 215, R = Math.ceil(r);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const p = (x * c + y * s) / r, q = (y * c - x * s) / (r * e), d = p * p + q * q; if (d >= 1) continue;
      const dome = Math.pow(1 - d, 0.42), h = r * (dome * 0.95 - sunk), i = ((cy + y) & mask) * S + ((cx + x) & mask);
      if (h <= H[i]) continue;
      H[i] = h; const v = light * (0.74 + 0.26 * dome); col[i * 4] = Math.min(255, tone[0] * v); col[i * 4 + 1] = Math.min(255, tone[1] * v); col[i * 4 + 2] = Math.min(255, tone[2] * v); col[i * 4 + 3] = shine;
    }
  }
  const around = blur(H, Math.round(S / 200)), nrm = new Uint8Array(n * 4), byte = v => Math.max(0, Math.min(255, Math.round(v)));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, gx = (H[y * S + ((x + 1) & mask)] - H[y * S + ((x - 1) & mask)]) / 2, gy = (H[((y + 1) & mask) * S + x] - H[((y - 1) & mask) * S + x]) / 2;
    nrm[i * 4] = byte(127.5 - gx * 64); nrm[i * 4 + 1] = byte(127.5 - gy * 64); nrm[i * 4 + 2] = byte(96 + H[i] * 9 * 293 / per); nrm[i * 4 + 3] = byte(255 * (1 - Math.max(0, Math.min(0.85, (around[i] - H[i]) * 0.13 * 293 / per))));
  }
  const pic = data => { const t = new T.DataTexture(data, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { color: pic(col), shape: pic(nrm) };
}

// Everything but the animals. fine: a computer with room to spare; otherwise fewer grains, a smaller soil picture and no lens.
function a3World(T, renderer, scene, fine) {
  const C = hex => new T.Color(hex).convertSRGBToLinear();
  const U = { a3Nest: { value: new T.Vector3(0, 0, 1) }, a3Focus: { value: new T.Vector2(0, 0) }, a3Ant: { value: new T.Vector3(0, 0, 0) } };
  const dice = a3Random(99), rndTex = new T.DataTexture(Uint8Array.from({ length: 128 * 128 * 4 }, () => dice() * 256), 128, 128, T.RGBAFormat); rndTex.wrapS = rndTex.wrapT = T.RepeatWrapping; rndTex.magFilter = rndTex.minFilter = T.LinearFilter; rndTex.needsUpdate = true; U.a3Rnd = { value: rndTex };
  const TILE = fine ? 4 : 5, soil = a3Soil(T, 1024, TILE), rnd = a3Random(2026), W = { U, soil, grainsOn: 1 };
  const patch = (mat, change, key) => { mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, mat.own || {}); change(sh); }; mat.customProgramCacheKey = () => key; return mat; };
  const swap = (sh, which, pairs) => { for (const [a, b] of pairs) { const at = `#include <${a}>`; if (!sh[which].includes(at)) throw new Error("no " + a); sh[which] = sh[which].replace(at, b); } };

  // ---- the ground: a sheet of rings round the ant, fine near it and coarse far off, and a finer one for the mound
  const sheet = (radii, around) => {
    const pos = [0, 0, 0], idx = [];
    for (const r of radii) for (let k = 0; k < around; k++) pos.push(Math.cos(k / around * 6.2831853) * r, 0, Math.sin(k / around * 6.2831853) * r);
    for (let k = 0; k < around; k++) idx.push(0, 1 + (k + 1) % around, 1 + k);
    for (let i = 0; i + 1 < radii.length; i++) for (let k = 0; k < around; k++) { const a = 1 + i * around + k, b = 1 + i * around + (k + 1) % around; idx.push(a, b, a + around, b, b + around, a + around); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); return g;
  };
  const scent = W.scent = { a3Scent: { value: null }, a3ScentBox: { value: new T.Vector4(0, 0, 1, 1) }, a3ScentOn: { value: 0 } };
  const groundMat = sink => {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, });
    m.extensions = { derivatives: true, shaderTextureLOD: true }; m.own = { a3Alb: { value: soil.color }, a3Nrm: { value: soil.shape }, a3Tile1: { value: TILE }, a3Sink: { value: sink ? 1 : 0 }, ...scent };
    return patch(m, sh => {
      swap(sh, "vertexShader", [["common", `#include <common>\n${A3_GLSL}\nuniform float a3Sink; varying vec3 vG; varying vec3 vGN; varying vec2 vGM;`],
        ["beginnormal_vertex", `vec4 a3P = modelMatrix * vec4(position, 1.0); float a3e = 0.03 + 0.012 * distance(a3P.xz, a3Focus);
  float a3y = a3H(a3P.xz); vec3 objectNormal = normalize(vec3(a3y - a3H(a3P.xz + vec2(a3e, 0.0)), a3e, a3y - a3H(a3P.xz + vec2(0.0, a3e))));
  vG = vec3(a3P.x, a3y, a3P.z); vGN = objectNormal; vGM = vec2(a3NestH(a3P.xz), distance(a3P.xz, a3Nest.xy)) / a3Nest.z;`],
        ["begin_vertex", `vec3 transformed = position; { float r = distance(a3P.xz, a3Nest.xy) / a3Nest.z; a3y -= a3Nest.z * mix(smoothstep(54.5, 56.5, r) * 0.5, (1.0 - smoothstep(50.0, 55.0, r)) * 1.2 + (1.0 - smoothstep(32.0, 42.0, r)) * 8.0, a3Sink); transformed.y = a3y / modelMatrix[1][1]; }`]]);
      swap(sh, "fragmentShader", [["common", `#include <common>\n${A3_NOISE}
uniform sampler2D a3Alb, a3Nrm, a3Scent; uniform vec4 a3ScentBox; uniform float a3ScentOn, a3Tile1; varying vec3 vG; varying vec3 vGN; varying vec2 vGM;
// the repeating soil picture, shifted about from place to place so that the eye finds no pattern
void a3Pick(vec2 uv, vec2 gx, vec2 gy, float k, out vec4 A, out vec4 N) {
  float l = k * 9.0, i = floor(l), f = fract(l); vec2 oa = sin(vec2(3.0, 7.0) * i), ob = sin(vec2(3.0, 7.0) * (i + 1.0));
  vec4 a1 = texture2DGradEXT(a3Alb, uv + oa, gx, gy), a2 = texture2DGradEXT(a3Alb, uv + ob, gx, gy), n1 = texture2DGradEXT(a3Nrm, uv + oa, gx, gy), n2 = texture2DGradEXT(a3Nrm, uv + ob, gx, gy);
  float m = smoothstep(0.35, 0.65, f + 0.7 * (n2.b - n1.b)); A = mix(a1, a2, m); N = mix(n1, n2, m);
}`],
        ["map_fragment", `vec2 gw = vG.xz, gdx = dFdx(gw), gdy = dFdy(gw); float gd = distance(cameraPosition, vG);
  float onMound = smoothstep(0.1, 1.2, vGM.x), k1 = a3N(gw * 0.11); vec4 na = a3N4(gw * 0.021 + 4.0), nb = a3N4(gw * 0.4 + 11.0); float broad = na.x * 0.6 + a3N(gw * 0.067) * 0.4;
  vec4 sA, sN, cA, cN; a3Pick(gw / a3Tile1, gdx / a3Tile1, gdy / a3Tile1, k1, sA, sN);
  float t2 = a3Tile1 * 1.9; a3Pick(gw / t2 + 0.37, gdx / t2, gdy / t2, nb.y * 0.2 + na.y * 0.8, cA, cN);
  float coarse = smoothstep(0.62, 0.8, broad * 0.8 + onMound * 0.3 + (cN.b - sN.b) * 0.6); sA = mix(sA, cA, coarse); sN = mix(sN, cN, coarse);
  float close = 1.0 - smoothstep(0.6, 3.2, gd); vec4 mN = texture2D(a3Nrm, gw / 0.83); sN.xy += (mN.xy - 0.5) * 0.4 * close; sA.rgb *= mix(1.0, 0.8 + 0.42 * mN.b, close);
  vec3 earth = sA.rgb * sA.rgb; vec4 nc = a3N4(gw * 0.0097 + 2.0); float wide = nc.x;
  earth *= mix(0.78, 1.2, nc.y * 0.55 + broad * 0.45); earth *= mix(vec3(1.0), vec3(1.08, 0.96, 0.86), wide);
  earth *= mix(1.0, 0.8, onMound) * (0.86 + 0.28 * nb.x);
  diffuseColor.rgb *= earth;`],
        ["roughnessmap_fragment", `float roughnessFactor = clamp(sA.a + 0.05, 0.4, 1.0);`],
        ["normal_fragment_maps", `normal = normalize((viewMatrix * vec4(normalize(normalize(vGN) + vec3(sN.x - 0.5, 0.0, sN.y - 0.5) * 3.2), 0.0)).xyz);`],
        ["aomap_fragment", `{ float dig = smoothstep(2.7, 3.9, vGM.y), hol = sN.a * dig; reflectedLight.indirectDiffuse *= hol; reflectedLight.indirectSpecular *= hol; reflectedLight.directDiffuse *= mix(0.35, 1.0, sN.a) * dig; reflectedLight.directSpecular *= dig; }`],
        ["tonemapping_fragment", `if (a3ScentOn > 0.5) { vec2 q = (vG.xz - a3ScentBox.xy) / a3ScentBox.zw; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) { vec4 g = texture2D(a3Scent, q); gl_FragColor.rgb += g.rgb * g.a * (0.6 + 0.6 * sN.b); } }\n#include <tonemapping_fragment>`]]);
    }, "a3ground");
  };
  const rings = []; for (let i = 1; i <= 170; i++) rings.push(6 * (Math.exp(i * Math.log(3200 / 6 + 1) / 170) - 1));
  const plain = W.plain = new T.Mesh(sheet(rings, 168), groundMat(true)); plain.receiveShadow = true; plain.frustumCulled = false; scene.add(plain);
  const near = []; for (let r = 0.25; r < 6; r += 0.16) near.push(r); for (let r = 6; r <= 57; r += 0.62) near.push(r);
  const mound = W.mound = new T.Mesh(sheet(near, 170), groundMat(false)); mound.receiveShadow = true; mound.frustumCulled = false; scene.add(mound);

  // ---- things that lie wherever the ant goes: the same field of them, laid out again and again
  const STREWN = `attribute vec3 a3Base; uniform float a3Show, a3Box;`, LIES = `vec2 a3b = a3Base.xy + floor((a3Focus - a3Base.xy) / a3Box + 0.5) * a3Box;
  float a3m = a3NestH(a3b) / a3Nest.z, a3g = a3Show * (1.0 - smoothstep(0.38, 0.49, distance(a3b, a3Focus) / a3Box)) * step(-0.1, a3m) * step(3.0 * a3Nest.z, distance(a3b, a3Nest.xy));`;
  const strewn = (geo, count, box, mat, make) => {
    const mesh = new T.InstancedMesh(geo, mat, count), base = new Float32Array(count * 3), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(), O = new T.Vector3(), S = new T.Vector3();
    for (let i = 0; i < count; i++) { const d = make(i); base[i * 3] = rnd() * box; base[i * 3 + 1] = rnd() * box; base[i * 3 + 2] = d.up; q.setFromEuler(e.set(...d.turn, "YXZ")); m.compose(O, q, S.set(...d.size)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setRGB(d.color[0] / 255, d.color[1] / 255, d.color[2] / 255).convertSRGBToLinear()); }
    geo.setAttribute("a3Base", new T.InstancedBufferAttribute(base, 3));
    const own = { a3Show: { value: 1 }, a3Box: { value: box } }, put = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${A3_GLSL}\n${STREWN}`)
        .replace("#include <project_vertex>", `${LIES}
  vec3 a3w = (instanceMatrix * vec4(transformed, 0.0)).xyz * a3g + vec3(a3b.x, a3H(a3b) + a3Base.z * a3g, a3b.y);
  ${sh.vertexShader.includes("color_vertex") ? "vColor.rgb *= mix(0.4, 1.0, smoothstep(-0.05, 0.5, ((instanceMatrix * vec4(transformed, 0.0)).y + a3Base.z) / length(instanceMatrix[1].xyz)));      // dark where it meets the soil" : ""}
  vec4 mvPosition = viewMatrix * vec4(a3w, 1.0); gl_Position = projectionMatrix * mvPosition;`)
        .replace("#include <worldpos_vertex>", `vec4 worldPosition = vec4(a3w, 1.0);`);
    };
    mat.own = own; patch(mat, put, "a3strewn");
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.own = own; patch(dm, put, "a3strewnd"); mesh.customDepthMaterial = dm;
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
    mesh.show = v => { own.a3Show.value = v; mesh.visible = v > 0.01; };
    return mesh;
  };
  a3ScatterStones();
  // sand and fine gravel, too small to matter to an ant's feet
  W.grains = strewn(a3Ball(T, 2, a3Rocks.shapes[3].far), fine ? 8000 : 2200, fine ? 26 : 17, new T.MeshStandardMaterial({ roughness: 0.8 }), () => {
    const u = rnd(), r = 0.014 + u * u * u * u * 0.075, t = A3_GRAINS[(Math.pow(rnd(), 1.3) * 9) | 0], v = 0.72 + rnd() * 0.36;
    return { up: -r * 0.05, turn: [(rnd() - 0.5) * 0.9, rnd() * 6.3, (rnd() - 0.5) * 0.9], size: [r, r * (0.45 + rnd() * 0.35), r * (0.6 + rnd() * 0.4)], color: t.map(c => c * v) };
  });
  // the dark line where each grain meets the soil: too fine for the sun's shadow, and without it they seem to float
  { const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); g.setAttribute("a3Base", W.grains.geometry.attributes.a3Base);
    const m = new T.MeshBasicMaterial({ color: 0x140c06, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), d = W.grit = new T.InstancedMesh(g, m, W.grains.count);
    m.own = W.grains.material.own; d.instanceMatrix = W.grains.instanceMatrix; d.frustumCulled = false; d.renderOrder = 1; scene.add(d);
    patch(m, sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${A3_GLSL}\n${STREWN}\nvarying vec2 vQ;`).replace("#include <project_vertex>", `${LIES}
  vQ = position.xz; vec2 a3o = a3b + position.xz * length(instanceMatrix[0].xyz) * 1.55 * a3g; vec4 mvPosition = viewMatrix * vec4(a3o.x, a3H(a3o) + 0.004, a3o.y, 1.0); gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vQ;`).replace("#include <color_fragment>", `diffuseColor.a *= 0.8 * (1.0 - smoothstep(0.42, 1.0, length(vQ)));`);
    }, "a3grit");
    const show = W.grains.show; W.grains.show = v => { show(v); d.visible = v > 0.01; }; }
  // bits of dry grass, thinner than the seeds and gray, so that nobody takes them for seeds
  const straw = new T.CylinderGeometry(0.62, 0.3, 1, 7, 5); { const p = straw.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin((p.getY(i) + 0.5) * 3.14) * 2.2); } straw.rotateZ(Math.PI / 2); straw.computeVertexNormals();
  W.straw = strewn(straw, fine ? 150 : 60, 80, new T.MeshStandardMaterial({ roughness: 0.75 }), () => {
    const w = 0.012 + rnd() * 0.02, v = 0.7 + rnd() * 0.35; return { up: 0.05 + w, turn: [0, rnd() * 6.3, (rnd() - 0.5) * 0.12], size: [0.7 + rnd() * 2.6, w, w], color: [150 * v, 132 * v, 100 * v] };
  });

  // ---- stones, in three finenesses by how big each looks from here
  const TONES = [[150, 138, 122], [118, 112, 106], [176, 158, 130], [138, 96, 74], [190, 178, 158], [96, 90, 86], [164, 128, 106], [146, 120, 92]];
  const stoneMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }); stoneMat.own = { a3Nrm: { value: soil.shape } };
  patch(stoneMat, sh => {
    swap(sh, "vertexShader", [["common", `#include <common>\nvarying vec3 vS; varying vec3 vSN; varying vec3 vSeed; varying float vUp;`],
      ["begin_vertex", `vec3 transformed = position; { vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vS = position * sz; vSN = normal / sz; vSeed = fract(instanceMatrix[3].xyz * 0.713); vUp = (position.y + ${a3Num(A3_SUNK)}) * sz.y; }`]]);
    swap(sh, "fragmentShader", [["common", `#include <common>\n${A3_NOISE}\nuniform sampler2D a3Nrm; uniform mat4 a3Turn; varying vec3 vS; varying vec3 vSN; varying vec3 vSeed; varying float vUp;`],
      ["color_fragment", `#include <color_fragment>
  vec3 sq = vS * 0.42 + vSeed, sw = pow(abs(normalize(vSN)), vec3(4.0)); sw /= sw.x + sw.y + sw.z;
  vec4 gx = texture2D(a3Nrm, sq.zy), gy = texture2D(a3Nrm, sq.xz), gz = texture2D(a3Nrm, sq.xy); float grit = dot(sw, vec3(gx.b, gy.b, gz.b));
  vec4 no = a3N4(vS.xz * 2.1 + vSeed.xy * 90.0 + vS.y); float patchy = no.x * 0.6 + no.y * 0.4, band = vSeed.x > 0.62 ? sin((vS.y + 0.25 * vS.x + 0.1 * no.z) * 26.0) * 0.1 : 0.0;
  diffuseColor.rgb *= (0.74 + 0.4 * patchy + band) * (0.72 + 0.62 * grit);
  float low = 1.0 - smoothstep(0.0, 0.28, vUp + 0.12 * (patchy - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.29, 0.20, 0.12), 0.6 * low);`],
      ["normal_fragment_maps", `{ vec2 a = gx.xy - 0.5, b = gy.xy - 0.5, c = gz.xy - 0.5; vec3 g = sw.x * vec3(0.0, a.y, a.x) + sw.y * vec3(b.x, 0.0, b.y) + sw.z * vec3(c.x, c.y, 0.0); normal = normalize(normal + (viewMatrix * vec4(vSeed.z > 2.0 ? -g : g, 0.0)).xyz * 1.7); }`],
      ["aomap_fragment", `{ float hol = mix(0.42, 1.0, smoothstep(0.0, 0.3, vUp)); reflectedLight.indirectDiffuse *= hol; }`]]);
    sh.fragmentShader = sh.fragmentShader.replace("uniform mat4 a3Turn; ", "").replace("vSeed.z > 2.0 ? -g : g", "g");
  }, "a3stone");
  const LOD = [[fine ? 9 : 6, 260], [3, 1500], [1, 5200]], piles = LOD.map(([n, max]) => a3Rocks.shapes.map(s => { const m = new T.InstancedMesh(a3Ball(T, n, s.far), stoneMat, max); m.setColorAt(0, new T.Color()); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }));
  // soft shade where a stone or an ant meets the ground, which the sun's shadow alone does not give
  const shadeGeo = new T.PlaneGeometry(2, 2, 6, 6); shadeGeo.rotateX(-Math.PI / 2);
  const shade = W.shade = new T.InstancedMesh(shadeGeo, new T.MeshBasicMaterial({ color: 0x140c06, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), 2600);
  patch(shade.material, sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${A3_GLSL}\nvarying vec2 vQ;`).replace("#include <project_vertex>", `vQ = position.xz; vec4 a3w = instanceMatrix * vec4(position, 1.0); a3w.y = a3H(a3w.xz) + 0.014; vec4 mvPosition = viewMatrix * a3w; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vQ;`).replace("#include <color_fragment>", `float q = length(vQ); diffuseColor.a *= 0.62 * (1.0 - smoothstep(0.3, 1.0, q));`);
  }, "a3shade");
  shade.frustumCulled = false; shade.renderOrder = 1; scene.add(shade);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), Y = new T.Vector3(0, 1, 0), K = new T.Color();
  let stoneShade = 0;
  W.putShade = (n, x, z, yaw, a, b) => { M.compose(P.set(x, 0, z), Q.setFromAxisAngle(Y, yaw), Z.set(a, 1, b)); shade.setMatrixAt(stoneShade + n, M); };
  W.shadeDone = n => { shade.count = stoneShade + n; shade.instanceMatrix.needsUpdate = true; };
  let lastX = 1e9, lastZ = 1e9, lastD = 0;
  W.lay = (cx, cy, cz, back) => {                                  // which stones to draw, and how finely, seen from here
    const moved = a3Settle(), step = Math.max(1.5, back * 0.15);
    if (!moved && Math.hypot(cx - lastX, cz - lastZ) < step && Math.abs(cy - lastD) < step) return;
    lastX = cx; lastZ = cz; lastD = cy; stoneShade = 0; mow(cx, cy, cz);
    const L = a3Lie, n = LOD.map(() => a3Rocks.shapes.map(() => 0));
    const see = (q, x, z, s) => {
      const d = Math.sqrt((x - cx) ** 2 + (z - cz) ** 2 + (q.y - cy) ** 2) + 0.5, big = q.r * s / d; if (big < 0.0014) return;
      let l = big > 0.035 ? 0 : big > 0.009 ? 1 : 2; while (l < 3 && n[l][q.v] >= LOD[l][1]) l++; if (l > 2) return;
      M.compose(P.set(x, q.y, z), Q.setFromAxisAngle(Y, q.yaw), Z.set(q.a * s, q.c * s, q.b * s)); const at = n[l][q.v]++, t = TONES[(q.tone * 8) | 0], v = 0.8 + q.shade * 0.4;
      piles[l][q.v].setMatrixAt(at, M); piles[l][q.v].setColorAt(at, K.setRGB(t[0] / 255 * v, t[1] / 255 * v, t[2] / 255 * v).convertSRGBToLinear());
      if (big > 0.006 && stoneShade < 2300) { M.compose(P.set(x, 0, z), Q, Z.set(q.a * s * 1.7, 1, q.b * s * 1.7)); shade.setMatrixAt(stoneShade++, M); }
    };
    for (const q of a3Rocks.open) if (!q.off) see(q, q.x, q.z, 1);
    for (const q of a3Rocks.nest) see(q, L.x + q.x * L.s, L.z + q.z * L.s, L.s);
    piles.forEach((row, l) => row.forEach((m, v) => { m.count = n[l][v]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }));
  };

  // ---- grass: the stems near the camera with rounded sheaths, those farther off plain, and the farther the fewer of a bunch
  const blade = (across, up) => {
    const b = new T.PlaneGeometry(1, 1, across, up); b.translate(0, 0.5, 0);
    const p = b.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = 0.42 + 0.62 * Math.pow(y, 0.6); p.setX(i, p.getX(i) * (1 - Math.pow(y, 1.6) * 0.94)); p.setZ(i, y * y * A3_BEND); c[i * 3] = t * (1 + 0.1 * y); c[i * 3 + 1] = t; c[i * 3 + 2] = t * (1 - 0.12 * y); }
    b.setAttribute("color", new T.BufferAttribute(c, 3)); return b;
  };
  const grassMat = veil => patch(new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, vertexColors: true, roughness: 0.7, transparent: veil, depthWrite: !veil }), sh => { swap(sh, "fragmentShader", [["common", `#include <common>
uniform sampler2D a3Rnd; varying vec3 vBl, vAnt; float a3Veil = 1.0;`],
    // A blade that comes between you and the ant you are looking at keeps its size and its place, for it is solid; only the
    // piece of it that would hide the ant is drawn thinly, as if you could see through it (that is the veil, a second
    // drawing of the near blades). One that all but touches the lens is left out.
    ["clipping_planes_fragment", `{ vec3 p = -vViewPosition; float far = length(vAnt), t = max(1e-3, dot(p, vAnt) / far), off = length(p - vAnt * (t / far)) * far / t;
    bool before = far > 1.5 && t < far - 0.4; float clear = smoothstep(0.6, 0.95, off), lens = smoothstep(0.07, 0.13, t / far);
    ${veil ? "if (!before || clear > 0.99) discard; a3Veil = mix(0.3, 1.0, clear) * lens;" : "if (before && (clear <= 0.99 || lens < 0.004 + 0.99 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))))) discard;"} }`], ["color_fragment", `#include <color_fragment>
  diffuseColor.a = a3Veil;
  { float close = 1.0 - smoothstep(5.0, 16.0, length(vViewPosition)), q = texture2D(a3Rnd, vec2(vBl.x * 0.06 + vBl.z, vBl.y * 0.022 + vBl.z)).r, spot = texture2D(a3Rnd, vec2(vBl.x * 0.02 + vBl.z * 3.0, vBl.y * 0.05)).g;      // fine veins along it, streaks and a few brown spots, seen from close by
    diffuseColor.rgb *= 1.0 + close * (0.13 * sin(vBl.x * 58.0) + 0.45 * (q - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.42, 0.32), close * 0.7 * smoothstep(0.74, 0.92, spot)); }`]]); swap(sh, "vertexShader", [["common", `#include <common>
uniform vec3 a3Ant; varying vec3 vBl, vAnt;
float a3Fold(float y) { return mix(2.0, 0.6, smoothstep(0.0, 0.4, y)); }      // a sheath bent half round at the foot, a shallow trough above`],
    ["beginnormal_vertex", `float a3w = length(instanceMatrix[0].xyz), a3h = length(instanceMatrix[2].xyz); vec3 objectNormal = normalize(vec3(2.0 * position.x * a3Fold(position.y) * a3w / a3h, ${a3Num(-2 * A3_BEND)} * position.y, 1.0));`],
    ["begin_vertex", `vec3 transformed = position; vBl = vec3(position.x, position.y * a3h, fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].z * 3.17)); transformed.z -= position.x * position.x * a3Fold(position.y) * a3w / a3h;
  transformed.x *= max(1.0, distance(cameraPosition, instanceMatrix[3].xyz) * 0.0011 / a3w);      // never thinner than the picture can show
  vAnt = (viewMatrix * vec4(a3Ant, 1.0)).xyz;`]]); }, veil ? "a3veil" : "a3grass");
  // near, middling and far: [how finely made, room for how many, out to how far, whether they throw shadows]
  const RANKS = [[4, 10, 6000, 45, true], [1, 5, 14000, 260, true], [1, 3, 30000, 1e9, false]];
  const stems = grassMat(false), ranks = W.grass = RANKS.map(([across, up, max, , cast]) => { const m = new T.InstancedMesh(blade(across, up), stems, max); m.setColorAt(0, new T.Color()); m.count = 0; m.castShadow = cast; m.receiveShadow = cast; m.frustumCulled = false; scene.add(m); return m; });
  const veil = W.veil = new T.InstancedMesh(ranks[0].geometry, grassMat(true), 1); veil.instanceMatrix = ranks[0].instanceMatrix; veil.instanceColor = ranks[0].instanceColor; veil.count = 0; veil.receiveShadow = true; veil.frustumCulled = false; veil.renderOrder = 2; scene.add(veil);
  const mow = (cx, cy, cz) => {
    const G = a3Grass, n = RANKS.map(() => 0);
    for (const t of G.tufts) {
      if (t.off) continue;
      const d = Math.sqrt((t.x - cx) ** 2 + (t.z - cz) ** 2 + cy * cy), k = Math.ceil(t.n * Math.min(1, 190 / d) / (1 + W.level));
      let l = RANKS.findIndex(q => d < q[3] + t.R); while (l < 3 && n[l] + k > RANKS[l][2]) l++; if (l > 2) continue;
      ranks[l].instanceMatrix.array.set(G.place.subarray(t.from * 16, (t.from + k) * 16), n[l] * 16); ranks[l].instanceColor.array.set(G.color.subarray(t.from * 3, (t.from + k) * 3), n[l] * 3); n[l] += k;
      if (!l && stoneShade < 2300) { M.compose(P.set(t.x, 0, t.z), Q.identity(), Z.set(t.R * 1.25, 1, t.R * 1.25)); shade.setMatrixAt(stoneShade++, M); }
    }
    ranks.forEach((m, l) => { m.count = n[l]; m.visible = n[l] > 0; m.instanceMatrix.updateRange.count = n[l] * 16; m.instanceColor.updateRange.count = n[l] * 3; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
    veil.count = n[0]; veil.visible = n[0] > 0;
  };

  // ---- the sky: haze, a little cloud, hills and brush far off
  const skyU = { a3Rnd: U.a3Rnd, sun: { value: new T.Vector3(0.5, 1, 0.3).normalize() }, day: { value: 1 }, warm: { value: 0 } };
  const skyMat = new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${A3_NOISE}
uniform vec3 sun; uniform float day, warm; varying vec3 vD;
void main() {
  vec3 d = normalize(vD); float up = max(d.y, 0.0), s = max(dot(d, sun), 0.0);
  vec3 low = mix(vec3(0.66, 0.76, 0.86), vec3(0.98, 0.70, 0.46), warm * (0.35 + 0.65 * s)), c = mix(low, vec3(0.13, 0.29, 0.62), 1.0 - exp(-up * 2.7));
  c += vec3(1.0, 0.86, 0.66) * (pow(s, 7.0) * 0.16 + pow(s, 90.0) * 0.5 + smoothstep(0.99985, 0.99995, s) * 40.0);
  vec2 q = d.xz / (up + 0.16) * 0.8; float n = a3N(q * 1.3) * 0.5 + a3N(q * 2.9 + 5.0) * 0.28 + a3N(q * 6.1 + 9.0) * 0.14 + a3N(q * 13.0) * 0.08;
  c = mix(c, vec3(1.02, 1.0, 0.97), smoothstep(0.5, 0.78, n) * smoothstep(0.04, 0.3, up) * 0.62);
  vec2 a = normalize(d.xz + 1e-5); float hill = 0.018 + 0.055 * a3N(a * 2.6 + 3.0) + 0.012 * a3N(a * 11.0), brush = 0.004 + 0.034 * a3N(a * 55.0) * a3N(a * 9.0 + 2.0) + 0.006 * a3N(a * 160.0);
  c = mix(c, mix(low, vec3(0.36, 0.42, 0.50), 0.55), 1.0 - smoothstep(hill - 0.002, hill + 0.002, d.y));
  c = mix(c, mix(low, vec3(0.20, 0.21, 0.13), 0.62), 1.0 - smoothstep(brush - 0.002, brush + 0.002, d.y));
  c = mix(c, vec3(0.40, 0.29, 0.18), 1.0 - smoothstep(-0.05, 0.0, d.y));
  gl_FragColor = vec4(mix(vec3(0.006, 0.009, 0.022), c * 1.2, day), 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}` });
  const dome = W.dome = new T.Mesh(new T.SphereGeometry(4600, 32, 20), skyMat); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);
  W.light = (day, sun) => { const warm = 1 - Math.min(1, Math.max(0, (sun.y - 0.12) / 0.5)); skyU.sun.value.copy(sun); skyU.day.value = Math.max(0.03, day); skyU.warm.value = warm; return warm; };

  // ---- the lens: like a photograph taken from this close, sharp at the ant and soft beyond, with the light evened out as film does
  const gl = renderer.getContext(), can = fine && renderer.capabilities.isWebGL2 && !!gl.getExtension("EXT_color_buffer_float");
  W.fancy = can;
  if (can) {
    const rt = new T.WebGLMultisampleRenderTarget(4, 4, { format: T.RGBAFormat, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); rt.samples = 4;
    rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const pu = { pic: { value: rt.texture }, depth: { value: rt.depthTexture }, size: { value: new T.Vector2(4, 4) }, near: { value: 0.1 }, far: { value: 6000 }, focus: { value: 5 }, soft: { value: 0 }, expo: { value: 1 } };
    const post = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: pu, depthTest: false, depthWrite: false, vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `uniform sampler2D pic, depth; uniform vec2 size; uniform float near, far, focus, soft, expo; varying vec2 vU;
float dist(vec2 u) { float z = texture2DLodEXT(depth, u, 0.0).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
float circle(float d) { return min(soft * 1.6, soft * abs(d - focus) / d); }
vec3 film(vec3 c) { c *= expo / 0.6; c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
void main() {
  vec3 c = min(texture2D(pic, vU).rgb, vec3(12.0));
  if (soft > 0.6) {
    float d0 = dist(vU), c0 = circle(d0), tot = 1.0, r = 0.7, a = 0.0, top = soft * 1.6;
    for (int i = 0; i < 48; i++) { if (r > top) break; a += 2.39996; vec2 u = vU + vec2(cos(a), sin(a)) * r / size; vec3 s = min(texture2DLodEXT(pic, u, 0.0).rgb, vec3(12.0)); float d = dist(u), k = circle(d); if (d > d0) k = min(k, c0 * 2.0);
      c += mix(c / tot, s, smoothstep(r - 0.5, r + 0.5, k)); tot += 1.0; r += 1.25 / r; }
    c /= tot;
  }
  vec2 e = vU - 0.5; c *= 1.0 - 0.32 * dot(e, e);
  c = film(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(0.41666)) - 0.055, step(0.0031308, c));
  gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(41.7, 289.3))) * 9137.31) - 0.5) / 255.0, 1.0);
}` })); post.frustumCulled = false;
    const ps = new T.Scene(), pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sz = new T.Vector2(); ps.add(post);
    W.render = (camera, focus, soft, expo) => {
      renderer.getDrawingBufferSize(sz); if (sz.x !== pu.size.value.x || sz.y !== pu.size.value.y) { rt.setSize(sz.x, sz.y); pu.size.value.copy(sz); }
      pu.near.value = camera.near; pu.far.value = camera.far; pu.focus.value = focus; pu.soft.value = W.level ? 0 : soft * sz.y / 900; pu.expo.value = expo;
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(ps, pc);
    };
  } else {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    W.render = (camera, focus, soft, expo) => { renderer.toneMappingExposure = expo; renderer.render(scene, camera); };
  }
  // a computer that cannot keep up is given less to draw: first no lens and half the sand, then no sand at all
  W.level = 0;
  W.easier = () => { if (W.level > 1) return false; W.level++; renderer.setPixelRatio(1); for (const m of [W.grains, W.grit, W.straw]) m.count = W.level > 1 ? 0 : m.count >> 1; return true; };
  // an ant's underside is near the ground, which keeps the light of the sky from it
  // Its shine is the sky's: the pale horizon and the blue above, and the soil from below.
  W.under = mat => patch(mat, sh => { sh.uniforms.a3Day = skyU.day; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float a3Day;").replace("#include <aomap_fragment>", `{ vec3 upV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; float up = 0.5 + 0.5 * dot(normal, upV), hol = mix(0.22, 1.0, smoothstep(0.0, 0.8, up));
  float nv = max(0.0, dot(normal, geometry.viewDir)), ry = dot(reflect(-geometry.viewDir, normal), upV), soft = 0.25 + roughness; vec3 sky = mix(vec3(0.30, 0.22, 0.15), mix(vec3(0.85, 0.92, 1.0), vec3(0.30, 0.45, 0.80), smoothstep(0.1, 1.0, ry)), smoothstep(-soft, soft, ry));
  reflectedLight.indirectDiffuse *= hol; reflectedLight.indirectSpecular += sky * a3Day * hol * (0.04 + (1.0 - roughness) * 0.55 * pow(1.0 - nv, 5.0)); }`); }, "a3under");
  return W;
}
