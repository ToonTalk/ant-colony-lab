// Checks on the harvester ant engine (src/harvester.js), run in Node with no page:  node tests/harvester.mjs
// The first ten are the lines under "What must hold in the engine" in merge/FACTS-foraging.md, in the same order.
// Those headed "tasks" are lines from the same list in merge/FACTS-tasks.md, with its numbers: the ones built so far.
// Every colony is seeded, so each check gives the same numbers every time.
// To run only some: node tests/harvester.mjs beads "seed drawn"   (each word or phrase is looked for in the names)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const H = new Function(fs.readFileSync(path.join(ROOT, "src", "harvester.js"), "utf8") + "; return Harvester;")();
const { World, S, FACTS, SOURCES } = H;

const results = [];
const ONLY = process.argv.slice(2);
function test(name, fn) {
  if (ONLY.length && !ONLY.some(w => name.includes(w))) return;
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
  const out = Math.hypot(a.x, a.y);
  w.addPile(a.x, a.y, 45);
  assert(w.seeds.length === before + 45 && w.piles().length === 1, "the pile should be 45 seeds in one place");
  let minutes = 0, peak = 0;
  while (w.piles().length && w.piles()[0].n > 4 && minutes < 150) { w.run(60); minutes++; peak = Math.max(peak, w.scentTotal); }
  assert(peak > 1, "a pile should get a scent trail: " + peak);
  assert(minutes < 150, "the pile should be carried home: " + JSON.stringify(w.piles()));
  return `a pile of 45, ${out.toFixed(1)} m out, was carried home in ${minutes} minutes along a scent trail`;
});

test("5. a forager's next trip ends within about half a meter of its last find", () => {
  // Two measures. The hop from one find to the next is what the line above says. The paper's own figure (0.34 m) is
  // another thing: for each ant, the mean distance of its 3 to 5 destinations from their own center, and then the
  // median over 25 ants (Beverly et al. 2009, figure 2). Until step seventeen the hop was set beside that 0.34 m,
  // which compared two different things. Here both are worked out, the second on each ant's first five finds.
  const hopMeds = [], dispMeds = [];
  for (const seed of SEEDS) {
    const w = new World(seed); until(w, 10.5);
    const finds = new Map(), hops = [], disp = [];
    for (const t of w.trips) if (t.seed) { const f = finds.get(t.id) || []; if (f.length) hops.push(Math.hypot(t.x - f.at(-1).x, t.y - f.at(-1).y)); f.push(t); finds.set(t.id, f); }
    for (const f of finds.values()) if (f.length >= 5) { const g = f.slice(0, 5), cx = mean(g.map(t => t.x)), cy = mean(g.map(t => t.y)); disp.push(mean(g.map(t => Math.hypot(t.x - cx, t.y - cy)))); }
    hopMeds.push(median(hops)); dispMeds.push(median(disp));
  }
  assert(hopMeds.every(m => m < 0.5), "median distance between one find and the next: " + hopMeds.map(m => m.toFixed(2)).join(", "));
  assert(dispMeds.every(m => m < 1), "an ant's finds should lie well within a meter of their own center (chance is 3.7 m or more): " + dispMeds.map(m => m.toFixed(2)).join(", "));
  return `from one find to the next, median ${mean(hopMeds).toFixed(2)} m; the paper's measure, an ant's finds from their own center, median ${mean(dispMeds).toFixed(2)} m against 0.34 m measured: these ants keep to a place less closely than real ones`;
});

