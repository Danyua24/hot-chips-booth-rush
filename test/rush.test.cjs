const test = require('node:test'), assert = require('node:assert/strict')
const R = require('../src/rush.js'), B = require('../src/board.js')
const run = (g, s) => { for (let i = 0; i < s * 120; i++) { R.step(g); for (const p of g.players) for (const [k, v] of Object.entries(R.pose(g, p))) if (typeof v === 'number') assert(Number.isFinite(v), k) } return g }
const quiet = () => { const g = R.create({ humans: [true, true, true, true] }); g.golds = []; g.chefT = 1e9; return run(g, 1.2) }
const over = (g, seat, hold) => { const p = g.players[seat]; g.chefT = 1e9; while (Math.abs(p.x - g.van.x) > 4) R.step(g); assert(R.press(g, seat)); run(g, hold); R.release(g, seat) }

test('hold length decides fry, box or truck', () => {
  for (const [hold, points] of [[.1, 5], [.7, 30], [1.35, 100]]) { const g = quiet(); over(g, 0, hold); run(g, .6); assert.equal(g.players[0].score, points) }
})
test('only one gull can take the truck', () => {
  const g = quiet(); over(g, 0, 1.35)
  const p = g.players[1]; p.state = 'aim'; p.start = g.t - 1.4; p.anchor = g.van.x; run(g, .05); R.release(g, 1); run(g, .6)
  assert.equal(g.players[0].trucks, 1); assert.equal(p.trucks, 0); assert.equal(p.dive.label, 'TOO LATE')
  run(g, 3); assert.equal(g.van.taken, false); assert.equal(g.thief, -1)
})
test('diving while the cook watches costs points, never below zero', () => {
  const g = quiet(); g.players[0].score = 12; over(g, 0, .1); g.players[0].dive.swat = true; run(g, .6)
  assert.equal(g.players[0].score, 0); assert.equal(g.players[0].bonks, 1)
})
test('golden chip: false start is out, fastest hand wins', () => {
  const g = R.create({ humans: [true, true, true, true] }); g.golds = [0]; g.chefT = 1e9
  while (g.phase !== 'gold') R.step(g)
  run(g, .8); assert(R.press(g, 2))
  while (!g.gold.shown) R.step(g)
  assert(R.press(g, 0, 310)); assert(R.press(g, 1, 205)); assert(R.press(g, 3, 40))
  R.step(g); assert.equal(g.gold.winner, 1); assert.equal(g.players[1].score, R.GOLD)
  assert(g.gold.press[2].early); assert(g.gold.press[3].early, 'an 40 ms press is a guess, not a reaction')
})
test('same seed and bots replay exactly', () => {
  const play = () => { const g = R.create({ seed: 77, humans: [false, false, false, false] }); while (g.phase !== 'over') R.step(g); return JSON.stringify(R.results(g)) }
  assert.equal(play(), play())
})
test('soak: 400 rounds always finish, on time, with fair seats', () => {
  const wins = [0, 0, 0, 0]; let longest = 0, total = 0, trucks = 0
  for (let n = 1; n <= 400; n++) {
    const g = R.create({ seed: n, humans: [false, false, false, false] })
    while (g.phase !== 'over') { R.step(g); g.events.length = 0; assert(g.t < 100, 'round got stuck, seed ' + n) }
    longest = Math.max(longest, g.t); const r = R.results(g); wins[r[0].seat]++; total += r[0].score; trucks += r.reduce((s, p) => s + p.trucks, 0)
  }
  console.log('wins by seat', wins, 'longest', longest.toFixed(1), 's, mean winner', Math.round(total / 400), 'trucks per round', (trucks / 400).toFixed(1))
  assert(longest < 85); for (const w of wins) assert(w > 65 && w < 135, 'seat bias ' + wins)
})
test('a stuck button cannot freeze a round', () => {
  const g = R.create({ seed: 5 }); while (g.phase !== 'over') { R.press(g, 0); R.step(g); assert(g.t < 100) }
})
test('leaderboard sorts, renames, exports and survives a broken store', () => {
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, b = B.open(s)
  const row = (id, score) => ({ id, name: 'Salty Beak', score, trucks: 1, accuracy: 50, reaction: 250, at: 1e12 + score })
  b.add(row('a', 10)); assert.equal(b.add(row('b', 90)), 1); assert.equal(b.add(row('c', 40)), 2)
  b.rename('c', 'Turbo Chip'); assert.deepEqual(b.read().map(r => r.name), ['Salty Beak', 'Turbo Chip', 'Salty Beak']); assert.equal(b.csv().split('\n').length, 4)
  for (const k of m.keys()) m.set(k, '{broken'); assert.deepEqual(b.read().length, 3, 'falls back to memory')
  b.clear(); assert.equal(b.read().length, 0)
  const dead = B.open({ getItem() { throw Error('no') }, setItem() { throw Error('no') } }); dead.add(row('z', 5)); assert.equal(dead.read().length, 1)
})
