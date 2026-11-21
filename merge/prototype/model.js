/* Ant foraging model: Lasius niger (black garden ant).
 * DOM-free. Loads in a browser (global AntModel) or in node (module.exports).
 * Units: millimetres, seconds, radians. Ground plane is (x, y); nest at the origin.
 *
 * What an ant knows in this model:
 *   - its own heading, and a running estimate of the way home (path integration),
 *   - the scent under its two antenna tips (left and right) and just ahead,
 *   - whether its crop is full, and where it last found food (as a remembered vector).
 * Nothing tells an ant where food is. No ant is in charge.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AntModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MODE = { NEST: 0, SEARCH: 1, TOFOOD: 2, DRINK: 3, HOME: 4, UNLOAD: 5, PICK: 6 };

  // Every number here is a modelling choice. `verify` marks the ones that stand in
  // for a measured quantity and still need checking against the literature.
  var DEFAULTS = {
    seed: 7,
    size: 600,            // arena side
    cell: 2,              // scent grid cell
    colony: 90,           // foragers that use this patch of ground
    speed: 18,            // walking speed, mm/s                         (verify)
    fedSpeedFactor: 0.85, // a full ant walks a little slower             (verify)
    antennaReach: 3.6,    // distance from head centre to sample points (wider than life)
    antennaAngle: 0.6,    // half-angle between the two sample points
    senseThreshold: 0.02, // weakest scent an ant responds to
    followGain: 6.0,      // how hard an ant turns toward the stronger antenna
    followK: 0.05,
    noiseSearch: 0.9,     // heading noise while searching, rad/sqrt(s)
    noiseTrail: 0.35,     // heading noise on a trail or heading for a goal
    goalGain: 2.4,        // turning toward a remembered goal
    awayGain: 0.8,        // a hungry ant on a trail prefers to walk away from the nest
    depositHome: 1.0,     // scent per dab while walking home with a full crop
    depositOut: 0.5,      // scent per dab walking back out to known food  (verify)
    dabEvery: 2.0,        // mm between dabs
    scentLifetime: 1800,  // mean lifetime of trail scent, s. Measured as 47 min in Lasius niger; unknown for Messor
    drinkTime: 40,        // s to fill the crop at a drop                  (verify)
    unloadTime: 25,       // s inside the nest sharing food                (verify)
    pickTime: 2,          // s to grip a seed and turn for home
    unloadSeed: 8,        // s inside the nest putting a seed in the store
    patchRadius: 8,       // a seed with this many others within this range counts as a patch,
    patchMin: 3,          //   and only a patch is worth a scent trail (seeds, counting itself)
    restTime: 5,
    searchMin: 90, searchMax: 240, // how long a scout looks before giving up
    scoutTarget: 8,       // scouts the colony keeps outside with no news of food
    scoutRate: 0.15,      // departures per second while below that number
    recruitGain: 0.04,    // extra departures per second per unit of excitement
    excitementLife: 45,   // s for nest excitement to die down
    nestRadius: 5,
    nestCue: 40,          // within this range the nest mound itself guides an ant in
    piLengthNoise: 0.04,  // path integration: error in judging distance, per trip
    piAngleNoise: 0.006,  // path integration: drift in sense of direction, rad/sqrt(s)
    foods: [ { x: 120, y: 60, amount: 60 }, { x: -150, y: -170, amount: 60 } ],
    obstacles: []         // { x, y, r } circles ants walk around
  };

  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function foodRadius(amount) {
    // One unit = one crop load, taken as 1 cubic mm. A flattened drop.
    if (amount <= 0) return 0;
    return 1.5 * Math.cbrt(1.5 * amount / Math.PI);
  }

  function World(options) {
    var p = {}, k;
    for (k in DEFAULTS) p[k] = DEFAULTS[k];
    if (options) for (k in options) p[k] = options[k];
    this.p = p;
    this.rand = makeRng(p.seed);
    this._spare = null;
    this.n = Math.round(p.size / p.cell);
    this.half = p.size / 2;
    this.scent = new Float32Array(this.n * this.n);
    this.scentVersion = 0;
    this.time = 0;
    this._evapClock = 0;
    this.excitement = 0;
    this.delivered = 0;
    this.drinks = 0;
    this.foods = [];
    this.obstacles = p.obstacles.map(function (o) { return { x: o.x, y: o.y, r: o.r }; });
    var i;
    for (i = 0; i < p.foods.length; i++) this.addFood(p.foods[i].x, p.foods[i].y, p.foods[i].amount, p.foods[i].kind);
    this._sizeRand = makeRng(p.seed + 4242);
    this.foodSupplied = this.foods.reduce(function (s, f) { return s + f.amount; }, 0);
    this.ants = [];
    for (i = 0; i < p.colony; i++) this.ants.push(this._newAnt(i));
  }

  World.prototype._newAnt = function (id) {
    return {
      id: id, x: 0, y: 0, h: 0, mode: MODE.NEST, t: 0,
      crop: 0,            // 0..1, how full the crop is
      fed: false,
      hx: 0, hy: 0,       // the ant's own estimate of the vector from itself to the nest
      mem: null,          // remembered food place, as a vector from the nest
      memFood: null,
      walked: 0,          // total distance, drives the leg cycle
      sinceDab: 0,
      onTrail: false,
      moving: false,
      bias: 0, scale: 1, lost: false, lostT: 0,
      size: 1 + 0.9 * Math.pow(this._sizeRand(), 1.6),   // workers come in different sizes
      carry: null,        // 'seed' or 'liquid' while bringing food home
      lays: false,        // whether this trip is worth a scent trail
      patch: false, memItem: null,
      manual: false, inFwd: 0, inTurn: 0
    };
  };

  World.prototype.gauss = function () {
    if (this._spare !== null) { var s = this._spare; this._spare = null; return s; }
    var u = 0, v = 0;
    while (u === 0) u = this.rand();
    v = this.rand();
    var m = Math.sqrt(-2 * Math.log(u));
    this._spare = m * Math.sin(2 * Math.PI * v);
    return m * Math.cos(2 * Math.PI * v);
  };

  // kind 'liquid': a drop the ant drinks from. kind 'seed': separate seeds, carried one at a time.
  World.prototype.addFood = function (x, y, amount, kind) {
    var f = { x: x, y: y, amount: amount, start: amount, r: foodRadius(amount), kind: kind || 'liquid' };
    if (f.kind === 'seed') {
      // Seeds lie scattered where they fell. Their own random numbers, so the ants' luck is unchanged.
      var rnd = makeRng(Math.round(x * 31 + y * 17 + amount * 7) + 99), i, a, d;
      f.r = amount > 1 ? 1.7 * Math.sqrt(amount) : 1;
      f.items = [];
      for (i = 0; i < amount; i++) {
        a = rnd() * Math.PI * 2; d = amount > 1 ? f.r * Math.sqrt(rnd()) : 0;
        f.items.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, rot: rnd() * Math.PI, tilt: rnd(), taken: false });
      }
    }
    this.foods.push(f);
    if (this.foodSupplied !== undefined) this.foodSupplied += amount;
    return f;
  };

  // ---- scent grid -------------------------------------------------------
  World.prototype._gi = function (v) { return (v + this.half) / this.p.cell - 0.5; };

  World.prototype.scentAt = function (x, y) {
    var n = this.n, gx = this._gi(x), gy = this._gi(y);
    var x0 = Math.floor(gx), y0 = Math.floor(gy);
    if (x0 < 0 || y0 < 0 || x0 >= n - 1 || y0 >= n - 1) return 0;
    var fx = gx - x0, fy = gy - y0, s = this.scent, i = y0 * n + x0;
    return (s[i] * (1 - fx) + s[i + 1] * fx) * (1 - fy) + (s[i + n] * (1 - fx) + s[i + n + 1] * fx) * fy;
  };

  World.prototype.deposit = function (x, y, q) {
    var n = this.n, cx = Math.round(this._gi(x)), cy = Math.round(this._gi(y));
    if (cx < 1 || cy < 1 || cx >= n - 1 || cy >= n - 1) return;
    var s = this.scent, i = cy * n + cx;
    s[i] += q * 0.4;
    s[i - 1] += q * 0.1; s[i + 1] += q * 0.1; s[i - n] += q * 0.1; s[i + n] += q * 0.1;
    s[i - n - 1] += q * 0.05; s[i - n + 1] += q * 0.05; s[i + n - 1] += q * 0.05; s[i + n + 1] += q * 0.05;
    this.scentVersion++;
  };

  World.prototype.totalScent = function () {
    var s = this.scent, t = 0;
    for (var i = 0; i < s.length; i++) t += s[i];
    return t;
  };

  World.prototype._evaporate = function (seconds) {
    var f = Math.exp(-seconds / this.p.scentLifetime), s = this.scent;
    for (var i = 0; i < s.length; i++) { if (s[i] !== 0) { s[i] *= f; if (s[i] < 1e-5) s[i] = 0; } }
    this.scentVersion++;
  };

  // ---- time -------------------------------------------------------------
  World.prototype.step = function (dt) {
    var p = this.p, ants = this.ants, i, a;
    this.time += dt;
    this._evapClock += dt;
    if (this._evapClock >= 1) { this._evaporate(this._evapClock); this._evapClock = 0; }
    this.excitement *= Math.exp(-dt / p.excitementLife);

    // Who leaves the nest? Scouts trickle out; news of food sends out more.
    var scoutsOut = 0, idle = [];
    for (i = 0; i < ants.length; i++) {
      a = ants[i];
      if (a.mode === MODE.NEST) { if (!a.manual && a.t <= 0 && !a.mem) idle.push(a); }
      else if (a.mode === MODE.SEARCH && !a.manual) scoutsOut++;
    }
    var rate = (scoutsOut < p.scoutTarget ? p.scoutRate : 0) + p.recruitGain * this.excitement;
    if (idle.length && this.rand() < rate * dt) this._emerge(idle[Math.floor(this.rand() * idle.length)]);

    for (i = 0; i < ants.length; i++) this._stepAnt(ants[i], dt);
  };

  World.prototype.run = function (seconds, dt) {
    dt = dt || 0.05;
    var steps = Math.round(seconds / dt);
    for (var i = 0; i < steps; i++) this.step(dt);
  };

  World.prototype._emerge = function (a) {
    var p = this.p, best = 0, k, ang, c;
    // An ant leaving the nest sniffs around the entrance and tends to set off along a trail.
    var weights = [], total = 0;
    for (k = 0; k < 16; k++) {
      ang = k * Math.PI / 8;
      c = this.scentAt(Math.cos(ang) * (p.nestRadius + 4), Math.sin(ang) * (p.nestRadius + 4));
      c = 0.02 + c * c * 40;
      weights.push(c); total += c;
    }
    var r = this.rand() * total;
    for (k = 0; k < 16; k++) { r -= weights[k]; if (r <= 0) { best = k; break; } }
    ang = best * Math.PI / 8 + (this.rand() - 0.5) * Math.PI / 8;
    a.x = Math.cos(ang) * p.nestRadius; a.y = Math.sin(ang) * p.nestRadius;
    a.h = ang; a.hx = -a.x; a.hy = -a.y;
    a.crop = 0; a.fed = false; a.sinceDab = 0;
    a.bias = 0; a.scale = 1 + p.piLengthNoise * this.gauss(); a.lost = false; a.lostT = 0;
    if (a.mem) { a.mode = MODE.TOFOOD; a.t = 20 + 3 * Math.sqrt(a.mem.x * a.mem.x + a.mem.y * a.mem.y) / p.speed; a.h = Math.atan2(a.mem.y, a.mem.x); a.x = Math.cos(a.h) * p.nestRadius; a.y = Math.sin(a.h) * p.nestRadius; a.hx = -a.x; a.hy = -a.y; }
    else { a.mode = MODE.SEARCH; a.t = p.searchMin + this.rand() * (p.searchMax - p.searchMin); }
  };

  World.prototype.sense = function (a) {
    var p = this.p, d = p.antennaReach, g = p.antennaAngle;
    return {
      L: this.scentAt(a.x + Math.cos(a.h + g) * d, a.y + Math.sin(a.h + g) * d),
      R: this.scentAt(a.x + Math.cos(a.h - g) * d, a.y + Math.sin(a.h - g) * d),
      C: this.scentAt(a.x + Math.cos(a.h) * d, a.y + Math.sin(a.h) * d)
    };
  };

  function angDiff(target, h) { return Math.sin(target - h); }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  World.prototype._stepAnt = function (a, dt) {
    var p = this.p, i, f, dx, dy, d;
    a.moving = false;

    if (a.mode === MODE.NEST) {
      if (a.t > 0) a.t -= dt;
      if (a.t <= 0 && (a.mem || a.manual)) this._emerge(a);
      return;
    }
    if (a.mode === MODE.UNLOAD) {
      a.t -= dt;
      if (a.carry !== 'seed') a.crop = Math.max(0, a.t / p.unloadTime);
      if (a.t <= 0) { a.crop = 0; a.fed = false; a.carry = null; a.lays = false; this.delivered++; a.mode = MODE.NEST; a.t = p.restTime; }
      return;
    }
    if (a.mode === MODE.PICK) {
      a.t -= dt;
      if (a.t <= 0) {
        a.fed = true; a.crop = 1; a.carry = 'seed'; a.mode = MODE.HOME; a.sinceDab = 0;
        // One seed alone is just carried home. A patch of seeds is worth telling the nest about.
        a.lays = a.patch;
        a.mem = a.patch ? { x: -a.hx + (a.memItem.x - a.x), y: -a.hy + (a.memItem.y - a.y) } : null;
        if (!a.manual) a.h = Math.atan2(a.hy, a.hx);            // turn for home
      }
      return;
    }
    if (a.mode === MODE.DRINK) {
      a.t -= dt;
      a.crop = Math.min(1, 1 - a.t / p.drinkTime);
      if (a.t <= 0) {
        a.crop = 1; a.fed = true; a.mode = MODE.HOME; a.sinceDab = 0; a.carry = 'liquid'; a.lays = true;
        // Remember this place by its own reckoning: "the food is just in front of where I stand".
        var reach = a.memFood ? a.memFood.r + 1.6 : 2;
        a.mem = { x: -a.hx + Math.cos(a.h) * reach, y: -a.hy + Math.sin(a.h) * reach };
        a.h = Math.atan2(a.hy, a.hx);            // turn for home
      }
      return;
    }

    var s = this.sense(a);
    var on = Math.max(s.L, s.R, s.C) > p.senseThreshold;
    a.onTrail = on;
    var follow = on ? p.followGain * (s.L - s.R) / (s.L + s.R + p.followK) : 0;
    var turn = 0, noise = p.noiseSearch, speed = p.speed * (a.fed ? p.fedSpeedFactor : 1);
    var distNest = Math.sqrt(a.x * a.x + a.y * a.y);

    if (a.manual) {
      turn = a.inTurn * 2.6; noise = 0; speed *= a.inFwd;
    } else if (a.mode === MODE.SEARCH) {
      turn = follow;
      if (on) { noise = p.noiseTrail; turn += p.awayGain * angDiff(Math.atan2(-a.hy, -a.hx), a.h); }
      a.t -= dt;
      if (a.t <= 0) { a.mode = MODE.HOME; }     // gives up and walks home with nothing
    } else if (a.mode === MODE.TOFOOD) {
      var ex = -a.hx, ey = -a.hy;                // where it believes it is, from the nest
      dx = a.mem.x - ex; dy = a.mem.y - ey; d = Math.sqrt(dx * dx + dy * dy);
      noise = p.noiseTrail;
      turn = d < 25 ? p.goalGain * wrap(Math.atan2(dy, dx) - a.h) : p.goalGain * angDiff(Math.atan2(dy, dx), a.h) + follow * 0.6;
      a.t -= dt;
      if (d < 4 || a.t <= 0) {                   // arrived, and nothing here: forget it, look around
        a.mem = null; a.mode = MODE.SEARCH; a.t = 40 + this.rand() * 50;
      }
    } else if (a.mode === MODE.HOME) {
      noise = p.noiseTrail;
      var hd = Math.sqrt(a.hx * a.hx + a.hy * a.hy);
      if (distNest < p.nestCue) turn = p.goalGain * 1.5 * wrap(Math.atan2(-a.y, -a.x) - a.h);
      else if (!a.lost && hd > 4) turn = p.goalGain * angDiff(Math.atan2(a.hy, a.hx), a.h) + follow * 0.4;
      else {
        // "I should be home by now." Search in widening loops around where home ought to be.
        a.lost = true; a.lostT += dt; noise = p.noiseSearch;
        turn = hd > 15 + 3 * a.lostT ? p.goalGain * angDiff(Math.atan2(a.hy, a.hx), a.h) : follow;
      }
    }

    a.h += turn * dt + (noise ? noise * Math.sqrt(dt) * this.gauss() : 0);
    var step = speed * dt;
    if (step > 0) {
      var nx = a.x + Math.cos(a.h) * step, ny = a.y + Math.sin(a.h) * step;
      var lim = this.half - 4;
      a.atEdge = false;
      if (nx > lim || nx < -lim || ny > lim || ny < -lim) {     // edge of the patch: turn back in
        if (a.manual) a.atEdge = true;                           // (a steered ant is just held at the edge)
        else a.h = Math.atan2(-a.y, -a.x) + (this.rand() - 0.5);
        nx = Math.max(-lim, Math.min(lim, nx)); ny = Math.max(-lim, Math.min(lim, ny));
      }
      for (i = 0; i < this.obstacles.length; i++) {             // walk round pebbles and stems
        var o = this.obstacles[i];
        dx = nx - o.x; dy = ny - o.y; d = Math.sqrt(dx * dx + dy * dy);
        var rr = o.r + 1.2;
        if (d < rr && d > 1e-6) {
          nx = o.x + dx / d * rr; ny = o.y + dy / d * rr;
          var t1 = Math.atan2(dy, dx) + Math.PI / 2;
          var tang = Math.cos(t1 - a.h) >= 0 ? t1 : t1 - Math.PI;
          a.h += 0.5 * Math.sin(tang - a.h);
        }
      }
      if (a.fed) {                                              // a full ant walks round other drops
        for (i = 0; i < this.foods.length; i++) {
          f = this.foods[i];
          if (f.amount < 1 || f.kind === 'seed') continue;
          dx = nx - f.x; dy = ny - f.y; d = Math.sqrt(dx * dx + dy * dy);
          if (d < f.r + 1 && d > 1e-6) { nx = f.x + dx / d * (f.r + 1); ny = f.y + dy / d * (f.r + 1); }
        }
      }
      dx = nx - a.x; dy = ny - a.y;
      a.x = nx; a.y = ny;
      d = Math.sqrt(dx * dx + dy * dy);
      a.walked += d; a.moving = d > 1e-4;
      // Path integration: the ant keeps a running, slightly wrong, tally of the way home.
      // Its sense of direction drifts slowly, so the error grows with the length of the trip.
      a.bias += p.piAngleNoise * this.gauss() * Math.sqrt(dt);
      var ca = Math.cos(a.bias), sa = Math.sin(a.bias);
      a.hx -= (dx * ca - dy * sa) * a.scale; a.hy -= (dx * sa + dy * ca) * a.scale;

      // Laying scent: only an ant that has found food does this.
      var q = (a.mode === MODE.HOME && a.fed && a.lays) ? p.depositHome : ((a.mode === MODE.TOFOOD && !a.manual) ? p.depositOut : 0);
      if (a.manual) q = a.fed && a.lays ? p.depositHome : 0;
      if (q > 0) {
        a.sinceDab += d;
        if (a.sinceDab >= p.dabEvery) { a.sinceDab = 0; this.deposit(a.x - Math.cos(a.h) * 2, a.y - Math.sin(a.h) * 2, q); }
      }
    }

    distNest = Math.sqrt(a.x * a.x + a.y * a.y);
    if (!a.fed && (a.mode === MODE.SEARCH || a.mode === MODE.TOFOOD || a.manual)) {
      for (i = 0; i < this.foods.length; i++) {
        f = this.foods[i];
        if (f.amount < 1) continue;
        dx = f.x - a.x; dy = f.y - a.y; d = Math.sqrt(dx * dx + dy * dy);
        if (f.kind === 'seed') {
          if (d > f.r + 6) continue;
          // Is there a seed right in front of its jaws? And how many more lie close by?
          var jx = a.x + Math.cos(a.h) * 1.5, jy = a.y + Math.sin(a.h) * 1.5, best = null, bd = 2.6 * 2.6, k, it, dd;
          for (k = 0; k < f.items.length; k++) {
            it = f.items[k]; if (it.taken) continue;
            dd = (it.x - jx) * (it.x - jx) + (it.y - jy) * (it.y - jy);
            if (dd < bd) { bd = dd; best = it; }
          }
          if (!best) continue;
          var near = 0, pr2 = p.patchRadius * p.patchRadius;
          for (k = 0; k < f.items.length; k++) {
            it = f.items[k]; if (it.taken) continue;
            if ((it.x - best.x) * (it.x - best.x) + (it.y - best.y) * (it.y - best.y) < pr2) near++;
          }
          best.taken = true; f.amount -= 1;
          a.mode = MODE.PICK; a.t = a.manual ? p.pickTime * 0.5 : p.pickTime;
          a.patch = near >= p.patchMin; a.memItem = { x: best.x, y: best.y }; a.memFood = f;
          if (!a.manual) a.h = Math.atan2(best.y - a.y, best.x - a.x);
          this.drinks++;
          break;
        }
        if (d < f.r + 1.6) {
          f.amount -= 1; f.r = foodRadius(f.amount);
          a.mode = MODE.DRINK; a.t = p.drinkTime; a.h = Math.atan2(dy, dx); a.memFood = f;
          this.drinks++;
          break;
        }
      }
    }
    if (distNest < p.nestRadius && (a.mode === MODE.HOME || (a.manual && a.fed))) {
      // Back at the nest the ant knows exactly where it is, so it can correct the error that
      // built up on the way, and with it the remembered place of the food.
      if (a.fed && a.mem) { a.mem.x += a.hx + a.x; a.mem.y += a.hy + a.y; }
      a.hx = 0; a.hy = 0; a.onTrail = false;
      if (a.fed) { a.mode = MODE.UNLOAD; a.t = a.carry === 'seed' ? p.unloadSeed : p.unloadTime; if (a.lays) this.excitement += 1; }
      else { a.mode = MODE.NEST; a.t = p.restTime; a.mem = null; }
    }
  };

  // ---- summaries --------------------------------------------------------
  World.prototype.counts = function () {
    var c = { nest: 0, search: 0, toFood: 0, drinking: 0, home: 0, fedHome: 0, out: 0 };
    for (var i = 0; i < this.ants.length; i++) {
      var a = this.ants[i];
      if (a.mode === MODE.NEST || a.mode === MODE.UNLOAD) c.nest++;
      else {
        c.out++;
        if (a.mode === MODE.SEARCH) c.search++;
        else if (a.mode === MODE.TOFOOD) c.toFood++;
        else if (a.mode === MODE.DRINK || a.mode === MODE.PICK) c.drinking++;
        else if (a.mode === MODE.HOME) { c.home++; if (a.fed) c.fedHome++; }
      }
    }
    return c;
  };

  World.prototype.foodLeft = function () {
    return this.foods.reduce(function (s, f) { return s + f.amount; }, 0);
  };

  World.prototype.fingerprint = function () {
    // A short hash of the whole state, for reproducibility checks.
    var h = 2166136261 >>> 0;
    function mix(v) { h ^= (Math.round(v * 1000) | 0); h = Math.imul(h, 16777619) >>> 0; }
    for (var i = 0; i < this.ants.length; i++) { var a = this.ants[i]; mix(a.x); mix(a.y); mix(a.h); mix(a.mode); }
    mix(this.delivered); mix(this.totalScent());
    return ('0000000' + h.toString(16)).slice(-8);
  };

  // The patch of ground the page opens with: harvester ants (Messor barbarus) on bare soil.
  // Seeds lie in many small clumps, some under grass, with single seeds in between, so that
  // finding one clump is never the end of the search.
  var GARDEN = {
    stones: [
      { x: 95, y: -20, r: 14 }, { x: -60, y: 70, r: 10 }, { x: -90, y: -60, r: 18 }, { x: 30, y: -120, r: 9 },
      { x: 170, y: 120, r: 20 }, { x: -200, y: 40, r: 12 }, { x: 60, y: 170, r: 11 }, { x: -30, y: -200, r: 16 },
      { x: 220, y: -140, r: 13 }
    ],
    foods: [], stems: []
  };
  (function () {
    var rnd = makeRng(20261121), foods = GARDEN.foods, stems = GARDEN.stems, tries = 0, x, y, i, k, clumps;
    function free(x, y, fromStone, fromFood) {
      if (Math.sqrt(x * x + y * y) < 55 || Math.abs(x) > 262 || Math.abs(y) > 262) return false;
      for (var j = 0; j < GARDEN.stones.length; j++) { var st = GARDEN.stones[j]; if (Math.hypot(x - st.x, y - st.y) < st.r + fromStone) return false; }
      for (j = 0; j < foods.length; j++) if (Math.hypot(x - foods[j].x, y - foods[j].y) < fromFood) return false;
      return true;
    }
    foods.push({ x: 58, y: -38, amount: 9, kind: 'seed' });          // one clump close enough to be found early
    while (foods.length < 14 && tries++ < 5000) {
      x = (rnd() - 0.5) * 524; y = (rnd() - 0.5) * 524;
      if (free(x, y, 18, 62)) foods.push({ x: Math.round(x), y: Math.round(y), amount: 5 + Math.floor(rnd() * 9), kind: 'seed' });
    }
    clumps = foods.length;
    while (foods.length < clumps + 16 && tries++ < 10000) {
      x = (rnd() - 0.5) * 524; y = (rnd() - 0.5) * 524;
      if (free(x, y, 6, 30)) foods.push({ x: Math.round(x), y: Math.round(y), amount: 1, kind: 'seed' });
    }
    // Grass stems stand over about half the clumps, on the side away from the nest.
    for (i = 0; i < clumps; i += 2) {
      var f = foods[i], d = Math.hypot(f.x, f.y), ux = f.x / d, uy = f.y / d, back = 1.7 * Math.sqrt(f.amount) + 4;
      for (k = -1; k <= 1; k++) stems.push({ x: f.x + ux * (back + rnd() * 3) - uy * k * 5, y: f.y + uy * (back + rnd() * 3) + ux * k * 5 });
    }
  })();
  GARDEN.options = function () {
    return {
      depositOut: 0,       // no evidence yet that harvester ants lay scent on the way out
      recruitGain: 0.02,
      scentLifetime: 600,  // a guess: nothing found for this species. Short enough to watch a trail fade
      foods: GARDEN.foods.map(function (f) { return { x: f.x, y: f.y, amount: f.amount, kind: f.kind }; }),
      obstacles: GARDEN.stones.concat(GARDEN.stems.map(function (g) { return { x: g.x, y: g.y, r: 1.3 }; }))
    };
  };

  return { World: World, MODE: MODE, DEFAULTS: DEFAULTS, GARDEN: GARDEN, foodRadius: foodRadius };
});