test("every trip is counted in the average, and the most foragers out at once is the true peak", () => {
  // days of colony time: more trips than the engine keeps on record, so an average over the record is of the last days only
  const w = new World(7919 + 13);
  let n = 0, sum = 0; const push = w.trips.push.bind(w.trips); w.trips.push = t => { n++; sum += t.t1 - t.t0; return push(t); };
  let peak = 0;
  for (let i = 0; i < 3 * 86400 / 60; i++) { w.stepColony(60); let out = 0; for (const a of w.ants) if (a.role === "forager" && w.isOut(a)) out++; if (out > peak) peak = out; }
  const kept = mean(w.trips.map(t => t.t1 - t.t0)) / 60, all = w.tally.tripTime / w.tally.trips / 60;
  assert(n > w.trips.length && w.tally.trips === n && Math.abs(w.tally.tripTime - sum) < 1e-6, `counted ${w.tally.trips} trips of ${n} made, ${w.trips.length} on record`);
  assert(w.tally.peakOut >= peak && w.tally.peakOut <= w.count("forager"), `peak ${w.tally.peakOut}; looking once a minute saw ${peak}`);
  // a morning of ant time, looked at every step: the count made as each forager leaves misses nothing
  const v = new World(5); let seen = 0;
  while (v.time < 6.5 * HOUR) { v.step(0.5); let out = 0; for (const a of v.ants) if (a.role === "forager" && v.isOut(a)) out++; if (out > seen) seen = out; }
  assert(v.tally.peakOut === seen && seen > 20, `peak ${v.tally.peakOut}; looking at every step saw ${seen}`);
  assert(v.tally.trips === v.trips.length && v.tally.trips > 1000, "a morning's trips should all be counted: " + v.tally.trips);
  return `over three days ${n} trips averaged ${all.toFixed(1)} minutes; the ${w.trips.length} still on record average ${kept.toFixed(1)}. Most out at once: ${w.tally.peakOut} over the days, ${seen} of ${v.count("forager")} in a morning`;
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
  // eight colonies, not three: recovery varies a good deal from one colony to the next, and three gave an answer that turned on which three
  const MORE = [...SEEDS, 12, 21, 33, 40, 41], short = MORE.map(s => trial(s, 3)), long = MORE.map(s => trial(s, 10));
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

// ---------- nest maintenance (merge/FACTS-tasks.md) ----------
const maintOut = w => { let n = 0; for (const a of w.ants) if (a.role === "maint" && w.isOut(a)) n++; return n; };
const wholeDay = (w, kind = "ant", each) => {        // to the end of the day's work outside
  let guard = 0;
  while (!(w.day > 0 && w.today.over && !w.ants.some(a => w.isOut(a))) && guard++ < 300000) { if (kind === "ant") w.step(0.5); else w.stepColony(5); if (each) each(); }
};
const nextDawn = (w, kind = "ant") => {
  if (kind === "ant") w.skipNight(); else w.stepColony((w.p.sunrise - 300 - w.clock + H.DAY) % H.DAY);
  const d = w.day; let guard = 0; while (w.day === d && guard++ < 5000) { if (kind === "ant") w.step(0.5); else w.stepColony(5); }
};
// For each day after the first: the share of that day's rubbish that is out the same day, and by the end of the next.
// (The first day has no rubbish left over from the day before, so it is left out, as the field counts would leave it.)
const rubbishShares = (seed, days, options, kind) => {
  const w = new World(seed, options), same = [], byNext = []; let most = 0, seeds = 0;
  for (let d = 1; d <= days; d++) {
    wholeDay(w, kind, () => { most = Math.max(most, maintOut(w)); });
    const today = w.husks.at(-1), yesterday = w.husks.at(-2);
    if (d > 1) { same.push(1 - today.left / today.made); seeds += w.today.seeds; }
    if (d > 2) byNext.push(1 - yesterday.left / yesterday.made);
    if (d < days) nextDawn(w, kind);
  }
  return { w, same: mean(same), byNext: mean(byNext), most, seeds: seeds / (days - 1) };
};
const pct = x => Math.round(x * 100) + "%";
let usual = null;                                // seed 3, four days, as the colony comes: used by several checks

test("tasks 7 and 14. nest maintenance outside comes in two bursts, in trips under two minutes, with never more than 50 workers out", () => {
  const w = new World(3); wholeDay(w); nextDawn(w);
  const p = w.p, starts = [], S2 = S; let most = 0, busy = 0;
  const t0 = w.time, n0 = w.maintTimes.length;
  wholeDay(w, "ant", () => { most = Math.max(most, maintOut(w)); for (const a of w.ants) if (a.role === "maint" && a.state !== S2.IDLE) busy += 0.5; });
  for (const t of w.maintTimes.slice(n0)) starts.push(t - w.today.start);          // seconds after sunrise
  const firstEnd = p.maintDawn + p.maintDawnFor, first = starts.filter(t => t < firstEnd + 1).length, last = starts.filter(t => t > 4 * HOUR).length;
  const between = starts.filter(t => t > firstEnd + 1 && t <= 4 * HOUR).length, secondFrom = Math.min(...starts.filter(t => t > 4 * HOUR));
  assert(first >= 20 && last >= 60, `there should be work in both bursts: ${first} loads early, ${last} late`);
  assert(between === 0, `${between} loads were carried out in the middle of the morning`);
  assert(starts.every(t => t >= p.maintDawn), "nobody should start before the first burst");
  assert(w.today.over && secondFrom > 4 * HOUR && secondFrom < 5.2 * HOUR, "the second burst should come as the morning ends: it began " + (secondFrom / HOUR).toFixed(2) + " h after sunrise");
  const trip = busy / starts.length;
  assert(trip < p.shortTrips || trip < 120, `a trip should last under two minutes: ${trip.toFixed(0)} s`);
  assert(most >= 3 && most * p.standIn <= 50, `at most ${most} out at once, standing for ${most * p.standIn}`);
  assert(w.ants.filter(a => a.role === "maint").every(a => !a.carrying && a.tripsToday === 0), "a nest maintenance worker never forages or carries a seed");
  return `${first} loads before foraging and ${last} as it ends, none between; ${trip.toFixed(0)} s a trip; at most ${most} out at once (${most * p.standIn} real)`;
});

test("tasks 8. most rubbish is out the day it comes in and four fifths by the end of the next; what is left stays below", () => {
  const got = [];
  for (const seed of [3, 5]) {
    const r = rubbishShares(seed, 4); if (seed === 3) usual = r;
    assert(r.same > 0.53 && r.same < 0.75, `seed ${seed}: ${pct(r.same)} out the same day (measured 63%)`);
    assert(r.byNext > 0.72 && r.byNext < 0.88, `seed ${seed}: ${pct(r.byNext)} out by the end of the next day (measured 80%)`);
    assert(r.w.buried > 0 && r.w.husks.length <= r.w.p.rubbishDays, "rubbish older than that should be left below, and counted");
    const made = r.w.husks.reduce((s, c) => s + c.made, 0) + r.w.buried + 0, out = r.w.midden;
    assert(out > 400 && r.w.litter.filter(q => q.kind === "husk").length > 300, "the rubbish should be on the midden: " + out);
    got.push(`${pct(r.same)} and ${pct(r.byNext)}`);
  }
  // a day with no foraging: a little still goes out
  const quiet = new World(3, { takeAway: "both" }); wholeDay(quiet); nextDawn(quiet); wholeDay(quiet);
  assert(quiet.today.departures === 0 && quiet.today.soilOut >= 5 && quiet.today.maintTrips <= 60 && quiet.today.husksOut === 0, `with no foraging: ${quiet.today.soilOut} loads of soil, ${quiet.today.husksOut} of rubbish`);
  return `same day and by the next: ${got.join("; ")} (measured 63% and 80%); with no foraging, ${quiet.today.soilOut} loads of soil still go out`;
});

test("tasks 9 and 15. the midden grows with the seeds brought home, but more foraging does not clear a larger share", () => {
  const few = rubbishShares(3, 4, { seedDensity: 2 }), many = rubbishShares(3, 4, { seedDensity: 10 });
  assert(few.seeds < usual.seeds * 0.8 && many.seeds > usual.seeds && many.seeds > few.seeds * 1.5, `the three colonies should bring home different amounts: ${Math.round(few.seeds)}, ${Math.round(usual.seeds)}, ${Math.round(many.seeds)} seeds a day`);      // one colony varies by a tenth or more from day to day
  assert(few.w.midden < usual.w.midden * 0.8 && many.w.midden > usual.w.midden * 1.05, `the midden should grow with the seeds: ${few.w.midden}, ${usual.w.midden}, ${many.w.midden}`);
  assert(many.same < usual.same + 0.08 && Math.abs(many.same - few.same) < 0.2, `share out the same day: ${pct(few.same)} with few seeds, ${pct(usual.same)}, ${pct(many.same)} with many`);
  assert(many.most * 5 <= 60, "even with many seeds no more than about 50 should be out at once: " + many.most * 5);
  return `seeds a day ${Math.round(few.seeds)}, ${Math.round(usual.seeds)}, ${Math.round(many.seeds)}: midden ${few.w.midden}, ${usual.w.midden}, ${many.w.midden} loads; share out the same day ${pct(few.same)}, ${pct(usual.same)}, ${pct(many.same)}`;
});

test("nest maintenance: colony time carries out about the same share as ant time, and changing clocks loses no load", () => {
  const c = rubbishShares(3, 4, {}, "colony");
  assert(Math.abs(c.same - usual.same) < 0.1 && Math.abs(c.byNext - usual.byNext) < 0.1, `colony time ${pct(c.same)} and ${pct(c.byNext)}; ant time ${pct(usual.same)} and ${pct(usual.byNext)}`);
  // change clocks in the middle of the second burst
  const w = new World(8); until(w, 10.75); const book = () => w.soil + w.rubbish + w.midden + w.moundSoil + w.buried + w.ants.filter(a => a.load).length;
  const carrying = w.ants.filter(a => a.load).length, before = book();
  w.stepColony(60);
  assert(carrying > 0 && w.ants.every(a => !a.load && (a.role !== "maint" || a.state === S.IDLE)), "going to colony time, loads in hand should be put down");
  w.run(120);
  assert(book() >= before && w.ants.some(a => a.role === "maint" && a.state !== S.IDLE), "and back in ant time the work should go on");
  return `colony time ${pct(c.same)} and ${pct(c.byNext)}; ant time ${pct(usual.same)} and ${pct(usual.byNext)}`;
});

test("a nest maintenance worker taken in hand carries its load to the midden, puts it down there, and goes home", () => {
  const w = new World(12); until(w, 10.8);
  let a = null, guard = 0; while (!a && guard++ < 4000) { w.step(0.5); a = w.ants.find(a => a.role === "maint" && a.state === S.CARRY && a.load === "husk" && Math.hypot(a.x, a.y) < 0.2) || null; }      // one just out, not one already at the midden
  assert(a, "no nest maintenance worker came out with rubbish");
  w.take(a); const x0 = a.x, y0 = a.y, midden0 = w.midden; w.run(10);
  assert(a.manual && a.load === "husk" && a.x === x0 && a.y === y0, "with nothing pressed it should stand still with its load");
  const steer = (goal, done) => { let n = 0; while (!done() && n++ < 20000) { const g = goal(), d = Math.atan2(Math.sin(Math.atan2(g.y - a.y, g.x - a.x) - a.h), Math.cos(Math.atan2(g.y - a.y, g.x - a.x) - a.h)); a.inTurn = Math.max(-2, Math.min(2, d * 4)); a.inFwd = Math.abs(d) < 0.5 ? 1 : 0; w.step(0.1); } a.inFwd = a.inTurn = 0; return n; };
  steer(() => w.middenXY, () => !a.load);
  assert(!a.load && a.state === S.HOME && Math.hypot(a.x - w.middenXY.x, a.y - w.middenXY.y) < 0.1, "at the midden it should put its load down");
  w.run(5); assert(w.isOut(a) && a.manual, "then it should wait to be steered home");
  const walk = steer(() => ({ x: 0, y: 0 }), () => !w.isOut(a));
  assert(!w.isOut(a), "at the entrance it should go down"); w.run(10);
  assert(a.state === S.IDLE || a.state === S.UP || w.isOut(a), "and be a nest maintenance worker like any other again");
  w.release(a);
  // soil is put down a few centimeters out
  const v = new World(12); v.run(START + v.p.maintDawn); let b = null; guard = 0; while (!b && guard++ < 4000) { v.step(0.5); b = v.ants.find(a => a.role === "maint" && a.state === S.CARRY && a.load === "soil") || null; }
  assert(b, "no nest maintenance worker came out with soil");
  v.take(b); b.inFwd = 1; let n = 0; while (b.load && n++ < 600) v.step(0.1);
  const far = Math.hypot(b.x, b.y);
  assert(!b.load && far > 0.05 && far < 0.15, "soil should be put down a few centimeters from the entrance: " + far.toFixed(3) + " m");
  return `the midden is ${Math.round(100 * Math.hypot(w.middenXY.x, w.middenXY.y))} cm out; home in ${Math.round(walk / 10)} s; soil put down ${Math.round(far * 100)} cm out`;
});

// ---------- changing task (merge/FACTS-tasks.md, merge/STEP5.md) ----------
const patroller = r => r === "mound" || r === "trail";
// Gordon 1989's way of making more foraging: seed put out early where it will be found, and kept topped up until 8:30.
// Run on the colony's second morning, with every ant marked by its task at sunrise. Colonies were watched every ten
// minutes, and each marked ant seen outside was counted by what it was then doing: those sightings are kept too.
const foodMorning = (seed, keepUp, options = {}) => {
  const w = new World(seed, { layPerDay: 0, ...options }); wholeDay(w); nextDawn(w);
  const mark = new Map(w.ants.map(a => [a.id, a.role])), seen = { maint: { maint: 0, forager: 0 }, patrol: { patrol: 0, forager: 0 } };
  let spot = null, piles = 0, look = 0, at830 = null;
  while (!(w.today.over && !w.ants.some(a => w.isOut(a)))) {
    w.step(0.5);
    if (!spot && w.today.firstForager !== null) {       // where a forager is searching, near the nest
      const a = w.ants.filter(a => a.state === S.SEARCH && Math.hypot(a.x, a.y) < 2 && Math.hypot(a.x, a.y) > 1).sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y))[0];
      if (a) spot = { x: a.x, y: a.y };
    }
    if (spot && (keepUp ? w.clock < 8.5 * HOUR : piles === 0) && w.piles().reduce((s, q) => s + q.n, 0) < 15) { w.addPile(spot.x, spot.y, 45); piles++; }
    if (!at830 && w.clock >= 8.5 * HOUR) at830 = { maint: w.today.maintToForager, patrol: w.today.patrolToForager };
    if (w.time >= look) { look = w.time + 600; for (const a of w.ants) { const was = mark.get(a.id); if (was && was !== "forager" && w.isOut(a)) seen[patroller(was) ? "patrol" : "maint"][patroller(a.role) ? "patrol" : a.role]++; } }
  }
  return { w, mark, piles, at830, seen };
};

