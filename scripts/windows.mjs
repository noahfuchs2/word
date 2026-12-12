import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { windowsIcon, applyWindowsResources } from './windows-resources.mjs'
import { checkGo } from './check-go.mjs'
import { zipSync } from 'fflate'

const root = path.resolve(import.meta.dirname, '..')
checkGo()
const output = path.join(root, 'downloads')
mkdirSync(output, { recursive: true })
const desktop = path.join(root, 'desktop')
const go = process.env.GO_BINARY || 'go'
const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version
if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version)) throw new Error('Invalid application version')
const linker = `-H windowsgui -s -w -X main.appVersion=${version}`
const env = { ...process.env, GOOS: 'windows', GOARCH: 'amd64', CGO_ENABLED: '0' }
const run = (...args) => execFileSync(go, args, { cwd: desktop, env, stdio: 'inherit' })
execFileSync(process.execPath, [path.join(root, 'scripts/notices.mjs')], { cwd: root, stdio: 'inherit' })
copyFileSync(path.join(root, 'dist/index.html'), path.join(output, 'Vellaro.html'))
copyFileSync(path.join(root, 'dist/index.html'), path.join(desktop, 'app.html'))
const icon = windowsIcon(readFileSync(path.join(desktop, 'icon.svg'), 'utf8'))
const portable = path.join(output, 'Vellaro-Portable-x64.exe')
const setup = path.join(output, 'Vellaro-Setup-x64.exe')
try {
  run('build', '-mod=vendor', '-trimpath', `-ldflags=${linker}`, '-o', portable, '.')
  applyWindowsResources(portable, icon, version)
  copyFileSync(portable, path.join(desktop, 'portable.bin'))
  writeFileSync(path.join(desktop, 'payload_windows.go'), `package main\nimport _ "embed"\n//go:embed portable.bin\nvar setupPayload []byte\nfunc init() { installer = setupPayload }\n`)
  run('build', '-mod=vendor', '-trimpath', `-ldflags=${linker}`, '-o', setup, '.')
  applyWindowsResources(setup, icon, version, true)
} finally {
  rmSync(path.join(desktop, 'payload_windows.go'), { force: true })
  rmSync(path.join(desktop, 'portable.bin'), { force: true })
}
const files = ['Vellaro.html', 'Vellaro-Portable-x64.exe', 'Vellaro-Setup-x64.exe']
writeFileSync(path.join(output, 'SHA256SUMS.txt'), files.map(f => `${createHash('sha256').update(readFileSync(path.join(output, f))).digest('hex')}  ${f}`).join('\n') + '\n')
const documentation = { 'README.md': 'LIESMICH.md', 'docs/FORMAT.md': 'JSON-FORMAT.md', 'docs/TESTING.md': 'TESTPROTOKOLL.md' }
for (const [source, target] of Object.entries(documentation)) copyFileSync(path.join(root, source), path.join(output, target))
// Use an explicit file list: never bundle stale output from earlier builds.
const packaged = [...files, 'SHA256SUMS.txt', 'THIRD_PARTY_NOTICES.txt', ...Object.values(documentation)]
writeFileSync(path.join(output, 'Vellaro-Windows-x64.zip'), zipSync(Object.fromEntries(packaged.map(name => [name, readFileSync(path.join(output, name))])), { level: 6 }))
console.log('Windows x64 setup, portable app, standalone HTML, licenses, documentation and ZIP written to downloads/.')
