import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

export function checkGo(binary = process.env.GO_BINARY || 'go', run = (file, args) => execFileSync(file, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })) {
  let output
  try { output = run(binary, ['version']) }
  catch (error) {
    if (error.code === 'ENOENT') throw new Error('Go wurde nicht gefunden. Zum Erzeugen der Windows-EXEs wird Go 1.23 oder neuer benötigt.\nWindows: winget install --id GoLang.Go -e\nAlternativ: https://go.dev/dl/\nDanach PowerShell/Terminal neu öffnen und mit "go version" prüfen.\nBei eigener Installation GO_BINARY auf den vollständigen Pfad zu go.exe setzen.\nNur Browser/HTML: npm run dev oder npm run build (ohne Go).')
    throw new Error(`Go konnte nicht gestartet werden. Bitte "go version" bzw. GO_BINARY prüfen. ${error.message}`)
  }
  const match = String(output).match(/\bgo(\d+)\.(\d+)(?:\.\d+)?\b/)
  if (!match || +match[1] < 1 || (+match[1] === 1 && +match[2] < 23)) throw new Error(`Go 1.23 oder neuer wird benötigt. Gefunden: ${String(output).trim()}`)
  return String(output).trim()
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { console.log(`Build-Voraussetzung erfüllt: ${checkGo()}`) }
  catch (error) { console.error(`\nVellaro: Windows-Paketbau nicht gestartet.\n${error.message}\n`); process.exitCode = 1 }
}
