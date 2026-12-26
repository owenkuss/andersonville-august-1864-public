import { test } from 'node:test'
import assert from 'node:assert/strict'
import { screen } from '../scripts/screen.js'
import { people } from '../src/identity.js'

const header = 'id,name,arrival,departure,capture,death'
test('local screening separates overlapping stays, same-day events and conflicting dates', () => {
  const result = screen(
    [
      header,
      '001,"Doe, A",1864-02-12,1864-09-02,,',
      '002,"B ""Joe"" Doe",,1864-08-17,,',
      '003,C,,1864-08-16,,',
      '004,D,1864-08-19,1864-11-01,,',
      '005,E,1864-08-03,,,1864-08-21',
      '006,F,1864-08-03,1864-08-11,1864-08-06,',
      '007,G,1864-02-31,,,',
      '001,H,1864-08-17,,,',
      '009,I,,,1864-10-23,',
      '010,J,,,,1864-05-21',
      '011,K,1864-05-15,1864-10-11,,1864-09-21',
    ].join('\r\n'),
  )
  assert.deepEqual(result.totals, {
    spans: 1,
    boundary: 2,
    outside: 4,
    incomplete: 1,
    conflict: 2,
    invalidDate: 1,
  })
  assert.equal(result.records, 11)
  assert.deepEqual(result.review[0], { line: 2, id: '001', status: 'spans', repeatedId: true })
  assert.equal(result.review.filter((r) => r.repeatedId).length, 2)
  assert.ok(!JSON.stringify(result).includes('Doe'))
})
test('TSV, BOM, multiline notes and missing data retain the original line number', () => {
  const result = screen(
    '\uFEFFNotes\tID\tname\tdeparture\tarrival\n"Two\nlines"\tA\tSame\t\t\n\nText\tB\tSame\t1864-10-01\t1864-02-29\n',
    '\t',
  )
  assert.deepEqual(
    result.review.map((r) => [r.id, r.line, r.repeatedId]),
    [
      ['B', 5, false],
      ['A', 2, false],
    ],
  )
})
test('ambiguous headings and truncated rows cannot silently shift a date', () => {
  for (const input of [
    'id,name,name,departure,arrival\n1,T,C,,',
    'name,id\nA,1',
    header + '\n1,A,',
    header + '\n1,"A,B,,,,',
    header + '\n1,"A"b,,,,',
    header + '\n1,,,,,',
    header + '\n1,A,,,\u0000,',
  ])
    assert.throws(() => screen(input))
  assert.equal(screen(header + '\n1,A,May 1864,,,').totals.invalidDate, 1)
})
test('a date span alone cannot decide hospital or labor assignments', () => {
  const csv = [
    header,
    ...people.map((p) =>
      [p.id, '"' + p.name.replaceAll('"', '""') + '"', p.arrival, p.departure, p.capture, ''].join(','),
    ),
  ].join('\n')
  const result = screen(csv)
  assert.equal(result.records, people.length)
  const status = (id) => result.review.find((r) => r.id === id).status
  assert.equal(status('halley-pv'), 'incomplete')
  assert.equal(status('maddox-f'), 'spans')
  assert.equal(status('mundy-r'), 'outside')
  assert.equal(status('kennell-a'), 'spans')
})
