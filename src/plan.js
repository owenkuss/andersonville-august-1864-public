import { GATES, X, Z, LINE, FT, branch, spring } from './world.js'

// Keep all plan coordinates in scene metres. The viewer looks along -Z at yaw 0.
export const PEN = 30 * FT
export const heading = (yaw) => ((Math.round((-yaw * 180) / Math.PI) % 360) + 360) % 360
export function stations(side) {
  const half = side < 2 ? Z : X
  const count = Math.round((half * 2) / (90 * FT))
  return Array.from({ length: count }, (_, i) => {
    let u = ((i + 0.5) * half * 2) / count - half
    if (side === 0)
      for (const g of GATES)
        if (Math.abs(u - g) < PEN / 2 + 1.1) u = g + Math.sign(u - g || 1) * (PEN / 2 + 1.1)
    return u
  })
}
export function plan(svg, pos, wells = []) {
  const course = Array.from({ length: 100 }, (_, i) => {
    const x = X * ((2 * i) / 99 - 1)
    return x + ',' + branch(x)
  }).join(' ')
  const dots = [0, 1, 2, 3]
    .flatMap((side) =>
      stations(side).map((u) => {
        const x = side < 2 ? (side === 0 ? -X : X) : u,
          z = side < 2 ? u : side === 2 ? -Z : Z
        return '<rect x="' + (x - 3) + '" y="' + (z - 3) + '" width="6" height="6" fill="#dfba86"/>'
      }),
    )
    .join('')
  svg.innerHTML = `
 <rect x="${-X}" y="${-Z}" width="${X * 2}" height="${Z * 2}" fill="#413427" stroke="#d2b58e" stroke-width="3"/>
 <rect x="${-X + LINE}" y="${-Z + LINE}" width="${(X - LINE) * 2}" height="${(Z - LINE) * 2}" stroke="#ceb593" stroke-dasharray="3 5"/>
 <polyline points="${course}" stroke="#87b8bc" stroke-width="6"/>
 ${dots}
 ${wells.map(([x, z], i) => `<circle data-well cx="${x}" cy="${z}" r="5" stroke="#abd5d8" stroke-width="2.2" fill="${i ? 'none' : '#abd5d8'}"/>`).join('')}
 <g fill="#eee2c8" stroke="none" font-size="21">
  <text x="0" y="-193" text-anchor="middle" letter-spacing="4">NORTH</text>
  <path d="M0 -209 v-23 m-6 7 6-7 6 7" stroke="#eee2c8" fill="none" stroke-width="2"/>
  <text x="0" y="62" text-anchor="middle" fill="#afd2d2">Stockade Branch</text>
  <circle cx="${spring.x}" cy="${spring.z}" r="5" fill="#afd2d2"/>
  <path d="M${spring.x} ${spring.z} h-17 v24" stroke="#afd2d2" fill="none"/>
  <text x="-139" y="91" text-anchor="end" fill="#afd2d2">Providence</text>
  <text x="-139" y="113" text-anchor="end" fill="#afd2d2">Spring</text>
  <text x="0" y="225" text-anchor="middle">100 m</text>
  <path d="M-50 228 v7 h100 v-7" fill="none" stroke="#eee2c8"/>
  ${GATES.map((z, i) => `<rect x="${-X - PEN}" y="${z - PEN / 2}" width="${PEN}" height="${PEN}"/><text x="-139" y="${z + 7}" text-anchor="end">${i ? 'South' : 'North'} gate</text>`).join('')}
  <text x="145" y="-145">Guard post</text>
  <path d="M${X} ${stations(1)[3]} H137" stroke="#dfba86"/>
  <text x="145" y="-58">Deadline</text>
  <path d="M${X - LINE} -64 H137" stroke="#dfba86"/>
 </g>
 <circle data-landmark r="14" stroke="#97e3e9" stroke-width="3" fill="none"/>
 <g data-marker transform="translate(${pos.x} ${pos.z}) rotate(${heading(pos.yaw)})">
 <circle r="9" fill="#fff9e9" stroke="#241f1a" stroke-width="3"/>
 <path d="M-10 -11 L0 -30 10 -11 Z" fill="#ffd173" stroke="#241f1a" stroke-width="2"/>
 </g>`
}
