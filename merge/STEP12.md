# Step twelve: piles the same at both scales, a day that never dawned, spinning ants, and what is known about seeds

Done 1 December 2026, on branch `harvester-engine`. Ken tried the page after step eleven and sent four things:

1. Mend the seed piles so both scales match.
2. What is known about the distribution of seeds? Would a button for adding a realistic distribution make sense?
3. Why do I see lots of harvester ants spinning around rather than wandering around?
4. Why do I see a few times that the colony stayed in, and why does it still say "day 1"? This was after clicking Skip to sunrise at night.

## 4. The day that never dawned

A fault, there since the first harvester page (21 November).

`skipNight` goes to five minutes before sunrise, so that the patrollers' morning can be watched. The day is counted from sunrise, so for those five minutes the old day is still "over" and everyone is still in: by the page's own test it was still night. The page skips the night by itself after five seconds of it. Five minutes of colony time is thirty seconds at the clock's usual ten times real time, so five seconds later it skipped again. The second skip went from 05:55 to 05:55 a day later, with no sunrise in between, and so did every one after it. The page said "The colony stayed in until the next sunrise" each time and the readout stayed at "day 1". At a minute a second it just escaped, which is why it was not seen before. Pressing the button twice did the same.

Mended:

- `World.night` is true only when the day's work is over, everyone is in, and sunrise is more than five minutes off. `skipNight`, the page's own skip and the button all go by it. A second skip does nothing.
- `World.dayShown` numbers the day as a calendar does: from midnight to sunrise it is already the next day. So after a skip the readout says "day 2, 05:55". (It said "day 1, 05:55" until the sun came up, which was part of the puzzle.) A lab run of 30 days therefore ends at "day 31, 05:55".
- The words are now "Nothing happens outside from the heat of the day until sunrise, so the night was skipped." "The colony stayed in" read as if it had not foraged.

No test had run a second day through the page. One does now.

## 3. Spinning

Not a fault in the rules; a fault in how they looked.

Measured at the clock's usual ten times real time, mid-morning: two thirds of the ants outside are searching. A searching forager covers a patch about half a meter across for six or seven minutes, and its heading changes about once a second (`searchTurn`, a guess). It is drawn about twenty times life size. So in one second of the viewer's time it turned through nearly two full turns in all and moved less than its own length (0.8 of it). At real time the same ant turns a sixth of a turn a second and looks as it should.

Mended in the drawing only: with the clock faster than twice real time, an ant is drawn facing the way it has in fact traveled over the last half second or so (`a.face`, kept by `hSync`; the engine never reads it). At real time, and for an ant steered by hand, it is drawn as it heads. Both the map and Be an ant use it. Measured on the running page: searching ants were drawn turning 2.9 turns a second before and 0.33 after, at either scale. No rule and no number of the colony changed.

What it does not mend: at ten times real time a searching ant still stays in a patch not much wider than it is drawn. That is the scale of the picture.

## 1. Seed piles

After step eleven a pile kept topped up drew about two thirds of the nest maintenance workers with one ant for five and about a quarter with every ant shown.

**The cause.** A worker went out to a pile when it had had enough meetings, close together, with foragers coming in along the pile's trail: 6 to 30 for a nest maintenance worker, each ant its own number, fading over 20 seconds. The usual level of that stirring, measured, is about 2, at either scale (about 12 real ants a minute come in from a pile kept up, at either scale). So nobody got over its number except when ants happened to come in bunched. With one ant for five they came in fives: the ant shown brought five meetings at a stroke. The highest stirring reached in a morning was 15 to 18 with one ant for five and 8 to 11 with every ant shown.

Two smaller mends did not close the gap on their own: letting the five meetings arrive one real ant at a time (`_drawToFood` is now called from `_meetOne`, for the ant shown and for each that follows it in), and spreading those that follow an ant from a pile over the time until the next ant from the pile is due (`_inPile`), not the next ant of any kind. Both are kept. With them the stream of meetings is the same at the two scales, but a rule that lives on rare bunches still told them apart: 69% against 26%.

**The mend.** The same as for the leaving rule in step ten. Each meeting with a forager coming in from a pile has a small chance of sending the worker out: 1 in 700 for an idle nest maintenance worker (`drawMaint`), 1 in 1,150 for a resting patroller (`drawPatrol`). Both are guesses, set so that a pile kept up until 8:30 draws about two thirds and about half, which is how the paper's bars were read before (Gordon 1989). Each ant no longer has its own number.

