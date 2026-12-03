// ---- Life size ----
// On the map every ant is drawn about twenty times too large for the ground it walks on, or it could not be seen:
// twelve meters of ground in a picture a thousand pixels wide leaves a real ant less than a pixel. This view keeps the
// ants true to the ground instead, and lets the picture be brought closer and moved about. Nothing the ants do
// changes: it is the same colony through a camera (hCam, in harvester-page.js), and every place on the page that turns
// meters into a place in the picture goes through that camera, so the tools, the names and the rings follow it.
// Ken, 2 December 2026: "let's add an option to explore life size with zoom and pan".
//
// What is true to scale here: the ants, the seeds, the mound, the entrance, the sticks of debris, and how fast an ant
// covers the ground. What is only for show: the grain of the soil and the gravel, which are made up at each closeness.
const H_BODY_PX = 108;        // an ant's body, front of the head to the tip of the gaster, in a 200-pixel tile of the harvester sheet (tools/extract_harvester.py)
const hAntLen = () => hWorld().p.antLength;
const hLifeSize = () => hAntLen() * hK() / (H_BODY_PX * SPRITE_K);                                  // the "Ant size" at which a body is as long on this ground as a real one
const hLifeZ0 = () => H_BODY_PX * SPRITE_K * (hCam.mapSize || 0.4) / (hAntLen() * colony.ppm);    // how close the picture must come for an ant to look as large as it does on the map
const hLifeZMax = () => Math.max(hLifeZ0() * 1.5, 96 / (hAntLen() * colony.ppm));                 // closest: an ant about a hundred pixels long
const hLifeOn = () => colony.kind === "harvester" && hCam.life;
// the camera never shows anything beyond the edge of the ground
function hCamClamp() {
  const c = colony, w = c.world;
  if (!c.ppm || !c.W) return;
  hCam.z = Math.max(1, Math.min(hLifeZMax(), hCam.z));
  const mx = Math.max(0, w.w / 2 - c.W / (2 * hK())), my = Math.max(0, w.h / 2 - c.H / (2 * hK()));
  hCam.x = Math.max(-mx, Math.min(mx, hCam.x)); hCam.y = Math.max(-my, Math.min(my, hCam.y));
}
// called when the picture changes size (hFit goes on to put everything in its new place)
function hCamFit() { if (!hCam.life) return; hCamClamp(); colony.sizeMul = hLifeSize(); }
// and when the camera has been moved or brought closer
function hCamMoved() {
  if (!hLifeOn() || !colony.W) return;
  hCamClamp(); colony.sizeMul = hLifeSize(); colony.fit++;
  hSync(); hLifeShow();
}
// bring the picture closer or take it back, keeping the place under (px, py) where it is
function hZoomAt(px, py, by) {
  if (!hLifeOn()) return;
  if (hCam.follow) { px = colony.W / 2; py = colony.H / 2; }
  const wx = hMX(px), wy = hMY(py);
  hCam.z = Math.max(1, Math.min(hLifeZMax(), hCam.z * by));
  hCam.x = wx - (px - colony.W / 2) / hK(); hCam.y = wy - (colony.H / 2 - py) / hK();
  hCamMoved();
}
const hZoomBy = by => hZoomAt(colony.W / 2, colony.H / 2, by);
function hPanBy(dx, dy) { if (!hLifeOn()) return; hCam.follow = null; hCam.x += dx / hK(); hCam.y -= dy / hK(); hCamMoved(); }
function hLookAt(x, y, z) { if (!hLifeOn()) return; hCam.follow = null; hCam.x = x; hCam.y = y; if (z) hCam.z = z; hCamMoved(); }

const hMeters = m => m >= 0.995 ? (m >= 9.95 ? Math.round(m) : +m.toFixed(1)) + " m" : m >= 0.0095 ? Math.round(m * 100) + " cm" : Math.round(m * 1000) + " mm";
const H_LIFE_TIP = "The ants are now as small as they really are on this ground. Drag to move, pinch or roll the wheel to come closer, tap an ant to follow it.";
// Life size on or off. Coming in, the picture closes on the nest until an ant is as large as it was on the map: the
// ants stay as they were and the ground grows to their scale. The clock is slowed to twice real time, as it is beside
// one ant, because at ten times real time an ant crosses the picture in a second or two; the map gets its speed back.
function hLife(on) {
  on = !!on;
  if (colony.kind !== "harvester" || on === hCam.life || labBusy || !colony.W) return;
  hCam.follow = null;
  if (on) {
    hCam.mapSize = colony.sizeMul; hCam.life = true;
    hCam.z = hLifeZ0(); hCam.x = hCam.y = 0;
    hCam.toolWas = tool; setTool("look");
    hCam.speedWas = hSpeed > 2 ? hSpeed : 0;
    if (hCam.speedWas) { hSpeed = 2; hShowSpeed(); }
  } else {
    hCam.life = false; hCam.z = 1; hCam.x = hCam.y = 0;
    colony.sizeMul = hCam.mapSize || 0.4;
    if (tool === "look") setTool(hCam.toolWas && hCam.toolWas !== "look" ? hCam.toolWas : "crumb");
    if (hCam.speedWas && hSpeed === 2) { hSpeed = hCam.speedWas; hShowSpeed(); }
    hCam.speedWas = 0;
  }
  world.classList.toggle("life", on);
  $("view-colony").classList.toggle("life-view", on);
  $("n-size").disabled = on; $("n-size").title = on ? "At life size the ants are as large as the ground makes them." : "";
  $("o-size").textContent = on ? "life size" : colony.sizeMul.toFixed(2).replace(/0$/, "") + "×";
  if (!on) $("n-size").value = colony.sizeMul;
  hBgKey = ""; hSlow.kind = null;
  if (on) hCamMoved(); else { colony.fit++; hSync(); }
  hLifeShow(); showView(); setCursor();
  if (!on) $("tip").textContent = restTip();       // coming in, setView says what this is once the tool has had its say
}

