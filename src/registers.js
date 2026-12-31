// Shared by offline research tools. Keep readings and verified profiles distinct.
import pages from '../data/register-pages.json' with { type: 'json' }
export function ransomPage(row) {
  if (!/^[1-9]\d*$/.test(String(row)) || Number(row) > 12416) throw Error('Invalid Ransom row')
  return pages.first + pages.starts.findLastIndex((start) => start <= Number(row))
}
export const ransomURL = (page) =>
  'https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#Page_' + page
export const atwaterPage = (scan) =>
  'https://www.loc.gov/resource/gdcmassbookdig.listofunionsoldi01atwa/?sp=' + scan
export const normalize = (s) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
// Preserve substring lookup for partial transcriptions. Also match full
// words in any order so a printed surname-first name is discoverable.
// Consume a word at most once. Never expand initials or guess a spelling.
const words = (s) =>
  s
    .split(/[\s,.;:()]+/)
    .map(normalize)
    .filter(Boolean)
export function nameMatcher(query) {
  const term = normalize(query),
    parts = words(query)
  return (label) => {
    if (normalize(label).includes(term)) return true
    if (parts.length < 2) return false
    const tokens = words(label)
    return parts.every((part) => {
      const at = tokens.indexOf(part)
      if (at < 0) return false
      tokens.splice(at, 1)
      return true
    })
  }
}
export function table(raw) {
  return raw
    .replace(/\r/g, '')
    .split('\n')
    .slice(1)
    .filter(Boolean)
    .map((s) => s.split('\t'))
}
export function byGrave(rows) {
  const index = new Map()
  for (const row of rows) {
    const grave = row[2]
    if (!grave) continue
    if (!index.has(grave)) index.set(grave, [])
    index.get(grave).push(row)
  }
  return index
}
// Keep every transcription. A hit on either side retrieves the full group,
// including differently spelled names at that number. Blank numbers must never
// match each other and are browsable separately in the Ransom rows.
export function graveGroups(rows, ocr, kind, name = '') {
  const r = byGrave(rows),
    a = byGrave(ocr)
  const match = nameMatcher(name)
  const result = []
  for (const grave of new Set([...r.keys(), ...a.keys()])) {
    const ransom = r.get(grave) ?? [],
      atwater = a.get(grave) ?? []
    const key = !ransom.length
      ? 'atwater'
      : !atwater.length
        ? 'ransom'
        : ransom.length === 1 && atwater.length === 1
          ? 'both'
          : 'multiple'
    if (key !== kind) continue
    if (
      name &&
      (name.startsWith('#')
        ? name.slice(1) !== grave
        : !ransom.some((row) => match(row[3])) && !atwater.some((row) => match(row[3])))
    )
      continue
    result.push({ grave, ransom, atwater })
  }
  return result.sort((x, y) => Number(x.grave) - Number(y.grave))
}

export function compareGraves(ransom, atwater) {
  const earlier = byGrave(atwater),
    later = byGrave(ransom)
  let oneToOne = 0,
    ambiguous = 0,
    missing = 0
  for (const [grave, records] of later) {
    const n = earlier.get(grave)?.length ?? 0
    if (!n) missing++
    else if (n === 1 && records.length === 1) oneToOne++
    else ambiguous++
  }
  return { oneToOne, ambiguous, missing }
}
function registerRow(index, earlier) {
  return ([row, section, grave, printed, arm, unit, day, year]) => ({
    row,
    page: ransomPage(row),
    section,
    grave,
    printed,
    arm,
    unit,
    day,
    year,
    readings: index.get(grave)?.length || 0,
    atwater: earlier.get(grave)?.length || 0,
  })
}
function matchingRows(rows, include, name) {
  const matches = nameMatcher(name)
  const grave = name.startsWith('#')
  const map = registerRow(byGrave(rows), new Map())
  return rows.filter((r) => include(r) && (grave ? r[2] === name.slice(1) : matches(r[3]))).map(map)
}
export function sectionRows(rows, section, name = '') {
  return matchingRows(rows, (r) => r[1] === section, name)
}
// Use the transcription number, even where two rows share a grave or
// the grave is missing. Never carry ditto marks across a section break.
export function nearbyRows(rows, key) {
  const at = rows.findIndex((r) => r[0] === key)
  if (at < 0) return []
  return rows
    .slice(Math.max(0, at - 2), at + 3)
    .filter((r) => r[1] === rows[at][1])
    .map(registerRow(byGrave(rows), new Map()))
}
// Match only literal month and day readings. The year column can be
// empty or inconsistent, so never carry a mark down from a previous row.
export function augustRows(rows, day, name = '') {
  if (!/^(?:[1-9]|[12]\d|3[01])$/.test(String(day))) return []
  return matchingRows(rows, (r) => r[6] === 'Aug ' + day, name)
}

