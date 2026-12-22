/* Harvester ant engine: the red harvester ant, Pogonomyrmex barbatus, foraging and patrolling.
 * No page needed. tools/build.py puts this file into the page; tests/harvester.mjs runs it in Node.
 * Units: meters, seconds, radians. The nest entrance is at (0, 0); y points north.
 *
 * Every number the engine uses comes from FACTS below, which says where it came from and how sure we are:
 *   measured   a number from a paper that was read (see merge/FACTS-foraging.md)
 *   derived    arithmetic from measured numbers, or a number fitted so that a measured one comes out
 *   unchecked  not found in the literature yet. Do not call it accurate.
 * The page's settings panel and Aunt Hillary's knowledge read the same table.
 *
 * Two clocks. Ant time (step) walks every ant. Colony time (stepColony) keeps every ant but treats a trip
 * as a length of time, and sends foragers out by the published rate rule (Prabhakar et al. 2012).
 */
const Harvester = (() => {
  "use strict";

  const SOURCES = {
    das2025: { cite: "Das & Gordon 2025", title: "The timing of rubbish removal in the red harvester ant Pogonomyrmex barbatus. Insectes Sociaux 73: 137", link: "https://doi.org/10.1007/s00040-025-01055-9" },
    gordon1986: { cite: "Gordon 1986", title: "The dynamics of the daily round of the harvester ant colony. Animal Behaviour 34: 1402", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1986.pdf" },
    gordonTalk2003: { cite: "Gordon 2003, TED talk", title: "The emergent genius of ant colonies. A talk given at TED in 2003", link: "https://www.ted.com/talks/deborah_gordon_the_emergent_genius_of_ant_colonies" },
    greene2003: { cite: "Greene & Gordon 2003", title: "Cuticular hydrocarbons inform task decisions. Nature 423: 32", link: "https://web.stanford.edu/~dmgordon/previous/greeneandgordon2003.pdf" },
    pinterWollman2011: { cite: "Pinter-Wollman et al. 2011", title: "The effect of individual variation on the structure and function of interaction networks in harvester ants. Journal of the Royal Society Interface 8: 1562", link: "https://doi.org/10.1098/rsif.2011.0059" },
    gordon1987: { cite: "Gordon 1987", title: "Group-level dynamics in harvester ants: young colonies and the role of patrolling. Animal Behaviour 35: 833", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1987.pdf" },
    gordon1989: { cite: "Gordon 1989", title: "Dynamics of task switching in harvester ants. Animal Behaviour 38: 194", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1989DynamicsHQ.pdf" },
    gordonMehdiabadi1999: { cite: "Gordon & Mehdiabadi 1999", title: "Encounter rate and task allocation in harvester ants. Behavioral Ecology and Sociobiology 45: 370", link: "https://web.stanford.edu/~dmgordon/previous/GordonMehdiabadi1999.pdf" },
    wagner1998: { cite: "Wagner et al. 1998", title: "Task-related differences in the cuticular hydrocarbon composition of harvester ants, Pogonomyrmex barbatus. Journal of Chemical Ecology 24: 2021", link: "https://web.stanford.edu/~dmgordon/previous/WagnerGordon1998.pdf" },
    beverly2009: { cite: "Beverly et al. 2009", title: "How site fidelity leads to individual differences in the foraging activity of harvester ants. Behavioral Ecology 20: 633", link: "https://web.stanford.edu/~dmgordon/previous/Beverly_etal2009.pdf" },
    gordon2002: { cite: "Gordon 2002", title: "The regulation of foraging activity in red harvester ant colonies. American Naturalist 159(5)", link: "https://web.stanford.edu/~dmgordon/old2/gordon2002.pdf" },
    gordon2011: { cite: "Gordon et al. 2011", title: "Colony variation in the collective regulation of foraging by harvester ants. Behavioral Ecology", link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3071749" },
    gordon2013: { cite: "Gordon et al. 2013", title: "Harvester ant colony variation in foraging activity and response to humidity. PLOS ONE 8: e63363", link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3662670" },
    gordon2023: { cite: "Gordon et al. 2023", title: "Harvester ant colonies differ in collective behavioural plasticity to regulate water loss. Royal Society Open Science 10: 230726", link: "https://par.nsf.gov/servlets/purl/10486712" },
    gordon2024: { cite: "Gordon 2024", title: "The life history of harvester ant colonies", link: "https://bibbase.org/network/publication/gordon-thelifehistoryofharvesterantcolonies-2024" },
    gordon2025: { cite: "Gordon 2025", title: "Nest entrance architecture and the regulation of foraging activity in desert harvester ants. Ecology and Evolution 15: e72122", link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12413562" },
    gordonHolldobler1987: { cite: "Gordon & Hölldobler 1987", title: "Worker longevity in harvester ants. Psyche 94: 341", link: "https://core.ac.uk/download/194599137.pdf" },
    pless2015: { cite: "Pless et al. 2015", title: "Interactions increase forager availability and activity in harvester ants. PLoS ONE 10: e0141971", link: "https://doi.org/10.1371/journal.pone.0141971" },
    friedman2019: { cite: "Friedman et al. 2019", title: "The physiology of forager hydration and variation among harvester ant (Pogonomyrmex barbatus) colonies in collective foraging behavior. Scientific Reports 9: 5126", link: "https://doi.org/10.1038/s41598-019-41586-3" },
    gordonRestraint2013: { cite: "Gordon 2013", title: "The rewards of restraint in the collective regulation of foraging by harvester ant colonies. Nature 498: 91", link: "https://doi.org/10.1038/nature12137" },
    lighton1988: { cite: "Lighton & Bartholomew 1988", title: "Standard energy metabolism of a desert harvester ant, Pogonomyrmex rugosus: effects of temperature, body mass, group size, and humidity. PNAS 85: 4765", link: "https://doi.org/10.1073/pnas.85.13.4765" },
    davidson2016: { cite: "Davidson et al. 2016", title: "Effect of interactions between harvester ants on forager decisions. Frontiers in Ecology and Evolution 4: 115", link: "https://doi.org/10.3389/fevo.2016.00115" },
    greeneRate2007: { cite: "Greene & Gordon 2007b", title: "Interaction rate informs harvester ant task decisions. Behavioral Ecology 18: 451", link: "https://web.stanford.edu/~dmgordon/previous/Greene_Gordon2007.pdf" },
    greene2007: { cite: "Greene & Gordon 2007", title: "How patrollers set foraging direction in harvester ants. American Naturalist 170(6)", link: "https://web.stanford.edu/~dmgordon/previous/Greene_Gordon2007_AmNat.pdf" },
    gordon1995: { cite: "Gordon 1995", title: "The development of an ant colony's foraging range. Animal Behaviour 49: 649", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1995.pdf" },
    gordonKulig1996: { cite: "Gordon & Kulig 1996", title: "Founding, foraging, and fighting: colony size and the spatial distribution of harvester ant nests. Ecology 77: 2393", link: "https://web.stanford.edu/~dmgordon/previous/GordonKulig1996.pdf" },
    gordon1991: { cite: "Gordon 1991", title: "Behavioral flexibility and the foraging ecology of seed-eating ants. American Naturalist 138: 379", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1991Foraging.pdf" },
    gordon1993: { cite: "Gordon 1993", title: "The spatial scale of seed collection by harvester ants. Oecologia 95: 479", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1993.pdf" },
    gordon1992: { cite: "Gordon 1992", title: "How colony growth affects forager intrusion between neighboring harvester ant colonies. Behavioral Ecology and Sociobiology 31: 417", link: "https://web.stanford.edu/~dmgordon/previous/Gordon1992Growth.pdf" },
    sturgis2011: { cite: "Sturgis et al. 2011", title: "Hydrocarbons on harvester ant (Pogonomyrmex barbatus) middens guide foragers to the nest. Journal of Chemical Ecology", link: "https://doi.org/10.1007/s10886-011-9947-y" },
    wildermuth1931: { cite: "Wildermuth & Davis 1931", title: "The red harvester ant and how to subdue it. USDA Farmers' Bulletin 1668", link: "https://archive.org/details/redharvesteranth00wild" },
    johnson1998: { cite: "Johnson 1998", title: "Foundress survival and brood production in the desert seed-harvester ants Pogonomyrmex rugosus and P. barbatus. Insectes Sociaux 45: 255", link: "https://doi.org/10.1007/s000400050086" },
    price1987: { cite: "Price & Reichman 1987", title: "Distribution of seeds in Sonoran Desert soils: implications for heteromyid rodent foraging. Ecology 68: 1797", link: "https://www.jstor.org/stable/1939871" },
    nova2022: { cite: "Nova et al. 2022", title: "Individual variation does not regulate foraging response to humidity in harvester ant colonies. Frontiers in Ecology and Evolution 9: 756204", link: "https://par.nsf.gov/servlets/purl/10389247" },
    pinter2013: { cite: "Pinter-Wollman et al. 2013", title: "Harvester ants use interactions to regulate forager activation and availability. Animal Behaviour", link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3767282" },
    prabhakar2012: { cite: "Prabhakar et al. 2012", title: "The regulation of ant colony foraging activity without spatial information. PLOS Computational Biology 8: e1002670", link: "https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1002670" },
    roeder2022: { cite: "Roeder et al. 2022", title: "Thermal tolerance regulates foraging behavior of ants. Ecological Entomology", link: "https://doi.org/10.1111/een.13118" },
    schafer2006: { cite: "Schafer et al. 2006", title: "Forager activation and food availability in harvester ants. Animal Behaviour", link: "https://www.sciencedirect.com/science/article/abs/pii/S0003347206000200" },
    wu1989: { cite: "Wu 1989", title: "Home range orientation of the harvester ant Pogonomyrmex barbatus. Bulletin of the Institute of Zoology, Academia Sinica 28: 87", link: "https://zoolstud.sinica.edu.tw/Journals/28.2/87.pdf" },
  };

  // id, value, unit, grade, says (plain words), sources. `set` marks a number the engine uses as a setting;
  // `lab` marks one the page lets you change, with its range.
  const M = "measured", D = "derived", U = "unchecked";
  const FACTS = [
    // ---- the colony: knowledge for the guide ----
    { id: "workers", value: 10000, unit: "ants", grade: M, says: "A grown colony has about 10,000 workers, reached at 5 years old; about 2,000 at 2 years.", sources: ["gordon2025"] },
    { id: "colonyLife", value: [20, 30], unit: "years", grade: M, says: "A colony lives 20 to 30 years, as long as its one queen.", sources: ["gordon2025", "gordon2024"] },
    { id: "workerLife", value: 1, unit: "years", grade: M, says: "A worker lives about a year. Ants working outside were seen for at most 33 days after they were marked.", sources: ["nova2022", "gordonHolldobler1987"] },
    { id: "foragersOut", value: 600, unit: "ants", grade: M, says: "About 600 foragers are out at once.", sources: ["schafer2006"] },
    { id: "tripsPerMorning", value: 5000, unit: "trips", grade: M, says: "A large colony makes more than 5,000 foraging trips in one morning.", sources: ["gordon2025"] },
    { id: "storeMonths", value: [9, 12], unit: "months", grade: M, says: "The seed store lasts at least 9 to 12 months.", sources: ["gordon2025"] },
    { id: "noTrails", value: true, unit: "", grade: M, says: "In ordinary foraging there are no scent trails to food. Seeds lie scattered by wind and flooding, and one ant carries one seed.", sources: ["gordon2011", "prabhakar2012"] },
    { id: "seedMix", value: true, unit: "", grade: M, says: "The seeds a colony brings home in summer do not match the plants growing round its nest. In about 15,000 loads taken from the foragers of 31 colonies, the plants near a nest did not tell what its ants collected, and the commonest seed had been shed ten months before. So the seeds are taken to have been spread by wind and flooding; nobody has followed a seed to see. One or two kinds of seed make up most of a summer's loads, and which kinds changes from year to year.", sources: ["gordon1993"] },
    { id: "seedPattern", value: true, unit: "", grade: U, says: "How seeds lie on the ground where these colonies live has never been measured: not how many to a square meter, nor whether they lie evenly, at random or in patches. From what colonies bring home, the ground differs over tens of meters more than between the directions round one nest. In another desert, seeds counted in the top of the soil lay in patches about 12 cm across, with many samples holding none (read as a summary only). On this page three fifths of the seeds lie at random and two fifths in richer patches about a meter across. That is a guess, and so is the number of seeds, which was fitted to how long a real search takes.", sources: ["gordon1993", "price1987"] },
    { id: "termites", value: true, unit: "", grade: M, says: "Not every load is a seed. About 1 forager in 25 that comes home with something is carrying a termite, and about 1 in 8 on the day after rain. On this page every load is a seed.", sources: ["gordon1993"] },
    { id: "lateFood", value: true, unit: "", grade: M, says: "Food put out after the patrollers have finished is ignored: foragers walk right over a pile of seeds. Food put out early, where patrollers find it, is taken, and a colony may leave its usual direction for it. On this page foragers find a pile at any hour, and it is the foragers that lay the trail to it.", sources: ["gordon1991", "beverly2009"] },
    { id: "tripsEndWithFood", value: 115 / 116, unit: "share", grade: M, says: "Nearly every trip ends with a seed: 115 of 116 that were followed.", sources: ["beverly2009"] },
    { id: "tripMinutes", value: 13.1, unit: "min", grade: M, says: "A foraging trip lasts 13 minutes on average (median 9.6, from 1.5 to 47). Colony averages run from 7 to 27 minutes.", sources: ["beverly2009", "gordon2002"] },
    { id: "searchShare", value: 0.56, unit: "share", grade: M, says: "A forager spends over half its trip (56%) searching. How long a trip takes depends on the search, not the distance.", sources: ["beverly2009"] },
    { id: "siteFidelity", value: 0.34, unit: "m", grade: M, says: "A forager goes back to about the same place trip after trip. For each of 25 foragers followed for 3 to 5 trips, the places it ended were on average 0.47 m from their own center (median 0.34 m). Places shuffled among the ants were never less than 3.7 m from theirs.", sources: ["beverly2009"] },
    { id: "tripsPerForager", value: [1, 25], unit: "trips a day", grade: M, says: "A forager makes 1 to 25 trips in a day. Most make a few and a few make many.", sources: ["beverly2009"] },
    { id: "nestMinutes", value: [1, 2], unit: "min", grade: M, says: "A forager spends 1 to 2 minutes in the nest between trips, and drops its seed in the entrance chamber.", sources: ["gordon2025"] },
    { id: "patrollersFirst", value: true, unit: "", grade: M, says: "Patrollers come out first, soon after sunrise. Foragers come out only when patrollers return safely. If the patrollers are taken away, foraging does not start.", sources: ["gordon2002", "greene2007"] },
    { id: "returnsSetTheRate", value: true, unit: "", grade: M, says: "A forager waiting in the entrance chamber leaves after it meets foragers coming back with seeds. More food means quicker trips, more ants coming back, and so more going out. No ant is in charge.", sources: ["pinter2013", "gordon2011"] },
    { id: "heatShortensTrips", value: true, unit: "", grade: M, says: "As the ground warms toward the limit, trips get shorter in time, not longer in distance. (Read from the paper's summary only.)", sources: ["roeder2022"] },
    { id: "bothSmells", value: true, unit: "", grade: M, says: "A waiting forager needs both the smell of a forager and the smell of a seed. Either alone does nothing.", sources: ["pinter2013"] },
    // nest maintenance, rubbish and the midden (merge/FACTS-tasks.md)
    { id: "fourTasks", value: true, unit: "", grade: M, says: "Four tasks are seen outside the nest: foraging, patrolling, nest maintenance and midden work. In colonies five years old or more, each is done by its own group of ants.", sources: ["gordon1989"] },
    { id: "interiorWorkers", value: true, unit: "", grade: M, says: "Most of the colony never works outside. Those ants stay in the lower nest, caring for the brood, storing food and keeping up the nest. This page does not show them yet.", sources: ["gordon1989"] },
    { id: "queen", value: true, unit: "", grade: M, says: "A colony has one queen. She is the color of her workers and has no wings: she shed them after her mating flight. She is a little bigger than a worker, with a higher thorax, which held the muscles she flew with, and a larger gaster.", sources: ["wildermuth1931"] },
    { id: "queenLife", value: [20, 30], unit: "years", grade: D, says: "A colony lives as long as its queen does: 20 to 30 years. Nobody has watched one queen for that long. It is worked out from colonies counted every year since 1985, which do not seem to take a new queen.", sources: ["gordon1991"] },
    { id: "queenWhere", value: true, unit: "", grade: M, says: "When nests were dug up, the queen was near the bottom, a meter and a half to two meters down, with the eggs and the smallest larvae and with workers, some of them new. Where she is on an ordinary day, and whether she keeps to one chamber, is not known. In the picture of the nest her room is a still picture: this page works none of it out.", sources: ["gordon1992", "gordon2025"] },
    { id: "young", value: true, unit: "", grade: M, says: "The young go through three ages. Eggs are milky white capsules about half a millimeter long, kept in clusters. Larvae are cream-colored grubs with no legs, shaped like a crookneck squash with a very small head, up to about 6 mm. Pupae are the size and shape of the ant to come, pale cream, with legs and antennae folded under, and spin no cocoon.", sources: ["wildermuth1931"] },
    { id: "youngTime", value: 6, unit: "weeks", grade: M, says: "From egg to worker takes about six weeks.", sources: ["gordon1991", "johnson1998"] },
    { id: "youngCount", value: 2000, unit: "young", grade: M, says: "A large colony in midsummer has about 2,000 young.", sources: ["gordonKulig1996"] },
    { id: "youngMoved", value: true, unit: "", grade: M, says: "A new worker is pale for its first two or three days. When nests were dug up, the larger larvae and the pupae were packed into chambers apart from the queen, with new workers. On warm late mornings larvae and pupae are carried up to chambers under the edge of the mound, and down again.", sources: ["gordon2025"] },
    { id: "seedsDown", value: true, unit: "", grade: M, says: "A forager drops its seed in the entrance chamber and goes out again. Other ants, coming up from below, pick the seeds up; sometimes one takes a seed from a forager's jaws. Chambers beside the entrance chamber often hold a pile of seeds to go down, and there are still seeds there when the morning's foraging ends. How many seeds wait there, for how long, and how many ants carry them down has not been measured, so in the picture of the nest the heap grows by one with each seed brought in and shrinks by half each hour, which is a guess. In another harvester ant, seeds an hour old were already partly in deeper chambers, and most were in the deep store within a day.", sources: ["gordon2025"] },
    { id: "maintWhat", value: true, unit: "", grade: M, says: "A nest maintenance worker comes out of the entrance carrying soil or rubbish, puts it down on the mound and goes straight back in. Most of its work is inside the nest: repairing chambers and plastering their walls with moist soil.", sources: ["gordon1986", "wagner1998"] },
    { id: "maintBursts", value: 2, unit: "a day", grade: M, says: "Nest maintenance outside comes in two bursts a day: one before foraging begins, and one at the end of the morning as foraging falls away.", sources: ["das2025"] },
    { id: "rubbishWhat", value: true, unit: "", grade: M, says: "The rubbish is mostly seed husks. Nest maintenance workers put it on the midden, a refuse pile on the nest mound, which also holds dead ants and bits of rock and soil.", sources: ["das2025", "gordonMehdiabadi1999"] },
    { id: "rubbishFast", value: [0.63, 0.8], unit: "share", grade: M, says: "Most food rubbish leaves the nest the day it comes in: 63% the same day and 80% by the end of the next, in a dry year. About a fifth was not seen to come out at all.", sources: ["das2025"] },
    { id: "shortTrips", value: 120, unit: "s", grade: M, says: "Except for foragers, most trips outside the nest last under two minutes.", sources: ["gordon1989"] },
    { id: "towardForaging", value: true, unit: "", grade: M, says: "Nest maintenance workers are the youngest of the ants that work outside, and foragers the oldest. A nest maintenance worker may become a forager or a patroller when more are needed; a forager does not go back.", sources: ["das2025", "gordon1989"] },
    { id: "switchFood", value: true, unit: "", grade: M, says: "When piles of seed were put out early in the morning and kept topped up, ants that had been patrolling, doing nest maintenance or working on the midden joined in carrying the food home. Ants marked as foragers were not seen to take up any other task.", sources: ["gordon1989"] },
    { id: "smellByTask", value: true, unit: "", grade: M, says: "Foragers and patrollers have more of one kind of wax on their skins than nest maintenance workers do, from being out in the heat and dry air. So an ant can tell by touch whether another works out in the open or mostly inside. Foragers and patrollers do not differ from each other.", sources: ["wagner1998", "greene2003"] },
    { id: "meetingNet", value: true, unit: "", grade: M, says: "In two laboratory colonies filmed for five minutes in the entrance chamber, a meeting was counted whenever one ant's antennae touched another ant. Meetings were bunched at the way down into the nest, and a few ants had many more meetings than the rest. Who meets whom makes a network, and a few well-connected ants let news spread faster.", sources: ["pinterWollman2011"] },
    { id: "sinkAndSource", value: true, unit: "", grade: M, says: "Gordon's own summary: foraging acts as a sink and the ants inside the nest as a source. When more nest maintenance is needed nobody switches back to it; the extra workers come up from inside.", sources: ["gordon1989", "gordonTalk2003"] },
    { id: "newFromInside", value: true, unit: "", grade: M, says: "New nest maintenance workers come up from among the ants inside the nest, probably younger ones. Once out, they too will patrol or forage if more are wanted.", sources: ["gordon1989"] },
    { id: "youngColonies", value: true, unit: "", grade: M, says: "In colonies about two years old, nest maintenance workers were more likely to be seen foraging than doing nest maintenance, even with nothing changed. This page shows only a grown colony.", sources: ["gordon1989"] },
    { id: "meetingsAreTheSignal", value: true, unit: "", grade: M, says: "An ant can tell another's task by touch, from the wax on its skin, and how often it meets ants of one task changes what it does. Nobody has measured how many meetings it takes.", sources: ["wagner1998", "gordonMehdiabadi1999"] },
    { id: "debrisCleared", value: 60, unit: "min", grade: M, says: "When 100 to 300 toothpicks were put by the nest entrance, nest maintenance workers carried them all to the edge of the mound within about an hour, and then left them alone. More ants did nest maintenance and patrolling that morning, and fewer foraged.", sources: ["gordon1986"] },
    { id: "debrisWho", value: true, unit: "", grade: M, says: "Nobody from another task joined in clearing the toothpicks. The extra workers came up from inside the nest. No forager switched: the foragers stayed in.", sources: ["gordon1989"] },
    { id: "intrudersChased", value: 60, unit: "min", grade: M, says: "Ants of another species put on the mound as the patrollers came out circled about, were chased by the harvester ants, and were always gone within the hour. More ants patrolled that morning and fewer foraged. Nest maintenance workers turned to patrolling; foragers did not.", sources: ["gordon1987", "gordon1989"] },
    { id: "floodFirst", value: [0.32, 0.71], unit: "share", grade: M, says: "In a wet summer, when floods washed silt into the nest entrances, only 32% of a day's rubbish went out the same day and 71% by the end of the next. Clearing the soil seems to come first. When rain floods a nest, more ants do nest maintenance.", sources: ["das2025", "wagner1998"] },

    { id: "beadRates", value: true, unit: "", grade: M, says: "With the patrollers taken away, ten glass beads carrying the smell of patrollers were dropped into the nest. One every 10 seconds started the most foraging. One every 45 seconds, or every 3 minutes, started little. One a second started less than one every 10 seconds. Left alone, a colony's foragers came out once patrollers were coming back about one every 15 seconds.", sources: ["greeneRate2007"] },
    { id: "oneAntsDecision", value: true, unit: "", grade: M, says: "Filmed in the entrance chamber of four colonies, foragers that went out had met returning foragers at a higher rate than those that went back down (clearly so in three of the four). Some went out having met none on film. The authors fitted a rule in which each meeting pushes an ant toward leaving, with a good deal of chance in it; they say other rules might fit as well.", sources: ["davidson2016"] },
    { id: "wentBackDown", value: true, unit: "", grade: M, says: "Of the ants that came up into the entrance chamber, about a third went back down without going out: 34% in one study, and 32%, 56%, 11% and 38% in the four colonies of another. Those that went out had stayed about 8 seconds and those that went back down about 16. Most did one or the other within 20 seconds.", sources: ["pless2015", "davidson2016"] },
    { id: "waterLoss", value: true, unit: "", grade: D, says: "A forager loses water to the air while it is out. Kept in hot dry air in the lab (about 41 °C, 6 to 21% humidity), foragers of this species lost about 1 milligram of water an hour, from a body of about 15 milligrams that is two thirds water. On average they could no longer turn themselves over after 5.7 hours and were dead after 6.5. Worked out from the paper's data. Nobody has reported foragers dying this way in the field: a trip lasts minutes, not hours.", sources: ["friedman2019"] },
    { id: "waterTrips", value: true, unit: "", grade: M, says: "Foragers given a small drop of water made 1.18 times as many trips the next day as their nestmates (5 colonies). The difference came in the later two thirds of the morning (1.29 times), not the first third, and was larger on drier days. When the air dries, every forager becomes less likely to go out again; no forager was found to be the one that always stops first.", sources: ["friedman2019", "nova2022"] },
    { id: "waterSource", value: true, unit: "", grade: U, says: "Where a colony's water comes from. Several of the papers used here say that the ants get most of their water from the fats in the seeds they eat. No measurement of that was found. The one study cited for it that could be read, of a sister species resting in the lab, found that water made from food replaced about 1% of the water lost, and that the ants drank when given water. So how a colony gets its water is not settled here.", sources: ["gordonRestraint2013", "lighton1988"] },
    { id: "dryDays", value: true, unit: "", grade: M, says: "Colonies differ in what they do on dry days, year after year. Of 93 colonies, 38% cut foraging by at least a fifth on the driest days compared with the dampest, and 24% never or rarely did. On two dry days, colonies that had founded daughter colonies were mostly foraging at a low rate, and colonies that had founded none were more often not foraging at all.", sources: ["gordon2023", "gordonRestraint2013"] },

    // ---- settings the engine uses ----
    { id: "foragers", value: 120, unit: "ants", grade: D, set: true, lab: { times: 5, min: 100, max: 800, whole: true, name: "Foragers at the start", short: "Foragers", values: "150, 300, 600, 800" },
      says: "About 600 foragers. The engine counts them in fives, as 120: with one ant drawn for five, 120 are drawn, and with every ant shown, all 600.", sources: ["schafer2006"] },
    { id: "standIn", value: 5, unit: "real ants per ant shown", grade: D, set: true, lab: { min: 1, max: 5, whole: true, name: "Real ants that each ant shown stands for (1 = every ant is shown)", short: "Real ants per ant shown", values: "5, 1" },
      says: "How many real ants one ant on the screen stands for. At 5, about 140 ants are shown; at 1, about 700, one for each of the ants that work outside. Every count on this page that was set for the smaller colony (foragers, patrollers, loads of soil, how many extra workers) is scaled up to match. When an ant shown comes into the nest, the others it stands for are taken to follow it in over the next little while, unseen, so that a waiting ant has its meetings one at a time, as in a real colony.", sources: ["schafer2006"] },
    { id: "leaveRule", value: "meetings", unit: "", grade: U, set: true, lab: { options: ["meetings", "rate"], name: "What sends a waiting forager out", short: "What sends a forager out", values: "meetings, rate" },
      says: "Two rules for when a waiting forager leaves. Meetings is a rule about one ant: it goes when it has had enough meetings, close together, with ants coming in (see meetings needed); that there is such a rule is what the experiments suggest, and the number is a guess. Rate is a rule about the whole colony, as fitted to counts in the field: the colony's leaving rate rises with each forager that comes back with food and falls with each that leaves; which forager goes is then a matter of chance, the more stirred the likelier.", sources: ["greeneRate2007", "pinter2013", "prabhakar2012"] },
    { id: "trailPatrollers", value: 4, unit: "ants", grade: D, set: true, says: "About 50 patrollers are active against about 1,000 foragers, so 30 here, for 600 foragers: 20 on the trails and 10 on the mound (6 drawn, with one ant for five). How the 50 divide between the two kinds was not found.", sources: ["gordon2002"] },
    { id: "moundPatrollers", value: 2, unit: "ants", grade: D, set: true, says: "Nest mound patrollers: see trail patrollers.", sources: ["gordon2002"] },
    { id: "speed", value: 0.03, unit: "m/s", grade: D, set: true, lab: { min: 0.01, max: 0.08, name: "Walking speed (meters a second)", short: "Walking speed (m/s)", values: "0.015, 0.03, 0.045, 0.06" },
      says: "Walking speed, about 3 cm a second. This is arithmetic, not a measurement: a 10.7 m round trip in the 44% of 13.1 minutes not spent searching.", sources: ["beverly2009"] },
    { id: "siteMean", value: 5.4, unit: "m", grade: M, set: true, says: "A trip ends 5.4 m from the nest on average (1.4 to 13 m). The ground shown is about 12 m across, so trips here are a little shorter.", sources: ["beverly2009"] },
    { id: "siteMin", value: 1.4, unit: "m", grade: M, set: true, says: "The nearest a followed trip ended to the nest.", sources: ["beverly2009"] },
    { id: "seedDensity", value: 5, unit: "seeds per square meter", grade: D, set: true, lab: { times: 5, min: 2.5, max: 50, step: 0.5, name: "Seeds on the ground (per square meter)", short: "Seeds per square meter", values: "6.25, 12.5, 25, 50" },
      says: "How thickly seeds lie: 25 to the square meter, drawn as 5, since a seed drawn stands for five. Fitted, not measured: set so that a search takes about as long as the measured 56% of a 13-minute trip.", sources: ["beverly2009"] },
    { id: "seedSense", value: 0.02, unit: "m", grade: U, set: true, says: "How close an ant must come to notice a seed." },
    { id: "searchRadius", value: 0.25, unit: "m", grade: U, set: true, says: "A forager starts its search within this distance of the place it was heading for." },
    { id: "searchTurn", value: 0.9, unit: "rad/√s", grade: U, set: true, says: "How much a searching forager twists and turns." },
    { id: "searchStay", value: 420, unit: "s", grade: U, set: true, says: "How long a forager searches close by before it widens its search." },
    { id: "searchGrow", value: 0.004, unit: "m/s", grade: U, set: true, says: "How fast a search widens after that." },
    { id: "patchShare", value: 0.4, unit: "share", grade: U, set: true, says: "Share of seeds lying in richer patches rather than evenly." },
    { id: "patchSize", value: 0.65, unit: "m", grade: U, set: true, says: "How wide a richer patch of seeds is, roughly." },
    { id: "pickTime", value: 3, unit: "s", grade: U, set: true, says: "Time to grip a seed and turn for home." },
    { id: "giveUp", value: 2400, unit: "s", grade: D, set: true, says: "A forager that finds nothing gives up after 40 minutes. Fitted so that about 1 trip in 100 comes home empty.", sources: ["beverly2009"] },
    { id: "piAngleNoise", value: 0.0015, unit: "rad/√s", grade: U, set: true, says: "Homing. An ant here keeps a running sense of the way home that drifts as it walks. That is known for other ants; for this species it is a guess. On trunk trails, landmarks and smells both matter.", sources: ["wu1989"] },
    { id: "piLengthNoise", value: 0.03, unit: "share", grade: U, set: true, says: "Homing: error in judging distance, per trip. A guess.", sources: ["wu1989"] },
    { id: "nestCue", value: 0.6, unit: "m", grade: U, set: true, says: "Within this distance the mound itself guides an ant in." },
    { id: "tunnelTime", value: 6, unit: "s", grade: U, set: true, says: "Time to walk the entrance tunnel, each way." },
    { id: "unloadTime", value: 40, unit: "s", grade: D, set: true, says: "Time to put down a seed. Not measured alone: set so that the whole stay in the nest comes to the measured 1 to 2 minutes.", sources: ["gordon2025"] },
    { id: "leaveDelay", value: [3, 8], unit: "s", grade: M, set: true, says: "A waiting forager leaves 3 to 8 seconds after its meetings with returning, seed-carrying foragers rise.", sources: ["pinter2013"] },
    { id: "patience", value: [30, 300], unit: "s", grade: D, set: true, says: "When no ant at all has come in for this long, a forager gives up for a good while: one waiting in the entrance chamber goes down, and one that goes down stays down. Each forager has its own time. With returning foragers held back, the number of ants in the entrance chamber fell steadily for 4 to 5 minutes and then held above zero.", sources: ["pinter2013"] },
    { id: "meetChance", value: 0.5, unit: "chance", grade: U, set: true, says: "Chance that a forager waiting in the entrance chamber touches antennae with one patroller coming in, or with a bead that smells of one. Also used for an ant resting inside and a forager coming in along a pile's scent." },
    { id: "meetForager", value: 0.2, unit: "chance", grade: D, set: true, says: "Chance that a waiting forager touches antennae with one forager coming in with its seed. Set so that in the full-size colony a waiting forager meets a returning forager about once in 11 seconds. In films of four colonies it was once in 5 to 12 seconds.", sources: ["davidson2016"] },
    { id: "leaveAgain", value: 0.5, unit: "chance", grade: D, set: true, says: "Once a forager has been out this morning, each meeting with an ant coming in from outside has this chance of sending it out again. Not measured as such. In the films, foragers that went out had met about two returning foragers, and those that went back down had met one or so, which is what an even chance gives.", sources: ["davidson2016"] },
    { id: "leaveAlone", value: 0.2, unit: "chance", grade: U, set: true, says: "The chance that a forager that has already been out today, and that no meeting has sent out, goes out anyway when its short wait is over, instead of going back down. On film some ants went out having met nobody, though meetings in the tunnel could not be seen, so that it happens is measured and how often is not. Without it a small colony can stop for the day: once every forager happens to be inside at the same moment, there is nobody to come in and send the others out.", sources: ["davidson2016"] },
    { id: "stay", value: [10, 30], unit: "s", grade: D, set: true, says: "How long a forager that has already been out today waits in the entrance chamber, each time it comes up, before it goes back down. In the films, ants that went back down had stayed about 16 seconds (3 to 48), and most ants went out or went down within 20.", sources: ["pless2015", "davidson2016"] },
    { id: "riseBack", value: 40, unit: "s", grade: U, set: true, says: "About how long a forager that went back down stays down before it comes up to try again (half to one and a half times this). Not measured for one ant. Counted for whole colonies, ants coming up followed ants going down by about 39 seconds.", sources: ["pless2015"] },
    { id: "exciteLife", value: 20, unit: "s", grade: D, set: true, says: "How long a meeting goes on counting. Not measured directly. Beads smelling of patrollers started foraging when dropped in 10 seconds apart and hardly did when 45 seconds apart, so it lies between; the experimenters put it at the order of 10 seconds.", sources: ["greeneRate2007"] },
    { id: "leaveAt", value: 2, unit: "meetings", grade: U, set: true, lab: { min: 1, max: 6, whole: true, name: "Meetings, close together, that send a forager out for the first time each morning", short: "Meetings needed", values: "1, 2, 3, 4, 6" },
      says: "A waiting forager goes out when it has had this many meetings with ants coming in, all within the time a meeting goes on counting (20 seconds). Nobody has measured the number. One would be too few: beads smelling of patrollers started little foraging when they came 45 seconds apart, so a single meeting is not enough. Two is the smallest number that fits, and it is a guess.", sources: ["greeneRate2007", "pinter2013", "davidson2016"] },
    { id: "riseDawn", value: 600, unit: "s", grade: U, set: true, says: "Average wait before a forager comes up to the entrance chamber in the morning." },
    { id: "riseAgain", value: 1500, unit: "s", grade: U, set: true, says: "Average wait before a forager that has given up for a good while (see patience) comes up again. Set long because foraging recovers slowly after a stoppage of more than 10 minutes.", sources: ["pinter2013"] },
    { id: "humidity", value: 1, unit: "times ordinary", grade: U, set: true, lab: { min: 0.4, max: 1.6, name: "Dampness of the air (1 = an ordinary day)", short: "Dampness of the air", values: "0.4, 0.7, 1, 1.3, 1.6" },
      says: "On humid days each returning forager has a stronger effect, and colonies cut back on dry days. That is measured; how much is not, so the size of the effect here is a guess. Here damp air makes each meeting in the entrance chamber more likely and dry air less, so in dry air more foragers go back down and fewer are out. Twelve colonies at each setting, one morning: about a twelfth fewer trips at 0.4 than at 1.6 under the meetings rule, and about a fifth fewer at 0.4 than at 1 under the rate rule. The ants here have no thirst of their own, though a real forager's water matters (see waterTrips).", sources: ["gordon2013", "gordon2023"] },
    { id: "sunrise", value: 6 * 3600, unit: "s after midnight", grade: U, set: true, says: "Sunrise, taken as 6 o'clock." },
    { id: "hotLimit", value: 50, unit: "°C", grade: M, set: true, lab: { min: 35, max: 65, name: "Ground too hot to forage (°C)", short: "Too hot to forage (°C)", values: "40, 45, 50, 55" },
      says: "Foraging ends late in the morning, about 11 to noon on a clear summer day, when the ground passes about 50 °C and the air dries.", sources: ["nova2022", "gordon2023"] },
    { id: "dusk", value: 19 * 3600, unit: "s after midnight", grade: U, set: true, says: "If the ground never gets too hot, the colony still comes in at dusk, taken as 7 in the evening." },
    { id: "tempDawn", value: 22, unit: "°C", grade: U, set: true, says: "Ground temperature at sunrise. The curve through the day is a simple one, not measured." },
    { id: "tempPeak", value: 62, unit: "°C", grade: U, set: true, lab: { min: 30, max: 70, name: "Hottest the ground gets (°C)", short: "Hottest ground (°C)", values: "45, 55, 62, 70" }, says: "Ground temperature at its hottest, at 2 in the afternoon. A simple curve, not measured." },
    { id: "moundTrip", value: [60, 180], unit: "s", grade: M, set: true, says: "Nest mound patrollers stay within a few centimeters of the entrance for up to a few minutes.", sources: ["gordon2002"] },
    { id: "circuitTrip", value: [300, 600], unit: "s", grade: M, set: true, says: "The first trail patrollers make zigzag trips of 5 to 10 minutes around the mound.", sources: ["gordon2002"] },
    { id: "trailTrip", value: 1200, unit: "s", grade: M, set: true, says: "Later trail patrollers go out along the foraging directions on trips of about 20 minutes, and settle on a few directions for the day.", sources: ["gordon2002", "greene2007"] },
    { id: "dayDirs", value: 4, unit: "directions", grade: D, set: true, lab: { min: 1, max: 6, whole: true, name: "Directions the colony forages in each day, of its six", short: "Directions a day", values: "2, 3, 4, 6" },
      says: "A colony five years old or more has up to eight habitual foraging directions and uses about three to five of them on a day, four on average, and not the same ones each day. Patrollers settle which before the foragers go out, and foragers go the ways the patrollers went. Here the colony has six directions and uses four each day, the same number whichever colony is shown. Which four is settled by chance at sunrise, and the trail patrollers walk out along them. How real patrollers settle on them is not in the model.", sources: ["gordon1995", "gordonKulig1996", "greene2007"] },
    { id: "patrollerTellsForager", value: "trail patrollers only", unit: "", grade: U, set: true, says: "Here a forager answers only a returning trail patroller, not a mound patroller. Taking away either kind stops the day (measured), but how a forager tells them apart was not found.", sources: ["gordon2002", "greene2007"] },
    { id: "afternoon", value: "none", unit: "", grade: U, set: true, says: "Here the colony stays in once the ground has been too hot, and does not come out again in the evening. The papers read describe only the morning." },
    { id: "seedStandsFor", value: 5, unit: "real seeds per seed drawn", grade: U, set: true, says: "A seed drawn on the ground stands for five real seeds, whichever colony is shown. An ant that stands for five carries all of it home. With every ant shown, an ant carries home one of the five; the seed drawn goes from that spot and the rest of what it stands for turns up close by (see seedNear), until five ants have each had one. In a pile a seed stays where it is and gets smaller. So the ground is emptied at the same rate, counted in real ants, at either scale. A decision for this page, made so that the two colonies shown forage alike." },
    { id: "seedNear", value: 1, unit: "m", grade: U, set: true, says: "With every ant shown: how close by the rest of a seed drawn turns up when an ant has carried off one of the five it stands for. A decision for this page. A meter is far enough that the ant has to search again when it comes back to its place, as an ant that stands for five does, and near enough that the same patch of ground is being emptied." },
    { id: "takeAway", value: "none", unit: "", grade: M, set: true, lab: { options: ["none", "mound", "trail", "both"], name: "Patrollers taken away each morning", short: "Patrollers taken away", values: "none, mound, trail, both" },
      says: "An experiment done in the field: take the patrollers away as they come out. Taking away the nest mound patrollers stopped foraging in 3 of 3 trials. Taking away the trail patrollers stopped it in 4 of 5 colonies.", sources: ["gordon2002"] },
    { id: "holdFor", value: 0, unit: "minutes", grade: M, set: true, lab: { min: 0, max: 30, name: "Returning foragers collected at the nest for this many minutes, from half past eight (0: not at all)", short: "Minutes returns are held", values: "0, 3, 10" },
      says: "An experiment done in the field: for 3 minutes or for 10, collect every forager as it comes back, so that none goes in. While none came in, fewer and fewer went out. After a 3-minute stop foraging picked up again quickly; after a 10-minute one it picked up more slowly. The entrance chamber went on emptying for as long as a 3-minute stop lasted (2.9 minutes on average), but only for the first 4.7 minutes of a 10-minute one, and then stayed at a few ants. Here the collecting starts at half past eight, and the collected foragers are put back by the nest at nine o'clock.", sources: ["pinter2013", "prabhakar2012"] },
    { id: "holdAt", value: 8.5 * 3600, unit: "s after midnight", grade: U, set: true, says: "When the collecting of returning foragers starts, if there is any: half past eight, when foraging is well under way. A decision for this page. In the field it began four minutes into a trial, while the colony was foraging." },
    { id: "holdBack", value: 9 * 3600, unit: "s after midnight", grade: D, set: true, says: "When the collected foragers are put back by the nest: nine o'clock, so that every colony can be watched for the same half hour first. In the field they were let go at the nest when the trial ended, which was 7 minutes after a 3-minute stop and 10 after a 10-minute one. That they come back without their seeds is this page's guess.", sources: ["pinter2013"] },
    { id: "holdRest", value: 600, unit: "s", grade: D, set: true, says: "If the collecting goes on past ten to nine, the collected foragers are put back ten minutes after it stops, which is how long the longer field trials went on watching.", sources: ["pinter2013"] },
    { id: "beadGap", value: 0, unit: "s", grade: M, set: true, lab: { min: 0, max: 600, name: "Ten beads that smell of patrollers dropped into the nest, this many seconds apart (0: no beads)", short: "Seconds between beads", values: "0, 1, 10, 45, 180" },
      says: "An experiment done in the field, with the patrollers taken away so that none came back: ten glass beads carrying the smell of patrollers were dropped into the nest. One every 10 seconds started the most foraging, in 4 of 5 colonies. One every 45 seconds, or every 3 minutes, started little. One a second started less than one every 10 seconds, and the experimenters could not say why. Here the first bead goes in half an hour after sunrise. To do the experiment as it was done, also set the trail patrollers to be taken away.", sources: ["greeneRate2007"] },
    { id: "beadAt", value: 1800, unit: "s after sunrise", grade: U, set: true, says: "When the first bead goes in, if there are any: half an hour after sunrise. A decision for this page. In the field it was 30 minutes after the last patroller had been seen.", sources: ["greeneRate2007"] },
    { id: "beadCount", value: 10, unit: "beads", grade: M, set: true, says: "Ten beads were dropped in each trial.", sources: ["greeneRate2007"] },
    // nest maintenance
    { id: "maintWorkers", value: 12, unit: "ants", grade: D, set: true, says: "It is rare to see more than 50 nest maintenance workers out at once, and 50 marked ones were a large share of all those seen. So about 60 here (12 drawn, with one ant for five).", sources: ["gordon1989"] },
    { id: "huskLoads", value: 0.125, unit: "loads a seed", grade: U, set: true, says: "How much rubbish a seed leaves: here one load to carry out for every 8 seeds brought in. Not found." },
    { id: "soilPerDay", value: 36, unit: "loads a day", grade: U, set: true, says: "Loads of loose soil to carry out each day, from keeping up the tunnels. Not found." },
    { id: "maintFind", value: 0.000055, unit: "chance a second, for each load waiting", grade: D, set: true, says: "How soon an idle nest maintenance worker takes up a load: the more is piled up, the sooner. The rule is this page's guess; the number is fitted so that about 63% of a morning's rubbish is out the same day.", sources: ["das2025"] },
    { id: "maintDawn", value: 600, unit: "s after sunrise", grade: U, set: true, says: "The first burst of nest maintenance starts ten minutes after sunrise here, after the first mound patrollers, and runs on while the first foragers go out. What starts it was not found." },
    { id: "maintDawnFor", value: 1500, unit: "s", grade: D, set: true, says: "How long the first burst lasts: 25 minutes here. Fitted so that about 80% of a day's rubbish is out by the end of the next day.", sources: ["das2025"] },
    { id: "maintHeat", value: 4, unit: "°C below the limit", grade: U, set: true, says: "The second burst starts when the ground is within 4 °C of the limit for foraging, about half an hour before foraging stops. What starts it was not found." },
    { id: "rubbishDays", value: 2, unit: "days", grade: U, set: true, says: "Rubbish not carried out by the end of the next day stays in the nest here. What really becomes of it is not said.", sources: ["das2025"] },
    { id: "newestFirst", value: true, unit: "", grade: D, set: true, says: "The newest rubbish goes out first, and loose soil before any rubbish. The first is how the authors read their counts; the second is their suggestion for a year of floods.", sources: ["das2025"] },
    { id: "soilDrop", value: [0.05, 0.12], unit: "m", grade: M, set: true, says: "Soil is put down a few centimeters from the entrance.", sources: ["wagner1998"] },
    { id: "middenAt", value: 0.35, unit: "m", grade: U, set: true, says: "The midden is put 35 cm from the entrance here. It is on the nest mound; where on the mound was not found.", sources: ["gordonMehdiabadi1999"] },
    // changing task
    { id: "drawMaint", value: 700, unit: "meetings, on average", grade: U, set: true, says: "What sends an idle nest maintenance worker out as a forager when there is a pile of seeds. Each meeting with a forager coming in along the pile's scent trail has a small chance of it: one in this many. The rule and the number are this page's guess. The number is set so that a pile kept topped up until half past eight draws about two thirds of them, as the paper's bars suggest. (Until step twelve the rule was a number of meetings close together, which only ants coming in bunched could reach, so it gave a different answer when every ant was shown.)", sources: ["gordon1989"] },
    { id: "drawPatrol", value: 1150, unit: "meetings, on average", grade: U, set: true, says: "The same for a resting patroller, which takes more: patrollers turned to foraging in some colonies and kept patrolling in others. A guess.", sources: ["gordon1989"] },
    { id: "fillFromMaint", value: true, unit: "", grade: U, set: true, says: "At sunrise a lost patroller's place is taken by the nest maintenance worker longest at its task, and that worker's place by an ant from inside. Who really takes a lost patroller's place was not found; nest maintenance workers are the ones seen to turn to patrolling.", sources: ["gordon1989"] },
    { id: "startInMaint", value: true, unit: "", grade: U, set: true, says: "When the colony shown grows by an ant, the new one starts in nest maintenance and the worker longest at that task goes on to foraging. That is the usual account of the order of tasks. It has not been measured by age.", sources: ["das2025", "gordon1989"] },
    { id: "maxShown", value: 200, unit: "ants", grade: U, set: true, says: "The page never shows more than this many ants. When it is full no ant turns to foraging for a pile, because the place it left would be filled from inside. A limit of the page: no ant here dies of age yet." },
    { id: "touchReach", value: 0.012, unit: "m", grade: D, set: true, says: "Two ants outside count as touching antennae when they come within 1.2 cm of each other. In the laboratory film it was two thirds of an ant's length, for a fifth of a second; this page looks only every half second, so it reaches a little farther. When each ant drawn stands for five, an ant here meets fewer others than a real one would.", sources: ["pinterWollman2011"] },
    // things that disturb the colony
    { id: "debrisLoads", value: 40, unit: "pieces", grade: D, set: true, says: "A dump of debris is 200 pieces here, like the 200 toothpicks of the experiment (40 drawn, with one ant for five).", sources: ["gordon1986"] },
    { id: "moundEdge", value: 0.5, unit: "m", grade: D, set: true, says: "Debris is carried to the edge of the mound, taken as half a meter from the entrance: a grown colony's mound is about a meter across.", sources: ["gordon1986", "gordon2025"] },
    { id: "antLength", value: 0.01, unit: "m", grade: M, set: true, says: "A worker is about a centimeter from head to tail: \"a fourth to a half inch\", which is 6 to 13 mm. The page takes 10 mm for every worker. On the map an ant is drawn about twenty times larger than that for the ground it walks on, or it could not be seen. The Life size view draws it true to the ground.", sources: ["wildermuth1931"] },
    { id: "entranceWide", value: 0.02, unit: "m", grade: M, set: true, says: "The nest entrance is a hole from about 1 cm wide to a flat opening 2 to 3 cm wide, and a nest has one to three of them. At life size the page draws one, 2 cm across.", sources: ["gordon2025"] },
    { id: "moundCover", value: true, unit: "", grade: M, says: "The mound is flat and round, 1 to 2 m across, and usually covered with small pebbles that the ants have carried there: from 40% of its surface to all of it, the rest bare soil. How large the pebbles are was not found, so their size in the life-size picture is a guess.", sources: ["sturgis2011"] },
    { id: "seedLength", value: 0.003, unit: "m", grade: U, set: true, says: "The size a seed is drawn at life size: 3 mm, about a third of an ant. A guess. The sizes of the seeds these ants carry in the field were not found." },
    { id: "stickLength", value: 0.065, unit: "m", grade: U, set: true, says: "The size a piece of debris is drawn at life size: 65 mm, an ordinary toothpick. The experiment used toothpicks, and how big they were is not given.", sources: ["gordon1986"] },
    { id: "debrisPull", value: 2, unit: "times", grade: U, set: true, says: "A piece of debris by the entrance is taken up twice as readily as a load from the heap inside. A guess, set so that a dump is cleared in about an hour.", sources: ["gordon1986"] },
    { id: "extraPer", value: 10, unit: "loads", grade: U, set: true, says: "One more ant comes up from inside into nest maintenance for every 10 loads of urgent work waiting: debris by the entrance, or silt after rain. That the extra workers come from inside is measured; how many come is a guess. From the next sunrise, if the work is done, they rest inside again and are not shown; in the field, extra workers were still about the next day when there was a new disturbance.", sources: ["gordon1989"] },
    { id: "extraMost", value: 12, unit: "ants", grade: U, set: true, says: "At most as many extra nest maintenance workers come up as there usually are. A guess." },
    { id: "disturb", value: "none", unit: "", grade: M, set: true, lab: { options: ["none", "debris", "intruders", "rain"], name: "Disturbance each morning", short: "Disturbance", values: "none, debris, intruders, rain" },
      says: "Two experiments done in the field, and one thing the weather did: toothpicks dumped by the entrance once the morning's work is under way (here at 7:30), ants of another species put on the mound as the patrollers come out, and silt washed in by rain (here at sunrise). Intruders are only there when every ant is walking, so not in runs of many days.", sources: ["gordon1986", "gordon1987", "das2025"] },
    { id: "alarmedReturn", value: "no", unit: "", grade: U, set: true, lab: { options: ["no", "yes"], name: "A patroller that comes in from meeting an intruder counts as a safe return", short: "Patroller back from an intruder is a safe return", values: "no, yes" },
      says: "The patrollers' coming back is itself the sign that it is safe to forage: that is measured. Whether a patroller that has just met an intruder gives the same sign was not found. Here it does not, and foraging waits; set this to yes and it does.", sources: ["gordon2002", "gordon1987"] },
    { id: "maintDamps", value: 0.25, unit: "meetings", grade: U, set: true, lab: { min: 0, max: 2, name: "How much meeting a nest maintenance worker holds a waiting forager back (0 = not at all)", short: "Nest maintenance holds foragers back", values: "0, 0.1, 0.25, 1, 2" }, says: "Each recent meeting with a nest maintenance worker passing through the entrance chamber counts against this many of a waiting forager's meetings with ants coming in from outside. A part of one is taken as a chance: at 0.25, one such meeting in four cancels a meeting. At 0, nest maintenance has no effect on foraging. That more nest maintenance brings less foraging, though no forager changes task, is measured. This way of doing it follows an example Gordon gives in a talk, and the number is a guess.", sources: ["gordon1986", "gordonTalk2003"] },
    { id: "intruders", value: 2, unit: "ants", grade: D, set: true, says: "Ten intruders here, like the ten ants of another species put on the mound in the experiment (2 drawn, with one ant for five).", sources: ["gordon1987"] },
    { id: "intruderStay", value: 3300, unit: "s", grade: D, set: true, says: "An intruder is gone within the hour whatever happens: after 55 minutes here.", sources: ["gordon1987"] },
    { id: "intruderHarried", value: 300, unit: "s", grade: U, set: true, says: "An intruder leaves once it has been chased hard for five minutes in all. A guess." },
    { id: "intruderCrowd", value: 2, unit: "patrollers", grade: U, set: true, says: "Two patrollers or more at an intruder chase it as hard as it can be chased; one alone chases it half as hard. A guess, and the number was set so that the intruders are gone about as soon whichever colony is shown. One ant shown that stands for five always counts as a crowd." },
    { id: "alarmDraw", value: 40, unit: "meetings, on average", grade: U, set: true, says: "When ants come in from meeting an intruder, each meeting with one of them has one chance in this many of sending an idle nest maintenance worker out as a patroller. That they turn to patrolling is measured; the rule and the number are a guess.", sources: ["gordon1989"] },
    { id: "patrolMost", value: 12, unit: "ants", grade: U, set: true, says: "At most twice the usual number of patrollers. A guess." },
    { id: "floodLoads", value: 2350, unit: "loads", grade: D, set: true, says: "Rain washes this many loads of silt into the nest. Fitted so that about a third of that day's rubbish goes out the same day, as in a wet summer.", sources: ["das2025"] },
    // colony time: the published rate rule
    { id: "rateQ", value: 0.05, unit: "per forager leaving", grade: M, set: true, says: "The rate rule: each forager that leaves lowers the leaving rate by 0.05.", sources: ["prabhakar2012"] },
    { id: "rateC", value: 0.15, unit: "per forager returning", grade: M, set: true, says: "The rate rule: each forager that returns with food raises the leaving rate. Fitted for each trial between 0.01 and 0.25.", sources: ["prabhakar2012"] },
    { id: "rateFloor", value: 0.01, unit: "ants a second", grade: M, set: true, says: "The rate rule: the leaving rate never falls below 0.01 ants a second while the colony is active.", sources: ["prabhakar2012"] },
    { id: "rateSlot", value: 1, unit: "s", grade: U, set: true, says: "The rate rule counts in time slots. The paper does not say how long a slot is; one second is assumed.", sources: ["prabhakar2012"] },
    { id: "rateMax", value: 2, unit: "ants a second", grade: U, set: true, says: "A ceiling on the rate rule, so it cannot wind up without limit. Not in the paper; the highest rate of return it reports is 1.2 ants a second.", sources: ["prabhakar2012"] },
    { id: "searchBase", value: 130, unit: "s", grade: D, set: true, says: "Colony time: the shortest a search takes, on average. Fitted to the walking ants of ant time, which are themselves fitted to the measured trips.", sources: ["beverly2009"] },
    { id: "searchK", value: 2300, unit: "s × seeds per square meter", grade: D, set: true, says: "Colony time: a search takes the shortest time plus this divided by how thickly seeds lie, on average. Fitted to the walking ants of ant time, and fitted again when the colony came to forage in four of its six directions; a test keeps the two in step.", sources: ["beverly2009"] },
    // pile and trail: Ken's decision
    { id: "pileTrail", value: true, unit: "", grade: U, set: true, says: "A scent trail forms only at a pile of seeds that you drop. That is a decision for this page, not a field result: in ordinary foraging these ants lay no trails to food." },
    { id: "trailHalfLife", value: 600, unit: "s", grade: U, set: true, says: "How fast a pile's scent trail fades by half." },
    { id: "seedsDownHalf", value: 3600, unit: "s", grade: U, set: true, says: "Half of the seeds waiting beside the entrance chamber are taken below in this time. A guess, for the picture of the nest only: nothing the ants do depends on it, and the ants that carry seeds down are not on the page." },
    // pantry, eggs and hunger, carried over from the first engine and stretched to days
    { id: "eatPerAntPerDay", value: 8, unit: "seeds", grade: U, set: true, lab: { min: 0, max: 30, name: "Seeds eaten a day, for each ant", short: "Seeds eaten a day per ant", values: "4, 8, 16, 24" },
      says: "How much the colony eats. Not found yet: set so that a good morning's foraging more than feeds the colony. It waits for the brood fact sheet." },
    { id: "storeDays", value: 300, unit: "days", grade: D, set: true, says: "The pantry holds about ten months of food, because the seed store lasts at least 9 to 12 months.", sources: ["gordon2025"] },
    { id: "pantryStart", value: 0.7, unit: "share", grade: U, set: true, says: "How full the pantry is at the start." },
    { id: "layFrom", value: 0.35, unit: "share", grade: U, set: true, says: "The queen lays when the pantry is over about a third full. Carried over from the first engine; not checked for real ants." },
    { id: "layPerDay", value: 3, unit: "ants a day", grade: U, set: true, says: "How fast new foragers arrive when the pantry is full. Brood timing is not checked yet." },
    { id: "eggCost", value: 40, unit: "seeds", grade: U, set: true, says: "Food it takes to raise one more ant shown." },
    { id: "maxAnts", value: 160, unit: "ants", grade: U, set: true, says: "The most ants shown at once." },
    { id: "starveDays", value: 45, unit: "days", grade: U, set: true, says: "With an empty pantry ants starve, faster in a big colony. Carried over from the first engine and stretched to days." },
  ];
  // The facts by topic, for the page's book of facts: each group runs from its first fact to the next group's.
  const FACT_GROUPS = [
    { title: "The colony and its foragers", from: "workers", part: "What the field studies found" },
    { title: "Tasks, the nest, the queen and the young", from: "fourTasks" },
    { title: "Nest maintenance, rubbish and changing task", from: "maintWhat" },
    { title: "Debris, intruders and rain", from: "debrisCleared" },
    { title: "Meetings in the entrance chamber, water and dry days", from: "beadRates" },
    { title: "The colony, walking, searching and finding the way home", from: "foragers", part: "The numbers the page runs on" },
    { title: "In the entrance chamber: who goes out, and when", from: "unloadTime" },
    { title: "The day: dampness, heat, patrollers and directions", from: "humidity" },
    { title: "Seeds drawn", from: "seedStandsFor" },
    { title: "Field experiments you can run", from: "takeAway" },
    { title: "Nest maintenance and changing task", from: "maintWorkers" },
    { title: "Disturbances, and what is drawn at life size", from: "debrisLoads" },
    { title: "Colony time: the rate rule", from: "rateQ" },
    { title: "Scent at a pile, seeds going down, food and hunger", from: "pileTrail" },
  ];
  const fact = id => FACTS.find(f => f.id === id);
  const DEFAULTS = { arenaW: 12, arenaH: 12 };
  for (const f of FACTS) if (f.set) DEFAULTS[f.id] = f.value;
  // one line for a guide or a settings panel: what is known, how sure, and who says so
  const cite = f => (f.sources || []).map(s => SOURCES[s].cite).join("; ");
  const describe = f => `${f.says} [${f.grade}${f.sources ? ": " + cite(f) : ""}]`;

  const S = { DEEP: 0, CHAMBER: 1, LEAVING: 2, OUT: 3, SEARCH: 4, PICK: 5, HOME: 6, ENTER: 7, UNLOAD: 8, HELD: 9, REST: 10, PATROL: 11, TRIP: 12,
    IDLE: 13, UP: 14, CARRY: 15,         // a nest maintenance worker: inside with nothing to carry, coming up the tunnel with a load, outside with it
    FETCH: 16 };                         // outside, walking to a piece of debris to carry it off
  const OUTSIDE = new Set([S.OUT, S.SEARCH, S.PICK, S.HOME, S.PATROL, S.TRIP, S.CARRY, S.FETCH]);
  const DAY = 86400, CELL = 0.25, SCENT = 0.1;
  // Which way an ant may change task (measured: Gordon 1989). An ant comes up from inside as a nest maintenance
  // worker, may go on to patrol, and may end as a forager. Never back.
  const NEXT = { maint: ["mound", "trail", "forager"], mound: ["forager"], trail: ["forager"], forager: [] };

  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  class World {
    constructor(seed = 1, options = {}) {
      const p = this.p = { ...DEFAULTS, ...options };
      this.k = 5 / p.standIn;                              // how many ants are shown for each one of the one-for-five colony the numbers were set for
      this.seed = seed; this.rand = makeRng(seed); this._spare = null;
      this.time = 0; this.day = 0; this.clock = p.sunrise - 300;      // five minutes before sunrise
      this.clockKind = "ant";
      this.ants = []; this._id = 0;
      this.seeds = []; this.bodies = []; this.spiders = []; this.events = []; this.trips = [];
      this.depTimes = []; this.retTimes = []; this.held = [];
      this.holdReturns = false; this._pileId = 0;
      this.larder = 0; this.larderAt = 0;                  // seeds waiting to go down, as of when the last one came in (seedsWaiting)
      this.delivered = 0; this.tally = { born: 0, starved: 0, wished: 0, eaten: 0, promoted: 0, departures: 0, emptyTrips: 0, rested: 0, maintToForager: 0, patrolToForager: 0, maintToPatrol: 0,
        trips: 0, tripTime: 0, peakOut: 0 };      // every trip finished and the seconds they took (`trips` keeps only the latest few thousand); the most foragers out at once
      this.changes = [];                                   // every change of task: { t, day, id, from, to, why }
      this.dead = false; this.appetite = 1;
      this.alpha = 0; this._slotAcc = 0; this._lastD = 0;
      this._setArena(p.arenaW, p.arenaH);
      // the colony's habitual trail directions; each day it uses a few of them (see dayDirs)
      const turn = this.rand() * Math.PI * 2;
      this.trails = Array.from({ length: 6 }, (_, i) => turn + i * Math.PI / 3 + (this.rand() - 0.5) * 0.5);
      this._makePatches(); this._scatterSeeds(Math.round(p.seedDensity * this.area));
      for (let i = 0; i < this.n(p.foragers); i++) this._newAnt("forager");
      for (let i = 0; i < this.n(p.moundPatrollers); i++) this._newAnt("mound");
      for (let i = 0; i < this.n(p.trailPatrollers); i++) this._newAnt("trail");
      for (let i = 0; i < this.n(p.maintWorkers); i++) this._newAnt("maint");
      // what waits inside to be carried out, and what has been put down outside
      this.soil = Math.round(p.soilPerDay * this.k * 0.75); this._soilAcc = 0; this.husks = []; this._huskAcc = 0; this.rubbish = 0; this.buried = 0;      // a night's loose soil is waiting on the first morning
      this.midden = 0; this.moundSoil = 0; this.litter = []; this.maintTimes = []; this._burst = 0;
      // disturbances: silt washed in by rain, debris by the entrance (at: 0 lying there, 1 an ant is coming for it or has it, 2 put down at the mound's edge), intruders
      this.silt = 0; this.debris = []; this.debrisWaiting = 0; this.intruders = []; this._callAcc = 0; this._dampNow = 0;
      // who meets whom: kept only while the page is watching. It changes nothing the ants do and draws no random numbers.
      this.watch = false; this.meetings = []; this._pairs = new Map(); this.met = 0;
      const mt = turn + Math.PI / 6;                       // the midden lies between two of the trails
      this.middenXY = { x: Math.cos(mt) * p.middenAt, y: Math.sin(mt) * p.middenAt };
      this.pantryMax = p.storeDays * p.eatPerAntPerDay * this.ants.length || 1;
      this.pantry = this.pantryMax * p.pantryStart;
      this.hatchAcc = 0; this.starveAcc = 0; this.starvingFor = 0; this.starved = 0; this.famineFrom = 0;
      this.today = this._blankDay(); this._dawned = false;
      this._behind = []; this._lastIn = -1e9; this._in = { last: -1e9, gap: 60 }; this._inPile = { last: -1e9, gap: 60 }; this._inMaint = { last: -1e9, gap: 60 }; this._inAlarm = { last: -1e9, gap: 60 };
    }

    // ---------- numbers ----------
    // a count that was set for the one-for-five colony, as it is in this one
    n(count) { return this.k === 1 ? count : Math.max(1, Math.round(count * this.k)); }
    gauss() {
      if (this._spare !== null) { const s = this._spare; this._spare = null; return s; }
      let u = 0; while (u === 0) u = this.rand();
      const v = this.rand(), m = Math.sqrt(-2 * Math.log(u));
      this._spare = m * Math.sin(2 * Math.PI * v);
      return m * Math.cos(2 * Math.PI * v);
    }
    _range(r) { return r[0] + this.rand() * (r[1] - r[0]); }
    _poisson(mean) {
      if (mean <= 0) return 0;
      const L = Math.exp(-mean); let k = 0, q = 1;
      do { k++; q *= this.rand(); } while (q > L);
      return k - 1;
    }
    _binomial(n, chance) { let k = 0; for (let i = 0; i < n; i++) if (this.rand() < chance) k++; return k; }

    // ---------- ground, seeds, scent ----------
    _setArena(w, h) {
      this.w = w; this.h = h; this.area = w * h;
      this.gw = Math.ceil(w / CELL); this.gh = Math.ceil(h / CELL);
      this.cells = Array.from({ length: this.gw * this.gh }, () => []);
      for (const s of this.seeds) {
        if (Math.abs(s.x) > w / 2 - 0.1 || Math.abs(s.y) > h / 2 - 0.1) { const q = this._seedSpot(); s.x = q.x; s.y = q.y; }
        this.cells[this._cell(s.x, s.y)].push(s);
      }
      this.sw = Math.ceil(w / SCENT); this.sh = Math.ceil(h / SCENT);
      this.scent = new Float32Array(this.sw * this.sh); this.scentTotal = 0; this._evap = 0;
      for (const a of this.ants) { a.x = Math.max(-w / 2 + 0.1, Math.min(w / 2 - 0.1, a.x)); a.y = Math.max(-h / 2 + 0.1, Math.min(h / 2 - 0.1, a.y)); }
    }
    // the ground shown changes size: seeds stay as thick on it as before
    setArena(w, h) { if (Math.abs(w - this.w) > 1e-6 || Math.abs(h - this.h) > 1e-6) { this._setArena(w, h); this._makePatches(); this.setSeedDensity(this.p.seedDensity); } }
    _cell(x, y) {
      const i = Math.max(0, Math.min(this.gw - 1, Math.floor((x + this.w / 2) / CELL))), j = Math.max(0, Math.min(this.gh - 1, Math.floor((y + this.h / 2) / CELL)));
      return j * this.gw + i;
    }
    _makePatches() {
      const R = makeRng(this.seed * 7919 + 17), n = Math.max(3, Math.round(this.area * 0.1));
      this.patches = Array.from({ length: n }, () => ({ x: (R() - 0.5) * (this.w - 1), y: (R() - 0.5) * (this.h - 1), r: this.p.patchSize * (0.6 + R() * 0.8), weight: 0.3 + R() }));
      this._patchWeight = this.patches.reduce((s, q) => s + q.weight, 0);
    }
    _seedSpot() {       // where the wind leaves a seed: partly in richer patches, never on the cleared mound
      for (let tries = 0; tries < 200; tries++) {
        let x, y;
        if (this.rand() < this.p.patchShare) {
          let r = this.rand() * this._patchWeight, q = this.patches[0];
          for (const c of this.patches) { r -= c.weight; if (r <= 0) { q = c; break; } }
          x = q.x + this.gauss() * q.r; y = q.y + this.gauss() * q.r;
        } else { x = (this.rand() - 0.5) * this.w; y = (this.rand() - 0.5) * this.h; }
        if (Math.abs(x) < this.w / 2 - 0.15 && Math.abs(y) < this.h / 2 - 0.15 && Math.hypot(x, y) > 0.5) return { x, y };
      }
      return { x: this.w / 4, y: this.h / 4 };
    }
    _addSeed(x, y, pile) {
      const s = { x, y, pile, rot: this.rand() * 6.283, variant: (this.rand() * 4) | 0, left: 1 };
      if (this.k !== 1) { s.left = Math.floor(this.k); if (this.rand() < this.k - s.left) s.left++; s.of = s.left; }
      this.seeds.push(s); this.cells[this._cell(x, y)].push(s);
      return s;
    }
    _scatterSeeds(n) { for (let i = 0; i < n; i++) { const q = this._seedSpot(); this._addSeed(q.x, q.y, 0); } }
    // A seed drawn stands for five real seeds, whichever colony is shown. An ant that stands for five carries all of it
    // off. With every ant shown, an ant carries off one of the five. The one it found is gone from that spot, and the
    // other four lie somewhere close by: the seed drawn moves to a place within a meter (seedNear), until the fifth ant
    // takes the last and the wind uncovers another anywhere. So the ground is searched down at the same rate, counted
    // in real ants, at either scale, and an ant that comes back to its place has to search again, as one that stands
    // for five does. A seed in a pile stays where it is and gets smaller. (Until step eleven a whole seed drawn went
    // with every ant, five times too fast. In steps eleven and twelve the seed stayed where it was and the ant that
    // had taken from it passed it over, which looked as if ants walked across seeds without seeing them.)
    _takeSeed(s, a) {
      if (--s.left > 0) {
        if (s.pile) return;
        const c = this.cells[this._cell(s.x, s.y)], i = c.indexOf(s); if (i >= 0) c.splice(i, 1);
        const q = this._nearSpot(s.x, s.y); s.x = q.x; s.y = q.y; s.view = null;      // view: the page's note of where it is drawn
        this.cells[this._cell(s.x, s.y)].push(s);
        return;
      }
      const c = this.cells[this._cell(s.x, s.y)], i = c.indexOf(s); if (i >= 0) c.splice(i, 1);
      const k = this.seeds.indexOf(s); if (k >= 0) { this.seeds[k] = this.seeds[this.seeds.length - 1]; this.seeds.pop(); }
      if (!s.pile) { const q = this._seedSpot(); this._addSeed(q.x, q.y, 0); }      // the wind uncovers another, so the ground stays as rich
    }
    _nearSpot(x, y) {       // a place within seedNear of this one, on the ground shown and off the cleared mound
      const R = this.p.seedNear;
      for (let tries = 0; tries < 40; tries++) {
        const t = this.rand() * 6.283, d = R * Math.sqrt(this.rand()), nx = x + Math.cos(t) * d, ny = y + Math.sin(t) * d;
        if (Math.abs(nx) < this.w / 2 - 0.15 && Math.abs(ny) < this.h / 2 - 0.15 && Math.hypot(nx, ny) > 0.5) return { x: nx, y: ny };
      }
      return this._seedSpot();
    }
    _seedNear(x, y, r) {
      const i0 = Math.floor((x - r + this.w / 2) / CELL), i1 = Math.floor((x + r + this.w / 2) / CELL), j0 = Math.floor((y - r + this.h / 2) / CELL), j1 = Math.floor((y + r + this.h / 2) / CELL);
      let best = null, bd = r * r;
      for (let j = Math.max(0, j0); j <= Math.min(this.gh - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.gw - 1, i1); i++)
        for (const s of this.cells[j * this.gw + i]) { const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y); if (d < bd) { bd = d; best = s; } }
      return best;
    }
    looseSeeds() { let n = 0; for (const s of this.seeds) if (!s.pile) n++; return n; }
    // change how thickly seeds lie, now
    setSeedDensity(d) {
      this.p.seedDensity = d;
      const want = Math.round(d * this.area); let have = this.looseSeeds();
      if (have < want) this._scatterSeeds(want - have);
      for (let k = this.seeds.length - 1; k >= 0 && have > want; k--) {
        const s = this.seeds[k]; if (s.pile) continue;
        const c = this.cells[this._cell(s.x, s.y)]; c.splice(c.indexOf(s), 1);
        this.seeds[k] = this.seeds[this.seeds.length - 1]; this.seeds.pop(); have--;
      }
    }
    _scentIndex(x, y) {
      const i = Math.floor((x + this.w / 2) / SCENT), j = Math.floor((y + this.h / 2) / SCENT);
      return i < 0 || j < 0 || i >= this.sw || j >= this.sh ? -1 : j * this.sw + i;
    }
    // Seeds waiting beside the entrance chamber to be taken below. Each seed brought in adds one, and the heap halves
    // every `seedsDownHalf` seconds. It is kept for the picture of the nest: no ant looks at it, it uses no random
    // number, and the seed store is filled as it always was, at once. Worked out when asked for, so that a night
    // skipped or a day run by the rate rule needs no steps of its own.
    seedsWaiting() { return this.larder * Math.pow(0.5, (this.time - this.larderAt) / this.p.seedsDownHalf); }
    _seedIn() { this.larder = this.seedsWaiting() + 1; this.larderAt = this.time; }
    scentAt(x, y) { const k = this._scentIndex(x, y); return k < 0 ? 0 : this.scent[k]; }
    _dab(x, y, q) { const k = this._scentIndex(x, y); if (k >= 0) { const v = Math.min(4, this.scent[k] + q); this.scentTotal += v - this.scent[k]; this.scent[k] = v; } }
    _fade(dt) {
      if (this.scentTotal <= 0) return;
      this._evap += dt; if (this._evap < 2) return;
      const f = Math.pow(0.5, this._evap / this.p.trailHalfLife), s = this.scent; let t = 0;
      for (let i = 0; i < s.length; i++) if (s[i] !== 0) { s[i] *= f; if (s[i] < 0.01) s[i] = 0; t += s[i]; }
      this.scentTotal = t; this._evap = 0;
    }

    // ---------- ants ----------
    _newAnt(role) {
      const a = {
        id: this._id++, role, state: role === "forager" ? S.DEEP : role === "maint" ? S.IDLE : S.REST, load: null, x: 0, y: 0, h: this.rand() * 6.283, t: 0,
        pace: 0.88 + this.rand() * 0.24, walked: this.rand(), carrying: false, flee: 0, fx: 0, fy: 0,
        hx: 0, hy: 0, bias: 0, scale: 1, lost: false, lostT: 0,          // its own sense of the way home
        mem: null, tx: 0, ty: 0, cx: 0, cy: 0, searchT0: 0, searched: 0, tripT0: 0, found: null, giveUp: 0, follow: false, lays: false,
        e: 0, mm: 0, lastStim: 0, patience: 0, wentDown: false,          // waiting in the entrance chamber: recent meetings with foragers, and with nest maintenance workers
        wakeAt: Infinity, seen: 0, need: 1, tripsToday: 0, plan: "", dir: -1, ring: 0,     // patrollers
        tA: 0, tF: 0, tE: 0, willCarry: false, readyAt: 0, sx: 0, sy: 0,                    // colony time
        manual: false, inFwd: 0, inTurn: 0, atEdge: false,                                   // steered by hand (see take)
        since: this.day, was: null, why: "", changed: 0,                                     // the day it took up its task, and the task it had before
        met: 0, mr: 0, mrT: 0, metT: -1, metWho: null,                                       // meetings (see watch): how many, how many lately, and the last
      };
      this.ants.push(a);
      return a;
    }
    count(role) { let n = 0; for (const a of this.ants) if (a.role === role) n++; return n; }
    isOut(a) { return OUTSIDE.has(a.state); }
    // The most foragers out at once. The number out only rises when one leaves, so counting then misses no peak.
    _peak() { let n = 0; for (const a of this.ants) if (a.role === "forager" && OUTSIDE.has(a.state)) n++; if (n > this.tally.peakOut) this.tally.peakOut = n; }
    _blankDay() { return { disturbed: false, debrisOut: 0, siltOut: 0, extras: 0, alarms: 0, extraSaid: false, alarmSaid: false, maintToForager: 0, patrolToForager: 0, maintToPatrol: 0, cameUp: 0, ups: 0, downs: 0, outs: 0, alone: 0, drawSaid: false, maintTrips: 0, soilOut: 0, husksOut: 0, husksMade: 0, maintSaid: 0, seeds: 0, departures: 0, nmpOut: false, nmpReturns: 0, tpReturns: 0, opened: false, openDirs: this._dayDirs(), over: false, firstForager: null, start: this.time, hold: 0, boxed: 0, beads: 0 }; }
    // The directions the colony forages in today (see dayDirs): a few of its habitual ones, settled before any forager
    // goes out. Until step eleven a direction was opened when a trail patroller came back from it, which with one ant
    // for five was hardly ever before the foragers had started, so that most mornings all six were used, and with every
    // ant shown anything from one to six.
    _dayDirs() {
      if (!this.trails) return [];
      const all = this.trails.map((_, i) => i), want = Math.max(1, Math.min(all.length, Math.round(this.p.dayDirs)));
      for (let i = all.length - 1; i > 0; i--) { const j = (this.rand() * (i + 1)) | 0, t = all[i]; all[i] = all[j]; all[j] = t; }
      return all.slice(0, want).sort((a, b) => a - b);
    }
    _newDay() {
      const p = this.p;
      this.day++; this.today = this._blankDay(); this.alpha = 0; this._lastD = 0;
      this._behind.length = 0; this._in = { last: -1e9, gap: 60 }; this._inPile = { last: -1e9, gap: 60 }; this._inMaint = { last: -1e9, gap: 60 }; this._inAlarm = { last: -1e9, gap: 60 };
      this._fillPlaces();
      if (this.debris.length) this.debris = this.debris.filter(q => q.at !== 2);       // debris left at the mound's edge is cleared away overnight, as the experimenter did
      // rubbish: today's gets a heap of its own, and what was not carried out by the end of the next day stays below
      while (this.husks.length && this.husks[0].day <= this.day - p.rubbishDays) { const old = this.husks.shift(); this.buried += old.left; this.rubbish -= old.left; }
      this.husks.push({ day: this.day, made: 0, left: 0 });
      // the experimenter's hand: this morning's patrollers are taken away before they can come out
      if (p.takeAway === "mound" || p.takeAway === "both") this.remove("mound");
      if (p.takeAway === "trail" || p.takeAway === "both") this.remove("trail");
      for (const a of this.ants) {
        if (this.isOut(a) || a.state === S.HELD || a.role === "maint") continue;            // a straggler finishes its trip
        a.wentDown = false; a.downs = 0; a.tripsToday = 0; a.seen = 0; a.e = 0;
        if (a.role === "forager") a.state = S.DEEP;
        else { a.state = S.REST; a.need = this.n(1 + ((this.rand() * 2) | 0)); a.wakeAt = a.role === "mound" ? this.time + this.rand() * 480 : Infinity; }
      }
      this.note("The sun is up.");
    }
    groundTemp(clock = this.clock) {
      const p = this.p, rise = p.sunrise, peak = 14 * 3600;
      const c = ((clock % DAY) + DAY) % DAY;
      const k = c >= rise && c <= peak ? (c - rise) / (peak - rise) : 1 - ((c - peak + DAY) % DAY) / (DAY - (peak - rise));
      return p.tempDawn + (p.tempPeak - p.tempDawn) * (1 - Math.cos(Math.PI * k)) / 2;
    }
    note(text) { this.events.push({ t: this.time, text }); if (this.events.length > 40) this.events.shift(); }
    get patrolling() { const d = this.today; return !d.over && d.departures < 15 * this.k && this.time - d.start < 2.5 * 3600; }

    // the clock, the heat, the pantry: the same in both kinds of time
    _tick(dt) {
      const p = this.p;
      this.time += dt; this.clock += dt;
      if (this.clock >= DAY) { this.clock -= DAY; this._dawned = false; }
      if (!this._dawned && this.clock >= p.sunrise) { this._dawned = true; this._newDay(); }
      const d = this.today;
      if (this.day > 0 && !d.over && (this.groundTemp() >= p.hotLimit || this.clock >= p.dusk)) {
        d.over = true;
        const why = this.clock >= p.dusk ? "The light went" : "The ground grew too hot";
        this.note(d.departures ? why + ", and foraging stopped for the day." : why + ". No forager went out today.");
      }
      this._soilAcc += p.soilPerDay * this.k * dt / DAY;
      if (this._soilAcc >= 1) { const n = Math.floor(this._soilAcc); this._soilAcc -= n; this.soil += n; }
      this._burst = this.maintBurst();
      if (p.disturb !== "none" && this.day > 0 && !d.over && !d.disturbed) this._disturbToday();
      if ((p.holdFor > 0 || p.beadGap > 0) && this.day > 0) this._experiment();
      if (this.silt + this.debrisWaiting > 0) this._callUp(dt);
      this._economy(dt);
    }

    // ---------- who meets whom (merge/STEP7.md) ----------
    // One meeting: two ants touch antennae, on the ground at (x, y) or in the entrance chamber. Each learns the other's
    // kind of work from the wax on its skin (see smellByTask); here each just remembers whom it met last.
    _met(a, b, x, y, inside) {
      const t = this.time;
      for (const [me, other] of [[a, b], [b, a]]) { me.met++; me.mr = me.mr * Math.exp(-(t - me.mrT) / 300) + 1; me.mrT = t; me.metT = t; me.metWho = other; }
      this.met++; this.meetings.push({ t, x, y, a: a.id, b: b.id, inside });
      if (this.meetings.length > 900) this.meetings.splice(0, 300);
    }
    // how many ants it has met lately: a count that fades over five minutes
    meetRate(a) { return a.mr * Math.exp(-(this.time - a.mrT) / 300); }
    // Outside, every ant against its near neighbors. A pair that stays together is one meeting, not one each half second.
    _watchOutside() {
      const reach = this.p.touchReach, r2 = reach * reach, grid = new Map(), t = this.time, pairs = this._pairs;
      for (const a of this.ants) {
        if (!this.isOut(a) || a.state === S.TRIP) continue;
        const i = Math.floor(a.x / reach), j = Math.floor(a.y / reach);
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const cell = grid.get((i + di) * 100003 + j + dj); if (!cell) continue;
          for (const b of cell) {
            const dx = a.x - b.x, dy = a.y - b.y; if (dx * dx + dy * dy > r2) continue;
            const key = a.id < b.id ? a.id * 100000 + b.id : b.id * 100000 + a.id, last = pairs.get(key);
            pairs.set(key, t);
            if (last === undefined || t - last > 5) this._met(a, b, (a.x + b.x) / 2, (a.y + b.y) / 2, false);
          }
        }
        const key = i * 100003 + j, cell = grid.get(key); if (cell) cell.push(a); else grid.set(key, [a]);
        for (const q of this.intruders) if ((a.x - q.x) * (a.x - q.x) + (a.y - q.y) * (a.y - q.y) < r2 && (a.metWho !== q || t - a.metT > 5)) { a.metT = t; a.metWho = q; }
      }
      if (pairs.size > 4000) for (const [k, v] of pairs) if (t - v > 60) pairs.delete(k);
    }

    // ---------- changing task (merge/FACTS-tasks.md, merge/STEP5.md) ----------
    // An ant changes task only while it is inside with nothing in hand, and only the way NEXT allows.
    canChange(a, to) { return NEXT[a.role].includes(to) && (a.state === S.IDLE || a.state === S.REST); }
    changeTask(a, to, why) {
      if (!this.canChange(a, to)) return false;
      const from = a.role, key = (from === "maint" ? "maint" : "patrol") + (to === "forager" ? "ToForager" : "ToPatrol");
      a.was = from; a.role = to; a.since = this.day; a.changed = this.time; a.why = why; a.load = null;
      a.wentDown = false; a.downs = 0; a.tripsToday = 0; a.seen = 0; a.e = 0; a.mem = null; a.dir = -1; a.plan = "";
      if (to === "forager") { a.state = S.DEEP; a.readyAt = this.time; }
      else { a.state = S.REST; a.need = this.n(1 + ((this.rand() * 2) | 0)); a.wakeAt = to === "mound" ? this.time + this.rand() * 480 : Infinity; }
      this.tally[key]++; this.today[key]++;
      this.changes.push({ t: this.time, day: this.day, id: a.id, from, to, why }); if (this.changes.length > 600) this.changes.splice(0, 200);
      return true;
    }
    // the nest maintenance worker longest at its task, among those idle inside and not in anyone's hand
    _eldestMaint(not) {
      let best = null;
      for (const a of this.ants) if (a !== not && a.role === "maint" && a.state === S.IDLE && !a.manual && (!best || a.since < best.since || (a.since === best.since && a.id < best.id))) best = a;
      return best;
    }
    // THE RULE at sunrise (a guess, see fillFromMaint): empty places are filled from the task before. A lost patroller's
    // place goes to a nest maintenance worker; a nest maintenance worker's place goes to an ant from inside the nest,
    // where most of the colony is and where this page does not look. A colony with no forager left fills nothing.
    _fillPlaces() {
      const p = this.p;
      if (this.count("forager") === 0) return;
      for (const [role, want] of [["mound", this.n(p.moundPatrollers)], ["trail", this.n(p.trailPatrollers)]])
        for (let n = this.count(role); n < want; n++) {
          const a = p.fillFromMaint ? this._eldestMaint() : null;
          if (!a || !this.changeTask(a, role, "place")) { this._newAnt(role); this.tally.promoted++; this.today.cameUp++; }
        }
      for (let n = this.count("maint"); n < this.n(p.maintWorkers); n++) { this._newAnt("maint"); this.tally.promoted++; this.today.cameUp++; }
      // extra workers that came up for urgent work rest inside again, once it is done (a guess, see extraPer)
      if (this.silt + this.debrisWaiting === 0)
        for (let i = this.ants.length - 1, over = this.count("maint") - this.n(p.maintWorkers); i >= 0 && over > 0; i--) {
          const a = this.ants[i];
          if (a.role === "maint" && a.extra && a.state === S.IDLE && !a.manual) { this.ants.splice(i, 1); this.tally.rested++; over--; }
        }
    }
    // THE RULE for a find of food (a guess, see drawMaint): each meeting with a forager coming in along a pile's scent
    // trail has a small chance of sending an idle nest maintenance worker, or a resting patroller, out as a forager.
    // This is called once for each real ant that comes in from the pile: the ant shown, and each of those it stands
    // for as they follow it in (see _behindIt). Until step twelve the rule was a number of meetings close together
    // (6 to 30, each ant its own), with the level of stirring usually about 2. Only a bunch of ants coming in together
    // got a worker over its number, and with one ant for five they came in fives. So a pile drew two thirds of the nest
    // maintenance workers with one ant for five and a quarter with every ant shown. A chance at each meeting gives
    // the same answer however the ants are bunched.
    _drawToFood() {
      const p = this.p, d = this.today, chance = Math.min(1, p.meetChance * p.humidity), full = this.ants.length >= this.n(p.maxShown);
      for (const b of this.ants) {
        if (b.role === "forager" || (b.state !== S.IDLE && b.state !== S.REST)) continue;
        if (this.rand() >= chance) continue;
        b.e++;                                             // how stirred it is: for the picture of the nest only
        if (full || d.over || this.rand() >= 1 / (b.role === "maint" ? p.drawMaint : p.drawPatrol)) continue;
        const from = b.role;
        if (!this.changeTask(b, "forager", "food")) continue;
        this._wait(b); b.recruited = true; for (let i = 0; i < p.leaveAt; i++) b.mt.push(this.time);      // it has had its meetings: it goes out along the trail
        if (!d.drawSaid) { d.drawSaid = true; this.note(from === "maint" ? "A nest maintenance worker has gone out as a forager, to the pile of seeds." : "A patroller has gone out as a forager, to the pile of seeds."); }
      }
    }

    // ---------- nest maintenance: soil and rubbish carried out (merge/FACTS-tasks.md) ----------
    // Which burst of work outside it is: 1 before foraging begins, 2 at the end of the morning, 0 neither.
    maintBurst() {
      const p = this.p, d = this.today;
      if (this.day === 0 || d.over || this.dead) return 0;
      const since = this.clock - p.sunrise;
      if (since >= p.maintDawn && since < p.maintDawn + p.maintDawnFor) return 1;
      if (this.groundTemp() >= p.hotLimit - p.maintHeat || this.clock >= p.dusk - 1800) return 2;
      return 0;
    }
    // each seed brought in leaves some husk
    _husk() {
      const c = this.husks[this.husks.length - 1]; if (!c) return;
      this._huskAcc += this.p.huskLoads;
      while (this._huskAcc >= 1) { this._huskAcc -= 1; c.made++; c.left++; this.rubbish++; this.today.husksMade++; }
    }
    // THE RULE (a guess, see maintFind): the chance each second that one idle worker takes up a load grows with how much
    // is waiting. So more work draws out more workers, and about the same share of the heap goes whatever its size.
    // Silt washed in by rain is soil like any other, carried out in the two bursts and before anything else. Debris lying
    // by the entrance is taken up at any time of the working day, and more readily than the heap inside (see debrisPull).
    _waitingInside() { return this._burst ? this.silt + this.soil + this.rubbish : 0; }
    _waitingOut() { return this.p.debrisPull * this.debrisWaiting; }
    _maintChance(dt) { return this.day === 0 || this.today.over || this.dead ? 0 : dt * this.p.maintFind / this.k * (this._waitingInside() + this._waitingOut()); }
    // which load is taken: silt first, then loose soil, then the newest rubbish
    _takeLoad() {
      if (!this._burst) return null;
      if (this.silt > 0) { this.silt--; this.today.siltOut++; return "soil"; }
      if (this.soil > 0) { this.soil--; return "soil"; }
      for (let i = this.husks.length - 1; i >= 0; i--) if (this.husks[i].left > 0) { this.husks[i].left--; this.rubbish--; return "husk"; }
      return null;
    }
    _loadSpot(kind) {
      if (kind === "soil") { const t = this.rand() * 6.283, r = this._range(this.p.soilDrop); return { x: Math.cos(t) * r, y: Math.sin(t) * r }; }
      const spread = 0.03 + 0.004 * Math.sqrt(Math.min(this.midden, 900));       // the midden spreads as it grows
      return { x: this.middenXY.x + this.gauss() * spread, y: this.middenXY.y + this.gauss() * spread };
    }
    _putDown(kind, x, y, a) {
      if (kind === "stick") { const q = a && a.stick; if (q) { q.x = x; q.y = y; q.at = 2; a.stick = null; } this.today.debrisOut++; return; }
      if (kind === "husk") { this.midden++; this.today.husksOut++; } else { this.moundSoil++; this.today.soilOut++; }
      this.litter.push({ x, y, kind, rot: this.rand() * 6.283 });
      if (this.litter.length > 700) this.litter.splice((this.rand() * 350) | 0, 1);      // the picture keeps the newest; the counts keep all
    }
    _maintStart(kind) {
      const d = this.today;
      d.maintTrips++; this.maintTimes.push(this.time); if (this.maintTimes.length > 6000) this.maintTimes.splice(0, 2000);
      if (kind !== "stick" && this._burst && !(d.maintSaid & this._burst)) { d.maintSaid |= this._burst; this.note(this._burst === 1 ? "Nest maintenance workers are carrying soil out." : "Nest maintenance workers are clearing the morning's rubbish to the midden."); }
    }
    _edgeSpot(q) { const t = Math.atan2(q.y, q.x) + this.gauss() * 0.35, r = this.p.moundEdge + (this.rand() - 0.5) * 0.08; return { x: Math.cos(t) * r, y: Math.sin(t) * r }; }
    // an ant that is taken, eaten or put back inside lets go of what it had to do with debris
    _letGo(a) {
      if (a.job) { a.job.at = 0; this.debrisWaiting++; a.job = null; }
      if (a.stick) { a.stick.x = a.x; a.stick.y = a.y; a.stick.at = 0; this.debrisWaiting++; a.stick = null; if (a.load === "stick") a.load = null; }
    }
    // THE RULE (a guess, see maintDamps): a waiting forager that meets nest maintenance workers is less ready to go out.
    // It remembers its recent meetings with them as it does its meetings with ants coming in from outside, and each of
    // the one kind counts against so many of the other. A part of a meeting is taken as a chance of a whole one.
    _meetMaint(who) {
      const p = this.p; if (!p.maintDamps) return;
      this._meetMaintOne(who); this._behindIt(this._inMaint, true, false, who);
      this._returned(-p.maintDamps);                       // in the rate rule, a pass counts against a return
      if (this.alpha < 0) this.alpha = 0;
    }
    _meetMaintOne(who) {
      const p = this.p, chance = Math.min(1, p.meetChance), whole = Math.floor(p.maintDamps), part = p.maintDamps - whole;
      for (const b of this.ants) {
        if (b.role !== "forager" || b.state !== S.CHAMBER || this.rand() >= chance) continue;
        for (let n = whole + (part && this.rand() < part ? 1 : 0); n > 0; n--) (b.mn || (b.mn = [])).push(this.time);
        if (this.watch && who) this._met(who, b, 0, 0, true);
      }
    }
    // how stirred a waiting forager is: its recent meetings with ants coming in from outside, less those with nest
    // maintenance workers that count against them
    stirred(a) { return a.e - a.mm; }
    // One ant shown stands for `standIn` real ones, and they do not all come in at the same instant. The one shown comes
    // in now; the others it stands for follow it in, unseen, spread over about the time until the next ant shown is due.
    // So a waiting ant has its meetings one at a time, at the rate a real ant would, however many ants are shown, and a
    // rule about one ant's meetings means the same thing at any scale.
    _behindIt(stream, maint, pile, who, patrol) {
      const more = this.p.standIn - 1; if (more < 1) return;
      stream.gap = (stream.gap + Math.min(60, this.time - stream.last)) / 2; stream.last = this.time;
      for (let i = 0; i < more; i++) this._behind.push({ t: this.time + this.rand() * stream.gap, maint, pile, who, patrol });
    }
    _comeBehind() {
      const q = this._behind; let keep = 0;
      for (const f of q) {
        if (f.t > this.time) q[keep++] = f;
        else if (f.alarm) this._alarmOne();
        else if (f.maint) this._meetMaintOne(f.who); else this._meetOne(f.pile, f.who, f.patrol);
      }
      q.length = keep;
    }
    // The experimenter's hand, later in the morning. Returning foragers are collected at the nest for some minutes and
    // put back at nine (Pinter-Wollman et al. 2013), or ten beads that smell of patrollers are dropped in, so many
    // seconds apart (Greene and Gordon 2007b). No random number is drawn here unless a bead goes in, so a colony that
    // is left alone is the colony it always was.
    _experiment() {
      const p = this.p, d = this.today, c = this.clock;
      if (p.holdFor > 0) {
        const t1 = p.holdAt + p.holdFor * 60;
        if (d.hold === 0 && c >= p.holdAt && c < t1) { d.hold = 1; this.holdReturns = true; this.note("Someone has begun collecting my foragers as they come home."); }
        else if (d.hold === 1 && c >= t1) { d.hold = 2; this.holdReturns = false; d.boxed = this.held.length; this.note(`The collecting has stopped. ${d.boxed * p.standIn} of my foragers are in a box.`); }
        else if (d.hold === 2 && c >= Math.max(p.holdBack, t1 + p.holdRest)) { d.hold = 3; this.releaseHeld(); this.note("The collected foragers have been put back by my nest."); }
      }
      if (p.beadGap > 0 && this.clockKind === "ant") while (d.beads < p.beadCount && c >= p.sunrise + p.beadAt + d.beads * p.beadGap) {
        this.dropBead(); d.beads++;
        if (d.beads === 1) this.note("A bead that smells of a patroller has been dropped into my nest."); else if (d.beads === p.beadCount) this.note("The last of the beads has been dropped in.");
      }
    }
    // A bead that smells of a patroller is dropped into the nest (Greene and Gordon's experiment): those waiting may
    // touch it as they would a patroller coming in. It is one thing, so nothing follows it in.
    dropBead() { if (this.clockKind === "ant" && !this.dead) this._meetOne(false, null, true); }
    // THE RULE (a guess, see extraPer): urgent work draws ants up from inside the nest into nest maintenance, one for
    // every so many loads waiting, half a minute apart. They stay nest maintenance workers afterwards.
    _callUp(dt) {
      const p = this.p, d = this.today;
      if (this.day === 0 || d.over || this.dead) return;
      this._callAcc += dt; if (this._callAcc < 30 / this.k) return; this._callAcc = 0;
      const want = Math.min(this.n(p.extraMost), Math.ceil((this.silt + this.debrisWaiting) / p.extraPer));
      if (this.count("maint") - this.n(p.maintWorkers) >= want || this.ants.length >= this.n(p.maxShown) || this.count("forager") === 0) return;
      this._newAnt("maint").extra = true; this.tally.promoted++; d.extras++;
      if (!d.extraSaid) { d.extraSaid = true; this.note("More ants are coming up from inside to help with nest maintenance."); }
    }
    _restMaint(a, dt) {
      if (a.e) a.e = a.e < 0.01 ? 0 : a.e * this._decay;
      if (a.al) a.al = a.al < 0.01 ? 0 : a.al * this._decay;
      if (this.rand() >= this._maintChance(dt)) return;
      // a piece of debris outside or a load from the heap inside, by how much of each is waiting
      if (this.debrisWaiting > 0 && this.rand() * (this._waitingInside() + this._waitingOut()) < this._waitingOut()) {
        const lying = this.debris.filter(q => q.at === 0), q = lying[(this.rand() * lying.length) | 0];
        q.at = 1; this.debrisWaiting--; a.job = q; a.load = null; a.state = S.UP; a.t = this.p.tunnelTime;
        this._maintStart("stick"); this._meetMaint(a);
        return;
      }
      const kind = this._takeLoad(); if (!kind) return;
      a.load = kind; a.state = S.UP; a.t = this.p.tunnelTime;
      this._maintStart(kind); this._meetMaint(a);
    }
    // out to a piece of debris, and off with it to the edge of the mound
    _fetch(a, dt, v) {
      const q = a.job; if (!q) { a.state = S.HOME; return; }
      const dx = q.x - a.x, dy = q.y - a.y;
      if (dx * dx + dy * dy < 0.0004) { this._lift(a, q); return; }
      this._move(a, dt, 3 * wrap(Math.atan2(dy, dx) - a.h), 0.25, v);
    }
    _lift(a, q) { const to = this._edgeSpot(q); a.job = null; a.stick = q; q.at = 1; a.load = "stick"; a.tx = to.x; a.ty = to.y; a.state = S.CARRY; }
    _maintOut(a) {
      if (a.job) { a.h = Math.atan2(a.job.y, a.job.x) + (this.rand() - 0.5) * 0.6; this._emerge(a); a.state = S.FETCH; return; }
      const q = this._loadSpot(a.load);
      a.h = Math.atan2(q.y, q.x) + (this.rand() - 0.5) * 0.6;
      this._emerge(a); a.tx = q.x; a.ty = q.y; a.state = S.CARRY;
    }
    _carry(a, dt, v) {
      const dx = a.tx - a.x, dy = a.ty - a.y;
      if (dx * dx + dy * dy < 0.0004) { this._putDown(a.load, a.x, a.y, a); a.load = null; a.state = S.HOME; return; }
      this._move(a, dt, 3 * wrap(Math.atan2(dy, dx) - a.h), 0.25, v * (a.load === "stick" ? 0.8 : 0.9));
    }
    // colony time: no ant is walked, and the same rule is applied to the whole group at once
    _maintSlot(slot, workers) {
      this._dampNow = 0;
      const waiting = this._waitingInside() + this._waitingOut();
      if (this.day === 0 || this.today.over || waiting <= 0 || !workers) return;
      const p = this.p, each = p.maintFind / this.k * waiting, far = this.debrisWaiting > 0 ? p.moundEdge : this.silt + this.soil > 0 ? (p.soilDrop[0] + p.soilDrop[1]) / 2 : p.middenAt;
      const trip = 2 * p.tunnelTime + 2.1 * far / p.speed;               // a worker out with a load cannot take another
      let k = Math.min(this._waitingInside() + this.debrisWaiting, this._poisson(slot * workers * each / (1 + each * trip)));
      this._dampNow = 2 * k;                                             // each load is two passes through the entrance chamber
      while (k-- > 0) {
        if (this.debrisWaiting > 0 && this.rand() * (this._waitingInside() + this._waitingOut()) < this._waitingOut()) {
          const q = this.debris.find(q => q.at === 0), to = this._edgeSpot(q);
          q.x = to.x; q.y = to.y; q.at = 2; this.debrisWaiting--; this.today.debrisOut++; this._maintStart("stick");
          continue;
        }
        const kind = this._takeLoad(); if (!kind) break; this._maintStart(kind); const q = this._loadSpot(kind); this._putDown(kind, q.x, q.y);
      }
    }
    _economy(dt) {
      const p = this.p, days = dt / DAY, n = this.ants.length;
      if (this.dead) return;
      this.pantry = Math.max(0, this.pantry - n * p.eatPerAntPerDay * this.appetite * days);
      const f = this.pantry / this.pantryMax;
      // the queen: eggs cost food, so she lays only with food to spare, faster the fuller the pantry.
      // A tiny colony's queen lays whenever she can, or it would never recover.
      const lay = p.layPerDay * this.k, most = this.n(p.maxAnts);
      const perDay = n < 5 * this.k ? (this.pantry >= p.eggCost ? lay : 0) : f > p.layFrom ? lay * (f - p.layFrom) / (1 - p.layFrom) : 0;
      if (perDay > 0 && n < most) {
        this.hatchAcc += perDay * days;
        while (this.hatchAcc >= 1 && this.ants.length < most && this.pantry >= p.eggCost) { this.hatchAcc -= 1; this.pantry -= p.eggCost; this.hatch(); }
      } else this.hatchAcc = 0;
      if (this.pantry <= 0 && n) {
        if (this.starvingFor === 0) this.famineFrom = n;
        this.starvingFor += days; this.starveAcc += days;
        let guard = 0;
        while (this.ants.length && this.starveAcc > Math.min(1.5, p.starveDays / this.ants.length) && guard++ < 1000) {
          this.starveAcc -= Math.min(1.5, p.starveDays / this.ants.length);
          let i = this.ants.findIndex(a => a.role === "forager" && !a.carrying); if (i < 0) i = 0;
          this._dies(i, "starved"); this.starved++;
          this.note(this.ants.length ? `One of my ants starved (${this.starved} so far).` : "My last ant starved.");
        }
      } else if (this.pantry > this.pantryMax * 0.05) { this.starveAcc = 0; this.starvingFor = 0; }
      if (!this.ants.length && this.pantry < p.eggCost) { this.dead = true; this.note("The colony has died."); }
    }
    // The colony shown grows by one. THE RULE (a guess, see startInMaint): the new ant comes up from inside as a nest
    // maintenance worker, and the one longest at that task goes on to foraging. Returns the new forager.
    hatch() {
      this.tally.born++;
      if (!this.p.startInMaint) { const a = this._newAnt("forager"); a.born = this.time; return a; }
      const old = this._eldestMaint(), a = this._newAnt("maint"); a.born = this.time;
      const mover = old || a;
      this.changeTask(mover, "forager", "grown");
      return mover;
    }
    _dies(i, why) {
      const a = this.ants[i]; this.ants.splice(i, 1); this._letGo(a);
      if (this.isOut(a)) { this.bodies.push({ x: a.x, y: a.y, h: a.h, walked: a.walked, carrying: a.carrying, t: 0 }); if (a.carrying) this._addSeed(a.x, a.y, 0); }
      this.tally[why]++;
    }
    wish() { if (this.ants.length) this._dies((this.rand() * this.ants.length) | 0, "wished"); }

    // ---------- ant time: every ant walks ----------
    step(dt) {
      if (this.dead) { this.time += dt; this.clock = (this.clock + dt) % DAY; return; }
      if (this.clockKind !== "ant") this._toAnt();
      this._tick(dt);
      this._fade(dt);
      this._decay = Math.exp(-dt / this.p.exciteLife);
      if (this._behind.length) this._comeBehind();
      if (this.p.leaveRule === "rate") this._rateLeave(dt);
      for (let i = 0; i < this.ants.length; i++) this._stepAnt(this.ants[i], dt);
      for (const sp of this.spiders) this._stepSpider(sp, dt);
      if (this.watch) this._watchOutside();
      if (this.intruders.length) { for (const q of this.intruders) this._stepIntruder(q, dt); if (this.intruders.some(q => q.gone)) { this.intruders = this.intruders.filter(q => !q.gone); if (!this.intruders.length) this.note("The intruders have gone."); } }
      if (this.spiders.some(sp => sp.gone)) this.spiders = this.spiders.filter(sp => !sp.gone);
      if (this.bodies.length) { for (const b of this.bodies) b.t += dt; this.bodies = this.bodies.filter(b => b.t < 600); }
    }
    run(seconds, dt = 0.5) { const n = Math.round(seconds / dt); for (let i = 0; i < n; i++) this.step(dt); }

    _move(a, dt, turn, noise, speed) {
      const p = this.p;
      a.h += turn * dt + (noise ? noise * Math.sqrt(dt) * this.gauss() : 0);
      const d = speed * dt;
      let nx = a.x + Math.cos(a.h) * d, ny = a.y + Math.sin(a.h) * d;
      const lx = this.w / 2 - 0.1, ly = this.h / 2 - 0.1;
      if (nx > lx || nx < -lx || ny > ly || ny < -ly) {                 // the edge of the ground shown: turn back in
        if (a.manual) a.atEdge = true; else a.h = Math.atan2(-a.y, -a.x) + (this.rand() - 0.5);     // a steered ant is just held there
        nx = Math.max(-lx, Math.min(lx, nx)); ny = Math.max(-ly, Math.min(ly, ny));
      }
      const dx = nx - a.x, dy = ny - a.y;
      a.x = nx; a.y = ny; a.walked += Math.hypot(dx, dy);
      // its sense of the way home drifts slowly, so the error grows with the trip (a guess for this species)
      if (!a.lost) a.bias += p.piAngleNoise * this.gauss() * Math.sqrt(dt);
      const ca = Math.cos(a.bias), sa = Math.sin(a.bias);
      a.hx -= (dx * ca - dy * sa) * a.scale; a.hy -= (dx * sa + dy * ca) * a.scale;
    }
    _emerge(a) {
      a.x = Math.cos(a.h) * 0.04; a.y = Math.sin(a.h) * 0.04; a.hx = -a.x; a.hy = -a.y;
      a.bias = 0; a.scale = 1 + this.p.piLengthNoise * this.gauss(); a.lost = false; a.lostT = 0; a.carrying = false; a.lays = false; a.flee = 0;
      a.tripT0 = a.searchT0 = this.time; a.searched = 0; a.found = null; a.away = false;
    }
    // a place to look for seeds: out along one of the day's directions (see dayDirs), about as far as real trips go
    _newTarget(a) {
      const p = this.p, dirs = this.today.openDirs.length ? this.today.openDirs : this.trails.map((_, i) => i);
      const ang = this.trails[dirs[(this.rand() * dirs.length) | 0]] + this.gauss() * 0.35;
      const reach = Math.min((this.w / 2 - 0.4) / Math.abs(Math.cos(ang) || 1e-9), (this.h / 2 - 0.4) / Math.abs(Math.sin(ang) || 1e-9));
      let d = p.siteMin - (p.siteMean - p.siteMin) * Math.log(1 - this.rand());
      if (d > reach) d = Math.max(Math.min(p.siteMin, reach), reach * (0.55 + 0.45 * this.rand()));
      return { x: Math.cos(ang) * d, y: Math.sin(ang) * d };
    }
    _depart(a) {
      const p = this.p, d = this.today;
      a.follow = false;
      if (a.recruited && this.scentTotal > 0) {            // sniff round the mound for a pile's trail
        let best = 0, ang = 0;
        for (let k = 0; k < 24; k++) { const t = k * Math.PI / 12, v = this.scentAt(Math.cos(t) * 0.3, Math.sin(t) * 0.3); if (v > best) { best = v; ang = t; } }
        if (best > 0.05) { a.follow = true; a.h = ang; a.mem = null; }
      }
      a.recruited = false;
      if (!a.follow) { const t = a.mem || this._newTarget(a); a.tx = t.x; a.ty = t.y; a.h = Math.atan2(t.y, t.x); }
      this._emerge(a);
      a.state = S.OUT; a.giveUp = p.giveUp * (0.8 + 0.4 * this.rand()); a.tripsToday++;
      d.departures++; this.tally.departures++; this.depTimes.push(this.time); this._peak();
      if (d.firstForager === null) { d.firstForager = this.time; this.note("The first foragers have gone out."); }
    }
    // an ant comes in through the tunnel. Those waiting in the entrance chamber touch antennae with it.
    _arrive(a) {
      const p = this.p, d = this.today;
      a.hx = a.hy = 0; a.x = a.y = 0; a.flee = 0;
      const alarmed = this.time - (a.metAt || -1e9) < 240; a.metAt = -1e9; a.chase = 0;
      if (alarmed) this._alarm();                         // it met an intruder out there: those inside are stirred
      if (a.role === "maint") { a.state = S.IDLE; this._meetMaint(a); return; }
      if (alarmed && a.role !== "forager" && p.alarmedReturn !== "yes") {      // THE RULE (a guess, see alarmedReturn): not a safe return. Nobody goes out on the strength of it, and it is soon out again
        a.state = S.REST; a.wakeAt = this.time + 3 + this.rand() * 12; if (a.role === "trail" && a.tripsToday > 0) a.tripsToday = 0;
        return;
      }
      if (a.role === "mound") {
        d.nmpReturns++;
        for (const b of this.ants) if (b.role === "trail" && b.state === S.REST) b.seen++;
        a.state = S.REST; a.wakeAt = this.time + 30 + this.rand() * 60;
        return;
      }
      if (a.role === "trail") {
        d.tpReturns++;
        if (!d.opened) { d.opened = true; this.note("Patrollers have come back safely."); }
        this._meet(false, a, true); this._returned();     // a returning patroller counts as a return in the rate rule
        a.state = S.REST; a.wakeAt = this.time + 60 + this.rand() * 60;
        return;
      }
      this.tally.trips++; this.tally.tripTime += this.time - a.tripT0;
      this.trips.push({ id: a.id, t0: a.tripT0, t1: this.time, search: a.searched, seed: a.carrying, x: a.found ? a.found.x : 0, y: a.found ? a.found.y : 0 });
      if (this.trips.length > 4000) this.trips.splice(0, 1000);
      this.retTimes.push(this.time);
      if (a.carrying) {
        a.carrying = false; this.delivered++; d.seeds++; this.pantry = Math.min(this.pantryMax, this.pantry + 1); this._seedIn(); this._husk();
        this._meet(a.lays, a); this._returned();
        a.lays = false; a.state = S.UNLOAD; a.t = p.unloadTime * (0.7 + 0.6 * this.rand());
      } else { this.tally.emptyTrips++; this._wait(a, true); }
    }
    // THE RULE as measured in the field (Prabhakar, Dektar & Gordon 2012), used with every ant walking when leaveRule is
    // "rate": the colony's leaving rate, in real ants a second, goes up by rateC for each forager that comes back with
    // food and down by rateQ for each that leaves, and never below rateFloor once patrollers are back. How many leave in
    // a moment is a matter of chance at that rate. Which of the waiting foragers go is this page's addition: the more
    // meetings one has had lately, the likelier it is. (Colony time uses the same rule without walking the ants.)
    _rateLeave(dt) {
      const p = this.p, d = this.today;
      if (this.day === 0 || d.over) { this.alpha = 0; return; }
      if (d.opened && this.alpha < p.rateFloor) this.alpha = p.rateFloor;
      let go = this.alpha > 0 ? this._poisson(this.alpha * dt / p.standIn) : 0; if (!go) return;
      const waiting = []; let total = 0;
      for (const a of this.ants) if (a.role === "forager" && a.state === S.CHAMBER) { waiting.push(a); total += 1 + Math.max(0, this.stirred(a)); }
      while (go-- > 0 && waiting.length) {
        let r = this.rand() * total, i = 0;
        for (; i < waiting.length - 1; i++) { r -= 1 + Math.max(0, this.stirred(waiting[i])); if (r <= 0) break; }
        const a = waiting[i]; total -= 1 + Math.max(0, this.stirred(a)); waiting[i] = waiting[waiting.length - 1]; waiting.pop();
        a.state = S.LEAVING; a.t = this._range(p.leaveDelay) + p.tunnelTime;
        this.alpha = Math.max(d.opened ? p.rateFloor : 0, this.alpha - p.rateQ * p.standIn);
      }
    }
    _returned(n = 1) { if (this.p.leaveRule === "rate") this.alpha = Math.min(this.p.rateMax, this.alpha + this.p.rateC * this.p.humidity * this.p.standIn * n); }
    // a forager starts its wait with nothing remembered: mt holds the times of its recent meetings with ants coming in
    // from outside, mn of those with nest maintenance workers that count against them
    _wait(a, fresh) {
      a.state = S.CHAMBER; a.e = 0; a.mm = 0; a.mt = []; a.mn = []; a.go = false; a.alone = false; a.ms = 0; a.lastStim = this.time; a.patience = this._range(this.p.patience);
      a.came = this.time; a.stayFor = this.p.leaveRule === "rate" || !this.p.stay || !a.tripsToday ? Infinity : this._range(this.p.stay);
      this.today.ups++;
      if (fresh || !a.wentDown) a.freshAt = this.time;      // just back from a trip, or up for the first time today
    }
    // A forager gives up its wait and goes back down (merge/STEP10.md). While ants are still coming in from outside it
    // comes up to try again in under a minute. Once none has come in for its patience (and it is not just back from a
    // trip itself), it stays down for a good while: that is how the entrance chamber empties when returns stop.
    _goDown(a) {
      const p = this.p;
      a.state = S.DEEP; a.wentDown = true; a.downs = (a.downs || 0) + 1; this.today.downs++;
      a.upAt = this.time + (this.time - Math.max(this._lastIn, a.freshAt || 0) < a.patience ? p.riseBack * (0.5 + this.rand()) : -p.riseAgain * Math.log(1 - this.rand()));
    }
    // An ant comes in, and the others it stands for come in behind it (see _behindIt).
    // Those behind an ant from a pile come in over the time until the next ant from the pile is due, not the next ant of any kind:
    // five meetings bunched together would stir the workers inside far more than five real ants coming in do.
    _meet(fromPile, who, patrol) { this._meetOne(fromPile, who, patrol); this._behindIt(fromPile ? this._inPile : this._in, false, fromPile, who, patrol); }
    // One real ant comes in: each waiting forager touches antennae with it, or not.
    _meetOne(fromPile, who, patrol) {
      this._lastIn = this.time;
      const p = this.p, chance = Math.min(1, (patrol ? p.meetChance : p.meetForager) * p.humidity);
      for (const b of this.ants) {
        if (b.role !== "forager" || b.state !== S.CHAMBER) continue;
        b.lastStim = this.time;
        if (this.rand() >= chance) continue;
        (b.mt || (b.mt = [])).push(this.time); b.ms = (b.ms || 0) + 1;        // ms: meetings in this stay, for the record
        if (b.tripsToday > 0) { if (b.mn && b.mn.length) b.mn.shift(); else if (this.rand() < p.leaveAgain) b.go = true; }
        if (fromPile && this.rand() < 0.5) b.recruited = true;
        if (this.watch && who) this._met(who, b, 0, 0, true);
      }
      if (fromPile) this._drawToFood();        // and it stirs the workers that are not foragers
    }
    _stepAnt(a, dt) {
      const p = this.p, d = this.today;
      switch (a.state) {
        case S.DEEP:
          if (d.nmpOut && !d.over && (a.wentDown ? this.time >= a.upAt : this.rand() < dt / p.riseDawn)) this._wait(a);
          return;
        case S.CHAMBER:
          // THE RULE for one waiting forager, in two parts (merge/STEP9.md and STEP10.md).
          // Not yet out today: it waits, and goes out when it has had enough meetings (leaveAt), close together, with
          // ants coming in from outside. A meeting stops counting after exciteLife seconds. That one meeting is not
          // enough, and that they must come close together, is from Greene and Gordon's beads; the number is a guess.
          // Already out today: it waits only a short while (stay). Each meeting has a chance (leaveAgain, see
          // _meetOne) of sending it out again; if none does, it goes back down and comes up to try again. About a
          // third going back down, the lengths of the stays and the number of meetings are from films of the chamber.
          if (!a.mt) { a.mt = []; a.mn = []; }
          while (a.mt.length && this.time - a.mt[0] > p.exciteLife) a.mt.shift();
          while (a.mn.length && this.time - a.mn[0] > p.exciteLife) a.mn.shift();
          a.e = a.mt.length; a.mm = a.mn.length;
          if (d.over) a.state = S.DEEP;
          else if (p.leaveRule !== "rate" && (a.tripsToday > 0 ? a.go : a.e - a.mm >= p.leaveAt)) { a.state = S.LEAVING; a.t = this._range(p.leaveDelay) + p.tunnelTime; a.downs = 0; d.outs++; }
          else if (this.time - a.came > a.stayFor || this.time - a.lastStim > a.patience) {
            // nobody it met sent it out. Now and then one that has been out today goes out all the same (leaveAlone), as on film
            if (a.tripsToday > 0 && p.leaveRule !== "rate" && this.rand() < p.leaveAlone) { a.state = S.LEAVING; a.t = this._range(p.leaveDelay) + p.tunnelTime; a.downs = 0; a.alone = true; d.outs++; d.alone++; }
            else this._goDown(a);
          }
          return;
        case S.LEAVING:
          a.t -= dt;
          if (a.t <= 0) { if (d.over) a.state = S.DEEP; else this._depart(a); }
          return;
        case S.UNLOAD: a.t -= dt; if (a.t <= 0) this._wait(a, true); return;
        case S.ENTER: a.t -= dt; if (a.t <= 0) this._arrive(a); return;
        case S.HELD: return;
        case S.REST: this._restPatroller(a); return;
        case S.IDLE: this._restMaint(a, dt); return;
        case S.UP: a.t -= dt; if (a.t <= 0) this._maintOut(a); return;
      }
      // ---- outside ----
      const v = p.speed * a.pace;
      if (a.manual) {                                      // steered by hand: it does not run from anything, and walks where it is told
        a.flee = 0;
        if (this.intruders.length) this._meetIntruder(a, dt, v);
        if (a.state !== S.PICK) { this._manual(a, dt, v); return; }
      }
      if (a.flee > 0) {
        a.flee -= dt;
        const away = Math.atan2(a.y - a.fy, a.x - a.fx) + Math.sin(a.walked * 40) * 0.6;
        this._move(a, dt, 6 * wrap(away - a.h), 0.3, v * 2.8);
        return;
      }
      for (const sp of this.spiders) if (!sp.drop && sp.rest <= 0 && sp.mode !== "leave" && Math.hypot(sp.x - a.x, sp.y - a.y) < 0.35) { a.flee = Math.max(a.flee, 4); a.fx = sp.x; a.fy = sp.y; }
      if (this.intruders.length && a.state !== S.PICK && this._meetIntruder(a, dt, v)) return;
      if (a.state === S.FETCH) { this._fetch(a, dt, v); return; }
      const bx = -a.hx, by = -a.hy;                       // where it believes it is
      if (a.state === S.OUT) {
        if (d.over) { a.state = S.HOME; return; }
        if (a.follow) {                                    // a pile's trail: sniff ahead, left and right, and prefer the way out
          let best = 0.04, turn = null;
          for (const off of [-0.55, 0, 0.55]) {
            const sx = a.x + Math.cos(a.h + off) * 0.25, sy = a.y + Math.sin(a.h + off) * 0.25;
            let s = this.scentAt(sx, sy); if (Math.hypot(sx, sy) > Math.hypot(a.x, a.y)) s *= 1.5;
            if (s > best) { best = s; turn = off; }
          }
          if (turn === null) { a.follow = false; this._search(a, bx, by); return; }
          this._move(a, dt, 3 * turn, 0.15, v);
          if (this._seedNear(a.x, a.y, p.seedSense * 2)) this._search(a, bx, by);
          return;
        }
        const dx = a.tx - bx, dy = a.ty - by;
        if (dx * dx + dy * dy < 0.02) { if (a.role === "forager") this._search(a, a.tx, a.ty); else { a.state = S.PATROL; a.cx = a.tx; a.cy = a.ty; } return; }
        this._move(a, dt, 1.5 * wrap(Math.atan2(dy, dx) - a.h), 0.2, v);
        return;
      }
      if (a.state === S.SEARCH) {
        const el = this.time - a.searchT0, dx = a.cx - bx, dy = a.cy - by;
        const far = dx * dx + dy * dy > Math.pow(p.searchRadius + p.searchGrow * Math.max(0, el - p.searchStay), 2);       // it searches close by first, then wider
        this._move(a, dt, far ? 1.5 * wrap(Math.atan2(dy, dx) - a.h) : 0, p.searchTurn, v);
        const s = this._seedNear(a.x + Math.cos(a.h) * 0.01, a.y + Math.sin(a.h) * 0.01, p.seedSense);
        if (s) this._grab(a, s, el);
        else if (el > a.giveUp || d.over) { a.searched = el; a.mem = d.over ? a.mem : null; a.state = S.HOME; }
        return;
      }
      if (a.state === S.PICK) {
        a.t -= dt;
        if (a.t <= 0) { a.carrying = true; a.mem = { x: -a.hx, y: -a.hy }; a.state = S.HOME; }
        return;
      }
      if (a.state === S.PATROL) { this._patrol(a, dt, v); return; }
      if (a.state === S.CARRY) { this._carry(a, dt, v); return; }
      if (a.state === S.HOME) {
        const dn = Math.hypot(a.x, a.y), hd = Math.hypot(a.hx, a.hy);
        let turn, noise = 0.2;
        if (dn < p.nestCue) turn = 2.5 * wrap(Math.atan2(-a.y, -a.x) - a.h);
        else if (!a.lost && hd > 0.1) turn = 1.5 * wrap(Math.atan2(a.hy, a.hx) - a.h);
        else {      // "I should be home by now": walk a widening spiral round where home ought to be, its turns about
          // 65 cm apart (the mound guides an ant in from 60), so that no ground is missed and the mound is found in the end. (Wandering at random, as this once
          // did, left an ant or two out all afternoon on some days.)
          a.lost = true; a.lostT += dt; noise = 0.3;
          const R = Math.sqrt(0.09 + 0.65 * p.speed * a.lostT / Math.PI);
          turn = 2 * wrap(Math.atan2(-a.hy, -a.hx) + Math.PI / 2 + Math.atan(3 * (hd - R)) - a.h);
          // After a quarter of an hour of that it goes by the lie of the land instead, and walks in. (An ant that believed
          // home lay beyond the edge of the ground shown would otherwise circle that place for ever. That real ones
          // know their ground by landmarks is measured for trunk trails; that this is what a lost one falls back on is a guess.)
          if (a.lostT > 900) { turn = 1.5 * wrap(Math.atan2(-a.y, -a.x) - a.h); noise = 0.45; }
        }
        this._move(a, dt, turn, noise, v * (a.carrying ? 0.9 : 1));
        if (a.lays) this._dab(a.x, a.y, 0.5 * v * dt / SCENT / this.k);      // five real ants lay what one ant standing for five lays
        if (Math.hypot(a.x, a.y) < 0.05) {
          // back at the nest it knows exactly where it is, and corrects the place it remembers by the error it built up
          if (a.mem && a.carrying) { a.mem.x += a.hx + a.x; a.mem.y += a.hy + a.y; }
          if (this.holdReturns && a.role === "forager") { a.state = S.HELD; this.held.push(a); return; }
          a.state = S.ENTER; a.t = p.tunnelTime;
        }
      }
    }
    _search(a, cx, cy) { a.state = S.SEARCH; a.cx = cx; a.cy = cy; a.searchT0 = this.time; }
    _grab(a, s, searched) {
      // a seed with several more beside it is a pile someone dropped: worth a scent trail on the way home
      let near = 0; if (s.pile) for (const o of this.seeds) if (o.pile === s.pile && o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 0.2) near++;
      this._takeSeed(s, a);
      a.lays = this.p.pileTrail && near >= 3; a.found = { x: a.x, y: a.y };
      a.searched = searched; a.state = S.PICK; a.t = this.p.pickTime;
    }

    // ---------- one ant steered by hand ----------
    // The page sets inFwd (0 to 1) and inTurn (radians a second). Everything else is the ant's own: it picks up a seed
    // it comes upon, goes down the entrance when it reaches it, and waits its turn in the chamber like any other.
    take(a) {
      a.manual = true; a.inFwd = 0; a.inTurn = 0; a.flee = 0; a.follow = false;
      if (a.role === "maint") { if (a.job) this._letGo(a); if (a.state === S.FETCH) a.state = S.HOME; return; }      // it keeps what it was doing: carrying its load, or going home
      if (this.isOut(a) && a.state !== S.PICK) { a.state = a.carrying ? S.HOME : a.role === "forager" ? S.SEARCH : S.PATROL; a.searchT0 = this.time; }
    }
    // The 3D view has moved it aside, or held it back, at a grass stem, which the colony knows nothing of. Its sense of the way home goes with it.
    nudge(a, x, y, short) {
      const dx = x - a.x, dy = y - a.y, ca = Math.cos(a.bias), sa = Math.sin(a.bias);
      a.x = x; a.y = y; a.walked -= short; a.hx -= (dx * ca - dy * sa) * a.scale; a.hy -= (dx * sa + dy * ca) * a.scale;
    }
    release(a) {
      if (!a.manual) return;
      a.manual = false; a.inFwd = 0; a.inTurn = 0; a.atEdge = false;
      if (a.role === "maint") { if (this.isOut(a)) a.state = a.load ? S.CARRY : S.HOME; return; }
      if (this.isOut(a) && a.state !== S.PICK) {
        if (a.carrying || a.role !== "forager" || this.today.over) a.state = S.HOME;
        else { this._search(a, -a.hx, -a.hy); a.giveUp = this.p.giveUp; }
      }
    }
    // bring a forager up from the deeper nest to wait in the entrance chamber
    comeUp(a) { if (a.role === "forager" && a.state === S.DEEP) this._wait(a, true); return a.state === S.CHAMBER; }
    _manual(a, dt, v) {
      a.atEdge = false;
      this._move(a, dt, a.inTurn, 0, v * a.inFwd * (a.carrying ? 0.9 : 1));
      if (!a.away && Math.hypot(a.x, a.y) > 0.15) a.away = true;
      if (a.carrying && a.lays && a.inFwd) this._dab(a.x, a.y, 0.5 * v * dt / SCENT / this.k);
      if (a.role === "maint") {
        // soil is put down once it is a few centimeters from the entrance, rubbish when it reaches the midden; then home and down
        const far = Math.hypot(a.x, a.y);
        if (!a.load && !this.today.over && this.debrisWaiting > 0) { const q = this.debris.find(q => q.at === 0 && Math.hypot(q.x - a.x, q.y - a.y) < 0.035); if (q) { this.debrisWaiting--; this._lift(a, q); return; } }
        if (a.load === "stick") { if (far > this.p.moundEdge - 0.04) { this._putDown("stick", a.x, a.y, a); a.load = null; a.state = S.HOME; } return; }
        if (a.load === "soil" ? far > this.p.soilDrop[0] + 0.02 : a.load === "husk" && Math.hypot(a.x - this.middenXY.x, a.y - this.middenXY.y) < 0.09) { this._putDown(a.load, a.x, a.y); a.load = null; a.state = S.HOME; }
        else if (!a.load && far < 0.05) { a.state = S.ENTER; a.t = this.p.tunnelTime; }
        return;
      }
      if (a.role === "forager" && !a.carrying) {
        a.state = S.SEARCH;
        const s = this._seedNear(a.x + Math.cos(a.h) * 0.01, a.y + Math.sin(a.h) * 0.01, this.p.seedSense);
        if (s) { this._grab(a, s, this.time - a.searchT0); return; }
      }
      // at the entrance it goes down, if it has a seed, or the day is over, or it has been away and come back
      if (Math.hypot(a.x, a.y) < 0.05 && (a.carrying || this.today.over || (a.away && this.time - a.tripT0 > 30))) {
        if (a.mem && a.carrying) { a.mem.x += a.hx + a.x; a.mem.y += a.hy + a.y; }
        a.state = S.ENTER; a.t = this.p.tunnelTime;
      }
    }

    // ---------- patrollers ----------
    _restPatroller(a) {
      const p = this.p, d = this.today;
      if (a.e) a.e = a.e < 0.01 ? 0 : a.e * this._decay;
      const alarm = this.intruders.length > 0 && !d.over;
      if ((!this.patrolling && !alarm) || this.day === 0) return;
      if (a.role === "mound") {
        if (this.time < a.wakeAt) return;
        if (!d.nmpOut) { d.nmpOut = true; this.note("Nest mound patrollers have come out."); }
        this._emerge(a); a.state = S.PATROL; a.plan = "mound"; a.cx = a.cy = 0; a.ring = alarm ? 0.25 : 0.07; a.t = this._range(p.moundTrip);
        return;
      }
      if (!this.patrolling) return;
      if (a.tripsToday === 0 && a.wakeAt === Infinity) { if (a.seen >= a.need) a.wakeAt = this.time + this._range(p.leaveDelay); return; }
      if (this.time < a.wakeAt) return;
      this._emerge(a); a.tripsToday++;
      if (a.tripsToday === 1) {            // first a zigzag round the mound
        a.state = S.PATROL; a.plan = "circuit"; a.cx = a.cy = 0; a.ring = 0.5 + this.rand() * 0.9; a.t = this._range(p.circuitTrip);
        if (!d.tpOut) { d.tpOut = true; this.note("Trail patrollers have gone out."); }
      } else {                             // then out along one of the colony's directions, one not yet opened if there is one
        const busy = new Set(this.ants.filter(b => b.role === "trail" && b !== a && this.isOut(b)).map(b => b.dir));
        let free = d.openDirs.filter(i => !busy.has(i));
        if (!free.length) free = d.openDirs;
        a.dir = free[(this.rand() * free.length) | 0];
        const ang = this.trails[a.dir], reach = Math.min((this.w / 2 - 0.5) / Math.abs(Math.cos(ang) || 1e-9), (this.h / 2 - 0.5) / Math.abs(Math.sin(ang) || 1e-9));
        const dist = Math.min(reach, 3 + this.rand() * 2);
        a.plan = "trail"; a.tx = Math.cos(ang) * dist; a.ty = Math.sin(ang) * dist; a.h = ang; a.state = S.OUT;
        a.ring = 0.6; a.t = Math.max(120, p.trailTrip - 2.3 * dist / (p.speed * a.pace));      // time left to look about at the far end
      }
    }
    _patrol(a, dt, v) {
      const p = this.p, dx = a.cx - a.x, dy = a.cy - a.y, far = Math.hypot(dx, dy);
      a.t -= dt;
      if (a.t <= 0 || this.today.over) { a.state = S.HOME; return; }
      const turn = far > a.ring ? 2.5 * wrap(Math.atan2(dy, dx) - a.h) : 0;
      this._move(a, dt, turn, a.plan === "mound" ? 1.6 : 0.8, a.plan === "mound" ? v * 0.5 : v);
    }

    // ---------- colony time: a trip is a length of time, and the published rate rule sends foragers out ----------
    searchMean() { return this.p.searchBase + this.p.searchK / Math.max(0.05, this.p.seedDensity); }
    _searchTime() { return this.p.searchBase - (this.p.searchK / Math.max(0.05, this.p.seedDensity)) * Math.log(1 - this.rand()); }
    stepColony(seconds) {
      if (this.dead) { this.time += seconds; this.clock = (this.clock + seconds) % DAY; return; }
      if (this.clockKind !== "colony") this._toColony();
      const p = this.p, slot = p.rateSlot;
      this._slotAcc += seconds;
      while (this._slotAcc >= slot) {
        // nothing can happen overnight: skip to sunrise in one stride
        if (this.today.over && this._quiet && this._slotAcc > 60) {
          const toSunrise = ((p.sunrise - this.clock + DAY) % DAY) || DAY;
          const whole = Math.max(slot, Math.floor(Math.min(this._slotAcc, toSunrise) / slot) * slot);
          this._slotAcc -= whole; this._tick(whole);
          if (!this.today.over) this._quiet = false;
          continue;
        }
        this._slotAcc -= slot; this._tick(slot);
        this._slot(slot);
      }
      for (const a of this.ants) if (a.state === S.TRIP) this._place(a);
    }
    _slot(slot) {
      const p = this.p, d = this.today, now = this.time;
      let fed = 0, quiet = true, ready = null, maint = 0;
      for (const a of this.ants) {
        if (a.role === "maint") { maint++; continue; }
        if (a.state === S.TRIP) {
          quiet = false;
          if (now >= a.tE) fed += this._back(a);
        } else if (a.role !== "forager") { if (a.state === S.REST && this.patrolling && this.day > 0) { quiet = false; this._sendPatroller(a); } }
        else if ((a.state === S.CHAMBER || a.state === S.DEEP) && !d.over && a.readyAt <= now) (ready || (ready = [])).push(a);
      }
      this._quiet = quiet;
      this._maintSlot(slot, maint);
      if (d.over) { this.alpha = 0; return; }
      // Prabhakar, Dektar & Gordon 2012, in real ants: rate = max(rate - q * left + c * returned, floor); left ~ Poisson(rate)
      const c = p.rateC * p.humidity;
      this.alpha = Math.min(p.rateMax, Math.max(this.alpha - p.rateQ * this._lastD + c * (fed - p.maintDamps * this._dampNow) * p.standIn, d.opened ? p.rateFloor : 0));
      let go = ready ? Math.min(ready.length, this._poisson(this.alpha * slot / p.standIn)) : 0;
      this._lastD = go * p.standIn;
      while (go-- > 0) {
        const k = (this.rand() * ready.length) | 0, a = ready[k]; ready[k] = ready[ready.length - 1]; ready.pop();
        this._tripOut(a);
      }
    }
    _tripOut(a) {
      const p = this.p, d = this.today, now = this.time, v = p.speed * a.pace;
      const t = a.mem || this._newTarget(a), dist = Math.hypot(t.x, t.y);
      let search = this._searchTime();
      const give = p.giveUp * (0.8 + 0.4 * this.rand());
      a.willCarry = search <= give; if (!a.willCarry) search = give;
      a.sx = t.x; a.sy = t.y; a.tripT0 = now; a.tA = now + 1.06 * dist / v; a.tF = a.tA + search; a.tE = a.tF + p.pickTime + 1.06 * dist / (v * 0.9) + p.tunnelTime;
      a.searched = search; a.state = S.TRIP; a.plan = ""; a.tripsToday++;
      d.departures++; this.tally.departures++; this.depTimes.push(now); this._peak();
      if (d.firstForager === null) { d.firstForager = now; this.note("The first foragers have gone out."); }
    }
    _back(a) {          // returns 1 if it came back with a seed
      const p = this.p, d = this.today, now = this.time;
      a.x = a.y = 0;
      if (a.role === "mound") {
        d.nmpReturns++; for (const b of this.ants) if (b.role === "trail" && b.state === S.REST) b.seen++;
        a.state = S.REST; a.wakeAt = now + 30 + this.rand() * 60; return 0;
      }
      if (a.role === "trail") {
        d.tpReturns++;
        if (!d.opened) { d.opened = true; this.note("Patrollers have come back safely."); }
        a.state = S.REST; a.wakeAt = now + 60 + this.rand() * 60;
        return 1;                                         // a returning patroller counts as a return in the rule
      }
      if (this.holdReturns) { a.state = S.HELD; a.carrying = a.willCarry; this.held.push(a); return 0; }
      this.tally.trips++; this.tally.tripTime += now - a.tripT0;
      this.trips.push({ id: a.id, t0: a.tripT0, t1: now, search: a.searched, seed: a.willCarry, x: a.sx, y: a.sy });
      if (this.trips.length > 4000) this.trips.splice(0, 1000);
      this.retTimes.push(now);
      a.state = S.CHAMBER; a.carrying = false; a.readyAt = now + p.unloadTime + (p.leaveDelay[0] + p.leaveDelay[1]) / 2 + p.tunnelTime;
      if (!a.willCarry) { this.tally.emptyTrips++; a.mem = null; return 0; }
      a.mem = { x: a.sx + this.gauss() * 0.2, y: a.sy + this.gauss() * 0.2 };      // it will go back to about where it found the seed
      this.delivered++; d.seeds++; this.pantry = Math.min(this.pantryMax, this.pantry + 1); this._seedIn(); this._husk();
      return 1;
    }
    _sendPatroller(a) {
      const p = this.p, d = this.today, now = this.time;
      if (a.role === "mound") {
        if (now < a.wakeAt) return;
        if (!d.nmpOut) { d.nmpOut = true; this.note("Nest mound patrollers have come out."); }
        a.plan = "mound"; a.sx = a.sy = 0; a.tripT0 = a.tA = now; a.tF = a.tE = now + this._range(p.moundTrip);
      } else {
        if (a.tripsToday === 0 && a.wakeAt === Infinity) { if (a.seen >= a.need) a.wakeAt = now + this._range(p.leaveDelay); return; }
        if (now < a.wakeAt) return;
        a.tripsToday++;
        if (a.tripsToday === 1) {
          a.plan = "circuit"; a.ring = 0.5 + this.rand() * 0.9; const ang = this.rand() * 6.283;
          a.sx = Math.cos(ang) * a.ring; a.sy = Math.sin(ang) * a.ring; a.tripT0 = a.tA = now; a.tF = a.tE = now + this._range(p.circuitTrip);
          if (!d.tpOut) { d.tpOut = true; this.note("Trail patrollers have gone out."); }
        } else {
          const free = d.openDirs;
          a.dir = free[(this.rand() * free.length) | 0];
          const ang = this.trails[a.dir], reach = Math.min((this.w / 2 - 0.5) / Math.abs(Math.cos(ang) || 1e-9), (this.h / 2 - 0.5) / Math.abs(Math.sin(ang) || 1e-9));
          const dist = Math.min(reach, 3 + this.rand() * 2), leg = dist / (p.speed * a.pace);
          a.plan = "trail"; a.sx = Math.cos(ang) * dist; a.sy = Math.sin(ang) * dist; a.tripT0 = now; a.tA = now + leg; a.tE = now + Math.max(p.trailTrip, 2 * leg + 120); a.tF = a.tE - leg;
        }
      }
      a.willCarry = false; a.state = S.TRIP;
    }
    // where an ant on a trip is drawn: out along the line, about its place, and back
    _place(a) {
      const now = this.time, wob = Math.sin(a.id * 12.9898 + now * 0.05), wob2 = Math.cos(a.id * 78.233 + now * 0.043);
      if (now < a.tA) { const k = (now - a.tripT0) / Math.max(1e-6, a.tA - a.tripT0); a.x = a.sx * k; a.y = a.sy * k; a.h = Math.atan2(a.sy, a.sx); a.carrying = false; }
      else if (now < a.tF) {
        const r = a.plan === "mound" ? 0.06 : 0.45;
        a.x = a.sx + wob * r; a.y = a.sy + wob2 * r; a.h = (a.id + now * 0.1) % 6.283; a.carrying = false;
      } else { const k = Math.max(0, (a.tE - now) / Math.max(1e-6, a.tE - a.tF)); a.x = a.sx * k; a.y = a.sy * k; a.h = Math.atan2(-a.sy, -a.sx); a.carrying = a.willCarry; }
      a.walked = now * this.p.speed;
    }
    _toColony() {
      const p = this.p, now = this.time;
      for (const a of this.ants) {
        if (a.role === "maint") {                          // whatever it carries is put down, and it is back inside
          if (a.stick) { const to = this._edgeSpot(a.stick); this._putDown("stick", to.x, to.y, a); a.load = null; }
          this._letGo(a);
          if (a.load) { const q = this._loadSpot(a.load); this._putDown(a.load, q.x, q.y); a.load = null; }
          a.state = S.IDLE; a.x = a.y = 0; a.flee = 0; a.manual = false; continue;
        }
        const v = p.speed * a.pace, home = Math.hypot(a.x, a.y) / v + p.tunnelTime;
        switch (a.state) {
          case S.OUT: case S.SEARCH: case S.PICK: case S.HOME: case S.PATROL: {
            const forager = a.role === "forager", stay = () => forager ? this._searchTime() : Math.max(0, a.t);
            a.sx = a.x; a.sy = a.y;
            if (a.state === S.HOME || a.state === S.PICK) { a.tA = a.tF = now; a.willCarry = a.carrying || a.state === S.PICK; a.tE = now + home + (a.state === S.PICK ? p.pickTime : 0); }
            else {
              if (a.state === S.OUT && !a.follow) { a.sx = a.tx; a.sy = a.ty; a.tA = now + Math.hypot(a.tx - a.x, a.ty - a.y) / v; } else a.tA = now;
              a.tF = a.tA + stay(); a.willCarry = forager;
              a.searched = a.tF - (a.state === S.SEARCH ? a.searchT0 : a.tA);
              a.tE = a.tF + Math.hypot(a.sx, a.sy) / v + p.tunnelTime;
            }
            a.state = S.TRIP;
            break;
          }
          case S.ENTER: a.tA = a.tF = now; a.tE = now + Math.max(0, a.t); a.sx = a.sy = 0; a.willCarry = a.carrying; a.state = S.TRIP; break;
          case S.UNLOAD: a.state = S.CHAMBER; a.readyAt = now + Math.max(0, a.t); break;
          case S.LEAVING: case S.CHAMBER: if (a.role === "forager") { a.state = S.CHAMBER; a.readyAt = now; } break;
          case S.DEEP: a.readyAt = now; break;
        }
        a.flee = 0;
      }
      // the leaving rate picks up from what the ants were just doing
      let recent = 0; for (let i = this.depTimes.length - 1; i >= 0 && this.depTimes[i] > now - 120; i--) recent++;
      this.alpha = Math.max(this.today.opened && !this.today.over ? p.rateFloor : 0, p.standIn * recent / 120);
      this._lastD = 0; this._slotAcc = 0; this.spiders = []; this.intruders = []; this._behind.length = 0; this.clockKind = "colony";
    }
    _toAnt() {
      const p = this.p, now = this.time, d = this.today;
      for (const a of this.ants) {
        if (a.state === S.TRIP) {
          this._place(a);
          a.hx = -a.x; a.hy = -a.y; a.bias = 0; a.scale = 1; a.lost = false; a.lostT = 0; a.follow = false; a.lays = false; a.found = null;
          if (a.role !== "forager") {
            if (now >= a.tF) a.state = S.HOME;
            else if (now < a.tA) { a.state = S.OUT; a.tx = a.sx; a.ty = a.sy; a.t = a.tF - a.tA; a.ring = 0.6; }
            else { a.state = S.PATROL; a.cx = a.plan === "trail" ? a.sx : 0; a.cy = a.plan === "trail" ? a.sy : 0; a.ring = a.plan === "mound" ? 0.07 : a.plan === "trail" ? 0.6 : a.ring; a.t = a.tF - now; }
          } else if (now < a.tA) { a.state = S.OUT; a.tx = a.sx; a.ty = a.sy; a.giveUp = p.giveUp; }
          else if (now < a.tF) { this._search(a, a.sx, a.sy); a.searchT0 = a.tA; a.giveUp = p.giveUp; }
          else { a.state = S.HOME; a.carrying = a.willCarry; if (a.carrying) a.mem = { x: a.sx, y: a.sy }; a.searched = a.tF - a.tA; }
        } else if (a.role === "forager" && a.state === S.CHAMBER) {
          if (a.readyAt > now) { a.state = S.UNLOAD; a.t = a.readyAt - now; }
          else if (d.over || !d.nmpOut) a.state = S.DEEP;
          else this._wait(a);
        }
      }
      this.clockKind = "ant";
    }
    // either clock: `speed` is how many times faster than real time the page is running
    advance(seconds, kind = "ant") {
      if (kind === "colony") return this.stepColony(seconds);
      let left = seconds;
      while (left > 1e-9) { const dt = Math.min(0.5, left); this.step(dt); left -= dt; }
    }
    // everyone is in for the day: go straight to five minutes before the next sunrise
    // Night, as the page means it: the day's work is over, everyone is in, and sunrise is more than five minutes off.
    // (Without that last part, a second skip in the five minutes before sunrise went on to the sunrise after it, and
    // the day in between never dawned: the page, which skips by itself, then stayed at "day 1" for good.)
    get night() { return this.today.over && !this.dead && ((this.p.sunrise - this.clock + DAY) % DAY) > 300 && !this.ants.some(a => this.isOut(a)); }
    // The day as a calendar counts it. A day's work is counted from its sunrise, so from midnight to sunrise it is already the next one.
    get dayShown() { return this._dawned ? this.day : this.day + 1; }
    skipNight() {
      if (!this.night) return false;
      const gap = ((this.p.sunrise - 300 - this.clock + DAY) % DAY);
      this._tick(gap);
      return true;
    }

    // ---------- things that disturb the colony (merge/FACTS-tasks.md, merge/STEP6.md) ----------
    // The lab's setting: the same disturbance every morning, each at the hour it came in the field.
    _disturbToday() {
      const p = this.p, d = this.today, since = this.clock - p.sunrise;
      if (p.disturb === "rain") { d.disturbed = true; this.flood(); }
      else if (p.disturb === "debris") { if (since >= 5400) { d.disturbed = true; this.addDebris(); } }
      else if (p.disturb === "intruders") { if (d.nmpOut) { d.disturbed = true; this.addIntruders(); } }
    }
    // Debris dumped by the entrance, as Gordon dumped toothpicks. Nest maintenance workers carry it to the mound's edge.
    addDebris(n = this.n(this.p.debrisLoads)) {
      const t0 = this.rand() * 6.283;
      for (let i = 0; i < n; i++) { const t = t0 + this.gauss() * 0.6, r = 0.07 + this.rand() * 0.11; this.debris.push({ x: Math.cos(t) * r, y: Math.sin(t) * r, rot: this.rand() * 3.1416, at: 0 }); }
      this.debrisWaiting += n; this.note("Debris has been dumped by the nest entrance.");
      return n;
    }
    // Rain: silt washed into the entrance and the tunnels. It is carried out before anything else.
    flood(n = this.n(this.p.floodLoads)) { this.silt += n; this.note("Rain has washed silt into the nest entrance."); return n; }
    // Ants of another species, put on the mound. They circle about, dodge the patrollers, and leave when they have been
    // chased enough, or within the hour.
    addIntruders(n = this.n(this.p.intruders)) {
      if (this.clockKind !== "ant") return 0;
      for (let i = 0; i < n; i++) { const t = this.rand() * 6.283, r = 0.15 + this.rand() * 0.15; this.intruders.push({ id: -(++this._pileId) - 1000, x: Math.cos(t) * r, y: Math.sin(t) * r, h: this.rand() * 6.283, walked: 0, t: 0, harried: 0, leaving: false, gone: false }); }
      this.note("Ants of another species are on the nest mound."); this.today.alarms++;
      return n;
    }
    _stepIntruder(q, dt) {
      const p = this.p, v = p.speed * 1.1, r = Math.hypot(q.x, q.y);
      q.t += dt;
      let near = null, nd = 0.2;                           // the nearest patroller: it dodges one that is close
      for (const a of this.ants) if ((a.role === "mound" || a.role === "trail") && this.isOut(a)) { const d = Math.hypot(a.x - q.x, a.y - q.y); if (d < nd) { nd = d; near = a; } }
      if (near) { let at = 0; for (const a of this.ants) if ((a.role === "mound" || a.role === "trail") && this.isOut(a) && Math.hypot(a.x - q.x, a.y - q.y) < 0.2) at++; q.harried += dt * Math.min(1, at * p.standIn / p.intruderCrowd); }
      if (!q.leaving && (q.harried >= p.intruderHarried || q.t >= p.intruderStay || this.today.over)) q.leaving = true;
      let target, speed = v, noise = 0.8;
      if (q.leaving) { target = Math.atan2(q.y, q.x); speed = v * 1.8; noise = 0.2; if (r > 1.6) { q.gone = true; return; } }
      else if (near) { target = Math.atan2(q.y - near.y, q.x - near.x) + 0.9 * Math.sin(q.walked * 25); speed = v * 1.2; }
      else target = r > 0.4 ? Math.atan2(-q.y, -q.x) : r < 0.1 ? Math.atan2(q.y, q.x) : q.h;      // it circles about on the mound
      q.h += Math.max(-4 * dt, Math.min(4 * dt, wrap(target - q.h))) + noise * Math.sqrt(dt) * this.gauss();
      q.x += Math.cos(q.h) * speed * dt; q.y += Math.sin(q.h) * speed * dt; q.walked += speed * dt;
    }
    // An ant outside near an intruder. Any ant that brushes past one carries the news in. A patroller goes for it, for up
    // to three quarters of a minute, then goes in to stir the others. Returns true if this took up the ant's step.
    _meetIntruder(a, dt, v) {
      const patroller = a.role === "mound" || a.role === "trail";
      let q = null, bd = patroller ? 0.3 : 0.08;
      for (const o of this.intruders) { if (o.leaving) continue; const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; q = o; } }
      if (!q) return false;
      a.metAt = this.time;
      if (!patroller || a.manual || this.today.over || a.state === S.TRIP) return false;
      a.chase = (a.chase || 0) + dt;
      if (a.chase > 45) { a.state = S.HOME; if (Math.hypot(a.x, a.y) > 0.12) return false; }
      else if (a.state !== S.PATROL) { a.state = S.PATROL; a.plan = "mound"; a.cx = a.cy = 0; a.ring = 0.25; a.t = 60; }
      if (a.state === S.HOME) return false;
      a.t = Math.max(a.t, 10);
      this._move(a, dt, 4 * wrap(Math.atan2(q.y - a.y, q.x - a.x) - a.h), 0.3, v * 1.5);
      return true;
    }
    // THE RULE for intruders (a guess, see alarmDraw): an ant that comes in from meeting an intruder stirs those inside.
    // Resting mound patrollers go straight out. Each meeting with such an ant has a small chance of sending an idle
    // nest maintenance worker out as a mound patroller, and it stays one. This is called once for each real ant that
    // comes in: the ant shown, and each of those it stands for as they follow it in. Until step fourteen the rule
    // was a number of meetings close together (2 to 12, each ant its own), and the ant shown brought all the meetings
    // of those it stood for at a stroke: the third rule built that way, and the third to give a different answer
    // with every ant shown (see _drawToFood and merge/STEP14.md).
    _alarm() {
      this._alarmOne();
      const more = this.p.standIn - 1, q = this._inAlarm; if (more < 1) return;
      q.gap = (q.gap + Math.min(60, this.time - q.last)) / 2; q.last = this.time;
      for (let i = 0; i < more; i++) this._behind.push({ t: this.time + this.rand() * q.gap, alarm: true });
    }
    _alarmOne() {
      const p = this.p, d = this.today, chance = Math.min(1, p.meetChance);
      if (d.over || this.day === 0) return;
      let patrollers = this.count("mound") + this.count("trail");
      for (const b of this.ants) {
        if (b.role === "mound" && b.state === S.REST) { b.wakeAt = Math.min(b.wakeAt, this.time + 2 + this.rand() * 8); continue; }
        if (b.role !== "maint" || b.state !== S.IDLE || this.rand() >= chance) continue;
        b.al = (b.al || 0) + 1;                            // how stirred it is by the news
        if (patrollers >= this.n(p.patrolMost) || this.ants.length >= this.n(p.maxShown) || this.rand() >= 1 / p.alarmDraw) continue;
        if (!this.changeTask(b, "mound", "alarm")) continue;
        patrollers++; b.al = 0; b.wakeAt = this.time + 2 + this.rand() * 8;
        if (!d.alarmSaid) { d.alarmSaid = true; this.note("A nest maintenance worker has gone out as a patroller, to the intruders."); }
      }
    }

    // ---------- the page's tools ----------
    addPile(x, y, n) {
      const id = ++this._pileId, r = 0.05 * Math.sqrt(n);
      for (let i = 0; i < n; i++) { const t = this.rand() * 6.283, d = r * Math.sqrt(this.rand()); this._addSeed(x + Math.cos(t) * d, y + Math.sin(t) * d, n >= 4 ? id : -1); }
      return id;
    }
    piles() {
      const by = new Map();
      for (const s of this.seeds) if (s.pile > 0) { const q = by.get(s.pile) || { n: 0, x: 0, y: 0, left: 0 }; q.n++; q.x += s.x; q.y += s.y; q.left += s.left || 1; by.set(s.pile, q); }
      // n: seeds drawn. real: real seeds still in the pile (an ant takes as many at a time as it stands for)
      return [...by.values()].map(q => ({ n: q.n, real: q.left * this.p.standIn, x: q.x / q.n, y: q.y / q.n }));
    }
    scatter(x, y, r = 1.2) {
      for (let j = 0; j < this.sh; j++) for (let i = 0; i < this.sw; i++)
        if (Math.hypot((i + 0.5) * SCENT - this.w / 2 - x, (j + 0.5) * SCENT - this.h / 2 - y) < r) { this.scentTotal -= this.scent[j * this.sw + i]; this.scent[j * this.sw + i] = 0; }
      let n = 0, dropped = 0;
      for (const a of this.ants) {
        if (!this.isOut(a) || a.state === S.TRIP) continue;
        const d = Math.hypot(a.x - x, a.y - y); if (d > r) continue;
        n++; a.flee = 12 + this.rand() * 8 - 6 * d / r; a.fx = x; a.fy = y; a.h = Math.atan2(a.y - y, a.x - x) + (this.rand() - 0.5);
        if (a.carrying && this.rand() < 0.7) { a.carrying = false; a.lays = false; this._addSeed(a.x, a.y, 0); dropped++; if (a.state === S.HOME) { this._search(a, -a.hx, -a.hy); a.giveUp = this.p.giveUp; } }
      }
      for (const q of this.intruders) if (Math.hypot(q.x - x, q.y - y) < r) q.leaving = true;
      let spooked = false;
      for (const sp of this.spiders) if (sp.mode !== "leave" && Math.hypot(sp.x - x, sp.y - y) < r * 0.7) { sp.mode = "leave"; sp.rest = 0; spooked = true; }
      return { n, dropped, spooked };
    }
    // take every ant within r of (x, y) off the ground; returns how many, by role
    lick(x, y, r) {
      const got = { forager: 0, mound: 0, trail: 0, maint: 0, n: 0, intruders: 0 };
      for (const q of this.intruders) if (Math.hypot(q.x - x, q.y - y) < r) { q.gone = true; got.intruders++; }
      for (let i = this.ants.length - 1; i >= 0; i--) {
        const a = this.ants[i];
        if (this.isOut(a) && Math.hypot(a.x - x, a.y - y) < r) { if (a.carrying) this._addSeed(a.x, a.y, 0); this.ants.splice(i, 1); this._letGo(a); got[a.role]++; got.n++; this.tally.eaten++; }
      }
      for (const a of this.ants) if (this.isOut(a) && a.state !== S.TRIP && Math.hypot(a.x - x, a.y - y) < r * 3.5) { a.flee = Math.max(a.flee, 5); a.fx = x; a.fy = y; }
      return got;
    }
    // the experimenter's hand: take every ant of one role, wherever it is (Gordon 2002 removed patrollers this way)
    remove(role) { const n = this.count(role); for (const a of this.ants) if (a.role === role) this._letGo(a); this.ants = this.ants.filter(a => a.role !== role); return n; }
    releaseHeld() {     // put the collected foragers back on the mound, without their seeds
      for (const a of this.held) if (this.ants.includes(a)) { a.carrying = false; a.x = 0.05; a.y = 0; a.hx = -0.05; a.hy = 0; a.state = this.clockKind === "ant" ? S.HOME : S.CHAMBER; a.readyAt = this.time; }
      this.held = [];
    }
    dropSpider(x, y) {
      if (this.spiders.length) return false;
      this.spiders.push({ x, y, h: this.rand() * 6.283, walked: 0, mode: "hunt", rest: 2, meals: 0, pause: 0, burst: 8, drop: 1 });
      return true;
    }
    _stepSpider(s, dt) {
      const v = this.p.speed;
      if (s.drop > 0) { s.drop = Math.max(0, s.drop - dt / 2); return; }
      if (s.rest > 0) { s.rest -= dt; if (s.rest <= 0 && s.meals >= 3) { s.mode = "leave"; this.note("A spider has eaten its fill and is wandering off."); } return; }
      let target, speed;
      if (s.mode === "leave") {
        target = Math.abs(s.x) / this.w > Math.abs(s.y) / this.h ? (s.x > 0 ? 0 : Math.PI) : (s.y > 0 ? Math.PI / 2 : -Math.PI / 2);
        speed = v * 2.2;
        if (Math.abs(s.x) > this.w / 2 + 0.6 || Math.abs(s.y) > this.h / 2 + 0.6) { s.gone = true; this.note("A spider has gone."); return; }
      } else {
        let prey = null, bd = Infinity;
        for (const a of this.ants) if (this.isOut(a)) { const d = Math.hypot(a.x - s.x, a.y - s.y) * (a.carrying ? 0.8 : 1); if (d < bd) { bd = d; prey = a; } }
        if (!prey) { s.wait = (s.wait || 0) + dt; if (s.wait > 120) s.mode = "leave"; return; }
        const d = Math.hypot(prey.x - s.x, prey.y - s.y);
        target = Math.atan2(prey.y - s.y, prey.x - s.x);
        s.burst -= dt;                                   // spiders move in bursts: creep, freeze, then rush when close
        if (s.burst <= 0) { s.pause = d > 0.9 ? 3 + this.rand() * 5 : 0; s.burst = 8 + this.rand() * 12; }
        if (s.pause > 0) { s.pause -= dt; speed = 0; } else speed = v * (d < 0.8 ? 3.6 : 1.1);
        if (d < 0.1) {
          this.ants.splice(this.ants.indexOf(prey), 1); this._letGo(prey); this.tally.eaten++; s.eaten = (s.eaten || 0) + 1;
          if (prey.carrying) this._addSeed(prey.x, prey.y, 0);
          s.rest = 20; s.meals++; this.note("A spider caught one of my ants.");
          for (const a of this.ants) if (this.isOut(a) && Math.hypot(a.x - s.x, a.y - s.y) < 1) { a.flee = Math.max(a.flee, 8 + this.rand() * 6); a.fx = s.x; a.fy = s.y; }
          return;
        }
      }
      s.h += Math.max(-1.2 * dt, Math.min(1.2 * dt, wrap(target - s.h)));
      s.x += Math.cos(s.h) * speed * dt; s.y += Math.sin(s.h) * speed * dt; s.walked += speed * dt;
    }

    // ---------- summaries ----------
    counts() {
      const c = { ants: this.ants.length, maint: 0, maintOut: 0, maintUp: 0, foragers: 0, patrollers: 0, deep: 0, waiting: 0, unloading: 0, out: 0, searching: 0, carrying: 0, walkingOut: 0, patrolOut: 0, moundOut: 0, trailOut: 0, held: this.held.length, fleeing: 0 };
      const now = this.time;
      for (const a of this.ants) {
        if (a.role === "maint") { c.maint++; if (this.isOut(a)) c.maintOut++; else if (a.state === S.UP || a.state === S.ENTER) c.maintUp++; continue; }
        const forager = a.role === "forager"; if (forager) c.foragers++; else c.patrollers++;
        let st = a.state;
        if (st === S.TRIP) st = !forager ? S.PATROL : now < a.tA ? S.OUT : now < a.tF ? S.SEARCH : S.HOME;
        if (!forager) { if (this.isOut(a)) { c.patrolOut++; if (a.role === "mound") c.moundOut++; else c.trailOut++; } continue; }
        if (a.flee > 0) c.fleeing++;
        if (st === S.DEEP) c.deep++;
        else if (st === S.CHAMBER) { if (this.clockKind === "colony" && a.readyAt > now) c.unloading++; else c.waiting++; }
        else if (st === S.LEAVING) c.waiting++;
        else if (st === S.UNLOAD || st === S.ENTER) c.unloading++;
        else if (st === S.HELD) { /* in the experimenter's box */ }
        else { c.out++; if (st === S.OUT) c.walkingOut++; else if (st === S.SEARCH || st === S.PICK) c.searching++; else if (a.carrying || (a.state === S.TRIP && a.willCarry)) c.carrying++; }
      }
      return c;
    }
    // events a minute over the last `window` seconds, in ants shown (times standIn for real ants)
    perMinute(times, window = 300) { let n = 0; for (let i = times.length - 1; i >= 0 && times[i] > this.time - window; i--) n++; return n * 60 / window; }
    between(times, t0, t1) { let n = 0; for (const t of times) if (t >= t0 && t < t1) n++; return n; }
    phase() {
      const d = this.today;
      if (this.dead) return "dead";
      if (this.day === 0) return "before sunrise";
      if (d.over) return this.ants.some(a => this.isOut(a)) ? "coming in from the heat" : this.clock > 20 * 3600 || this.clock < this.p.sunrise ? "night" : "in for the day";
      if (d.firstForager !== null) return "foraging";
      if (d.tpOut) return "trail patrollers out";
      if (d.nmpOut) return "mound patrollers out";
      return "sunrise";
    }
    clockText() { const m = Math.floor(this.clock / 60); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
    fingerprint() {
      let h = 2166136261 >>> 0;
      const mix = v => { h ^= (Math.round(v * 1000) | 0); h = Math.imul(h, 16777619) >>> 0; };
      for (const a of this.ants) { mix(a.x); mix(a.y); mix(a.h); mix(a.state); }
      mix(this.delivered); mix(this.pantry); mix(this.seeds.length); mix(this.time); mix(this.scentTotal); mix(this.midden); mix(this.moundSoil); mix(this.rubbish); mix(this.silt); mix(this.debrisWaiting); mix(this.intruders.length);
      return ("0000000" + h.toString(16)).slice(-8);
    }
  }

  return { World, S, FACTS, FACT_GROUPS, SOURCES, DEFAULTS, NEXT, fact, cite, describe, DAY, SCENT };
})();
