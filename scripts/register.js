// Offline import of the state-by-state tables only. Preserve uncertain readings.
import { readFileSync, writeFileSync } from 'node:fs'
const [preface, body] = readFileSync('.cache/ransom.html', 'utf8').split('id="LIST_OF_THE_DEAD"')
const section = body.split('MEN THAT WERE HUNG.')[0]
// Use the edition's own anchors. Most occur *inside* the grave cell of
// the first row. A page break between tables applies to the next entry.
const pageMarkers = (html) => [...html.matchAll(/id="Page_(\d+)"/g)]
const first = Number(pageMarkers(preface).at(-1)[1])
const markers = pageMarkers(section)
const starts = [1]
if (first !== 193 || markers.length !== 93 || markers.some((m, i) => Number(m[1]) !== first + i + 1))
  throw Error('Check register pagination')
const table = [
  ['row', 'section', 'grave', 'nameAsPrinted', 'arm', 'unitCompany', 'monthDay', 'yearMark'],
]
let heading
for (const match of section.matchAll(
  /<p class="[^"]*pad8 fs90">([^<]+)\.<\/p>|<tr[^>]*>([\s\S]*?)<\/tr>/g,
)) {
  if (match[1]) {
    heading = match[1]
    continue
  }
  const cells = [...match[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) =>
    m[1]
      .replace(/<[^>]*>|\[\d+\]/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  )
  if (heading === 'UNITED STATES NAVY' && cells.length === 4) cells.splice(2, 0, '', '')
  if (cells[0] === '-' && heading === 'MISCELLANEOUS') cells[0] = ''
  if (!cells[1] || /^Total/i.test(cells[1])) continue
  if (cells.length !== 6 || !/^\d*$/.test(cells[0])) throw Error('Review ' + JSON.stringify(cells))
  while (markers.length && markers[0].index < match.index + match[0].length) {
    const marker = markers.shift()
    if (marker.index > match.index + match[0].indexOf('</td>') || table.length === starts.at(-1))
      throw Error('Review page ' + marker[1])
    starts.push(table.length)
  }
  table.push([table.length, heading, ...cells])
}
if (table.length !== 12417 || markers.length) throw Error('Source layout changed')
writeFileSync('data/register-pages.json', JSON.stringify({ first, starts }) + '\n')
writeFileSync('data/register.tsv', table.map((cells) => cells.join('\t')).join('\n') + '\n')
console.log('Assertions', table.length - 1)
