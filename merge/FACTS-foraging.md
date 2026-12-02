# Fact sheet: foraging and patrolling in the red harvester ant

Species: *Pogonomyrmex barbatus*, the colonies Deborah Gordon has followed near Rodeo, New Mexico since 1985.
Written 21 November 2026, before building the engine. Each line says what the ants do, where that comes from, and how sure we are.

Three grades: **measured** (a number from a paper I read), **derived** (my arithmetic from measured numbers), **unchecked** (not found yet; do not call it accurate).

## The colony

| Fact | Value | Grade | Source |
|---|---|---|---|
| Workers in a mature colony | about 10,000, reached at 5 years; about 2,000 at 2 years | measured | Gordon 2025 |
| Colony lifespan | 20 to 30 years, the life of its one queen | measured | Gordon 2025; Gordon 2024 |
| Worker lifespan | about a year; ants working outside were seen for at most 33 days after marking | measured | Nova et al. 2022; Gordon & Hölldobler 1987 |
| Foragers out at once | about 600 (608 ± 269), from 30 departures a minute and 20-minute trips | measured | Schafer et al. 2006 |
| Patrollers active at once | about 50, against about 1,000 foragers | measured | Gordon 2002 |
| Foraging trips in one morning | more than 5,000 in a large colony | measured | Gordon 2025 |
| Seed store | lasts at least 9 to 12 months | measured | Gordon 2025 |

## The daily round

1. **Nest mound patrollers come out first**, soon after sunrise. They stay within a few centimeters of the entrance for up to a few minutes. (Gordon 2002)
2. **Trail patrollers follow.** The earliest make zigzag trips of 5 to 10 minutes around the mound. Later ones go out along the foraging directions on trips of about 20 minutes, and settle on a few directions for the day. (Gordon 2002) A colony of five years or more has up to eight habitual directions and uses about three to five on a day, four on average; see "The day's directions" below. (Gordon 1995; Gordon & Kulig 1996)
3. **Foragers come out only when patrollers return safely.** As foraging begins, patrollers are returning at about four a minute, one in 15 seconds (4.09 ± 2.65 a minute, 12 colonies; Greene & Gordon 2007b). An earlier line here said one every 10 seconds, which is the spacing of the beads in the experiment. A forager recognizes a patroller by smell during a brief touch of antennae. The return of 10 to 30 patrollers can release hundreds of foragers. (Greene & Gordon 2007; Gordon 2025)
4. **If patrollers do not return, foraging does not start.** Removing nest mound patrollers stopped foraging in 3 of 3 trials, for at least an hour in two of them. Removing trail patrollers stopped it in 4 of 5 colonies; in one colony no ant left the nest for 11 hours. (Gordon 2002)
5. **Foraging ends late in the morning**, at about 11 am to noon on a clear summer day, when the ground passes about 50 °C and the air dries. (Nova et al. 2022; Gordon et al. 2023)
6. **Nest maintenance workers clear refuse at the end of the morning** and carry it to the midden. (Gordon 2025)

All measured.

## One foraging trip

| Fact | Value | Grade | Source |
|---|---|---|---|
| Food | seeds scattered by wind and flooding; one ant carries one seed | measured | Gordon et al. 2011 |
| Recruitment trails to food | none in normal foraging | measured | Gordon et al. 2011; Prabhakar et al. 2012 |
| Trip length in time | mean 13.1 min, median 9.6, range 1.5 to 47 (110 trips); older estimate 20 min; colony means 7 to 27 min | measured | Beverly et al. 2009; Gordon 2002 |
| Where a trip ends | mean 5.4 m from the nest, range 1.4 to 13 m; trails reach about 20 m | measured | Beverly et al. 2009 |
| Share of the trip spent searching | 56% (range 4% to 97%) | measured | Beverly et al. 2009 |
| What sets trip time | search time, not distance | measured | Beverly et al. 2009 |
| Trips that end with food | 115 of 116 | measured | Beverly et al. 2009 |
| Site fidelity | over 3 to 5 trips, an ant's destinations lay on average 0.47 m from their own center (the "dispersal index"; median 0.34 m, range 0.01 to 2.42, 25 ants); the lowest of 10,000 shufflings was 3.7 m | measured | Beverly et al. 2009 |
| Trips per forager per day | 1 to 25; most make a few, a few make many | measured | Beverly et al. 2009 |
| Time in the nest between trips | 1 to 2 minutes; the seed is dropped in the entrance chamber | measured | Gordon 2025 |
| Walking speed | about 3 cm/s (10.7 m round trip in the 44% of 13.1 min not spent searching) | **derived** | from Beverly et al. 2009 |
| Speed and heat | trips get shorter, not longer in distance, as the ground warms toward the 50 °C limit | measured (abstract only) | Roeder et al. 2022 |
| How a forager finds its way home | on trunk trails, visual markers and chemical cues both matter (Texas populations). Path integration is general in ants but I found no test of it in this species. | **unchecked** | Wu 1989 |

