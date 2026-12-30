import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { verifyEvidence, verifyWitnessLinks } from '../scripts/evidence.js'

test('the offline witness index rejects swapped links, altered page ranges and unreviewed names', () => {
  const db = new DatabaseSync(':memory:')
  const rows = [
    { row: 50, name: 'Smith, Sidney', pages: '199-200', navigation: '199-200' },
    { row: 93, name: 'Smith, Sidney B.', pages: '354-355', navigation: '354-355' },
  ]
  const reviewed = new Map([[50, 'smith-s']])
  try {
    db.exec(`CREATE TABLE trial_index(row_number INTEGER PRIMARY KEY,printed_name TEXT,printed_pages TEXT,navigation TEXT);
 CREATE TABLE trial_profile(row_number INTEGER PRIMARY KEY REFERENCES trial_index(row_number),profile TEXT NOT NULL);
 INSERT INTO trial_index VALUES(50,'Smith, Sidney','199-200','199-200'),(93,'Smith, Sidney B.','354-355','354-355');
 INSERT INTO trial_profile VALUES(50,'smith-s');`)
    verifyWitnessLinks(db, rows, reviewed)
    for (const change of [
      'UPDATE trial_profile SET row_number=93',
      "UPDATE trial_index SET navigation='199-200' WHERE row_number=93",
      "INSERT INTO trial_profile VALUES(93,'smith-s')",
    ]) {
      db.exec('BEGIN')
      db.exec(change)
      assert.throws(() => verifyWitnessLinks(db, rows, reviewed), /Witness index/)
      db.exec('ROLLBACK')
    }
  } finally {
    db.close()
  }
})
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