// ---- the ground, close up ----
// The map's ground is one picture the size of the page. Brought twenty times closer it is a blur, so finer ground is
// laid over it as the camera comes in: the same repeating tile at three sizes, fixed to the ground so that it moves
// with it. The nest is drawn at its true size: a mound of gravel a meter across and an entrance a few centimeters wide.
let hBg = null, hBgKey = "", hBare = null, hBareKey = "", hTile = null, hGravel = null, hGravel2 = null, hScr = null;
// Gravel for the mound, on a tile that stands for 12 cm of ground. One tile is a thin scatter that covers about half
// the soil and the other is thick: the field found 40 to 100% of a mound covered (moundCover). The size of a pebble,
// 2 to 5 mm, is a guess: no measurement was found.
function hGravelTile(seed, count) {
  const n = 512, c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d"), R = rng(seed);
  const stone = () => { const t = R(); return t < 0.6 ? [166 + R() * 52, 0.88, 0.7] : t < 0.8 ? [148 + R() * 54, 0.96, 0.9] : t < 0.92 ? [140 + R() * 42, 0.78, 0.6] : t < 0.97 ? [220 + R() * 26, 0.97, 0.9] : [84 + R() * 32, 0.92, 0.84]; };   // tan, gray, reddish, a few of pale quartz, a few dark
  for (let i = 0; i < count; i++) {
    const x = R() * n, y = R() * n, r = 3.4 + 7 * R() * R(), flat = 0.62 + R() * 0.34, a = R() * Math.PI, [tone, gk, bk] = stone();
    const pts = []; for (let j = 0; j < 8; j++) pts.push(0.8 + R() * 0.34);
    const ca = Math.cos(a), sa = Math.sin(a), turn = (px, py) => [px * ca + py * sa, -px * sa + py * ca];      // the light falls the same way on every pebble, however it lies
    const [sx, sy] = turn(1.1, 1.5), [lx, ly] = turn(-r * 0.22, -r * 0.26);
    const shape = (ox, oy, by) => {
      g.beginPath();
      for (let j = 0; j <= 8; j++) {
        const u = pts[j % 8] * r * by, v = pts[(j + 1) % 8] * r * by, t0 = j / 8 * 2 * Math.PI, t1 = (j + 1) / 8 * 2 * Math.PI;
        const x0 = Math.cos(t0) * u, y0 = Math.sin(t0) * u * flat, x1 = Math.cos(t1) * v, y1 = Math.sin(t1) * v * flat;
        if (!j) g.moveTo(ox + (x0 + x1) / 2, oy + (y0 + y1) / 2); else g.quadraticCurveTo(ox + x0, oy + y0, ox + (x0 + x1) / 2, oy + (y0 + y1) / 2);
      }
      g.fill();
    };
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      if (x + dx < -14 || x + dx > n + 14 || y + dy < -14 || y + dy > n + 14) continue;
      g.save(); g.translate(x + dx, y + dy); g.rotate(a);
      g.fillStyle = "rgba(38,26,14,0.36)"; shape(sx, sy, 1.03);
      g.fillStyle = `rgb(${tone | 0},${tone * gk | 0},${tone * bk | 0})`; shape(0, 0, 1);
      g.fillStyle = "rgba(255,250,238,0.13)"; shape(lx, ly, 0.55);
      g.restore();
    }
  }
  return c;
}
function hLifeGround(g) {
  const c = colony, w = c.world, k = hK(), z = hCam.z;
  const key = [c.W, c.H, DPR, z, hCam.x, hCam.y, groundSeed, w.p.moundEdge, w.p.entranceWide].join();
  if (!hBg) hBg = document.createElement("canvas");
  if (key !== hBgKey || hBg.width !== world.width || hBg.height !== world.height) {
    hBgKey = key;
    if (hBg.width !== world.width || hBg.height !== world.height) { hBg.width = world.width; hBg.height = world.height; }
    const bareKey = [c.W, c.H, groundSeed].join();
    if (!hBare || hBareKey !== bareKey) { hBare = makeGround(c.W, c.H, groundSeed, false); hBareKey = bareKey; }      // the map's ground with no nest drawn on it
    if (!hTile) { hTile = makeGround(512, 512, 97, true); hGravel = hGravelTile(4177, 2400); hGravel2 = hGravelTile(9281, 5500); hScr = document.createElement("canvas"); }
    const b = hBg.getContext("2d"); b.setTransform(DPR, 0, 0, DPR, 0, 0);
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = "high"; b.globalAlpha = 1;
    b.drawImage(hBare, hX(-w.w / 2), hY(w.h / 2), c.W * z, c.H * z);
    const tiled = (ctx, tile, meters, shift) => {         // a tile that stands for so many meters of ground, fixed to the ground
      const s = meters * k / tile.width, pat = ctx.createPattern(tile, "repeat");
      pat.setTransform(new DOMMatrix([s, 0, 0, s, hX(0) + shift * meters * k, hY(0) + shift * 0.7 * meters * k]));
      return pat;
    };
    const lay = (tile, meters, alpha, shift) => { b.globalAlpha = alpha; b.fillStyle = tiled(b, tile, meters, shift); };
    [1.6, 0.32, 0.08].forEach((meters, i) => {
      const px = meters * k, alpha = Math.max(0, Math.min(1, (px - 170) / 300)) * 0.85;      // each comes in as its grains grow large enough to be seen
      if (alpha > 0.02) { lay(hTile, meters, alpha, 0.37 * (i + 1)); b.fillRect(0, 0, c.W, c.H); }
    });
    // the mound: pale gravel, thickest toward the middle
    const mx = hX(0), my = hY(0), R = w.p.moundEdge * k;
    if (mx + R > 0 && mx - R < c.W && my + R > 0 && my - R < c.H) {
      const peb = Math.max(0, Math.min(1, (0.12 * k - 40) / 90));      // the pebbles come in as they grow large enough to be told apart; from far off the mound is a pale patch
      b.globalAlpha = 1;
      const rg = b.createRadialGradient(mx, my, 0, mx, my, R), pale = 0.62 - 0.32 * peb;
      rg.addColorStop(0, `rgba(206,182,134,${pale})`); rg.addColorStop(0.75, `rgba(196,168,118,${pale * 0.6})`); rg.addColorStop(1, "rgba(190,160,110,0)");
      b.fillStyle = rg; b.beginPath(); b.arc(mx, my, R, 0, 7); b.fill();
      if (peb > 0.02) {
        if (hScr.width !== hBg.width || hScr.height !== hBg.height) { hScr.width = hBg.width; hScr.height = hBg.height; }
        const s = hScr.getContext("2d");
        // a thin scatter out to the mound's edge and a thick one toward the middle, each fading out and not cut off
        for (const [tile, shift, full, gone] of [[hGravel, 0.11, 0.74, 1], [hGravel2, 0.53, 0.28, 0.7]]) {
          s.setTransform(DPR, 0, 0, DPR, 0, 0); s.globalCompositeOperation = "source-over"; s.globalAlpha = 1; s.clearRect(0, 0, c.W, c.H);
          s.fillStyle = tiled(s, tile, 0.12, shift); s.beginPath(); s.arc(mx, my, R * gone, 0, 7); s.fill();
          s.globalCompositeOperation = "destination-in";
          const fade = s.createRadialGradient(mx, my, R * full, mx, my, R * gone); fade.addColorStop(0, "#000"); fade.addColorStop(1, "rgba(0,0,0,0)");
          s.fillStyle = fade; s.fillRect(0, 0, c.W, c.H);
          b.globalAlpha = peb; b.drawImage(hScr, 0, 0, c.W, c.H);
        }
      }
      // the entrance: a hole a few centimeters across, with the trodden ground around it a little darker
      const r = Math.max(1.6, w.p.entranceWide / 2 * k);
      b.globalAlpha = 1;
      const worn = b.createRadialGradient(mx, my, r * 0.8, mx, my, r * 3.2);
      worn.addColorStop(0, "rgba(58,40,22,.5)"); worn.addColorStop(1, "rgba(58,40,22,0)");
      b.fillStyle = worn; b.beginPath(); b.arc(mx, my, r * 3.2, 0, 7); b.fill();
      const hole = b.createRadialGradient(mx - r * 0.15, my - r * 0.2, r * 0.1, mx, my, r);
      hole.addColorStop(0, "#0d0703"); hole.addColorStop(0.75, "#1c1108"); hole.addColorStop(1, "rgba(44,28,13,.9)");
      b.fillStyle = hole; b.beginPath(); b.ellipse(mx, my, r, r * 0.9, 0, 0, 7); b.fill();
    }
    b.globalAlpha = 1;
  }
  g.drawImage(hBg, 0, 0, c.W, c.H);
}

