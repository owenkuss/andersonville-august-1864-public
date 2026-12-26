import { compareGraves } from '../src/registers.js'
import { readTrial } from './trial.js'
import { variants } from '../src/profile-names.js'
import { rows, atwater } from './lists.js'
import assert from 'node:assert/strict'
import { people, sources, date, age, present } from '../src/identity.js'
const unique = (list) => assert.equal(new Set(list).size, list.length)
unique(people.map((p) => p.id))
unique(variants.map((v) => v.profile + '|' + v.name + '|' + v.source))
for (const v of variants) {
  const p = people.find((p) => p.id === v.profile)
  assert.ok(
    p?.sources.includes(v.source) && v.name.trim() && v.name !== p.name,
    'Unverified name variant ' + v.name,
  )
}
unique(people.map((p) => p.name.toLowerCase().trim() + '|' + p.regiment))
for (const p of people) {
  assert.ok(p.name && p.id && p.note && p.sources.length && p.sources.every((key) => sources[key]))
  assert.deepEqual(Object.keys(p).sort(), Object.keys(people[0]).sort())
  assert.ok(['entry', 'interval', 'excluded', 'unknown', 'detail'].includes(p.basis))
  const dates = [p.birth, p.capture, p.arrival, p.departure].filter(Boolean)
  for (const d of dates) assert.equal(new Date(d).toISOString().slice(0, 10), d)
  assert.deepEqual([...dates].sort(), dates)
  if (present.includes(p)) {
    assert.ok(!p.arrival || p.arrival <= date)
    assert.ok(!p.departure || p.departure > date)
    assert.ok(age(p) === null || age(p) > 0)
  }
}
const graves = new Set(rows.map((r) => r[2]).filter(Boolean))
console.log({
  trialReferences: readTrial().length,
  profiles: people.length,
  placed: present.length,
  assertions: rows.length,
  repeatedGraveRows: rows.filter((r) => r[2]).length - graves.size,
})
console.log('Atwater OCR', atwater.length, compareGraves(rows, atwater))
