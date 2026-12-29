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
test('the Pages links and bundled third-party notices are available to all entry points', () => {
  const readme = readFileSync('README.md', 'utf8')
  const base = 'https://owenkuss.github.io/andersonville-august-1864-public/'
  for (const page of ['', 'records.html', 'views.html']) {
    assert.ok(readme.includes('(' + base + page + ')'))
    assert.ok(readFileSync(page || 'index.html', 'utf8').includes('<title>'))
  }
  for (const name of ['Three', 'EB-Garamond', 'Source-Sans-3']) {
    assert.ok(readFileSync('public/licenses/' + name + '.txt', 'utf8').trim().length > 0)
  }
})

test('the lightweight page is independent of scripts and uses eight captioned captures', () => {
  const html = readFileSync('views.html', 'utf8')
  assert.doesNotMatch(html, /<script\b|<canvas\b/i)
  const figures = Array.from(html.matchAll(/<figure id="[a-z-]+">([\s\S]+?)<\/figure>/g), (m) => m[1])
  assert.equal(figures.length, 8)
  const files = new Set()
  for (const block of figures) {
    const src = block.match(/src="(.\/docs\/stockade-[a-z-]+\.jpg)"/)[1]
    assert.match(block, /alt="[^"]+"/)
    assert.match(
      block,
      /<figcaption>[^<]+<a class="source" href="https:\/\/[^"]+">[^<]+<\/a><\/figcaption>/,
    )
    assert.ok(readFileSync(src).length > 0)
    files.add(src)
  }
  assert.equal(files.size, 8)
})
