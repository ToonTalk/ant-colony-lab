# Step nine: the leaving rule, mended to work at any size

Done 30 November 2026, on branch `harvester-engine`. Ken asked for the guessed rule to be mended so that it works at any size.

The rule in question is the one for when a forager waiting in the entrance chamber goes out. Until now it was: four meetings lately with ants coming in. Step eight found that it only worked when each ant shown stood for five, and the colony shown one for one was given the rate rule from the field so that it would forage at all.

## What was wrong, measured

I ran the old rule minute by minute at both scales. With every ant shown, 20 trail patrollers come back over about five minutes, one every 15 seconds or so, as in the field. About 260 foragers are waiting. The most stirred of them reached 2.8 on the old count, and nobody reached four. The patrollers went out again, the foragers went back down, and that repeated all morning: no trips at all.

With one ant for five, a patroller coming in was five patrollers at the same instant, so half the waiting foragers had two or three meetings at a stroke and a fifth of them had four. The rule was being carried by an accident of the drawing scale.

## What the literature says about one ant

Read before building; the details are in `FACTS-foraging.md` under "One ant's rule for leaving".

- **Greene and Gordon 2007b**, read in full. Patrollers taken away; ten beads smelling of patrollers dropped into the nest. One every 10 seconds started the most foraging. One every 45 seconds, or every 3 minutes, started little. One a second started less than one every 10 seconds. Left alone, foragers came out when patrollers were returning about one every 15 seconds. The authors' reading: each meeting has an effect that fades in about 10 seconds, and a forager goes when enough of them pile up.
- **Davidson and others 2016**, read by a helper from the web page (the equations did not come through). Films of the entrance chamber: foragers that went out had met returning foragers at a higher rate than those that went back down. They fit a rule in which each meeting pushes an ant toward leaving, with a lot of chance in it, and say plainly that other rules might fit as well and that the fitted numbers are not to be trusted far.
- **Pagliara, Gordon and Leonard 2018**, read in part by a helper. A model of the whole colony. Not used.

So the form of the old rule was right, and is the experimenters' own: meetings add up, each fades, and enough of them close together sends the ant out. What was wrong was the number, which had been fitted to lumps of five.

## The mend

Two changes in the engine, and nothing else about how foragers behave.

**1. The others come in behind.** One ant shown still stands for five. When it comes into the nest, it is now one real ant coming in, and the other four it stands for follow it in, unseen, spread over about the time until the next ant shown is due (never more than a minute). So a waiting forager has its meetings one at a time, at the rate a real ant would, however many ants are drawn. With every ant shown there is nobody to follow, and nothing changes. This is `_behindIt` and `_comeBehind` in `src/harvester.js`. The same is done for nest maintenance workers passing through the chamber.

**2. The rule, in real meetings.** A waiting forager goes out when it has had **two meetings within 20 seconds** with ants coming in from outside (trail patrollers in the morning, foragers with seeds after). It is the same kind of rule as before, with whole meetings in place of a fading sum, so that "meetings needed" in the lab means exactly what it says. It is marked THE RULE in `_stepAnt`.

Where the numbers come from:

| Setting | Value | Grade | Why |
|---|---|---|---|
| Meetings needed | 2 | unchecked | One is ruled out by the beads: if one meeting were enough, beads 45 seconds apart would work as well as beads 10 seconds apart. Two is the smallest number that fits. Nobody has measured it. |
| How long a meeting counts | 20 s | derived | Must be more than 10 seconds and less than 45 for two meetings to behave as the beads did. The experimenters say "on the order of 10 s". |
| Chance of meeting one ant that comes in | 0.5 | unchecked | As before. |

The rule that a meeting with a nest maintenance worker holds a forager back was rebuilt to match: such a meeting counts against a meeting with an ant from outside, and a part of one is taken as a chance (at 0.25, one in four).

A new tool in the engine, `dropBead()`, drops one patroller-scented bead into the nest, so that the experiment can be run on the model.

## What it does now

One morning, twelve colonies each, counted in real ants. The colony has 600 real foragers.

| | Trips | First forager | Most foragers out | Spread between colonies |
|---|---|---|---|---|
| Old rule, one ant for five | 12,120 | 12.8 min | 575 | 9.0% |
| Mended rule, one ant for five | 12,449 | 12.4 min | 583 | 5.2% |
| Mended rule, every ant | 11,182 | 12.7 min | 575 | 5.0% |
| Rate rule, every ant (step eight) | 11,161 | 12.1 min | 578 | 4.9% |

- **The same rule and the same settings now work at both scales**, and at 100, 200, 400 and 600 foragers.
- **The bead experiment comes out as in the field**, at both scales: with the trail patrollers taken away and ten beads dropped in half an hour after sunrise, beads 10 seconds apart send most of the waiting foragers out; beads 45 seconds or 3 minutes apart send none; no beads, none. With "meetings needed" set to 1, beads 45 seconds apart start foraging too, which is what rules one out. This is now an engine test.
- **A morning that would not start is cured.** Step seven found that strong holding-back by nest maintenance, with heavy silt, could stop a morning from ever starting. With the mended rule it starts late and then carries on, at every strength tried.
- **"Meetings needed" in the lab:** 1, 2 and 3 give about the same morning. At 4 the start is sometimes half an hour late. At 6 most colonies never start.

## What moved, and what was refitted

- **How much nest maintenance holds foragers back** is now 0.25 (was 0.05). The old setting had been kept low because higher ones could stop a morning. At 0.25 a rainy morning looks as it did before: the first forager leaves at about 36 minutes, when the silt is out, and the colony makes about a seventh fewer trips. On a dry morning the rule makes no difference at any strength, and debris makes none either.
- **Seed piles** draw about the same share of other workers as before with nothing refitted: 64% of nest maintenance workers and 44% of patrollers by 8:30, over six colonies (61% and 42% before). **One pile alone now usually draws nobody** (it drew one or two before).
- **Trips** are about 3% up with one ant for five. Rubbish, rain, debris, intruders and the stoppage tests are within their old bounds.

