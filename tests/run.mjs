// Checks on the built page (index.html), run in headless Chrome:  node tests/run.mjs
// They step the colony by hand, so minutes of colony time take a moment. No AI is called.
import fs from "node:fs";
import { openPage } from "./chrome.mjs";

const page = await openPage();
const results = [];
const ONLY = process.argv.slice(2);          // to run only some: node tests/run.mjs "Science lab" beads   (each is looked for in the names)
async function test(name, fn) {
  if (ONLY.length && !ONLY.some(w => name.includes(w))) return;
  try {
    await page.fresh();
    // each visit begins with a batch of colonies of its own; the checks all use batch 1, so that their numbers are the same every time
    await page.evaluate(`window.batch0 = Number(document.getElementById("s-batch").value); document.getElementById("s-batch").value = 1;`);
    // the page starts with every ant shown; the checks were written for one ant for five, and their numbers are that colony's
    await page.evaluate(`window.scale0 = hScale; hScale = 5; hShowScale(); 0`);
    const note = await fn(); results.push({ name, ok: true, note }); console.log(`ok    ${name}${note ? "  (" + note + ")" : ""}`); }
  catch (e) { results.push({ name, ok: false }); console.log(`FAIL  ${name}\n      ${String(e.message || e).split("\n")[0]}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
// the colony's own variables (ants, crumbs, pantry and so on) live in one object, and the Science lab swaps that
// object for another; `with` keeps the variables of whichever colony is current in reach by name
const NOW = `new Proxy({}, { has: (_, k) => typeof k === "string" && Object.hasOwn(colony, k), get: (_, k) => colony[k], set: (_, k, v) => { colony[k] = v; return true; } })`;
const run = code => page.evaluate(`(async () => { with (${NOW}) { ${code} } })()`);
// step the colony `seconds` of its own time, in pieces so a hang would show
const STEP = `const stepFor = s => { for (let i = 0; i < s * 60; i++) step(1 / 60); };`;

await test("the page starts with a working colony and no errors", async () => {
  const s = await run(`return { ants: ants.length, crumbs: crumbs.length, sheets: [atlas, foodImg, spiderImg, anteaterImg].every(i => i.naturalWidth > 0), mind: mind() };`);
  assert(s.ants >= 40 && s.crumbs === 2 && s.sheets && s.mind === "clear", JSON.stringify(s));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
});

await test("with steady food the colony grows and stays fed", async () => {
  const s = await run(`${STEP} const n = nestXY(), start = ants.length;
    for (let t = 0; t < 300; t += 20) { if (crumbs.length < 2) addCrumb(n.x + 150, n.y - 40, 140, 0); stepFor(20); }
    return { start, end: ants.length, pantry: pantry, dead: dead, starved: tally.starved };`);
  assert(s.end > s.start + 15 && !s.dead && s.starved === 0, JSON.stringify(s));
  return `${s.start} to ${s.end} ants in 5 minutes`;
});

await test("with no food it starves slowly enough to watch her fade", async () => {
  const s = await run(`${STEP} crumbs = []; let t = 0, empty = null, under30 = null, failing = null, gone = null;
    while (t < 1500 && !dead) { stepFor(5); t += 5;
      if (empty === null && pantry <= 0) empty = t;
      if (under30 === null && ants.length < 30) under30 = t;
      if (failing === null && mind() === "failing") failing = t;
      if (gone === null && mind() === "almost gone") gone = t; }
    return { dead: dead, t, empty, under30, failing, gone, starved: tally.starved };`);
  assert(s.dead, "the colony should die with no food: " + JSON.stringify(s));
  const famine = s.t - s.empty, fading = s.t - s.under30;
  assert(famine >= 300 && famine <= 600, `from an empty pantry to the end took ${famine}s; expected 5 to 10 minutes`);
  assert(fading >= 180, `she fades for only ${fading}s; expected at least 3 minutes`);
  assert(s.failing !== null && s.gone !== null && s.gone > s.failing, "she should pass through failing, then almost gone");
  return `famine ${Math.round(famine / 60 * 10) / 10} min, fading for ${Math.round(fading / 60 * 10) / 10} min`;
});

await test("a starving colony recovers when fed", async () => {
  const s = await run(`${STEP} crumbs = []; pantry = 0; stepFor(40); const low = ants.length, starved = tally.starved;
    const n = nestXY(); addCrumb(n.x + 90, n.y, 140, 0); addCrumb(n.x - 90, n.y, 140, 0); stepFor(60);
    return { low, starved, after: ants.length, pantry, dead: dead, starvedAfter: tally.starved };`);
  assert(s.starved > 0 && !s.dead && s.pantry > 5 && s.starvedAfter - s.starved <= 2, JSON.stringify(s));
});

await test("her mind and senses fade with the number of ants", async () => {
  const s = await run(`const at = n => { ants.length = Math.min(ants.length, n); while (ants.length < n) ants.push(makeAnt()); return mind(); };
    const minds = [40, 30, 29, 18, 17, 8, 7, 1].map(at);
    at(40); const whole = felt() === sense();
    at(10); const full = sense(), got = felt();
    return { minds, whole, shorter: got.length < full.length, marks: /[…?]/.test(got), mindLine: /^My mind: failing\\.$/m.test(got), clarity10: clarity() };`);
  assert(s.minds.join() === "clear,clear,a little foggy,a little foggy,failing,failing,almost gone,almost gone", s.minds.join());
  assert(s.whole, "with 40 ants she should sense everything");
  assert(s.shorter && s.marks && s.mindLine, "with 10 ants her senses should have gaps but keep the mind line: " + JSON.stringify(s));
});

await test("rules: scent fades at the chosen rate, can be switched off, and can spread", async () => {
  const s = await run(`${STEP} const total = () => trail.reduce((a, b) => a + b, 0), cells = () => trail.filter(v => v > 0.02).length;
    // fading: one marked square, no ants and no food (or newly hatched ants would lay scent of their own)
    const keep = ants, food = crumbs; ants = []; crumbs = []; trail.fill(0); trail[5 * gw + 5] = 1; rules.halfLife = 11; stepFor(11); const half = trail[5 * gw + 5];
    trail.fill(0); trail[5 * gw + 5] = 1; rules.halfLife = 30; stepFor(11); const slow = trail[5 * gw + 5];
    // spreading
    trail.fill(0); trail[20 * gw + 20] = 4; rules.spread = 0; stepFor(3); const tight = cells();
    trail.fill(0); trail[20 * gw + 20] = 4; rules.spread = 1; stepFor(3); const wide = cells();
    // switched off: carriers leave nothing
    ants = keep; crumbs = food; Object.assign(rules, RULE_DEFAULTS); rules.scent = false; trail.fill(0); stepFor(30); const off = total();
    rules.scent = true; stepFor(30); const on = total();
    return { half, slow, tight, wide, off, on, carrying: ants.filter(a => a.carrying).length };`);
  assert(Math.abs(s.half - 0.5) < 0.03, `after one half-life the scent is ${s.half}, expected 0.5`);
  assert(s.slow > 0.7, `with a 30 s half-life it should fade less: ${s.slow}`);
  assert(s.tight === 1 && s.wide > 5, `spreading: ${s.tight} square without, ${s.wide} with`);
  assert(s.off === 0 && s.on > 5, `scent off left ${s.off}; back on left ${s.on}`);
});

await test("rules: ants find food from farther away when they can smell farther", async () => {
  const s = await run(`${STEP} const tryIt = smell => { crumbs = []; trail.fill(0); rules.scent = false; rules.smell = smell; delivered = 0;
      for (const a of ants) a.carrying = false;
      const n = nestXY(); addCrumb(n.x + 260, n.y - 120, 140, 0); stepFor(90); return delivered; };
    const near = tryIt(0.5), far = tryIt(8); Object.assign(rules, RULE_DEFAULTS); return { near, far };`);
  assert(s.far > s.near * 2 && s.far > 10, JSON.stringify(s));
  return `${s.near} crumbs home at 0.5 ant-lengths, ${s.far} at 8`;
});

await test("a changed rule is told to Aunt Hillary, and her rules say the same", async () => {
  const s = await run(`$("r-scent").click(); const off = sense(), p1 = hillaryPrompt();
    $("r-reset").click(); $("r-smell").value = 6; $("r-smell").dispatchEvent(new Event("input")); $("r-smell").dispatchEvent(new Event("change"));
    const far = sense(), p2 = hillaryPrompt(); $("r-reset").click();
    return { off: /Changed habits:.*no scent at all/.test(off), p1: /switched scent off/.test(p1), far: /smells food from 6 ant-lengths/.test(far), p2: /within about 6 ant-lengths/.test(p2),
      back: !/Changed habits/.test(sense()), event: events.at(-1).text };`);
  assert(s.off && s.p1 && s.far && s.p2 && s.back, JSON.stringify(s));
});

await test("scatter panics ants and wipes the scent; a spider eats three and leaves", async () => {
  const s = await run(`${STEP} const a = ants.find(a => a.carrying) || ants[0];
    const at = (x, y) => trailAt(x, y); const before = at(a.x, a.y);
    scatter(a.x, a.y); const fleeing = ants.filter(b => b.flee > 0).length, after = at(a.x, a.y);
    const n0 = spiderEaten; dropSpider(W * 0.6, H * 0.5); let t = 0; while (spiders.length && t < 120) { stepFor(1); t++; }
    return { before, after, fleeing, eaten: spiderEaten - n0, left: spiders.length, t };`);
  assert(s.after === 0 && s.fleeing > 0, JSON.stringify(s));
  assert(s.eaten === 3 && s.left === 0, `the spider ate ${s.eaten} and ${s.left ? "stayed" : "left"} after ${s.t}s`);
});

await test("the Ants slider hatches ants from the nest and lets them die in place", async () => {
  const s = await run(`${STEP} const sl = $("n-ants"), set = v => { sl.value = v; sl.dispatchEvent(new Event("input")); };
    crumbs = []; pantry = 20;   // no laying, so only the slider changes the count
    set(90); stepFor(8); const up = ants.length, born = tally.born;
    set(30); stepFor(8); const down = ants.length;
    return { up, born, down, bodies: bodies.length, wished: tally.wished };`);
  assert(s.up === 90 && s.born >= 45 && s.down === 30 && s.wished === 60 && s.bodies > 0, JSON.stringify(s));
});

await test("pointers: the pile picture for crumbs; one spider at a time, with a plain arrow while it hunts", async () => {
  const s = await run(`${STEP} const cur = () => world.style.cursor;
    setTool("crumb"); const crumb = cur();
    setTool("spider"); const before = cur();
    dropSpider(W * 0.6, H * 0.5); const during = cur(); dropSpider(W * 0.3, H * 0.3); const count = spiders.length, tip = $("tip").textContent;
    let t = 0; while (spiders.length && t < 120) { stepFor(1); t++; }
    return { crumb: crumb.slice(0, 26), before, during, count, tip, after: cur() };`);
  assert(s.crumb.startsWith('url("data:image/png;base64'), "the crumb pointer should be a picture: " + s.crumb);
  assert(s.before === "none" && s.during === "default" && s.after === "none", `${s.before} / ${s.during} / ${s.after}`);
  assert(s.count === 1 && /One spider at a time/.test(s.tip), `${s.count} spiders; tip: ${s.tip}`);
});

await test("the What she feels tab shows what the AI is told, and asking returns to the conversation", async () => {
  const s = await run(`ai.provider = "claude"; sampleFn = async () => ({ text: "Quite well." });
    $("t-feel").click();
    const labels = [...document.querySelectorAll("#g-sense dt")].map(d => d.textContent);
    const ants = [...document.querySelectorAll("#g-sense dt")].find(d => d.textContent === "Ants")?.nextElementSibling.textContent;
    const shown = { feel: $("g-feel").style.display !== "none", talk: $("g-scroll").style.display !== "none", form: $("g-form").getBoundingClientRect().height > 0 };
    events.push({ t: simTime, text: "Something happened." }); showTab("feel");
    const happenings = document.querySelectorAll("#g-sense dd ul li").length;
    await speak("How are you?");
    return { labels, ants, shown, happenings, backToTalk: $("g-scroll").style.display !== "none" && $("g-feel").style.display === "none", selected: $("t-talk").getAttribute("aria-selected") };`);
  for (const l of ["Ants", "Teams right now", "Hunger", "Scent", "Danger", "My mind"]) assert(s.labels.includes(l), "missing " + l + ": " + s.labels.join(", "));
  assert(/^\d+\. In the last minute/.test(s.ants), "Ants line: " + s.ants);
  assert(s.shown.feel && !s.shown.talk && s.shown.form && s.happenings >= 1, JSON.stringify(s.shown) + " happenings " + s.happenings);
  assert(s.backToTalk && s.selected === "true", "asking should return to the Talk tab");
});

await test("resizing keeps the scent and moves spiders with the ground", async () => {
  await run(`dropSpider(W * 0.5, H * 0.5); window.__before = { W, H, scent: trail.reduce((a, b) => a + b, 0), sx: spiders[0].x / W, sy: spiders[0].y / H }; return 0;`);
  await page.setSize(1700, 1000);
  const s = await run(`await new Promise(r => setTimeout(r, 300)); resize();
    return { before: window.__before, W, H, scent: trail.reduce((a, b) => a + b, 0), sx: spiders[0].x / W, sy: spiders[0].y / H };`);
  await page.setSize(1280, 800);
  assert(s.W > s.before.W, "the colony should have grown: " + JSON.stringify(s));
  assert(s.before.scent > 5 && s.scent > s.before.scent * 0.8, `scent before ${s.before.scent}, after ${s.scent}`);
  assert(Math.abs(s.sx - s.before.sx) < 0.01 && Math.abs(s.sy - s.before.sy) < 0.01, "the spider should keep its place on the ground");
});

await test("on a touch screen a tap drops a crumb, a sideways drag sprinkles, and a scroll does nothing", async () => {
  const s = await run(`const r = world.getBoundingClientRect();
    const ev = (t, x, y) => world.dispatchEvent(new PointerEvent(t, { clientX: r.left + x, clientY: r.top + y, pointerType: "touch", pointerId: 9, bubbles: true }));
    const c0 = crumbs.length;
    ev("pointerdown", 300, 200); ev("pointermove", 301, 204); ev("pointercancel", 301, 230); const scroll = crumbs.length - c0;
    ev("pointerdown", 150, 120); ev("pointerup", 150, 120); const tap = crumbs.length - c0;
    ev("pointerdown", 60, 300); for (let x = 70; x <= 260; x += 10) ev("pointermove", x, 300); ev("pointerup", 260, 300);
    return { scroll, tap, drag: crumbs.length - c0, touchAction: getComputedStyle(world).touchAction };`);
  assert(s.scroll === 0 && s.tap === 1 && s.drag > 5 && s.touchAction === "pan-y", JSON.stringify(s));
});

await test("when hungry she asks for food without saying where, and waits her turn to speak", async () => {
  const s = await run(`${STEP} const cues = []; ai.provider = "claude"; aiWorked = true;
    sampleFn = async msgs => { const c = msgs[0].content; cues.push(c.slice(c.lastIndexOf("Nobody has said"))); return { text: "Please, some food." }; };
    crumbs = []; pantry = 10; checkHunger(); await new Promise(r => setTimeout(r, 50));
    const bubble = $("plea").style.display !== "none" && /some food/.test($("plea").innerText);
    pantry = 0; stepFor(1); pantry = 0; checkHunger(); await new Promise(r => setTimeout(r, 50));
    return { cues, bubble, system: hillaryPrompt() };`);
  assert(s.cues.length === 2 && s.bubble, "expected a plea when hungry and another when starving: " + s.cues.length);
  assert(s.cues.every(c => /Don't say where to put it/.test(c)) && !/scouts can find/.test(s.cues.join()), "pleas should not point to places");
  assert(/Never say where the Anteater should put it/.test(s.system), "her rules should say to keep requests simple");
});

await test("speech comes out in order, sentence by sentence, and a question cuts in", async () => {
  const s = await run(`const said = []; let cancels = 0;
    const fake = { speak: u => { said.push(u.text); }, cancel: () => { cancels++; }, resume() {}, getVoices: () => [], speaking: false, pending: false };
    // the page holds the real engine in a constant, so swap its methods
    speechSynthesis.speak = fake.speak; speechSynthesis.cancel = fake.cancel;
    voice.on = true;
    const t = talker(true); t.feed("First one."); t.feed("First one. Second"); t.feed("First one. Second one! Thi"); t.end("First one. Second one! Third.");
    await new Promise(r => setTimeout(r, 400));
    const inOrder = said.join("|");
    say("An answer.", true); await new Promise(r => setTimeout(r, 400));
    return { inOrder, last: said.at(-1), cancels, talking };`);
  assert(s.inOrder === "First one.|Second one!|Third.", s.inOrder);
  assert(s.last === "An answer." && s.cancels >= 1, JSON.stringify(s));
});

await test("aloud, she leaves out the names of papers, also while her words are still arriving; other brackets are spoken", async () => {
  const s = await run(`const said = [];
    speechSynthesis.speak = u => { said.push(u.text); }; speechSynthesis.cancel = () => {};
    voice.on = true;
    const whole = "Their trips average about 13 minutes (Beverly et al. 2009). Finding seeds (small ones) is not easy (Gordon 1993). Foraging stops near 50 °C (measured: Nova et al. 2022; Gordon et al. 2023), and the colony stays in (unchecked). It is like a brain (Gordon 2014, TED talk)!";
    const t = talker(true); for (let i = 1; i <= whole.length; i++) t.feed(whole.slice(0, i)); t.end(whole);
    await new Promise(r => setTimeout(r, 600));
    return { said, plain: unspoken(whole), shown: linkCites(whole).includes("Beverly et al. 2009"), other: unspoken("No papers here (just a thought). And (so on") };`);
  const heard = s.said.join(" ");
  assert(!/Beverly|Gordon|Nova|2009|1993|measured|unchecked|TED/.test(heard), "no source should be spoken: " + heard);
  assert(/about 13 minutes\./.test(heard) && /\(small ones\)/.test(heard) && /stays in\./.test(heard) && /like a brain!/.test(heard), "the rest should be spoken whole: " + heard);
  assert(s.said.length === 4, "one piece for each sentence: " + JSON.stringify(s.said));
  assert(s.plain === "Their trips average about 13 minutes. Finding seeds (small ones) is not easy. Foraging stops near 50 °C, and the colony stays in. It is like a brain!", s.plain);
  assert(s.shown && s.other === "No papers here (just a thought). And (so on", "what is shown keeps its sources, and brackets that are not sources are left alone: " + s.other);
  return heard;
});

await test("Claude's streamed answer is read correctly, with a retry when extras are refused", async () => {
  const s = await run(`const calls = [];
    const sse = parts => new Response(new ReadableStream({ start(c) { const e = new TextEncoder(); for (const p of parts) c.enqueue(e.encode(p)); c.close(); } }), { status: 200 });
    const ev = o => "event: " + o.type + "\\r\\ndata: " + JSON.stringify(o) + "\\r\\n\\r\\n";
    const good = ev({ type: "message_start" }) + ev({ type: "content_block_delta", delta: { type: "thinking_delta", thinking: "hm" } }) +
      ev({ type: "content_block_delta", delta: { type: "text_delta", text: "Hello, " } }) + ev({ type: "content_block_delta", delta: { type: "text_delta", text: "Anteater." } }) +
      ev({ type: "message_delta", delta: { stop_reason: "end_turn" } });
    const realFetch = window.fetch;
    // 1: the stream arrives in awkward pieces
    window.fetch = async (url, init) => { calls.push(JSON.parse(init.body)); return sse([good.slice(0, 37), good.slice(37, 180), good.slice(180)]); };
    const seen = []; const text = await askClaude("k", "claude-sonnet-5-5", "sys", "hi", t => seen.push(t));
    const first = calls[0];
    // 2: a 400 with the extras, then fine without them
    calls.length = 0;
    window.fetch = async (url, init) => { const b = JSON.parse(init.body); calls.push(b);
      return b.output_config ? new Response(JSON.stringify({ error: { message: "output_config: Extra inputs are not permitted" } }), { status: 400 }) : sse([good]); };
    const retried = await askClaude("k", "claude-sonnet-5-5", "sys", "hi");
    // 3: a refusal
    window.fetch = async () => sse([ev({ type: "message_delta", delta: { stop_reason: "refusal" } })]);
    let refused = null; try { await askClaude("k", "claude-haiku-5-5", "sys", "hi"); } catch (e) { refused = e.code; }
    // 4: a bad key
    window.fetch = async () => new Response(JSON.stringify({ error: { message: "invalid x-api-key" } }), { status: 401 });
    let bad = null; try { await askClaude("k", "claude-sonnet-5-5", "sys", "hi"); } catch (e) { bad = e.code; }
    window.fetch = realFetch;
    return { text, seen, first: { max: first.max_tokens, stream: first.stream, effort: first.output_config?.effort, fallbacks: first.fallbacks }, retried, calls: calls.map(c => !!c.output_config), refused, bad };`);
  assert(s.text === "Hello, Anteater." && s.seen.join("|") === "Hello, |Hello, Anteater.", JSON.stringify(s.seen));
  assert(s.first.max === 8000 && s.first.stream && s.first.effort === "low" && s.first.fallbacks === "default", JSON.stringify(s.first));
  assert(s.retried === "Hello, Anteater." && s.calls.join() === "true,false", "retry: " + s.calls.join());
  assert(s.refused === "refused" && s.bad === "bad_key", `${s.refused} ${s.bad}`);
});

await test("Science lab: runs repeat exactly, differ between settings, and leave the live colony untouched", async () => {
  const s = await run(`const live = () => JSON.stringify({ ants: ants.length, pantry, W, H, simTime, crumbs: crumbs.length, delivered, scent: trail.reduce((a, b) => a + b, 0), rules, born: tally.born });
    const before = live();
    const fixed = Object.fromEntries(LAB_PARAMS.map(p => [p.id, p.def]));
    const plan = { a: labParam("scent"), b: null, aValues: ["off", "on"], bValues: null, fixed, seconds: 180, reps: 2 };
    const t0 = performance.now(); const rows = await labRun(plan); const ms = performance.now() - t0;
    const again = await labRun(plan);
    const mean = v => rows.filter(r => r.scent === v).reduce((a, r) => a + r.home, 0) / 2;
    return { n: rows.length, same: JSON.stringify(rows) === JSON.stringify(again), restored: before === live(), busy: labBusy, off: mean("off"), on: mean("on"),
      repeatsDiffer: rows[0].home !== rows[1].home, msPerColonyMinute: Math.round(ms / (4 * 3)), first: rows[2] };`);
  assert(s.n === 4 && s.same, "the same plan should give the same rows");
  assert(s.restored && !s.busy, "the live colony should be exactly as it was");
  assert(s.on > s.off * 1.3, `scent should help at this distance: ${s.off} crumbs without, ${s.on} with`);
  assert(s.repeatsDiffer, "repeats should differ from each other");
  return `${s.off} crumbs home without scent, ${s.on} with; ${s.msPerColonyMinute} ms per colony-minute`;
});

await test("Science lab: the form runs an experiment and shows a chart, a table and a spreadsheet", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    // a starter experiment fills in the form
    $("s-ideas").children[1].click();
    const idea = { a: $("s-a").value, av: $("s-a-values").value, b: $("s-b").value, bv: $("s-b-values").value, count: $("s-count").textContent, empty: $("s-empty").style.display !== "none" };
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    set("s-a", "halfLife"); set("s-a-values", "2, 11, 40"); set("s-b", "distance"); set("s-b-values", "5, 10"); set("s-mins", 2); set("s-reps", 2);
    $("s-guess").value = "Longer-lasting scent will bring more food home";
    const count = $("s-count").textContent;
    // a bad value is explained, and nothing runs
    set("s-a-values", "2, 500"); $("s-run").click(); await new Promise(r => setTimeout(r, 50));
    const problem = $("s-problem").style.display !== "none" ? $("s-problem").textContent : "";
    set("s-a-values", "2, 11, 40");
    await labGo();
    const rowsShown = $("s-table").tBodies[0].rows.length, head = [...$("s-table").tHead.rows[0].cells].map(c => c.textContent);
    const dots = document.querySelectorAll("#s-chart .dot").length, lines = document.querySelectorAll("#s-chart .mean").length, legend = document.querySelector("#s-chart .viz-legend")?.textContent;
    set("s-measure", "antsEnd"); const title = document.querySelector("#s-chart .title").textContent;
    const box = document.querySelector(".sci-table-wrap"), sideways = box.scrollWidth - box.clientWidth;
    const csv = labTable(",").trim().split("\\r\\n"), brief = labBrief();
    await labDownload();
    location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { idea, emptyAfter: $("s-empty").style.display, count, problem, rowsShown, head, dots, lines, legend, title, sideways, csvRows: csv.length, csvHead: csv[0], csvFirst: csv[1], saveNote: $("s-save-note").textContent, copy: $("s-copy").value.split("\\n")[0],
      brief: brief.slice(0, 900), guideShown: $("s-guide").style.display !== "none", liveOk: W !== LAB_W && ants.length > 0 };`);
  assert(s.idea.a === "distance" && s.idea.av === "3, 6, 9, 12" && s.idea.b === "scent" && s.idea.bv === "off, on" && /24 colonies/.test(s.idea.count) && s.idea.empty && s.emptyAfter === "none", JSON.stringify(s.idea));
  assert(/12 colonies/.test(s.count), "count: " + s.count);
  assert(/between 1 and 120/.test(s.problem), "a bad value should be explained: " + s.problem);
  assert(s.rowsShown === 12 && s.dots === 12 && s.lines === 2 && /Food distance.*5.*10/.test(s.legend), JSON.stringify({ rows: s.rowsShown, dots: s.dots, lines: s.lines, legend: s.legend }));
  assert(s.head.includes("Scent half-life (s)") && s.head.includes("Crumbs brought home") && s.title === "Ants at the end", s.head.join(" | "));
  assert(s.sideways <= 0, "on a desktop-width page the table should show every column without scrolling sideways; it overflows by " + s.sideways + "px");
  assert(s.csvRows === 13 && /^Run,Scent half-life \(s\),Scent,/.test(s.csvHead) && /,Batch,Repeat,Minutes run,/.test(s.csvHead) && /^1,2,on,0,2,40,5,2,300,1,1,1,1,2,/.test(s.csvFirst), s.csvHead + " / " + s.csvFirst);
  assert(/Saved as ant-colony-lab-experiment.csv/.test(s.saveNote) && /^Run\t/.test(s.copy), s.saveNote);
  assert(/Changed: Scent half-life/.test(s.brief) && /Longer-lasting scent/.test(s.brief) && s.guideShown && s.liveOk, JSON.stringify({ guide: s.guideShown, live: s.liveOk }) + " " + s.brief);
});

await test("Science lab: the guide is given the results and told to ask, not tell", async () => {
  const s = await run(`const fixed = Object.fromEntries(LAB_PARAMS.map(p => [p.id, p.def]));
    const plan = { a: labParam("ants"), b: null, aValues: [5, 40], bValues: null, fixed, seconds: 60, reps: 1, guess: "" };
    lab = { ...plan, rows: await labRun(plan), stopped: false };
    let got = null; ai.provider = "claude"; sampleFn = async msgs => { got = msgs[0].content; return { text: "What do you notice about the two rows?" }; };
    const reply = await labAsk("Just tell me the answer");
    return { reply, sys: /Ask before you tell/.test(got) && /Don't state the conclusion/.test(got), table: /EVERY RUN/.test(got) && /Ants at start \\| Repeat/.test(got),
      guess: /they didn't write one/.test(got), said: /The student says: "Just tell me the answer"/.test(got), log: $("s-log").children.length };`);
  assert(s.reply && s.sys && s.table && s.guess && s.said && s.log === 2, JSON.stringify(s));
});

await test("Science lab: watching a run replays it exactly, can jump back, and gives the live colony back", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    const live = () => JSON.stringify({ ants: ants.length, pantry, W, H, simTime, crumbs: crumbs.length, delivered, scent: trail.reduce((a, b) => a + b, 0), rules, born: tally.born });
    const before = live();
    // one colony that lives and one that starves: 20 ants, one small pile, normal appetite and four times it
    const fixed = { ...Object.fromEntries(LAB_PARAMS.map(p => [p.id, p.def])), ants: 20, piles: 1, pile: 5 };
    const plan = { a: labParam("appetite"), b: null, aValues: [0.2, 4], bValues: null, fixed, seconds: 300, reps: 1, guess: "" };
    lab = { ...plan, rows: await labRun(plan), stopped: false }; labShow();
    const buttons = [...$("s-table").tBodies[0].rows].map(tr => tr.cells[0].querySelector("button")?.textContent);
    const end = () => ({ home: delivered, antsEnd: ants.length, starved: tally.starved, pantryEnd: Math.round(pantry), lasted: watch.done / 30, survived: dead ? "no" : "yes" });
    const pick = r => ({ home: r.home, antsEnd: r.antsEnd, starved: r.starved, pantryEnd: r.pantryEnd, lasted: r.lasted, survived: r.survived });
    const out = [];
    for (const row of lab.rows) {
      $("s-table").tBodies[0].rows[row.run - 1].cells[0].querySelector("button").click();
      const shown = $("s-watch").style.display !== "none" && labBusy && $("w-title").textContent === "Run " + row.run, marked = document.querySelectorAll("#s-table tr.watching").length;
      watch.playing = true; watch.speed = 64;
      for (let i = 0; i < 400; i++) watchFrame(0.05);                       // 64x: about a minute of the run every third of a second
      const mid = watch.done;
      $("w-time").value = 300; $("w-time").dispatchEvent(new Event("input", { bubbles: true }));   // jump to the end
      for (let i = 0; i < 4000 && !watch.ended; i++) watchFrame(0.016);
      const got = end(), words = $("w-end").textContent, label = $("w-play").textContent, drawn = $("w-canvas").width > 0 && $("w-ants").textContent === String(ants.length);
      $("w-time").value = 10; $("w-time").dispatchEvent(new Event("input", { bubbles: true }));    // and back to ten seconds in
      for (let i = 0; i < 200 && watch.seeking; i++) watchFrame(0);
      out.push({ shown, marked, mid, got, want: pick(row), words, label, drawn, back: watch.done, backTime: Math.round(simTime) });
    }
    // a dot on the chart opens the same thing; leaving the Science lab closes it
    document.querySelector("#s-chart .hit").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const viaDot = !!watch && watch.row.run === 1;
    location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { buttons, out, viaDot, closed: !watch && !labBusy && $("s-watch").style.display === "none", restored: before === live() };`);
  assert(s.buttons.join() === "Watch,Watch", "each row should have a Watch button: " + s.buttons.join());
  for (const o of s.out) {
    assert(o.shown && o.marked === 1 && o.drawn, JSON.stringify({ shown: o.shown, marked: o.marked, drawn: o.drawn }));
    assert(o.mid > 0, "playing should move the run on");
    assert(JSON.stringify(o.got) === JSON.stringify(o.want), `the replay should end on the row's numbers: ${JSON.stringify(o.got)} vs ${JSON.stringify(o.want)}`);
    assert(o.label === "Again" && /numbers in row/.test(o.words), o.label + " / " + o.words);
    assert(o.back === 300 && o.backTime === 10, `jumping back to 0:10 gave step ${o.back}, time ${o.backTime}`);
  }
  assert(s.out[0].want.survived === "yes" && s.out[1].want.survived === "no" && /died/.test(s.out[1].words), "one colony should live and one starve: " + JSON.stringify(s.out.map(o => o.want)));
  assert(s.viaDot && s.closed && s.restored, JSON.stringify({ viaDot: s.viaDot, closed: s.closed, restored: s.restored }));
  return `the starved colony died ${s.out[1].want.lasted}s in, in both the run and the replay`;
});

