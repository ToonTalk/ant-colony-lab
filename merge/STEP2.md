# Ant playground merge, step 2: the harvester ant engine, behind `colony`

21 November 2026. Branch `harvester-engine`. `main` is unchanged.

## What there is now

On the Colony page there are two buttons, **Playground ants** and **Harvester ants**. Each has its own colony, and switching keeps both. The playground's own ants behave exactly as before.

The harvester ants do this:

1. A few minutes after sunrise, two nest mound patrollers come out and stay by the entrance.
2. When they come back, four trail patrollers go out: first a zigzag round the mound, then out along a few of the colony's six directions, which they open for the day.
3. Foragers come up to the entrance chamber and wait. They go out only after trail patrollers come back.
4. A forager walks out to a place, searches until it finds one seed, and carries it home. Next time it goes back to about the same place.
5. Back in the entrance chamber it puts the seed down. Each forager waiting there counts its meetings with ants coming in with seeds, and leaves when it has had enough lately. If nobody comes in for 4 to 5 minutes, it goes deeper.
6. When the ground passes 50 °C, about 11 o'clock, nobody else leaves, and those outside come home.

The small picture on the ground, "Inside the entrance", showed the chamber: who is waiting, who is putting down a seed, and a glow on each waiting forager that grows with its meetings. Since 22 November it is a view of its own, **Inside the nest**, drawn full size (`drawNest` in `src/harvester-page.js`).

## Files

| File | What it is |
|---|---|
| `src/harvester.js` | The engine. No page needed. Meters, seconds, nest at (0, 0). Holds `FACTS` and `SOURCES`. |
| `src/harvester-page.js` | How the page uses it: `makeHarvester`, the tools, the clock, the chamber picture, what Aunt Hillary is told. |
| `src/index.src.html` | `makeColony(kind, seed)`, the two buttons, and one-line branches where the two kinds differ. |
| `tools/build.py` | Puts the two `.js` files into the page's script. |
| `tests/harvester.mjs` | 17 checks on the engine, in Node. The first ten are the fact sheet's ten lines. |
| `tests/run.mjs` | The page's 21 checks, plus 7 for the harvester ants. |

## The six things the plan asked for

1. **`makeColony(kind, seed)`.** `"classic"` gives the playground's colony, with all 36 starting values in one place. `"harvester"` gives an object with the same fields, filled from the engine after every step (`hSync`). The Science lab now sets the live colony aside and makes a fresh one, instead of copying fields. `colonyDead` is now `dead`.
2. **Two kinds of patroller, then foragers,** waiting in the entrance chamber for returning, seed-carrying foragers.
3. **Site fidelity, one seed a trip.**
4. **Pantry, eggs and hunger,** carried over but in days, because a real store lasts most of a year. Every number here is marked unchecked.
5. **Two clocks.** Up to a minute each second, every ant walks (ant time). Beyond that, up to a day each second, a trip is a length of time and foragers leave by the rule of Prabhakar, Dektar and Gordon (colony time). The same ants carry over when the clock changes.
6. **The ten tests.** All pass. What they measured:

| Fact sheet line | Result |
|---|---|
| 1. No forager before a patroller is back | First forager 9 to 14 minutes after sunrise, always after a trail patroller |
| 2. No patrollers, no foraging | None left without mound patrollers, without trail patrollers, or without both |
| 3. One seed a trip, nearly every trip | 98.5% end with a seed (measured: 115 of 116) |
| 4. No trail on scattered seeds | Scent stays at zero; a dropped pile of 45 gets a trail and is carried home |
| 5. Next trip within half a meter | Median 0.35 m (measured: 0.34 m) |
| 6. Double the seeds | Trips 12.6 to 9.8 min; returns and departures 8.5 to 10.7 a minute |
| 7. Stop the returns | Departures fall to zero; back to 64% after a 3-minute stop, 26% after 10 |
| 8. Mean trip 7 to 27 minutes | 12.2 min (measured: 13.1); 70 s in the nest between trips (measured: 1 to 2 min) |
| 9. Heat stops foraging | Too hot at 11:02; no departure after it; all in by 2 |
| 10. Ant time against colony time | 506 and 552 seeds an hour; whole mornings agree to about 11% |

## Standing requirements

