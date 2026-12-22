// ---------- A RED HARVESTER ANT IN 3D, close up ----------
// The ant drawn for Be an ant when it is near the camera. Farther off the ants stay the seven rounded parts of
// harvester-3d.js, which cost little and look the same at that size. This one is a few thousand triangles, in four
// shapes that every near ant shares (head, trunk, gaster, and one piece of leg used over and over), so a hundred
// ants close up still take a handful of draws.
// Units are those of the ant drawing in harvester-3d.js: x forward, y up from the ant's middle, z to its right. One
// unit is A3.M = 0.23 cm, so 1 mm is 0.435 units. The ant is 10 mm long, as workers usually are (AntWiki).
// It needs three.js (T), so it is built when the 3D view first opens. tools/ant-model.html shows it from four sides.
//
// Sizes are the middle of the ranges AntWiki gives for P. barbatus workers, in mm: head width 2.38 (2.05 to 2.70),
// head length 2.20 (1.98 to 2.43), so the head is broader than long; Weber's length of the mesosoma 2.56; scape 1.52;
// eye 0.48 long and 0.28 wide; petiole 0.55 long and 0.58 wide; postpetiole 0.53 long. The gaster is what is left of
// the 10 mm; its width is a guess, broader than long in its first segment as the barbatus group is described.
// Shapes follow the species keys and descriptions: Creighton 1950, Olsen 1934, Wheeler 1902, Taber et al. 1987,
// and Cole 1968 as quoted by Francke & Merickel 1981. Read for this by Claude, 14 December 2026; AntWiki was
// read only through search results, so its figures are as quoted there.