test("tasks 1 and 3. left alone, every ant has the same task the next day; and no ant can go back from foraging", () => {
  const w = new World(3, { layPerDay: 0 }); wholeDay(w); nextDawn(w);
  const mark = new Map(w.ants.map(a => [a.id, a.role]));
  wholeDay(w); nextDawn(w); wholeDay(w);
  assert(w.changes.length === 0 && w.ants.length === 138 && w.ants.every(a => mark.get(a.id) === a.role), "left alone, " + w.changes.length + " ants changed task");
  // the only way through: nest maintenance, then perhaps patrolling, then foraging
  const f = w.ants.find(a => a.role === "forager"), t = w.ants.find(a => a.role === "trail"), m = w.ants.find(a => a.role === "maint");
  for (const to of ["maint", "trail", "mound"]) assert(!w.changeTask(f, to, "test") && f.role === "forager", "a forager became a " + to);
  assert(!w.changeTask(t, "maint", "test") && t.role === "trail", "a patroller went back to nest maintenance");
  assert(w.canChange(m, "trail") && w.canChange(m, "forager") && w.canChange(t, "forager") && !w.canChange(m, "maint"), "the ways that should be open");
  const v = new World(3); v.run(START + v.p.maintDawn); let out = null, guard = 0; while (!out && guard++ < 4000) { v.step(0.5); out = v.ants.find(a => a.role === "maint" && a.state === S.CARRY) || null; }
  assert(out && !v.changeTask(out, "forager", "test") && out.role === "maint" && out.load, "an ant should change task only when it is inside with nothing in hand");
  // as the colony grows, each new ant starts in nest maintenance and the one longest at it goes on to foraging
  const g = new World(3); wholeDay(g); nextDawn(g); wholeDay(g); nextDawn(g); wholeDay(g);
  assert(g.tally.born >= 2 && g.changes.length === g.tally.born && g.changes.every(c => c.from === "maint" && c.to === "forager" && c.why === "grown"), "growth: " + JSON.stringify(g.changes.slice(0, 3)));
  assert(g.count("maint") === 12 && g.count("forager") === 120 + g.tally.born && g.ants.length === 138 + g.tally.born, "nest maintenance should stay at 12: " + g.count("maint"));
  const grown = g.ants.find(a => a.was === "maint"), young = g.ants[g.ants.length - 1];
  assert(grown.id >= 126 && grown.id < 138 && young.role === "maint" && young.born > 0, "the new ant should be the nest maintenance worker");
  const direct = new World(3, { startInMaint: false }); const d1 = direct.hatch();
  assert(d1.role === "forager" && d1.was === null && direct.changes.length === 0, "with the rule off, a new ant is a forager at once");
  return `three days left alone: no ant changed task; growing, ${g.tally.born} went from nest maintenance to foraging as ${g.tally.born} came up`;
});

test("tasks 2. seed put out early and kept up until 8:30: nest maintenance workers and patrollers become foragers, and stay foragers", () => {
  const got = [], few = [];
  let first = null;
  for (const seed of SEEDS) {
    const r = foodMorning(seed, true), w = r.w; if (!first) first = r;
    assert(w.changes.length && w.changes.every(c => c.to === "forager" && c.from !== "forager" && c.why === "food" && r.mark.get(c.id) === c.from), `seed ${seed}: ${JSON.stringify(w.changes.slice(0, 2))}`);
    assert(w.ants.every(a => r.mark.get(a.id) !== "forager" || a.role === "forager"), "an ant marked as a forager took up another task");
    const turned = w.ants.filter(a => a.was && a.why === "food");
    assert(turned.every(a => a.role === "forager" && a.tripsToday >= 1) && w.trips.some(t => t.seed && turned.some(a => a.id === t.id)), "those that turned to foraging should go out and bring seeds home");
    got.push(r.at830);
    const one = foodMorning(seed, false).w.today; few.push(one.maintToForager + one.patrolToForager);
  }
  const nm = mean(got.map(g => g.maint)) / 12, pt = mean(got.map(g => g.patrol)) / 6, all = got.map(g => g.maint + g.patrol);
  assert(nm > 0.4 && nm < 0.9, "share of nest maintenance workers that turned to foraging: " + got.map(g => g.maint + " of 12").join(", "));
  assert(pt > 0.15 && pt < 0.85 && pt < nm, "share of patrollers that turned to foraging: " + got.map(g => g.patrol + " of 6").join(", "));
  assert(few.every((n, i) => n < all[i]), `one pile should draw fewer than piles kept up: ${few.join(", ")} against ${all.join(", ")}`);
  // the next day: they are still foragers, their places are filled from the task before, and the colony shown is larger
  const w = first.w, turned = w.ants.filter(a => a.was && a.why === "food"), gone = { maint: turned.filter(a => a.was === "maint").length, patrol: turned.filter(a => a.was !== "maint").length };
  const sm = first.seen.maint;
  nextDawn(w);
  assert(w.count("mound") === 2 && w.count("trail") === 4 && w.count("maint") === 12, "every place should be filled at sunrise");
  // a patroller's place goes to a nest maintenance worker while there is one left to take it, and otherwise to an ant from inside
  assert(w.today.maintToPatrol === Math.min(gone.patrol, 12 - gone.maint) && w.today.cameUp === gone.maint + gone.patrol && w.ants.length === 138 + gone.maint + gone.patrol, `${w.today.maintToPatrol} nest maintenance workers took patrollers' places and ${w.today.cameUp} ants came up, for ${gone.patrol} and ${gone.maint + gone.patrol} places`);
  assert(w.changes.filter(c => c.why === "place").every(c => c.from === "maint" && patroller(c.to)), "a patroller's place should go to a nest maintenance worker");
  wholeDay(w);
  assert(turned.every(a => a.role === "forager") && turned.filter(a => a.tripsToday > 0).length >= turned.length * 0.7 && w.today.maintToForager + w.today.patrolToForager === 0, "the day after, with no pile, they should still forage and nobody else should change");
  return `by 8:30, ${got.map(g => g.maint).join(", ")} of 12 nest maintenance workers and ${got.map(g => g.patrol).join(", ")} of 6 patrollers were foragers; one pile drew ${few.join(", ")} ants in all; ${pct(sm.forager / (sm.forager + sm.maint))} of the sightings of marked nest maintenance workers were of foraging (the paper's bars: about two thirds)`;
});

test("changing task: lost patrollers are replaced from nest maintenance and those from inside; a full page changes nobody", () => {
  const w = new World(5, { layPerDay: 0 }); w.run(START + 60); const lost = w.remove("trail");
  wholeDay(w); const before = new Set(w.ants.map(a => a.id)); nextDawn(w);
  const now = w.ants.filter(a => a.role === "trail"), fresh = w.ants.filter(a => !before.has(a.id));
  assert(lost === 4 && now.length === 4 && now.every(a => a.was === "maint" && a.why === "place" && a.since === w.day), "the new trail patrollers should be yesterday's nest maintenance workers");
  assert(fresh.length === 4 && fresh.every(a => a.role === "maint" && a.since === w.day) && w.count("maint") === 12 && w.ants.length === 138 && w.tally.promoted === 4, "four ants should have come up from inside into nest maintenance");
  assert(now.map(a => a.id).sort((x, y) => x - y).join() === "126,127,128,129", "the ones longest at the task should go: " + now.map(a => a.id).join());
  wholeDay(w); assert(w.today.departures > 300, "and with patrollers again the colony forages: " + w.today.departures);
  // with the rule off, patrollers come straight from inside, as they did before
  const o = new World(5, { layPerDay: 0, fillFromMaint: false }); o.run(START + 60); o.remove("mound"); wholeDay(o); nextDawn(o);
  assert(o.count("mound") === 2 && o.changes.length === 0 && o.ants.filter(a => a.role === "mound").every(a => a.id >= 138), "with the rule off, new patrollers come from inside");
  // a colony with no forager left fills nothing
  const dead = new World(5, { layPerDay: 0 }); dead.run(START + 60); dead.remove("forager"); dead.remove("mound"); wholeDay(dead); nextDawn(dead);
  assert(dead.count("mound") === 0 && dead.ants.length === 16, "with no foragers nothing should be filled");
  // the page is full: ants are stirred by the pile, but none changes task
  const full = foodMorning(3, true, { maxShown: 138 });
  assert(full.w.changes.length === 0 && full.piles >= 3, "at the page's limit nobody should change task: " + full.w.changes.length);
  return `4 trail patrollers lost: 4 nest maintenance workers took their places and 4 ants came up from inside; with the page full, ${full.piles} piles changed nobody`;
});

// ---------- things that disturb the colony (merge/FACTS-tasks.md, merge/STEP6.md) ----------
// A colony's second morning with one thing done to it, every ant marked by its task at sunrise.
const disturbed = (seed, what, options = {}) => {
  const w = new World(seed, { layPerDay: 0, ...options }); wholeDay(w); nextDawn(w);
  const r = { w, mark: new Map(w.ants.map(a => [a.id, a.role])), t0: null, cleared: null, gone: null, mostMaint: 0, mostPatrol: 0, by7: null, siltGone: null, firstHusk: null, carriers: new Set() };
  let done = false;
  while (!(w.today.over && !w.ants.some(a => w.isOut(a)))) {
    w.step(0.5);
    if (!done && (what === "debris" ? w.clock >= 7.5 * HOUR : what === "intruders" ? w.today.nmpOut : true)) {
      done = true; r.t0 = w.time;
      if (what === "debris") w.addDebris(); else if (what === "intruders") w.addIntruders(); else if (what === "flood") w.flood();
    }
    if (what === "debris" && done) { for (const a of w.ants) if (a.load === "stick") r.carriers.add(a.id); if (r.cleared === null && w.debris.every(q => q.at === 2)) r.cleared = (w.time - r.t0) / 60; }
    if (what === "intruders" && done && r.gone === null && !w.intruders.length) r.gone = (w.time - r.t0) / 60;
    if (what === "flood" && done && r.siltGone === null && w.silt === 0) r.siltGone = w.time;
    if (r.firstHusk === null && w.today.husksOut > 0) r.firstHusk = w.time;
    if (r.by7 === null && w.clock >= 7 * HOUR) r.by7 = w.today.departures;
    let m = 0, p = 0; for (const a of w.ants) if (w.isOut(a)) { if (a.role === "maint") m++; else if (a.role !== "forager") p++; }
    if (m > r.mostMaint) r.mostMaint = m; if (p > r.mostPatrol) r.mostPatrol = p;
  }
  r.first = w.today.firstForager === null ? null : (w.today.firstForager - w.today.start) / 60;
  return r;
};
const stillForagers = r => r.w.ants.every(a => r.mark.get(a.id) !== "forager" || a.role === "forager");

