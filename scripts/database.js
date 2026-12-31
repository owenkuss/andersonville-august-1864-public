import { verifyEvidence, verifyWitnessLinks } from './evidence.js'
import { reviewedWitnesses, referenceNote } from '../src/trial.js'
import { readTrial } from './trial.js'
import { variants } from '../src/profile-names.js'
import './data.js'
import assert from 'node:assert/strict'
import { rows, atwater } from './lists.js'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import pkg from '../package.json' with { type: 'json' }
import { people, sources, date, age, present } from '../src/identity.js'

mkdirSync('.cache', { recursive: true })
// Never copy the local research database into the public site. A fresh
// in-memory build can only contain the data inserted below.
const publish = process.argv.includes('--publish')
const db = new DatabaseSync(publish ? ':memory:' : '.cache/andersonville.sqlite')
db.exec(`
  BEGIN;
  CREATE TABLE IF NOT EXISTS source(id TEXT PRIMARY KEY,title TEXT NOT NULL,url TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS person(
    id TEXT PRIMARY KEY,name TEXT NOT NULL,birth TEXT,age INTEGER,rank TEXT,regiment TEXT,company TEXT,
    state TEXT,capture TEXT,location TEXT,arrival TEXT,departure TEXT,outcome TEXT,
    reference_date TEXT NOT NULL,basis TEXT NOT NULL,note TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS evidence(
    profile TEXT REFERENCES person(id),citation TEXT REFERENCES source(id),PRIMARY KEY(profile,citation)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS register(
    source_id TEXT REFERENCES source(id),row_number INTEGER,section TEXT,grave TEXT,
    printed_name TEXT,arm TEXT,unit_company TEXT,month_day TEXT,year_mark TEXT,
    PRIMARY KEY(source_id,row_number)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS atwater_ocr(
   source_id TEXT REFERENCES source(id),scan INTEGER,line INTEGER,grave_ocr TEXT,
   entry_ocr TEXT,date_ocr TEXT,PRIMARY KEY(scan,line)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS atwater_grave ON atwater_ocr(grave_ocr);
  CREATE VIEW IF NOT EXISTS shared_grave_readings AS
   SELECT r.row_number, r.grave, r.printed_name, a.scan, a.line, a.entry_ocr,a.date_ocr
   FROM register r JOIN atwater_ocr a ON a.grave_ocr=r.grave;
  DELETE FROM atwater_ocr;
  CREATE INDEX IF NOT EXISTS name_index ON register(printed_name COLLATE NOCASE);
  CREATE VIEW IF NOT EXISTS conflicts AS
    SELECT grave,count(*) AS readings FROM register WHERE grave IS NOT NULL GROUP BY grave HAVING count(*)>1;
  CREATE VIEW IF NOT EXISTS eligible AS SELECT * FROM person WHERE basis IN ('entry','interval');
  CREATE TABLE IF NOT EXISTS trial_index(
    row_number INTEGER PRIMARY KEY, source_id TEXT NOT NULL REFERENCES source(id),
    printed_name TEXT NOT NULL, party TEXT, unit TEXT, affiliation TEXT, printed_pages TEXT NOT NULL, navigation TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS trial_profile(
    row_number INTEGER PRIMARY KEY REFERENCES trial_index(row_number),
    profile TEXT NOT NULL REFERENCES person(id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS trial_context(
    row_number INTEGER PRIMARY KEY REFERENCES trial_index(row_number), note TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS release_info(version TEXT PRIMARY KEY, scene_date TEXT NOT NULL) STRICT;
  CREATE VIEW IF NOT EXISTS grave_counts AS
    SELECT grave, sum(r) AS ransom_rows, sum(a) AS atwater_lines FROM (
      SELECT grave, 1 AS r, 0 AS a FROM register
      UNION ALL SELECT grave_ocr, 0, 1 FROM atwater_ocr
    ) WHERE grave IS NOT NULL AND grave <> '' GROUP BY grave;
  DELETE FROM release_info;
  DELETE FROM trial_context;
  DELETE FROM trial_profile;
  DELETE FROM trial_index;
  CREATE TABLE IF NOT EXISTS name_variant(
    profile TEXT NOT NULL, name TEXT NOT NULL, citation TEXT NOT NULL,
    PRIMARY KEY(profile,name,citation),
    FOREIGN KEY(profile,citation) REFERENCES evidence(profile,citation)
  ) STRICT;
  DELETE FROM name_variant;
  DELETE FROM evidence;
  DELETE FROM person;
  DELETE FROM register;
  DELETE FROM source;
`)
const source = db.prepare('INSERT INTO source VALUES(?,?,?)')
for (const [id, meta] of Object.entries(sources)) source.run(id, ...meta)
source.run(
  'JR-list',
  'Ransom, List of the Dead',
  'https://www.gutenberg.org/cache/epub/71609/pg71609-images.html#LIST_OF_THE_DEAD',
)
source.run('DA-list', 'Atwater 1866 · Library of Congress OCR', 'https://www.loc.gov/item/01003304/')
const ocr = db.prepare('INSERT INTO atwater_ocr VALUES(?,?,?,?,?,?)')
for (const [scan, line, grave, entry, date] of atwater)
  ocr.run('DA-list', Number(scan), Number(line), grave, entry, date || null)