// ---- following one ant ----
function hFollow(a) { hCam.follow = a || null; hCam.followSaid = 0; if (!a) $("tip").textContent = restTip(); else hCamFollow(); }
// called before the ants are put in their places each frame
function hCamFollow() {
  const a = hCam.follow, w = hWorld();
  if (!a || !hCam.life) return;
  if (w.ants.indexOf(a) < 0) { hCam.follow = null; hSay("The ant you were following is gone."); return; }
  if (w.isOut(a) && (a.x !== hCam.x || a.y !== hCam.y)) { hCam.x = a.x; hCam.y = a.y; hCamClamp(); colony.fit++; }
}
const H_ROLE_WORDS = { forager: "a forager", trail: "a trail patroller", mound: "a nest mound patroller", maint: "a nest maintenance worker" };
function hFollowWords() {
  const a = hCam.follow, w = hWorld();
  if (!a) return "";
  const out = w.isOut(a), story = out ? a3StoryNow(a, w) : "";
  return `Following ${H_ROLE_WORDS[a.role] || "an ant"}. ` + (out ? (story ? story + " " : "") : "It has gone down into the nest; the picture waits here for it. ") + "Tap the ground to let it go.";
}
// a tap with the Look tool: the nearest ant under it is followed, and a tap on bare ground lets it go
function hLifeTap(p) {
  const w = hWorld(), reach = Math.max(18, hAntLen() * hK() * 0.9);
  let best = null, bd = reach * reach;
  for (const a of w.ants) {
    const v = a.view; if (!v || v.hidden) continue;
    const dd = (v.x - p.x) ** 2 + (v.y - p.y) ** 2; if (dd < bd) { bd = dd; best = a; }
  }
  if (best) hFollow(best); else if (hCam.follow) hFollow(null);
}
// over the ants: a ring round the one that is followed, and its story in the line of words
function hLifeOver(g) {
  const a = hCam.follow, now = performance.now();
  if (a && a.view && !a.view.hidden) {
    const r = Math.max(13, hAntLen() * hK() * 0.85);
    g.strokeStyle = "rgba(255, 244, 214, .9)"; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); g.arc(a.view.x, a.view.y, r, 0, 7); g.stroke(); g.setLineDash([]);
  }
  if (a && now - (hCam.followSaid || 0) > 500) { hCam.followSaid = now; clearTimeout(tipTimer); const words = hFollowWords(); if ($("tip").textContent !== words) $("tip").textContent = words; }
  if (now - hMiniAt > 250) { hMiniAt = now; hLifePlace(); hLifeSays(); hMiniDraw(); }
}

