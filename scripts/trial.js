import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { trialHeader, trialIndex, searchTrial, reviewedWitnesses } from '../src/trial.js'
import { people, sources } from '../src/identity.js'

const file = new URL('../data/trial.tsv', import.meta.url)
export function extractTrial(html) {
  // Parse only the known five-column NPS table. Reject a changed layout.
  const sheet = html.match(
    /<table\b[^>]*>(?:(?!<table\b)[\s\S])*?Prosecution or Defense[\s\S]*?<\/table>/i,
  )?.[0]
  if (!sheet) throw Error('Missing NPS witness table')
  const rows = [...sheet.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) =>
    [...m[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      c[1]
        .replace(/<[^>]*>/g, '')
        .replaceAll('&amp;', '&')
        .replace(/\s+/g, ' ')
        .trim(),
    ),
  )
  if (rows.shift()?.join('|') !== 'Name|Prosecution or Defense|Unit|Union (U) or Confederate (C)|Pages')
    throw Error('Unexpected NPS witness table headings')
  const text = [trialHeader, ...rows.map((r, i) => [i + 1, ...r].join('\t'))].join('\n') + '\n'
  trialIndex(text)
  return text
}
export function readTrial() {
  return trialIndex(readFileSync(file, 'utf8'))
}
// A printed page and a witness index row are different references.
export function trialResults(rows, args) {
  const byRow = args[0] === '--row'
  const result = byRow
    ? rows.filter((r) => String(r.row) === args[1])
    : searchTrial(rows, args.join(' '))
  if (byRow && (args.length !== 2 || !result.length))
    throw new RangeError('Expected --row followed by one NPS row number from 1 to ' + rows.length)
  return result.map((r) => {
    const p = people.find((person) => person.id === reviewedWitnesses.get(r.row))
    return { ...r, profile: p?.id ?? null, basis: p?.basis ?? null }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args[0] === '--import') {
    const text = extractTrial(readFileSync(args[1], 'utf8'))
    writeFileSync(file, text)
    console.log('Imported', trialIndex(text).length, 'trial index rows')
  } else {
    let result
    try {
      result = trialResults(readTrial(), args)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      console.error(error.message)
      process.exit(1)
    }
    console.log(
      'NPS trial index · Includes officials, guards and civilians. A listing alone cannot establish captivity.',
    )
    console.log(sources.NWT[1])
    console.table(result.map(({ ranges, ...row }) => row))
    for (const r of result) {
      for (const page of r.ranges) console.log(r.row, r.name, page.label, page.source)
      if (args[0] === '--row') {
        console.log(
          'https://owenkuss.github.io/andersonville-august-1864-public/records.html#trialRow=' + r.row,
        )
        const person = people.find((p) => p.id === r.profile)
        console.log(
          person ? person.name + ' · ' + person.note : 'No reviewed biography linked to this row.',
        )
      }
    }
  }
}
