# Step six: things that disturb the colony

Done 30 November 2026, on branch `harvester-engine`. It follows `FACTS-tasks.md`, which now has a section on how each disturbance was done in the field (Gordon 1986, 1987, 1989; Das & Gordon 2025).

Three buttons under the picture, **Disturb the colony**: Debris, Intruders, Rain.

## Debris

Forty pieces are dumped by the entrance, standing for the 200 toothpicks of the experiment.

1. A piece of debris is work for a nest maintenance worker at any time of the working day, not only in the two bursts. The rule is the one from step four: the more is waiting, the sooner an idle worker takes some up. A piece lying outside counts double.
2. The worker comes up, walks to a piece, lifts it, carries it to the edge of the mound (half a meter out), puts it down and goes back in. Nobody touches it again. It is cleared away at the next sunrise, as Gordon took the toothpicks away each evening.
3. **More ants come up from inside to help**: one for every ten loads of urgent work waiting, half a minute apart, up to twelve. (`_callUp`)
4. From the next sunrise, if the work is done, those extra workers rest inside again and are not shown.
5. Nobody changes task for it. The table of allowed changes has no way into nest maintenance except from inside.

## Intruders

Two dark ants are put on the mound, standing for ten *Novomessor cockerelli*.

1. They circle about on the mound and dodge any patroller that comes near.
2. A patroller within 30 cm goes for one, for up to three quarters of a minute, then goes in.
3. **An ant that comes in from meeting an intruder stirs those inside** (`_alarm`). Resting mound patrollers go straight out. An idle nest maintenance worker that has had enough such meetings, close together, goes out as a mound patroller and stays one. Each has its own number, 2 to 12. There are never more than twelve patrollers. *(Changed in step fourteen: a chance at each meeting, one real ant at a time, and an intruder is chased as hard as can be only by two patrollers or more. See `STEP14.md`.)*
4. **A patroller that comes in from meeting an intruder does not count as a safe return.** No trail patroller and no forager goes out on the strength of it. So foraging waits until the intruders are gone.
5. An intruder leaves once it has been chased for five minutes in all, or after 55 minutes whatever happens.
6. Any ant that brushes past an intruder carries the news in, so they are noticed later in the morning too.
7. The Anteater's tongue takes an intruder, and a stamp sends it off.

Intruders are only there in ant time. In colony time, where no ant is walked, the button says so.

## Rain

Rain washes 2,350 loads of silt into the nest.

1. Silt is soil. It is carried out in the two bursts, like the ordinary loose soil, and **before anything else**. Rubbish waits until the silt is gone.
2. More ants come up from inside, by the same rule as for debris.

## One rule that ties the tasks together

**A waiting forager that meets nest maintenance workers is less ready to go out.** Each nest maintenance worker passing through the entrance chamber, going up with a load or coming back down, takes a little off every waiting forager's count of meetings (`_meetMaint`). The idea is Gordon's own example, from her 2003 talk, of the kind of rule an ant might use. The size is a guess, and it is set low: see "Where it is loose". (This rule was rebuilt in step seven, where it also became a setting in the Science lab, and the flood was fitted again: see `STEP7.md`. The numbers below are as they stood at step six.)

## What is measured, and what is a guess

| | Grade | From |
|---|---|---|
| Toothpicks are carried to the mound's edge within about an hour, then left | measured | Gordon 1986 |
| The extra workers come from inside; nobody from another task joins in; no forager switches | measured | Gordon 1989 |
| Strangers are chased and are gone within the hour; more patrolling, less foraging | measured | Gordon 1987 |
| Nest maintenance workers turn to patrolling; foragers do not; those drawn into patrolling stay | measured | Gordon 1989 |
| In a wet summer 32% of a day's rubbish goes out the same day and 71% by the next; soil seems to come first; more ants do nest maintenance after rain | measured | Das & Gordon 2025; Wagner et al. 1998 |
| More nest maintenance brings less foraging | measured, and small | Gordon 1986 |
| **How many extra workers come up, and that they rest again the next day** | **guess** | |
| **What turns a nest maintenance worker into a patroller, and how many meetings it takes** | **guess** | |
| **That a patroller back from an intruder is not a safe return** | **guess** | |
| **How long an intruder stands being chased** | **guess** | |
| **How a forager knows about nest maintenance** | **guess**, after Gordon's own example | |
| How much silt a flood brings | **fitted** to the 32% | Das & Gordon 2025 |

