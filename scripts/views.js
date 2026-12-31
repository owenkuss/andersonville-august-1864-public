import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import pkg from '../package.json' with { type: 'json' }
import { people, present } from '../src/identity.js'
mkdirSync('.cache', { recursive: true })
const live = process.argv.includes('--public')
const server = live ? null : await preview({ preview: { host: '127.0.0.1', port: 4219 } })
const site = live
  ? 'https://owenkuss.github.io/andersonville-august-1864-public/'
  : server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-webgl'] })
try {
  const viewport = { width: 320, height: 568 }
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const requests = []
  page.on('request', (req) => requests.push(req.url()))
  await page.goto(site)
  await page.click('#enter')
  await page.waitForSelector('#unavailable')
  assert.match(await page.innerText('#reason'), /WebGL 2/)
  await page.screenshot({ path: '.cache/views-error.jpg', quality: 90 })
  await page.keyboard.press('Escape')
  assert.ok(await page.isEnabled('#enter'))
  await page.click('#enter')
  await page.click('#unavailable a[href="./views.html"]')
  await page.waitForURL('**/views.html')
  assert.ok(!requests.some((url) => url.includes('/renderer-')))
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport })
  await plain.goto(site)
  await plain.click('noscript a')
  await plain.waitForURL('**/views.html')
  for (const tab of [page, plain]) {
    const imgs = tab.locator('figure img')
    assert.equal(await imgs.count(), 10)
    const sources = await tab
      .locator('figure figcaption .source')
      .evaluateAll((links) => links.map((a) => a.href))
    assert.equal(new Set(sources).size, 10)
    assert.ok(sources.every((href) => href.startsWith('https://')))
    assert.ok(sources[1].endsWith('#Page_31') && sources[3].endsWith('#p288'))
    assert.equal(await tab.locator('figure:has(img):has(figcaption .source)').count(), 10)
    assert.ok(!requests.some((url) => sources.includes(url)))
    for (const img of await imgs.all()) {
      await img.scrollIntoViewIfNeeded()
      await img.evaluate((n) => n.decode())
      assert.equal(await img.evaluate((n) => n.naturalWidth), 1280)
    }
    assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  for (const tab of [page, plain]) {
    await tab.setViewportSize({ width: 940, height: 720 })
    const image = tab.locator('#mending img')
    const width = async () => (await image.boundingBox()).width
    const small = await width()
    await image.click()
    await tab.waitForURL('**/views.html#mending')
    assert.ok((await width()) > small * 1.9)
    await tab.click('#mending .return')
    await tab.waitForURL('**/views.html#grid-mending')
    assert.equal(await width(), small)
  }
  await page.evaluate(() => scrollTo(0, 0))
  await page.screenshot({ path: '.cache/views-gallery.jpg', quality: 90, fullPage: true })
  assert.equal(await plain.locator('.walkHere:visible').count(), 0)
  assert.equal(await page.locator('.walkHere:visible').count(), 10)
  await page.click('#canteen .walkHere')
  await page.waitForSelector('#standardEntry')
  assert.ok(page.url().includes('#view=1,-74.771394,-221.200631,'))
  await page.goBack()
  await page.click('#branch .walkHere')
  await page.waitForSelector('#standardEntry')
  assert.match(await page.innerText('.lead'), /shared viewpoint/)
  assert.ok(page.url().endsWith('#view=1,-104,69,-2.09,-0.18,2.56'))
  await page.goBack()
  await page.click('nav a[href="./records.html"]')
  await page.waitForURL('**/records.html')
  assert.ok(!requests.some((url) => url.endsWith('/andersonville.sqlite')))
  await plain.goto(site + 'records.html')
  const link = plain.getByRole('link', { name: 'Download all records (SQLite)' })
  assert.ok(await link.isVisible())
  assert.equal(await plain.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  const [download] = await Promise.all([plain.waitForEvent('download'), link.click()])
  assert.equal(download.suggestedFilename(), 'andersonville.sqlite')
  const db = new DatabaseSync(await download.path(), { readOnly: true })
  try {
    db.exec('PRAGMA trusted_schema=OFF')
    assert.equal(db.prepare('SELECT version FROM release_info').get().version, pkg.version)
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM person').get().n, people.length)
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM eligible').get().n, present.length)
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
    console.log('Downloaded and verified SQLite', pkg.version)
  } finally {
    db.close()
  }
  assert.deepEqual(errors, [])
  console.log('Passed WebGL unavailable, retry, no JavaScript, images and records link', site)
} finally {
  await browser.close()
  server?.httpServer.close()
}
