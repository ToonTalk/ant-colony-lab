# Step eleven: the search mended, the guides checked, and thirst left out

Done 1 December 2026, on branch `harvester-engine`. Ken said three things after step ten:

1. Keep the harvester ants a good compromise between something children can play with and follow and scientific accuracy. There is not much data about thirst, so do not model it; put a note in the guides and the making-of page.
2. Are the guides and the making-of page up to date?
3. Mending the search, which stood in the way of the bigger-colony question, sounds like a good idea.

## Thirst: left out, and said so

Not built, by Ken's decision. The note is in the student guide (section 10, "How sure is this?"), the teacher guide ("What it is not", and the dampness row of the feature table), the README and the making-of page. Each says that it was left out on purpose and why: to give a forager a thirst of its own would take three numbers that no paper read for the page gives (how fast it gets its water back in the nest, how its dryness changes its readiness to go out, how the lab's dampness setting stands for real air). Aunt Hillary was already told to say that the ants here have no thirst.

## Were the guides up to date? Not quite

A helper with no part in writing them read all four files in full against the engine, ran the engine tests, and ran six-colony mornings of its own. What it found, and what was done:

- **README:** "128 entries, 54 guesses" (it was 137 and 56), "nine settings" (14), eight things measured (11), "one pile alone usually draws nobody", nothing on water. All mended.
- **Making-of:** three present-tense counts from 21 November ("75 entries", "nine settings", "21 checks"), a quotation of words the page no longer says, a rule called weak that step nine had strengthened, "3 days of building", a timeline that stopped at 21 November, three papers cited and not listed. All mended. Two journal names had been spelled the American way; the journal is *Animal Behaviour*.
- **Teacher guide:** about a dozen "on the page" figures had drifted through steps nine and ten (trip length, share searching, rain, the two clocks, the stoppage test, meetings, piles, intruders), and two grades disagreed with the engine. Every such figure has been run again for this step, twelve colonies where the guide says twelve, and replaced. The note on which papers a helper read now names all of them.
- **Student guide:** one grade wrong (the chance of touching a returning forager is worked out, not a guess), two small drifts. Mended.
- **A fault in the engine, mine from step ten.** The count of one stay's meetings was kept in the same field as the lifetime count that Meetings shows, so with meetings watched a forager's count was reset at every wait. The stay's count has its own field now (`ms`). The teacher guide's "middle forager has about 70" could no longer be read from the engine; it now gives the figures as they are (about 45, and 80 for the six busiest).
- **Up to date already:** the two-part rule, the third that go back down, Every ant on the meetings rule, the water facts, and every button, tab and starter name.
- **Not changed:** British usages that are not spellings ("rubbish", "round the mound", "half past eight", dates day first). They are Ken's to decide.

## The search

### What was wrong

With every ant shown, trips were longer than with one ant for five and varied more: 14.2 minutes (12.8 to 16.7 over four colonies) against 12.3. Two causes, and a third fault found on the way.

**Seeds.** A seed drawn was carried off whole by any ant, whether it stood for five ants or one. The wind uncovers another at once somewhere on the ground, so the ground as a whole stays as rich, but where the colony is searching it is emptied. With every ant shown that happened five times too fast, counted in real ants.

**The day's directions.** A direction was "opened" when a trail patroller came back from a trip along it, and until one had, foragers used all six. With one ant for five the patrollers stop when 15 foragers have left, which was nearly always before any trail trip, so most mornings all six were used and now and then just one. With every ant shown it was anything from one to six, and all six in a small colony. Nothing about that was meant.

