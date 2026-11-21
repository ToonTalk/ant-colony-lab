// Checks that the model never contradicts the things we want a child to learn.
// Run: node test/test.js
'use strict';
var AntModel = require('./model.js');
var World = AntModel.World, MODE = AntModel.MODE;

var pass = 0, fail = 0, lines = [];
function check(name, ok, detail) {
  if (ok) pass++; else fail++;
  lines.push((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '   [' + detail + ']' : ''));
}

// Scent inside a corridor between two points, against scent everywhere else.
function corridorShare(w, x1, y1, x2, y2, width) {
  var n = w.n, c = w.p.cell, half = w.half, inside = 0, total = 0;
  var dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
  for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
    var v = w.scent[j * n + i]; if (!v) continue;
    var x = (i + 0.5) * c - half, y = (j + 0.5) * c - half;
    var t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
    var px = x1 + t * dx - x, py = y1 + t * dy - y;
    total += v; if (px * px + py * py < width * width) inside += v;
  }
  return total ? inside / total : 0;
}

// 1. No food: ants explore, but nobody lays a trail.
(function () {
  var w = new World({ foods: [] });
  w.run(600);
  var c = w.counts();
  check('1 no food: scouts go out', c.out > 0 || w.ants.some(function (a) { return a.walked > 0; }), 'out now ' + c.out);
  check('1 no food: no scent is ever laid', w.totalScent() === 0);
  check('1 no food: nothing delivered', w.delivered === 0);
})();

// 2. One drop: it is found by exploring, food comes home, a trail forms along the way.
var wOne;
(function () {
  var w = wOne = new World({ foods: [{ x: 140, y: 40, amount: 40 }] });
  var firstDrink = null, firstDelivery = null, maxOut = 0, t;
  for (t = 0; t < 1500; t++) {
    w.run(1);
    if (firstDrink === null && w.drinks > 0) firstDrink = w.time;
    if (firstDelivery === null && w.delivered > 0) firstDelivery = w.time;
    maxOut = Math.max(maxOut, w.counts().out);
  }
  check('2 food is discovered', firstDrink !== null, 'first drink at ' + Math.round(firstDrink) + ' s');
  check('2 food is carried home', w.delivered >= 10, 'delivered ' + w.delivered + ' of 40 in 25 min');
  var share = corridorShare(w, 0, 0, 140, 40, 14);
  check('2 scent lies along the nest-to-food route', share > 0.8, Math.round(share * 100) + '% within 14 mm of the line');
  check('2 news of food brings out more ants', maxOut > w.p.scoutTarget + 5, 'peak outside ' + maxOut + ', scouts alone ' + w.p.scoutTarget);
  var left = w.foodLeft(), inCrops = w.ants.filter(function (a) { return a.fed || a.mode === MODE.DRINK || a.mode === MODE.PICK; }).length;
  check('2 food is conserved', left + inCrops + w.delivered === 40, left + ' left + ' + inCrops + ' in crops + ' + w.delivered + ' delivered');
})();

// 3. An ant with a full crop heads for the nest, never away from it.
(function () {
  var w = new World({ foods: [{ x: 140, y: 40, amount: 40 }] });
  var start = {}, away = 0, trips = 0, t, i;
  for (t = 0; t < 12000; t++) {
    w.step(0.1);
    for (i = 0; i < w.ants.length; i++) {
      var a = w.ants[i], d = Math.sqrt(a.x * a.x + a.y * a.y);
      if (a.fed && a.mode === MODE.HOME) {
        if (!start[a.id]) start[a.id] = { d: d, t: w.time };
        else if (w.time - start[a.id].t > 4 && !start[a.id].done) { start[a.id].done = true; trips++; if (d > start[a.id].d) away++; }
      } else if (start[a.id]) delete start[a.id];
    }
  }
  check('3 full ants get closer to the nest', trips > 10 && away === 0, away + ' of ' + trips + ' trips were further from the nest after 4 s');
})();

// 4. When the food runs out the trail fades away and the colony calms down.
(function () {
  var w = new World({ foods: [{ x: 110, y: -30, amount: 15 }] });
  var peak = 0, t;
  for (t = 0; t < 1500; t++) { w.run(1); peak = Math.max(peak, w.totalScent()); }
  check('4 the drop is used up', w.foodLeft() === 0 && w.delivered === 15, 'delivered ' + w.delivered + ' of 15');
  w.run(5 * w.p.scentLifetime, 0.1);
  var now = w.totalScent();
  check('4 the old trail has faded', now < 0.02 * peak, 'scent is ' + (100 * now / peak).toFixed(2) + '% of its peak');
  check('4 the colony is back to a few scouts', w.counts().out <= w.p.scoutTarget + 2, 'outside ' + w.counts().out);
})();

