import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { verifyEvidence } from '../scripts/evidence.js'

test('a citation swap or changed scan page fails verification before commit', () => {
  const db = new DatabaseSync(':memory:')
  const people = [
    { id: 'first', sources: ['A'] },
    { id: 'second', sources: ['B'] },
  ]
  const sources = { A: ['Account', 'scan#page=1'], B: ['Account', 'scan#page=2'] }
  try {
    db.exec(`CREATE TABLE source(id TEXT PRIMARY KEY,title TEXT,url TEXT);
  CREATE TABLE evidence(profile TEXT,citation TEXT REFERENCES source(id));
  INSERT INTO source VALUES ('A','Account','scan#page=1'),('B','Account','scan#page=2');
  INSERT INTO evidence VALUES('first','A'),('second','B');`)
    verifyEvidence(db, people, sources)
    for (const change of [
      "UPDATE evidence SET citation=CASE citation WHEN 'A' THEN 'B' ELSE 'A' END",
      "UPDATE source SET url='scan#page=12' WHERE id='A'",
    ]) {
      db.exec('BEGIN')
      db.exec(change)
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
      assert.throws(() => verifyEvidence(db, people, sources), /Evidence mismatch for first/)
      db.exec('ROLLBACK')
      verifyEvidence(db, people, sources)
    }
  } finally {
    db.close()
  }
})
