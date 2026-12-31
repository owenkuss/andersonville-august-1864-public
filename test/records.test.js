import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { profileGroup, reasons, people, present, age, sources } from '../src/identity.js'
import '../scripts/data.js'

test('unit filters preserve uncertain assignments and distinct regiments', () => {
  assert.equal(profileGroup('units'), people)
  for (const p of people) assert.ok(profileGroup('units', p.regiment ?? 'unknown').includes(p))
  assert.deepEqual(
    profileGroup('units', '17th Indiana Infantry').map((p) => p.id),
    ['bolton-j'],
  )
  assert.deepEqual(
    profileGroup('units', '17th Indiana Cavalry').map((p) => p.id),
    ['botton-j'],
  )
  assert.deepEqual(profileGroup('units', '17th Indiana'), [])
  assert.ok(profileGroup('units', 'unknown').every((p) => !p.regiment))
})
test('Shatzel has direct date evidence and the transfer precedes parole', () => {
  const p = people.find((p) => p.id === 'shatzel-ah')
  assert.ok(present.includes(p))
  assert.equal(p.basis, 'entry')
  assert.equal(p.arrival, '1864-05-22')
  assert.equal(p.departure, '1864-09-12')
  assert.equal(age(p), null)
  assert.match(p.outcome, /December 11/)
  assert.match(p.note, /September 17/)
  assert.deepEqual(
    p.sources.map((k) => new URL(sources[k][1]).hash),
    ['#page=45', '#page=4', '#page=13', '#page=50', '#page=14'],
  )
})
test('an estimated endpoint can bracket August 17 without being a verified date', () => {
  const pond = people.find((p) => p.id === 'pond-ls'),
    witness = people.find((p) => p.id === 'case-jw')
  assert.ok(present.includes(pond))
  assert.equal(pond.basis, 'interval')
  assert.equal(pond.arrival, '1864-06-28')
  assert.equal(pond.departure, null)
  assert.equal(pond.rank, null)
  assert.ok(!present.includes(witness))
  assert.equal(witness.basis, 'unknown')
  assert.equal(witness.arrival, null)
  assert.equal(witness.departure, '1864-09-17')
  assert.match(witness.note, /around August 20/)
})
test('testimony separates prisoners on outside details from two stays inside the stockade', () => {
  for (const [id, arrival, end, inside] of [
    ['smith-s', '1864-05-23', null, true],
    ['horne-th', '1864-07-29', null, true],
    ['younker-jl', '1864-06-16', '1864-09-12', false],
    ['stone-jp', '1864-02-29', '1864-09-19', false],
  ]) {
    const person = people.find((p) => p.id === id)
    assert.equal(present.includes(person), inside)
    assert.deepEqual(
      [person.arrival, person.departure, person.basis],
      [arrival, end, inside ? 'interval' : 'detail'],
    )
  }
  assert.equal(lookup('Smith Sidney').reviewed[0].regiment, '14th Connecticut')
  assert.equal(lookup('Younker').reviewed[0].state, null)
})
test('a length of stay, dated testimony, burial duty and October arrival have different evidentiary limits', () => {
  const bradley = present.find((p) => p.id === 'bradley-p')
  assert.deepEqual([bradley.capture, bradley.arrival, bradley.departure], ['1864-04-20', null, null])
  assert.match(bradley.note, /five and seven months/)
  const conway = present.find((p) => p.id === 'conway-g')
  assert.deepEqual([conway.arrival, conway.departure], ['1864-03-17', '1864-09-07'])
  const tibbles = profileGroup('detail').find((p) => p.id === 'tibbles-ce')
  assert.equal(tibbles.departure, null)
  assert.match(tibbles.note, /September 7 or 8/)
  const goldsmith = profileGroup('excluded').find((p) => p.id === 'goldsmith-jh')
  assert.equal(goldsmith.arrival, '1864-10-11')
  assert.ok(!present.includes(goldsmith) && !present.includes(tibbles))
})
test('the cookhouse, hospital and later August arrival remain separate from Gray’s inferred stay', () => {
  for (const [id, basis, arrival] of [
    ['tate-r', 'detail', '1864-02-27'],
    ['andrews-sjm', 'detail', '1864-04-27'],
    ['francis-wb', 'excluded', '1864-08-20'],
    ['gray-gw', 'interval', '1864-06-10'],
  ]) {
    const p = profileGroup(basis).find((r) => r.id === id)
    assert.equal(p.arrival, arrival)
    assert.equal(p.departure, id === 'francis-wb' ? '1864-09-17' : null)
    assert.equal(present.includes(p), id === 'gray-gw')
  }
  assert.match(present.find((p) => p.id === 'gray-gw').note, /October or November/)
})
test('Crouse dates his stay, with trips beyond the gate and no exact August 17 location', () => {
  const p = present.find((p) => p.id === 'crouse-w')
  assert.equal(p.basis, 'interval')
  assert.deepEqual([p.capture, p.arrival, p.departure], ['1864-05-05', '1864-05-20', '1864-09-15'])
  assert.deepEqual(
    p.sources.slice(0, 3).map((k) => new URL(sources[k][1]).hash),
    ['#page=255', '#page=256', '#page=257'],
  )
  assert.match(p.note, /medicine/)
  assert.equal(p.location, null)
})
test('presences have retrievable source keys, eligibility and uncertainty', () => {
  assert.equal(present.length, 41)
  assert.equal(present.find((p) => p.id === 'lull-hc').basis, 'interval')
  for (const id of ['gibson-h', 'hanaford-fe', 'maile-jl', 'maddox-f', 'atwater-d'])
    assert.ok(!present.some((p) => p.id === id))
  for (const p of present) {
    assert.ok(p.sources.every((s) => new URL(sources[s][1]).protocol === 'https:'))
    assert.ok(p.note && p.basis)
  }
  assert.equal(present.find((p) => p.id === 'mcelroy-j').basis, 'interval')
  const hawkins = people.find((p) => p.id === 'hawkins-is')
  assert.deepEqual(hawkins.sources, ['IH', 'NIS42', 'NIS43'])
  assert.equal(hawkins.basis, 'detail')
  assert.equal(hawkins.departure, null)
  const shea = people.find((p) => p.id === 'shea-p')
  assert.equal(age(shea), null)
  assert.ok(!present.includes(shea))
})
test('Maile’s detachment date supports arrival but leaves the transfer open', () => {
  const p = people.find((p) => p.id === 'maile-jl')
  assert.equal(p.arrival, '1864-05-23')
  assert.equal(p.departure, null)
  assert.equal(p.rank, null)
  assert.equal(p.basis, 'unknown')
  assert.match(sources[p.sources[0]][1], /#Page_55$/)
  assert.ok(!present.includes(p))
})
test('Goss has independent interval evidence while the Hopkins escape remains undated', () => {
  const goss = people.find((p) => p.id === 'goss-wl'),
    hopkins = people.find((p) => p.id === 'hopkins-cf')
  assert.equal(goss.company, 'H')
  assert.equal(goss.capture, '1864-04-20')
  assert.equal(goss.arrival, '1864-05-01')
  assert.equal(goss.departure, null)
  assert.equal(goss.basis, 'interval')
  assert.ok(present.includes(goss))
  assert.deepEqual(
    goss.sources.slice(1, 6).map((id) => Number(sources[id][1].split('/page/')[1].split('/')[0])),
    [54, 71, 135, 175, 180],
  )
  assert.match(sources[goss.sources[0]][1], /2017650850/)
  assert.deepEqual(lookup('Goss, Warren Lee').reviewed, [goss])
  assert.ok(namesFor(goss).every((v) => goss.sources.includes(v.source)))
  assert.equal(age(hopkins), 22)
  assert.equal(hopkins.arrival, '1864-05-22')
  assert.equal(hopkins.rank, null)
  assert.deepEqual(hopkins.sources, ['CHD', 'CHM', 'CHP'])
  assert.equal(hopkins.basis, 'unknown')
  assert.ok(!present.includes(hopkins))
})
test('import includes naval format and preserves blank grave', () => {
  const records = readFileSync('data/register.tsv', 'utf8')
    .split(/\r?\n/)
    .map((s) => s.split('\t'))
  assert.equal(records.filter((r) => r[1] === 'UNITED STATES NAVY').length, 99)
  assert.equal(records.find((r) => r[3] === 'Everett T S, Cit Md')[2], '')
  assert.equal(records.find((r) => r[3] === 'Baty John')[2], '3664')
})
import { lookup } from '../scripts/search.js'
test('research searches retain uncertain evidence, duplicate graves and empty fields', () => {
  assert.equal(lookup('GIBSON').reviewed.length, 2)
  assert.equal(lookup('atwater').reviewed[0].basis, 'detail')
  assert.equal(
    lookup('Everett T S', 'miscellaneous').register.find((r) => r.printed === 'Everett T S, Cit Md')
      .grave,
    '',
  )
  const row = lookup('Baty John').register.find((r) => r.grave === '3664')
  assert.ok(row)
  assert.equal(lookup('#3664').register.length, row.readings)
  const dup = lookup('a').register.find((r) => r.readings > 1)
  assert.equal(lookup('#' + dup.grave).register.length, dup.readings)
  assert.throws(() => lookup('#abc'))
})
import { extract } from '../scripts/atwater.js'
import { table, graveGroups, compareGraves, ransomPage, ransomURL } from '../src/registers.js'
test('grave groups cover every numbered reading once and keep different names together', () => {
  const rows = table(readFileSync('data/register.tsv', 'utf8')),
    ocr = table(readFileSync('data/atwater.tsv', 'utf8'))
  const groups = []
  for (const [key, n] of Object.entries({ both: 8266, multiple: 1128, ransom: 2438, atwater: 332 })) {
    const found = graveGroups(rows, ocr, key)
    assert.equal(found.length, n)
    groups.push(...found)
  }
  assert.equal(new Set(groups.map((g) => g.grave)).size, groups.length)
  assert.deepEqual(new Set(groups.flatMap((g) => g.ransom)), new Set(rows.filter((r) => r[2])))
  assert.deepEqual(new Set(groups.flatMap((g) => g.atwater)), new Set(ocr))
  assert.equal(graveGroups(rows, ocr, 'both', '#3664')[0].ransom[0][3], 'Baty John')
  const group = graveGroups(
    [
      ['1', 'A', '4', 'North'],
      ['2', 'A', '4', 'West'],
      ['3', 'A', '', 'East'],
    ],
    [['2', '1', '4', 'South']],
    'multiple',
    'South',
  )
  assert.deepEqual(
    group[0].ransom.map((r) => r[3]),
    ['North', 'West'],
  )
})

test('each Ransom transcription links to an edition page even if the grave is blank', () => {
  const rows = table(readFileSync('data/register.tsv', 'utf8'))
  const pages = rows.map((r) => ransomPage(r[0]))
  assert.equal(pages[0], 193)
  assert.equal(pages.at(-1), 286)
  assert.ok(pages.every((p, i) => !i || p === pages[i - 1] || p === pages[i - 1] + 1))
  assert.equal(ransomPage('79'), 193)
  assert.equal(ransomPage('80'), 194)
  assert.equal(ransomPage('108'), 194)
  const blank = rows.find((r) => !r[2])
  assert.match(ransomURL(ransomPage(blank[0])), /#Page_285$/)
  for (const key of ['', 0, '12x', 12417]) assert.throws(() => ransomPage(key))
})
test('Atwater readings are traceable to OCR page and line, with no automatic date repairs', () => {
  const pages = Object.fromEntries(Array.from({ length: 74 }, (_, i) => [17 + i, { fulltext: '' }]))
  pages[17].fulltext =
    'Grave\n123, Example, A, Co B, died Aug 81, test\n124, Example, B, Co C, died illegible\n125, incomplete'
  assert.deepEqual(table(extract(pages)), [
    ['17', '2', '123', 'Example, A, Co B', 'Aug 81'],
    ['17', '3', '124', 'Example, B, Co C', ''],
  ])
  const hits = lookup('#3664')
  assert.equal(hits.atwater[0].scan, '17')
  assert.equal(hits.atwater[0].line, '43')
  assert.match(hits.atwater[0].entry, /Baty, John/)
  assert.equal(hits.atwater[0].ransom, hits.register[0].row)
  assert.equal(
    hits.atwater[0].source,
    'https://www.loc.gov/resource/gdcmassbookdig.listofunionsoldi01atwa/?sp=17',
  )
})
test('grave concordance separates repeated numbers, unique pairings and missing readings', () => {
  const read = (name) => table(readFileSync('data/' + name + '.tsv', 'utf8'))
  assert.deepEqual(compareGraves(read('register'), read('atwater')), {
    oneToOne: 8266,
    ambiguous: 1128,
    missing: 2438,
  })
  const hits = lookup('Baty', 'Connecticut')
  assert.ok(hits.atwater.every((a) => hits.register.some((r) => r.grave === a.grave)))
  assert.equal(lookup('Everett T S', 'miscellaneous').atwater.length, 0)
})
test('NPS escape rows separate reports from escape dates and cannot assign a scene identity', () => {
  const rows = people.filter((p) => p.sources.includes('NE'))
  assert.equal(rows.length, 32)
  assert.equal(rows.filter((p) => p.basis === 'unknown').length, 31)
  assert.ok(
    rows.every((p, i) => p.note.includes('row ' + (i + 1) + '.') && !p.arrival && !present.includes(p)),
  )
  assert.equal(rows.filter((p) => p.departure).length, 17)
  const head = lookup('Adam Head').reviewed[0]
  assert.equal(head.departure, '1864-07-12')
  assert.equal(head.basis, 'excluded')
  assert.match(head.outcome, /August 24, 1864/)
  for (const id of ['benson-j', 'hammond-t', 'botton-j', 'bolton-j'])
    assert.equal(rows.find((p) => p.id === id).departure, null)
  assert.equal(rows.filter((p) => p.note.includes('Possible duplicate')).length, 2)
  assert.equal(lookup('Halfhill', 'Ohio').reviewed[0].departure, '1864-08-22')
})
import { nameMatcher } from '../src/registers.js'
import { namesFor, profileMatcher } from '../src/profile-names.js'
test('documented variant searches find one existing biography and keep uncertain pairs separate', () => {
  for (const [name, id] of [
    ['Mardix Frank', 'maddox-f'],
    ['William C. Jennings', 'jennings-wh'],
    ['Boyle, Archibald', 'bogle-a'],
  ]) {
    const result = lookup(name).reviewed
    assert.deepEqual(
      result.map((p) => p.id),
      [id],
    )
    assert.ok(namesFor(result[0]).every((v) => result[0].sources.includes(v.source)))
    assert.ok(!present.includes(result[0]))
  }
  assert.deepEqual(
    people.filter(profileMatcher('John Botton')).map((p) => p.id),
    ['botton-j'],
  )
  assert.deepEqual(
    people.filter(profileMatcher('John Bolton')).map((p) => p.id),
    ['bolton-j'],
  )
  assert.deepEqual(people.filter(profileMatcher('Frank Maddox Mardix')), [])
})
test('given names and surnames work in either order without expanding initials', () => {
  assert.ok(nameMatcher('Baty, John')('John Baty'))
  assert.ok(nameMatcher('John Baty')('Baty John'))
  assert.ok(nameMatcher('Hawkins Isaac')('Isaac S. Hawkins'))
  assert.ok(!nameMatcher('John John')('John Baty'))
  assert.ok(!nameMatcher('John Baty')('Baty J'))
  assert.equal(lookup('Hawkins, Isaac').reviewed[0].id, 'hawkins-is')
  assert.ok(lookup('John Baty').register.some((p) => p.grave === '3664'))
  assert.ok(lookup('Wm Barton').atwater.some((p) => p.grave === '7524'))
})
test('first-person intervals bracket August 17 without inferring a date from an exchange', () => {
  const hall = present.find((p) => p.id === 'hall-t')
  assert.deepEqual([hall.arrival, hall.departure, hall.basis], ['1864-03-02', '1864-09-08', 'interval'])
  const harman = present.find((p) => p.id === 'harman-ha')
  assert.deepEqual(
    [harman.arrival, harman.departure, harman.basis, harman.company],
    [null, null, 'interval', 'A'],
  )
  const tracy = people.find((p) => p.id === 'tracy-p')
  assert.ok(!present.includes(tracy))
  assert.equal(tracy.departure, null)
  assert.match(tracy.outcome, /August 16, 1864/)
})

import { checkedList } from '../src/registers.js'
test('partial files and repeated source rows fail independently of real duplicate graves', () => {
  for (const id of ['ransom', 'atwater']) {
    const text = readFileSync('data/' + (id === 'ransom' ? 'register' : id) + '.tsv', 'utf8')
    assert.ok(checkedList(text, id).length > 10000)
    const rows = text.trimEnd().split('\n')
    assert.throws(() => checkedList(rows.slice(0, -1).join('\n'), id), /Incomplete/)
    rows[2] = rows[1]
    assert.throws(() => checkedList(rows.join('\n'), id), /Invalid/)
  }
})

test('the three trial witnesses retain interval evidence and separate citations', () => {
  const expected = [
    ['belcher-os', 173, '1864-03-08', '1864-09-08'],
    ['clancy-j', 190, '1864-06-16', '1864-11-02'],
    ['brown-jd', 117, null, '1864-09-09'],
  ]
  for (const [id, page, arrival, departure] of expected) {
    const p = present.find((p) => p.id === id)
    assert.deepEqual([p.basis, p.arrival, p.departure], ['interval', arrival, departure])
    assert.equal(new URL(sources[p.sources[0]][1]).hash, '#page=' + page)
  }
})

test('register columns and source coordinates must match before an import', () => {
  const a = readFileSync('data/atwater.tsv', 'utf8')
  const b = readFileSync('data/register.tsv', 'utf8')
  assert.throws(() => checkedList(a.replace('scan\tline', 'line\tscan'), 'atwater'), /header/)
  assert.throws(() => checkedList(a.replace('17\t14\t', '17.5\t14\t'), 'atwater'), /Invalid/)
  assert.throws(() => checkedList(a.replace('17\t14\t', '17\t014\t'), 'atwater'), /Invalid/)
  assert.throws(() => checkedList(b.replace('1\tALABAMA', '12417\tALABAMA'), 'ransom'), /Invalid/)
  assert.throws(() => checkedList(b.replace('7524', '75x4'), 'ransom'), /Invalid/)
})

import { sectionRows, augustRows } from '../src/registers.js'
test('August browsing preserves each printed year mark and grave independently', () => {
  const rows = table(readFileSync('data/register.tsv', 'utf8'))
  const days = Array.from({ length: 31 }, (_, i) => augustRows(rows, i + 1))
  const all = days.flat()
  assert.equal(all.length, 2938)
  assert.equal(new Set(all.map((r) => r.row)).size, all.length)
  assert.equal(all.filter((r) => r.year === '63').length, 1)
  assert.equal(all.filter((r) => !r.grave).length, 1)
  assert.equal(days[16].length, 110)
  assert.equal(days[16].filter((r) => !r.year).length, 104)
  assert.equal(days[16].filter((r) => r.year === '64').length, 6)
  assert.equal(augustRows(rows, 17, 'Levi Frisbie')[0].grave, '5913')
  assert.equal(augustRows(rows, '17', '#5913')[0].year, '')
  assert.deepEqual(augustRows(rows, '1x'), [])
  assert.deepEqual(augustRows(rows, '32'), [])
})
import { nearbyRows, nearbyReadings } from '../src/registers.js'
test('Atwater context uses scan and OCR line, keeps skipped lines and stops at scan boundaries', () => {
  const ocr = table(readFileSync('data/atwater.tsv', 'utf8'))
  const group = nearbyReadings(table(readFileSync('data/register.tsv', 'utf8')), ocr, '17-43')
  assert.deepEqual(
    group.map((r) => r.line),
    ['39', '42', '43', '44', '45'],
  )
  assert.equal(group[2].grave, '3664')
  assert.equal(group[2].entry, 'Baty, John, 16, Co C')
  assert.ok(group[2].ransom)
  assert.match(group[2].source, /sp=17$/)
  const [scan, line] = ocr.find((r) => r[0] !== '17')
  const next = nearbyReadings([], ocr, scan + '-' + line)
  assert.equal(next.length, 3)
  assert.ok(next.every((r) => r.scan === scan && !r.ransom))
  for (const key of ['17-40', '17-043', '17-43x', '17-', ''])
    assert.deepEqual(nearbyReadings([], ocr, key), [])
})
test('row links keep the unnumbered grave and stop at the printed section boundary', () => {
  const rows = table(readFileSync('data/register.tsv', 'utf8'))
  const group = nearbyRows(rows, '12291')
  assert.equal(group.length, 5)
  assert.equal(group[2].grave, '')
  assert.match(group[2].printed, /Everett/)
  assert.equal(nearbyRows(rows, '1').length, 3)
  const end = rows.findIndex((r) => r[1] !== rows[0][1])
  assert.deepEqual(
    nearbyRows(rows, rows[end][0]).map((r) => r.row),
    rows.slice(end, end + 3).map((r) => r[0]),
  )
  for (const key of ['0', '1.2', '-4', '12345x', '12417']) assert.deepEqual(nearbyRows(rows, key), [])
})
test('section browsing respects the printed order and duplicate keys in other sections', () => {
  const rows = table(readFileSync('data/register.tsv', 'utf8'))
  assert.equal(new Set(rows.map((r) => r[1])).size, 30)
  assert.equal(sectionRows(rows, 'UNITED STATES NAVY').length, 99)
  assert.equal(sectionRows(rows, 'YORK').length, 0)
  const ny = sectionRows(rows, 'NEW YORK')
  assert.equal(ny.length, 2571)
  const found = ny.find((r) => r.readings > 1)
  assert.equal(sectionRows(rows, 'NEW YORK', '#' + found.grave)[0].readings, found.readings)
  assert.ok(ny.every((r, i) => !i || Number(r.row) > Number(ny[i - 1].row)))
})
test('hospital assignments and uncertain August transfers do not imply a place inside', () => {
  const matches = lookup('Kellogg').reviewed
  assert.deepEqual(matches.map((p) => p.id).sort(), ['kellogg-aa', 'kellogg-es', 'kellogg-rh'])
  assert.deepEqual(
    present
      .filter((p) => p.name.endsWith('Kellogg'))
      .map((p) => p.state)
      .sort(),
    ['Connecticut', 'Ohio'],
  )
  for (const [id, basis, arrival, departure, page] of [
    ['kellogg-es', 'detail', '1864-03-01', null, 200],
    ['halley-pv', 'detail', null, '1864-09-07', 199],
    ['achuff-jr', 'unknown', '1864-03-28', null, 201],
    ['terrell-hb', 'interval', '1864-06-19', '1864-09-17', 211],
    ['fairbanks-ob', 'interval', null, null, 192],
    ['maddox-f', 'detail', '1864-04-01', '1865-02-02', 214],
  ]) {
    const p = people.find((p) => p.id === id)
    assert.deepEqual([p.basis, p.arrival, p.departure], [basis, arrival, departure])
    assert.equal(present.includes(p), basis === 'interval')
    assert.equal(new URL(sources[p.sources.at(-1)][1]).hash, '#page=' + page)
  }
})
test('new witness dates distinguish a hospital transfer, return stay and late capture', () => {
  const row = (id) => people.find((p) => p.id === id)
  assert.equal(row('stearns-dh').rank, 'Hospital steward')
  assert.equal(row('jennings-wh').location, 'Olustee, Florida')
  assert.equal(row('scott-ww').arrival, null)
  assert.equal(row('williams-ct').departure, null)
  assert.equal(row('kennell-a').departure, '1864-09-07')
  assert.equal(row('mundy-r').basis, 'excluded')
  for (const [id, expected, page] of [
    ['jennings-wh', false, 225],
    ['stearns-dh', false, 229],
    ['kennell-a', true, 231],
    ['scott-ww', false, 232],
    ['mundy-r', false, 235],
    ['kellogg-aa', true, 236],
    ['williams-ct', true, 246],
  ]) {
    assert.equal(present.includes(row(id)), expected)
    assert.equal(new URL(sources[row(id).sources[0]][1]).hash, '#page=' + page)
  }
})
test('park ranks and conflicting Library of Congress accounts preserve placement limits', () => {
  const gibson = people.find((p) => p.id === 'gibson-sj')
  assert.deepEqual(gibson.sources, ['SG17', 'SG11', 'SG', 'SGB'])
  assert.ok(profileGroup('entry').includes(gibson))
  assert.equal(new URL(sources.SG17[1]).searchParams.get('sp'), '48')
  assert.equal(new URL(sources.SG11[1]).searchParams.get('sp'), '52')
  assert.match(gibson.note, /1832.*1833/)
  assert.equal(age(gibson), null)
  assert.equal(gibson.departure, null)
  for (const id of ['maddox-f', 'jennings-wh']) {
    const p = people.find((p) => p.id === id)
    assert.ok(p.sources.includes('NAA') && !present.includes(p))
    assert.equal(p.rank, 'Private')
    assert.match(p.regiment, /United States Colored Troops/)
  }
})
test('work and hospital testimony retains source disagreements and approximate dates', () => {
  for (const [id, page, unit, capture, departure] of [
    ['dyer-l', 446, null, null, '1865-02-02'],
    ['fisher-j', 317, '8th United States Colored Troops', '1864-02-20', null],
    ['bogle-a', 364, null, '1864-02-20', null],
  ]) {
    const p = people.find((p) => p.id === id)
    assert.deepEqual(
      [p.basis, p.regiment, p.arrival, p.capture, p.departure],
      ['detail', unit, null, capture, departure],
    )
    assert.ok(p.sources.includes('NWT') && p.sources.includes('NAA'))
    for (const n of [page, page + 1])
      assert.ok(p.sources.includes('WT' + n) && sources['WT' + n][1].endsWith('#page=' + n))
    assert.ok(!present.includes(p))
  }
})
test('a continuous stay qualifies Smith while an undated return leaves Blair unresolved', () => {
  const smith = lookup('Smith Charles E').reviewed.find((p) => p.id === 'smith-ce')
  assert.ok(present.includes(smith))
  assert.deepEqual([smith.arrival, smith.departure, smith.company], ['1864-05-02', '1864-09-12', 'K'])
  const blair = lookup('Blair').reviewed.find((p) => p.id === 'blair-ag')
  assert.deepEqual(
    [blair.basis, blair.capture, blair.arrival, blair.departure],
    ['unknown', null, null, null],
  )
  for (const [p, page] of [
    [smith, 407],
    [blair, 381],
  ]) {
    assert.ok(p.sources.includes('WT' + page))
    assert.ok(sources['WT' + page][1].endsWith('#page=' + page))
  }
})
test('the trial distinguishes arrival, return home and approximate hospital timing', () => {
  for (const [id, basis, arrival, departure, first, second] of [
    ['alcoke-tc', 'unknown', null, null, 104, 106],
    ['brown-sd', 'unknown', '1864-05-04', null, 115, 116],
    ['adler-j', 'detail', null, '1864-09-08', 219, 220],
  ]) {
    const p = people.find((q) => q.id === id)
    assert.deepEqual([p.basis, p.arrival, p.departure], [basis, arrival, departure])
    assert.equal(present.includes(p), false)
    for (const page of [first, second]) {
      assert.ok(p.sources.includes('WT' + page))
      assert.ok(sources['WT' + page][1].endsWith('#page=' + page))
    }
  }
})
test('August evidence groups partition all records without adding work details to the walk', () => {
  const seen = new Set()
  for (const [basis, n] of Object.entries({
    entry: 4,
    interval: 37,
    detail: 28,
    unknown: 58,
    excluded: 10,
  })) {
    const group = profileGroup(basis)
    assert.ok(reasons[basis])
    assert.equal(group.length, n)
    for (const p of group) {
      assert.ok(!seen.has(p.id))
      seen.add(p.id)
      assert.equal(present.includes(p), basis === 'entry' || basis === 'interval')
    }
  }
  assert.equal(seen.size, people.length)
  assert.equal(profileGroup('walk'), present)
  assert.equal(profileGroup('escape').length, 32)
  assert.equal(profileGroup('constructor'), people)
})
test('Chapin is bracketed by two Shatzel entries and the parole date stays separate', () => {
  const p = present.find((p) => p.id === 'chapin-cb')
  assert.equal(p.company, 'L')
  assert.equal(p.basis, 'interval')
  assert.equal(p.capture, '1864-05-05')
  assert.deepEqual([p.arrival, p.departure, p.rank, age(p)], [null, null, null, null])
  assert.match(p.outcome, /November 20, 1864/)
  assert.deepEqual(
    p.sources.slice(0, 2).map((k) => new URL(sources[k][1]).hash),
    ['#page=14', '#page=47'],
  )
})
test('the May ration group does not imply an August placement for all five men', () => {
  const group = profileGroup('rations')
  assert.deepEqual(
    group.map((p) => [p.id, p.basis]),
    [
      ['shatzel-ah', 'entry'],
      ['chapin-cb', 'interval'],
      ['naramore-tc', 'unknown'],
      ['badger-dc', 'unknown'],
      ['mccune-j', 'unknown'],
    ],
  )
  for (const p of group.slice(2)) {
    assert.ok(!present.includes(p))
    assert.equal(p.capture, '1864-05-05')
    assert.deepEqual([p.arrival, p.departure, p.regiment, p.company], [null, null, null, null])
  }
  assert.match(group[3].note, /October 25/)
  assert.match(group[3].note, /November/)
  assert.match(group[4].outcome, /December 6/)
})