// ---------- the harvester ants (the engine itself is checked in tests/harvester.mjs) ----------
// run the harvester colony for some of its own time, in ant time, a minute at a step
const HSTEP = `const antTime = s => { hSpeed = 60; for (let i = 0; i < s / 30; i++) stepHarvester(30); };`;

await test("harvester ants: the two colonies are kept apart, and switching back finds the first one as it was", async () => {
  const s = await run(`${HSTEP} const snap = () => JSON.stringify({ kind, ants: ants.map(a => [a.x, a.y, a.dir]), pantry, simTime, crumbs: crumbs.length, delivered, scent: trail.reduce((a, b) => a + b, 0), rules, W, H });
    const before = snap(), classic = colony;
    $("e-harvester").click();
    const h = { kind, engine: $("view-colony").dataset.engine, world: world instanceof Harvester.World, hidden: ants.filter(a => a.hidden).length, ants: ants.length, seeds: crumbs.length,
      lead: getComputedStyle($("tool-lead")).display, clock: getComputedStyle($("n-htime").closest(".field")).display, time: getComputedStyle($("n-time").closest(".field")).display,
      sub: $("sub").textContent, note: [...document.querySelectorAll("#g-log .note")].at(-1).textContent };
    antTime(3600); render();
    const later = { out: ants.filter(a => !a.hidden).length, delivered, phase: $("h-phase").textContent, clock: $("h-clock").textContent, home: $("hud-home").textContent };
    $("e-classic").click();
    const back = { same: colony === classic, unchanged: snap() === before, engine: $("view-colony").dataset.engine, lead: getComputedStyle($("tool-lead")).display };
    $("e-harvester").click(); const kept = delivered === later.delivered; $("e-classic").click();
    return { h, later, back, kept };`);
  assert(s.h.kind === "harvester" && s.h.engine === "harvester" && s.h.world && s.h.ants === 138 && s.h.hidden === 138 && s.h.seeds > 300, JSON.stringify(s.h));
  assert(s.h.lead === "none" && s.h.clock !== "none" && s.h.time === "none" && /harvester/.test(s.h.sub) && /One ant is drawn for every five, and the numbers count all of them/.test(s.h.note), JSON.stringify(s.h));
  assert(s.later.out > 60 && s.later.delivered > 50 && s.later.phase === "foraging" && /^day 1, 06:5/.test(s.later.clock) && s.later.home === String(s.later.delivered * 5), JSON.stringify(s.later));
  assert(s.back.same && s.back.unchanged && s.back.engine === "classic" && s.back.lead !== "none" && s.kept, JSON.stringify(s.back) + " kept " + s.kept);
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `an hour after sunrise ${s.later.out * 5} ants out and ${s.later.home} seeds home`;
});

await test("harvester ants: patrollers first, then foragers; the nest is drawn cut open; the clock goes to a day each second", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); const w = colony.world, phases = [];
    for (let i = 0; i < 80 && w.today.departures === 0; i++) { antTime(30); render(); const p = $("h-phase").textContent; if (phases.at(-1) !== p) phases.push(p); }
    const first = { patrollersBack: w.today.tpReturns, minutes: Math.round((w.time - 300) / 60) };
    antTime(2 * 3600); render();
    $("v-nest").click();
    const px = nestG.getImageData(0, 0, nestC.width, nestC.height).data; let inked = 0; for (let i = 0; i < px.length; i += 4) if (px[i] < 40 && px[i + 1] < 30) inked++;     // the dark of the rooms
    const counts = w.counts(), label = nestC.getAttribute("aria-label"), inRooms = nestHits.length;
    // colony time
    const sl = $("n-htime"); sl.value = sl.max; sl.dispatchEvent(new Event("input"));
    const day0 = w.day, pantry0 = w.pantry; for (let i = 0; i < 180; i++) hFrame(1 / 60);     // three seconds at a day each second
    render(); nestFrame();          // in colony time the nest is still drawn, with nobody shown outside
    const fast = { speed: hSpeed, words: $("o-htime").textContent, kind: $("o-hclock").textContent, days: w.day - day0, clock: w.clockKind, ants: ants.length, delivered, label: nestC.getAttribute("aria-label") };
    sl.value = 3; sl.dispatchEvent(new Event("input")); hFrame(1 / 60);
    const slow = { speed: hSpeed, clock: w.clockKind, trips: w.ants.filter(a => a.state === Harvester.S.TRIP).length };
    setEngine("classic");
    return { phases, first, inked, inRooms, counts, label, fast, slow };`);
  assert(s.phases.join(" > ").includes("nest mound patrollers are out > trail patrollers are out; foragers wait > foraging"), s.phases.join(" > "));
  assert(s.first.patrollersBack >= 1, "a forager left before a patroller came back");
  assert(s.inked > 20000 && s.inRooms > 10 && /foragers are waiting/.test(s.label) && s.label.includes(`Out on the ground: ${s.counts.out * 5} foragers`) && /One ant is drawn for every 5; the numbers count all of them\.$/.test(s.label) && s.counts.out > 80, JSON.stringify({ inked: s.inked, inRooms: s.inRooms, label: s.label, out: s.counts.out }));
  assert(s.fast.speed === 86400 && s.fast.words === "a day each second" && s.fast.kind === "colony time" && s.fast.clock === "colony" && s.fast.days >= 2 && s.fast.days <= 4 && /seed store is \d+% full/.test(s.fast.label), JSON.stringify(s.fast));
  assert(s.slow.speed === 10 && s.slow.clock === "ant" && s.slow.trips === 0, JSON.stringify(s.slow));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `first forager ${s.first.minutes} minutes after sunrise; ${s.fast.days} days in three seconds of colony time`;
});

await test("harvester ants: the tools work on them, and licking up the patrollers stops the day", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); let w = colony.world;
    // lick up every patroller as it comes out, until nine o'clock
    setTool("eat"); let licked = 0;
    while (w.clock < 9 * 3600) { antTime(30); for (const a of ants) if (!a.hidden) { const n = ants.length; lick(a.x, a.y); licked += n - colony.world.ants.length; } endLick(); }
    const stopped = { licked, departures: w.today.departures, youEaten, told: /patrollers/.test(events.map(e => e.text).join(" ")) };
    $("b-clear").click(); w = colony.world; const fresh = w.time === 0 && colony.youEaten === 0;
    antTime(2.5 * 3600);
    const seeds0 = w.seeds.length; setTool("crumb"); dropAt({ x: W / 2 + 120, y: H / 2 - 40 }, 45); const pile = w.seeds.length - seeds0, piles = w.piles().length;
    dropAt({ x: W / 2 + 5, y: H / 2 }, 45); const onNest = w.seeds.length - seeds0 - pile;
    const a = ants.find(a => !a.hidden && Math.hypot(a.x - W / 2, a.y - H / 2) > 60); scatter(a.x, a.y); const fleeing = w.ants.filter(a => a.flee > 0).length, ripples = ripples_();
    function ripples_() { return colony.ripples.length; }
    dropSpider(W / 2 + 60, H / 2 + 60); dropSpider(W / 2, H / 2 + 90); const spidersNow = spiders.length;
    let t = 0; while (colony.world.spiders.length && t < 3600) { antTime(30); t += 30; }
    const told = sense();
    setEngine("classic");
    return { stopped, fresh, pile, piles, onNest, fleeing, ripples, spidersNow, spiderEaten: colonies.harvester.spiderEaten, left: colonies.harvester.spiders.length,
      where: /pile of \\d+ seeds that the Anteater dropped, about \\d(\\.\\d)? meters? (north-)?east of the nest/.test(told), told: told.slice(0, 1500) };`);
  assert(s.stopped.licked >= 2 && s.stopped.departures === 0 && s.stopped.youEaten === s.stopped.licked && s.stopped.told, JSON.stringify(s.stopped));
  assert(s.fresh && s.pile === 45 && s.piles === 1 && s.onNest === 0, JSON.stringify({ fresh: s.fresh, pile: s.pile, piles: s.piles, onNest: s.onNest }));
  assert(s.fleeing >= 1 && s.ripples === 1 && s.spidersNow === 1 && s.spiderEaten === 3 && s.left === 0, JSON.stringify({ fleeing: s.fleeing, ripples: s.ripples, spiders: s.spidersNow, eaten: s.spiderEaten, left: s.left }));
  assert(s.where, "she should be told where the pile is, in meters: " + s.told);
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `${s.stopped.licked} patrollers licked up and no forager left that morning`;
});

await test("harvester ants: the night is skipped once and the next day dawns; a searching ant is drawn facing the way it travels", async () => {
  const s = await run(`setEngine("harvester"); const w = colony.world; hSpeed = 10;
    let g = 0; while (!w.night && g++ < 400000) w.step(0.5); hSync(); render();
    const evening = { shown: w.dayShown, readout: $("h-clock").textContent, button: $("h-night").style.display !== "none" };
    // the page skips the night by itself after five seconds of it. It used to skip again every five seconds, a whole day each time
    const said = []; for (let i = 0; i < 8; i++) { hFrame(5.2); hSync(); render(); said.push($("h-clock").textContent); }
    render(); const morning = { day: w.day, shown: w.dayShown, over: w.today.over, button: $("h-night").style.display !== "none" };
    // mid-morning, with the clock running at ten times real time for a second and a half of real time
    g = 0; while (w.today.departures < 300 && g++ < 40000) stepHarvester(0.5);
    const S = Harvester.S, turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const was = paused; paused = false; let frames = 0, headed = 0, drawn = 0; const last = new Map();
    await new Promise(done => { const t0 = performance.now(), tick = () => { frames++;
      for (const a of w.ants) { if (a.state !== S.SEARCH || a.face === undefined) { last.delete(a); continue; } const q = last.get(a); if (q) { headed += turn(a.h, q.h); drawn += turn(a.face, q.f); } last.set(a, { h: a.h, f: a.face }); }
      if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
    paused = was;
    return { evening, said, morning, frames, searching: last.size, headed, drawn, speed: hClockSpeed() };`);
  assert(s.evening.shown === 1 && s.evening.button && /^day 1,/.test(s.evening.readout), "in the evening of the first day the skip button should show: " + JSON.stringify(s.evening));
  assert(/^day 2, 05:5/.test(s.said[0]) && s.said.every(t => /^day 2,/.test(t)) && s.morning.day === 2 && s.morning.shown === 2 && !s.morning.over && !s.morning.button, "one skip, and then the sun should come up on day 2: " + JSON.stringify([s.said, s.morning]));
  assert(s.frames > 20 && s.searching > 10 && s.speed === 10 && s.drawn < 0.4 * s.headed, `a searching ant should be drawn turning far less than its heading does: ${s.drawn.toFixed(0)} against ${s.headed.toFixed(0)} radians over ${s.frames} frames for ${s.searching} ants`);
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `the readout went ${s.said[0]} ... ${s.said.at(-1)}; searching ants were drawn turning ${Math.round(100 * s.drawn / s.headed)}% as much as they head`;
});

await test("harvester ants: a dropped pile is the same heap whichever colony is shown, and the nest picture draws the queen's room", async () => {
  const s = await run(`setEngine("harvester"); const out = {};
    for (const scale of [5, 1]) {
      hSetScale(scale); const w = colony.world, n0 = w.seeds.length;
      hDrop({ x: hX(1.5), y: hY(0.5) }, 45); const pile = w.seeds.filter(q => q.pile > 0);
      out[scale] = { seeds: w.seeds.length - n0, loads: pile.reduce((t, q) => t + q.left, 0) * w.p.standIn / 5, piles: w.piles().length };
      // with every ant shown, a loose seed that an ant takes from goes from its spot; one in a pile stays and is drawn smaller
      if (scale === 1) {
        const loose = w.seeds.find(q => !q.pile), x0 = loose.x, a = w.ants.find(a => a.role === "forager"); w._takeSeed(loose, a);
        const inPile = pile[0], px = inPile.x; w._takeSeed(inPile, a); hSync();
        out.moved = Math.hypot(loose.x - x0, 0) > 0; out.stays = inPile.x === px; out.parts = [loose.view.part, +inPile.view.part.toFixed(2)];
      }
    }
    // the nest picture, at a size that shows the deep rooms
    hSetScale(5); setView("nest"); const row = document.querySelector(".colony-row"); row.classList.add("full"); resize(); hSync(); render(); nestFrame();
    const cv = $("nest"), g = cv.getContext("2d"), d = cv.width / cv.clientWidth;
    out.nest = { w: cv.clientWidth, h: cv.clientHeight, pupa: !!pupaPic, queen: QUEEN.long > 1 && hAtlas.complete && hAtlas.naturalHeight === 3 * TILE };
    row.classList.remove("full"); resize(); setView("ground");
    return out;`);
  assert(s[5].seeds === 45 && s[1].seeds === 45 && s[5].loads === s[1].loads && s[5].piles === 1 && s[1].piles === 1, "a pile should be 45 seeds drawn and as many real seeds at either scale: " + JSON.stringify([s[5], s[1]]));
  assert(s.moved && s.stays && s.parts[0] === 1 && s.parts[1] === 0.8, "a loose seed should move and stay whole; a pile seed should stay and be drawn a fifth smaller: " + JSON.stringify(s));
  assert(s.nest.pupa && s.nest.queen && s.nest.w > 600, "the queen's room should have been drawn: " + JSON.stringify(s.nest));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `a pile of 45 seeds drawn stands for ${s[5].loads * 5} real seeds at either scale; the queen's room was drawn at ${s.nest.w} by ${s.nest.h}`;
});

await test("harvester ants: Aunt Hillary is told what the colony is doing, and every fact she is given names its source", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(2 * 3600);
    ai.provider = "claude"; let got = null; sampleFn = async msgs => { got = msgs[0].content; return { text: "My foragers go out only when patrollers come back safely (Gordon 2002). A trip takes about 13 minutes (Beverly et al. 2009)." }; };
    $("t-feel").click();
    const labels = [...document.querySelectorAll("#g-sense dt")].map(d => d.textContent);
    await speak("Why do your patrollers go out first?");
    const reply = [...document.querySelectorAll("#g-log .msg.her .body")].at(-1);
    const links = [...reply.querySelectorAll("a.cite")].map(a => a.textContent + " -> " + a.href);
    const prompt = hillaryPrompt(), known = prompt.slice(prompt.indexOf("WHAT IS KNOWN"), prompt.indexOf("Saying where facts come from")).split("\\n").filter(l => l.startsWith("- "));
    const unsourced = known.filter(l => !/\\((measured|derived): [^)]*\\d{4}[^)]*\\)$/.test(l) && !/\\(unchecked: a guess on this page[^)]*\\)$/.test(l));
    // few ants: her senses fade here too
    const full = sense(); colony.world.ants.length = 10; hSync(); const faded = felt();
    setEngine("classic");
    return { labels, links, sys: /Pogonomyrmex barbatus/.test(got) && /name who found it/.test(got) && /Never invent a source/.test(got), feel: /Teams right now: \\d+ walking out/.test(got),
      known: known.length, unsourced, classicHasNone: !/Pogonomyrmex/.test(hillaryPrompt()), faded: faded.length < full.length && /My mind: failing/.test(faded) };`);
  for (const l of ["Time", "Ants", "Teams right now", "Seeds brought home", "Hunger", "Food", "Scent", "Danger", "My mind", "Clock"]) assert(s.labels.includes(l), "missing " + l + ": " + s.labels.join(", "));
  assert(s.links.length === 2 && /Gordon 2002 -> https:\/\/web\.stanford\.edu/.test(s.links[0]) && /Beverly et al\. 2009 -> https/.test(s.links[1]), "sources she names should become links: " + s.links.join(" | "));
  assert(s.sys && s.feel && s.classicHasNone && s.faded, JSON.stringify({ sys: s.sys, feel: s.feel, classic: s.classicHasNone, faded: s.faded }));
  assert(s.known > 60 && s.unsourced.length === 0, `${s.known} facts; without a source or "unchecked": ${s.unsourced.join(" | ")}`);
  return `${s.known} facts given, each with a source or marked unchecked`;
});

await test("every setting shows where its number comes from, or says it is unchecked", async () => {
  const s = await run(`setEngine("harvester");
    const rows = [...document.querySelectorAll("#h-settings .fact")].map(el => ({ id: el.dataset.fact, grade: el.querySelector(".grade").textContent, link: el.querySelector("a.cite")?.href || "", range: !!el.querySelector("input[type=range]") }));
    factsShow(); await new Promise(r => setTimeout(r, 100));
    const all = [...document.querySelectorAll("#fb-list .fb-fact")].map(li => ({ grade: li.querySelector(".grade").textContent, link: li.querySelector("a.cite")?.href || "" }));
    factsLeave(); await new Promise(r => setTimeout(r, 100));
    // changing one changes the engine, and she is told
    const el = $("hs-seedDensity"), before = colony.world.looseSeeds(); const shown0 = $("ho-seedDensity").textContent; el.value = 50; el.dispatchEvent(new Event("input")); el.dispatchEvent(new Event("change"));
    const dense = { seeds: colony.world.looseSeeds(), before, shown0, shown: $("ho-seedDensity").textContent, engine: colony.world.p.seedDensity, told: events.at(-1).text };
    setEngine("classic");
    const lab = LAB_PARAMS.map(p => ({ id: p.id, ok: !!p.source || p.grade === "unchecked" }));
    location.hash = "#science"; await new Promise(r => setTimeout(r, 100)); const said = $("s-grade").textContent; location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { rows, all, dense, lab, said, facts: Harvester.FACTS.length };`);
  assert(s.rows.length >= 6 && s.rows.every(r => r.range && (/^https?:/.test(r.link) || /unchecked/.test(r.grade))), "harvester settings: " + JSON.stringify(s.rows));
  assert(s.all.length === s.facts && s.all.every(r => /^https?:/.test(r.link) || /unchecked/.test(r.grade)), "the book of facts should show every fact with a source or unchecked");
  assert(s.dense.seeds > s.dense.before * 1.8 && s.dense.shown0 === "25" && s.dense.shown === "50" && /seeds on the ground \(per square meter\) is now 50\./.test(s.dense.told), JSON.stringify(s.dense));
  assert(s.lab.length === 10 && s.lab.every(p => p.ok) && /unchecked/.test(s.said), "the Science lab's settings: " + JSON.stringify(s.lab) + " / " + s.said);
  return `${s.rows.length} harvester settings and ${s.lab.length} Science lab settings`;
});

await test("the book of facts: every fact by topic, with buttons for each grade, for what can be changed and for a paper, and a search; Escape closes it", async () => {
  const s = await run(`const wait = ms => new Promise(r => setTimeout(r, ms));
    setEngine("harvester"); const label = $("h-facts-open").textContent;
    $("h-facts-open").click(); await wait(150);
    const F = Harvester.FACTS, ids = [...document.querySelectorAll("#fb-list .fb-fact")].map(li => li.id.slice(5));
    const open = { hash: location.hash, shown: getComputedStyle($("facts-book")).display, count: $("fb-count").textContent, ids: ids.length, once: new Set(ids).size === F.length && F.every(f => ids.includes(f.id)), groups: document.querySelectorAll(".fb-group").length, parts: [...document.querySelectorAll(".fb-part")].map(p => p.textContent) };
    const cards = () => [...document.querySelectorAll("#fb-list .fb-fact")];
    const press = sel => { document.querySelector(sel).click(); return cards().length; };
    const guesses = press('[data-g="unchecked"]'), allGuesses = cards().every(li => li.classList.contains("unchecked"));
    const measured = press('[data-g="measured"]'); press('[data-g="all"]');
    const change = press("#fb-change"), changeOk = cards().every(li => li.querySelector(".fb-where")); press("#fb-change");
    $("fb-find").value = "toothpicks"; $("fb-find").dispatchEvent(new Event("input")); const found = cards().map(li => li.id.slice(5));
    $("fb-find").value = "zzzz"; $("fb-find").dispatchEvent(new Event("input")); const none = $("fb-list").textContent; press("#fb-all");
    const paper = press('#fb-papers [data-src="gordon1986"]'), paperSays = $("fb-source").textContent; press("#fb-source-off");
    $("facts-book").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await wait(150);
    const closed = { hash: location.hash, shown: getComputedStyle($("facts-book")).display, overflow: document.body.style.overflow, colony: !$("view-colony").hidden };
    location.hash = "#facts"; await wait(150); const byLink = getComputedStyle($("facts-book")).display; location.hash = "#colony"; await wait(150);
    return { label, open, guesses, allGuesses, measured, change, changeOk, found, none, paper, paperSays, closed, byLink, after: getComputedStyle($("facts-book")).display,
      n: { all: F.length, u: F.filter(f => f.grade === "unchecked").length, m: F.filter(f => f.grade === "measured").length, lab: F.filter(f => f.lab).length, g86: F.filter(f => (f.sources || []).includes("gordon1986")).length } };`);
  assert(s.label === `All ${s.n.all} facts and guesses, with their papers` && s.open.hash === "#facts" && s.open.shown === "flex" && s.open.count === `All ${s.n.all} facts` && s.open.once && s.open.groups === 14 && s.open.parts.join("|") === "What the field studies found|The numbers the page runs on|The papers", JSON.stringify({ label: s.label, ...s.open }));
  assert(s.guesses === s.n.u && s.allGuesses && s.measured === s.n.m && s.change === s.n.lab && s.changeOk, "the buttons: " + JSON.stringify([s.guesses, s.measured, s.change, s.n]));
  assert(s.found.includes("debrisCleared") && s.found.length < 10 && /No fact matches/.test(s.none), "the search: " + JSON.stringify(s.found));
  assert(s.paper === s.n.g86 && /from Gordon 1986 only/.test(s.paperSays), "one paper: " + s.paper + " " + s.paperSays);
  assert(s.closed.hash !== "#facts" && s.closed.shown === "none" && s.closed.overflow === "" && s.closed.colony && s.byLink === "flex" && s.after === "none", "closing, and a link: " + JSON.stringify({ ...s.closed, byLink: s.byLink, after: s.after }));
  return `${s.n.all} facts in ${s.open.groups} groups; ${s.guesses} guesses, ${s.change} you can change, ${s.paper} from Gordon 1986`;
});

await test("Science lab, harvester ants: the form shows each setting's source; a morning repeats exactly; taking patrollers away stops it", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    const live = () => JSON.stringify({ kind, ants: ants.length, pantry, W, H, simTime, crumbs: crumbs.length, delivered, born: tally.born });
    const before = live();
    $("sk-harvester").click();
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    const form = { kind: labKind, params: [...$("s-a").options].map(o => o.value), measures: [...$("s-measure").options].map(o => o.textContent), ideas: $("s-ideas").children.length,
      mins: $("s-mins-box").style.display, len: $("s-hlen-box").style.display, grade: $("s-grade").textContent,
      fixed: [...$("s-fixed").children].map(el => ({ id: el.dataset.p, grade: el.querySelector(".grade")?.textContent || "", link: el.querySelector("a.cite")?.href || "" })) };
    $("s-ideas").children[1].click();          // "What happens if the patrollers are taken away?"
    const idea = { a: $("s-a").value, av: $("s-a-values").value, len: $("s-hlen").value, hint: $("s-a-hint").textContent, link: $("s-a-hint").querySelector("a.cite")?.href, count: $("s-count").textContent };
    set("s-a-values", "none, trail"); set("s-reps", 1);
    const plan = labPlan();
    const t0 = performance.now(), rows = await labRun(plan), ms = performance.now() - t0, again = await labRun(plan);
    $("sk-classic").click();
    const back = { kind: labKind, params: $("s-a").options.length, mins: $("s-mins-box").style.display, empty: $("s-empty").style.display };
    location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { form, idea, plan: { kind: plan.kind, clock: plan.clock, seconds: plan.seconds, fixed: plan.fixed }, rows, same: JSON.stringify(rows) === JSON.stringify(again), restored: before === live(), busy: labBusy, back, secs: Math.round(ms / 100) / 10 };`);
  assert(s.form.kind === "harvester" && s.form.params.includes("seedDensity") && s.form.params.includes("takeAway") && ["disturb", "alarmedReturn", "maintDamps", "standIn", "leaveRule", "dayDirs"].every(id => s.form.params.includes(id)) && s.form.params.length === 17 && s.form.ideas === 13, JSON.stringify(s.form.params));
  assert(s.form.measures.includes("Foraging trips") && s.form.measures.includes("Average trip (minutes)") && s.form.mins === "none" && s.form.len === "" && /how sure we are/.test(s.form.grade), JSON.stringify(s.form.measures));
  assert(s.form.fixed.length === 17 && s.form.fixed.every(f => /^https?:/.test(f.link) || /unchecked/.test(f.grade)), "each setting should show a source or say unchecked: " + JSON.stringify(s.form.fixed));
  assert(s.idea.a === "takeAway" && s.idea.av === "none, mound, trail, both" && s.idea.len === "morning" && /Choose from: none, mound, trail, both/.test(s.idea.hint) && /stanford/.test(s.idea.link) && /12 colonies/.test(s.idea.count), JSON.stringify(s.idea));
  assert(s.plan.kind === "harvester" && s.plan.clock === "ant" && s.plan.seconds === 29100 && s.plan.fixed.foragers === 600 && s.plan.fixed.seedDensity === 25, JSON.stringify(s.plan));
  assert(s.rows.length === 2 && s.same, "the same plan should give the same rows");
  const [none, trail] = s.rows;
  assert(none.takeAway === "none" && none.trips > 4000 && none.trips % 5 === 0 && none.home > 3500 && none.home % 5 === 0 && none.tripMin > 7 && none.tripMin < 27 && none.first > 3 && none.first < 40 && none.outMax > 400 && none.outMax <= 600 && none.survived === "yes", JSON.stringify(none));
  assert(trail.takeAway === "trail" && trail.trips === 0 && trail.home === 0 && trail.tripMin === "" && trail.first === "" && trail.outMax === 0, JSON.stringify(trail));
  assert(s.restored && !s.busy, "the live colony should be exactly as it was");
  assert(s.back.kind === "classic" && s.back.params === 10 && s.back.mins === "" && s.back.empty === "", JSON.stringify(s.back));
  return `left alone ${none.trips} trips and ${none.home} seeds in a morning, none with the trail patrollers taken away; ${s.secs} s for two colonies`;
});

await test("Science lab, harvester ants: days by the rate rule, with chart, table, spreadsheet and guide; a replay ends on the row's numbers", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    const live = () => JSON.stringify({ kind, ants: ants.length, pantry, W, H, simTime, crumbs: crumbs.length, delivered, born: tally.born });
    const before = live();
    $("sk-harvester").click();
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    set("s-a", "seedDensity"); set("s-a-values", "2.5, 25"); set("s-hlen", "30"); set("s-reps", 1); $("s-guess").value = "More seeds, more ants";
    await labGo();
    const rows = lab.rows, head = [...$("s-table").tHead.rows[0].cells].map(c => c.textContent), summary = $("s-summary").textContent;
    set("s-measure", "pantryEnd"); const title = document.querySelector("#s-chart .title").textContent, dots = document.querySelectorAll("#s-chart .dot").length;
    const csv = labTable(",").trim().split("\\r\\n"), brief = labBrief();
    let got = null; ai.provider = "claude"; sampleFn = async msgs => { got = msgs[0].content; return { text: "What do you notice?" }; };
    await labAsk("Why did the pantry go down?");
    // watch the days run, then a morning with every ant walking
    const end = () => ({ home: colony.world.delivered * 5, trips: colony.world.tally.departures * 5, antsEnd: colony.world.ants.length * 5, starved: colony.world.tally.starved * 5, pantryEnd: Math.round(1000 * colony.world.pantry / colony.world.pantryMax) / 10 });
    const pick = r => ({ home: r.home, trips: r.trips, antsEnd: r.antsEnd, starved: r.starved, pantryEnd: r.pantryEnd });
    const replay = async row => {
      $("s-table").tBodies[0].rows[row.run - 1].cells[0].querySelector("button").click();
      const o = { shown: $("s-watch").style.display !== "none" && labBusy && watch.kind === "harvester", what: $("w-what").textContent, label: $("w-home-label").textContent };
      watch.playing = true; watch.speed = 64; for (let i = 0; i < 40; i++) watchFrame(0.05);
      o.mid = watch.done; o.midClock = $("w-clock").textContent;
      $("w-time").value = $("w-time").max; $("w-time").dispatchEvent(new Event("input", { bubbles: true }));
      for (let i = 0; i < 20000 && !watch.ended; i++) { watchFrame(0.016); if (i % 50 === 0) await labBreath(); }
      o.ended = watch.ended; o.got = end(); o.want = pick(row); o.words = $("w-end").textContent; o.clock = $("w-clock").textContent; o.drawn = $("w-canvas").width > 0 && $("w-home").textContent === String(colony.world.delivered * 5) && $("w-ants").textContent === String(colony.world.ants.length * 5);
      $("w-time").value = 2; $("w-time").dispatchEvent(new Event("input", { bubbles: true }));
      for (let i = 0; i < 400 && watch.seeking; i++) watchFrame(0);
      o.back = watch.done; o.rate = watch.rate;
      $("w-close").click();
      return o;
    };
    const days = await replay(rows[1]);
    set("s-a", "leaveAt"); set("s-a-values", "4"); set("s-hlen", "morning"); await labGo();
    const morning = await replay(lab.rows[0]), morningRow = lab.rows[0];
    $("sk-classic").click(); location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { rows, head, summary, title, dots, csvHead: csv[0], csvFirst: csv[1], brief: brief.slice(0, 1300), sys: got.slice(0, 200), guide: /Ask before you tell/.test(got) && /Foragers go out only after trail patrollers come back safely/.test(got) && !/scent half-life/.test(got),
      days, morning, morningRow, closed: !watch && !labBusy, restored: before === live() };`);
  const [poor, rich] = s.rows;
  assert(s.rows.length === 2 && poor.seedDensity === 2.5 && rich.seedDensity === 25 && rich.home > poor.home * 3 && rich.pantryEnd > poor.pantryEnd + 10 && rich.tripMin < poor.tripMin, JSON.stringify(s.rows));
  assert(s.head.includes("Seeds per square meter") && s.head.includes("Seeds brought home") && /each run for 30 days/.test(s.summary) && s.title === "Pantry at the end (%)" && s.dots === 2, s.head.join(" | ") + " / " + s.summary);
  assert(/^Run,Foragers,Real ants per ant shown,What sends a forager out,Walking speed \(m\/s\),Seeds per square meter,/.test(s.csvHead) && /Length of run/.test(s.csvHead) && /,30 days,/.test(s.csvFirst), s.csvHead + " / " + s.csvFirst);
  assert(/Changed: Seeds per square meter, values 2.5, 25/.test(s.brief) && /About "Seeds per square meter" \(it starts at 25\):.*\[derived: Beverly et al. 2009\]/.test(s.brief) && /Each colony ran for 30 days;/.test(s.brief) && /More seeds, more ants/.test(s.brief), s.brief);
  assert(s.guide, "the guide should get the harvester ants' rules: " + s.sys);
  for (const [name, o] of [["days", s.days], ["morning", s.morning]]) {
    assert(o.shown && o.label === "Seeds" && o.mid > 0 && o.ended && o.drawn, name + ": " + JSON.stringify({ shown: o.shown, label: o.label, mid: o.mid, ended: o.ended, drawn: o.drawn }));
    assert(JSON.stringify(o.got) === JSON.stringify(o.want), `${name}: the replay should end on the row's numbers: ${JSON.stringify(o.got)} vs ${JSON.stringify(o.want)}`);
    assert(/numbers in row/.test(o.words) && o.back === 2 * o.rate, `${name}: ${o.words}; jumping back gave step ${o.back}`);
  }
  // thirty days from 05:55 on day 1 end at 05:55 on day 31, by the calendar (the readout used to say day 30 until that sunrise)
  assert(/^day 31, 05:55$/.test(s.days.clock) && /an hour goes by each second/.test(s.days.what) && /^day 1, 14:00$/.test(s.morning.clock) && /a minute goes by each second/.test(s.morning.what), s.days.clock + " / " + s.morning.clock);
  assert(s.morningRow.trips > 4000 && s.closed && s.restored, JSON.stringify({ trips: s.morningRow.trips, closed: s.closed, restored: s.restored }));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `30 days: pantry ${poor.pantryEnd}% with few seeds, ${rich.pantryEnd}% with many; both replays end on their rows`;
});

