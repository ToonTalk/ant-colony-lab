# Step 19: life size, with zoom and pan

2 December 2026. Ken: "let's add an option to explore life size with zoom and pan". Earlier the same day he had asked whether it was feasible, "a mode where ants are drawn life size and the user can zoom and pan to see the ants well. Again if the computer isn't fast enough inform the user to stick with 20x".

## Read first

Sizes, before drawing a nest to scale. Added to `FACTS-tasks.md` under "Sizes, for the life-size view".

- **A worker's length.** Already on the fact sheet from step thirteen: "a fourth to a half inch" (Wildermuth & Davis 1931, read then by a helper from the Internet Archive's text) and "usually about 10 mm" (Mackay & Mackay 2002, at second hand from AntWiki). The page takes 10 mm for every worker.
- **The nest entrance.** Gordon 2025: entrances run from "small holes about 1 cm wide, to large flat openings about 2–3 cm wide", and a nest has one to three. The page on PMC was read by a helper. I saw only the openings of its paragraphs, because the browser tool would not hand over the text. The page draws one hole, 2 cm across.
- **The mound.** Sturgis, Greene & Gordon 2011 (Journal of Chemical Ecology, DOI 10.1007/s10886-011-9947-y), read by me from the text of the PDF: mounds are about 1 to 2 m in diameter, and pebbles cover from 40% to 100% of a mound. The ants carry the pebbles there. Its volume and page numbers were not checked.
- **Not found:** how large the pebbles are; how large the seeds are that these ants carry in the field; the length of the toothpicks in Gordon 1986. A student report gave a seed size and is not cited, since it could not be checked.

## What was built

1. **A camera** (`hCam` in `src/harvester-page.js`). Every place that turned meters into a place in the picture, or back, now goes through it (`hX`, `hY`, `hMX`, `hMY`, `hK`). On the map it is neutral: zoom 1, centered on the nest, and the map is drawn exactly as before. The paths sheets, which are drawn in the map's own pixels, keep map coordinates of their own (`hX0`, `hY0`).
2. **A fourth view, Life size** (`src/harvester-life.js`, new). Harvester ants only. It is the Ground view through the camera, with every ant true to the ground it walks on.
   - Coming in, the picture closes on the nest until an ant is as large as it was on the map (about 17 pixels), so the ants stay as they were and the ground grows to their scale: about half a meter across on a desktop, 20 cm on a phone.
   - The clock is slowed to twice real time, as it is beside one ant, and goes back to what it was on leaving if it was not touched.
   - **Zoom:** the wheel or a pinch, keeping the ground under the pointer where it is; + and − in the panel and on the keyboard. Closest, an ant is about 100 pixels long. Farthest is the whole twelve meters, where an ant is less than a pixel and is drawn as a speck, with a line saying so.
   - **Pan:** drag with the new **Look** tool, or with the right or middle mouse button or two fingers with any tool; the arrow keys; 0 for the nest. The picture stops at the edge of the ground.
   - **Follow:** tap an ant with Look. The picture stays on it, a ring marks it, and the line of words says what it is doing (the same story as Be an ant). Tap the ground to let it go.
   - **A panel:** a small map of the whole ground with a frame for what is in the picture (tap or drag it to look elsewhere), how much ground is across the picture, a rule to measure by, and buttons for Nest and All of it. On a narrow page it is a slim bar under the numbers with no small map, so that it stays clear of the middle of the picture.
   - **The other tools work through the camera:** seeds land where the pointer is, the Anteater stamps and the spider is dropped there. Seeds are still refused on the mound, and the page says why.
3. **The ground close up.** The map's ground is one picture the size of the page, and twenty times closer it is a blur. Finer ground is laid over it as the camera comes in: one repeating tile at three sizes, fixed to the ground. The mound is drawn as gravel out to `moundEdge` (half a meter), thin toward the edge and thick toward the middle, and the entrance as a dark hole of `entranceWide`.
4. **Five facts**, none of which the engine uses: `antLength` 10 mm (measured), `entranceWide` 2 cm (measured), `moundCover` (measured), `seedLength` 3 mm (a guess), `stickLength` 65 mm, a toothpick (a guess). One new source. The table has 166 facts: 70 measured, 31 worked out, 65 guesses, from 38 papers and a talk.
5. **Paths and Meetings, close up.** Their lines are drawn on sheets the size of the map. Brought twenty times closer, a morning of them was a blur of color over the whole picture (found by looking, late in the step). So while either is ticked each ant also keeps the last 1.2 m of its own path, and close up those are drawn as thin lines in place of the sheet, with a line in the panel saying that the whole morning is on the map. With Meetings a whole tail has one color, for how many ants its owner has met lately; the sheet colors each piece as it was walked.
6. **If it is slow.** The offer from step eighteen has a second form: after six seconds under 20 pictures a second at life size it says so, once a visit, and offers to go back to the map.
7. **The lab** is given the map whatever was being looked at: a run or a replay holds the camera neutral and puts it back after.
8. **Aunt Hillary** is told in one sentence that there is a Life size view.