// ---- paths, close up ----
// The sheets that Paths and Meetings draw on are pictures of the whole ground: the map's own, and one twice as fine.
// Closer than about 4.6 m across even the finer one is a blur. On 2 and 3 December 2026 the page drew, there, only the
// last meter each ant had walked, and the lines vanished behind the ants (Ken: "the trails disappear after a while").
// Now every ant keeps its whole path since the sheets were last clean, in meters, and close up the picture is drawn
// from those:
//   the record  a list of points for each ant (hHistAdd). A point is kept only where leaving it out would move the
//               line by more than H_HIST_TOL, a millimeter, so a straight walk is two points however long it is.
//               Measured, that is about 53 points for each meter walked, and a colony walks about 40 km an hour:
//               two million points an hour. So when the points pass H_HIST_MAX, all but the last few meters of every
//               ant's list is fitted again more loosely (hHistTidy), a few ants each frame. The looser fit is 2 mm
//               (35 points a meter). It stays 2 mm, for the new walking only, while a pass leaves a tenth of the
//               room free; when it does not, the whole record is fitted at 4 mm (23 a meter), and later at 8 (14)
//               and 16 (8.5). In a morning run at ten times the clock's speed the fit went to 4 mm at 08:00, to 8
//               at 08:48 and to 16 at 10:19, and that was enough until noon. Measured after all four: a place the ant really was is 3 mm from its line
//               on average and 2 cm at worst, two ants' lengths. The last few meters each ant walked are still
//               kept to a millimeter.
//   the window  a picture of the paths round what the camera shows, twice as wide and as high, at the camera's own
//               scale (hWin). Moving within it costs nothing. When the camera comes closer, goes back or nears its
//               edge, another is drawn a few ants at a time (hWinWork) and takes its place when it is done; until then
//               the old one is shown stretched, or the finer sheet if there is none.
// Each new step is drawn straight onto the window as the ant takes it (hWinStep).
// Not kept: the path of an ant that has since died (the record is the ant's own).
const H_HIST_STEP = 0.004, H_HIST_TOL = 0.001, H_HIST_JUMP = 0.3, H_HIST_MAX = 4e6, H_HIST_ROOM = 0.9, H_HIST_LOOSER = [0.002, 0.004, 0.008, 0.016], H_HIST_KEEP = 400, H_HIST_MS = 2;
const H_WIN_FROM = 2.6, H_WIN_AREA = 6e6, H_WIN_MS = 6, H_WIN_ZOOM = 0.11, H_WIN_EDGE = 0.15;
let hHistN = 0, hHistLevel = 0, hThin = null, hWin = null, hWinNext = null, hWinStill = 0, hWinCam = "";
const hPathsClose = () => hCam.life ? Math.max(0, Math.min(1, hCam.z - H_WIN_FROM)) : 0;      // 0 where the sheets serve, 1 well inside the window's range
function hHistPush(h, x, y, c) {
  if (h.n * 2 >= h.xy.length) { const xy = new Float32Array(h.xy.length * 2); xy.set(h.xy); h.xy = xy; const cc = new Uint8Array(h.c.length * 2); cc.set(h.c); h.c = cc; }
  h.xy[h.n * 2] = x; h.xy[h.n * 2 + 1] = y; h.c[h.n] = c; h.n++; hHistN++;
}
const hHistOpen = h => h.n > 0 && h.xy[h.n * 2 - 2] === h.xy[h.n * 2 - 2];       // the last point kept is a place, not a break
function hHistBreak(v) {          // the ant has gone in, or the clock ran fast for a while: its line stops here
  const h = v.hist; v.wx = undefined; if (!h) return;
  if (h.has) { hHistPush(h, h.px, h.py, h.pc); h.has = false; }
  if (hHistOpen(h)) hHistPush(h, NaN, NaN, 0);
  h.out = false;
}
// c: how many ants it has met lately, from 0 to 63 (for Meetings).
// The fit: from the last point kept, each later place the ant has been allows a narrow fan of directions, those of
// straight lines that pass within the tolerance of it. While the place it is at now lies in every fan so far (and is
// farther off than the last), no point is needed. When it does not, the place before is kept and the fans begin again.
const hTurn = t => t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t;
function hHistAdd(v, a, c) {
  const h = v.hist || (v.hist = { id: a.id, n: 0, xy: new Float32Array(64), c: new Uint8Array(32), lev: -1, done: 0, has: false, px: 0, py: 0, pc: 0, base: 0, lo: 0, hi: 0, far: 0, out: false, ax: 0, ay: 0, ac: 0 });
  if (h.out && Math.hypot(a.x - h.ax, a.y - h.ay) > H_HIST_JUMP) hHistBreak(v);
  h.out = true; h.ax = a.x; h.ay = a.y; h.ac = c;
  if (!hHistOpen(h)) { hHistPush(h, a.x, a.y, c); h.has = false; return; }
  let qx = a.x - h.xy[h.n * 2 - 2], qy = a.y - h.xy[h.n * 2 - 1], d = Math.hypot(qx, qy);
  if (h.has) {
    const th = hTurn(Math.atan2(qy, qx) - h.base), half = Math.asin(Math.min(1, H_HIST_TOL / d));
    if (d >= h.far && th >= h.lo && th <= h.hi) { h.lo = Math.max(h.lo, th - half); h.hi = Math.min(h.hi, th + half); h.px = a.x; h.py = a.y; h.pc = c; h.far = d; return; }
    hHistPush(h, h.px, h.py, h.pc); h.has = false;                // it has turned: keep the place it turned at
    qx = a.x - h.px; qy = a.y - h.py; d = Math.hypot(qx, qy);
  }
  if (d < H_HIST_STEP) return;
  const half = Math.asin(Math.min(1, H_HIST_TOL / d));
  h.has = true; h.px = a.x; h.py = a.y; h.pc = c; h.base = Math.atan2(qy, qx); h.lo = -half; h.hi = half; h.far = d;
}
// the points of a list from `from` up to `upto`, fitted again more loosely, in place. Says how many points the list
// has up to the end of that part afterward.
function hHistCoarsen(h, from, upto, tol) {
  if (upto <= from) return from;
  const xy = h.xy, cc = h.c; let j = from, anchor = -1, pend = -1, base = 0, lo = 0, hi = 0, far = 0;
  const keep = i => { xy[2 * j] = xy[2 * i]; xy[2 * j + 1] = xy[2 * i + 1]; cc[j] = cc[i]; j++; };
  for (let i = from; i < upto; i++) {
    const x = xy[2 * i], y = xy[2 * i + 1];
    if (x !== x) { if (pend >= 0) keep(pend); keep(i); anchor = pend = -1; continue; }
    if (anchor < 0) { keep(i); anchor = j - 1; pend = -1; continue; }
    let qx = x - xy[2 * anchor], qy = y - xy[2 * anchor + 1], d = Math.hypot(qx, qy);
    if (pend >= 0) {
      const th = hTurn(Math.atan2(qy, qx) - base), half = Math.asin(Math.min(1, tol / d));
      if (d >= far && th >= lo && th <= hi) { lo = Math.max(lo, th - half); hi = Math.min(hi, th + half); pend = i; far = d; continue; }
      keep(pend); anchor = j - 1; qx = x - xy[2 * anchor]; qy = y - xy[2 * anchor + 1]; d = Math.hypot(qx, qy);
    }
    const half = Math.asin(Math.min(1, tol / Math.max(d, 1e-9)));
    pend = i; base = Math.atan2(qy, qx); lo = -half; hi = half; far = d;
  }
  if (pend >= 0) keep(pend);
  const done = j;
  for (let i = upto; i < h.n; i++) keep(i);
  h.n = j; return done;
}
// one ant's list in a pass. A list that has been through this fit before is fitted only from where that stopped.
// level past the loosest fit (a very long day): every other point of the older half goes instead.
function hHistThinOne(h, level) {
  const tol = H_HIST_LOOSER[level];
  if (tol) { h.done = hHistCoarsen(h, h.lev === level ? Math.max(0, h.done - 1) : 0, h.n - H_HIST_KEEP, tol); h.lev = level; return; }
  const xy = h.xy, half = h.n >> 1; let j = 0, before = true;         // before: the point before this one was a break (or there was none)
  for (let i = 0; i < h.n; i++) {
    const brk = xy[2 * i] !== xy[2 * i], next = i + 1 >= h.n || xy[2 * i + 2] !== xy[2 * i + 2];
    if (i >= half || !(i & 1) || brk || before || next) { xy[2 * j] = xy[2 * i]; xy[2 * j + 1] = xy[2 * i + 1]; h.c[j] = h.c[i]; j++; }
    before = brk;
  }
  h.n = j; h.lev = -1; h.done = 0;
}
function hHistCount() { let all = 0; for (const a of hWorld().ants) if (a.view && a.view.hist) all += a.view.hist.n; return all; }
function hHistThinStart() {
  hThin = { level: hHistLevel, list: [], i: 0 };
  for (const a of hWorld().ants) if (a.view && a.view.hist && a.view.hist.n) hThin.list.push(a.view.hist);
}
// Each frame while Paths or Meetings is on: is the record too long, and if a pass is under way, a little more of it.
// A pass that leaves the record more than H_HIST_ROOM full has freed too little, so the next looser fit begins at once.
// ms: how long to work for. The checks pass Infinity, to see whole passes, and a smaller `max`, to see them at all.
function hHistTidy(ms, max = H_HIST_MAX) {
  if (!hThin) { if (hHistN <= max) return; hHistThinStart(); }
  const t0 = performance.now();
  for (;;) {
    const p = hThin;
    while (p.i < p.list.length) { const h = p.list[p.i++], n = h.n; hHistThinOne(h, p.level); hHistN -= n - h.n; if (performance.now() - t0 > ms) return; }
    hThin = null; hHistN = hHistCount();
    if (hHistN <= H_HIST_ROOM * max || hHistLevel >= H_HIST_LOOSER.length) return;
    hHistLevel++; hHistThinStart();
  }
}
function hHistClear() {
  for (const a of hWorld().ants) if (a.view) { a.view.hist = null; a.view.wx = undefined; }
  hHistN = 0; hHistLevel = 0; hThin = null; hWin = hWinNext = null;
}
// one ant's path, drawn on a window. Pieces that lie wholly to one side of it are passed over.
function hHistDraw(b, h) {
  const g = b.g, xy = h.xy, k = b.k, ox = b.x0, oy = b.y0, R = b.cw + 4, B = b.ch + 4, meet = b.meet;
  const n1 = h.n + (h.has ? 1 : 0), n = n1 + (h.out ? 1 : 0);        // then the place it has walked straight to, then where it is now
  let cur = -1, open = false, pen = false, at = false, lx = 0, ly = 0, lo = 0;
  if (!meet) { g.strokeStyle = antColor(h.id); g.beginPath(); open = true; }
  for (let i = 0; i < n; i++) {
    const x = i < h.n ? xy[2 * i] : i < n1 ? h.px : h.ax;
    if (x !== x) { pen = false; at = false; continue; }
    const y = i < h.n ? xy[2 * i + 1] : i < n1 ? h.py : h.ay, X = (x - ox) * k, Y = (oy - y) * k;
    const o = (X < -4 ? 1 : X > R ? 2 : 0) | (Y < -4 ? 4 : Y > B ? 8 : 0);
    if (pen && !(o & lo)) {
      if (meet) { const c = i < h.n ? h.c[i] : i < n1 ? h.pc : h.ac; if (c !== cur) { if (open) g.stroke(); cur = c; g.strokeStyle = meetColor((c + 0.5) / 64); g.beginPath(); open = true; at = false; } }
      if (!at) g.moveTo(lx, ly);
      g.lineTo(X, Y); at = true;
    } else at = false;
    pen = true; lx = X; ly = Y; lo = o;
  }
  if (open) g.stroke();
}
// the window that would suit the camera as it is now
function hWinPlan() {
  const c = colony, k = hK(), s = Math.max(0.5, Math.min(DPR, Math.sqrt(H_WIN_AREA / (4 * c.W * c.H))));
  return { z: hCam.z, k: k * s, s, x0: hCam.x - c.W / k, y0: hCam.y + c.H / k, mw: 2 * c.W / k, mh: 2 * c.H / k, cw: Math.round(2 * c.W * s), ch: Math.round(2 * c.H * s), meet: meetOn };
}
// does a window serve the camera as it is: the same colors, nearly the same closeness, and the picture inside it
// with `edge` of a picture to spare on every side (the ground's own edge is as good as a spare)
function hWinGood(b, edge) {
  if (!b || b.meet !== meetOn || Math.abs(Math.log(hCam.z / b.z)) > H_WIN_ZOOM) return false;
  const c = colony, k = hK(), vw = c.W / k, vh = c.H / k, l = hCam.x - vw / 2, t = hCam.y + vh / 2, ex = edge * vw, ey = edge * vh;
  return hWinInside(b, l - ex, t + ey, l + vw + ex, t - vh - ey);
}
function hWinInside(b, l, t, r, bt) {
  const w = colony.world, hw = w.w / 2, hh = w.h / 2, tiny = 1e-6;
  return Math.max(l, -hw) >= b.x0 - tiny && Math.min(r, hw) <= b.x0 + b.mw + tiny && Math.min(t, hh) <= b.y0 + tiny && Math.max(bt, -hh) >= b.y0 - b.mh - tiny;
}
function hWinStart() {
  const b = hWinPlan(); b.cv = document.createElement("canvas"); b.cv.width = b.cw; b.cv.height = b.ch; b.g = b.cv.getContext("2d");
  b.g.lineWidth = Math.max(1.3, Math.min(3, 0.0012 * hK())) * b.s; b.g.lineCap = b.g.lineJoin = "round";
  b.list = []; b.i = 0; for (const a of hWorld().ants) if (a.view && a.view.hist && a.view.hist.n) b.list.push(a.view.hist);
  hWinNext = b;
}
function hWinWork(ms) {            // draw the next window for a few thousandths of a second; true when it has taken its place
  const b = hWinNext; if (!b) return false;
  const t0 = performance.now();
  while (b.i < b.list.length) { hHistDraw(b, b.list[b.i++]); if (performance.now() - t0 > ms) return false; }
  b.list = null; hWin = b; hWinNext = null; return true;
}
// each frame, close up: see whether another window is wanted, and get on with drawing it
function hWinFrame(now) {
  const cam = hCam.z + ":" + hCam.x + ":" + hCam.y; if (cam !== hWinCam) { hWinCam = cam; hWinStill = now; }
  if (hWinNext && !hWinGood(hWinNext, 0)) hWinNext = null;            // the camera has left what was being drawn
  if (!hWinNext) {
    const serves = hWinGood(hWin, 0), sameZoom = hWin && hWin.meet === meetOn && Math.abs(Math.log(hCam.z / hWin.z)) <= H_WIN_ZOOM;
    // none yet, or the camera has moved out of it: at once. Brought closer or taken back: when the wheel has stopped.
    if (!serves ? (!hWin || sameZoom || now - hWinStill > 120) : !hWinGood(hWin, H_WIN_EDGE)) hWinStart();
  }
  hWinWork(H_WIN_MS);
}
function hWinPaint(g) {            // false if there is no window near enough to the camera to be worth showing
  const b = hWin; if (!b || b.meet !== meetOn) return false;
  const r = hCam.z / b.z; if (r > 2.5 || r < 0.4) return false;
  const s = hK() / b.k; g.drawImage(b.cv, hX(b.x0), hY(b.y0), b.cw * s, b.ch * s); return true;
}
// a step an ant has just taken, onto the window and onto the one being drawn
function hWinStep(v, a, c) {
  if (!hWin && !hWinNext) { v.wx = a.x; v.wy = a.y; return; }
  if (v.wx === undefined) { v.wx = a.x; v.wy = a.y; return; }
  const d = Math.hypot(a.x - v.wx, a.y - v.wy);
  if (d > H_HIST_JUMP) { v.wx = a.x; v.wy = a.y; return; }
  if (d * Math.max(hWin ? hWin.k : 0, hWinNext ? hWinNext.k : 0) < 1) return;
  for (let i = 0; i < 2; i++) {
    const b = i ? hWinNext : hWin; if (!b) continue;
    b.g.strokeStyle = b.meet ? meetColor((c + 0.5) / 64) : antColor(a.id);
    b.g.beginPath(); b.g.moveTo((v.wx - b.x0) * b.k, (b.y0 - v.wy) * b.k); b.g.lineTo((a.x - b.x0) * b.k, (b.y0 - a.y) * b.k); b.g.stroke();
  }
  v.wx = a.x; v.wy = a.y;
}
function hLifeSays() {
  const words = hAntLen() * hK() < 3 ? "Ants are specks from here. Come closer." : "";
  if ($("lf-says").textContent !== words) $("lf-says").textContent = words;
}