test("tasks 4. debris dumped by the entrance is carried to the mound's edge within about an hour by nest maintenance workers and ants from inside; nobody changes task", () => {
  const got = [];
  for (const seed of SEEDS) {
    const r = disturbed(seed, "debris"), w = r.w, edge = w.p.moundEdge;
    assert(r.cleared !== null && r.cleared < 100, `seed ${seed}: the debris was not all moved (${w.debris.filter(q => q.at === 2).length} of 40)`);
    assert(w.debris.length === 40 && w.today.debrisOut === 40 && w.debrisWaiting === 0 && w.debris.every(q => Math.abs(Math.hypot(q.x, q.y) - edge) < 0.1), "every piece should lie at the edge of the mound");
    assert(r.carriers.size >= 6 && [...r.carriers].every(id => !r.mark.has(id) || r.mark.get(id) === "maint"), "only nest maintenance workers, old or newly come up, should carry debris");
    assert(w.today.extras >= 2 && w.count("maint") === 12 + w.today.extras && [...r.carriers].some(id => !r.mark.has(id)), `extra workers should come up from inside and help: ${w.today.extras}`);
    assert(w.changes.length === 0 && stillForagers(r), "nobody should change task for debris");
    got.push(`${Math.round(r.cleared)} min with ${w.today.extras} extra`);
    if (seed === SEEDS[0]) {                               // at the next sunrise the extra workers rest inside again and the debris is gone
      const extras = w.today.extras; nextDawn(w);
      assert(w.count("maint") === 12 && w.tally.rested === extras && w.debris.length === 0 && w.ants.length === 138, `the next day: ${w.count("maint")} nest maintenance workers, ${w.debris.length} pieces`);
    }
  }
  // the rule that ties the two tasks: a waiting forager that meets nest maintenance workers is less ready to go out
  const w = new World(3); w.run(START + 60); const waiting = w.ants.filter(a => a.role === "forager").slice(0, 20); for (const a of waiting) w.comeUp(a);      // twenty foragers brought up to wait
  for (let i = 0; i < 40; i++) w._meetMaintOne();              // forty real nest maintenance workers pass
  const each = mean(waiting.map(a => a.mn.length)) / 40;
  const due = w.p.maintDamps * w.p.meetChance;                 // half the passes are meetings, and a quarter of those count against a meeting
  assert(waiting.every(a => a.state === S.CHAMBER) && each > 0.6 * due && each < 1.5 * due, `each pass should take about ${due.toFixed(2)} of a meeting off a waiting forager: ${each.toFixed(2)}`);
  // two meetings send a forager out; one of the other kind, still remembered, holds it back
  const [held, free] = waiting; held.mt = [w.time, w.time]; held.mn = [w.time]; free.mt = [w.time, w.time]; free.mn = [];
  w.step(0.5);
  assert(held.state === S.CHAMBER && w.stirred(held) === 1 && free.state === S.LEAVING, "two meetings should send a forager out, and a meeting with a nest maintenance worker that counts should hold it back");
  w._meet(false, null);
  assert(w._behind.length === w.p.standIn - 1 && w._behind.every(f => f.t >= w.time && f.t <= w.time + 60), "when an ant shown comes in, the others it stands for should follow it in within a minute: " + w._behind.length);
  const off = new World(3, { maintDamps: 0 }); off.run(START + 60); const still = off.ants.filter(a => a.role === "forager").slice(0, 20); for (const a of still) off.comeUp(a);
  for (let i = 0; i < 5; i++) off._meetMaint();
  off.run(90);
  assert(still.every(a => a.mn.length === 0), "with the rule set to nothing, nest maintenance should not touch a waiting forager");
  return `cleared in ${got.join(", ")}; each nest maintenance worker passing takes ${each.toFixed(2)} of a meeting off a waiting forager`;
});

test("tasks 5. intruders on the mound are chased off within the hour; nest maintenance workers turn to patrolling, foragers do not, and foraging starts late", () => {
  const got = [];
  let first = null;
  for (const seed of SEEDS) {
    const r = disturbed(seed, "intruders"), base = disturbed(seed, "none"), w = r.w; if (!first) first = r;
    assert(r.gone !== null && r.gone < 60, `seed ${seed}: the intruders were still there after an hour`);
    assert(w.today.maintToPatrol >= 1 && w.changes.length === w.today.maintToPatrol && w.changes.every(c => c.from === "maint" && c.to === "mound" && c.why === "alarm"), `seed ${seed}: ${JSON.stringify(w.changes.slice(0, 2))}`);
    assert(stillForagers(r), "a forager took up another task");
    assert(r.mostPatrol > base.mostPatrol && w.count("mound") + w.count("trail") <= w.p.patrolMost, `more should patrol: at most ${r.mostPatrol} out against ${base.mostPatrol}`);
    assert(r.first !== null && r.first > base.first + 5 && r.by7 <= base.by7, `foraging should start late: first forager ${r.first && r.first.toFixed(0)} min against ${base.first.toFixed(0)}; by 7:00, ${r.by7} trips against ${base.by7}`);
    got.push(`gone in ${Math.round(r.gone)} min, ${w.today.maintToPatrol} turned to patrolling, first forager ${Math.round(r.first)} min after sunrise (${Math.round(base.first)} when left alone)`);
  }
  // the next day they are still patrollers, and their places in nest maintenance are filled from inside
  const w = first.w, turned = w.ants.filter(a => a.why === "alarm"); nextDawn(w);
  assert(turned.length && turned.every(a => a.role === "mound") && w.count("maint") === 12 && w.today.cameUp === turned.length, "the day after: " + w.count("maint") + " nest maintenance workers, " + w.today.cameUp + " came up");
  wholeDay(w); assert(w.today.departures > 300 && w.today.maintToPatrol === 0, "and the colony forages as usual");
  return got.join("; ");
});

test("intruders at either scale: the same share of nest maintenance workers turn to patrolling, and the intruders are gone about as soon", () => {
  // Until step fourteen a worker turned after a number of meetings close together, and the ant shown brought the meetings
  // of all five it stood for at a stroke: 30 real workers turned with one ant for five and 19 with every ant shown. And an
  // intruder was chased as hard by one real patroller as by five, so with every ant shown it was gone 5 minutes sooner.
  const at = standIn => SEEDS.map(seed => {
    const w = new World(seed, { standIn, disturb: "intruders", layPerDay: 0 }), maint = w.count("maint");
    let t0 = null, gone = null;
    while (w.clock < 7.25 * HOUR) { w.step(0.5); if (t0 === null && w.intruders.length) t0 = w.time; if (t0 !== null && gone === null && !w.intruders.length) gone = (w.time - t0) / 60; }
    return { share: w.today.maintToPatrol / maint, gone, first: w.today.firstForager === null ? null : (w.today.firstForager - START) / 60 };
  });
  const five = at(5), one = at(1), avg = (r, k) => mean(r.map(x => x[k]));
  assert([...five, ...one].every(x => x.gone !== null && x.first !== null), "by 7:15 the intruders should be gone and foraging begun: " + JSON.stringify(one));
  assert(Math.abs(avg(five, "share") - avg(one, "share")) < 0.1 && avg(one, "share") > 0.3, `share turned to patrolling: ${pct(avg(five, "share"))} with one ant for five, ${pct(avg(one, "share"))} with every ant shown`);
  assert(Math.abs(avg(five, "gone") - avg(one, "gone")) < 6, `intruders gone in ${avg(five, "gone").toFixed(1)} min with one ant for five, ${avg(one, "gone").toFixed(1)} with every ant shown`);
  assert(Math.abs(avg(five, "first") - avg(one, "first")) < 7, `first forager ${avg(five, "first").toFixed(1)} min after sunrise with one ant for five, ${avg(one, "first").toFixed(1)} with every ant shown`);
  return `one ant for five: ${pct(avg(five, "share"))} turned, intruders gone in ${avg(five, "gone").toFixed(0)} min, first forager at ${avg(five, "first").toFixed(0)} min; every ant shown: ${pct(avg(one, "share"))}, ${avg(one, "gone").toFixed(0)} min, ${avg(one, "first").toFixed(0)} min`;
});

test("tasks 13. rain washes silt in: it is carried out before any rubbish, more ants do nest maintenance, and about a third of the day's rubbish goes out that day", () => {
  const same = [], next = [];
  for (const seed of SEEDS) {
    const r = disturbed(seed, "flood"), w = r.w, c = w.husks.at(-1);
    assert(w.today.siltOut > 0.8 * w.p.floodLoads && (r.firstHusk === null || (r.siltGone !== null && r.firstHusk >= r.siltGone)), `seed ${seed}: silt should go before any rubbish (${w.today.siltOut} loads of silt out)`);
    assert(w.today.extras === w.p.extraMost && r.mostMaint > 6 && w.changes.length === 0, `more should do nest maintenance: ${w.today.extras} came up, at most ${r.mostMaint} out at once`);
    same.push(1 - c.left / c.made);
    nextDawn(w); assert(w.count("maint") === 12, "the extra workers should rest inside again: " + w.count("maint")); wholeDay(w);
    next.push(1 - c.left / c.made);
  }
  assert(mean(same) > 0.12 && mean(same) < 0.5 && same.every(s => s < 0.62), "share of rubbish out on the day of the flood: " + same.map(pct).join(", ") + " (measured 32%)");
  assert(mean(next) > 0.55 && mean(next) < 0.85, "share out by the end of the next day: " + next.map(pct).join(", ") + " (measured 71%)");
  return `rubbish out the same day ${same.map(pct).join(", ")} (measured 32% in a wet summer), and by the end of the next ${next.map(pct).join(", ")} (measured 71%)`;
});

