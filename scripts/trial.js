import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { trialHeader, trialIndex, searchTrial } from '../src/trial.js'
import { sources } from '../src/identity.js'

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
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args[0] === '--import') {
    const text = extractTrial(readFileSync(args[1], 'utf8'))
    writeFileSync(file, text)
    console.log('Imported', trialIndex(text).length, 'trial index rows')
  } else {
    const result = searchTrial(readTrial(), args.join(' '))
    console.log(
      'NPS trial index · Includes officials, guards and civilians. A listing alone cannot establish captivity.',
    )
    console.log(sources.NWT[1])
    console.table(result.map(({ ranges, ...row }) => row))
    for (const r of result)
      for (const page of r.ranges) console.log(r.row, r.name, page.label, page.source)
  }
}
