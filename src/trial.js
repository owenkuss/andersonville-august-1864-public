import { nameMatcher, table } from './registers.js'

// Printed trial pagination starts 38 pages into the Library of Congress file.
export const trialHeader = 'row\tname\tparty\tunit\taffiliation\tpages'
// Two out-of-sequence ranges checked against the witness headings on
// printed pages 343 and 369. Preserve the NPS field verbatim in pages.
const headings = new Map([
  [88, ['Blair, A.G.', '323-345', '343-345']],
  [97, ['Smith, Charles E.', '36-371', '369-371']],
])
export const trialPdf =
  'https://tile.loc.gov/storage-services/service/ll/llmlp/Wirz-trial/Wirz-trial.pdf'
export function pageRanges(pages) {
  return pages.split(/, */).map((label) => {
    const match = /^(\d+)(?:-(\d+))?$/.exec(label)
    const first = Number(match?.[1]),
      last = Number(match?.[2] ?? first)
    if (!match || first < 1 || last < first || last > 814) throw Error('Invalid printed pages: ' + label)
    return { label, first, last, source: trialPdf + '#page=' + (first + 38) }
  })
}

export function trialIndex(text) {
  if (text.split(/\r?\n/, 1)[0] !== trialHeader) throw Error('Unexpected witness index columns')
  const rows = table(text)
  if (rows.length !== 158) throw Error('Incomplete 2019 witness index')
  return rows.map((fields, i) => {
    const [row, name, party, unit, affiliation, pages] = fields
    if (
      fields.length !== 6 ||
      row !== String(i + 1) ||
      !name.trim() ||
      !['P', 'D', '-', ''].includes(party) ||
      !['U', 'C', '-', ''].includes(affiliation)
    )
      throw Error('Invalid witness index row ' + (i + 1))
    const correction = headings.get(i + 1)
    if (correction && (name !== correction[0] || pages !== correction[1]))
      throw Error('Recheck witness heading on row ' + row)
    const navigation = correction?.[2] ?? pages
    return {
      row: Number(row),
      name,
      party,
      unit,
      affiliation,
      pages,
      navigation,
      ranges: pageRanges(navigation),
    }
  })
}
export function searchTrial(index, query) {
  const q = query.trim()
  if (q.startsWith('#')) return []
  if (/^\d+$/.test(q))
    return index.filter((r) =>
      r.ranges.some(({ first, last }) => first <= Number(q) && Number(q) <= last),
    )
  if (q && !/[A-Za-z0-9]/.test(q)) return []
  const matches = nameMatcher(q)
  return index.filter((r) => matches(r.name) || matches(r.unit))
}
