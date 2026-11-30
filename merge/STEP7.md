# Step seven: who meets whom, and rules the Science lab can change

Done 30 November 2026, on branch `harvester-engine`. Five things Ken asked for in one sitting, each small.

## 1. Paths and Meetings

Two new boxes under **Show**, for the harvester ants.

- **Paths** draws a trace of where each ant has walked since it was switched on, each ant in its own color. This is the picture in Gordon's 2014 talk, which is a figure from Pinter-Wollman, Wollman, Guetz, Holmes and Gordon 2011: "All ant trajectories. Each ant is represented in a different colour."
- **Meetings** draws the same traces colored by how many ants each one has met lately (blue few, red many), puts a ring where two ants touch antennae on the ground, and in **Inside the nest** draws a line between two ants that have just met, with a count of meetings in the last minute. The same paper has a map of where meetings are thickest and a network of who met whom.

What the paper did, read by me from the PDF on Gordon's site:

- Two laboratory colonies, filmed for five minutes in the entrance chamber. 131 ants and 3,145 meetings in one, 72 ants and 1,483 in the other.
- A meeting was one ant's antennae touching any part of another ant. In practice: two tracks within about two thirds of an ant's length for at least a fifth of a second.
- Meetings were bunched at the way down into the nest. A few ants had many more meetings than the rest. How many an ant had went with the shape of its path and where it stood. In their simulations, a few well-connected ants let news spread as fast as if everyone had met more often.

What the page does:

- **The engine now watches who meets whom**, but only while Meetings is on or the view beside one ant is open. It changes nothing the ants do and draws no random numbers: a colony run with and without it comes out the same, and a check holds it to that.
- **On the ground**, two ants within 1.2 cm count as touching. A pair that stays together counts once.
- **In the entrance chamber** the engine has always counted meetings without placing the ants, so a meeting there is between the ant coming in (or the nest maintenance worker passing) and each waiting forager it stirred.
- **What comes out matches the paper in kind.** In two and a half hours a colony has about 5,000 meetings. Nearly nine in ten of the latest are in the entrance chamber. The middle forager has about 70 and the six busiest about 140 each.

Where it differs: their picture is of the entrance chamber; the page's Paths picture is of the ground outside, because the engine does not place ants inside the chamber. Each ant shown stands for five, so an ant here meets fewer others outside than a real one would.

## 2. What a touch of antennae tells

In **Be an ant**, when the ant touches antennae with another, a line says what it has learned:

- "By the wax on its skin, that one works out in the open: a forager or a patroller. They smell alike." With a seed in its jaws: "so it is a forager."
- "…that one works mostly inside: a nest maintenance worker."
- For an intruder: "That one does not smell of the colony: it is not a nestmate."

This is Wagner et al. 1998 and Greene & Gordon 2003: foragers and patrollers carry more of one kind of wax than nest maintenance workers, from being out in the heat and dry air, and do not differ from each other. It is said for meetings since you came to that ant, and not more than once in six seconds. It works underground too, in the entrance chamber, where most meetings are.

## 3. Two rules that are guesses, now settings in the Science lab

Ken's point: Gordon says only that the patrollers' coming back is the sign that it is safe. Whether a patroller that met an intruder gives the same sign is not known. And how much nest maintenance holds foraging back should be for the student to set.

| Setting | Choices | As set |
|---|---|---|
| A patroller that comes in from meeting an intruder counts as a safe return | no, yes | no |
| How much meeting a nest maintenance worker holds a waiting forager back | 0 to 2 | 0.05 |
| Disturbance each morning | none, debris, intruders, rain | none |

The third is there so the first two have something to act on in a lab run: debris at 7:30, intruders as the patrollers come out, rain at sunrise. Intruders are only there in a run of one morning. Two new things are measured: loads of rubbish carried to the midden, and ants that changed task. Three starter questions use them, and the lab's guide is told that these two rules are guesses nobody knows the answer to.

