import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { NtExecutable, NtExecutableResource } from 'pe-library'
import { Data, Resource } from 'resedit'

export function windowsIcon(svg) {
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
  const pngs = sizes.map(size => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng())
  const header = Buffer.alloc(6 + sizes.length * 16)
  header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4)
  let offset = header.length
  sizes.forEach((size, i) => {
    const at = 6 + i * 16
    header[at] = size === 256 ? 0 : size; header[at + 1] = header[at]
    header.writeUInt16LE(1, at + 4); header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(pngs[i].length, at + 8); header.writeUInt32LE(offset, at + 12)
    offset += pngs[i].length
  })
  return Buffer.concat([header, ...pngs])
}
export function applyWindowsResources(file, icon, version, setup = false) {
  const exe = NtExecutable.from(readFileSync(file))
  const resources = NtExecutableResource.from(exe)
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries, 1, 1033, Data.IconFile.from(icon).icons.map(item => item.data))
  const info = Resource.VersionInfo.createEmpty()
  const [major, minor, patch] = version.split('-')[0].split('.').map(Number)
  info.setFileVersion(major, minor, patch, 0, 1033); info.setProductVersion(major, minor, patch, 0, 1033)
  info.setStringValues({ lang: 1033, codepage: 1200 }, { FileDescription: setup ? 'Vellaro Setup' : 'Vellaro – Raum für deine Gedanken', ProductName: 'Vellaro', ProductVersion: version, FileVersion: version, OriginalFilename: setup ? 'Vellaro-Setup-x64.exe' : 'Vellaro.exe' })
  info.outputToResourceEntries(resources.entries)
  resources.outputResource(exe)
  // Resource editing happens before checksums and before the portable payload is embedded.
  writeFileSync(file + '.resources', Buffer.from(exe.generate()))
  renameSync(file + '.resources', file)
}
