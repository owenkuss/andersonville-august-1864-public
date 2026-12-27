// Based on the platform and trap door in Maile, pp. 55–56. Dimensions,
// board layout and the choice of which well to cover are illustrative.
export function wellParts(x, z, ground, covered) {
  let high = ground(x, z),
    low = high
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const y = ground(x + 0.66 * Math.sin(a), z + 0.66 * Math.cos(a))
    high = Math.max(high, y)
    low = Math.min(low, y)
  }
  const boards = []
  const base = high + 0.125
  const board = (kind, dx, dz, bottom, w, h, d, tint, angle = 0) => {
    boards.push({ kind, x: x + dx, y: bottom + h / 2, z: z + dz, w, h, d, tint, angle })
  }
  const from = low - 0.065
  if (!covered) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      board(
        'rim',
        0.601 * Math.sin(a),
        0.601 * Math.cos(a),
        from,
        0.238,
        base - from + 0.017 * Math.sin(37 * i),
        0.102,
        0.76 + 0.13 * Math.cos(41 * i),
        a,
      )
    }
  } else {
    for (const s of [-1, 1]) {
      board('sill', s * 0.555, 0, from, 0.15, base - from, 1.3, 0.78)
      board('sill', 0, s * 0.515, from, 0.96, base - from, 0.15, 0.74)
      board('joist', s * 0.34, 0, base - 0.067, 0.105, 0.067, 0.88, 0.81)
      for (let i = 0; i < 2; i++) {
        board(
          'deck',
          s * (0.425 + i * 0.17),
          0,
          base,
          0.165,
          0.045,
          1.345 + 0.014 * Math.sin(11 * i + s),
          1.08 + 0.08 * s - 0.11 * i,
        )
        for (const end of [-1, 1])
          board(
            'deck',
            s * (0.085 + 0.17 * i),
            end * 0.51,
            base,
            0.165,
            0.045,
            0.33,
            0.98 - 0.07 * s + 0.09 * end,
          )
      }
    }
    for (let i = 0; i < 4; i++)
      board('hatch', 0, (i - 1.5) * 0.169, base, 0.664, 0.045, 0.164, 0.76 + 0.065 * i)
    const top = base + 0.045
    for (const s of [-1, 1]) {
      board('batten', 0.224 * s, 0, top, 0.057, 0.027, 0.604, 0.87)
      board('peg', s * 0.059, -0.183, top, 0.027, 0.047, 0.04, 0.69)
    }
    board('grip', 0, -0.183, top + 0.047, 0.17, 0.026, 0.038, 1.07)
  }
  return { boards, high, low, base }
}
