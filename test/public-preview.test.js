import assert from 'node:assert/strict'
import test from 'node:test'
import { checkChain, checkPaths } from '../scripts/public-preview.js'

test('public history must be a single chain rooted at the first public snapshot', () => {
  const chain = [['base'], ['second', 'base'], ['third', 'second']]
  assert.equal(checkChain(chain, 'base'), 'third')
  for (const invalid of [
    [],
    [['other']],
    [['base', 'private']],
    [...chain, ['merge', 'third', 'private']],
    [...chain, ['fourth', 'base']],
  ]) {
    assert.throws(() => checkChain(invalid, 'base'))
  }
})
test('release path check catches local data and credential files in nested folders', () => {
  checkPaths(['src/main.js', '.github/workflows/pages.yml', 'data/people.json'])
  for (const name of [
    '.env',
    'app/.env.production',
    'assets/key.pem',
    'notes/db.sqlite',
    'temp/.cache/record.tsv',
    'src/.npmrc',
  ])
    assert.throws(() => checkPaths([name]))
})