## What it gives

From `node tests/harvester.mjs`, seeded, each on a colony's second morning in three colonies:

- **Debris at 7:30**: cleared in 66, 43 and 31 minutes, with four extra workers each time. Every piece ends at the mound's edge. Only nest maintenance workers carry, and some of the carriers are ants that came up that morning. No ant changes task.
- **Intruders as the first patrollers come out**: gone in 19, 16 and 17 minutes. Six nest maintenance workers turned to patrolling each time, which is the limit of twelve patrollers. The first forager left 26, 27 and 29 minutes after sunrise, against 11, 12 and 14 when left alone. No forager changed task. The next day the six are still patrollers and six ants have come up from inside in their place.
- **Rain before sunrise**: 32%, 26% and 34% of that day's rubbish out the same day (measured 32%), and 63%, 65% and 63% by the end of the next (measured 71%). No rubbish leaves until the silt is gone. Twelve extra workers come up, and rest again the next day.
- **Colony time** moves debris and silt by the same rule applied to the group.
- **Taken in hand**, a nest maintenance worker with a piece of debris puts it down when it reaches the mound's edge, and one with empty jaws picks up a piece it walks onto.

## On the page

- **Ground**: debris is drawn as pale sticks, a worker carries one across its jaws, and intruders are dark ants named "intruder". At the map's scale it all happens within a few ant-lengths of the hole.
- **Be an ant**: the debris lies about as long pale sticks, and the intruders are dark ants. A steered nest maintenance worker can carry debris; a steered patroller can chase an intruder away.
- **Inside the nest**: the heap by the entrance chamber counts silt with the soil.
- **A line of words** says when extra workers come up and when a nest maintenance worker goes out to patrol.
- **Aunt Hillary** feels debris, silt, extra help and intruders, and is given the rules with their grades, four new facts and one new source (Gordon 1987).

## Where it is loose

- **Less foraging after debris is not shown.** In the field, toothpicks brought less foraging, by a small amount. Here forty pieces mean about eighty passes through the entrance chamber in an hour, and at the strength I gave the rule that takes nothing measurable off foraging. In the runs I looked at, a morning with debris had between 2% fewer and 1% more trips than the same colony left alone, which is no more than chance. After rain, with heavy traffic of silt, the first forager leaves a few minutes late.
- **Why the rule is weak.** Made strong, it would hold the foragers in until the morning's soil was out, which is what real colonies do ("nest maintenance before foraging begins"), and it would cut foraging short as the rubbish goes out at the end of the morning. Every number fitted so far, to trips, seeds and rubbish, would then need fitting again. That is worth doing by itself, with its own checks.
- **Intruders delay foraging; they do not reliably reduce it.** The first forager leaves about a quarter of an hour late. Over the whole morning two colonies made about a tenth fewer trips and one made a few more. In the field, foraging was lower.
- **The number that turn to patrolling is set by the limit**, not by the rule: six each time. With the limit off, more would go.
- **The flood is fitted on a knife's edge.** 2,000 loads give about 55% of rubbish out the same day; 2,600 give about 10%. It depends on how fast twenty-four workers can carry.
- **Rain at any hour.** The button works at once, even at noon. Real summer storms come in the afternoon. Seeds, trails and ants outside are not touched by it.
- **Nest maintenance workers out at once**: up to 12 here on the day of a flood, which stands for 60, where 50 was the most Gordon reported for an ordinary day.
- **No cardboard cylinder, no barriers.**
- **The seeded numbers moved again**, because of the new rule in the entrance chamber. All checks from earlier steps still pass as written.

## What it does not do yet

- Patrollers gathering and standing with jaws open; convening.
- Any effect of yesterday's disturbance on today, which Gordon found.
- A young colony, which answers the same disturbance differently each time.
- A lab experiment that dumps debris, lets in intruders or floods the nest.
