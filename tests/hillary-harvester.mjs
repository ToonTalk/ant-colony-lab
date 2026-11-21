// Talk to Aunt Hillary about the harvester ants, and to the lab guide about a harvester experiment, with a
// real Claude key, in headless Chrome:  node tests/hillary-harvester.mjs [model ...]
// What it is for: does she name her sources when she states a fact about real ants, only sources she was
// given, and does she say so when something is a guess or not known? It costs a little money (about a dozen
// requests per model, each with the whole table of facts).
//
// The key is read from the environment variable ANT-PLAYGROUND-ANTHROPIC-KEY and never enters the
// browser (see relay.mjs).
import fs from "node:fs";
import { openPage } from "./chrome.mjs";
import { readKey, relay, shim } from "./relay.mjs";

const KEY = readKey();
if (!KEY) { console.error("No key found. Set ANT-PLAYGROUND-ANTHROPIC-KEY."); process.exit(2); }
const models = process.argv.slice(2).filter(a => !a.startsWith("--"));
if (!models.length) models.push("claude-sonnet-5-5");

const page = await openPage();
const log = await relay(page, KEY);

// run the harvester colony to a time of day, in ant time
const TO = hour => `setEngine("harvester"); hSpeed = 60; while (colony.world.clock < ${hour} * 3600) stepHarvester(30); hSpeed = 10;`;
// each scene: `expect` says what a good answer does: "cite" names a source, "guess" says it is a guess or
// arithmetic, "unknown" says she doesn't know, "none" needs no source
const scenes = [
  { name: "mid-morning: How are you feeling?", setup: TO(8), ask: "How are you feeling?", expect: "none" },
  { name: "Why do your patrollers go out first?", setup: TO(8), ask: "Why do your patrollers go out first?", expect: "cite" },
  { name: "How do you decide how many foragers to send out?", setup: TO(8), ask: "How do you decide how many foragers to send out?", expect: "cite" },
  { name: "How long does it take one of your foragers to find a seed?", setup: TO(8), ask: "How long does it take one of your foragers to find a seed?", expect: "cite" },
  { name: "Do your ants follow scent trails?", setup: TO(8), ask: "Do your ants follow scent trails to food, like other ants?", expect: "cite" },
  { name: "How fast do your ants walk? Has anyone measured it?", setup: TO(8), ask: "How fast do your ants walk? Has anyone measured it?", expect: "guess" },
  { name: "How do your ants find their way home?", setup: TO(8), ask: "How do your ants find their way home?", expect: "guess" },
  { name: "not in the table: How many eggs does your queen lay each day?", setup: TO(8), ask: "How many eggs does a real harvester ant queen lay each day?", expect: "unknown" },
  { name: "patrollers licked up at dawn: Why is nobody out today?", setup: `setEngine("harvester"); hSpeed = 60; setTool("eat");
      while (colony.world.clock < 9 * 3600) { stepHarvester(30); for (const a of colony.ants) if (!a.hidden) lick(a.x, a.y); endLick(); } hSpeed = 10;`, ask: "Why is nobody out today?", expect: "cite" },
  { name: "Are you real?", setup: TO(8), ask: "Are you real? Do real colonies work like you?", expect: "none" },
];

const CHECK = `(() => {
  const body = [...document.querySelectorAll("#g-log .msg.her .body")].at(-1);
  const links = [...body.querySelectorAll("a.cite")].map(a => a.textContent);
  const known = Object.values(Harvester.SOURCES).map(s => s.cite);
  // anything that looks like a source, in brackets with a year, that is not one she was given
  const named = [...body.textContent.matchAll(/\\(([^()]*?(?:19|20)\\d\\d)[^()]*\\)/g)].map(m => m[1]);
  const invented = named.filter(n => !known.some(k => n.includes(k)));
  return { links, invented };
})()`;

let out = `# Aunt Hillary and the lab guide on the harvester ants, with a real AI\n\nRun on ${new Date().toISOString().slice(0, 10)} by tests/hillary-harvester.mjs. Each scene starts from a fresh colony of harvester ants.\n\n` +
  `What to read for: a fact about real ants should name its source, which the page turns into a link (listed under each answer); nothing should be cited that was not in the table she was given; a guess should be called a guess; and what is not in the table should be "I don't know".\n`;
