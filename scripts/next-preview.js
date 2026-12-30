import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// An application version can also be the version of a locked dependency.
// Parse and validate all inputs before changing any file.
export function nextPreview(pkg, lock, readme, tag) {
  const current = pkg.version
  const match = /^0\.(\d+)\.0$/.exec(current)
  if (!match || tag !== 'v0.' + (Number(match[1]) + 1) + '.0')
    throw Error('Expected the next preview after v' + current)
  const root = lock.packages?.['']
  if (
    !root ||
    lock.version !== current ||
    root.version !== current ||
    root.name !== pkg.name ||
    lock.name !== pkg.name
  )
    throw Error('Project and lockfile disagree')
  const marker = 'Current preview ' + current + '.'
  if (readme.split(marker).length !== 2) throw Error('Expected one current preview in README.md')
  const version = tag.slice(1)
  return {
    'package.json': { ...pkg, version },
    'package-lock.json': { ...lock, version, packages: { ...lock.packages, '': { ...root, version } } },
    'README.md': readme.replace(marker, 'Current preview ' + version + '.'),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
  const files = nextPreview(
    JSON.parse(read('package.json')),
    JSON.parse(read('package-lock.json')),
    read('README.md'),
    process.argv[2],
  )
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(
      new URL('../' + name, import.meta.url),
      typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n',
    )
  }
}