## What I got wrong in step eight

I wrote that colonies differ by 7.7% under the guessed rule and 2.4% under the rate rule. Both figures came from six colonies. With twelve, the old guessed rule gives 9.0% and the rate rule gives 3.3% (one ant for five) and 4.9 to 5.5% (every ant). So the old rule was the less steady, but the rate rule is not as steady as 2.4% made it look. The mended rule gives 5.2% with one ant for five and 5.0% with every ant (3.3% and 7.1% in an earlier run of twelve, made before the refit below). **I can no longer say that either rule gives the steadier colony.** The engine test now checks only that both are under 10% and make about the same number of trips. `STEP8.md`, the teacher guide and the lab's guide have been corrected.

## Is a bigger colony steadier, with a rule about one ant?

This was the reason to mend the rule: Gordon's suggested cause is that an ant keeping the same rule meets fewer others in a small colony, and the rate rule, being about the colony, could not show that. Run again with the mended rule, every ant shown, twelve colonies at each size:

| Foragers | Trips | Spread between colonies | Trips per forager | Mean trip |
|---|---|---|---|---|
| 100 | 2,080 | 2.8% | 20.8 | 12.0 min |
| 200 | 4,060 | 4.8% | 20.3 | 13.0 min |
| 400 | 7,654 | 5.2% | 19.1 | 14.4 min |
| 600 | 11,182 | 5.0% | 18.6 | 14.9 min |

With intruders each morning, each colony set against itself left alone:

| Foragers | Trips, as a share of the same colony undisturbed | How much that share varies | First forager later by |
|---|---|---|---|
| 100 | 94.5% | 3.4 points | 8 min |
| 200 | 97.2% | 4.6 points | 8 min |
| 400 | 96.3% | 7.6 points | 8 min |
| 600 | 96.2% | 9.3 points | 8 min |

**Still no.** The bigger colony is not steadier. If anything it is the less steady: its answer to intruders varies nearly three times as much as the smallest colony's. That is the opposite of the field result.

Why the per-ant rule does not help: once foraging is under way, a forager back from a trip has its two meetings within a few seconds at any of these sizes, so the rule hardly limits anything. It decides when the morning starts, and little after that. A colony of 100 foragers has an ant coming in every eight seconds or so, which is still plenty. For the size of the colony to matter through meetings, ants would have to sit much nearer their threshold than they do here.

## What the rule still does not do

- **It does not limit foraging once it is under way.** The old rule did not either. In the field it seems to: a third of the foragers Davidson and others filmed went back down without leaving. Building that (a forager that does not get its meetings soon goes back down, and comes up again later) is the next mend, and is what a fair test of Gordon's idea needs. (Built on 1 December: see `STEP10.md`.)
- **Dry air makes no difference under it**, between 0.4 and 1.6 on the lab's setting. Under the old rule it made none either until the colony failed altogether at 0.4. Under the rate rule dry air cuts trips by about a fifth at 0.4, which is nearer what is measured. Same cause as above.
- **Beads one a second** work as well as beads 10 seconds apart here. In the field they did less. The experimenters suggest a short spell after each meeting in which another does not count. Not built.
- **Chance.** Davidson's fitted rule has a lot of chance in it, and some filmed ants left having met nobody. Here the rule is exact.
- **The two films disagree** on how often a waiting forager meets anyone (see the fact sheet). Not reconciled.

## Found on the way, not mended

- **Seed piles with every ant shown.** Kept-up piles turn every nest maintenance worker and every patroller into a forager (60 of 60 and 30 of 30), and the colony takes three to four times as much seed from piles as the smaller one does, counted in real ants. The old engine did the same under the rate rule, so this is not from the mend. The scent trail and the rule that draws workers to food are not yet the same at both scales.
- **Trips are longer with every ant shown** (14.9 minutes against 12.5) and longer in bigger colonies, under either leaving rule. Five times the ants search the same ground with the same number of seeds on it. This is the difference in trips between the two scales in the table above.

## Where it is

- **Every ant** now starts with the mended rule too (Ken, 30 November, after this step was reported), so the two buttons under the picture differ only in scale. The rate rule is still a choice in the lab, and still runs the fast clock.
- The lab's starter "Is a bigger colony steadier?" now uses the meetings rule, with six repeats (the lab's limit). Six is too few to settle it.
- `src/harvester.js`: `_meet`, `_meetOne`, `_behindIt`, `_comeBehind`, `_meetMaintOne`, `dropBead`, and the entrance chamber case in `_stepAnt`.
- The table of facts has 128 entries: 52 measured, 22 derived, 54 unchecked. Two new sources (Greene and Gordon 2007b; Davidson and others 2016) and two new facts.

## Tests

- `node tests/harvester.mjs`: 36 checks. New: the bead experiment at both scales. Rewritten: the one-for-one colony (now under both rules), the steadiness of the two rules, the arithmetic of the holding-back rule. Loosened: one pile may draw nobody.
- `node tests/run.mjs`: 40 page checks.
- `merge/compare.mjs` against the last commit: the playground engine is unchanged.

## Not checked

- Nothing was tried on a phone.
- No real AI was asked anything since the guides' instructions changed.
- The Davidson and Pagliara papers were read by a helper from web pages where the equations did not show; the numbers I quote from Davidson are from its figure captions as the helper reported them.
- Every-ant runs of several days.
