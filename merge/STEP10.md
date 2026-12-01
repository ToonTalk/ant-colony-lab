# Step ten: foragers that go back down, and what is known about water

Done 1 December 2026, on branch `harvester-engine`. Ken asked for two things: build foragers that go back down, and put the facts about water into the guides, with thirst perhaps to be modeled.

## What was missing

Step nine left this: once a morning was under way, a forager back from a trip had its two meetings within seconds and went straight out again. Measured on the model before this step: no forager that came up ever went back down, the middle wait was 6 seconds, and nearly every forager was out all morning. So the leaving rule decided when the morning started and nothing after that. Dry air and the size of the colony made no difference.

## What the literature says

Read before building, by a helper, from the full papers this time. The details and the tables are in `FACTS-foraging.md` under "Going back down".

- **About a third go back down.** Of ants that came up into the entrance chamber, 34% went back down without going out in one study (Pless and others 2015), and 32%, 56%, 11% and 38% in the four colonies of another (Davidson and others 2016).
- **It is quick.** Those that went out had stayed about 8 seconds, those that went back down about 16. Most did one or the other within 20 seconds.
- **Meetings tell them apart, loosely.** A waiting ant met a returning forager once in 5 to 12 seconds. Those that went out had met about two and those that went back down about one. Some went out having met nobody on film.
- **The chamber empties when returns stop.** With returning foragers held back, the number of ants in the chamber fell steadily for 4 to 5 minutes and then held above zero (Pinter-Wollman and others 2013). My earlier reading, that each waiting forager waits 4 to 5 minutes and then goes down, was wrong: it is the room that empties over that time.
- **A puzzle cleared up.** Pinter-Wollman's 0.7 to 2.7 contacts a second and Davidson's one in 5 to 12 seconds count different things: any ant within an antenna's length, against a returning forager within a head's width.
- **Nothing on small colonies.** No paper gives a meeting rate in a young colony, and the chamber is not reported to be smaller in one.

## The first version, and why it failed

I first gave every forager the same rule as before (two meetings within 20 seconds) and a short stay in which to have them. Set to send a third back down in the full-size colony, it looked right there. Then:

- a colony of 100 or 200 foragers stopped foraging altogether;
- air at 0.4 on the lab's dampness setting stopped the full-size colony too.

The reason is in the arithmetic of the rule. The chance of two meetings in a short stay falls off as the square of the meeting rate. Halve the foragers coming in and a quarter as many go out, which halves the foragers coming in again. Below a certain size the colony runs down to nothing. Real young colonies forage, so this was the rule's fault.

## What is built

The films pointed to the mend. If two meetings were needed, ants that went back down would have met at most one. They had met one or more on average, and some that went out had met none. So a meeting sometimes sends an ant out and sometimes does not.

**A forager not yet out today** is as in step nine. It waits in the entrance chamber and goes out when it has had two meetings within 20 seconds. This is the case the bead experiment speaks to.

**A forager that has already been out today:**

1. comes up from putting its seed down (about 40 seconds, as before);
2. waits 10 to 30 seconds in the entrance chamber;
3. at each meeting with an ant coming in from outside, has an even chance of being sent out again;
4. if none sends it, goes back down, and comes up to try again 20 to 60 seconds later.

**When no ant at all has come in** for a time of the forager's own (30 seconds to 5 minutes), it gives up for a good while (25 minutes on average) instead of trying again. That is how the chamber empties when returns stop.

| Setting | Value | Grade | Why |
|---|---|---|---|
| Wait in the chamber, once it has been out | 10 to 30 s | derived | the stays filmed |
| Chance of meeting one forager coming in | 0.2 (was 0.5) | derived | gives one meeting in 11 s at full size; filmed, one in 5 to 12 s |
| Chance that a meeting sends it out again | 0.5 | derived | those that went out had met about two, those that went down about one |
| Time down before trying again | 20 to 60 s | unchecked | whole colonies: ants coming up follow ants going down by 39 s |
| Quiet time before giving up | 30 s to 5 min | derived | the chamber emptying over 4 to 5 minutes |

The chance of meeting a patroller, or a bead, stays at 0.5, so the start of a morning and the bead experiment are as they were.

In the code: `_wait`, `_goDown`, `_meetOne` and the entrance chamber case of `_stepAnt` in `src/harvester.js`.

## How it compares with the films

Six colonies, one ant for five, the middle of the morning.

