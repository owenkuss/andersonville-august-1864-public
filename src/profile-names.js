import variants from '../data/name-variants.json' with { type: 'json' }
import { nameMatcher } from './registers.js'

export { variants }
export function namesFor(profile) {
  return variants.filter((v) => v.profile === profile.id)
}
// Search each documented spelling separately. A variant can find the
// existing profile but never produces an extra result or a new identity.
export function profileMatcher(query) {
  const match = nameMatcher(query)
  return (profile) =>
    match(profile.name) ? profile.name : namesFor(profile).find((v) => match(v.name))?.name
}