**A small colony stopped for the day.** With one ant for five and 20 foragers shown (100 real, the lab's lowest), the colony made 2 trips for each forager and stopped by about 7:30. Since step ten nobody goes out without a meeting, so once every forager happens to be inside at the same moment there is nobody to come in and send the others out. Step ten's small colonies were all run with every ant shown, where a hundred separate ants are hardly ever all inside at once. Step nine made 22 trips for each forager at this size.

### What the papers say about directions

Read by a helper, from the papers on Gordon's site; Gordon 1991 and 1992 are scans and were read by OCR.

- A mature colony "may have up to eight habitual foraging directions, of which it uses about three to five a day" (Gordon 1995, introduction, citing Gordon 1991). **Measured.** An average of 4 trails a day for colonies of five years or more, 3 for colonies of one or two years (Gordon & Kulig 1996, table 5). **Measured.**
- The directions change from day to day. "Most trails were used only once in 8 d of mapping" (Gordon 1991). **Measured.**
- Patrollers settle them before foragers go out: foraging trails followed the directions patrollers took that morning (Gordon 1991). When patrollers were kept off the part of the mound leading to one trail, traffic on it fell to 0.45 of what an even spread would give, in 8 of 8 colonies on each of two days; a patroller's Dufour's gland extract put there brought it back (Greene & Gordon 2007). **Measured.** Note that a blocked direction fell to under half, not to nothing.
- Foragers keep to a trail: 82% of marked foragers used the trail of the day before when no patroller reached the mound (Greene & Gordon 2007). Within a day a forager goes back to within about half a meter (Beverly et al. 2009). **Measured.**
- As foraging begins, patrollers are returning at 4.09 ± 2.65 a minute, one in about 15 seconds (Greene & Gordon 2007b). **Measured.** The fact sheet had "one every 10 seconds", which is the spacing of the beads in the experiment. Corrected.
- What the patrollers' choice depends on is not measured. The authors suggest meetings with the neighbors' patrollers more than food.

### What is built

- **A seed drawn stands for five real seeds, whichever colony is shown** (`seedStandsFor`, a decision for the page). An ant that stands for five carries all of it off, as before. With every ant shown, an ant carries off one of the five, and passes that seed over afterwards, since the one it found is gone; the seed drawn shrinks, and is gone when five ants have each had one. An ant steered by hand may take from the same seed again. A pile is the same real amount of seed at either scale, and the scent an ant lays is one fifth as strong with every ant shown, so five real ants lay what one ant standing for five lays.
- **Four directions a day** (`dayDirs`, 4, worked out from the papers; a setting in the lab, 1 to 6). Which four is settled by chance at sunrise, the same way at either scale, and the trail patrollers walk out along them. How real patrollers settle it is not in the model.
- **Now and then a forager goes out with no meeting** (`leaveAlone`, 0.2, a guess). A forager that has been out today, and that no meeting has sent out by the end of its short wait, goes out anyway one time in five; otherwise it goes back down as before. That some do is from the films (Davidson et al. 2016: ants went out having met nobody, though the tunnel was not filmed, and the authors' fitted chance of going out at a meeting rate of zero is 0.31 to 0.79 with very wide limits). How often is fitted: 0.1 left the colony of 100 at 9.6 trips for each forager and very unsteady; 0.2 gives 17; 0.3 takes away what dry air does.
- **The fast clock fitted again** (`searchK` 1600 to 2300), since walking trips are a little longer with four directions. The two clocks had drifted to 18% apart and now agree to 1%.

### What it did

Trips, one morning, mean over the whole morning's trips (six colonies; all six directions in use, so that only the seeds differ):

| | One ant for five | Every ant |
|---|---|---|
| Before | 12.3 min | 14.2 min (12.8 to 16.7) |
| Seeds standing for five | 12.4 min | 12.4 min (12.2 to 12.6) |

As the page now starts, four directions a day (twelve colonies each, one morning):

| | Trips, real ants | First forager | Most out | Colonies differ by | Mean trip |
|---|---|---|---|---|---|
| One ant for five | 11,382 | 11.9 min | 573 | 5.2% | 13.3 min |
| the same, rate rule | 11,365 | 11.9 min | 590 | 4.5% | 13.3 min |
| Every ant | 11,111 | 12.8 min | 562 | 7.6% | 13.4 min (six colonies) |
| the same, rate rule | 11,034 | 12.3 min | 578 | 6.6% | |

Step ten's 11,987 trips were made with all six directions in effect. Four directions cost about 5% of the trips and bring the mean trip to 13.3 minutes (measured: 13.1).

**Against the films** (six colonies, mid-morning; step ten in brackets): 30% go back down (34%); those that go out wait 9.8 s (8.5); those that go back down stay 18.6 s (18.5); 1.5 meetings against 0.8 (1.6 and 0.8); a waiting ant meets a returning forager about once in 12 seconds (11); 11 in the chamber (13). With returns held back: about 16, 11, 8, 3, 2, 1 by the minute. Filmed: 34% ± 19%, 7.5 s, 16 s, about 2 and 1.3, once in 5 to 12 s, 11 to 36, falling for 4 to 5 minutes.

**Dampness** 0.4, 0.7, 1, 1.3, 1.6: 10,448, 11,045, 11,382, 11,327 and 11,393 trips. So about a twelfth fewer in the driest air than the dampest, where step ten had a sixth: going out with no meeting takes some of the hold away. Under the rate rule 0.4 gives 8,982, about a fifth fewer.

**Rain:** first forager 27 minutes after sunrise (12 with the nest maintenance rule at nothing), 10,020 trips, about an eighth fewer. **Intruders:** first forager 23 minutes, 7% fewer trips; 6 minutes if their patrollers count as safe.

**Meetings needed** 1, 2, 3, 4, 6: 11,245, 11,382, 11,012, 10,794 trips, and at 6 anything from 15 to 12,205, with the first forager an hour late on average.

**Small colonies, one ant for five** (20, 30, 60, 120 shown): 17.0, 18.8, 19.3 and 19.0 trips for each forager. The colony of 20 no longer stops; in it about half of the goings-out are with no meeting.

**Directions a day** 2, 3, 4, 6: mean trip 17.3, 15.2, 13.3, 12.3 minutes; 8,921, 10,067, 11,382 and 12,174 trips; colonies differ by 12.9%, 8.5%, 5.2%, 3.3%. The fewer the directions, the harder that ground is searched, and the more it matters which ones a colony drew. That follows from a decision of the page's (a seed carried off is replaced at once, anywhere), not from a measurement. It is now a starter in the lab.

**Seed piles** kept up until 8:30, six colonies. One ant for five: 7 to 9 of 12 nest maintenance workers and 2 to 4 of 6 patrollers turn to foraging (63% and 50%; step ten had 5 to 12 and 1 to 6), and one pile alone draws 0 to 2. Every ant (five colonies): 9 to 24 of 60 and 0 to 1 of 30, where it was all 60 and all 30; one pile alone drew nobody in four colonies and 17 in the fifth. So the pile no longer turns everybody, but it draws less than half the share it draws from the smaller colony. Not the same at both scales yet.

## Is a bigger colony steadier? Run a fourth time

Every ant shown, the meetings rule, all six directions (the starter now sets that, so that which directions a colony draws does not come into it). Twelve colonies at each size, one morning each; the share going back down from three.

| Foragers | Go back down | Trips for each forager | Colonies differ by | With intruders, trips fall to | which differs by | First forager later by |
|---|---|---|---|---|---|---|
| 100 | 64% | 19.6 | 4.6% | 95.4% | 4.2 points | 7.9 min |
| 200 | 51% | 20.1 | 2.2% | 96.3% | 2.2 points | 8.0 min |
| 400 | 35% | 20.3 | 2.6% | 95.2% | 2.1 points | 8.4 min |
| 600 | 25% | 20.1 | 2.6% | 96.3% | 1.5 points | 7.9 min |

So now the smallest colony is the least steady, in its trips and in its answer to intruders, and from 200 up there is little to choose in trips. Step ten had the largest as the least steady (9.5%), which was the seed fault and nothing to do with the leaving rule.

Two cautions. The model cannot say why: far more foragers go back down in the small colony, so size does act through meetings, but a count made of 100 ants also wobbles more than one of 600, and that alone would give this table. And step ten's "the smallest colony makes a fifth fewer trips for each forager" is gone: with some foragers going out on no meeting, a small colony forages as much, ant for ant, as a large one.

## What this step still does not do

- **Seed piles are not the same at both scales** (above).
- **Which directions, and why.** Chance settles it. In the field patrollers do, and tend to go where they went the day before and where other patrollers went; a direction the patrollers did not mark still got 45% of its share of foragers, where here it gets none. Fewer directions only cost on the page, so the page does not show why real colonies use a few.
- **How often a forager goes out with no meeting** is fitted to keep the smallest colony going, not measured.
- Still as in step ten: beads one a second; a returning forager always goes below for about 40 seconds; the small colony's chamber is as big as the large one's.

## Tests

- `node tests/harvester.mjs`: 39 checks. New: a seed drawn stands for five at either scale, an ant passes over a seed it has had its one from, the fifth ant takes the last; four directions in use at either scale, seeds found along them, and not the same four in every colony; trips as long with every ant shown as with one for five (all six directions). Added to the small-colony check: 100 foragers shown as 20 forage all morning, and how many of their goings-out were with no meeting. Two checks made less brittle (how many foragers happen to be waiting half an hour after sunrise; the forager not yet out is looked at over the whole wait, not at one moment). The tests take words to look for, to run only some: `node tests/harvester.mjs beads "seed drawn"`.
- `node tests/run.mjs`: 40 page checks; the lab now has 15 settings and 11 starters.
- `merge/compare.mjs` against the last commit: the playground engine is unchanged.

## Not checked

- Nothing was tried on a phone.
- No real AI was asked anything since Aunt Hillary's and the lab guide's instructions changed (now two steps).
- The papers on directions were read by a helper; two of them by OCR of scans, so a digit could be wrong. The figure "three to five a day" is from the introduction of Gordon 1995, which gives Gordon 1991 for it; the helper could not find the number in Gordon 1991 itself.
- Runs of many days. The fast clock was fitted again on one hour and one morning only, and the teacher guide's line on dampness over many days was not run again.
- Every ant shown under the rate rule beyond the one line in the table above.
- The lab's new setting was tried by the page tests' form check and by hand once, not by running the new starter through to its chart.
