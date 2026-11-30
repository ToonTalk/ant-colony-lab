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
2. **Trail patrollers follow.** The earliest make zigzag trips of 5 to 10 minutes around the mound. Later ones go out along the foraging directions on trips of about 20 minutes, and settle on a few directions for the day. (Gordon 2002)
3. **Foragers come out only when patrollers return safely.** Patrollers return at about one every 10 seconds. A forager recognizes a patroller by smell during a brief touch of antennae. The return of 10 to 30 patrollers can release hundreds of foragers. (Greene & Gordon 2007; Gordon 2025)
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
| Site fidelity | next trip goes to within about 0.5 m of the last find (median 0.34 m) | measured | Beverly et al. 2009 |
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

**What does not fit together.** Pinter-Wollman et al. 2013, as I read it earlier, gives a waiting forager 0.7 to 2.7 contacts a second. Davidson's fitted rules use one every 4 to 12 seconds. I have not found out whether they count different things (all contacts, against contacts with returning foragers only). **Unchecked.**

**What is built** (step nine, `STEP9.md`). A waiting forager goes out when it has had two meetings within 20 seconds with ants coming in from outside. More than one, close together: derived from the beads. Two, and 20 seconds: the smallest number and a time that fit them, so guesses within those limits. Three things in the papers are not in the engine: chance in the rule, going back down for want of meetings, and a spell after a meeting when another does not count.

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
- Davidson, Arauco-Aliaga, Crow, Gordon & Goldman 2016. Effect of interactions between harvester ants on forager decisions. *Frontiers in Ecology and Evolution* 4: 115. https://doi.org/10.3389/fevo.2016.00115 (read by a helper from the web page)
- Gordon 2002. The regulation of foraging activity in red harvester ant colonies. *American Naturalist* 159(5). https://web.stanford.edu/~dmgordon/old2/gordon2002.pdf
- Gordon 2024. The life history of harvester ant colonies. https://bibbase.org/network/publication/gordon-thelifehistoryofharvesterantcolonies-2024
- Gordon 2025. Nest entrance architecture and the regulation of foraging activity in desert harvester ants. *Ecology and Evolution* 15: e72122. https://pmc.ncbi.nlm.nih.gov/articles/PMC12413562
- Gordon, Dektar & Pinter-Wollman 2013. Harvester ant colony variation in foraging activity and response to humidity. *PLOS ONE* 8: e63363. https://pmc.ncbi.nlm.nih.gov/articles/PMC3662670
- Gordon et al. 2011. Colony variation in the collective regulation of foraging by harvester ants. *Behavioral Ecology*. https://pmc.ncbi.nlm.nih.gov/articles/PMC3071749
- Gordon & Hölldobler 1987. Worker longevity in harvester ants. *Psyche* 94: 341. https://core.ac.uk/download/194599137.pdf
- Gordon, Steiner, Das & Walker 2023. Harvester ant colonies differ in collective behavioural plasticity to regulate water loss. *Royal Society Open Science* 10: 230726. https://par.nsf.gov/servlets/purl/10486712
- Greene & Gordon 2007. How patrollers set foraging direction in harvester ants. *American Naturalist* 170(6). https://web.stanford.edu/~dmgordon/previous/Greene_Gordon2007_AmNat.pdf
- Greene & Gordon 2007b. Interaction rate informs harvester ant task decisions. *Behavioral Ecology* 18: 451. https://web.stanford.edu/~dmgordon/previous/Greene_Gordon2007.pdf (read in full)
- Nova, Pagliara & Gordon 2022. Individual variation does not regulate foraging response to humidity in harvester ant colonies. *Frontiers in Ecology and Evolution* 9: 756204. https://par.nsf.gov/servlets/purl/10389247
- Pagliara, Gordon & Leonard 2018. Regulation of harvester ant foraging as a closed-loop excitable system. *PLOS Computational Biology* 14: e1006200. https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1006200 (read in part by a helper)
- Pinter-Wollman et al. 2013. Harvester ants use interactions to regulate forager activation and availability. *Animal Behavior*. https://pmc.ncbi.nlm.nih.gov/articles/PMC3767282
- Prabhakar, Dektar & Gordon 2012. The regulation of ant colony foraging activity without spatial information. *PLOS Computational Biology* 8: e1002670. https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1002670
- Roeder, Paraskevopoulos & Roeder 2022. Thermal tolerance regulates foraging behavior of ants. *Ecological Entomology*. https://doi.org/10.1111/een.13118
- Schafer et al. 2006. Forager activation and food availability in harvester ants. *Animal Behavior*. https://www.sciencedirect.com/science/article/abs/pii/S0003347206000200
- Wu 1989. Home range orientation of the harvester ant *Pogonomyrmex barbatus*. *Bulletin of the Institute of Zoology, Academia Sinica* 28: 87. https://zoolstud.sinica.edu.tw/Journals/28.2/87.pdf
