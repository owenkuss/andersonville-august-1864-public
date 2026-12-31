import { reasons, profileGroup, people, age, sources, serviceUnits, present } from './identity.js'
import { ransomURL as sourcePage, nearbyRows, nearbyReadings } from './registers.js'
import {
  graveGroups,
  augustRows,
  sectionRows,
  normalize,
  checkedList,
  searchReadings,
} from './registers.js'
import { namesFor, profileMatcher } from './profile-names.js'
import ransomURL from '../data/register.tsv?url'
import atwaterURL from '../data/atwater.tsv?url'

import trialText from '../data/trial.tsv?raw'
import { trialIndex, searchTrial, reviewedWitnesses, nearbyWitnesses, referenceNote } from './trial.js'
const trialRows = trialIndex(trialText)
const witnessesInWalk = new Set(present.map((p) => p.id))
const trialGroups = new Map([
  ['', trialRows],
  ['reviewed', trialRows.filter((row) => reviewedWitnesses.has(row.row))],
  ['other', trialRows.filter((row) => referenceNote(row))],
  ['walk', trialRows.filter((row) => witnessesInWalk.has(reviewedWitnesses.get(row.row)))],
])
const testimonyByProfile = new Map()
for (const row of trialRows) {
  const id = reviewedWitnesses.get(row.row)
  if (!id) continue
  if (!testimonyByProfile.has(id)) testimonyByProfile.set(id, [])
  testimonyByProfile.get(id).push(row)
}
const $ = (id) => document.getElementById(id)
const scope = $('scope'),
  witness = $('witness'),
  comparison = $('comparison'),
  unit = $('unit'),
  day = $('day'),
  section = $('section'),
  counts = new Map()
