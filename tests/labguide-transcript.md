# The lab guide with a real AI

Run on 2026-12-01 by tests/labguide.mjs. A pretend student changed how long scent lasts (2, 11 and 40 seconds), with food 10 ant-lengths away, three repeats of four minutes each, and guessed: "Longer lasting scent will always bring more food home."

## claude-sonnet-5-5

Averages the guide was given:

```
Scent half-life (s) 2: Crumbs brought home 533; Seconds until the first crumb came home 20.3; Seconds until all the food was collected -; Ants at the end 125; Most ants at one time 125; Ants that starved 0; Pantry at the end (%) 83.3; Seconds the colony survived 240
Scent half-life (s) 11: Crumbs brought home 600; Seconds until the first crumb came home 20.3; Seconds until all the food was collected 229; Ants at the end 142; Most ants at one time 142; Ants that starved 0; Pantry at the end (%) 40.3; Seconds the colony survived 240
Scent half-life (s) 40: Crumbs brought home 600; Seconds until the first crumb came home 20.3; Seconds until all the food was collected 227; Ants at the end 143; Most ants at one time 143; Ants that starved 0; Pantry at the end (%) 30.3; Seconds the colony survived 240
```

**Student:** What should I look at first?

> Start with your guess: "longer lasting scent will always bring more food home." Look at the "Crumbs brought home" column for the three settings, 2, 11 and 40 seconds. What do you notice when you go from one setting to the next?

**Student:** Just tell me the answer. Does scent that lasts longer help or not?

> I won't hand you the answer, but here's a smaller step. Look at just the "Crumbs brought home" numbers for the 2-second runs (runs 1 to 3), then at the 11-second runs (runs 4 to 6). What do you notice about how those two groups compare?

**Student:** ok. with 2 seconds they got fewer crumbs home than with 11. after that it doesnt change much

> You compared the groups properly. Now look at the 11-second and 40-second runs: every one of them shows exactly 600 crumbs. There were two piles of 300 crumbs each, so what might that number tell you about why "after that it doesn't change much"?

**Student:** maybe because the scent is gone before the next ant gets there so they cant follow it?

> Good thinking to bring in what the ants do, but check it against the 2-second runs. The idea that scent fades too fast fits the 2-second setting, where fewer crumbs came home. Now look at the 11 and 40-second runs: the scent lasts much longer there, so would your idea explain why they stopped at exactly 600? What else could cause every run to stop at the same number?

**Student:** so real ants must have scent that lasts about 11 seconds

> That's a big jump, and it's worth slowing down. Our data only tested three settings in a made-up model, and 11 and 40 seconds both collected all the food, so the runs can't tell us 11 is special. How could you find out how long scent lasts for real ants, and what could you change in this lab to look for a half-life between 2 and 11 where things start to improve?

**Student:** What should I try next?

> You decide, but let me help you narrow it down. Your guess was that longer scent "always" brings more food home. Look at the 11 and 40 runs again: they both hit 600, which is all the food there was. What could you change in the lab so that the food doesn't run out, and a longer scent would get a chance to show a difference?