## How the colony sets how many go out

- A forager back from a trip waits in the entrance chamber, a room about 7 cm long just below the surface. About 10 to 35 foragers wait there at once. (Gordon 2025; Pinter-Wollman et al. 2013)
- It leaves again 3 to 8 seconds after its contacts with returning, seed-carrying foragers rise. Measured contact rates: about 0.7 to 1.4 a second when few are returning, 1.3 to 2.7 when many are. No threshold number has been measured. (Pinter-Wollman et al. 2013)
- The smell of a forager and the smell of a seed are both needed. Either alone does nothing. (Greene et al. 2013, as cited by Pinter-Wollman et al. 2013)
- If no forager returns for about 4 to 5 minutes, the waiting foragers go down into the deeper nest. Foraging recovers quickly after a stoppage under 5 minutes and slowly after one over 10. (Pinter-Wollman et al. 2013)
- Because trip time is search time, the rate of returns measures how much food is out there. More food, faster returns, more ants sent out. (Gordon et al. 2011)
- Returns run from about 0.15 to 1.2 ants a second. Departures can peak at 25 to 30 a second. (Prabhakar et al. 2012; Gordon 2025)
- The effect of each returning forager is stronger on humid days. Colonies differ, year after year, in how much they cut back on dry days. (Gordon et al. 2013; Gordon et al. 2023)

All measured.

**A ready-made rule for colony time.** Prabhakar, Dektar and Gordon fitted this to 62 field trials in 13 colonies:

    rate = max(rate - q * left + c * returned, floor)
    left ~ Poisson(rate)

with `q` = 0.05, `floor` = 0.01 ants a second, and `c` fitted per trial between 0.01 and 0.25. `returned` counts ants back with food in the time slot, `left` counts ants that went out. The length of a time slot is **unchecked**: the paper says only that time is "divided into equal time slots" (read again 21 November). The engine assumes one second, which makes the units agree. The paper also models no delay between leaving and returning, and does not say what became of the foragers removed in minutes 4 to 7 of its 20-minute trials.

## One ant's rule for leaving

Added 30 November, before rebuilding the rule (step nine).

**The bead experiment.** Greene and Gordon 2007b, read by me in full from the PDF on Gordon's site.

- With the patrollers collected as they came out, so that none returned, ten glass beads coated with patrollers' hydrocarbons were dropped into the nest, 30 minutes after the last patrolling. Four spacings, each tried on each of 5 colonies on different days: one bead every 3 minutes, every 45 seconds, every 10 seconds, every second. Foragers within a meter of the entrance were then counted every 10 minutes for an hour.
- One every 10 seconds gave the most foraging, in 4 of the 5 colonies (the fifth did not forage under any treatment). 45 seconds and 3 minutes gave low levels. One a second gave foraging, but significantly less than one every 10 seconds. **Measured.**
- In 12 undisturbed colonies, foragers came out once patrollers were returning at 4.09 ± 2.65 a minute, one every 14.6 seconds. For about the first hour patrollers returned at 1 to 3 a minute; the rate rose steeply about 30 minutes before foragers came out. **Measured.**
- Ten beads at one every 10 seconds, added to undisturbed colonies as the patrollers' rate began to rise, brought foraging on 17.9 ± 19.7 minutes sooner than blank beads did (12 colonies). **Measured.**
- The authors' reading, which is an interpretation and not a measurement: each meeting sets off a response that fades, "on the order of 10 s"; when meetings come before the last has faded they add up; past some threshold the ant goes out. They cannot explain why one a second did less, and suggest a short spell after a meeting in which another does not count. They note that patrollers all rushing back at once is what happens in danger.

**Films of the entrance chamber.** Davidson, Arauco-Aliaga, Crow, Gordon and Goldman 2016. Read by a helper from the journal's web page; the equations did not come through, so the numbers are from the figure captions as reported to me. Second-hand: check before leaning on any number.

