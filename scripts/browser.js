import { people, present } from '../src/identity.js'
import { reviewedWitnesses } from '../src/trial.js'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('.cache', { recursive: true })
const live = process.argv.includes('--public')
const server = live ? null : await preview({ preview: { host: '127.0.0.1', port: 4213 } })
const site = live
  ? 'https://owenkuss.github.io/andersonville-august-1864-public/'
  : server.resolvedUrls.local[0]
const channel = process.argv[2] || 'chrome'
const browser = await chromium.launch({ channel, headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(45000)
const failures = []
page.on('pageerror', (e) => {
  console.error(e)
  failures.push(e.message)
})
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) console.log(m.type(), m.text().slice(0, 1800))
  if (m.type() === 'error') failures.push(m.text())
})
const snap = (name) =>
  page.screenshot({
    path: (live ? '.cache/pages-' : '.cache/') + channel + '-' + name + '.jpg',
    quality: 91,
  })
const press = (key) => page.keyboard.press(key)
try {
  await page.addInitScript(() => {
    if (!localStorage.getItem('camp-settings'))
      localStorage.setItem('camp-settings', JSON.stringify({ quality: 'obsolete' }))
    const Native = window.AudioContext
    window.AudioContext = class extends Native {
      constructor() {
        super()
        window.sound = this
      }
    }
  })
  const response = await page.goto(site)
  assert.ok(response.ok(), site + ' returned ' + response.status())
  await page.evaluate(() => document.fonts.ready)
  await snap('cover')
  await page.locator('.date').press('Enter')
  assert.equal(await page.innerText('#heading'), 'Why August 17?')
  assert.ok(await page.isVisible('#evidence'))
  const links = await page.locator('#evidence a').evaluateAll((nodes) => nodes.map((n) => n.href))
  assert.equal(links.length, 6)
  assert.ok(
    links[0].endsWith('#page=4') &&
      links[1].endsWith('#Page_92') &&
      links[2].endsWith('Shatzel_CWDiary.pdf#page=45') &&
      links[3].endsWith('mss5241_01_001_089/?sp=48') &&
      links[4].includes('2017650849') &&
      links[5].endsWith('#page=3'),
  )
  await snap('evidence')
  await press('Escape')
  assert.equal(await page.locator('.date:focus').count(), 1)
  await page.click('.mute')
  assert.equal(await page.getAttribute('.mute', 'aria-label'), 'Enable audio')
  await page.click('[data-show=settings]')
  assert.equal(await page.innerText('#volumeValue'), 'Muted · 45%')
  assert.equal(await page.getAttribute('#volume', 'aria-valuetext'), 'Muted, set to 45%')
  await press('Escape')
  await press('m')
  assert.equal(await page.getAttribute('.mute', 'aria-label'), 'Mute audio')
  await press('f')
  await page.waitForFunction(() => !!document.fullscreenElement)
  await press('f')
  await page.waitForFunction(() => !document.fullscreenElement)
  await page.click('[data-show=help]')
  await press('Escape')
  await page.click('[data-show=settings]')
  assert.equal(await page.inputValue('#quality'), 'Auto')
  assert.ok(await page.locator('#quality').evaluate((n) => n === document.activeElement))
  const look = page.getByRole('slider', { name: 'Look sensitivity', exact: true })
  await look.press('ArrowRight')
  assert.equal(await page.innerText('#sensitivityValue'), '77')
  await look.press('ArrowLeft')
  const level = page.getByRole('slider', { name: 'Ambient volume', exact: true })
  await level.press('Home')
  assert.equal(await page.innerText('#volumeValue'), 'Off')
  assert.equal(await page.getAttribute('.mute', 'aria-label'), 'Enable audio')
  await level.press('ArrowRight')
  assert.equal(await page.innerText('#volumeValue'), '1%')
  assert.equal(await level.getAttribute('aria-valuetext'), '1%')
  await level.press('Home')
  await press('Escape')
  await page.click('.mute')
  await page.click('[data-show=settings]')
  assert.equal(await page.innerText('#volumeValue'), '45%')
  await page.focus('#turn')
  await press('ArrowRight')
  assert.equal(await page.inputValue('#turn'), '75')
  assert.equal(await page.getAttribute('#turn', 'aria-valuetext'), '75 degrees per second')
  await snap('settings')
  await press('ArrowLeft')
  await page.check('#metrics')
  await page.selectOption(
    '#quality',
    process.argv[3] && process.argv[3] !== '--public' ? process.argv[3] : 'Balanced',
  )
  await page.click('#done')
  await page.click('#enter')
  await page.waitForSelector('#walk')
  await page.waitForFunction(() => document.querySelector('#stats').textContent.length)
  await snap('scene')
  console.log(
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return [
        gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
        ),
        document.querySelector('#stats').textContent,
        document.pointerLockElement?.id,
      ]
    }),
  )
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now(),
          times = (window.samples = [])
        let previous = start
        function next(now) {
          times.push(now - previous)
          previous = now
          if (now - start < 3500) requestAnimationFrame(next)
          else resolve()
        }
        requestAnimationFrame(next)
      }),
  )
  console.log(
    'timings',
    await page.evaluate(() => {
      const times = window.samples.slice(1).sort((a, b) => a - b)
      return {
        frames: times.length,
        median: times[Math.floor(times.length / 2)],
        p95: times[Math.floor(times.length * 0.95)],
        stats: document.querySelector('#stats').textContent,
      }
    }),
  )
  const aim = async (movementX, movementY) =>
    page.evaluate(
      ([movementX, movementY]) => {
        document.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY }))
      },
      [movementX, movementY],
    )
  assert.equal(await page.evaluate(() => window.sound.state), 'running')
  await aim(71, 39)
  await page.waitForTimeout(480)
  await snap('profile')
  await page.waitForSelector('#identity', { timeout: 4000 })
  assert.match(await page.innerText('#identity'), /Chadwick/)
  await press('e')
  await page.waitForSelector('#record')
  assert.match(await page.innerText('#record'), /1831-08-22/)
  await snap('record')
  const target = page.locator('#record a[href*="records.html#profile="]')
  assert.equal(await target.getAttribute('target'), '_blank')
  const [biography] = await Promise.all([page.waitForEvent('popup'), target.click()])
  await biography.waitForSelector('#profiles details[open]')
  assert.equal(await biography.locator('#profiles summary').count(), 1)
  assert.match(await biography.innerText('#profiles'), /Chadwick/)
  assert.equal(await biography.inputValue('#query'), 'Ransom Augustus Chadwick')
  await biography.reload()
  await biography.waitForSelector('#profiles details[open]')
  await biography.close()
  await page.bringToFront()
  assert.ok(await page.isVisible('#record'))
  // Exercise an actual WebGL loss while reading, then while moving.
  const lose = async (restore = true) => {
    const available = await page.evaluate(() => {
      const ext = document
        .querySelector('#scene')
        .getContext('webgl2')
        .getExtension('WEBGL_lose_context')
      if (!ext) return false
      window.restoreGL = () => ext.restoreContext()
      ext.loseContext()
      return true
    })
    assert.ok(available, 'WebGL test extension unavailable')
    await page.waitForSelector('#recovery[open]')
    await press('Escape')
    assert.ok(await page.isVisible('#recovery'))
    if (!restore) return
    await page.evaluate(() => window.restoreGL())
    await page.waitForSelector('#recovery', { state: 'hidden' })
  }
  await lose()
  assert.match(await page.innerText('#record'), /1831-08-22/)
  const w = await page.locator('#scene').evaluate((el) => el.width)
  await page.setViewportSize({ width: 1152, height: 648 })
  await page.waitForFunction((old) => document.querySelector('#scene').width < old, w)
  await snap('restored')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#done')
  await page.waitForTimeout(1250)
  if (!(await page.evaluate(() => !!document.pointerLockElement))) {
    await page.mouse.move(400, 300)
    await page.mouse.down()
  }
  await aim(-71, -39)
  await page.waitForSelector('#identity', { state: 'hidden', timeout: 3500 })
  await page.keyboard.down('w')
  await page.waitForTimeout(900)
  await page.keyboard.up('w')
  await page.waitForTimeout(350)
  await snap('near')
  await lose()
  assert.ok(await page.isVisible('#paused'))
  assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
  await page.click('#done')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'scene')
  await press('p')
  await page.waitForSelector('#paused')
  await page.click('#paused [data-show=evidence]')
  await page.waitForSelector('#evidence')
  await press('Escape')
  await page.waitForSelector('#paused [data-show=evidence]:focus')
  await page.click('#paused [data-show=plan]')
  await page.waitForSelector('#plan [data-marker]')
  assert.ok(await page.locator('#heading').evaluate((n) => n === document.activeElement))
  assert.match(await page.innerText('#bearing'), /180° from north/)
  await snap('plan')
  assert.match(await page.innerText('#distance'), /180° from north · Straight ahead/)
  const marker = await page.getAttribute('[data-marker]', 'transform')
  for (const label of [
    'Providence Spring',
    'North gate',
    'South gate',
    'Nearest deadline rail',
    'Nearest guard post',
    'Open well',
    'Covered well',
  ]) {
    await page.selectOption('#place', { label })
    assert.ok((await page.innerText('#account')).length > 40)
    assert.match(await page.getAttribute('#landmarkSource', 'href'), /^https:\/\//)
    const rail = label === 'Nearest deadline rail'
    if (rail) assert.match(await page.innerText('#distance'), /270° from north · 90° to your right/)
    const expected = rail
      ? 'https://www.loc.gov/item/2013645525/'
      : label.endsWith(' gate')
        ? 'https://www.loc.gov/pictures/item/2017650850/'
        : null
    assert.equal(await page.isVisible('#comparison a'), Boolean(expected))
    assert.equal(await page.getAttribute('#comparison a', 'href'), expected)
    if (expected)
      assert.match(await page.innerText('#comparison p'), rail ? /later print/ : /north or south/)
    assert.equal(await page.getAttribute('[data-marker]', 'transform'), marker)
  }
  assert.equal(await page.locator('[data-well]').count(), 2)
  for (const [index, label] of ['Covered well', 'Open well'].entries()) {
    await page.selectOption('#place', { label })
    for (const attr of ['cx', 'cy'])
      assert.equal(
        await page.getAttribute('[data-landmark]', attr),
        await page.locator('[data-well]').nth(index).getAttribute(attr),
      )
  }
  await snap('plan-well')
  await page.selectOption('#place', { label: 'Providence Spring' })
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.locator('#plan').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await snap('plan-phone')
  await page.selectOption('#place', { label: 'North gate' })
  assert.ok(await page.locator('#plan').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await snap('plan-gate-phone')
  await page.selectOption('#place', { label: 'Providence Spring' })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.focus('#place')
  await press('ArrowDown')
  assert.match(await page.innerText('#estimate'), /northern approach/)
  await page.click('#done')
  await page.waitForSelector('#paused')
  assert.ok(await page.locator('#paused [data-show=plan]').evaluate((n) => n === document.activeElement))
  await page.click('#paused [data-show=settings]')
  assert.equal(await page.inputValue('#turn'), '74')
  await page.selectOption('#quality', 'Auto')
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('camp-settings')).quality),
    'Auto',
  )
  await page.selectOption('#quality', 'Low')
  assert.equal(await page.inputValue('#bob'), 'device')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(
    () => document.querySelector('#bob').selectedOptions[0].textContent === 'Device · Off',
  )
  await page.selectOption('#bob', 'off')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForFunction(
    () => document.querySelector('#bob').options[0].textContent === 'Device · On',
  )
  assert.equal(await page.inputValue('#bob'), 'off')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('camp-settings')).bob), 'off')
  await page.click('#done')
  await page.waitForSelector('#paused')
  await page.click('#done')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(740)
  await page.keyboard.up('ArrowRight')
  await snap('wall')
  await press('p')
  await page.click('#leave')
  await page.waitForSelector('#cover')
  for (const [width, height, name] of [
    [624, 607, 'panel'],
    [320, 568, 'small'],
    [390, 844, 'phone'],
  ]) {
    await page.setViewportSize({ width, height })
    await snap(name)
    const bounds = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll('#cover h1,.intro .actions button,footer a,footer button,.advisory'),
        (el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect()
          return [left, right, top, bottom, el.textContent.trim().slice(0, 10)]
        },
      ),
    )
    for (const [left, right, top, bottom, what] of bounds) {
      assert.ok(
        left >= 0 && right <= width && top >= 0 && bottom <= height,
        JSON.stringify({ width, height, left, right, top, bottom, what }),
      )
    }
  }
  await page.click('.recordsLink')
  await page.waitForSelector('#profiles summary')
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('10,707'))
  assert.equal(await page.locator('#profiles summary').count(), people.length)
  await page.selectOption('#scope', 'trial')
  await page.selectOption('#witness', 'reviewed')
  assert.ok(
    (await page.innerText('#status')).includes(
      'of ' + reviewedWitnesses.size + ' trial references with biographies',
    ),
  )
  await page.fill('#query', 'Case')
  await page.press('#query', 'Enter')
  assert.equal(await page.locator('a.trialProfile[href="#profile=case-jw"]').count(), 1)
  await page.selectOption('#witness', 'walk')
  assert.equal(await page.locator('#trial li').count(), 0)
  assert.match(await page.innerText('#status'), /Try All references/)
  await page.fill('#query', '')
  await page.press('#query', 'Enter')
  await page.reload()
  await page.waitForSelector('#trial li')
  assert.equal(await page.inputValue('#witness'), 'walk')
  const moreTrial = page.getByRole('button', { name: /more from Wirz trial/ })
  if (await moreTrial.count()) await moreTrial.click()
  const expected = [...reviewedWitnesses.values()]
    .filter((id) => present.some((p) => p.id === id))
    .map((id) => '#profile=' + id)
    .sort()
  assert.deepEqual(
    (await page.locator('.trialProfile').evaluateAll((nodes) => nodes.map((a) => a.hash))).sort(),
    expected,
  )
  assert.ok(expected.includes('#profile=pond-ls'))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.selectOption('#witness', 'other')
  assert.match(await page.innerText('#status'), /of 72 trial references without a prisoner biography/)
  assert.equal(await page.locator('#trial .trialProfile').count(), 0)
  assert.match(await page.innerText('#trial'), /Annapolis/)
  await page.selectOption('#witness', '')
  assert.equal(await page.locator('#trial li').count(), 25)
  await page.getByRole('button', { name: /Show 25 more from Wirz trial/ }).press('Enter')
  assert.equal(await page.locator('#trial li').count(), 50)
  assert.ok(await page.locator('#trial li:nth-child(26):focus').count())
  assert.equal(await page.locator('#sources button').count(), 0)
  assert.equal(await page.locator('#profiles summary').count(), 0)
  await page.getByRole('button', { name: '233', exact: true }).click()
  assert.equal(await page.inputValue('#query'), '233')
  await page.reload()
  await page.waitForSelector('#trial li')
  assert.equal(await page.inputValue('#scope'), 'trial')
  assert.equal(await page.locator('#trial li').count(), 2)
  assert.equal(await page.locator('#trial li a[href$="#page=271"]').count(), 1)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await snap('trial')
  await page.fill('#query', 'Charles Smith')
  await press('Enter')
  assert.match(await page.innerText('#trial'), /36-371/)
  assert.equal(await page.locator('#trial li a[href$="#page=407"]').count(), 1)
  await page.click('#trial .trialProfile')
  await page.waitForSelector('#profiles details[open] .witnessLink')
  assert.match(page.url(), /#profile=smith-ce$/)
  assert.equal(await page.isVisible('#trialPicker'), false)
  assert.equal(await page.inputValue('#scope'), 'all')
  await page.click('#profiles .witnessLink')
  await page.waitForSelector('#trial .trialProfile')
  assert.ok(await page.isVisible('#trialPicker'))
  assert.equal(await page.inputValue('#query'), 'Smith, Charles E.')
  await page.waitForSelector('#trial [aria-current]:focus')
  assert.match(page.url(), /#trialRow=97$/)
  assert.equal(await page.locator('#trial li').count(), 5)
  assert.equal(
    await page.getAttribute('#trial [aria-current] .trialProfile', 'href'),
    '#profile=smith-ce',
  )
  await page.click('#trial [href="#trialRow=96"]')
  await page.waitForSelector('#trial [aria-current]:has-text("NPS row 96")')
  await page.goBack()
  await page.waitForSelector('#trial [aria-current]:has-text("NPS row 97")')
  await page.reload()
  await page.waitForSelector('#trial [aria-current]:focus')
  assert.equal(await page.inputValue('#query'), 'Smith, Charles E.')
  await page.goto(site + 'records.html#profile=crandall-ww')
  await page.waitForSelector('#profiles .witnessLink')
  assert.deepEqual(await page.locator('.witnessLink').evaluateAll((links) => links.map((a) => a.hash)), [
    '#trialRow=64',
    '#trialRow=113',
  ])
  await page.goto(site + 'records.html#trialRow=93')
  await page.waitForSelector('#trial [aria-current]:has-text("NPS row 93")')
  assert.equal(await page.locator('#trial [aria-current] .trialProfile').count(), 0)
  await page.goto(site + 'records.html#trialRow=050')
  await page.waitForSelector('#status:has-text("does not match an NPS witness index row")')
  assert.equal(await page.locator('#trial li').count(), 0)
  await page.fill('#query', 'Charles Williams')
  await press('Enter')
  assert.match(await page.innerText('#trial'), /New Jersey/)
  assert.equal(await page.getAttribute('#trial .trialProfile', 'href'), '#profile=williams-ct')
  await page.click('[type=reset]')
  assert.equal(await page.locator('#trial li').count(), 0)
  assert.equal(await page.inputValue('#scope'), 'all')
  await page.selectOption('#scope', 'sections')
  await page.selectOption('#section', 'UNITED STATES NAVY')
  assert.match(await page.innerText('#status'), /99 of 99/)
  await snap('navy')
  await page.locator('#ransom li button').first().click()
  assert.equal(await page.inputValue('#scope'), 'all')
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#scope').value === 'sections')
  await page.reload()
  await page.waitForSelector('#ransom li')
  assert.equal(await page.inputValue('#section'), 'UNITED STATES NAVY')
  assert.equal(await page.locator('#ransom li').count(), 25)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.selectOption('#scope', 'walk')
  assert.equal(await page.locator('#profiles summary').count(), present.length)
  await page.fill('#query', 'Thomas Hall')
  await press('Enter')
  await page.click('#profiles summary')
  assert.match(await page.innerText('#profiles'), /1864-03-02/)
  assert.match(await page.innerText('#profiles'), /1864-09-08/)
  await page.click('#profiles .profileLink')
  await page.waitForFunction(
    () => location.hash === '#profile=hall-t' && document.querySelector('#scope').value === 'all',
  )
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#scope').value === 'walk')
  assert.equal(await page.inputValue('#query'), 'Thomas Hall')
  await page.fill('#query', 'Hawkins, Isaac')
  await press('Enter')
  assert.equal(await page.locator('#profiles summary').count(), 0)
  await page.selectOption('#scope', 'detail')
  assert.equal(await page.locator('#profiles summary').count(), 1)
  assert.match(await page.innerText('#profiles'), /Isaac S. Hawkins/)
  await page.click('#profiles summary')
  assert.match(await page.innerText('#profiles'), /cemetery work/)
  await page.fill('#query', 'Henry Lull')
  await page.selectOption('#scope', 'walk')
  assert.match(await page.innerText('#profiles'), /Henry C. Lull/)
  assert.equal(await page.locator('#ransom li').count(), 0)
  await snap('walk-profiles')
  await page.fill('#query', '')
  await page.selectOption('#scope', 'units')
  await page.selectOption('#unit', '1st Vermont Cavalry')
  assert.equal(await page.locator('#profiles summary').count(), 2)
  await page.fill('#query', 'Shatzel')
  await press('Enter')
  await page.reload()
  assert.equal(await page.inputValue('#unit'), '1st Vermont Cavalry')
  assert.equal(await page.locator('#profiles summary').count(), 1)
  await page.click('#profiles summary')
  await page.click('#profiles .profileLink')
  await page.waitForSelector('#profiles .unitGroup')
  await page.click('#profiles .unitGroup')
  await page.waitForSelector('#unitPicker')
  assert.equal(await page.locator('#profiles summary').count(), 2)
  await snap('units')
  await page.selectOption('#unit', 'unknown')
  assert.equal(await page.locator('#profiles summary').count(), 10)
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#unit').value === '1st Vermont Cavalry')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.selectOption('#scope', 'entry')
  assert.equal(await page.locator('#profiles summary').count(), 4)
  assert.match(await page.innerText('#profiles'), /Albert Harry Shatzel/)
  assert.match(await page.innerText('#profiles'), /Samuel J. Gibson/)
  await page.locator('#profiles summary').filter({ hasText: 'Shatzel' }).click()
  await page.click('#profiles .rationGroup')
  // Native fragment navigation updates the URL before the hashchange
  // handler has replaced the previous four dated biographies.
  await page.waitForURL(/#scope=rations$/)
  await page.waitForFunction(() => document.querySelector('#scope').value === 'rations')
  assert.equal(await page.locator('#profiles summary').count(), 5)
  assert.match(await page.innerText('#status'), /5 of 5 profiles/)
  assert.match(await page.innerText('#profiles'), /Truman C. Naramore/)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'status')
  const first = await page.locator('#profiles summary').first().boundingBox()
  assert.ok(first.y >= 0 && first.y + first.height < page.viewportSize().height)
  await snap('rations')
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#scope').value === 'entry')
  assert.equal(await page.locator('#profiles summary').count(), 4)
  await page.goForward()
  await page.waitForFunction(() => document.querySelector('#scope').value === 'rations')
  assert.equal(await page.locator('#profiles summary').count(), 5)
  await page.fill('#query', 'Badger')
  await press('Enter')
  assert.equal(await page.locator('#profiles summary').count(), 1)
  await page.click('#profiles summary')
  assert.match(await page.innerText('#profiles'), /October 25/)
  await page.fill('#query', '')
  await page.selectOption('#scope', 'detail')
  await page.fill('#query', 'Lewis Dyer')
  await press('Enter')
  await page.click('#profiles summary')
  assert.match(await page.innerText('#profiles'), /February|1865-02-02/)
  assert.match(await page.innerText('#profiles'), /12th USCT/)
  assert.equal(await page.locator('#profiles a[href$="#page=446"]').count(), 1)
  await page.fill('#query', 'Mardix')
  await press('Enter')
  assert.equal(await page.locator('#profiles summary').count(), 1)
  assert.match(await page.innerText('#profiles summary'), /Frank Maddox/)
  assert.match(await page.innerText('#profiles summary small'), /Frank Mardix/)
  await page.click('#profiles summary')
  assert.match(
    await page.getByRole('link', { name: /Name in source · Frank Mardix/ }).getAttribute('href'),
    /#page=42$/,
  )
  await snap('variant')
  await page.fill('#query', 'Kellogg')
  await press('Enter')
  await page.reload()
  await page.waitForSelector('#profiles summary')
  assert.equal(await page.inputValue('#scope'), 'detail')
  assert.equal(await page.locator('#profiles summary').count(), 1)
  assert.match(await page.innerText('#profiles'), /Edward S. Kellogg/)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await snap('hospital')
  await page.selectOption('#scope', 'interval')
  assert.equal(await page.locator('#profiles summary').count(), 2)
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#scope').value === 'detail')
  await page.fill('#query', '')
  await page.selectOption('#scope', 'escape')
  assert.equal(await page.locator('#profiles summary').count(), 32)
  await page.selectOption('#scope', 'august')
  assert.match(
    await page.innerText('#status'),
    /110 register entries marked Aug 17 · 104 with no year mark/,
  )
  await page.selectOption('#day', '15')
  await page.reload()
  await page.waitForSelector('#ransom li')
  assert.match(await page.innerText('#status'), /122 register entries marked Aug 15/)
  await page.selectOption('#day', '17')
  await page.fill('#query', 'Frisbie')
  await press('Enter')
  assert.match(await page.innerText('#ransom'), /Year blank/)
  assert.match(await page.getAttribute('#ransom li a[target]', 'href'), /#Page_194$/)
  await page.click('#ransom li button')
  await page.waitForSelector('#dayPicker', { state: 'hidden' })
  assert.equal(await page.inputValue('#query'), '#5913')
  await page.goBack()
  await page.waitForSelector('#dayPicker')
  assert.equal(await page.inputValue('#day'), '17')
  assert.equal(await page.inputValue('#query'), 'Frisbie')
  await snap('august')
  await page.fill('#query', 'Everett')
  await page.selectOption('#day', '30')
  await page.click('a[href="#row=12291"]')
  await page.waitForSelector('#ransom [aria-current]:focus')
  await page.reload()
  await page.waitForSelector('#ransom [aria-current]:focus')
  assert.equal(await page.locator('#ransom li').count(), 5)
  assert.match(await page.innerText('#ransom [aria-current]'), /Grave unknown/)
  assert.match(await page.getAttribute('#ransom [aria-current] a', 'href'), /#Page_285$/)
  await snap('register-row')
  await page.goBack()
  await page.waitForSelector('#dayPicker')
  assert.equal(await page.inputValue('#day'), '30')
  await page.fill('#query', '')
  await page.selectOption('#scope', 'escape')
  await page.fill('#query', 'Head Adam')
  await press('Enter')
  await page.click('#profiles summary')
  assert.match(await page.innerText('#profiles'), /Outside the date/)
  assert.match(await page.innerText('#profiles'), /Departed 1864-07-12/)
  assert.match(await page.innerText('#profiles'), /August 24, 1864/)
  assert.match(await page.getAttribute('#profiles a', 'href'), /escapefromandersonville.htm$/)
  await page.click('[data-term="Gibson"]')
  assert.equal(await page.locator('#profiles summary').count(), 2)
  await page.locator('#profiles summary').first().click()
  await snap('records-phone')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.fill('#query', 'John Baty')
  await press('Enter')
  assert.match(await page.innerText('#ransom'), /Baty John/)
  await page.fill('#query', '#3664')
  await press('Enter')
  assert.match(await page.innerText('#ransom'), /Baty John/)
  assert.match(await page.innerText('#status'), /1 Ransom entry · 1 Atwater reading/)
  assert.match(await page.getAttribute('#atwater li a', 'href'), /sp=17$/)
  await page.setViewportSize({ width: 1280, height: 870 })
  await snap('register')
  assert.match(page.url(), /#q=%233664$/)
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#query').value === 'John Baty')
  await page.goForward()
  await page.waitForFunction(() => document.querySelector('#query').value === '#3664')
  assert.match(await page.innerText('#status'), /1 Ransom entry/)
  await page.click('a[href="#ocr=17-43"]')
  await page.waitForSelector('#atwater [aria-current]')
  await page.reload()
  await page.waitForSelector('#atwater [aria-current]')
  assert.equal(await page.locator('#atwater li').count(), 5)
  assert.match(await page.innerText('#atwater [aria-current]'), /Baty, John/)
  assert.match(await page.innerText('#status'), /Scan 17 · OCR line 43/)
  assert.ok(await page.locator('#atwater [aria-current]').evaluate((n) => n === document.activeElement))
  await snap('atwater-context')
  await page.goBack()
  await page.waitForFunction(() => document.querySelector('#query').value === '#3664')
  await page.fill('#query', 'Smith')
  await press('Enter')
  assert.equal(await page.locator('#ransom li').count(), 25)
  const smithUrl = page.url()
  for (const id of ['atwater', 'ransom']) {
    await page.locator('#sources [aria-controls=' + id + ']').press('Enter', { timeout: 5000 })
    assert.equal(await page.locator('#' + id + ' h2:focus').count(), 1)
    assert.equal(page.url(), smithUrl)
  }
  await page.click('#ransom > button')
  assert.equal(await page.locator('#ransom li').count(), 50)
  const reading = page.locator('#ransom li').nth(32).locator('button')
  const grave = await reading.innerText()
  await reading.press('Enter')
  assert.match(await page.inputValue('#query'), /^#\d+/)
  assert.equal(await page.inputValue('#query'), grave)
  await page.goBack()
  await page.waitForSelector('#ransom li:nth-child(33) button:focus', { timeout: 5000 })
  assert.equal(page.url(), smithUrl)
  assert.equal(await page.locator('#ransom li').count(), 50)
  assert.equal(await reading.innerText(), grave)
  await page.goForward()
  await page.waitForFunction((grave) => document.querySelector('#query').value === grave, grave)
  await page.fill('#query', '#abc')
  await press('Enter')
  assert.equal(await page.locator('#sources button').count(), 0)
  assert.match(await page.innerText('#status'), /Use a surname/)
  await page.click('[type=reset]')
  assert.ok((await page.locator('#profiles summary').count()) > 10)
  await page.selectOption('#scope', 'compare')
  await page.waitForSelector('#comparisons li')
  assert.match(await page.innerText('#status'), /1,128 grave numbers/)
  await page.selectOption('#comparison', 'both')
  await page.fill('#query', '#3664')
  await press('Enter')
  await page.reload()
  await page.waitForSelector('#comparisons li')
  assert.equal(await page.locator('#comparisons li').count(), 1)
  assert.match(await page.innerText('#comparisons'), /Baty John/)
  assert.equal(await page.locator('#comparisons li a').count(), 2)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const layout = async () =>
    page.locator('.readings > div').evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().x))
  const desktop = await layout()
  assert.ok(desktop[1] > desktop[0])
  await page.locator('.readings').scrollIntoViewIfNeeded()
  await snap('comparison')
  await page.setViewportSize({ width: 320, height: 640 })
  const phone = await layout()
  assert.equal(phone[0], phone[1])
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#comparisons li button')
  await page.waitForSelector('#atwater li')
  await page.goBack()
  await page.waitForSelector('#comparisons li button:focus')
  await page.click('[type=reset]')
  // A partial data transfer cannot turn a missing list into zero matches.
  const partial = '**/assets/atwater-*.tsv'
  await page.route(partial, (route) => route.fulfill({ status: 200, body: 'scan\\tline\\n17\\t1' }))
  await page.reload()
  await page.waitForSelector('#retry')
  assert.equal(await page.locator('#profiles summary').count(), people.length)
  await page.fill('#query', '#3664')
  await press('Enter')
  assert.match(await page.innerText('#ransom'), /Baty John/)
  assert.match(await page.innerText('#status'), /Atwater unavailable/)
  await page.selectOption('#scope', 'compare')
  assert.equal(await page.locator('#comparisons li').count(), 0)
  assert.match(await page.innerText('#status'), /needs both lists/)
  await page.selectOption('#scope', 'all')
  await page.unroute(partial)
  await page.click('#retry')
  await page.waitForSelector('#atwater li')
  assert.ok(await page.isHidden('#notice'))
  assert.equal(await page.inputValue('#query'), '#3664')
  await page.click('nav a:last-child')
  await page.waitForSelector('#cover')
  await page.goto(site + 'records.html#scope=walk')
  await page.waitForSelector('#profiles details')
  assert.equal(await page.locator('.entryView').count(), present.length)
  await page.goto(site + 'records.html#profile=shatzel-ah')
  await page.click('.entryView')
  await page.waitForSelector('#cover')
  assert.match(await page.innerText('.lead'), /Shatzel.*Dated entry/)
  assert.equal(await page.inputValue('#bob'), 'off')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#enter')
  await page.waitForSelector('#identity')
  assert.match(await page.innerText('#identity'), /Shatzel/)
  await press('e')
  await page.waitForSelector('#record')
  assert.match(await page.innerText('#heading'), /Shatzel/)
  await page.click('#done')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(435)
  await page.keyboard.up('ArrowLeft')
  const recoveryMarker = async () => {
    await press('p')
    await page.click('#paused [data-show=plan]')
    return page.getAttribute('[data-marker]', 'transform')
  }
  const beforeLoss = await recoveryMarker()
  const shared = await page.locator('#viewLink').evaluate((a) => a.href)
  assert.ok(!shared.includes('near=') && shared.includes('#view=1,'))
  await lose(false)
  await page.click('#reloadWalk')
  await page.getByRole('button', { name: 'Resume walk' }).waitFor()
  await page.click('#enter')
  await page.waitForSelector('#walk')
  assert.equal(await recoveryMarker(), beforeLoss)
  assert.equal(await page.evaluate(() => history.state?.walkRecovery), null)
  await page.goto(shared)
  await page.waitForSelector('#standardEntry')
  assert.match(await page.innerText('.lead'), /shared viewpoint/)
  await page.evaluate(() => {
    location.hash = '#view=1,invalid'
  })
  await page.waitForSelector('#standardEntry', { state: 'detached' })
  assert.match(await page.innerText('.lead'), /historical reconstruction/)
  await page.goBack()
  await page.waitForSelector('#standardEntry')
  assert.match(await page.innerText('.lead'), /shared viewpoint/)
  await page.click('#enter')
  await page.waitForSelector('#walk')
  assert.equal(await recoveryMarker(), beforeLoss)
  await page.evaluate(() => {
    location.hash = ''
  })
  await page.waitForSelector('#standardEntry', { state: 'detached' })
  assert.equal(await page.getAttribute('[data-marker]', 'transform'), beforeLoss)
  await page.click('#done')
  await page.click('#leave')
  await page.waitForSelector('#cover')
  assert.match(await page.innerText('.lead'), /historical reconstruction/)
  assert.deepEqual(failures, [])
} catch (error) {
  console.error(
    'Browser state',
    await page
      .evaluate(() => ({
        dialog: document.querySelector('dialog[open]')?.id,
        active: document.activeElement?.id,
        hidden: document.hidden,
        quality: document.querySelector('#quality')?.value,
        recovery: document.querySelector('#recovery[open]')?.innerText,
      }))
      .catch(() => null),
  )
  await snap('failure').catch(() => {})
  throw error
} finally {
  await browser.close()
  server?.httpServer.close()
}