- **One table feeds both.** `Harvester.FACTS` has 75 entries: 29 measured, 11 derived, 35 unchecked. The engine takes every default from it. A check fails if a measured or derived entry names no source, or if a source is never used.
- **Citations on the settings.** Under the colony, "Where the numbers come from" shows seven settings you can change, each with its grade, a sentence and links to the papers, and below them the whole table. The Science lab's ten settings belong to the playground ants and are now marked unchecked, and the lab says so.
- **Citations in the guide.** Aunt Hillary is given the table, each line with its grade and source, and is told to name the source when she states a fact about real ants. The page turns a name such as "Gordon 2002" in her answer into a link to the paper.
- **The classic engine is unchanged.** `merge/compare.mjs` against the build before this step: 18 seeded lab runs identical, and the same six fingerprints as in step 1 (`2e7e7f6a 397af529 2ef7b48b 6aeec96b d25ede93 c2b9299c`).

## Things to know

- **The ground is 12 m along its longer side.** On a wide screen that makes it about 12 by 7 m, so trips end about 4.3 m out, not 5.4 m.
- **Search share is 44%, not 56%.** With shorter walks, matching the 13-minute trip and the 56% together is not possible. The trip length was kept.
- **Foragers make about 16 trips a morning each.** The papers say most make a few and a few make many. Here every forager works all morning.
- **Test 7 mostly shows the effect of collecting the foragers.** Allowing for those collected, recovery is 80% after 3 minutes and 55% after 10. The going-down rule is there but plays the smaller part.
- **Where ants stand inside the chamber is for show.** Who is there, and how stirred, is from the engine.
- **A pile dropped during colony time is not collected** until the clock is back in ant time.
- **In ant time the night is skipped** five seconds after the last ant is in. There is also a "Skip to sunrise" button.
- **Lead is hidden** for harvester ants. Walking speed, the Time slider and the rules panel belong to the playground ants only.
- **Patrollers eaten or removed are replaced at the next sunrise** from inside the nest. How ants change task belongs to a later fact sheet.

## The Science lab (added later the same day)

The lab's form now starts with the same two buttons. With **Harvester ants** chosen:

- **Nine settings**, taken from the entries of `FACTS` marked `lab`: foragers, walking speed, seeds on the ground, meetings needed, dampness, the too-hot limit, the hottest the ground gets, seeds eaten a day, and **patrollers taken away each morning** (none, mound, trail, both). That last one is Gordon's 2002 field experiment. Each setting shows its grade, a sentence and links to the papers, both in the list of things kept the same and under the one being changed.
- **A run is one morning or a number of days.** A morning is ant time, from five minutes before sunrise to two in the afternoon, and takes about 2 seconds a colony. 3, 10, 30 or 100 days are colony time.
- **Eight measures**: seeds brought home, foraging trips, average trip in minutes, minutes after sunrise until the first forager left, most foragers out at once, ants at the end, ants that starved, pantry at the end.
- **Five starter experiments**, a chart, the table, the spreadsheet and the lab guide, which is given the harvester ants' rules and, for the settings that were changed, how sure we are of them.
- **Watch** replays a harvester run step for step and ends on the row's numbers. At 1× a minute goes by each second (a morning) or an hour each second (days).

Choosing the other kind of ants clears the results on show. `tests/run.mjs` has two more checks for this, 28 in all, and `tests/harvester.mjs` one more, 17 in all.

A first experiment, 12 colonies, one morning each:

| Seeds per square meter | Average trip (min) | Seeds home |
|---|---|---|
| 1.25 | 24 | 940 |
| 2.5 | 17 | 1,630 |
| 5 | 13 | 2,300 |
| 10 | 9 | 3,180 |

Things to know about the lab:

- **Ants at the end says little.** Every colony starts with the pantry 70% full, so the queen lays in all of them and they reach 160 ants within a month whatever the seeds. Pantry at the end is the measure that separates them.
- **Dampness has little effect in colony time** unless it is very low, because the rule's gain stays above 1.
- **In a replay of days, ants are drawn about where they would be.** Trips are timed there, not walked.

## Not done in this step

- **The artifact edition was built but not opened** on claude.ai. The page grew from 913 KB to 1,026 KB.
- **README and the making-of page** did not mention the harvester ants at the end of this step. They do now.
- **No real AI was asked.** What Aunt Hillary and the lab guide are sent is checked; whether they then name their sources is not.

## Questions, and Ken's answers (21 November)

1. The fact sheet says departures can peak at 25 to 30 **a second** (Gordon 2025), but 30 **a minute** elsewhere (Schafer et al. 2006). A check of the paper found the words "about 25–30 ants per second, at which foragers leave the nest on the trail". The engine uses neither number. Worth reading that passage in full. *Ken: ok.*
2. The Prabhakar paper does not give the length of a time slot. One second is assumed, which makes the units of the rule agree. It also does not say what became of the foragers that were removed. *Ken: ok.*
3. Should the page open on the harvester ants, or stay on the playground ants until step 3? *Ken: stay on the playground ants.*
