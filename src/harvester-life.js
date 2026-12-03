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
// The sheets that Paths and Meetings draw on are the size of the map. Twenty times closer one line on them is a band
// of color as wide as an ant is long, and a morning of them is a blur. So while either is ticked each ant also keeps
// the last stretch of its own path, in meters (about 1.2 m: 200 points, one each 6 mm), and close up those are drawn
// as thin lines in place of the sheet. With Meetings a whole tail has the color of how many the ant has met lately,
// where the sheet colors each piece as it was walked. The morning as a whole stays on the map.
const H_TAIL = 200, H_TAIL_STEP = 0.006;
function hTail(v, a) {
  const t = v.tail || (v.tail = []), n = t.length;
  if (n) { const d = Math.hypot(a.x - t[n - 2], a.y - t[n - 1]); if (d < H_TAIL_STEP) return; if (d > 0.3) t.length = 0; }     // a jump: the clock ran fast for a while
  t.push(a.x, a.y); if (t.length > H_TAIL * 2) t.splice(0, 2);
}
// The sheet gives way to the tails as the picture comes closer: all sheet to 2.6 times the map (about 4.6 m across),
// all tails from 3.6 times (about 3.3 m). The finer sheet (netFineNow) keeps the lines thin up to there.
const hTailsShare = () => hCam.life ? Math.max(0, Math.min(1, hCam.z - 2.6)) : 0;
function hTails(g, share) {
  const c = colony, w = c.world, k = hK(), far = H_TAIL * H_TAIL_STEP * k;        // an ant out of the picture may have its tail in it
  let top = 1; if (meetOn) for (const a of w.ants) if (w.isOut(a)) top = Math.max(top, w.meetRate(a));
  g.save(); g.globalAlpha = share * 0.9; g.lineWidth = Math.max(1.5, Math.min(3, 0.0012 * k)); g.lineCap = g.lineJoin = "round";
  for (const a of w.ants) {
    const v = a.view, t = v && v.tail; if (!t || t.length < 2 || !w.isOut(a)) continue;
    const x = hX(a.x), y = hY(a.y); if (x < -far || x > c.W + far || y < -far || y > c.H + far) continue;
    g.strokeStyle = meetOn ? meetColor(Math.sqrt(w.meetRate(a) / top)) : antColor(a.id);
    g.beginPath(); g.moveTo(hX(t[0]), hY(t[1]));
    for (let i = 2; i < t.length; i += 2) g.lineTo(hX(t[i]), hY(t[i + 1]));
    g.lineTo(x, y); g.stroke();
  }
  g.restore();
}
const H_TAILS_SAYS = "Each ant draws the last meter of its path here. The whole morning is on the map.";
function hLifeSays() {
  const words = (meetOn || pathsOn) && hTailsShare() > 0.5 ? H_TAILS_SAYS : hAntLen() * hK() < 3 ? "Ants are specks from here. Come closer." : "";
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