test("disturbances: colony time clears debris and silt too; the tongue and a stamp deal with intruders; a worker taken in hand carries debris to the edge", () => {
  // colony time
  const c = new World(5, { layPerDay: 0 }); wholeDay(c, "colony"); nextDawn(c, "colony");
  while (c.clock < 7.5 * HOUR) c.stepColony(60);
  c.addDebris(); assert(c.addIntruders() === 0 && c.intruders.length === 0, "there are no intruders in colony time");
  for (let i = 0; i < 120; i++) c.stepColony(60);
  assert(c.today.debrisOut === 40 && c.debris.every(q => q.at === 2) && c.today.extras >= 1, `colony time moved ${c.today.debrisOut} of 40 pieces`);
  c.flood(300); wholeDay(c, "colony");
  assert(c.silt < 300 && c.today.siltOut > 100, "colony time should carry silt out as the morning ends: " + c.today.siltOut);
  // the Anteater's tools
  const w = new World(8); until(w, 6.2); assert(w.addIntruders(3) === 3, "three intruders");
  const q = w.intruders[0], got = w.lick(q.x, q.y, 0.05); w.step(0.5);
  assert(got.intruders >= 1 && w.intruders.length === 3 - got.intruders, "the tongue should take an intruder");
  const o = w.intruders[0]; w.scatter(o.x, o.y, 0.3); assert(o.leaving, "a stamp should send an intruder off");
  w.run(600); assert(!w.intruders.includes(o), "and it should go");
  // changing clocks with debris in hand loses none of it
  const v = new World(12); until(v, 7); v.addDebris();
  let a = null, guard = 0; while (!a && guard++ < 6000) { v.step(0.5); a = v.ants.find(a => a.load === "stick") || null; }
  assert(a, "nobody picked up a piece of debris");
  // taken in hand with a piece: walk out, and it is put down at the edge
  v.take(a); const steer = (goal, done) => { let n = 0; while (!done() && n++ < 20000) { const g = goal(), dd = Math.atan2(Math.sin(Math.atan2(g.y - a.y, g.x - a.x) - a.h), Math.cos(Math.atan2(g.y - a.y, g.x - a.x) - a.h)); a.inTurn = Math.max(-2, Math.min(2, dd * 4)); a.inFwd = Math.abs(dd) < 0.5 ? 1 : 0; v.step(0.1); } a.inFwd = a.inTurn = 0; };
  const away = Math.atan2(a.y, a.x); steer(() => ({ x: Math.cos(away) * 2, y: Math.sin(away) * 2 }), () => !a.load);
  assert(!a.load && a.state === S.HOME && Math.hypot(a.x, a.y) > v.p.moundEdge - 0.06, "at the edge of the mound it should put the piece down");
  // and with empty jaws, walking onto a piece picks it up
  const nearest = () => v.debris.filter(q => q.at === 0).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];      // others are taking them too
  if (nearest()) { steer(() => nearest() || { x: 0.3, y: 0 }, () => a.load === "stick" || !nearest()); assert(!nearest() || (a.load === "stick" && a.stick && a.stick.at === 1), "walking onto a piece of debris should pick it up"); }
  const waiting = v.debrisWaiting, moved = v.debris.filter(q => q.at === 2).length;
  v.stepColony(60);
  assert(v.ants.every(b => !b.load && !b.job && !b.stick) && v.debris.filter(q => q.at === 1).length === 0 && v.debrisWaiting + v.debris.filter(q => q.at === 2).length === 40, "going to colony time, every piece should be either lying by the entrance or put down at the edge");
  return `colony time moved all 40 pieces; the tongue took ${got.intruders} intruder; taken in hand, a worker put its piece down ${Math.round(100 * (v.p.moundEdge))} cm out`;
});

test("a forager that has lost its way gets home in the end, even when it believes home lies off the ground shown", () => {
  const w = new World(8); until(w, 8);
  const a = w.ants.find(a => a.role === "forager" && a.state === S.SEARCH);
  a.state = S.HOME; a.carrying = false; a.x = 5.4; a.y = -5.4; a.hx = 2.5; a.hy = -2.5; a.lost = true; a.lostT = 0;      // in a corner, sure that home is farther out still
  let minutes = 0; while (w.isOut(a) && a.state === S.HOME && minutes++ < 120) w.run(60);
  assert(minutes < 90 && !(w.isOut(a) && a.state === S.HOME), "it was still looking for the nest after " + minutes + " minutes");
  return `home in ${minutes} minutes: a quarter of an hour circling where it thought the nest was, then in by the lie of the land`;
});

// ---------- a colony of any size (merge/STEP8.md) ----------
test("a colony shown one for one forages at about the pace of the smaller one under either leaving rule, with every count scaled", () => {
  const big = new World(3, { standIn: 1, leaveRule: "rate", layPerDay: 0 }), small = new World(3, { layPerDay: 0 });
  assert(big.ants.length === 690 && big.count("forager") === 600 && big.count("maint") === 60 && big.count("mound") === 10 && big.count("trail") === 20 && big.n(big.p.maxAnts) === 800 && small.n(small.p.maxAnts) === 160,
    `a colony shown one for one should have 600 foragers, 30 patrollers and 60 nest maintenance workers: ${big.ants.length} ants`);
  let mostF = 0, mostM = 0, tick = 0;
  wholeDay(big, "ant", () => { if (tick++ % 20) return; let f = 0, m = 0; for (const a of big.ants) if (big.isOut(a)) { if (a.role === "forager") f++; else if (a.role === "maint") m++; } if (f > mostF) mostF = f; if (m > mostM) mostM = m; });
  wholeDay(small);
  const trips = big.today.departures, ratio = trips / (small.today.departures * 5), first = (big.today.firstForager - big.today.start) / 60;
  const done = big.trips.filter(t => t.t0 > big.today.firstForager + 1800), tripMin = mean(done.map(t => t.t1 - t.t0)) / 60, c = big.husks.at(-1), same = 1 - c.left / c.made;
  assert(ratio > 0.7 && ratio < 1.3 && first > 4 && first < 30, `${trips} trips against ${small.today.departures * 5} real trips in the smaller colony; first forager ${first.toFixed(0)} min after sunrise`);
  assert(mostF > 450 && mostF < 600 && mostM >= 5 && mostM <= 50, `at most ${mostF} foragers out at once (measured: about 600) and ${mostM} nest maintenance workers (measured: rarely more than 50)`);
  assert(tripMin > 7 && tripMin < 27 && same > 0.35 && same < 0.9, `mean trip ${tripMin.toFixed(1)} min; ${pct(same)} of the day's rubbish out the same day`);
  // what is dumped, let loose or washed in is scaled too
  assert(big.addDebris() === 200 && big.flood() === 11750, "a dump of debris should be 200 pieces and a flood 11,750 loads");
  // the rule about one ant's meetings means the same thing at any scale, so it gets such a colony going at the same pace
  const one = new World(3, { standIn: 1, layPerDay: 0 }); wholeDay(one);
  const ratio1 = one.today.departures / (small.today.departures * 5), first1 = (one.today.firstForager - one.today.start) / 60;
  assert(ratio1 > 0.7 && ratio1 < 1.3 && first1 > 4 && first1 < 30, `by the meetings rule, ${one.today.departures} trips against ${small.today.departures * 5} real trips in the smaller colony; first forager ${first1.toFixed(0)} min after sunrise`);
  // changing clocks loses nobody
  const v = new World(5, { standIn: 1, leaveRule: "rate", layPerDay: 0 }); until(v, 8); const d0 = v.today.departures; v.stepColony(900); const d1 = v.today.departures; v.run(900);
  assert(v.ants.length === 690 && d1 > d0 && v.today.departures > d1, "going to colony time and back, the colony should go on foraging");
  return `by the meetings rule ${one.today.departures} trips in a morning (${Math.round(ratio1 * 100)}% of the smaller colony's, counted in real ants); by the rate rule ${trips} trips (${Math.round(ratio * 100)}%), first forager ${first.toFixed(0)} min after sunrise, at most ${mostF} foragers out, trips of ${tripMin.toFixed(1)} min, ${pct(same)} of rubbish out the same day`;
});

test("colonies differ little from one another under either leaving rule, and make about the same number of trips", () => {
  const spread = options => { const t = [3, 5, 8, 12, 21, 33].map(seed => { const w = new World(seed, { layPerDay: 0, ...options }); wholeDay(w); return w.today.departures; }), m = mean(t); return { m, cv: Math.sqrt(mean(t.map(x => (x - m) ** 2)) * 6 / 5) / m }; };
  const guess = spread({}), rate = spread({ leaveRule: "rate" });
  assert(guess.cv < 0.1 && rate.cv < 0.1 && Math.abs(rate.m / guess.m - 1) < 0.15, `six colonies' morning trips differ by ${pct(guess.cv)} under the meetings rule and ${pct(rate.cv)} under the rate rule`);
  return `six colonies, one morning each: trips differ by ${(100 * guess.cv).toFixed(1)}% under the meetings rule and ${(100 * rate.cv).toFixed(1)}% under the rate rule, with about the same number of trips`;
});