## What is true to scale, and what is not

- **To scale:** the ants, the entrance, the mound, the seeds and the debris (at their guessed sizes), crumbs of soil, where everything is, and how fast an ant covers the ground.
- **Only for show:** the grain of the soil; the gravel, whose pebbles (2 to 5 mm) are a guess; stones and marks that belong to the map's ground picture and grow with it.
- **Differs from the field:** every worker is the same length; the nest has one entrance; a "pile" of seeds is a scatter 70 cm across, which on the map looks like a heap and at life size does not.

## Mistakes on the way

- The first gravel was too coarse and too regular, and read as bubbles. It was redrawn smaller, in uneven shapes and several colors.
- On a phone the panel first hid the numbers, then the nest. It is now a bar under the numbers.
- Paths, as above. The first note for this step said they would be "broad and soft"; a picture showed they were unusable.

## Checks

- Engine: 45 of 45. One new: the sizes are in the table with their sources, and a colony given other sizes is the same colony.
- Page: 56 of 56. One new, for all of the above: an ant true to the ground on coming in, the wheel, the drag, following, the limits, the panel, the keys, seeds through the camera, the right button, two fingers, the mound, tails, the offer when slow, and the map back as it was.
- Playground engine identical.
- **Two older checks were disturbed, and one of those was a real fault.** The new facts about sizes first said "how long", and for the question "how long does a foraging trip take" a small AI's short list was given an ant's length in place of the trip. The facts were reworded. The other, on nest maintenance workers carrying soil, failed once in a full run (no worker was carrying when it looked) and passed alone and in the full run after. Its cause was not found, and nothing in this step touches what it checks as far as I can see.

## After: 3 December

Ken, with five pictures: "Harvester mode shows TRAILS checked - it should be replaced by labels (of roles) since there are no trails for harvester ants but we sometimes want to know the roles of ants", and "It seems that PATHS and zoom don't work well together. the 5m view seems wrong".

- **Labels in place of Trails.** For harvester ants the Show row has Labels where the playground has Trails. It is ticked to begin with and hides or shows the names the map already wrote: patrollers, nest maintenance workers, new foragers, intruders, and the midden. Foragers are still not named; the tip says an ant with no name is a forager.
- **Trails was not quite empty for these ants.** It hid the scent of a pile of seeds that the user drops (`pileTrail`, a choice made for this page), and the student guide had an exercise that used the box. That scent is now always drawn, and the exercise no longer names the box.
- **Paths between the map and close up.** The cause was the one found late in this step, in a place the fix had not reached: from the map in to 3.5 times closer the map's sheet was still stretched, and the tails were only fading in. Every line is now drawn on two sheets, the map's and one twice as fine (less fine on a very large page, to stay under 6 million dots). The picture uses the map's sheet to 1.4 times closer and the finer one from there. The tails take over between 2.6 and 3.6 times closer (4.6 m to 3.3 m across), and the panel says so as soon as they have. Looked at in pictures at 12, 9.2, 8, 6, 5, 4, 3.3 and 2.6 m across.
- **Cost:** two more sheets while Paths or Meetings is ticked (about 9 MB each at 886 by 660), and 2.5 ms a frame to draw the lines with 511 ants out, measured in headless Chrome.
- **Checks:** one new page check for both, and the size-change check now also looks at the finer sheet. Page 57. The engine file was not touched and its 45 checks were not rerun.
- **Not checked:** a phone; a very large full-screen page, where the finer sheet is less than twice as fine and the lines at 4 to 5 m across will be a little soft; Save paths still saves the map's sheet.

## After: 3 December, later the same day

Ken, with four pictures: "with paths and life size the trails disappear after a while"; "we discussed "seeds to go down" earlier but it is confusing that it doesn't change"; "why are the ants in the entrance chamber so big?"

