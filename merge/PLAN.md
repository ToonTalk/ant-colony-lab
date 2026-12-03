# Merge plan: a harvester ant engine and a 3D "be an ant" view for the playground

Kept up to date as the work goes. Written so that a session starting cold can pick it up.
Last change: 30 November 2026, step eight: a larger colony, and guides for students and teachers.

## Aim

An ant-life experience accurate enough to teach an elementary school child something true, and fun.
Foraging first. Later: brood and queen care, guard duty, cleaning.
Users may be anywhere in the world and any age in the range.

## Where things stand

- Branch `harvester-engine`, in the clone at `C:\Users\toont\ant-playground-merge`. `main` and `C:\Users\toont\ant-sprite` are untouched and stay so.
- **Step one, done.** The colony's 36 state variables live in one object, `colony`. No change in behavior. See `STEP1.md`.
- **Fact sheet for foraging and patrolling, done.** See `FACTS-foraging.md`. It ends with ten things that must hold in the engine.
- **Fact sheet for the tasks, done (22 November).** See `FACTS-tasks.md`: the four tasks seen outside, the work inside, refuse and the midden, how ants change task, and fifteen things that must hold. Nothing in it is built yet.
- **Step two, done.** The harvester engine is behind `colony`, switchable with the old one, with its ten tests, the table of facts, the two clocks, the entrance chamber picture, and the Science lab running either kind of ants. See `STEP2.md`.
- **Step three, done.** "Be an ant": the harvester colony seen from the ground in 3D, at true size. Choose an ant on the map, follow it, look through its eyes, or steer it yourself. See `STEP3.md`. Since later on 21 November it works for the playground ants too (Ken asked why it didn't): one ant-length on their map is taken as one centimeter.
- **Three views, 22 November.** A switch on the picture: Ground, Be an ant, Inside the nest. The small entrance chamber picture is gone; the nest is drawn full size, cut open, and stands in for the 3D picture while the ant you follow is underground. See "Views and tasks" below.
- **The nest picture corrected, 30 November.** It now follows `FACTS-tasks.md`: outside workers rest just below the entrance chamber; rooms the engine does not work out (seeds and rubbish beside the chamber, brood under the mound's edge, the queen) are drawn with a dashed edge and say so. Ken tried being an ant underground and found nothing to see or do: now the ant is ringed and named, the arrows and Ant's eyes are off there and say why, and **Skip the wait** runs the clock at a minute each second until the ant goes out.
- **Step four, done (30 November).** Nest maintenance workers: a third kind of ant in the engine, with rubbish, loose soil and a midden. See `STEP4.md`.
- **Step five, done (30 November).** Ants change task, one way only: from inside to nest maintenance, from there to patrolling or foraging, from patrolling to foraging, never back. A pile of seeds draws nest maintenance workers and patrollers into foraging; empty places are filled at sunrise from the task before; growth goes through nest maintenance. See `STEP5.md`. Before building it I reread Gordon 1989 and read the bars of its figures, and Ken sent the transcripts of Gordon's two TED talks; both are in `FACTS-tasks.md`.
- **Step six, done (30 November).** Three things to disturb the colony with, as in the field: debris by the entrance, ants of another species on the mound, and silt washed in by rain. See `STEP6.md`. The fact sheet has how each was done in the field.
- **Step seven, done (30 November).** Paths and Meetings on the map; a line in Be an ant for what a touch of antennae tells; two guessed rules and a disturbance each morning as Science lab settings; two comparisons for the guides (a colony and a brain, a swarm and a tumor). See `STEP7.md`.
- **Step eight, done (30 November).** **Colony shown**: one ant for five, or every ant that works outside (about 700), which forages by the leaving rule measured in the field. Every count in the engine scales with it. See `STEP8.md`. With it came a student guide and a teacher guide (`student-guide.html`, `teacher-guide.html`) that tie each feature to its paper, and links on every paper named in the making-of page.
- **Step nine, done (30 November).** The leaving rule mended to work at any size. The ants that one ant shown stands for come into the nest one after another, and a waiting forager goes out on two meetings within 20 seconds, which is what Greene and Gordon's bead experiment allows. The same rule and settings give the same morning at both scales. See `STEP9.md`.
- **Step ten, done (1 December).** Foragers that go back down. A forager that has already been out waits 10 to 30 seconds each time it comes up; each meeting has an even chance of sending it out again; if none does it goes back down and tries again in under a minute. About a third go back down, as filmed. Small colonies still forage, and dry air now brings fewer trips. The water facts are in the fact sheet, the table and the guides; thirst itself is not built. See `STEP10.md`.
- **Step eleven, done (1 December).** The search mended: a seed drawn stands for five real seeds at either scale, the colony forages in four of its six directions a day, and now and then a forager goes out with no meeting, so that a small colony no longer stops for the day. The guides, the README and the making-of page were checked against the program by a fresh reader and brought up to date. Thirst is left out, by Ken's decision, and the guides say so. See `STEP11.md`.
- **Step twelve, done (1 December).** Seed piles draw the same share at either scale: what sends a worker out to a pile is now a small chance at each meeting. A second skip to sunrise no longer loses a day (the page had been stuck at "day 1" at the clock's usual speed since 21 November). Ants are drawn facing the way they travel, so searching ants no longer seem to spin. What is known about how seeds lie is in the fact sheet and the guides; it is too little for a "realistic" scatter. See `STEP12.md`.
- **A new name, Ant Colony Lab (1 December).** Ken's choice ("Ant Lab" is used by others). It is to be a release of its own, beside the earlier Ant Playground, which stays as it was. Done in the files: the page's title and heading, the guides, the making-of page, the README, both guides' instructions, the saved spreadsheet's name, the build's artifact file (`ant-colony-lab.html`), and every address, which now expects `github.com/ToonTalk/ant-colony-lab` and `toontalk.github.io/ant-colony-lab/`. Left as they were: the environment variable `ANT-PLAYGROUND-ANTHROPIC-KEY`, which is set on Ken's machine; the page's saved settings (`antplay.*`), so a key or voice chosen in Ant Playground is there in Ant Colony Lab on the same site; "playground ants" as the name of the first kind of ant; the picture `making-of/ant-playground.webp`. The repository `ToonTalk/ant-colony-lab` was created the same day at Ken's word, public and empty, and is the remote `lab` in this clone; `origin` is still the old `ant-playground` repository, which holds an early copy of this branch, so a plain `git push` would go there. Pushed there as `main` on 1 December, at Ken's word, with Pages turned on from `main`: https://toontalk.github.io/ant-colony-lab/. The local branch is still `harvester-engine` and now tracks `lab/main`, so the push is `git push lab harvester-engine:main`. Not done, and Ken's to do or to ask for: the folder's name (this clone is still `ant-playground-merge`), and an artifact.
- **Step thirteen, done (1 December).** From Ken's pictures of the page. With every ant shown, the seed an ant takes from now goes from that spot and the rest turns up within a meter, so no ant walks over a seed it has "had its one" from; a pile dropped on the page is the same heap at either scale (it was five times too big with every ant shown). The nest picture: a soft glow with its key beside the chamber, labels that say which rooms are drawn smaller, a queen that looks like one, and her room with eggs, larvae and pupae as the papers describe them. See `STEP13.md`.
- **Step fourteen, done (1 December).** Two checks before the name is announced, and Ken's first try on a phone. A real AI was asked again as Aunt Hillary and as both lab guides: all as hoped but one wrong source, mended by splitting the queen and the young into seven facts. The intruder rule now gives the same answer at both scales (`alarmDraw`, `intruderCrowd`). On a phone, Be an ant keeps its bar under the picture, the ant's-eye view shows the antennae and the seed, a seed is a grain, and Aunt Hillary is shut to one line until asked for. See `STEP14.md`.
- **Step fifteen, done (1 December).** The harvester ants have pictures of their own: Ken's two worker sheets (walking, carrying a seed) and his picture of the queen, cut into `build/harvester-atlas.webp` by `tools/extract_harvester.py`. The ground, the nest and the queen's room draw from it; the playground keeps its ant. See `merge/STEP15.md`.
- **Step sixteen, done (1 December).** Three things Ken met while trying the release. Aunt Hillary on the harvester ants was too large for Gemini Nano (12,635 tokens against 9,216): for a small AI she is now given the facts nearest to what was said, 16 at most, and the page says so. Paths drawn on the ground were lost or left behind when the picture changed size: they are now moved and scaled with it. And a Save paths button. See `merge/STEP16.md`.
- **Step seventeen, done (2 December).** Two other AIs reviewed the app; every claim was checked and seven corrections made. See `STEP17.md`.
- **Step eighteen, done (2 December).** Two field experiments as lab settings (returning foragers held back; beads that smell of patrollers), a chart of the morning minute by minute, and every ant shown from the start with an offer of one for five on a slow computer. See `STEP18.md`.
- **Step nineteen, done (2 December).** A fourth view, Life size: the ground through a camera, with every ant true to it; zoom, pan, a Look tool that follows an ant, a small map and a rule; the mound and the entrance drawn to measured sizes; each ant's last meter of path close up (since 3 December its whole path, kept). Five facts for sizes, none used by the engine. See `STEP19.md`.
- **Real counts everywhere, done (3 December).** Ken: the lab's seeds "brought home" and "counted in real seeds" differ exactly five times, so "we should only display and measure "real seeds" ... Same with ants and real ants". Every number the page shows or measures now counts real ants and real seeds, at either scale; with one ant drawn for five a note says so. The engine still counts in fives inside (`foragers` 120, `seedDensity` 5), and the page multiplies. See the last "After" sections of `STEP19.md`.
- **A book of facts, done (3 December).** Ken: "is there a way for the user to view this nicely from the app?" Every entry of `Harvester.FACTS`, by topic (`FACT_GROUPS`), over the whole page while the address ends in `#facts`, with buttons for each grade, for what can be changed and for each paper, and a search. It replaces the plain list under the settings.
- **The student guide in two parts, done (3 December).** Ken: "the student guide should have 2 sections. One for younger students (or students who are not planning to spend much time on this) which is the Playground and needs to be written. The other is the current guide." Part 1, the Playground: getting started, nine things to try each with a question, and "Real, or made up?" (four real things, each with its source, checked: Beckers et al. 1992 on garden ants laying trails once they find food; Evison et al. 2008 on how long a garden ant trail helps; the San Diego Zoo on an anteater feeding about a minute at a nest; Gordon et al. 2011 on harvester ants without trails; and three made up). Part 2 is the guide as it was. The app's Playground introduction and the teacher guide link to Part 1; the artifact copy rewrites links with a part (`#playground`) to the site too. Then, on Ken's word "Also update the teacher guide similarly": the teacher guide in the same two parts. Part 1: what the Playground can teach, one lesson outline in the same form as the seven harvester lessons (aim, on the page, what to ask, what the research says, what is made up, misreadings), an experiment in the Science lab, and the bridge to the harvester ants; its references (Beckers et al. 1992a and 1992b, Evison et al. 2008) are listed apart, as the app's table does not hold them. Four places in the guides still counted ants as drawn (patrollers, intruders, meetings); mended to real counts.
- **Asked a real AI.** Aunt Hillary named a source for every fact, called guesses guesses, and invented none. See `tests/hillary-harvester-transcript.md`.
- **README and the making-of page** describe the harvester ants and Be an ant (21 November).
- **Spelling is American** throughout, in the app's words and in these notes. Titles of papers are left as published.

## Decisions made (by Ken unless marked)

- The playground is the host. The new engine and the 3D view are added to it.
- Species: the red harvester ant, *Pogonomyrmex barbatus*, as studied by Deborah Gordon.
- Seeds are scattered singly. A scent trail forms only at a pile the user drops.
- Patrollers go out first, and foragers wait for their return, because real colonies do this.
- While you are an ant you cannot talk to Aunt Hillary.
- The time scale is adjustable, from real time to about a day per second, so hunger and growth still happen.
- The 2D view stays for now. It will probably go later.
- The page opens on the playground ants, at least until step three (21 November).
- The rate rule's time slot is taken as one second (21 November).
- Claude commits, on this branch. Ken pushes.
- Check the literature before building each behavior: mechanisms first, numbers after, one sourced fact sheet per behavior.

## Standing requirements

1. **Citations in the guides.** When Aunt Hillary, or any other guide, states a fact about real ants, the source is available to the child and the adult: a name and year, and a link.
2. **Citations on the Science lab settings.** Each parameter shows where its default comes from and how sure we are: measured, derived, or unchecked. A setting with no source says so.
3. **One table feeds both.** `Harvester.FACTS` in `src/harvester.js` (id, value, unit, grade, a sentence, sources), with the papers and their links in `Harvester.SOURCES`. The engine's defaults, the settings panel and the guide's knowledge all read from it. A test fails if a setting has neither a source nor the word "unchecked".
4. Accuracy as tests. Each line under "What must hold in the engine" in a fact sheet becomes a seeded test.
5. Every engine is seeded and repeatable, so two builds can be compared run for run.

## Step two: the engine

Defaults agreed on 21 November:

- True distances and speeds. An arena about 12 m across. The clock runs at 10 times real time by default, because one real trip takes 13 minutes.
- About 120 foragers stand in for about 600. The app says so. Rates per ant stay real.
- Heat and dryness end foraging before noon, with a simple temperature curve.
- Homing by path integration with drift is kept from the prototype but labeled as an assumption. It is not shown as a rule.
- A small cutaway of the entrance chamber comes in with this step, not later. The decision to go out is made there and cannot be seen from above.

What was built (all six are done; `STEP2.md` has the results):

1. `makeColony(kind, seed)`, returning an object with the fields that drawing and Aunt Hillary read (listed in `STEP1.md`) and the same tools: crumb, scatter, spider, lick.
2. Two kinds of patroller, then foragers. A forager waits in the entrance chamber and leaves after contacts with returning, seed-carrying foragers.
3. Site fidelity. One seed per trip.
4. Pantry, eggs and hunger carried over from the old engine.
5. Two clocks. Ant time runs every ant, up to about 60 times real time. Colony time uses the published rate rule in the fact sheet, up to a day per second. A test checks that an hour of each brings home about the same number of seeds.
6. The ten tests from the fact sheet.

What is left of step two:

- Open the 3D view on a real phone.
- ~~Open the artifact edition on claude.ai once.~~ Done 3 December: published privately and played (see 7i).

## Step three: the 3D view

Done: `src/harvester-3d.js`, on the harvester engine, with one ant steered by hand through `take` and `release` in the engine. What it does and what it leaves out are in `STEP3.md`.

`prototype/` holds the 3D prototype this grew from: a model with no dependence on the page (`model.js`, 31 checks in `test.js`) and a three.js view (`view.js`: choose an ant, steer it, see through its eyes, smell goggles). It models a different species (*Messor barbarus*) and is here as a source of working parts, not as the engine.

## Later behaviors

Brood and queen care, midden work, guard duty, and how ants switch tasks. Each gets its fact sheet first, then rules, tests, a lab experiment, something Aunt Hillary feels, and a role to play. `FACTS-tasks.md` covers nest maintenance (built, step four), task switching (built for extra food, step five) and the midden (not built). Brood still needs its own sheet.

Next, in the order the fact sheet suggests:

1. **Patrollers, not foragers, find a new pile and recruit to it**, early, before the foragers are out. Today foragers lay the trail.
2. **A young colony**, where nest maintenance workers forage even when left alone. Test 6. Colony age becomes a setting.
3. **Science lab experiments**: seed piles (who changes task), the three disturbances, and colored beads, as Das and Gordon did. Step eighteen (2 December) built two others from the foraging papers: returning foragers held back, and beads that smell of patrollers, with a chart of the morning. See `STEP18.md`.
4. **Midden workers**, the fourth task seen outside.
5. **How a morning starts.** Patrollers still stop once fifteen foragers (75 real ones) have left. Since step nine a morning held back by heavy nest maintenance starts late and then carries on, at every strength of the rule tried, so this is no longer pressing.
6. **Colony size as Gordon means it**: how many ants a colony has, young against old. With every ant shown a small colony is really small, and the lab has a starter question on it. Run on 30 November: the model's colonies are no steadier when larger, in trips or in their answer to intruders, and with these rules they could not be (see "The lab's question, run" in `STEP8.md`). Run again in step nine with the mended rule about one ant: still no steadier, and the larger colony's answer to intruders varies more, not less. The rule hardly limits foraging once it is under way, so the size of the colony cannot act through it yet; see the next item but one. A young colony's other differences (test 6) are not built. Run a third time in step ten, with foragers that go back down: size now acts through meetings (85% of foragers that come up go back down in a colony of 100, 35% in one of 600, and the smallest makes a fifth fewer trips for each forager), but the bigger colony is still not the steadier. The largest is the least steady, and that comes from the search (7b), which has to be mended before this question can be settled at full size. Run a fourth time in step eleven, with the search mended and all six directions in use: the smallest colony is now the least steady (trips differ by 4.6% at 100 foragers and about 2.5% from 200 up; the answer to intruders by 4.2 points at 100 and 1.5 at 600). The model cannot say whether that is meetings or only that a count of 100 ants wobbles more than one of 600. Young against old, as Gordon means it, is still item 2.
7. **One leaving rule on the page (Ken, 30 November).** Since step nine the meetings rule works at either scale, and both colonies shown start with it, so the two buttons differ only in scale. The rate rule stays as a choice in the lab, and still runs colony time.
7a. **Going back down.** Built in step ten (1 December). See `STEP10.md`.
7c. **Thirst: not to be built (Ken, 1 December).** Too little is measured, and the page is to stay a fair compromise between what children can follow and what is known. The facts about water are in the fact sheet, the table and the guides, and each says that thirst was left out and why. What it would have taken is at the end of `STEP10.md`.
7b. **Seed piles at both scales.** Done in step twelve: about 70% of the nest maintenance workers and half of the patrollers at either scale. See `STEP12.md`.
7e. **The intruder rule at both scales.** Done in step fourteen: it did differ, and is mended.
7f. **Seeds, if Ken wants more.** Not built: a lab setting for how patchy the seeds are (it is a guess, and students could ask whether it matters); termites as a share of loads (measured: 1 in 25, 1 in 8 after rain); piles that foragers ignore once the patrollers have finished (measured). A "realistic" scatter cannot be built: nobody has measured one.
7g. **The room of seeds to go down.** (Since 3 December 2026 its heap changes: one more for each seed brought in, halved each hour, the hour a guess; Ken found the still picture confusing. What follows is why it was dashed, and still says what is not known.) Dashed because nothing about it is measured for this species: not how many seeds wait there, for how long, or how many ants carry them down (Gordon 2025 gives only that foragers drop seeds in the entrance chamber and other ants from below take them). To work it out the page would need those ants, which it does not have (they are interior workers), and a waiting time borrowed from another species (*P. badius*: partly below within an hour, mostly within a day). Put to Ken on 1 December.
7h. **A picture of a queen.** Done in step fifteen: she has a picture of her own, the third row of the harvester atlas. Her thorax is 1.2 times a worker's in the picture, a little under the measured 1.3 to 1.7.
7i. **The artifact edition.** `tools/build.py` still writes one (`ant-colony-lab.html`), and none has been published under the new name. Two things stand in the way, both found on 1 December and neither tried: the page's one script is 1.2 MB, and the artifact frame silently drops a script much over 800 KB (the pictures are 750 KB of it, so they need a script of their own, or two); and Aunt Hillary's instructions with the table of facts are 49 KB (measured), of the 64 KiB that the viewer's-account call accepts, so they fit, but a long talk would need its earlier turns dropped. Ken asked whether it is feasible: yes, with those two mended. (Since step fifteen the one script is 1.4 MB, the harvester pictures being another 0.2 MB.) **Done 3 December, at Ken's word.** The pictures are in two scripts of their own (475 and 463 KB) ahead of the main one (564 KB), on the site too, and a page check holds every script under 800 KB. The viewer's-account call now accepts 256 KiB (runtime 0.2.100), not 64, so Aunt Hillary's 49 KB fits with room; if a long talk ever goes over, her facts are cut to the nearest ones, as for Gemini Nano, without Nano's note. The microphone button is hidden where the page may not use a microphone, as in the artifact's frame. Published privately as https://claude.ai/artifact/Tk8cSEmNec6Nosm5kiwjHo with `sample` and `downloads`, and played in Chrome: both kinds of ants, Inside the nest and the 3D view (three.js from cdnjs loads there), and her settings say she speaks through Claude. Not tried: an answer from her (the first one waits on the viewer's permission), saving a file, a phone, another account.
7j. **A Gemini Canvas copy.** Feasible by the route Nano Chat took (a build that patches the page to call Gemini with no key, and a tab of its own). Not tried here. The unknowns: whether Canvas's editor takes a paste of 1.25 MB (187 KB is the most tried), and it works only in Chrome for someone signed in to Google. **Done 3 December, at Ken's word.** `tools/build.py` writes `ant-colony-lab-canvas.html` (gitignored): the site page with `EDITION = "canvas"`, links to the site, and a provider `gemfree` that calls Gemini with an empty key and no abort signal, trying gemini-3-flash-preview, gemini-2.5-flash-preview-09-2025 and gemini-2.5-flash in turn; a key given earlier still wins. Pasted into a new Canvas in Ken's Gemini (not Nano Chat's): Canvas took all 1.6 MB, and in it the ants, the harvester colony, the 3D view and an answer from Aunt Hillary through Gemini with no key all worked. No tab of its own, so Gemini Nano is not offered there. Getting it in: the Gemini page will not fetch from localhost, so the file goes in by the clipboard (ctrl+a, ctrl+v in the Code view); a paste once picked up something else copied in between, so set the clipboard and paste at once, then put the old clipboard back. No share link made: that is public, and Ken's to say.
7k. **Ken's new sprite sheets (1 December).** Done in step fifteen, with a second set: one red all over, since the dark gaster of the first set belongs to another species (*P. bicolor*) as far as could be found. Still without pictures of their own: the intruders (*Novomessor cockerelli*; the playground's ant, darkened, stands in), larvae and eggs (drawn by the page). The ant in Be an ant, which is built in code, was made to match the same day.
7d. **Why a few directions.** On the page, using fewer of its directions only costs the colony. Real colonies use three to five of up to eight, and which ones seems to depend on meeting the neighbors' patrollers. The page has no neighbors. Not asked for.
8. **Different kinds of intruder.** Ken asked whether the ants could answer differently to each. Feasible; needs a fact sheet first (a neighbor of their own species, a predator, a strange object).
9. **Barriers on the trails**, the fourth of Gordon's disturbances, and taking ants of one task away (test 12).
10. **Ants that age.** No ant here dies of age, so the colony shown only grows; the page stops ants changing task at 200 shown. Belongs with the brood fact sheet.

## An idea of Ken's, for after the current work (30 November)

Let school students try different rules for how ants are assigned to tasks, and see what each rule does to the colony. How tasks are allocated is full of open questions, and the share of ants on each task changes with many things, so this is a place where a student's rule is not simply wrong. It asks for the task rules to be separate, named pieces that can be swapped. The rules are already written that way. Each is marked THE RULE in `src/harvester.js`, and nothing else decides the thing it decides: `_maintChance` (when an idle nest maintenance worker takes up a load), `_drawToFood` with `_bar` (what sends an ant out as a forager when a pile is found), `_fillPlaces` (who takes an empty place at sunrise), `hatch` (where a new ant starts), `_callUp` (when more ants come up from inside), `_meetMaint` (how nest maintenance holds foraging back), `_alarm` with `_alarmBar` (who goes out to intruders), and now two whole rules for when a waiting forager leaves, chosen by a setting: the guessed one in `_stepAnt` and the measured one in `_rateLeave`. That pair is the first case of what this idea asks for: two rules for one decision, tried side by side in the Science lab. `NEXT` is the table of which changes are allowed at all. Gordon's talks give the kind of rule she has in mind: an ant goes by the rate at which it meets ants of each task ("I expect to meet another forager every three seconds"), and the same rule gives different behavior in a small colony. Ken says her book *Ants at Work* discusses such rules; it is not read yet.

## Views and tasks

Ken asked (22 November) whether Gordon's four tasks need a view each. My first answer was that they do not, because all four "are done outside". That reason was wrong, and Ken said so: there are ants that bring rubbish and the dead out from inside, and ants that care for the brood and the queen. The fact sheet (`FACTS-tasks.md`) settles it:

- Gordon's four tasks are the tasks of the ants that are *seen* outside, about a quarter of the colony (a figure cited from a paper not yet read). The rest stay below and do brood care, food storage and upkeep of the nest.
- Nest maintenance is mostly inside work, with trips of a few seconds to drop soil or refuse on the mound. Refuse is piled by the entrance chamber and most of it is carried out at the end of the same morning.
- Midden work is on the surface. The midden holds seed husks, dead ants and bits of rock and soil.

So the answer is still not a view for each task, but the views matter differently:

- **Ground**: where all four kinds of ant cross. It needs a way to tell them apart at a glance (today only patrollers carry a name): a mark for each task, and a key that can pick one task out. It also needs a midden and pebbles on the mound.
- **Inside the nest**, today's view: must show nest maintenance workers with soil and refuse, and the piles of seeds and rubbish beside the entrance chamber. Who does the piling ("sorters") is a guess, and the picture must say so. The three things that were wrong in it were put right on 30 November; what it still lacks is anything moving in the dashed rooms.
- **A second view inside**, the deep nest: brood, the queen, the seed stores. It waits for the brood fact sheet.

## Open questions

- Walking speed, measured directly. The 3 cm/s in the fact sheet is arithmetic.
- How this species finds its way home.
- The time slot in the published rate rule. The paper does not say; Ken agreed to one second.
- Departures "25 to 30 a second" (Gordon 2025) against 30 a minute (Schafer et al. 2006). Read the passage in full.
- How the 50 patrollers divide between the mound and the trails, and how a forager tells the two kinds apart.
- Whether the colony forages again in the evening. The engine says no.
- Who carries dead ants up from deep in a field nest (Das & Gordon 2025, which Ken supplied, is about food rubbish only). Who sorts husks from seeds. The share of the colony that works outside (MacKay 1983, not read).
- What happened to the foragers removed in the stoppage experiments. Pinter-Wollman et al. 2013, read again in step eighteen: they were let go by the nest when the trial ended. Prabhakar et al. 2012 does not say. Test 7 keeps them out, and most of its slow recovery comes from that; the lab experiment puts them back at nine o'clock.
- How much a colony eats in a day, and brood timing. These wait for the brood fact sheet.

## Working notes

- Build: `python3 tools/build.py` (`python` on Ken's Windows machine). It puts `src/harvester.js`, `src/harvester-page.js`, `src/harvester-life.js` and `src/harvester-3d.js` into the page.
- Engine tests: `node tests/harvester.mjs`. No page, more than ten minutes. 46 checks pass. Words after the command run only the checks whose names contain them. If it runs much longer, an ant has probably failed to come home and a day is not ending: see "the lost forager, again" in `STEP7.md`.
- Page tests: `node tests/run.mjs` (needs Chrome; `CHROME` can point at it; the four "be an ant" checks need to be online, for three.js). 57 checks pass on this branch. Words after the command run only the checks whose names contain them. Run one suite at a time: a check that times the page fails when another suite has the processor.
- A real AI: `node tests/hillary-harvester.mjs` (needs the key in `ANT-PLAYGROUND-ANTHROPIC-KEY`; 14 requests).
- Is the playground engine still the same? Save an earlier build as `baseline.html` beside `index.html` and run `node merge/compare.mjs`.
- Prototype tests: `node merge/prototype/test.js`.
- Committed files use LF line endings.