// ---- where you are: the small map, how much ground is in the picture, and a rule to measure by ----
let hMiniAt = 0;
function hMiniDraw() {
  const cv = $("lf-mini"), c = colony, w = c.world;
  if (!hLifeOn() || !c.W || !cv.clientWidth) return;
  hMiniAt = performance.now();
  const f = Math.min(132 / c.W, 150 / c.H);
  const mw = Math.round(c.W * f), mh = Math.round(c.H * f), d = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(mw * d) || cv.height !== Math.round(mh * d)) { cv.width = Math.round(mw * d); cv.height = Math.round(mh * d); cv.style.width = mw + "px"; cv.style.height = mh + "px"; }
  const g = cv.getContext("2d"), s = mw / c.W;
  g.setTransform(d * s, 0, 0, d * s, 0, 0);          // drawn in the map's own pixels, made small
  g.drawImage(ground, 0, 0, c.W, c.H);
  const dot = 1.5 / s;
  g.fillStyle = "#33110a";
  for (const a of w.ants) if (w.isOut(a)) g.fillRect(hX0(a.x) - dot / 2, hY0(a.y) - dot / 2, dot, dot);
  const x0 = hX0(hMX(0)), y0 = hY0(hMY(0)), x1 = hX0(hMX(c.W)), y1 = hY0(hMY(c.H));
  g.strokeStyle = "#fff3d6"; g.lineWidth = 1.6 / s;
  if ((x1 - x0) * s < 7) { g.beginPath(); g.arc((x0 + x1) / 2, (y0 + y1) / 2, 4.5 / s, 0, 7); g.stroke(); }      // too small to see as a frame
  else g.strokeRect(x0, y0, x1 - x0, y1 - y0);
}
// On a narrow page the panel is one slim bar under the rows of numbers, where it hides none of them and stays clear of
// the middle of the picture. There is no room there for the small map. Says whether the page is narrow.
function hLifePlace() {
  const narrow = matchMedia("(max-width: 640px)").matches, hud = $("hud");
  $("lf").style.top = narrow ? hud.offsetTop + hud.offsetHeight + 6 + "px" : "";
  return narrow;
}
function hLifeShow() {
  const on = hLifeOn() && viewNow() === "ground";
  $("lf").style.display = on ? "" : "none";
  $("tool-look").style.display = hLifeOn() ? "" : "none";
  if (!on) return;
  const c = colony, k = hK(), wide = c.W / k;
  $("lf-across").textContent = hMeters(wide) + " across";
  $("lf-out").disabled = hCam.z <= 1.0001; $("lf-in").disabled = hCam.z >= hLifeZMax() * 0.9999;
  const most = Math.min(96, ($("lf-rule").parentNode.clientWidth || 132) - 40);
  const nice = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5], len = [...nice].reverse().find(m => m * k <= most) || nice[0];
  $("lf-rule").style.width = Math.max(2, len * k) + "px"; $("lf-rule-n").textContent = hMeters(len);
  hLifeSays();
  hLifePlace(); hMiniDraw();
}
function hMiniPoint(e) {
  const cv = $("lf-mini"), b = cv.getBoundingClientRect(), c = colony;
  hLookAt(((e.clientX - b.left) / b.width - 0.5) * c.W / c.ppm, (0.5 - (e.clientY - b.top) / b.height) * c.H / c.ppm);       // the small map is the whole picture, nest in the middle
}
$("lf-mini").addEventListener("pointerdown", e => { e.preventDefault(); try { $("lf-mini").setPointerCapture(e.pointerId); } catch {} hMiniPoint(e); });
$("lf-mini").addEventListener("pointermove", e => { if ($("lf-mini").hasPointerCapture(e.pointerId)) hMiniPoint(e); });
$("lf-in").onclick = () => hZoomBy(1.5);
$("lf-out").onclick = () => hZoomBy(1 / 1.5);
$("lf-nest").onclick = () => hLookAt(0, 0, Math.max(hCam.z, hLifeZ0()));
$("lf-all").onclick = () => hLookAt(0, 0, 1);
$("v-life").onclick = () => setView("life");
$("tool-look").onclick = () => setTool("look");