| | On the page | Filmed |
|---|---|---|
| Share that go back down | 34% | 34% ± 19%; 11% to 56% in four colonies |
| Wait of those that go out | 8.5 s | 7.5 ± 7.4 s |
| Stay of those that go back down | 18.5 s | 16.0 ± 10.8 s |
| Meetings: went out against went back down | 1.6 against 0.8 | about 2 against about 1.3 |
| How often a waiting ant meets a returning forager | once in 11 s | once in 5 to 12 s |
| Foragers in the chamber at once | 13 | 11 to 36 ants of all kinds |
| Chamber when returns are held back | peopled for 3 minutes, nearly empty by 6, about 1 forager after | falls for 4 to 5 minutes, then holds above zero |

The first two rows were fitted. The rest were not set by hand and came out near.

## What it does to a morning

Twelve colonies each, one ant for five, counted in real ants.

| | Trips | First forager | Most foragers out | Spread between colonies |
|---|---|---|---|---|
| Step nine | 12,449 | 12.4 min | 583 | 5.2% |
| Now | 11,987 | 12.0 min | 567 | 4.4% |
| Rate rule, now | 12,083 | 11.9 min | 585 | 4.0% |

About 4% fewer trips than before. Each forager still makes about 20 trips in the morning.

**Dry air now matters.** Trips in a morning at the lab's dampness settings:

| Dampness | 0.4 | 0.7 | 1 | 1.3 | 1.6 |
|---|---|---|---|---|---|
| Meetings rule | 10,471 | 11,410 | 11,987 | 12,249 | 12,486 |
| Rate rule | 9,209 | 11,744 | 12,083 | | |

About a sixth fewer trips in the driest air than in the dampest. In step nine there was no difference at all. In the field 38% of colonies cut foraging by a fifth or more on the driest days and 24% hardly at all, so the size is of the right order, and it is still a guess.

**A rainy morning:** first forager at 34 minutes (36 before), 9,838 trips, about a sixth fewer than a dry morning (a seventh before).

**Seed piles** draw more unevenly than before. Six colonies with piles kept up until 8:30: 5, 5, 5, 11, 12 and 12 of 12 nest maintenance workers became foragers (6 to 9 before), and 1 to 6 of 6 patrollers (2 or 3 before). The averages are close to before (69% and 58%, against 64% and 44%). One pile alone now draws 1 to 3 ants (0 or 1 before).

## Is a bigger colony steadier, now?

Every ant shown, twelve colonies at each size, one morning. (The share that go back down is from three colonies at each size, in the middle of the morning.)

| Foragers | Share that go back down | Trips | Trips per forager | Spread between colonies | Mean trip |
|---|---|---|---|---|---|
| 100 | 85% | 1,429 | 14.3 | 7.1% | 12.0 min |
| 200 | 67% | 3,531 | 17.7 | 4.5% | 12.6 min |
| 400 | 47% | 7,028 | 17.6 | 5.6% | 14.8 min |
| 600 | 35% | 10,351 | 17.3 | 9.5% | 15.4 min |

With intruders each morning, each colony set against itself left alone:

| Foragers | Trips, as a share of the same colony undisturbed | How much that share varies | First forager later by |
|---|---|---|---|
| 100 | 96.4% | 6.5 points | 8 min |
| 200 | 93.8% | 4.3 points | 8 min |
| 400 | 99.9% | 6.8 points | 8 min |
| 600 | 96.7% | 11.7 points | 8 min |

**The size of the colony now acts through meetings, which it did not before.** In a colony of 100 foragers, 85% of the foragers that come up go back down; in one of 600, 35%. The smallest colony makes about a fifth fewer trips for each forager.

**It is still not steadier when bigger.** The largest colony is the least steady, in trips and in its answer to intruders. That is not the leaving rule. The twelve largest colonies differ mostly in how long a trip takes (13.5 to 18.8 minutes), which is the trouble noted in step nine: with every ant shown, five times the ants search the same seeds. Until that is mended (item 7b in `PLAN.md`), this table cannot say what the leaving rule does to steadiness at full size. Among the three smaller sizes there is no clear trend either.

## Water

Ken's two facts, checked. The details are in `FACTS-foraging.md` under "Water".

