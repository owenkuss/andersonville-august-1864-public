import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('the public preview version and local screenshot links resolve in a fresh checkout', () => {
  const readme = readFileSync('README.md', 'utf8')
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
  assert.ok(readme.includes('Current preview ' + version + '.'))
  const references = new Set(Array.from(readme.matchAll(/\]\((docs\/[^)]+\.jpg)\)/g), (m) => m[1]))
  assert.ok(references.has('docs/stockade-view.jpg'))
  for (const path of references) {
    const data = readFileSync(path)
    assert.equal(data.readUInt16BE(0), 0xffd8, path)
    assert.equal(data.readUInt16BE(data.length - 2), 0xffd9, path)
  }
})
