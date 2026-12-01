# Step fifteen: the harvester ants get pictures of their own

Done 1 December 2026, on branch `harvester-engine`. Until now the harvester ants were drawn with the playground's ant, and the queen was that ant with her thorax and gaster drawn larger over it. Ken had sheets made for the harvester ants and asked whether they were good, then said to put them in.

## What the pictures should show, and how that was settled

- **The first sheets** (shown in the conversation, never in the repository) had the right build, two knobs at the waist and a big square head, but a dark gaster, and a queen with a small thorax and a very large banded gaster.
- **One color or two.** Ken preferred two colors and found a shop page offering a two-colored "form" of *Pogonomyrmex barbatus* from Arizona. Nothing found in a short search describes such a form; AntWiki gives the workers as one color, from light rust to very deep red; and another shop describes *P. bicolor*, a species of its own since 1968, in nearly the same words. So: one color. This is "not found", not "shown false".
- **Which red.** The museum specimen on Wikipedia's page looks flat. A photograph Ken found of a live ant (offered on its page as a queen; by her slim thorax and her being out at the nest entrance, a worker) shows a deep glossy red with the gaster a shade darker. That was the guide.
- **The queen** was asked for with the worker sheet attached, and the sizes in words from the fact sheet: about 1.15 times as long, thorax and gaster about one and a half times as wide.

## What went in

- `harvester-walk-source.png`, `harvester-carry-source.png`: 4 by 2 frames of 512 pixels, head up, clear ground. `harvester-queen-source.webp`: one picture, 1254 pixels square, clear ground. This last is the copy the conversation kept, not Ken's own file.
- `tools/extract_harvester.py` cuts them into `build/harvester-atlas.webp` (8 tiles by 3, 157 KB): row 0 walking, row 1 carrying, row 2 the queen and then a worker's body with its legs taken off, for the pupae. Each frame is measured with legs and antennae worn away and placed so the body runs from row 64 to row 172 of its tile, as the playground's ant does, so nothing else in the page had to change size. The carrying frames take their place from the walking frames. The sheets' bodies were slightly see-through (most pixels 98% solid, a third of them 80 to 98%); the tool makes the inside solid.
- The page: `hAtlas` beside `atlas`, and `antPic()` picks by the kind of colony. The ground view, the nest, the workers in the queen's room and the pupae draw from the new atlas. `drawQueen` now draws her tile; the stretching of the worker's picture is gone, and with it `QUEEN.thorax` and `QUEEN.gaster`.
- The intruders are still the playground's ant, darkened. It is a slimmer ant than the harvester, which suits another species, and no picture of them exists.

## Measured

- Walking against carrying: the outlines agree on 99.4 to 99.7% of pixels below the head, and the colors differ by about 1 part in 255. Frames 5 to 8 are frames 1 to 4 mirrored, exactly.
- In the atlas, queen against worker (legs and antennae worn away): 1.16 times as long, head 0.94 times as wide, thorax 1.22, gaster 1.14 wide. The fact sheet's measured thorax is 1.3 to 1.7 times a worker's, so hers is a little under.
- The page is now 1,495,448 bytes, up from about 1.28 million.

## Checks

- Page: 44 of 44 (`node tests/run.mjs`). One is new: each colony draws from its own pictures; the worker is red; frame 5 is frame 1 mirrored; only the carrying ant has a pale seed; the queen is longer than a worker; the pupa's body has no legs. An older check that read `QUEEN.gaster` was changed to look for the atlas's third row.
- The playground engine: `merge/compare.mjs` IDENTICAL.
- The harvester engine's 42 checks were not run again: `src/harvester.js` is not touched.

## Not checked

- I looked at still pictures of the ground and the nest. I have not watched the walk in motion, so whether the four poses and their mirrors read as walking at the page's speed is for Ken's eye.
- Not looked at on a phone.
- The ant in Be an ant is built in code, not from these sheets. Later the same day Ken asked for it to match, and it does (see "Afterward" below).
- The carried seed is striped like a sunflower seed and as long as the ant's head. The lab's seeds are small plain grass seeds. Kept, because at the size ants are drawn it is what shows that an ant is carrying.
- Whether the Arizona "bicolor" claim is true was not settled, only not found.

## Afterward, the same day

- **The ant in Be an ant matches the sprites.** `src/harvester-3d.js` now has a look for each kind of ant (`LOOK_PLAY`, `LOOK_HARV`, `LOOK_ALIEN`): the size and place of each rounded part, and its colors. The harvester ant is one deep red, with a wide head, a short thick thorax with two spines, two knobs at the waist and a round gaster, in the proportions measured from the walking sheet. The playground's ant is as it was, and ants of another species are the playground's slim ant, dark, as on the map. Legs take their color from the look, where they were one dark brown for all. Checked by eye in stills from four sides; the red was first too orange in sunlight and was deepened once.
- **"New, and still being built." is gone** from the line under the Harvester ants button. Ken asked whether it was time; the page has a name and a release of its own. The line now reads "Red harvester ants, following field studies."
- Page checks 44 of 44 after both.