- **Dryness can kill them: yes in the lab, not reported in the field.** In hot dry air (about 41 °C) foragers of this species lost about 1 milligram of water an hour from a body of about 15 milligrams, could not turn themselves over after 5.7 hours on average, and were dead after 6.5 (worked out by the helper from the data of Friedman, Greene and Gordon 2019). No paper read reports foragers dying of dryness outside, where a trip lasts minutes. The cost is inferred.
- **Water from seeds: said in four of Gordon's papers; the measurement was not found.** They cite Lighton and Bartholomew 1988 and Lighton and Feener 1989. The first, read in full, is about a sister species at rest in the lab, and says that water made from food "compensated for less than 1.3% of total water loss", and that the ants drink readily. The second was read as an abstract only and may hold the support. No budget of water gained from seeds against water spent foraging was found. Ken may know where the measurement is; I would be glad to be pointed to it.
- **One ant's water changes what it does.** Foragers given a drop of water made 1.18 times as many trips the next day, 1.29 times in the later two thirds of the morning and no more in the first third, and the more so the drier the day (Friedman and others 2019). When the air dries, every forager is less likely to go out again, and no ant is the one that always stops first (Nova and others 2022).
- **Colonies differ on dry days.** 38% of 93 colonies cut foraging by a fifth or more on the driest days; 24% never or rarely did (Gordon and others 2023). On two dry days, colonies that had founded daughter colonies were mostly foraging at a low rate, and colonies that had founded none were more often not foraging at all (Gordon 2013 with its 2017 addendum).

**Where these now are:** the engine's table of facts (five new entries), what Aunt Hillary is told, the student guide (section 10) and the teacher guide (background, the feature table, and "Where the sources differ"). Each says that the ants on the page have no thirst and that the source of the water is not settled.

## Thirst is not built: what it would take

**Decided the same day: it is not to be built.** Ken's word, after reading this: there is not much data about thirst, and the page should stay a fair compromise between what children can follow and what is known. The guides say that it was left out and why. See `STEP11.md`, which also mends two things this step left: a colony of 100 foragers, shown as 20, stopped for the day (this step tried small colonies only with every ant shown), and the count of meetings that the Meetings view shows was being reset at each wait.

Dampness still works by making meetings more or less likely. That stands in for "each returning forager has a stronger effect on humid days", which is measured for colonies. It is not how a forager dries.

A thirst model would be:

1. Each forager carries water, full at sunrise.
2. Outside, it loses water at a rate set by the dryness of the air and the heat of the ground. The lab figure gives the harshest case: about 1.4% of body mass for a 13-minute trip, so twenty trips with nothing regained would take an ant close to the loss at which lab ants could not turn over.
3. In the nest it gets some back. How much is **not measured**.
4. The drier it is, the less likely a meeting is to send it out. **Not measured** as a rule; Friedman's watered ants give something to fit (no difference early, 1.29 times later, more on dry days).
5. Dampness would then set the rate of loss, and could fall through the morning as it does in the field (from about 90% to 45%).

What it would give: mornings that tail off sooner on dry days, an experiment for students (give some foragers water, as Friedman did), and a water readout in Be an ant. What it costs: three new guesses (items 3 and 4, and how the lab's dampness setting maps onto real air). I have not built it because Ken said "perhaps", and because whether water should come from the pantry depends on the fact above that I could not confirm.

## What the rule still does not do

- **Nobody goes out without a meeting.** In the films some did; the authors' fitted chance of going out with no meetings was 0.31 to 0.79, with very wide limits. Meetings in the tunnel were not filmed.
- **Beads one a second** still work as well as beads 10 seconds apart. In the field they did less.
- **A returning forager always goes below** for about 40 seconds. Gordon 2025 supposes that they drop the seed in the chamber and leave; Davidson's count has most going below. Not reconciled.
- **A small colony's chamber** is the same as a large one's. Nothing was found either way.

## Tests

- `node tests/harvester.mjs`: 38 checks. New: about a third go back down, the number in the chamber, the chamber emptying when returns are held back, a forager not yet out is not hurried; a colony of 150 foragers still forages and dry air brings fewer trips than damp. Changed: after seed piles, a patroller's place goes to a nest maintenance worker only while one is left.
- `node tests/run.mjs`: 40 page checks.
- `merge/compare.mjs` against the last commit: the playground engine is unchanged.

## Not checked

- Nothing was tried on a phone.
- No real AI was asked anything since Aunt Hillary's and the lab guide's instructions changed.
- The papers were read by helpers. Several numbers from Davidson 2016 were read off a figure, and are marked ≈ in the fact sheet. The water-loss figures are the helper's arithmetic on a paper's data file.
- Lighton and Feener 1989 was not read beyond its abstract.
- Several days of ant time, and the rate rule with every ant shown, after this change.
