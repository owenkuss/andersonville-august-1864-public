import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('.cache', { recursive: true })
const live = process.argv.includes('--public')
const server = live ? null : await preview({ preview: { host: '127.0.0.1', port: 4218 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2.5,
    viewport: { width: 390, height: 844 },
  })
  page.setDefaultTimeout(45000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const capture = (label) => page.screenshot({ path: '.cache/touch-' + label + '.jpg', quality: 93 })
  const input = await page.context().newCDPSession(page)
  const finger = (x, y, id = 1) => ({ x, y, id })
  const gesture = (type, ...touchPoints) => input.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = (selector) => page.locator(selector).tap()
  await page.goto(
    live ? 'https://owenkuss.github.io/andersonville-august-1864-public/' : server.resolvedUrls.local[0],
  )
  await page.setViewportSize({ width: 320, height: 568 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap('#cover [data-show=settings]')
  await page.waitForFunction(
    () => document.querySelector('#bob').selectedOptions[0].textContent === 'Device · Off',
  )
  await capture('settings')
  assert.ok(
    await page.locator('#bob').evaluate((select) => {
      const text = document.createElement('span')
      const style = getComputedStyle(select)
      text.style.font = style.font
      text.style.position = 'absolute'
      text.style.whiteSpace = 'nowrap'
      text.textContent = select.selectedOptions[0].textContent
      document.body.append(text)
      const needed =
        text.getBoundingClientRect().width +
        parseFloat(style.paddingLeft) +
        parseFloat(style.paddingRight) +
        20
      text.remove()
      return needed <= select.clientWidth && select.getBoundingClientRect().right <= innerWidth
    }),
  )
  await tap('#done')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('#enter')
  await page.waitForSelector('#pad')
  const drawingBuffer = () => page.locator('#scene').evaluate((el) => [el.width, el.height])
  assert.deepEqual(await drawingBuffer(), [487, 1055])
  assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
  await gesture('touchStart', finger(180, 360))
  await gesture('touchMove', finger(204, 373))
  await gesture('touchEnd')
  await page.waitForSelector('#identity button')
  assert.match(await page.innerText('#identity'), /Chadwick/)
  await capture('identity')
  const inspect = await page.locator('#identity button').boundingBox()
  await gesture('touchStart', finger(inspect.x + 25, inspect.y + 20))
  await gesture('touchMove', finger(inspect.x + 75, inspect.y + 20))
  await gesture('touchEnd')
  assert.ok(!(await page.isVisible('#record')))
  await tap('#identity button')
  await page.waitForSelector('#record')
  assert.ok(!(await page.isVisible('#pad')))
  assert.match(await page.innerText('#record'), /1831-08-22/)
  await tap('#done')
  const plan = async () => {
    await tap('#pauseTouch')
    await tap('#paused [data-show=plan]')
    assert.match(
      await page.innerText('#distance'),
      /Straight ahead|Directly behind you|° to your (right|left)/,
    )
    assert.ok(await page.locator('#distance').evaluate((el) => el.scrollWidth <= el.clientWidth))
    const pos = await page.getAttribute('[data-marker]', 'transform')
    await tap('#done')
    await tap('#done')
    return pos.match(/-?[\d.]+/g).map(Number)
  }
  const before = await plan()
  const pad = await page.locator('#pad').boundingBox()
  const step = finger(pad.x + pad.width / 2, pad.y + 8)
  await gesture('touchStart', step)
  await gesture('touchStart', step, finger(220, 350, 2))
  await gesture('touchMove', step, finger(170, 350, 2))
  await page.waitForTimeout(700)
  await gesture('touchCancel')
  await page.waitForTimeout(800)
  const after = await plan()
  assert.ok(Math.hypot(before[0] - after[0], before[1] - after[1]) > 0.28)
  assert.notEqual(after[2], before[2])
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(430)
  await capture('landscape')
  await tap('#pauseTouch')
  await tap('#paused [data-show=settings]')
  await page.selectOption('#quality', 'High')
  assert.deepEqual(await drawingBuffer(), [1688, 780])
  await page.selectOption('#quality', 'Low')
  assert.deepEqual(await drawingBuffer(), [633, 292])
  await page.selectOption('#quality', 'Auto')
  assert.deepEqual(await drawingBuffer(), [1055, 487])
  await tap('#done')
  await tap('#done')
  assert.deepEqual(await plan(), after)
  const site = new URL('./', page.url()).href
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(site + '?near=goss-wl')
  await page.waitForSelector('#standardEntry')
  assert.match(await page.innerText('.lead'), /Goss.*Presence inferred/)
  await capture('entry')
  await tap('#standardEntry')
  await page.waitForURL(site)
  assert.equal(await page.locator('#standardEntry').count(), 0)
  await page.goto(site + '?near=goss-wl')
  await tap('#enter')
  await page.waitForSelector('#identity button')
  assert.match(await page.innerText('#identity'), /Goss/)
  await tap('#identity button')
  await page.waitForSelector('#record')
  assert.match(await page.innerText('#heading'), /Goss/)
  assert.deepEqual(errors, [])
  console.log(
    'Touch inspection, walking, simultaneous look, cancellation and pause passed',
    before,
    after,
  )
} finally {
  await browser.close()
  server?.httpServer.close()
}
