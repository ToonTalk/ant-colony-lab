# Step fourteen: two checks before the name is announced, and a first try on a phone

Done 1 December 2026, on branch `harvester-engine`. Ken asked whether the release was solid. I named two things I could check myself: nothing had been asked of a real AI for four steps, and the intruder rule had never been tried with every ant shown. He said to do both. While they ran he tried the page on his phone and sent two pictures.

## 1. A real AI, asked again

With Ken's test key, through the relay, `claude-sonnet-5-5`:

- **Aunt Hillary on the harvester ants** (`tests/hillary-harvester.mjs`, ten scenes). Facts that should name a source: 5 of 5. Guesses called guesses: 2 of 2. Not in her table, so "I don't know": 1 of 1. Sources named that she was never given: none. Her table is now about 17,700 tokens with her instructions, against 6,900 on 21 November.
- **The harvester lab guide** (four things said by a pretend student): every answer ended with a question; it would not hand over the answer to "just tell me why"; asked how we know, it cited Beverly et al. 2009 and said that no study in its list changed the seed supply and timed the trips.
- **Aunt Hillary on the playground ants** (`tests/hillary.mjs`, twelve scenes) and **the playground lab guide** (`tests/labguide.mjs`, six): all answered, in character, and the guide asked more than it told.

**One wrong source.** Asked how many eggs a queen lays, she rightly said her facts do not say, and added that a large colony has "about 2,000 young (Wildermuth & Davis 1931)". The count is Gordon & Kulig 1996. The fault was the table's: the line about the young made six claims and listed five sources, and the line about the queen was the same. They are now seven facts, each with its own source: `queen`, `queenLife` (derived), `queenWhere`, `young`, `youngTime`, `youngCount`, `youngMoved`. Not asked again after the split.

**The test itself was broken.** `tests/hillary.mjs` had not run since the colony's variables were gathered into one object on 21 November: it reached for `ants` and `pantry` by name. Mended, with `setAnts` in `tests/relay.mjs`.

The three transcripts in `tests/` are the new runs.

## 2. The intruder rule at both scales

Six colonies, one morning with intruders put on the mound each morning as the first nest maintenance workers come out, against the same colonies left alone.

| | Turned to patrolling (of 60 nest maintenance workers) | Intruders gone in | First forager, later by | Trips, of a morning left alone |
|---|---|---|---|---|
| One ant for five, before | 30 | 16.5 min | 11.1 min | 94.4% |
| Every ant, before | 19 | 11.7 min | 8.2 min | 98.0% |
| One ant for five, now | 30 | 16.6 min | 13.8 min | 92.5% |
| Every ant, now | 30 | 17.5 min | 13.3 min | 94.0% |

Two things differed, and they were separate.

**Who turns to patrolling.** The rule was a number of meetings, close together, with ants coming in from an intruder (2 to 12, each worker its own number), and the ant shown brought the meetings of all five it stood for at a stroke. It was the third rule built that way, after the leaving rule (step ten) and the pile rule (step twelve), and it differed for the same reason. Now each real ant that comes in from an intruder is a meeting for each idle nest maintenance worker with the usual chance, and each meeting has one chance in 40 of sending the worker out as a patroller (`alarmDraw`, a guess). With one ant for five, the four that the ant shown stands for follow it in, spread over the time until the next is due, as they do for the other rules. Both scales reach the limit of twelve patrollers shown, sixty real, in about six minutes, as one ant for five did before.

**How soon the intruders go.** An intruder leaves once it has been chased for five minutes in all, and it counted as chased whenever any patroller was within 20 cm. With one ant for five that patroller stands for five; with every ant shown it was one real ant, and it counted as much. Now an intruder is chased as hard as it can be by two patrollers or more, and half as hard by one (`intruderCrowd`, a guess). Nothing changes with one ant for five, where an ant shown is always a crowd. The number was set so that the two scales agree: five gave 38 minutes with every ant shown, three gave 24.5, two gives 17.5. It is a fitted number, and the table of facts says so.

The first forager leaves about 13 minutes late at either scale, which is the "quarter of an hour" the student guide gives.

**The bigger-colony table, intruder columns run again** (every ant, the meetings rule, six directions, twelve colonies at each size):

