import assert from 'node:assert/strict'

// A matching surname alone is never sufficient to create a link.
export function verifyWitnessLinks(db, trial, reviewed) {
  const result = db
    .prepare(
      `
 SELECT t.row_number,t.printed_name,t.printed_pages,t.navigation,l.profile
 FROM trial_index t LEFT JOIN trial_profile l USING(row_number)
 ORDER BY t.row_number`,
    )
    .all()
  assert.deepEqual(
    result.map((r) => [r.row_number, r.printed_name, r.printed_pages, r.navigation, r.profile]),
    trial.map((r) => [r.row, r.name, r.pages, r.navigation, reviewed.get(r.row) ?? null]),
    'Witness index or biography link mismatch',
  )
  assert.equal(db.prepare('SELECT count(*) AS n FROM trial_profile').get().n, reviewed.size)
}

// Foreign keys and counts alone cannot catch swapped citations.
export function verifyEvidence(db, people, sources) {
  const rows = db.prepare(`
    SELECT e.citation,s.title,s.url FROM evidence e
    LEFT JOIN source s ON e.citation=s.id
    WHERE e.profile=? ORDER BY e.citation`)
  for (const p of people) {
    const expected = p.sources
      .slice()
      .sort()
      .map((id) => [id, ...sources[id]])
    const actual = rows.all(p.id).map((r) => [r.citation, r.title, r.url])
    assert.deepEqual(actual, expected, 'Evidence mismatch for ' + p.id)
  }
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM evidence').get().n,
    people.reduce((n, p) => n + p.sources.length, 0),
  )
}
