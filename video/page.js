/* Injected before the game: synthetic clock, offline audio, seeded randomness, no rAF. */
if (location.hash !== '#board') {
  let s = 20270112; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  Math.random = rnd; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = rnd() * 4294967296; return a }
  window.requestAnimationFrame = () => 0
  let now = 1000; performance.now = () => now
  const FPS = 60, off = new OfflineAudioContext(2, 48000 * 240, 48000)
  Object.defineProperty(off, 'state', { get: () => 'running' })
  window.AudioContext = function () { return off }
  let frame = 0, S = null, caption = '', until = 0, T = 0, done = false, started = false
  const hold = {}, seen = {}
  const cap = (text, secs = 3.5, force) => { if (!force && T < until) return; if (text === caption) return; caption = text; until = T + secs; document.getElementById('vcap').textContent = text }
  const once = (k, text, secs) => { if (!seen[k] && T >= until) { seen[k] = 1; cap(text, secs) } }
  function players() {
    const H = __rush, g = H.g
    for (let i = 0; i < 4; i++) {
      const p = g.players[i]
      if (g.gold) { if (hold[i]) { H.up('v' + i); hold[i] = 0 } const wait = [.31, .27, .36, .24][(i + g.scene) % 4]; if (g.gold.shown && !g.gold.press[i] && g.t - g.gold.shown > wait) { H.down(i, 'v' + i, now); H.up('v' + i) } continue }
      if (!hold[i] && p.state === 'ready' && !g.van.taken && g.chef !== 'watch' && Math.abs(p.x - g.van.x) < 24 && rnd() < [.5,.16,.5,.4][i]) { hold[i] = [[1.36, .7, 1.36], [1.36, .1, .7], [.7, 1.36, 1.36], [1.36, .7, 1.36]][i][p.dives % 3]; H.down(i, 'v' + i, now) }
      else if (hold[i] && p.state === 'aim' && g.t - p.start > hold[i] && (g.chef !== 'watch' || (i === 2 && !seen.oops && (seen.oops = 1)))) { H.up('v' + i); hold[i] = 0 }
      else if (hold[i] && p.state !== 'aim') { H.up('v' + i); hold[i] = 0 }
    }
  }
  const card = (html) => { const e = document.getElementById('vcard'); e.innerHTML = html; e.hidden = !html }
  let mark = 0, stage = 'attract'
  const to = s => { stage = s; mark = T; window.__stages = (window.__stages || []); __stages.push([s, +T.toFixed(2)]) }
  function direct() {
    const H = __rush, g = H.g, d = T - mark
    if (stage === 'attract') {
      if (!started) { started = true; H.snd.ensure(); H.snd.restart(); H.snd.play(true); cap('A one-button party game for an event booth', 4, true) }
      if (d > 4) cap('Nobody around? The gulls play on their own and draw people in', 4.2)
      if (d > 8.5) { to('join'); H.snd.play(false) }
    } else if (stage === 'join') {
      cap('Walk up, press a button, you are in. No staff, no sign-up, no typing', 5, d < .1)
      ;[0, .7, 1.3, 2.1].forEach((t, i) => { if (d > t && !seen['j' + i]) { seen['j' + i] = 1; H.down(i, 'j' + i, now); H.up('j' + i) } })
      if (H.screen === 'play') { to('play'); cap('Four players, one truck, 60 seconds. Hold to charge, let go to dive', 6, true) }
    } else if (stage === 'play') {
      players()
      if (g.gold && !seen['gold' + (g.clock > 30)]) until = 0
      if (g.gold) once('gold' + (g.clock > 30), g.clock > 30 ? 'The second golden chip. Everyone sees their time in milliseconds' : 'Golden chip: the first press after it appears wins 50 points', 5)
      else if (g.length - g.clock < 10 && g.phase === 'play') once('happy', 'Happy hour: in the last ten seconds everything counts double', 6)
      else if (g.chef === 'watch') once('watch', 'The cook is looking. Dive now and you lose 20 points', 4)
      else if (g.clock > 8) once('kinds', 'Short hold: one fry. Longer: the box. Longest: the whole truck', 5)
      if (g.clock > 26) once('rival', 'There is only one truck. If a rival lifts it first, you are too late', 5)
      if (g.clock > 42) once('risk', 'Steal while the cook is only peeking and the points double', 5)
      if (H.screen === 'result') { to('result'); cap('Scores save on the machine at once. The next round starts by itself', 7, true) }
    } else if (stage === 'result') {
      if (d > 8) { document.getElementById('vboard').hidden = false; document.getElementById('vboard').src = location.href.split('#')[0] + '#board'; to('board'); cap('Second screen: today\'s leaderboard for the whole hall', 5, true) }
    } else if (stage === 'board') {
      if (d > 5) { document.getElementById('vboard').hidden = true; dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); to('staff'); cap('Escape opens the staff menu. The whole game is one offline HTML file', 5, true) }
    } else if (stage === 'staff') {
      if (d > 5) { to('ws1'); H.snd.restart(); H.snd.play(true); cap('An AI agent wrote the code. WebStorm was the second opinion', 7, true); card('<h2>155 findings in code that passed every test</h2><img src="__IMG__"><p>JetBrains WebStorm, Code &gt; Inspect Code, first run on the whole project</p>') }
    } else if (stage === 'ws1') {
      if (d > 8) { to('ws2'); cap('The inspections became a gate the agent has to pass after every change', 7, true); card('<h2>Now it is one command</h2><pre>$ npm test\n<b>8 pass, 0 fail</b>\n\n$ npm run inspect\n<b>0 to fix, 57 known noise</b></pre><p>WebStorm runs without a window and checks the same project profile</p>') }
    } else if (stage === 'ws2') {
      if (d > 8) { to('ws3'); cap('Check that the checker looked', 7, true); card('<h2>The lesson</h2><div class="nums"><div><b>138</b>after the fixes,<br>from a stale cache</div><div><b>44</b>with a fresh cache,<br>all explained</div></div><p>Every run now starts clean. The story is in AI_SHOWCASE.md</p>') }
    } else if (stage === 'ws3') {
      if (d > 8) { to('end'); cap('Recorded with scripted players. All drawings and sound are code', 9, true); card('<h1 class="end">Hot Chips<span>Booth Rush</span></h1><p class="big">danyua24.github.io/hot-chips-booth-rush</p><p>Open source, MIT. One HTML file, runs offline</p>') }
    } else if (stage === 'end' && d > 6) { H.snd.play(false); if (d > 7) done = true }
  }
  window.__setup = () => {
    const st = document.createElement('style')
    st.textContent = `body{place-items:start center!important}main{width:1664px!important}
    #vcap{position:fixed;left:0;right:0;bottom:0;height:144px;display:grid;place-items:center;font:900 44px Arial;color:#fff4d9;background:#0d2a3b;z-index:9;text-align:center}
    #vcard,#vboard{position:fixed;left:128px;top:0;width:1664px;height:936px;border:0;z-index:8}
    #vcard{background:radial-gradient(ellipse at 50% 110%,#2b7f99,#0f3246 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:#fff4d9;font:700 32px Arial}
    #vcard h2{font:900 56px 'Arial Black';color:#ffdc54;margin:0}#vcard p{margin:0}#vcard img{width:1160px;border-radius:14px;border:4px solid #ffdc54}
    #vcard pre{font:700 42px/1.45 Consolas,monospace;background:#0a1c27;padding:36px 60px;border-radius:18px;margin:0;width:900px;color:#cfe3ea}#vcard pre b{color:#8fe388}
    #vcard .nums{display:flex;gap:120px;text-align:center;font-size:34px}#vcard .nums b{display:block;font:900 170px 'Arial Black';color:#ffdc54;line-height:1.1}
    #vcard h1.end{position:static;font-size:150px}#vcard h1.end span{font-size:84px}#vcard p.big{font-size:46px;color:#ffdc54}`
    document.head.append(st)
    for (const [t, id] of [['div', 'vcap'], ['div', 'vcard'], ['iframe', 'vboard']]) { const e = document.createElement(t); e.id = id; e.hidden = id !== 'vcap'; document.body.append(e) }
  }
  window.__step = async () => {
    T = frame / FPS; now = 1000 + T * 1000
    direct(); __rush.frame(now); __rush.snd.tick()
    for (const a of document.getAnimations()) { if (a.playState === 'running') { a.pause(); a.currentTime = 0 } a.currentTime = Math.min(a.effect.getComputedTiming().endTime, a.currentTime + 1000 / FPS); if (a.currentTime >= a.effect.getComputedTiming().endTime) a.finish() }
    frame++
    const next = off.suspend(frame / FPS)
    if (frame === 1) { window.__audio = off.startRendering() } else off.resume()
    await next
    return { done, stage, T, screen: __rush.screen, faults: __rush.faults, scores: __rush.g.players.map(p => p.score) }
  }
  window.__wav = async () => {
    off.resume(); const buf = await window.__audio, n = Math.ceil(T * 48000), out = new Int16Array(n * 2), l = buf.getChannelData(0), r = buf.getChannelData(1)
    for (let i = 0; i < n; i++) { out[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767; out[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767 }
    window.__pcm = new Uint8Array(out.buffer); return __pcm.length
  }
  window.__part = (a, b) => { let s = ''; const p = __pcm.subarray(a, b); for (let i = 0; i < p.length; i += 8192) s += String.fromCharCode(...p.subarray(i, i + 8192)); return btoa(s) }
}