- About 1,200 foragers filmed in four colonies in August 2013 and 2014, each for one to three minutes. A meeting was the tracked ant's head coming within a head's width of another ant. Only meetings with returning foragers were counted; nest maintenance workers were left out.
- Of the ants that came up from the tunnel, 260 went out to forage and 136 went back down. Those that went out had met returning foragers at a higher rate (one-tailed p of 0.016, 0.014, 0.034 and 0.012 in the four colonies, against a level of 0.025: clear in three of the four). **Measured.**
- Some ants went out having met no returning forager on film. **Measured**, with the caution that meetings deeper down were not filmed.
- Their rule: an ant has a state that each meeting pushes up by a fixed step, that drifts steadily between meetings, and that is jostled by chance; it goes out at one bound and back down at the other. Fitted steps were 0.14 to 0.26 of the way from the middle to the bound, with meetings about one every 4 to 12 seconds. The authors say the fitted numbers are not reliable, that many sets of numbers fit, and that a rule with fading "may provide an as good or better match". **Unchecked** as a rule; the direction of the effect is measured.
- Not stated: how many ants are in the chamber at once, how many of them one returning forager touches, or how the rule for one ant gives the rule for the colony.

**A model of the whole colony.** Pagliara, Gordon and Leonard 2018, read in part by a helper. Each incoming forager adds a fixed amount to a stimulus that fades, and the available foragers are treated as one excitable unit. Steady rates in the field of about 0.25 and 0.65 ants a second in two colonies. Not used here.

**What did not fit together, and now does.** Pinter-Wollman et al. 2013 gives a waiting forager 0.7 to 2.7 contacts a second; Davidson's ants met a returning forager once in 5 to 12 seconds. Read again on 1 December: they count different things. Pinter-Wollman counts a touch with any ant, within an antenna's length, for ants that went out, during an experiment with a pile of seeds. Davidson counts only ants that came in from outside, within a head's width, and includes the ants that went back down. Neither paper discusses the difference; this reading of it is mine. Davidson is the only source for how often one waiting ant meets a returning forager.

**What is built** (step nine, `STEP9.md`). A waiting forager goes out when it has had two meetings within 20 seconds with ants coming in from outside. More than one, close together: derived from the beads. Two, and 20 seconds: the smallest number and a time that fit them, so guesses within those limits. Three things in the papers were not in the engine then: chance in the rule, going back down for want of meetings, and a spell after a meeting when another does not count. Step ten builds the first two for a forager that has already been out; see "Going back down" below.

## Going back down

Added 1 December, before building step ten. Read by a helper from the full papers, this time with the equations, tables and supplements. Where a number is marked ≈ it was read off a figure, because the paper gives it only as a plotted point.

**Davidson et al. 2016**, again, in full.

| | Colony 1 | Colony 2 | Colony 3 | Colony 4 |
|---|---|---|---|---|
| Came up and went out | 47 | 28 | 70 | 115 |
| Came up and went back down | 22 | 36 | 9 | 69 |
| Share that went back down (derived) | 32% | 56% | 11% | 38% |
| Meetings with returning foragers, all ants, per second | 0.083 | 0.083 | 0.185 | 0.117 |
| The same, ants that went out against ants that went down (≈) | 0.12 against 0.06 | 0.14 against 0.07 | 0.21 against 0.09 | 0.16 against 0.10 |
| Seconds in the chamber, out against down (≈) | 20 against 23 | 16 against 25 | 15 against 15 | 7 against 9 |
| Meetings each, out against down (≈) | 2.0 against 1.1 | 1.9 against 1.5 | 2.9 against 1.7 | 0.9 against 1.0 |

- Colony 3 was filmed while foraging was building up. Colony 4 had millet scattered for it. Colonies 1 and 2 were 3 and 11 years old and had the same meeting rate. **Measured.**
- Ants went out having met nobody on film; the commonest meeting rate was zero even among those that went out. The authors' fitted chance of going out at a rate of zero is 0.31 to 0.79, and they call their own intervals "very large". **Measured**, with the caution that meetings in the tunnel were not filmed.
- Most foragers coming in went on down the tunnel: 51 of 60, 39 of 55, 21 of 89 and 126 of 163. **Measured.**
- How soon an ant that went down comes up again: not measured. "Further work is needed."

**Pless et al. 2015**, read in full.