**The second rule had to be rebuilt.** As first built, each nest maintenance worker passing took a little off a waiting forager's count. Trying it from nothing to forty times its strength changed nothing: the count was topped up again by the next forager through the door. A dial that does nothing would mislead. Now a waiting forager keeps a second count, of its recent meetings with nest maintenance workers, fading like the first, and goes out when the first less so many times the second reaches its number. This is closer to Gordon's own example.

What the settings do, from the checks (one colony, one morning):

- **Rain.** Left alone the first forager leaves 12 minutes after sunrise. After rain, with the rule as set, 52 minutes. With the rule at 0, 12 minutes: rain makes no difference to it.
- **Intruders.** The first forager leaves 27 minutes after sunrise. If a patroller back from an intruder counts as safe, 4 minutes. That is *earlier* than on a quiet morning, because alarmed patrollers come and go quickly and each return counts.
- **On an ordinary morning** the rule does little until it is set near 1 or more, where the colony makes a tenth to a fifth fewer trips.

**A weak point this exposed.** With the rule at 0.15 or more and heavy traffic of silt at sunrise, the colony's foraging can fail to start at all that day. The fault is in how a morning starts here: patrollers stop once fifteen foragers have left, so if those first foragers come home to a chamber where nobody can be stirred, nothing starts it again. A real colony would surely recover. It is why the rule is set as low as 0.05, and it is worth mending by itself.

## 4. Rain, fitted again

With the rebuilt rule, 2,350 loads of silt give 35%, 28% and 31% of the day's rubbish out the same day in three colonies (measured 32%) and 70%, 57% and 60% by the end of the next (measured 71%). A rainy morning has 10 to 25% fewer foraging trips. I tried letting silt mix in with the other loads, not go strictly first: it could not match both shares, so silt first stays, as Das and Gordon suggest. The fit is still touchy, and one colony in a few does not finish its silt that day.

## 5. Two comparisons, for the guides

Aunt Hillary and the lab's guide may now draw two comparisons, and are told to say that they are comparisons, not findings about these ants:

- **A colony is like a brain.** As a nerve cell adds up what reaches it before it fires, an ant adds up its meetings before it goes out. (Gordon, TED 2014.)
- **A swarm may be like a tumor.** Deisboeck and Couzin 2009 argue that tumor cells may move and sense together as swarms do; Gordon suggests ants that call one another to food might show how cancer cells gather. Aunt Hillary is told to bring this up only if asked, briefly and gently. Ed Yong's piece in Wired (2013) is given for general readers.

These sources are kept apart from the table of facts, since they are not about harvester ants.

## Questions Ken raised that are not built

- **Different answers to different kinds of intruder.** Feasible: an intruder already has a kind in all but name. It needs a fact sheet first. I have read nothing yet on how these ants treat a neighbor of their own species, a predator, or a strange object as against *Novomessor*.
- **A larger colony.** The engine is quick enough for five times as many ants. But every rule in the entrance chamber was fitted with each ant standing for five that act together, and a first trial at one for one never started foraging. It is a step of its own. It would also let the page show what Gordon found, that larger colonies answer more steadily: six colonies here differ by about 5% in a morning's trips, and one colony by a tenth or more from day to day.

## A fault found on the way: the lost forager, again

One of the checks stopped ever finishing. A forager whose sense of the way home had drifted believed the nest lay beyond the edge of the ground shown, and walked its widening spiral round that place for ever, pinned in a corner. The day never ended. It is the fault from step four in a new form, shaken loose again by a change in which random numbers the ants draw. Now, after a quarter of an hour of spiraling, a lost ant goes by the lie of the land and walks in. That real ants know their ground by landmarks is measured for trunk trails; that this is what a lost one falls back on is a guess. A check now puts an ant in exactly that fix and times it home.

Two of my own tuning runs had hung on the same fault and were using two processor cores for forty minutes before I noticed. A run that should take a minute and has not ended is a finding, not a delay.

## Checks

`node tests/harvester.mjs`: 33. `node tests/run.mjs`: 39. The playground ants are unchanged.
