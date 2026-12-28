import people from '../data/people.json' with { type: 'json' }
import sources from '../data/sources.json' with { type: 'json' }
export { people, sources }
export const date = '1864-08-17'
export const present = people.filter((p) => ['entry', 'interval'].includes(p.basis))
// Preserve the wording in each biography. Similar unit labels may describe
// different regiments. Keep the unknowns available as a separate group.
export const serviceUnits = new Map()
for (const person of people) {
  const key = person.regiment ?? 'unknown'
  if (!serviceUnits.has(key)) serviceUnits.set(key, [])
  serviceUnits.get(key).push(person)
}
export function age(p) {
  if (!p.birth) return p.age
  return 1864 - Number(p.birth.slice(0, 4)) - Number(p.birth.slice(5) > date.slice(5))
}
// The five date categories form a partition. Source collections and the
// walk are alternate views and can overlap those categories.
export const reasons = {
  walk: 'Includes dated accounts and inferred presence.',
  units: 'Unit names follow the reviewed biographies. Check each person’s dates separately.',
  rations:
    'Shatzel drew rations for these five men, himself included, on May 23. Their evidence for August 17 varies.',
  escape: 'Escape and return dates do not establish presence on August 17.',
  entry: 'A dated entry places the writer here on August 17, 1864.',
  interval: 'Accounts bracket August 17 without confirming the exact day.',
  detail: 'Hospital or labor assignments leave the location inside the enclosure uncertain.',
  unknown: 'The evidence cannot settle whether the person was here on August 17.',
  excluded: 'Known dates place this person outside the August 17 reconstruction.',
}
export function profileGroup(scope, unit = '') {
  if (scope === 'units') return unit ? (serviceUnits.get(unit) ?? []) : people
  if (scope === 'walk') return present
  if (scope === 'rations') return people.filter((p) => p.sources.includes('CBCM'))
  if (scope === 'escape') return people.filter((p) => p.sources.includes('NE'))
  if (Object.hasOwn(reasons, scope)) return people.filter((p) => p.basis === scope)
  return people
}
