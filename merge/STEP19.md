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

## Not checked

- **Nothing on a real phone or tablet.** Two fingers, the pinch and the bar were checked with made-up events in headless Chrome at a phone's width.
- **The wheel inside a published artifact's frame**, and a trackpad's pinch on a laptop.
- **Scrolling the page on a phone while in Life size.** A finger on the picture moves the ground there, so the page has to be scrolled from outside the picture. Not tried on a phone.
- **A computer that is really slow.** The check feeds the offer slow pictures. In headless Chrome on Ken's machine the view drew 36 to 58 pictures a second, which says little about anyone else's.
- **Be an ant entered from Life size**, beyond that it opens and comes back. **The Science lab's replay** begun from Life size, beyond the camera being held.
- **The entrance quote**, which I did not read in full myself (above).
- The page of prompts still ended at prompt 119. (Brought up to prompt 135 on 3 December.)
