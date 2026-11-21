// Same seed, same numbers? Runs identical probes in an earlier build (saved as baseline.html) and the present one.
import { openPage } from "../tests/chrome.mjs";
const probe = `
  const out = {};
  // (a) Science-lab colonies: fully seeded
  const base = { scent: "on", halfLife: 11, smell: 2, spread: 0, walk: 1, appetite: 1, ants: 40, piles: 3, distance: 12, pile: 60 };
  const variants = [ {}, { scent: "off" }, { halfLife: 3, spread: 0.5 }, { smell: 6, ants: 80 }, { appetite: 3, piles: 1, pile: 20 }, { walk: 2, distance: 20 } ];
  const keep = labSnapshot();
  out.lab = [];
  for (let v = 0; v < variants.length; v++) for (const seed of [1, 7, 4242]) out.lab.push(JSON.stringify(await labRunOne({ ...base, ...variants[v] }, seed, 240)));
  labRestore(keep);
  // (b) the tools that only the live page uses (crumb, scatter, spider, lick, the Ants slider), on a seeded colony
  const keep2 = labSnapshot();
  labSetup({ ...base, ants: 50 }, 20261121);
  const n = nestXY();
  const hash = () => { let h = 2166136261 >>> 0; const mix = x => { h ^= Math.round(x * 1000) | 0; h = Math.imul(h, 16777619) >>> 0; };
    for (const a of ants) { mix(a.x); mix(a.y); mix(a.dir); } let t = 0; for (let i = 0; i < trail.length; i++) t += trail[i];
    mix(t); mix(pantry); mix(delivered); mix(ants.length); mix(simTime); mix(spiders.length); mix(bodies.length); return h.toString(16); };
  out.live = [];
  const stepFor = s => { for (let i = 0; i < s * 60; i++) step(1 / 60); };
  stepFor(30); out.live.push(hash());
  addCrumb(n.x + 120, n.y - 60, 80, 0); stepFor(40); out.live.push(hash());
  scatter(n.x + 60, n.y - 30); stepFor(20); out.live.push(hash());
  dropSpider(n.x - 80, n.y + 40); stepFor(40); out.live.push(hash());
  wantBorn = 12; stepFor(10); out.live.push(hash());
  crumbs = []; pantry = 3; stepFor(200); out.live.push(hash());
  out.end = { ants: ants.length, pantry: Math.round(pantry * 1000) / 1000, delivered, starved: tally.starved, born: tally.born, spiderEaten, dead: colony.dead ?? colony.colonyDead, sense: sense() };
  labRestore(keep2);
  // (c) the unseeded live colony, to see how much it varies from one page load to the next
  out.unseeded = { ants: ants.length, delivered, pantry: Math.round(pantry * 100) / 100 };
  return out;`;
async function runIn(file, wrap) {
  const page = await openPage({ file });
  await page.fresh();
  const NOW = `new Proxy({}, { has: (_, k) => typeof k === "string" && Object.hasOwn(colony, k), get: (_, k) => colony[k], set: (_, k, v) => { colony[k] = v; return true; } })`;
  const r = await page.evaluate(`(async () => { with (${NOW}) { ${probe} } })()`);
  const errs = page.errors.slice();
  await page.close();
  return { r, errs };
}
const a = await runIn("baseline.html", false), b = await runIn("index.html", true);
const again = await runIn("baseline.html", false);
const strip = r => JSON.stringify({ lab: r.lab, live: r.live, end: r.end });
const same = strip(a.r) === strip(b.r);
console.log("lab runs compared:", a.r.lab.length, "| identical:", JSON.stringify(a.r.lab) === JSON.stringify(b.r.lab));
console.log("live colony checkpoints:", a.r.live.join(" "), "|", b.r.live.join(" "), "| identical:", JSON.stringify(a.r.live) === JSON.stringify(b.r.live));
console.log("end state identical:", JSON.stringify(a.r.end) === JSON.stringify(b.r.end), "|", JSON.stringify({ ...a.r.end, sense: a.r.end.sense.length + " chars" }));
console.log("sample lab run:", a.r.lab[0]);
console.log("unseeded live colony at load: original", JSON.stringify(a.r.unseeded), "| original again", JSON.stringify(again.r.unseeded), "| rewritten", JSON.stringify(b.r.unseeded));
console.log("page errors:", a.errs.length, b.errs.length);
console.log(same ? "IDENTICAL" : "DIFFERENT");
process.exit(same ? 0 : 1);
