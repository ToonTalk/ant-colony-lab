// ---------- HARVESTER ANTS on the page ----------
// The engine (Harvester, from src/harvester.js) works in meters and seconds and knows nothing of the page.
// Here it is given the same fields the playground's own colony has, so the same drawing, tools and Aunt Hillary
// work with it. Ants are drawn about twenty times life size, on ground about twelve meters across.
const H_ACROSS = 12;                       // meters across the longer side of the ground shown
const H_SPEEDS = [1, 2, 5, 10, 20, 30, 60, 300, 900, 3600, 14400, 43200, 86400];     // times real time; over 60 is colony time
const H_ANT_TIME = 60;
let hSpeed = 10, engine = "classic";
const colonies = {};                       // one of each kind, kept while the other is on the screen
const hWorld = () => colony.world;

function makeHarvester(seed, options) {
  const world = new Harvester.World(seed, options);
  return {
    kind: "harvester", world,
    W: 0, H: 0, nest: { fx: 0.5, fy: 0.5 }, ppm: 1, fit: 0, cell: 1, tc: null, tx: null, ti: null,
    crumbs: [], ants: [], bodies: [], spiders: [], licks: [], ripples: [], lifeLog: [],
    delivered: 0, wantBorn: 0, wantGone: 0, sliderT: 0, famineFrom: 0, nightT: 0,
    tally: { born: 0, starved: 0, wished: 0 }, appetite: 1, pantry: 70, starvingFor: 0, starved: 0, dead: false,
    spiderEaten: 0, youEaten: 0, simTime: 0, events: world.events, speedMul: 1, sizeMul: 0.4,
    rules: { ...RULE_DEFAULTS }, trail: world.scent, gw: world.sw, gh: world.sh, R: rng(seed),
  };
}
// meters from the nest (y north) to the screen and back
const hX = x => colony.W / 2 + x * colony.ppm, hY = y => colony.H / 2 - y * colony.ppm;
const hMX = px => (px - colony.W / 2) / colony.ppm, hMY = py => (colony.H / 2 - py) / colony.ppm;
// the ground shown is as many meters as the picture has room for, twelve along its longer side
function hFit() {
  const c = colony, w = c.world;
  c.ppm = Math.max(c.W, c.H) / H_ACROSS; c.fit++;
  w.setArena(c.W / c.ppm, c.H / c.ppm);
  c.trail = w.scent; c.gw = w.sw; c.gh = w.sh; c.cell = Harvester.SCENT * c.ppm;
  c.tc = document.createElement("canvas"); c.tc.width = c.gw; c.tc.height = c.gh;
  c.tx = c.tc.getContext("2d"); c.ti = c.tx.createImageData(c.gw, c.gh);
  hSync();
}
// copy what drawing and Aunt Hillary read from the engine into the colony's fields
function hSync() {
  const c = colony, w = c.world, k = c.ppm, deg = 180 / Math.PI;
  c.simTime = w.time; c.delivered = w.delivered; c.pantry = PANTRY_MAX * w.pantry / w.pantryMax;
  c.starved = w.starved; c.starvingFor = w.starvingFor; c.famineFrom = w.famineFrom;
  c.tally.born = w.tally.born; c.tally.starved = w.tally.starved; c.tally.wished = w.tally.wished;
  c.spiderEaten = w.tally.eaten - c.youEaten; c.events = w.events;
  if (c.trail !== w.scent) { c.trail = w.scent; }
  c.ants.length = w.ants.length;
  for (let i = 0; i < w.ants.length; i++) {
    const a = w.ants[i], v = a.view || (a.view = { x: 0, y: 0, dir: 0, walked: 0, carrying: false, hidden: true, flee: 0, role: a.role });
    v.hidden = !w.isOut(a);
    if (!v.hidden) { v.x = hX(a.x); v.y = hY(a.y); v.dir = a.h * deg; v.walked = a.walked * k; v.carrying = a.carrying; v.flee = a.flee; }
    c.ants[i] = v;
  }
  c.crumbs.length = w.seeds.length;
  for (let i = 0; i < w.seeds.length; i++) {
    const s = w.seeds[i]; let v = s.view;
    if (!v || v.fit !== c.fit) v = s.view = { x: hX(s.x), y: hY(s.y), amount: 1, max: 1, rot: s.rot, variant: s.variant, fall: 0, fit: c.fit };
    c.crumbs[i] = v;
  }
  c.bodies = w.bodies.map(b => ({ x: hX(b.x), y: hY(b.y), dir: b.h * deg, frame: Math.floor(b.walked * 40) % 8, carrying: b.carrying, t: Math.min(8, b.t / 75) }));
  c.spiders = w.spiders.map(s => ({ x: hX(s.x), y: hY(s.y), dir: s.h * deg, walked: s.walked * k, drop: s.drop, rest: s.rest, meals: s.meals, mode: s.mode }));
  if (w.dead && !c.dead) colonyDies();
}
// dt: seconds of the colony's own time. Ant time walks every ant; colony time uses the published rate rule.
function stepHarvester(dt) {
  const c = colony, w = c.world;
  if (c.wantBorn > 0 && w.ants.length < w.p.maxAnts) { w.hatch(); c.wantBorn--; }
  else if (c.wantGone > 0 && w.ants.length) { w.wish(); c.wantGone--; }
  else c.wantBorn = c.wantGone = 0;
  w.advance(dt, hClockSpeed() > H_ANT_TIME ? "colony" : "ant");
  hSync();
}
// one frame on the Colony page: `dt` is real seconds
function hFrame(dt) {
  const c = colony, w = c.world;
  for (const r of c.ripples) r.t += dt;
  c.ripples = c.ripples.filter(r => r.t < 0.7);
  for (const l of c.licks) l.t += dt;
  c.licks = c.licks.filter(l => l.t < 0.3);
  // in ant time nothing happens outside from the heat of the day until the next sunrise, so the night is skipped
  const speed = hClockSpeed();            // the Clock slider, held down to ant time while the view from the ground is open
  if (speed <= H_ANT_TIME && w.today.over && !w.dead && !w.ants.some(a => w.isOut(a))) {
    c.nightT += dt;
    if (c.nightT > 5) {
      c.nightT = 0; w.skipNight();
      const words = "The colony stayed in until the next sunrise. The night was skipped.";
      if (ant3d.on) a3Toast(words); else flashTip(words);
    }
  } else c.nightT = 0;
  if (ant3d.on) a3Input();
  stepHarvester(dt * speed);
}
const hSpeedShort = s => s <= 30 ? s + "×" : s < 3600 ? (s / 60) + " min/s" : s < 86400 ? (s / 3600) + " h/s" : "1 day/s";
const hSpeedWords = s => s === 1 ? "real time" : s <= 30 ? s + " times real time" : s === 60 ? "a minute each second" : s < 3600 ? (s / 60) + " minutes each second" : s === 3600 ? "an hour each second" : s < 86400 ? (s / 3600) + " hours each second" : "a day each second";