const person = db.prepare('INSERT INTO person VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
const evidence = db.prepare('INSERT INTO evidence VALUES(?,?)')
for (const p of people) {
  person.run(
    p.id,
    p.name,
    p.birth,
    age(p),
    p.rank,
    p.regiment,
    p.company,
    p.state,
    p.capture,
    p.location,
    p.arrival,
    p.departure,
    p.outcome,
    date,
    p.basis,
    p.note,
  )
  for (const s of p.sources) evidence.run(p.id, s)
}
const record = db.prepare('INSERT INTO register VALUES(?,?,?,?,?,?,?,?,?)')
const variant = db.prepare('INSERT INTO name_variant VALUES(?,?,?)')
for (const v of variants) variant.run(v.profile, v.name, v.source)
const trial = readTrial()
const witness = db.prepare('INSERT INTO trial_index VALUES(?,?,?,?,?,?,?,?)')
for (const r of trial)
  witness.run(
    r.row,
    'NWT',
    r.name,
    r.party || null,
    r.unit || null,
    r.affiliation || null,
    r.pages,
    r.navigation,
  )
db.prepare('INSERT INTO release_info VALUES(?,?)').run(pkg.version, date)
const context = db.prepare('INSERT INTO trial_context VALUES(?,?)')
for (const r of trial) if (!reviewedWitnesses.has(r.row)) context.run(r.row, referenceNote(r))
const linkWitness = db.prepare('INSERT INTO trial_profile(row_number,profile) VALUES(?,?)')
for (const [row, profile] of reviewedWitnesses) linkWitness.run(row, profile)
for (const [n, ...values] of rows) {
  record.run('JR-list', Number(n), ...values.map((s) => s || null))
}
// Verify the generated tables inside the transaction. A failed check closes
// the connection without committing over the previous working database.
try {
  const ids = (query) =>
    db
      .prepare(query)
      .all()
      .map((row) => row.id)
      .sort()
  assert.deepEqual(ids('SELECT id FROM eligible'), present.map((p) => p.id).sort())
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM trial_index').get().n, trial.length)
  verifyEvidence(db, people, sources)
  verifyWitnessLinks(db, trial, reviewedWitnesses)
  assert.deepEqual(
    db
      .prepare('SELECT row_number,note FROM trial_context ORDER BY row_number')
      .all()
      .map((r) => [r.row_number, r.note]),
    trial.filter((r) => !reviewedWitnesses.has(r.row)).map((r) => [r.row, referenceNote(r)]),
  )
  const counts = db
    .prepare('SELECT sum(ransom_rows) AS r,sum(atwater_lines) AS a FROM grave_counts')
    .get()
  assert.equal(counts.r, rows.filter((r) => r[2]).length)
  assert.equal(counts.a, atwater.filter((r) => r[2]).length)
  const aliases = db.prepare('SELECT profile,name,citation FROM name_variant ORDER BY rowid').all()
  assert.deepEqual(
    aliases.map((v) => [v.profile, v.name, v.citation]),
    variants.map((v) => [v.profile, v.name, v.source]),
  )
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  const check = db.prepare('PRAGMA integrity_check').all()
  assert.deepEqual(
    check.map((row) => row.integrity_check),
    ['ok'],
  )
  console.log(check[0])
  db.exec('COMMIT')
} catch (error) {
  db.exec('ROLLBACK')
  db.close()
  throw error
}
for (const table of [
  'eligible',
  'register',
  'conflicts',
  'atwater_ocr',
  'shared_grave_readings',
  'trial_index',
  'trial_profile',
])
  console.log(table, db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n)
if (publish) {
  // Vite clears dist before each build. VACUUM INTO refuses to overwrite
  // a populated file if this step is run out of sequence.
  const path = 'dist/andersonville.sqlite'
  db.prepare('VACUUM INTO ?').run(path)
  const copy = new DatabaseSync(path, { readOnly: true })
  try {
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    assert.deepEqual(copy.prepare('PRAGMA foreign_key_check').all(), [])
    assert.equal(copy.prepare('SELECT version FROM release_info').get().version, pkg.version)
    for (const [table, count] of Object.entries({
      person: people.length,
      eligible: present.length,
      register: rows.length,
      atwater_ocr: atwater.length,
      trial_index: trial.length,
      trial_profile: reviewedWitnesses.size,
      trial_context: trial.length - reviewedWitnesses.size,
    })) {
      assert.equal(copy.prepare('SELECT count(*) AS n FROM ' + table).get().n, count, table)
    }
    verifyEvidence(copy, people, sources)
    verifyWitnessLinks(copy, trial, reviewedWitnesses)
    console.log('Verified public database', pkg.version)
  } finally {
    copy.close()
  }
}
db.close()