for (const key of [...serviceUnits.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
  const label = key === 'unknown' ? 'Unit unknown' : key
  unit.add(new Option(label + ' · ' + serviceUnits.get(key).length, key))
}
for (let i = 1; i <= 31; i++) day.add(new Option('August ' + i, String(i), i === 17, i === 17))
const field = $('query'),
  form = field.form
const labels = {
  entry: 'Dated entry',
  interval: 'Presence inferred',
  unknown: 'Date unresolved',
  excluded: 'Outside the date',
  detail: 'Work detail',
}
function el(tag, text, parent) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  parent.append(node)
  return node
}
function link(parent, text, url) {
  const a = el('a', text, parent)
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
}
function profile(p, match) {
  const d = el('details', null, $('profiles'))
  const title = el('summary', null, d)
  el('strong', p.name, title)
  el('span', labels[p.basis], title)
  const variants = namesFor(p)
  if (match && match !== p.name) el('small', 'Matched ' + match, title)
  el(
    'p',
    [p.rank, p.regiment, p.company && 'Company ' + p.company, p.state, age(p) && 'Age ' + age(p)]
      .filter(Boolean)
      .join(' · ') || 'Service details unknown',
    d,
  )
  const dates = [
    p.birth && 'Born ' + p.birth,
    p.capture && 'Captured ' + p.capture,
    p.location,
    p.arrival && 'Arrived ' + p.arrival,
    p.departure && 'Departed ' + p.departure,
  ].filter(Boolean)
  if (dates.length) el('p', dates.join(' · '), d)
  el('p', p.note, d)
  el('p', p.outcome || 'Outcome unknown', d)
  for (const v of variants) link(d, 'Name in source · ' + v.name + ' ↗', sources[v.source][1])
  for (const source of p.sources) link(d, ...sources[source])
  if (scope.value !== 'rations' && p.sources.includes('CBCM')) {
    const group = el('a', 'Compare all five men in the May 23 ration group', d)
    group.href = '#scope=rations'
    group.className = 'rationGroup'
  }
  if (p.regiment && serviceUnits.get(p.regiment).length > 1 && scope.value !== 'units') {
    const group = el('a', 'Compare biographies · ' + p.regiment, d)
    group.href = '#' + new URLSearchParams({ scope: 'units', unit: p.regiment })
    group.className = 'unitGroup'
  }
  for (const testimony of testimonyByProfile.get(p.id) ?? []) {
    const ref = el('a', 'Witness index · ' + testimony.name + ' · row ' + testimony.row, d)
    ref.className = 'witnessLink'
    ref.href = '#trialRow=' + testimony.row
  }
  if (present.includes(p)) {
    const entry = el('a', 'Start a walk near this figure', d)
    entry.href = './?near=' + encodeURIComponent(p.id)
    entry.className = 'entryView'
    el('small', 'The position and appearance are reconstructed.', d)
  }
  const direct = el('a', 'Link to this biography', d)
  direct.href = '#profile=' + encodeURIComponent(p.id)
  direct.className = 'profileLink'
  direct.setAttribute('aria-label', 'Link to the biography of ' + p.name)
}
function trialRow(li, r) {
  el('strong', r.name, li)
  const role = { P: 'Prosecution', D: 'Defense' }[r.party]
  const affiliation = { U: 'Union', C: 'Confederate' }[r.affiliation]
  const unit = ['-', 'n/a'].includes(r.unit) ? '' : r.unit
  el('span', [role, unit, affiliation, 'NPS row ' + r.row].filter(Boolean).join(' · '), li)
  if (r.pages !== r.navigation)
    el('span', 'The park lists ' + r.pages + '. Links follow the printed heading.', li)
  for (const page of r.ranges)
    link(li, (page.first === page.last ? 'Page ' : 'Pages ') + page.label + ' ↗', page.source)
  const witness = people.find((p) => p.id === reviewedWitnesses.get(r.row))
  if (witness) {
    el('small', labels[witness.basis], li)
    const ref = el('a', 'Biography · ' + witness.name, li)
    ref.className = 'trialProfile'
    ref.href = '#profile=' + encodeURIComponent(witness.id)
    if (r.row === 56) el('small', 'The index gives New York. The testimony gives New Jersey.', li)
    if (r.row === 9) el('small', 'The index shortens the name. Check the printed heading.', li)
  } else {
    el('small', referenceNote(r), li)
    if (r.row === 11) el('a', 'Separate testimony · Martin E. Hogan', li).href = '#profile=hogan-me'
  }
}
function trialList(rows) {
  if (!rows.length) return
  list(
    'trial',
    rows,
    'Wirz trial · 1865',
    'The index includes guards, officials and civilians. A listing alone cannot establish imprisonment. Links open the Library of Congress PDF at the first page of each span.',
  )
  link($('trial'), 'View the National Park Service index ↗', sources.NWT[1])
}
function list(id, rows, title, sub, selected) {
  if (!rows.length) return
  const parent = $(id)
  el('h2', title + ' · ' + rows.length, parent)
  el('p', sub, parent)
  const ul = el('ul', null, parent),
    more = el('button', 'Show more', parent)
  let rendered = 0
  const next = (limit = rendered + 25) => {
    for (const r of rows.slice(rendered, limit)) {
      const li = el('li', null, ul)
      rendered++
      if (id === 'trial') {
        trialRow(li, r)
        if (selected === r.row) {
          li.setAttribute('aria-current', 'true')
          li.tabIndex = -1
          el('b', 'Selected row', li)
        } else {
          const ref = el('a', 'View row ' + r.row + ' in context', li)
          ref.href = '#trialRow=' + r.row
        }
        continue
      }
      if (r.grave) {
        const b = el('button', '#' + r.grave, li)
        const row = rendered - 1
        b.setAttribute('aria-label', 'Compare all readings for grave ' + r.grave)
        b.onclick = () => {
          history.replaceState({ ...history.state, returnTo: { id, row, grave: r.grave } }, '')
          scope.value = 'all'
          visit('#' + r.grave, true)
        }
      } else el('span', 'Grave unknown', li)
      if (id === 'comparisons') {
        const pair = el('div', null, li)
        pair.className = 'readings'
        const left = el('div', null, pair),
          right = el('div', null, pair)
        if (!r.ransom.length) el('span', 'No indexed Ransom reading', left)
        if (!r.atwater.length) el('span', 'No indexed Atwater reading', right)
        for (const [row, section, , printed, arm, unit, date, year] of r.ransom) {
          const line = el('span', null, left)
          el('a', 'Ransom · Row ' + row, line).href = '#row=' + row
          el('strong', printed, line)
          el(
            'small',
            [section, arm, unit, date, year && 'Year mark ' + year].filter(Boolean).join(' · '),
            line,
          )
        }
        for (const [scan, line, , entry, date] of r.atwater) {
          const item = el('span', null, right)
          el('a', 'Atwater · Scan ' + scan + ', line ' + line, item).href = '#ocr=' + scan + '-' + line
          el('strong', entry, item)
          el('small', date || 'Date unclear', item)
        }
        continue
      }
      el('strong', r.printed || r.entry, li)
      if (id === 'ransom') {
        el(
          'span',
          [
            r.section,
            r.arm,
            r.unit,
            r.day,
            scope.value === 'august' || selected
              ? r.year
                ? 'Year mark ' + r.year
                : 'Year blank'
              : r.year,
            'Row ' + r.row,
          ]
            .filter(Boolean)
            .join(' · '),
          li,
        )
        link(li, 'Open page ' + r.page + ' ↗', sourcePage(r.page))
      } else {
        el(
          'span',
          [r.date || 'Date unclear', 'OCR line ' + r.line, r.ransom && 'Ransom rows ' + r.ransom]
            .filter(Boolean)
            .join(' · '),
          li,
        )
        link(li, 'Open scan ' + r.scan + ' ↗', r.source)
      }
      const isRow = id === 'ransom'
      const key = isRow ? r.row : r.scan + '-' + r.line
      if (selected === key) {
        li.setAttribute('aria-current', 'true')
        li.tabIndex = -1
        el('b', isRow ? 'Selected row' : 'Selected line', li)
      } else {
        const context = el('a', isRow ? 'View row ' + r.row + ' in context' : 'View line in context', li)
        context.href = (isRow ? '#row=' : '#ocr=') + key
      }
      if (r.readings > 1) el('span', 'Repeated number · ' + r.readings + ' readings in this source', li)
    }
    more.hidden = rendered >= rows.length
    if (!more.hidden) {
      more.textContent = 'Show ' + Math.min(25, rows.length - rendered) + ' more'
      more.setAttribute('aria-label', more.textContent + ' from ' + title + ' (' + rendered + ' shown)')
    }
  }
  // Store pagination in the current history entry only. Bookmarks stay compact.
  const saved = history.state?.shown?.[id]
  next(Number.isInteger(saved) && saved > 25 ? Math.min(rows.length, saved) : 25)
  const marker = history.state?.returnTo
  if (marker?.id === id && rows[marker.row]?.grave === marker.grave) {
    const target = ul.children[marker.row]?.querySelector('button')
    if (target) {
      history.replaceState({ ...history.state, returnTo: null }, '')
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'center' })
    }
  }
  more.onclick = () => {
    const at = rendered
    next()
    history.replaceState({ ...history.state, shown: { ...history.state?.shown, [id]: rendered } }, '')
    const focus = ul.children[at]
    focus.tabIndex = -1
    focus.focus()
  }
}
async function read(url, id) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), cache: 'no-cache' })
  if (!response.ok) throw Error('Could not load ' + id)
  return checkedList(await response.text(), id)
}
let a = [],
  b = []
