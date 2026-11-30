# Step eight: a larger colony, every ant shown

Done 30 November 2026, on branch `harvester-engine`. Ken asked how feasible a larger colony was, and then for it.

Under the picture, **Colony shown** has two buttons: **One ant for five** (about 140 ants, as before) and **Every ant** (about 700: 600 foragers, 30 patrollers and 60 nest maintenance workers, one for each real ant that works outside). Choosing one starts a new colony.

## Why one for one did not work at first

A first trial with five times the ants never started foraging. The cause was the rule for when a waiting forager leaves, which was this page's guess: it goes when it has had four meetings lately with foragers bringing seeds. With each ant standing for five, one ant coming in is five meetings' worth at a stroke, and a patroller's return can send foragers out by itself. With every ant shown, meetings come one at a time, five times as often. The average is the same, but four in quick succession almost never happens until hundreds of foragers are already cycling. The colony cannot get from nothing to that. So the guessed rule only ever worked because the ants moved in fives.

## The rule that was measured

Prabhakar, Dektar and Gordon 2012 fitted a rule to real colonies: the colony's leaving rate, in ants a second, goes up by a fixed amount for each forager that comes back with food, down by a fixed amount for each that leaves, and never below a floor while the colony is active. The page already used it for colony time, when ants are not walked. It now also runs with every ant walking, as a second choice of rule (`leaveRule: "rate"`, `_rateLeave` in `src/harvester.js`).

- How many leave in a moment: by chance, at the colony's rate. Measured.
- A returning patroller counts as a return, as in colony time. A guess.
- Which of the waiting foragers goes: the more meetings one has had lately, the likelier it is. A guess, and the only part of the rule that is this page's.
- A nest maintenance worker passing counts against a return, by the setting from step seven.

With that rule the larger colony worked on the first run. Nothing else needed fitting.

## Everything else is scaled

One number, `k`, says how many ants are shown for each one of the smaller colony (1 or 5). Every count that was set for the smaller colony goes through it (`n()`): foragers, patrollers, nest maintenance workers, loads of soil a day, a dump of debris (200 pieces), the intruders (10), a flood (11,750 loads), how many extra workers may come up, the most patrollers, the most ants, how fast new ants are raised, how many patroller returns a trail patroller waits for, and when the patrollers stop for the day. The chance that an idle nest maintenance worker takes up a load is divided by it, since there are that many more workers and loads. A pile of seeds you drop is five times as many seeds. With `k` at 1 nothing is changed, and the checks from every earlier step give the same numbers.

## What it gives

From `node tests/harvester.mjs` and the tuning runs, the larger colony against the smaller, both counted in real ants:

| | Every ant | One for five | Measured |
|---|---|---|---|
| Trips in a morning | about 10,700 | about 11,900 | more than 5,000 |
| First forager, minutes after sunrise | 10 to 13 | 8 to 14 | |
| Most foragers out at once | 578 | 580 | about 600 |
| Mean trip | 15 min | 13 min | 13.1 min (colonies 7 to 27) |
| Most nest maintenance workers out | 27 | 30 to 35 | rarely more than 50 |
| Rubbish out the same day | 57 to 68% | 55 to 74% | 63% |
| Debris cleared | 54 min | 31 to 66 min | about an hour |
| Intruders gone | 11 min | 15 to 19 min | within the hour |
| After rain: rubbish out the same day, and by the next | 30%, 64% | 28 to 35%, 57 to 70% | 32%, 71% |

Speed: a morning takes about 15 seconds to work out where the smaller colony takes 3, and the map draws 700 ants in under 10 milliseconds a frame on this machine. I have not tried it on a phone.

## What about steadier?

Gordon found that older, larger colonies answer a disturbance more steadily than young, small ones. I expected showing more ants to make this colony steadier. It did not, quite. Six colonies' trips in one morning differ by:

- 7.7% with one ant for five and the guessed rule;
- 2.4% with one ant for five and the measured rate rule;
- about 2.5% with every ant shown and the rate rule.

**Corrected in step nine.** These figures came from six colonies each, which is too few. With twelve, the old guessed rule gives 9.0%, and the rate rule 3.3% with one ant for five and about 5% with every ant. The guessed rule has since been mended, and neither rule now gives a clearly steadier colony. See `STEP9.md`.

