import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

mkdirSync('.cache', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4220 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } })
  page.setDefaultTimeout(45000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  // Keep interception enabled until both held requests have been settled.
  await page.route('**/*', (route) => route.continue())
  const sky = /\/sky-[^/]+\.png$/,
    forest = /\/forest-[^/]+\.webp$/
  let skyRequest, forestRequest
  await page.route(
    sky,
    (r) => {
      skyRequest = r
    },
    { times: 1 },
  )
  await page.route(
    forest,
    (r) => {
      forestRequest = r
    },
    { times: 1 },
  )
  await page.goto(server.resolvedUrls.local[0])
  await page.click('#enter')
  // Two blocked responses must not stop the other seven downloads.
  await page.waitForFunction(() => document.querySelector('#status').textContent.endsWith('7 / 9'))
  await page.screenshot({ path: '.cache/startup.jpg', quality: 93 })
  assert.ok(await page.isDisabled('#enter'))
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector('#status').getBoundingClientRect().bottom <=
        document.querySelector('footer').getBoundingClientRect().top,
    ),
  )
  await skyRequest.abort()
  await page.waitForSelector('#unavailable')
  assert.match(await page.innerText('#reason'), /connection/)
  await page.click('#done')
  await Promise.all([page.waitForResponse(forest), forestRequest.continue()])
  await page.waitForLoadState('networkidle')
  assert.equal(await page.innerText('#status'), '')
  // Hold just one file during the retry to exercise settings before entry.
  await page.route(
    sky,
    (r) => {
      skyRequest = r
    },
    { times: 1 },
  )
  await page.click('#enter')
  await page.waitForFunction(() => document.querySelector('#status').textContent.endsWith('8 / 9'))
  await page.click('[data-show=settings]')
  await page.selectOption('#quality', 'Low')
  await page.check('#metrics')
  await page.click('#done')
  await skyRequest.continue()
  await page.waitForSelector('#walk')
  await page.waitForFunction(() => document.querySelector('#stats').textContent.endsWith('Low'))
  assert.deepEqual(errors, [])
  console.log('Parallel downloads, late responses, retry and quality change passed')
} finally {
  await browser.close()
  server.httpServer.close()
}
