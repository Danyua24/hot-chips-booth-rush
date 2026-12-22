// Optional local server: node serve.cjs [port]. The game also opens straight from the file.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path')
const port = Number(process.argv[2]) || 8770, file = path.join(__dirname, 'dist', 'index.html')
http.createServer((q, s) => {
  if (!['/', '/index.html'].includes(q.url.split('?')[0])) { s.writeHead(404); s.end(); return }
  s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
  fs.createReadStream(file).pipe(s)
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port))
