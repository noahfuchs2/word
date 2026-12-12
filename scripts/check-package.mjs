import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { unzipSync } from 'fflate'
import path from 'node:path'
import { NtExecutable, NtExecutableResource } from 'pe-library'
import { Resource } from 'resedit'
const root = path.resolve(import.meta.dirname, '..')
const output = path.join(root, 'downloads')
const zip = unzipSync(readFileSync(path.join(output, 'Vellaro-Windows-x64.zip')))
const expected = ['Vellaro.html', 'Vellaro-Portable-x64.exe', 'Vellaro-Setup-x64.exe', 'SHA256SUMS.txt', 'THIRD_PARTY_NOTICES.txt', 'LIESMICH.md', 'JSON-FORMAT.md', 'TESTPROTOKOLL.md']
assert.deepEqual(Object.keys(zip).sort(), expected.sort(), 'ZIP must contain exactly the declared outputs, never stale files')
for (const file of expected) assert.deepEqual(Buffer.from(zip[file]), readFileSync(path.join(output, file)), `${file}: ZIP differs from build output`)
for (const line of readFileSync(path.join(output, 'SHA256SUMS.txt'), 'utf8').trim().split('\n')) {
  const [hash, file] = line.split('  ')
  assert.equal(createHash('sha256').update(readFileSync(path.join(output, file))).digest('hex'), hash, `${file}: checksum mismatch`)
}
for (const name of ['Vellaro-Portable-x64.exe', 'Vellaro-Setup-x64.exe']) {
  const data = readFileSync(path.join(output, name))
  assert.equal(data.toString('ascii', 0, 2), 'MZ')
  const offset = data.readUInt32LE(0x3c)
  assert.equal(data.toString('ascii', offset, offset + 4), 'PE\0\0')
  assert.equal(data.readUInt16LE(offset + 4), 0x8664, 'Expected Windows x64')
  const resources = NtExecutableResource.from(NtExecutable.from(data))
  const icons = Resource.IconGroupEntry.fromEntries(resources.entries)
  assert.equal(icons.length, 1, 'Expected one Windows application icon group')
  assert.equal(icons[0].id, 1, 'Window IconId must match the resource group')
  assert.equal(icons[0].getIconItemsFromEntries(resources.entries).length, 9, 'Expected icons from 16 to 256 px')
  assert.equal(Resource.VersionInfo.fromEntries(resources.entries).length, 1, 'Expected Windows file version metadata')
}
assert.notEqual(readFileSync(path.join(output, 'Vellaro-Setup-x64.exe')).indexOf(readFileSync(path.join(output, 'Vellaro-Portable-x64.exe'))), -1, 'Setup must contain the resource-stamped portable EXE')
console.log('Package verified: ZIP contents, checksums, documentation, licenses and Windows x64 PE headers.')