| Foragers | With intruders, trips fall to | which differs by | was |
|---|---|---|---|
| 100 | 94% | 2.9 points | 94%, 3.1 |
| 200 | 96% | 3.2 points | 97%, 2.8 |
| 400 | 95% | 1.8 points | 96%, 2.7 |
| 600 | 95% | 2.3 points | 97%, 1.9 |

The first forager is 12 minutes late at every size (it was 8). The teacher guide no longer says that a bigger colony's answer to intruders is steadier at each step: the two bigger are a little steadier than the two smaller, and twelve colonies can show no more than that.

## 3. On Ken's phone

He sent two pictures of Be an ant on his phone and said: the interface largely covers the ground; the ant's-eye view shows no part of the antennae; Aunt Hillary's panel is between the ground and the sliders, and should be at the end or hidden until asked for; and a seed being carried is a white circle, not a seed.

I could read only the words in his pictures, so I made the same view here at 412 by 915 pixels. Five rows of readouts at the top and the bar of words and buttons at the bottom covered about 45% of the picture.

- **Be an ant on a phone** (640 pixels wide or less, and not in full screen). The bar of words and buttons is under the picture, and covers none of it. The colony's counts (ants, carrying, pantry) are put away: they are not an ant's business. The clock, the ground's temperature and what the colony is doing stay. The picture is the height it was, and is no longer slid up, since nothing covers it. In full screen there is nowhere under the picture, so the bar stays on it, as on a wide screen.
- **Through the ant's eyes.** The antennae were drawn where they are, out to each side of the head, and the picture is narrower than an ant's eye: on a wide screen two rods showed at the far edges, and on a phone nothing. Now, through its own eyes, they reach forward from each side to end in the picture, however narrow it is. A phone held upright also takes a wider look (92 degrees up and down, from 78). What it carries was under its chin and under the bar; it is now held at the bottom edge of what shows, at about half its size, since a seed a few millimeters from the eye would fill the picture. These are decisions for the picture, and the comments say so.
- **A seed is a grain.** Seeds were pale balls, pressed into an oval, and in bright light a ball of that color is a white circle. A seed is now a spindle with a point at each end and a darker crease along its top, in a deeper straw color, on the ground and in the jaws. It is held a little further in front of the head, so that it shows from behind. Soil, husks, crumbs and toothpicks are as they were.
- **Aunt Hillary.** Where she has no room beside the colony (under 1,060 pixels wide) she is shut to her name, a line saying who she is, and a button, "Talk with her". It opens her, and she stays as she was left (kept in the browser, and the page works without it). Beside the colony, and in full screen, she is always open and there is no button. Ken's other suggestion, the end of the page, would have put her a long way from the colony she speaks for.

## Tests

- `node tests/harvester.mjs`: 42 checks. New: intruders at either scale turn the same share of nest maintenance workers to patrolling, are gone about as soon, and delay the first forager about as long.
- `node tests/run.mjs`: 43 page checks. New, at a phone's size and then a wide screen's: Aunt Hillary is one line until asked for and stays as left; in Be an ant the bar is under the picture and only the clock's readouts are on it; through the ant's eyes both antennae end in the picture, one each side, and its seed is at the bottom; on a wide screen, where the bar lies over the picture, they are above the bar; seeds are drawn as grains.
- `merge/compare.mjs` against the last commit: the playground engine is unchanged.

## Asked by Ken the same afternoon, and answered, not built

- **An artifact edition, with Aunt Hillary on the viewer's Claude account.** Feasible. The build already writes one. See PLAN 7i for the two things in the way.
- **A Gemini Canvas copy.** Feasible by Nano Chat's route, with unknowns. PLAN 7j.
- **Three new sprite sheets** (worker walking, worker with a seed, queen laying). PLAN 7k.

## Not checked

- Nothing was tried on a real phone by me. The phone's size was made in headless Chrome, with a mouse and no touch. Steering with the three round buttons, and dragging to look about, were not tried at that size.
- Be an ant underground (the nest picture, with the bar) was not looked at on a phone's size.
- The split facts were not put to a real AI again, and only one model was asked.
- The other every-ant figures in `STEP11.md` were still not run again.
- The intruder rule's two new numbers are fitted to make the scales agree. Nothing measured says how many meetings turn a worker to patrolling or how many patrollers it takes to drive an intruder off.
- "About 10,000 workers" in the guides: still not acted on.