// ---------- one ant's rule for leaving, at any scale (merge/STEP9.md) ----------
test("beads that smell of patrollers start foraging when dropped in 10 seconds apart, and not 45 seconds or 3 minutes apart, at either scale", () => {
  // Greene and Gordon's experiment: the trail patrollers are taken away, and half an hour after sunrise ten beads go in
  const beads = (options, gap) => {
    const w = new World(3, { layPerDay: 0, takeAway: "trail", ...options }); w.run(START + 1800);
    const waiting = w.ants.filter(a => a.role === "forager" && a.state === S.CHAMBER).length * w.p.standIn;
    for (let i = 0; i < 10; i++) { if (gap) w.dropBead(); w.run(gap || 10); }
    w.run(120);
    return { waiting, out: w.tally.departures * w.p.standIn };
  };
  const said = [];
  for (const options of [{}, { standIn: 1 }]) {
    const none = beads(options, 0), slow = beads(options, 180), mid = beads(options, 45), fast = beads(options, 10), one = beads({ ...options, leaveAt: 1 }, 45);
    assert(none.out === 0 && slow.out === 0 && mid.out === 0, `no forager should go out with no beads (${none.out}), or with beads 3 minutes (${slow.out}) or 45 seconds (${mid.out}) apart`);
    assert(fast.waiting >= 30 && fast.out >= 0.5 * fast.waiting, `beads 10 seconds apart should send most of the ${fast.waiting} waiting foragers out: ${fast.out}`);
    assert(one.out >= 0.5 * one.waiting, `if one meeting were enough, beads 45 seconds apart would start foraging too: ${one.out} of ${one.waiting}`);
    said.push(`${fast.out} foragers went out with beads 10 s apart, ${fast.waiting} having been waiting when the beads began${options.standIn ? " (shown one for one)" : ""}`);
  }
  return said.join("; ") + "; none with beads 45 s or 3 min apart, or with no beads";
});

// ---------- foragers that go back down (merge/STEP10.md) ----------
test("a forager that has been out waits a short while and about a third of the time goes back down; the chamber empties when returns stop", () => {
  // films of real entrance chambers: 0.34 ± 0.19 of the ants that came up went back down; 11 to 36 ants in the chamber at once
  const rows = SEEDS.map(seed => {
    const w = new World(seed, { layPerDay: 0 }); until(w, 8);
    const d = w.today, inChamber = () => w.ants.filter(a => a.role === "forager" && a.state === S.CHAMBER).length * w.p.standIn;
    const avg = seconds => { let sum = 0, n = 0; for (let t = 0; t < seconds; t += 5) { w.run(5); sum += inChamber(); n++; } return sum / n; };
    const d0 = d.downs, o0 = d.outs, waiting = avg(1800), share = (d.downs - d0) / (d.downs - d0 + d.outs - o0);
    // Pinter-Wollman et al. 2013: with returns held back the number in the chamber falls for 4 to 5 minutes, then holds above zero
    w.holdReturns = true; const early = avg(120); w.run(360); const late = avg(120); w.holdReturns = false;
    return { share, waiting, early, late };
  });
  const share = mean(rows.map(r => r.share)), waiting = mean(rows.map(r => r.waiting)), early = mean(rows.map(r => r.early)), late = mean(rows.map(r => r.late));
  assert(share > 0.2 && share < 0.5, `share of foragers that went back down in mid-morning: ${rows.map(r => pct(r.share)).join(", ")}`);
  assert(waiting > 5 && waiting < 36, `foragers in the entrance chamber at once: ${waiting.toFixed(1)}`);
  assert(early > 0.6 * waiting && late < 0.3 * waiting, `with returns held back the chamber should stay peopled for two minutes and be nearly empty after eight: ${waiting.toFixed(1)}, then ${early.toFixed(1)}, then ${late.toFixed(1)}`);
  // a forager not yet out today is not hurried: it waits for its meetings
  const dawn = new World(3, { layPerDay: 0 }), fresh = new Set(); let hurried = 0; dawn.run(START + 240);
  for (let i = 0; i < 240 && dawn.today.firstForager === null; i++) { dawn.run(5); for (const a of dawn.ants) if (a.role === "forager" && a.state === S.CHAMBER) { fresh.add(a.id); if (a.stayFor !== Infinity || a.tripsToday !== 0) hurried++; } }
  assert(fresh.size >= 5 && hurried === 0, `before the first trip of the day a forager should wait for its meetings, not go back down after a few seconds: ${fresh.size} seen waiting, ${hurried} hurried`);
  return `in mid-morning ${pct(share)} of foragers that came up went back down (filmed: about a third), with ${waiting.toFixed(0)} in the chamber at once; returns held back: ${early.toFixed(0)} there in the first two minutes, ${late.toFixed(1)} after eight`;
});

test("with foragers that go back down, a small colony still forages, and dry air brings fewer trips than damp", () => {
  const trips = options => mean(SEEDS.map(seed => { const w = new World(seed, { layPerDay: 0, ...options }); wholeDay(w); return w.today.departures * w.p.standIn; }));
  const usual = trips({}), small = trips({ foragers: 30 }), dry = trips({ humidity: 0.4 }), damp = trips({ humidity: 1.6 });
  const each = usual / 600, eachSmall = small / 150;
  // Twenty ants shown, a hundred real ones. Until some went out with no meeting (leaveAlone) such a colony stopped for the
  // day as soon as every forager happened to be inside at once: 2 trips for each forager in a morning.
  const tiny = SEEDS.map(seed => { const w = new World(seed, { layPerDay: 0, foragers: 20 }); wholeDay(w); return { each: w.today.departures / 20, alone: w.today.alone / Math.max(1, w.today.outs) }; });
  assert(tiny.every(t => t.each > 0.6 * each) && tiny.every(t => t.alone > 0 && t.alone < 0.8), `a colony of 100 foragers, shown as 20, should forage all morning: ${tiny.map(t => t.each.toFixed(1)).join(", ")} trips for each forager; share that went out with no meeting ${tiny.map(t => pct(t.alone)).join(", ")}`);
  const none = new World(3, { layPerDay: 0, foragers: 20, leaveAlone: 0 }); wholeDay(none);
  assert(eachSmall > 0.4 * each && eachSmall < 1.05 * each, `a colony of 150 foragers made ${eachSmall.toFixed(1)} trips for each forager, against ${each.toFixed(1)} in a colony of 600`);
  assert(dry < 0.95 * damp && dry > 0.6 * damp, `trips in dry air ${Math.round(dry)}, in damp air ${Math.round(damp)}`);
  return `trips for each forager in a morning: ${each.toFixed(1)} in a colony of 600, ${eachSmall.toFixed(1)} in one of 150, ${tiny.map(t => t.each.toFixed(1)).join(", ")} in three of 100 (${(none.today.departures / 20).toFixed(1)} if none ever went out without a meeting); ${Math.round(dry)} trips in dry air (0.4) against ${Math.round(damp)} in damp (1.6)`;
});

// ---------- piles at either scale, and the night skipped once (merge/STEP12.md) ----------
test("a pile kept up draws about the same share of nest maintenance workers and patrollers at either scale", () => {
  // Until step twelve: about two thirds of the nest maintenance workers with one ant for five and about a quarter with
  // every ant shown, because the rule needed meetings close together and ants standing for five came in bunched.
  const share = options => { const r = SEEDS.map(seed => foodMorning(seed, true, options)); return { maint: mean(r.map(x => x.at830.maint / x.w.n(12))), patrol: mean(r.map(x => x.at830.patrol / x.w.n(6))), said: r.map(x => `${x.at830.maint} of ${x.w.n(12)} and ${x.at830.patrol} of ${x.w.n(6)}`).join("; ") }; };
  const five = share({}), one = share({ standIn: 1 });
  assert(five.maint > 0.4 && five.maint < 0.9 && Math.abs(one.maint - five.maint) < 0.2, `nest maintenance workers drawn: ${pct(five.maint)} with one ant for five, ${pct(one.maint)} with every ant shown`);
  assert(five.patrol > 0.2 && five.patrol < 0.8 && Math.abs(one.patrol - five.patrol) < 0.25, `patrollers drawn: ${pct(five.patrol)} with one ant for five, ${pct(one.patrol)} with every ant shown`);
  // the rule is a chance at each meeting: with no chance nobody goes, and nobody is drawn on a morning with no pile
  const never = foodMorning(3, true, { drawMaint: Infinity, drawPatrol: Infinity });
  assert(never.w.today.maintToForager + never.w.today.patrolToForager === 0 && never.piles >= 3, "with no chance at a meeting, piles should draw nobody");
  return `by 8:30 a pile kept up drew ${pct(five.maint)} of the nest maintenance workers and ${pct(five.patrol)} of the patrollers with one ant for five (${five.said}), and ${pct(one.maint)} and ${pct(one.patrol)} with every ant shown (${one.said})`;
});

test("the night is skipped once: a second skip before sunrise does nothing, and the day is numbered by the calendar", () => {
  const w = new World(3, { layPerDay: 0 });
  assert(w.dayShown === 1 && !w.night && !w.skipNight(), "before the first sunrise it is day 1, and there is no night to skip");
  wholeDay(w);
  assert(w.night && w.dayShown === 1, "with everyone in for the day it is night, still day 1");
  assert(w.skipNight() && w.dayShown === 2 && Math.abs(w.clock - (w.p.sunrise - 300)) < 1, "a skip goes to five minutes before sunrise, on day 2");
  // the page skips by itself every few seconds while it is night; until step twelve each such skip went on a whole day, and no day ever dawned
  w.run(50);
  assert(!w.night && !w.skipNight() && w.dayShown === 2 && w.day === 1, "a second skip in the five minutes before sunrise should do nothing");
  w.run(300);
  assert(w.day === 2 && w.dayShown === 2 && !w.today.over, "the sun should come up on day 2");
  wholeDay(w); const trips = w.today.departures;
  assert(trips > 500 && w.skipNight() && w.dayShown === 3, "the colony should forage on day 2, and the next skip lead to day 3: " + trips);
  return `day 2 dawned after one skip, and the colony made ${trips * w.p.standIn} trips on it`;
});