So the unsteadiness came from the guessed rule and its lumps of five, not from how many ants are drawn. And none of this is yet Gordon's finding, which is about how many ants a colony *has*. That can now be tried: with every ant shown, a colony of 100 foragers really is small. The Science lab has a starter question for it ("Is a bigger colony steadier?"), and one comparing the two rules.

### The lab's question, run (30 November, later)

Ken asked for "Is a bigger colony steadier?" to be run. One morning, every ant shown, the rate rule, the lab's own seeds, but twelve repeats at each size where the lab's starter asks for five.

| Foragers | Trips, mean | Spread between colonies | Trips per forager | Mean trip |
|---|---|---|---|---|
| 100 | 2,178 | 4.1% | 21.8 | 12.1 min |
| 200 | 4,101 | 5.2% | 20.5 | 13.2 min |
| 400 | 7,828 | 3.7% | 19.6 | 13.6 min |
| 600 | 11,161 | 4.9% | 18.6 | 14.3 min |

**No. In this model a bigger colony is not steadier.** The spread is about 4.5% at every size. With twelve repeats a spread is only known to about one point either way, so the differences among those four numbers are chance.

The same with intruders put on the mound each morning, each colony set against itself left alone:

| Foragers | Trips, as a share of the same colony undisturbed | How much that share varies | First forager later by |
|---|---|---|---|
| 100 | 96.9% | 4.9 points | 8 min |
| 200 | 97.5% | 3.2 points | 9 min |
| 400 | 96.3% | 2.8 points | 8 min |
| 600 | 98.1% | 4.0 points | 8 min |

No trend there either. The larger colony does not answer more consistently, and does not cut foraging less.

**Why not.** If each forager's morning were its own piece of luck, the spread would shrink as the colony grows: about 12% at 100 foragers for 4.9% at 600. It does not, so what makes one colony here differ from another is something the whole colony shares. A control shows part of it: with the seeds spread evenly, not in patches, the spread falls to 2.8% at 100 foragers and 2.9% at 600. So nearly half of the difference between colonies is the ground each one happened to get. What is left is still the same at both sizes; I have not found what it is (which directions the patrollers open is one candidate).

**What this says about Gordon's finding.** It is not reproduced, and with these rules it could not be: nothing in them makes an ant in a small colony behave differently from one in a large colony. Her suggested reason is that it does: an ant keeping the same rule meets fewer others in a small colony. The rate rule has no such thing in it, because it is a rule about the colony. A rule about one ant and its meetings, working at any size, is what would be needed to try her idea, which is the "mend the guessed rule" item in the plan.

Three cautions. "Size" here is the number of foragers only; the 30 patrollers and 60 nest maintenance workers were left as they were. A real young colony differs from an old one in more than size. And with the lab's five repeats the spreads come out as 2.8%, 4.6%, 2.6% and 4.1%, which a student could easily read as a pattern; this question needs more repeats than the lab's limit of six.

One thing seen and not looked into: a forager in the larger colony makes fewer trips (18.6 against 21.8) and its trips are longer (14.3 minutes against 12.1).

**Later, in step nine:** the rule about one ant was mended to work at any size, and this was run again with it. Still no; see `STEP9.md`.

## In the Science lab

Two more settings: **Real ants per ant shown** (5 or 1) and **What sends a forager out** (meetings or rate). One more thing measured: foraging trips counted in real ants, so that colonies shown at different sizes can be compared. A starter question can now hold other settings at something other than the usual. A run with every ant shown takes about five times as long.

## Where it is loose

- **The two colonies are not the same colony.** The larger makes about a tenth fewer trips and its trips are two minutes longer. I did not fit one to the other.
- **The smaller colony still uses the guessed rule**, so that every number fitted since step two stands. It could be moved to the rate rule (colonies would be steadier, and trips about the same), but the Science lab's "meetings needed" setting, the glow in the nest picture and the words beside a waiting ant are all built on the guessed one.
- **With every ant shown and the guessed rule**, which the lab allows, the colony hardly forages. That is a finding about the rule, and the lab's guide is told so.
- **Meetings outside.** With every ant shown, an ant meets as many others on the ground as a real one would. With one ant for five it still meets fewer, as step seven said.
- **The picture is crowded** near the nest with 560 ants out. Ant size and the clock help.
- **Not tried on a phone.** 3D with 700 ants is the likeliest thing to struggle.

## Checks

`node tests/harvester.mjs`: 35. `node tests/run.mjs`: 40. The playground ants are unchanged.
