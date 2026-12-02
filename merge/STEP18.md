# Step 18: two field experiments in the lab, a chart of the morning, and every ant from the start

2 December 2026. Ken asked for the features listed as not built at the end of step seventeen: holding back returning foragers for 0, 3 or 10 minutes with a chart of departures through the morning, then the scented beads. While it was being built he also asked for "Every ant" to be what the page starts with, with an offer of one ant for five if the page runs slowly, and he put his recordings of the Genie worlds in `genie-videos/`.

## Read first

- **Pinter-Wollman et al. 2013**, read again in full for the method (the page on PMC, in Chrome; a plain fetch gets a robot check). The collecting of returning foragers began four minutes into a trial, while the colony was foraging. The collected ants were let go by the nest when the trial ended, 7 minutes after a 3-minute stop and 10 minutes after a 10-minute one. The entrance chamber went on emptying for the whole of a 3-minute stop, and for 4.66 ± 1.72 minutes of a 10-minute one, then held at a number greater than zero. Added to `FACTS-foraging.md`.
- **Greene and Gordon 2007b**, already on the fact sheet from step nine: ten beads, 30 minutes after the last patrolling, one every 3 minutes, 45 seconds, 10 seconds or 1 second, on 5 colonies with their patrollers removed.

## What was built

1. **Two experiments as settings** (`src/harvester.js`, `_experiment()`). Seven new facts, two of them lab settings:
   - `holdFor`, minutes (measured; 0 to 30; the lab suggests 0, 3, 10). From half past eight (`holdAt`, a decision for this page) every forager coming home is collected. The collected ones are put back by the nest at nine o'clock (`holdBack`), or ten minutes after the collecting stops if that is later (`holdRest`), without their seeds (a guess).
   - `beadGap`, seconds (measured; 0 to 600; the lab suggests 0, 1, 10, 45, 180). Ten beads (`beadCount`) that smell of patrollers go into the nest, the first half an hour after sunrise (`beadAt`, a decision for this page).
   - `_experiment()` runs only when one of the two is set, and draws no random number until a bead is dropped, so a colony is the one it always was until half past eight, or until the first bead.
   - The table now has 161 facts: 67 measured, 31 worked out, 63 guesses. The lab has 17 settings.
