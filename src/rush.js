/**
 * Booth Rush rules. Four gulls, one fries truck, one button each.
 * Deterministic: the same seed and the same inputs always give the same round.
 * No DOM in here, so the whole game can be simulated from Node.
 */
const Rush = (() => {
  const { sin, cos, min, max, floor, abs, PI } = Math
  const STEP = 1 / 120, SEATS = 4, MAXHOLD = 1.8, POINTS = [0, 5, 30, 100]
  const GOLD = 50, HAPPY = 10, FALSE_START_MS = 90, GOLD_WINDOW = 1.1
  const clamp = (n, lo = 0, hi = 1) => min(hi, max(lo, n))
  const lerp = (a, b, t) => a + (b - a) * t
  const smooth = t => { const k = clamp(t); return k * k * (3 - 2 * k) }
  const level = held => held < .42 ? 1 : held < 1.28 ? 2 : 3

  /** Small seeded generator (mulberry32). */
  function roll(box) {
    box.rng = (box.rng + 0x6D2B79F5) | 0
    let t = Math.imul(box.rng ^ box.rng >>> 15, 1 | box.rng)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }

  const heat = g => clamp(g.clock / g.length)
  const tolerance = (g, lv) => [0, 68, 58, 48][lv] * (1 - .15 * heat(g))
  const multiplier = p => min(3, 1 + floor(p.combo / 2))
  const happyHour = g => g.length - g.clock <= HAPPY

  /**
   * @param {{seed?:number,length?:number,humans?:boolean[],skill?:number}} [options]
   */
  function create({ seed = 1, length = 60, humans = [true, false, false, false], skill = .6 } = {}) {
    return {
      rng: seed | 0, t: 0, clock: 0, length, phase: 'play', scene: 0, events: [],
      chef: 'away', chefT: 3, chefRise: 0, bonkAt: -9, thief: -1,
      van: { from: 1160, to: 270, at: 0, x: 1160, taken: false },
      centre: 270, golds: [length / 3, length * 2 / 3], gold: null,
      players: Array.from({ length: SEATS }, (_, seat) => ({
        seat, human: !!humans[seat], state: 'ready', angle: seat * PI / 2, x: 270, back: -9,
        start: 0, anchor: 270, dive: null, stun: 0, score: 0, combo: 0, best: 0,
        dives: 0, hits: 0, trucks: 0, nerve: 0, bonks: 0, late: 0, reactions: [], falseStarts: 0, golds: 0,
        bot: { rng: (seed * 31 + seat * 977) | 0, hold: 0, err: 0, react: 0, skill }
      }))
    }
  }

  function parkVan(g, fresh) {
    const v = g.van
    v.from = fresh ? 1160 : v.x
    let to = -40 + roll(g) * 620
    if (abs(to - v.x) < 120 && !fresh) to = to > 270 ? to - 240 : to + 240
    v.to = to; v.at = g.t; v.taken = false
  }

  /**
   * @param {object} g round
   * @param {number} seat 0..3
   * @param {number} [ms] measured reaction time, used only during the golden chip
   */
  function press(g, seat, ms) {
    const p = g.players[seat]
    if (g.phase === 'gold') return goldPress(g, p, ms)
    if (g.phase !== 'play' || p.state !== 'ready') return false
    p.state = 'aim'; p.start = g.t; p.anchor = p.x
    g.events.push({ type: 'press', seat })
    return true
  }

  function release(g, seat) {
    const p = g.players[seat]
    if (g.phase !== 'play' || p.state !== 'aim') return false
    const held = g.t - p.start, lv = level(held), x = aimX(g, p)
    p.dive = { at: g.t, x, tx: g.van.x, off: abs(x - g.van.x), lv, kind: 0, swat: g.chef === 'watch', nerve: g.chef === 'peek', done: false, gain: 0, label: '' }
    p.state = 'dive'; p.dives++
    g.events.push({ type: 'dive', seat })
    return true
  }

  const aimX = (g, p) => p.anchor + sin(2.6 * (g.t - p.start)) * 8

  function settle(g, p) {
    const d = p.dive
    d.done = true
    if (d.swat) {
      const fine = min(20, p.score)
      p.score -= fine; p.combo = 0; p.bonks++; d.gain = -fine; d.label = 'BONK!'
      g.bonkAt = g.t; g.events.push({ type: 'bonk', seat: p.seat })
      return
    }
    if (g.van.taken) {
      p.late++; d.label = 'TOO LATE'
      g.events.push({ type: 'late', seat: p.seat })
      return
    }
    if (d.off > tolerance(g, d.lv)) {
      p.combo = 0; d.label = 'MISS'
      g.events.push({ type: 'miss', seat: p.seat })
      return
    }
    d.kind = d.lv; p.hits++; p.combo++; p.best = max(p.best, p.combo)
    d.gain = POINTS[d.kind] * multiplier(p) * (d.nerve ? 2 : 1) * (happyHour(g) ? 2 : 1)
    d.label = '+' + d.gain; p.score += d.gain
    if (d.nerve) p.nerve++
    if (d.kind === 3) { p.trucks++; g.van.taken = true; g.thief = p.seat; g.scene++ }
    g.events.push({ type: 'hit', seat: p.seat, kind: d.kind, nerve: d.nerve })
  }

  const flight = d => d.kind === 3 ? 2.2 : d.swat ? 1.9 : 1.25

  function stepChef(g, dt) {
    const goal = { away: 0, peek: .5, watch: 1 }[g.chef]
    g.chefRise += (goal - g.chefRise) * (1 - Math.exp(-dt * 14))
    if (g.van.taken || g.t - g.van.at < .8) { g.chef = 'away'; g.chefT = max(g.chefT, 1.2); return }
    const noise = g.players.filter(p => p.state === 'aim').length
    g.chefT -= dt * (g.chef === 'away' ? 1 + .18 * noise : 1)
    if (g.chefT > 0) return
    if (g.chef === 'away') { g.chef = 'peek'; g.chefT = .85 - .2 * heat(g) }
    else if (g.chef === 'peek') { g.chef = 'watch'; g.chefT = 1 + .5 * roll(g) }
    else { g.chef = 'away'; g.chefT = 2.3 + 2.4 * roll(g) - .8 * heat(g) }
    g.events.push({ type: 'chef', mood: g.chef })
  }

  /* Golden chip: everyone waits, the chip flies up, the fastest button wins. */
  function startGold(g) {
    g.phase = 'gold'; g.golds.shift(); g.chef = 'away'; g.chefT = 2
    g.gold = { at: g.t, wait: 1.5 + 1.8 * roll(g), shown: 0, over: 0, winner: -1, press: Array(SEATS).fill(null) }
    for (const p of g.players) {
      if (p.state === 'aim') p.state = 'ready'
      p.bot.react = 235 + 260 * (1 - p.bot.skill) + 170 * roll(p.bot)
    }
    g.events.push({ type: 'goldWait' })
  }
  function goldPress(g, p, ms) {
    const G = g.gold
    if (G.over || G.press[p.seat]) return false
    if (g.t - G.at < .7) return false // the banner is still landing, ignore stray presses
    const reaction = G.shown ? (ms ?? (g.t - G.shown) * 1000) : -1
    if (reaction < FALSE_START_MS) {
      G.press[p.seat] = { early: true, ms: 0 }; p.falseStarts++
      g.events.push({ type: 'early', seat: p.seat })
      return true
    }
    G.press[p.seat] = { early: false, ms: Math.round(reaction) }
    p.reactions.push(Math.round(reaction))
    return true
  }
  function stepGold(g) {
    const G = g.gold, since = g.t - G.at
    if (!G.shown) {
      if (since >= G.wait) { G.shown = g.t; g.events.push({ type: 'goldNow' }) }
    } else if (!G.over) {
      for (const p of g.players) if (!p.human && !G.press[p.seat] && (g.t - G.shown) * 1000 >= p.bot.react) goldPress(g, p, p.bot.react)
      if (g.t - G.shown >= GOLD_WINDOW || G.press.every(Boolean)) {
        const fair = G.press.map((q, seat) => ({ q, seat })).filter(e => e.q && !e.q.early).sort((a, b) => a.q.ms - b.q.ms)
        G.over = g.t
        if (fair.length) {
          G.winner = fair[0].seat
          const p = g.players[G.winner]; p.score += GOLD; p.golds++
        }
        g.events.push({ type: 'goldWon', seat: G.winner })
      }
    } else if (g.t - G.over >= 1.9) {
      g.gold = null; g.phase = 'play'
      if (!g.van.taken) parkVan(g, false)
    }
  }

  function stepBot(g, p) {
    const b = p.bot
    if (p.state === 'ready') {
      if (!b.hold) {
        const r = roll(b)
        b.hold = r < .3 ? .12 : r < .7 ? .55 + .3 * roll(b) : 1.34 + .1 * roll(b)
        b.err = (roll(b) + roll(b) - 1) * (120 - 70 * b.skill)
      }
      if (g.van.taken || g.t - g.van.at < .9 || g.chef === 'watch') return
      if (abs(p.x - g.van.x - b.err) < 7) press(g, p.seat)
    } else if (p.state === 'aim') {
      const held = g.t - p.start, scared = g.chef === 'watch'
      if ((held >= b.hold && (!scared || b.err > 45 - 10 * b.skill)) || held > MAXHOLD - .05) { release(g, p.seat); b.hold = 0 }
    }
  }

  function stepPlayer(g, p, dt) {
    if (p.state !== 'aim') p.angle += dt * (1.5 + .9 * heat(g))
    if (p.state === 'aim') {
      p.x = aimX(g, p)
      if (g.t - p.start >= MAXHOLD) release(g, p.seat)
      return
    }
    p.x = g.centre + 235 * sin(p.angle)
    if (p.state !== 'dive') return
    const q = g.t - p.dive.at
    if (!p.dive.done && q >= .43) settle(g, p)
    if (q >= flight(p.dive)) {
      p.state = 'ready'; p.back = g.t
      if (g.thief === p.seat) { g.thief = -1; parkVan(g, true) }
    }
  }

  function step(g, dt = STEP) {
    g.t += dt
    const v = g.van, k = smooth((g.t - v.at) / .85)
    if (!v.taken) v.x = lerp(v.from, v.to, k) + (6 + 26 * heat(g)) * sin((g.t - v.at) * 1.2) * k
    if (g.phase === 'over') return g
    if (!v.taken && g.van.from !== 1160 || k > .5) g.centre += (clamp(v.to, 20, 520) - g.centre) * (1 - Math.exp(-dt * 3.2))
    for (const p of g.players) stepPlayer(g, p, dt)
    if (g.phase === 'gold') { stepGold(g); return g }
    g.clock += dt
    stepChef(g, dt)
    for (const p of g.players) if (!p.human) stepBot(g, p)
    if (!v.taken && g.t - v.at > 10 && g.players.every(p => p.state === 'ready')) parkVan(g, false)
    const busy = g.players.some(p => p.state === 'dive')
    if (g.golds.length && g.clock >= g.golds[0] && !busy && !v.taken) startGold(g)
    else if (g.clock >= g.length) {
      for (const p of g.players) if (p.state === 'aim') p.state = 'ready'
      if (!busy) { g.phase = 'over'; g.events.push({ type: 'over' }) }
    }
    return g
  }

  /** Everything the renderer needs to draw one gull. */
  function pose(g, p) {
    const t = g.t + p.seat * .7, d = p.dive, dir0 = cos(p.angle) > 0 ? 1 : -1, high = 330 + p.seat * 13
    const v = { t, p: p.state, x: p.x, y: high + 9 * sin(t * 4.4), dir: dir0, tilt: .03 * sin(t * 3), flap: sin(t * 19), size: 1, kind: 0, q: -1, hit: 0, lift: 0, twist: 0, aim: 0, power: 0, gt: g.van.x }
    if (p.state === 'aim') {
      v.aim = g.t - p.start; v.power = clamp(v.aim / 1.53)
      v.y = high + 12 * v.power + 5 * sin(v.aim * 28) * v.power; v.flap = sin(t * 22 + v.aim * v.aim * 4); v.tilt = .14 * dir0
    } else if (p.state === 'dive') {
      const q = g.t - d.at, on = d.kind || d.swat; v.q = q; v.gt = d.tx; v.dir = d.x < d.tx ? 1 : -1
      if (q < .43) {
        const s = clamp(q / .43)
        v.x = lerp(d.x, d.off < 70 ? d.tx : d.x, smooth(s)); v.y = lerp(high, 478, s * s)
        v.tilt = .55 * v.dir * sin(s * PI); v.flap = lerp(.5, -.87, s); v.size = 1 - .093 * sin(s * PI)
      } else {
        const r = q - .43, huge = d.kind === 3
        const up = huge ? smooth((r - .21) / 1.05) : smooth(r / .6), side = smooth((r - .12) / (huge ? 1.75 : .8)), toss = Math.exp(-r * 9) * sin(r * 26)
        v.kind = d.kind; v.hit = r
        v.y = 478 + 20 * toss - up * (huge ? 174 : 478 - high) - sin(r * 9) * up * 6
        if (huge) {
          v.y += 8 * sin(41 * r) * (1 - smooth((r - .1) / .4)); v.lift = clamp((478 - v.y) / 174); v.x = d.tx + 39 * side
          v.twist = -.15 * sin(6.7 * r) * up - .066 * up; v.y -= 620 * smooth((r - 1.1) / .68)
        } else {
          v.x = (on ? d.tx : d.x) + v.dir * side * (d.swat ? 200 : 120)
          v.tilt = d.swat ? v.dir * r * 13 * max(0, 1 - .3 * r) : -v.dir * .21 * up
        }
        v.flap = sin(t * (huge ? 26 : 23)); v.size = .96 + .04 * up
        const left = flight(d) - q
        if (left < .16) v.size *= .1 + .9 * clamp(left / .16)
      }
    } else v.size = lerp(.12, 1, smooth((g.t - p.back) / .25))
    return v
  }

  /** Players sorted by score. Ties go to more trucks, then the faster hand. */
  function results(g) {
    return g.players.map(p => ({
      seat: p.seat, human: p.human, score: p.score, trucks: p.trucks, nerve: p.nerve, streak: p.best,
      accuracy: p.dives ? Math.round(100 * p.hits / p.dives) : 0,
      reaction: p.reactions.length ? min(...p.reactions) : null
    })).sort((a, b) => b.score - a.score || b.trucks - a.trucks || (a.reaction ?? 9999) - (b.reaction ?? 9999) || a.seat - b.seat)
  }

  return { STEP, SEATS, MAXHOLD, POINTS, GOLD, HAPPY, FALSE_START_MS, clamp, lerp, smooth, level, heat, tolerance, multiplier, happyHour, create, press, release, step, pose, results }
})()
if (typeof module !== 'undefined') module.exports = Rush
