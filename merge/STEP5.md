# Step five: ants change task

Done 30 November 2026, on branch `harvester-engine`. It follows `FACTS-tasks.md`, to which two things were added first: what Gordon 1989 counted and what the bars of its figures show, and Gordon's own summary of the rules from two talks whose transcripts Ken sent.

## The rules

1. **One way only.** An ant comes up from inside the nest as a nest maintenance worker. A nest maintenance worker may become a patroller or a forager. A patroller may become a forager. A forager stays a forager. The engine holds this as a table (`NEXT`), and `changeTask` refuses anything else.
2. **Only when idle inside.** An ant changes task while it is inside with nothing in hand, never in the middle of a trip.
3. **A find of food draws ants into foraging.** When a forager comes in along the scent trail of a pile of seeds, the idle nest maintenance workers and resting patrollers meet it, as waiting foragers do. Meetings add up and fade, exactly as they do for a waiting forager. An ant whose meetings pass its own number goes out as a forager, along the trail, and stays one. Each ant has its own number: 6 to 30 for a nest maintenance worker, 14 to 40 for a patroller. (`_drawToFood`, `_bar`)
4. **Empty places are filled at sunrise from the task before.** A lost patroller's place goes to the nest maintenance worker longest at its task. A nest maintenance worker's place goes to an ant from inside, where most of the colony is and where this page does not look. A colony with no forager left fills nothing. (`_fillPlaces`)
5. **Growth goes through nest maintenance.** When the colony shown grows by an ant, the new one starts in nest maintenance and the one longest at that task goes on to foraging. (`hatch`)

Each of 3, 4 and 5 is marked THE RULE in `src/harvester.js`, and nothing else decides the thing it decides. Rules 4 and 5 can be switched off by a setting.

## What is measured, and what is a guess

| | Grade | From |
|---|---|---|
| Which way ants change: toward foraging, never back; new nest maintenance workers from inside | measured | Gordon 1989 |
| With extra food, patrollers and nest maintenance workers forage; marked foragers do nothing else | measured | Gordon 1989 |
| Ants drawn into foraging are still foraging the next day | measured | Gordon 1989 |
| The rate of meetings is the kind of signal ants use, and an ant can tell another's task by touch | measured, for foragers and for midden work in the laboratory | Greene & Gordon 2003; Gordon & Mehdiabadi 1999; Wagner et al. 1998 |
| **That meetings with foragers from a pile are what draws a nest maintenance worker out** | **this page's guess** | |
| **How many meetings it takes, and that each ant has its own number** | **guess** | |
| How many *ants* changed in the experiment | **not known**: sightings were counted, not ants | |
| Who takes a lost patroller's place | **guess**: nest maintenance workers are the ones seen to turn to patrolling | |
| A new ant starts in nest maintenance | the usual account; **not measured by age** | Das & Gordon 2025; Gordon 1989 |

The two ranges were set so that, with a pile just beyond the mound kept topped up until 8:30 as in the experiment, about two thirds of the nest maintenance workers and about half of the patrollers go. Those shares are the paper's shares of *sightings*, taken loosely as shares of ants, because nothing better is known. So the numbers are marked unchecked, not derived.

## What it gives

From `node tests/harvester.mjs`, seeded:

- **Left alone for three days**, no ant changes task.
- **Seed kept up until 8:30**, 1 to 2 m from the nest, in three colonies: 6, 8 and 9 of the 12 nest maintenance workers and 2, 3 and 3 of the 6 patrollers were foragers by 8:30. All of them went out and brought seeds home. No ant marked as a forager did anything else.
- **One pile of 45 seeds**: 2, 2 and 0 ants in all.
- **The next day**: they are still foragers and go foraging; 12 nest maintenance workers and 6 patrollers again, the patrollers' places taken by nest maintenance workers and theirs by ants from inside; with no pile, nobody else changes.
- **Four trail patrollers taken away**: at the next sunrise the four nest maintenance workers longest at the task are trail patrollers, four ants have come up from inside, and the colony forages.
- **Growing**: three new ants in three days, each into nest maintenance, and three from nest maintenance to foraging.

