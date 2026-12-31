import test from 'node:test'
import assert from 'node:assert/strict'
import { extractTrial, readTrial, trialResults } from '../scripts/trial.js'
import { people, sources } from '../src/identity.js'
import {
  reviewedWitnesses,
  referenceNote,
  trialPdf,
  pageRanges,
  searchTrial,
  nearbyWitnesses,
  trialHeader,
  trialIndex,
} from '../src/trial.js'
import { readFileSync } from 'node:fs'

const index = readTrial()
test('each linked witness cites a scan inside the correct testimony and can be found by the index name', () => {
  assert.equal(reviewedWitnesses.size, 86)
  assert.equal(new Set(reviewedWitnesses.values()).size, 84)
  for (const [row, id] of reviewedWitnesses) {
    const p = people.find((p) => p.id === id)
    const r = index[row - 1]
    assert.equal(r.row, row)
    assert.ok(p.name.replaceAll('’', "'").endsWith(r.name.split(',')[0]), id)
    assert.ok(searchTrial(index, r.name).includes(r))
    const matches = p.sources.some((key) => {
      const url = sources[key][1]
      if (!url.startsWith(trialPdf + '#page=')) return false
      const page = Number(url.split('=')[1]) - 38
      return r.ranges.some(({ first, last }) => first <= page && page <= last)
    })
    assert.ok(matches, id)
  }
  assert.equal(reviewedWitnesses.get(8), 'brown-sd')
  assert.equal(reviewedWitnesses.get(9), 'brown-jd')
  assert.equal(reviewedWitnesses.get(56), 'williams-ct')
  assert.equal(reviewedWitnesses.has(23), false)
})
test('every trial reference has a cited profile or a contextual note, including repeated appearances', () => {
  const unlinked = index.filter((row) => !reviewedWitnesses.has(row.row))
  assert.equal(unlinked.length, 72)
  for (const row of index) {
    if (reviewedWitnesses.has(row.row)) assert.equal(referenceNote(row), null)
    else assert.ok(referenceNote(row)?.length > 15, row.name)
  }
  assert.deepEqual(
    [...reviewedWitnesses].filter(([, id]) => id === 'crandall-ww').map(([r]) => r),
    [64, 113],
  )
  assert.deepEqual(
    [...reviewedWitnesses].filter(([, id]) => id === 'kellogg-rh').map(([r]) => r),
    [5, 145],
  )
  assert.match(referenceNote(index[10]), /Hogan/)
  assert.ok(![...reviewedWitnesses.values()].includes('hogan-me'))
  assert.equal(people.find((p) => p.id === 'hogan-me').basis, 'detail')
  for (const id of ['brunner-g', 'burns-jh', 'pasque-j', 'way-tn']) {
    const p = people.find((x) => x.id === id)
    assert.equal(p.arrival, null)
    assert.ok(p.sources.includes('NPS24'))
  }
})
const raw = readFileSync(new URL('../data/trial.tsv', import.meta.url), 'utf8')
test('trial index preserves repeat listings, units and non-witness material', () => {
  assert.equal(index.length, 158)
  assert.deepEqual(
    ['P', 'D', '-', ''].map((p) => index.filter((r) => r.party === p).length),
    [119, 36, 1, 2],
  )
  assert.deepEqual(
    searchTrial(index, 'Robert Kellogg').map((r) => r.row),
    [5, 145],
  )
  assert.ok(searchTrial(index, '12th USCT').some((r) => r.name === 'Dyer, Lewis'))
  assert.equal(index.at(-2).name, 'Dr. Bates & Ford')
  assert.equal(index.at(-1).party, '')
  assert.deepEqual(searchTrial(index, '#3664'), [])
  assert.deepEqual(searchTrial(index, '?'), [])
})
test('witness links preserve the NPS row order and distinguish repeated appearances', () => {
  const ids = (key) => nearbyWitnesses(index, key).map((row) => row.row)
  assert.deepEqual(ids('1'), [1, 2, 3])
  assert.deepEqual(ids('158'), [156, 157, 158])
  assert.deepEqual(ids('5'), [3, 4, 5, 6, 7])
  assert.deepEqual(ids('145'), [143, 144, 145, 146, 147])
  for (const key of ['', '050', '-2', '159', '5.0', 'Smith']) assert.deepEqual(ids(key), [])
  for (const r of index) assert.ok(nearbyWitnesses(index, String(r.row)).includes(r))
})
test('the offline lookup keeps printed pages separate from exact NPS rows and reports only reviewed matches', () => {
  const [smith] = trialResults(index, ['--row', '50'])
  assert.deepEqual([smith.profile, smith.basis], ['smith-s', 'interval'])
  assert.equal(trialResults(index, ['--row', '93'])[0].profile, null)
  assert.equal(trialResults(index, ['--row', '109'])[0].basis, 'excluded')
  assert.deepEqual(
    trialResults(index, ['50']).map((r) => r.row),
    searchTrial(index, '50').map((r) => r.row),
  )
  for (const args of [[], ['0'], ['050'], ['159'], ['1', '2']])
    assert.throws(() => trialResults(index, ['--row', ...args]), /NPS row/)
})
test('separate page ranges link to the first scan and keep gaps out of results', () => {
  const row = index[25]
  assert.deepEqual(
    row.ranges.map((p) => new URL(p.source).hash),
    ['#page=185', '#page=271', '#page=443'],
  )
  for (const n of [147, 148, 233, 405, 406, 407]) assert.ok(searchTrial(index, String(n)).includes(row))
  for (const n of [149, 234, 404]) assert.ok(!searchTrial(index, String(n)).includes(row))
  for (const [i, raw, printed] of [
    [88, '323-345', 343],
    [97, '36-371', 369],
  ]) {
    const r = index[i - 1]
    assert.equal(r.pages, raw)
    assert.ok(!searchTrial(index, '325').includes(r))
    assert.ok(searchTrial(index, String(printed)).includes(r))
    assert.ok(r.ranges[0].source.endsWith('#page=' + (printed + 38)))
  }
})
test('incomplete tables, changed headings and invalid pagination fail before import', () => {
  for (const value of ['0', '1-816', '5-4', '1,', '1.2', '100--101'])
    assert.throws(() => pageRanges(value))
  assert.throws(() => trialIndex(raw.replace('36-371', '369-371')))
  assert.throws(() => trialIndex(raw.replace(trialHeader, 'name')))
  assert.throws(() => trialIndex(raw.replace('Kellogg, Robert H.\tP', 'Kellogg, Robert H.\tX')))
  assert.throws(() => trialIndex(raw.trim().split('\n').slice(0, -1).join('\n')))
  assert.throws(() => extractTrial('<table>Prosecution or Defense</table>'))
  const rows = raw
    .trimEnd()
    .split('\n')
    .slice(1)
    .map((r) => r.split('\t').slice(1))
  rows.unshift(['Name', 'Prosecution or Defense', 'Unit', 'Union (U) or Confederate (C)', 'Pages'])
  const html =
    '<table>' +
    rows
      .map(
        (r) =>
          '<tr>' +
          r.map((c) => '<td><p> ' + c.replaceAll('&', '&amp;') + ' </p></td>').join('') +
          '</tr>',
      )
      .join('') +
    '</table>'
  assert.equal(extractTrial(html), raw)
})