export function searchReadings(rows, ocr, name, section = '') {
  const term = normalize(name),
    state = normalize(section)
  if (!term) throw Error('Enter a name or # followed by a grave number')
  const grave = name.startsWith('#')
  if (grave && !/^#\d+$/.test(name)) throw Error('Use # followed by digits')
  const matches = nameMatcher(name)
  const index = byGrave(rows),
    earlier = byGrave(ocr)
  const register = rows
    .filter((r) => (grave ? r[2] === term : matches(r[3])) && normalize(r[1]).includes(state))
    .map(registerRow(index, earlier))
  const selected = new Set(register.map((r) => r.grave).filter(Boolean))
  const atwater = ocr
    .filter((r) => selected.has(r[2]) || (!state && (grave ? r[2] === term : matches(r[3]))))
    .map(atwaterReading(index, earlier))
  return { register, atwater }
}

// The OCR omits rows. Keep the indexed order and never continue across scans.
export function nearbyReadings(rows, ocr, key) {
  const at = ocr.findIndex(([scan, line]) => scan + '-' + line === key)
  if (at < 0) return []
  return ocr
    .slice(Math.max(0, at - 2), at + 3)
    .filter((r) => r[0] === ocr[at][0])
    .map(atwaterReading(byGrave(rows), byGrave(ocr)))
}
function atwaterReading(index, earlier) {
  return ([scan, line, grave, entry, date]) => ({
    scan,
    line,
    grave,
    entry,
    date,
    readings: earlier.get(grave).length,
    ransom: (index.get(grave) || []).map((r) => r[0]).join(', '),
    source: atwaterPage(scan),
  })
}

// A partially served list must not look like an empty search result.
export function checkedList(raw, id) {
  const ransom = id === 'ransom'
  if (!ransom && id !== 'atwater') throw Error('Unknown register')
  const header = ransom
    ? 'row\tsection\tgrave\tnameAsPrinted\tarm\tunitCompany\tmonthDay\tyearMark'
    : 'scan\tline\tgraveOCR\tentryOCR\tdateOCR'
  if (raw.split(/\r?\n/, 1)[0] !== header) throw Error('Invalid register header for ' + id)
  const rows = table(raw)
  if (rows.length !== (ransom ? 12416 : 10707)) throw Error('Incomplete register')
  const seen = new Set()
  for (const r of rows) {
    const key = ransom ? r[0] : r[0] + '-' + r[1]
    const valid = ransom
      ? r.length === 8 &&
        /^[1-9]\d*$/.test(r[0]) &&
        Number(r[0]) <= rows.length &&
        r[1] &&
        /^\d*$/.test(r[2])
      : r.length === 5 &&
        /^\d{2}$/.test(r[0]) &&
        Number(r[0]) >= 17 &&
        Number(r[0]) <= 90 &&
        /^[1-9]\d*$/.test(r[1]) &&
        Number.isSafeInteger(Number(r[1])) &&
        /^\d{1,5}$/.test(r[2])
    if (!valid || !r[3] || seen.has(key)) throw Error('Invalid register row')
    seen.add(key)
  }
  return rows
}
