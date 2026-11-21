// Checks on the harvester ant engine (src/harvester.js), run in Node with no page:  node tests/harvester.mjs
// The first ten are the lines under "What must hold in the engine" in merge/FACTS-foraging.md, in the same order.
// Every colony is seeded, so each check gives the same numbers every time.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const H = new Function(fs.readFileSync(path.join(ROOT, "src", "harvester.js"), "utf8") + "; return Harvester;")();
const { World, S, FACTS, SOURCES } = H;

const results = [];
function test(name, fn) {
  const t0 = Date.now();
  try { const note = fn(); results.push(true); console.log(`ok    ${name}${note ? "  (" + note + ")" : ""}  ${Date.now() - t0} ms`); }
  catch (e) { results.push(false); console.log(`FAIL  ${name}\n      ${String(e.message || e).split("\n")[0]}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const HOUR = 3600, START = 300;                 // a colony starts five minutes before sunrise
const until = (w, hour) => w.run(hour * HOUR - w.p.sunrise + START - w.time);      // run to a time of day, on the first day
const SEEDS = [3, 5, 8];

test("1. no forager leaves before a patroller has returned", () => {
  const firsts = [];
  for (const seed of SEEDS) {
    const w = new World(seed);
    while (w.today.departures === 0 && w.time < 3 * HOUR) { w.step(0.5); }
    assert(w.today.departures > 0, `seed ${seed}: no forager ever left`);
    assert(w.today.tpReturns >= 1 && w.today.nmpReturns >= 1, `seed ${seed}: a forager left with ${w.today.tpReturns} trail and ${w.today.nmpReturns} mound patrollers back`);
    firsts.push(Math.round((w.time - START) / 60));
  }
  return `first forager ${firsts.join(", ")} minutes after sunrise`;
});

test("2. take away the patrollers and no forager leaves that morning", () => {
  for (const which of [["mound"], ["trail"], ["mound", "trail"]]) for (const seed of SEEDS.slice(0, 2)) {
    const w = new World(seed); w.run(START + 60);            // just after sunrise, before any patroller is out
    for (const role of which) w.remove(role);
    until(w, 12);
    assert(w.today.departures === 0, `without ${which.join(" and ")} patrollers, ${w.today.departures} foragers left (seed ${seed})`);
    assert(w.today.over, "the morning should have ended in the heat");
  }
  const w = new World(SEEDS[0]); until(w, 12);
  assert(w.today.departures > 500, "with patrollers the same colony should forage: " + w.today.departures);
  // the next day, new patrollers come up from inside the nest and the colony forages again
  const k = new World(SEEDS[0]); k.run(START + 60); k.remove("trail"); k.run(26 * HOUR);
  assert(k.day === 2 && k.today.departures > 0, `the day after, day ${k.day}: ${k.today.departures} departures`);
  return "none left without mound patrollers, without trail patrollers, or without both";
});

test("3. one seed per trip, and nearly every trip ends with a seed", () => {
  const shares = [];
  for (const seed of SEEDS) {
    const w = new World(seed); until(w, 10.5);
    const done = w.trips.filter(t => t.t0 > w.today.firstForager + 1800);
    assert(w.delivered === w.trips.filter(t => t.seed).length, `seeds home ${w.delivered}, trips with a seed ${w.trips.filter(t => t.seed).length}`);
    assert(w.ants.every(a => typeof a.carrying === "boolean"), "an ant carries one seed or none");
    shares.push(mean(done.map(t => t.seed ? 1 : 0)));
  }
  assert(mean(shares) > 0.96, "share of trips ending with a seed: " + shares.map(s => s.toFixed(3)).join(", "));
  return `${(100 * mean(shares)).toFixed(1)}% of trips end with a seed; measured 115 of 116`;
});

test("4. no scent trail forms on scattered seeds, only at a pile that is dropped", () => {
  const w = new World(SEEDS[0]); until(w, 9);
  assert(w.scentTotal === 0 && w.scent.every(v => v === 0), "scattered seeds left scent: " + w.scentTotal);
  // drop a pile where a forager is searching, so it is found soon
  const a = w.ants.filter(a => a.state === S.SEARCH).sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y))[0], before = w.seeds.length;
  w.addPile(a.x, a.y, 45);
  assert(w.seeds.length === before + 45 && w.piles().length === 1, "the pile should be 45 seeds in one place");
  let minutes = 0, peak = 0;
  while (w.piles().length && w.piles()[0].n > 4 && minutes < 150) { w.run(60); minutes++; peak = Math.max(peak, w.scentTotal); }
  assert(peak > 1, "a pile should get a scent trail: " + peak);
  assert(minutes < 150, "the pile should be carried home: " + JSON.stringify(w.piles()));
  return `a pile of 45, ${Math.hypot(a.x, a.y).toFixed(1)} m out, was carried home in ${minutes} minutes along a scent trail`;
});

test("5. a forager's next trip ends within about half a meter of its last find", () => {
  const meds = [];
  for (const seed of SEEDS) {
    const w = new World(seed); until(w, 10.5);
    const last = new Map(), hops = [];
    for (const t of w.trips) if (t.seed) { const q = last.get(t.id); if (q) hops.push(Math.hypot(t.x - q.x, t.y - q.y)); last.set(t.id, t); }
    meds.push(median(hops));
  }
  assert(meds.every(m => m < 0.5), "median distance between one find and the next: " + meds.map(m => m.toFixed(2)).join(", "));
  return `median ${mean(meds).toFixed(2)} m; measured 0.34 m`;
});

test("6. double the seeds: trips get shorter, returns get faster, more foragers go out", () => {
  const measure = density => {
    const m = { trip: [], ret: [], dep: [] };
    for (const seed of SEEDS) {
      const w = new World(seed, { seedDensity: density }); until(w, 8);
      const t0 = w.time, n0 = w.trips.length; w.run(1.5 * HOUR);
      m.trip.push(mean(w.trips.slice(n0).map(t => (t.t1 - t.t0) / 60)));
      m.ret.push(w.between(w.retTimes, t0, w.time) / 90); m.dep.push(w.between(w.depTimes, t0, w.time) / 90);
    }
    return { trip: mean(m.trip), ret: mean(m.ret), dep: mean(m.dep) };
  };
  const one = measure(H.DEFAULTS.seedDensity), two = measure(2 * H.DEFAULTS.seedDensity);
  assert(two.trip < one.trip * 0.92, `trips: ${one.trip.toFixed(1)} min, then ${two.trip.toFixed(1)}`);
  assert(two.ret > one.ret * 1.08 && two.dep > one.dep * 1.08, `returns a minute ${one.ret.toFixed(1)} then ${two.ret.toFixed(1)}; departures ${one.dep.toFixed(1)} then ${two.dep.toFixed(1)}`);
  return `trips ${one.trip.toFixed(1)} to ${two.trip.toFixed(1)} min; returns ${one.ret.toFixed(1)} to ${two.ret.toFixed(1)} a minute; departures ${one.dep.toFixed(1)} to ${two.dep.toFixed(1)}`;
});

test("7. stop the returns for 3 minutes and departures fall and recover; stop them for 10 and recovery is slow", () => {
  // The experimenter collects each forager as it reaches the mound and keeps it (Prabhakar et al. 2012: minutes 4 to 7 of 20).
  const trial = (seed, minutes) => {
    const w = new World(seed); until(w, 8.5);
    const perMin = (t0, t1) => w.between(w.depTimes, t0, t1) / ((t1 - t0) / 60);
    const base = perMin(w.time - 600, w.time), t0 = w.time;
    w.holdReturns = true; w.run(minutes * 60);
    const during = perMin(t0 + 60, t0 + Math.min(180, minutes * 60)), lastMinute = perMin(w.time - 60, w.time);
    const boxed = w.held.length; w.holdReturns = false;
    const t1 = w.time; w.run(600);
    // recovery as seen at the nest, and as a share of what the foragers still at large could do
    const early = perMin(t1, t1 + 180) / base, atLarge = (w.count("forager") - boxed) / w.count("forager");
    return { base, during, lastMinute, boxed, early, fair: early / atLarge };
  };
  const short = SEEDS.map(s => trial(s, 3)), long = SEEDS.map(s => trial(s, 10));
  const avg = (rows, k) => mean(rows.map(r => r[k]));
  assert(avg(short, "during") < 0.5 * avg(short, "base"), `departures a minute fell only from ${avg(short, "base").toFixed(1)} to ${avg(short, "during").toFixed(1)} in minutes 2 and 3`);
  assert(avg(long, "lastMinute") < 0.15 * avg(long, "base"), `after 10 minutes without returns, still ${avg(long, "lastMinute").toFixed(1)} a minute`);
  assert(avg(short, "early") > 0.5, `after 3 minutes it should recover quickly: ${avg(short, "early").toFixed(2)} of its rate in the next 3 minutes`);
  assert(avg(long, "early") < 0.6 * avg(short, "early"), `after 10 minutes it should recover slowly: ${avg(long, "early").toFixed(2)} against ${avg(short, "early").toFixed(2)}`);
  assert(avg(long, "fair") < avg(short, "fair"), "and slowly even allowing for the foragers that were collected");
  return `departures ${avg(short, "base").toFixed(1)} a minute, ${avg(short, "during").toFixed(1)} while stopped; in the 3 minutes after, back to ${Math.round(100 * avg(short, "early"))}% (3 min stop, ${Math.round(avg(short, "boxed"))} collected) and ${Math.round(100 * avg(long, "early"))}% (10 min stop, ${Math.round(avg(long, "boxed"))} collected); allowing for those collected, ${Math.round(100 * avg(short, "fair"))}% and ${Math.round(100 * avg(long, "fair"))}%`;
});

test("8. mean trip time lands between 7 and 27 minutes at natural seed density", () => {
  const all = [], shares = [], dist = [], nest = [];
  for (const seed of SEEDS) {
    const w = new World(seed); until(w, 10.5);
    const tr = w.trips.filter(t => t.t0 > w.today.firstForager + 1800);
    const m = mean(tr.map(t => (t.t1 - t.t0) / 60));
    assert(m > 7 && m < 27, `seed ${seed}: mean trip ${m.toFixed(1)} min`);
    all.push(m); shares.push(mean(tr.map(t => t.search / (t.t1 - t.t0)))); dist.push(mean(tr.filter(t => t.seed).map(t => Math.hypot(t.x, t.y))));
    const lastIn = new Map(); for (const t of tr) { const q = lastIn.get(t.id); if (q !== undefined) nest.push(t.t0 - q); lastIn.set(t.id, t.t1); }
  }
  assert(mean(nest) > 45 && mean(nest) < 150, `time in the nest between trips ${mean(nest).toFixed(0)} s; measured 1 to 2 minutes`);
  return `mean ${mean(all).toFixed(1)} min (measured 13.1); ${Math.round(100 * mean(shares))}% of it searching (measured 56%); ends ${mean(dist).toFixed(1)} m out; ${mean(nest).toFixed(0)} s in the nest between trips`;
});

test("9. foraging stops when the ground is too hot", () => {
  const w = new World(SEEDS[1]);
  let hotAt = null, lastDeparture = null, n = 0;
  while (w.clock < 14 * HOUR) {
    w.step(0.5);
    if (hotAt === null && w.groundTemp() >= w.p.hotLimit) hotAt = w.clock;
    if (w.today.departures > n) { n = w.today.departures; lastDeparture = w.clock; }
  }
  assert(hotAt > 10.5 * HOUR && hotAt < 12 * HOUR, "the ground should pass 50 °C late in the morning: " + (hotAt / HOUR).toFixed(2));
  assert(lastDeparture <= hotAt + 1, `a forager left at ${(lastDeparture / HOUR).toFixed(2)} h, after the ground was too hot at ${(hotAt / HOUR).toFixed(2)} h`);
  assert(!w.ants.some(a => w.isOut(a)), "everyone should be in by two o'clock: " + w.ants.filter(a => w.isOut(a)).length + " still out");
  // a cooler day lasts longer, a hotter limit-crossing comes sooner
  const cool = new World(SEEDS[1], { tempPeak: 45 }); until(cool, 14);
  const hot = new World(SEEDS[1], { tempPeak: 75 }); until(hot, 14);
  assert(!cool.today.over && cool.today.departures > w.today.departures && hot.today.departures < w.today.departures, `departures: cool day ${cool.today.departures}, ordinary ${w.today.departures}, hot ${hot.today.departures}`);
  return `too hot at ${Math.floor(hotAt / HOUR)}:${String(Math.floor(hotAt % HOUR / 60)).padStart(2, "0")}; ${w.today.departures} trips that morning, ${hot.today.departures} on a hotter day`;
});

test("10. an hour of ant time and an hour of colony time bring home about the same number of seeds", () => {
  const ant = [], col = [];
  for (const seed of [...SEEDS, 13, 21]) {
    const a = new World(seed); until(a, 8); const a0 = a.delivered; a.run(HOUR); ant.push(a.delivered - a0);
    const c = new World(seed); c.stepColony(8 * HOUR - c.p.sunrise + START); const c0 = c.delivered; c.stepColony(HOUR); col.push(c.delivered - c0);
  }
  const ratio = mean(col) / mean(ant);
  assert(ratio > 0.8 && ratio < 1.25, `ant time ${mean(ant).toFixed(0)} seeds an hour, colony time ${mean(col).toFixed(0)}`);
  // and over a whole morning, with twice the seeds too
  const morning = (kind, density) => mean(SEEDS.map(seed => { const w = new World(seed, { seedDensity: density }); w.advance(8 * HOUR, kind); return w.today.seeds; }));
  const m1 = morning("colony", 5) / morning("ant", 5), m2 = morning("colony", 10) / morning("ant", 10);
  assert(m1 > 0.75 && m1 < 1.3 && m2 > 0.75 && m2 < 1.3, `a whole morning: colony time brings ${m1.toFixed(2)} of ant time's seeds, ${m2.toFixed(2)} with twice the seeds`);
  return `${mean(ant).toFixed(0)} seeds an hour in ant time, ${mean(col).toFixed(0)} in colony time; whole mornings agree to ${Math.round(100 * Math.abs(1 - m1))}%`;
});

// ---------- beyond the ten ----------
test("the same seed gives the same colony, in both kinds of time, and another seed gives another", () => {
  const go = (seed, kind) => { const w = new World(seed); w.advance(3 * HOUR, kind); return w.fingerprint() + " " + w.delivered; };
  assert(go(7, "ant") === go(7, "ant") && go(7, "colony") === go(7, "colony"), "the same seed should repeat exactly");
  assert(go(7, "ant") !== go(8, "ant"), "different seeds should differ");
  return go(7, "ant");
});

test("changing clocks mid-morning loses no ants and keeps the colony foraging", () => {
  const w = new World(5); until(w, 8);
  const n = w.ants.length, before = w.counts();
  w.stepColony(HOUR); const mid = w.counts(), seedsColony = w.today.seeds;
  w.advance(HOUR, "ant"); const after = w.counts();
  assert(w.ants.length === n && before.out > 80 && mid.out > 80 && after.out > 80, JSON.stringify({ before: before.out, mid: mid.out, after: after.out }));
  assert(w.today.seeds > seedsColony + 300, "ant time should carry on from colony time: " + (w.today.seeds - seedsColony));
  assert(w.ants.every(a => a.state !== S.TRIP), "no ant should be left on a colony-time trip");
});

test("the pantry: days pass in colony time, the colony grows when fed and starves when it cannot forage", () => {
  const fed = new World(4); fed.stepColony(20 * H.DAY);
  assert(fed.day === 20 && fed.ants.length > 126 && fed.tally.starved === 0, `after 20 days: day ${fed.day}, ${fed.ants.length} ants`);
  assert(fed.pantry / fed.pantryMax > 0.69, "foraging should at least keep the pantry level: " + (fed.pantry / fed.pantryMax).toFixed(3));
  const bare = new World(4, { seedDensity: 0, pantryStart: 0.02 }); let days = 0;
  while (!bare.dead && days < 400) { bare.stepColony(H.DAY); days++; }
  assert(bare.dead && bare.tally.starved > 100 && days > 40, `with no seeds: dead ${bare.dead} after ${days} days, ${bare.tally.starved} starved`);
  return `fed: ${fed.ants.length} ants and ${Math.round(100 * fed.pantry / fed.pantryMax)}% pantry after 20 days; no seeds: dead in ${days} days`;
});

test("tools: scatter panics ants, the tongue takes them, a spider eats three and leaves", () => {
  const w = new World(6); until(w, 8);
  const a = w.ants.find(a => a.state === S.HOME && a.carrying), n = w.ants.length;
  const sc = w.scatter(a.x, a.y, 1.2);
  assert(sc.n >= 1 && a.flee > 0, "scatter should panic the ants near it: " + JSON.stringify(sc));
  const b = w.ants.find(b => w.isOut(b) && b !== a), got = w.lick(b.x, b.y, 0.2);
  assert(got.n >= 1 && w.ants.length === n - got.n, "the tongue should take ants: " + JSON.stringify(got));
  const eaten = w.tally.eaten; w.dropSpider(1, 1); assert(!w.dropSpider(2, 2), "one spider at a time");
  let t = 0; while (w.spiders.length && t < 3600) { w.run(10); t += 10; }
  assert(w.tally.eaten - eaten === 3 && !w.spiders.length, `the spider ate ${w.tally.eaten - eaten} and ${w.spiders.length ? "stayed" : "left"} after ${t} s`);
  return `the spider took ${Math.round(t / 60)} minutes`;
});

test("licking up the patrollers early stops the day, as taking them away does", () => {
  const w = new World(3); let eaten = 0;
  while (w.clock < 9 * HOUR) { w.step(0.5); for (const a of w.ants) if (a.role !== "forager" && w.isOut(a)) { eaten += w.lick(a.x, a.y, 0.05).n; break; } }
  assert(eaten >= 2 && w.today.departures === 0, `${eaten} patrollers eaten, ${w.today.departures} foragers left`);
});

test("an ant taken in hand is steered to a seed and home, and still waits its turn in the nest", () => {
  const w = new World(12); until(w, 7.5);
  const a = w.ants.find(a => a.role === "forager" && a.state === S.SEARCH), t0 = w.time;
  w.take(a);
  const x0 = a.x, y0 = a.y; w.run(10);
  assert(a.manual && a.x === x0 && a.y === y0, "with nothing pressed it should stand still");
  // steer as a child would: turn toward the goal, and walk when facing it
  const steer = (goal, done) => { let n = 0; while (!done() && n++ < 60000) { const g = goal(), d = Math.atan2(Math.sin(Math.atan2(g.y - a.y, g.x - a.x) - a.h), Math.cos(Math.atan2(g.y - a.y, g.x - a.x) - a.h)); a.inTurn = Math.max(-2, Math.min(2, d * 4)); a.inFwd = Math.abs(d) < 0.5 ? 1 : 0; w.step(0.1); } a.inFwd = a.inTurn = 0; return n; };
  const nearestSeed = () => w.seeds.reduce((b, s) => Math.hypot(s.x - a.x, s.y - a.y) < Math.hypot(b.x - a.x, b.y - a.y) ? s : b);
  steer(nearestSeed, () => a.state === S.PICK);
  assert(a.state === S.PICK, "it should grip the seed it was steered to");
  w.run(5); const px = a.x, py = a.y; w.run(5);
  assert(a.carrying && a.state === S.HOME && a.x === px && a.y === py, "with a seed it should still wait to be steered home");
  const walk = steer(() => ({ x: 0, y: 0 }), () => !w.isOut(a));
  assert(!w.isOut(a), "at the entrance it should go down");
  w.run(10);
  const trip = w.trips.find(t => t.id === a.id && t.t0 >= t0 - 3600 && t.t1 > t0);
  assert(trip && trip.seed, "its seed should be counted like any other: " + JSON.stringify(trip));
  // in the nest it is like any other forager: it puts the seed down, waits for meetings, and comes out still in hand
  let waited = 0; while (!w.isOut(a) && waited < 1800) { w.step(0.5); waited += 0.5; }
  assert(w.isOut(a) && a.manual && Math.hypot(a.x, a.y) < 0.06, `after ${waited} s in the nest it should be at the entrance, in hand`);
  w.run(60); assert(w.isOut(a) && Math.hypot(a.x, a.y) < 0.06, "and stay there until steered");
  const n = w.trips.filter(t => t.id === a.id).length;
  w.release(a); w.run(1800);
  assert(!a.manual && w.trips.filter(t => t.id === a.id).length > n, "let go, it should carry on by itself");
  // a forager deep in the nest can be brought up to wait
  const deep = new World(12); deep.run(600); const d = deep.ants.find(a => a.role === "forager" && a.state === S.DEEP);
  assert(deep.comeUp(d) && d.state === S.CHAMBER, "comeUp should bring a forager to the entrance chamber");
  return `walked home in ${Math.round(walk / 10)} s, then ${Math.round(waited)} s in the nest`;
});

test("the lab's experiment: patrollers taken away every morning, in both kinds of time", () => {
  for (const kind of ["ant", "colony"]) for (const which of ["mound", "trail", "both"]) {
    const w = new World(9, { takeAway: which }); w.advance(kind === "ant" ? 8 * HOUR : 3 * H.DAY, kind);
    assert(w.tally.departures === 0 && w.delivered === 0, `${kind} time, ${which} taken away: ${w.tally.departures} foragers left`);
  }
  const w = new World(9); w.advance(3 * H.DAY, "colony");
  assert(w.day === 3 && w.tally.departures > 3000, "left alone, the same colony forages every day: " + w.tally.departures);
});

test("FACTS: every setting says where it comes from, or says it is unchecked", () => {
  const ids = new Set();
  for (const f of FACTS) {
    assert(f.id && !ids.has(f.id), "a fact needs its own id: " + f.id); ids.add(f.id);
    assert(["measured", "derived", "unchecked"].includes(f.grade), `${f.id}: grade "${f.grade}"`);
    assert(typeof f.says === "string" && f.says.length > 15, `${f.id} needs a sentence`);
    for (const s of f.sources || []) assert(SOURCES[s] && /^https?:\/\//.test(SOURCES[s].link) && /\d{4}/.test(SOURCES[s].cite), `${f.id}: source ${s}`);
    if (f.grade !== "unchecked") assert(f.sources && f.sources.length, `${f.id} is ${f.grade} but names no source`);
    if (f.lab) assert(f.set && f.lab.name && f.lab.short && f.lab.values && (f.lab.options ? f.lab.options.includes(f.value) : f.lab.min < f.lab.max && f.value >= f.lab.min && f.value <= f.lab.max), `${f.id}: lab range`);
  }
  const w = new World(1);
  for (const f of FACTS) if (f.set) assert(w.p[f.id] === f.value, `${f.id}: the engine should take its default from the table`);
  const lab = FACTS.filter(f => f.lab), grades = g => FACTS.filter(f => f.grade === g).length;
  assert(lab.length >= 5 && lab.every(f => f.grade === "unchecked" || f.sources.length), "every lab setting has a source or says unchecked");
  for (const s of Object.keys(SOURCES)) assert(FACTS.some(f => (f.sources || []).includes(s)), `source ${s} is never used`);
  return `${FACTS.length} facts: ${grades("measured")} measured, ${grades("derived")} derived, ${grades("unchecked")} unchecked; ${lab.length} can be changed in the lab`;
});

const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