- Of ants coming up into the entrance chamber, 0.59 ± 0.18 went out, 0.34 ± 0.19 went back down, and about 0.07 did nest maintenance. **Measured.**
- Time in the chamber: 7.5 ± 7.4 s for those that went out (0.4 to 36.6), 16.0 ± 10.8 s for those that went back down (2.9 to 47.6). "Most ants in the entrance chamber either forage or descend in less than 20 seconds." **Measured.**
- Counted for the whole colony after foragers were removed: ants going down follow ants coming in by 18 s, and ants coming up follow ants going down by 39 s. The authors' reading: the same ants come in, go down, drop their food and come up again. They say more work is needed. **Measured** as lags; the reading is theirs.

**Pinter-Wollman et al. 2013**, read again.

- With returning foragers held back for 10 minutes, the number of ants in the entrance chamber fell steadily for 4.66 ± 1.72 minutes (12 trials) and then held "at a number greater than zero". With 3-minute blocks it fell for the whole block. **Measured.** (My earlier line, that the waiting foragers "go down after 4 to 5 minutes", was too simple: it is the room that empties over 4 to 5 minutes, not each ant that waits that long.)
- 11 to 36 ants in the chamber at once. **Measured.**
- How the stoppage was done, read on 2 December for step eighteen: the collecting of returning foragers began four minutes into a trial, while the colony was foraging. The collected ants were let go by the nest when the trial ended, which was 7 minutes after a 3-minute stop and 10 minutes after a 10-minute one. So in the field too, the slow recovery after a long stop was watched with the collected foragers still missing. **Measured** as a method. What a collected forager does when let go is not reported; on the page it goes in without its seed, which is a guess.

**Other papers.**

- Gordon 2025 measures the chamber (about 7 by 4 cm) and does not say it differs with a colony's age. Its "1 to 2 minutes inside between trips" is quoted from Beverly 2009 and Nova 2022. It supposes that foragers drop the seed in the chamber and leave without going below; Davidson's count, above, has most of them going below. Not reconciled.
- Pagliara et al. 2018 keeps the number of foragers constant; foragers that go back down are only a suggested extension. Humidity has no equation there. A forager is given one setting before its first trip and another after.
- Small colonies: no paper read gives a meeting rate in a young colony or says that a small colony needs fewer meetings. Gordon 1987: under several disturbances at once, "younger colonies decrease foraging more".

**What is built** (step ten, `STEP10.md`).

| Part of the rule | Value | Grade | From |
|---|---|---|---|
| A forager already out today waits, each time it comes up | 10 to 30 s | derived | the stays filmed (Pless; Davidson) |
| Chance that a waiting forager meets one forager coming in | 0.2 | derived | gives a meeting about once in 11 s in the full-size colony; filmed, once in 5 to 12 s |
| Chance that one meeting sends it out again | 0.5 | derived | those that went out had met about two, those that went down about one |
| If none does, it goes down and comes up again after | 20 to 60 s | unchecked | the colony-wide lag of 39 s |
| It gives up for a good while when no ant has come in for | 30 s to 5 min, its own time | derived | the chamber emptying over 4 to 5 minutes |
| A forager not yet out today | waits, and needs two meetings within 20 s | as step nine | the beads |

What this leaves out: ants that go out having met nobody; and any difference between a small colony's chamber and a large one's.

## Seeds on the ground

Added 1 December, step twelve. Ken's question: what is known about the distribution of seeds, and would a button for a realistic one make sense? Read by a helper. Gordon 1993, Gordon 1983, Gordon 1995, Davidson 1977, Whitford 1978 and Whitford et al. 1976 from the text of the scans; Gordon 1991 and 1992 by OCR; Reichman 1984, Price & Reichman 1987, Nelson & Chew 1977 and Price & Joyner 1997 as abstracts only.

