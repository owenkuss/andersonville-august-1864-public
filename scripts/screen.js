import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { date } from '../src/identity.js'

// Keep source record numbers even for quoted multiline fields. Reject
// broken delimiters rather than shifting dates into the wrong columns.
export function records(raw, separator) {
  if (![',', '\t'].includes(separator)) throw Error('Expected CSV or TSV')
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (text.includes('\u0000') || text.includes('\ufffd'))
    throw Error('Save a UTF-8 copy before screening')
  const rows = []
  let fields = [],
    value = '',
    quoted = false,
    closed = false,
    line = 1,
    start = 1
  for (let i = 0; i <= text.length; i++) {
    const c = i === text.length ? '\n' : text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else {
        value += c
        if (c === '\n') line++
      }
    } else if (c === separator || c === '\n') {
      fields.push(value.trim())
      if (c === '\n') {
        if (fields.length !== 1 || fields[0]) rows.push({ line: start, fields })
        fields = []
        start = ++line
      }
      value = ''
      closed = false
    } else if (c === '"' && !value && !closed) {
      quoted = true
    } else {
      if (c === '"' || closed) throw Error('Invalid quoting on line ' + line)
      value += c
    }
  }
  if (quoted) throw Error('Unclosed field on line ' + start)
  return rows
}

function valid(d) {
  if (!d) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
  const t = new Date(d)
  return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === d
}

function check({ capture, arrival, departure, death }) {
  const values = [capture, arrival, departure, death].filter(Boolean)
  if (!values.every(valid)) return 'invalidDate'
  if (values.some((v, i) => i && values[i - 1] > v)) return 'conflict'
  if (capture > date || arrival > date || (departure && departure < date) || (death && death < date))
    return 'outside'
  if (values.includes(date)) return 'boundary'
  if (arrival && departure && arrival < date && departure > date) return 'spans'
  return 'incomplete'
}

export function screen(raw, separator = ',') {
  const [header, ...rows] = records(raw, separator)
  if (!header || !rows.length) throw Error('Missing header or records')
  const keys = header.fields.map((k) => k.toLowerCase())
  if (
    !keys.includes('id') ||
    !keys.includes('name') ||
    !keys.includes('arrival') ||
    !keys.includes('departure') ||
    keys.includes('') ||
    new Set(keys).size !== keys.length
  )
    throw Error('Use unique headings including id, name, arrival and departure')
  const totals = { spans: 0, boundary: 0, outside: 0, incomplete: 0, invalidDate: 0, conflict: 0 }
  const ids = new Map()
  const review = rows.map(({ line, fields }) => {
    if (fields.length !== keys.length) throw Error('Column count mismatch on line ' + line)
    const read = (key) => fields[keys.indexOf(key)] || ''
    const id = read('id')
    if (!id || !read('name')) throw Error('Missing ID or name on line ' + line)
    ids.set(id, (ids.get(id) || 0) + 1)
    const status = check({
      capture: read('capture'),
      arrival: read('arrival'),
      departure: read('departure'),
      death: read('death'),
    })
    totals[status]++
    return { line, id, status }
  })
  const order = Object.keys(totals)
  for (const row of review) row.repeatedId = ids.get(row.id) > 1
  review.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.line - b.line)
  return { date, records: review.length, totals, review }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2]
  const type = extname(file || '').toLowerCase()
  if (!['.csv', '.tsv'].includes(type)) throw Error('Supply an extract ending in .csv or .tsv')
  const result = screen(readFileSync(file, 'utf8'), type === '.tsv' ? '\t' : ',')
  console.log(JSON.stringify(result, null, 2))
}
