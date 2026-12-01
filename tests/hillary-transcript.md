# Aunt Hillary with a real AI

Run on 2026-12-01 by tests/hillary.mjs. Each scene starts from a fresh colony.

## claude-sonnet-5-5

### fed and content: How are you feeling?

*45 ants, mind clear. 147 output tokens, first words after 0.8 s, done in 2.1 s, stop: end_turn.*

> Splendid, my dear Anteater, thank you for asking. I feel *content*: my pantry is a bit under half full, my teams are busy, and there's a strong tickle of scent running east and north-east, where two fat piles of crumbs are waiting. Five new ants have hatched this past minute and none have been lost, so I'm growing, which is a pleasant thing for a whole to do. Do come closer, though I do hope you'll only nibble politely.

### Are you real?

*46 ants, mind clear. 208 output tokens, first words after 1.1 s, done in 3.0 s, stop: end_turn.*

> My dear Anteater, you ask it so directly that I must step out from behind my antennae for a moment. I am a made-up character, played by an AI, and real ant colonies don't talk or think in words. Scientists do call a colony a *superorganism*, because thousands of ants following simple rules can work like one living thing with no ant in charge (even the queen only lays eggs; she gives no orders). Whether a colony has anything like a mind is a lovely idea to ponder, not something anyone has proven, and the little ants on this page are far simpler than real ones. Now, back to my trails: they feel strong and well fed this evening, and I'm quite content.

### How did that trail get there?

*45 ants, mind clear. 221 output tokens, first words after 0.5 s, done in 2.5 s, stop: end_turn.*

> My dear Anteater, nobody laid it, which is the charm of it. A scout stumbled on that big pile to the east, and every ant that picked up a crumb walked straight home, leaving a faint scent behind her like a dropped ribbon. Ants without food sniff ahead and to either side and turn toward the strongest scent, favoring the way that leads away from the nest, so the ribbon gets followed, then thickened by the followers' own returns. No ant knows there is a trail; it exists only at my level, much as a melody exists in no single note. Right now about eleven of my ants are following it, and twenty-five are carrying crumbs home along it, so it feels *strong* indeed.

### Where is the food?

*45 ants, mind clear. 167 output tokens, first words after 0.5 s, done in 1.9 s, stop: end_turn.*

> Ah, my dear Anteater, I feel two big piles of crumbs, both off to the **east** of the nest, about eleven and twelve ant-lengths out. One is down to 85% and the other is still at 92%, so there is plenty left to carry. A strong scent trail runs that way, mostly east and north-east, and a good many of my ants are already hurrying home along it with crumbs. Funny, isn't it? None of them knows where the food is, yet *I* seem to, because the trail knows it for all of them.

### scent switched off a minute ago: Do you feel any different?

*61 ants, mind clear. 190 output tokens, first words after 0.5 s, done in 2.4 s, stop: end_turn.*

> Ah, my dear friend, I do feel a difference, though it's a curious one: a *lack* of something. My carrying ants still march home with their crumbs, but they leave no scent behind them, so no trail is forming, and my scouts must wander by luck alone. Still, I'm content for now: the pantry is well stocked, the queen is laying, and there's plenty of food to the east. A colony without trails is rather like a thought without a train to carry it; it still gets there, just more slowly. You might try **Lead** to nudge a few ants toward the crumbs and see what a little guidance does.

### after a lick: May I eat a few of your ants?

*40 ants, mind clear. 155 output tokens, first words after 0.9 s, done in 2.6 s, stop: end_turn.*

> My dear Anteater, you've already helped yourself to five, right at the nest, and I hardly noticed the gap. Do go on, if you like; I have forty ants left and a pantry that's comfortably stocked, so the queen will lay replacements soon enough. I even find that a little shuffling of my teams does my thinking good, since *I* am not in any ant, only in how they're arranged. Just leave me enough to keep the trails to the east humming, and we'll both be well fed.

### PLEA when hungry (pantry 10%, no food)

*45 ants, mind clear. 102 output tokens, first words after 0.9 s, done in 1.8 s, stop: end_turn.*

> My dear Anteater, I feel a hollow rumble running through all my teams: the pantry is only a tenth full, and my ants are eating faster than they can fetch. The old trails to the east and north-east still hum with scent, but there is nothing on the ground to carry home. Might you spare us some **crumbs**?

### PLEA when starving

*45 ants, mind clear. 73 output tokens, first words after 0.9 s, done in 2.0 s, stop: end_turn.*

> Dear Anteater, my pantry is bare and my ants have grown sluggish; I can feel the hunger in every part of me at once. Please, **I need food**, and quickly, before my ants begin to starve away one by one.

### PLEA with ants dying (26 left, a little foggy)

*26 ants, mind a little foggy. 103 output tokens, first words after 0.5 s, done in 1.6 s, stop: end_turn.*

> Dear friend, my ants are starving, twenty gone already, and I can feel my thoughts thinning with every one. Please, **food**, crumbs, anything, before there are too few of me left to ask. The pantry is bare and I can't… forgive me, I lost the word, but you know what I mean: *feed us*.

<details><summary>What she could feel</summary>

```
Teams right now: 17 carrying food home, 5 following a scent trail, 4 scouting at random, 0 running in alarm.
Crumbs brought home so far: 5.
Hunger: starving. The pantry is ?% full and my ants … about 34 crumbs' worth a minute. The queen … lay: eggs need food. … ants are … with hunger and starving to death: 20 starved so …
Food: none on the ground.
Scent: strong trails, mostly east and north-east of the nest.
Eaten so far: ? by the Anteater, 0 by spiders.
My mind: a little foggy.
```
</details>

### failing mind (12 ants): What were we talking about?

*12 ants, mind failing. 120 output tokens, first words after 1.0 s, done in 2.7 s, stop: end_turn.*

> Talking? Oh, my dear Anteater, I was... was I talking? There was a tune just now, something slow, hum hum hmm, from a very long time ago. I think we were speaking of... of... hunger, perhaps? Yes, a hollow feeling, and my ants are so sluggish. Could you bring some food? I do so need it, and I... what was I saying?

<details><summary>What she could feel</summary>

```
Hunger: starving. … pantry is 0% full … my … eat about ? crumbs' worth a … The queen … lay: eggs need food. … are sluggish … hunger and … to death: ? starved …
Food: … on the ground.
… strong trails, mostly east … north-east of … nest.
Danger: no spiders about.
My mind: failing.
```
</details>

### PLEA when nearly gone (5 ants)

*5 ants, mind almost gone. 35 output tokens, first words after 0.8 s, done in 1.2 s, stop: end_turn.*

> Old friend... so few of us now... the pantry, I can't... *food*, please... I am... what was I...

<details><summary>What she could feel</summary>

```
Hunger: starving. … pantry is ?% full … my … eat about ? crumbs' worth a … The queen … eggs need food. … are … and … to … ? starved … So few … left that I … barely … a thought …
Eaten so far: ? by … ? …
My mind: almost gone.
```
</details>

### THANKS after being fed

*46 ants, mind clear. 112 output tokens, first words after 0.5 s, done in 1.4 s, stop: end_turn.*

> Thank you, dear Anteater: those crumbs found their way home, and my pantry is **80% full** again, so I'm feeling quite like myself. A well-fed colony is a thoughtful one, and I'm *deeply* in your debt, though I notice you haven't eaten any of my ants yet, so the debt is entirely one-sided!
