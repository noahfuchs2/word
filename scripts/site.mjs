import { cpSync, copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { createHash } from 'node:crypto'
const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'site-dist')
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const repository = process.env.GITHUB_REPOSITORY || 'noahfuchs2/word'
if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('Invalid GITHUB_REPOSITORY')
const commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
const date = new Date().toISOString().slice(0, 10)
const files = ['Vellaro-Setup-x64.exe', 'Vellaro-Portable-x64.exe', 'Vellaro.html', 'Vellaro-Windows-x64.zip', 'SHA256SUMS.txt', 'THIRD_PARTY_NOTICES.txt', 'LIESMICH.md', 'JSON-FORMAT.md', 'TESTPROTOKOLL.md']
// Fail before publishing when even one expected download is missing.
for (const file of files) if (!statSync(path.join(root, 'downloads', file)).size) throw new Error(`Empty download: ${file}`)
for (const line of readFileSync(path.join(root, 'downloads/SHA256SUMS.txt'), 'utf8').trim().split('\n')) {
  const [hash, file] = line.split('  ')
  if (!files.includes(file) || createHash('sha256').update(readFileSync(path.join(root, 'downloads', file))).digest('hex') !== hash) throw new Error('Download checksums do not match')
}
rmSync(out, { recursive: true, force: true })
mkdirSync(path.join(out, 'assets'), { recursive: true })
mkdirSync(path.join(out, 'app'), { recursive: true })
mkdirSync(path.join(out, 'downloads'), { recursive: true })
for (const file of files) copyFileSync(path.join(root, 'downloads', file), path.join(out, 'downloads', file))
copyFileSync(path.join(root, 'dist/index.html'), path.join(out, 'app/index.html'))
cpSync(path.join(root, 'website/style.css'), path.join(out, 'style.css'))
const assets = {
  'src/assets/logo.svg': 'logo.svg', 'docs/Vellaro.png': 'editor.png',
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2': 'inter.woff2',
  'node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2': 'serif.woff2',
  'node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-400-italic.woff2': 'serif-italic.woff2',
}
for (const [source, target] of Object.entries(assets)) copyFileSync(path.join(root, source), path.join(out, 'assets', target))
const mb = name => `${(statSync(path.join(root, 'downloads', name)).size / 1048576).toFixed(1).replace('.', ',')} MB`
const replacements = { VERSION: pkg.version, COMMIT: commit, DATE: date, REPO_URL: `https://github.com/${repository}`, SETUP_SIZE: mb(files[0]), PORTABLE_SIZE: mb(files[1]), HTML_SIZE: mb(files[2]) }
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
let html = readFileSync(path.join(root, 'website/index.html'), 'utf8').replace(/\{\{([A-Z_]+)\}\}/g, (_match, key) => {
  if (!(key in replacements)) throw new Error(`Unknown template key ${key}`)
  return escapeHTML(replacements[key])
})
writeFileSync(path.join(out, 'index.html'), html)
writeFileSync(path.join(out, '.nojekyll'), '')
writeFileSync(path.join(out, 'version.json'), JSON.stringify({ version: pkg.version, commit, date, repository }, null, 2) + '\n')
console.log(`Website v${pkg.version} (${commit}) built in site-dist/ with matching app and downloads.`)