// ---- the pointer: drag to move, wheel or pinch to come closer ----
// The page's own handlers ask these first. The Look tool moves the camera with a drag and follows an ant with a tap.
// With any other tool the right or the middle button drags the ground, and two fingers always pinch and move it.
const hPtr = { pts: new Map(), pan: null, pinch: null, eat: new Set() };
const hLifeTakes = () => hLifeOn() && viewNow() === "ground" && !ant3d.choosing;
function hLifeDown(e, p) {
  if (!hLifeTakes()) return false;
  hPtr.pts.set(e.pointerId, p);
  if (hPtr.pts.size === 2) {                       // a second finger: whatever the first had begun is dropped
    pending = null; pointer.down = false; lastDrop = null; endLick(); hPtr.pan = null;
    const [a, b] = [...hPtr.pts.values()];
    hPtr.pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), z: hCam.z, wx: hMX((a.x + b.x) / 2), wy: hMY((a.y + b.y) / 2) };
    for (const id of hPtr.pts.keys()) hPtr.eat.add(id);
    hCam.follow = null; capture(e);
    return true;
  }
  if (tool === "look" || e.button === 1 || e.button === 2) {
    hPtr.pan = { id: e.pointerId, x: p.x, y: p.y, cx: hCam.x, cy: hCam.y, far: 0, tap: tool === "look" && (e.button || 0) === 0 };
    capture(e); world.style.cursor = "grabbing"; if (e.button) e.preventDefault();
    return true;
  }
  return false;
}
function hLifeMove(e, p) {
  if (!hPtr.pts.has(e.pointerId)) return false;
  hPtr.pts.set(e.pointerId, p);
  if (hPtr.pinch && hPtr.pts.size >= 2) {
    const [a, b] = [...hPtr.pts.values()], q = hPtr.pinch, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    hCam.z = Math.max(1, Math.min(hLifeZMax(), q.z * Math.hypot(a.x - b.x, a.y - b.y) / q.d));
    hCam.x = q.wx - (mx - colony.W / 2) / hK(); hCam.y = q.wy - (colony.H / 2 - my) / hK();     // the ground between the fingers stays between them
    hCamMoved();
    return true;
  }
  const pan = hPtr.pan;
  if (pan && pan.id === e.pointerId) {
    const dx = p.x - pan.x, dy = p.y - pan.y; pan.far = Math.max(pan.far, Math.hypot(dx, dy));
    if (pan.far > 5) { hCam.follow = null; hCam.x = pan.cx - dx / hK(); hCam.y = pan.cy + dy / hK(); hCamMoved(); }
    return true;
  }
  return hPtr.eat.has(e.pointerId);
}
function hLifeUp(e) {
  const p = hPtr.pts.get(e.pointerId);
  hPtr.pts.delete(e.pointerId);
  if (hPtr.eat.has(e.pointerId)) { hPtr.eat.delete(e.pointerId); if (hPtr.pts.size < 2) hPtr.pinch = null; return true; }
  const pan = hPtr.pan;
  if (pan && pan.id === e.pointerId) {
    hPtr.pan = null; setCursor();
    if (pan.tap && pan.far <= 5 && p && e.type !== "pointercancel") hLifeTap(p);
    return true;
  }
  return false;
}
world.addEventListener("wheel", e => {
  if (!hLifeTakes()) return;
  e.preventDefault();
  const p = localXY(e), by = Math.exp(-Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode === 1 ? 33 : 1))) * 0.0022);
  hZoomAt(p.x, p.y, by);
}, { passive: false });
world.addEventListener("contextmenu", e => { if (hLifeTakes()) e.preventDefault(); });
// keys, when the pointer is over the picture or the picture fills the screen: + and - come closer and go back, the
// arrows move a fifth of the picture, 0 goes home to the nest
addEventListener("keydown", e => {
  if (!hLifeTakes() || e.target.closest("input, textarea, select, [contenteditable]") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!(snout.over || isFull() || (document.activeElement && document.activeElement.closest("#lf")))) return;
  const step = Math.min(colony.W, colony.H) / 5;
  const act = { "+": () => hZoomBy(1.5), "=": () => hZoomBy(1.5), "-": () => hZoomBy(1 / 1.5), "_": () => hZoomBy(1 / 1.5), "0": () => hLookAt(0, 0),
    ArrowLeft: () => hPanBy(-step, 0), ArrowRight: () => hPanBy(step, 0), ArrowUp: () => hPanBy(0, -step), ArrowDown: () => hPanBy(0, step) }[e.key];
  if (act) { e.preventDefault(); act(); }
});
