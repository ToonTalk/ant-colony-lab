# Merge plan: a harvester ant engine and a 3D "be an ant" view for the playground

Kept up to date as the work goes. Written so that a session starting cold can pick it up.
Last change: 22 November 2026, the three views.

## Aim

An ant-life experience accurate enough to teach an elementary school child something true, and fun.
Foraging first. Later: brood and queen care, guard duty, cleaning.
Users may be anywhere in the world and any age in the range.

## Where things stand

- Branch `harvester-engine`, in the clone at `C:\Users\toont\ant-playground-merge`. `main` and `C:\Users\toont\ant-sprite` are untouched and stay so.
- **Step one, done.** The colony's 36 state variables live in one object, `colony`. No change in behavior. See `STEP1.md`.
- **Fact sheet for foraging and patrolling, done.** See `FACTS-foraging.md`. It ends with ten things that must hold in the engine.
- **Step two, done.** The harvester engine is behind `colony`, switchable with the old one, with its ten tests, the table of facts, the two clocks, the entrance chamber picture, and the Science lab running either kind of ants. See `STEP2.md`.
- **Step three, done.** "Be an ant": the harvester colony seen from the ground in 3D, at true size. Choose an ant on the map, follow it, look through its eyes, or steer it yourself. See `STEP3.md`. Since later on 21 November it works for the playground ants too (Ken asked why it didn't): one ant-length on their map is taken as one centimeter.
- **Three views, 22 November.** A switch on the picture: Ground, Be an ant, Inside the nest. The small entrance chamber picture is gone; the nest is drawn full size, cut open, and stands in for the 3D picture while the ant you follow is underground. See "Views and tasks" below.
- **Asked a real AI.** Aunt Hillary named a source for every fact, called guesses guesses, and invented none. See `tests/hillary-harvester-transcript.md`.
- **README and the making-of page** describe the harvester ants and Be an ant (21 November).
- **Spelling is American** throughout, in the app's words and in these notes. Titles of papers are left as published.

## Decisions made (by Ken unless marked)

- The playground is the host. The new engine and the 3D view are added to it.
- Species: the red harvester ant, *Pogonomyrmex barbatus*, as studied by Deborah Gordon.
- Seeds are scattered singly. A scent trail forms only at a pile the user drops.
- Patrollers go out first, and foragers wait for their return, because real colonies do this.
- While you are an ant you cannot talk to Aunt Hillary.
- The time scale is adjustable, from real time to about a day per second, so hunger and growth still happen.
- The 2D view stays for now. It will probably go later.
- The page opens on the playground ants, at least until step three (21 November).
- The rate rule's time slot is taken as one second (21 November).
- Claude commits, on this branch. Ken pushes.
- Check the literature before building each behavior: mechanisms first, numbers after, one sourced fact sheet per behavior.

## Standing requirements

1. **Citations in the guides.** When Aunt Hillary, or any other guide, states a fact about real ants, the source is available to the child and the adult: a name and year, and a link.
2. **Citations on the Science lab settings.** Each parameter shows where its default comes from and how sure we are: measured, derived, or unchecked. A setting with no source says so.
3. **One table feeds both.** `Harvester.FACTS` in `src/harvester.js` (id, value, unit, grade, a sentence, sources), with the papers and their links in `Harvester.SOURCES`. The engine's defaults, the settings panel and the guide's knowledge all read from it. A test fails if a setting has neither a source nor the word "unchecked".
4. Accuracy as tests. Each line under "What must hold in the engine" in a fact sheet becomes a seeded test.
5. Every engine is seeded and repeatable, so two builds can be compared run for run.

## Step two: the engine

Defaults agreed on 21 November:

- True distances and speeds. An arena about 12 m across. The clock runs at 10 times real time by default, because one real trip takes 13 minutes.
- About 120 foragers stand in for about 600. The app says so. Rates per ant stay real.
- Heat and dryness end foraging before noon, with a simple temperature curve.
- Homing by path integration with drift is kept from the prototype but labeled as an assumption. It is not shown as a rule.
- A small cutaway of the entrance chamber comes in with this step, not later. The decision to go out is made there and cannot be seen from above.

What was built (all six are done; `STEP2.md` has the results):

1. `makeColony(kind, seed)`, returning an object with the fields that drawing and Aunt Hillary read (listed in `STEP1.md`) and the same tools: crumb, scatter, spider, lick.
2. Two kinds of patroller, then foragers. A forager waits in the entrance chamber and leaves after contacts with returning, seed-carrying foragers.
3. Site fidelity. One seed per trip.
4. Pantry, eggs and hunger carried over from the old engine.
5. Two clocks. Ant time runs every ant, up to about 60 times real time. Colony time uses the published rate rule in the fact sheet, up to a day per second. A test checks that an hour of each brings home about the same number of seeds.
6. The ten tests from the fact sheet.

What is left of step two:

- Open the 3D view on a real phone.
- Open the artifact edition on claude.ai once. The page is now about 1 MB.

## Step three: the 3D view

Done: `src/harvester-3d.js`, on the harvester engine, with one ant steered by hand through `take` and `release` in the engine. What it does and what it leaves out are in `STEP3.md`.

`prototype/` holds the 3D prototype this grew from: a model with no dependence on the page (`model.js`, 31 checks in `test.js`) and a three.js view (`view.js`: choose an ant, steer it, see through its eyes, smell goggles). It models a different species (*Messor barbarus*) and is here as a source of working parts, not as the engine.

## Later behaviors

Brood and queen care, cleaning and the midden, guard duty, and how ants switch tasks. Each gets its fact sheet first, then rules, tests, a lab experiment, something Aunt Hillary feels, and a role to play.

## Views and tasks

Ken asked (22 November) whether Gordon's four tasks need a view each. They do not. Foraging, patrolling, nest maintenance and midden work are all done outside, on and round the mound, so all four belong to the Ground view, and an ant of any of them can be the one in Be an ant. What needs a view of its own is a place that cannot be seen from above, not a task:

- **Inside the nest**, today: the entrance chamber, where the meetings decide who goes out, and a plain picture of the rest (foragers resting, patrollers, the seed store).
- **A second view inside**, later: the deep nest, when brood and queen care get their fact sheet. The picture already says the queen and the young are deeper still and not shown.

When nest maintenance and midden work are added, what the Ground view will need is a way to tell four kinds of ant apart at a glance (today only patrollers carry a name): a color or a mark for each task, and a key that can pick one task out. The nest picture will need the nest maintenance workers passing through the entrance chamber with soil, and the midden on the mound.

## Open questions

- Walking speed, measured directly. The 3 cm/s in the fact sheet is arithmetic.
- How this species finds its way home.
- The time slot in the published rate rule. The paper does not say; Ken agreed to one second.
- Departures "25 to 30 a second" (Gordon 2025) against 30 a minute (Schafer et al. 2006). Read the passage in full.
- How the 50 patrollers divide between the mound and the trails, and how a forager tells the two kinds apart.
- Whether the colony forages again in the evening. The engine says no.
- What happened to the foragers removed in the stoppage experiments. Test 7 keeps them out, and most of its slow recovery comes from that.
- How much a colony eats in a day, and brood timing. These wait for the brood fact sheet.

## Working notes

- Build: `python3 tools/build.py` (`python` on Ken's Windows machine). It puts `src/harvester.js` and `src/harvester-page.js` into the page.
- Engine tests: `node tests/harvester.mjs`. No page, about a minute. 18 checks pass.
- Page tests: `node tests/run.mjs` (needs Chrome; `CHROME` can point at it; the three "be an ant" checks need to be online, for three.js). 34 checks pass on this branch.
- A real AI: `node tests/hillary-harvester.mjs` (needs the key in `ANT-PLAYGROUND-ANTHROPIC-KEY`; 14 requests).
- Is the playground engine still the same? Save an earlier build as `baseline.html` beside `index.html` and run `node merge/compare.mjs`.
- Prototype tests: `node merge/prototype/test.js`.
- Committed files use LF line endings.
