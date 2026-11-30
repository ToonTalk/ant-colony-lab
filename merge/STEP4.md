# Step four: nest maintenance workers

Done 30 November 2026, on branch `harvester-engine`. It follows `FACTS-tasks.md`, which says to build these first: they are the way ants enter outside work, the pool the other tasks draw from, and the carriers of rubbish.

## What a nest maintenance worker does here

1. It is inside the nest, by the heap of rubbish and loose soil just beside the entrance chamber.
2. Twice a day there is carrying out to do: from ten minutes after sunrise for 25 minutes, and from when the ground is within 4 °C of the limit for foraging until foraging stops.
3. In those bursts, **the chance each second that an idle worker takes up a load grows with how much is waiting**. That is the whole rule. More to carry draws out more workers; little to carry, few.
4. It takes loose soil first, then the newest rubbish.
5. It comes up the tunnel, walks out, and puts the load down: soil 5 to 12 cm from the entrance, rubbish on the midden, 35 cm out.
6. It goes straight back in.

Rubbish comes from seeds: one load for every 8 seeds brought home. Soil gathers at 36 loads a day. Rubbish not out by the end of the next day stays in the nest and is counted as left below.

## What is measured, and what is a guess

| | Grade | From |
|---|---|---|
| Two bursts a day, before foraging and as it ends | measured | Das & Gordon 2025, citing Gordon 1984 |
| Soil a few centimeters from the entrance; rubbish to the midden on the mound | measured | Wagner et al. 1998; Das & Gordon 2025 |
| 63% of rubbish out the same day, 80% by the end of the next | measured | Das & Gordon 2025 |
| Rarely more than 50 out at once; trips under two minutes | measured | Gordon 1989 |
| Newest rubbish first; soil before rubbish | the authors' reading and suggestion | Das & Gordon 2025 |
| **The rule in 3 above** | **this page's guess** | |
| What starts each burst, and when | **guess** | |
| How much rubbish a seed leaves; how much soil a day | **guess** | |
| Where on the mound the midden lies | **guess** | |
| What becomes of rubbish never carried out | **not said in the paper** | |

The rule was not tuned to the number of workers out or to the length of a trip; those came out as 40 real workers at most and 35 seconds. It was tuned (one number, `maintFind`, and the length of the first burst) to the two shares.

## What it gives, against what was measured

From `node tests/harvester.mjs`, each a seeded check:

- **Two bursts**: 96 loads before foraging and 177 as it ends, on the second day; none between.
- **Shares**: 66% out the same day and 77% by the end of the next in one colony, 68% and 79% in another. Measured: 63% and 80%.
- **No link to foraging**: with seeds scarce, usual and plentiful, a colony brings home 1,491, 2,229 and 2,752 seeds a day and clears 72%, 66% and 63% the same day. The midden grows with the seeds: 583, 833 and 1,304 loads in four days.
- **A day with no foraging**: 33 loads of soil still go out.
- **Colony time** carries out the same shares as ant time (63% and 80% against 66% and 77%), by applying the rule to the whole group at once.

## On the page

- **Ground**: a worker out with a load carries a dark crumb or a pale flake in its jaws, and the group carries its name. Soil lies by the hole and husks on the midden, which is named once it holds a dozen loads. At the map's scale all of this is within an ant's length or two of the hole.
- **Inside the nest**: the chamber beside the entrance chamber is no longer dashed. It shows the heap, as many flakes and crumbs as loads are waiting, with the idle workers beside it and the counts above. Workers with loads go up the tunnel. Seeds waiting to go down are still dashed, in a chamber on the other side.
- **Be an ant**: a nest maintenance worker can be followed and steered. Its words say what it carries and where to. With rubbish in its jaws the needle shows the way to the midden. Soil is put down by itself once it is a few centimeters out.
- **Aunt Hillary** is told how many are out, what waits inside, what has gone out today and how much the midden holds, and is given eight new facts with their sources.
- **A line of words** says what each burst is, once.

## Two things found on the way

- **Lost foragers never got home.** A forager whose sense of the way home had drifted too far wandered at random where it thought the nest was, and on about one morning in three one or two were still out all afternoon. That also stopped the night from being skipped. Now a lost forager walks a widening spiral with turns 65 cm apart, so the mound, which guides it in from 60 cm, is found. In ten colonies everyone is home by noon. This is still a guess about homing, and marked as one.
- **A steered ant left at the entrance was taken back down** after half a minute. Now that happens only if it has been away and come back.

Both changed which random numbers the ants draw, so every seeded number in the older checks moved a little. One check (recovery after returns are stopped for ten minutes) had passed on three colonies by luck; it now uses eight.

## Where it is loose

"Before foraging begins" is the paper's phrase for the first burst. Here the burst runs from 6:10 to 6:35, and the first forager leaves at about 6:08 to 6:14, so the burst overlaps the first trips. It is before foraging gets going, not before the first forager. What starts the burst in a real colony was not found.

## What it does not do yet

- **Change task.** Real nest maintenance workers become foragers or patrollers when needed. Here they never do. (Built next: see `STEP5.md`.)
- **Answer a disturbance.** There is no debris, intruder or flood to give them.
- **Work inside.** Repairing chambers and plastering walls is most of the real job. Here an idle worker only waits by the heap.
- **Midden work.** Nobody sorts the midden or brings pebbles.
- **A lab experiment.** The Science lab does not yet count rubbish.
