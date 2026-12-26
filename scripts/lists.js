import { readFileSync } from 'node:fs'
import { checkedList } from '../src/registers.js'

// Import the same validated rows everywhere, including when the command
// runs outside the repository or a file changes during a database rebuild.
function read(file, id) {
  const text = readFileSync(new URL('../data/' + file + '.tsv', import.meta.url), 'utf8')
  return checkedList(text, id)
}
export const rows = read('register', 'ransom')
export const atwater = read('atwater', 'atwater')
