# Ant Colony Lab

**Live:** https://toontalk.github.io/ant-colony-lab/ · **How it was made:** https://toontalk.github.io/ant-colony-lab/making-of.html · **Every prompt:** https://toontalk.github.io/ant-colony-lab/prompts.html · **Guides:** [for students](https://toontalk.github.io/ant-colony-lab/student-guide.html), in two parts (the Playground, for younger students or a short visit, and the harvester ants), and [for teachers](https://toontalk.github.io/ant-colony-lab/teacher-guide.html), in the same two parts, tying each harvester ant feature to the paper it comes from · **Ken Kahn's post about it:** https://docs.google.com/document/d/1rHsDxF82NDB3kSU9WA4jhcpGNCL6ysvq2ey8kTPYesg/edit?usp=sharing · **Also on claude.ai:** https://claude.ai/artifact/Tk8cSEmNec6Nosm5kiwjHo · **In Gemini Canvas:** https://share.gemini.google/JJxEqLLXeMz1

Ant Colony Lab grew out of [Ant Playground](https://toontalk.github.io/ant-playground/), which stays as it was. This release adds red harvester ants that follow what field studies have found, a lab for running experiments on them, a way to go down among them in 3D, and two guides.

A top-down ant colony built from AI-drawn sprite sheets. Ants wander, find crumbs, carry them home and lay scent trails that the others follow. A spider can be let in to hunt them. You are the Anteater, and you can chat with **Aunt Hillary**, the colony as a whole, who answers as a superorganism.

Rest the pointer on any button, or on any of the small readouts on the picture, and it says what it is.

There are two kinds of ants, chosen with two buttons above the colony:

- **Playground ants** have made-up rules that are easy to change. Most of this page is about them.
- **Harvester ants** follow what field studies of the red harvester ant have found, with a source beside every number. You can go down among them in 3D. See [Harvester ants](#harvester-ants).

Aunt Hillary is a made-up character from the dialogue "Prelude... Ant Fugue" in Douglas Hofstadter's *Gödel, Escher, Bach* (1979). In the book, no single ant understands anything, but the colony as a whole can think and talk. Real colonies don't talk or think in words. Scientists do call a colony a *superorganism*, because many ants following simple rules work together like one living thing with no ant in charge. Aunt Hillary imagines what that whole might say if it had a point of view. Here she is played by an AI, which is told to say plainly that she's make-believe if anyone asks. With each question it is sent a plain-words summary of what the colony is doing right now, and you can read that summary in the "What she feels" tab of her panel.

## What you can do

- **Crumb**: tap to drop a pile of crumbs, or drag to sprinkle single crumbs.
- **Lead**: hold and drag, and nearby ants follow you.
- **Scatter**: stamp the ground.
  - Nearby ants bolt, and many drop what they carry.
  - The scent there is wiped out.
  - A spider nearby is frightened off.
- **Anteater**: tap or drag to lick up ants. The pointer becomes the anteater's snout, and the tongue flicks out to where you tap.
- **Spider**: tap to drop a spider there, one at a time. Ants that see it run away. It eats three ants and then leaves. While it is out, the pointer is the ordinary arrow.
- **Time** speeds the whole simulation up or slows it down together. **Walking speed** changes only how fast the ants and spiders walk; everything else keeps its pace, so faster walkers bring home more food than the colony eats, and the game gets easier.
- **The ants' rules**: a panel under the colony lets you change how the ants behave, with questions to guess at and then try.
  - Whether carrying ants leave scent at all.
  - How fast the scent fades.
  - Whether it spreads sideways as it fades.
  - How far away an ant can smell food.

  Aunt Hillary is told about any change and can say how it feels.
- **Sprite lab**: turn any walker to any heading, step through its frames, and compare frames with the ghost of the previous one. It shows the playground ant, the red harvester ant with its queen, the spider, the food and the anteater.

## Science lab

The **Science lab** tab runs real experiments on the colony. Its form starts by asking which ants to run. The list below is for the playground ants; the harvester ants' lab is described after it. Each visit begins with a batch number of its own. The same batch and repeat is the same colony on any computer, and another batch is other colonies, so a class can pool its runs.

- **Change one thing** (or two) and choose the values to try:
  - how long scent lasts, whether there is scent at all, and how much it spreads
  - how far ants can smell food
  - how many ants there are at the start
  - how far away the food is, how many piles there are, and how big they are
  - walking speed and appetite
- **Everything else stays the same** in every run, and you can set those values too.
- **Guess first:** the form asks what you think will happen, and why, before you run it.
- **Each run** is a fresh colony on a standard patch of ground, run fast and out of sight with the same rules as the Colony page. Each setting is repeated with different luck, up to twenty times. Within a batch, repeat 1 always uses the same random numbers, so settings are compared fairly.
- **Results:** a chart with one dot per colony and a line through the averages, a table of every run, and a **spreadsheet** to download (a .csv file with every setting and every measurement).
- **Watch any run:** every row of the table has a Watch button, and every dot on the chart can be clicked. The run is played again, step for step, with the same settings and the same luck, so it ends on the numbers in the table. You can pause it, change its speed (1× to 64×) and jump to any moment.
- **What is measured:** crumbs brought home, time to the first crumb, time to collect all the food, ants at the end, the most ants at once, ants that starved, the pantry at the end, and how long the colony survived.
- **Lab guide:** an AI to think the results through with. It is told to ask before it tells, to point at particular rows and not read the pattern out, and to give a smaller hint, not the answer, when asked to "just tell me". It uses the same AI settings as Aunt Hillary.

With **Harvester ants** chosen in the lab:

- **Fifteen settings**, each with its grade and its sources: foragers, real ants for each ant shown, which rule sends a forager out, walking speed, seeds on the ground, how many meetings a forager needs before its first trip of the day, dampness of the air, the temperature that stops foraging, the hottest the ground gets, how many directions the colony forages in each day, **patrollers taken away each morning** (a field experiment from Gordon 2002), a disturbance each morning (debris, intruders or rain), whether a patroller back from an intruder counts as a safe return, how much nest maintenance holds foragers back, and how much the colony eats.
- **A run** is one morning with every ant walking (a couple of seconds for each colony), or 3, 10, 30 or 100 days. Over days, trips are timed and not walked, so the form refuses experiments on settings that only act through walking ants (meetings needed, the rule for leaving, directions a day, intruders) and says why.
- **Two experiments from the field** can be repeated in a run of one morning. Returning foragers are collected at the nest for some minutes from half past eight and put back at nine (Pinter-Wollman et al. 2013: 3 and 10 minutes). With the patrollers taken away, ten beads that smell of patrollers are dropped into the nest some seconds apart (Greene and Gordon 2007b: 1, 10, 45 and 180 seconds). For these the chart shows the morning minute by minute, a line for each setting: foragers leaving, coming home, waiting in the entrance chamber, or out, with the numbers in a table under it. Where the page and the field disagree (beads one a second), the page says so.
- **What is measured**, all in real ants and real seeds (a run with one ant for five counts each ant walked as five): seeds brought home, foraging trips, the average trip in minutes, minutes after sunrise until the first forager left, the most foragers out at once, loads of rubbish carried to the midden, ants that changed task, ants at the end, ants that starved, and the pantry at the end.
- Charts, the table, the spreadsheet, Watch and the lab guide work the same way. The lab guide is given the measured facts and names its source when it states one.

## Harvester ants

Press **Harvester ants** above the colony. These are red harvester ants, *Pogonomyrmex barbatus*, as Deborah Gordon and her colleagues have studied them near Rodeo, New Mexico since 1985.

- **Patrollers first.** Soon after sunrise a few nest mound patrollers come out, then trail patrollers. Each patroller that is out carries its name on the map, and a line of words says what is happening as each part of the morning begins. Labels, under Show, hides the names; it stands where the playground's ants have Trails, since these ants lay scent only at a pile of seeds you drop, and that is always drawn. Foragers go out only when patrollers come back safely. Lick up the patrollers early in the morning and nobody forages that day.
- **One seed a trip, and no trails.** A forager walks out, searches until it finds one seed, carries it home, and goes back to about the same place next time. Seeds lie scattered singly, and each seed drawn stands for five real ones, whichever colony is shown. How seeds really lie at the study site has never been measured, so the scatter here is a guess and the page offers no "realistic" one. Only a pile you drop gets a scent trail. The Crumb tool becomes **Seeds** for these ants.
- **Four directions a day.** The colony has six habitual directions and forages in four of them each day, not the same four every day. A real colony of five years or more has up to eight and uses about three to five (Gordon 1995; Gordon and Kulig 1996), and its patrollers settle which before the foragers go out (Greene and Gordon 2007). Here chance settles it at sunrise, and the trail patrollers walk out along them.
- **Nobody in charge.** A forager waiting in the entrance chamber starts its morning after two meetings, close together, with ants coming in. Once it has been out, it waits there only 10 to 30 seconds each time it comes up: each forager it meets coming in with a seed has an even chance of sending it out again, and if none does it most often goes back down and tries again shortly. Now and then it goes out all the same, as some foragers did on film. About a third go back down, as in films of real entrance chambers (Pless and others 2015; Davidson and others 2016). More seeds means quicker trips, more ants coming back, and so more going out; a small colony, scarce seeds or dry air send more foragers back down. **Inside the nest** shows it happening (see "Three views" below).
- **Four views.** A switch at the top of the picture chooses what to look at: **Ground** (the map), **Life size** (the same ground at the ants' own scale, below), **Be an ant** (beside one ant, below), and **Inside the nest**. The last is the nest cut open like an ant farm: the ants near the mound, the tunnel, the entrance chamber with the foragers waiting in it and a glow on each that grows with its meetings, the chambers just below it where the foragers and patrollers rest, and below a break a seed store as full as the pantry. Who is in each room comes from the colony; where each stands, and how deep the store is drawn, is only for show. The entrance chamber is drawn to the ants' own scale and the rooms below it smaller, and the picture says so. Beside the entrance chamber are two heaps: rubbish and soil waiting to go out, and seeds waiting to go down, with its number. The heap of seeds grows by one with each seed brought in and shrinks by half each hour; the hour is a guess, and the ants that carry seeds down are not shown. Rooms with a dashed edge were found in real nests but are not worked out on this page: brood warming under the edge of the mound, and the queen's room, a still picture of the queen (a little bigger than a worker, with a larger thorax and gaster), eggs, larvae and pupae. Tap an ant there to follow it. The playground ants have Ground and Be an ant only.
- **Life size.** On the map an ant is drawn about twenty times too large for the ground it walks on, or it could not be seen. Life size shows the same colony with every ant true to the ground: a centimeter long, by a nest entrance two centimeters wide, on a mound of gravel a meter across. The picture opens on the nest, as close as it takes for an ant to look the size it was on the map: about half a meter of ground on a desktop. Roll the wheel or pinch to come closer, until an ant is about a hundred pixels long, or to go back, out to all twelve meters, where the ants are specks. The **Look** tool drags the ground and follows an ant you tap, saying what it is doing. With any other tool the right mouse button or two fingers move the ground, so seeds, the Anteater and the spider work here too. The keys + and - come closer and go back, the arrows move, and 0 goes to the nest. A panel shows a small map with a frame for what is in the picture, how much ground is across it, and a rule to measure by; on a phone it is a slim bar with no small map. The clock is slowed to twice real time on the way in. With Paths or Meetings ticked, the morning's lines stay thin and sharp from the map in to about 4.6 m across, drawn from a second, finer sheet. Closer than that the picture is drawn from each ant's own path, which the page keeps from the moment the box is ticked, so the lines stay thin however close you come and none of them fades. Over a long morning the early part of each path is kept more roughly: measured, about 3 mm from where the ant walked, and 2 cm at worst. The ants, the entrance, the mound, the seeds and the debris are to scale (the seed and the debris at guessed sizes); the grain of the soil and the gravel is only for show. If the page draws slowly here, it offers to go back to the map.
- **Nest maintenance.** About 60 nest maintenance workers (12 drawn, with one ant for five) carry things out of the nest in two bursts a day, as real ones do: loose soil soon after sunrise, as foraging is only beginning, put down a few centimeters from the entrance, and the morning's rubbish, mostly seed husks, as the morning ends, carried to the midden, a heap on the mound. Each carries its load in its jaws and goes straight back in. About two thirds of a morning's rubbish is out the same day and four fifths by the end of the next, as Das and Gordon measured in 2025. The rule that does it is this page's guess, and says so: the more is piled up inside, the sooner an idle worker takes up a load. Inside the nest shows the heap and the workers beside it; on the map the midden is named.
- **Changing task.** Ants change task one way only, as Gordon found by marking them: a new ant comes up from inside the nest as a nest maintenance worker, a nest maintenance worker may become a patroller or a forager, a patroller may become a forager, and a forager never goes back. Drop a pile of seeds just beyond the mound and keep it topped up, as she did, and about two thirds of the nest maintenance workers and half of the patrollers go out as foragers; one pile alone draws a few at most. The same shares go whichever colony is shown. Each is named a "new forager" on the map that morning, and its own words say what it was. Their places are filled at the next sunrise: a patroller's by a nest maintenance worker, and that one's by an ant from inside. Which way ants change is measured. What sends one out is this page's guess, and says so: a small chance, at each meeting with a forager coming in along the pile's scent trail, that the worker goes out as a forager itself.
- **Disturb the colony.** Three buttons under the picture do what the field experiments did. **Debris** dumps 40 pieces by the entrance, standing for Gordon's 200 toothpicks: nest maintenance workers carry them to the edge of the mound in about an hour, more ants come up from inside to help, and nobody leaves another task to do it. **Intruders** puts two ants of another species on the mound (ten, when every ant is shown): patrollers chase them off within the hour, some nest maintenance workers go out as patrollers, and the foragers wait, because a patroller that comes in from meeting an intruder does not count as a safe return. **Rain** washes silt into the nest: it is carried out before any rubbish, so only about a third of that day's rubbish reaches the midden, as Das and Gordon measured in a wet summer. What happens is from the papers; how each ant comes to do it is this page's guess, and says so.
- **Paths and Meetings.** Two boxes under Show. **Paths** draws a trace of where each ant has walked, each ant in its own color, as scientists drew ants in the entrance chamber of a laboratory colony (Pinter-Wollman and others 2011). **Meetings** colors the same traces by how many ants each has met lately, rings the spots where two touch antennae, and in Inside the nest joins two ants that have just met. Most meetings are in the entrance chamber, and a few ants have far more than the rest, as the paper found. In **Be an ant**, a touch of antennae says what the ant learned: by the wax on its skin, whether the other works out in the open (a forager or a patroller: they smell alike) or mostly inside, or that it is no nestmate.
- **The morning ends.** When the ground passes about 50 °C, foraging stops until the next sunrise.
- **Water, and what is left out.** Dry air matters to these ants: colonies forage less on dry days, a forager loses water while it is out, and one given a drop of water makes more trips the next day (Friedman and others 2019). The guides give those facts, and say that where a colony's water comes from is not settled. The ants on the page have no thirst. That is on purpose: how a forager's own dryness changes what it does has hardly been measured, and the page tries to stay something a child can follow without leaning on guesses where it need not. Dry air in the Science lab only makes meetings in the entrance chamber less likely.
- **Colony shown.** The page starts with **Every ant**: all 700 or so that work outside, 600 foragers, 30 patrollers and 60 nest maintenance workers. **One ant for five**, under the picture, draws about 140 ants, each standing for five real ones, which is a fifth of the work. Either way every number on the page counts real ants and real seeds, and with one ant for five a note on the picture says so. If the page draws fewer than 20 pictures a second for a while, it says so once and offers that choice; what was last chosen is remembered. The Science lab still starts at five. Both use the same rule for leaving, about one ant and its meetings. At first that rule worked only when ants moved in fives. It has been mended to mean the same thing at either size (the number of meetings now comes from Greene and Gordon's experiment with patroller-scented beads). A second rule, fitted to counts in the field (Prabhakar, Dektar and Gordon 2012), can be chosen for either colony in the Science lab. Either choice starts a new colony.
- **Scale.** Each ant on the map is one real ant (or stands for five, with One ant for five) and is drawn about twenty times life size, on ground about twelve meters across. The Life size view shows the ants true to that ground. A real trip takes 13 minutes, so the clock starts at ten times real time.
- **The Clock** runs from real time to a day each second. Pause and the clock's speed are also on the picture itself, so they can be reached in full screen. Up to a minute each second every ant walks. Faster than that, the comings and goings follow a rule fitted to real colonies (Prabhakar, Dektar and Gordon 2012), and you can watch the pantry and the colony over weeks.
- **Where the numbers come from.** A panel under the colony lists the settings you can change. Each says whether its number is *measured* (from a paper), *worked out from measurements*, or *unchecked: a guess*, with links to the papers. A button below it opens the **book of facts** (also reached at `index.html#facts`): the whole table, 167 entries, of which 66 are marked as guesses, by topic, with a filter for each grade, for what can be changed and for each paper, and a search. In the Science lab, two of the guessed rules are settings a student can change, because nobody knows the answer: how much nest maintenance holds foragers back, and whether a patroller that has just met an intruder still counts as a safe return. A lab run can also have debris, intruders or rain every morning, show every ant or one for five, use either rule for when a forager leaves, and forage in any number of its six directions.
- **Aunt Hillary** is given the same table and told to name who found a thing when she states it. A name such as "Gordon 2002" in her answer becomes a link to the paper.

### Be an ant

Press **Be an ant** and tap an ant on the map. It works for both kinds of ants. With harvester ants you can also start in the nest as a forager; with playground ants, as the ant nearest the nest.

- The map gives way to the same colony seen from the ground in 3D, with an ant about a centimeter long. For harvester ants that is their true size, and the clock starts at twice real time (the map gets its own speed back when you return).
- **Playground ants** live in screen pixels, so one ant-length on the map is taken as one centimeter. Their whole ground is then about as big as a sheet of paper. Crumbs and piles lie on it, the scent that laden ants leave glows on the ground, and the spider is as big beside an ant as the map draws it. These ants walk through one another, as they do on the map.
- **Close up, a harvester ant is drawn from measured workers.** The ant you follow, and up to 120 others within about 26 cm of the camera, get a model of about 5,900 triangles built from the middle of the sizes AntWiki gives for *P. barbatus* workers (a head broader than long, eyes, toothed mandibles, the beard of long hairs under the head, a mesosoma with two spines, two knobs at the waist, legs in four pieces and elbowed antennae) and the species keys of Creighton (1950) and others. The fine ridges on the head and mesosoma are shading, not shape. Farther off they stay the seven rounded parts they always were, now with the same proportions. [tools/ant-model.html](tools/ant-model.html) shows the close-up ant from four sides.
- **The ground** is bare soil with sand, gravel, stones, bits of dry grass and a low mound around the entrance, seen through a close-up lens: what is nearer or farther than the ant goes soft. It is made by the page as the view opens, with no picture files. A phone gets a plainer version without the lens, and a computer that cannot keep up is given less to draw. The colony's own reckoning knows nothing of it. Only the ant you steer is slowed or held back, by stones and grass.
- **Stones** taller than 3 mm are in the ants' way. Ants left to themselves are drawn walking round them; the colony's own reckoning still goes straight on, so for a moment an ant can be drawn a few centimeters from where the map has it. The ant you steer climbs over: slowly up (a quarter of its pace on a 60° slope), a little less slowly down (half), and with a longer view from the top. A small stone is quicker to climb and a big one quicker to walk round, and after a longer climb the page says which it would have been. The paces follow what Seidl and Wehner (2008) measured in desert ants, which run at 0.4 m/s on the level, 0.1 up a 60° slope and 0.23 down one. We found no study of how red harvester ants choose between over and round, so that part is a guess.
- **Grass** grows in bunches here and there, none on the mound. Ants left to themselves are drawn walking round a bunch, as they are with stones. The ant you steer can push in. The stems are solid, so it has to slip between them. If one stops it the page says to turn a little, and if it is still held, to keep turning the same way. Where a stem comes between you and your ant you see the ant through it. Among stems it goes at about half its pace (0.55), and when it comes out the page says how long walking round would have taken. That pace is a guess. Fewell (1988) reported that western harvester ants (*P. occidentalis*) prefer routes with less plant cover and walk faster on them. We could read only a summary of that paper's abstract, and it gave no speeds. Climbing up a stem is left out.
- **Thick grass marks the edge of the ground.** The page's ground is 12 m wide, and an ant you steer cannot go farther. It used to stop on bare soil for no reason you could see. Now the grass there is too thick to push through, and the page says that its ground ends at it. The playground ants' small ground has no such grass, and the words there are as they were.
- A line of words says what the ant is doing and why.
- **Ant's eyes** looks out from just in front of its face.
- **Underground** there is no 3D picture. The nest cut open takes its place, with your ant in a ring and named. Down there an ant goes by the colony's rules, so the arrows are put away and **Ant's eyes** is switched off (it is dark), and both say so. **Skip the wait** runs the clock at a minute each second until your ant goes out.
- **Steer it yourself:** W or the up arrow walks, A and D or the side arrows turn, and there are buttons for touch screens. As a harvester ant, find a seed, carry it home by the needle that shows your own sense of the way, and go down the entrance. Then you wait in the entrance chamber, like any other forager, for the meetings that send you out again. As a playground ant, walk into a crumb to pick it up and carry it to the nest; you leave scent as you go, and the other ants follow it to the food.
- While you are down among the ants you cannot talk to Aunt Hillary: one ant cannot talk with the whole colony.

The 3D view uses three.js, which is fetched from cdnjs the first time the view is opened, so it needs to be online then. Nothing else on the page needs it.

## Hunger

This section is about the playground ants. The harvester ants have a pantry too, but a real colony's seed store lasts most of a year, so their hunger comes over weeks, and its numbers are all marked unchecked.

- **The pantry:** every crumb carried home goes into the pantry, and every ant eats from it all the time.
- **The queen:** she lays new ants, which crawl out of the nest, only when the pantry has food to spare, and faster the fuller it is. Each egg costs food, so the colony grows when food is plentiful and shrinks when ants starve or are eaten. A very small colony's queen lays whenever she can, slowly, so it can recover.
- **The Ants slider:** it follows the population as it changes. Move it to call for more ants (they hatch from the nest) or to wish some away (they die where they stand and fade).
- **An empty pantry:** the queen stops laying, the ants slow down, and they start to starve. One dies every few seconds while the colony is big, slowing to one every eight seconds from 30 ants down. From an empty pantry, a colony of 60 lasts about six minutes. No food appears by itself: if you want to watch a colony starve, you can.
- **Her pleas:** as things get worse, Aunt Hillary asks the Anteater for food more often and more desperately. She only asks for food; she never says where to put it.
- **A fading mind:** a colony thinks with its ants, so below 30 ants her mind begins to fade, whatever the cause.
  - Under 30 she is a little foggy, under 18 confused and forgetful, and under 8 only a few broken words get through.
  - The AI isn't just told to act confused: what she senses really does arrive with gaps. Whole lines go missing, lost words show as … and lost numbers as ?. The "What she feels" tab shows exactly what got through.
  - With voice on, her voice slows and deepens as her mind fades, like a machine running down.
- **If nobody helps:** the colony dies. You can found a new one, but that Aunt Hillary is a new pattern who remembers nothing of the last.

## Voice

- **Voice on/off:** the button reads her answers aloud using the browser's own speech.
- **Her voice:** it is picked to suit her: a warm British woman's voice where one is available (Edge's Libby or Sonia, Apple's Martha or Serena, Chrome's Google UK English Female), spoken a little slower and lower. You can choose another voice.
- **Talking to her:** the microphone button lets you speak to her instead of typing. Chrome and Edge send the sound to their own servers to turn it into text.

## Aunt Hillary's AI

- **Gemini Nano**, built into desktop Chrome, or **Aion Instruct**, built into desktop Edge where its Prompt API is turned on. Both come through the same browser API, which doesn't say which model it is, so the page names the one that goes with the browser. It is free and runs on your computer, and it is the default when the browser offers it. Edge's has been seen to answer (Ken, 3 December 2026); how much it can read at once is asked of the model, as for Nano. It is a small AI: it cannot read all 167 facts about the harvester ants at once, so for each thing you say Aunt Hillary is given the 16 or fewer nearest to it, and the page says so. A larger AI is given them all and is the better guide to those ants.
- **Your own key** for Claude, Gemini or ChatGPT, set in **AI settings**. Keys stay in your browser and are stored only if you tick "Remember".
  - With a Claude key her words appear as they arrive, and with voice on she starts speaking after the first sentence. Gemini and ChatGPT answers still arrive all at once.
  - Claude models offered: Haiku 5.5, Sonnet 5.5 (the default), Opus 5.5 and Fable 5.2. You can type any other model name.
- In the [claude.ai artifact edition](https://claude.ai/artifact/Tk8cSEmNec6Nosm5kiwjHo), she uses Claude through the viewer's own claude.ai account. The first time, claude.ai asks the viewer's permission.
- In the [Gemini Canvas copy](https://share.gemini.google/JJxEqLLXeMz1), she uses Gemini on the visitor's own Google account, with no key. That works in Chrome for someone signed in to Google.

## How it's made

The sprite sheets are AI-generated 4×2 grids: ant walking, ant carrying a crumb, spider walking, and food (four stages of a pile being eaten, plus four single crumbs). Python scripts cut them into atlases:

- Each walking frame is pinned on the tip of the abdomen, and each sheet uses one scale, so bodies hold still while the legs move.
- The carrying ant is tinted to match the walking one.
- Everything is drawn facing up, so one row can be turned to any of 360 headings.
- The harvester ants have sheets of their own, walking and carrying a seed, and a picture of their queen. They were drawn with photographs of the real ant as the guide: red all over, a big square head, two knobs at the waist. Each frame is placed by its body with the legs worn away, at the same length as the playground's ant, so the page draws either kind with the same numbers.

```
python tools/extract_topdown.py   # ant sheets  -> build/topdown-atlas.webp
python tools/extract_harvester.py # harvester ant sheets and the queen -> build/harvester-atlas.webp
python tools/extract_extras.py    # food + spider -> build/food-atlas.webp, build/spider-atlas.webp
python tools/build.py             # -> index.html (this site), ant-colony-lab.html (artifact), ant-colony-lab-canvas.html (Gemini Canvas)
```

`src/index.src.html` is the page source. The build inlines the atlases, so `index.html` is one self-contained file. The harvester ants are in six more files that the build puts into the page's script:

- `src/harvester.js`: the engine, with no page in it, and the table of facts (`Harvester.FACTS`) with their sources.
- `src/harvester-page.js`: how the page uses the engine.
- `src/harvester-life.js`: the life-size view.
- `src/harvester-3d.js`: the view from the ground.
- `src/harvester-ground.js`: the soil, stones, grass, sky and light in that view, and how ants get round or over a stone and round or through grass.
- `src/harvester-model.js`: the harvester ant seen close up.

`merge/` has the notes from adding them: the plan, two fact sheets with their sources (foraging and patrolling; tasks and nest maintenance), and what each step did and left undone.

`old/index-16dir.src.html` is the first version, built for an earlier 16-direction ant sheet.

## Tests

```
node tests/run.mjs                # 64 checks on the built page in headless Chrome; no AI is called
node tests/harvester.mjs          # 46 checks on the harvester ant engine, in Node alone
node tests/hillary.mjs            # talks to Aunt Hillary with a real Claude key (costs a little)
node tests/labguide.mjs           # a pretend student talks to the Science lab's guide (costs a little)
node tests/hillary-harvester.mjs  # asks her and the lab guide about the harvester ants: do they name their sources? (costs a little)
```

They need Node 22 or newer. All but `tests/harvester.mjs` need Chrome, and the "be an ant" checks in `tests/run.mjs` need to be online, for three.js.

- `tests/run.mjs` steps the colony by hand, so minutes of colony time take a moment. It checks that a fed colony grows, an unfed one starves slowly enough to watch her fade, the rules do what they say, resizing keeps the scent, touch gestures work, and Claude's streamed answers are read correctly.
- `tests/harvester.mjs` starts with the ten things the fact sheet says must hold in the engine, such as "no forager leaves before a patroller has returned" and "a forager's next trip ends within about half a meter of its last find". Every colony in it is seeded, so the numbers are the same each time. Five more are lines from the tasks fact sheet, such as "most rubbish is out the day it comes in" and "more foraging does not clear a larger share".
- `tests/hillary.mjs` asks her twelve things across the colony's states (fed, hungry, starving, fading, fed again) and writes what she said to `tests/hillary-transcript.md`.
- `tests/labguide.mjs` runs one experiment, then has a pretend student say six things, including "Just tell me the answer", and writes the guide's replies to `tests/labguide-transcript.md`.
- `tests/hillary-harvester.mjs` asks her ten things about the harvester ants, and the lab guide four, and counts the sources named, any that were never given to her, and whether guesses are called guesses. The answers are in `tests/hillary-harvester-transcript.md`.
- The real-key scripts read the key from the environment variable `ANT-PLAYGROUND-ANTHROPIC-KEY`. It never enters the browser: the page's request is handed to the script, which adds the key (`tests/relay.mjs`).
- `tests/shot.mjs` takes a picture of the Science lab, for checking the layout by eye (add `--watch` to open a replay).

## Error reports

On toontalk.github.io only (not on localhost, and never in the claude.ai artifact or the Gemini Canvas copy, which the build makes without it), when the page runs into an error that nothing in it catches, a small notice asks whether to send Ken a report through Sentry. Nothing is sent, and Sentry's script is not even fetched, unless the visitor presses Send. "See exactly what would be sent" shows the report first: the error, where in the code it happened, the date of the page (it has no version number), the page's address and the browser. It never contains what the visitor typed, what Aunt Hillary or the lab guide answered, a guess written in the Science lab, or any key, nor anything else the page keeps in the browser. It does not ask about what is not a bug: an AI that isn't there, is still downloading, refuses a key or is busy, the network being away, three.js not loading, a value the Science lab's form can't use, the visitor cancelling. It asks at most once about each kind of error in a visit. "Don't ask again" holds in that browser, and an "Ask me again" line at the foot of the page undoes it. The block is between the `error-reports` markers in `src/index.src.html`, and the address it sends to is `SENTRY_DSN` there, empty until Ken sets it. `node tests/run.mjs "error reports"` checks it.

## License

MIT for the code. See [LICENSE](LICENSE).