await test("harvester ants: a Seeds tool, the clock and Pause on the picture, and no words from the other colony", async () => {
  const s = await run(`hSpeed = 10; setEngine("harvester"); const tip0 = $("tip").textContent; setTool("crumb"); render();
    const vis = el => getComputedStyle(el).display !== "none", shows = c => $("world").style.cursor.includes(c.slice(4, c.indexOf(")")));
    const said = { tip: tip0, known: Object.values(H_SAYS).includes(tip0) };
    const seeds = { label: [...$("tool-crumb").querySelectorAll("span")].filter(vis).map(e => e.textContent).join(), icons: [...$("tool-crumb").querySelectorAll("svg")].filter(vis).length,
      own: !!CURSORS.seeds && CURSORS.seeds !== CURSORS.crumb, cursor: shows(CURSORS.seeds), title: $("tool-crumb").title };
    $("b-be").click(); const choosing = $("world").style.cursor; $("a-cancel").click(); const after = shows(CURSORS.seeds);
    hSpeed = 10; hShowSpeed();
    const clock = { onPicture: document.querySelector(".stage").contains($("hb-pause")) && vis($("hud-clock")), at: $("hb-speed").textContent };
    $("hb-faster").click(); clock.up = [hSpeed, $("hb-speed").textContent, $("o-htime").textContent];
    $("hb-slower").click(); $("hb-slower").click(); clock.down = [hSpeed, $("hb-speed").textContent, +$("n-htime").value];
    hSpeed = 86400; hShowSpeed(); clock.top = [$("hb-speed").textContent, $("hb-faster").disabled]; hSpeed = 10; hShowSpeed();
    const was = paused; $("hb-pause").click(); const p1 = [paused !== was, $("hb-pause").textContent === $("b-pause").textContent]; $("b-pause").click(); const p2 = [paused === was, $("hb-pause").textContent, $("b-pause").textContent];
    setEngine("classic");
    const classic = { label: [...$("tool-crumb").querySelectorAll("span")].filter(vis).map(e => e.textContent).join(), cursor: shows(CURSORS.crumb), at: $("hb-speed").textContent };
    $("hb-faster").click(); classic.up = [timeMul, $("hb-speed").textContent, +$("n-time").value, $("o-time").textContent]; $("hb-slower").click(); classic.back = timeMul;
    // the playground colony asks for food; the Anteater changes to the harvester ants before the words arrive
    let arrive; const real = window.askAI; window.askAI = () => new Promise(r => { arrive = r; });
    pleaFromAI("Ask for food."); const asked = vis($("plea"));
    setEngine("harvester"); arrive("We are quite starved, you see."); await new Promise(r => setTimeout(r, 60));
    const stale = { asked, plea: vis($("plea")), chat: chat.length, asking };
    window.askAI = real; setEngine("classic");
    return { said, seeds, choosing, after, clock, p1, p2, classic, stale };`);
  assert(s.said.known, "switching should say what is happening: " + s.said.tip);
  assert(s.seeds.label === "Seeds" && s.seeds.icons === 1 && s.seeds.own && s.seeds.cursor && /seeds/.test(s.seeds.title), JSON.stringify(s.seeds));
  assert(s.choosing === "pointer" && s.after, "choosing an ant should not show the seeds pointer: " + s.choosing);
  assert(s.clock.onPicture && s.clock.at === "10×" && s.clock.up[0] === 20 && s.clock.up[1] === "20×" && /20 times/.test(s.clock.up[2]) && s.clock.down[0] === 5 && s.clock.down[2] === 2 && s.clock.top[0] === "1 day/s" && s.clock.top[1], JSON.stringify(s.clock));
  assert(s.p1[0] && s.p1[1] && s.p2[0] && s.p2[1] === s.p2[2], JSON.stringify([s.p1, s.p2]));
  assert(s.classic.label === "Crumb" && s.classic.cursor && s.classic.at === "1×" && s.classic.up[0] === 2 && s.classic.up[1] === "2×" && s.classic.up[2] === 2 && s.classic.back === 1, JSON.stringify(s.classic));
  assert(s.stale.asked && !s.stale.plea && s.stale.chat === 0 && !s.stale.asking, "a plea from the other colony should be dropped: " + JSON.stringify(s.stale));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `the clock steps 5×, 10×, 20×; a late plea from the other colony is dropped`;
});

await test("three views: the ground, one ant, and the nest cut open; the nest shows what the colony counts, and a tap on an ant in it follows that ant", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400); hSpeed = 10; hShowSpeed(); render(); nestFrame();
    const vis = id => getComputedStyle($(id)).display !== "none", bar = () => getComputedStyle(document.querySelector(".toolbar")).display !== "none";
    const pressed = () => ["v-ground", "b-be", "v-nest"].map(id => $(id).getAttribute("aria-pressed")[0]).join("");
    const w = colony.world, S = Harvester.S, tip0 = $("tip").textContent;
    const ground = { pressed: pressed(), nest: vis("nest"), bar: bar(), onPicture: document.querySelector(".stage").contains($("views")) && vis("views"), old: !!$("cutaway-box") };
    $("v-nest").click();
    const c = w.counts(), said = /(\\d+) foragers are waiting and (\\d+) are putting down seeds. Just below it, (\\d+) foragers and (\\d+) patrollers are resting. Deeper, the seed store is (\\d+)% full/.exec($("nest").getAttribute("aria-label")) || [];
    const px = nestG.getImageData(0, 0, nestC.width, nestC.height).data, seen = new Set();
    for (let i = 0; i < 4000; i++) { const k = ((i * 7919) % (px.length / 4)) * 4; seen.add((px[k] >> 4) << 8 | (px[k + 1] >> 4) << 4 | px[k + 2] >> 4); }
    const nest = { pressed: pressed(), nest: vis("nest"), bar: bar(), tip: $("tip").textContent, said: said.slice(1).map(Number), want: [c.waiting * 5, c.unloading * 5, c.deep * 5, w.ants.filter(a => (a.role === "mound" || a.role === "trail") && !w.isOut(a) && a.state !== S.ENTER).length * 5, Math.round(100 * w.pantry / w.pantryMax)],
      hits: nestHits.length, ants: w.ants.length, shades: seen.size, talk: !gQ.disabled, speed: hSpeed };
    // tap a forager that is underground
    const me = w.ants.find(a => a.role === "forager" && !w.isOut(a) && nestHits.some(h => h.id === a.id)), h = nestHits.find(h => h.id === me.id), r = nestC.getBoundingClientRect(), seeds0 = w.seeds.length;
    for (const t of ["pointerdown", "pointerup"]) nestC.dispatchEvent(new PointerEvent(t, { clientX: r.left + h.x, clientY: r.top + h.y, pointerType: "mouse", pointerId: 1, bubbles: true }));
    a3Frame(0); nestFrame();
    const inside = { on: ant3d.on, mine: ant3d.id === me.id, pressed: pressed(), nest: vis("nest"), antbar: vis("antbar"), story: $("a-story").textContent, hint: $("a-hint").textContent, speed: hSpeed, locked: gQ.disabled, noDrop: w.seeds.length === seeds0 };
    // from beside an ant straight to the nest, and back to the ground
    $("v-nest").click();
    const back = { on: ant3d.on, pressed: pressed(), nest: vis("nest"), speed: hSpeed, talk: !gQ.disabled, antbar: vis("antbar") };
    $("v-ground").click();
    const out = { pressed: pressed(), nest: vis("nest"), bar: bar(), tip: $("tip").textContent === tipFor(tool) };
    // the room of seeds to go down: its number is the engine's, on the picture and in its words, and it changes
    $("v-nest").click(); const sp = hSpeed;
    const heap = () => { const said = [], fill = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { said.push(String(t)); return fill.call(this, t, ...r); }; nestFrame(); CanvasRenderingContext2D.prototype.fillText = fill;
      return { words: said.find(t => /^seeds/.test(t)) || "", chamber: said.find(t => /^ENTRANCE CHAMBER/.test(t)) || "", label: +(/about (\\d+) seeds wait to go down/.exec($("nest").getAttribute("aria-label")) || [])[1], engine: Math.round(w.seedsWaiting() * 5), home: w.delivered * 5 }; };
    let more = 0; while (w.delivered < 30 && more++ < 400) stepHarvester(30);
    const heap1 = heap(); antTime(1200); const heap2 = heap();
    hSpeed = sp; hShowSpeed(); $("v-ground").click();
    // the playground ants have a ground and an ant's view, and no nest to look into
    $("v-nest").click(); setEngine("classic");
    const classic = { pressed: pressed(), nest: vis("nest"), button: vis("v-nest"), be: vis("b-be"), bar: bar() };
    return { ground, nest, inside, back, out, heap1, heap2, classic };`);
  assert(s.ground.pressed === "tff" && !s.ground.nest && s.ground.bar && s.ground.onPicture && !s.ground.old, JSON.stringify(s.ground));
  assert(s.nest.pressed === "fft" && s.nest.nest && !s.nest.bar && /ant farm/.test(s.nest.tip) && s.nest.talk && s.nest.speed === 10, JSON.stringify(s.nest));
  assert(s.nest.said.length === 5 && s.nest.said.every((n, i) => n === s.nest.want[i]), "the nest should show what the colony counts: " + JSON.stringify([s.nest.said, s.nest.want]));
  assert(s.nest.hits > 20 && s.nest.shades > 20, "the picture should have ants and rooms in it: " + JSON.stringify([s.nest.hits, s.nest.shades]));
  assert(s.inside.on && s.inside.mine && s.inside.pressed === "ftf" && s.inside.nest && s.inside.antbar && /entrance chamber|tunnel|Deep in the nest/.test(s.inside.story) && /underground/.test(s.inside.hint) && s.inside.speed === 2 && s.inside.locked && s.inside.noDrop, JSON.stringify(s.inside));
  assert(!s.back.on && s.back.pressed === "fft" && s.back.nest && s.back.speed === 10 && s.back.talk && !s.back.antbar, JSON.stringify(s.back));
  assert(s.out.pressed === "tff" && !s.out.nest && s.out.bar && s.out.tip, JSON.stringify(s.out));
  for (const h of [s.heap1, s.heap2]) assert(h.engine > 0 && h.label === h.engine && new RegExp("^seeds( to go down)? " + h.engine + "$").test(h.words), "the room of seeds to go down should show the engine's number: " + JSON.stringify(h));
  assert(s.heap2.home > s.heap1.home && s.heap2.engine !== s.heap1.engine && s.heap2.engine < s.heap2.home, "and the number should change as seeds come in and go down: " + JSON.stringify([s.heap1, s.heap2]));
  assert(/^ENTRANCE CHAMBER( · about 7 cm long, an ant 1 cm · to scale)?$/.test(s.heap1.chamber), "the entrance chamber should say its ants are to scale: " + s.heap1.chamber);
  assert(s.classic.pressed === "tff" && !s.classic.nest && !s.classic.button && s.classic.be && s.classic.bar, JSON.stringify(s.classic));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `${s.nest.hits} ants in the picture: ${s.nest.said[0]} waiting, ${s.nest.said[1]} with seeds, ${s.nest.said[2]} resting just below; ${s.heap1.engine} seeds to go down of ${s.heap1.home} brought in, then ${s.heap2.engine} of ${s.heap2.home}`;
});

await test("harvester ants: nest maintenance workers carry soil out early and rubbish to the midden as the morning ends, and the page shows and says it", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); hSpeed = 10; hShowSpeed();
    const w = colony.world, S = Harvester.S, vis = id => getComputedStyle($(id)).display !== "none";
    const run = seconds => { for (let i = 0; i < seconds * 2; i++) stepHarvester(0.5); hSync(); render(); };
    const start = { ants: w.ants.length, maint: w.counts().maint, soil: w.soil };
    // the first burst: from ten minutes after sunrise
    let guard = 0; while (!w.ants.some(a => a.role === "maint" && a.state === S.CARRY) && guard++ < 400) run(5);
    hSaidMaint = ""; hNarrate();      // drawing may already have said it: let it be said again
    const early = { clock: w.clockText(), burst: w._burst, load: colony.ants.filter(v => !v.hidden && v.load).map(v => v.load).join(), carryingSeed: colony.ants.some(v => v.load && v.carrying), tip: $("tip").textContent,
      story: a3Story(w.ants.find(a => a.role === "maint" && a.state === S.CARRY), w), departures: w.today.departures };
    run(1500);
    const afterFirst = { soilOut: w.today.soilOut, litter: w.litter.filter(q => q.kind === "soil").length, far: Math.max(...w.litter.map(q => Math.hypot(q.x, q.y))) };
    // the middle of the morning: nobody carries anything out
    antTime(2 * 3600); hSync(); render(); const trips0 = w.today.maintTrips; run(600);
    const middle = { clock: w.clockText(), burst: w._burst, more: w.today.maintTrips - trips0, rubbish: w.rubbish, feels: hSense() };
    // the second burst: as the morning ends
    hSpeed = 60; guard = 0; while (!(w._burst === 2 && w.ants.some(a => a.role === "maint" && a.state === S.CARRY && a.load === "husk")) && guard++ < 2000) stepHarvester(5);
    hSpeed = 10; hSync(); render(); hSaidMaint = ""; hNarrate();
    const me = w.ants.find(a => a.role === "maint" && a.state === S.CARRY && a.load === "husk");
    const late = { clock: w.clockText(), tip: $("tip").textContent, story: a3Story(me, w), mine: (w.take(me), a3Story(me, w)), needle: A3_HARVESTER.home(me).label };
    w.release(me);
    $("v-nest").click();
    const nest = { label: $("nest").getAttribute("aria-label"), drawn: w.ants.filter(a => a.role === "maint").every(a => nestHits.some(h => h.id === a.id)) };
    $("v-ground").click();
    while (!w.today.over || w.ants.some(a => w.isOut(a))) stepHarvester(5);
    hSync(); render();
    const end = { clock: w.clockText(), husksOut: w.today.husksOut, made: w.today.husksMade, midden: w.midden, onMidden: w.litter.filter(q => q.kind === "husk" && Math.hypot(q.x - w.middenXY.x, q.y - w.middenXY.y) < 0.4).length,
      feels: hSense(), prompt: harvesterPrompt().includes("Nest maintenance workers keep the inside of the nest in repair"), known: hKnown().includes("Das & Gordon 2025") };
    setEngine("classic");
    return { start, early, afterFirst, middle, late, nest, end };`);
  assert(s.start.ants === 138 && s.start.maint === 12 && s.start.soil > 10, JSON.stringify(s.start));
  assert(s.early.burst === 1 && /soil/.test(s.early.load) && !s.early.carryingSeed && s.early.clock < "06:36", "soil should go out soon after sunrise: " + JSON.stringify(s.early));     // the page's colony is not seeded: a few foragers may be out already
  assert(/carrying out loose soil/.test(s.early.tip) && /Carrying loose soil out of the nest/.test(s.early.story), s.early.tip + " / " + s.early.story);
  assert(s.afterFirst.soilOut >= 10 && s.afterFirst.litter >= 10 && s.afterFirst.far < 0.2, "soil should lie a few centimeters from the entrance: " + JSON.stringify(s.afterFirst));
  assert(s.middle.burst === 0 && s.middle.more === 0 && s.middle.rubbish > 20, "nothing should be carried out in the middle of the morning: " + JSON.stringify({ ...s.middle, feels: 0 }));
  assert(/Nest maintenance: none are outside just now\. Waiting inside to be carried out: \d+ loads of rubbish/.test(s.middle.feels) && /60 are nest maintenance workers/.test(s.middle.feels), s.middle.feels);
  assert(/rubbish, mostly seed husks, out to the midden/.test(s.late.tip) && /Carrying seed husks to the midden/.test(s.late.story) && /You have a load of seed husks/.test(s.late.mine) && s.late.needle === "The way to the midden", JSON.stringify(s.late));
  assert(/(\d+) loads of rubbish and \d+ of soil wait to go out, with \d+ nest maintenance workers/.test(s.nest.label) && s.nest.drawn, JSON.stringify(s.nest));
  assert(s.end.husksOut > 0.45 * s.end.made && s.end.midden === s.end.husksOut && s.end.onMidden > 0.9 * Math.min(s.end.midden, 650), "most of the morning's rubbish should be on the midden: " + JSON.stringify({ ...s.end, feels: 0 }));
  assert(new RegExp("Carried out today: " + s.end.husksOut * 5 + " loads of rubbish").test(s.end.feels) && s.end.prompt && s.end.known, "Aunt Hillary should be told: " + s.end.feels.slice(0, 600));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `soil from ${s.early.clock}; ${s.end.husksOut} of the morning's ${s.end.made} loads of rubbish on the midden by ${s.end.clock}`;
});

await test("harvester ants: a pile of seeds kept up near the nest draws a nest maintenance worker out as a forager, and the page shows and says it", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); hSpeed = 10; hShowSpeed();
    const w = colony.world, S = Harvester.S, far = a => Math.hypot(a.x, a.y);
    const step = n => { for (let i = 0; i < n; i++) stepHarvester(0.5); };
    const start = { maint: w.count("maint"), feels: hSense() };
    // to the first foragers; then, as in Gordon's experiment, a pile is kept topped up where it will be found, just beyond the mound
    let guard = 0; while (w.today.firstForager === null && guard++ < 6000) step(1);
    let spot = null, piles = 0; guard = 0;
    while (!w.today.maintToForager && !w.today.over && guard++ < 30000) {
      step(1);
      if (!spot) { const a = w.ants.find(a => a.state === S.SEARCH && far(a) > 1 && far(a) < 2); if (a) spot = { x: a.x, y: a.y }; }
      if (spot && w.piles().reduce((n, q) => n + q.n, 0) < 15) { w.addPile(spot.x, spot.y, 45); piles++; }
    }
    hSync(); render();
    // the line of words: said once, when the first one goes (drawing may already have said it, so let it be said again)
    hSaidTurn = ""; const tips = []; for (let i = 0; i < 3; i++) { hNarrate(); tips.push($("tip").textContent); }
    const me = w.ants.find(a => a.was === "maint" && a.why === "food");
    const first = { clock: w.clockText(), piles, turned: w.today.maintToForager, tips, role: me && me.role, story: me && a3Story(me, w), events: w.events.map(e => e.text).join(" | ") };
    // out on the ground it carries a name: read what the map writes
    guard = 0; while (me && !w.isOut(me) && guard++ < 4000) step(1);
    const said = [], fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) { said.push(String(t)); return fill.call(this, t, ...rest); };
    hSync(); render();
    CanvasRenderingContext2D.prototype.fillText = fill;
    const out = { isOut: !!me && w.isOut(me), names: said.filter(t => /forager|patroller|maintenance/.test(t)).join(" | "), story: me && a3Story(me, w) };
    $("v-nest").click();
    const nest = $("nest").getAttribute("aria-label");
    $("v-ground").click();
    const end = { feels: hSense(), back: me ? w.changeTask(me, "maint", "test") : null, still: me && me.role, maint: w.count("maint"),
      prompt: harvesterPrompt().includes("My ants change task one way only"), known: hKnown().includes("joined in carrying the food home") };
    setEngine("classic");
    return { start, first, out, nest, end };`);
  assert(s.start.maint === 12 && /Changing task: nobody has changed task today\. Since I began, foragers that came from nest maintenance: 0; from patrolling: 0\./.test(s.start.feels), s.start.feels.slice(0, 900));
  assert(s.first.turned >= 1 && s.first.role === "forager" && s.first.piles >= 1, "a nest maintenance worker should have turned to foraging: " + JSON.stringify({ ...s.first, events: 0 }));
  assert(s.first.tips.some(t => /has gone out as a forager\. Meeting so many foragers coming in from the pile sent it/.test(t)), "the page should say so: " + s.first.tips.join(" / "));
  assert(/has gone out as a forager, to the pile of seeds/.test(s.first.events), s.first.events);
  assert(/Until this morning it was a nest maintenance worker\. Meeting so many foragers coming in from the pile sent it out/.test(s.first.story), s.first.story);
  assert(s.out.isOut && /new forager/.test(s.out.names) && /Until this morning it was a nest maintenance worker/.test(s.out.story), "out on the map it should be named a new forager: " + JSON.stringify(s.out));
  assert(/Became foragers today: [1-9]\d* from nest maintenance and \d+ from patrolling\./.test(s.nest), s.nest);
  assert(/Changing task: became foragers today, drawn out by meeting foragers who came in from a pile of seeds: [1-9]\d* from nest maintenance and \d+ from patrolling/.test(s.end.feels) && /No forager has gone back to another task/.test(s.end.feels), s.end.feels.slice(0, 1200));
  assert(s.end.back === false && s.end.still === "forager", "a forager should never go back");
  assert(s.end.maint < 12, "its place in nest maintenance stays empty until the next sunrise: " + s.end.maint);
  assert(s.end.prompt && s.end.known, "Aunt Hillary should be told how ants change task");
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `the first went at ${s.first.clock}, after ${s.first.piles} ${s.first.piles === 1 ? "pile" : "piles"}`;
});

await test("harvester ants: intruders, debris and rain disturb the colony, and the page shows and says it", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); hSpeed = 10; hShowSpeed();
    const w = colony.world, S = Harvester.S, vis = id => getComputedStyle($(id)).display !== "none";
    const step = n => { for (let i = 0; i < n; i++) stepHarvester(0.5); };
    const written = () => { const said = [], fill = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) { said.push(String(t)); return fill.call(this, t, ...rest); }; hSync(); render(); CanvasRenderingContext2D.prototype.fillText = fill; return said.join(" | "); };
    const shown = vis("d-debris") && vis("d-intruders") && vis("d-rain");
    // before sunrise nobody would come out to intruders, so the page does not put them down
    $("d-intruders").click(); const early = { n: w.intruders.length, tip: $("tip").textContent };
    // intruders, as the first mound patrollers come out
    let guard = 0; while (!w.today.nmpOut && guard++ < 4000) step(1);
    $("d-intruders").click(); const put = { n: w.intruders.length, tip: $("tip").textContent };
    step(20); const names = written(), danger = hSense();
    const t0 = w.time; guard = 0; while (w.intruders.length && guard++ < 9000) step(1);
    hSync(); render(); hSaidAlarm = ""; hNarrate();
    const turned = w.ants.find(a => a.why === "alarm");
    const after = { gone: !w.intruders.length, minutes: Math.round((w.time - t0) / 60), turned: w.today.maintToPatrol, tip: $("tip").textContent, story: turned ? a3Story(turned, w) : "", feels: hSense(), foragers: w.count("forager") };
    // debris, once foraging has begun
    guard = 0; while (w.today.firstForager === null && guard++ < 6000) step(1);
    $("d-debris").click(); const debris = { lying: w.debris.length, tip: $("tip").textContent };
    guard = 0; while (!w.ants.some(a => a.load === "stick" && w.isOut(a)) && guard++ < 6000) step(1);
    const carrier = w.ants.find(a => a.load === "stick"); hSync();
    debris.story = carrier ? a3Story(carrier, w) : ""; debris.role = carrier && carrier.role; debris.inJaws = colony.ants.some(v => !v.hidden && v.load === "stick");
    guard = 0; while (!w.today.extraSaid && guard++ < 4000) step(1);
    hSync(); render(); hSaidExtra = ""; hNarrate(); debris.extraTip = $("tip").textContent;
    guard = 0; while (w.debris.some(q => q.at !== 2) && !w.today.over && guard++ < 20000) step(1);
    debris.moved = w.today.debrisOut; debris.extras = w.today.extras; debris.far = Math.min(...w.debris.map(q => Math.hypot(q.x, q.y))); debris.feels = hSense(); debris.changed = w.changes.filter(c => c.why !== "alarm").length;
    // rain
    $("d-rain").click(); const rain = { silt: w.silt, tip: $("tip").textContent };
    $("v-nest").click(); rain.nest = $("nest").getAttribute("aria-label"); $("v-ground").click();
    rain.feels = hSense();
    const told = harvesterPrompt().includes("When the Anteater dumps debris by my entrance") && hKnown().includes("Gordon 1987");
    setEngine("classic");
    return { shown, early, put, names, danger, after, debris, rain, told };`);
  assert(s.shown, "the three buttons should be there for harvester ants");
  assert(s.early.n === 0 && /Try in the morning/.test(s.early.tip), "before sunrise: " + JSON.stringify(s.early));
  assert(s.put.n === 2 && /Ants of another species are on the mound/.test(s.put.tip), JSON.stringify(s.put));
  assert(/intruder/.test(s.names) && /Danger: ants of another species are on my nest mound, 10 of them/.test(s.danger), "the map and Aunt Hillary should name them: " + s.names);
  assert(s.after.gone && s.after.minutes < 60 && s.after.foragers === 120, "they should be chased off within the hour, and no forager should change task: " + JSON.stringify({ ...s.after, feels: 0 }));
  if (s.after.turned) assert(/went out to patrol/.test(s.after.story) && /has gone out as a patroller/.test(s.after.tip) && /nest maintenance workers that became patrollers today: [1-9]/.test(s.after.feels), s.after.story + " / " + s.after.tip);
  assert(s.debris.lying === 40 && /Debris lies by the nest entrance/.test(s.debris.tip), JSON.stringify({ ...s.debris, feels: 0 }));
  assert(s.debris.role === "maint" && s.debris.inJaws && /Carrying a piece of debris to the edge of the mound/.test(s.debris.story), "a nest maintenance worker should carry it: " + s.debris.story);
  assert(s.debris.extras >= 1 && /More ants have come up from inside the nest to help/.test(s.debris.extraTip), "extra workers should come up, and the page say so: " + s.debris.extraTip);
  assert(s.debris.moved === 40 && s.debris.far > 0.4 && s.debris.changed === 0, "all of it should end at the mound's edge, with nobody changing task: " + JSON.stringify({ ...s.debris, feels: 0 }));
  assert(/Debris: the Anteater dumped debris by my entrance\. Pieces still lying there: 0\. Carried to the edge of my mound today: 200\./.test(s.debris.feels) && /Extra help: \d+ more of my ants have come up/.test(s.debris.feels), s.debris.feels.slice(0, 1500));
  const soil = +(/and (\d+) of soil wait to go out/.exec(s.rain.nest) || [])[1];
  assert(s.rain.silt === 2350 && /Rain has washed silt into the nest/.test(s.rain.tip) && soil >= 2350, "rain: " + JSON.stringify({ silt: s.rain.silt, tip: s.rain.tip, soil }));
  assert(/Rain: silt was washed into my nest\. Loads still to carry out: \d+/.test(s.rain.feels), s.rain.feels.slice(0, 1500));
  assert(s.told, "Aunt Hillary should be told about the three disturbances");
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `intruders gone in ${s.after.minutes} min, ${s.after.turned} turned to patrolling; debris moved with ${s.debris.extras} extra workers`;
});

