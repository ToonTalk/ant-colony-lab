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

// The colony shown: one ant for five real ones (about 140 ants), or every ant that works outside (about 700). The
// two differ only in scale: since step nine the rule about one ant's meetings works at either (merge/STEP9.md), and
// both start with it (Ken's choice, 30 November). The rule fitted to counts in the field is a choice in the lab.
// Every ant is what the page starts with (Ken's choice, 2 December). If the computer cannot keep up, the page says
// so once and offers one ant for five (hSlowWatch, below). What was last chosen is remembered for the next visit.
const SCALE_STORE = "ant-colony-lab-scale";
let hScale = 1;
try { if (localStorage.getItem(SCALE_STORE) === "5") hScale = 5; } catch {}
const hColonyOptions = () => hScale === 1 ? { standIn: 1 } : {};
function hShowScale() { for (const [id, n] of [["z-five", 5], ["z-all", 1]]) { $(id).setAttribute("aria-pressed", String(hScale === n)); $(id).classList.toggle("ghost", hScale !== n); } }      // the one chosen is filled in
function hSetScale(n) {
  if (labBusy || n === hScale || colony.kind !== "harvester") return;
  hScale = n; hShowScale(); $("slow").style.display = "none";
  try { localStorage.setItem(SCALE_STORE, String(n)); } catch {}
  hRestart(n === 1 ? "A new colony was begun, with every ant that works outside shown." : "A new colony was begun, with each ant standing for five.");
  hSay(n === 1 ? "A new colony, with every ant that works outside shown: about 700. Slow the clock or make the ants smaller if the picture is crowded."
    : "A new colony, with each ant standing for five real ones.");
  showPopulation(); hPanel();
}
// Is the page keeping up? Called for each picture of the Colony, with the real seconds since the last one. With every
// ant shown, two stretches of three seconds in a row at under 20 pictures a second bring up the offer, once a visit.
const H_SLOW_FPS = 20, hSlow = { t: 0, n: 0, low: 0, wait: 2, asked: false };
function hSlowWatch(real) {
  const kind = colony.kind !== "harvester" || paused || document.hidden ? null : hCam.life ? "life" : hScale === 1 ? "all" : null;       // what could be given up to make it quicker
  if (!kind || kind !== hSlow.kind || (kind === "life" ? hSlow.askedLife : hSlow.asked)) { hSlow.t = hSlow.n = hSlow.low = 0; hSlow.wait = 2; hSlow.kind = kind; return; }
  if (real > 2) return;                       // the tab was away
  if (hSlow.wait > 0) { hSlow.wait -= real; return; }      // a new colony takes a moment to get going
  hSlow.t += real; hSlow.n++;
  if (hSlow.t < 3) return;
  const fps = hSlow.n / hSlow.t; hSlow.t = hSlow.n = 0;
  hSlow.low = fps < H_SLOW_FPS ? hSlow.low + 1 : 0;
  if (hSlow.low >= 2) hSlowAsk(fps);
}
// The offer is part of the page, not a dialog of the browser's (a published artifact is not allowed those).
function hSlowAsk(fps) {
  const life = hSlow.kind === "life"; hSlow.shown = hSlow.kind;
  if (life) hSlow.askedLife = true; else hSlow.asked = true;
  $("slow-five").textContent = life ? "Go back to the map" : "Switch to one ant for five"; $("slow-keep").textContent = life ? "Stay at life size" : "Keep every ant";
  $("slow-body").textContent = life ? `At life size this computer is drawing only about ${Math.max(1, Math.round(fps))} pictures a second. The map, where the ants are drawn about twenty times life size, is less work.`
    : `With every ant shown, ${colony.world.ants.length} of them, this computer is drawing only about ${Math.max(1, Math.round(fps))} pictures a second. ` +
    "With one ant standing for five real ones there is a fifth of the work to do, and the ants follow the same rules. Switching starts a new colony.";
  $("slow").style.display = "";
  $("slow-five").focus({ preventScroll: true });
}
function makeHarvester(seed, options = hColonyOptions()) {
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
// The camera. On the map it shows the whole ground with the nest in the middle (z 1, and nothing here changes what
// was drawn before there was one). In the life-size view (src/harvester-life.js) it can be moved and brought closer.
const hCam = { life: false, z: 1, x: 0, y: 0, follow: null };
const hK = () => colony.ppm * hCam.z;         // pixels to a meter of ground, as now shown
// meters from the nest (y north) to the screen and back
const hX = x => colony.W / 2 + (x - hCam.x) * colony.ppm * hCam.z, hY = y => colony.H / 2 - (y - hCam.y) * colony.ppm * hCam.z;
const hMX = px => hCam.x + (px - colony.W / 2) / (colony.ppm * hCam.z), hMY = py => hCam.y + (colony.H / 2 - py) / (colony.ppm * hCam.z);
// the same on the map, wherever the camera is: the sheets of paths and the small map are kept there
const hX0 = x => colony.W / 2 + x * colony.ppm, hY0 = y => colony.H / 2 - y * colony.ppm;
// While the Science lab has borrowed the colony (a run, or a replay), the camera is put back on the whole ground.
let hCamHeld = null;
function hCamHold(on) {
  if (on && !hCamHeld) { hCamHeld = { life: hCam.life, z: hCam.z, x: hCam.x, y: hCam.y }; hCam.life = false; hCam.z = 1; hCam.x = hCam.y = 0; }
  else if (!on && hCamHeld) { Object.assign(hCam, hCamHeld); hCamHeld = null; }
}
// the ground shown is as many meters as the picture has room for, twelve along its longer side
function hFit() {
  const c = colony, w = c.world;
  c.ppm = Math.max(c.W, c.H) / H_ACROSS; c.fit++;
  w.setArena(c.W / c.ppm, c.H / c.ppm);
  c.trail = w.scent; c.gw = w.sw; c.gh = w.sh; c.cell = Harvester.SCENT * c.ppm;
  c.tc = document.createElement("canvas"); c.tc.width = c.gw; c.tc.height = c.gh;
  c.tx = c.tc.getContext("2d"); c.ti = c.tx.createImageData(c.gw, c.gh);
  hCamFit();
  hSync();
}
// copy what drawing and Aunt Hillary read from the engine into the colony's fields
function hSync() {
  if (hCam.follow) hCamFollow();
  const c = colony, w = c.world, k = hK(), deg = 180 / Math.PI;
  c.simTime = w.time; c.delivered = w.delivered; c.pantry = PANTRY_MAX * w.pantry / w.pantryMax;
  c.starved = w.starved; c.starvingFor = w.starvingFor; c.famineFrom = w.famineFrom;
  c.tally.born = w.tally.born; c.tally.starved = w.tally.starved; c.tally.wished = w.tally.wished;
  c.spiderEaten = w.tally.eaten - c.youEaten; c.events = w.events;
  if (c.trail !== w.scent) { c.trail = w.scent; }
  c.ants.length = w.ants.length;
  // The way an ant is drawn to face (a.face; the engine never reads it). At real time that is the way it is heading. A
  // searching forager changes its heading about once a second while it covers a patch half a meter across, so with the
  // clock at ten times real time it turned through nearly two full turns in a second of the viewer's time and hardly
  // moved its own length: it looked as if it were spinning on the spot. With the clock faster than real time an ant
  // is therefore drawn facing the way it has in fact traveled over the last half second or so.
  const now = performance.now(), real = (now - (c.facedAt || 0)) / 1000, fresh = real > 0.5, turnTo = hClockSpeed() > 2 && !fresh;
  const tick = fresh || real >= 0.012, keep = Math.exp(-real / 0.5), ease = 1 - Math.exp(-real / 0.2), least = Math.pow(0.08 * w.p.speed * hClockSpeed(), 2);
  if (tick) c.facedAt = now;
  for (let i = 0; i < w.ants.length; i++) {
    const a = w.ants[i], v = a.view || (a.view = { x: 0, y: 0, dir: 0, walked: 0, carrying: false, hidden: true, flee: 0, role: a.role });
    const was = v.hidden;
    v.hidden = !w.isOut(a);
    if (!v.hidden && tick) {
      if (!turnTo || was || a.manual || a.face === undefined) { a.face = a.h; a.fvx = a.fvy = 0; }
      else {
        a.fvx = a.fvx * keep + (a.x - a.fx) / real * (1 - keep); a.fvy = a.fvy * keep + (a.y - a.fy) / real * (1 - keep);
        if (a.fvx * a.fvx + a.fvy * a.fvy > least) { const d = Math.atan2(a.fvy, a.fvx) - a.face; a.face += Math.atan2(Math.sin(d), Math.cos(d)) * ease; }
      }
      a.fx = a.x; a.fy = a.y;
    }
    if (!v.hidden) { v.x = hX(a.x); v.y = hY(a.y); v.dir = (a.face === undefined ? a.h : a.face) * deg; v.walked = a.walked * k; v.carrying = a.carrying; v.flee = a.flee; }
    v.load = a.load;
    c.ants[i] = v;
  }
  c.crumbs.length = w.seeds.length;
  for (let i = 0; i < w.seeds.length; i++) {
    const s = w.seeds[i]; let v = s.view;
    if (!v) v = s.view = { x: 0, y: 0, amount: 1, max: 1, rot: s.rot, variant: s.variant, fall: 0, fit: -1 };
    if (v.fit !== c.fit) { v.x = hX(s.x); v.y = hY(s.y); v.fit = c.fit; }      // put in its place again when the picture or the camera has changed
    v.part = s.of && s.pile > 0 ? s.left / s.of : 1;      // with every ant shown, a seed in a pile gets smaller as the five it stands for are carried off
    c.crumbs[i] = v;
  }
  c.bodies = w.bodies.map(b => ({ x: hX(b.x), y: hY(b.y), dir: b.h * deg, frame: Math.floor(b.walked * 40) % 8, carrying: b.carrying, t: Math.min(8, b.t / 75) }));
  c.spiders = w.spiders.map(s => ({ x: hX(s.x), y: hY(s.y), dir: s.h * deg, walked: s.walked * k, drop: s.drop, rest: s.rest, meals: s.meals, mode: s.mode }));
  if (w.dead && !c.dead) colonyDies();
}
// dt: seconds of the colony's own time. Ant time walks every ant; colony time uses the published rate rule.
function stepHarvester(dt) {
  const c = colony, w = c.world;
  if (c.wantBorn > 0 && w.ants.length < w.n(w.p.maxAnts)) { w.hatch(); c.wantBorn--; }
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
  if (speed <= H_ANT_TIME && w.night) {
    c.nightT += dt;
    if (c.nightT > 5) {
      c.nightT = 0; w.skipNight();
      const words = "Nothing happens outside from the heat of the day until sunrise, so the night was skipped.";
      if (ant3d.on) a3Toast(words); else flashTip(words);
    }
  } else c.nightT = 0;
  if (ant3d.on) a3Input();
  stepHarvester(dt * speed);
  netFrame();
}
const hSpeedShort = s => s <= 30 ? s + "×" : s < 3600 ? (s / 60) + " min/s" : s < 86400 ? (s / 3600) + " h/s" : "1 day/s";
const hSpeedWords = s => s === 1 ? "real time" : s <= 30 ? s + " times real time" : s === 60 ? "a minute each second" : s < 3600 ? (s / 60) + " minutes each second" : s === 3600 ? "an hour each second" : s < 86400 ? (s / 3600) + " hours each second" : "a day each second";

// ---- the tools ----
function hWhere(x, y) {         // screen place, in words, as seen from the nest
  const mx = hMX(x), my = hMY(y), d = Math.hypot(mx, my);
  if (d < 0.3) return "right at the nest";
  const names = H_COMPASS;
  return `about ${d < 1.5 ? d.toFixed(1) : Math.round(d)} meter${d >= 1.5 || d.toFixed(1) !== "1.0" ? "s" : ""} ${names[Math.round(norm(Math.atan2(my, mx) * 180 / Math.PI) / 45) % 8]} of the nest`;
}
// The sides of the ground the colony leaves alone today. It forages along only some of its habitual directions each
// day (see dayDirs in the table of facts), and where two it is not using lie side by side, a third of the ground stays
// empty all day. Ken, 2 December 2026, of a morning with every ant shown: "the left side hasn't been explored - why?"
// The page did not say. A side is named where the gap between two directions in use is wider than a right angle.
// Returns places in H_COMPASS, counted from east round by north.
const H_COMPASS = ["east", "north-east", "north", "north-west", "west", "south-west", "south", "south-east"];
const H_SIDES = ["right", "top right", "top", "top left", "left", "bottom left", "bottom", "bottom right"];      // the same, as places in the picture
function hQuietSides(w = hWorld()) {
  if (!w.trails || !w.today.openDirs.length) return [];
  const open = w.today.openDirs.map(i => norm(w.trails[i] * 180 / Math.PI)).sort((a, b) => a - b), out = [];
  for (let i = 0; i < open.length; i++) {
    const gap = norm(open[(i + 1) % open.length] - open[i]) || 360;
    if (gap > 90) out.push(Math.round(norm(open[i] + gap / 2) / 45) % 8);
  }
  return [...new Set(out)];
}
const hQuietWords = (w = hWorld()) => { const q = hQuietSides(w); return q.length ? ` Today few will go toward the ${q.map(i => H_SIDES[i]).join(" or the ")} of the picture: a colony uses only some of its directions each day.` : ""; };
function hDrop(p, amount) {     // a pile where you tap, a few single seeds as you drag
  if (Math.hypot(hMX(p.x), hMY(p.y)) < 0.45) { if (hCam.life) flashTip("That is on the nest mound. Put seeds farther out: move the picture, or go back a little."); return; }
  hWorld().addPile(hMX(p.x), hMY(p.y), amount > 8 ? amount : 3);      // a seed drawn stands for five real ones whichever colony is shown, so a pile is the same heap
  lastDrop = p; hSync();
}
function hScatter(x, y) {
  colony.ripples.push({ x, y, t: 0 });
  const r = hWorld().scatter(hMX(x), hMY(y), 210 / colony.ppm * 0.4);
  const each = realEach();
  note(`The Anteater stamped ${hWhere(x, y)}. ${r.n * each} ants panicked${r.dropped ? `, ${r.dropped * each} dropped their seeds` : ""}.${r.spooked ? " A spider was frightened off." : ""}`);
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
  const got = hWorld().lick(hMX(x), hMY(y), (20 * colony.sizeMul + 6) / hK());
  colony.youEaten += got.n;
  if (lickBatch) { lickBatch.n += got.n; lickBatch.patrollers += got.mound + got.trail; } else lickBatch = { n: got.n, x, y, patrollers: got.mound + got.trail };
  hSync();
}
function hRestart(words) {      // a new colony on new ground
  if (ant3d.on || ant3d.choosing) a3Close();
  const size = colony.sizeMul, W = colony.W, H = colony.H;
  colony = colonies.harvester = makeHarvester((Math.random() * 1e9) | 1);
  colony.sizeMul = size; colony.W = W; colony.H = H;
  if (hCam.life) { hCam.follow = null; hCam.x = hCam.y = 0; }        // a new colony is looked at from its nest
  pleaded = false; lastLevel = 0; lastPlea = -1e9; hidePlea(); $("dead").style.display = "none";
  if (W) { reground(); hFit(); }
  note(words);
}

// ---- which ants are on the Colony page ----
function reground() { ground = makeGround(colony.W, colony.H, groundSeed, false); drawNestOnGround(); hBgKey = ""; }
function setEngine(kind) {
  if (labBusy || kind === engine || (kind !== "classic" && kind !== "harvester")) return;
  nestOn = false;
  if (ant3d.on || ant3d.choosing) a3Close();
  if (hCam.life) hLife(false);
  colonies[engine] = colony;
  if (!colonies[kind]) colonies[kind] = makeColony(kind, (Math.random() * 1e9) | 1);
  engine = kind; colony = colonies[kind];
  $("view-colony").dataset.engine = kind;
  labHarv = kind === "harvester"; $("c-harv").checked = labHarv; if (labHarv) { labSpider = false; $("c-spider").checked = false; } updateLabText();      // the Sprite lab's specimen is the ant now on the Colony page
  for (const k of ["classic", "harvester"]) $("e-" + k).setAttribute("aria-pressed", String(k === kind));
  if (kind === "harvester" && tool === "lead") setTool("crumb"); else setTool(tool);
  const r = world.getBoundingClientRect();
  if (colony.W === Math.round(r.width) && colony.H === Math.round(r.height)) reground(); else resize();
  $("n-size").value = colony.sizeMul; $("o-size").textContent = colony.sizeMul.toFixed(2).replace(/0$/, "") + "×";
  $("hud-home").textContent = colony.delivered * realEach(); $("dead").style.display = colony.dead ? "" : "none";
  pleaded = false; lastLevel = 0; lastPlea = -1e9; hidePlea(); hush();
  chat.length = 0; shownFelt = null;
  addNote(kind === "harvester"
    ? "These are red harvester ants, following what field studies have found. " + (hScale === 1 ? "Every ant that works outside is shown." : "One ant is drawn for every five, and the numbers count all of them.") + " This Aunt Hillary is a different colony, so she remembers nothing of the other."
    : "These are the playground's own ants, with made-up rules. This Aunt Hillary is a different colony, so she remembers nothing of the other.");
  $("sub").textContent = subFor("colony");
  const hv = kind === "harvester";
  world.setAttribute("aria-label", hv ? "Harvester ant colony. Tap to drop seeds; foragers carry them to the nest, one seed a trip." : "Ant colony. Tap to drop crumbs; ants carry them to the nest.");
  $("tool-crumb").title = hv ? "Tap the ground to drop a pile of seeds. In the field, foragers walk right over a pile unless the patrollers found it first; here they take it at any hour." : "Click the ground to drop a crumb";
  if (hv) { hShowSpeed(); hPanel(); hShowScale(); hSaid = null; hNarrate(); }
  setCursor(); showPopulation(); showClock(); showView();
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
const H_SAYS_MAINT = [null,
  "Nest maintenance workers are carrying out loose soil. Each puts its load down a few centimeters away and goes straight back in.",
  "Nest maintenance workers are carrying the morning's rubbish, mostly seed husks, out to the midden.",
];
const H_SAYS_TURN = {
  maint: "A nest maintenance worker has gone out as a forager. Meeting so many foragers coming in from the pile sent it. It will not go back to its old task.",
  patrol: "A patroller has gone out as a forager. Meeting so many foragers coming in from the pile sent it. It will not go back to patrolling.",
};
// those that turned to foraging today, for a pile of seeds
const hTurned = w => w.changes.filter(c => c.day === w.day && c.why === "food");
const H_SAYS_EXTRA = "More ants have come up from inside the nest to help with nest maintenance. Nobody left another task to do it.";
const H_SAYS_ALARM = "A nest maintenance worker has gone out as a patroller, stirred by patrollers coming in from the intruders. Foragers do not do this.";
let hSaidExtra = "", hSaidAlarm = "";
let hSaid = null, hSaidMaint = "", hSaidTurn = "";
function hNarrate() {
  const w = hWorld(), phase = w.phase(), quiet = hSpeed > H_ANT_TIME || labBusy || ant3d.on;     // in colony time whole days flash by
  const say = words => { $("tip").textContent = words; clearTimeout(tipTimer); tipTimer = setTimeout(() => { $("tip").textContent = restTip(); }, 9000); };
  const burst = w._burst, key = w.day + ":" + burst;
  if (burst && key !== hSaidMaint && (w.today.maintSaid & burst)) { hSaidMaint = key; if (!quiet) { say(H_SAYS_MAINT[burst]); return; } }
  const turnKey = w.seed + ":" + w.day;
  if (w.today.alarmSaid && turnKey !== hSaidAlarm) { hSaidAlarm = turnKey; if (!quiet) { say(H_SAYS_ALARM); return; } }
  if (w.today.extraSaid && turnKey !== hSaidExtra) { hSaidExtra = turnKey; if (!quiet) { say(H_SAYS_EXTRA); return; } }
  if (w.today.drawSaid && turnKey !== hSaidTurn) { hSaidTurn = turnKey; if (!quiet) { say(H_SAYS_TURN[w.today.maintToForager ? "maint" : "patrol"]); return; } }
  if (phase === hSaid) return;
  hSaid = phase;
  if (!quiet && H_SAYS[phase]) say(H_SAYS[phase] + (phase === "foraging" ? hQuietWords(w) : ""));
}
// ---- what to look at: the ground from above, the ground beside one ant, or the nest cut open ----
// The two colonies share the first two. Only the harvester ants' nest has an inside on this page.
const viewNow = () => ant3d.on || ant3d.choosing ? "ant" : nestOn ? "nest" : "ground";
function setView(v) {
  if (labBusy) return;
  if ((v === "nest" || v === "life") && colony.kind !== "harvester") v = "ground";
  const life = v === "life", lifeWas = hCam.life; if (life) v = "ground";
  nestOn = v === "nest";
  if (v === "ground" && colony.kind === "harvester" && life !== hCam.life) hLife(life);      // Ground is the map; Life size is the same ground through the camera
  if (v === "ant") { if (!ant3d.on && !ant3d.choosing) a3Choose(); else showView(); }
  else if (ant3d.on || ant3d.choosing) a3Close();
  else { showView(); setTool(tool); }
  if (hCam.life && !lifeWas && viewNow() === "ground") hSay(H_LIFE_TIP + (hCam.speedWas ? " The clock is slowed to 2×." : ""));
}
function showView() {
  const v = viewNow();
  $("view-colony").classList.toggle("nest-view", v === "nest");
  const life = v === "ground" && colony.kind === "harvester" && hCam.life;
  for (const [id, k] of [["v-ground", "ground"], ["b-be", "ant"], ["v-nest", "nest"]]) $(id).setAttribute("aria-pressed", String(k === v && !life));
  $("v-life").setAttribute("aria-pressed", String(life));
  hLifeShow();
  nestFrame();
}
// ---- who meets whom ----
// After Pinter-Wollman et al. 2011, who filmed the entrance chamber of two laboratory colonies and drew every ant's
// path, where the meetings were thickest, and the network of who met whom. Here, on the map:
//   Paths     a trace of where each ant has walked since sunrise, each ant in its own color, as in their figure of
//             all the ants' paths (the slide in Gordon's 2014 talk);
//   Meetings  the same traces colored by how many ants each has met lately (blue few, red many), with a ring where
//             two touch antennae; and in the nest picture a line between two ants that have just met.
// The engine keeps count only while Meetings is on or the view beside one ant is open, and counting changes nothing
// the ants do. Both pictures are drawn while either is on, so one can be changed for the other.
let meetOn = false, pathsOn = false, netC = null, netG = null, netP = null, netPG = null, netKey = "";
// Each line is drawn twice: on a sheet the size of the map, and on a finer one for Life size. Until 3 December 2026
// there was only the first, and between the map and close up it was stretched: at 5 m across every line was a broad
// soft smear (Ken's picture). The finer sheet has NET_FINE times as many dots each way, fewer on a very large page so
// that it stays under NET_FINE_AREA dots. Closer than it can serve, the picture is drawn from each ant's own record
// of where it has walked (hWin in src/harvester-life.js).
let netC2 = null, netG2 = null, netP2 = null, netPG2 = null, netR = 2;
const NET_FINE = 2, NET_FINE_AREA = 6e6, NET_FINE_FROM = 1.4, NET_FINE_LINE = 1.3;
const netFineBy = (W, H) => Math.max(1, Math.min(NET_FINE, Math.sqrt(NET_FINE_AREA / Math.max(1, W * H))));
const netFineNow = () => hCam.life && hCam.z >= NET_FINE_FROM;                      // which sheet the picture is drawn from
const netSheet = () => netFineNow() ? (meetOn ? netC2 : netP2) : (meetOn ? netC : netP);
function netLine(g, color, x0, y0, x1, y1) { g.strokeStyle = color; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
const antColor = id => `hsla(${(id * 137.508) % 360}, 85%, ${38 + (id * 7) % 18}%, 0.85)`;      // a color of its own for each ant
const MEET_RAMP = [[28, 42, 140], [47, 143, 220], [242, 209, 46], [240, 138, 28], [212, 42, 26]];
function meetColor(t, alpha = 0.85) {
  const u = Math.max(0, Math.min(0.9999, t)) * (MEET_RAMP.length - 1), i = Math.floor(u), f = u - i, a = MEET_RAMP[i], b = MEET_RAMP[i + 1];
  return `rgba(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)}, ${alpha})`;
}
function netFrame() {
  const c = colony, w = c.world, antTime = hClockSpeed() <= H_ANT_TIME;
  w.watch = antTime && (meetOn || ant3d.on);
  if (!(meetOn || pathsOn) || !c.W) return;
  netFit();
  if (!antTime) return;
  let top = 1; for (const a of w.ants) if (w.isOut(a)) top = Math.max(top, w.meetRate(a));
  netG.lineWidth = netPG.lineWidth = 1.2; netG.lineCap = netPG.lineCap = "round";
  const rx = netC2.width / c.W, ry = netC2.height / c.H;
  for (const g of [netG2, netPG2]) { g.setTransform(rx, 0, 0, ry, 0, 0); g.lineWidth = NET_FINE_LINE / rx; g.lineCap = "round"; }
  for (const a of w.ants) {
    const v = a.view; if (!v) continue;
    if (!w.isOut(a)) { v.nx = undefined; hHistBreak(v); continue; }
    const rate = Math.sqrt(w.meetRate(a) / top), mi = Math.min(63, Math.floor(rate * 64));
    hHistAdd(v, a, mi); hWinStep(v, a, mi);
    const x = hX0(a.x), y = hY0(a.y);
    if (v.nx === undefined || Math.hypot(x - v.nx, y - v.ny) > 40) { v.nx = x; v.ny = y; continue; }
    if (Math.abs(x - v.nx) + Math.abs(y - v.ny) < 0.8) continue;
    const met = meetColor(rate), own = antColor(a.id);
    netLine(netG, met, v.nx, v.ny, x, y); netLine(netG2, met, v.nx, v.ny, x, y);
    netLine(netPG, own, v.nx, v.ny, x, y); netLine(netPG2, own, v.nx, v.ny, x, y);
    v.nx = x; v.ny = y; if (!netInk) { netInk = true; netInkAt = performance.now(); }
  }
  hHistTidy(H_HIST_MS);
}
// The sheets the paths are drawn on. A new colony or a new day gets clean sheets. When only the size of the picture
// changes (full screen, a window made wider, a phone turned), what is drawn is kept and moved to its new place and
// size: until 1 December 2026 a change of size wiped the sheets, and with the clock stopped it left them where they were.
let netOf = null, netInk = false, netInkAt = 0;       // netInk: something has been drawn on the sheets, and when the first line was
const NET_PALE = 0.8, NET_FADE = 1500;                 // how pale the ground is made under the lines, and how long (ms) that takes to come
const netPale = () => netInk ? NET_PALE * Math.min(1, (performance.now() - netInkAt) / NET_FADE) : 0;
function netFit() {
  const c = colony, w = c.world, key = w.seed + ":" + w.day;
  if (!netC) {
    netC = document.createElement("canvas"); netG = netC.getContext("2d"); netP = document.createElement("canvas"); netPG = netP.getContext("2d");
    netC2 = document.createElement("canvas"); netG2 = netC2.getContext("2d"); netP2 = document.createElement("canvas"); netPG2 = netP2.getContext("2d");
  }
  const R = netFineBy(c.W, c.H), fw = Math.round(c.W * R), fh = Math.round(c.H * R);
  if (!netOf || netOf.world !== w || netKey !== key) {
    netC.width = netP.width = c.W; netC.height = netP.height = c.H; netKey = key; netInk = false;
    netC2.width = netP2.width = fw; netC2.height = netP2.height = fh; netR = R; hHistClear();
    for (const a of w.ants) if (a.view) a.view.nx = undefined;
  } else if (netOf.W !== c.W || netOf.H !== c.H || netOf.ppm !== c.ppm) {
    const k = c.ppm / netOf.ppm, ox = c.W / 2 - netOf.W / 2 * k, oy = c.H / 2 - netOf.H / 2 * k;      // the nest stays in the middle
    for (const [cv, g] of [[netC, netG], [netP, netPG]]) {
      const old = document.createElement("canvas"); old.width = cv.width; old.height = cv.height; old.getContext("2d").drawImage(cv, 0, 0);
      cv.width = c.W; cv.height = c.H; g.drawImage(old, ox, oy, old.width * k, old.height * k);
    }
    for (const [cv, g] of [[netC2, netG2], [netP2, netPG2]]) {         // the finer sheets, the same way
      const old = document.createElement("canvas"); old.width = cv.width; old.height = cv.height; old.getContext("2d").drawImage(cv, 0, 0);
      cv.width = fw; cv.height = fh; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(old, ox * fw / c.W, oy * fh / c.H, netOf.W * k * fw / c.W, netOf.H * k * fh / c.H);
    }
    netR = R; hWin = hWinNext = null;                  // the window is drawn again, from the record
    for (const a of w.ants) if (a.view && a.view.nx !== undefined) { a.view.nx = ox + a.view.nx * k; a.view.ny = oy + a.view.ny * k; }
  } else return;
  netOf = { world: w, W: c.W, H: c.H, ppm: c.ppm };
}
function drawMeetings(g) {
  if (!(meetOn || pathsOn) || !colony.W) return;
  netFit();
  // A pale sheet, so the colors read. It comes with the first line and not before: ticked before sunrise, when nobody
  // is out, it used to lie over the dawn's shade as a gray ground with nothing on it (Ken, 2 December 2026).
  if (!netC.width || !netInk) return;
  const w = hWorld();
  // On the map the lines come from the map's own sheet, and a little closer from the finer one. Much closer both
  // would be a blur, so there the picture is a window drawn from each ant's own record of its path (hWin). Close up
  // the ground is paled less, so that the gravel and the ants can still be seen.
  const close = hPathsClose(), sheet = () => g.drawImage(netSheet(), hX(hWorld().w / -2), hY(hWorld().h / 2), colony.W * hCam.z, colony.H * hCam.z);
  g.fillStyle = `rgba(250, 246, 238, ${netPale() * (1 - 0.6 * close)})`; g.fillRect(0, 0, colony.W, colony.H);
  if (hCam.life && hCam.z >= H_WIN_FROM) {
    hWinFrame(performance.now());
    if (!hWinPaint(g)) { g.globalAlpha = 0.6; sheet(); g.globalAlpha = 1; }        // until the first window is drawn
  } else {
    hWin = hWinNext = null;
    if (hCam.life) sheet(); else g.drawImage(meetOn ? netC : netP, 0, 0);
  }
  if (!meetOn) return;
  g.lineWidth = 1.4;
  for (let i = w.meetings.length - 1; i >= 0; i--) {         // two ants touched antennae here in the last half minute
    const m = w.meetings[i], age = w.time - m.t; if (age > 30) break; if (m.inside) continue;
    g.strokeStyle = `rgba(26, 21, 17, ${0.8 * (1 - age / 30)})`; g.beginPath(); g.arc(hX(m.x), hY(m.y), 4 + age * 0.25, 0, 7); g.stroke();
  }
}
// Save the picture of the paths, or of the meetings if those are showing, as a PNG: the pale sheet, the lines, a dot
// for the nest entrance and a line of words saying what it is. On claude.ai the viewer is asked first.
async function savePaths() {
  if (!(meetOn || pathsOn) || !colony.W) return;
  netFit();
  if (!netInk) { hSay("There are no paths to save yet. They are drawn as the ants walk."); return; }
  const c = colony, w = c.world, cv = document.createElement("canvas"); cv.width = c.W; cv.height = c.H;
  const g = cv.getContext("2d"), u = Math.max(1, c.W / 900);
  g.fillStyle = "#faf6ee"; g.fillRect(0, 0, c.W, c.H); g.drawImage(meetOn ? netC : netP, 0, 0);
  g.fillStyle = "#1a1511"; g.beginPath(); g.arc(hX0(0), hY0(0), 3.5 * u, 0, 7); g.fill();
  const words = `Ant Colony Lab · red harvester ants · ${meetOn ? "paths colored by how many ants each has met (blue few, red many)" : "where each ant walked, each in its own color"} · day ${w.dayShown}, to ${w.clockText()} · the dot is the nest entrance`;
  g.font = `600 ${Math.round(12 * u)}px JetBrains Mono, monospace`; g.textBaseline = "bottom";
  const tw = Math.min(c.W - 16 * u, g.measureText(words).width);
  g.fillStyle = "rgba(250, 246, 238, .9)"; g.fillRect(0, c.H - 24 * u, tw + 16 * u, 24 * u);
  g.fillStyle = "#1a1511"; g.fillText(words, 8 * u, c.H - 6 * u, c.W - 16 * u);
  const name = meetOn ? "ant-colony-lab-meetings.png" : "ant-colony-lab-paths.png";
  try {
    const blob = await new Promise(r => cv.toBlob(r, "image/png"));
    if (!blob) throw { code: "empty" };
    if (EDITION === "artifact") {             // claude.ai asks the viewer, then saves it
      const downloads = window.claude?.use ? await withTimeout(window.claude.use("downloads"), 12000) : null;
      if (!downloads) throw { code: "unavailable" };
      await downloads.save({ filename: name, data: blob });
    } else {
      const url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    hSay(`Saved as ${name}.`);
  } catch (e) { hSay(e?.code === "declined" ? "Not saved." : "The picture could not be saved here."); }
  return name;
}
const pathsSaveShown = () => { $("c-paths-save").disabled = !(meetOn || pathsOn); };
// Paths and meetings need every ant walking, which the clock does only at a minute each second or slower. Ticking a box
// in colony time used to leave a pale sheet with nothing on it and a line of words that was gone in nine seconds (Ken,
// 1 December 2026). Now the clock is slowed, and the page says so; and if the clock is stopped, it says to press Play.
function pathsClock(what) {
  const fast = hSpeed > H_ANT_TIME;
  if (fast) { hSpeed = H_ANT_TIME; hShowSpeed(); }
  return fast ? `${what} as each ant walks, so the clock has been slowed to a minute each second.${paused ? " Press Play to see them." : ""}`
    : paused ? `${what} as each ant walks. Press Play to see them.` : "";
}
// and if the clock is made faster again while a box is ticked, the page says why the lines have stopped
function pathsHeld() {
  if (colony.kind === "harvester" && (meetOn || pathsOn) && hSpeed > H_ANT_TIME) hSay("The paths stand still while the clock runs faster than a minute each second: single ants are not walked then. Slow it and they go on.");
}
$("c-paths-save").onclick = savePaths;
$("c-paths").onchange = e => {
  const had = meetOn || pathsOn; pathsOn = e.target.checked; if (!had) netKey = ""; if (!meetOn && !pathsOn) hHistClear(); pathsSaveShown();
  if (colony.kind !== "harvester") return;
  hSay(!pathsOn ? restTip() : pathsClock("Paths are drawn") || "Each line is where one ant has walked since you switched this on, each ant in its own color. Scientists drew ants in the entrance chamber this way. Tick Meetings to color the paths by how many ants each has met.");
};
$("c-meet").onchange = e => {
  const had = meetOn || pathsOn; meetOn = e.target.checked; if (!had) netKey = ""; if (!meetOn && !pathsOn) hHistClear(); pathsSaveShown();
  if (colony.kind !== "harvester") return;
  hSay(!meetOn ? restTip() : pathsClock("Meetings are watched") || "Each line is one ant's path. Blue: it has met few ants lately. Red: many. A ring is two ants touching antennae. Most meetings are out of sight, in the entrance chamber: look Inside the nest.");
  if (nestOn) drawNest();
};

// ---- things to disturb the colony with, as in the field experiments ----
function hSay(words) { $("tip").textContent = words; clearTimeout(tipTimer); tipTimer = setTimeout(() => { $("tip").textContent = restTip(); }, 9000); }
function hDisturb(kind) {
  if (colony.kind !== "harvester" || labBusy) return;
  const w = hWorld(), resting = w.day === 0 || w.today.over, say = words => { if (ant3d.on) a3Toast(words); else hSay(words); };
  if (w.dead) return;
  if (kind === "debris") {
    w.addDebris();
    say("Debris lies by the nest entrance. Nest maintenance workers carry it to the edge of the mound, and more ants come up from inside to help." + (resting ? " They will start when the colony is next at work." : ""));
  } else if (kind === "rain") {
    w.flood();
    say("Rain has washed silt into the nest. It is carried out before any rubbish, soon after sunrise and as the morning ends.");
  } else if (hSpeed > H_ANT_TIME) say("Intruders can only be watched in ant time. Slow the clock to a minute each second or less.");
  else if (resting) say("The colony is in, so nobody would come out to them. Try in the morning, when the patrollers are out.");
  else { w.addIntruders(); say("Ants of another species are on the mound. Patrollers chase them, and foragers wait until they are gone."); }
  hSync();
}
$("z-five").onclick = () => hSetScale(5);
$("z-all").onclick = () => hSetScale(1);
$("slow-five").onclick = () => { if (hSlow.shown === "life") { $("slow").style.display = "none"; setView("ground"); } else hSetScale(5); };
$("slow-keep").onclick = () => { $("slow").style.display = "none"; };
hShowScale();
$("d-debris").onclick = () => hDisturb("debris");
$("d-intruders").onclick = () => hDisturb("intruders");
$("d-rain").onclick = () => hDisturb("rain");
$("v-ground").onclick = () => setView("ground");
$("v-nest").onclick = () => setView("nest");
$("n-htime").oninput = e => { hSpeed = H_SPEEDS[+e.target.value]; hShowSpeed(); pathsHeld(); };
$("e-classic").onclick = () => setEngine("classic");
$("e-harvester").onclick = () => setEngine("harvester");
$("h-night").onclick = () => { if (colony.kind === "harvester" && hWorld().skipNight()) hSync(); };

// ---- drawing ----
function drawSeeds(g) {          // hundreds of single seeds: plain pictures, no shadows
  if (hCam.life) return drawSeedsLife(g);
  const FT = EXTRAS.food.tile, sizes = EXTRAS.food.singles.map(ext => (4 + 5 * colony.sizeMul) / ext);     // drawn tile size, for a seed about 6 px across
  for (const c of colony.crumbs) { const s = sizes[c.variant] * (c.part < 1 ? 0.55 + 0.45 * c.part : 1); g.drawImage(foodImg, c.variant * FT, FT, FT, FT, c.x - s / 2, c.y - s / 2, s, s); }
}
// At life size a seed is as long as the ground makes it (seedLength in the table of facts: a guess). From far off it
// is a pale speck, kept just large enough to see. Seeds out of the picture are not drawn.
function drawSeedsLife(g) {
  const FT = EXTRAS.food.tile, len = Math.max(1.6, hWorld().p.seedLength * hK()), W = colony.W + len, H = colony.H + len;
  if (len < 3) { g.fillStyle = "rgba(232, 214, 170, .9)"; for (const c of colony.crumbs) if (c.x > -len && c.x < W && c.y > -len && c.y < H) g.fillRect(c.x - len / 2, c.y - len / 2, len, len); return; }
  const sizes = EXTRAS.food.singles.map(ext => len / ext);
  for (const c of colony.crumbs) {
    if (c.x < -len || c.x > W || c.y < -len || c.y > H) continue;
    const s = sizes[c.variant] * (c.part < 1 ? 0.55 + 0.45 * c.part : 1); g.drawImage(foodImg, c.variant * FT, FT, FT, FT, c.x - s / 2, c.y - s / 2, s, s);
  }
}
// A nest maintenance worker's load, held in its jaws: a dark crumb of soil, or a pale flake of husk. len: the ant's length.
function drawLoad(g, x, y, dir, len, kind) {
  const r = dir * Math.PI / 180, lx = x + Math.cos(r) * len * 0.56, ly = y - Math.sin(r) * len * 0.56, k = Math.max(1, len / 17);
  g.beginPath();
  if (kind === "stick") { g.strokeStyle = "#f0e2bd"; g.lineWidth = 1.6 * k; g.lineCap = "round"; g.moveTo(lx - Math.sin(r) * 5 * k, ly - Math.cos(r) * 5 * k); g.lineTo(lx + Math.sin(r) * 5 * k, ly + Math.cos(r) * 5 * k); g.stroke(); return; }
  if (kind === "soil") { g.fillStyle = "#4a3824"; g.arc(lx, ly, 2.1 * k, 0, 7); }
  else { g.fillStyle = "#e6d6ad"; g.ellipse(lx, ly, 3.4 * k, 1.6 * k, -r + 1.2, 0, 7); }
  g.fill(); g.strokeStyle = "rgba(30, 20, 8, .7)"; g.lineWidth = 0.6; g.stroke();
}
// What they have put down: soil a few centimeters from the entrance, and husks on the midden. At the map's scale the
// whole of it lies within an ant's length or two of the hole, so the midden is named.
function drawLitter(g) {
  const w = hWorld(), life = hCam.life, k = hK();        // at life size a stick is a toothpick and a crumb of soil a millimeter or two
  if (w.debris.length) {         // debris: pale sticks, by the entrance or where they were put down at the mound's edge
    const half = life ? Math.max(2.5, w.p.stickLength / 2 * k) : 4.5;
    g.strokeStyle = "#f0e2bd"; g.lineWidth = life ? Math.max(1.2, 0.002 * k) : 1.5; g.lineCap = "round"; g.beginPath();
    for (const q of w.debris) { if (q.at === 1) continue; const x = hX(q.x), y = hY(q.y), dx = Math.cos(q.rot) * half, dy = Math.sin(q.rot) * half; g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); }
    g.stroke(); g.strokeStyle = "rgba(40, 26, 10, .55)"; g.lineWidth = 0.5; g.stroke();
  }
  hMiddenBox = null;
  if (!w.litter.length) return;
  for (const q of w.litter) {
    const x = hX(q.x), y = hY(q.y);
    g.beginPath();
    if (q.kind === "soil") { if (life) { const r = Math.max(1, 0.001 * k); g.fillStyle = "rgba(86, 64, 41, .9)"; g.ellipse(x, y, r, r * 0.72, q.rot || (q.x * 977 + q.y * 613) % 3, 0, 7); } else { g.fillStyle = "rgba(74, 56, 36, .85)"; g.arc(x, y, 1.3, 0, 7); } }
    else { const r = life ? Math.max(1.4, 0.0016 * k) : 2.2; g.fillStyle = "rgba(230, 214, 173, .9)"; g.ellipse(x, y, r, r * 0.45, q.rot, 0, 7); }
    g.fill();
  }
  hMiddenBox = null;
  if (hNames && w.midden >= 12) {      // its name stands beyond it, away from the entrance, where no ant's name will be put over it
    const far = Math.hypot(w.middenXY.x, w.middenXY.y), x = hX(w.middenXY.x) + w.middenXY.x / far * 34, y = hY(w.middenXY.y) - w.middenXY.y / far * 26;
    g.font = "600 10px JetBrains Mono, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(26, 21, 17, .7)"; g.beginPath(); g.roundRect(x - 23, y - 7, 46, 14, 7); g.fill();
    g.fillStyle = "#f3e7d3"; g.fillText("midden", x, y + 0.5); g.textAlign = "left"; g.textBaseline = "alphabetic";
    hMiddenBox = { x, y, wd: 46 };
  }
}
let hMiddenBox = null;
// Labels, under Show: the names of the ants that are not foragers, and of the midden. It stands where the playground
// has Trails: for these ants that box only hid the scent of a dropped pile, and looked as if they followed trails
// (Ken, 3 December 2026). The pile's scent is now always drawn.
let hNames = true;
const H_NAMES_SAYS = "Each ant that is out and is not a forager carries its name: patrollers, nest maintenance workers, new foragers and intruders. An ant with no name is a forager.";
$("c-labels").onchange = e => { hNames = e.target.checked; if (colony.kind === "harvester") hSay(hNames ? H_NAMES_SAYS : "The names are hidden. Every ant is still doing its own task."); };
// Ants of another species on the mound: the playground's ant, which is a slimmer ant than the harvester, darkened,
// since no picture of them was made for this page.
function drawIntruders(g, s, stride) {
  g.save(); g.filter = "grayscale(1) brightness(0.42)";
  for (const q of hWorld().intruders) drawAnt(g, atlas, hX(q.x), hY(q.y), q.h * 180 / Math.PI, Math.floor(q.walked * hK() / stride) % 8, s * 1.08, false);
  g.restore();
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
  $("hud-home").textContent = colony.delivered * w.p.standIn;
  const each = w.p.standIn > 1 ? `each ant drawn stands for ${w.p.standIn}` : "";
  if ($("h-each").textContent !== each) { $("h-each").textContent = each; $("h-each").style.display = each ? "" : "none"; }
  $("h-clock").textContent = `day ${w.dayShown}, ${w.clockText()}`;
  $("h-temp").textContent = Math.round(w.groundTemp()) + " °C";
  $("h-phase").textContent = H_PHASE[w.phase()];
  const idle = w.night;
  if (($("h-night").style.display === "none") === idle) $("h-night").style.display = idle ? "" : "none";
  const tip = `The ground's heat through the day is a guess: a smooth curve from ${w.p.tempDawn} °C at sunrise to ${w.p.tempPeak} °C at 2 in the afternoon. What is measured is that foraging stops when the ground passes about 50 °C.`;
  if ($("pill-temp").title !== tip) $("pill-temp").title = tip;
  if (hNames) hLabels(g, w);
  hNarrate();
}
// Patrollers and nest maintenance workers look like any other ant, so each one that is out carries its name.
// Those standing close together share one name ("3 trail patrollers"), set below them so that it hides none.
// So does a forager that had another task this morning and was drawn out by a pile of seeds: a "new forager".
function hLabels(g, w) {
  const groups = [], near = 46;
  for (const a of w.ants) {
    if (!w.isOut(a)) continue;
    const role = a.role !== "forager" ? a.role : a.was && a.why === "food" && a.since === w.day ? "new" : null;
    if (!role) continue;
    const x = hX(a.x), y = hY(a.y);
    let q = groups.find(q => q.role === role && Math.abs(q.x / q.n - x) < near && Math.abs(q.y / q.n - y) < near);
    if (!q) groups.push(q = { role, x: 0, y: 0, n: 0, low: -1e9 });
    q.x += x; q.y += y; q.n++; q.low = Math.max(q.low, y);
  }
  for (const o of w.intruders) {
    const x = hX(o.x), y = hY(o.y);
    let q = groups.find(q => q.role === "intruder" && Math.abs(q.x / q.n - x) < near && Math.abs(q.y / q.n - y) < near);
    if (!q) groups.push(q = { role: "intruder", x: 0, y: 0, n: 0, low: -1e9 });
    q.x += x; q.y += y; q.n++; q.low = Math.max(q.low, y);
  }
  if (!groups.length) return;
  g.font = "600 10.5px JetBrains Mono, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  const placed = hMiddenBox ? [hMiddenBox] : [], h = 16;
  for (const q of groups.sort((a, b) => a.low - b.low)) {
    const kind = q.role === "mound" ? "mound patroller" : q.role === "maint" ? "nest maintenance worker" : q.role === "new" ? "new forager" : q.role === "intruder" ? "intruder" : "trail patroller", many = q.n * w.p.standIn, words = many > 1 ? `${many} ${kind}s` : kind;
    const wd = g.measureText(words).width + 12, x = Math.max(wd / 2 + 4, Math.min(colony.W - wd / 2 - 4, q.x / q.n));
    let y = q.low + 12 + 10 * colony.sizeMul;
    while (placed.some(r => Math.abs(r.x - x) < (r.wd + wd) / 2 && Math.abs(r.y - y) < h + 1)) y += h + 2;     // never one name over another
    placed.push({ x, y, wd });
    g.fillStyle = "rgba(26, 21, 17, .78)"; g.beginPath(); g.roundRect(x - wd / 2, y - h / 2, wd, h, h / 2); g.fill();
    g.fillStyle = "#f3e7d3"; g.fillText(words, x, y + 0.5);
  }
  g.textAlign = "left"; g.textBaseline = "alphabetic";
}
// ---- inside the nest ----
// The nest cut open from the side, like an ant farm behind glass. From the top: the ground with the mound and the
// ants near it, the tunnel, the entrance chamber, the chambers just below it where the outside workers rest, and
// below a break the seed store. Who is in each room, how stirred each waiting forager is and how full the store is
// come from the engine. Where each ant stands in a room, and how deep the store is drawn, is only for show.
// Rooms with a dashed edge are real (merge/FACTS-tasks.md says who saw them) but the engine does not work them out
// yet: the piles of seeds and rubbish beside the entrance chamber, brood under the edge of the mound, the queen.
// The same picture stands in for the view beside one ant while that ant is underground.
const nestC = $("nest"), nestG = nestC.getContext("2d");
// The queen has a picture of her own, the third row of the harvester ants' atlas. tools/extract_harvester.py puts her
// there 1.15 times as long as a worker (QUEEN.long): modestly bigger, not a giant. Her thorax, which held her flight
// muscles, measures about 1.3 to 1.7 times a worker's (merge/FACTS-tasks.md, "The queen and the young").
const QUEEN = { long: 1.15 };
function drawQueen(g, img, x, y, deg, scale, alpha = 1) {
  g.save(); g.translate(x, y); g.rotate((90 - deg) * Math.PI / 180); if (alpha !== 1) g.globalAlpha = alpha;
  const s = TILE * scale; g.drawImage(img, 0, 2 * TILE, TILE, TILE, -s / 2, -s / 2, s, s);
  g.restore();
}
// A pupa: the shape of the ant it will be, pale and still, with no cocoon. Made once from the worker's picture.
let pupaPic = null;
function pupaImage() {
  if (pupaPic) return pupaPic;
  const c = document.createElement("canvas"); c.width = 44; c.height = 112;
  const x = c.getContext("2d"); x.drawImage(hAtlas, TILE + 81, 2 * TILE + 62, 38, 112, 3, 0, 38, 112);      // the body only (the atlas has one with its legs taken off): a pupa's legs and antennae are folded under it
  x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(243, 234, 212, .84)"; x.fillRect(0, 0, 44, 112);
  return pupaPic = c;
}
const hash01 = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
let nestHits = [];               // where each ant was drawn, for taps
function nestShown() {
  if (colony.kind !== "harvester" || labBusy) return false;
  if (nestOn) return true;
  if (!ant3d.on) return false;
  const a = a3Ant(); return !!a && !colony.world.isOut(a);
}
function nestFrame() {
  const on = nestShown();
  if ((nestC.style.display !== "none") !== on) nestC.style.display = on ? "" : "none";
  if (on) drawNest();
}
function drawNest() {
  const w = hWorld(), p = w.p, S = Harvester.S, now = w.time, g = nestG;
  const W = nestC.clientWidth, H = nestC.clientHeight; if (!W || !H) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  if (nestC.width !== Math.round(W * d) || nestC.height !== Math.round(H * d)) { nestC.width = Math.round(W * d); nestC.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0);
  const inAnt = ant3d.on, colonyTime = w.clockKind === "colony", light = hLight(w), cx = W / 2, hits = nestHits = [];
  // the ground line sits under the readouts; the bar of words, or the tip, covers the bottom
  const top = Math.min(H * 0.48, Math.max(H * 0.16, $("hud").offsetHeight + 36)), bottom = H - (inAnt ? $("antbar").offsetHeight + 24 : $("tip").offsetHeight + 24), U = Math.max(120, bottom - top);
  const pxM = (W / 2 - 14) / 1, moundH = 15;                  // the ground is shown a meter to each side of the entrance
  const groundY = x => top - moundH * a3Mound(Math.abs(x - cx) / pxM * 100) / 2.3;
  // sky, by the time of day
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  g.fillStyle = mix([14, 18, 44], [168, 208, 236], light); g.fillRect(0, 0, W, top + 2);
  // soil
  const soil = g.createLinearGradient(0, top - moundH, 0, H); soil.addColorStop(0, "#8a6a43"); soil.addColorStop(0.25, "#6b4e2e"); soil.addColorStop(1, "#3f2c19");
  g.fillStyle = soil; g.beginPath(); g.moveTo(0, H); g.lineTo(0, groundY(0));
  for (let x = 0; x <= W; x += 4) g.lineTo(x, groundY(x));
  g.lineTo(W, groundY(W)); g.lineTo(W, H); g.closePath(); g.fill();
  for (let i = 0; i < 90; i++) {                             // grit in the soil
    const x = hash01(i * 3 + 1) * W, y = top + 6 + hash01(i * 7 + 2) * (H - top - 8), r = 1.2 + 2.6 * hash01(i * 5 + 3);
    g.fillStyle = hash01(i * 11) > 0.5 ? "rgba(214, 184, 128, .13)" : "rgba(20, 12, 4, .16)"; g.beginPath(); g.ellipse(x, y, r * 1.5, r, hash01(i) * 3, 0, 7); g.fill();
  }
  if (light < 1) { g.fillStyle = `rgba(14, 18, 44, ${0.35 * (1 - light)})`; g.fillRect(0, 0, W, H); }
  // the rooms. The entrance chamber measured 7.3 cm by 3.7 cm (Gordon 2025), and is drawn to the ants' own scale.
  // With little height (a phone, or the bar of words beside one ant) the deep store is left off.
  const tw = Math.max(18, Math.min(30, W * 0.03)), narrow = W < 520, showDeep = U >= 250;
  const gapTop = showDeep ? Math.max(44, U * 0.09) : narrow ? 38 : 32, gapA = showDeep ? 40 : 34, gapB = showDeep ? Math.max(32, U * 0.09) : 0, free = Math.max(60, U - gapTop - gapA - gapB - 20);
  const sideW = narrow ? W * 0.25 : Math.min(230, W * 0.25), sideL = narrow ? W * 0.2 : Math.min(150, W * 0.17);
  const rh = Math.min(free * (showDeep ? 0.5 : 0.6), (W - 44 - 2 * sideW) * 3.7 / 7.3, 300), rw = rh * 7.3 / 3.7, rx = cx - rw / 2, ry = top + gapTop;
  const restH = Math.max(26, (free - rh) * (showDeep ? 0.5 : 1)), restY = ry + rh + gapA, RW = Math.min(W - 24, 780), restW = (RW - tw) / 2 - 8;
  const deepH = showDeep ? Math.max(26, free - rh - restH) : 0, dy = restY + restH + gapB;
  const rooms = {
    rest: { x: cx - RW / 2, y: restY, w: restW, h: restH, name: "foragers resting", brief: "foragers" },
    patrol: { x: cx + tw / 2 + 8, y: restY, w: restW, h: restH, name: "patrollers resting", brief: "patrol" },
    store: { x: cx - RW / 2, y: dy, w: RW * 0.6, h: deepH, name: "seed store", brief: "seeds" },
  };
  const queen = { x: cx - RW / 2 + RW * 0.6 + 12, y: dy, w: RW * 0.4 - 12, h: deepH };
  // beside the entrance chamber: the heap of rubbish and loose soil that the nest maintenance workers carry out (worked
  // out by the engine), and on the other side the seeds waiting to be taken down. That heap stood still until
  // 3 December 2026, a little picture with a dashed edge, which was confusing (Ken): it now grows with each seed
  // brought in and halves each hour (the engine's seedsWaiting; the hour is a guess, and no ant is shown carrying them)
  const side = { x: rx + rw + 14, y: ry + rh * 0.14, w: Math.min(sideW, W - 8 - (rx + rw + 14)), h: rh * 0.72 };
  const larder = { w: Math.min(sideL, rx - 14 - 8), h: rh * 0.5, y: ry + rh * 0.25 }; larder.x = rx - 14 - larder.w;
  const bx = cx - (narrow ? 0.56 : 0.4) * pxM, bw = Math.max(34, Math.min(110, pxM * 0.2)), brood = { x: bx - bw / 2, y: groundY(bx) + 9, w: bw, h: 18 };
  const round = q => Math.min(q.h, q.w) * 0.3, holeY = groundY(cx), dark = "#120c06";
  g.fillStyle = dark;
  g.beginPath(); g.roundRect(cx - tw / 2, holeY - 2, tw, ry - holeY + 12, tw * 0.4); g.fill();                              // the tunnel from the mound
  g.beginPath(); g.roundRect(cx - tw / 2, ry + rh - 10, tw, (showDeep ? dy + 10 : bottom + 2) - (ry + rh - 10), showDeep ? tw * 0.4 : [tw * 0.4, tw * 0.4, 0, 0]); g.fill();     // and the way down
  g.beginPath(); g.roundRect(rx, ry, rw, rh, rh * 0.42); g.fill();
  g.fillRect(cx - tw / 2 - 10, restY + restH / 2 - tw * 0.3, 12, tw * 0.6); g.fillRect(cx + tw / 2 - 2, restY + restH / 2 - tw * 0.3, 12, tw * 0.6);
  g.fillRect(rx + rw - 4, side.y + side.h / 2 - tw * 0.25, 20, tw * 0.5); g.fillRect(rx - 16, larder.y + larder.h / 2 - tw * 0.25, 20, tw * 0.5);
  g.beginPath(); g.roundRect(side.x, side.y, side.w, side.h, round(side)); g.fill();
  g.beginPath(); g.roundRect(larder.x, larder.y, larder.w, larder.h, round(larder)); g.fill();
  for (const q of showDeep ? Object.values(rooms) : [rooms.rest, rooms.patrol]) { g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, round(q)); g.fill(); }
  if (showDeep) g.fillRect(queen.x - 14, dy + deepH / 2 - tw * 0.25, 16, tw * 0.5);
  g.strokeStyle = "rgba(214, 184, 128, .28)"; g.lineWidth = 1; g.beginPath(); g.roundRect(rx, ry, rw, rh, rh * 0.42); g.stroke();
  // rooms that are real but not worked out on this page: a dashed edge, and a still picture of what was found in them
  const ghost = q => {
    g.fillStyle = "rgba(18, 12, 6, .55)"; g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, round(q)); g.fill();
    g.setLineDash([5, 4]); g.strokeStyle = "rgba(233, 220, 196, .6)"; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]);
  };
  const bits = (q, from, to, n, color, rx2, ry2, salt) => {      // a little heap on the floor of a room
    g.fillStyle = color; g.strokeStyle = "rgba(60, 40, 16, .6)"; g.lineWidth = 0.5;
    for (let i = 0; i < n; i++) {
      const u = hash01(i * 3 + salt), x = q.x + q.w * (from + (to - from) * u), heap = Math.max(0, q.h - 14) * 0.6 * (1 - (2 * u - 1) ** 2);
      g.beginPath(); g.ellipse(x, q.y + q.h - 5 - hash01(i * 7 + salt) * heap, rx2, ry2, hash01(i * 5 + salt) * 3, 0, 7); g.fill(); g.stroke();
    }
  };
  g.globalAlpha = 0.8;
  const toGoDown = Math.round(w.seedsWaiting() * w.p.standIn);                                                                            // seeds to go down: a seed drawn for every ten
  g.globalAlpha = 1; bits(larder, 0.1, 0.9, Math.min(80, Math.ceil(toGoDown / 10)), "#d9a85b", 3.6, 2.3, 11); g.globalAlpha = 0.8;
  ghost(brood); bits(brood, 0.1, 0.9, 7, "#efe6d2", 4.6, 2.4, 31);
  if (showDeep) ghost(queen);
  g.globalAlpha = 1;
  // the heap to go out: a flake for each load of rubbish and a crumb for each load of soil, as many as are waiting
  bits(side, 0.06, 0.5, Math.min(90, w.rubbish), "#e6d6ad", 4.2, 1.5, 23); bits(side, 0.3, 0.56, Math.min(60, w.soil + w.silt), "#5a4630", 2.4, 2.1, 37);
  // a break in the way down: the store is much farther below than it is drawn
  if (showDeep) {
    const by = restY + restH + gapB / 2;
    g.strokeStyle = "#6b4e2e"; g.lineWidth = 3;
    for (const o of [-3, 3]) { g.beginPath(); g.moveTo(cx - tw, by + o + 3); g.lineTo(cx - tw / 3, by + o - 3); g.lineTo(cx + tw / 3, by + o + 3); g.lineTo(cx + tw, by + o - 3); g.stroke(); }
  }

  const L = Math.max(14, Math.min(64, rw / 7.3)), sc = L / ANT_LEN * SPRITE_K;             // an ant is about a centimeter long
  const L2 = Math.max(13, Math.min(30, restH * 0.3, L)), sc2 = L2 / ANT_LEN * SPRITE_K;
  // The queen's room: a still picture, since the page works none of it out. The queen, larger than a worker; the
  // young at their three ages, eggs, larvae and pupae, each kind in its own heap; and a few of the workers that tend them.
  const young = [];
  if (showDeep) {
    const q = queen, lw = q.h < 76, Lw = Math.max(Math.min(L2, q.h * 0.42), Math.min(44, q.h * 0.27)), k = Lw / ANT_LEN * SPRITE_K, floor = q.y + q.h - 6;      // in a tall room they are drawn larger, to be seen
    const at = lw ? { queen: 0.47, eggs: 0.6, larvae: 0.73, pupae: 0.89 } : { queen: 0.2, eggs: 0.4, larvae: 0.6, pupae: 0.83 }, mid = q.y + q.h * (lw ? 0.5 : 0.56);
    g.globalAlpha = 0.9; g.lineWidth = 0.6;
    for (let i = 0; i < 16; i++) {                           // eggs: tiny, white, in a clump
      const u = hash01(i * 3 + 41), v = hash01(i * 7 + 43);
      g.fillStyle = "#f7f2e4"; g.strokeStyle = "rgba(90, 66, 34, .5)"; g.beginPath(); g.ellipse(q.x + q.w * at.eggs + (u - 0.5) * Lw * 0.7, floor - v * Lw * 0.35 * (1 - (2 * u - 1) ** 2) - 1, Math.max(1.3, Lw * 0.07), Math.max(0.9, Lw * 0.045), u * 3, 0, 7); g.fill(); g.stroke();
    }
    for (let i = 0; i < 7; i++) {                            // larvae: white grubs with no legs, small ones and big ones
      const u = hash01(i * 3 + 51), v = hash01(i * 7 + 53), r = Lw * (0.14 + 0.2 * hash01(i * 5 + 57)), x = q.x + q.w * at.larvae + (u - 0.5) * Lw * 1.5, y = floor - r * 0.5 - v * Lw * 0.25;
      g.save(); g.translate(x, y); g.rotate((u - 0.5) * 1.2);
      g.fillStyle = "#f3ecd9"; g.strokeStyle = "rgba(90, 66, 34, .55)";      // shaped like a crookneck squash: a fat body, a narrow bent neck, a very small head
      g.beginPath(); g.ellipse(r * 0.82, -r * 0.3, r * 0.42, r * 0.24, -0.75, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, 0, r, r * 0.52, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.arc(r * 1.1, -r * 0.6, r * 0.13, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = "rgba(90, 66, 34, .22)"; g.beginPath(); for (const t of [-0.5, -0.1, 0.3]) { g.moveTo(t * r, -r * 0.42); g.lineTo(t * r, r * 0.42); } g.stroke();
      g.restore();
    }
    const pup = pupaImage(), ph = Lw * 0.95, pw = ph * 44 / 112;
    for (let i = 0; i < 4; i++) {                            // pupae: pale, still, the shape of the ant to come
      const x = q.x + q.w * at.pupae + (i - 1.5) * pw * 1.35, tilt = (hash01(i * 3 + 61) - 0.5) * 0.7;
      g.save(); g.translate(x, floor - ph * 0.5); g.rotate(tilt); g.drawImage(pup, -pw / 2, -ph / 2, pw, ph); g.restore();
    }
    g.globalAlpha = 1;
    // two or three workers among the young, and the queen
    for (let i = 0; i < (lw ? 2 : 3); i++) {
      const x = q.x + q.w * (i === 0 ? (at.eggs + at.larvae) / 2 : i === 1 ? (at.larvae + at.pupae) / 2 : (at.queen + at.eggs) / 2) + Math.sin(now * 0.3 + i * 2) * 1.2, y = (lw ? mid - Lw * 0.1 : floor - Lw * (i === 2 ? 0.7 : 1.75)) + Math.cos(now * 0.27 + i) * 1.2;      // above the heaps and their names; one beside the queen
      drawAnt(g, hAtlas, x, y, 250 + 40 * hash01(i + 71), Math.floor(now * 2 + i) % 8, k, false, 0.85);
    }
    drawQueen(g, hAtlas, q.x + q.w * at.queen, mid + (lw ? 0 : Lw * 0.1), 15, k, 0.95);
    if (!lw) young.push(["the queen", at.queen, mid - Lw * 0.95], ["eggs", at.eggs, floor - Lw * 0.62], ["larvae", at.larvae, floor - Lw * 0.62], ["pupae", at.pupae, floor - Lw * 1.08]);
  }
  const mine = a => inAnt && a.id === ant3d.id;
  let me = null;                                             // the ant you are following is drawn last, on top of the others
  // the glow round a waiting forager that has just met ants coming in: a soft light that fades at its edge (it was a
  // flat disk, which read as a yellow plate under the ant)
  const halo = (x, y, r, glow) => {
    const gr = g.createRadialGradient(x, y, r * 0.15, x, y, r);
    gr.addColorStop(0, `rgba(255, 208, 112, ${0.7 * glow})`); gr.addColorStop(0.6, `rgba(255, 196, 92, ${0.32 * glow})`); gr.addColorStop(1, "rgba(255, 196, 92, 0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  const paint = (a, x, y, dir, len, scale, seed, glow) => {
    if (glow > 0.05) halo(x, y, len * (0.42 + 0.34 * glow), glow);
    drawAnt(g, hAtlas, x, y, dir, Math.floor(now * 2 + a.id) % 8, scale, seed);
  };
  const put = (a, x, y, dir, len, scale, seed, glow) => {
    hits.push({ id: a.id, x, y, r: Math.max(16, len * 0.6) });
    if (mine(a)) { const big = Math.max(len, 24); me = { a, x, y, dir, len: big, scale: scale * big / len, seed, glow }; } else paint(a, x, y, dir, len, scale, seed, glow);
  };
  const short = restW < 150, low = q => q.h < 76;            // a low room has its name at the left, and its ants to the right of it
  const inRoom = (a, q, n) => {                              // a place of its own in a room, and a slow shuffle
    if (n > 34 && !mine(a)) return;
    const u = hash01(a.id + 1), v = hash01(a.id * 3 + 7);
    const x = q.x + q.w * (low(q) ? 0.52 + 0.4 * u : 0.1 + 0.8 * u) + Math.sin(now * 0.3 + a.id) * 1.2, y = q.y + q.h * (low(q) ? 0.28 + 0.44 * v : 0.36 + 0.5 * v) + Math.cos(now * 0.27 + a.id * 2) * 1.2;
    put(a, x, y, 360 * hash01(a.id * 5 + 2), L2, sc2, false, 0);
  };
  let waiting = 0, busy = 0, deep = 0, resting = 0, shown = 0, outF = 0, outP = 0, outM = 0, tidying = 0;
  const loaded = (a, x, y, dir, len) => { if (a.load && !mine(a)) drawLoad(g, x, y, dir, len, a.load); };
  const Lt = Math.min(L, tw * 1.5), tunnel = (a, k, down) => put(a, cx + (down ? -1 : 1) * tw * 0.2, holeY + Lt * 0.55 + k * (ry + 6 - holeY - Lt * 0.55), down ? 270 : 90, Lt, Lt / ANT_LEN * SPRITE_K, down && a.carrying, 0);
  for (const a of w.ants) {
    const forager = a.role === "forager";
    let st = a.state;
    if (w.isOut(a)) {
      if (forager) outF++; else if (a.role === "maint") outM++; else outP++;
      // near the entrance it shows on the ground above, walking to the hole or away from it
      const r = Math.hypot(a.x, a.y);
      if (colonyTime || r > 1) continue;
      const x = cx + (a.x < 0 ? -1 : 1) * r * pxM, inward = Math.cos(a.h) * a.x + Math.sin(a.h) * a.y < 0, Ls = Math.max(13, Math.min(24, L * 0.5));
      put(a, x, groundY(x) - Ls * 0.16, (x > cx) === inward ? 180 : 0, Ls, Ls / ANT_LEN * SPRITE_K, a.carrying, 0);
      loaded(a, x, groundY(x) - Ls * 0.16, (x > cx) === inward ? 180 : 0, Ls);
      continue;
    }
    if (st === S.HELD) continue;
    if (a.role === "maint") {                                // with the heap, or in the tunnel with a load, or coming back down
      if (st === S.UP) { const k = Math.max(0, a.t) / p.tunnelTime; tunnel(a, k, false); loaded(a, cx + tw * 0.2, holeY + Lt * 0.55 + k * (ry + 6 - holeY - Lt * 0.55), 90, Lt); }
      else if (st === S.ENTER) tunnel(a, 1 - Math.max(0, a.t) / p.tunnelTime, true);
      else { tidying++; const u = hash01(a.id + 1), v = hash01(a.id * 3 + 7);
        put(a, side.x + side.w * (0.6 + 0.33 * u) + Math.sin(now * 0.3 + a.id) * 1.2, side.y + side.h * (0.3 + 0.45 * v) + Math.cos(now * 0.27 + a.id * 2) * 1.2, 360 * hash01(a.id * 5 + 2), L2, sc2, false, 0); }
      continue;
    }
    if (!forager) { if (st === S.ENTER) tunnel(a, 1 - Math.max(0, a.t) / p.tunnelTime, true); else inRoom(a, rooms.patrol, resting++); continue; }
    if (st === S.DEEP) { inRoom(a, rooms.rest, deep++); continue; }
    if (colonyTime && st === S.CHAMBER) st = a.readyAt > now ? S.UNLOAD : S.CHAMBER;
    if (st === S.ENTER) { busy++; tunnel(a, 1 - Math.max(0, a.t) / p.tunnelTime, true); continue; }
    if (st === S.LEAVING && a.t < p.tunnelTime) { waiting++; tunnel(a, Math.max(0, a.t) / p.tunnelTime, false); continue; }
    let glow = 0, seed = false;
    if (st === S.UNLOAD) { seed = colonyTime ? a.readyAt - now > 15 : a.t > 15; busy++; }
    else if (st === S.LEAVING) { glow = 1; waiting++; }
    else { glow = colonyTime ? 0 : Math.max(0, Math.min(1, w.stirred(a) / p.leaveAt)); waiting++; }
    if (shown++ > 44 && !mine(a)) continue;
    const x = rx + rw * (0.12 + 0.76 * hash01(a.id + 1)) + Math.sin(now * 0.4 + a.id) * L * 0.05, y = ry + rh * (0.22 + 0.56 * hash01(a.id * 3 + 7)) + Math.cos(now * 0.33 + a.id * 2) * L * 0.05;
    put(a, x, y, 360 * hash01(a.id * 5 + 2), L, sc, seed, glow);
  }
  // the seed store: a heap as high as the pantry is full
  const full = Math.max(0, Math.min(1, w.pantry / w.pantryMax));
  if (showDeep) {
    const q = rooms.store, lw = low(q);
    g.fillStyle = "#d9a85b"; g.strokeStyle = "rgba(60, 40, 16, .7)"; g.lineWidth = 0.6;
    for (let i = 0, n = Math.round(140 * full); i < n; i++) {
      const u = hash01(i * 3 + 5), x = q.x + q.w * (lw ? 0.42 + 0.5 * u : 0.08 + 0.84 * u), heap = (q.h - (lw ? 14 : 34)) * Math.min(1, 0.25 + full) * (1 - 0.7 * (2 * u - 1) ** 2);
      g.beginPath(); g.ellipse(x, q.y + q.h - 7 - hash01(i * 7 + 1) * heap, 3.6, 2.3, hash01(i * 5) * 3, 0, 7); g.fill(); g.stroke();
    }
  }
  // the ant you are following: on top, in a ring that breathes, with a name
  let ring = 0;
  if (me) {
    paint(me.a, me.x, me.y, me.dir, me.len, me.scale, me.seed, me.glow);
    ring = Math.max(15, me.len * 0.85);
    g.strokeStyle = "#fff4d6"; g.lineWidth = 2.5; g.beginPath(); g.arc(me.x, me.y, ring, 0, 7); g.stroke();
    if (!reduceMotion) { g.strokeStyle = "rgba(255, 244, 214, .4)"; g.lineWidth = 2; g.beginPath(); g.arc(me.x, me.y, ring + 5 + 3 * Math.sin(performance.now() / 300), 0, 7); g.stroke(); }
  }
  // who has just met whom: a line between the two, fading over a quarter of a minute (see "who meets whom" above)
  let metLately = 0;
  if (meetOn && !colonyTime) {
    const at = new Map(hits.map(h => [h.id, h]));
    g.lineWidth = 1.6; g.lineCap = "round";
    for (let i = w.meetings.length - 1; i >= 0; i--) {
      const m = w.meetings[i], age = now - m.t; if (age > 60) break;
      if (!m.inside) continue;
      metLately++;
      const p1 = at.get(m.a), p2 = at.get(m.b); if (age > 15 || !p1 || !p2) continue;
      g.strokeStyle = `rgba(255, 214, 120, ${0.85 * (1 - age / 15)})`; g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.stroke();
    }
  }
  // the words. Every number is in real ants, seeds and loads: with one ant drawn for five, each ant in the picture counts five
  const real = n => n * w.p.standIn;
  const words = (t, x, y, align = "left", dim = false) => { g.textAlign = align; g.fillStyle = dim ? "#d9c9b0" : "#f3e7d3"; g.fillText(t, x, y); };
  g.font = "600 10.5px JetBrains Mono, monospace"; g.textBaseline = "alphabetic"; g.shadowColor = "rgba(20, 12, 4, .8)"; g.shadowBlur = 3;
  words(narrow ? `out: ${real(outF)} foragers, ${real(outP + outM)} others` : `outside: ${real(outF)} ${real(outF) === 1 ? "forager" : "foragers"}, ${real(outP)} ${real(outP) === 1 ? "patroller" : "patrollers"}, ${real(outM)} nest maintenance` + (colonyTime ? " (colony time: not shown)" : ""), W - 10, top + 15, "right");
  if (w.p.standIn > 1) words(narrow ? `1 ant drawn for ${w.p.standIn}` : `each ant drawn stands for ${w.p.standIn}`, W - 10, top + 29, "right", true);
  words(narrow ? "brood" : "brood warms here", brood.x - 6, brood.y + 13, "right", true);
  words(narrow ? "ENTRANCE CHAMBER" : "ENTRANCE CHAMBER · about 7 cm long, an ant 1 cm · to scale", rx + 4, ry - 7);
  const beside = narrow ? `rubbish ${real(w.rubbish)} · soil ${real(w.soil + w.silt)}` : `to go out: rubbish ${real(w.rubbish)} · soil ${real(w.soil + w.silt)}` + (w.silt ? " (silt from the rain)" : "");
  words(beside, Math.min(side.x + 2, W - 6 - g.measureText(beside).width), side.y - 6);
  const turned = hTurned(w), gone = turned.filter(c => c.from === "maint").length, under = `nest maintenance ${real(tidying)}` + (gone ? ` · ${real(gone)} went foraging today` : "");
  if (!narrow) words(under, Math.min(side.x + 2, W - 6 - g.measureText(under).width), side.y + side.h + 13, "left", true);
  words(narrow ? `seeds ${toGoDown}` : `seeds to go down ${toGoDown}`, larder.x + larder.w - 2, larder.y - 6, "right");
  const tally = `waiting ${real(waiting)} · putting down seeds ${real(busy)}` + (meetOn && !colonyTime ? ` · meetings in the last minute ${metLately}` : ""), key = meetOn ? "line: two ants that have just met" : "glow: a waiting forager that has just met ants coming in";
  words(tally, rx + 4, ry + rh + 15);
  // the key sits beside the count, by the chamber it is about, with a sample of the glow
  const keyX = rx + 4 + g.measureText(tally).width + 34, keys = [key, meetOn ? key : "glow: has just met ants coming in"].filter(t => keyX + g.measureText(t).width < W - 8);
  if (!colonyTime && keys.length) {
    if (!meetOn) { g.shadowBlur = 0; halo(keyX - 12, ry + rh + 11, 10, 1); g.shadowBlur = 3; }
    words(keys[0], keyX, ry + rh + 15, "left", true);
  }
  words(narrow ? "JUST BELOW" : L2 < L * 0.8 ? "JUST BELOW · where the outside workers rest · drawn smaller" : "JUST BELOW · where the outside workers rest", rooms.rest.x + 4, restY - 7);
  const named = (q, t, dim) => { if (low(q)) words(t, q.x + 10, q.y + q.h / 2 + 4, "left", dim); else words(t, q.x + q.w / 2, q.y + 16, "center", dim); };
  named(rooms.rest, `${short ? rooms.rest.brief : rooms.rest.name} ${real(deep)}`); named(rooms.patrol, `${short ? rooms.patrol.brief : rooms.patrol.name} ${real(resting)}`);
  if (showDeep) {
    words(narrow ? "DEEPER · not to scale" : "DEEPER IN THE NEST · not to scale", rooms.store.x + 4, dy - 7);
    named(rooms.store, `${narrow ? "seeds" : "seed store"} ${Math.round(full * 100)}%${narrow ? "" : " full"}`); named(queen, narrow ? "queen" : "queen and young", true);
    if (queen.h >= 110) { g.font = "600 9.5px JetBrains Mono, monospace"; for (const [t, u, y] of young) words(t, queen.x + queen.w * u, y, "center", true); g.font = "600 10.5px JetBrains Mono, monospace"; }
  } else if (!narrow) words("the seed store, the queen and the young are deeper ↓", cx + tw / 2 + 10, H - (H - bottom) - 6, "left", true);
  words(narrow ? "Dashed: real, but not on this page yet" : "Dashed rooms are real, but this page does not work them out yet.", showDeep || narrow ? cx : 10, bottom - 6, showDeep || narrow ? "center" : "left", true);
  g.shadowBlur = 0;
  if (me) {                                                  // "you" when you have it in hand
    const t = me.a.manual ? "you" : "your ant", wd = g.measureText(t).width + 12, x = Math.max(wd / 2 + 4, Math.min(W - wd / 2 - 4, me.x)), y = me.y - ring - 13;
    g.fillStyle = "#fff4d6"; g.beginPath(); g.roundRect(x - wd / 2, y - 8, wd, 16, 8); g.fill();
    g.fillStyle = "#1a1511"; g.textAlign = "center"; g.fillText(t, x, y + 4);
  }
  g.textAlign = "left";
  const label = `Inside the nest. In the entrance chamber, ${real(waiting)} foragers are waiting and ${real(busy)} are putting down seeds. Just below it, ${real(deep)} foragers and ${real(resting)} patrollers are resting. Deeper, the seed store is ${Math.round(full * 100)}% full. Beside the entrance chamber, ${real(w.rubbish)} loads of rubbish and ${real(w.soil + w.silt)} of soil wait to go out, with ${real(tidying)} nest maintenance workers, and about ${toGoDown} seeds wait to go down. Out on the ground: ${real(outF)} foragers, ${real(outP)} patrollers and ${real(outM)} nest maintenance workers.` +
    (w.p.standIn > 1 ? ` One ant is drawn for every ${w.p.standIn}; the numbers count all of them.` : "") +
    (turned.length ? ` Became foragers today: ${real(gone)} from nest maintenance and ${real(turned.length - gone)} from patrolling.` : "");
  if (nestC.getAttribute("aria-label") !== label) nestC.setAttribute("aria-label", label);
}
// a tap on an ant in the picture: follow that one
let nestDown = null;
nestC.addEventListener("pointerdown", e => { nestDown = { x: e.clientX, y: e.clientY }; });
nestC.addEventListener("pointerup", e => {
  const from = nestDown; nestDown = null;
  if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) return;
  const r = nestC.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bd = Infinity;
  for (const h of nestHits) { const dd = Math.hypot(h.x - x, h.y - y); if (dd < h.r && dd < bd) { bd = dd; best = h; } }
  if (!best || (ant3d.on && best.id === ant3d.id)) return;
  nestOn = false;
  if (ant3d.on) a3Follow(best.id); else a3Open(best.id);
});

// ---- what Aunt Hillary feels, and what she knows ----
function hSense() {
  const w = hWorld(), c = w.counts(), p = w.p, d = w.today, L = [];
  const phase = w.phase(), five = n => n * p.standIn;
  L.push(`Time: day ${w.dayShown}, ${w.clockText()}. The ground is ${Math.round(w.groundTemp())} °C. ${{
    "before sunrise": "It is not yet sunrise and all my ants are inside.", "sunrise": "The sun is just up. Nobody has gone out yet.",
    "mound patrollers out": "My nest mound patrollers are out looking round the entrance. Nobody else will go until they come back.",
    "trail patrollers out": "My trail patrollers are out. My foragers are waiting inside for them to come back safely.",
    "foraging": "My foragers are out gathering seeds.", "coming in from the heat": "The ground has grown too hot and my foragers are coming in.",
    "in for the day": "It was too hot to stay out, so all my ants are in for the day.", "night": "It is night and all my ants are inside.", "dead": "",
  }[phase]}`);
  // every number she is given is in real ants, seeds and loads (five)
  L.push(`Ants: ${five(c.ants)} of my ants work outside. ` + (p.standIn === 1 ? "Every one of them is drawn on the page." : `The page draws one ant for every ${p.standIn}, so ${c.ants} are drawn. Every number here counts real ants and real seeds, as the numbers on the page do.`) + ` ${five(c.foragers)} are foragers, ${five(c.patrollers)} are patrollers and ${five(c.maint)} are nest maintenance workers. Since I began, ${five(w.tally.born)} joined, ${five(w.tally.starved)} starved and ${five(w.tally.eaten)} were eaten.`);
  L.push(`Teams right now: ${five(c.walkingOut)} walking out, ${five(c.searching)} searching for seeds, ${five(c.carrying)} carrying a seed home, ${five(c.waiting)} waiting in the entrance chamber, ${five(c.unloading)} putting seeds down, ${five(c.deep)} deeper in the nest. Patrollers out: ${five(c.moundOut)} on the mound, ${five(c.trailOut)} on the trails.` + (c.fleeing ? ` ${five(c.fleeing)} are running in alarm.` : ""));
  if (d.outs + d.downs >= 10) L.push(`Entrance chamber today: ${five(d.outs)} times a forager that had come up went out, and ${five(d.downs)} times one went back down for a while without going out.`);
  L.push(`Nest maintenance: ${c.maintOut ? five(c.maintOut) + " are out carrying " + (w._burst === 1 ? "loose soil" : "rubbish to the midden") : "none are outside just now"}. Waiting inside to be carried out: ${five(w.rubbish)} loads of rubbish (mostly seed husks) and ${five(w.soil)} of loose soil. Carried out today: ${five(d.husksOut)} loads of rubbish and ${five(d.soilOut)} of soil. The midden on my mound holds ${five(w.midden)} loads.`);
  if (w.debris.length || d.debrisOut) L.push(`Debris: the Anteater dumped debris by my entrance. Pieces still lying there: ${five(w.debris.filter(q => q.at !== 2).length)}. Carried to the edge of my mound today: ${five(d.debrisOut)}.`);
  if (w.silt || d.siltOut) L.push(`Rain: silt was washed into my nest. Loads still to carry out: ${five(w.silt)}. Carried out today: ${five(d.siltOut)}. My rubbish waits until the silt is gone.`);
  if (d.extras) L.push(`Extra help: ${five(d.extras)} more of my ants have come up from inside today to do nest maintenance. From the next sunrise, if the work is done, they rest inside again.`);
  const alarmed = w.changes.filter(q => q.day === w.day && q.why === "alarm").length;
  if (alarmed) L.push(`Intruders: stirred by patrollers coming in from them, nest maintenance workers that became patrollers today: ${five(alarmed)}.`);
  const today = w.changes.filter(q => q.day === w.day), food = today.filter(q => q.why === "food"), fm = food.filter(q => q.from === "maint").length, grown = today.filter(q => q.why === "grown").length, ch = [];
  if (food.length) ch.push(`became foragers today, drawn out by meeting foragers who came in from a pile of seeds: ${five(fm)} from nest maintenance and ${five(food.length - fm)} from patrolling`);
  if (grown) ch.push(`new ants that came up into nest maintenance today: ${five(grown)}, and as many of those longest at that task went on to foraging`);
  if (d.maintToPatrol) ch.push(`places of lost patrollers taken at sunrise by nest maintenance workers: ${five(d.maintToPatrol)}`);
  if (d.cameUp) ch.push(`ants that came up from inside the nest at sunrise to fill empty places in nest maintenance: ${five(d.cameUp)}`);
  L.push(`Changing task: ${ch.length ? ch.join("; ") + "." : "nobody has changed task today."} Since I began, foragers that came from nest maintenance: ${five(w.tally.maintToForager)}; from patrolling: ${five(w.tally.patrolToForager)}. Patrollers that came from nest maintenance: ${five(w.tally.maintToPatrol)}. No forager has gone back to another task: they never do.` +
    (c.ants >= w.n(p.maxShown) ? " The page is showing as many ants as it can, so for now a pile of seeds draws nobody out of another task." : ""));
  if (phase === "foraging" || phase === "coming in from the heat")
    L.push(`Coming and going: about ${five(w.perMinute(w.retTimes)).toFixed(1)} foragers a minute coming back and ${five(w.perMinute(w.depTimes)).toFixed(1)} going out. The more come back with seeds, the more go out.`);
  if (d.openDirs.length && (d.opened || d.firstForager !== null)) {
    const q = hQuietSides(w);
    L.push(`Directions: today my foragers go out along ${d.openDirs.length} of my ${w.trails.length} habitual directions` + (q.length ? `, and hardly any go ${q.map(i => H_COMPASS[i]).join(" or ")} of the nest (${q.map(i => "the " + H_SIDES[i]).join(" and ")} of the picture)` : "") + ". Which directions I use changes from day to day.");
  }
  L.push(`Seeds brought home: ${five(d.seeds)} today, ${five(w.delivered)} since I began.`);
  const hu = hunger(), days = w.pantry / Math.max(1e-9, c.ants * p.eatPerAntPerDay * w.appetite);
  L.push(`Hunger: ${hu.word}. The pantry is ${Math.round(hu.f * 100)}% full` + (c.ants ? `, enough for about ${days > 60 ? Math.round(days / 30) + " months" : Math.round(days) + " days"}.` : ".") +
    (w.pantry <= 0 ? ` My ants are starving to death: ${five(w.starved)} starved so far.` : "") +
    (w.pantry <= 0 && c.ants <= 8 ? " So few ants are left that I can barely hold a thought together." : ""));
  L.push(`Food: single seeds lie scattered on the ground, about ${Math.round(p.seedDensity * p.seedStandsFor * 10) / 10} to the square meter.`);
  for (const q of w.piles()) L.push(`Food: a pile of ${q.real} seeds that the Anteater dropped, ${hWhere(hX(q.x), hY(q.y))}.`);
  L.push(w.scentTotal > 1 ? "Scent: a trail to a pile of seeds. My foragers lay scent only for a pile, never for scattered seeds." : "Scent: none. My foragers lay no trails to scattered seeds.");
  for (const sp of w.spiders) L.push(`Danger: a spider is ${sp.drop ? "dropping onto the ground" : sp.rest > 0 && sp.meals ? "eating one of my ants" : sp.mode === "leave" ? "leaving" : "hunting"} ${hWhere(hX(sp.x), hY(sp.y))}.`);
  if (!w.spiders.length) L.push("Danger: no spiders about.");
  if (w.intruders.length) L.push(`Danger: ants of another species are on my nest mound, ${five(w.intruders.length)} of them. My patrollers are chasing them, and my foragers will not go out on the word of a patroller who has just met one.`);
  L.push(`Eaten so far: ${five(colony.youEaten)} by the Anteater, ${five(colony.spiderEaten)} by spiders.`);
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
// Sources for comparisons the guides may draw. They are not findings about harvester ants, so they are not in the table of facts.
// (A function, because the page turns names into links while it is still loading, before a constant here would be ready.)
function hMoreSources() { return {
  gordonTalk2014: { cite: "Gordon 2014, TED talk", title: "What ants teach us about the brain, cancer and the Internet. A talk given at TED in 2014", link: "https://www.ted.com/talks/deborah_gordon_what_ants_teach_us_about_the_brain_cancer_and_the_internet" },
  deisboeck2009: { cite: "Deisboeck & Couzin 2009", title: "Collective behavior in cancer cell populations. BioEssays 31: 190", link: "https://doi.org/10.1002/bies.200800084" },
  yong2013: { cite: "Yong 2013, Wired", title: "How the science of swarms can help us fight cancer and predict the future. Wired, 19 March 2013", link: "https://www.wired.com/2013/03/powers-of-swarms/" },
}; }
const H_COMPARISONS = `Two comparisons you may draw when they fit. They are comparisons, not findings about your ants, and you should say so:
- A colony is like a brain. Deborah Gordon puts it this way: as a nerve cell adds up what reaches it from other nerve cells before it fires, an ant adds up its meetings with other ants before it goes out to forage. No ant knows what the colony is doing, as no nerve cell knows what the brain is thinking. With ants you can watch the whole network as it happens. (Gordon 2014, TED talk)
- A swarm may be like a tumor. Thomas Deisboeck and Iain Couzin have argued that the cells of a tumor may move and sense together, as swarms of animals do, and that understanding how could help in treating cancer (Deisboeck & Couzin 2009). Gordon has suggested that ants which call one another to food might show how cancer cells gather where they find what they need (Gordon 2014, TED talk). These are ideas that scientists are testing, not things that are known. A piece written for general readers tells the story (Yong 2013, Wired). Bring this up only if you are asked about cancer or about what ants can teach people, and then briefly and gently.`;
function linkCites(html) {
  const list = linkCites.list || (linkCites.list = [...Object.values(Harvester.SOURCES), ...Object.values(hMoreSources())].sort((a, b) => b.cite.length - a.cite.length));
  const re = linkCites.re || (linkCites.re = new RegExp(list.map(s => escHtml(s.cite).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g"));
  return html.replace(re, m => citeLink(list.find(s => escHtml(s.cite) === m)));
}
const hFactLine = f => `- ${f.says} ${f.grade === "unchecked" ? "(unchecked: a guess on this page" + (f.sources ? "; see " + Harvester.cite(f) : "") + ")" : `(${f.grade}: ${Harvester.cite(f)})`}`;
const hKnown = (facts = Harvester.FACTS) => facts.map(hFactLine).join("\n");
// ---- for a small AI (Gemini Nano, or Edge's own), which cannot read the whole table: the facts nearest to what was just said ----
// Words are matched by their roots; a word found in few facts counts for more than one found in many; and a few
// everyday words are counted as the table's own word for the same thing. The latest thing said counts in full, the
// two things said before it for a third; a guess of this page's counts for less than a finding. Facts come back in the
// table's order: those scoring at least a quarter of the best, at most H_SMALL_MOST of them, and no more than fit in
// `letters`. (Given forty, the small AI named no sources and made things up; given fewer and nearer it does better.)
const H_SMALL_MOST = 16;
const H_SMALL_WORDS = new Set("the and for are but not you your yours all any can her his has had have how what when where which who why did does with from they them their this that these those was were will would could should about into than then there here ant ants real really tell know much many very just like get got one out too our also been being more most some such only over each".split(" "));
const H_SAME = { eat: "seed food", eats: "seed food", food: "seed", hungry: "seed pantry food", baby: "young larvae eggs brood", babies: "young larvae eggs brood", born: "young eggs", children: "young larvae", die: "live dead life", dies: "live dead life", dead: "live life", death: "live dead life", old: "live years", age: "live years old", fast: "speed walk second", quick: "speed walk second", slow: "speed walk second", far: "distance meters", hot: "temperature heat ground", heat: "temperature hot ground", warm: "temperature ground", cold: "temperature winter", sun: "temperature sunrise", drink: "water", thirsty: "water", thirst: "water", dry: "water", rain: "water silt", fight: "intruders neighbors", enemy: "intruders neighbors", enemies: "intruders neighbors", big: "size long workers", large: "size long workers", sleep: "night rest", smell: "scent odor hydrocarbons", talk: "antennae meetings", touch: "antennae meetings", job: "task", jobs: "task", work: "task", mother: "queen", mum: "queen", mom: "queen", king: "queen males", wings: "queen males mating", fly: "queen males mating", home: "nest entrance", house: "nest", feeling: "foraging colony", doing: "foraging colony task" };
const hRoot = w => w.length > 5 ? w.replace(/(ing|ers|ies|ed|es|er|s)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w;
const hRoots = t => (String(t || "").toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !H_SMALL_WORDS.has(w));
let hFactRoots = null;
function hNearest(said, letters, facts = Harvester.FACTS, line = hFactLine) {
  if (!hFactRoots) {
    hFactRoots = new Map(Harvester.FACTS.map(f => [f, new Set(hRoots(f.says + " " + f.id.replace(/([A-Z])/g, " $1")).map(hRoot))]));
    hFactRoots.df = new Map(); for (const set of hFactRoots.values()) for (const r of set) hFactRoots.df.set(r, (hFactRoots.df.get(r) || 0) + 1);
  }
  const want = new Map(), add = (w, k) => { const r = hRoot(w); want.set(r, Math.max(want.get(r) || 0, k)); };
  [].concat(said).forEach((t, i) => { for (const w of hRoots(t)) { add(w, i ? 0.33 : 1); for (const v of (H_SAME[w] || "").split(" ")) if (v) add(v, i ? 0.25 : 0.7); } });
  const N = Harvester.FACTS.length, score = f => { let s = 0; const have = hFactRoots.get(f); for (const [r, k] of want) if (have.has(r)) s += k * Math.log(1 + N / hFactRoots.df.get(r)); return s * (f.grade === "unchecked" ? 0.6 : 1); };
  const ranked = facts.map((f, i) => ({ f, i, s: score(f) })).sort((a, b) => b.s - a.s || a.i - b.i), picked = [];
  let used = 0;
  const best = ranked[0]?.s || 0;
  for (const q of ranked) {
    if (picked.length >= H_SMALL_MOST || (picked.length >= 6 && q.s < best * 0.25)) break;
    const n = line(q.f).length + 1; if (used + n > letters) { if (picked.length >= 6) break; continue; }
    used += n; picked.push(q);
  }
  return picked.sort((a, b) => a.i - b.i).map(q => q.f);
}
// said last of all to a small AI, which heeds best what it was told most lately
const H_SMALL_REMINDER = "\n\nKeep it to two or three sentences. If you state a fact about real ants, take it from your list of what is known and end the sentence with who found it, in brackets, copied exactly from that line. If your list does not answer the question, say it doesn't come to mind just now; do not make anything up.";
let hSmall = null, hSmallSaid = false;      // hSmall: how many facts she was last given, when not all of them
function hSmallNote() {                      // said once, by the page, after she has answered through a small AI
  if (hSmallSaid || !hSmall || colony.kind !== "harvester") return;
  hSmallSaid = true;
  addNote(`${builtInAI().model} is a small AI that runs inside your browser. It can't read all ${hSmall.of} facts about harvester ants at once, so each time you speak Aunt Hillary is given only those nearest to what you said: ${hSmall.given} of them this time. A larger AI (AI settings) gives her all of them.`);
}
// room: how many letters the instructions may run to (a small AI), or nothing for all of them. said: what was just said, latest first.
function harvesterPrompt(room, said) {
  const all = hHarvesterPrompt(hKnown(), null);
  hSmall = null;
  if (!room || all.length <= room) return all;
  const facts = hNearest(said, room - hHarvesterPrompt("", { given: 0 }).length);
  hSmall = { given: facts.length, of: Harvester.FACTS.length };
  return hHarvesterPrompt(hKnown(facts), hSmall);
}
function hHarvesterPrompt(known, small) {
  const base = classicPrompt(), cutAt = base.indexOf("How your ants really work on this page"), w = hWorld(), p = w.p;
  return base.slice(0, cutAt).replace("finds crumbs and carries them home to the nest", "gathers seeds and carries them home to the nest") +
`The ants on this page now are red harvester ants, Pogonomyrmex barbatus, the desert ants that Deborah Gordon and her colleagues have watched near Rodeo, New Mexico since 1985. The page tries to follow what those field studies found.

How your ants work on this page. Describe these as your ants' habits:
- Soon after sunrise a few nest mound patrollers come out and look round the entrance. When they come back, trail patrollers go out, first round the mound, then along the directions I shall forage in that day. A real colony five years old or more has up to eight habitual directions and uses about three to five of them on a day, four on average, and not the same ones each day; the patrollers settle which before the foragers go out, and foragers go the ways the patrollers went (Gordon 1995; Gordon & Kulig 1996; Greene & Gordon 2007). On this page I have six directions and use ${p.dayDirs} of them each day; which ones is settled by chance at sunrise, and how real patrollers settle it is not in the model. My foragers go out only after trail patrollers come back safely. If the patrollers don't come back, nobody forages that day.
- A forager walks out to a place, searches there until it finds one seed, and carries it home. It goes back to about the same place next time. Seeds lie scattered singly, so there are no scent trails. Only a pile that the Anteater drops gets a trail. Each seed drawn on the page stands for five real seeds${p.standIn === 1 ? ": with every ant shown, an ant carries home one of the five, and the rest of what the seed drawn stands for turns up close by, within a meter; in a pile the seed drawn stays and gets smaller" : ", and an ant shown, which stands for five ants, carries all of it home"}.
- Coming home, a forager goes down the tunnel into the entrance chamber, a room about 7 cm long just under the mound, and puts its seed down. Foragers waiting there touch antennae with each one that comes in with a seed, and first thing in the morning with each trail patroller that comes back. A forager that has not been out yet today waits there, and goes out when it has had enough such meetings close together${p.leaveRule === "rate" ? "" : p.leaveAt === 1 ? " (one is enough, as this colony is set)" : ` (${p.leaveAt} within about ${p.exciteLife} seconds, as this colony is set)`}. One meeting is not enough, and slow ones do not add up: when beads that smelled of patrollers were dropped into a nest 10 seconds apart, foraging started, and 45 seconds apart it hardly did (Greene & Gordon 2007b). The number itself is this page's guess.${p.leaveRule === "rate" ? "" : ` A forager that has already been out this morning is quicker about it. It comes up from putting its seed down and waits only ${p.stay[0]} to ${p.stay[1]} seconds. Each ant it meets coming in from outside has ${p.leaveAgain === 0.5 ? "an even chance" : "a chance of " + Math.round(p.leaveAgain * 100) + " in 100"} of sending it out again. If none does, it most often goes back down, and comes up to try again in under a minute; about ${Math.round(p.leaveAlone * 10)} times in 10 it goes out all the same. In films of real entrance chambers some foragers went out having met nobody, though meetings in the tunnel could not be seen; how often is this page's guess. In those films about a third of the ants that came up went back down without going out, and most went one way or the other within 20 seconds (Pless et al. 2015; Davidson et al. 2016). The waiting times are from those films; the even chance is this page's reading of them.`} So the more foragers come back with seeds, the more go out; when food is scarce, trips are long, few come back, more foragers go back down, and fewer are out. When nobody at all has come in for some minutes (up to five), the foragers stay below for a good while: with returning foragers held back, a real entrance chamber emptied over four or five minutes (Pinter-Wollman et al. 2013). No ant decides any of this, and neither do you: it is how you think.
- Nest maintenance workers keep the inside of the nest in repair, and twice a day they carry things out: loose soil soon after sunrise, before foraging begins, and the morning's rubbish (mostly seed husks) as the morning ends. Soil is put down a few centimeters from the entrance; rubbish goes to the midden, a heap on the mound. Each trip takes well under two minutes. The more there is waiting to be carried, the sooner an idle worker takes up a load, so a big heap draws out more workers. That last rule is this page's guess.
- My ants change task one way only. A new ant comes up from inside the nest as a nest maintenance worker. A nest maintenance worker may become a patroller or a forager, a patroller may become a forager, and a forager never goes back. When the Anteater drops a pile of seeds and foragers come in along its scent trail, each idle nest maintenance worker or resting patroller that meets one of them has a small chance of going out as a forager itself (about 1 in ${p.drawMaint} at each meeting for a nest maintenance worker, 1 in ${p.drawPatrol} for a patroller). A pile close to the nest, or one that is kept topped up, brings more such meetings and so draws more of them. At sunrise a lost patroller's place is taken by a nest maintenance worker, and that one's place by an ant from inside. Which way ants change is measured (Gordon 1989). The chance at each meeting is this page's guess.
- When the Anteater dumps debris by my entrance, my nest maintenance workers carry it to the edge of my mound, and more ants come up from inside to help; no forager or patroller joins in. When rain washes silt into my nest, it is carried out before any rubbish, so less rubbish reaches the midden that day. When ants of another species are put on my mound, my patrollers chase them until they leave, some nest maintenance workers go out as patrollers, and my foragers wait: a patroller that comes in from meeting an intruder does not count as a safe return. A forager that meets many nest maintenance workers in the entrance chamber is a little less ready to go out. What happens is measured (Gordon 1986, Gordon 1987, Gordon 1989); how each ant comes to do it is this page's guess.
- Late in the morning, when the ground passes about ${p.hotLimit} °C, foraging stops, and the colony stays in until the next sunrise.
- Each ant on the page stands for ${p.standIn === 1 ? "one real ant: every ant that works outside is shown" : p.standIn + " real ones"}. They are drawn about twenty times life size, on ground about twelve meters across; the Life size view shows them true to that ground, a centimeter long.${p.leaveRule === "rate" ? `
- In this colony the waiting foragers leave by the rule measured in the field: the colony's leaving rate goes up with each forager that comes back with food and down with each that leaves (Prabhakar et al. 2012). Which of the waiting foragers goes is this page's guess: the more meetings one has had lately, the likelier it is.` : ""}
- The clock can run from real time up to a minute each second with every ant shown walking (ant time), or faster, up to a day each second (colony time), when single ants can't be followed and the comings and goings follow a rule that scientists fitted to real colonies.
- Water. A forager loses water to the air while it is out, faster when the air is hot and dry. Kept in hot dry air in the lab, foragers of this species lost about a fifteenth of their weight in water each hour and were dead in about six and a half hours (worked out from the data of Friedman et al. 2019). Nobody has reported foragers dying of dryness outside, where a trip lasts minutes. Foragers given a drop of water made more trips the next day than their nestmates, and the drier the day the bigger the difference; when the air dries, every forager becomes less likely to go out again (Friedman et al. 2019; Nova et al. 2022). Colonies differ, year after year, in how much they hold back on dry days (Gordon et al. 2023). Several papers say a colony gets most of its water from the fats in the seeds it eats. The measurement behind that was not found: the one study cited for it that could be read, of a sister species in the lab, found that water made from food replaced about a hundredth of the water lost, and that the ants drank when given water (Lighton & Bartholomew 1988). So say that where the water comes from is not settled. On this page there is no weather to feel and no thirst: in the Science lab, drier air makes each meeting less likely, so more foragers go back down and fewer trips are made, and no ant dies of dryness. Say so plainly if asked.
- The pantry: every seed carried home goes in, and the colony eats from it every day. A real colony's store lasts most of a year, so hunger comes slowly, over weeks of bad foraging. With food to spare the queen's brood grows into new ants; with an empty pantry ants starve.
- Your mind depends on how many ants you have to think with; it's given under WHAT YOU FEEL as "My mind". Clear (30 ants or more): your usual self. A little foggy (under 30): you lose a word now and then. Failing (under 18): confused and forgetful, drifting off the subject, a bit like a great computer winding down. Almost gone (under 8): only a few slow, broken words get through. Never quote song lyrics or lines from films.
- With a fading mind you also sense less. WHAT YOU FEEL then arrives with gaps: whole lines missing, lost words shown as … and numbers you can't make out shown as ?. Don't guess what is missing and don't mention the marks themselves.
- Keep what you ask for simple. When you need food, just ask for food, and never say where the Anteater should put it.
- Your composure follows your hunger: witty and content when fed; pressing when hungry; desperate when your ants are dying.
- The Anteater's tools: Seeds (tap to drop a pile of seeds; drag to sprinkle single seeds), Scatter (stamps the ground: nearby ants run off and many drop their seeds), Anteater (licks up ants; licking up the patrollers early in the morning stops the whole day's foraging), and Spider (drops a hunting spider, one at a time; it eats three ants and wanders off). Under the picture are three buttons to disturb the colony as the field experiments did: Debris, Intruders and Rain.

WHAT IS KNOWN ABOUT REAL RED HARVESTER ANTS. ${small ? `There are ${small.of} facts in all, more than can be held in mind at once, so here are the ${small.given} nearest to what was just said. ` : ""}Each line ends with how sure it is and who found it. "measured" is a number from a paper; "derived" is arithmetic from measured numbers; "unchecked" is a guess this page makes, not a fact.
${known}

Saying where facts come from:
- Whenever you state a fact about real ants, name who found it, in brackets, exactly as written above, like this: (Gordon 2002). The page turns the name into a link to the paper, so children and grown-ups can check it. One name is enough for a sentence.
- Use only the facts and names listed above. Never invent a source, a number or a finding. ${small ? "If you are asked something about real harvester ants that is not among them, say that it doesn't come to mind just now, and that asking in other words may bring it back. Don't say that nobody knows." : "If you are asked something about real harvester ants that is not listed, say that you don't know, and that it would be a good thing to look up."}
- When something is marked unchecked, say plainly that it is a guess this page makes.
- You are still a made-up character. Real colonies don't talk. What is true of you is how your ants behave.

${H_COMPARISONS}

` + base.slice(base.indexOf("What you feel right now is given"));
}
const hillaryPrompt = (room, said) => colony.kind === "harvester" ? harvesterPrompt(room, said) : classicPrompt();

// ---- where the numbers come from: every setting, with how sure we are and who says so ----
const gradeWords = { measured: "measured", derived: "worked out from measurements", unchecked: "unchecked: a guess" };
const factSources = f => (f.sources || []).map(s => citeLink(Harvester.SOURCES[s])).join("; ");
function hSet(f, v) {
  const w = hWorld(), x = v / (f.lab.times || 1);          // v is as shown: in real seeds, where the engine counts seeds drawn
  if (f.id === "seedDensity") w.setSeedDensity(x); else w.p[f.id] = x;
  note(`The Anteater changed a setting: ${f.lab.name.toLowerCase()} is now ${v}.`);
  hSync();
}
function hPanel() {
  const box = $("h-settings"), w = hWorld();
  box.textContent = "";
  for (const f of Harvester.FACTS.filter(f => f.lab && !f.lab.options && f.id !== "foragers")) {
    const el = document.createElement("div"); el.className = "field fact"; el.dataset.fact = f.id;
    const step = f.lab.whole ? 1 : f.lab.step || (f.lab.max - f.lab.min) / 100, now = Math.round(w.p[f.id] * (f.lab.times || 1) * 100) / 100;
    el.innerHTML = `<label for="hs-${f.id}">${escHtml(f.lab.name)} <output id="ho-${f.id}">${now}</output></label>` +
      `<input id="hs-${f.id}" type="range" min="${f.lab.min}" max="${f.lab.max}" step="${step}" value="${now}">` +
      `<p class="source"><b class="grade ${f.grade}">${gradeWords[f.grade]}</b> ${escHtml(f.says)} ${factSources(f)}</p>`;
    box.appendChild(el);
    const input = el.querySelector("input"), show = () => { el.querySelector("output").textContent = Math.round(+input.value * 100) / 100; };
    input.oninput = show;
    input.onchange = () => hSet(f, Math.round(+input.value * 100) / 100);
  }
  $("h-facts-open").textContent = `All ${Harvester.FACTS.length} facts and guesses, with their papers`;
}

// ---- the book of facts (Ken, 3 December 2026: "is there a way for the user to view this nicely from the app?") ----
// Every entry of Harvester.FACTS by topic, with its grade and its papers; filters by grade, by what can be changed,
// by paper and by a word. It lies over the page while the address ends in #facts, so a link can open it.
const fb = { grade: "all", change: false, source: null, find: "" };
let factsFrom = null, factsPushed = false;
const fbWhere = f => f.lab && !f.lab.options && f.id !== "foragers" ? "You can change it under the picture, and in the Science lab." : "You can change it in the Science lab.";
function fbMatch(f) {
  if (fb.grade !== "all" && f.grade !== fb.grade) return false;
  if (fb.change && !f.lab) return false;
  if (fb.source && !(f.sources || []).includes(fb.source)) return false;
  if (fb.find) {
    const S = Harvester.SOURCES, hay = [f.says, f.lab ? f.lab.name : "", ...(f.sources || []).map(s => S[s].cite + " " + S[s].title)].join(" ").toLowerCase();
    if (!fb.find.split(/\s+/).every(w => hay.includes(w))) return false;
  }
  return true;
}
function fbRender() {
  const F = Harvester.FACTS, S = Harvester.SOURCES, G = Harvester.FACT_GROUPS, cites = k => F.filter(f => (f.sources || []).includes(k)).length;
  for (const b of document.querySelectorAll("#facts-book .fb-g")) {
    b.setAttribute("aria-pressed", String(fb.grade === b.dataset.g));
    b.querySelector("b").textContent = F.filter(f => b.dataset.g === "all" || f.grade === b.dataset.g).length;
  }
  $("fb-change").setAttribute("aria-pressed", String(fb.change)); $("fb-change").querySelector("b").textContent = F.filter(f => f.lab).length;
  let html = "", shown = 0;
  G.forEach((grp, i) => {
    const from = F.findIndex(f => f.id === grp.from), to = i + 1 < G.length ? F.findIndex(f => f.id === G[i + 1].from) : F.length;
    const facts = F.slice(from, to).filter(fbMatch);
    if (grp.part && (shown || facts.length || i === 0)) html += `<p class="fb-part">${escHtml(grp.part)}</p>`;
    if (!facts.length) return;
    shown += facts.length;
    html += `<section class="fb-group"><h3>${escHtml(grp.title)}<span>${facts.length}</span></h3><ul>` + facts.map(f =>
      `<li class="fb-fact ${f.grade}" id="fact-${f.id}"><b class="grade ${f.grade}">${gradeWords[f.grade]}</b>${f.lab ? `<span class="fb-tag">· ${escHtml(f.lab.short)}</span>` : ""}` +
      `<p>${escHtml(f.says)}</p>` + (f.sources ? `<p class="fb-src">${f.sources.map(s => citeLink(S[s])).join(" · ")}</p>` : "") +
      (f.lab ? `<p class="fb-where">${fbWhere(f)}</p>` : "") + `</li>`).join("") + `</ul></section>`;
  });
  $("fb-list").innerHTML = shown ? html : `<p class="hint" style="margin-top:16px">No fact matches. <button class="chip" type="button" id="fb-all" title="Clear the search and the buttons">Show every fact</button></p>`;
  $("fb-count").textContent = shown === F.length ? `All ${F.length} facts` : `${shown} of ${F.length} facts`;
  $("fb-source").innerHTML = fb.source ? `from ${citeLink(S[fb.source])} only <button class="chip" type="button" id="fb-source-off" title="Show the facts from every paper again">every paper</button>` : "";
  $("fb-papers").innerHTML = Object.keys(S).map(k => ({ k, s: S[k], n: cites(k) })).filter(p => p.n).sort((a, b) => a.s.cite.localeCompare(b.s.cite)).map(p =>
    `<li><span>${citeLink(p.s)}. ${escHtml(p.s.title)}</span><button class="chip" type="button" data-src="${p.k}" aria-pressed="${fb.source === p.k}" title="Show only the facts from ${escHtml(p.s.cite)}">${p.n} ${p.n === 1 ? "fact" : "facts"}</button></li>`).join("");
}
function factsOpen() {
  const b = $("facts-book");
  if (b.style.display === "flex") return;
  factsFrom = document.activeElement; fbRender();
  b.style.display = "flex"; document.body.style.overflow = "hidden"; $("fb-body").scrollTop = 0;
  $("fb-close").focus({ preventScroll: true });
}
function factsClose() {
  const b = $("facts-book");
  if (b.style.display !== "flex") return;
  b.style.display = "none"; document.body.style.overflow = "";
  const back = factsFrom; factsFrom = null;
  if (back && back.focus && back !== document.body) back.focus({ preventScroll: true });
}
function factsShow() { if (location.hash === "#facts") return factsOpen(); factsPushed = true; location.hash = "#facts"; }
function factsLeave() {
  if (factsPushed) { factsPushed = false; history.back(); return; }
  try { history.replaceState(null, "", location.pathname + location.search); } catch {}
  factsClose();
}
$("h-facts-open").onclick = factsShow;
$("fb-close").onclick = factsLeave;
$("fb-find").oninput = () => { fb.find = $("fb-find").value.trim().toLowerCase(); fbRender(); };
$("facts-book").addEventListener("keydown", e => {
  if (e.key === "Escape") { e.preventDefault(); factsLeave(); }
  e.stopPropagation();                                   // keys here are for the book, not for an ant or the camera
});
$("facts-book").addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.g) fb.grade = t.dataset.g;
  else if (t.id === "fb-change") fb.change = !fb.change;
  else if (t.dataset.src) { fb.source = fb.source === t.dataset.src ? null : t.dataset.src; $("fb-body").scrollTop = 0; }
  else if (t.id === "fb-source-off") fb.source = null;
  else if (t.id === "fb-all") { fb.grade = "all"; fb.change = false; fb.source = null; fb.find = ""; $("fb-find").value = ""; }
  else return;
  fbRender();
});

// ---- the Science lab with harvester colonies ----
// The settings are the entries of Harvester.FACTS marked `lab`, so each one carries its grade and its sources.
// A run is one morning with every ant walking (ant time), or a number of days by the rate rule (colony time).
const H_MORNING = 8 * 3600 + 300;            // from five minutes before sunrise to two in the afternoon
const H_LAB_DT = 0.5, H_LAB_CHUNK = 600;     // one step of a run: half a second of ant time, or ten minutes of colony time
// A setting with `times` is one the engine counts in fives (foragers) or in seeds drawn (seeds on the ground). The form
// shows and takes real ants and real seeds, and hLabSetup divides.
const H_LAB_PARAMS = Harvester.FACTS.filter(f => f.lab).map(f => ({
  times: f.lab.times || 1,
  id: f.id, name: f.lab.name, short: f.lab.short, def: f.lab.times ? f.value * f.lab.times : f.value, values: f.lab.values, min: f.lab.min, max: f.lab.max, whole: f.lab.whole, options: f.lab.options, grade: f.grade, fact: f,
}));
// Every count is in real ants, seeds and loads: what an ant walked in a run did is counted once for each real ant it
// stands for. Until 3 December 2026 seeds and trips were each in the list twice, as walked and "counted in real".
const H_LAB_MEASURES = [
  { id: "home", name: "Seeds brought home" },
  { id: "trips", name: "Foraging trips" },
  { id: "tripMin", name: "Average trip (minutes)" },
  { id: "first", name: "Minutes after sunrise until the first forager left" },
  { id: "outMax", name: "Most foragers out at once" },
  { id: "recover", name: "Leaving after the collecting, as % of before" },
  { id: "boxed", name: "Foragers collected in the box" },
  { id: "rubbish", name: "Loads of rubbish carried to the midden" },
  { id: "changed", name: "Ants that changed task" },
  { id: "antsEnd", name: "Ants at the end" },
  { id: "starved", name: "Ants that starved" },
  { id: "pantryEnd", name: "Pantry at the end (%)" },
];
// Through the morning: a run of one morning is also followed minute by minute, counted in real ants, so that the lab
// can draw what happened when (the chart is labMorning, in the page).
const H_LAB_SERIES = [
  { id: "dep", name: "Foragers leaving each minute" },
  { id: "ret", name: "Foragers coming back each minute" },
  { id: "chamber", name: "Foragers waiting in the entrance chamber" },
  { id: "out", name: "Foragers out" },
];
// the time of day at a minute of a run, which starts five minutes before sunrise
const hLabClock = m => { const s = Harvester.DEFAULTS.sunrise - 300 + Math.round(m) * 60; return Math.floor(s / 3600) + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0"); };
// the stretch of the morning in which the experimenter does something, in minutes of the run, or null if nothing is done
function hLabWindow(plan) {
  const vals = id => plan.a.id === id ? plan.aValues : plan.b && plan.b.id === id ? plan.bValues : [plan.fixed[id]];
  const D = Harvester.DEFAULTS, day0 = (D.sunrise - 300) / 60, hold = Math.max(...vals("holdFor"));
  // up to the minute the collected foragers are put back, which is as long as the field trials watched
  if (hold > 0) { const at = D.holdAt / 60 - day0, back = h => Math.max(D.holdBack / 60 - day0, at + h + D.holdRest / 60); return { what: "hold", at, from: at - 6, to: Math.floor(back(hold)), back }; }
  if (vals("beadGap").some(g => g > 0)) { const at = (D.sunrise + D.beadAt) / 60 - day0; return { what: "beads", at, from: at - 6, to: at + 60 }; }
  return null;
}
// for the lab guide: when returning foragers were collected or beads dropped in, what happened minute by minute
function hLabThrough(plan) {
  const win = hLabWindow(plan), rows = plan.rows.filter(r => r.by); if (!win || !rows.length) return "";
  const a = plan.a, from = Math.max(0, win.from), to = Math.min(win.to, from + 40, Math.max(...rows.map(r => r.by.dep.length)));
  const line = (id, av) => { const mine = rows.filter(r => r[a.id] === av), out = []; for (let m = from; m < to; m++) { const v = mine.filter(r => m < r.by[id].length).map(r => r.by[id][m]); out.push(v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : "-"); } return out.join(" "); };
  const what = win.what === "hold" ? `the collecting of returning foragers started at ${hLabClock(win.at)}` : `the first bead went in at ${hLabClock(win.at)}`;
  return `\n\nTHROUGH THE MORNING (real ants; one number for each minute from ${hLabClock(from)} to ${hLabClock(to)}; ${what}; averaged over the colonies with each value of ${a.short}${plan.b ? ", whatever the second thing changed was" : ""})\n` +
    plan.aValues.map(av => `${a.short} ${av}: foragers leaving each minute: ${line("dep", av)}` + (win.what === "hold" ? `\n${a.short} ${av}: foragers waiting in the entrance chamber: ${line("chamber", av)}` : "")).join("\n") +
    `\nThe student can see these as a chart by choosing one of the "through the morning" lines under "Show on the chart".`;
}
const H_LAB_IDEAS = [
  { ask: "With more seeds on the ground, do trips get shorter?", a: "seedDensity", av: "6.25, 12.5, 25, 50", show: "tripMin" },
  { ask: "What happens if the patrollers are taken away?", a: "takeAway", av: "none, mound, trail, both", show: "trips" },
  { ask: "If no forager comes home for a while, do the others stop going out? How fast do they start again?", a: "holdFor", av: "0, 3, 10", show: "t:dep" },
  { ask: "With the patrollers gone, can beads that smell of patrollers start the day? Does it matter how fast they are dropped in?", a: "beadGap", av: "0, 1, 10, 45, 180", show: "t:dep", fix: { takeAway: "trail" } },
  { ask: "Does a hotter day mean fewer seeds?", a: "tempPeak", av: "45, 55, 62, 70", show: "home" },
  { ask: "How many meetings, close together, should it take to send a forager out?", a: "leaveAt", av: "1, 2, 3, 4, 6", show: "trips" },
  { ask: "Does it matter how much nest maintenance holds foragers back? Try it on a dry morning and after rain.", a: "maintDamps", av: "0, 0.1, 0.25, 1, 2", b: "disturb", bv: "none, rain", show: "trips" },
  { ask: "If a patroller that has met an intruder still counts as a safe return, when does foraging start?", a: "alarmedReturn", av: "no, yes", b: "disturb", bv: "none, intruders", show: "first" },
  { ask: "What does each disturbance do to a morning's rubbish?", a: "disturb", av: "none, debris, intruders, rain", show: "rubbish" },
  { ask: "Which rule for leaving gives the steadier colony? Look at how far apart the repeats are.", a: "leaveRule", av: "meetings, rate", show: "trips", reps: 6 },
  { ask: "Is a bigger colony steadier? Every ant is shown, so a small colony is really small. All six directions are used, so that which ones a colony draws does not come into it.", a: "foragers", av: "100, 200, 400, 600", show: "trips", reps: 6, fix: { standIn: 1, leaveRule: "meetings", dayDirs: 6 } },
  { ask: "If a colony forages in fewer directions, do its trips get longer?", a: "dayDirs", av: "2, 3, 4, 6", show: "tripMin" },
  { ask: "How many seeds must there be to keep the pantry from running down?", a: "seedDensity", av: "2.5, 5, 12.5, 25", len: "100", show: "pantryEnd" },
];
// a grade, the sentence and the papers, for a setting in the form
const hSourceHtml = f => `<b class="grade ${f.grade}">${gradeWords[f.grade]}</b> ${escHtml(f.says)} ${factSources(f)}`;
const hLabSteps = plan => Math.round(plan.seconds / (plan.clock === "ant" ? H_LAB_DT : H_LAB_CHUNK));
// Over days, trips are timed and not walked (colony time), and foragers leave by the rate rule. Some settings only
// act through ants that walk and meet, so an experiment on them over days would show a flat line that means nothing.
// This returns a sentence saying so, or "".
const H_LAB_WALKED = ["leaveAt", "leaveRule", "dayDirs", "alarmedReturn", "holdFor", "beadGap"];
function hLabSnag(plan) {
  if (plan.clock !== "colony") return "";
  for (const p of [plan.a, plan.b]) if (p && H_LAB_WALKED.includes(p.id)) return `Over days, trips are timed and not walked, so "${p.short}" cannot do its work there. To try it, choose "one morning" at step 3.`;
  if (plan.fixed.holdFor > 0 || plan.fixed.beadGap > 0) return `Over days nobody collects foragers or drops beads. Set "${H_LAB_PARAMS.find(p => p.id === "holdFor").short}" and "${H_LAB_PARAMS.find(p => p.id === "beadGap").short}" to 0, or choose "one morning" at step 3.`;
  const dist = plan.a.id === "disturb" ? plan.aValues : plan.b && plan.b.id === "disturb" ? plan.bValues : [plan.fixed.disturb];
  if (dist.includes("intruders")) return `Over days there are no intruders: they are met by ants that walk. Choose "one morning" at step 3, or another disturbance.`;
  return "";
}
// a fresh harvester colony for one run, on the standard patch of ground: 12 meters square, nest in the middle
function hLabSetup(c, seed) {
  const opts = {};
  for (const p of H_LAB_PARAMS) opts[p.id] = p.times === 1 ? c[p.id] : c[p.id] / p.times;
  colony = makeHarvester(seed, opts);
  colony.W = LAB_W; colony.H = LAB_H;
  hFit();
}
function hLabStep(clock) { if (clock === "ant") colony.world.step(H_LAB_DT); else colony.world.stepColony(H_LAB_CHUNK); }
// run one colony and measure it. Measuring only reads, so a replay with the same steps ends on the same numbers.
async function hLabRunOne(c, seed, plan) {
  hLabSetup(c, seed);
  const w = colony.world, steps = hLabSteps(plan), every = plan.clock === "ant" ? 120 : 1;
  const by = plan.clock === "ant" ? { dep: [], ret: [], chamber: [], out: [] } : null, minute = Math.round(60 / H_LAB_DT), real = w.p.standIn;
  let dep0 = 0, ret0 = 0;
  const m = { home: 0, trips: 0, tripMin: "", first: "", outMax: 0, recover: "", boxed: 0, rubbish: 0, changed: 0, antsEnd: 0, starved: 0, pantryEnd: 0, survived: "yes" };
  let last = performance.now();
  for (let i = 0; i < steps && !w.dead && !labStop; i++) {
    hLabStep(plan.clock);
    if (i % every === 0 && m.first === "" && w.day === 1 && w.today.firstForager !== null) m.first = Math.round((w.today.firstForager - 300) / 6) / 10;
    if (by && (i + 1) % minute === 0) {            // a minute has gone by: who left, who came back, who is where
      const n = w.counts();
      by.dep.push((w.tally.departures - dep0) * real); by.ret.push((w.retTimes.length - ret0) * real); dep0 = w.tally.departures; ret0 = w.retTimes.length;
      by.chamber.push(n.waiting * real); by.out.push(n.out * real);
    }
    if (i % 32 === 0 && performance.now() - last > 40) { await labBreath(); last = performance.now(); }
  }
  if (w.dead) m.survived = "no";
  if (by) {
    // how fast foragers left in the three minutes after the collecting stopped (after half past eight, if there was
    // none), against the ten minutes before half past eight
    const at = Math.round((w.p.holdAt - w.p.sunrise + 300) / 60), end = at + Math.ceil(w.p.holdFor);
    const sum = (a, i, j) => { let s = 0; for (let x = i; x < j; x++) s += a[x]; return s; };
    if (by.dep.length >= end + 3 && sum(by.dep, at - 10, at) > 0) m.recover = Math.round(100 * (sum(by.dep, end, end + 3) / 3) / (sum(by.dep, at - 10, at) / 10));
    m.by = by; m.boxed = w.today.boxed * real;
  }
  m.home = w.delivered * real; m.outMax = w.tally.peakOut * real; m.trips = w.tally.departures * real; m.antsEnd = w.ants.length * real; m.starved = w.tally.starved * real;
  m.rubbish = w.midden * real; m.changed = (w.tally.maintToForager + w.tally.patrolToForager + w.tally.maintToPatrol) * real;
  m.pantryEnd = Math.round(1000 * w.pantry / w.pantryMax) / 10;
  if (w.tally.trips) m.tripMin = Math.round(w.tally.tripTime / w.tally.trips / 6) / 10;      // every trip finished, not only those the engine still has on record
  return m;
}
// what the lab guide is told about how these ants work
const hLabRulesText = (facts, small) => `How the simulated ants work. These are red harvester ants, and the simulation follows field studies of real colonies (Deborah Gordon and colleagues). It is still a model: some of its numbers are measured, some are worked out from measurements, and some are guesses, and the student's form says which.
- Soon after sunrise a few nest mound patrollers come out. When they return, trail patrollers go out. Foragers go out only after trail patrollers come back safely. "Patrollers taken away" removes one or both kinds every morning before they come out.
- A forager walks out to a place, searches until it finds one seed, and carries it home. It returns to about the same place on its next trip. More seeds on the ground means a shorter search, so a shorter trip. There are no scent trails. Each seed drawn stands for five real seeds, whichever colony is shown. A colony forages in four of its six directions each day ("directions a day"); which four is settled by chance at sunrise. Real colonies of five years or more use about three to five of up to eight (Gordon 1995; Gordon & Kulig 1996). The fewer the directions, the harder that ground is searched, and the longer the trips.
- Back in the nest, a forager waits in the entrance chamber. Before its first trip of the day it goes out when it has met enough ants coming in, close together ("meetings needed", all within about 20 seconds): trail patrollers first thing in the morning, foragers with seeds after that. Once it has been out, it waits only 10 to 30 seconds each time it comes up: each ant it meets coming in has an even chance of sending it out again, and if none does it most often goes back down and comes up to try again in under a minute. About one time in five it goes out all the same: on film some foragers went out having met nobody, and without that a very small colony stops for the day once every forager happens to be inside at once. In films of real colonies about a third of the ants that came up went back down (Pless et al. 2015; Davidson et al. 2016). So the more foragers return with seeds, the more go out; in a small colony, or with scarce seeds, fewer come in, and more foragers go back down. Damp air makes each meeting more likely to happen, and dry air less: reported for the model, about a twelfth fewer trips in the driest air the form allows than in the dampest. That one meeting is not enough, and that they must come close together, is from an experiment: beads that smelled of patrollers started foraging when dropped in 10 seconds apart and hardly did 45 seconds apart (Greene & Gordon 2007b). The number needed is a guess; two is the smallest that fits.
- When the ground gets hotter than "too hot to forage", no forager leaves and those outside come home. The ground warms from sunrise to its hottest at two in the afternoon. The colony does not come out again that day.
- Every seed carried home goes into the pantry, which holds about ten months of food. Each ant eats from it every day. With food to spare new ants are raised; with an empty pantry ants starve.
- Ants change task one way only: from nest maintenance to patrolling or foraging, and from patrolling to foraging. In these runs nobody drops a pile of seeds, so the only changes are these: each new ant starts in nest maintenance and the one longest at that task goes on to foraging, a lost patroller's place is taken at sunrise by a nest maintenance worker, and with intruders some nest maintenance workers go out as patrollers.
- Nest maintenance workers carry loose soil out soon after sunrise and the morning's rubbish to the midden as the morning ends. "Disturbance each morning" adds one of three things every morning: debris dumped by the entrance at 7:30, which nest maintenance workers carry to the edge of the mound; ants of another species on the mound as the patrollers come out, which patrollers chase off; or silt washed in by rain at sunrise, which is carried out before any rubbish. Intruders are only there in a run of one morning.
- "Real ants per ant shown" is how many real ants each ant on the screen stands for: at 5, about 140 ants are walked; at 1, about 700, every ant that works outside. Whichever it is, every number in the form and in the table counts real ants and real seeds: at 5, what each ant walked did is counted five times, so those numbers come in fives. "What sends a forager out" chooses between two rules. Meetings is a rule about one ant: a waiting forager goes when it has had enough meetings close together. Rate is a rule about the whole colony: its leaving rate rises with each forager back with food and falls with each that leaves, as fitted to counts in the field (Prabhakar et al. 2012). Both work at either scale, because the ants that one ant shown stands for are taken to come into the nest one after another, not all at once. In this model colonies are about as steady under one rule as under the other. Under the meetings rule a small colony makes fewer trips for each forager than a large one, because more of its foragers go back down; whether it is also less steady is not clear, and a student who finds a difference should repeat the run before believing it. Runs with every ant shown take about five times as long.
- Two of the rules are guesses that the student can change. "Nest maintenance holds foragers back": a waiting forager counts its meetings with nest maintenance workers against its meetings with ants coming in from outside, this many for one (a part of one is a chance); at 0 nest maintenance has no effect on foraging. In this model it shows after rain, when nest maintenance is heavy, and hardly at all on a dry morning. It is known that more nest maintenance brings less foraging; how is not known. "Patroller back from an intruder is a safe return": yes or no. It is known that patrollers coming back is the sign that it is safe; whether one that met an intruder gives the same sign is not known. These are good things to experiment on, because nobody knows the answer.
- Two experiments from the field can be repeated in a run of one morning. "Minutes returns are held": from half past eight, for that many minutes, every forager coming home is collected before it can go in, and at nine o'clock those collected are put back by the nest without their seeds. With nobody coming in, the foragers waiting get no meetings, so fewer and fewer go out, and after a few minutes those waiting go down into the deeper nest and are slow to come up again. A long stop also leaves many of the foragers in the box (the table says how many), so fewer are at large to forage: ask the student how the two reasons could be told apart. In the field foraging picked up quickly after a 3-minute stop and slowly after a 10-minute one (Pinter-Wollman et al. 2013). "Seconds between beads": ten beads that smell of patrollers are dropped into the nest, the first half an hour after sunrise, and a waiting forager may touch a bead as it would a patroller coming in. It is meant to be tried with the trail patrollers taken away, so that the beads are the only sign that it is safe to go out; with the patrollers left alone the foragers are out before the first bead goes in. In the field one bead every 10 seconds started the most foraging, one every 45 seconds or every 3 minutes started little, and one a second started less than one every 10 seconds (Greene & Gordon 2007b). In this model one a second starts as much foraging as one every 10 seconds. There the model and the field disagree, and the experimenters could not explain what they saw; it is a good thing for a student to notice and wonder about.
- Each run is a fresh colony on ground 12 meters square with the nest in the middle. A run is either one morning, from just before sunrise to two in the afternoon, with every ant walking, or a number of days in which trips are not walked out but timed, and foragers leave by a rule fitted to real colonies. Within a batch, repeat number 1 always starts from the same random numbers, repeat 2 from another set, and so on. Another batch number gives other colonies.

What was measured in each run, with ants, seeds and loads counted as real ones, so that colonies walked at different sizes can be compared: seeds brought home; foraging trips begun; the average length of a trip in minutes (blank if there were none); minutes after sunrise until the first forager left on the first day (blank if none did); the most foragers out at once; how fast foragers left in the three minutes after the collecting of returning foragers stopped (after half past eight, if there was none), as a percentage of how fast they left in the ten minutes before half past eight (blank in a run of days); foragers collected in the box; loads of rubbish carried to the midden; ants that changed task; ants at the end; ants that starved; how full the pantry was at the end (%); and whether the colony survived.

What field studies have measured in real red harvester ants. ${small ? `There are ${small.of} such facts, more than can be held in mind at once, so here are the ${small.given} nearest to what was just said. ` : ""}Each line ends with who found it:
${facts.map(hLabLine).join("\n")}

Saying where facts come from:
- Your job is still to help the student think, so don't recite these. But if the student asks whether real ants do something, or how anybody knows, you may give the one line above that bears on it, and then ask how their own results compare with it.
- Whenever you state a fact about real ants, name who found it, in brackets, exactly as written above, like this: (Beverly et al. 2009). The page turns the name into a link to the paper.
- Use only the facts and names above. Never invent a source, a number or a finding. If it is not listed, say that you don't know and that it would be a good thing to look up.
- A setting marked "derived" or "unchecked" in the student's experiment is not a measurement of real ants. Say so if it matters.
- A comparison that may help a student think about "meetings needed": Deborah Gordon likens a waiting forager to a nerve cell, which adds up what reaches it from other cells and fires when it has had enough. It is a comparison, not a finding. (Gordon 2014, TED talk)`;
const hLabLine = f => `- ${f.says} (${Harvester.cite(f)})`, hMeasured = () => Harvester.FACTS.filter(f => f.grade === "measured");
const H_LAB_RULES = hLabRulesText(hMeasured(), null);
// for a small AI: the rules with only the measured facts nearest to what the student just said, to fit in `room` letters
function hLabRules(room, said) {
  if (!room || H_LAB_RULES.length <= room) return H_LAB_RULES;
  const facts = hNearest(said, room - hLabRulesText([], { given: 0, of: 0 }).length - 12, hMeasured(), hLabLine);
  return hLabRulesText(facts, { given: facts.length, of: hMeasured().length });
}
