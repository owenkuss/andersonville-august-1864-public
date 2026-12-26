import assert from 'node:assert/strict'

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
