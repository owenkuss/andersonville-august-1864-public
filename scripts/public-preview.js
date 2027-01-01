import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const project = 'owenkuss/andersonville-august-1864'
const publication = project + '-public'
const url = 'https://github.com/' + publication + '.git'
const root = 'd658c4859040a724ccd0ebed90dfea09bf69dec2'
const run = (bin, ...args) => execFileSync(bin, args, { encoding: 'utf8' }).trim()
const git = (...args) => run('git', ...args)
const tree = (ref) => git('rev-parse', ref + '^{tree}')
function requireEqual(actual, expected, label) {
  if (actual !== expected) throw Error('Check ' + label)
}
function refs(remote, tag) {
  const values = git('ls-remote', '--refs', remote, 'refs/heads/main', 'refs/tags/' + tag)
  return Object.fromEntries(values.split('\n').map((line) => line.trim().split(/\s+/).reverse()))
}

export function checkChain(commits, expectedRoot = root) {
  // rev-list --parents, oldest first. A second parent could expose private history.
  let parent
  for (const [id, ...parents] of commits) {
    if (!parent) requireEqual(id, expectedRoot, 'public root')
    requireEqual(parents.join(' '), parent ?? '', 'public ancestry')
    parent = id
  }
  if (!parent) throw Error('Missing public history')
  return parent
}
export function checkPaths(paths) {
  for (const path of paths) {
    if (
      /(^|\/)(?:\.env[^/]*|\.cache|node_modules|\.git|\.aws|\.ssh|\.codex|\.npmrc|credentials)(?:\/|$)|\.(?:pfx|pem|key|local|sqlite|db|log)$/i.test(
        path,
      )
    )
      throw Error('Review release file ' + path)
  }
}
// Use the signed-in publisher's GitHub identity without copying a personal
// email address or author information from the private commit.
export function publisherIdentity({ login, id }) {
  if (
    typeof login !== 'string' ||
    !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(login) ||
    !Number.isSafeInteger(id) ||
    id <= 0
  )
    throw Error('Check GitHub publisher identity')
  return { name: login, email: id + '+' + login + '@users.noreply.github.com' }
}
function publish(tag) {
  const match = /^v0\.(\d+)\.0$/.exec(tag)
  if (!match || Number(match[1]) <= 110) throw Error('Expected a preview after v0.110.0')
  const previous = 'v0.' + (Number(match[1]) - 1) + '.0'
  const commit = git('rev-parse', tag + '^{commit}')
  const snapshot = tree(commit)
  requireEqual(git('rev-parse', 'HEAD'), commit, 'checked out release')
  requireEqual(git('status', '--porcelain'), '', 'working tree')
  requireEqual('v' + JSON.parse(git('show', commit + ':package.json')).version, tag, 'release version')
  requireEqual(
    git('remote', 'get-url', 'origin'),
    'https://github.com/' + project + '.git',
    'private origin',
  )
  for (const [name, visibility] of [
    [project, 'PRIVATE'],
    [publication, 'PUBLIC'],
  ]) {
    requireEqual(
      run('gh', 'repo', 'view', name, '--json', 'visibility', '--jq', '.visibility'),
      visibility,
      name + ' visibility',
    )
  }
  const source = refs('origin', tag)
  for (const name of ['refs/heads/main', 'refs/tags/' + tag])
    requireEqual(source[name], commit, 'private ' + name)
  checkPaths(git('ls-tree', '-rz', '--name-only', commit).split('\0'))
  // Fetch the public tip without importing public tags into the private tag namespace.
  git('fetch', '--no-tags', '--quiet', url, 'refs/heads/main')
  const chain = git('rev-list', '--reverse', '--parents', 'FETCH_HEAD')
    .split('\n')
    .map((s) => s.trim().split(/\s+/))
  const tip = checkChain(chain)
  const publicTag = refs(url, tag)['refs/tags/' + tag]
  if (publicTag) {
    requireEqual(tip, publicTag, 'existing public tag')
    requireEqual(tree(publicTag), snapshot, 'existing snapshot')
    console.log('Already public', publicTag)
    return
  }
  requireEqual(refs(url, previous)['refs/tags/' + previous], tip, 'prior public tag')
  requireEqual(tree(tip), tree(previous), 'prior public snapshot')
  const publisher = publisherIdentity(
    JSON.parse(run('gh', 'api', '--hostname', 'github.com', 'user', '--jq', '{login,id}')),
  )
  const next = git(
    '-c',
    'user.name=' + publisher.name,
    '-c',
    'user.email=' + publisher.email,
    'commit-tree',
    snapshot,
    '-p',
    tip,
    '-m',
    'Andersonville, August 17, 1864 - Public preview ' + tag,
  )
  requireEqual(git('rev-parse', next + '^'), tip, 'snapshot parent')
  requireEqual(
    git('show', '-s', '--format=%ae %ce', next),
    publisher.email + ' ' + publisher.email,
    'public author and committer',
  )
  git('push', '--atomic', '--no-follow-tags', url, next + ':refs/heads/main', next + ':refs/tags/' + tag)
  const published = refs(url, tag)
  for (const name of ['refs/heads/main', 'refs/tags/' + tag])
    requireEqual(published[name], next, 'public ' + name)
  console.log('PUBLIC', tag, next, 'tree', snapshot)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) publish(process.argv[2])