// 5. Same seed, same history.
(function () {
  var a = new World({ seed: 3 }), b = new World({ seed: 3 }), c = new World({ seed: 4 });
  a.run(300); b.run(300); c.run(300);
  check('5 runs are repeatable', a.fingerprint() === b.fingerprint(), a.fingerprint());
  check('5 a different seed gives a different run', a.fingerprint() !== c.fingerprint());
})();

// 6. Once found, a nearer drop is emptied faster than a farther one (shorter round trips).
(function () {
  function emptyingTime(seed, x) {
    var w = new World({ seed: seed, foods: [{ x: x, y: 0, amount: 30 }] }), first = null, t;
    for (t = 0; t < 6000; t += 2) {
      w.run(2, 0.1);
      if (first === null && w.drinks > 0) first = w.time;
      if (w.foods[0].amount === 0) return w.time - first;
    }
    return Infinity;
  }
  var nearFaster = 0, runs = 6, s, near = [], far = [];
  for (s = 1; s <= runs; s++) {
    var a = emptyingTime(200 + s, 80), b = emptyingTime(200 + s, 240);
    near.push(Math.round(a)); far.push(Math.round(b));
    if (a < b) nearFaster++;
  }
  check('6 nearer food is emptied faster once found', nearFaster >= runs - 1, nearFaster + ' of ' + runs + ' colonies; seconds near ' + near.join(',') + ' far ' + far.join(','));
})();

// 7. Scouts that find nothing still get home.
(function () {
  var w = new World({ foods: [] });
  w.run(3000, 0.1);
  var lost = w.ants.filter(function (a) { return a.mode === MODE.HOME && a.lostT > 300; }).length;
  check('7 no scout stays lost', lost === 0, lost + ' ants searching for the nest for over 5 min');
})();

// 8. Liquid food still works with stones and stems in the way (a drop beyond a stone).
(function () {
  var o = AntModel.GARDEN.options();
  o.foods = [{ x: 56, y: 42, amount: 60 }, { x: -150, y: -120, amount: 80 }];
  var w = new World(o), stuck = 0, last = {}, t;
  for (t = 0; t < 1800; t += 30) {
    w.run(30);
    w.ants.forEach(function (a) {
      if (a.mode === MODE.SEARCH || a.mode === MODE.HOME || a.mode === MODE.TOFOOD) {
        var l = last[a.id];
        if (l && l.mode === a.mode && Math.abs(l.x - a.x) + Math.abs(l.y - a.y) < 3) stuck++;
        last[a.id] = { x: a.x, y: a.y, mode: a.mode };
      } else delete last[a.id];
    });
  }
  var inside = 0;
  w.ants.forEach(function (a) { w.obstacles.forEach(function (ob) { var dx = a.x - ob.x, dy = a.y - ob.y; if (a.mode !== MODE.NEST && a.mode !== MODE.UNLOAD && Math.sqrt(dx * dx + dy * dy) < ob.r - 0.5) inside++; }); });
  check('8 stones: both drops are found and used', w.foods[0].amount < 60 && w.foods[1].amount < 80, 'left ' + w.foods[0].amount + ' and ' + w.foods[1].amount + ' after 30 min');
  check('8 stones: no ant is stuck or inside a stone', stuck === 0 && inside === 0, stuck + ' stuck sightings, ' + inside + ' inside stones');
})();

// ---- seeds: separate pieces of food, carried home one at a time ----

function seedsCarried(w) { return w.ants.filter(function (a) { return a.carry === 'seed' || a.mode === MODE.PICK; }).length; }

// 9. The harvester-ant garden the page opens with.
(function () {
  var w = new World(AntModel.GARDEN.options()), supplied = w.foodLeft(), peakOut = 0, t, away = 0, trips = 0, start = {};
  for (t = 0; t < 18000; t++) {
    w.step(0.1);
    if (t % 50 === 0) peakOut = Math.max(peakOut, w.counts().out);
    w.ants.forEach(function (a) {
      var d = Math.sqrt(a.x * a.x + a.y * a.y);
      if (a.carry === 'seed' && a.mode === MODE.HOME) {
        if (!start[a.id]) start[a.id] = { d: d, t: w.time };
        else if (w.time - start[a.id].t > 4 && !start[a.id].done) { start[a.id].done = true; trips++; if (d > start[a.id].d) away++; }
      } else if (start[a.id]) delete start[a.id];
    });
  }
  var taken = 0, items = 0;
  w.foods.forEach(function (f) { f.items.forEach(function (it) { items++; if (it.taken) taken++; }); });
  var clumps = w.foods.filter(function (f) { return f.start > 1; }), touched = clumps.filter(function (f) { return f.amount < f.start; }).length;
  check('9 seeds: most clumps are found and harvested', touched >= clumps.length * 0.6 && w.delivered > supplied * 0.4, touched + ' of ' + clumps.length + ' clumps found; ' + w.delivered + ' of ' + supplied + ' seeds home after 30 min');
  check('9 seeds: every seed is in one place only', w.foodLeft() + seedsCarried(w) + w.delivered === supplied && taken === supplied - w.foodLeft() && items === supplied,
    w.foodLeft() + ' on the ground + ' + seedsCarried(w) + ' being carried + ' + w.delivered + ' in the nest = ' + supplied);
  check('9 seeds: an ant with a seed heads for the nest', trips > 10 && away === 0, away + ' of ' + trips + ' trips were further from the nest after 4 s');
  check('9 seeds: a clump brings out more ants', peakOut > w.p.scoutTarget + 3, 'peak outside ' + peakOut);
})();