- **Paths close up are kept.** The tails are gone. Every ant keeps its whole path since Paths or Meetings was ticked (or the day began), as a list of places in meters: a place is added only where leaving it out would move the line more than 1 mm (`hHistAdd` in `src/harvester-life.js`). From 2.6 times closer (4.6 m across) the picture is a window drawn from those lists at the camera's own scale, twice as wide and as high as what is seen (`hWin`). Moving inside it costs nothing; near its edge, or after a zoom, another is drawn a few ants each frame and swapped in. New steps are drawn straight onto it.
- **Measured, in headless Chrome, 690 ants.** A colony walks about 42 km an hour. Places kept for each meter walked, at the page's own step: 53 at 1 mm, then 35, 23, 14 and 8.5 when fitted again at 2, 4, 8 and 16 mm. After all four, 54,550 places where ants really were lay 3.3 mm from the kept line on average and 19.7 mm at worst (58 ants, 40 minutes).
- **The record is held to 4 million places** (36 MB). Past that, all but the last 400 places of each list is fitted again at 2 mm, a few ants each frame (`hHistTidy`). The fit stays at 2 mm, for the new walking only, while a pass leaves the record under nine tenths full; when it does not, the whole record is fitted at the next looser one. **A mistake on the way:** the first version moved to the next looser fit every time, used up all four by 08:36, and from 09:12 was dropping every other place of the older half every 16 minutes. Found by running a whole morning, not by looking at pictures of the first hour. With the rule as it is now, a morning run to noon (stepped a fifth of a second at a time, which keeps a quarter more places than the page does) went to 4 mm at 08:00, 8 mm at 08:48 and 16 mm at 10:19, and never ran out of fits. With 3 million places and four fifths it had run out by 10:50, which is why it is 4 million and nine tenths.
- **A mistake in the measuring.** The first whole-morning runs stepped the colony half a second at a time, where the page steps a thirtieth. At that step each place is already 2 cm from the last, so the fit had nothing to remove, and the numbers said the looser fits freed little. The numbers above are at the page's step.
- **Seeds to go down.** The room beside the entrance chamber is no longer dashed. Its heap is the engine's `seedsWaiting()`: one more for each seed brought in, halved every hour (`seedsDownHalf`, a guess, fact 167). A seed is drawn for every ten, and the number is written beside the room and in the picture's words for screen readers. Nothing the ants do reads it, and the new engine check says so.
- **The entrance chamber.** The ants in it are to scale: the room is about 7 cm long (Gordon 2025) and an ant is 1 cm, so a room the width of the picture holds ants that look big. The rooms below are drawn smaller. Only the label changed: "about 7 cm long, an ant 1 cm · to scale".
- **Checks:** page 57 (the Life size check and the Labels check rewritten for kept paths, the three-views check now reads the seeds room), engine 46 (one new, for the heap).
- **Not checked:** a phone, where 4 million places may be too many; Save paths still saves the map's sheet; the path of an ant that has died is not kept.

## After: 3 December, real counts everywhere

Ken: "since the graphs and stats about seeds differ exactly by 5x between seeds brought home and counted in real seeds it seems we should only display and measure "real seeds". Or is there a good reason to have both? Same with ants and real ants". There was no good reason, and he said: "Yes, everywhere".