await test("harvester ants: meetings are drawn on the map and in the nest, a touch of antennae says what it tells, and the lab can change the rules that are guesses", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); hSpeed = 10; hShowSpeed();
    const w = colony.world, S = Harvester.S;
    const step = n => { for (let i = 0; i < n; i++) { stepHarvester(0.5); netFrame(); } };
    const written = () => { const said = [], fill = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) { said.push(String(t)); return fill.call(this, t, ...rest); }; hSync(); render(); nestFrame(); CanvasRenderingContext2D.prototype.fillText = fill; return said.join(" | "); };
    step(10); const before = { watch: w.watch, met: w.met, box: getComputedStyle($("c-meet").parentElement).display !== "none" };
    paused = false; $("c-meet").click(); paused = true; const tip = $("tip").textContent;
    let guard = 0; while (w.clock < 6.9 * 3600 && guard++ < 9000) step(1);
    hSync(); render();
    const ink = (() => { const d = netC.getContext("2d").getImageData(0, 0, netC.width, netC.height).data; let n = 0, red = 0, blue = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { n++; if (d[i] > 180 && d[i + 2] < 90) red++; else if (d[i + 2] > 130 && d[i] < 90) blue++; } return { n, red, blue }; })();
    const on = { watch: w.watch, met: w.met, inside: w.meetings.filter(m => m.inside).length, outside: w.meetings.filter(m => !m.inside).length, ink };
    $("v-nest").click(); const nestWords = written(); $("v-ground").click();
    // what a touch tells
    const f = w.ants.find(a => a.role === "forager" && w.isOut(a) && !a.carrying), m = w.ants.find(a => a.role === "maint"), me = w.ants.find(a => a.role === "forager" && a !== f);
    const touch = { forager: a3TouchWords({ manual: true }, f), seed: a3TouchWords({ manual: false }, { role: "forager", carrying: true }), maint: a3TouchWords({ manual: true }, m), stranger: a3TouchWords({ manual: true }, { x: 0, y: 0 }) };
    me.metT = -5; ant3d.metFor = me.id; ant3d.metT = me.metT; ant3d.metShown = -1e9;
    const quiet = A3_HARVESTER.touch(me); w._met(me, m, 0, 0, true); const told = A3_HARVESTER.touch(me), again = A3_HARVESTER.touch(me);
    // Paths: the same traces, each ant in a color of its own
    paused = false; $("c-paths").click(); paused = true; const pathsTip = $("tip").textContent; step(240); hSync(); render();
    const hues = (() => { const d = netP.getContext("2d").getImageData(0, 0, netP.width, netP.height).data, seen = new Set(); let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 120) { n++; const r = d[i], g2 = d[i + 1], b = d[i + 2], mx = Math.max(r, g2, b), mn = Math.min(r, g2, b); if (mx - mn > 60) seen.add(Math.round((mx === r ? (g2 - b) / (mx - mn) : mx === g2 ? 2 + (b - r) / (mx - mn) : 4 + (r - g2) / (mx - mn)) * 2)); }
      return { n, hues: seen.size }; })();
    $("c-paths").click();
    $("c-meet").click(); step(2); const off = { watch: w.watch };
    hSpeed = 300; hShowSpeed(); $("c-meet").click(); const fastTip = $("tip").textContent, slowed = hSpeed; $("c-meet").click(); hSpeed = 10; hShowSpeed();
    // the guides, and the lab
    const prompt = harvesterPrompt(), link = linkCites("as a nerve cell does (Gordon 2014, TED talk), and (Deisboeck &amp; Couzin 2009)");
    const lab = { params: H_LAB_PARAMS.filter(p => ["maintDamps", "alarmedReturn", "disturb"].includes(p.id)).map(p => p.id + ":" + (p.options ? p.options.join("/") : p.min + "-" + p.max) + ":" + p.def).join(" "),
      measures: H_LAB_MEASURES.map(q => q.id).join(), ideas: H_LAB_IDEAS.filter(q => ["maintDamps", "alarmedReturn", "disturb"].includes(q.a)).length, rules: /Two of the rules are guesses that the student can change/.test(H_LAB_RULES) && /Gordon likens a waiting forager to a nerve cell/.test(H_LAB_RULES) };
    setEngine("classic");
    return { before, tip, on, nestWords, touch, quiet, told, again, off, fastTip, pathsTip, hues, comparisons: /A colony is like a brain/.test(prompt) && /A swarm may be like a tumor/.test(prompt), link, lab };`);
  assert(s.before.box && !s.before.watch && s.before.met === 0, "nothing should be counted until it is asked for: " + JSON.stringify(s.before));
  assert(/Each line is one ant's path\. Blue: it has met few ants lately\. Red: many/.test(s.tip), s.tip);
  assert(s.on.watch && s.on.met > 100 && s.on.inside > s.on.outside && s.on.outside >= 1, "meetings should be counted, most of them in the entrance chamber: " + JSON.stringify(s.on));
  assert(s.on.ink.n > 3000 && s.on.ink.red > 50 && s.on.ink.blue > 50, "paths should be drawn, from blue to red: " + JSON.stringify(s.on.ink));
  assert(/each ant in its own color/.test(s.pathsTip) && s.hues.n > 3000 && s.hues.hues >= 9, "Paths should draw each ant's trace in a color of its own: " + JSON.stringify(s.hues));
  assert(/meetings in the last minute \d+/.test(s.nestWords), "the nest picture should count meetings: " + s.nestWords.slice(0, 600));
  assert(/^Antennae touch\. By the wax on its skin, that one works out in the open: a forager or a patroller\. They smell alike\.$/.test(s.touch.forager) && /^It touched antennae with another ant\..*It has a seed, so it is a forager\.$/.test(s.touch.seed), JSON.stringify(s.touch));
  assert(/works mostly inside: a nest maintenance worker/.test(s.touch.maint) && /does not smell of the colony: it is not a nestmate/.test(s.touch.stranger), JSON.stringify(s.touch));
  assert(s.quiet === null && /a nest maintenance worker/.test(s.told || "") && s.again === null, "a new meeting should be told once: " + JSON.stringify([s.quiet, s.told, s.again]));
  assert(!s.off.watch && /the clock has been slowed to a minute each second/.test(s.fastTip), "switched off, nothing is counted; and ticked in colony time, the clock is slowed and the page says so: " + s.fastTip);
  assert(s.comparisons && /href="https:\/\/www\.ted\.com\/talks\/deborah_gordon_what_ants_teach_us/.test(s.link) && /href="https:\/\/doi\.org\/10\.1002\/bies\.200800084"/.test(s.link), "the guides should have the two comparisons, with links: " + s.link);
  assert(s.lab.params === "disturb:none/debris/intruders/rain:none alarmedReturn:no/yes:no maintDamps:0-2:0.25" && /rubbish,changed/.test(s.lab.measures) && s.lab.ideas === 3 && s.lab.rules, JSON.stringify(s.lab));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `${s.on.met} meetings by 6:54, ${s.on.inside} of the latest ${s.on.inside + s.on.outside} in the entrance chamber`;
});

await test("harvester ants: Every ant shows the whole outside workforce, which forages by the same meetings rule; the lab can set the size and the rule", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); hSpeed = 10; hShowSpeed();
    const pressed = () => $("z-five").getAttribute("aria-pressed") + "/" + $("z-all").getAttribute("aria-pressed");
    hSync(); render(); showPopulation();
    const before = { ants: colony.world.ants.length, pressed: pressed(), rule: colony.world.p.leaveRule, each: $("h-each").textContent, eachSeen: $("h-each").offsetParent !== null, eachTip: $("h-each").title, hud: $("hud-ants").textContent, slider: $("o-ants").textContent };
    $("z-all").click(); showPopulation();
    const w = colony.world, step = n => { for (let i = 0; i < n; i++) stepHarvester(0.5); };
    const big = { ants: w.ants.length, foragers: w.count("forager"), standIn: w.p.standIn, rule: w.p.leaveRule, pressed: pressed(), tip: $("tip").textContent, slider: $("n-ants").max, shown: $("o-ants").textContent, maxa: A3.MAXA };
    let guard = 0; while (w.clock < 6.75 * 3600 && guard++ < 6000) step(1);
    hSync(); render();
    const seeds0 = w.seeds.length; hDrop({ x: colony.W / 2 + 160, y: colony.H / 2 }, 45);
    const run1 = { each: $("h-each").textContent, eachSeen: $("h-each").offsetParent !== null, hud: $("hud-ants").textContent, clock: w.clockText(), departures: w.today.departures, out: w.ants.filter(a => w.isOut(a)).length, drawn: colony.ants.filter(v => !v.hidden).length, pile: w.seeds.length - seeds0,
      feels: hSense().split("\\n").find(l => l.startsWith("Ants:")), prompt: !/leave by the rule measured in the field/.test(harvesterPrompt()) && /every ant that works outside is shown/.test(harvesterPrompt()),
      story: a3Story(w.ants.find(a => a.role === "forager" && a.state === Harvester.S.CHAMBER) || { role: "forager", state: Harvester.S.CHAMBER, e: 0 }, w) };
    // the rate rule is no longer what Every ant starts with, but a colony given it still says so
    colony = colonies.harvester = makeHarvester(7, { standIn: 1, leaveRule: "rate" });
    const byRate = { prompt: /leave by the rule measured in the field/.test(harvesterPrompt()), story: a3Story({ role: "forager", state: Harvester.S.CHAMBER, e: 0 }, colony.world) };
    $("b-clear").click(); const kept = { ants: colony.world.ants.length, standIn: colony.world.p.standIn, rule: colony.world.p.leaveRule };
    $("z-five").click(); showPopulation(); const back = { ants: colony.world.ants.length, pressed: pressed(), slider: $("n-ants").max, rule: colony.world.p.leaveRule };
    // the lab: a starter question that holds two settings at other than the usual
    location.hash = "#science"; await new Promise(r => setTimeout(r, 100)); $("sk-harvester").click();
    const chip = [...$("s-ideas").children].find(b => /Is a bigger colony steadier/.test(b.textContent)); chip.click();
    const lab = { a: $("s-a").value, av: $("s-a-values").value, standIn: $("f-standIn").value, rule: $("f-leaveRule").value, reps: $("s-reps").value, measure: $("s-measure").value };
    $("sk-classic").click(); location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    setEngine("classic"); showPopulation();
    return { before, big, run1, byRate, kept, back, lab, classicSlider: $("n-ants").max };`);
  assert(s.before.ants === 138 && s.before.pressed === "true/false" && s.before.rule === "meetings", JSON.stringify(s.before));
  assert(s.before.each === "each ant drawn stands for 5" && s.before.eachSeen && /counts real ants and real seeds/.test(s.before.eachTip) && s.before.hud === "690" && s.before.slider === "690", "with one ant for five the readouts count real ants, and a note says so: " + JSON.stringify(s.before));
  assert(s.run1.each === "" && !s.run1.eachSeen && s.run1.hud === "690", "with every ant shown there is no such note: " + JSON.stringify({ ...s.run1, feels: 0, story: 0 }));
  assert(s.big.ants === 690 && s.big.foragers === 600 && s.big.standIn === 1 && s.big.rule === "meetings" && s.big.pressed === "false/true" && s.big.slider === "800" && s.big.shown === "690" && s.big.maxa >= 700, JSON.stringify(s.big));
  assert(/every ant that works outside shown: about 700/.test(s.big.tip), s.big.tip);
  assert(s.run1.departures > 150 && s.run1.out > 100 && s.run1.drawn === s.run1.out && s.run1.pile === 45, "it should be foraging by 6:45, and a pile should be the same 45 seeds drawn, each standing for five: " + JSON.stringify({ ...s.run1, feels: 0, story: 0 }));
  assert(/^Ants: 690 of my ants work outside\. Every one of them is drawn on the page\./.test(s.run1.feels) && s.run1.prompt && /It goes out when it has met 2 ants coming in from outside|has an even chance of sending it out again/.test(s.run1.story), s.run1.feels + " / " + s.run1.story);
  assert(s.byRate.prompt && /the likelier it is to be the next to go/.test(s.byRate.story), "a colony given the rate rule should say so: " + JSON.stringify(s.byRate));
  assert(s.kept.ants === 690 && s.kept.standIn === 1 && s.kept.rule === "meetings", "New ground should keep the size chosen: " + JSON.stringify(s.kept));
  assert(s.back.ants === 138 && s.back.pressed === "true/false" && s.back.slider === "160" && s.back.rule === "meetings" && s.classicSlider === "160", JSON.stringify(s.back));
  assert(s.lab.a === "foragers" && s.lab.standIn === "1" && s.lab.rule === "meetings" && s.lab.av === "100, 200, 400, 600" && s.lab.reps === "6" && s.lab.measure === "trips", JSON.stringify(s.lab));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `690 ants; ${s.run1.departures} foragers had left by ${s.run1.clock}, ${s.run1.out} ants out`;
});

// ---------- be an ant: the view from the ground, in 3D (needs to be online, for three.js, and WebGL) ----------
await test("be an ant: choose one on the map, go down beside it in 3D, and Aunt Hillary can't be spoken to meanwhile", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400);
    const sl = $("n-htime"); sl.value = sl.max; sl.dispatchEvent(new Event("input"));      // a day each second: too fast to be an ant
    $("b-be").click(); render();
    const shown = id => getComputedStyle($(id)).display !== "none";
    const choosing = { on: ant3d.choosing, bar: shown("a-choose"), toolbar: getComputedStyle(document.querySelector(".toolbar")).display, scene: shown("scene3d") };
    // tap an ant on the map (one well away from the nest: in its mouth there is nothing to see but the dark)
    const pickMe = colony.world.ants.find(a => a.state === Harvester.S.SEARCH && Math.hypot(a.x, a.y) > 0.3), map = $("world"), r = map.getBoundingClientRect(), crumbs0 = colony.world.seeds.length;
    for (const t of ["pointerdown", "pointerup"]) map.dispatchEvent(new PointerEvent(t, { clientX: r.left + hX(pickMe.x), clientY: r.top + hY(pickMe.y), pointerType: "mouse", pointerId: 1, bubbles: true }));
    const picked = { on: ant3d.on, id: ant3d.id === pickMe.id, noDrop: colony.world.seeds.length === crumbs0, speed: hSpeed, clock: hClockSpeed() };
    await ant3d.loading;
    for (let i = 0; i < 20; i++) { hFrame(1 / 30); a3Frame(1 / 30); }
    const view = { ready: ant3d.ready, look: ant3d.look(), scene: shown("scene3d"), bar: shown("antbar"), toolbar: getComputedStyle(document.querySelector(".toolbar")).display, story: $("a-story").textContent, hint: $("a-hint").textContent, kind: colony.world.clockKind };
    const locked = { box: gQ.disabled, send: gSend.disabled, words: gQ.placeholder, note: [...document.querySelectorAll("#g-log .note")].at(-1).textContent, said: await speak("Hello?") };
    $("a-eyes").click(); for (let i = 0; i < 5; i++) a3Frame(1 / 30);
    const eyes = { pressed: $("a-eyes").getAttribute("aria-pressed"), look: ant3d.look() };
    // if the ant is eaten, you are sent back to choose another
    colony.world.lick(pickMe.x, pickMe.y, 0.05); a3Frame(1 / 30);
    const eaten = { choosing: ant3d.choosing, on: ant3d.on, toast: $("a-toast").textContent };
    $("a-cancel").click();
    const back = { on: ant3d.on, choosing: ant3d.choosing, scene: shown("scene3d"), toolbar: getComputedStyle(document.querySelector(".toolbar")).display, box: gQ.disabled, send: gSend.disabled };
    setEngine("classic");
    return { choosing, picked, view, locked, eyes, eaten, back };`);
  assert(s.choosing.on && s.choosing.bar && s.choosing.toolbar === "none" && !s.choosing.scene, JSON.stringify(s.choosing));
  assert(s.picked.on && s.picked.id && s.picked.noDrop && s.picked.speed === 2 && s.picked.clock === 2, "tapping an ant should open the view beside it, at twice real time: " + JSON.stringify(s.picked));
  assert(s.view.ready && s.view.scene && s.view.bar && s.view.toolbar === "none" && s.view.kind === "ant", JSON.stringify(s.view));
  assert(s.view.look.colors > 25 && s.view.look.drawn > 50, "the 3D picture should show ground, sky and ants: " + JSON.stringify(s.view.look));
  assert(/Searching for a seed|Gripping a seed|Carrying its one seed/.test(s.view.story) && /Drag to look around/.test(s.view.hint), s.view.story + " / " + s.view.hint);
  assert(s.locked.box && s.locked.send && /Go back to the map/.test(s.locked.words) && /One ant cannot talk with the whole colony/.test(s.locked.note) && s.locked.said === null, JSON.stringify(s.locked));
  assert(s.eyes.pressed === "true" && s.eyes.look.colors > 15, JSON.stringify(s.eyes));
  assert(s.eaten.choosing && !s.eaten.on && /That ant is gone/.test(s.eaten.toast), JSON.stringify(s.eaten));
  assert(!s.back.on && !s.back.choosing && !s.back.scene && s.back.toolbar !== "none" && !s.back.box && !s.back.send, JSON.stringify(s.back));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `${s.view.look.drawn} ants drawn, ${s.view.look.colors} shades in the picture`;
});

await test("be an ant, harvester ants: the ants near the camera are drawn close up, from measured workers, and those far off stay simple", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400);
    const me = colony.world.ants.find(a => a.state === Harvester.S.SEARCH && Math.hypot(a.x, a.y) < 3);
    await a3Open(me.id); await ant3d.loading;
    const G = ant3d.gl, frames = n => { for (let i = 0; i < n; i++) { hFrame(1 / 30); a3Frame(1 / 30); } };
    frames(10);
    const near = { drawn: G.hiDrawn, counts: [G.hi.head.count, G.hi.trunk.count, G.hi.gaster.count], limbs: G.hi.limbs.count, joints: G.hi.joints.count, triangles: G.hi.triangles, look: ant3d.look() };
    Object.assign(ant3d.cam, { fDist: 400, fPitch: 1 }); frames(10);
    const far = { drawn: G.hiDrawn, look: ant3d.look() };
    $("a-eyes").click(); frames(6);
    const eyes = { drawn: G.hiDrawn, look: ant3d.look() };
    $("a-map").click(); setEngine("classic");
    return { near, far, eyes, most: A3.HI };`);
  assert(s.near.drawn >= 1 && s.near.drawn <= s.most && s.near.counts.every(n => n === s.near.drawn) && s.near.limbs >= 22 * s.near.drawn && s.near.joints >= 12 * s.near.drawn, "the ant followed, and any near it, should be drawn close up, legs and all: " + JSON.stringify(s.near));
  assert(s.near.triangles > 3000 && s.near.triangles < 8000, "a close-up ant should cost thousands of triangles, not tens of thousands: " + s.near.triangles);
  assert(s.far.drawn <= 2 && s.far.look.drawn > 50, "from far off only the ant followed should be drawn close up: " + JSON.stringify(s.far));
  assert(s.eyes.drawn >= 1 && s.eyes.look.tips?.length === 2, "through its eyes its antennae should still be in the picture: " + JSON.stringify(s.eyes));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `${s.near.drawn} drawn close up at ${s.near.triangles} triangles each; ${s.far.drawn} from far off`;
});

await test("be an ant: steer a forager to a seed and home, then wait in the entrance chamber like any other", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400); hSpeed = 10; hShowSpeed();
    const w = colony.world, S = Harvester.S, me = w.ants.find(a => a.state === S.SEARCH && Math.hypot(a.x, a.y) < 3);
    await a3Open(me.id);
    $("a-steer").click();
    const taken = { manual: me.manual, steer: ant3d.steer, clock: hClockSpeed(), pressed: $("a-steer").getAttribute("aria-pressed"), pad: getComputedStyle($("a-pad")).display, story: $("a-story").textContent || (a3Frame(0), $("a-story").textContent) };
    const key = (type, code) => $("scene3d").dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    // nothing pressed: it stands still. W walks at the ant's own speed; A turns left.
    const at = () => ({ x: me.x, y: me.y, h: me.h });
    let p0 = at(); for (let i = 0; i < 30; i++) hFrame(1 / 30); const still = Math.hypot(me.x - p0.x, me.y - p0.y);
    key("keydown", "KeyW"); p0 = at(); for (let i = 0; i < 60; i++) hFrame(1 / 30); key("keyup", "KeyW");
    const walked = { far: Math.hypot(me.x - p0.x, me.y - p0.y), along: (me.x - p0.x) * Math.cos(p0.h) + (me.y - p0.y) * Math.sin(p0.h), want: 2 * hClockSpeed() * w.p.speed * me.pace, grabbed: me.state === S.PICK || me.carrying };
    key("keydown", "ArrowLeft"); p0 = at(); for (let i = 0; i < 15; i++) hFrame(1 / 30); key("keyup", "ArrowLeft");
    const turned = Math.atan2(Math.sin(me.h - p0.h), Math.cos(me.h - p0.h));
    // steer as a child would: turn toward the goal, walk when facing it
    const drive = (goal, done, most) => { let n = 0;
      while (!done() && n++ < most) { const g = goal(), d = Math.atan2(Math.sin(Math.atan2(g.y - me.y, g.x - me.x) - me.h), Math.cos(Math.atan2(g.y - me.y, g.x - me.x) - me.h));
        ant3d.keys = { a: d > 0.08, d: d < -0.08, w: Math.abs(d) < 0.6 }; hFrame(1 / 30); if (n % 15 === 0) a3Frame(0.5); }
      ant3d.keys = {}; a3Frame(0); return n; };
    const nearest = () => w.seeds.reduce((b, q) => Math.hypot(q.x - me.x, q.y - me.y) < Math.hypot(b.x - me.x, b.y - me.y) ? q : b);
    const home0 = w.delivered, trips0 = w.trips.filter(t => t.id === me.id).length;
    drive(nearest, () => me.carrying, 6000);
    const seed = { carrying: me.carrying, story: $("a-story").textContent, needle: getComputedStyle($("a-home")).display, far: $("a-far").textContent, shown: colony.ants.filter(v => !v.hidden && v.carrying).length };
    const frames = drive(() => ({ x: 0, y: 0 }), () => !w.isOut(me), 20000);
    nestFrame();
    const inNest = { out: w.isOut(me), story: $("a-story").textContent, needle: getComputedStyle($("a-home")).display, clock: hClockSpeed(), nest: getComputedStyle($("nest")).display, drawn: nestHits.some(h => h.id === me.id), hint: $("a-hint").textContent, view: viewNow() };
    for (let i = 0; i < 400 && me.state !== S.UNLOAD && me.state !== S.CHAMBER; i++) hFrame(1 / 30);
    a3Frame(0); const unloading = $("a-story").textContent, mine = w.trips.filter(t => t.id === me.id).length - trips0;
    hSpeed = 60; for (let i = 0; i < 3000 && !w.isOut(me); i++) hFrame(1 / 30);       // waiting for meetings, with the clock run up
    a3Frame(0); nestFrame();
    const again = { out: w.isOut(me), manual: me.manual, near: Math.hypot(me.x, me.y), clock: hClockSpeed(), nest: getComputedStyle($("nest")).display, hint: $("a-hint").textContent };
    $("a-map").click();
    const done = { manual: me.manual, on: ant3d.on, box: gQ.disabled };
    setEngine("classic");
    return { taken, still, walked, turned, seed, frames, inNest, unloading, mine, again, done };`);
  assert(s.taken.manual && s.taken.steer && s.taken.clock === 2 &&s.taken.pressed === "true" && s.taken.pad !== "none", JSON.stringify(s.taken));
  assert(s.still === 0, "with nothing pressed the ant should stand still, but it moved " + s.still);
  assert(s.walked.grabbed || (Math.abs(s.walked.far - s.walked.want) < s.walked.want * 0.12 && s.walked.along > s.walked.far * 0.98), "W should walk straight ahead at the ant's own speed: " + JSON.stringify(s.walked));
  assert(s.turned > 0.25 && s.turned < 1.5, "the left arrow should turn it left, about 1.2 radians in half a second: " + s.turned);
  assert(s.seed.carrying && /You have a seed, and one is all you can carry/.test(s.seed.story) && s.seed.needle !== "none" && /about \d|right here/.test(s.seed.far), JSON.stringify(s.seed));
  assert(!s.inNest.out && /tunnel|putting your seed down|waiting in the entrance chamber/.test(s.inNest.story) && s.inNest.needle === "none", JSON.stringify(s.inNest));
  assert(s.inNest.nest !== "none" && s.inNest.drawn && /underground/.test(s.inNest.hint) && s.inNest.view === "ant", "underground, the nest cut open should stand in for the 3D picture: " + JSON.stringify(s.inNest));
  assert(/putting your seed down|waiting in the entrance chamber/.test(s.unloading) && s.mine === 1, `in the nest: "${s.unloading}", trips counted ${s.mine}`);
  assert(s.again.out && s.again.manual && s.again.near < 0.06 && s.again.clock === 4 && s.again.nest === "none" && /W or the up arrow/.test(s.again.hint), "after its meetings it should come out, still in hand, and the 3D picture come back: " + JSON.stringify(s.again));
  assert(!s.done.manual && !s.done.on && !s.done.box, JSON.stringify(s.done));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `walked ${Math.round(s.walked.far * 100)} cm in two seconds at twice real time; home in ${Math.round(s.frames / 30)} s`;
});

await test("be an ant, stones: ants left to themselves are drawn going round them, the one you steer climbs over, slower uphill, and the ant's surfaces face outward", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400); const w = colony.world, S = Harvester.S, me = w.ants.find(a => a.state === S.SEARCH);
    await a3Open(me.id); await ant3d.loading; paused = true;
    const G = ant3d.gl, step = () => { a3Input(); hFrame(1 / 60); a3Frame(1 / 60); };
    const inside = (x, z) => { const q = a3InWay(x, z); return !!q && Math.hypot(x - q.x, z - q.z) < q.R - 0.25; };
    // left to themselves, near the camera: the colony's own places against where the ants are drawn
    hSpeed = 4; paused = false; let colonyIn = 0, drawnIn = 0, places = 0, leap = 0; const last = new Map();
    for (let f = 0; f < 240; f++) { step(); const cam = G.camera.position;
      for (const a of w.ants) { if (!w.isOut(a) || Math.hypot(a.x * 100 - cam.x, -a.y * 100 - cam.z) > 160) continue; const p = G.place(a); if (!p) continue; places++;
        if (inside(a.x * 100, -a.y * 100)) colonyIn++; if (inside(p.x, p.z)) drawnIn++;
        const l = last.get(a.id); if (l && l[2] === f - 1) leap = Math.max(leap, Math.hypot(p.x - l[0], p.z - l[1])); last.set(a.id, [p.x, p.z, f]); } }
    // steered straight over a stone with nothing else near it
    const alone = a3Rocks.open.filter(q => !q.off && q.up > 0.45 && Math.abs(q.x) < 500 && Math.abs(q.z) < 290 && !a3Rocks.open.some(o => o !== q && o.up > 0.2 && Math.abs(o.z - q.z) < o.R && Math.abs(o.x - q.x) < q.R + 2 + o.R)).sort((p, q) => q.up - p.up), q = alone[0];
    a3Follow(me.id); a3Steer(true); hSpeed = 1;
    me.x = (q.x - q.R - 1.2) / 100; me.y = -q.z / 100; me.h = 0; me.state = S.SEARCH; me.carrying = false; me.searchT0 = w.time; ant3d.keys = {}; step(); ant3d.keys = { w: true };
    let t = 0, high = 0, up = 0, down = 0, slowest = 1; const said = new Set();
    while (t < 25 && me.x * 100 < q.x + q.R + 1.2) { me.h = 0; step(); t += 1 / 60; const p = G.place(me); high = Math.max(high, p.g - a3Ground(p.x, p.z)); up = Math.max(up, p.pitch); down = Math.min(down, p.pitch); slowest = Math.min(slowest, me.inFwd); if (ant3d.rock) said.add($("a-story").textContent); }
    ant3d.keys = {};
    // a closed surface that faces outward holds a positive volume; one that faces inward, a negative one
    const volume = g => { const p = g.attributes.position.array, ix = g.index ? g.index.array : Array.from({ length: p.length / 3 }, (_, i) => i); let v = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return v / 6; };
    const out = { places, colonyIn, drawnIn, leap, stone: q.up, high, up: up * 57.3, down: down * 57.3, slowest, over: ant3d.lastRock, said: [...said], toast: $("a-toast").textContent, volumes: ["head", "trunk", "gaster"].map(k => volume(G.hi[k].geometry)) };
    a3Close(); return out;`);
  assert(s.places > 500 && s.drawnIn <= s.colonyIn && s.drawnIn < s.places * 0.002, "ants left to themselves should be drawn going round tall stones: " + JSON.stringify(s));
  assert(s.leap < 1, "no ant should jump on its way round: " + JSON.stringify(s));
  assert(Math.abs(s.high - s.stone) < 0.15 && s.up > 25 && s.down < -25 && s.slowest < 0.6, "the steered ant should climb the stone, tilt with it and slow down: " + JSON.stringify(s));
  assert(s.over && s.said.some(x => /climbing a stone/.test(x)) && s.said.some(x => /up on the stone/.test(x)) && /Over the stone/.test(s.toast), "and the page should say so: " + JSON.stringify(s));
  assert(s.volumes.every(v => v > 0), "the close-up ant's surfaces should face outward: " + JSON.stringify(s.volumes));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `a ${Math.round(s.stone * 10)} mm stone: ${s.over.over.toFixed(1)} s over, about ${s.over.round.toFixed(1)} s round; ${s.colonyIn} of ${s.places} places were in a stone, ${s.drawnIn} drawn there`;
});

