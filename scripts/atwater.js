import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// Public domain. Credit: Library of Congress, LCCN 01003304.
// Page and line refer to the LOC page-keyed OCR, not printed folios.
// A number or a string in this table is a reading, never a verified fact.
export function extract(pages) {
  const rows = ['scan\tline\tgraveOCR\tentryOCR\tdateOCR']
  for (let scan = 17; scan <= 90; scan++) {
    const lines = pages[scan].fulltext.split(/\r?\n/)
    for (const [i, line] of lines.entries()) {
      const match = /^\s*(\d{1,5})\s*[,.:]\s*([A-Za-z][^;\t]{1,96}?)\s*[,;:]\s*died\b(.*)$/i.exec(line)
      if (!match) continue
      const [, grave, entry, tail] = match
      const date = /^\s*([a-zA-Z]{3,9}\.?\s+\d{1,2})\b/.exec(tail)?.[1] ?? ''
      rows.push([scan, i + 1, grave, entry, date].join('\t'))
    }
  }
  return rows.join('\n') + '\n'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = JSON.parse(readFileSync('.cache/atwater.json', 'utf8'))
  const tsv = extract(source)
  const file = 'data/atwater.tsv'
  if (process.argv.includes('--check'))
    assert.equal(tsv, readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))
  else writeFileSync(file, tsv)
  console.log(tsv.split('\n').length - 2, 'Atwater OCR lines')
}
