/** Wide-screen renderer for Booth Rush. Shares the hand-drawn pier, truck and gull with Hot Chips. */
function makeScene(canvas, rules) {
  const VIEW = { x: -400, y: 124, w: 1340, h: 753.75 }
  const SEAT = [
    { color: '#ff4b3a', brim: '#9c1f16', name: 'Red' }, { color: '#2f9bff', brim: '#124d8c', name: 'Blue' },
    { color: '#22c274', brim: '#0d6239', name: 'Green' }, { color: '#b267ff', brim: '#54249a', name: 'Purple' }
  ]
  const c = canvas.getContext('2d', { alpha: false }), { sin, cos, PI } = Math, { clamp, smooth } = rules
  const shim = { sin, cos, pi: PI, clamp, smooth, lerp: rules.lerp, points: rules.POINTS, tol: rules.tolerance, level: rules.level, last: g => g.last, pose: () => ({}) }
  const art = makeCanvasArt(c, shim), I = art.ink

  /* The sky and sea move slowly, so they are painted to a side canvas at a lower rate. */
  const back = document.createElement('canvas'); back.width = canvas.width; back.height = canvas.height
  const backCtx = back.getContext('2d', { alpha: false }), backArt = makeCanvasArt(backCtx, shim)
  let backAt = -9, backScene = -1
  const frameUp = ctx => { const s = canvas.width / VIEW.w; ctx.setTransform(s, 0, 0, s, -VIEW.x * s, -VIEW.y * s) }
  function backdrop(g) {
    if (Math.abs(g.t - backAt) > .066 || g.scene !== backScene) {
      frameUp(backCtx); backArt.sky(g.t); backArt.pier(g.t); backArt.tint({ scene: g.scene }, g.t); backAt = g.t; backScene = g.scene
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); frameUp(c)
  }

  function aimHelp(g, p, v) {
    const seat = SEAT[p.seat]
    if (p.state === 'aim') {
      const lv = rules.level(v.aim), good = Math.abs(v.x - g.van.x) < rules.tolerance(g, lv) && !g.van.taken
      c.save(); c.setLineDash([6, 8]); art.line([[v.x, v.y + 10], [v.x, 470]], good ? '#fffbd8' : seat.color, 3); c.restore()
      const y = v.y - 104
      art.box(v.x - 52, y - 9, 104, 18, 9, '#12384b', '#fff4cd', 3)
      if (v.power > 0) art.box(v.x - 48, y - 5, Math.max(4, 96 * v.power), 10, 5, lv === 3 ? '#ff6436' : lv === 2 ? '#ffbf2f' : '#42d9a1')
      for (const k of [.42 / 1.53, 1.28 / 1.53]) art.line([[v.x - 48 + 96 * k, y - 6], [v.x - 48 + 96 * k, y + 6]], I, 2)
      art.txt(['', 'FRY', 'BOX', 'TRUCK'][lv], v.x, y - 22, 19, '#fff4cd', I, 5, 'Arial Black')
    } else if (p.state === 'ready' && p.human) {
      art.path(`M${v.x - 17} ${v.y - 122} h34 l-17 20Z`, seat.color, I, 4)
    }
  }
  function label(p) {
    const d = p.dive
    if (!d || !d.done || p.state !== 'dive') return
    const q = p.now - d.at, s = clamp((q - .43) * 8) * (1 - smooth((q - 1.15) / .3))
    if (s <= 0) return
    const x = (d.off < 70 ? d.tx : d.x) + (p.seat - 1.5) * 74, y = (d.kind === 3 ? 330 : 420) - 60 * (q - .43)
    art.begin(x, y, -.06, s * (d.kind === 3 ? 1.75 : 1.1))
    if (d.nerve && d.kind) art.txt('NERVE x2', 0, -32, 17, '#8ff0c8', I, 5, 'Arial Black')
    art.txt(d.label, 0, 0, 32, d.kind ? '#ffde4f' : '#fff4cd', SEAT[p.seat].brim, 8, 'Arial Black'); art.end()
  }
  function sparks(g) {
    const p = g.players[g.thief]
    if (!p) return
    const h = p.now - p.dive.at - .88
    if (h < 0) return
    for (let j = 0; j < 26; j++) {
      const u = h * (.68 + .46 * sin(j)), x = p.dive.tx + (125 + u * 195) * sin(j * 3.39), y = 743 - 695 * u + 432 * u * u + sin(j * 31) * 82
      if (y < 808) { art.begin(x, y, g.t + j + h * 5); art.box(-5, -2, 10, 5, 1, ['#fff4c2', '#ff4639', '#ffb737', '#2bbba7'][j % 4]); art.end() }
    }
  }
  function goldChip(g) {
    const G = g.gold
    if (!G) return
    c.fillStyle = 'rgba(12,38,54,.52)'; c.fillRect(VIEW.x - 10, VIEW.y - 10, VIEW.w + 20, VIEW.h + 20)
    if (!G.shown) return
    const u = g.t - G.shown, cy = 410 + 8 * sin(u * 6)
    art.begin(270, cy, u * .5)
    for (let i = 0; i < 14; i++) { art.begin(0, 0, i * PI / 7); art.poly([[-13, -400], [13, -400], [0, -60]], i % 2 ? '#ffe37a55' : '#fff3c033'); art.end() }
    art.end()
    art.star(270, cy, 172, '#ffcf3a', 12); art.star(270, cy, 136, '#fff0a0', 12)
    art.fry(270, cy + 74, .22, 2.9)
  }

  function draw(g, { still = false } = {}) {
    backdrop(g)
    const poses = g.players.map(p => { p.now = g.t; return rules.pose(g, p) })
    const thief = g.thief >= 0 && g.players[g.thief].state === 'dive' ? poses[g.thief] : null
    const since = g.t - g.bonkAt, shake = still ? 0 : (thief ? 3.2 * Math.exp(-thief.hit * 4) * sin(92 * thief.hit) : 0) + 4 * Math.exp(-since * 6) * sin(80 * since)
    c.save(); c.translate(shake, shake * .6)
    if (!g.van.taken || thief) {
      const v = thief || { gt: g.van.x, kind: 0, lift: 0, q: -1, hit: 0, twist: 0, dir: 1, x: 0, y: 0 }
      const cook = { chef: g.chef, chefRise: g.chefRise, last: since < 1 ? { swat: true } : null }
      art.van(g.t, since < 1 && !thief ? { ...v, q: since + .42 } : v, cook)
    }
    if (!g.gold && g.chef !== 'away' && !g.van.taken) {
      const hot = g.chef === 'watch', x = g.van.x + 62, y = hot ? 376 : 414
      art.begin(x + 40, y, .1, 1.25 + .1 * sin(g.t * (hot ? 26 : 14)))
      art.path('M-26 -19 Q-26 -31 -14 -31 L17 -31 Q29 -31 29 -19 L29 6 Q29 18 17 18 L-6 18 L-22 31 L-16 17 Q-26 15 -26 6Z', hot ? art.coral : '#fff4cd', I, 3.6)
      art.txt(hot ? '!!' : '?', 1, -5, 31, hot ? '#fff' : I, null, 0, 'Arial Black'); art.end()
    }
    const order = [0, 1, 2, 3].sort((a, b) => (g.players[a].human - g.players[b].human) || b - a)
    for (const i of order) {
      const v = { ...poses[i], scarf: SEAT[i].color, brim: SEAT[i].brim }
      if (!g.players[i].human) c.globalAlpha = .82
      if (v.kind === 1) art.fry(v.x - 5, v.y + 37, -.1 + .18 * sin(v.hit * 9), 1.12 * v.size)
      if (v.kind === 2) art.carton(v.x, v.y + 60, .13 * sin(v.hit * 8), 1.05 * v.size)
      art.gull(v); c.globalAlpha = 1
    }
    for (const i of order) aimHelp(g, g.players[i], poses[i])
    sparks(g); g.players.forEach(label); goldChip(g)
    c.restore()
  }
  return { draw, SEAT }
}