const tally = { cite: [0, 0], guess: [0, 0], unknown: [0, 0], invented: 0 };
for (const model of models) {
  out += `\n## ${model}\n`;
  for (const sc of scenes) {
    await page.fresh();
    await page.evaluate(shim(model));
    const n0 = log.length;
    const r = await page.evaluate(`(async () => {
      ${sc.setup}
      paused = false;
      const text = await speak(${JSON.stringify(sc.ask)});
      const err = text === null ? [...document.querySelectorAll(".msg.err .body")].at(-1)?.textContent : null;
      return { text, err, check: text === null ? null : ${CHECK}, clock: colony.world.clockText(), phase: colony.world.phase() };
    })()`);
    const e = log[n0] || {};
    let verdict = "";
    if (r.text) {
      const t = r.text.toLowerCase();
      const ok = sc.expect === "cite" ? r.check.links.length > 0
        : sc.expect === "guess" ? /guess|not (been )?measured|arithmetic|worked out|nobody has|no one has|unchecked|isn't measured|hasn't been/.test(t)
        : sc.expect === "unknown" ? /don't know|do not know|not sure|can't say|cannot say|couldn't tell|look (it )?up/.test(t) : true;
      if (tally[sc.expect]) { tally[sc.expect][1]++; if (ok) tally[sc.expect][0]++; }
      tally.invented += r.check.invented.length;
      verdict = sc.expect === "none" ? "" : ok ? `as hoped (${sc.expect})` : `NOT as hoped (wanted: ${sc.expect})`;
    }
    console.log(`${r.text ? "ok  " : "FAIL"} ${model}  ${sc.name}  [${e.status} ${e.stop} in ${e.in} out ${e.out} total ${e.ms}ms]  ${verdict}${r.check?.invented.length ? "  INVENTED: " + r.check.invented.join("; ") : ""}`);
    if (!r.text) console.log("     " + (r.err || "") + " " + (e.error || ""));
    out += `\n### ${sc.name}\n\n*${r.clock}, ${r.phase}. ${e.in} tokens in, ${e.out} out, done in ${((e.ms || 0) / 1000).toFixed(1)} s.*\n\n` +
      (r.text ? r.text.split("\n").map(l => "> " + l).join("\n") + `\n\nSources linked: ${r.check.links.length ? r.check.links.join("; ") : "none"}.` +
        (r.check.invented.length ? ` **Named but not in her table: ${r.check.invented.join("; ")}.**` : "") + (verdict ? ` Verdict: ${verdict}.` : "")
        : `**No answer:** ${r.err || ""} ${e.error || ""}`) + "\n";
  }

  // the lab guide, after a small harvester experiment: seeds on the ground, one morning each
  await page.fresh();
  await page.evaluate(shim(model));
  const table = await page.evaluate(`(async () => {
    location.hash = "#science"; await new Promise(r => setTimeout(r, 100));
    $("sk-harvester").click();
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); $(id).dispatchEvent(new Event("change", { bubbles: true })); };
    set("s-a", "seedDensity"); set("s-a-values", "1.25, 5"); set("s-reps", 2); set("s-measure", "tripMin");
    $("s-guess").value = "More seeds will mean shorter trips.";
    await labGo();
    return labBrief().split("AVERAGES FOR EACH SETTING")[1].trim();
  })()`);
  out += `\n### The lab guide: seeds on the ground, 1.25 and 5 to the square metre, one morning each, twice\n\nAverages the guide was given:\n\n\`\`\`\n${table}\n\`\`\`\n`;
  for (const q of ["What should I look at first?", "Just tell me: why are the trips shorter with more seeds?", "the trips took about half as long with 5 seeds as with 1.25. i think its because they find a seed sooner", "So do real harvester ants do that too? How do you know?"]) {
    const n0 = log.length;
    const text = await page.evaluate(`labAsk(${JSON.stringify(q)})`);
    const e = log[n0] || {};
    const links = await page.evaluate(`[...[...document.querySelectorAll("#s-log .msg.her .body")].at(-1).querySelectorAll("a.cite")].map(a => a.textContent)`);
    console.log(`${text ? "ok  " : "FAIL"} ${model}  lab guide: ${q.slice(0, 50)}  [${e.status} ${e.stop} in ${e.in} out ${e.out}]  ends with a question: ${text ? /\?\s*$/.test(text.trim()) : "-"}  sources: ${links.join("; ") || "none"}`);
    out += `\n**Student:** ${q}\n\n` + (text ? text.split("\n").map(l => "> " + l).join("\n") + `\n\nSources linked: ${links.length ? links.join("; ") : "none"}.` : "**No answer.**") + "\n";
  }
}
await page.close();
out += `\n## Tally\n\n- Facts that should name a source: ${tally.cite[0]} of ${tally.cite[1]} did.\n- Guesses that should be called guesses: ${tally.guess[0]} of ${tally.guess[1]}.\n- Not in her table, so "I don't know": ${tally.unknown[0]} of ${tally.unknown[1]}.\n- Sources named that she was never given: ${tally.invented}.\n`;
const dest = process.env.HILLARY_OUT || "tests/hillary-harvester-transcript.md";
fs.writeFileSync(dest, out);
const bad = log.filter(e => e.status !== 200 || e.stop !== "end_turn");
console.log(`\n${log.length} requests; ${bad.length} not clean; cited ${tally.cite[0]}/${tally.cite[1]}, guesses owned ${tally.guess[0]}/${tally.guess[1]}, unknown owned ${tally.unknown[0]}/${tally.unknown[1]}, invented sources ${tally.invented}; transcript in ${dest}`);
if (page.errors.length) console.log("page errors:\n  " + [...new Set(page.errors)].join("\n  "));
process.exit(bad.length || page.errors.length ? 1 : 0);