- **What colonies collect does not match the plants near the nest.** Seeds were taken from returning foragers and named: about 15,000 loads, 31 colonies, 12 hectares, July and August of 1991 and 1992. "There was no relation between the vegetation type in which colonies were located, and the species of seeds they collected." The commonest seed of 1991 "sets seed and releases seeds at this site in September, 10–11 months before the study was made" (Gordon 1993). **Measured.** That the seeds are spread by wind and flooding is drawn from this; no seed was marked or followed. In the same paper five kinds that set seed in summer were collected only once the plant had flowered, so some seed is taken fresh.
- **One or two kinds dominate, and they change.** 1991 mostly one grass, 1992 mostly two other plants; within a summer most kinds were collected mainly in 1 or 2 weeks of 4 (Gordon 1993). **Measured.**
- **Loads that are not seeds.** Termites: "about 1 in 25 ants in dry weather to about 1 in 8 the day after rain" (Gordon 1993, given as personal observation). **Measured**, loosely.
- **Scale of the patches, from the loads.** Colonies differed in what they brought home 2 to 10 times more than the trails of one colony did: "there seem to be patches on the spatial scale of tens of meters" (Gordon 1993). **Derived** by the author from loads, not from the ground.
- **Seeds on a square meter at the site: not found**, and "It is difficult to measure seed distribution directly" (Gordon 1993). **Unchecked.** Other deserts, top 2 cm of soil, abstracts only: 800 to 18,750 to the square meter (Mojave, Nelson & Chew 1977), about 106,000 (eastern Mojave, Price & Joyner 1997). Mostly tiny seeds, and not all of them ant food.
- **Fine pattern at the site: not found.** The lab's papers describe it four ways, each giving Gordon 1993 for it: "mostly at random" (Schafer et al. 2006), "heterogeneously" (Gordon 2002), "patchily distributed on the scale of centimeters" (Beverly et al. 2009), scattered and not in patches (Prabhakar et al. 2012). The one count: in Sonoran soil "seeds occurred in patches 12 cm in diameter in all microhabitats", samples of 4 × 4 cm held 0 to 256 seeds, and open ground had many samples with none (Price & Reichman 1987, abstract only). **Unchecked** for this species' ground.
- **Is the ground searched down?** The foraging area grows longer over a day and a summer, "probably because areas closer to the nest become depleted" (Gordon 1993). Suggested, not measured. Against a strong effect of distance: a trip's length went with its search time (RS = 0.96) and not with how far out it ended (RS = 0.168, P = 0.079; Beverly et al. 2009). **Unchecked.**
- **Piles.** No recruitment in ordinary foraging (stated from observation; no count found). Clumps of about 550 millet seeds 4 m from the mound, put out before foraging: colonies "collected 200 seeds within 5–10 min", two thirds or more of them from the clumps (Davidson 1977, 10 colonies of this species near Rodeo). Recruitment to a bait ran from 0 to 21.3 seeds a minute and went with how many ants were patrolling and doing nest maintenance, not with how many were foraging; there was little or none to a bait 3 to 5 m from the nest and more than 2 m from a trail (Gordon 1983). "If a new food source is offered later in the day, after patrolling activity has ceased, foragers ignore it" (Gordon 1991). **Measured.**
- **How many seeds a colony collects in a day or a season, and how much it stores: not found** for this species.

**What this means for the page.** There is nothing to build a "realistic" scatter on. The page's scatter (three fifths anywhere, two fifths in richer patches about a meter across; `patchShare`, `patchSize`) and its number of seeds (fitted to the length of a real search) are guesses and are graded so. Where the page differs from what is measured: every load is a seed; foragers find a pile at any hour; and it is foragers, not patrollers, that lay the trail to it.

## The day's directions, and seeds at two scales

Added 1 December, step eleven. Read by a helper from the papers on Gordon's site; Gordon 1991 and 1992 are scans, read by OCR.

- A mature colony "may have up to eight habitual foraging directions, of which it uses about three to five a day" (Gordon 1995, introduction, giving Gordon 1991 for it; the helper did not find the number in Gordon 1991 itself, which says "only a few of this set were used on any given day"). **Measured.**
- An average of 4 trails a day for colonies of five years or more and of three to four years, 3 for colonies of one or two (Gordon & Kulig 1996, table 5). **Measured.**
- Directions change from day to day; most trails were used once in 8 days of mapping (Gordon 1991). The set of habitual trails lasts a summer; about half of a colony's range is new the next year (Gordon 1995). **Measured.**
- Patrollers settle the day's directions before the foragers go out. Foraging trails followed the directions patrollers took that morning (n = 37, P < .02; Gordon 1991). With patrollers kept off the sector of the mound leading to one trail, that trail got 0.45 of an even share of the foragers (8 of 8 colonies, each of two days), and a patroller's Dufour's gland extract on the sector brought it back (Greene & Gordon 2007). **Measured.** A blocked direction fell to under half, not to nothing.
- Foragers keep to a trail from day to day when it is used: 82.4% of marked foragers used the trail of the day before when no patrollers reached the mound (Greene & Gordon 2007). **Measured.**
- What the patrollers' choice depends on: the authors suggest meetings with neighboring colonies' patrollers more than food. Not measured as such. The record on avoiding a neighbor is mixed: in 4 of 7 pairs of old colonies trails that met one day avoided each other at the next mapping (Gordon 1991), but over 34 colonies and 17 days a meeting one day made a meeting the next more likely (Gordon & Kulig 1996). **Unchecked** as a rule.

**What is built.**