await test("be an ant, grass: ants left to themselves are drawn going round a bunch, the one you steer slips between solid stems, a blade between you and the ant keeps its width, and thick grass stands where the ground ends", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400); const w = colony.world, S = Harvester.S, me = w.ants.find(a => a.state === S.SEARCH);
    await a3Open(me.id); await ant3d.loading; paused = true; a3Frame(0);
    const G = ant3d.gl, render = G.world.render, step = () => { a3Input(); hFrame(1 / 60); a3Frame(1 / 60); }; G.world.render = () => {};      // the picture itself is not needed until the end
    const L = a3Lie, T = a3Grass.tufts, solid = T.filter(t => t.stems), deep = () => a3Lap({ x: me.x * 100, z: -me.y * 100 }, me.h);
    const out = { ex: L.ex, ez: L.ez, lx: w.w * 50 - 10, ly: w.h * 50 - 10, solid: solid.length, onMound: solid.filter(t => Math.hypot(t.x, t.z) < 90).length, drawn: G.world.grass.reduce((k, m) => k + m.count, 0) };
    // every place along the edge of the ground has thick grass close behind it, and none of that grass is on the ground
    const behind = T.filter(t => !t.stems); out.gap = 0;
    for (let u = -1; u <= 1; u += 0.02) for (const [x, z] of [[u * L.ex, -L.ez], [u * L.ex, L.ez], [-L.ex, u * L.ez], [L.ex, u * L.ez]]) out.gap = Math.max(out.gap, Math.min(...behind.map(t => Math.hypot(t.x - x, t.z - z) - t.rad)));
    out.strays = behind.filter(t => Math.abs(t.x) < L.ex && Math.abs(t.z) < L.ez).length;
    // an ant left to itself, sent straight through the middle of a bunch, is drawn going round it
    const big = solid.filter(t => Math.abs(t.x) < L.ex - 60 && Math.abs(t.z) < L.ez - 40).sort((p, q) => q.rad - p.rad)[0], place = (x, z, h) => { me.x = x / 100; me.y = -z / 100; me.h = h; me.state = S.SEARCH; me.carrying = false; me.searchT0 = w.time; };
    a3Follow(me.id); paused = false; hSpeed = 1; ant3d.keys = {}; place(big.x - 9, big.z + 0.2, 0); step(); step(); out.colonyIn = out.drawnIn = 0; out.worst = 0;
    for (let i = 0; i < 400; i++) { const x = big.x - 9 + i * 0.05; me.x = x / 100; me.y = -(big.z + 0.2) / 100; me.h = 0; me.walked += 0.05 / 100; me.state = S.SEARCH; me.searchT0 = w.time; me.seen = null; a3Frame(1 / 60); const p = G.place(me); if (a3InGrass(x, big.z + 0.2)) out.colonyIn++; if (a3InGrass(p.x, p.z)) out.drawnIn++; out.worst = Math.max(out.worst, Math.hypot(p.x - x, p.z - big.z - 0.2)); }
    { const p = G.place(me); out.caughtUp = Math.hypot(p.x - me.x * 100, p.z + me.y * 100); }
    // steered at one stem: it is stopped or put aside, never through it, and told so
    a3Steer(true); const said = new Set(), t = big, stem = t.stems.slice().sort((p, q) => p[0] - q[0])[0];
    place(stem[0] - 1.6, stem[1], 0); ant3d.press = null; step(); ant3d.keys = { w: true }; out.lap = 0;
    // then through the bunch as a person would: turning a little whenever a stem stops it, and farther the same way if it is stopped again at once
    let time = 0, turn = 0, want = 0.35, since = 9, side = 1, slow = 1; const away = t.x + t.rad + 1.2, noise = w.p.piAngleNoise; w.p.piAngleNoise = 0; me.bias = 0.4; me.scale = 1.1;      // a sense of home that is out by a known amount, and stays so
    const c = Math.cos(0.4), z = Math.sin(0.4), believed = () => [me.hx / 1.1 + (me.x * c - me.y * z), me.hy / 1.1 + (me.x * z + me.y * c)], home = believed(), walk0 = me.walked; let went = 0, last = [me.x, me.y];
    while (time < 25 && me.x * 100 < away) { const held = ant3d.press ? ant3d.press.held : 0; since += 1 / 60; if (held > 0.6 && turn <= 0) { if (since < 1.2) want = Math.min(1.2, want + 0.25); else { want = 0.35; side = -side; } turn = want; since = 0; } turn -= 1 / 60; if (turn > 0) me.h += side * 0.04; else if (since > want + 0.5) me.h -= Math.max(-0.04, Math.min(0.04, me.h * 0.05)); step(); time += 1 / 60; went += Math.hypot(me.x - last[0], me.y - last[1]); last = [me.x, me.y]; out.lap = Math.max(out.lap, deep()); if (a3InGrass(me.x * 100, -me.y * 100)) slow = Math.min(slow, me.inFwd); if (ant3d.rock) said.add($("a-story").textContent); }
    out.lostCm = Math.hypot(believed()[0] - home[0], believed()[1] - home[1]) * 100; out.walkedOver = (me.walked - walk0 - went) * 100; w.p.piAngleNoise = noise;
    out.time = time; out.through = me.x * 100 >= away; out.slow = slow; out.over = ant3d.lastRock; out.toast = $("a-toast").textContent;
    // to the edge of the ground
    place(L.ex - 3, 0, 0); ant3d.keys = { w: true }; for (let i = 0; i < 150; i++) { me.h = 0; step(); } out.stopped = me.x * 100; out.edge = $("a-story").textContent; ant3d.keys = {};
    // the window changes shape: the grass moves with the edge
    const was = L.ez, h0 = w.h; w.setArena(w.w, h0 * 0.8); a3Frame(0); out.moved = [was, a3Lie.ez, Math.min(...a3Grass.tufts.filter(q => !q.stems && Math.abs(q.x) < 300).map(q => Math.abs(q.z))) - a3Lie.ez]; w.setArena(w.w, h0);
    G.world.render = render;
    // one blade alone, moved step by step across the line from the camera to the ant: the same width at every step, and the ant still to be seen
    { let q = null; for (let x = 150; !q; x += 7) if (!a3Rocks.open.some(o => !o.off && o.up > 0.2 && Math.hypot(o.x - x, o.z - 90) < o.R + 12) && !solid.some(o => Math.hypot(o.x - x, o.z - 90) < o.rad + 30)) q = { x, z: 90 };
      place(q.x, q.z, 0); paused = true; ant3d.eyes = false; for (let i = 0; i < 60; i++) { me.h = 0; ant3d.cam.smYaw = 0; Object.assign(ant3d.cam, { fYaw: 0, fPitch: 0.36, fDist: 7 }); a3Frame(0.03); }
      const near = G.world.grass[0], veil = G.world.veil, gl = G.renderer.getContext(), gw = gl.drawingBufferWidth, gh = gl.drawingBufferHeight, cast = near.castShadow, M = new THREE.Matrix4(), C = new THREE.Vector3(), foot = new THREE.Vector3();
      const picture = y => { a3Frame(0); const b = new Uint8Array(gw * 4); gl.readPixels(0, y, gw, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
      const spot = new THREE.Vector3(q.x, G.place(me).g + 0.2, q.z).project(G.camera), ay = Math.round((spot.y + 1) / 2 * gh), top = Math.round(gh * 0.93), wide = (p, w) => { let from = -1, to = -2; for (let i = 0; i < gw; i++) if (Math.abs(p[i * 4] - w[i * 4]) + Math.abs(p[i * 4 + 1] - w[i * 4 + 1]) + Math.abs(p[i * 4 + 2] - w[i * 4 + 2]) > 24) { if (from < 0) from = i; to = i; } return to - from + 1; };      // from edge to edge: a streak on the blade can be the color of the sand behind it
      near.castShadow = false; for (const m of G.world.grass) m.visible = false; near.visible = veil.visible = true; near.count = veil.count = 0; const bare = [picture(top), picture(ay)]; near.count = veil.count = 1;
      out.widths = []; out.across = [];
      for (const side of [0, 0.25, 0.5, 0.65, 0.8, 1, 1.4]) { M.set(0, 0, 1, q.x - 3, 0, 25, 0, a3Ground(q.x - 3, q.z + side) - 0.3, 0.35, 0, 0, q.z + side, 0, 0, 0, 1); near.setMatrixAt(0, M); near.instanceMatrix.needsUpdate = true; const p = [picture(top), picture(ay)]; out.widths.push(wide(p[0], bare[0])); out.across.push(wide(p[1], bare[1])); }
      const c = Math.round((spot.x + 1) / 2 * gw), px = (b, i) => [b[i * 4], b[i * 4 + 1], b[i * 4 + 2]]; M.elements[14] = q.z; near.setMatrixAt(0, M); near.instanceMatrix.needsUpdate = true; const over = picture(ay), diffAt = (a, b) => Math.hypot(...px(a, c).map((v, k) => v - px(b, c)[k])); out.veil = diffAt(over, bare[1]);
      near.castShadow = cast; paused = false; }
    a3Frame(0); out.said = [...said]; a3Close(); return out;`);
  assert(s.solid > 40 && s.onMound === 0 && s.drawn > 5000, "bunches on the ground, none on the mound: " + JSON.stringify(s));
  assert(Math.abs(s.ex - s.lx) < 0.01 && Math.abs(s.ez - s.ly) < 0.01 && s.gap < 6 && s.strays === 0, "thick grass should stand all along the edge and not inside it: " + JSON.stringify(s));
  assert(s.colonyIn > 60 && s.drawnIn === 0 && s.worst < 9 && s.caughtUp < 0.5, "an ant left to itself should be drawn round the bunch and catch up: " + JSON.stringify(s));
  assert(s.through && s.lap < 0.2 && s.slow < 0.7, "the steered ant should get through, slower, and not through a stem: " + JSON.stringify(s));
  assert(s.lostCm < 0.01 && Math.abs(s.walkedOver) < 0.5, "being held or put aside by a stem should not muddle its sense of the way home, nor count as walking: " + JSON.stringify(s));
  assert(s.said.some(x => /in among grass stems/.test(x)), "and be told where it is: " + JSON.stringify(s));
  assert(Math.abs(s.stopped - s.lx) < 0.1 && /too thick to push through/.test(s.edge), "it should be stopped where the thick grass begins, and told why: " + JSON.stringify(s));
  assert(s.moved[1] < s.moved[0] - 50 && s.moved[2] > 0 && s.moved[2] < 8, "the thick grass should move when the ground changes size: " + JSON.stringify(s));
  assert(Math.min(...s.widths) > 8 && Math.max(...s.widths) < Math.min(...s.widths) * 1.3, "a blade should be as wide wherever it stands between you and the ant: " + JSON.stringify([s.widths, s.across, s.veil]));
  assert(s.veil < 110, "and the ant should still be seen through it: " + s.veil);
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `a blade ${Math.min(...s.widths)} to ${Math.max(...s.widths)} dots wide on its way across (veil ${s.veil.toFixed(0)}); ${s.solid} bunches; steered through in ${s.time.toFixed(1)} s, deepest in a stem ${(s.lap * 10).toFixed(1)} mm; ${s.colonyIn} of the colony's places in the bunch, ${s.drawnIn} drawn there; nearest thick grass never more than ${s.gap.toFixed(1)} cm from the edge`;
});

await test("be an ant, underground: your ant is marked in the nest, what can't be used says why, and the wait can be skipped", async () => {
  const s = await run(`setEngine("harvester"); hSpeed = 10; hShowSpeed(); render();
    const w = colony.world, S = Harvester.S, me = w.ants.find(a => a.role === "trail" && a.state === S.REST), shown = id => getComputedStyle($(id)).display !== "none";
    const before = { clock: w.clockText(), out: w.ants.filter(a => w.isOut(a)).length };
    await a3Open(me.id); $("a-steer").click(); a3Frame(0); nestFrame();
    const under = { nest: shown("nest"), pad: shown("a-pad"), eyes: $("a-eyes").disabled, eyesWhy: $("a-eyes").title, skip: shown("a-skip"), story: $("a-story").textContent, hint: $("a-hint").textContent,
      clock: hClockSpeed(), manual: me.manual, drawn: nestHits.some(h => h.id === me.id) };
    $("a-eyes").click(); const eyes = ant3d.eyes;
    $("a-skip").click();
    const skipping = { clock: hClockSpeed(), pill: $("hb-speed").textContent, pressed: $("a-skip").getAttribute("aria-pressed"), speed: hSpeed };
    let frames = 0; while (!w.isOut(me) && frames++ < 6000) hFrame(1 / 30);
    a3Frame(0); nestFrame();
    const out = { out: w.isOut(me), seconds: Math.round(frames / 30), at: w.clockText(), nest: shown("nest"), pad: shown("a-pad"), eyes: $("a-eyes").disabled, skip: shown("a-skip"), rush: !!ant3d.rush,
      speed: hClockSpeed(), pill: $("hb-speed").textContent, manual: me.manual, story: $("a-story").textContent };
    $("a-map").click(); setEngine("classic");
    return { before, under, eyes, skipping, out };`);
  assert(s.before.out === 0, "the check should start before anyone is out: " + JSON.stringify(s.before));
  assert(s.under.nest && s.under.drawn && s.under.manual && s.under.clock === 2, "underground, the nest cut open should show your ant: " + JSON.stringify(s.under));
  assert(!s.under.pad && s.under.eyes && /dark/.test(s.under.eyesWhy) && !s.eyes && s.under.skip, "the arrows and Ant's eyes can do nothing underground, and should say so: " + JSON.stringify(s.under));
  assert(/trail patroller, resting just below the entrance chamber/.test(s.under.story) && /nothing to steer/.test(s.under.hint) && /Skip the wait/.test(s.under.hint), s.under.story + " / " + s.under.hint);
  assert(s.skipping.clock === 60 && s.skipping.pill === "1 min/s" && s.skipping.pressed === "true" && s.skipping.speed === 2, JSON.stringify(s.skipping));
  assert(s.out.out && s.out.seconds < 40 && !s.out.nest && s.out.pad && !s.out.eyes && !s.out.skip && !s.out.rush && s.out.speed === 2 && s.out.pill === "2×" && s.out.manual, "when it goes out the clock should drop back and the arrows return: " + JSON.stringify(s.out));
  assert(/You are a patroller/.test(s.out.story), s.out.story);
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `a resting trail patroller went out at ${s.out.at}, after ${s.out.seconds} s of skipping`;
});

await test("every button, every readout on the picture and the nest view say what they are when the pointer rests on them", async () => {
  const s = await run(`const bare = () => [...document.querySelectorAll("button")].filter(b => !b.title && !b.closest("[title]")).map(b => b.id || b.textContent.trim().slice(0, 30));
    showClock(); const classic = bare(), pause0 = $("hb-pause").title;
    setEngine("harvester"); render(); $("b-be").click();
    const harvester = bare(), pills = [...document.querySelectorAll("#hud .pill")].filter(p => getComputedStyle(p).display !== "none" && !p.title && ![...p.children].every(c => c.title)).map(p => p.textContent.trim().slice(0, 20));
    const start = $("a-new").title; $("a-cancel").click(); $("v-nest").click();
    const cut = { words: $("nest").title, felt: getComputedStyle($("nest")).pointerEvents, pill: getComputedStyle($("hud-ants").closest(".pill")).pointerEvents, views: ["v-ground", "b-be", "v-nest"].every(id => $(id).title.length > 20) };
    $("hb-pause").click(); const pause1 = $("hb-pause").title; $("hb-pause").click();
    setEngine("classic"); $("b-be").click(); const start2 = $("a-new").title; $("a-cancel").click();
    return { classic, harvester, pills, cut, pause: [pause0, pause1], start: [start, start2] };`);
  assert(!s.classic.length && !s.harvester.length, "buttons with no words: " + JSON.stringify([s.classic, s.harvester]));
  assert(!s.pills.length, "readouts with no words: " + JSON.stringify(s.pills));
  assert(/entrance chamber/.test(s.cut.words) && s.cut.felt !== "none" && s.cut.pill !== "none" && s.cut.views, JSON.stringify(s.cut));
  assert(s.pause[0] !== s.pause[1] && s.start[0] !== s.start[1] && s.start.every(Boolean), JSON.stringify([s.pause, s.start]));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
});

await test("be an ant, playground ants: follow one from the ground, then steer it to a crumb and home, leaving scent", async () => {
  const s = await run(`const STEP = () => { a3Input(); for (let i = 0; i < 6; i++) step(1 / 180); };
    const shown = id => getComputedStyle($(id)).display !== "none";
    for (let i = 0; i < 600; i++) step(1 / 60);
    const button = shown("b-be");
    $("b-be").click(); render();
    const choosing = { on: ant3d.choosing, bar: shown("a-choose"), start: $("a-new").textContent, cursor: $("world").style.cursor };
    // tap an ant on the map: one that is wandering, away from the others
    const me = ants.filter(a => !a.carrying).sort((p, q) => Math.min(...ants.filter(o => o !== q).map(o => Math.hypot(o.x - q.x, o.y - q.y))) - Math.min(...ants.filter(o => o !== p).map(o => Math.hypot(o.x - p.x, o.y - p.y))))[0];
    const map = $("world"), r = map.getBoundingClientRect(), crumbs0 = crumbs.length, time0 = timeMul;
    for (const t of ["pointerdown", "pointerup"]) map.dispatchEvent(new PointerEvent(t, { clientX: r.left + me.x, clientY: r.top + me.y, pointerType: "mouse", pointerId: 1, bubbles: true }));
    const picked = { on: ant3d.on, mine: a3Ant() === me, noDrop: crumbs.length === crumbs0, time: timeMul === time0 };
    await ant3d.loading;
    for (let i = 0; i < 20; i++) { STEP(); a3Frame(1 / 30); }
    const view = { ready: ant3d.ready, look: ant3d.look(), scene: shown("scene3d"), bar: shown("antbar"), story: $("a-story").textContent, locked: gQ.disabled, cut: shown("v-nest") || shown("nest") };
    $("a-eyes").click(); for (let i = 0; i < 5; i++) a3Frame(1 / 30);
    const eyes = ant3d.look().colors; $("a-eyes").click();
    // steer it
    $("a-steer").click();
    const taken = { manual: me.manual, steer: ant3d.steer, pad: shown("a-pad") };
    const key = (type, code) => $("scene3d").dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const at = () => ({ x: me.x, y: me.y, dir: me.dir });
    let p0 = at(); for (let i = 0; i < 30; i++) STEP(); const still = Math.hypot(me.x - p0.x, me.y - p0.y);
    key("keydown", "ArrowLeft"); p0 = at(); for (let i = 0; i < 15; i++) STEP(); key("keyup", "ArrowLeft");
    const turned = diff(me.dir, p0.dir);
    key("keydown", "KeyW"); p0 = at(); let slope = 0; for (let i = 0; i < 30; i++) { STEP(); slope += me.inFwd / 30; } key("keyup", "KeyW");
    const walked = { far: Math.hypot(me.x - p0.x, me.y - p0.y), slope, want: 34 * speedMul * (0.6 + sizeMul * 0.55) * me.pace * slope, grabbed: me.carrying, edge: me.atEdge };
    // as a child would: turn toward the goal, walk when facing it
    const path = [], drive = (goal, done, most) => { let n = 0;
      while (!done() && n++ < most) { const g = goal(), d = diff(angTo(me.x, me.y, g.x, g.y), me.dir);
        ant3d.keys = { a: d > 5, d: d < -5, w: Math.abs(d) < 35 }; STEP(); if (n % 15 === 0) { a3Frame(0.5); if (me.carrying) path.push([me.x, me.y]); } }
      ant3d.keys = {}; a3Frame(0); return n; };
    const pile = () => crumbs.reduce((b, c) => Math.hypot(c.x - me.x, c.y - me.y) < Math.hypot(b.x - me.x, b.y - me.y) ? c : b);
    const before = pile().amount;
    drive(pile, () => me.carrying, 4000);
    const got = { carrying: me.carrying, taken: before - pile().amount >= 1, story: $("a-story").textContent, needle: shown("a-home"), label: $("a-home-label").textContent, guess: shown("a-guess"), far: $("a-far").textContent };
    // alone now, so that the crumb and the scent can only be this ant's (and with too little food for the queen to lay)
    for (let i = ants.length - 1; i >= 0; i--) if (ants[i] !== me) ants.splice(i, 1);
    pantry = 1.5; const home1 = delivered; trail.fill(0); path.length = 0;
    const frames = drive(nestXY, () => !me.carrying, 6000);
    const scent = { places: path.length, scented: path.filter(q => trailAt(q[0], q[1]) > 0.02).length };
    const home = { carrying: me.carrying, delivered: delivered - home1, pantry, scent, manual: me.manual, story: $("a-story").textContent };
    ants.splice(ants.indexOf(me), 1); a3Frame(1 / 30);
    const eaten = { choosing: ant3d.choosing, on: ant3d.on, toast: $("a-toast").textContent };
    $("a-cancel").click();
    const back = { on: ant3d.on, choosing: ant3d.choosing, scene: shown("scene3d"), box: gQ.disabled, manual: me.manual };
    return { button, choosing, picked, view, eyes, taken, still, turned, walked, got, frames, home, eaten, back };`);
  assert(s.button && s.choosing.on && s.choosing.bar && /nearest the nest/.test(s.choosing.start) && s.choosing.cursor === "pointer", JSON.stringify(s.choosing));
  assert(s.picked.on && s.picked.mine && s.picked.noDrop && s.picked.time, "tapping an ant should open the view beside it: " + JSON.stringify(s.picked));
  assert(s.view.ready && s.view.scene && s.view.bar && s.view.locked && !s.view.cut && s.view.look.colors > 25 && s.view.look.drawn >= 40 && s.eyes > 15, JSON.stringify(s.view) + " eyes " + s.eyes);
  assert(/Wandering|smells food|Following a scent|Carrying a crumb|edge of the ground|Running/.test(s.view.story), s.view.story);
  assert(s.taken.manual && s.taken.steer && s.taken.pad, JSON.stringify(s.taken));
  assert(s.still === 0 && s.turned > 50 && s.turned < 85, "nothing pressed: stand still; the left arrow: about 69 degrees in half a second. " + JSON.stringify([s.still, s.turned]));
  assert(s.walked.slope > 0.05 && s.walked.slope <= 1.001 && (s.walked.grabbed || s.walked.edge || Math.abs(s.walked.far - s.walked.want) < s.walked.want * 0.05), "W should walk at the ant's own speed, less what a slope costs it: " + JSON.stringify(s.walked));
  assert(s.got.carrying && s.got.taken && /You have a crumb/.test(s.got.story) && s.got.needle && s.got.label === "The way home" && !s.got.guess && /ant-lengths|right here/.test(s.got.far), JSON.stringify(s.got));
  assert(!s.home.carrying && s.home.delivered === 1 && s.home.pantry > 2 && s.home.scent.places >= 5 && s.home.scent.scented >= s.home.scent.places - 1 && s.home.manual, "the crumb should reach the pantry, with scent laid along the way: " + JSON.stringify(s.home));
  assert(s.eaten.choosing && !s.eaten.on && /That ant is gone/.test(s.eaten.toast), JSON.stringify(s.eaten));
  assert(!s.back.on && !s.back.choosing && !s.back.scene && !s.back.box, JSON.stringify(s.back));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `${s.view.look.drawn} ants drawn; steered home in ${Math.round(s.frames / 30)} s`;
});

await test("on a phone: Aunt Hillary is one line until asked for; Be an ant keeps its words and buttons under the picture; through its eyes the antennae and the seed are in the picture", async () => {
  await page.setSize(412, 915);
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5700); hSpeed = 2;
    const rect = e => (typeof e === "string" ? document.querySelector(e) : e).getBoundingClientRect(), seen = e => $(e).offsetParent !== null;
    // Aunt Hillary: shut to her name and a button, opened by it, and it stays as it was left
    const shut = { cls: $("guide").classList.contains("shut"), h: Math.round(rect("#guide").height), box: seen("g-q"), button: seen("g-toggle"), label: $("g-toggle").textContent };
    $("g-toggle").click();
    const open = { h: Math.round(rect("#guide").height), box: seen("g-q"), label: $("g-toggle").textContent, pressed: $("g-toggle").getAttribute("aria-expanded"), kept: localStorage.getItem("antplay.guide") };
    $("g-toggle").click(); const again = { box: seen("g-q"), kept: localStorage.getItem("antplay.guide") }; localStorage.removeItem("antplay.guide");
    // Be an ant, beside a forager with a seed
    const me = colony.world.ants.find(a => a.carrying && a.state === Harvester.S.HOME && Math.hypot(a.x, a.y) > 1) || colony.world.ants.find(a => a.carrying);
    await a3Open(me.id, false); await ant3d.loading; a3Resize();
    for (let i = 0; i < 12; i++) a3Frame(1 / 30);
    const pic = rect("#scene3d"), bar = rect("#antbar");
    const rows = [...document.querySelectorAll("#hud .hud-row")].filter(r => r.offsetParent !== null).map(r => r.id);
    const behind = { carrying: !!me.carrying, under: Math.round(bar.top - pic.bottom), picture: Math.round(pic.height), rows, look: ant3d.look() };
    $("a-eyes").click(); for (let i = 0; i < 6; i++) a3Frame(1 / 30);
    const eyes = ant3d.look();
    return { shut, open, again, behind, eyes };`);
  await page.setSize(1280, 800);
  const wide = await run(`a3Resize(); for (let i = 0; i < 6; i++) a3Frame(1 / 30);
    const pic = $("scene3d").getBoundingClientRect(), bar = $("antbar").getBoundingClientRect(), look = ant3d.look();
    const guide = { button: $("g-toggle").offsetParent !== null, box: $("g-q").offsetParent !== null, shut: $("guide").classList.contains("shut") };
    $("a-map").click(); setEngine("classic");
    return { over: Math.round(pic.bottom - bar.top), look, guide };`);
  assert(s.shut.cls && s.shut.h < 140 && !s.shut.box && s.shut.button && s.shut.label === "Talk with her", "she should be shut to one line: " + JSON.stringify(s.shut));
  assert(s.open.h > 300 && s.open.box && s.open.label === "Hide" && s.open.pressed === "true" && s.open.kept === "open" && !s.again.box && s.again.kept === "shut", JSON.stringify([s.open, s.again]));
  assert(s.behind.carrying && s.behind.under >= 0 && s.behind.picture >= 360 && s.behind.rows.join() === "views,hud-h,hud-clock", "the bar should be under the picture, and only the clock's readouts on it: " + JSON.stringify(s.behind));
  assert(s.behind.look.floor === -1 && s.behind.look.grains >= 1, "nothing of the picture is covered, and seeds are drawn as grains: " + JSON.stringify(s.behind.look));
  const inView = (p, floor) => Math.abs(p[0]) < 0.95 && p[1] < 0.95 && p[1] > floor;
  assert(s.eyes.tips && s.eyes.tips.length === 2 && s.eyes.tips.every(p => inView(p, s.eyes.floor)) && s.eyes.tips[0][0] * s.eyes.tips[1][0] < 0, "both antennae should end in the picture, one each side: " + JSON.stringify(s.eyes));
  assert(s.eyes.held && Math.abs(s.eyes.held[0]) < 0.3 && s.eyes.held[1] > s.eyes.floor - 0.12 && s.eyes.held[1] < -0.5, "its seed should be at the bottom of the picture: " + JSON.stringify(s.eyes));
  // on a wide screen the bar lies over the picture, so the picture is slid up, and the antennae and the seed are above the bar
  assert(wide.over > 60 && wide.look.floor > -1 && wide.look.tips.every(p => inView(p, wide.look.floor)) && wide.look.held[1] > wide.look.floor - 0.12, JSON.stringify(wide));
  assert(!wide.guide.button && wide.guide.box, "beside the colony she is always open: " + JSON.stringify(wide.guide));
  assert(!page.errors.length, "errors: " + page.errors.join(" | "));
  return `on a phone the picture is ${s.behind.picture} px high with the bar ${s.behind.under} px under it; antennae end at ${JSON.stringify(s.eyes.tips)}, the seed at ${JSON.stringify(s.eyes.held)}`;
});

await test("harvester ants have pictures of their own: a red worker walking and carrying a seed, a queen larger than a worker, and a body with no legs for the pupae", async () => {
  const s = await run(`setEngine("harvester"); const mine = antPic() === hAtlas; setEngine("classic"); const theirs = antPic() === atlas;
    const c = document.createElement("canvas"); c.width = hAtlas.naturalWidth; c.height = hAtlas.naturalHeight;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(hAtlas, 0, 0);
    const tile = (col, row) => {                     // what is drawn in one tile: how much, how wide, what color, and how much of it is pale
      const d = x.getImageData(col * TILE, row * TILE, TILE, TILE).data; let n = 0, lo = TILE, hi = 0, top = TILE, bottom = 0, r = 0, g = 0, b = 0, pale = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) {
        const px = (i / 4) % TILE, py = Math.floor(i / 4 / TILE); n++; lo = Math.min(lo, px); hi = Math.max(hi, px); top = Math.min(top, py); bottom = Math.max(bottom, py);
        r += d[i]; g += d[i + 1]; b += d[i + 2]; if (d[i] + d[i + 1] + d[i + 2] > 480) pale++;
      }
      return { n, wide: hi - lo + 1, top, bottom, rgb: [r, g, b].map(v => Math.round(v / (n || 1))), pale };
    };
    return { mine, theirs, size: [hAtlas.naturalWidth, hAtlas.naturalHeight], walk: tile(0, 0), walk5: tile(4, 0), carry: tile(0, 1), queen: tile(0, 2), body: tile(1, 2), none: tile(2, 2).n };`);
  assert(s.mine && s.theirs, "each colony should be drawn from its own pictures");
  assert(s.size[0] === 8 * 200 && s.size[1] === 3 * 200, "the atlas should be 8 tiles by 3: " + s.size);
  assert(s.walk.n > 1500 && s.walk.rgb[0] > 1.6 * s.walk.rgb[1] && s.walk.rgb[0] > 2.2 * s.walk.rgb[2], "the worker should be a red ant: " + JSON.stringify(s.walk));
  assert(Math.abs(s.walk.n - s.walk5.n) < 60, "frame 5 is frame 1 the other way round: " + JSON.stringify([s.walk.n, s.walk5.n]));
  assert(s.carry.pale > 120 && s.walk.pale < 40, "only the carrying ant has a pale seed: " + JSON.stringify([s.walk.pale, s.carry.pale]));
  assert(s.queen.n > 1.3 * s.body.n && s.queen.bottom - s.queen.top > 1.05 * (s.walk.bottom - s.walk.top) && s.queen.rgb[0] > 1.6 * s.queen.rgb[1], "the queen should be a longer red ant: " + JSON.stringify([s.queen, s.walk, s.body]));
  assert(s.body.n > 800 && s.body.wide < 60 && s.walk.wide > 90, "the pupa's body should have no legs: " + JSON.stringify([s.body, s.walk.wide]));
  assert(s.none === 0, "the rest of the third row should be empty");
  return `worker ${s.walk.n} pixels of color ${s.walk.rgb}, queen ${s.queen.n}, legless body ${s.body.n} and ${s.body.wide} wide`;
});

await test("a small AI (Gemini Nano) is given the facts nearest to what was said, few enough to read, and the page says so once", async () => {
  // a stand-in for Chrome's built-in model: it reads 9,216 tokens at about 3.9 letters each, as the real one measured, and refuses more
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(3600);
    const realLM = window.LanguageModel, calls = [];
    window.LanguageModel = { availability: async () => "available", create: async o => {
      const sys = o.initialPrompts?.[0]?.content || "";
      if (sys.length / 3.9 > 9216) { calls.push({ refused: sys.length }); const e = new Error("The input is too large."); e.name = "QuotaExceededError"; throw e; }
      return { contextWindow: 9216, destroy() {}, prompt: async p => { calls.push({ sys, prompt: p }); return "A colony lives as long as its queen, 20 to 30 years (Gordon 1991)."; } };
    } };
    const was = ai.provider; ai.provider = "nano"; nanoState = "available"; nanoWindow = 0;
    const all = harvesterPrompt(), facts = t => t.slice(t.indexOf("WHAT IS KNOWN"), t.indexOf("Saying where facts come from")).split("\\n").filter(l => l.startsWith("- "));
    const notes = () => [...document.querySelectorAll("#g-log .msg.note")].filter(n => /Gemini Nano is a small AI/.test(n.textContent)).length;
    await speak("How long does a queen live?");
    const first = calls.find(c => c.sys), n1 = notes();
    await speak("And what happens when the ground gets too hot?");
    const second = calls.filter(c => c.sys)[1], n2 = notes();
    // the lab guide's list of measured facts is cut the same way
    const lab = { whole: hLabRules(1e9, ["x"]) === H_LAB_RULES, cut: hLabRules(12000, ["how long does a foraging trip take"]) };
    // the playground's ants have few rules: nothing is cut and nothing is said
    setEngine("classic"); calls.length = 0; await speak("Hello"); const classic = { same: calls.find(c => c.sys)?.sys === classicPrompt(), reminder: /doesn't come to mind/.test(calls.find(c => c.sys)?.prompt || "") };
    window.LanguageModel = realLM; ai.provider = was; setEngine("classic");
    return { all: { letters: all.length, facts: facts(all).length }, refused: calls.filter(c => c.refused).length,
      first: { letters: first.sys.length, facts: facts(first.sys), told: /facts in all, more than can be held in mind at once/.test(first.sys), rule: /doesn't come to mind just now/.test(first.sys), reminder: /copied exactly from that line/.test(first.prompt.slice(-400)) },
      second: { facts: facts(second.sys) }, n1, n2, lab: { whole: lab.whole, letters: lab.cut.length, trip: /A foraging trip lasts 13 minutes/.test(lab.cut), told: /nearest to what was just said/.test(lab.cut) }, classic };`);
  assert(s.all.facts === 167 && s.all.letters / 3.9 > 9216, "with every fact her instructions should be more than the small AI can read: " + JSON.stringify(s.all));
  assert(s.refused === 0, "nothing too large should have been sent");
  assert(s.first.facts.length >= 6 && s.first.facts.length <= 16 && s.first.letters / 3.4 < 9216 - 1100, "she should be given a few facts that fit: " + JSON.stringify([s.first.facts.length, s.first.letters]));
  assert(s.first.facts.some(l => /A colony lives as long as its queen does/.test(l)) && s.first.facts.some(l => /A colony has one queen/.test(l)), "the facts about the queen should be among them: " + s.first.facts.map(l => l.slice(2, 40)).join(" | "));
  assert(s.first.told && s.first.rule && s.first.reminder, "she should be told the list is part of a longer one, and reminded last of all to name sources: " + JSON.stringify(s.first));
  assert(s.second.facts.some(l => /Foraging ends late in the morning/.test(l)) && !s.second.facts.every(l => s.first.facts.includes(l)), "another question should bring other facts: " + s.second.facts.map(l => l.slice(2, 40)).join(" | "));
  assert(s.n1 === 1 && s.n2 === 1, "the page should say once that she is given only some facts: " + [s.n1, s.n2]);
  assert(s.lab.whole && s.lab.letters <= 12000 && s.lab.trip && s.lab.told, "the lab guide's facts should be cut the same way: " + JSON.stringify(s.lab));
  assert(s.classic.same && !s.classic.reminder, "the playground's Aunt Hillary should be sent what she always was: " + JSON.stringify(s.classic));
  return `${s.first.facts.length} of ${s.all.facts} facts and ${s.first.letters} letters for a question about the queen, where all of them come to ${s.all.letters}`;
});

