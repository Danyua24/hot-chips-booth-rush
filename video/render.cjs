const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process')
const dry = process.argv.includes('--dry'), out = path.resolve(process.argv[2]), every = dry ? 0 : 1
const img = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'inspect.jpg')).toString('base64')
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'booth-video-'))
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9377', '--user-data-dir=' + prof, '--window-size=1920,1080', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  let list; for (let i = 0; i < 60 && !list; i++) { await sleep(300); list = await fetch('http://127.0.0.1:9377/json').then(r => r.json()).catch(() => null) }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const [y, n] = wait.get(d.id); wait.delete(d.id); d.error ? n(new Error(d.error.message)) : y(d.result) } }
  const send = (method, params = {}) => new Promise((y, n) => { wait.set(++id, [y, n]); ws.send(JSON.stringify({ id, method, params })) })
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600)); return r.result.value }
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8').replace('__IMG__', img) })
  await send('Page.navigate', { url: 'http://localhost:8770/' }); await sleep(1500); await ev('__setup()')
  const ff = dry ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out + '.silent.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] })
  let s, n = 0
  do {
    s = await ev('__step()'); n++
    if (ff) { const p = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 }); if (!ff.stdin.write(Buffer.from(p.data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)) }
    if (n % 900 === 0) console.log(n, JSON.stringify(s))
  } while (!s.done && n < 12000)
  console.log(JSON.stringify(s), JSON.stringify(await ev('__stages')))
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)) }
  const len = await ev('__wav()'), fd = fs.openSync(out + '.pcm', 'w')
  for (let a = 0; a < len; a += 3e6) fs.writeSync(fd, Buffer.from(await ev(`__part(${a},${Math.min(len, a + 3e6)})`), 'base64'))
  fs.closeSync(fd); await send('Browser.close').catch(() => {}); console.log('ok')
})().catch(e => { console.error(e); chrome.kill(); process.exit(1) })