// ---------- the search, the same at either scale (merge/STEP11.md) ----------
test("a seed drawn stands for five real seeds and the colony uses four of its six directions a day, so trips are as long with every ant shown", () => {
  // a seed: all of it goes with an ant that stands for five; with every ant shown it takes five loads, and after each the rest turns up close by
  const five = new World(3, { layPerDay: 0 }), one = new World(3, { layPerDay: 0, standIn: 1 });
  assert(five.seeds.every(q => q.left === 1) && one.seeds.every(q => q.left === 5) && five.seeds.length === one.seeds.length, "a seed drawn should stand for five real seeds at either scale");
  const q = one.seeds[0], n0 = one.seeds.length, a = one.ants.find(x => x.role === "forager"), x0 = q.x, y0 = q.y;
  one._takeSeed(q, a);
  const hop = Math.hypot(q.x - x0, q.y - y0);
  assert(q.left === 4 && one.seeds.includes(q) && hop > 0 && hop <= one.p.seedNear + 1e-9 && one._seedNear(q.x, q.y, 0.001) === q && one._seedNear(x0, y0, 0.001) !== q,
    `with every ant shown, a seed an ant has taken from should go from that spot and turn up within a meter: it moved ${hop.toFixed(2)} m`);
  for (let i = 0; i < 4; i++) one._takeSeed(q, a);
  assert(!one.seeds.includes(q) && one.seeds.length === n0, "the fifth load should be the last of it, and the wind uncover another");
  // in a pile a seed stays where it is, and the same ant may come back to it
  const pile = one.addPile(2, 2, 45), ps = one.seeds.find(x => x.pile === pile), px = ps.x;
  one._takeSeed(ps, a); one._takeSeed(ps, a);
  assert(ps.left === 3 && ps.x === px && one.seeds.includes(ps) && one._seedNear(ps.x, ps.y, 0.001) === ps, "a seed in a pile should stay where it is as it is carried off");
  const whole = five.seeds[0]; five._takeSeed(whole, five.ants[0]);
  assert(!five.seeds.includes(whole), "an ant that stands for five should carry the whole seed off");
  // the day's directions: four of six, at either scale, and not the same four every day
  const days = [];
  for (const w of [new World(5, { layPerDay: 0 }), new World(5, { layPerDay: 0, standIn: 1 })]) {
    until(w, 7.5); const dirs = w.today.openDirs.slice(), finds = w.trips.filter(t => t.seed);
    const off = finds.filter(t => Math.min(...dirs.map(i => Math.abs(Math.atan2(Math.sin(Math.atan2(t.y, t.x) - w.trails[i]), Math.cos(Math.atan2(t.y, t.x) - w.trails[i]))))) > 1.05).length;
    assert(dirs.length === 4 && new Set(dirs).size === 4 && finds.length > 50 && off < 0.05 * finds.length, `four directions should be in use, and seeds found along them: ${dirs.join(" ")}; ${off} of ${finds.length} finds lay more than 60 degrees off them`);
    days.push(dirs.join(""));
  }
  const many = new Set(); for (let seed = 1; seed <= 12; seed++) many.add(new World(seed, {}).today.openDirs.join(""));
  assert(many.size >= 5, "which four directions should differ from colony to colony: " + [...many].join(" "));
  const all = new World(5, { dayDirs: 6 }), two = new World(5, { dayDirs: 2 });
  assert(all.today.openDirs.length === 6 && two.today.openDirs.length === 2, "the number of directions a day is a setting");
  // trips as long at either scale. All six directions here, so that which four a colony draws does not come into it
  const trip = options => mean(SEEDS.map(seed => { const w = new World(seed, { layPerDay: 0, dayDirs: 6, ...options }), got = []; w.trips.push = function (t) { got.push(t); return Array.prototype.push.call(this, t); }; wholeDay(w); return mean(got.map(t => t.t1 - t.t0)) / 60; }));
  const t5 = trip({}), t1 = trip({ standIn: 1 });
  assert(Math.abs(t1 - t5) < 1.2, `mean trip ${t5.toFixed(1)} min with one ant for five and ${t1.toFixed(1)} with every ant shown`);
  return `mean trip ${t5.toFixed(1)} min with one ant for five and ${t1.toFixed(1)} with every ant shown (14.2 against 12.3 before the mend); four directions a day at either scale (${days.join(" and ")} of 012345)`;
});

// ---------- who meets whom, and the lab's settings for the rules that are guesses (merge/STEP7.md) ----------
test("meetings: watching them changes nothing the ants do; most are in the entrance chamber, and a few ants have far more than the rest", () => {
  const plain = new World(5), seen = new World(5); seen.watch = true;
  plain.run(2.5 * HOUR); seen.run(2.5 * HOUR);
  assert(plain.fingerprint() === seen.fingerprint() && plain.met === 0 && plain.meetings.length === 0, "watching should change nothing, and nothing should be kept when nobody watches");
  const inside = seen.meetings.filter(m => m.inside).length / seen.meetings.length, counts = seen.ants.filter(a => a.role === "forager").map(a => a.met).sort((x, y) => x - y);
  const mid = counts[counts.length >> 1], top = mean(counts.slice(-6));
  assert(seen.met > 1000 && seen.meetings.length <= 900 && inside > 0.6 && inside < 1, `${seen.met} meetings, ${pct(inside)} of the last ${seen.meetings.length} in the entrance chamber`);
  assert(seen.meetings.some(m => !m.inside && Math.hypot(m.x, m.y) > 0.05) && seen.meetings.every(m => m.a !== m.b), "meetings outside should have a place, and be between two ants");
  assert(top > 1.6 * mid && counts[0] < mid, `a few should have far more than most: the six busiest ${top.toFixed(0)} each, the middle forager ${mid}`);
  const a = seen.ants.find(a => a.metWho && a.metT > 0);
  assert(a && seen.ants.includes(a.metWho) && seen.meetRate(a) >= 0 && seen.meetRate(a) <= a.met, "each ant should remember whom it met last");
  seen.stepColony(60); assert(!seen.intruders.length, "colony time");
  return `${seen.met} meetings in two and a half hours, ${pct(inside)} of the latest in the entrance chamber; the middle forager had ${mid}, the six busiest ${top.toFixed(0)} each`;
});

test("the lab's settings: a disturbance each morning, and the two rules that are guesses can be changed", () => {
  const morning = options => { const w = new World(3, options); w.run(8 * HOUR + START); return { w, first: w.today.firstForager === null ? null : (w.today.firstForager - START) / 60, trips: w.tally.departures }; };
  const none = morning({}), debris = morning({ disturb: "debris" }), rain = morning({ disturb: "rain" }), dry = morning({ disturb: "rain", maintDamps: 0 });
  const intr = morning({ disturb: "intruders" }), safe = morning({ disturb: "intruders", alarmedReturn: "yes" });
  assert(none.w.today.debrisOut === 0 && none.w.silt === 0 && none.w.tally.maintToPatrol === 0, "with no disturbance set, nothing should happen");
  assert(debris.w.today.debrisOut === 40 && debris.w.debris.every(q => q.at === 2), "debris each morning should be dumped and cleared: " + debris.w.today.debrisOut);
  assert(rain.w.today.siltOut > 1800 && rain.w.midden < 0.6 * none.w.midden, `rain: ${rain.w.today.siltOut} loads of silt out; ${rain.w.midden} loads of rubbish on the midden against ${none.w.midden}`);
  assert(intr.w.tally.maintToPatrol >= 1 && !intr.w.intruders.length, "intruders each morning should be met and chased off");
  // how much nest maintenance holds foragers back: at nothing, rain does not delay the first forager; as set, it does
  assert(Math.abs(dry.first - none.first) < 6 && rain.first > none.first + 10, `first forager ${none.first.toFixed(0)} min after sunrise left alone, ${dry.first.toFixed(0)} after rain with the rule at nothing, ${rain.first.toFixed(0)} as set`);
  // whether a patroller back from an intruder is a safe return: if it is, foraging does not wait for the intruders to go
  assert(intr.first > none.first + 8 && safe.first < intr.first - 8, `first forager ${intr.first.toFixed(0)} min after sunrise with intruders, ${safe.first.toFixed(0)} if a patroller back from one counts as safe`);
  // many days, where no ant is walked: the disturbance still comes each morning, and intruders are left out
  const days = new World(3, { disturb: "debris" }); for (let i = 0; i < 3 * 24 * 6; i++) days.stepColony(600);
  const none2 = new World(3, { disturb: "intruders" }); for (let i = 0; i < 2 * 24 * 6; i++) none2.stepColony(600);
  assert(days.day >= 3 && days.today.disturbed && days.debris.length > 0 && none2.tally.maintToPatrol === 0 && none2.tally.departures > 500, "in colony time debris should come each morning and intruders not at all");
  return `first forager, minutes after sunrise: ${none.first.toFixed(0)} left alone; after rain ${rain.first.toFixed(0)}, or ${dry.first.toFixed(0)} with the rule at nothing; with intruders ${intr.first.toFixed(0)}, or ${safe.first.toFixed(0)} if their patrollers count as safe`;
});