const state = { ransom: 'loading', atwater: 'loading' }
const loaded = (id) => state[id] === 'ready'
function count(id, n, one, many) {
  if (loaded(id)) return n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many)
  return (id === 'ransom' ? 'Ransom' : 'Atwater') + ' ' + state[id]
}
function displayRegister(value) {
  if (!loaded('ransom')) {
    $('status').textContent = 'Ransom register ' + state.ransom + '.'
    return
  }
  if (scope.value === 'august') {
    if (!day.value) {
      $('status').textContent = 'Choose a printed day from August 1 through 31.'
      return
    }
    const rows = augustRows(a, day.value, value)
    const blank = rows.filter((r) => !r.year).length
    $('status').textContent =
      rows.length +
      ' register ' +
      (rows.length === 1 ? 'entry' : 'entries') +
      ' marked Aug ' +
      day.value +
      (rows.length ? ' · ' + blank + ' with no year mark' : ' · Try another day or spelling.')
    list(
      'ransom',
      rows,
      'Ransom · 1881',
      'These are transcribed dates in a burial list. Blank years stay blank. The number of rows cannot establish a daily death toll or presence inside the stockade. Select a grave to compare the readings.',
    )
    return
  }
  if (!section.value) {
    $('status').textContent = 'Choose a section to browse or search the 1881 register.'
    return
  }
  const rows = sectionRows(a, section.value, value)
  const total = counts.get(section.value)
  $('status').textContent =
    rows.length.toLocaleString('en-US') +
    ' of ' +
    total.toLocaleString('en-US') +
    ' Ransom entries · ' +
    section.selectedOptions[0].textContent
  list(
    'ransom',
    rows,
    'Ransom · 1881',
    'The headings follow the printed register. Select a grave to compare every indexed reading across both lists.',
  )
  if (!rows.length) $('status').textContent += ' · Try another section or spelling.'
}
function updateSearchControls() {
  $('sectionPicker').hidden = scope.value !== 'sections'
  $('comparisonPicker').hidden = scope.value !== 'compare'
  $('dayPicker').hidden = scope.value !== 'august'
  $('unitPicker').hidden = scope.value !== 'units'
  $('trialPicker').hidden = scope.value !== 'trial'

  const trial = scope.value === 'trial'
  const units = scope.value === 'units'
  $('queryLabel').textContent = trial
    ? 'Name, unit or printed page'
    : units
      ? 'Name (optional)'
      : 'Name or grave number'
  field.placeholder = trial
    ? 'Surname, 12th USCT or 233'
    : units
      ? 'Leave blank to browse'
      : 'Surname or #3664'
  const examples = { Gibson: 'Kellogg', Baty: '12th USCT', '#3664': '233' }
  for (const button of form.querySelectorAll('[data-term]'))
    button.textContent = trial ? examples[button.dataset.term] : button.dataset.term
}
function search(value, refocus = false, preserveProfiles = false) {
  $('sources').replaceChildren()
  updateSearchControls()
  if (!preserveProfiles) field.value = value
  if (refocus) field.focus()
  const all = scope.value === 'all'
  for (const id of preserveProfiles
    ? ['ransom', 'atwater', 'comparisons']
    : ['profiles', 'trial', 'ransom', 'atwater', 'comparisons'])
    $(id).replaceChildren()
  const name = value.trim()
  if (scope.value === 'trial') {
    const pool = trialGroups.get(witness.value)
    const results = searchTrial(pool, name)
    $('status').textContent =
      results.length +
      ' of ' +
      pool.length +
      ' trial references' +
      (witness.value === 'walk'
        ? ' linked to figures in the walk'
        : witness.value === 'reviewed'
          ? ' with biographies'
          : witness.value === 'other'
            ? ' without a prisoner biography'
            : '') +
      (!results.length
        ? witness.value
          ? ' · Try All references or a different spelling.'
          : ' · Try a name, unit or printed page such as 233.'
        : '')
    trialList(results)
    return
  }
  if ((name && !normalize(name)) || (name.startsWith('#') && !/^#\d+$/.test(name))) {
    $('status').textContent = 'Use a surname or a grave number such as #3664.'
    return
  }
  if (scope.value === 'compare') {
    if (!loaded('ransom') || !loaded('atwater')) {
      $('status').textContent =
        'Comparison needs both lists. Ransom ' + state.ransom + ' · Atwater ' + state.atwater + '.'
      return
    }
    const groups = graveGroups(a, b, comparison.value, name)
    $('status').textContent =
      groups.length.toLocaleString('en-US') +
      (groups.length === 1 ? ' grave number' : ' grave numbers') +
      ' · ' +
      comparison.selectedOptions[0].textContent
    if (!groups.length) $('status').textContent += ' · Try another group or spelling.'
    list(
      'comparisons',
      groups,
      'Burial list comparison',
      'Each number groups all readings, including different names. A number alone cannot identify a person. Missing OCR lines may still be present in the original. Unnumbered entries remain in the register.',
    )
    return
  }
  if (scope.value === 'sections' || scope.value === 'august') return displayRegister(name)
  if (!all && name.startsWith('#')) {
    $('status').textContent = 'Choose All records to compare grave numbers.'
    return
  }
  const pool = profileGroup(scope.value, unit.value)
  const matches = profileMatcher(name)
  const reviewed = name.startsWith('#') ? [] : pool.filter(matches)
  const { register, atwater } = name && all ? searchReadings(a, b, name) : { register: [], atwater: [] }
  $('status').textContent = !name
    ? [
        count('ransom', a.length, 'Ransom entry', 'Ransom entries'),
        count('atwater', b.length, 'unverified Atwater reading', 'unverified Atwater readings'),
      ].join(' · ')
    : [
        reviewed.length + (reviewed.length === 1 ? ' biography' : ' biographies'),
        count('ransom', register.length, 'Ransom entry', 'Ransom entries'),
        count('atwater', atwater.length, 'Atwater reading', 'Atwater readings'),
      ].join(' · ')
  const trial = all && name && !/^\d+$/.test(name) ? searchTrial(trialRows, name) : []
  if (trial.length)
    $('status').textContent +=
      ' · ' + trial.length + (trial.length === 1 ? ' trial reference' : ' trial references')
  if (!preserveProfiles) trialList(trial)
  if (!all) {
    const explanation = reasons[scope.value]
    $('status').textContent = reviewed.length + ' of ' + pool.length + ' profiles · ' + explanation
  }
  if (
    name &&
    (!all || (loaded('ransom') && loaded('atwater'))) &&
    !trial.length &&
    !reviewed.length &&
    !register.length &&
    !atwater.length
  ) {
    $('status').textContent += ' · Try a surname or a different spelling.'
  }
  if (reviewed.length && !preserveProfiles) {
    el('h2', 'Reviewed biographies · ' + reviewed.length, $('profiles'))
    reviewed.forEach((p) => profile(p, matches(p)))
  }
  list(
    'ransom',
    register,
    'Ransom · 1881',
    'Select a grave number to compare every indexed reading for it.',
  )
  list(
    'atwater',
    atwater,
    'Atwater · 1866',
    'Unverified machine text. Includes entries with the same grave numbers even when names differ. Check the Library of Congress scans.',
  )
  // Keep the search fragment intact when moving between long result sets.
  const groups = [
    ['profiles', 'Biographies'],
    ['trial', 'Wirz trial'],
    ['ransom', 'Ransom'],
    ['atwater', 'Atwater'],
  ].filter(([id]) => $(id).querySelector('h2'))
  if (groups.length > 1) {
    el('span', 'Jump to', $('sources'))
    for (const [id, label] of groups) {
      const button = el('button', label, $('sources'))
      button.setAttribute('aria-controls', id)
      button.onclick = () => {
        const heading = $(id).querySelector('h2')
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
        heading.scrollIntoView({ block: 'center' })
      }
    }
  }
}
// Keep searches in the fragment so they remain local to the browser.
// Profile URLs use stable IDs even if the displayed spelling changes.
function visit(value, refocus = false) {
  const params = new URLSearchParams()
  if (scope.value !== 'all') params.set('scope', scope.value)
  if (scope.value === 'sections' && section.value) params.set('section', section.value)
  if (scope.value === 'compare') params.set('group', comparison.value)
  if (scope.value === 'august') params.set('day', day.value)
  if (scope.value === 'trial' && witness.value) params.set('witness', witness.value)
  if (scope.value === 'units' && unit.value) params.set('unit', unit.value)
  if (value.trim()) params.set('q', value.trim())
  const hash = params.size ? '#' + params.toString() : ''
  if (hash !== location.hash) history.pushState(null, '', location.pathname + location.search + hash)
  search(value, refocus)
}
function openRow(key, id = 'ransom') {
  scope.value = 'all'
  search('')
  const ocr = id === 'atwater'
  if (!loaded(id)) {
    $('status').textContent = (ocr ? 'Atwater list ' : 'Ransom register ') + state[id] + '.'
    return
  }
  const rows = ocr ? nearbyReadings(a, b, key) : nearbyRows(a, key)
  if (!rows.length) {
    $('status').textContent = ocr
      ? 'This link does not match an indexed Atwater line.'
      : 'This link does not match a Ransom register row.'
    return
  }
  $('status').textContent = ocr
    ? 'Atwater · Scan ' + rows[0].scan + ' · OCR line ' + key.split('-')[1]
    : 'Ransom register · Row ' + key
  list(
    id,
    rows,
    ocr ? 'Nearby readings' : 'Nearby entries',
    ocr
      ? 'Unverified machine text. Up to two indexed readings on each side from this scan. Lines may be missing. Check the original image.'
      : 'Up to two rows on either side in the same printed section. Blank fields and ditto marks have not been expanded.',
    key,
  )
  if (!$(id).contains(document.activeElement)) {
    const current = $(id).querySelector('[aria-current]')
    current.focus({ preventScroll: true })
    current.scrollIntoView({ block: 'center' })
  }
}
function openTrialRow(key) {
  scope.value = 'trial'
  witness.value = ''
  updateSearchControls()
  for (const section of ['sources', 'profiles', 'trial', 'ransom', 'atwater', 'comparisons'])
    $(section).replaceChildren()
  const rows = nearbyWitnesses(trialRows, key)
  const current = rows.find((r) => String(r.row) === key)
  field.value = current?.name ?? ''
  if (!current) {
    $('status').textContent = 'This link does not match an NPS witness index row.'
    return
  }
  $('status').textContent = 'NPS witness index · Row ' + current.row + ' of ' + trialRows.length
  list(
    'trial',
    rows,
    'Nearby trial references',
    'Rows follow the park index in order. It includes officials and civilians as well as prisoners. Search the selected name to compare other appearances.',
    current.row,
  )
  link($('trial'), 'View the National Park Service index ↗', sources.NWT[1])
  const selected = $('trial').querySelector('[aria-current]')
  selected.focus({ preventScroll: true })
  selected.scrollIntoView({ block: 'center' })
}
function restore() {
  const params = new URLSearchParams(location.hash.slice(1))
  if (params.has('row')) return openRow(params.get('row'))
  if (params.has('ocr')) return openRow(params.get('ocr'), 'atwater')
  if (params.has('trialRow')) return openTrialRow(params.get('trialRow'))
  const id = params.get('profile')
  if (id !== null) {
    const p = people.find((p) => p.id === id)
    scope.value = 'all'
    updateSearchControls()
    if (!p) {
      search('')
      $('status').textContent =
        'This profile link does not match a reviewed biography. Search the records below.'
      return
    }
    field.value = p.name
    $('sources').replaceChildren()
    for (const section of ['profiles', 'trial', 'ransom', 'atwater', 'comparisons'])
      $(section).replaceChildren()
    $('status').textContent = 'Reviewed biography · Search this name to compare the burial lists.'
    profile(p)
    const card = $('profiles').querySelector('details')
    card.open = true
    card.querySelector('summary').focus({ preventScroll: true })
    card.scrollIntoView({ block: 'nearest' })
    return
  }
  const filter = params.get('scope')
  scope.value =
    filter === 'compare' ||
    filter === 'sections' ||
    filter === 'august' ||
    filter === 'trial' ||
    Object.hasOwn(reasons, filter)
      ? filter
      : 'all'
  day.value = filter === 'august' ? (params.get('day') ?? '17') : '17'
  comparison.value = filter === 'compare' ? params.get('group') || 'multiple' : 'multiple'
  if (!comparison.value) comparison.value = 'multiple'
  const selectedGroup = params.get('witness')
  witness.value = filter === 'trial' && trialGroups.has(selectedGroup) ? selectedGroup : ''
  const requestedUnit = params.get('unit') || ''
  unit.value = filter === 'units' ? requestedUnit : ''
  const key = params.get('section')
  section.value = counts.has(key) ? key : ''
  search((params.get('q') || '').slice(0, field.maxLength))
  // Following the comparison link from an expanded biography can leave
  // the beginning of the much shorter list above the viewport.
  if (filter === 'units' && requestedUnit && !serviceUnits.has(requestedUnit)) {
    $('profiles').replaceChildren()
    $('status').textContent = 'This unit is unavailable. Choose a unit from the list.'
    unit.selectedIndex = -1
    return
  }
  if ((filter === 'rations' || filter === 'units') && !params.has('q')) {
    const status = $('status')
    status.tabIndex = -1
    status.focus({ preventScroll: true })
    status.scrollIntoView({ block: 'start' })
  }
}
window.addEventListener('hashchange', restore)
form.onsubmit = (e) => {
  e.preventDefault()
  visit(field.value)
}
comparison.onchange =
  day.onchange =
  witness.onchange =
  unit.onchange =
  section.onchange =
  scope.onchange =
    () => {
      visit(field.value)
    }
form.onreset = () => {
  scope.value = 'all'
  visit('')
}
field.addEventListener('search', () => {
  if (!field.value) visit('')
})
const retry = $('retry')
async function loadLists() {
  retry.disabled = true
  const requests = [
    ['ransom', ransomURL],
    ['atwater', atwaterURL],
  ]
  await Promise.all(
    requests.map(async ([id, url]) => {
      if (loaded(id)) return
      state[id] = 'loading'
      try {
        const rows = await read(url, id)
        if (id === 'ransom') a = rows
        else b = rows
        state[id] = 'ready'
      } catch {
        state[id] = 'unavailable'
      }
    }),
  )
  if (loaded('ransom') && !counts.size) {
    for (const r of a) counts.set(r[1], (counts.get(r[1]) || 0) + 1)
    for (const key of counts.keys()) {
      const label = key
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .replace(' Of ', ' of ')
      section.add(new Option(label, key))
    }
    section.disabled = false
  }
  if (scope.value === 'compare' || scope.value === 'sections' || scope.value === 'august') {
    const params = new URLSearchParams(location.hash.slice(1))
    const key = params.get('section')
    section.value = counts.has(key) ? key : ''
    search((params.get('q') || '').slice(0, field.maxLength), false, true)
  }
  const missing = requests
    .filter(([id]) => !loaded(id))
    .map(([id]) => (id === 'ransom' ? 'Ransom' : 'Atwater'))
  $('notice').hidden = !missing.length
  $('missing').textContent = missing.length
    ? missing.join(' and ') +
      ' unavailable. Burial comparisons are incomplete. You can still search the reviewed biographies.'
    : ''
  retry.disabled = false
  const params = new URLSearchParams(location.hash.slice(1))
  if (params.has('row')) return openRow(params.get('row'))
  if (params.has('ocr')) return openRow(params.get('ocr'), 'atwater')
  if (scope.value === 'all' && !params.has('profile')) {
    const current = new URLSearchParams(location.hash.slice(1)).get('q') || ''
    search(current.slice(0, field.maxLength), false, true)
  }
}
retry.onclick = loadLists
$('search').disabled = scope.disabled = false
for (const button of form.querySelectorAll('[data-term]'))
  button.onclick = () => {
    if (scope.value !== 'trial' && scope.value !== 'compare') scope.value = 'all'
    visit(button.textContent, true)
  }
restore()
loadLists()
