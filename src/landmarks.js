import { X, Z, LINE, GATES, spring, branch } from './world.js'
import { stations, heading } from './plan.js'

// Coordinates refer to the reconstructed walk. Distances are horizontal,
// including when a point lies beyond the walkable limit.
const guards = [0, 1, 2, 3].flatMap((side) =>
  stations(side).map((u) => ({
    x: side < 2 ? (side ? X : -X) : u,
    z: side < 2 ? u : side === 2 ? -Z : Z,
  })),
)
const history = [
  'NPS · Prison history',
  'https://www.nps.gov/ande/learn/historyculture/camp_sumter_history.htm',
]
const gatePhoto = [
  'Rations at the main gate',
  'https://www.loc.gov/pictures/item/2017650850/',
  'Look for the crowd in front of the sutler’s building. The caption calls this the main gate without specifying north or south.',
]
const gateSource = [
  'NPS · Cultural landscape report (PDF)',
  'https://irma.nps.gov/DataStore/FileSource/Get/2233553?filename=ANDE+CLR+final+June+2015.pdf#page=30',
]
export const landmarks = [
  {
    name: 'Stockade Branch',
    points: ({ x }) => [{ x, z: branch(x) }],
    evidence:
      'Prisoners drew water and washed in a stream already contaminated upstream. Riddle photographed the latrines along the branch.',
    estimate:
      'The bends and water level are estimates. The ring marks the channel at your east–west position.',
    source: ['Library of Congress · South end', 'https://www.loc.gov/item/2017650849/'],
  },
  {
    name: 'Providence Spring',
    points: () => [spring],
    evidence:
      'Water emerged on the western slope beyond the deadline. Ransom described it on August 13. The park tour gives August 14.',
    estimate: 'The small pool and collecting cup illustrate how prisoners might have reached the water.',
    source: [
      'NPS · Walking tour, p. 8 (PDF)',
      'https://www.nps.gov/common/uploads/teachers/lessonplans/Self-guided%20Prison%20Site%20Walking%20Tour%20508.pdf#page=8',
    ],
  },
  ...GATES.map((z, i) => ({
    name: i ? 'South gate' : 'North gate',
    points: () => [{ x: -X, z }],
    evidence:
      'Two gate pens stood along the west wall. Each enclosed a space about 30 feet square. Enslaved people helped build the prison.',
    estimate:
      'The ' +
      (i ? 'southern' : 'northern') +
      ' approach and the placement of its timber doors are approximate.',
    source: gateSource,
    photo: gatePhoto,
  })),
  {
    name: 'Nearest deadline rail',
    points: ({ x, z }) => [
      { x: -X + LINE, z },
      { x: X - LINE, z },
      { x, z: -Z + LINE },
      { x, z: Z - LINE },
    ],
    evidence:
      'Guards could shoot prisoners who crossed the deadline. The park describes a line 19 feet inside the stockade.',
    estimate:
      'The dashed line marks this boundary. The walk stops just short of it. Individual rails and posts are reconstructed.',
    source: history,
    photo: [
      'Southwest view of the deadline',
      'https://www.loc.gov/item/2013645525/',
      'Compare the low rail with the taller stockade behind it. This later print shows one stretch of the boundary.',
    ],
  },
  {
    name: 'Nearest guard post',
    points: () => guards,
    evidence:
      'Sentries watched the enclosure from elevated boxes. The park describes an interval of about 30 yards.',
    estimate:
      'The plan shows 54 posts. Their spacing varies slightly near the gates. Exact positions and roof shapes are unknown.',
    source: history,
  },
]
export function locate(place, pos) {
  const distance = (q) => Math.hypot(q.x - pos.x, q.z - pos.z)
  const target = place.points(pos).reduce((a, b) => (distance(a) <= distance(b) ? a : b))
  const metres = distance(target)
  const degrees = heading(Math.atan2(pos.x - target.x, pos.z - target.z))
  const direction = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8]
  return { target, metres, degrees, direction }
}

// Compare the two displayed compass bearings. Positive offsets run clockwise,
// including when the shortest turn crosses north.
export function relativeBearing(yaw, degrees) {
  const turn = ((degrees - heading(yaw) + 540) % 360) - 180
  if (turn === 0) return 'Straight ahead'
  if (turn === -180) return 'Directly behind you'
  return Math.abs(turn) + '° to your ' + (turn > 0 ? 'right' : 'left')
}
export function wellLandmarks(wells) {
  return wells.map(([x, z], index) => ({
    name: index === 0 ? 'Covered well' : 'Open well',
    points: () => [{ x, z }],
    evidence:
      index === 0
        ? 'John L. Maile recalled that prisoners kept a well in use and protected it with a platform and trap door.'
        : 'Albert Harry Shatzel recorded the first pail of water from a new well on July 8. His diary offers a glimpse of how prisoners found other sources of water.',
    estimate:
      index === 0
        ? 'The boards, grip and location are illustrative. The account does not locate this well on a map.'
        : 'This example shows a cut through the soil. We do not know the depth, water level or location of the well in the diary.',
    source:
      index === 0
        ? [
            'Maile · Memoir, pp. 55–56',
            'https://www.gutenberg.org/cache/epub/39584/pg39584-images.html#Page_55',
          ]
        : [
            'Shatzel · July 8, pp. 109–110 (PDF)',
            'https://history.nebraska.gov/wp-content/uploads/2017/12/doc_publications_NH1957Shatzel_CWDiary.pdf#page=34',
          ],
  }))
}
export function updateLandmark(panel, pos, wells = []) {
  const places = landmarks.concat(wellLandmarks(wells))
  const select = panel.querySelector('select')
  const previous = select.value
  select.replaceChildren(...places.map((p) => new Option(p.name)))
  if (places.some((p) => p.name === previous)) select.value = previous
  const show = () => {
    const place = places[select.selectedIndex]
    const { target, metres, degrees, direction } = locate(place, pos)
    const ring = panel.querySelector('[data-landmark]')
    ring.setAttribute('cx', target.x)
    ring.setAttribute('cy', target.z)
    panel.querySelector('#distance').textContent =
      metres < 0.5
        ? 'At your position'
        : Math.round(metres) +
          ' m ' +
          direction +
          ' · ' +
          degrees +
          '° from north · ' +
          relativeBearing(pos.yaw, degrees)
    panel.querySelector('#account').textContent = place.evidence
    panel.querySelector('#estimate').textContent = place.estimate
    const link = panel.querySelector('#landmarkSource')
    link.href = place.source[1]
    link.textContent = place.source[0] + ' ↗'
    const comparison = panel.querySelector('#comparison')
    const photo = comparison.querySelector('a')
    comparison.hidden = !place.photo
    if (place.photo) photo.href = place.photo[1]
    else photo.removeAttribute('href')
    photo.textContent = place.photo ? 'August 17 photo · ' + place.photo[0] + ' ↗' : ''
    comparison.querySelector('p').textContent = place.photo?.[2] ?? ''
  }
  select.onchange = show
  show()
}
