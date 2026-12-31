import { nameMatcher, table } from './registers.js'

// Printed trial pagination starts 38 pages into the Library of Congress file.
export const trialHeader = 'row\tname\tparty\tunit\taffiliation\tpages'
// Two out-of-sequence ranges checked against the witness headings on
// printed pages 343 and 369. Preserve the NPS field verbatim in pages.
const headings = new Map([
  [88, ['Blair, A.G.', '323-345', '343-345']],
  [97, ['Smith, Charles E.', '36-371', '369-371']],
])
// Explicit matches to the testimony on the cited pages. An index entry
// is a pointer into a source, not a correction of the witness's account.
export const reviewedWitnesses = new Map([
  [4, 'barrows-av'],
  [5, 'kellogg-rh'],
  [6, 'alcoke-tc'],
  [7, 'corbett-b'],
  [8, 'brown-sd'],
  [9, 'brown-jd'],
  [12, 'keyser-jd'],
  [17, 'spring-aj'],
  [24, 'belcher-os'],
  [25, 'davidson-jk'],
  [29, 'hall-t'],
  [31, 'clancy-j'],
  [32, 'fairbanks-ob'],
  [33, 'clark-jn'],
  [34, 'halley-pv'],
  [35, 'kellogg-es'],
  [36, 'achuff-jr'],
  [37, 'bussinger-dw'],
  [38, 'terrell-hb'],
  [39, 'merton-r'],
  [40, 'maddox-f'],
  [41, 'adler-j'],
  [42, 'jennings-wh'],
  [43, 'way-tn'],
  [44, 'stearns-dh'],
  [45, 'kennell-a'],
  [46, 'scott-ww'],
  [47, 'pond-ls'],
  [48, 'mundy-r'],
  [49, 'kellogg-aa'],
  [50, 'smith-s'],
  [51, 'brunner-g'],
  [52, 'horne-th'],
  [53, 'corrigan-b'],
  [54, 'case-jw'],
  [56, 'williams-ct'],
  [57, 'tracy-p'],
  [58, 'crouse-w'],
  [61, 'pasque-j'],
  [62, 'marshall-je'],
  [64, 'crandall-ww'],
  [65, 'vanburen-w'],
  [68, 'bradley-p'],
  [69, 'fisher-j'],
  [70, 'lull-hc'],
  [71, 'delabaume-f'],
  [73, 'tibbles-ce'],
  [74, 'goldsmith-jh'],
  [75, 'culver-j'],
  [79, 'younker-jl'],
  [80, 'stone-jp'],
  [81, 'conway-g'],
  [82, 'orcott-ds'],
  [83, 'bogle-a'],
  [84, 'bull-w'],
  [86, 'burns-jh'],
  [88, 'blair-ag'],
  [89, 'russell-ch'],
  [90, 'ohare-b'],
  [91, 'walker-jb'],
  [92, 'snee-hr'],
  [96, 'riker-sm'],
  [97, 'smith-ce'],
  [99, 'henman-a'],
  [100, 'walsh-t'],
  [104, 'french-w'],
  [106, 'alden-je'],
  [107, 'tate-r'],
  [108, 'andrews-sjm'],
  [109, 'francis-wb'],
  [110, 'cain-ja'],
  [111, 'gray-gw'],
  [112, 'dyer-l'],
  [113, 'crandall-ww'],
  [129, 'bardo-v'],
  [130, 'guscetti-f'],
  [131, 'manoni-a'],
  [133, 'moesner-a'],
  [134, 'fechtner-gw'],
  [135, 'gleich-a'],
  [136, 'harris-ms'],
  [137, 'roth-f'],
  [145, 'kellogg-rh'],
  [151, 'dilley-bf'],
  [152, 'hille-fw'],
  [153, 'boate-ew'],
])
// These entries document the proceedings or discuss a different place.
// Keep the NPS fields verbatim even when the print heading differs.
const otherReferences = new Map([
  [1, 'The printed heading identifies commission clerk Mark D. Robinson. The index reads Wilson.'],
  [
    11,
    'Vanderkieft described treating returned prisoners at Annapolis. Martin E. Hogan’s separate testimony begins on printed page 86.',
  ],
  [28, 'Hosmer explained how he obtained a document from the War Department.'],
  [30, 'Balser treated returning prisoners in Jacksonville, Florida.'],
  [66, 'Wilson described military operations in Georgia.'],
  [67, 'Welling described his command at Albany, Georgia.'],
  [78, 'Moore reported on marking graves in the summer of 1865.'],
  [114, 'Marsh described his work for the United States Sanitary Commission.'],
  [132, 'Thuringer described captivity at Tuscaloosa in 1861.'],
  [143, 'Gilmore testified about a seizure of property while stationed at Norfolk.'],
  [154, 'Hunt identified a letter obtained in Richmond.'],
  [155, 'Statement of the accused.'],
  [156, 'Argument of the judge advocate.'],
  [157, 'Medical evidence near the close of the proceedings.'],
  [158, 'Review and closing material.'],
])
export function referenceNote(row) {
  if (reviewedWitnesses.has(row.row)) return null
  if (row.affiliation === 'C')
    return 'The park lists a Confederate affiliation. This entry is retained for context.'
  return otherReferences.get(row.row)
}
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

// These positions refer to the saved NPS table. Repeated appearances
// and similar names must stay separate, including at the ends of the index.
export function nearbyWitnesses(rows, key) {
  const index = rows.findIndex((row) => String(row.row) === key)
  return index === -1 ? [] : rows.slice(Math.max(0, index - 2), index + 3)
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