test("FACTS: every setting says where it comes from, or says it is unchecked", () => {
  const ids = new Set();
  for (const f of FACTS) {
    assert(f.id && !ids.has(f.id), "a fact needs its own id: " + f.id); ids.add(f.id);
    assert(["measured", "derived", "unchecked"].includes(f.grade), `${f.id}: grade "${f.grade}"`);
    assert(typeof f.says === "string" && f.says.length > 15, `${f.id} needs a sentence`);
    for (const s of f.sources || []) assert(SOURCES[s] && /^https?:\/\//.test(SOURCES[s].link) && /\d{4}/.test(SOURCES[s].cite), `${f.id}: source ${s}`);
    if (f.grade !== "unchecked") assert(f.sources && f.sources.length, `${f.id} is ${f.grade} but names no source`);
    if (f.lab) assert(f.set && f.lab.name && f.lab.short && f.lab.values && (f.lab.options ? f.lab.options.includes(f.value) : f.lab.min < f.lab.max && f.value * (f.lab.times || 1) >= f.lab.min && f.value * (f.lab.times || 1) <= f.lab.max), `${f.id}: lab range`);
  }
  const w = new World(1);
  for (const f of FACTS) if (f.set) assert(w.p[f.id] === f.value, `${f.id}: the engine should take its default from the table`);
  const lab = FACTS.filter(f => f.lab), grades = g => FACTS.filter(f => f.grade === g).length;
  assert(lab.length >= 5 && lab.every(f => f.grade === "unchecked" || f.sources.length), "every lab setting has a source or says unchecked");
  for (const s of Object.keys(SOURCES)) assert(FACTS.some(f => (f.sources || []).includes(s)), `source ${s} is never used`);
  return `${FACTS.length} facts: ${grades("measured")} measured, ${grades("derived")} derived, ${grades("unchecked")} unchecked; ${lab.length} can be changed in the lab`;
});

// ---------- two field experiments as settings a student can change (merge/STEP18.md) ----------
test("two field experiments as settings: returning foragers collected from half past eight and put back at nine; ten beads from half an hour after sunrise; until then the colony is the one it always was", () => {
  const leaving = (w, t0, t1) => w.between(w.depTimes, t0, t1) / ((t1 - t0) / 60);
  const hold = (seed, holdFor) => {
    const plain = new World(seed), w = new World(seed, { holdFor }); until(plain, 8.5); until(w, 8.5);
    const same = plain.tally.departures === w.tally.departures && plain.delivered === w.delivered, t0 = w.time, base = leaving(w, t0 - 600, t0), foragers = w.count("forager");
    w.run(60); const on = w.holdReturns; w.run(holdFor * 60 - 59); const off = !w.holdReturns, boxed = w.held.length, said = w.today.boxed;
    const t1 = w.time; w.run(180); const after = leaving(w, t1, t1 + 180) / base;
    until(w, 9 - 1 / 60); const kept = w.held.length; until(w, 9 + 1 / 60);
    return { same, on, off, boxed, said, after, kept, back: w.held.length, all: w.count("forager") === foragers };
  };
  const short = SEEDS.map(s => hold(s, 3)), long = SEEDS.map(s => hold(s, 10));
  for (const r of [...short, ...long]) {
    assert(r.same, "a colony whose foragers will be collected should be the plain colony until half past eight");
    assert(r.on && r.off && r.boxed > 0 && r.said === r.boxed, `the collecting should start at half past eight and stop on time: ${JSON.stringify(r)}`);
    assert(r.kept === r.boxed && r.back === 0 && r.all, `the collected foragers should stay in the box until nine and then all be put back: ${JSON.stringify(r)}`);
  }
  const avg = (rows, k) => mean(rows.map(r => r[k]));
  assert(avg(short, "after") > 0.4 && avg(long, "after") < 0.6 * avg(short, "after"), `after a 3-minute stop foraging should pick up quickly and after a 10-minute one slowly: ${avg(short, "after").toFixed(2)} and ${avg(long, "after").toFixed(2)} of the rate before`);
  // the beads, with the trail patrollers taken away as in the field, and once with them left alone
  const beads = (seed, beadGap, takeAway = "trail") => {
    const w = new World(seed, { beadGap, takeAway }); until(w, 6.5 - 1 / 60); const before = w.today.beads, early = w.tally.departures;
    until(w, 7.5); return { before, early, beads: w.today.beads, out: w.tally.departures };
  };
  for (const seed of SEEDS) {
    const none = beads(seed, 0), one = beads(seed, 1), ten = beads(seed, 10), mid = beads(seed, 45), slow = beads(seed, 180), alone = beads(seed, 10, "none"), plain = beads(seed, 0, "none");
    assert(none.beads === 0 && none.out === 0, `seed ${seed}: with the trail patrollers gone and no beads, nobody should forage: ${none.out}`);
    for (const r of [one, ten, mid, slow]) assert(r.before === 0 && r.early === 0 && r.beads === 10, `seed ${seed}: ten beads should go in, the first half an hour after sunrise: ${JSON.stringify(r)}`);
    assert(ten.out > 50 && mid.out === 0 && slow.out === 0, `seed ${seed}: beads 10 seconds apart should start foraging (${ten.out}) and beads 45 seconds (${mid.out}) or 3 minutes (${slow.out}) apart should not`);
    assert(one.out > 50, `seed ${seed}: in this model beads a second apart start foraging too (${one.out}); in the field they started less than beads 10 seconds apart`);
    assert(alone.early === plain.early && alone.early > 0, `seed ${seed}: with the patrollers left alone the foragers are out before the first bead, and the colony is the plain one until then: ${alone.early} and ${plain.early}`);
  }
  return `in the 3 minutes after the collecting stopped foragers left at ${Math.round(100 * avg(short, "after"))}% of the rate before (3-minute stop, ${Math.round(avg(short, "boxed"))} collected) and ${Math.round(100 * avg(long, "after"))}% (10-minute stop, ${Math.round(avg(long, "boxed"))} collected); with the trail patrollers gone, beads 1 s or 10 s apart started foraging and beads 45 s or 3 min apart did not (in the field one a second started less than one every 10 s, which this model does not show)`;
});

test("the sizes the life-size view is drawn by are in the table with where they come from, and nothing the ants do depends on them", () => {
  const f = id => FACTS.find(q => q.id === id), sizes = ["antLength", "entranceWide", "seedLength", "stickLength"];
  for (const id of [...sizes, "moundCover"]) assert(f(id) && f(id).says.length > 40, `${id} should be in the table`);
  assert(f("antLength").value === 0.01 && f("antLength").grade === "measured" && f("entranceWide").value >= 0.01 && f("entranceWide").value <= 0.03 && f("entranceWide").grade === "measured" && f("moundCover").grade === "measured", "an ant a centimeter long, an entrance one to three wide");
  assert(f("seedLength").grade === "unchecked" && f("stickLength").grade === "unchecked" && f("seedLength").value < f("antLength").value, "the seed and the toothpick are guesses, and say so");
  const plain = new World(SEEDS[0]), odd = new World(SEEDS[0], { antLength: 0.03, entranceWide: 0.1, seedLength: 0.02, stickLength: 0.3 });
  until(plain, 8.5); until(odd, 8.5);
  assert(odd.p.antLength === 0.03 && plain.tally.departures > 100 && plain.tally.departures === odd.tally.departures && plain.delivered === odd.delivered && plain.ants.every((a, i) => a.x === odd.ants[i].x && a.y === odd.ants[i].y), "a colony drawn with other sizes should be the same colony");
  const n = { m: FACTS.filter(q => q.grade === "measured").length, d: FACTS.filter(q => q.grade === "derived").length, u: FACTS.filter(q => q.grade === "unchecked").length };
  assert(FACTS.length === 167 && n.m === 70 && n.d === 31 && n.u === 66, "the table: " + JSON.stringify(n));
  return `${FACTS.length} facts: ${n.m} measured, ${n.d} worked out, ${n.u} guesses; ${plain.tally.departures} departures by half past eight whatever the sizes`;
});

test("the heap of seeds to go down grows with each seed brought in and halves each hour after, and nothing the ants do depends on it", () => {
  const f = FACTS.find(q => q.id === "seedsDownHalf");
  assert(f && f.grade === "unchecked" && f.value === 3600 && /A guess/.test(f.says) && /grows by one with each seed brought in and shrinks by half each hour, which is a guess/.test(FACTS.find(q => q.id === "seedsDown").says), "the time is in the table as a guess, and the older fact says what the picture now does");
  const w = new World(SEEDS[0]), slow = new World(SEEDS[0], { seedsDownHalf: 36000 });
  assert(w.seedsWaiting() === 0, "nothing waits before the first seed");
  const at = {};
  for (const h of [7, 9, 11]) { until(w, h); until(slow, h); at[h] = { waiting: w.seedsWaiting(), home: w.delivered }; }
  assert(at[7].waiting > 5 && at[7].waiting < at[7].home && at[9].waiting > at[7].waiting && at[9].waiting < at[9].home * 0.8, "it should grow through the morning, and always be fewer than have come in: " + JSON.stringify(at));
  assert(slow.seedsWaiting() > w.seedsWaiting() * 1.3 && slow.delivered === w.delivered && slow.tally.departures === w.tally.departures && slow.pantry === w.pantry && slow.ants.every((a, i) => a.x === w.ants[i].x && a.y === w.ants[i].y), "a slower heap is a bigger heap over the same colony: " + JSON.stringify([slow.seedsWaiting(), w.seedsWaiting(), slow.delivered, w.delivered]));
  // an hour with no seed coming in halves it: by early afternoon the heat has every forager in
  until(w, 15); const quiet = w.delivered, a = w.seedsWaiting(); until(w, 16); const b = w.seedsWaiting();
  assert(w.delivered === quiet && a > 1 && Math.abs(b / a - 0.5) < 1e-9, "with nothing coming in, an hour should halve it: " + JSON.stringify([quiet, w.delivered, a, b]));
  // and a day run by the rate rule, with no ant walked, fills it too
  const d = new World(SEEDS[1]); for (let i = 0; i < 24 * 60; i++) d.stepColony(60); const after = d.seedsWaiting();
  assert(d.delivered > 100 && after >= 0 && after < d.delivered, "a day by the rate rule: " + JSON.stringify([d.delivered, after]));
  return `${Math.round(at[7].waiting)} seeds waiting at seven of ${at[7].home} brought in, ${Math.round(at[9].waiting)} of ${at[9].home} at nine, ${Math.round(at[11].waiting)} of ${at[11].home} at eleven; ${a.toFixed(1)} at three in the afternoon and ${b.toFixed(1)} an hour later`;
});

const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
