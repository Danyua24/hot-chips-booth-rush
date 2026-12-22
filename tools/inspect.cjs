/* Runs the WebStorm inspections without a window and fails on anything not listed as known noise.
   Usage: npm run inspect        (set WEBSTORM_HOME if WebStorm is not in the default folder) */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process')
const root = path.resolve(__dirname, '..'), work = fs.mkdtempSync(path.join(os.tmpdir(), 'booth-inspect-'))
const win = process.platform === 'win32', base = 'C:/Program Files/JetBrains'
const home = process.env.WEBSTORM_HOME || (win && fs.existsSync(base) && fs.readdirSync(base).filter(n => n.startsWith('WebStorm')).sort().map(n => path.join(base, n)).pop())
if (!home) { console.error('WebStorm not found. Set WEBSTORM_HOME.'); process.exit(2) }

/* A fresh system folder each time: a reused one can report the files as they were on the previous run. */
const props = path.join(work, 'cli.properties'), out = path.join(work, 'out'), slash = p => p.replaceAll('\\', '/')
fs.mkdirSync(out)
fs.writeFileSync(props, `idea.system.path=${slash(work)}/system\nidea.log.path=${slash(work)}/log\n`)
const args = [root, path.join(root, '.idea/inspectionProfiles/Project_Default.xml'), out, '-v1', '-format', 'json']
const tool = path.join(home, 'bin', win ? 'inspect.bat' : 'inspect.sh')
const run = win
  ? spawnSync('call "' + tool + '" ' + args.map(a => '"' + a + '"').join(' '), { shell: true, env: { ...process.env, WEBIDE_PROPERTIES: props }, encoding: 'utf8' })
  : spawnSync(tool, args, { env: { ...process.env, WEBIDE_PROPERTIES: props }, encoding: 'utf8' })
const files = fs.readdirSync(out).filter(f => f.endsWith('.json') && !f.startsWith('.'))
if (run.status || !files.length) { console.error((run.stdout + run.stderr).slice(0, 2000) || 'WebStorm wrote no report'); process.exit(2) }

/* Known noise: classes added from JavaScript, and Node names in a project without @types/node. */
const noise = { CssUnusedSymbol: () => true, JSUnusedGlobalSymbols: () => true, JSUnresolvedReference: p => /require|module|process|__dirname|pipe|listen|webkitAudioContext|clean|WEBSTORM_HOME|problems/.test(p.description) }
let real = 0, quiet = 0
for (const f of files) {
  const name = f.slice(0, -5)
  for (const p of JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')).problems) {
    if (noise[name]?.(p)) { quiet++; continue }
    real++; console.log(`${p.file.replace('file://$PROJECT_DIR$/', '')}:${p.line}  ${name}  ${p.description.replace(/<[^>]+>/g, '')}`)
  }
}
fs.rmSync(work, { recursive: true, force: true })
console.log(`${real} to fix, ${quiet} known noise`)
process.exit(real ? 1 : 0)