await test("the AI built into the browser is named for the browser: Gemini Nano in Chrome, Aion Instruct in Edge, where Aunt Hillary had answered under the name Gemini Nano", async () => {
  const s = await run(`${HSTEP}
    const look = () => { const was = ai.provider; ai.provider = "nano"; buildSettings();
      const r = { label: PROVIDERS.nano.label, keyed: $("s-keyed").textContent, too: aiError({ code: "nano_too_big" }), failed: aiError({ code: "nano_failed" }) };
      ai.provider = was; buildSettings(); return r; };
    const chrome = look();
    Object.defineProperty(navigator, "userAgentData", { configurable: true, get: () => ({ brands: [{ brand: "Chromium" }, { brand: "Microsoft Edge" }] }) });
    const edge = look();
    setEngine("harvester"); antTime(3600); hSmall = { given: 12, of: 167 }; hSmallSaid = false; hSmallNote();
    const note = [...document.querySelectorAll("#g-log .msg.note")].map(n => n.textContent).at(-1) || "";
    delete navigator.userAgentData; setEngine("classic");
    return { chrome, edge, note, none: aiError({ code: "no_nano" }) };`);
  const txt = o => JSON.stringify(o);
  assert(/^Gemini Nano \(built into Chrome/.test(s.chrome.label) && /inside Chrome/.test(s.chrome.keyed), "in Chrome the built-in AI is Gemini Nano: " + txt(s.chrome));
  assert(/^Aion Instruct \(built into Edge/.test(s.edge.label) && /inside Edge/.test(s.edge.keyed) && /^That was more than Aion Instruct/.test(s.edge.too) && /^Aion Instruct couldn't answer/.test(s.edge.failed), "in Edge it is Aion Instruct: " + txt(s.edge));
  assert(!/Nano/.test(txt(s.edge)) && /^Aion Instruct is a small AI/.test(s.note), "nothing in Edge should say Gemini Nano: " + txt(s.edge) + " " + s.note);
  assert(/Chrome has Gemini Nano/.test(s.none) && /Edge has Aion Instruct/.test(s.none), "with neither, the page should say which browser has which: " + s.none);
  return `${s.chrome.label.split(" (")[0]} in Chrome, ${s.edge.label.split(" (")[0]} in Edge`;
});

await test("harvester ants: the paths keep their place when the picture changes size, even with the clock stopped, and can be saved as a picture", async () => {
  const s = await run(`${HSTEP} setEngine("harvester"); antTime(5400); hSpeed = 30;
    const off = $("c-paths-save").disabled; $("c-paths").click(); const on = !$("c-paths-save").disabled;
    for (let i = 0; i < 240; i++) { stepHarvester(0.5); hFrame(0.5); }
    render();
    const w = colony.world, tracked = () => w.ants.filter(a => w.isOut(a) && a.view && a.view.nx !== undefined);
    const ink = cv => { const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let n = 0, sx = 0, sy = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { n++; sx += (i >> 2) % cv.width; sy += Math.floor((i >> 2) / cv.width); } return { n, x: sx / n, y: sy / n }; };
    const off0 = Math.max(...tracked().map(a => Math.hypot(a.view.nx - hX(a.x), a.view.ny - hY(a.y))));
    return { off, on, before: { W: colony.W, H: colony.H, ppm: colony.ppm, sheet: [netP.width, netP.height], ink: ink(netP), fine: ink(netP2), fineBy: netP2.width / colony.W, tracked: tracked().length, off0 } };`);
  await page.setSize(1500, 1150);
  const t = await run(`resize(); render();                   // the clock is stopped: nothing steps the ants
    const w = colony.world, tracked = w.ants.filter(a => w.isOut(a) && a.view && a.view.nx !== undefined);
    const ink = cv => { const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let n = 0, sx = 0, sy = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { n++; sx += (i >> 2) % cv.width; sy += Math.floor((i >> 2) / cv.width); } return { n, x: sx / n, y: sy / n }; };
    const after = { W: colony.W, H: colony.H, ppm: colony.ppm, sheet: [netP.width, netP.height], ink: ink(netP), fine: ink(netP2), fineBy: netP2.width / colony.W, fineWant: netFineBy(colony.W, colony.H), off: Math.max(...tracked.map(a => Math.hypot(a.view.nx - hX(a.x), a.view.ny - hY(a.y)))) };
    // saving: catch the file the page hands over
    let got = null; const realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { got = { name: this.download, href: this.href }; };
    const name = await savePaths(); HTMLAnchorElement.prototype.click = realClick;
    const bytes = got ? new Uint8Array(await (await fetch(got.href)).arrayBuffer()) : [];
    const said = $("tip").textContent;
    $("c-paths").click(); const offAgain = $("c-paths-save").disabled;
    // ticked with the clock too fast and stopped, as Ken did: the clock is slowed, the page says to press Play, there is
    // no pale sheet with nothing on it, and nothing is saved
    const pale = () => { const world = $("world"), d = world.getContext("2d").getImageData(Math.round(world.width * 0.9), Math.round(world.height * 0.5), 1, 1).data; return d[0] + d[1] + d[2]; };
    hSpeed = 300; hShowSpeed(); paused = true; netKey = ""; $("c-paths").click(); render();
    const ticked = { speed: hSpeed, tip: $("tip").textContent, ink: netInk };
    await savePaths(); const noSave = $("tip").textContent;
    hSpeed = 300; hShowSpeed(); pathsHeld(); render(); const held = { tip: $("tip").textContent, pale: pale() };
    $("c-paths").click(); render(); const plain = pale();
    paused = false; hSpeed = 10; hShowSpeed(); setEngine("classic");
    return { after, got: got && got.name, name, png: bytes.length > 2000 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71, size: bytes.length, said, offAgain, ticked, noSave, held, plain };`);
  await page.setSize(1280, 800);
  await run(`resize(); render(); 0`);
  const b = s.before, a = t.after, k = a.ppm / b.ppm;
  assert(s.off && s.on && t.offAgain, "Save paths should be ready only while paths or meetings are drawn");
  assert(b.ink.n > 2000 && b.tracked > 20 && b.off0 < 3, "paths should have been drawn: " + JSON.stringify(b));
  assert(a.W !== b.W && a.sheet[0] === a.W && a.sheet[1] === a.H, "the sheet should be the picture's new size: " + JSON.stringify([b, a]));
  assert(a.ink.n > b.ink.n * k * k * 0.6, "what was drawn should still be there: " + JSON.stringify([b.ink.n, a.ink.n, k]));
  const want = { x: a.W / 2 + (b.ink.x - b.W / 2) * k, y: a.H / 2 + (b.ink.y - b.H / 2) * k };
  assert(Math.hypot(a.ink.x - want.x, a.ink.y - want.y) < 4, "and in its new place, round the nest: " + JSON.stringify([a.ink, want]));
  assert(a.off < 3, "each ant's line should go on from where the ant is now: " + a.off);
  // The finer sheet's lines are thinner, so where its ink lies moves a little more with the luck of the colony: on
  // 3 December 2026 it was over 4 pixels off in 5 runs of 10 (the two read: 4.1 and 5.6), while the map's sheet stayed
  // within 4. 7 is allowed.
  assert(Math.abs(a.fineBy - a.fineWant) < 0.01 && a.fine.n > b.fine.n * Math.pow(k * a.fineBy / b.fineBy, 2) * 0.6 && Math.hypot(a.fine.x / a.fineBy - want.x, a.fine.y / a.fineBy - want.y) < 7, "the finer sheet should be kept and moved the same way: " + JSON.stringify([b.fine, b.fineBy, a.fine, a.fineBy, want]));
  assert(t.got === "ant-colony-lab-paths.png" && t.png && /Saved as ant-colony-lab-paths\.png/.test(t.said), "the picture should be saved as a PNG: " + JSON.stringify([t.got, t.size, t.said]));
  assert(t.ticked.speed === 60 && /slowed to a minute each second/.test(t.ticked.tip) && /Press Play/.test(t.ticked.tip) && !t.ticked.ink, "ticked in colony time with the clock stopped: " + JSON.stringify(t.ticked));
  assert(/no paths to save yet/.test(t.noSave), "nothing drawn, nothing saved: " + t.noSave);
  assert(/stand still while the clock runs faster/.test(t.held.tip) && t.held.pale === t.plain, "made faster again with nothing drawn: it says why, and the ground is not paled: " + JSON.stringify([t.held, t.plain]));
  return `${b.ink.n} points of path at ${b.W} by ${b.H} became ${a.ink.n} at ${a.W} by ${a.H}, ${k.toFixed(2)} times the size; saved a PNG of ${t.size} bytes`;
});

await test("harvester ants: the ground is not paled before a path is drawn; and the page says which side the colony leaves alone today", async () => {
  const s = await run(`setEngine("harvester"); paused = true;
    const pale = () => { const world = $("world"), d = world.getContext("2d").getImageData(Math.round(world.width * 0.9), Math.round(world.height * 0.5), 1, 1).data; return d[0] + d[1] + d[2]; };
    // a new colony, before sunrise, the clock at real time: as Ken ticked it
    hRestart("a colony for this check"); hSpeed = 1; hShowSpeed(); render();
    const w = colony.world, plain = pale(), phase = w.phase();
    paused = false; $("c-paths").click(); paused = true; render();
    const ticked = { pale: pale(), ink: netInk, strength: netPale() };
    // the first line brings the sheet, and it comes in over a second and a half
    netInk = true; netInkAt = performance.now(); const first = netPale();
    netInkAt = performance.now() - 5000; const full = netPale(); render(); const sheet = pale();
    netInk = false; $("c-paths").click(); render();
    // the sides left alone: six directions a sixth of a turn apart, counted from east round by north
    const real = { trails: w.trails, open: w.today.openDirs, opened: w.today.opened };
    w.trails = [0, 60, 120, 180, 240, 300].map(d => d * Math.PI / 180); w.today.opened = true;
    const sides = open => { w.today.openDirs = open; return { at: hQuietSides(w), words: hQuietWords(w), sense: (hSense().split("\\n").find(l => l.startsWith("Directions:")) || "") }; };
    const together = sides([0, 1, 4, 5]), apart = sides([0, 2, 3, 5]), all = sides([0, 1, 2, 3, 4, 5]);
    w.trails = real.trails; w.today.openDirs = real.open; w.today.opened = real.opened;
    // and it is true of the ants: a morning of a colony whose two unused directions lie side by side
    const m = new Harvester.World(4, {}); m.setArena(12, 8);
    const bins = new Array(8).fill(0); let n = 0;
    while (m.clock < 7.2 * 3600) {
      m.advance(30, "ant");
      if (m.clock > 6.4 * 3600) for (const a of m.ants) if (m.isOut(a) && a.role === "forager" && Math.hypot(a.x, a.y) > 1) { bins[Math.round(norm(Math.atan2(a.y, a.x) * 180 / Math.PI) / 45) % 8]++; n++; }
    }
    const quiet = hQuietSides(m), deg = t => Math.round(norm(t * 180 / Math.PI));
    const morning = { quiet, share: quiet.map(i => bins[i] / n), n, open: m.today.openDirs.map(i => deg(m.trails[i])), all: m.trails.map(deg) };
    setEngine("classic"); paused = false;
    return { plain, phase, ticked, first, full, sheet, together, apart, all, morning };`);
  assert(s.phase === "before sunrise" && !s.ticked.ink && s.ticked.strength === 0 && s.ticked.pale === s.plain, "ticked before sunrise, the ground should be as it was: " + JSON.stringify([s.phase, s.ticked, s.plain]));
  assert(s.first < 0.05 && s.full === 0.8 && s.sheet > s.plain + 60, "the pale sheet should come with the first line, gently: " + JSON.stringify([s.first, s.full, s.sheet, s.plain]));
  assert(s.together.at.join() === "3" && /toward the top left of the picture/.test(s.together.words) && /along 4 of my 6 habitual directions, and hardly any go north-west of the nest \(the top left of the picture\)/.test(s.together.sense), "two unused directions side by side: " + JSON.stringify(s.together));
  assert(s.apart.at.join() === "1,5" && /toward the top right or the bottom left of the picture/.test(s.apart.words), "two unused directions apart: " + JSON.stringify(s.apart));
  assert(!s.all.at.length && s.all.words === "" && /along 6 of my 6 habitual directions\./.test(s.all.sense), "all six in use: " + JSON.stringify(s.all));
  const q = s.morning, COMPASS = ["east", "north-east", "north", "north-west", "west", "south-west", "south", "south-east"];
  assert(q.quiet.length >= 1 && q.n > 2000 && q.share.every(f => f < 0.04), "the side the page names should be nearly empty of foragers (an even spread would put an eighth there): " + JSON.stringify(q));
  return `before a path is drawn the ground is untouched; a colony using the directions ${q.open.join("°, ")}° of ${q.all.join("°, ")}° had ${q.share.map(f => (f * 100).toFixed(1) + "%").join(" and ")} of its foragers to the ${q.quiet.map(i => COMPASS[i]).join(" and ")}`;
});

await test("the Sprite lab shows the red harvester ant too: its two sheets, its queen, and the ant itself on the dial", async () => {
  const s = await run(`const strips = [3, 4, "queen"].map(k => $("strip-" + k).children.length);
    const from = k => { const b = $("strip-" + k).children[0].style.backgroundImage; return b.includes(HATLAS_URI.slice(-60)) ? "harvester" : b.includes(ATLAS_URI.slice(-60)) ? "playground" : "other"; };
    const sheets = [0, 1, 3, 4, "queen"].map(from).join(" ");
    const was = { harv: labHarv, row: labRow() };
    $("c-harv").click(); const walking = { row: labRow(), words: $("r-how").textContent };
    $("c-carry").click(); const carrying = { row: labRow(), words: $("r-how").textContent };
    $("c-spider").click(); const spider = { row: labRow(), harv: $("c-harv").checked, carry: $("c-carry").checked };
    $("strip-4").children[2].click(); const picked = { row: labRow(), frame: labFrame, harv: $("c-harv").checked, carry: $("c-carry").checked, spider: $("c-spider").checked, on: document.querySelectorAll("#strip-4 .thumb.on").length, others: document.querySelectorAll(".thumb.on").length };
    $("strip-0").children[0].click(); const back = { row: labRow(), harv: $("c-harv").checked };
    // the specimen is the ant now on the Colony page
    setEngine("harvester"); const follows = { harv: labHarv, box: $("c-harv").checked, row: labRow() };
    setEngine("classic"); const again = { harv: labHarv, box: $("c-harv").checked };
    labPlay = true; $("c-play").checked = true;
    return { strips, sheets, was, walking, carrying, spider, picked, back, follows, again };`);
  assert(s.strips.join() === "8,8,2" && s.sheets === "playground playground harvester harvester harvester", "the harvester ant's rows should be there, cut from its own sheet: " + JSON.stringify([s.strips, s.sheets]));
  assert(!s.was.harv && s.was.row === 0, "the lab should open on the playground ant: " + JSON.stringify(s.was));
  assert(s.walking.row === 3 && /^Harvester ant walking, frame/.test(s.walking.words) && s.carrying.row === 4 && /^Harvester ant carrying a seed, frame/.test(s.carrying.words), "the Harvester ant box should put that ant on the dial: " + JSON.stringify([s.walking, s.carrying]));
  assert(s.spider.row === 2 && !s.spider.harv && !s.spider.carry, "the spider takes the dial from it: " + JSON.stringify(s.spider));
  assert(s.picked.row === 4 && s.picked.frame === 2 && s.picked.harv && s.picked.carry && !s.picked.spider && s.picked.on === 1 && s.picked.others === 1, "a picture picked from the harvester's sheet should be the one shown: " + JSON.stringify(s.picked));
  assert(s.back.row === 0 && !s.back.harv, "and one picked from the playground ant's sheet brings that ant back: " + JSON.stringify(s.back));
  assert(s.follows.harv && s.follows.box && s.follows.row === 3 && !s.again.harv && !s.again.box, "the specimen should be the ant now on the Colony page: " + JSON.stringify([s.follows, s.again]));
  return `rows of ${s.strips.join(", ")} pictures; the dial reads "${s.carrying.words}"`;
});

await test("Science lab: another batch is other colonies and the same batch the same ones, so a class can pool its runs; the batch is in the spreadsheet, and a replay uses it", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    const made = Array.from({ length: 50 }, labNewBatch), seeds = new Set();
    for (let b = 1; b <= 60; b++) for (let r = 1; r <= 20; r++) seeds.add(labSeed(b, r));
    set("s-a", "ants"); set("s-a-values", "20"); set("s-mins", 1); set("s-reps", 2);
    const key = rows => JSON.stringify(rows.map(r => [r.home, r.first, r.antsEnd, r.pantryEnd]));
    set("s-batch", 1); const one = key(await labRun(labPlan()));
    set("s-batch", 2); const p2 = labPlan(), two = key(await labRun(p2)), twoAgain = key(await labRun(p2));
    const bad = []; for (const v of ["0", "2.5", "10000", ""]) { set("s-batch", v); try { labPlan(); bad.push("ok"); } catch (e) { bad.push(e); } }
    $("s-batch-new").click(); const pressed = +$("s-batch").value;
    set("s-batch", 37); await labGo();
    const csv = labTable(",").trim().split("\\r\\n"), head = csv[0].split(","), first = csv[1].split(","), summary = $("s-summary").textContent, brief = labBrief();
    // a replay of a run of batch 37 ends on that run's numbers
    const row = lab.rows[1]; $("s-table").tBodies[0].rows[1].cells[0].querySelector("button").click();
    const seed = watch.seed; watch.playing = true; $("w-time").value = $("w-time").max; $("w-time").dispatchEvent(new Event("input", { bubbles: true }));
    for (let i = 0; i < 20000 && !watch.ended; i++) { watchFrame(0.016); if (i % 50 === 0) await labBreath(); }
    const replay = { home: colony.delivered, antsEnd: colony.ants.length }, want = { home: row.home, antsEnd: row.antsEnd };
    $("w-close").click(); location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { first0: window.batch0, made: [Math.min(...made), Math.max(...made), new Set(made).size], seeds: seeds.size, old: [labSeed(1, 1), labSeed(1, 6)], one, two, twoAgain, bad, pressed,
      at: head.indexOf("Batch"), repeatAt: head.indexOf("Repeat"), cell: first[head.indexOf("Batch")], summary, brief: /colonies of batch 37; a classmate with another batch number has other colonies/.test(brief), seed, replay, want,
      max: $("s-reps").max, hint: $("s-batch").closest(".field").querySelector(".hint").textContent };`);
  assert(Number.isInteger(s.first0) && s.first0 >= 1 && s.first0 <= 9999, "a visit should start with a batch of its own: " + s.first0);
  assert(s.made[0] >= 1 && s.made[1] <= 9999 && s.made[2] > 40 && s.seeds === 1200, "batches should be 1 to 9999 and no two runs share a seed: " + JSON.stringify([s.made, s.seeds]));
  assert(s.old[0] === 7932 && s.old[1] === 47527, "batch 1 should be the colonies every run had before: " + s.old);
  assert(s.one !== s.two && s.two === s.twoAgain, "another batch should be other colonies, and the same batch the same: " + JSON.stringify([s.one, s.two, s.twoAgain]));
  assert(s.bad.every(b => b === "The batch must be a whole number from 1 to 9999."), "a batch that is not a whole number from 1 to 9999 should be refused: " + JSON.stringify(s.bad));
  assert(s.pressed >= 1 && s.pressed <= 9999, "New batch: " + s.pressed);
  assert(s.at > 0 && s.repeatAt === s.at + 1 && s.cell === "37" && /^2 colonies of batch 37, each run for 1 minute/.test(s.summary) && s.brief, JSON.stringify([s.at, s.repeatAt, s.cell, s.summary, s.brief]));
  assert(s.seed === 7919 * 2 + 13 + 100003 * 36 && JSON.stringify(s.replay) === JSON.stringify(s.want), "the replay should be of that batch's colony: " + JSON.stringify([s.seed, s.replay, s.want]));
  assert(s.max === "20" && /pool results with classmates/.test(s.hint), "up to twenty repeats, and the form should say what a batch is for: " + s.max + " / " + s.hint);
  return `batch ${s.first0} to begin with; batches 1 and 2 differ, batch 2 twice is the same; up to ${s.max} repeats`;
});

await test("Science lab, harvester ants: over days a setting that only acts through walking ants is refused, with the reason; the table says which rule was used; every trip is in the average", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    $("sk-harvester").click();
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    const tryIt = () => { try { labPlan(); return ""; } catch (e) { return e; } };
    const said = {};
    for (const id of ["leaveRule", "leaveAt", "dayDirs", "alarmedReturn", "seedDensity", "humidity", "maintDamps"]) {
      set("s-a", id); set("s-hlen", "3");
      said[id] = { days: tryIt(), shown: $("s-problem").style.display !== "none" ? $("s-problem").textContent : "", count: $("s-count").textContent };
      set("s-hlen", "morning"); said[id].morning = tryIt(); said[id].after = $("s-problem").style.display;
    }
    set("s-a", "disturb"); set("s-hlen", "3"); set("s-a-values", "none, intruders"); const intruders = tryIt();
    set("s-a-values", "none, debris, rain"); const others = tryIt();
    set("s-a", "seedDensity"); set("s-a-values", "25"); set("f-disturb", "intruders"); const held = tryIt(); set("f-disturb", "none");
    set("s-b", "leaveAt"); const second = tryIt(); set("s-b", "");
    // three days, by the rate rule whatever the form says
    set("s-reps", 1); set("s-batch", 1); const formRule = $("f-leaveRule").value; await labGo();
    const row = lab.rows[0], csv = labTable(",").trim().split("\\r\\n"), head = csv[0].split(","), cells = csv[1].split(","), brief = labBrief();
    // the same colony run again by hand, counting every trip as it is recorded
    const saved = labSnapshot(), c = Object.fromEntries(H_LAB_PARAMS.map(p => [p.id, row[p.id]]));
    hLabSetup(c, labSeed(1, 1)); const w = colony.world; let n = 0, sum = 0; const push = w.trips.push.bind(w.trips); w.trips.push = t => { n++; sum += t.t1 - t.t0; return push(t); };
    let peak = 0; for (let i = 0; i < hLabSteps(lab); i++) { hLabStep("colony"); let out = 0; for (const a of w.ants) if (a.role === "forager" && w.isOut(a)) out++; if (out > peak) peak = out; }
    const all = Math.round(sum / n / 6) / 10, kept = Math.round(w.trips.reduce((s, t) => s + t.t1 - t.t0, 0) / w.trips.length / 6) / 10, onRecord = w.trips.length;
    const byHand = { home: w.delivered, trips: w.tally.departures, ants: w.ants.length };
    labRestore(saved);
    const forDef = $("f-foragers").value, measures = [...$("s-measure").options].map(o => o.textContent), units = $("s-units").textContent, label = $("f-foragers").closest(".field").querySelector("label").textContent, lenHint = $("s-hlen-box").querySelector(".hint").textContent;
    $("sk-classic").click(); const classicUnits = $("s-units").textContent; location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { said, intruders, others, held, second, formRule, row, rule: cells[head.indexOf("What sends a forager out")], fixedLine: /What sends a forager out = rate/.test(brief), n, all, kept, onRecord, peak, byHand, forDef, measures, units, classicUnits, label, lenHint };`);
  for (const id of ["leaveRule", "leaveAt", "dayDirs", "alarmedReturn"]) {
    const o = s.said[id];
    assert(/^Over days, trips are timed and not walked, so ".+" cannot do its work there\. To try it, choose "one morning" at step 3\.$/.test(o.days) && o.shown === o.days && o.count === "", id + " over days should be refused, and the form should say why at once: " + JSON.stringify(o));
    assert(o.morning === "" && o.after === "none", id + " should be allowed for one morning: " + JSON.stringify(o));
  }
  for (const id of ["seedDensity", "humidity", "maintDamps"]) assert(s.said[id].days === "" && s.said[id].shown === "", id + " works over days and should be allowed: " + JSON.stringify(s.said[id]));
  assert(/^Over days there are no intruders/.test(s.intruders) && s.others === "" && /^Over days there are no intruders/.test(s.held) && /"Meetings needed" cannot do its work/.test(s.second), "intruders over days, and a second setting that needs walking: " + JSON.stringify([s.intruders, s.others, s.held, s.second]));
  assert(s.formRule === "meetings" && s.row.leaveRule === "rate" && s.rule === "rate" && s.fixedLine, "a run of days should be recorded as run by the rate rule: " + JSON.stringify([s.formRule, s.row.leaveRule, s.rule, s.fixedLine]));
  assert(s.n > s.onRecord && s.row.tripMin === s.all && s.all !== s.kept, `the average should be of all ${s.n} trips (${s.all} minutes), not the ${s.onRecord} on record (${s.kept}): the table says ${s.row.tripMin}`);
  assert(s.row.outMax >= s.peak * 5 && s.row.outMax <= 800 && s.row.home === s.byHand.home * 5 && s.row.trips === s.byHand.trips * 5 && s.row.antsEnd === s.byHand.ants * 5 && !("homeReal" in s.row) && !("tripsReal" in s.row), "the peak, and every count in real ants and seeds, once: " + JSON.stringify([s.row.outMax, s.peak, s.row.home, s.row.trips, s.row.antsEnd, s.byHand]));
  assert(s.measures.includes("Seeds brought home") && s.measures.includes("Foraging trips") && !s.measures.some(m => /counted in real/.test(m)) && /^Every count is in real ants and real seeds\./.test(s.units) && s.classicUnits === "" && /^Foragers at the start/.test(s.label.trim()) && !/fives/.test(s.label) && s.forDef === "600" && /this page's guesses/.test(s.lenHint), JSON.stringify([s.measures, s.units, s.classicUnits, s.label, s.forDef, s.lenHint]));
  return `refused over days: 4 settings and intruders; three days made ${s.n} trips averaging ${s.all} minutes (the last ${s.onRecord} average ${s.kept})`;
});

await test("harvester ants: Aunt Hillary is not told the page is full when every ant is shown, and is told the rule for a pile that the engine uses", async () => {
  const s = await run(`setEngine("harvester");
    const full = () => /showing as many ants as it can/.test(hSense());
    const five = { said: full(), ants: colony.world.ants.length, most: colony.world.n(colony.world.p.maxShown) };
    hSetScale(1); const w = colony.world;
    const every = { said: full(), ants: w.ants.length, most: w.n(w.p.maxShown) };
    while (w.ants.length < every.most) w.ants.push({ ...w.ants.find(a => a.role === "maint"), id: 1e6 + w.ants.length });
    const atMost = { said: full(), ants: w.ants.length };
    const prompt = hHarvesterPrompt(hKnown(), null);
    hSetScale(5);
    return { five, every, atMost, rule: /has a small chance of going out as a forager itself \\(about 1 in 700 at each meeting for a nest maintenance worker, 1 in 1150 for a patroller\\)/.test(prompt),
      old: /meet enough of them, close together, go out as foragers/.test(prompt) || /How many meetings it takes is this page's guess/.test(prompt), guess: /The chance at each meeting is this page's guess/.test(prompt),
      tip: H_TIPS.crumb, title: $("tool-crumb").title };`);
  assert(!s.five.said && !s.every.said && s.every.ants > s.five.most && s.every.most === s.five.most * 5, "with room to spare she should not be told the page is full: " + JSON.stringify([s.five, s.every]));
  assert(s.atMost.said, "and when it is full she should be: " + JSON.stringify(s.atMost));
  assert(s.rule && !s.old && s.guess, "her account of what a pile does should be the engine's rule: " + JSON.stringify([s.rule, s.old, s.guess]));
  assert(/foragers walk right over a pile unless the patrollers found it first; here they take it at any hour/.test(s.tip) && /walk right over a pile/.test(s.title), "the Seeds tool should say how the field differs: " + s.tip);
  return `every ant shown: ${s.every.ants} ants, room for ${s.every.most}`;
});

await test("links to the guides, the making-of, the prompts and the source are there whichever ants are showing, and work from a folder; the artifact's go to the site", async () => {
  const s = await run(`const links = () => [...document.querySelectorAll("footer.foot a")].map(a => a.getAttribute("href"));
    const seen = () => { const r = document.querySelector("footer.foot").getBoundingClientRect(); return r.width > 100 && r.height > 10; };
    const classic = { links: links(), seen: seen(), play: [...document.querySelectorAll("#view-colony .hint.classic-only a")].map(a => a.getAttribute("href")) };
    setEngine("harvester"); const harv = { seen: seen(), guide: [...document.querySelectorAll("#view-colony .hint.harvester-only a")].map(a => a.getAttribute("href")) };
    location.hash = "#science"; await new Promise(r => setTimeout(r, 100)); const science = seen();
    location.hash = "#lab"; await new Promise(r => setTimeout(r, 100)); const sprite = seen();
    location.hash = "#colony"; await new Promise(r => setTimeout(r, 100)); setEngine("classic");
    return { classic, harv, science, sprite, site: [...document.querySelectorAll("a[href]")].filter(a => /toontalk\\.github\\.io\\/ant-colony-lab/.test(a.getAttribute("href"))).length,
      wide: document.documentElement.scrollWidth <= innerWidth, desc: document.querySelector('meta[name="description"]').content };`);
  const want = ["student-guide.html", "teacher-guide.html", "making-of.html", "prompts.html"];
  assert(want.every(h => s.classic.links.includes(h)) && s.classic.links.some(h => /github\.com\/ToonTalk\/ant-colony-lab/.test(h)), "the footer's links: " + s.classic.links.join(" "));
  assert(s.classic.seen && s.harv.seen && s.science && s.sprite && s.wide, "the footer should show on every view and with either ants: " + JSON.stringify([s.classic.seen, s.harv.seen, s.science, s.sprite, s.wide]));
  assert(s.site === 0 && s.harv.guide.includes("student-guide.html") && s.harv.guide.includes("teacher-guide.html") && s.classic.play.includes("student-guide.html#playground"), "links to the page's own files should work from a folder, and the Playground's goes to its part of the student guide: " + JSON.stringify([s.site, s.harv.guide, s.classic.play]));
  assert(/harvester ants/.test(s.desc) && /Science lab/.test(s.desc), "the description: " + s.desc);
  for (const h of want) assert(fs.existsSync(new URL("../" + h, import.meta.url)), h + " should be in the folder beside the page");
  const art = fs.readFileSync(new URL("../ant-colony-lab.html", import.meta.url), "utf8");
  for (const h of want) assert(art.includes(`href="https://toontalk.github.io/ant-colony-lab/${h}"`) && !art.includes(`href="${h}`), "the artifact's link to " + h + " should go to the site");
  assert(art.includes('href="https://toontalk.github.io/ant-colony-lab/student-guide.html#playground"'), "the artifact's link to Part 1 of the student guide should go to the site");
  return `${s.classic.links.length} links in the footer`;
});

await test("the Gemini Canvas copy: Aunt Hillary asks Gemini with no key and no abort signal, moves past a model that is refused, and says why when all are, offering its own code for a Canvas of your own; its links go to the site; the artifact's pictures are in scripts small enough for claude.ai", async () => {
  const canvas = await openPage({ file: "ant-colony-lab-canvas.html" });
  let s;
  try {
    // Canvas's frame has no built-in model, so there the AI settings box is drawn at once, before the end of the page
    // (where the page's own code is gathered). The test page is given the same start.
    await canvas.send("Page.addScriptToEvaluateOnNewDocument", { source: "Object.defineProperty(window, 'LanguageModel', { value: undefined, configurable: true });" });
    await canvas.fresh();
    s = await canvas.evaluate(`(async () => {
      const out = { edition: EDITION, provider: ai.provider, sent: [], firstSettings: document.getElementById("g-settings").textContent.replace(/\\s+/g, " ") };
      const real = window.fetch;
      let refuseAll = false;
      window.fetch = async (url, init) => {         // Gemini, faked: the first model is refused, as in Canvas on some days
        if (!String(url).includes("generativelanguage")) return real(url, init);
        out.sent.push({ model: String(url).replace(/.*models\\/|:generate.*/g, ""), keyless: String(url).endsWith("?key="), signal: !!init.signal });
        if (refuseAll || url.includes("gemini-3-flash-preview")) return new Response(JSON.stringify({ error: { message: "Permission denied on the service" } }), { status: 403 });
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hello, Anteater. My foragers are resting." }] } }] }), { status: 200 });
      };
      out.answer = await new Promise(res => speak("How are you?", null, (t, partial) => { if (!partial) res(t); }));
      out.own = { code: canvasOwn.code, why: canvasOwn.why, early: !!document.querySelector("#canvasOwn") };   // one refused model name is no reason for the card
      refuseAll = true; canvasModel = "";
      await new Promise(res => speak("And now?", null, () => res()));
      await new Promise(r => setTimeout(r, 200));
      out.error = [...document.querySelectorAll(".err .body")].map(e => e.textContent).at(-1) || "";
      const card = () => (document.querySelector("#canvasOwn")?.innerText || "").replace(/\\s+/g, " ");
      out.own.card = card();                               // the card opens by itself, the first time
      document.querySelector("#canvasOwnClose").click();
      await new Promise(res => speak("Once more?", null, () => res()));
      await new Promise(r => setTimeout(r, 200));
      out.own.again = card(); out.own.error2 = [...document.querySelectorAll(".err .body")].map(e => e.textContent).at(-1) || "";
      showSettings(true);                                  // and AI settings has a button for it
      out.own.settings = document.getElementById("g-settings").textContent.replace(/\\s+/g, " ");
      document.getElementById("s-own").click();
      out.own.byHand = card();
      const k = document.getElementById("canvasOwnCopy").getBoundingClientRect();
      out.own.at = { x: k.left + k.width / 2, y: k.top + k.height / 2 };
      out.own.onTop = document.elementFromPoint(out.own.at.x, out.own.at.y)?.id === "canvasOwnCopy";
      out.relative = [...document.querySelectorAll("a[href]")].filter(a => /^(student-guide|teacher-guide|making-of|prompts)\\.html/.test(a.getAttribute("href"))).length;
      return out;
    })()`);
    // The press on "Copy the code" is a real one: a copy is allowed only in a press, on a page that has the focus.
    await canvas.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    for (const type of ["mousePressed", "mouseReleased"]) await canvas.send("Input.dispatchMouseEvent", { type, x: s.own.at.x, y: s.own.at.y, button: "left", clickCount: 1 });
    await new Promise(r => setTimeout(r, 400));
    s.own.copied = await canvas.evaluate(`document.getElementById("canvasOwnSaid").textContent`);
  } finally { await canvas.close(); }
  assert(s.edition === "canvas" && s.provider === "gemfree", "the Canvas copy should speak through Gemini with no key: " + s.edition + " " + s.provider);
  assert(s.answer === "Hello, Anteater. My foragers are resting." && s.sent[0].model === "gemini-3-flash-preview" && s.sent[1].model !== s.sent[0].model, "after a refusal it should try the next model and show the answer: " + JSON.stringify(s.sent.slice(0, 2)) + " " + s.answer);
  assert(s.sent.every(x => x.keyless && !x.signal), "every call with an empty key and no signal: " + JSON.stringify(s.sent));
  assert(/403: Permission denied/.test(s.error) && /signed in to Google/.test(s.error), "when every model is refused, the page should quote Gemini and say why: " + s.error);
  assert(s.relative === 0, "the Canvas copy's links should go to the site: " + s.relative + " relative");
  // A Canvas of your own: the copy hands over its own code (tools/canvas-own.mjs), for the reader Gemini refuses.
  const built = fs.readFileSync(new URL("../ant-colony-lab-canvas.html", import.meta.url), "utf8");
  assert(s.own.code === built, "the Canvas copy's own code should be its file, character for character: " + (s.own.why || s.own.code.length + " against " + built.length));
  // A public Canvas link is a snapshot of the code, so the copy must not name its own link: the build takes it out.
  assert(!/share\.gemini\.google/.test(built) && /Also on <a href="https:\/\/toontalk\.github\.io\/ant-colony-lab\/"[^>]*>the web<\/a>/.test(built), "the Canvas copy should hold no Canvas link, and its footer should point to the web version");
  assert(!s.own.early, "one refused model name should not open the card");
  assert(/press “Copy the code” at the top of this page and follow the steps beside it for a Canvas of your own, where it answers/.test(s.error) && !/Copy Canvas/.test(s.error), "the refusal should name the button: " + s.error);
  assert(/A Canvas of your own/.test(s.own.card) && /choose Canvas, and ask for “a hello page”/.test(s.own.card) && /press Code, select all of it, and paste/.test(s.own.card) && /Press Preview: Ant Colony Lab, with Gemini answering/.test(s.own.card), "the card should open by itself with its four steps: " + s.own.card);
  assert(s.own.again === "" && /Copy the code/.test(s.own.error2), "a second refusal should not open the card again: " + s.own.again.slice(0, 80));
  assert(/If Gemini refuses you here, make a Canvas of your own, where it answers\./.test(s.firstSettings), "the AI settings box, as first drawn, should offer a Canvas of your own: " + s.firstSettings.slice(0, 300));
  assert(/If Gemini refuses you here, make a Canvas of your own, where it answers\./.test(s.own.settings) && /A Canvas of your own/.test(s.own.byHand), "AI settings should have a button that opens the card: " + s.own.settings.slice(-200));
  assert(s.own.onTop && /^Copied: [\d.]+ MB of code\. Now steps 2 to 4\.$/.test(s.own.copied), "a press on Copy the code should copy it: " + s.own.onTop + " " + s.own.copied);
  for (const f of ["index.html", "ant-colony-lab.html"]) assert(!fs.readFileSync(new URL("../" + f, import.meta.url), "utf8").includes("canvasOwnCode"), f + " should not carry the Canvas copy's own code");
  const art = fs.readFileSync(new URL("../ant-colony-lab.html", import.meta.url), "utf8");
  const sizes = [...art.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => Buffer.byteLength(m[1]));
  assert(sizes.length >= 3 && sizes.every(n => n < 800 * 1024), "claude.ai's frame drops a script much over 800 KB; the artifact's are " + sizes.map(n => Math.round(n / 1024) + " KB").join(", "));
  return `${s.sent.length} calls, ${s.sent.map(x => x.model).join(", ")}; the artifact's scripts ${sizes.map(n => Math.round(n / 1024)).join(", ")} KB`;
});

await test("the claude.ai artifact opened from its public link (sample withheld) says why Aunt Hillary can't talk, how to get a copy of your own and where she can; with sample, and on the site, nothing of that", async () => {
  const look = `(async () => {
    const box = document.getElementById("g-settings");
    const out = { edition: EDITION, open: box.style.display !== "none", text: box.textContent, links: [...box.querySelectorAll("a")].map(a => a.href) };
    out.answer = await new Promise(res => speak("Hello?", null, (t, partial) => { if (!partial) res(t); }));
    await new Promise(r => setTimeout(r, 100));
    const err = [...document.querySelectorAll(".err .body")].at(-1);
    out.error = err ? err.textContent : ""; out.errLinks = err ? err.querySelectorAll("a").length : 0;
    return out;
  })()`;
  const visit = async fake => {
    const art = await openPage({ file: "ant-colony-lab.html" });
    try {
      await art.send("Page.addScriptToEvaluateOnNewDocument", { source: fake });
      await art.fresh();
      return await art.evaluate(look);
    } finally { await art.close(); }
  };
  const link = await visit(`window.claude = { use: async c => null };`);
  const named = await visit(`window.claude = { use: async c => c === "sample" ? async () => ({ text: "Hello, Anteater." }) : null };`);
  const site = await page.evaluate(`({ text: document.getElementById("g-settings").textContent, withheld: sampleWithheld() })`);
  assert(link.edition === "artifact" && link.open && /public link/.test(link.text) && /press Duplicate at the top right/.test(link.text), "the note should be in the open AI settings: " + JSON.stringify(link));
  assert(!link.links.some(h => /^mailto:/.test(h)), "the note should ask for no email: " + link.links);
  for (const h of ["https://toontalk.github.io/ant-colony-lab/", "https://share.gemini.google/JJxEqLLXeMz1"]) assert(link.links.includes(h), "the note should link " + h + ": " + link.links);
  assert(!/Sign in/.test(link.text), "a link visitor should not be told to sign in: " + link.text);
  assert(link.answer === null && /public link/.test(link.error) && link.errLinks === 2, "asking should give the same note, with its links: " + link.error);
  assert(!named.open && !/public link/.test(named.text) && named.answer === "Hello, Anteater.", "with sample the page should be as before: " + JSON.stringify(named));
  assert(!site.withheld && !/public link/.test(site.text), "the site should say nothing of it: " + site.text);
  return "note, 2 links, and the same on asking";
});

await test("Science lab, harvester ants: returning foragers held back, and beads, are experiments on one morning; the chart through the morning has a line for each setting and its numbers; over days they are refused", async () => {
  const s = await run(`location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    $("sk-harvester").click();
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    const tryIt = () => { try { labPlan(); return ""; } catch (e) { return e; } };
    const idea = re => [...$("s-ideas").children].find(b => re.test(b.textContent));
    // a starter fills in the form, and puts back anything that an earlier one had moved
    set("f-standIn", 1); idea(/comes home for a while/).click();
    const form = { a: $("s-a").value, values: $("s-a-values").value, show: $("s-measure").value, standIn: $("f-standIn").value, group: $("s-measure").querySelector("optgroup").label, series: [...$("s-measure").querySelectorAll("optgroup option")].map(o => o.value).join() };
    set("s-hlen", "3"); const days = tryIt(); set("s-a", "seedDensity"); set("f-holdFor", 3); const daysHeld = tryIt(); set("f-holdFor", 0); set("f-beadGap", 10); const daysBeads = tryIt(); set("f-beadGap", 0); const daysFine = tryIt();
    set("s-hlen", "morning"); idea(/comes home for a while/).click(); set("s-a-values", "0, 10"); set("s-reps", 2); set("s-batch", 1);
    await labGo();
    const rows = lab.rows.map(r => ({ hold: r.holdFor, recover: r.recover, boxed: r.boxed, mins: r.by.dep.length, late: r.by.dep.slice(160, 165).reduce((a, b) => a + b, 0), chamber: r.by.chamber[164], trips: r.trips, sum: r.by.dep.reduce((a, b) => a + b, 0) }));
    const box = $("s-chart"), table = () => $("s-chart").querySelectorAll("table.mini tbody tr");
    const chart = { title: box.querySelector(".viz-title").textContent, chips: [...box.querySelectorAll(".viz-pick .chip")].map(c => c.textContent + ":" + c.getAttribute("aria-pressed")).join(), lines: box.querySelectorAll("polyline.mean").length, did: box.querySelectorAll("line.did").length,
      first: table()[0].cells[0].textContent, last: [...table()].at(-1).cells[0].textContent, rows: table().length, head: [...box.querySelectorAll("table.mini th")].map(t => t.textContent).join("|"), hint: $("s-chart-hint").textContent, label: box.querySelector("svg").getAttribute("aria-label") };
    box.querySelectorAll(".viz-pick .chip")[1].click();
    const all = { title: $("s-chart").querySelector(".viz-title").textContent, rows: table().length, wide: document.documentElement.scrollWidth <= innerWidth };
    const brief = labBrief(), head = labTable(",").split("\\r\\n")[0];
    set("s-measure", "recover"); const dots = { n: $("s-chart").querySelectorAll("circle.dot").length, hint: $("s-chart-hint").textContent };
    // a replay is the same colony, so its foragers are collected too
    const saved = labSnapshot(), c = Object.fromEntries(H_LAB_PARAMS.map(p => [p.id, lab.rows[2][p.id]])); hLabSetup(c, labSeed(1, 1));
    for (let i = 0; i < 163 * 120; i++) hLabStep("ant");
    const replay = { held: colony.world.held.length, holding: colony.world.holdReturns, said: colony.world.events.some(e => /begun collecting my foragers/.test(e.text)) }; labRestore(saved);
    // the beads, as they were tried in the field: with the trail patrollers taken away
    idea(/beads that smell of patrollers/).click();
    const beadForm = { a: $("s-a").value, values: $("s-a-values").value, takeAway: $("f-takeAway").value };
    set("s-a-values", "10, 45"); set("s-reps", 1); set("s-batch", 1); await labGo();
    const beads = lab.rows.map(r => ({ gap: r.beadGap, trips: r.trips, first: r.first })), beadChips = [...$("s-chart").querySelectorAll(".viz-pick .chip")].map(c => c.textContent).join(), beadDid = $("s-chart").querySelectorAll("line.did").length;
    const rules = /Two experiments from the field can be repeated in a run of one morning/.test(H_LAB_RULES) && /There the model and the field disagree/.test(H_LAB_RULES);
    $("sk-classic").click(); const classic = $("s-measure").querySelector("optgroup") === null; location.hash = "#colony"; await new Promise(r => setTimeout(r, 100));
    return { form, days, daysHeld, daysBeads, daysFine, rows, chart, all, brief: [/THROUGH THE MORNING/.test(brief), /foragers waiting in the entrance chamber: /.test(brief), /The chart on screen shows: Foragers leaving each minute, through the morning/.test(brief)], head, dots, replay, beadForm, beads, beadChips, beadDid, rules, classic };`);
  assert(s.form.a === "holdFor" && s.form.values === "0, 3, 10" && s.form.show === "t:dep" && s.form.standIn === "5" && /^Through the morning/.test(s.form.group) && s.form.series === "t:dep,t:ret,t:chamber,t:out", "the starter should fill in the form: " + JSON.stringify(s.form));
  assert(/^Over days, trips are timed and not walked, so "Minutes returns are held" cannot do its work there/.test(s.days) && /^Over days nobody collects foragers or drops beads/.test(s.daysHeld) && /^Over days nobody collects foragers or drops beads/.test(s.daysBeads) && s.daysFine === "", "over days: " + JSON.stringify([s.days, s.daysHeld, s.daysBeads, s.daysFine]));
  assert(s.rows.length === 4 && s.rows.every(r => r.mins === 485 && r.sum === r.trips), "each morning should be followed for its 485 minutes, and every departure counted: " + JSON.stringify(s.rows));
  for (const r of s.rows) assert(r.hold === 0 ? r.boxed === 0 && r.recover > 60 && r.recover < 160 && r.late > 60 : r.boxed > 100 && r.boxed % 5 === 0 && r.recover < 40 && r.late <= 15 && r.chamber <= 10, "with returns held for ten minutes hardly anyone should be leaving by the end, and with none held nothing should change: " + JSON.stringify(r));
  assert(s.chart.title === "Foragers leaving each minute" && s.chart.chips === "Around the collecting:true,The whole morning:false" && s.chart.lines === 2 && s.chart.did === 1, "the chart: " + JSON.stringify(s.chart));
  assert(s.chart.first === "8:24" && s.chart.last === "8:59" && s.chart.rows === 36 && s.chart.head === "Time|Minutes returns are held 0|Minutes returns are held 10" && /nine o'clock, where this chart stops/.test(s.chart.hint) && /The numbers are in the table under the chart/.test(s.chart.label), "the numbers under the chart: " + JSON.stringify(s.chart));
  assert(/averaged over each 5 minutes/.test(s.all.title) && s.all.rows === 97 && s.all.wide, "the whole morning, in fives: " + JSON.stringify(s.all));
  assert(s.brief.every(Boolean), "the lab guide should be told what happened minute by minute: " + JSON.stringify(s.brief));
  assert(/Minutes returns are held,Seconds between beads,/.test(s.head) && /"Leaving after the collecting, as % of before",Foragers collected in the box,/.test(s.head), "the spreadsheet: " + s.head);
  assert(s.dots.n === 4 && /^Each dot is one colony/.test(s.dots.hint), "the other measures are still dots: " + JSON.stringify(s.dots));
  assert(s.replay.held > 0 && s.replay.holding && s.replay.said, "a replay should collect the foragers too: " + JSON.stringify(s.replay));
  assert(s.beadForm.a === "beadGap" && s.beadForm.values === "0, 1, 10, 45, 180" && s.beadForm.takeAway === "trail", "the beads starter: " + JSON.stringify(s.beadForm));
  assert(s.beads[0].gap === 10 && s.beads[0].trips > 2500 && s.beads[0].first >= 30 && s.beads[0].first < 33 && s.beads[1].gap === 45 && s.beads[1].trips === 0 && s.beads[1].first === "", "beads 10 seconds apart should start the day and 45 seconds apart should not: " + JSON.stringify(s.beads));
  assert(s.beadChips === "Around the beads,The whole morning" && s.beadDid === 2 && s.rules && s.classic, JSON.stringify([s.beadChips, s.beadDid, s.rules, s.classic]));
  const held = s.rows.filter(r => r.hold === 10);
  return `returns held 10 minutes: ${held.map(r => r.boxed).join(" and ")} foragers collected, leaving at ${held.map(r => r.recover).join(" and ")}% of the rate before in the next 3 minutes; beads 10 s apart: first forager ${s.beads[0].first} minutes after sunrise, ${s.beads[0].trips} trips; 45 s apart: none`;
});

await test("harvester ants: every ant is shown to start with; if the page runs slowly it offers one ant for five, once, and what is chosen is remembered", async () => {
  // a first visit, with nothing remembered
  await page.evaluate(`try { localStorage.removeItem("ant-colony-lab-scale"); } catch {} 0`);
  await page.fresh();
  const s = await run(`
    const start = { scale: hScale, pressed: $("z-all").getAttribute("aria-pressed") + "/" + $("z-five").getAttribute("aria-pressed"), order: [...$("z-all").parentNode.children].map(b => b.id).join() };
    $("e-harvester").click(); await new Promise(r => setTimeout(r, 100));
    const ants = colony.world.ants.length, standIn = colony.world.p.standIn, shown = () => $("slow").style.display !== "none" && $("slow").getBoundingClientRect().height > 0;
    paused = false;
    // sixty pictures a second: no offer
    for (let i = 0; i < 600; i++) hSlowWatch(1 / 60); const quick = shown();
    // ten a second: not at once, and a spell with the tab away is not counted; then long enough
    for (let i = 0; i < 25; i++) hSlowWatch(0.1); const soon = shown(); hSlowWatch(30);
    for (let i = 0; i < 80; i++) hSlowWatch(0.1); const slow = shown(), words = $("slow-body").textContent, focus = document.activeElement.id, fits = $("slow").getBoundingClientRect().right <= innerWidth && $("slow").getBoundingClientRect().left >= 0;
    $("slow-keep").click(); const kept = { shown: shown(), scale: hScale };
    for (let i = 0; i < 200; i++) hSlowWatch(0.1); const again = shown();
    // on another visit it would ask again; taking the offer starts the smaller colony, and that is remembered
    hSlow.asked = false; for (let i = 0; i < 100; i++) hSlowWatch(0.1); const asked2 = shown();
    $("slow-five").click(); const took = { shown: shown(), scale: hScale, ants: colony.world.ants.length, standIn: colony.world.p.standIn, stored: localStorage.getItem("ant-colony-lab-scale"), pressed: $("z-five").getAttribute("aria-pressed") };
    hSlow.asked = false; for (let i = 0; i < 200; i++) hSlowWatch(0.1); const five = shown();
    paused = true; return { start, ants, standIn, quick, soon, slow, words, focus, fits, kept, again, asked2, took, five };`);
  await page.fresh();
  const next = await page.evaluate(`hScale`);
  await page.evaluate(`try { localStorage.removeItem("ant-colony-lab-scale"); } catch {} 0`);
  assert(s.start.scale === 1 && s.start.pressed === "true/false" && s.start.order === "z-all,z-five" && s.ants > 600 && s.standIn === 1, "the page should start with every ant shown: " + JSON.stringify([s.start, s.ants, s.standIn]));
  assert(!s.quick && !s.soon && s.slow && s.fits && s.focus === "slow-five", "the offer should come only after six seconds of slow pictures: " + JSON.stringify([s.quick, s.soon, s.slow, s.fits, s.focus]));
  assert(/^With every ant shown, \d+ of them, this computer is drawing only about 10 pictures a second\. With one ant standing for five real ones there is a fifth of the work to do, and the ants follow the same rules\. Switching starts a new colony\.$/.test(s.words), s.words);
  assert(!s.kept.shown && s.kept.scale === 1 && !s.again, "Keep every ant should close the offer for the rest of the visit: " + JSON.stringify([s.kept, s.again]));
  assert(s.asked2 && !s.took.shown && s.took.scale === 5 && s.took.ants < 200 && s.took.standIn === 5 && s.took.stored === "5" && s.took.pressed === "true" && !s.five, "taking the offer: " + JSON.stringify([s.asked2, s.took, s.five]));
  assert(next === 5, "the next visit should start with what was chosen: " + next);
  return `${s.ants} ants to start with; at ten pictures a second the page offered one ant for five, and then showed ${s.took.ants}`;
});

await test("harvester ants: Life size shows the same ground with every ant as small as it really is; the picture can be brought closer and moved, an ant followed, and the map comes back as it was", async () => {
  const s = await run(`
    $("e-harvester").click(); await new Promise(r => setTimeout(r, 150));
    const w = colony.world, near = (a, b, by = 1e-6) => Math.abs(a - b) <= by, box = el => el.getBoundingClientRect(), seen = el => el.style.display !== "none" && box(el).width > 0;
    hSpeed = 60; paused = false; let n = 0; while (w.clock < 7.5 * 3600 && n++ < 6000) stepHarvester(2);
    paused = true; hSpeed = 10; hShowSpeed(); hSync(); render();
    const cv = $("world"), r = box(cv), ev = (t, x, y, more = {}) => { const e = new PointerEvent(t, { clientX: r.left + x, clientY: r.top + y, pointerType: "mouse", pointerId: 1, button: 0, bubbles: true, cancelable: true, ...more }); cv.dispatchEvent(e); return e; };
    const far = w.ants.find(a => w.isOut(a) && Math.hypot(a.x, a.y) > 1.2 && Math.abs(a.x) < 3 && Math.abs(a.y) < 3);
    const onMap = () => { const out = w.ants.filter(a => w.isOut(a) && a.view && !a.view.hidden); return out.length > 20 && out.every(a => near(a.view.x, colony.W / 2 + a.x * colony.ppm, 0.01) && near(a.view.y, colony.H / 2 - a.y * colony.ppm, 0.01)); };
    const before = { onMap: onMap(), size: colony.sizeMul, tool, panel: seen($("lf")), look: seen($("tool-look")), button: seen($("v-life")), body: H_BODY_PX * SPRITE_K * colony.sizeMul, real: w.p.antLength * colony.ppm };

    // coming in: the picture closes on the nest until an ant is as large as it was, and now that is its true size
    $("v-life").click(); render();
    const life = { on: hCam.life, pressed: $("v-life").getAttribute("aria-pressed") + "/" + $("v-ground").getAttribute("aria-pressed"), z: hCam.z, at: [hCam.x, hCam.y], size: colony.sizeMul, tool, speed: hSpeed, tip: $("tip").textContent,
      body: H_BODY_PX * SPRITE_K * colony.sizeMul, real: w.p.antLength * hK(), across: $("lf-across").textContent, acrossOK: near(parseFloat($("lf-across").textContent), colony.W / hK() * 100, 0.6),
      rule: $("lf-rule-n").textContent, ruleOK: near(parseFloat($("lf-rule").style.width), parseFloat($("lf-rule-n").textContent) / 100 * hK(), 0.5), panel: seen($("lf")), look: seen($("tool-look")), sizeOff: $("n-size").disabled,
      inside: box($("lf")).right <= r.right && box($("lf")).left >= r.left, tips: ["v-life", "lf-in", "lf-out", "lf-nest", "lf-all", "lf-mini", "tool-look"].every(id => $(id).title.length > 10),
      hole: w.p.entranceWide * hK(), seed: w.p.seedLength * hK() };

    // the wheel brings the picture closer and the ground under the pointer stays where it is
    const px = 200, py = 150, wx = hMX(px), wy = hMY(py), z0 = hCam.z;
    const we = new WheelEvent("wheel", { clientX: r.left + px, clientY: r.top + py, deltaY: -200, bubbles: true, cancelable: true }); cv.dispatchEvent(we);
    const wheel = { closer: hCam.z > z0 * 1.2, held: near(hMX(px), wx, 1e-9) && near(hMY(py), wy, 1e-9), stopped: we.defaultPrevented, size: near(H_BODY_PX * SPRITE_K * colony.sizeMul, w.p.antLength * hK(), 1e-6) };

    // a drag with the Look tool moves the ground with the pointer
    const c0 = [hCam.x, hCam.y], k = hK();
    ev("pointerdown", 300, 300); ev("pointermove", 320, 310); ev("pointermove", 340, 320); ev("pointerup", 340, 320);
    const drag = near(hCam.x, c0[0] - 40 / k, 1e-9) && near(hCam.y, c0[1] + 20 / k, 1e-9);

    // a tap on an ant follows it: the picture stays on it as it walks, and says what it is doing
    hLookAt(far.x, far.y); hSync(); render();
    ev("pointerdown", far.view.x, far.view.y); ev("pointerup", far.view.x, far.view.y);
    const picked = hCam.follow === far; hSpeed = 2; for (let i = 0; i < 40; i++) stepHarvester(0.5); hSync(); render(); await new Promise(r => setTimeout(r, 600)); render();
    const follow = { picked, moved: Math.hypot(far.x - c0[0], far.y - c0[1]) > 0.01, kept: !w.isOut(far) || (near(hCam.x, far.x, 1e-9) && near(hCam.y, far.y, 1e-9)), middle: !w.isOut(far) || (near(far.view.x, colony.W / 2, 0.5) && near(far.view.y, colony.H / 2, 0.5)), words: $("tip").textContent };
    // and a tap on bare ground lets it go
    const free = [[40, colony.H - 40], [colony.W - 40, 40], [40, 40], [colony.W - 40, colony.H - 40]].find(([x, y]) => !w.ants.some(a => a.view && !a.view.hidden && Math.hypot(a.view.x - x, a.view.y - y) < 60));
    ev("pointerdown", free[0], free[1]); ev("pointerup", free[0], free[1]); follow.let = hCam.follow === null;

    // as close as it goes, as far as it goes, and never past the edge of the ground
    hZoomBy(1e6); const closest = { z: near(hCam.z, hLifeZMax(), 1e-9), body: w.p.antLength * hK(), in: $("lf-in").disabled, says: $("lf-says").textContent };
    hPanBy(-1e7, -1e7); const corner = { left: hMX(0), top: hMY(0), edge: [-w.w / 2, w.h / 2] };
    hZoomBy(1e-6); render(); const whole = { z: hCam.z, at: [hCam.x, hCam.y], out: $("lf-out").disabled, says: $("lf-says").textContent, body: w.p.antLength * hK(), across: $("lf-across").textContent, left: hMX(0), right: hMX(colony.W) };

    // the panel: Nest, All of it, the small map; and the keys
    $("lf-nest").click(); const nest = { z: near(hCam.z, hLifeZ0(), 1e-9), at: [hCam.x, hCam.y] };
    const mb = box($("lf-mini")); $("lf-mini").dispatchEvent(new PointerEvent("pointerdown", { clientX: mb.left + mb.width * 0.25, clientY: mb.top + mb.height * 0.5, pointerId: 3, bubbles: true, cancelable: true }));
    const mini = { x: hCam.x, want: -0.25 * colony.W / colony.ppm, y: hCam.y };
    $("lf-all").click(); const all = { z: hCam.z, at: [hCam.x, hCam.y] };
    $("lf-nest").click(); $("lf-in").focus();
    const key = k => $("lf-in").dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    const kz = hCam.z; key("+"); const plus = hCam.z / kz; key("-"); const minus = hCam.z / kz; key("ArrowRight"); const right = hCam.x * hK(); key("ArrowUp"); const up = hCam.y * hK(); key("0"); const home = [hCam.x, hCam.y];
    const keys = { plus, minus, right, up, step: Math.min(colony.W, colony.H) / 5, home };

    // the other tools work through the camera: seeds land where the pointer is, the right button drags the ground, two fingers pinch it
    hLookAt(2, 1); $("tool-crumb").click(); render();
    const s0 = w.seeds.length, tx = hMX(260), ty = hMY(240);
    ev("pointerdown", 260, 240); ev("pointerup", 260, 240); hSync();
    const fresh = w.seeds.slice(s0), seeds = { n: fresh.length, near: fresh.every(q => Math.hypot(q.x - tx, q.y - ty) < 0.05 * Math.sqrt(fresh.length) + 1e-6), drawn: fresh.length && colony.crumbs.length >= fresh.length };
    const s1 = w.seeds.length, c1 = [hCam.x, hCam.y];
    ev("pointerdown", 300, 300, { button: 2, buttons: 2 }); ev("pointermove", 330, 300, { button: -1, buttons: 2 }); ev("pointerup", 330, 300, { button: 2 });
    const rightDrag = { moved: near(hCam.x, c1[0] - 30 / hK(), 1e-9), seeds: w.seeds.length - s1, tool };
    const z1 = hCam.z, mid = [hMX(250), hMY(300)], t = { pointerType: "touch" };
    ev("pointerdown", 200, 300, { ...t, pointerId: 11 }); ev("pointerdown", 300, 300, { ...t, pointerId: 12 }); ev("pointermove", 400, 300, { ...t, pointerId: 12 });
    const pinch = { by: hCam.z / z1, held: near(hMX(300), mid[0], 1e-9) && near(hMY(300), mid[1], 1e-9) };
    ev("pointerup", 400, 300, { ...t, pointerId: 12 }); ev("pointerup", 200, 300, { ...t, pointerId: 11 }); pinch.seeds = w.seeds.length - s1;
    // on the mound a drop is refused, with a reason
    hLookAt(0, 0); const s2 = w.seeds.length; ev("pointerdown", colony.W / 2 + 30, colony.H / 2); ev("pointerup", colony.W / 2 + 30, colony.H / 2); const mound = { seeds: w.seeds.length - s2, tip: $("tip").textContent };

    // Paths, close up: every ant keeps its whole path, and the picture is drawn from those
    $("lf-nest").click(); $("c-paths").click(); hSpeed = 2;
    stepHarvester(0.5); hSync(); netFrame(); const began = new Map(w.ants.filter(a => w.isOut(a)).map(a => [a.id, [a.x, a.y]]));
    for (let i = 0; i < 80; i++) { stepHarvester(0.5); hSync(); netFrame(); } render(); hWinWork(Infinity); render(); hLifeSays();
    const kept = w.ants.filter(a => began.has(a.id) && a.view && a.view.hist && a.view.hist.n > 1), firstOK = kept.filter(a => { const p = began.get(a.id), h = a.view.hist; return Math.hypot(h.xy[0] - p[0], h.xy[1] - p[1]) < 1e-5; });
    const paths = { n: kept.length, first: firstOK.length, points: hHistN, z: hCam.z, win: !!hWin && [hWin.cw, hWin.ch], says: $("lf-says").textContent };
    $("lf-all").click(); render(); paths.far = !!hWin; paths.farSays = $("lf-says").textContent; paths.farPoints = hHistN;
    $("c-paths").click(); $("lf-nest").click(); hLifeSays(); paths.off = $("lf-says").textContent; paths.offPoints = hHistN; paths.offLists = w.ants.filter(a => a.view && a.view.hist).length;

    // if the pictures come slowly it offers the map, once
    $("tool-look").click(); paused = false; hSlow.askedLife = false; const offer = () => seen($("slow"));
    for (let i = 0; i < 600; i++) hSlowWatch(1 / 60); const quick = offer();
    for (let i = 0; i < 110; i++) hSlowWatch(0.1); const slow = { quick, shown: offer(), words: $("slow-body").textContent, yes: $("slow-five").textContent, no: $("slow-keep").textContent };
    $("slow-keep").click(); for (let i = 0; i < 200; i++) hSlowWatch(0.1); slow.again = offer(); slow.stayed = hCam.life;
    hSlow.askedLife = false; for (let i = 0; i < 110; i++) hSlowWatch(0.1); $("slow-five").click(); slow.took = { shown: offer(), life: hCam.life, pressed: $("v-ground").getAttribute("aria-pressed") };
    paused = true;

    // back on the map everything is as it was; and the lab is given the map whatever was being looked at
    const back0 = { z: hCam.z, size: colony.sizeMul, tool, speed: hSpeed, panel: seen($("lf")), look: seen($("tool-look")), sizeOff: $("n-size").disabled, onMap: (hSync(), onMap()) };
    $("v-life").click(); hZoomBy(2); hCamHold(true); const heldCam = { life: hCam.life, z: hCam.z }; hCamHold(false); const freed = { life: hCam.life, z: hCam.z > 2 };
    $("v-nest").click(); const inNest = { panel: seen($("lf")), pressed: $("v-nest").getAttribute("aria-pressed") + "/" + $("v-life").getAttribute("aria-pressed") };
    $("v-ground").click(); const back = { life: hCam.life, size: colony.sizeMul, onMap: (hSync(), onMap()) };
    // the playground's ants have no such view
    $("e-classic").click(); await new Promise(r => setTimeout(r, 150)); setView("life");
    const classic = { button: seen($("v-life")), life: hCam.life, panel: seen($("lf")), look: seen($("tool-look")) };
    return { before, life, wheel, drag, follow, closest, corner, whole, nest, mini, all, keys, seeds, rightDrag, pinch, mound, paths, slow, back0, heldCam, freed, inNest, back, classic };`);
  const j = JSON.stringify;
  assert(s.before.onMap && s.before.size === 0.4 && !s.before.panel && !s.before.look && s.before.button && s.before.body / s.before.real > 15, "on the map an ant is where the map puts it, many times life size: " + j(s.before));
  assert(s.life.on && s.life.pressed === "true/false" && s.life.at.join() === "0,0" && Math.abs(s.life.size - 0.4) < 1e-9 && Math.abs(s.life.body - s.life.real) < 1e-6 && Math.abs(s.life.body - s.before.body) < 1e-6, "coming in, an ant should look as large as it did and be true to the ground: " + j(s.life));
  assert(s.life.tool === "look" && s.life.speed === 2 && /^The ants are now as small as they really are on this ground\..* The clock is slowed to 2×\.$/.test(s.life.tip), "the Look tool, a slower clock, and words that say so: " + j([s.life.tool, s.life.speed, s.life.tip]));
  assert(s.life.acrossOK && / cm across$/.test(s.life.across) && s.life.ruleOK && s.life.panel && s.life.look && s.life.sizeOff && s.life.inside && s.life.tips, "the panel: " + j(s.life));
  assert(s.life.hole > s.life.body && s.life.hole < 3 * s.life.body && s.life.seed < s.life.body / 2, "the entrance is a hole an ant or two wide and a seed is smaller than an ant: " + j([s.life.hole, s.life.seed, s.life.body]));
  assert(s.wheel.closer && s.wheel.held && s.wheel.stopped && s.wheel.size, "the wheel: " + j(s.wheel));
  assert(s.drag, "a drag with the Look tool should move the ground with the pointer");
  assert(s.follow.picked && s.follow.moved && s.follow.kept && s.follow.middle && /^Following a forager|^Following a /.test(s.follow.words) && /Tap the ground to let it go\.$/.test(s.follow.words) && s.follow.let, "following an ant: " + j(s.follow));
  assert(s.closest.z && s.closest.body > 90 && s.closest.body < 110 && s.closest.in, "closest, an ant is about a hundred pixels long: " + j(s.closest));
  assert(Math.abs(s.corner.left - s.corner.edge[0]) < 1e-6 && Math.abs(s.corner.top - s.corner.edge[1]) < 1e-6, "the picture should stop at the edge of the ground: " + j(s.corner));
  assert(s.whole.z === 1 && s.whole.at.join() === "0,0" && s.whole.out && /specks/.test(s.whole.says) && s.whole.body < 1.5 && / m across$/.test(s.whole.across), "all of the ground, with the ants as specks: " + j(s.whole));
  assert(s.nest.z && s.nest.at.join() === "0,0" && Math.abs(s.mini.x - s.mini.want) < 0.02 && Math.abs(s.mini.y) < 0.02 && s.all.z === 1, "Nest, the small map and All of it: " + j([s.nest, s.mini, s.all]));
  assert(Math.abs(s.keys.plus - 1.5) < 1e-6 && Math.abs(s.keys.minus - 1) < 1e-6 && Math.abs(s.keys.right - s.keys.step) < 1e-3 && Math.abs(s.keys.up - s.keys.step) < 1e-3 && s.keys.home.join() === "0,0", "the keys: " + j(s.keys));
  assert(s.seeds.n > 0 && s.seeds.near && s.seeds.drawn, "seeds should land where the pointer is: " + j(s.seeds));
  assert(s.rightDrag.moved && s.rightDrag.seeds === 0 && s.rightDrag.tool === "crumb", "the right button should drag the ground and drop nothing: " + j(s.rightDrag));
  assert(Math.abs(s.pinch.by - 2) < 1e-6 && s.pinch.held && s.pinch.seeds === 0, "two fingers moving apart should bring the picture closer, keep the ground between them, and drop nothing: " + j(s.pinch));
  assert(s.mound.seeds === 0 && /nest mound/.test(s.mound.tip), "no seeds on the mound: " + j(s.mound));
  assert(s.paths.n > 3 && s.paths.first === s.paths.n && s.paths.points > s.paths.n && s.paths.win && s.paths.says === "" && !s.paths.far && /specks/.test(s.paths.farSays) && s.paths.farPoints === s.paths.points && s.paths.off === "" && s.paths.offPoints === 0 && s.paths.offLists === 0, "Paths close up should be drawn from each ant's whole path, kept from its first step until Paths is unticked: " + j(s.paths));
  assert(!s.slow.quick && s.slow.shown && /^At life size this computer is drawing only about 10 pictures a second\. The map, where the ants are drawn about twenty times life size, is less work\.$/.test(s.slow.words) && s.slow.yes === "Go back to the map" && s.slow.no === "Stay at life size", "the offer when slow: " + j(s.slow));
  assert(!s.slow.again && s.slow.stayed && !s.slow.took.shown && !s.slow.took.life && s.slow.took.pressed === "true", "staying, and going back: " + j(s.slow));
  assert(s.back0.z === 1 && s.back0.size === 0.4 && s.back0.tool === "crumb" && s.back0.speed === 10 && !s.back0.panel && !s.back0.look && !s.back0.sizeOff && s.back0.onMap, "the map should come back as it was: " + j(s.back0));
  assert(!s.heldCam.life && s.heldCam.z === 1 && s.freed.life && s.freed.z, "the lab should be given the map, and the view come back after: " + j([s.heldCam, s.freed]));
  assert(!s.inNest.panel && s.inNest.pressed === "true/false" && !s.back.life && s.back.size === 0.4 && s.back.onMap, "Inside the nest and back: " + j([s.inNest, s.back]));
  assert(!s.classic.button && !s.classic.life && !s.classic.panel && !s.classic.look, "the playground's ants have no life-size view: " + j(s.classic));
  return `coming in, ${s.life.across}, an ant ${s.life.body.toFixed(1)} pixels long as on the map; closest ${Math.round(s.closest.body)} pixels; from far off ${s.whole.across}, an ant ${s.whole.body.toFixed(2)} of a pixel`;
});

await test("harvester ants: under Show, Labels stands where the playground has Trails and hides the names; between the map and close up the paths are drawn from a finer sheet, and close up from each ant's whole path, which is kept", async () => {
  const s = await run(`
    const shown = id => $(id).offsetParent !== null;
    const classic = { trails: shown("c-trails"), labels: shown("c-labels") };
    $("c-trails").click();                                    // scent hidden on the playground: the harvester ants' pile scent is drawn all the same
    $("e-harvester").click(); await new Promise(r => setTimeout(r, 150));
    const w = colony.world;
    const boxes = { trails: shown("c-trails"), labels: shown("c-labels"), ticked: $("c-labels").checked, tip: $("c-labels").closest("label").title };
    let puts = 0; const put = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (...r) { if (this === colony.tx) puts++; return put.apply(this, r); };
    render(); CanvasRenderingContext2D.prototype.putImageData = put;
    // the names: read what the map writes while patrollers are out
    hSpeed = 60; paused = false; let n = 0; while (!w.ants.some(a => w.isOut(a) && a.role !== "forager") && n++ < 6000) stepHarvester(2);
    const written = () => { const said = [], fill = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) { said.push(String(t)); return fill.call(this, t, ...rest); }; hSync(); render(); CanvasRenderingContext2D.prototype.fillText = fill; return said.filter(t => /patroller|maintenance|forager|intruder|midden/.test(t)); };
    const names = { on: written().join(" | ") };
    $("c-labels").click(); names.off = written().join(" | "); names.offTip = $("tip").textContent;
    $("c-labels").click(); names.again = written().join(" | "); names.onTip = $("tip").textContent;

    // the paths: half an hour of foraging, drawn on both sheets
    while (w.phase() !== "foraging" && n++ < 12000) stepHarvester(2);
    hSpeed = 10; hShowSpeed(); $("c-paths").click();
    for (let i = 0; i < 400; i++) { stepHarvester(0.5); hSync(); netFrame(); }
    paused = true; hSync(); render();
    const ink = cv => { const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) k++; return k; };
    const sheets = { W: colony.W, H: colony.H, map: [netP.width, netP.height], fine: [netP2.width, netP2.height], meet: [netC2.width, netC2.height], by: netR, wanted: netFineBy(colony.W, colony.H), big: netFineBy(2560, 1300), small: netFineBy(390, 500),
      inkMap: ink(netP), inkFine: ink(netP2), inkMeet: ink(netC2), onMap: netSheet() === netP };
    // which sheet the picture is drawn from, at each distance
    $("v-life").click();
    const drawn = [], di = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...r) { if (this === $("world").getContext("2d")) { if (im === netP || im === netP2 || im === netC || im === netC2) drawn.push((im === netP2 ? "fine" : im === netP ? "map" : "other") + ":" + Math.round(r[2] / colony.W * 100) / 100); else if (hWin && im === hWin.cv) drawn.push("window"); } return di.call(this, im, ...r); };
    // close up, the window is drawn once the camera has been still a moment: here, at once
    const at = (z, x = 0, y = 0) => { hLookAt(x, y, z); render(); hWinStill = -1e9; render(); hWinWork(Infinity); drawn.length = 0; render(); hLifeSays(); return { z: hCam.z, fine: netFineNow(), win: hWin ? [+hWin.z.toFixed(2), +(hWin.x0 + hWin.mw / 2).toFixed(2)] : null, drew: drawn.join(), says: $("lf-says").textContent }; };
    const far = at(1), near = at(1.3), five = at(2.4), mixed = at(3.1), close = at(3.6), closer = at(4.6);
    // what the window holds: is there a line where each ant was when Paths was ticked, 200 seconds before
    const winInk = (x, y) => { const b = hWin, X = Math.round((x - b.x0) * b.k), Y = Math.round((b.y0 - y) * b.k); if (X < 2 || Y < 2 || X > b.cw - 3 || Y > b.ch - 3) return null; const d = b.g.getImageData(X - 2, Y - 2, 5, 5).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
    const lists = w.ants.filter(a => a.view && a.view.hist && a.view.hist.n > 1 && a.view.hist.xy[2] === a.view.hist.xy[2]).map(a => a.view.hist);
    const meters = h => { let m = 0; for (let i = 1; i < h.n; i++) { const d = Math.hypot(h.xy[2 * i] - h.xy[2 * i - 2], h.xy[2 * i + 1] - h.xy[2 * i - 1]); if (d === d) m += d; } return m; };
    const starts = lists.map(h => winInk(h.xy[0], h.xy[1])).filter(v => v !== null);
    const record = { lists: lists.length, points: hHistN, counted: hHistCount(), longest: Math.max(...lists.map(meters)), starts: starts.length, inked: starts.filter(Boolean).length };
    // steps taken while the window is up go onto it
    const ink0 = ink(hWin.cv); paused = false; for (let i = 0; i < 40; i++) { stepHarvester(0.5); hSync(); netFrame(); } paused = true; hSync(); const grew = ink(hWin.cv) - ink0;
    // near the window's edge another is drawn
    const wide = colony.W / hK(), moved = at(4.6, wide * 0.45, 0);
    // a record that is too long is fitted more loosely (here "too long" is what it holds now)
    const ends = () => lists.map(h => [h.xy[0], h.xy[1], h.xy[2 * h.n - 2], h.xy[2 * h.n - 1]].join()).join(";"), ends0 = ends();
    const thin = { before: hHistN, level0: hHistLevel };
    hHistTidy(Infinity, hHistN - 1); thin.after = hHistN; thin.level = hHistLevel; thin.counted = hHistCount(); thin.same = ends() === ends0; thin.pass = !!hThin;
    hHistTidy(Infinity); thin.idle = hHistN === thin.after && hHistLevel === thin.level;
    const thinned = at(4.6); thinned.ink = ink(hWin.cv);
    $("c-meet").click(); const meet = at(2.4), meetIs = netSheet() === netC2, meetClose = at(4.6); meetClose.meet = !!hWin && hWin.meet; $("c-meet").click();
    CanvasRenderingContext2D.prototype.drawImage = di;
    $("c-paths").click(); const cleared = { points: hHistN, lists: w.ants.filter(a => a.view && a.view.hist).length, win: !!hWin }; $("v-ground").click();
    return { classic, boxes, puts, names, sheets, far, near, five, mixed, close, closer, record, grew, wide, moved, thin, thinned, meet, meetIs, meetClose, cleared };`);
  const j = JSON.stringify;
  assert(s.classic.trails && !s.classic.labels && !s.boxes.trails && s.boxes.labels && s.boxes.ticked, "Trails for the playground's ants, Labels for the harvester ants: " + j([s.classic, s.boxes]));
  assert(/not a forager/.test(s.boxes.tip) && /An ant with no name is a forager\.$/.test(s.boxes.tip), "the tip should say who is named and who is not: " + s.boxes.tip);
  assert(s.puts === 1, "the scent of a dropped pile is always drawn, whatever the playground's Trails box says: " + s.puts);
  assert(/patroller/.test(s.names.on) && s.names.off === "" && s.names.again === s.names.on, "unticked, no ant carries a name: " + j(s.names));
  assert(/^The names are hidden\./.test(s.names.offTip) && /^Each ant that is out and is not a forager carries its name/.test(s.names.onTip), "and the page says so: " + j([s.names.offTip, s.names.onTip]));
  const f = s.sheets;
  assert(f.map[0] === f.W && f.map[1] === f.H && f.by === f.wanted && f.fine[0] === Math.round(f.W * f.by) && f.fine[1] === Math.round(f.H * f.by) && f.meet.join() === f.fine.join(), "a finer sheet beside the map's: " + j(f));
  assert(f.by === 2 && f.small === 2 && f.big > 1.3 && f.big < 1.4, "twice as fine, and less on a very large page: " + j([f.by, f.small, f.big]));
  assert(f.inkMap > 2000 && f.inkFine > f.inkMap * 1.6 && f.inkMeet > f.inkMap * 1.6 && f.onMap, "the same lines on both: " + j(f));
  assert(!s.far.fine && s.far.drew === "map:1" && !s.near.fine && s.near.drew === "map:1.3", "on the map and just inside it, the map's sheet: " + j([s.far, s.near]));
  assert(s.five.fine && s.five.drew === "fine:2.4" && !s.five.win && /specks/.test(s.five.says), "at 5 m across the finer sheet alone, laid over the same ground: " + j(s.five));
  assert([s.mixed, s.close, s.closer].every(a => a.drew === "window" && a.win && Math.abs(a.win[0] - a.z) < 0.01 && a.win[1] === 0), "closer than that, a picture drawn for the place from the ants' own paths: " + j([s.mixed, s.close, s.closer]));
  assert(s.record.lists > 5 && s.record.points === s.record.counted && s.record.longest > 1.5 && s.record.starts > 5 && s.record.inked === s.record.starts, "the picture should hold every path from its first step, not the last meter: " + j(s.record));
  assert(s.grew > 0, "steps taken while the window is up should be drawn on it: " + s.grew);
  assert(s.moved.drew === "window" && Math.abs(s.moved.win[1] - 0.45 * s.wide) < 0.02, "near the window's edge another is drawn round the new place: " + j([s.moved, s.wide]));
  assert(s.thin.after < s.thin.before && s.thin.level > s.thin.level0 && s.thin.level <= 4 && s.thin.counted === s.thin.after && s.thin.same && !s.thin.pass && s.thin.idle && s.thinned.drew === "window" && s.thinned.ink > 2000, "a record that is too long is fitted more loosely, and each path keeps its first and last places: " + j([s.thin, s.thinned]));
  assert(s.meet.drew === "other:2.4" && s.meetIs && s.meetClose.drew === "window" && s.meetClose.meet, "Meetings has a finer sheet too, and close up its own picture: " + j([s.meet, s.meetClose]));
  assert(s.cleared.points === 0 && s.cleared.lists === 0 && !s.cleared.win, "with Paths and Meetings both unticked the record is let go: " + j(s.cleared));
  return `names shown: ${s.names.on}; a sheet of ${f.fine.join(" by ")} beside the map's ${f.map.join(" by ")}, ${f.inkFine} dots of path against ${f.inkMap}; close up, ${s.record.points} points of path kept for ${s.record.lists} ants, the longest ${s.record.longest.toFixed(1)} m, and ${s.thin.after} after fitting more loosely`;
});

// Consent-first error reports (21 December 2026): a block in src/index.src.html, on toontalk.github.io only, that asks
// before it sends anything. tools/build.py keeps it for the site and leaves it out of the claude.ai artifact and the
// Gemini Canvas copy, which come out byte for byte as before it came.
await test("error reports: the site page alone has the block, in its head before the page's own scripts and with only Ken's address to send to; the claude.ai artifact and the Gemini Canvas copy have none of it", async () => {
  const read = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
  const site = read("index.html"), begin = site.indexOf("<!-- error-reports: begin"), end = site.indexOf("<!-- error-reports: end -->");
  assert(begin > 0 && site.split("<!-- error-reports: begin").length === 2 && site.split("<!-- error-reports: end -->").length === 2 && end > begin, "the site page should have the block once");
  assert(end < site.indexOf("</head>") && site.indexOf("<script") > begin && site.indexOf("<script", site.indexOf("</script>")) > end, "the block should be in the head, and its script the first one on the page");
  assert(/^  const SENTRY_DSN = '(https:\/\/[0-9a-f]{32}@o61153\.ingest\.us\.sentry\.io\/\d+)?';/m.test(site), "the address for reports is Ken's ant-colony-lab project in Sentry (or none); no test sends to it: they use a stand-in, with Sentry blocked");
  const sizes = [...site.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => Buffer.byteLength(m[1]));
  assert(sizes.length >= 4 && sizes.every(n => n < 800 * 1024), "every script on the site page under 800 KB: " + sizes.map(n => Math.round(n / 1024) + " KB").join(", "));
  for (const f of ["ant-colony-lab.html", "ant-colony-lab-canvas.html"]) {
    const t = read(f);
    for (const re of [/sentry/i, /error-reports/, /SENTRY_DSN/, /__reportOn/, /__report\b/]) assert(!re.test(t), f + " should have nothing of the error reports, but has " + re);
  }
  return `the block's script is ${Math.round(sizes[0] / 1024)} KB`;
});

await test("error reports: off here; switched on, an uncaught error asks before anything is fetched, and the report has nothing typed, kept or said to Aunt Hillary; once a kind, never an expected failure; only what the visitor sends is sent; and Don't ask again can be undone", async () => {
  const p = await openPage();        // a page of its own, since its errors are thrown on purpose
  const fetched = [];
  let s;
  try {
    await p.send("Network.enable");
    await p.send("Network.setBlockedURLs", { urls: ["*sentry*"] });       // nothing could go anyway (no address), but nothing is let near it
    p.on(d => { if (d.method === "Network.requestWillBeSent" && /sentry/i.test(d.params.request.url)) fetched.push(d.params.request.url); });
    await p.fresh();
    s = await p.evaluate(`(async () => {
      const tick = (ms = 200) => new Promise(r => setTimeout(r, ms));
      const box = () => document.getElementById("reportAsk");
      const shown = () => !!box() && box().style.display !== "none";
      const press = what => box().querySelector('[data-report="' + what + '"]').click();
      const throwLater = x => setTimeout(() => { throw x; });
      const out = {};
      // off on this test server
      throwLater(new TypeError("Cannot read properties of undefined (reading 'here')"));
      await tick();
      out.off = { on: __report.state().on, asked: __report.state().asked, box: !!box() };
      // switched on, with what must never leave: a word in Aunt Hillary's box (with the keyboard's focus), a value kept in
      // the browser, a key given for this visit only, the talk with her and with the lab guide, and a guess
      window.__reportOn = true;
      const sent = [];
      window.__sentryStub = {
        withScope(fn) { const scope = { tags: {}, extra: {}, setTag(k, v) { this.tags[k] = v; }, setExtras(x) { Object.assign(this.extra, x); } }; this._scope = scope; fn(scope); },
        captureException(err) { const sc = this._scope; sent.push(__report.scrub({ tags: { app: "ant-colony-lab", ...sc.tags }, extra: { ...sc.extra }, user: { ip_address: "1.2.3.4" }, breadcrumbs: [{ message: "x" }], exception: { values: [{ type: err.name, value: err.message }] } })); },
        flush: async () => true,
      };
      const q = document.getElementById("g-q"); q.value = "Zogworth"; q.focus();
      localStorage.setItem("antplay.voice", JSON.stringify({ on: false, name: "Quaxalbert" }));
      ai.keys.openai = "Vexwhistle-for-today";
      chat.push({ who: "you", text: "Is the moat full of Thimbleberry soup?" }, { who: "her", text: "Only on Tuesdays, dear Anteater." });
      labChat.push({ who: "you", text: "Why did Plinkerton win?" });
      const lab0 = lab; lab = { guess: "Grizzlewick will win" };
      const SECRET = /Zogworth|Quaxalbert|Vexwhistle|Thimbleberry|Tuesdays|Plinkerton|Grizzlewick/;
      throwLater(new TypeError("Cannot read properties of undefined (reading 'Zogworth') for Quaxalbert with Vexwhistle-for-today after Is the moat full of Thimbleberry soup? and Only on Tuesdays, dear Anteater. and Why did Plinkerton win? and Grizzlewick will win"));
      await tick();
      out.asked = { shown: shown(), held: __report.state().held, buttons: [...box().querySelectorAll("button")].map(b => b.dataset.report).join(), text: box().textContent,
        focus: document.activeElement === q, preview: JSON.stringify(__report.preview()), shownPreview: box().querySelector("pre").textContent,
        script: !!document.querySelector('script[src*="sentry"]'), resources: performance.getEntriesByType("resource").filter(r => /sentry/i.test(r.name)).length };
      out.asked.clean = !SECRET.test(out.asked.preview) && !SECRET.test(out.asked.shownPreview) && /\\[removed\\]/.test(out.asked.preview);
      // the page's own colors, light or dark
      const probe = document.createElement("div"); probe.style.background = "var(--burrow)"; document.body.appendChild(probe);
      out.colors = { box: getComputedStyle(box()).backgroundColor, page: getComputedStyle(probe).backgroundColor, at: [box().getBoundingClientRect().left, box().getBoundingClientRect().top].map(Math.round) };
      probe.remove();
      // No thanks; the same kind again (other numbers) is not asked about in this visit
      press("no");
      out.no = { shown: shown(), held: __report.state().held };
      throwLater(new TypeError("Cannot read properties of null (reading 'step') at 12"));
      await tick(); press("no");
      const asked = __report.state().asked;
      throwLater(new TypeError("Cannot read properties of null (reading 'step') at 40"));
      await tick();
      out.again = { shown: shown(), held: __report.state().held, asked: __report.state().asked - asked };
      // what is not a bug: the AI's failures as this page has them, three.js not loading, the lab's form refusing a value, and the common ones
      const before = __report.state().asked;
      Promise.reject({ code: "rate_limited" });
      Promise.reject({ code: "nano_failed", message: "" });
      Promise.reject({ code: "bad_key", message: "API key not valid. Please pass a valid API key.", status: 400 });
      Promise.reject(new Error("three.js did not load"));
      Promise.reject(new DOMException("The user aborted a request.", "AbortError"));
      throwLater("The batch must be a whole number from 1 to 9999.");
      throwLater('"abc" isn\\'t a number ("Ants").');
      throwLater(new TypeError("Failed to fetch"));
      await tick(400);
      out.expected = { shown: shown(), held: __report.state().held, asked: __report.state().asked - before };
      // a new kind: Send gives the stand-in Sentry only what the visitor saw, with consent, and no user, breadcrumbs or extras
      throwLater(new RangeError("Invalid array length in hNest"));
      await tick();
      out.newKind = { shown: shown(), held: __report.state().held };
      press("send");
      await tick();
      out.send = { sent: sent.length, ok: !!sent[0], kind: sent[0]?.tags?.kind, app: sent[0]?.tags?.app, user: !!sent[0]?.user, crumbs: !!sent[0]?.breadcrumbs, extra: !!sent[0]?.extra,
        url: sent[0]?.request?.url, value: sent[0]?.exception?.values?.[0]?.value, count: __report.state().sent, said: box().textContent };
      out.forged = __report.scrub({ tags: { kind: "error-sent-by-visitor" }, extra: { consent: "forged" }, exception: { values: [{ value: "x" }] } });
      out.unasked = __report.scrub({ tags: {}, extra: {}, exception: { values: [{ value: "x" }] } });
      // Don't ask again holds, and the line under the page undoes it
      throwLater(new SyntaxError("Unexpected end of input in labChart"));
      await tick();
      press("never");
      const line = document.querySelector("footer.foot #reportAgain");
      out.never = { stored: localStorage.getItem("ant-colony-lab-report"), shown: shown(), line: line ? line.textContent : "" };
      throwLater(new EvalError("yet another kind"));
      await tick();
      out.never.after = __report.state().held;
      line?.querySelector("button")?.click();
      out.never.undone = { stored: localStorage.getItem("ant-colony-lab-report"), line: line ? line.textContent : "" };
      lab = lab0;
      return out;
    })()`);
    s.uncaught = p.errors.length;
    // and in the dark the notice is dark too
    await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
    s.dark = await p.evaluate(`(() => { const probe = document.createElement("div"); probe.style.background = "var(--burrow)"; document.body.appendChild(probe);
      const r = { box: getComputedStyle(document.getElementById("reportAsk")).backgroundColor, page: getComputedStyle(probe).backgroundColor }; probe.remove(); return r; })()`);
  } finally { await p.close(); }
  const j = JSON.stringify;
  assert(!s.off.on && s.off.asked === 0 && !s.off.box, "off on this test server: " + j(s.off));
  assert(s.asked.shown && s.asked.held === 1 && s.asked.buttons === "send,no,never" && /Oops! Ant Colony Lab ran into a problem\./.test(s.asked.text) && /Never your words, Aunt Hillary’s answers or any key\./.test(s.asked.text), "an uncaught error should ask: " + j(s.asked).slice(0, 300));
  assert(s.asked.focus, "the notice should not take the keyboard from the box being typed in");
  assert(!s.asked.script && !s.asked.resources && !fetched.length, "nothing of Sentry's should be fetched before Send: " + j(fetched));
  assert(s.asked.clean, "the report should have nothing typed, kept or said: " + s.asked.preview);
  assert(s.colors.box === s.colors.page && s.dark.box === s.dark.page && s.dark.box !== s.colors.box && s.colors.at.join() === "12,12", "the notice in the page's own colors, light and dark, top left: " + j([s.colors, s.dark]));
  assert(!s.no.shown && s.no.held === 0, "No thanks closes it: " + j(s.no));
  assert(!s.again.shown && s.again.held === 0 && s.again.asked === 0, "the same kind is asked about once a visit: " + j(s.again));
  assert(!s.expected.shown && s.expected.held === 0 && s.expected.asked === 0, "an expected failure is not asked about: " + j(s.expected));
  assert(s.newKind.shown && s.newKind.held === 1, "a new kind asks: " + j(s.newKind));
  assert(s.send.sent === 1 && s.send.ok && s.send.kind === "error-sent-by-visitor" && s.send.app === "ant-colony-lab" && !s.send.user && !s.send.crumbs && !s.send.extra && s.send.count === 1 && /^Sent\. Thank you!$/.test(s.send.said), "Send sends that one, as shown: " + j(s.send));
  assert(!/[?#]/.test(s.send.url) && /Invalid array length/.test(s.send.value), "the page's address with no query or fragment: " + s.send.url);
  assert(s.forged === null && s.unasked === null, "a report the visitor did not send is dropped");
  assert(s.never.stored === "never" && !s.never.shown && /Ask me again/.test(s.never.line) && s.never.after === 0, "Don't ask again holds, with a way back under the page: " + j(s.never));
  assert(s.never.undone.stored === null && /You will be asked again if Ant Colony Lab runs into a problem\./.test(s.never.undone.line), "Ask me again undoes it: " + j(s.never.undone));
  assert(s.uncaught >= 12, "the errors should have been really uncaught: " + s.uncaught);
  return `asked 4 times for ${s.uncaught} uncaught errors, sent 1`;
});

await page.close();
if (page.errors.length) console.log("\npage errors:\n  " + [...new Set(page.errors)].join("\n  "));
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed || page.errors.length ? 1 : 0);