| Setting | Value | Grade |
|---|---|---|
| Directions the colony forages in each day (`dayDirs`), of six | 4; a lab setting | derived |
| Which ones | chance, at sunrise | **unchecked**: in the field the patrollers settle it |
| Real seeds that a seed drawn stands for (`seedStandsFor`) | 5, at either scale | a decision for the page |
| A forager that no meeting has sent out goes out anyway (`leaveAlone`) | 1 time in 5 | **unchecked**: that some do is filmed (Davidson et al. 2016), how often is fitted so that a colony of 100 keeps foraging |

## Water

Added 1 December. Ken's question: dryness can kill these ants and they get water by metabolizing seeds; should the guides say so, and should thirst be modeled? Read by a helper; what was read in full and what only as an abstract is marked.

**How fast a forager dries.**

- *P. barbatus*, in the lab at about 41 °C and 6 to 21% humidity, 74 foragers from 24 colonies: live mass 15.5 mg, 67% of it water; loss about 1.0 mg an hour (6.5% of live mass); unable to turn over after a mean of 5.7 hours (2.1 to 9.5), dead after 6.5 (2.5 to 10.2), having lost about a third of their mass. **Derived** by the helper from the paper's supplementary data; the paper's text gives no rates. (Friedman, Greene & Gordon 2019)
- *P. rugosus*, a sister species, resting at 24 °C: 0.7 to 1.3% of body mass an hour. **Measured.** (Lighton & Bartholomew 1988)
- *P. rugosus*: 65.9% water; "lost coordination at a body water content of 4.88 mg". **Measured, abstract only.** (Lighton & Feener 1989)
- No paper read reports foragers dying of dryness in the field. A trip lasts 10 to 20 minutes, so one trip in the harshest air costs a few percent of an ant's water. The cost is inferred from the lab. **Unchecked** as a cause of death outside.

**Where the water comes from.**

- Gordon 2013, Gordon et al. 2013, Nova et al. 2022 and Gordon et al. 2023 all say the ants "obtain most of their water from metabolizing the fats in the seeds they eat", citing Lighton & Bartholomew 1988 and Lighton & Feener 1989 (2023 cites nothing; Friedman 2019 cites a general review of insect fat).
- Lighton & Bartholomew 1988, read in full, does not support it: "Metabolic water production compensated for less than 1.3% of total water loss." The same paper says that in the lab "workers drink readily", that ants given wet cotton were back to 98% of their mass in 90 minutes, and suggests that a drying ant "would return to the humid environment supplied by its underground nest".
- Lighton & Feener 1989 was read as an abstract only, so it may hold the support. No budget of water gained from seeds against water spent foraging was found anywhere.
- **Unchecked.** The guides say what the papers say and that the measurement was not found.

**What dry air does to foraging.**

- The effect of each returning forager on the rate of leaving rises with the dew point (94 trials, 17 colonies). The colony's foraging rate itself showed no relation to dew point. **Measured.** (Gordon, Dektar & Pinter-Wollman 2013)
- 35 of 93 colonies cut foraging by at least 20% on the driest days against the dampest, in most years; 22 never or rarely did. Humidity mattered in three years of five. There is no fixed threshold. **Measured.** (Gordon et al. 2023)
- Colonies made 27 to 266 fewer trips for each 1% fall in humidity (9 colonies). **Measured.** (Friedman et al. 2018)
- Humidity falls through a morning, from about 90% to 45% in the mornings studied. "When humidity drops, all foragers are less likely to leave the nest on their next trip." No ant was consistently the first to stop, and an ant's number of trips one day did not predict the next. **Measured.** (Nova et al. 2022)
- One ant's water matters: foragers given 0.2 µL of water made 1.18 times as many trips the next day (3,125 against 2,652 trips, 5 colonies), 1.03 times in the first third of the morning and 1.29 times after, and the more so the drier the air. **Measured.** (Friedman et al. 2019)
- Colonies with daughter colonies differed from those without on dry days and not on humid ones. On the two dry days, 57% and 65% of them foraged at a low rate and 19% and 8% not at all; of colonies without, 38% and 42% did not forage. How many days a colony foraged was unrelated to how long it lived. **Measured.** (Gordon 2013, with its 2017 addendum)

**What is built.** Nothing new for water in step ten. Dampness of the air still scales the chance of a meeting, which stands in for "each returning forager has a stronger effect on humid days". With foragers that go back down, that now changes how much the colony forages. Thirst as a state of each ant is not built; see `STEP10.md` for what it would take. **Decided 1 December (Ken): thirst is not to be built.** Too little is measured for it; the guides say that it was left out and why.

