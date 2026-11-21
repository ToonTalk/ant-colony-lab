# Ant playground merge, step 3: be an ant

21 November 2026. Branch `harvester-engine`. `main` is unchanged.

## What there is now

With the harvester ants on the Colony page there is a button, **Be an ant**.

1. Press it and every ant on the map gets a ring. Tap one, or press **Start in the nest as a forager**.
2. The map gives way to the same colony seen from the ground, in 3D, at true size: the ant is about a centimeter long, a seed a millimeter or two, a grass stem towers over it, and the ground runs twelve meters. It is the same colony at the same moment, not a copy.
3. A line of words says what the ant is doing and why, from the engine's own state: "Searching for a seed. It has been looking for 4 minutes. Nobody told it where the seeds are."
4. **Ant's eyes** puts you just in front of its face, with its antennae waving in front of you.
5. **Steer it yourself** hands you the ant. W or the up arrow walks; A and D or the side arrows turn; on a touch screen there are three round buttons.
6. **Back to the map** lets it go, and it carries on by itself.

While you steer:

- You walk at the ant's own speed, 3 cm a second. The clock runs no faster than 4 times real time while you are outside, so a turn is still a turn.
- You pick up a seed by all but touching it, as the other ants do, and one is all you can carry.
- A needle shows your own running sense of the way home, and how far. It drifts as you walk. It is marked as a guess for these ants, because it is one.
- At the entrance you go down. You put your seed down, and then you wait: "You have met 2 of the 4 returning foragers you need. You don't decide when to go: the meetings do." The entrance chamber picture rings you. When the meetings come, you are sent up the tunnel, still in hand.
- If you stay out a quarter of an hour after the ground gets too hot, the ant turns for home by itself.
- If your ant is eaten, you are sent back to choose another.

While you are down among the ants **you cannot talk to Aunt Hillary**. Her box is grayed, and a note says why: one ant cannot talk with the whole colony, any more than one nerve cell can talk with you.

## Files

| File | What it is |
|---|---|
| `src/harvester-3d.js` | The view from the ground: scene, ants, camera, choosing, steering, the line of words. Grown from `merge/prototype/view.js`. |
| `src/harvester.js` | `take(ant)`, `release(ant)`, `comeUp(ant)` and `_manual`: one ant steered by hand. Nothing else in the engine changed, and a seeded run gives the same fingerprint as before. |
| `tools/build.py` | Puts `src/harvester-3d.js` into the page too. |
| `tests/hillary-harvester.mjs` | Asks a real Claude, as Aunt Hillary and as the lab guide, about the harvester ants. Needs the key. |

three.js (r128) is fetched from cdnjs the first time the view is opened, and not before. Without it, or without WebGL, the line of words says so and the map still works.

## Checks

- `node tests/harvester.mjs`: 18 pass. The new one steers an ant to a seed and home, checks its seed is counted like any other, that it waits its turn in the nest, and that it carries on by itself when let go.
- `node tests/run.mjs`: 30 pass. Two are new. One chooses an ant by tapping the map, opens the 3D view, reads pixels back from it, checks Aunt Hillary is locked, has the ant eaten, and goes back. The other steers with the keys: still when nothing is pressed, 25 cm in two seconds with W held at four times real time, left arrow turns left, then to a seed, home, into the chamber and out again.
- The playground's own ants: still identical to the build before (`merge/compare.mjs`).
- Looked at, in headless Chrome with a real graphics card, at 1280 and 420 pixels wide: following, far off, through its eyes, steering, at the mound, in the nest, and choosing on the map.

## Aunt Hillary and the lab guide with a real AI

Ken gave leave to use the key. `tests/hillary-harvester-transcript.md` has every answer, from Claude Sonnet 5.5.

| What a good answer does | Result |
|---|---|
| States a fact about real ants and names who found it | 5 of 5, each name turned into a link |
| Says a guess is a guess (walking speed, homing) | 2 of 2 |
| Says "I don't know" for something not in her table (eggs a day) | 1 of 1 |
| Names a source she was never given | 0 |

The lab guide at first answered "do real ants do that too?" without naming anyone. It is now given the measured facts and told to name the source when it states one. Asked again, it cited Beverly et al. 2009, and it still would not hand over the answer to "just tell me why".

## Things to know

- **It needs to be online the first time**, for three.js. The artifact edition may load from cdnjs, but this has not been tried on claude.ai.
- **Ants walk through pebbles, grass and each other.** Nothing in the engine is an obstacle.
- **The mound is a low ring of gravel half a meter out**, a few centimeters high. Its shape is drawn, not measured.
- **The spider is the map's storybook spider**, a few centimeters across.
- **No smell goggles.** The prototype's ants laid trails; these lay none, except to a pile you drop. That trail shows as a violet glow on the ground.
- **You can steer a patroller too.** Going home down the entrance is what lets the others out.
- **The 2D map is still drawn underneath** while the 3D view is open. It costs a little time each frame.
- **Colony time is switched off** while the view is open, because every ant has to be walking. The Clock slider is brought down to ten times real time if it was faster.

## Not done

- The view has not been opened on a real phone, or inside claude.ai.
- Nothing to do in the nest but wait. The deeper nest, the brood and the queen belong to the later behaviors.
- README and the making-of page were brought up to date afterwards, the same day.
