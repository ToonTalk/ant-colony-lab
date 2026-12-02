# Step sixteen: Aunt Hillary cut to fit Gemini Nano, and paths that survive full screen

Done 1 December 2026, on branch `harvester-engine`, after the release went live. Ken found all three by using the page.

## 1. "Gemini Nano couldn't answer: The input is too large."

Ken asked Aunt Hillary "How are you feeling?" with the harvester ants showing and Chrome's built-in Gemini Nano as the AI. Nothing had ever asked her about those ants through Nano: `tests/hillary-harvester.mjs` uses a larger AI, and the page checks use a stand-in.

**Measured**, with the real Nano in headless Chrome 158 (the model copied into a throwaway profile):

| | letters | Nano's tokens |
|---|---|---|
| What Nano can read at once (`contextWindow`): instructions, talk and answer together | | 9,216 |
| Aunt Hillary, playground ants | 6,446 | 1,536 |
| Aunt Hillary, harvester ants, all 154 facts | 49,179 | 12,635 |
| of which the table of facts | 35,307 | 9,322 |
| What she feels (sent with each question) | 2,016 | 592 |
| Lab guide, playground ants | 3,708 | 883 |
| Lab guide, harvester ants | 23,744 | 6,093 |

So the table alone is more than Nano reads. The harvester lab guide fits, but not with a long talk on top.

**What was done.**

- `askNano` takes `opts.fit`, a function from a number of letters to instructions no longer than that. It finds Nano's window once from a session with nothing in it, keeps 1,100 tokens for the answer, reckons 3.4 letters to a token (her instructions measure 3.8 to 3.9), and asks for instructions that size. If Nano still refuses, it asks again 25% smaller, twice.
- `harvesterPrompt(room, said)` returns everything when it fits. Otherwise the table holds only the facts nearest to what was just said (`hNearest`): words matched by their roots, rare words counting for more, a few everyday words counted as the table's word for the same thing (`H_SAME`: "drink" as "water", "mum" as "queen"), a guess of the page's counting for less than a finding, the two things said before counting for a third. At most 16 facts, at least 6.
- She is told the list is part of a longer one, and to say "it doesn't come to mind just now" where the full version says "I don't know". After her first such answer the page says, once, how many facts she was given and that a larger AI gives her all of them.
- The lab guide's list of measured facts is cut the same way (`hLabRules`).
- A new message, `nano_too_big`, replaces "Try again" when Nano refuses for size.
- Nano's own names changed between Chrome versions: `contextWindow`, `contextUsage` and `measureContextUsage` in 158, where older notes say `inputQuota` and `measureInputUsage`. The page reads either.

**Asked eight things through the real Nano, twice** (`tests/hillary-nano-transcript.md` is the second time):

- *First, given all that fitted (22 to 44 facts, about 6,000 tokens):* no "too large", but no source named in any of eight answers, an invented answer about how many eggs the queen lays, and a long invented one about water.
- *Then, given at most 16 and a reminder as the last thing it reads:* a source named in six of eight (the other two were "How are you feeling?" and the eggs); "it doesn't come to mind just now" about the eggs; answers of two to four sentences in 8 to 23 seconds. Still wrong in places: it gave the walking speed as found by Beverly et al. 2009 where its line says arithmetic; it said "they get most of their water from the fats in the seeds" as what "many papers say", which is the line's own caution turned into a claim; and its answer to "Who found that out?" named two papers but described the finding loosely.

Nano is a weaker guide to these ants than a larger AI, and the page now says so in the note. It is no longer a dead end.

## 2. Paths and full screen

With Paths ticked, the lines are drawn on a sheet the size of the picture. A change of size (full screen, a wider window, a phone turned) made a new clean sheet, so the morning's paths were lost; and with the clock stopped nothing made the new sheet, so the old one stayed, small, in the corner of the larger picture. That is what Ken's screenshot showed.

Now `netFit` keeps what is drawn and moves and scales it about the nest, and the place each ant's line had reached is moved with it. It is called when the picture is drawn as well as when ants step, so it happens with the clock stopped. A new colony or a new day still gets a clean sheet.

## 3. Save paths

A button beside the Paths and Meetings boxes, ready only while one of them is ticked. It saves a PNG: the pale sheet, the lines, a dot at the nest entrance, and a line of words saying what it is and the time. The file is `ant-colony-lab-paths.png`, or `ant-colony-lab-meetings.png` when Meetings is showing. On the site it is an ordinary download; in the artifact edition it goes through claude.ai's `downloads`, which asks the viewer first.

## Checks

- Page: 46 of 46. Two are new: a stand-in for Nano that refuses more than 9,216 tokens is never sent too much, gets the queen's facts for a question about the queen and other facts for another question, the note is said once, the lab guide is cut the same way, and the playground's Aunt Hillary is sent what she always was; and paths drawn at one size are still there, scaled and centered on the nest, after the picture is made larger with the clock stopped, and a PNG is saved.
- Playground engine: `merge/compare.mjs` IDENTICAL. The harvester engine is untouched; its 42 checks were not run again.

## Not checked