Things that came out without being put in:

- **How near the pile is matters most.** A pile 1.2 m out comes home fast, the meetings come close together, and most of the nest maintenance workers go. The same piles 3 m out drew 4 of 12 and 1 of 6.
- **More foraging, less nest maintenance.** On the morning the ants are drawn to the piles, between a half and three quarters as much rubbish reaches the midden as on an ordinary day, because the workers that would have carried it are out getting seeds. Gordon 1986 found that when one activity goes up others go down.

## Where it does not match

- **Sightings.** Counted her way (every ten minutes, each marked ant seen outside, by what it is doing), 95% of the sightings of marked nest maintenance workers here are of foraging. Her bars show about two thirds, with about a quarter still nest maintenance. The reason is in step four, not here: a nest maintenance worker on this page is outside for half a minute a trip and little else, so it is hardly ever seen at its own task, while one that forages is out most of the morning. Real nest maintenance workers were seen outside far more often (79 sightings of 50 marked ants in a morning).
- **Left alone, real nest maintenance workers were seen at their own task only about half the time**, the rest spread over other tasks. Here an ant has one task at a time.
- **Patrollers do not find the pile.** In the experiment, patrollers found the seed early and recruited to it. Here foragers find it and lay the trail, which was the decision for this page before the tasks were read up.
- **Early is not required here.** She put the seed out early. Here a pile draws ants out at any time of the morning. Whether real ants would be drawn later was not found.
- **More piles bring fewer seeds home.** With piles kept up, a colony here brought home about 15% fewer seeds that morning than with one pile. Foragers called to the trail forget the place they were working, and the pile runs low between top-ups. This was already so before this step; the experiment showed it up. Not looked into yet.

## On the page

- **Ground**: a forager that had another task this morning carries the name "new forager" (or "7 new foragers" for those close together), for the rest of that day.
- **A line of words** says so once, when the first one goes.
- **Inside the nest**: under the heap, "nest maintenance 6 · 6 went foraging today".
- **Be an ant**: an ant that has changed task says what it was and why: "Until this morning it was a nest maintenance worker. Meeting so many foragers coming in from the pile sent it out, and it will not go back."
- **Aunt Hillary** is told who changed task today and since she began, and is given the rule with its grade, five new facts and one new source (Gordon's 2003 talk).
- **The Science lab**'s guide is told the rule in one line. No lab experiment drops piles yet.

## A limit of the page

No ant here dies of age. An ant that changes task leaves a place that is filled from inside, so each pile makes the colony shown a little larger. To keep that from running away, no ant turns to foraging once 200 ants are shown (`maxShown`); Aunt Hillary says so when it happens. A colony starts at 138. In the field, foragers last a few weeks and the outside workforce turns over. That belongs with the brood fact sheet.

## The seeded numbers moved again

A new ant now starts in nest maintenance, which changes the order in which ants draw random numbers after the first one is raised. The checks from step four give, for example, 75 loads before foraging and 170 as it ends (were 96 and 177), and 66% and 83% of rubbish out the same day and by the next (were 66% and 77%). All still pass as written.

## What it does not do yet

- **Disturbances.** Nest maintenance workers turning to patrolling when intruders are on the mound; extra nest maintenance workers coming up from inside when debris is dumped; foragers staying in though none switches.
- **A young colony**, whose nest maintenance workers forage even when left alone.
- **Midden workers**, who also turn to foraging and patrolling.
- **Yesterday's needs.** In the field, patrollers did not turn to food the day after a disturbance. Here an ant's past does not count.
- **Going out or staying in, moment to moment**, for tasks other than foraging.
- **A lab experiment** on who changes task.