// ---- the tools ----
function hWhere(x, y) {         // screen place, in words, as seen from the nest
  const mx = hMX(x), my = hMY(y), d = Math.hypot(mx, my);
  if (d < 0.3) return "right at the nest";
  const names = ["east", "north-east", "north", "north-west", "west", "south-west", "south", "south-east"];
  return `about ${d < 1.5 ? d.toFixed(1) : Math.round(d)} meter${d >= 1.5 || d.toFixed(1) !== "1.0" ? "s" : ""} ${names[Math.round(norm(Math.atan2(my, mx) * 180 / Math.PI) / 45) % 8]} of the nest`;
}
function hDrop(p, amount) {     // a pile where you tap, a few single seeds as you drag
  if (Math.hypot(hMX(p.x), hMY(p.y)) < 0.45) return;
  hWorld().addPile(hMX(p.x), hMY(p.y), amount > 8 ? amount : 3);
  lastDrop = p; hSync();
}
function hScatter(x, y) {
  colony.ripples.push({ x, y, t: 0 });
  const r = hWorld().scatter(hMX(x), hMY(y), 210 / colony.ppm * 0.4);
  note(`The Anteater stamped ${hWhere(x, y)}. ${r.n} ants panicked${r.dropped ? `, ${r.dropped} dropped their seeds` : ""}.${r.spooked ? " A spider was frightened off." : ""}`);
  hSync();
}
function hSpider(x, y) {
  if (!hWorld().dropSpider(hMX(x), hMY(y))) { flashTip("One spider at a time. Wait for it to leave, or Scatter near it to frighten it off."); return; }
  note(`The Anteater dropped a spider ${hWhere(x, y)}.`);
  hSync(); setCursor();
}
function hLick(x, y) {
  colony.licks.push({ x, y, t: 0 });
  snout.lickAt = performance.now(); snout.until = snout.lickAt + 900;
  const got = hWorld().lick(hMX(x), hMY(y), (20 * colony.sizeMul + 6) / colony.ppm);
  colony.youEaten += got.n;
  if (lickBatch) { lickBatch.n += got.n; lickBatch.patrollers += got.mound + got.trail; } else lickBatch = { n: got.n, x, y, patrollers: got.mound + got.trail };
  hSync();
}
function hRestart(words) {      // a new colony on new ground
  if (ant3d.on || ant3d.choosing) a3Close();
  const size = colony.sizeMul, W = colony.W, H = colony.H;
  colony = colonies.harvester = makeHarvester((Math.random() * 1e9) | 1);
  colony.sizeMul = size; colony.W = W; colony.H = H;
  pleaded = false; lastLevel = 0; lastPlea = -1e9; hidePlea(); $("dead").style.display = "none";
  if (W) { reground(); hFit(); }
  note(words);
}