## What this changes in our design

- **Two kinds of patroller, not one.** Nest mound patrollers, then trail patrollers. The engine needs both, because removing either stops the day.
- **Scale.** Real trips are 5 m out and 13 minutes long, with an ant about 1 cm long. At true scale and true speed a child waits 13 minutes for one seed. The time scale is not optional.
- **Counts.** A real colony has about 600 foragers out. We will simulate fewer and say so. Rates per ant stay real.
- **The day has an end.** Heat and dryness stop foraging before noon. That gives the daily round a natural shape and gives humidity a job.
- **Homing is the weak spot.** The 3D prototype homes by path integration with drift. For this species that is a guess from other ants.

## What must hold in the engine (each becomes a test)

1. No forager leaves before a patroller has returned.
2. Take away the patrollers and no forager leaves that morning.
3. One seed per trip; nearly every trip ends with a seed.
4. No scent trail forms on scattered seeds.
5. A forager's next trip ends within about half a meter of its last find.
6. Double the seeds: trips get shorter, returns get faster, more foragers go out.
7. Stop the returns for 3 minutes: departures fall within a minute or two and recover. Stop them for 10: recovery is slow.
8. Mean trip time lands between 7 and 27 minutes at natural seed density.
9. Foraging stops when the ground is too hot.
10. An hour of ant time and an hour of colony time bring home about the same number of seeds.

## Not checked yet

Walking speed, measured directly. Homing in this species. The time slot in the Prabhakar rule. How many seeds a colony eats in a day. Brood timing. These last two belong to the brood fact sheet.

## Sources

