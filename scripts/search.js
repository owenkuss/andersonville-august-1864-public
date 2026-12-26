import { rows, atwater as ocr } from './lists.js'
import { pathToFileURL } from 'node:url'
import { people, sources } from '../src/identity.js'

import { normalize, searchReadings, ransomURL } from '../src/registers.js'
import { namesFor, profileMatcher } from '../src/profile-names.js'
export function lookup(name, section = '') {
  const { register, atwater } = searchReadings(rows, ocr, name, section)
  const matches = profileMatcher(name),
    state = normalize(section),
    grave = name.startsWith('#')
  const reviewed = people.filter((p) => !grave && matches(p) && normalize(p.state || '').includes(state))
  return { reviewed, register, atwater }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , name, section] = process.argv
  if (!name) {
    console.error('Usage: node scripts/search.js surname [state] or node scripts/search.js "#3664"')
    process.exitCode = 1
  } else {
    const { reviewed, register, atwater } = lookup(name, section)
    console.log('Reviewed profiles', reviewed.length)
    for (const p of reviewed) {
      console.log(p.name, p.regiment ?? '', p.basis, p.note)
      for (const v of namesFor(p)) console.log('Name in source', v.name, sources[v.source][1])
      console.log(
        'Arrival',
        p.arrival ?? 'unknown',
        'Departure',
        p.departure ?? 'unknown',
        p.outcome ?? 'Outcome unknown',
      )
      for (const id of p.sources) console.log(...sources[id])
    }
    console.log(
      'Ransom register readings',
      register.length,
      '· Death entries alone cannot establish August 17 presence.',
    )
    console.log('https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#LIST_OF_THE_DEAD')
    console.table(register)
    for (const page of new Set(register.map((r) => r.page))) console.log(ransomURL(page))
    console.log('Atwater 1866 · Library of Congress · unverified OCR', atwater.length)
    console.log(
      'Includes other readings of the same grave numbers. A shared number cannot establish identity.',
    )
    console.table(atwater.map(({ source, ...r }) => r))
    for (const url of new Set(atwater.map((r) => r.source))) console.log(url)
  }
}
