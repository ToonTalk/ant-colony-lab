# Step thirteen: ants that walk over seeds, and the picture of the nest

Done 1 December 2026, on branch `harvester-engine`. Ken sent two pictures of the page, with every ant shown, and asked:

1. Many ants walk over many seeds, like the one circled. Is this realistic?
2. Why are the ants in the entrance chamber bigger than the ants in the rooms below?
3. Why are some of the ants highlighted with off-yellow disks?
4. Should the queen look different? Can the queen's chamber be improved?
5. What more does the "seeds to go down" area need? It is dashed.

He also said that having no button for "realistic" seeds is fine.

## 1. Ants on seeds

Measured: a pile of 45 seeds dropped 1.2 m from the nest at 6:20, every ant shown, and for the next twenty minutes every ant with a seed under its body (within 5 cm of its middle; an ant is drawn about 20 cm long) that was not picking it up.

| Why it was not taking the seed | Before | Now |
|---|---|---|
| It is already carrying one home | 29% | 38% |
| It is walking out to its own place | 20% | 31% |
| It is searching, and has not yet come within 2 cm | 16% | 25% |
| It is searching, and "has had its one" from this seed | 19% | none |
| It is picking one up; a patroller; other | 16% | 6% |

So three reasons remain, and two of them are true of real ants. One seed a trip is measured. A forager walks straight to the place where it last found a seed and only then searches (Beverly et al. 2009), and "foragers will ignore seed baits, even walk right over piles of seeds, unless the bait is offered early enough to be found by the patrollers" (Beverly et al. 2009, of Gordon 1983). The third is the scale of the drawing.

The fourth was mine. In step eleven a seed drawn came to stand for five real seeds, and with every ant shown an ant took one of the five and then passed that seed over, so that it would have to search again as an ant standing for five does. That kept the numbers right and looked as if ants could not see what they stood on.

**Mended.** With every ant shown, the seed an ant takes from goes from that spot, and the rest of what it stands for turns up within a meter (`seedNear`, a decision for the page), until the fifth is taken and the wind uncovers another anywhere. A meter is far enough that the ant must search again when it comes back, and near enough that the same ground is being emptied. A seed in a pile stays where it is and is drawn smaller as it goes, and the same ant may come back to it. No ant passes over a seed any more.

Trips with all six directions in use, six colonies: 12.0 minutes with one ant for five and 11.9 with every ant shown at 600 foragers. At 100 foragers, 11.1 and 10.0: a small colony shown ant for ant now searches a little faster than the same colony shown in fives, because one real ant empties its patch less than an ant that stands for five does. That is the truer of the two, and it is noted here as a difference between the scales.

**Also found in the picture.** The pile was five times too big. Since step eight a pile dropped on the page had five times as many seeds drawn when every ant was shown, so as to be the same food. Step eleven made a seed drawn stand for five at either scale and I did not take that out. Now a pile is 45 seeds drawn, 225 real ones, whichever colony is shown.

**The bigger-colony table, run again** with this change (every ant, the meetings rule, all six directions, twelve colonies at each size; share going down from three):

| Foragers | Go back down | Trips for each forager | Colonies differ by | With intruders, trips fall to | which differs by |
|---|---|---|---|---|---|
| 100 | 63% | 21.3 | 4.0% | 94% | 3.1 points |
| 200 | 50% | 21.5 | 3.5% | 97% | 2.8 points |
| 400 | 33% | 21.2 | 2.6% | 96% | 2.7 points |
| 600 | 25% | 20.8 | 2.5% | 97% | 1.9 points |

Still steadier with size, in smaller steps than step eleven's table showed (4.6, 2.2, 2.6, 2.6). With twelve colonies the middle of that table was within its own noise.

## 2 and 3. Sizes and the yellow disks

**Sizes.** The entrance chamber is drawn to the ants' own scale: it measured 7.3 by 3.7 cm (Gordon 2025) and an ant is about a centimeter. The rooms below are drawn smaller so that they fit, and their ants with them. Only the deepest rooms said "not to scale". Now the entrance chamber says "ants to scale" and the rooms just below say "drawn smaller".