- Nano was asked through headless Chrome on Ken's computer, not by hand in his browser, and only the eight questions.
- The harvester lab guide was not asked anything through the real Nano; only its size was measured and its cutting checked with the stand-in.
- Which facts are "nearest" is word matching, not understanding. A question in words the table does not use ("How do they know when to go?") may bring the wrong facts, and she will then say it doesn't come to mind.
- Full screen itself was not entered in the check: the window was made larger, which calls the same code. Not tried on a phone.
- Save paths in the artifact edition was written to the `downloads` type definitions and not run there: no artifact has been published under the new name.
- Scaling the sheet blurs old lines a little when the picture grows.

## Afterward, the same evening: two things Ken met on the live page

- **"I toggled Paths but didn't see any; instead the ground became pale."** His clock was at five minutes each second (colony time, in which single ants are not walked, so there is nothing to draw) and stopped. The page had said so, in a line that was gone in nine seconds. Now ticking Paths or Meetings in colony time slows the clock to a minute each second and says it has; if the clock is stopped it says to press Play; the ground is not paled while there is nothing drawn and nothing can be; making the clock faster again with a box ticked says why the lines have stopped; and Save paths with nothing drawn says there is nothing to save yet. This was not new with step sixteen: the pale empty sheet was there before.
- **"In voice mode it shouldn't speak the citations."** With Nano now ending sentences with "(Beverly et al. 2009)", the voice read them out. `unspoken` leaves out any bracket that holds the name of one of the page's sources or begins with "measured", "derived" or "unchecked", and holds back a bracket that is still arriving until it is known which kind it is. Other brackets are spoken. What is shown keeps its sources and their links.
- Page checks 47 of 47: one new, for the voice; the paths check now also ticks Paths in colony time with the clock stopped. Two older lines in the meetings check tick the boxes with the clock running, as a visitor does. Playground engine identical.
- **Not checked:** heard by ear. The check reads what is handed to the browser's voice, not the sound.

## Afterward, 2 December: three things Ken saw in the paths

- **"Paths even at 1x covers the ground with a gray color."** He had ticked Paths before sunrise. The pale sheet that makes the colors read was laid down at once, with nothing on it, and the dawn's shade over it made it gray. Now the sheet comes with the first line (`netInk`, `netInkAt`, `netPale`) and comes in over a second and a half.
- **"The left side hasn't been explored - why?"** With every ant shown, a third of the ground was empty after an hour of foraging. That is the `dayDirs` fact at work: the colony uses four of its six directions each day, and where the two it is not using lie side by side (6 days in 15, by chance) a third of the ground stays empty. Checked by running four mornings and setting the day's directions beside where the foragers were (scratch `left18.mjs`): the empty side was the unused one each time. The engine is right by its own fact, graded derived. What was wrong is that the page never said so. Now `hQuietSides` names a side wherever the gap between two directions in use is wider than a right angle. The line of words for the first forager says it ("Today few will go toward the top left of the picture: a colony uses only some of its directions each day."), and Aunt Hillary is told it under "Directions", in compass words and picture words.
- **"The ants move in a nearly straight line and then wander around in a small area."** Nothing was changed. Going back to the place of the last find is measured (the next trip ends within about half a meter of the last, median 0.34 m), as is the share of a trip spent searching (56%), both from Beverly et al. 2009. How a search is shaped is not: `searchRadius`, `searchTurn`, `searchStay` and `searchGrow` are all graded unchecked. Here a forager stays within a quarter of a meter of its place for seven minutes before it widens its search, and a search lasts about seven minutes, so nearly all of it is inside a half-meter circle. A real forager may range wider. I did not go back to the paper for this.
- **The line of words under the picture** now goes onto a second line when it is long. Until now its end was cut off on anything wider than a phone, which the new sentence about directions showed up, and which had been cutting other long lines too.
- Page checks 48 of 48: one new (no paling before a path; the sides named for three made-up days; and a morning of one colony in which the named side held 0.2% of the foragers, where an even spread would put an eighth). Playground engine identical. The engine was not changed, so its 42 checks were not rerun.
- **Not checked:** on a phone; whether a child reads "top left of the picture" more easily than "north-west" (my guess). Naming one eighth of the compass undersells an empty side that is nearly half the ground.

## Afterward, 2 December: a page of every prompt, and the Sprite lab

- **`prompts.html`**: every prompt Ken typed, in order, each with a line or two on what was done about it. 98 prompts over 8 days, from the two conversations Claude Code keeps records of (9 to 11 November, and 21 November on). Linked from the top of the making-of page, from its first paragraph and from the README. The conversation that made the 3D prototype and the merge plan is not in those records, and the page says so.
- **How it was made:** a script read the records, kept what Ken typed (ordinary turns and messages sent while a turn was running) and what was said back, and I wrote each description from that. The scripts are scratch files and are not in the repository, so the page is kept by hand from here on.
- **Six prompts are shown shortened or changed**, each marked in square brackets: the pasted transcripts of two TED talks, a shop's description quoted at length, two links to Ken's own files, the path of a file, a recollection of a private conversation, and one message that was only a screenshot. Pictures are not shown.
- **The Sprite lab** had only the playground ant. It now has the red harvester ant's two sheets, its queen and the body with no legs that the pupae are made from, and a Harvester ant box that puts the ant on the dial. The specimen starts as whichever ant the Colony page is showing.
- Page checks 49 of 49: one new, for the Sprite lab. Playground engine identical.
- **Not checked:** the descriptions against Ken's own memory of each reply. They are my summaries of my own replies, written from the records and the notes, and a few of the short ones ("Began ...") describe a turn that was finished under a later message.

