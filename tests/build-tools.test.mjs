import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkGo } from '../scripts/check-go.mjs'

test('missing Go reports actionable Windows setup instead of a raw spawn error', () => {
  assert.throws(() => checkGo('missing-go', () => { throw Object.assign(new Error('spawnSync go ENOENT'), { code: 'ENOENT' }) }), /winget install --id GoLang.Go/)
})
test('unsupported or malformed Go version is rejected', () => {
  for (const version of ['go version go1.22.12 windows/amd64', 'unexpected output']) assert.throws(() => checkGo('go', () => version), /1.23 oder neuer/)
})
test('supported Go versions and executable paths with spaces work', () => {
  const binary = 'C:\\Program Files\\Go\\bin\\go.exe'
  for (const version of ['go version go1.23.0 windows/amd64', 'go version go1.26.4 linux/amd64']) {
    assert.equal(checkGo(binary, (file, args) => { assert.equal(file, binary); assert.deepEqual(args, ['version']); return version }), version)
  }
})
test('other Go execution errors are not mistaken for missing Go', () => {
  assert.throws(() => checkGo('go', () => { throw Object.assign(new Error('access denied'), { code: 'EACCES' }) }), /access denied/)
})