// ---- which ants are on the Colony page ----
function reground() { ground = makeGround(colony.W, colony.H, groundSeed, false); drawNestOnGround(); }
function setEngine(kind) {
  if (labBusy || kind === engine || (kind !== "classic" && kind !== "harvester")) return;
  if (ant3d.on || ant3d.choosing) a3Close();
  colonies[engine] = colony;
  if (!colonies[kind]) colonies[kind] = makeColony(kind, (Math.random() * 1e9) | 1);
  engine = kind; colony = colonies[kind];
  $("view-colony").dataset.engine = kind;
  for (const k of ["classic", "harvester"]) $("e-" + k).setAttribute("aria-pressed", String(k === kind));
  if (kind === "harvester" && tool === "lead") setTool("crumb"); else setTool(tool);
  const r = world.getBoundingClientRect();
  if (colony.W === Math.round(r.width) && colony.H === Math.round(r.height)) reground(); else resize();
  $("n-size").value = colony.sizeMul; $("o-size").textContent = colony.sizeMul.toFixed(2).replace(/0$/, "") + "×";
  $("hud-home").textContent = colony.delivered; $("dead").style.display = colony.dead ? "" : "none";
  pleaded = false; lastLevel = 0; lastPlea = -1e9; hidePlea(); hush();
  chat.length = 0; shownFelt = null;
  addNote(kind === "harvester"
    ? "These are red harvester ants, following what field studies have found. Each ant stands for five real ones. This Aunt Hillary is a different colony, so she remembers nothing of the other."
    : "These are the playground's own ants, with made-up rules. This Aunt Hillary is a different colony, so she remembers nothing of the other.");
  $("sub").textContent = subFor("colony");
  const hv = kind === "harvester";
  world.setAttribute("aria-label", hv ? "Harvester ant colony. Tap to drop seeds; foragers carry them to the nest, one seed a trip." : "Ant colony. Tap to drop crumbs; ants carry them to the nest.");
  $("tool-crumb").title = hv ? "Tap the ground to drop a pile of seeds" : "Click the ground to drop a crumb";
  if (hv) { hShowSpeed(); hPanel(); hSaid = null; hNarrate(); }
  setCursor(); showPopulation(); showClock();
}
function hShowSpeed() {
  $("n-htime").value = H_SPEEDS.indexOf(hSpeed);
  $("o-htime").textContent = hSpeedWords(hSpeed);
  $("o-hclock").textContent = hSpeed > H_ANT_TIME ? "colony time" : "ant time";
  showClock();
}
// What is happening, said once in plain words as each part of the morning begins. Without it the first minutes
// look like a fault: an empty map, then two or three ants that wander round the mound and go nowhere.
const H_SAYS = {
  "before sunrise": "It is just before sunrise. Every ant is underground.",
  "sunrise": "The sun is up. Nobody has come out yet.",
  "mound patrollers out": "The first ants out are nest mound patrollers. They only look round the mound, and go back in.",
  "trail patrollers out": "Trail patrollers are out. The foragers wait inside until patrollers come back safely.",
  "foraging": "The first forager has gone out. More follow as foragers come home with seeds.",
  "coming in from the heat": "The ground is too hot now. The foragers are coming in.",
  "in for the day": "Everyone is in until the next sunrise.",
  "night": "It is night. Everyone is in until sunrise.",
};
let hSaid = null;
function hNarrate() {
  const phase = hWorld().phase();
  if (phase === hSaid) return;
  hSaid = phase;
  if (hSpeed > H_ANT_TIME || labBusy || ant3d.on || !H_SAYS[phase]) return;     // in colony time whole days flash by
  $("tip").textContent = H_SAYS[phase]; clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { $("tip").textContent = tipFor(tool); }, 9000);
}
// the nest view can be put away
let cutShut = false;
$("b-cutaway").onclick = () => {
  cutShut = !cutShut;
  $("cutaway-box").classList.toggle("shut", cutShut);
  $("b-cutaway").textContent = cutShut ? "Show" : "Hide"; $("b-cutaway").setAttribute("aria-expanded", String(!cutShut));
  $("b-cutaway").title = cutShut ? "Show the look into the entrance chamber again" : "Put this picture away";
};
$("b-cutaway").title = "Put this picture away";
$("n-htime").oninput = e => { hSpeed = H_SPEEDS[+e.target.value]; hShowSpeed(); };
$("e-classic").onclick = () => setEngine("classic");
$("e-harvester").onclick = () => setEngine("harvester");
$("h-night").onclick = () => { if (colony.kind === "harvester" && hWorld().skipNight()) hSync(); };