// The worker, part by part. Each is a run of cross-sections along the body: [x, y, half width, half height above,
// half height below, squareness (2 is round, higher is squarer)].
const HARV_BODY = {
  head: [
    // Broader than long (1.03 by 0.96 units), the sides nearly straight; the back of the head concave in the middle
    // (Olsen 1934), so the middle of its back edge is a little forward of the corners. Flattened top to bottom.
    [0.87, 0.09, 0.00, 0.00, 0.00, 2],
    [0.855, 0.09, 0.30, 0.20, 0.18, 3],
    [0.84, 0.09, 0.46, 0.26, 0.23, 3.6],
    [0.92, 0.09, 0.51, 0.31, 0.27, 3.6],
    [1.10, 0.09, 0.52, 0.33, 0.29, 3.4],
    [1.35, 0.08, 0.515, 0.33, 0.28, 3.2],
    [1.55, 0.07, 0.49, 0.30, 0.26, 3.0],
    [1.68, 0.06, 0.44, 0.25, 0.22, 2.8],
    [1.76, 0.05, 0.34, 0.17, 0.16, 2.6],
    [1.80, 0.05, 0.18, 0.09, 0.09, 2.4],
    [1.81, 0.05, 0.00, 0.00, 0.00, 2],
  ],
  // its sculpture: fine, close-set ridges running lengthwise, nearly straight and parallel (Creighton 1950)
  headRidges: 20,
  trunk: [
    // The mesosoma, one piece, 1.11 units long: the pronotum a rounded hump, a dip at the metanotal groove, then the
    // propodeum, its back somewhat flat in profile (Creighton 1950).
    [0.80, 0.05, 0.00, 0.00, 0.00, 2],
    [0.78, 0.05, 0.12, 0.10, 0.10, 2],
    [0.70, 0.07, 0.28, 0.26, 0.20, 2.4],
    [0.56, 0.08, 0.36, 0.35, 0.24, 2.4],
    [0.40, 0.07, 0.35, 0.35, 0.25, 2.4],
    [0.24, 0.04, 0.29, 0.30, 0.25, 2.3],
    [0.10, 0.01, 0.24, 0.25, 0.24, 2.2],
    [0.00, -0.01, 0.22, 0.20, 0.23, 2.2],
    [-0.10, 0.00, 0.24, 0.24, 0.23, 2.3],
    [-0.24, -0.02, 0.24, 0.23, 0.22, 2.3],
    [-0.33, -0.05, 0.19, 0.17, 0.18, 2.2],
    [-0.37, -0.07, 0.08, 0.08, 0.08, 2],
    [-0.38, -0.07, 0.00, 0.00, 0.00, 2],
  ],
  // even ridges running across the propodeum and mesonotum (Creighton 1950): [every so many units, from x, to x]
  trunkRidges: [0.045, -0.36, 0.3],
  // the two spines of the propodeum, long, thickened and pointing up (Creighton 1950; Taber's key):
  // [base x, base y, base half-apart, tip x, tip y, tip half-apart, base radius]
  spine: [-0.18, 0.16, 0.12, -0.3, 0.5, 0.17, 0.06],
  petiole: [
    // The first knob of the waist, 0.24 long and 0.25 wide: a stalk in front, then a node rising to a rounded top.
    [-0.36, -0.08, 0.00, 0.00, 0.00, 2],
    [-0.37, -0.08, 0.06, 0.06, 0.06, 2],
    [-0.44, -0.08, 0.065, 0.065, 0.06, 2],
    [-0.49, -0.04, 0.11, 0.14, 0.07, 2.2],
    [-0.54, 0.01, 0.125, 0.20, 0.08, 2.2],
    [-0.59, -0.02, 0.11, 0.15, 0.08, 2.2],
    [-0.62, -0.07, 0.06, 0.07, 0.07, 2],
    [-0.63, -0.08, 0.00, 0.00, 0.00, 2],
  ],
  // a strong, rounded tooth under the petiole's stalk (Taber's key): [x, length]
  petioleTooth: [-0.42, 0.07],
  postpetiole: [
    // The second knob, 0.23 long, lower and broader than the first (its width is a guess: AntWiki's range is garbled).
    [-0.61, -0.08, 0.00, 0.00, 0.00, 2],
    [-0.63, -0.08, 0.08, 0.07, 0.07, 2],
    [-0.69, -0.05, 0.15, 0.15, 0.10, 2.2],
    [-0.76, -0.05, 0.165, 0.16, 0.11, 2.2],
    [-0.83, -0.07, 0.12, 0.11, 0.09, 2.1],
    [-0.86, -0.08, 0.00, 0.00, 0.00, 2],
  ],
  gaster: [
    // Oval, 1.5 units long; smooth and shining is a guess (no description of its sculpture was found).
    [-0.80, -0.07, 0.00, 0.00, 0.00, 2],
    [-0.82, -0.07, 0.20, 0.16, 0.16, 2],
    [-0.90, -0.05, 0.42, 0.33, 0.31, 2],
    [-1.06, -0.03, 0.55, 0.41, 0.38, 2],
    [-1.28, -0.03, 0.57, 0.43, 0.39, 2],
    [-1.55, -0.05, 0.54, 0.40, 0.36, 2],
    [-1.85, -0.09, 0.43, 0.33, 0.30, 2],
    [-2.10, -0.13, 0.23, 0.17, 0.16, 2],
    [-2.30, -0.16, 0.00, 0.00, 0.00, 2],
  ],
  // eyes: small, weakly convex, not standing out past the sides of the head (barbatus group):
  // [x, y, out to the side, length, height, depth]
  eye: [1.36, 0.15, 0.485, 0.21, 0.13, 0.06],
  // mandibles, with seven teeth (Cole 1968, via Francke & Merickel 1981): [hinge x, hinge out to the side, length, width at the hinge, teeth]
  mandible: [1.70, 0.41, 0.52, 0.27, 7],
  // the psammophore: long hairs along each side of the underside of the head, long at the back and short near the
  // mandibles, slanting inward (Creighton 1950, for the genus). Their color is a guess. [first x, last x, hairs a side, longest, shortest]
  beard: [0.95, 1.66, 8, 0.3, 0.1],
  // where the legs join the mesosoma, under it: [x, out to the side] for front, middle and hind legs
  hips: [[0.56, 0.16], [0.22, 0.19], [-0.08, 0.17]],
  // the antennae: twelve segments (genus). The scape is 1.52 mm; the funiculus, thickening toward its tip with no
  // sharp club, is taken as 1.3 times the scape, which is a guess. [socket x, socket y, socket out, scape, funiculus]
  antenna: [1.62, 0.14, 0.17, 0.66, 0.86],
  // how far ahead of its middle it holds a seed, in its mandibles
  hold: 2.3,
};
// Uniformly rust-red (Creighton 1950); the dark eyes and mandible edges, and the pale hairs, are from photographs in general use.
const HARV_COLORS = { body: 0x6c2713, eye: 0x0b0807, mandible: 0x3a140a, hair: 0xcdb48a };

