/* Booth Rush app: attract loop -> join -> round -> result -> back to attract. It never waits for staff. */
;(() => {
  const byId = id => document.getElementById(id), KEYS = [['KeyA', 'Space'], ['KeyF'], ['KeyJ'], ['KeyL', 'Enter']], CAPS = ['A', 'F', 'J', 'L']
  const JOIN = 7, FULL = 2.5, SCORES = 16, LOCK = 2.2
  const store = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }
  const table = Board.open(store)
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem('boothrush.' + k)) ?? d } catch { return d } }
  const save = (k, v) => { try { localStorage.setItem('boothrush.' + k, JSON.stringify(v)) } catch { /* private mode */ } }
  const put = (e, v) => { v = String(v); if (e.textContent !== v) e.textContent = v }
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }

  function fillBoard(list, rows, count, mark = []) {
    list.textContent = ''
    rows.slice(0, count).forEach((r, i) => {
      const li = make('li', mark.includes(r.id) ? 'mine' : '')
      li.append(make('b', '', i + 1), make('span', '', r.name), make('i', '', r.reaction ? r.reaction + ' ms' : ''), make('strong', '', r.score)); list.append(li)
    })
    if (!rows.length) list.append(make('li', 'empty', 'No scores yet today. The top spot is free.'))
  }

  /* Second monitor: the same file opened with #board. */
  if (location.hash === '#board') {
    byId('wall').hidden = false
    const paint = rows => fillBoard(byId('wallList'), rows, 10)
    paint(table.read())
    addEventListener('message', e => { if (e.data && e.data.kind === 'boothrush' && Array.isArray(e.data.rows)) paint(e.data.rows) })
    addEventListener('storage', () => paint(table.read()))
    return
  }

  const scene = makeScene(byId('sea'), Rush), snd = makeAudio(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const held = new Map(), padState = {}, nobody = [false, false, false, false]
  let g, screen = '', since = 0, joined = [...nobody], last = 0, reserve = 0, freeze = 0, goldSeen = 0, rows = [], wall = null
  let length = read('length', 60), beep = -1, panel = false, faults = 0
  const seed = () => crypto.getRandomValues(new Int32Array(1))[0]

  const cards = scene.SEAT.map((s, i) => {
    const e = make('div', 'card'); e.style.setProperty('--seat', s.color); e.style.setProperty('--deep', s.brim)
    const who = make('span', 'who'), score = make('strong'), combo = make('em'), note = make('small')
    e.append(make('kbd', '', CAPS[i]), who, score, combo, note); byId('cards').append(e)
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); e.setPointerCapture(ev.pointerId); down(i, 'touch' + ev.pointerId, ev.timeStamp) })
    e.onpointerup = e.onpointercancel = ev => up('touch' + ev.pointerId)
    return { e, who, score, combo, note }
  })

  function go(name) {
    screen = name; since = 0; held.clear()
    byId('attract').hidden = name !== 'attract' && name !== 'join'
    byId('result').hidden = name !== 'result'; byId('cards').hidden = name === 'result'; byId('clock').hidden = name !== 'play'
  }
  function attract() {
    snd.play(false); joined = [...nobody]
    g = Rush.create({ seed: seed(), humans: joined, skill: .75 }); goldSeen = 0
    fillBoard(byId('topList'), table.read(), 5); go('attract')
  }
  function startRound() {
    g = Rush.create({ seed: seed(), length, humans: joined, skill: .45 }); goldSeen = 0; beep = -1
    go('play'); snd.cue('start'); snd.restart(); snd.play(true)
  }
  function finish() {
    snd.play(false)
    const list = Rush.results(g), at = Date.now(), first = scene.SEAT[list[0].seat]
    rows = list.filter(r => r.human).map(r => ({ id: at.toString(36) + r.seat, seat: r.seat, name: Board.nickname(), score: r.score, trucks: r.trucks, accuracy: r.accuracy, reaction: r.reaction, at }))
    for (const r of rows) table.add(r) // saved at once: a power cut loses nothing
    put(byId('verdict'), list[0].human ? first.name + ' wins!' : 'The house gull wins')
    byId('verdict').style.setProperty('--seat', first.color)
    const box = byId('podium'); box.textContent = ''
    for (const r of list) {
      const row = rows.find(x => x.seat === r.seat), e = make('div', 'line' + (r.human ? '' : ' house')); e.style.setProperty('--seat', scene.SEAT[r.seat].color)
      e.append(make('span', 'nick', row ? row.name : 'House gull'), make('strong', '', r.score), make('span', 'stat', r.accuracy + '% on target'),
        make('span', 'stat', r.reaction ? r.reaction + ' ms reaction' : 'missed the golden chip'), make('span', 'stat', r.trucks + (r.trucks === 1 ? ' truck' : ' trucks')))
      if (row) e.dataset.id = row.id
      box.append(e)
    }
    go('result'); refresh(); if (list[0].human) snd.cue('best')
  }
  function refresh() {
    const all = table.read(); fillBoard(byId('dayList'), all, 8, rows.map(r => r.id))
    if (wall && !wall.closed) wall.postMessage({ kind: 'boothrush', rows: all.slice(0, 10) }, '*')
  }
  function rename(seat) {
    const r = rows.find(x => x.seat === seat)
    if (!r || since < LOCK) return
    r.name = Board.nickname(); table.rename(r.id, r.name)
    put(document.querySelector('[data-id="' + r.id + '"] .nick'), r.name); since = Math.min(since, SCORES - 6); refresh(); snd.cue('charge', 6)
  }

  function down(seat, id, stamp) {
    if (panel || held.has(id)) return
    snd.ensure()
    if (screen === 'attract') go('join')
    if (screen === 'join') {
      if (!joined[seat]) { joined[seat] = true; since = joined.every(Boolean) ? JOIN - FULL : 0; snd.cue('level', seat) }
      return
    }
    if (screen === 'result') return rename(seat)
    if (screen !== 'play' || !joined[seat]) return
    const fresh = ![...held.values()].includes(seat)
    held.set(id, seat)
    if (!fresh) return
    if (g.phase === 'gold') Rush.press(g, seat, goldSeen ? Math.max(0, stamp - goldSeen) : undefined)
    else Rush.press(g, seat)
  }
  function up(id) {
    const seat = held.get(id); held.delete(id)
    if (seat !== undefined && screen === 'play' && ![...held.values()].includes(seat)) Rush.release(g, seat)
  }
  addEventListener('keydown', e => {
    if (e.code === 'Escape') { if (!e.repeat) staff(!panel); return }
    if (panel) return
    const seat = KEYS.findIndex(k => k.includes(e.code))
    if (seat < 0) return
    e.preventDefault(); if (!e.repeat) down(seat, e.code, e.timeStamp)
  })
  addEventListener('keyup', e => up(e.code))
  byId('sea').addEventListener('pointerdown', e => { if (e.button === 0) down(Math.max(0, joined.indexOf(true)), 'mouse' + e.pointerId, e.timeStamp) })
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => up('mouse' + e.pointerId))
  addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('blur', () => { for (const id of [...held.keys()]) up(id) })
  function pads(now) {
    for (const pad of navigator.getGamepads?.() || []) {
      if (!pad || pad.index > 3) continue
      const on = pad.buttons.some(b => b.pressed), was = padState[pad.index]
      if (on && !was) down(pad.index, 'pad' + pad.index, now)
      if (!on && was) up('pad' + pad.index)
      padState[pad.index] = on
    }
  }

  function staff(open) {
    panel = open; byId('staff').hidden = !open
    put(byId('len'), 'Round: ' + length + ' s'); put(byId('mute'), snd.muted ? 'Sound: off' : 'Sound: on'); put(byId('wipe'), 'Clear today\'s scores'); delete byId('wipe').dataset.sure
    snd.play(!open && screen === 'play'); if (open) byId('close').focus(); else document.activeElement?.blur()
  }
  byId('close').onclick = () => staff(false)
  byId('len').onclick = () => { length = { 45: 60, 60: 90, 90: 45 }[length] || 60; save('length', length); staff(true) }
  byId('mute').onclick = () => { snd.mute(!snd.muted); save('mute', snd.muted); staff(true) }
  byId('full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen?.().catch(() => {}); staff(false) }
  byId('second').onclick = () => { wall = window.open(location.href.split('#')[0] + '#board', 'boothrush-board', 'width=1280,height=720'); setTimeout(refresh, 900) }
  byId('csv').onclick = () => {
    const a = make('a'); a.href = URL.createObjectURL(new Blob([table.csv()], { type: 'text/csv' })); a.download = 'booth-rush-' + Board.day() + '.csv'; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  byId('wipe').onclick = () => {
    if (!byId('wipe').dataset.sure) { byId('wipe').dataset.sure = '1'; put(byId('wipe'), 'Press again to clear'); return }
    table.clear(); refresh(); fillBoard(byId('topList'), [], 5); staff(true)
  }

  function hear() {
    const demo = screen !== 'play'
    for (const e of g.events.splice(0)) {
      if (e.type === 'hit' && e.kind === 3) freeze = .07
      if (demo) continue
      const human = e.seat === undefined || e.seat < 0 || g.players[e.seat].human
      if (e.type === 'dive' && human) snd.cue('dive')
      else if (e.type === 'hit' && (human || e.kind === 3)) { snd.cue('hit', e.kind); if (e.kind === 3) snd.cue('haul'); if (e.nerve) snd.cue('nerve') }
      else if (e.type === 'bonk') snd.cue('swat')
      else if ((e.type === 'miss' || e.type === 'late') && human) snd.cue('miss')
      else if (e.type === 'chef' && e.mood !== 'away') snd.cue(e.mood)
      else if (e.type === 'goldWait') { snd.play(false); snd.cue('peek') }
      else if (e.type === 'goldNow') snd.cue('level', 3)
      else if (e.type === 'early') snd.cue('watch')
      else if (e.type === 'goldWon') { snd.cue('nerve'); snd.play(true) }
      else if (e.type === 'over') snd.cue('end')
    }
  }
  function banner() {
    const G = g.gold, e = byId('shout')
    if (screen !== 'play') { e.hidden = true; return }
    const left = g.length - g.clock, name = i => scene.SEAT[i].name
    let text = '', sub = ''
    if (G && !G.shown) { text = 'Wait for it...'; sub = 'First press after the golden chip appears wins ' + Rush.GOLD }
    else if (G && !G.over) text = 'NOW!'
    else if (G && G.winner >= 0) { text = name(G.winner) + ' ' + G.press[G.winner].ms + ' ms'; sub = G.press.map((q, i) => i === G.winner ? '' : name(i) + ' ' + (!q ? 'asleep' : q.early ? 'too early' : q.ms + ' ms')).filter(Boolean).join('  ·  ') }
    else if (G) { text = 'Nobody!'; sub = 'The chip got away' }
    else if (g.phase === 'over') text = 'Time!'
    else if (g.clock < 3.4) { text = 'Hold. Aim. Let go!'; sub = 'Short hold: one fry. Long hold: the whole truck.' }
    else if (left < Rush.HAPPY && left > Rush.HAPPY - 2) { text = 'Happy hour'; sub = 'Everything counts double' }
    e.hidden = !text; put(byId('shoutBig'), text); put(byId('shoutSmall'), sub); byId('shoutSmall').hidden = !sub; e.classList.toggle('low', !!G && !!G.shown)
  }
  function hud() {
    const left = Math.ceil(Math.max(0, g.length - g.clock)), live = screen === 'play'
    put(byId('clock'), left); byId('clock').classList.toggle('hot', Rush.happyHour(g))
    if (live && left <= 5 && left > 0 && left !== beep && g.phase === 'play') { beep = left; snd.cue('charge', 10 - left) }
    cards.forEach((k, i) => {
      const p = g.players[i], m = Rush.multiplier(p), q = g.gold && g.gold.press[i]
      k.e.classList.toggle('in', live ? p.human : joined[i]); k.e.classList.toggle('down', live && p.state === 'aim' && p.human)
      put(k.who, live ? (p.human ? scene.SEAT[i].name : 'House gull') : joined[i] ? 'Ready!' : 'Press to join')
      put(k.score, live ? p.score : ''); put(k.combo, live && m > 1 ? 'x' + m : ''); put(k.note, live && q ? (q.early ? 'too early' : q.ms + ' ms') : '')
    })
    if (screen === 'join') { put(byId('call'), 'Starting in ' + Math.max(1, Math.ceil(JOIN - since))); put(byId('callSub'), joined.every(Boolean) ? 'All four gulls are in' : 'More gulls can still join') }
    if (screen === 'attract') { put(byId('call'), 'Press your button'); put(byId('callSub'), 'One to four players. One button each. ' + length + ' seconds.') }
    if (screen === 'result') put(byId('hint'), since < LOCK ? '' : 'Press your button for another nickname. Next round in ' + Math.max(1, Math.ceil(SCORES - since)))
    banner()
  }
  function update(dt) {
    since += dt
    /* Attract alternates between the title page and a clear view of the bots playing. */
    if (screen === 'attract') byId('attract').classList.toggle('peek', since % 20 > 9)
    else byId('attract').classList.toggle('peek', screen === 'join')
    if (screen === 'join' && since >= JOIN) startRound()
    else if (screen === 'result' && since >= SCORES) attract()
    if (freeze > 0) freeze -= dt; else reserve += dt
    while (reserve >= Rush.STEP) {
      Rush.step(g); reserve -= Rush.STEP
      if (g.phase === 'over' && (screen === 'attract' || screen === 'join')) g = Rush.create({ seed: seed(), humans: nobody, skill: .75 })
    }
    hear()
    if (screen === 'play' && g.phase === 'over') { g.done = (g.done || 0) + dt; if (g.done > 1.3) finish() }
    snd.mood(Rush.happyHour(g) ? 2 : g.scene > 2 ? 1 : 0, g.scene)
  }
  function frame(now) {
    const dt = last ? Math.min(.1, Math.max(0, now - last) / 1000) : 0; last = now
    pads(now)
    if (!panel) update(dt)
    scene.draw(g, { still: calm }); hud()
    /* Reaction time starts at the frame that really shows the chip, not at the simulation tick. */
    if (g.gold && g.gold.shown) { if (!goldSeen) goldSeen = performance.now() } else goldSeen = 0
  }
  /* A fault on a booth machine must not leave a dead screen: go back to attract, then reload. */
  function loop(now) {
    requestAnimationFrame(loop)
    try { frame(now) } catch (e) {
      console.error(e); faults++
      if (faults > 5) location.reload(); else attract()
    }
  }
  const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}) }
  document.addEventListener('visibilitychange', awake); awake()
  snd.mute(read('mute', false)); attract(); requestAnimationFrame(loop)
  window.__rush = { get g() { return g }, get screen() { return screen }, get faults() { return faults }, frame, down, up, snd, table }
})()
