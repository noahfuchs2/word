import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

const root = path.resolve(import.meta.dirname, '..')
const output = path.join(root, 'downloads')
mkdirSync(output, { recursive: true })
const desktop = path.join(root, 'desktop')
const go = process.env.GO_BINARY || 'go'
const env = { ...process.env, GOOS: 'windows', GOARCH: 'amd64', CGO_ENABLED: '0' }
const run = (...args) => execFileSync(go, args, { cwd: desktop, env, stdio: 'inherit' })
execFileSync(process.execPath, [path.join(root, 'scripts/notices.mjs')], { cwd: root, stdio: 'inherit' })
copyFileSync(path.join(root, 'dist/index.html'), path.join(output, 'Vellaro.html'))
copyFileSync(path.join(root, 'dist/index.html'), path.join(desktop, 'app.html'))
const portable = path.join(output, 'Vellaro-Portable-x64.exe')
const setup = path.join(output, 'Vellaro-Setup-x64.exe')
try {
  run('build', '-mod=vendor', '-trimpath', '-ldflags=-H windowsgui -s -w', '-o', portable, '.')
  copyFileSync(portable, path.join(desktop, 'portable.bin'))
  writeFileSync(path.join(desktop, 'payload_windows.go'), `package main\nimport _ "embed"\n//go:embed portable.bin\nvar setupPayload []byte\nfunc init() { installer = setupPayload }\n`)
  run('build', '-mod=vendor', '-trimpath', '-ldflags=-H windowsgui -s -w', '-o', setup, '.')
} finally {
  rmSync(path.join(desktop, 'payload_windows.go'), { force: true })
  rmSync(path.join(desktop, 'portable.bin'), { force: true })
}
const files = ['Vellaro.html', 'Vellaro-Portable-x64.exe', 'Vellaro-Setup-x64.exe']
writeFileSync(path.join(output, 'SHA256SUMS.txt'), files.map(f => `${createHash('sha256').update(readFileSync(path.join(output, f))).digest('hex')}  ${f}`).join('\n') + '\n')
console.log('Windows x64 setup, portable app and standalone HTML written to downloads/.')