// A leg, from where it joins the body to where its foot is, in four pieces: coxa, femur, tibia and tarsus. hip and
// foot are [x, y, z] in the ant's own units (y = -0.95 is the ground); lift raises the knee as the foot swings.
// Returns [from, to, radius at the start, a joint at the end?] for each piece.
function harvLeg(i, side, hip, foot, lift) {
  const fwd = [0.14, 0.02, -0.1][i], tars = [0.5, 0.55, 0.62][i];
  const cx = [hip[0] + fwd, hip[1] - 0.2, hip[2] + 0.14 * side];                  // the coxa, short and thick, hanging down and out
  const hx = foot[0] - cx[0], hz = foot[2] - cx[2], hl = Math.hypot(hx, hz) || 1;
  const knee = [cx[0] + hx * 0.42, 0.16 + lift * 0.3, cx[2] + hz * 0.42];          // the femur rises to the knee, about level with the back
  const tb = [foot[0] - hx / hl * tars, foot[1] + 0.07 + lift * 0.2, foot[2] - hz / hl * tars];   // the tibia comes down to the ground
  return [[hip, cx, 0.085, 1], [cx, knee, 0.07, 1], [knee, tb, 0.048, 1], [tb, foot, 0.03, 0]];
}
// An antenna: the scape from its socket toward `elbow`, then the funiculus toward `tip`, each its own length whatever
// the points asked for, so the antenna never stretches. dy lowers it with the head.
function harvAntenna(side, elbow, tip, dy = 0) {
  const [ax, ay, ao, sl, fl] = HARV_BODY.antenna, base = [ax, ay + dy, ao * side];
  const toward = (from, to, len) => { const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], n = Math.hypot(...d) || 1; return d.map((v, k) => from[k] + v / n * len); };
  const e = toward(base, elbow, sl), t = toward(e, tip, fl), club = toward(e, tip, fl * 0.66);
  return [[base, e, 0.042, 1], [e, club, 0.03, 0], [club, t, 0.04, 0]];
}