// ---- drawing ----
function drawSeeds(g) {          // hundreds of single seeds: plain pictures, no shadows
  const FT = EXTRAS.food.tile, sizes = EXTRAS.food.singles.map(ext => (4 + 5 * colony.sizeMul) / ext);     // drawn tile size, for a seed about 6 px across
  for (const c of colony.crumbs) { const s = sizes[c.variant]; g.drawImage(foodImg, c.variant * FT, FT, FT, FT, c.x - s / 2, c.y - s / 2, s, s); }
}
const H_PHASE = {
  "before sunrise": "waiting for sunrise", "sunrise": "sunrise: nobody is out yet", "mound patrollers out": "nest mound patrollers are out",
  "trail patrollers out": "trail patrollers are out; foragers wait", "foraging": "foraging", "coming in from the heat": "too hot: coming in",
  "in for the day": "in for the day", "night": "night", "dead": "the colony has died",
};
function hLight(w) {             // 0 = dark, 1 = full day
  const c = w.clock, rise = w.p.sunrise, dusk = w.p.dusk;
  return Math.max(0, Math.min(1, (c - (rise - 2400)) / 3600, (dusk + 2400 - c) / 3600));
}
function renderHarvester(g) {
  const w = hWorld(), dark = 1 - hLight(w);
  if (dark > 0) { g.fillStyle = `rgba(14, 18, 44, ${0.5 * dark})`; g.fillRect(0, 0, colony.W, colony.H); }
  $("hud-home").textContent = colony.delivered;
  $("h-clock").textContent = `day ${Math.max(1, w.day)}, ${w.clockText()}`;
  $("h-temp").textContent = Math.round(w.groundTemp()) + " °C";
  $("h-phase").textContent = H_PHASE[w.phase()];
  const idle = w.today.over && !w.ants.some(a => w.isOut(a)) && !w.dead;
  if (($("h-night").style.display === "none") === idle) $("h-night").style.display = idle ? "" : "none";
  const tip = `The ground's heat through the day is a guess: a smooth curve from ${w.p.tempDawn} °C at sunrise to ${w.p.tempPeak} °C at 2 in the afternoon. What is measured is that foraging stops when the ground passes about 50 °C.`;
  if ($("pill-temp").title !== tip) $("pill-temp").title = tip;
  hLabels(g, w);
  hNarrate();
  drawCutaway();
}
// Patrollers look like any other ant, so each one that is out carries its name.
// Those standing close together share one name ("3 trail patrollers"), set below them so that it hides none.
function hLabels(g, w) {
  const groups = [], near = 46;
  for (const a of w.ants) {
    if (a.role === "forager" || !w.isOut(a)) continue;
    const x = hX(a.x), y = hY(a.y);
    let q = groups.find(q => q.role === a.role && Math.abs(q.x / q.n - x) < near && Math.abs(q.y / q.n - y) < near);
    if (!q) groups.push(q = { role: a.role, x: 0, y: 0, n: 0, low: -1e9 });
    q.x += x; q.y += y; q.n++; q.low = Math.max(q.low, y);
  }
  if (!groups.length) return;
  g.font = "600 10.5px JetBrains Mono, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  const placed = [], h = 16;
  for (const q of groups.sort((a, b) => a.low - b.low)) {
    const kind = q.role === "mound" ? "mound patroller" : "trail patroller", words = q.n > 1 ? `${q.n} ${kind}s` : kind;
    const wd = g.measureText(words).width + 12, x = Math.max(wd / 2 + 4, Math.min(colony.W - wd / 2 - 4, q.x / q.n));
    let y = q.low + 12 + 10 * colony.sizeMul;
    while (placed.some(r => Math.abs(r.x - x) < (r.wd + wd) / 2 && Math.abs(r.y - y) < h + 1)) y += h + 2;     // never one name over another
    placed.push({ x, y, wd });
    g.fillStyle = "rgba(26, 21, 17, .78)"; g.beginPath(); g.roundRect(x - wd / 2, y - h / 2, wd, h, h / 2); g.fill();
    g.fillStyle = "#f3e7d3"; g.fillText(words, x, y + 0.5);
  }
  g.textAlign = "left"; g.textBaseline = "alphabetic";
}
// A look into the entrance chamber, as if through a glass lid: who is waiting, who is putting down a seed, and how
// stirred each waiting forager is by its meetings. Who is there and how stirred comes from the engine; where each
// ant stands inside the chamber is only for show.
const cut = $("cutaway"), cutG = cut.getContext("2d");
const hash01 = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
function drawCutaway() {
  const w = hWorld(), p = w.p, S = Harvester.S, now = w.time, g = cutG;
  const cw = cut.clientWidth, ch = cut.clientHeight;
  if (cutShut || !cw || !ch) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  if (cut.width !== Math.round(cw * d) || cut.height !== Math.round(ch * d)) { cut.width = Math.round(cw * d); cut.height = Math.round(ch * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, cw, ch);
  // the chamber measured 7.3 cm by 3.7 cm (Gordon 2025); one tunnel up to the mound, one down
  const rw = Math.min(cw * 0.84, (ch - 46) * 7.3 / 3.7), rh = rw * 3.7 / 7.3, rx = (cw - rw) / 2, ry = (ch - rh) / 2, mid = cw / 2, downX = mid;
  g.fillStyle = "#120c06";
  g.beginPath(); g.roundRect(mid - 10, 0, 20, ry + 8, 8); g.fill();
  g.beginPath(); g.roundRect(downX - 9, ry + rh - 8, 18, ch - ry - rh + 8, 8); g.fill();
  g.beginPath(); g.roundRect(rx, ry, rw, rh, rh * 0.42); g.fill();
  g.strokeStyle = "rgba(214, 184, 128, .28)"; g.lineWidth = 1; g.beginPath(); g.roundRect(rx, ry, rw, rh, rh * 0.42); g.stroke();
  const sc = Math.min(0.13, rh / 420), colonyTime = w.clockKind === "colony";
  let waiting = 0, busy = 0, deep = 0, shown = 0;
  for (const a of w.ants) {
    if (a.role !== "forager") continue;
    let st = a.state;
    if (st === S.DEEP) { deep++; continue; }
    if (colonyTime && st === S.CHAMBER) st = a.readyAt > now ? S.UNLOAD : S.CHAMBER;
    if (st !== S.CHAMBER && st !== S.LEAVING && st !== S.UNLOAD && st !== S.ENTER) continue;
    const sx = rx + rw * (0.12 + 0.76 * hash01(a.id + 1)), sy = ry + rh * (0.22 + 0.56 * hash01(a.id * 3 + 7));
    let x = sx + Math.sin(now * 0.4 + a.id) * 1.5, y = sy + Math.cos(now * 0.33 + a.id * 2) * 1.5, dir = 360 * hash01(a.id * 5 + 2), glow = 0, seed = false;
    if (st === S.ENTER) { const k = 1 - Math.max(0, a.t) / p.tunnelTime; x = mid - 4; y = 4 + k * (ry + 4); dir = 270; seed = a.carrying; busy++; }
    else if (st === S.UNLOAD) { seed = colonyTime ? a.readyAt - now > 15 : a.t > 15; busy++; }
    else if (st === S.LEAVING) { glow = 1; waiting++; if (a.t < p.tunnelTime) { const k = 1 - Math.max(0, a.t) / p.tunnelTime; x = mid + 4; y = ry + 6 - k * (ry + 2); dir = 90; } }
    else { glow = colonyTime ? 0 : Math.min(1, a.e / p.leaveAt); waiting++; }
    if (shown++ > 40) continue;
    if (glow > 0.05) { g.fillStyle = `rgba(255, 196, 92, ${0.55 * glow})`; g.beginPath(); g.arc(x, y, 3 + 7 * glow, 0, 7); g.fill(); }
    if (a.id === ant3d.id) { g.strokeStyle = "#fff4d6"; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); }     // the ant you are following
    drawAnt(g, atlas, x, y, dir, Math.floor(now * 2 + a.id) % 8, sc, seed);
  }
  g.font = "10.5px JetBrains Mono, monospace"; g.fillStyle = "#e9dcc4"; g.textBaseline = "top";
  const narrow = cw < 200;
  g.textAlign = "left"; g.fillText(narrow ? "way out" : "up to the mound", mid + 15, 3);
  g.fillText(`waiting ${waiting}`, 4, ch - 13);
  g.textAlign = "right"; g.fillText(`${narrow ? "seeds" : "with seeds"} ${busy}`, mid - 15, 3);
  g.fillText(`deeper ${deep}`, cw - 4, ch - 13);
  cut.setAttribute("aria-label", `Inside the entrance chamber: ${waiting} foragers waiting, ${busy} putting down seeds, ${deep} deeper in the nest.`);
}

