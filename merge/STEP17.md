# Step 17: corrections from two reviews, and the chat that came before the merge

2 December 2026. Ken asked Gemini and ChatGPT to review the app and sent both reviews. Each claim was checked in the code, by running the engine, or against the paper before anything was changed. Seven corrections were made. Nothing new was built.

## What the reviews found, and what was checked

| Claim | Who | Check | Result |
| --- | --- | --- | --- |
| Every student gets the same colonies, so pooling a class's runs adds nothing | both | the lab's seed was `7919 * repeat + 13` on every computer | true |
| Runs over days ignore meetings needed, the rule for leaving and intruders | both | three days gave 6,393 trips under either rule | true |
| "Directions a day" does nothing over days | Gemini | 6,358 trips against 6,393 | nearly true: only the walk out differs |
| The average trip is of the last few thousand trips only | ChatGPT | three days: 14.5 minutes over all 6,393, 14.8 over the 3,393 on record | true, and also true of one morning with every ant shown |
| The page's 0.36 m is not the paper's 0.34 m | ChatGPT | read Beverly et al. 2009: 0.34 m is the median, over 25 ants, of each ant's mean distance from the center of its own 3 to 5 destinations | true. Measured that way the page gives 0.50 to 0.65 m |
| Aunt Hillary is told the page is full whenever every ant is shown | Gemini | `c.ants >= p.maxShown` compared 690 with 200, not with 1,000 | true |
| Her account of what a pile does is the rule from before step twelve | Gemini | the prompt against the engine | true |
| Guide links show only with harvester ants and point at the web; no README link; the description is the old app's | both | the page | true |
| Foragers are too alike | both | median 15 to 21 trips in a morning; 1 to 4 of 120 made five or fewer | true, and the student guide already says so. Not changed in this step |
| Seeds that are taken reappear in unused directions | Gemini | share of seeds within 30° of a direction in use, sunrise to the end: 57 to 54%, 60 to 60, 64 to 62, 58 to 38 | real, small on three mornings of four. Trips did not lengthen through the morning. Not changed |

## What was changed

1. **Batches.** The lab's seed is now `7919 * repeat + 13 + 100003 * (batch - 1)`. Each visit starts with a batch from 1 to 9,999 chosen at random, shown in the form with a New batch button. Batch 1 is the colonies every run had before. The batch is in the summary, in the spreadsheet and in what the lab guide is told, and a replay uses it. The page checks set batch 1 so that their numbers are the same each time.
2. **Runs over days refuse what they cannot test.** Varying meetings needed, the rule for leaving, directions a day or the alarmed-patroller rule, or having intruders, over days gives a sentence saying why and what to choose, as soon as the form is set that way. A run of days is recorded as run by the rate rule, whatever the form says.
3. **Every trip in the average; the true peak.** The engine counts every finished trip and its seconds (`tally.trips`, `tally.tripTime`) and the most foragers out at once (`tally.peakOut`, counted each time one leaves, which misses no peak because the number out only rises then).
4. **The paper's measure of site fidelity.** Engine check 5 works out both the hop from one find to the next (0.36 m) and the paper's dispersal index on each ant's first five finds (0.60 m against 0.34 m measured), and says the ants here keep to a place less closely. The fact's words, the teacher guide, the student guide and the fact sheet are corrected. The engine's behavior is not changed.
5. **Aunt Hillary.** She is told the page is full only when it is. Her account of a pile is the engine's rule: a small chance at each meeting, with the two numbers.
6. **Links.** A line at the foot of every view, with either ants: student guide, teacher guide, how it was made, every prompt, source and README, Ken's post. Links to the page's own files are relative, so they work from a folder. The build turns them into links to the site for the artifact, which has no folder. The page's description now describes this app.
7. **Smaller things.** Up to 20 repeats (was 6). "Seeds brought home, counted in real seeds" beside the count of seeds shown, and a line saying what the counts are of. "Foragers at the start, counted in fives (120 means 600 real foragers)". A line beside the choice of days saying that eating, growing and starving are the page's guesses. The Seeds tool says that in the field foragers walk right over a pile unless the patrollers found it first (Beverly et al. 2009, citing Gordon 1983, which was not read).

## Checks

- Engine: 43 of 43. One new, "every trip is counted in the average, and the most foragers out at once is the true peak". Check 5 rewritten.
- Page: 53 of 53. Four new: batches; runs over days; Aunt Hillary; links. One old check changed, for the new Batch column.
- Playground engine identical.

## Not done, and not checked

- **Not built:** holding back returning foragers and the scented beads as lab experiments, a chart of a morning, uneven trips for each forager, tighter site fidelity, colonies that differ on dry days, young colonies, early against late bait. Neighbors and predators are not planned.
- **Not checked:** the reviews' sources that were not read here (Gordon 1983; the figure of 5,000 trips a morning; humidity through the morning). Nothing on a real phone. The numbers reported in the guides for the starter experiments were not rerun; batch 1 gives the colonies they came from.

## The chat that came before the merge

Ken made public the chat, in the Claude app, that led to the merge (20 and 21 November): https://claude.ai/share/c5273523-d71d-407c-bc5b-4dbabaa66037. It begins with Genie 4, Google's world model, failing to make an ant colony, and ends with `merge/PLAN.md`.

- **`prompts.html`** has its 21 prompts, between what were prompts 30 and 31, each with a description. The page now has 119 prompts over 9 days, and the later ones are renumbered (old 31 is 52). A prompt that was a numbered list in the chat is shown with its numbers. The public copy hides pictures and does not list most files, so "with a recording" is taken from the reply.
- **`making-of.html`** tells it at the start of "Real ants", under "It began with a world model", with links to the chat and to two of the Genie worlds, and has lines for 20 November and 2 December in its timeline.
- The page of prompts still ends at the request for the Sprite lab. The four prompts since are not on it.
- **Not checked:** the two Genie links were opened signed in as Ken. What a visitor who is not signed in sees was not tried.