Six colonies at each scale, second morning, pile 1 to 2 m out, kept up until 8:30:

| | Nest maintenance workers turned | Patrollers turned | One pile alone drew |
|---|---|---|---|
| One ant for five | 7 to 11 of 12 (69%) | 1 to 5 of 6 (50%) | 0 to 4 of 18 |
| Every ant | 34 to 47 of 60 (72%) | 11 to 20 of 30 (54%) | 7 to 13 of 90 |
| Before, one ant for five | 7 to 9 of 12 (63%) | 2 to 4 of 6 (50%) | 0 to 2 |
| Before, every ant | 9 to 24 of 60 (25%) | 0 to 1 of 30 | 0, and once 17 |

This is the second rule in three days that waited for several meetings close together and turned out to depend on how the ants were drawn. A third of the same build is still in the engine: what sends a nest maintenance worker out as a patroller when intruders are about (`alarmBar`, 2 to 12 meetings). It has not been tried with every ant shown. See the plan.

A morning with no pile is untouched by any of this.

## 2. What is known about seeds, and a "realistic" button

Read by a helper; what was read in the paper and what only as a summary is marked in the fact sheet (`FACTS-foraging.md`, "Seeds on the ground").

**Known:**

- What colonies bring home in summer does not match the plants near the nest. About 15,000 loads from 31 colonies on 12 hectares; the commonest seed in 1991 had been shed 10 to 11 months before (Gordon 1993). "Scattered by wind and flooding" is drawn from that. No seed was followed.
- One or two kinds of seed dominate a summer, and which changes from year to year.
- Not every load is a seed: about 1 in 25 is a termite, 1 in 8 the day after rain (Gordon 1993).
- Colonies differ in what they bring home more than the directions round one colony do, so the ground differs over tens of meters (Gordon 1993). On a patch 12 m across the sides of a nest differ only a little.
- No recruitment in ordinary foraging; a big pile found early is taken fast (200 seeds in 5 to 10 minutes from clumps of about 550 at 4 m, Davidson 1977); a pile put out after the patrollers have finished is ignored (Gordon 1983, 1991).
- More foraging the day after rain.

**Not known:**

- How many seeds lie on a square meter at the site, or anywhere in that desert. Never measured; Gordon 1993 says it is difficult. Other deserts give 800 to about 106,000 to the square meter in the top 2 cm, mostly tiny seeds, not all of them ant food (abstracts only).
- The pattern at the site. The lab's own papers describe it four ways: at random, unevenly, in patches of centimeters, not in patches. The one count of fine pattern is from the Sonoran desert: patches about 12 cm across and many samples with no seed (Price & Reichman 1987, abstract only).
- Whether the ground is searched down near the nest or within a morning. Suggested, not measured.
- How many seeds a colony collects in a day or a season, and how much it stores.

**So: no button.** A button called "realistic" would claim something nobody has measured. What the page has (three fifths of the seeds anywhere, two fifths in richer patches about a meter across, the number fitted to the length of a real search) is a guess and is now labeled as one in the table (`seedPattern`), in both guides and in what Aunt Hillary is given. Not built, and offered to Ken as choices: a lab setting for how patchy the seeds are, so that students can ask whether it matters; termites as a share of loads; piles that foragers ignore once the patrollers have finished.

Four facts were added to the engine's table: `seedMix`, `seedPattern`, `termites`, `lateFood`.

## Tests

- `node tests/harvester.mjs`: 41 checks. New: a pile kept up draws about the same share at either scale, and nobody when the chance is nothing; the night is skipped once, a second skip does nothing, day 2 dawns and the colony forages on it.
- `node tests/run.mjs`: 41 page checks. New: on the page, one skip and then sunrise on day 2, with the readout at each step; searching ants drawn turning far less than they head, with the clock running at ten times real time.
- `merge/compare.mjs` against the last commit: the playground engine is unchanged.

## Not checked

- Nothing was tried on a phone.
- No real AI was asked anything (three steps now).
- How the calmer drawing looks to a person. It was measured, not watched: I cannot see the page move.
- Piles with every ant shown under the rate rule, and piles farther out than 2 m.
- The intruder rule at both scales (above).
- The seed papers were read by a helper; six of them as abstracts only, two by OCR.