// ---- what Aunt Hillary feels, and what she knows ----
function hSense() {
  const w = hWorld(), c = w.counts(), p = w.p, d = w.today, L = [];
  const phase = w.phase(), five = n => n * p.standIn;
  L.push(`Time: day ${Math.max(1, w.day)}, ${w.clockText()}. The ground is ${Math.round(w.groundTemp())} °C. ${{
    "before sunrise": "It is not yet sunrise and all my ants are inside.", "sunrise": "The sun is just up. Nobody has gone out yet.",
    "mound patrollers out": "My nest mound patrollers are out looking round the entrance. Nobody else will go until they come back.",
    "trail patrollers out": "My trail patrollers are out. My foragers are waiting inside for them to come back safely.",
    "foraging": "My foragers are out gathering seeds.", "coming in from the heat": "The ground has grown too hot and my foragers are coming in.",
    "in for the day": "It was too hot to stay out, so all my ants are in for the day.", "night": "It is night and all my ants are inside.", "dead": "",
  }[phase]}`);
  L.push(`Ants: ${c.ants} on the page, and each stands for ${p.standIn} real ones, so think of me as about ${five(c.ants)} foragers and patrollers. ${c.foragers} are foragers and ${c.patrollers} are patrollers. Since I began, ${w.tally.born} joined, ${w.tally.starved} starved and ${w.tally.eaten} were eaten.`);
  L.push(`Teams right now: ${c.walkingOut} walking out, ${c.searching} searching for seeds, ${c.carrying} carrying a seed home, ${c.waiting} waiting in the entrance chamber, ${c.unloading} putting seeds down, ${c.deep} deeper in the nest. Patrollers out: ${c.moundOut} on the mound, ${c.trailOut} on the trails.` + (c.fleeing ? ` ${c.fleeing} are running in alarm.` : ""));
  if (phase === "foraging" || phase === "coming in from the heat")
    L.push(`Coming and going: about ${w.perMinute(w.retTimes).toFixed(1)} foragers a minute coming back and ${w.perMinute(w.depTimes).toFixed(1)} going out (${Math.round(five(w.perMinute(w.retTimes)))} and ${Math.round(five(w.perMinute(w.depTimes)))} in a real colony). The more come back with seeds, the more go out.`);
  L.push(`Seeds brought home: ${d.seeds} today, ${w.delivered} since I began.`);
  const hu = hunger(), days = w.pantry / Math.max(1e-9, c.ants * p.eatPerAntPerDay * w.appetite);
  L.push(`Hunger: ${hu.word}. The pantry is ${Math.round(hu.f * 100)}% full` + (c.ants ? `, enough for about ${days > 60 ? Math.round(days / 30) + " months" : Math.round(days) + " days"}.` : ".") +
    (w.pantry <= 0 ? ` My ants are starving to death: ${w.starved} starved so far.` : "") +
    (w.pantry <= 0 && c.ants <= 8 ? " So few ants are left that I can barely hold a thought together." : ""));
  L.push(`Food: single seeds lie scattered on the ground, about ${p.seedDensity} to the square meter.`);
  for (const q of w.piles()) L.push(`Food: a pile of ${q.n} seeds that the Anteater dropped, ${hWhere(hX(q.x), hY(q.y))}.`);
  L.push(w.scentTotal > 1 ? "Scent: a trail to a pile of seeds. My foragers lay scent only for a pile, never for scattered seeds." : "Scent: none. My foragers lay no trails to scattered seeds.");
  for (const sp of w.spiders) L.push(`Danger: a spider is ${sp.drop ? "dropping onto the ground" : sp.rest > 0 && sp.meals ? "eating one of my ants" : sp.mode === "leave" ? "leaving" : "hunting"} ${hWhere(hX(sp.x), hY(sp.y))}.`);
  if (!w.spiders.length) L.push("Danger: no spiders about.");
  L.push(`Eaten so far: ${colony.youEaten} by the Anteater, ${colony.spiderEaten} by spiders.`);
  L.push(`My mind: ${mind()}.`);
  L.push(paused ? "Clock: standing still (the Anteater pressed Pause)." : `Clock: running at ${hSpeedWords(hSpeed)}, which is ${hSpeed > H_ANT_TIME ? "colony time: too fast to follow single ants" : "ant time: every ant can be followed"}.`);
  const ago = s => s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " minutes ago" : s < 129600 ? Math.round(s / 3600) + " hours ago" : Math.round(s / 86400) + " days ago";
  const recent = w.events.filter(e => w.time - e.t < 86400 * 2).slice(-10);
  if (recent.length) { L.push("Recent happenings:"); for (const e of recent) L.push(`- ${ago(w.time - e.t)}: ${e.text}`); }
  return L.join("\n");
}
// "Gordon 2002" in anything she says becomes a link to the paper
function escHtml(t) { return t.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])); }
function citeLink(s) { return `<a class="cite" href="${s.link}" target="_blank" rel="noopener" title="${escHtml(s.title)}">${escHtml(s.cite)}</a>`; }
function linkCites(html) {
  const list = linkCites.list || (linkCites.list = Object.values(Harvester.SOURCES).sort((a, b) => b.cite.length - a.cite.length));
  const re = linkCites.re || (linkCites.re = new RegExp(list.map(s => escHtml(s.cite).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g"));
  return html.replace(re, m => citeLink(list.find(s => escHtml(s.cite) === m)));
}
const hKnown = () => Harvester.FACTS.map(f => `- ${f.says} ${f.grade === "unchecked" ? "(unchecked: a guess on this page" + (f.sources ? "; see " + Harvester.cite(f) : "") + ")" : `(${f.grade}: ${Harvester.cite(f)})`}`).join("\n");
function harvesterPrompt() {
  const base = classicPrompt(), cutAt = base.indexOf("How your ants really work on this page"), w = hWorld(), p = w.p;
  return base.slice(0, cutAt).replace("finds crumbs and carries them home to the nest", "gathers seeds and carries them home to the nest") +
`The ants on this page now are red harvester ants, Pogonomyrmex barbatus, the desert ants that Deborah Gordon and her colleagues have watched near Rodeo, New Mexico since 1985. The page tries to follow what those field studies found.

How your ants work on this page. Describe these as your ants' habits:
- Soon after sunrise a few nest mound patrollers come out and look round the entrance. When they come back, trail patrollers go out, first round the mound, then along a few directions. My foragers go out only after trail patrollers come back safely. If the patrollers don't come back, nobody forages that day.
- A forager walks out to a place, searches there until it finds one seed, and carries it home. It goes back to about the same place next time. Seeds lie scattered singly, so there are no scent trails. Only a pile that the Anteater drops gets a trail.
- Coming home, a forager goes down the tunnel into the entrance chamber, a room about 7 cm long just under the mound, and puts its seed down. Foragers waiting there touch antennae with each one that comes in with a seed. A waiting forager that has had enough meetings lately goes out. So the more foragers come back with seeds, the more go out; when food is scarce, trips are long, few come back, and few go out. If nobody comes back for four or five minutes, the waiting foragers go deeper into the nest. No ant decides any of this, and neither do you: it is how you think.
- Late in the morning, when the ground passes about ${p.hotLimit} °C, foraging stops, and the colony stays in until the next sunrise.
- Each ant on the page stands for ${p.standIn} real foragers. They are drawn about twenty times life size, on ground about twelve meters across.
- The clock can run from real time up to a minute each second with every ant shown walking (ant time), or faster, up to a day each second (colony time), when single ants can't be followed and the comings and goings follow a rule that scientists fitted to real colonies.
- The pantry: every seed carried home goes in, and the colony eats from it every day. A real colony's store lasts most of a year, so hunger comes slowly, over weeks of bad foraging. With food to spare the queen's brood grows into new ants; with an empty pantry ants starve.
- Your mind depends on how many ants you have to think with; it's given under WHAT YOU FEEL as "My mind". Clear (30 ants or more): your usual self. A little foggy (under 30): you lose a word now and then. Failing (under 18): confused and forgetful, drifting off the subject, a bit like a great computer winding down. Almost gone (under 8): only a few slow, broken words get through. Never quote song lyrics or lines from films.
- With a fading mind you also sense less. WHAT YOU FEEL then arrives with gaps: whole lines missing, lost words shown as … and numbers you can't make out shown as ?. Don't guess what is missing and don't mention the marks themselves.
- Keep what you ask for simple. When you need food, just ask for food, and never say where the Anteater should put it.
- Your composure follows your hunger: witty and content when fed; pressing when hungry; desperate when your ants are dying.
- The Anteater's tools: Seeds (tap to drop a pile of seeds; drag to sprinkle single seeds), Scatter (stamps the ground: nearby ants run off and many drop their seeds), Anteater (licks up ants; licking up the patrollers early in the morning stops the whole day's foraging), and Spider (drops a hunting spider, one at a time; it eats three ants and wanders off).

WHAT IS KNOWN ABOUT REAL RED HARVESTER ANTS. Each line ends with how sure it is and who found it. "measured" is a number from a paper; "derived" is arithmetic from measured numbers; "unchecked" is a guess this page makes, not a fact.
${hKnown()}

Saying where facts come from:
- Whenever you state a fact about real ants, name who found it, in brackets, exactly as written above, like this: (Gordon 2002). The page turns the name into a link to the paper, so children and grown-ups can check it. One name is enough for a sentence.
- Use only the facts and names listed above. Never invent a source, a number or a finding. If you are asked something about real harvester ants that is not listed, say that you don't know, and that it would be a good thing to look up.
- When something is marked unchecked, say plainly that it is a guess this page makes.
- You are still a made-up character. Real colonies don't talk. What is true of you is how your ants behave.

` + base.slice(base.indexOf("What you feel right now is given"));
}
const hillaryPrompt = () => colony.kind === "harvester" ? harvesterPrompt() : classicPrompt();

// ---- where the numbers come from: every setting, with how sure we are and who says so ----
const gradeWords = { measured: "measured", derived: "worked out from measurements", unchecked: "unchecked: a guess" };
const factSources = f => (f.sources || []).map(s => citeLink(Harvester.SOURCES[s])).join("; ");
function hSet(f, v) {
  const w = hWorld();
  if (f.id === "seedDensity") w.setSeedDensity(v); else w.p[f.id] = v;
  note(`The Anteater changed a setting: ${f.lab.name.toLowerCase()} is now ${v}.`);
  hSync();
}
function hPanel() {
  const box = $("h-settings"), w = hWorld();
  box.textContent = "";
  for (const f of Harvester.FACTS.filter(f => f.lab && !f.lab.options && f.id !== "foragers")) {
    const el = document.createElement("div"); el.className = "field fact"; el.dataset.fact = f.id;
    const step = f.lab.whole ? 1 : (f.lab.max - f.lab.min) / 100;
    el.innerHTML = `<label for="hs-${f.id}">${escHtml(f.lab.name)} <output id="ho-${f.id}">${w.p[f.id]}</output></label>` +
      `<input id="hs-${f.id}" type="range" min="${f.lab.min}" max="${f.lab.max}" step="${step}" value="${w.p[f.id]}">` +
      `<p class="source"><b class="grade ${f.grade}">${gradeWords[f.grade]}</b> ${escHtml(f.says)} ${factSources(f)}</p>`;
    box.appendChild(el);
    const input = el.querySelector("input"), show = () => { el.querySelector("output").textContent = Math.round(+input.value * 100) / 100; };
    input.oninput = show;
    input.onchange = () => hSet(f, Math.round(+input.value * 100) / 100);
  }
  const all = $("h-facts"); all.textContent = "";
  for (const f of Harvester.FACTS) {
    const li = document.createElement("li");
    li.innerHTML = `<b class="grade ${f.grade}">${gradeWords[f.grade]}</b> ${escHtml(f.says)} ${factSources(f)}`;
    all.appendChild(li);
  }
}

// ---- the Science lab with harvester colonies ----
// The settings are the entries of Harvester.FACTS marked `lab`, so each one carries its grade and its sources.
// A run is one morning with every ant walking (ant time), or a number of days by the rate rule (colony time).
const H_MORNING = 8 * 3600 + 300;            // from five minutes before sunrise to two in the afternoon
const H_LAB_DT = 0.5, H_LAB_CHUNK = 600;     // one step of a run: half a second of ant time, or ten minutes of colony time
const H_LAB_PARAMS = Harvester.FACTS.filter(f => f.lab).map(f => ({
  id: f.id, name: f.lab.name, short: f.lab.short, def: f.value, values: f.lab.values, min: f.lab.min, max: f.lab.max, whole: f.lab.whole, options: f.lab.options, grade: f.grade, fact: f,
}));
const H_LAB_MEASURES = [
  { id: "home", name: "Seeds brought home" },
  { id: "trips", name: "Foraging trips" },
  { id: "tripMin", name: "Average trip (minutes)" },
  { id: "first", name: "Minutes after sunrise until the first forager left" },
  { id: "outMax", name: "Most foragers out at once" },
  { id: "antsEnd", name: "Ants at the end" },
  { id: "starved", name: "Ants that starved" },
  { id: "pantryEnd", name: "Pantry at the end (%)" },
];
const H_LAB_IDEAS = [
  { ask: "With more seeds on the ground, do trips get shorter?", a: "seedDensity", av: "1.25, 2.5, 5, 10", show: "tripMin" },
  { ask: "What happens if the patrollers are taken away?", a: "takeAway", av: "none, mound, trail, both", show: "trips" },
  { ask: "Does a hotter day mean fewer seeds?", a: "tempPeak", av: "45, 55, 62, 70", show: "home" },
  { ask: "How many meetings should a forager wait for before it leaves?", a: "leaveAt", av: "1, 2, 4, 8, 12", show: "trips" },
  { ask: "How many seeds must there be to keep the pantry from running down?", a: "seedDensity", av: "0.5, 1, 2.5, 5", len: "100", show: "pantryEnd" },
];
// a grade, the sentence and the papers, for a setting in the form
const hSourceHtml = f => `<b class="grade ${f.grade}">${gradeWords[f.grade]}</b> ${escHtml(f.says)} ${factSources(f)}`;
const hLabSteps = plan => Math.round(plan.seconds / (plan.clock === "ant" ? H_LAB_DT : H_LAB_CHUNK));
// a fresh harvester colony for one run, on the standard patch of ground: 12 meters square, nest in the middle
function hLabSetup(c, seed) {
  const opts = {};
  for (const p of H_LAB_PARAMS) opts[p.id] = c[p.id];
  colony = makeHarvester(seed, opts);
  colony.W = LAB_W; colony.H = LAB_H;
  hFit();
}
function hLabStep(clock) { if (clock === "ant") colony.world.step(H_LAB_DT); else colony.world.stepColony(H_LAB_CHUNK); }
// run one colony and measure it. Measuring only reads, so a replay with the same steps ends on the same numbers.
async function hLabRunOne(c, seed, plan) {
  hLabSetup(c, seed);
  const w = colony.world, S = Harvester.S, steps = hLabSteps(plan), every = plan.clock === "ant" ? 120 : 1;
  const m = { home: 0, trips: 0, tripMin: "", first: "", outMax: 0, antsEnd: 0, starved: 0, pantryEnd: 0, survived: "yes" };
  let last = performance.now();
  for (let i = 0; i < steps && !w.dead && !labStop; i++) {
    hLabStep(plan.clock);
    if (i % every === 0) {
      let out = 0; for (const a of w.ants) if (a.role === "forager" && w.isOut(a)) out++;
      if (out > m.outMax) m.outMax = out;
      if (m.first === "" && w.day === 1 && w.today.firstForager !== null) m.first = Math.round((w.today.firstForager - 300) / 6) / 10;
    }
    if (i % 32 === 0 && performance.now() - last > 40) { await labBreath(); last = performance.now(); }
  }
  if (w.dead) m.survived = "no";
  m.home = w.delivered; m.trips = w.tally.departures; m.antsEnd = w.ants.length; m.starved = w.tally.starved;
  m.pantryEnd = Math.round(1000 * w.pantry / w.pantryMax) / 10;
  if (w.trips.length) m.tripMin = Math.round(w.trips.reduce((s, t) => s + t.t1 - t.t0, 0) / w.trips.length / 6) / 10;
  return m;
}
// what the lab guide is told about how these ants work
const H_LAB_RULES = `How the simulated ants work. These are red harvester ants, and the simulation follows field studies of real colonies (Deborah Gordon and colleagues). It is still a model: some of its numbers are measured, some are worked out from measurements, and some are guesses, and the student's form says which.
- Soon after sunrise a few nest mound patrollers come out. When they return, trail patrollers go out. Foragers go out only after trail patrollers come back safely. "Patrollers taken away" removes one or both kinds every morning before they come out.
- A forager walks out to a place, searches until it finds one seed, and carries it home. It returns to about the same place on its next trip. More seeds on the ground means a shorter search, so a shorter trip. There are no scent trails.
- Back in the nest, a forager waits in the entrance chamber. It goes out again when it has met enough foragers coming in with seeds ("meetings needed"). So the more foragers return with seeds, the more go out. Damp air makes each meeting more likely to count.
- When the ground gets hotter than "too hot to forage", no forager leaves and those outside come home. The ground warms from sunrise to its hottest at two in the afternoon. The colony does not come out again that day.
- Every seed carried home goes into the pantry, which holds about ten months of food. Each ant eats from it every day. With food to spare new ants are raised; with an empty pantry ants starve.
- Each run is a fresh colony on ground 12 meters square with the nest in the middle. A run is either one morning, from just before sunrise to two in the afternoon, with every ant walking, or a number of days in which trips are not walked out but timed, and foragers leave by a rule fitted to real colonies. Repeat number 1 always starts from the same random numbers, repeat 2 from another set, and so on.

What was measured in each run: seeds brought home; foraging trips begun; the average length of a trip in minutes (blank if there were none); minutes after sunrise until the first forager left on the first day (blank if none did); the most foragers out at once; ants at the end; ants that starved; how full the pantry was at the end (%); and whether the colony survived.

What field studies have measured in real red harvester ants. Each line ends with who found it:
${Harvester.FACTS.filter(f => f.grade === "measured").map(f => `- ${f.says} (${Harvester.cite(f)})`).join("\n")}

Saying where facts come from:
- Your job is still to help the student think, so don't recite these. But if the student asks whether real ants do something, or how anybody knows, you may give the one line above that bears on it, and then ask how their own results compare with it.
- Whenever you state a fact about real ants, name who found it, in brackets, exactly as written above, like this: (Beverly et al. 2009). The page turns the name into a link to the paper.
- Use only the facts and names above. Never invent a source, a number or a finding. If it is not listed, say that you don't know and that it would be a good thing to look up.
- A setting marked "derived" or "unchecked" in the student's experiment is not a measurement of real ants. Say so if it matters.`;