- Beverly, McLendon, Nacu, Holmes & Gordon 2009. How site fidelity leads to individual differences in the foraging activity of harvester ants. *Behavioral Ecology* 20: 633. https://web.stanford.edu/~dmgordon/previous/Beverly_etal2009.pdf
- Davidson, Arauco-Aliaga, Crow, Gordon & Goldman 2016. Effect of interactions between harvester ants on forager decisions. *Frontiers in Ecology and Evolution* 4: 115. https://doi.org/10.3389/fevo.2016.00115 (read by a helper: first from the web page, then in full with its supplement)
- Friedman, Greene & Gordon 2019. The physiology of forager hydration and variation among harvester ant (*Pogonomyrmex barbatus*) colonies in collective foraging behavior. *Scientific Reports* 9: 5126. https://doi.org/10.1038/s41598-019-41586-3 (read by a helper, with its data)
- Friedman et al. 2018. The role of dopamine in the collective regulation of foraging in harvester ants. *iScience* 8: 283. https://doi.org/10.1016/j.isci.2018.09.001 (main text read by a helper)
- Gordon 1987. Group-level dynamics in harvester ants: young colonies and the role of patrolling. *Animal Behaviour* 35: 833. (read by a helper)
- Gordon 2002. The regulation of foraging activity in red harvester ant colonies. *American Naturalist* 159(5). https://web.stanford.edu/~dmgordon/old2/gordon2002.pdf
- Gordon 2013. The rewards of restraint in the collective regulation of foraging by harvester ant colonies. *Nature* 498: 91. https://doi.org/10.1038/nature12137 (read by a helper, with its 2017 addendum)
- Gordon 2024. The life history of harvester ant colonies. https://bibbase.org/network/publication/gordon-thelifehistoryofharvesterantcolonies-2024
- Gordon 2025. Nest entrance architecture and the regulation of foraging activity in desert harvester ants. *Ecology and Evolution* 15: e72122. https://pmc.ncbi.nlm.nih.gov/articles/PMC12413562
- Gordon, Dektar & Pinter-Wollman 2013. Harvester ant colony variation in foraging activity and response to humidity. *PLOS ONE* 8: e63363. https://pmc.ncbi.nlm.nih.gov/articles/PMC3662670
- Gordon et al. 2011. Colony variation in the collective regulation of foraging by harvester ants. *Behavioral Ecology*. https://pmc.ncbi.nlm.nih.gov/articles/PMC3071749
- Gordon & Hölldobler 1987. Worker longevity in harvester ants. *Psyche* 94: 341. https://core.ac.uk/download/194599137.pdf
- Gordon, Steiner, Das & Walker 2023. Harvester ant colonies differ in collective behavioural plasticity to regulate water loss. *Royal Society Open Science* 10: 230726. https://par.nsf.gov/servlets/purl/10486712
- Gordon 1991. Behavioral flexibility and the foraging ecology of seed-eating ants. *American Naturalist* 138: 379. https://web.stanford.edu/~dmgordon/previous/Gordon1991Foraging.pdf (a scan; read by a helper by OCR)
- Gordon 1993. The spatial scale of seed collection by harvester ants. *Oecologia* 95: 479. https://web.stanford.edu/~dmgordon/previous/Gordon1993.pdf (read by a helper from the scan's text)
- Gordon 1983. The relation of recruitment rate to activity rhythms in the harvester ant, *Pogonomyrmex barbatus*. *Journal of the Kansas Entomological Society* 56: 277. (read by a helper, which did not record where its copy came from; the title is given from memory and is to be checked)
- Davidson 1977. Foraging ecology and community organization in desert seed-eating ants. *Ecology* 58: 725. https://collections.lib.utah.edu/dl_files/85/35/8535df39e69958c5e4739023ac1eda782da93f2f.pdf (read by a helper)
- Price & Reichman 1987. Distribution of seeds in Sonoran Desert soils: implications for heteromyid rodent foraging. *Ecology* 68: 1797. https://www.jstor.org/stable/1939871 (abstract only)
- Nelson & Chew 1977. *American Midland Naturalist* 97: 300. https://www.jstor.org/stable/2425096 (abstract only). Price & Joyner 1997. *Ecology* 78: 764. https://www.jstor.org/stable/2266056 (abstract only)
- Gordon 1995. The development of an ant colony's foraging range. *Animal Behaviour* 49: 649. https://web.stanford.edu/~dmgordon/previous/Gordon1995.pdf (the passages on trails read by a helper)
- Gordon & Kulig 1996. Founding, foraging, and fighting: colony size and the spatial distribution of harvester ant nests. *Ecology* 77: 2393. https://web.stanford.edu/~dmgordon/previous/GordonKulig1996.pdf (abstract, methods, tables 3 and 5, and the passages on encounters read by a helper)
- Greene & Gordon 2007. How patrollers set foraging direction in harvester ants. *American Naturalist* 170(6). https://web.stanford.edu/~dmgordon/previous/Greene_Gordon2007_AmNat.pdf (read in full by a helper for step eleven)
- Greene & Gordon 2007b. Interaction rate informs harvester ant task decisions. *Behavioral Ecology* 18: 451. https://web.stanford.edu/~dmgordon/previous/Greene_Gordon2007.pdf (read in full)
- Lighton & Bartholomew 1988. Standard energy metabolism of a desert harvester ant, *Pogonomyrmex rugosus*: effects of temperature, body mass, group size, and humidity. *PNAS* 85: 4765. https://doi.org/10.1073/pnas.85.13.4765 (read by a helper)
- Lighton & Feener 1989. Water-loss rate and cuticular permeability in foragers of the desert ant *Pogonomyrmex rugosus*. *Physiological Zoology* 62: 1232. (abstract only)
- Nova, Pagliara & Gordon 2022. Individual variation does not regulate foraging response to humidity in harvester ant colonies. *Frontiers in Ecology and Evolution* 9: 756204. https://par.nsf.gov/servlets/purl/10389247
- Pagliara, Gordon & Leonard 2018. Regulation of harvester ant foraging as a closed-loop excitable system. *PLOS Computational Biology* 14: e1006200. https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1006200 (read in part by a helper)
- Pless et al. 2015. Interactions increase forager availability and activity in harvester ants. *PLoS ONE* 10: e0141971. https://doi.org/10.1371/journal.pone.0141971 (read by a helper)
- Pinter-Wollman et al. 2013. Harvester ants use interactions to regulate forager activation and availability. *Animal Behavior*. https://pmc.ncbi.nlm.nih.gov/articles/PMC3767282
- Prabhakar, Dektar & Gordon 2012. The regulation of ant colony foraging activity without spatial information. *PLOS Computational Biology* 8: e1002670. https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1002670
- Roeder, Paraskevopoulos & Roeder 2022. Thermal tolerance regulates foraging behavior of ants. *Ecological Entomology*. https://doi.org/10.1111/een.13118
- Schafer et al. 2006. Forager activation and food availability in harvester ants. *Animal Behavior*. https://www.sciencedirect.com/science/article/abs/pii/S0003347206000200
- Wu 1989. Home range orientation of the harvester ant *Pogonomyrmex barbatus*. *Bulletin of the Institute of Zoology, Academia Sinica* 28: 87. https://zoolstud.sinica.edu.tw/Journals/28.2/87.pdf