2. **A chart of the morning** (`src/index.src.html`, `labMorning`). A run of one morning now keeps, for each minute, the foragers that left, the foragers that came home, the ants in the entrance chamber and the foragers out, all in real ants. "Show on the chart" has a new group, "Through the morning, a line for each setting", with those four. The chart has a line for each setting (the average of its colonies), a dashed line where the experiment starts, a bar under the times for how long the collecting or the beads went on, a dot where the collected ants were put back, a read-off under the pointer, and "The numbers in this chart" as a table. Two chips choose between the minutes around the experiment (one-minute steps) and the whole morning (five-minute steps). With a second setting varied there is a chip for each of its values.
3. **Two new measures** in the table of runs and the spreadsheet: "Leaving after the collecting, as % of before" (the three minutes after the stop against the ten minutes before half past eight) and "Foragers collected in the box" (ants shown).
4. **Two new starter questions**, placed after the one about patrollers: "If no forager comes home for a while, do the others stop going out? How fast do they start again?" and "With the patrollers gone, can beads that smell of patrollers start the day? Does it matter how fast they are dropped in?" (which also takes the trail patrollers away). A starter now resets every fixed setting first.
5. **Runs over days refuse both**, with a sentence saying why.
6. **The lab guide** is told about both experiments, what the field found, the confound (below) and the disagreement (below), and is given the lines of the chart minute by minute.
7. **Every ant from the start** (`src/harvester-page.js`). `hScale` starts at 1. The last choice is remembered in `localStorage` (`ant-colony-lab-scale`). `hSlowWatch` counts pictures drawn: with every ant shown, two stretches of three seconds in a row under 20 pictures a second bring up an offer, once a visit, built in the page (a published artifact is not allowed the browser's own dialogs). It says how many ants and how many pictures a second, what one ant for five is, and that switching starts a new colony. Time with the tab hidden, the clock stopped, or the first two seconds of a colony is not counted. The Science lab still starts at five (`standIn` 5): a run with every ant takes about five times as long, and every result reported in the guides was got at five.
8. **The checks can be run by name**: `node tests/run.mjs "Science lab" beads` runs the page checks whose names contain either. The page checks set one ant for five before each check, since their numbers are that colony's.

## What the model gives

Batch 1, three colonies for each setting, one ant for five.

| Returns held | Leaving in the 3 minutes after, as % of before | Foragers collected (shown, of 120) |
| --- | --- | --- |
| 3 minutes | about 60 | 13 to 30 |
| 10 minutes | about 15 | 66 to 79 |

- **A confound.** After 10 minutes more than half of the foragers are in the box. Much of the slow recovery is that, and less of it is the waiting foragers having gone down. The same was true in the field, where the collected ants were let go only when the trial ended. The guides and the lab guide raise it as a question for students.
- **A difference.** With a 10-minute stop, leaving and the entrance chamber both fall to zero within about four minutes. In the field the chamber held above zero.
- **Beads, with the trail patrollers taken away.** No beads: no foraging. One a second or one every 10 seconds: the first forager goes out as the beads go in and the colony makes about 2,000 trips. One every 45 seconds or 3 minutes: no foraging.
- **A disagreement, left in.** In the field one bead a second gave less foraging than one every 10 seconds, and the authors could not explain it. The model gives as much. No rule was added to make them agree; the fact, the guides and the lab guide all say that the two differ.
- **Not reproducible here:** beads added to undisturbed colonies brought foraging on 17.9 ± 19.7 minutes sooner in the field. On the page the foragers are out about 12 minutes after sunrise, before the first bead at 30 minutes.

## A mistake on the way

The first version put the collected foragers back ten minutes after the collecting stopped. 140 to 180 ants a minute then left at once, and that spike set the scale of the chart so that the stoppage itself could hardly be seen. Putting them back at nine o'clock gives every setting the same half hour to be watched, and the chart of the minutes around the collecting ends there.

## Genie recordings

Ken's six recordings (20 November, 1280 by 720, 25 to 61 MB each) stay in `genie-videos/`, which is now in `.gitignore`. Two were made smaller for the making-of page (854 by 480, no sound, 10.7 and 8.2 MB) and are in `making-of/` with a still from each: `genie-ant-harvest.mp4` ("Ant Harvest: Sped-Up Macro", the one Ken named) and `genie-ant-trail.mp4` ("The Ant Trail"; my addition, since the page describes that world too). The making-of shows both under "It began with a world model", and the page of prompts links to them from 20 November.

## Pages

- `making-of.html`: the recordings; a section on this step with a picture of the chart; "By the numbers" rewritten to cover the whole project and not only the playground's first days; the queen sentence that had gone stale; the timeline.
- `student-guide.html`, `teacher-guide.html`: the two experiments, the chart of the morning, the new measures, the confound and the disagreement; every ant from the start. The teacher guide said "up to six" repeats; it is twenty since step seventeen.
- `README.md`, `merge/PLAN.md`, `merge/FACTS-foraging.md`.

## Checks

- Engine: 44 of 44. One new: the two experiments as settings, and a colony unchanged until they begin.
- Page: 55 of 55. Two new: the experiments in the lab with their chart; every ant to start with and the offer when slow. Four old ones changed for the new counts.
- Playground engine identical.

## Not done, and not checked

- **Not built:** a life-size view with zoom and pan (Ken asked whether it is feasible; it is, see the conversation). Uneven trips for each forager, tighter site fidelity, colonies that differ on dry days, young colonies, early against late bait.
- **Not checked:** the offer on a computer that is really slow (the check feeds it slow pictures). Nothing on a real phone. A lab run with every ant and these experiments. The Genie links, signed out. Whether the sound in Ken's recordings matters; the copies have none.
- **The page of prompts** still ends at prompt 119. About a dozen later messages, this step's among them, are not on it.