// 10. Stray single seeds are carried home, but nobody lays a trail for them.
(function () {
  var foods = [], k;
  for (k = 0; k < 14; k++) foods.push({ x: Math.cos(k * 2.4) * (60 + k * 13), y: Math.sin(k * 2.4) * (60 + k * 13), amount: 1, kind: 'seed' });
  var w = new World({ foods: foods, depositOut: 0 });
  w.run(1800, 0.1);
  check('10 single seeds are carried home', w.delivered >= 3, w.delivered + ' of 14 in 30 min');
  check('10 single seeds get no scent trail', w.totalScent() === 0);
})();

// 11. A seedfall gets a trail; when it is used up, the trail fades and the colony calms down.
(function () {
  var w = new World({ foods: [{ x: 120, y: -40, amount: 25, kind: 'seed' }], depositOut: 0 }), peak = 0, t;
  for (t = 0; t < 2400; t++) { w.run(1, 0.1); peak = Math.max(peak, w.totalScent()); }
  check('11 a seedfall gets a scent trail', peak > 20, 'peak scent ' + peak.toFixed(0));
  check('11 the seedfall is used up', w.foodLeft() === 0 && w.delivered === 25, 'delivered ' + w.delivered + ' of 25');
  w.run(5 * w.p.scentLifetime, 0.1);
  check('11 the old trail has faded', w.totalScent() < 0.02 * peak, (100 * w.totalScent() / peak).toFixed(2) + '% of its peak');
  check('11 the colony is back to a few scouts', w.counts().out <= w.p.scoutTarget + 2, 'outside ' + w.counts().out);
})();

// 12. A steered ant grips a seed in about a second, is free to walk, and lays scent on the way home.
(function () {
  var w = new World({ foods: [{ x: 50, y: 0, amount: 12, kind: 'seed' }], scoutRate: 0, depositOut: 0 });
  var a = w.ants[0], it = w.foods[0].items[0], t, held = 0;
  a.manual = true; w.step(0.05);                         // it walks out of the nest
  a.x = it.x - 3; a.y = it.y; a.h = 0; a.hx = -a.x; a.hy = -a.y; a.inFwd = 1;
  for (t = 0; t < 100 && a.mode !== MODE.PICK; t++) w.step(0.05);
  var gripped = a.mode === MODE.PICK;
  for (t = 0; t < 200 && a.mode === MODE.PICK; t++) { w.step(0.05); held += 0.05; }
  var x0 = a.x, s0 = w.totalScent();
  a.h = Math.PI; a.inFwd = 1;
  for (t = 0; t < 40; t++) w.step(0.05);
  check('12 a steered ant picks up a seed quickly', gripped && held <= 1.1 && a.carry === 'seed', 'held still for ' + held.toFixed(2) + ' s');
  check('12 then it can walk, laying scent', Math.abs(a.x - x0) > 20 && w.totalScent() > s0, 'moved ' + Math.abs(a.x - x0).toFixed(0) + ' mm, scent +' + (w.totalScent() - s0).toFixed(1));
  // steer it home: the seed is delivered
  for (t = 0; t < 400 && a.mode !== MODE.UNLOAD; t++) { a.h = Math.atan2(-a.y, -a.x); w.step(0.05); }
  w.run(12, 0.05);
  check('12 and the seed reaches the nest', w.delivered === 1, 'delivered ' + w.delivered);
})();

console.log(lines.join('\n'));
console.log('\n' + (fail ? 'FAILED' : 'PASS') + ' ' + pass + '/' + (pass + fail) + '   default-world fingerprint after 300 s: ' + (function () { var w = new World(); w.run(300); return w.fingerprint(); })());
process.exit(fail ? 1 : 0);
