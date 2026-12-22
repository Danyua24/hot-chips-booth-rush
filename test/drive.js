/* Paste into the page console: plays rounds with real key events on synthetic time. */
window.__drive = async (seconds, { humans = 4, stop, idle = false } = {}) => {
  const H = __rush, K = ['KeyA', 'KeyF', 'KeyJ', 'KeyL'], hold = {}, log = []
  let now = (window.__now = (window.__now || performance.now() + 1e6)), seen = H.screen
  const key = (type, i) => dispatchEvent(new KeyboardEvent(type, { code: K[i], bubbles: true, cancelable: true }))
  for (let f = 0; f < seconds * 60; f++) {
    now += 1000 / 60; window.__now = now; H.frame(now)
    if (H.screen !== seen) { log.push(H.screen); seen = H.screen }
    if (f % 60 === 0) await new Promise(r => setTimeout(r, 0))
    const g = H.g
    if (!idle && H.screen === 'attract' && f % 60 === 30) for (let i = 0; i < humans; i++) { key('keydown', i); key('keyup', i) }
    if (H.screen === 'play') for (let i = 0; i < humans; i++) {
      const p = g.players[i]
      if (g.gold) { if (g.gold.shown && !g.gold.press[i] && g.t - g.gold.shown > .2 + i * .04) { key('keydown', i); key('keyup', i) } hold[i] = 0; continue }
      if (!hold[i] && p.state === 'ready' && !g.van.taken && g.chef !== 'watch' && Math.abs(p.x - g.van.x) < 18) { hold[i] = [.1, .7, 1.36][p.dives % 3]; key('keydown', i) }
      else if (hold[i] && p.state === 'aim' && g.t - p.start > hold[i] && g.chef !== 'watch') { key('keyup', i); hold[i] = 0 }
      else if (hold[i] && p.state !== 'aim') { key('keyup', i); hold[i] = 0 }
    }
    if (stop && stop(g, H.screen)) break
  }
  return { screen: H.screen, log, t: H.g.t, scores: H.g.players.map(p => p.score), faults: H.faults, rows: H.table.read().length }
}
