// Static preview only: serve build bytes unchanged (no Vite HTML transforms).
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '../site-dist')
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.exe': 'application/octet-stream', '.zip': 'application/zip' }
const server = createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return }
  try {
    const url = new URL(req.url, 'http://preview.invalid')
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '')
    let file = path.resolve(root, relative)
    if (file !== root && !file.startsWith(root + path.sep)) throw new Error('Invalid path')
    if (statSync(file).isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { Location: url.pathname + '/' + url.search }); res.end(); return }
      file = path.join(file, 'index.html')
    }
    const stat = statSync(file)
    if (!stat.isFile()) throw new Error('Not a file')
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length': stat.size, 'X-Content-Type-Options': 'nosniff' })
    if (req.method === 'HEAD') res.end()
    else createReadStream(file).pipe(res)
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found') }
})
server.listen(Number(process.env.PORT || 4174), '0.0.0.0', () => console.log(`Vellaro website: http://localhost:${server.address().port}`))
