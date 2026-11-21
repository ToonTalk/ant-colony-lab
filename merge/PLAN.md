# Merge plan: a harvester ant engine and a 3D "be an ant" view for the playground

Kept up to date as the work goes. Written so that a session starting cold can pick it up.
Last change: 21 November 2026.

## Aim

An ant-life experience accurate enough to teach an elementary school child something true, and fun.
Foraging first. Later: brood and queen care, guard duty, cleaning.
Users may be anywhere in the world and any age in the range.

## Where things stand

- Branch `harvester-engine`, in the clone at `C:\Users\toont\ant-playground-merge`. `main` and `C:\Users\toont\ant-sprite` are untouched and stay so.
- **Step one, done.** The colony's 36 state variables live in one object, `colony`. No change in behaviour. See `STEP1.md`.
- **Fact sheet for foraging and patrolling, done.** See `FACTS-foraging.md`. It ends with ten things that must hold in the engine.
- **Step two, not started.** The new engine behind `colony`, switchable with the old one.
- **Step three, not started.** The 3D view.

## Decisions made (by Ken unless marked)

- The playground is the host. The new engine and the 3D view are added to it.
- Species: the red harvester ant, *Pogonomyrmex barbatus*, as studied by Deborah Gordon.
- Seeds are scattered singly. A scent trail forms only at a pile the user drops.
- Patrollers go out first, and foragers wait for their return, because real colonies do this.
- While you are an ant you cannot talk to Aunt Hillary.
- The time scale is adjustable, from real time to about a day per second, so hunger and growth still happen.
- The 2D view stays for now. It will probably go later.
- Claude commits, on this branch. Ken pushes.
- Check the literature before building each behaviour: mechanisms first, numbers after, one sourced fact sheet per behaviour.

## Standing requirements

1. **Citations in the guides.** When Aunt Hillary, or any other guide, states a fact about real ants, the source is available to the child and the adult: a name and year, and a link.
2. **Citations on the Science lab settings.** Each parameter shows where its default comes from and how sure we are: measured, derived, or unchecked. A setting with no source says so.
3. **One table feeds both.** Proposed: a single `FACTS` table in the source (id, value, unit, grade, source, link). The engine's defaults, the lab's parameter panel and the guide's knowledge all read from it. A test fails if a lab parameter has neither a source nor the word "unchecked".
4. Accuracy as tests. Each line under "What must hold in the engine" in a fact sheet becomes a seeded test.
5. Every engine is seeded and repeatable, so two builds can be compared run for run.

## Step two: the engine

Defaults agreed on 21 November:

- True distances and speeds. An arena about 12 m across. The clock runs at 10 times real time by default, because one real trip takes 13 minutes.
- About 120 foragers stand in for about 600. The app says so. Rates per ant stay real.
- Heat and dryness end foraging before noon, with a simple temperature curve.
- Homing by path integration with drift is kept from the prototype but labelled as an assumption. It is not shown as a rule.
- A small cutaway of the entrance chamber comes in with this step, not later. The decision to go out is made there and cannot be seen from above.

What to build:

1. `makeColony(kind, seed)`, returning an object with the fields that drawing and Aunt Hillary read (listed in `STEP1.md`) and the same tools: crumb, scatter, spider, lick.
2. Two kinds of patroller, then foragers. A forager waits in the entrance chamber and leaves after contacts with returning, seed-carrying foragers.
3. Site fidelity. One seed per trip.
4. Pantry, eggs and hunger carried over from the old engine.
5. Two clocks. Ant time runs every ant, up to about 60 times real time. Colony time uses the published rate rule in the fact sheet, up to a day per second. A test checks that an hour of each brings home about the same number of seeds.
6. The ten tests from the fact sheet.

## Step three: the 3D view

`prototype/` holds the 3D prototype this grew from: a model with no dependence on the page (`model.js`, 31 checks in `test.js`) and a three.js view (`view.js`: choose an ant, steer it, see through its eyes, smell goggles). It models a different species (*Messor barbarus*) and is here as a source of working parts, not as the engine.

## Later behaviours

Brood and queen care, cleaning and the midden, guard duty, and how ants switch tasks. Each gets its fact sheet first, then rules, tests, a lab experiment, something Aunt Hillary feels, and a role to play.

## Open questions

- Walking speed, measured directly. The 3 cm/s in the fact sheet is arithmetic.
- How this species finds its way home.
- The time slot in the published rate rule.
- How much a colony eats in a day, and brood timing. These wait for the brood fact sheet.
- The name `colony.colonyDead` is awkward. Rename when `makeColony` goes in.

## Working notes

- Build: `python3 tools/build.py`. Tests: `node tests/run.mjs` (needs Chrome; `CHROME` can point at it). 21 checks pass on this branch.
- Prototype tests: `node merge/prototype/test.js`.
- Committed files use LF line endings.