**The disks** were meant as a glow: how stirred a waiting forager is by ants it has just met coming in. It was drawn as a flat disk, and its key ("glow: has just met ants coming in") sat at the far right edge of the picture, away from the chamber. Now it is a soft light that fades at its edge, and the key sits beside the count under the chamber, with a sample of the glow.

## 4. The queen

**What is known** (read by a helper; in `FACTS-tasks.md`, "The queen and the young"):

- One queen. She is only a little bigger than a worker: about 11.6 mm; her thorax measures 3.8 mm against a worker's 2.2 to 2.9, and her head is about as long and somewhat wider. A higher thorax, which held her flight muscles, and a larger gaster. The same color. No wings.
- Dug-up nests had her near the bottom, 1.5 to 2 m down, with the eggs and the smallest larvae and with workers, some of them new. The larger larvae and the pupae were in other chambers. "I do not know how the lower chambers are used in ordinary conditions" (Gordon 2025). No chamber of her own and no retinue is described.
- Eggs: milky white capsules about half a millimeter long, in clusters. Larvae: cream-colored legless grubs "shaped like crooknecked squashes", up to about 6 mm. Pupae: the size of an adult, pale cream, legs and antennae folded under, no cocoon. About six weeks from egg to worker.

**What is drawn.** There is no picture of a queen among the sprites. She is the worker's own picture, 1.15 times as long, with the thorax and the gaster drawn half as big again over it (`drawQueen`, `QUEEN`). Her room shows eggs, larvae and pupae, each in its own heap with its name, as described, and two or three workers. It keeps its dashed edge: it is a still picture, and the page works none of it out. Having the three ages in one room with her is shorthand; the fact sheet says where they were found.

A sprite of a queen from the image generator that made the worker would be better than this, and is in the plan.

## 5. Seeds to go down

What the room would need, to lose its dashed edge:

- **How many seeds wait there and for how long.** Not measured for this species. Gordon 2025 says what happens (a forager drops its seed in the entrance chamber; ants from below pick the seeds up; there are still seeds piled there when foraging ends) and gives no count and no time.
- **The ants that carry them down.** They are not foragers and come from below. The page has no interior workers at all.

Another harvester ant, *P. badius*, gives a time: seeds an hour old were partly in deeper chambers, and most were in the deep store within a day. With that borrowed number and a count of seeds brought in, the heap could be made to grow through the morning and shrink after it, with nobody shown carrying them. That is one borrowed number and one kind of ant left out, where the rubbish room on the other side has neither: its heap is what the engine has made, and the ants that carry it out are on the page. Not built. Put to Ken.

Three facts were added to the engine's table, which Aunt Hillary is given: `queen`, `young`, `seedsDown`; and `seedNear`.

## Tests

- `node tests/harvester.mjs`: 41 checks. Changed: with every ant shown a seed taken from moves within a meter and is gone at the fifth load; a seed in a pile stays put.
- `node tests/run.mjs`: 42 page checks. New: a pile dropped on the page is 45 seeds drawn and the same real seed at either scale; a loose seed taken from moves and a pile seed is drawn a fifth smaller; the nest picture draws the queen's room at full size with no error. Changed: the older check that expected a pile five times as big with every ant shown.
- `merge/compare.mjs` against the last commit: the playground engine is unchanged.

## Not checked

- Nothing was tried on a phone, and the nest picture was looked at in two sizes only (886 and 1,526 pixels wide).
- No real AI was asked anything (four steps now).
- The queen's proportions rest on measurements read at second hand (Cole 1968 by way of AntWiki).
- The other every-ant figures in `STEP11.md` (11,111 trips, the rate rule) were not run again after the seed change; only the bigger-colony table was.
- The helper found that "10,000 to 12,000 workers" for a mature colony rests on a study of other species. The guides still say about 10,000. Not acted on.