- **The rule.** Every number the page shows or measures counts real ants, real seeds and real loads. With one ant drawn for five, what an ant drawn did is counted five times, so those numbers come in fives. One function on the page, `realEach()`, gives the 5 or the 1 (`world.p.standIn`).
- **Where it changed.** The readouts over the picture (ants, seeds carried, seeds home, born, starved, eaten, wished); the Ants slider's number (the slider itself still moves in ants drawn); the names on the map ("25 foragers"); the nest picture's words and its label for screen readers; the seeds to go down; the notes in the story (seeds scattered, ants added, foragers in a box); what Aunt Hillary is told she feels; the lab's replay panel.
- **A note that says so.** With one ant for five, a pill in the readouts and a line on the nest picture read "each ant drawn stands for 5" ("1 ant drawn for 5" on a narrow nest picture). With every ant shown there is no note.
- **Settings.** Two are given in real numbers where the engine counts in fives, through a `times: 5` on the fact's `lab` entry: foragers at the start (100 to 800, 600 to begin with; engine 120) and seeds on the ground per square meter (2.5 to 50, 25 to begin with; engine 5, since a seed drawn stands for five). `hSet`, the settings panel and the lab's form multiply and divide. The engine's own numbers are unchanged, so nothing the ants do is different.
- **The lab.** The two doubled measures ("counted in real seeds", "counted in real ants") are gone. The other six that count ants, seeds or loads are multiplied by the stand-in: seeds home, trips, most out at once, ants at the end, starved, rubbish, ants that changed task, foragers collected. Averages, minutes and the pantry were already real. The starters that named seeds or foragers give real values (seeds 6.25, 12.5, 25, 50; foragers 100, 200, 400, 600), and the rules text given to an AI helper says every number counts real ants and seeds.
- **Left as it was.** The facts list still words some numbers as drawn ("12 here stand for about 60"); "meetings in the last minute" on the nest picture is as counted; the playground's ants, where an ant is an ant.
- **Guides and README:** the numbers that were as drawn are now real (60 nest maintenance workers, 30 patrollers, 200 pieces of debris, about 2,270 seeds an hour, 65 to 150 foragers collected of 600), and say "drawn" where they mean ants on the picture. The figures are the old ones times five, not runs made again.
- **Checks:** page 57, eleven rewritten for real counts and one extended (the note, the readouts and the slider at both scales); engine 46, one changed (a setting's range is tested in the numbers the form shows).
- **Mind:** a table of results downloaded from the lab before today counts ants and seeds as drawn. It can be set beside a new one only after multiplying its counts by five (and its seeds per square meter and foragers too).
- **Not checked:** the note's place on a real phone; the guides' figures were multiplied, not run again.

## After: 3 December, a book of facts

Ken, looking at `src/harvester.js` on GitHub: "lists facts and sources but is there away for the user to view this nicely from the app?" There was only a plain list of 167 lines in small grey type, inside a fold inside the panel under the picture.

- **The book of facts.** A page over the whole app, opened by a button in that panel, by a link in the harvester ants' introduction, or by any link to `index.html#facts` (the guides, the README and the making-of now have one). Close, Escape or the browser's Back closes it, and the view underneath is as it was.
- **What it shows.** Every fact as a card: its grade (a colored edge: green measured, amber worked out, dashed grey a guess), its words, its papers as links, and, for the 17 you can change, its short name and where to change it. The cards are in 14 groups under two parts, "What the field studies found" and "The numbers the page runs on" (`FACT_GROUPS` in the engine; each group runs from its first fact to the next group's, so two short runs of facts were moved to keep each group whole; nothing reads the order). Below them, every paper with its full title and how many facts cite it.
- **Finding things.** Buttons for All, Measured, Worked out, Guesses, and You can change it, each with its count; a search over the words, the setting names and the papers; and a count beside each paper that shows only that paper's facts.
- **Facts reworded for real counts.** Five facts still said what is drawn as if it were the count ("12 here stand for about 60"). Now: about 30 patrollers (6 drawn with one ant for five), about 60 nest maintenance workers (12 drawn), 200 pieces of debris (40 drawn), ten intruders (2 drawn), and "when each ant drawn stands for five" for meeting fewer ants.
- **Also mended.** The harvester ants' introduction still said each ant stands for five unless you choose Every ant; the page has started with every ant since 2 December.
- **Checks:** page 58 (one new, for the book: every fact once, the buttons, the search, a paper, Escape and a link; one changed to read the book instead of the list), engine 46.
- **Looked at:** desktop and phone widths in headless Chrome, light and dark. **Not checked:** a real phone, a screen reader, and the book inside a claude.ai artifact.

## Not checked

- **Nothing on a real phone or tablet.** Two fingers, the pinch and the bar were checked with made-up events in headless Chrome at a phone's width.
- **The wheel inside a published artifact's frame**, and a trackpad's pinch on a laptop.
- **Scrolling the page on a phone while in Life size.** A finger on the picture moves the ground there, so the page has to be scrolled from outside the picture. Not tried on a phone.
- **A computer that is really slow.** The check feeds the offer slow pictures. In headless Chrome on Ken's machine the view drew 36 to 58 pictures a second, which says little about anyone else's.
- **Be an ant entered from Life size**, beyond that it opens and comes back. **The Science lab's replay** begun from Life size, beyond the camera being held.
- **The entrance quote**, which I did not read in full myself (above).
- The page of prompts still ended at prompt 119. (Brought up to prompt 135 on 3 December.)