function a3HarvesterModel(T) {
  const C = h => new T.Color(h).convertSRGBToLinear();          // the page draws in sRGB, as harvester-3d.js does
  // rows in between the given ones, on smooth curves, so the outline is not faceted
  function smooth(rows, k) {
    const out = [], n = rows.length, at = i => rows[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) {
      const t = j / k, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const pole = r => r[2] === 0, cap = i === 0 && pole(p1) ? Math.sqrt(t * (2 - t)) : i === n - 2 && pole(p2) ? Math.sqrt(1 - t * t) : null;
      out.push(p1.map((_, c) => {
        if (c === 5) return p1[c] + (p2[c] - p1[c]) * t;
        if (cap !== null) return c >= 2 ? (pole(p1) ? p2[c] : p1[c]) * cap : p1[c] + (p2[c] - p1[c]) * t;   // ends rounded, not pointed
        const v = 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t * t * t);
        return c >= 2 ? Math.max(0, v) : v;
      }));
    }
    out.push(rows[n - 1]);
    return out;
  }
  // A part from its cross-sections, as an indexed geometry with a color for every corner. Fine ridges are not built
  // into the shape (they would need far more triangles) but shaded by the texture of grooves below, through its uv:
  // around: so many ridges running lengthwise, round the part; along: [every so many units, from x, to x], ridges
  // running across it. Each ring starts and ends underneath, where its seam is out of sight.
  function loft(rows, color, n = 28, { sub = 2, around = 0, along = null } = {}) {
    rows = smooth(rows, sub);
    const pos = [], col = [], uv = [], idx = [], ring = rows.length, m = n + 1;
    for (let r = 0; r < ring; r++) {
      const [x, y, w, hu, hd, p] = rows[r];
      for (let i = 0; i <= n; i++) {
        const t = i / n * Math.PI * 2 - Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
        const z = Math.sign(c) * Math.abs(c) ** (2 / p) * w, yy = Math.sign(s) * Math.abs(s) ** (2 / p) * (s > 0 ? hu : hd);
        pos.push(x, y + yy, z); col.push(color.r, color.g, color.b);
        const top = s > 0.05;                                            // ridges only on the top and upper sides
        uv.push(around && top ? i / n * around : along && top && x > along[1] && x < along[2] ? x / along[0] : 0, 0);
      }
    }
    const outward = rows[ring - 1][0] > rows[0][0];               // a part may be given from back to front or from front to back: either way its faces look outward
    for (let r = 0; r < ring - 1; r++) for (let i = 0; i < n; i++) {
      const a = r * m + i, b = a + 1, c2 = a + m, d = b + m;
      if (outward) idx.push(a, c2, b, b, c2, d); else idx.push(a, b, c2, b, d, c2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // the seam: the two copies of each ring's first corner get the same normal
    const N = g.attributes.normal;
    for (let r = 0; r < ring; r++) { const a = r * m, b = a + n; const nx = N.getX(a) + N.getX(b), ny = N.getY(a) + N.getY(b), nz = N.getZ(a) + N.getZ(b), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(a, nx / l, ny / l, nz / l); N.setXYZ(b, nx / l, ny / l, nz / l); }
    return g;
  }
  // color every corner of a geometry one color, and make sure it has an index
  function paint(g, color) {
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(n * 2), 2));     // no ridges: the texture's flat corner
    if (!g.index) g.setIndex([...Array(n).keys()]);
    return g;
  }
  // several geometries as one (each with position, normal, color and an index)
  function merge(parts) {
    let nv = 0, ni = 0;
    for (const g of parts) { nv += g.attributes.position.count; ni += g.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Cc = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const g of parts) {
      P.set(g.attributes.position.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); Cc.set(g.attributes.color.array, ov * 3); U.set(g.attributes.uv.array, ov * 2);
      const gi = g.index.array; for (let i = 0; i < gi.length; i++) I[oi + i] = gi[i] + ov;
      ov += g.attributes.position.count; oi += gi.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("color", new T.BufferAttribute(Cc, 3));
    g.setAttribute("uv", new T.BufferAttribute(U, 2));
    g.setIndex(new T.BufferAttribute(I, 1));
    return g;
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  // a tapered rod from a to b (Vector3s), base radius r0, tip radius r1
  function rod(a, b, r0, r1, color, sides = 8) {
    const g = new T.CylinderGeometry(r1, r0, 1, sides, 1, false);
    g.translate(0, 0.5, 0);
    const d = new T.Vector3().subVectors(b, a), len = d.length();
    g.scale(1, len, 1);
    g.applyMatrix4(new T.Matrix4().compose(a, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
    return paint(g, color);
  }

  // ---- the head ----
  const B = HARV_BODY, body = C(HARV_COLORS.body);
  const headParts = [loft(B.head, body, 48, { sub: 2, around: B.headRidges })];
  // the eyes, set into the sides
  const [ex, ey, eo, el, eh, ed] = B.eye;
  for (const s of [-1, 1]) {
    const e = new T.SphereGeometry(1, 10, 7); e.scale(el / 2, eh / 2, ed);
    e.translate(ex, ey, eo * s);
    headParts.push(paint(e, C(HARV_COLORS.eye)));
  }
  // The mandibles: flat triangular blades hinged at the front corners of the head, closing in front of it, each with
  // its row of teeth along the edge that meets the other. Drawn as a shape in (forward, out to the side), laid flat.
  const [mx, mo, ml, mw, teeth] = B.mandible;
  for (const s of [-1, 1]) {
    const sh = new T.Shape(), inner = mo - mw, tipX = ml, tipZ = -0.03;
    sh.moveTo(0, mo);                                                        // the hinge, outer corner
    sh.quadraticCurveTo(ml * 0.62, mo * 0.98, tipX, tipZ);                   // the outer edge, curving in to the tip
    const bx = ml * 0.16, bz = inner;                                        // the basal corner, near the hinge
    for (let k = 1; k <= teeth; k++) {                                       // back from the tip along the biting edge
      const f = k / teeth, x = tipX + (bx - tipX) * f, z = tipZ + (bz - tipZ) * f, d = 0.04 * (1 - f * 0.4);
      sh.lineTo(x + (tipX - bx) / teeth * 0.5 - d * 0.2, z + d);              // a notch
      sh.lineTo(x, z);                                                       // and the next tooth's point
    }
    sh.lineTo(0, inner); sh.lineTo(0, mo);
    const g = new T.ExtrudeGeometry(sh, { depth: 0.075, bevelEnabled: false, curveSegments: 6 });
    // (forward, side, thickness) -> (x, -y, z): turned a quarter round x, so it lies flat; mirrored for the left one
    const m = new T.Matrix4().makeRotationX(Math.PI / 2);
    if (s < 0) m.premultiply(new T.Matrix4().makeScale(1, 1, -1));
    m.premultiply(new T.Matrix4().makeTranslation(mx, -0.01, 0));
    g.applyMatrix4(m);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    if (s < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
    g.computeVertexNormals();
    headParts.push(paint(g, C(HARV_COLORS.mandible)));
  }
  // the clypeus, a low shield in front between the mandibles' hinges, its side lobes reaching a little further forward
  const cl = new T.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2); cl.scale(0.08, 0.05, 0.3);
  { const q = cl.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + 0.03 * (q.getZ(i) / 0.3) ** 2); cl.computeVertexNormals(); }
  cl.translate(1.73, 0.1, 0); headParts.push(paint(cl, body));
  // the psammophore: hairs along each side under the head, long at the back, short in front, slanting inward
  const [bx0, bx1, nb, blong, bshort] = B.beard, hair = C(HARV_COLORS.hair);
  for (const s of [-1, 1]) for (let k = 0; k < nb; k++) {
    const f = k / (nb - 1), x = bx0 + (bx1 - bx0) * f, len = blong + (bshort - blong) * f, z = (0.4 - 0.08 * f) * s, y0 = -0.17;
    const a = V(x, y0, z), mid = V(x + 0.01, y0 - len * 0.6, z * (1 - len * 0.6)), tip = V(x + 0.05, y0 - len, z * (1 - len * 1.3));
    headParts.push(rod(a, mid, 0.013, 0.011, hair, 3), rod(mid, tip, 0.011, 0.006, hair, 3));
  }
  const head = merge(headParts);

  // ---- the trunk: mesosoma, its spines, and the two knobs of the waist ----
  const trunkParts = [loft(B.trunk, body, 24, { sub: 2, along: B.trunkRidges }), loft(B.petiole, body, 18), loft(B.postpetiole, body, 20)];
  const [sx0, sy0, so0, sx1, sy1, so1, sr] = B.spine;
  for (const s of [-1, 1]) trunkParts.push(rod(V(sx0, sy0, so0 * s), V(sx1, sy1, so1 * s), sr, 0.014, body, 7));
  const [tx, tl] = B.petioleTooth;
  trunkParts.push(rod(V(tx, -0.1, 0), V(tx + 0.02, -0.1 - tl, 0), 0.04, 0.012, body, 6));
  const trunk = merge(trunkParts);

  // ---- the gaster, with its own, glossier, material ----
  const gaster = loft(B.gaster, body, 28, { sub: 2 });

  // ---- one piece of leg or antenna: a tapered rod from y = 0 to y = 1, stretched and turned into place for each use;
  // and a joint, a small ball where two pieces meet ----
  const limb = new T.CylinderGeometry(0.78, 1, 1, 8, 1, false); limb.translate(0, 0.5, 0);
  const joint = new T.SphereGeometry(1, 8, 5);
  // the grooves between ridges, as a normal map: one ridge for each step of 1 in u, flat at u = 0
  const W = 32, px = new Uint8Array(W * 4);
  for (let i = 0; i < W; i++) {
    const u = i / W, slope = Math.sin(u * Math.PI * 2) * 0.9, l = Math.hypot(slope, 1);
    px.set([Math.round((slope / l * 0.5 + 0.5) * 255), 128, Math.round((1 / l * 0.5 + 0.5) * 255), 255], i * 4);
  }
  const grooves = new T.DataTexture(px, W, 1, T.RGBAFormat);
  grooves.wrapS = grooves.wrapT = T.RepeatWrapping; grooves.magFilter = T.LinearFilter; grooves.minFilter = T.LinearFilter; grooves.needsUpdate = true;
  return { head, trunk, gaster, limb, joint, grooves, triangles: [head, trunk, gaster].reduce((t, g) => t + g.index.count / 3, 0) };
}
