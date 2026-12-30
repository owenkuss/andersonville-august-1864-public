import { scalp } from './hair.js'
import * as T from 'three'
import { FIRST_SEATED, joints, lean as torsoLean } from './postures.js'

// Horizontal contour rings. Local +Z is forward. Dimensions are metres.
export function figure(stance, detail, carrying = false) {
  const seated = stance >= FIRST_SEATED
  const pos = [],
    index = [],
    parts = [],
    radial = [],
    colors = []
  const n = detail === 2 ? 18 : detail === 1 ? 7 : 4
  const drop = seated ? 0.745 : 0,
    lean = torsoLean[stance]
  // Ring format [height, half width, half depth, center depth, center x, occlusion].
  function profile(part, bone, rings, sides = n, ankleZ) {
    let start = pos.length / 3
    for (let j = 0; j < rings.length; j++) {
      const [y, w, d, z = 0, x = 0, value = 1] = rings[j]
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * Math.PI) / sides
        const wear =
          part === 1 || part === 2
            ? (Math.sin(i * 151 + j * 7) + Math.cos(i * 2.39 + j * 0.62)) * 0.019
            : 0
        // Widen the toe box. Store the true ankle offset for foot pitch and laces.
        const foot = ankleZ !== undefined
        const r = wear + 1 + (foot && d > 0.09 ? 0.29 * Math.cos(a) ** 2 : 0)
        const u = x + w * Math.sin(a) * r,
          v = z + d * Math.cos(a) * (foot ? 1 : r)
        pos.push(
          u,
          y - (Math.abs(bone) >= 3 ? 0 : drop),
          v + (Math.abs(bone) < 3 ? (y - 0.89) * lean : 0),
        )
        parts.push(part, bone)
        radial.push(u - x, foot ? z - ankleZ : 0, v - z)
        const tint = value * (1 + wear * 3.9)
        colors.push(tint, tint, tint)
        if (j) {
          const a = start + i,
            b = start + ((i + 1) % sides)
          // A ring collapsed to a point closes a surface with a triangle fan.
          if (rings[j - 1][1] || rings[j - 1][2]) index.push(a - sides, b - sides, a)
          if (w || d) index.push(b - sides, b, a)
        }
      }
      start += sides
    }
  }
  function oval(part, bone, x, y, z, w, h, d, v = 1, sides = n) {
    profile(
      part,
      bone,
      [
        [-1, 0.01],
        [-0.61, 0.81],
        [0.12, 1],
        [0.74, 0.73],
        [1, 0.01],
      ].map(([a, b]) => [y + a * h, w * b, d * b, z, x, v * (0.87 + 0.13 * a)]),
      sides,
    )
  }
  // The shoulder may sit outside the torso when an arm reaches forward.
  // Reverse the first ring's winding to close it with outward-facing triangles.
  function closeShoulder(first, sides) {
    for (let i = 1; i < sides - 1; i++) index.push(first, first + i + 1, first + i)
  }
  function segment(part, bone, a, b, r, rr, shade = 1, sides = 0) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      axis = to.clone().sub(from)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize())
    const start = pos.length
    const h = axis.length()
    const count = sides || (detail === 2 ? 10 : detail === 1 ? 6 : 4)
    if (part === 11) closeShoulder(start / 3, count)
    profile(
      part,
      bone,
      detail === 2 && !sides
        ? [
            [-0.014, r * 0.66, r * 0.66],
            [0.002, r, r],
            [h * 0.22, r * 1.05, r * 1.04],
            [h * 0.41, r * 0.93, r * 0.92],
            [h * 0.68, rr * 0.97, rr],
            [h * 0.77, rr * 1.09, rr * 1.07],
            [h * 0.94, rr, rr],
            [h, rr * 0.75, rr * 0.77],
          ]
        : sides
          ? [
              [-0.004, r, r],
              [h * 0.49, r * 0.94, r * 0.97],
              [h * 0.88, rr, rr],
              [h, 0.001, 0.001],
            ]
          : [
              [-0.008, r, r],
              [h + 0.009, rr, rr],
            ],
      count,
    )
    for (let i = start; i < pos.length; i += 3) {
      const p = new T.Vector3(pos[i], pos[i + 1], pos[i + 2])
      colors[i] *= shade
      if (part === 13) {
        // The cuff uses the same two spare channels as the sleeve below.
        colors[i + 1] = p.y / h
        colors[i + 2] = Math.atan2(p.x, p.z)
      } else {
        colors[i + 1] *= shade
        colors[i + 2] *= shade
      }
      p.applyQuaternion(q).add(from).toArray(pos, i)
      p.fromArray(radial, i).applyQuaternion(q).toArray(radial, i)
    }
  }
  profile(2, 1, [
    [seated ? 0.738 : 0.783, seated ? 0.127 : 0.096, seated ? 0.092 : 0.065, 0, 0, 0.49],
    // Omit the intermediate hip contour on distant figures to budget for the shoulders.
    ...(detail ? [[0.781, 0.138, 0.092, -0.014, 0, 0.66]] : []),
    [0.85, 0.157, 0.105],
    [1.03, 0.139, 0.095],
  ])
  profile(
    1,
    1,
    detail === 2
      ? [
          [0.92, 0.155, 0.12, 0, 0, 0.68],
          [0.945, 0.167, 0.116],
          [0.977, 0.162, 0.111, 0.003, 0, 0.86],
          [1.01, 0.162, 0.12],
          [1.048, 0.146, 0.105],
          [1.116, 0.143, 0.098, -0.01],
          [1.15, 0.15, 0.11, -0.015, 0, 0.82],
          [1.225, 0.161, 0.125, -0.012],
          [1.32, 0.18, 0.117, -0.022],
          [1.369, 0.192, 0.098, -0.022],
          [1.414, 0.125, 0.084, -0.012],
          [1.443, 0.066, 0.07],
        ]
      : [
          [0.92, 0.155, 0.107],
          [1.1, 0.147, 0.108],
          [1.35, 0.21, 0.116],
          [1.445, 0.06, 0.065],
        ],
  )
  if (detail === 2) {
    profile(1, 1, [
      [1.392, 0.082, 0.084, 0.011],
      [1.437, 0.079, 0.078, 0.009],
      [1.46, 0.074, 0.075, 0.009, 0, 0.68],
    ])
  }
  profile(3, 2, [
    [1.396, 0.054, 0.051, 0.002],
    [1.527, 0.062, 0.066, 0.028, 0, 0.55],
  ])
  const firstFace = pos.length
  const face = [
    [1.447, 0.029, 0.035, 0.079, 0, 0.53],
    [1.463, 0.054, 0.055, 0.066, 0, 0.68],
    [1.49, 0.067, 0.073, 0.051, 0, 0.85],
    [1.531, 0.073, 0.085, 0.046],
    [1.569, 0.08, 0.091, 0.036],
    [1.583, 0.078, 0.093, 0.034, 0, 0.8],
    [1.594, 0.076, 0.092, 0.032, 0, 0.71],
    [1.613, 0.08, 0.101, 0.032],
    [1.66, 0.078, 0.091, 0.028],
    [1.695, 0.061, 0.073, 0.026],
    // Close the outer skull with a fan under the crown.
    [1.717, detail ? 0.001 : 0, detail ? 0.002 : 0, 0.02],
  ]
  profile(
    3,
    2,
    detail === 2 ? face : [face[0], face[3], face[7], face[9], face[10]],
    detail === 2 ? 32 : n,
  )
  // Recessed eye sockets, brow and cheekbones on the closest head mesh.
  if (detail === 2)
    for (let i = firstFace; i < pos.length; i += 3) {
      const x = Math.abs(pos[i]),
        y = pos[i + 1] + drop
      if (pos[i + 2] - (y - 0.89) * lean < 0.06) continue
      const spot = (cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2))
      pos[i + 2] +=
        0.005 * spot(0.037, 1.61, 0.025, 0.013) -
        0.006 * spot(0.034, 1.586, 0.021, 0.016) +
        0.004 * spot(0.048, 1.567, 0.014, 0.016) -
        0.006 * spot(0.054, 1.527, 0.017, 0.026)
    }
  if (detail) {
    scalp(detail, drop, lean, { pos, parts, radial, colors, index })
    const capStart = pos.length
    // Soft wool fatigue cap. Offset the crown forward and form the
    // peak independently so it shades only the front of the face.
    profile(
      19,
      2,
      [
        [1.627, 0.084, 0.097, 0.028, 0, 0.64],
        [1.654, 0.089, 0.108, 0.028],
        [1.692, 0.094, 0.111, 0.042],
        ...(detail === 2 ? [[1.705, 0.092, 0.103, 0.049, 0, 0.76]] : []),
        [1.714, 0.083, 0.093, 0.053],
        [1.716, 0.003, 0.003, 0.052, 0, 0.82],
      ],
      detail === 2 ? 16 : 9,
    )
    const peak = pos.length
    profile(
      20,
      2,
      [
        [1.63, 0.002, 0.002, 0.129],
        [1.631, 0.082, 0.066, 0.13],
        [1.637, 0.083, 0.067, 0.13],
        [1.639, 0.002, 0.002, 0.13],
      ],
      detail === 2 ? 16 : 9,
    )
    for (let i = peak; i < pos.length; i += 3) {
      const z = pos[i + 2] - (pos[i + 1] + drop - 0.89) * lean
      pos[i + 1] -= 0.185 * (z - 0.13) + pos[i] ** 2 * 1.52
    }
    if (detail === 2) {
      profile(
        20,
        2,
        [
          [1.638, 0.089, 0.108, 0.029],
          [1.651, 0.091, 0.109, 0.029],
        ],
        16,
      )
      for (const side of [-1, 1]) oval(21, 2, side * 0.088, 1.645, 0.054, 0.005, 0.008, 0.008, 1, 5)
    }
    // Crown, pinched brim, narrow hat band.
    profile(
      5,
      2,
      [
        [1.639, 0.009, 0.012, 0.021],
        [1.646, 0.164, 0.175, 0.025],
        [1.655, 0.165, 0.177, 0.025],
        [1.66, 0.099, 0.121, 0.021],
        [1.75, 0.09, 0.106, 0.014],
        [1.769, 0.072, 0.083, 0.014],
        [1.76, 0.001, 0.001, 0.014],
      ],
      detail === 2 ? 18 : n,
    )
    // Press the front of the cap and buckle the crown of the felt hat.
    // Shape the unloaded mesh here so its normals and picking follow the folds.
    for (let i = capStart; i < pos.length; i += 3) {
      const item = parts[(2 * i) / 3]
      if (item !== 19 && item !== 5) continue
      const y = pos[i + 1] + drop,
        x = pos[i],
        z = pos[i + 2] - (y - 0.89) * lean
      const cap = item === 19,
        mid = cap ? 0.042 : 0.016
      const arc = Math.atan2(x, z - mid)
      const upper = T.MathUtils.smoothstep(y, cap ? 1.652 : 1.691, cap ? 1.713 : 1.749)
      const pinch = cap
        ? 0.035 * Math.sin(arc * 4 + 0.6)
        : -0.14 * Math.exp(-((Math.abs(arc) - 0.59) ** 2) / 0.065)
      const lift =
        upper *
        (cap
          ? (0.006 * Math.cos(arc * 3.1) + 0.004 * Math.sin(arc * 4)) *
              Math.min(1, Math.hypot(x, z - mid) / 0.067) -
            0.05 * (z - mid)
          : -0.009 * Math.exp(-((x / 0.04) ** 2)) + 0.005 * Math.sin(arc * 3))
      pos[i] *= 1 + pinch * upper
      pos[i + 1] += lift
      pos[i + 2] += (z - mid) * pinch * upper + lift * lean
    }
    if (detail === 2) {
      profile(
        7,
        2,
        [
          [1.663, 0.101, 0.124, 0.021],
          [1.689, 0.1, 0.12, 0.021],
        ],
        18,
      )
      profile(3, 2, [
        [1.543, 0.014, 0.018, 0.129, 0, 0.45],
        [1.554, 0.018, 0.023, 0.137],
        [1.566, 0.012, 0.024, 0.134],
        [1.612, 0.009, 0.009, 0.122],
      ])

      // A single connected jaw surface with an irregular lower edge.
      // Tuck the front under the mouth and carry the sides to the temples.
      const jaw = pos.length
      profile(
        9,
        2,
        [
          [1.409, 0.008, 0.01, 0.097, 0, 0.57],
          [1.421, 0.038, 0.041, 0.093, 0, 0.66],
          [1.444, 0.058, 0.059, 0.084, 0, 0.77],
          [1.466, 0.068, 0.065, 0.078, 0, 0.89],
          [1.487, 0.074, 0.068, 0.069, 0, 0.92],
          [1.516, 0.078, 0.071, 0.053],
          [1.544, 0.076, 0.06, 0.042, 0, 0.94],
          [1.57, 0.064, 0.038, 0.039, 0, 0.87],
        ],
        36,
      )
      for (let i = jaw; i < pos.length; i += 3) {
        const angle = ((((i - jaw) / 3) % 36) * Math.PI) / 18
        const y = pos[i + 1] + drop
        const rough = Math.sin(angle * 11 + y * 38) + 0.6 * Math.cos(angle * 7 + y * 53)
        const dy = (1 - T.MathUtils.smoothstep(y, 1.415, 1.495)) * 0.005 * rough
        pos[i] += 0.002 * rough * Math.sin(angle)
        pos[i + 1] += dy
        pos[i + 2] += 0.0024 * rough * Math.cos(angle) + lean * dy
      }
      // Eyelids form a curved patch over each socket. The radial attribute
      // stores travel from the lid margin to the upper crease.
      for (const side of [-1, 1]) {
        const start = pos.length / 3,
          cols = 12
        for (let j = 0; j < 4; j++)
          for (let i = 0; i <= cols; i++) {
            const u = (2 * i) / cols - 1,
              v = j / 3
            const x = 0.033 * side + 0.019 * u
            const arch = Math.sqrt(1 - u * u)
            const y = 1.588 + 0.001 * u * side + arch * (0.009 - v * 0.016)
            const z = 0.035 + 0.094 * Math.sqrt(1 - (x / 0.078) ** 2)
            pos.push(x, y - drop, z + (y - 0.89) * lean)
            parts.push(24, 2)
            radial.push(0.016 * arch * v, v, 0)
            const light = j === 3 ? 0.42 : 1
            colors.push(light, light, light)
            if (i && j) {
              const k = start + j * (cols + 1) + i
              index.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
            }
          }
      }
      for (const s of [-1, 1]) {
        oval(3, 2, s * 0.079, 1.556, 0.029, 0.015, 0.031, 0.017, 0.93, 7)

        oval(4, 2, s * 0.07, 1.599, 0.05, 0.013, 0.038, 0.017, 1, 7)
      }
    }
  } else {
    // The last 3D ring shares one crown surface between hair, hat and cap.
    profile(
      5,
      2,
      [
        [1.628, 0.071, 0.093, 0.021, 0, 0.63],
        [1.641, 0.093, 0.117, 0.021],
        [1.663, 0.089, 0.108, 0.021],
        [1.709, 0.072, 0.083, 0.021],
        [1.734, 0, 0, 0.021],
      ],
      6,
    )
  }
  // Carry a single ring frame around the elbow. The outgoing and incoming
  // segments share the same bend instead of meeting at a spherical joint.
  function sleeve(bone, shoulder, elbow, wrist) {
    const a = new T.Vector3(...shoulder),
      b = new T.Vector3(...elbow),
      c = new T.Vector3(...wrist)
    const upper = b.clone().sub(a).normalize(),
      lower = c.clone().sub(b).normalize()
    const rings =
      detail === 2
        ? [
            [-0.19, 0.014],
            [-0.14, 0.045],
            [-0.071, 0.062],
            [0.04, 0.069],
            [0.16, 0.065],
            [0.34, 0.059],
            [0.56, 0.057],
            [0.72, 0.05],
            [0.84, 0.048],
            [0.96, 0.043],
            [1.06, 0.044],
            [1.17, 0.048],
            [1.31, 0.045],
            [1.5, 0.038],
            [1.72, 0.031],
            [1.89, 0.026],
            [1.99, 0.029],
            [2.03, 0.026],
          ]
        : [
            [-0.14, 0.034],
            [0.1, 0.069],
            [0.64, 0.051],
            [0.98, 0.045],
            [1.25, 0.045],
            [1.73, 0.035],
            [2, 0.029],
          ]
    const sides = detail === 2 ? 12 : 7
    closeShoulder(pos.length / 3, sides)
    const frame = new T.Vector3(1, 0, 0).projectOnPlane(upper).normalize()
    // A straight hinge folds the inside of the sleeve back through itself.
    // Join the two shafts by a circular arc tangent to both, keeping the
    // original ring counts and the wrist and shoulder anchors.
    const angle = upper.angleTo(lower)
    const radiusOfBend = 0.068
    const trim = radiusOfBend * Math.tan(angle / 2)
    const inward = lower.clone().projectOnPlane(upper).normalize()
    let tangent = upper.clone()
    for (let row = 0; row < rings.length; row++) {
      const [t, r] = rings[row]
      const along = (t - 1) * b.distanceTo(t < 1 ? a : c)
      const direction = (t < 1 ? upper : lower).clone()
      const center = b.clone()
      if (Math.abs(along) < trim) {
        const theta = angle * (along / trim + 1) * 0.5
        const sin = Math.sin(theta),
          cos = Math.cos(theta)
        center
          .addScaledVector(upper, radiusOfBend * sin - trim)
          .addScaledVector(inward, radiusOfBend * (1 - cos))
        direction.copy(upper).multiplyScalar(cos).addScaledVector(inward, sin)
      } else center.addScaledVector(direction, along)
      frame.applyQuaternion(new T.Quaternion().setFromUnitVectors(tangent, direction))
      tangent = direction
      const cross = new T.Vector3().crossVectors(frame, direction)
      const first = pos.length / 3
      for (let i = 0; i < sides; i++) {
        const theta = (i * Math.PI * 2) / sides
        const radius = r * (1 + 0.027 * Math.cos(theta * 3 + t * 7))
        const offset = frame
          .clone()
          .multiplyScalar(radius * Math.sin(theta))
          .addScaledVector(cross, radius * Math.cos(theta))
        pos.push(center.x + offset.x, center.y + offset.y, center.z + offset.z)
        radial.push(...offset.toArray())
        parts.push(t <= 1 ? 11 : 12, bone)
        // Darken the inner fold only where the forearm closes toward the upper arm.
        const inside = inward.dot(offset) / radius
        const fold =
          T.MathUtils.smoothstep(angle, 0.55, 1.85) *
          Math.max(0, inside) *
          Math.exp(-(((t - 1) / 0.16) ** 2))
        const shade = 0.94 + 0.055 * Math.cos(theta * 2 + t * 6) - 0.34 * fold
        // The sleeve tint is monochrome. Reuse G and B for the length
        // coordinate and angle around the moving ring, without a new attribute.
        colors.push(shade, t, theta)
        if (row) {
          const u = first + i,
            v = first + ((i + 1) % sides)
          index.push(u - sides, v - sides, u, v - sides, v, u)
        }
      }
    }
  }
  // Clothes follow the shoulder, elbow and wrist joints. Extra material IDs
  // let the shader shorten a sleeve without exposing gaps at the elbow.
  for (const s of [-1, 1]) {
    const arm = 3 * s,
      leg = 4 * s
    const { shoulder, elbow, wrist, hand, hip, knee, ankle } = joints(stance, s)
    const between = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
    if (!detail) {
      segment(11, arm, shoulder, elbow, 0.065, 0.05, 0.94)
      segment(12, arm, elbow, wrist, 0.046, 0.031, 0.98)
    } else {
      sleeve(arm, shoulder, elbow, wrist)
      // Rolled sleeve cuff, suppressed for full and missing sleeves.
      segment(13, arm, between(elbow, wrist, -0.06), between(elbow, wrist, 0.204), 0.058, 0.056, 0.85)
      const reach = new T.Vector3(...hand).normalize()
      const across = new T.Vector3(1, 0, 0)
      if (Math.abs(reach.x) > 0.69) across.set(0, 1, 0)
      const lateral = new T.Vector3().crossVectors(reach, across).normalize()
      const inward = new T.Vector3().crossVectors(reach, lateral).normalize().multiplyScalar(s)
      const point = (t, l = 0, d = 0) =>
        new T.Vector3(...wrist)
          .addScaledVector(reach, t)
          .addScaledVector(lateral, l)
          .addScaledVector(inward, d)
          .toArray()
      if (carrying && s > 0) {
        // Hold the bail against the palm. The finger tips curl back under
        // the grip and the thumb crosses the upper side.
        segment(3, arm, wrist, [0.215, 0.749, 0.066], 0.028, 0.032, 0.93)
        if (detail === 2) {
          for (let j = 0; j < 4; j++) {
            const z = 0.042 + j * 0.016
            segment(3, arm, [0.22, 0.766, z], [0.22, 0.73, z], 0.011, 0.009, 0.91, 5)
            segment(3, arm, [0.22, 0.73, z], [0.193, 0.734, z], 0.009, 0.007, 0.84, 5)
          }
          segment(3, arm, [0.195, 0.779, 0.083], [0.192, 0.743, 0.095], 0.015, 0.01, 0.95, 6)
        } else segment(3, arm, [0.215, 0.754, 0.066], [0.204, 0.729, 0.066], 0.032, 0.021)
      } else if (stance === 4 && s > 0) {
        // The heel of the supporting hand takes weight. Splay the fingers
        // along the earth instead of curling them through it.
        const palm = [0.312, 0.026, -0.34]
        segment(3, arm, wrist, palm, 0.029, 0.024, 0.94)
        oval(3, arm, ...palm, 0.043, 0.021, 0.047, 0.95, detail === 2 ? 9 : 5)
        if (detail === 2) {
          for (let j = 0; j < 4; j++) {
            const spread = (j - 1.5) * 0.017
            const root = [0.319 + spread, 0.021, -0.364 + 0.38 * spread]
            const tip = [0.349 + 1.42 * spread, 0.013, -0.444 + 0.38 * spread + 0.009 * Math.abs(j - 1)]
            segment(3, arm, root, tip, 0.011, 0.008, 0.94, 5)
          }
          segment(3, arm, [0.29, 0.025, -0.324], [0.252, 0.015, -0.371], 0.016, 0.01, 0.9, 6)
        } else segment(3, arm, palm, [0.346, 0.019, -0.433], 0.025, 0.015)
      } else {
        if (detail === 2) {
          // In the wrist frame +Y runs toward the knuckles, +Z curls
          // inward. Reverse the local X axis on one side to keep winding.
          const base = pos.length
          profile(
            3,
            arm,
            [
              [-0.014, 0.023, 0.019, 0, 0, 0.78],
              [0.004, 0.029, 0.021, 0, 0, 0.89],
              [0.032, 0.034, 0.021, 0.002, -s * 0.002, 0.97],
              [0.061, 0.037, 0.016, 0.002, 0, 1],
              [0.079, 0.031, 0.008, 0.003, 0, 0.85],
            ],
            8,
          )
          // Little finger through index. The outer fingers curl more.
          for (let j = 0; j < 4; j++) {
            const spread = -s * (j - 1.5) * 0.017
            const length = [0.052, 0.068, 0.075, 0.068][j]
            const curl = [0.032, 0.029, 0.024, 0.018][j]
            const width = [0.008, 0.009, 0.0095, 0.009][j]
            profile(
              3,
              arm,
              [
                [0.068, width, width, 0.002, spread * 0.94, 0.82],
                [0.077, width * 1.04, width, 0.002, spread, 1],
                [
                  0.077 + length * 0.48,
                  width * 0.91,
                  width * 0.93,
                  0.004 + curl * 0.18,
                  spread * 1.05,
                  0.96,
                ],
                [
                  0.077 + length * 0.78,
                  width * 0.81,
                  width * 0.86,
                  0.004 + curl * 0.58,
                  spread * 1.04,
                  0.87,
                ],
                [0.077 + length * 0.94, width * 0.61, width * 0.72, 0.003 + curl * 0.88, spread, 0.95],
                [0.077 + length, 0, 0, 0.003 + curl, spread * 0.97, 0.92],
              ],
              5,
            )
          }
          // The thumb branches at the heel of the palm and turns toward the index.
          profile(
            3,
            arm,
            [
              [0.013, 0.014, 0.013, 0.004, -s * 0.018, 0.84],
              [0.036, 0.016, 0.015, 0.009, -s * 0.025, 0.97],
              [0.056, 0.012, 0.011, 0.016, -s * 0.036, 1],
              [0.075, 0.01, 0.01, 0.024, -s * 0.039, 0.92],
              [0.089, 0.009, 0.008, 0.031, -s * 0.034, 0.94],
              [0.096, 0, 0, 0.034, -s * 0.03, 0.85],
            ],
            5,
          )
          const rotate = (a, i) =>
            new T.Vector3()
              .addScaledVector(lateral, -s * a[i])
              .addScaledVector(reach, a[i + 1])
              .addScaledVector(inward, a[i + 2])
          const origin = new T.Vector3(...wrist)
          for (let i = base; i < pos.length; i += 3) {
            rotate(pos, i).add(origin).toArray(pos, i)
            rotate(radial, i).toArray(radial, i)
          }
        } else {
          segment(3, arm, point(-0.012), point(0.076), 0.029, 0.033, 0.94)
          segment(3, arm, point(0.068), point(0.139, 0, 0.016), 0.033, 0.019)
        }
      }
    }
    segment(2, leg, hip, knee, 0.094, 0.074)
    segment(22, leg, knee, ankle, 0.072, 0.056, 0.92)
    if (detail)
      segment(
        23,
        leg,
        between(knee, ankle, -0.042),
        between(knee, ankle, 0.245),
        0.068,
        0.077,
        0.86,
        detail === 2 ? 10 : 6,
      )
    if (detail) {
      oval(2, leg, ...knee, 0.076, 0.074, 0.073, 0.91, 8)
      // Trousers gather at the ankle above a foot or shoe.
      const [x, , z] = ankle
      // Middle-distance feet retain the whole outline without separate toes.
      profile(
        detail === 2 ? 14 : 26,
        leg,
        [
          [0.011, 0.05, 0.122, z + 0.045, x, 0.57],
          [0.027, 0.054, 0.125, z + 0.045, x, 0.74],
          [0.055, 0.053, 0.121, z + 0.043, x, 0.85],
          [0.073, 0.048, 0.096, z + 0.016, x, 0.94],
          [0.107, 0.041, 0.056, z - 0.012, x, 0.88],
          [0.136, 0.041, 0.045, z - 0.016, x, 0.77],
        ],
        detail === 2 ? 12 : 7,
        z,
      )
      if (detail === 2) {
        profile(
          15,
          leg,
          [
            [0, 0.002, 0.002, z - 0.031, x, 0.32],
            [0, 0.039, 0.046, z - 0.031, x, 0.51],
            [0.009, 0.04, 0.047, z - 0.031, x, 0.62],
            [0.009, 0.054, 0.13, z + 0.045, x, 0.48],
            [0.023, 0.056, 0.131, z + 0.045, x, 0.81],
            [0.024, 0.05, 0.117, z + 0.045, x, 0.74],
          ],
          12,
          z,
        )
        const firstToe = pos.length
        for (let j = 0; j < 5; j++)
          oval(
            16,
            leg,
            x + s * [-0.034, -0.012, 0.007, 0.024, 0.039][j],
            0.023 - j * 0.0014,
            z + 0.143 - 0.0017 * j - 0.00125 * j * j,
            0.012 - j * 0.0011,
            0.017 - j * 0.00165,
            0.032 - j * 0.0023,
            0.95,
            5,
          )
        // All five toes rotate about the same sole as the upper.
        for (let k = firstToe; k < pos.length; k += 3) {
          radial[k] = pos[k] - x
          radial[k + 1] = pos[k + 2] - z - radial[k + 2]
        }
      }
    } else {
      // A six-face fan reaches the ground in the outer 3D ring. Keep the
      // forward length of the toe, with the peak over the moving ankle.
      const [x, , z] = ankle
      profile(
        26,
        leg,
        [
          [0.003, 0.068, 0.129, z + 0.045, x, 0.89],
          [0.129, 0, 0, z, x, 0.96],
        ],
        6,
        z,
      )
    }
  }
  if (carrying && detail) {
    // Carrying tin and wire bail. The handle follows the right palm.
    profile(
      17,
      3,
      [
        [0.423, 0, 0.48],
        [0.423, 0.08, 0.71],
        [0.428, 0.081, 1.24],
        [0.433, 0.078, 0.77],
        [0.607, 0.092, 0.85],
        [0.61, 0.095, 1.23],
        [0.616, 0.094, 1.54],
        [0.618, 0.088, 1.27],
        [0.61, 0.087, 0.76],
        [0.433, 0.074, 0.29],
        [0.433, 0, 0.21],
      ].map(([y, r, light]) => [y, r, r, 0.066, 0.205, light]),
      detail === 2 ? 12 : 8,
    )
    for (const side of [-1, 1])
      segment(
        17,
        3,
        [0.205, 0.603, 0.066 + side * 0.093],
        [0.205, 0.743, 0.066 + side * 0.037],
        0.004,
        0.004,
        0.83,
        4,
      )
    segment(17, 3, [0.205, 0.743, 0.028], [0.205, 0.743, 0.105], 0.007, 0.007, 0.92, 5)
  }
  if (stance === 7 && detail) {
    // The left hand supports a folded garment. Its free lower edge hangs
    // between the knees. Use the same scale and lean as the wrists.
    const begin = pos.length
    profile(
      25,
      -3,
      [
        [0.064, 0.006, 0.005, 0.554, -0.018, 0.62],
        [0.063, 0.136, 0.021, 0.552, -0.019, 0.72],
        [0.27, 0.152, 0.037, 0.522, -0.01, 0.9],
        [0.35, 0.126, 0.038, 0.507, -0.006, 1.11],
        [0.412, 0.08, 0.035, 0.513, -0.003, 1.17],
        [0.42, 0.057, 0.018, 0.515, 0, 1.08],
        [0.415, 0.002, 0.003, 0.516, 0, 0.84],
      ],
      detail === 2 ? 18 : 8,
    )
    for (let i = begin; i < pos.length; i += 3) {
      const x = pos[i],
        y = pos[i + 1]
      const fold = Math.sin(x * 83 + y * 6) + 0.42 * Math.sin(x * 53 - y * 15)
      pos[i + 2] += (0.01 + 0.052 * (0.42 - y)) * fold
      pos[i + 1] += (0.015 * fold * (0.44 - y)) / 0.29
    }
  }
  if (stance === 6 && detail) {
    // Soft bundle across the hands has its own silhouette for wringing.
    for (let i = 0; i < 4; i++)
      oval(18, 3, (i - 1.5) * 0.047, 0.327 + 0.022 * Math.sin(i * 4), 0.51, 0.063, 0.074, 0.072, 0.84, 7)
    // A shallow salvaged dish in both hands. Roll the rim back into an
    // interior wall so looking down into it does not reveal a hollow mesh.
    profile(
      8,
      3,
      [
        [0.296, 0.002, 0.002, 0.51, 0, 0.56],
        [0.3, 0.068, 0.064, 0.51, 0, 0.76],
        [0.341, 0.103, 0.098, 0.51, 0, 0.84],
        [0.359, 0.105, 0.101, 0.51, 0, 1.28],
        [0.361, 0.1, 0.096, 0.51, 0, 1.2],
        [0.311, 0.068, 0.063, 0.51, 0, 0.47],
        [0.309, 0.001, 0.001, 0.51, 0, 0.33],
      ],
      detail === 2 ? 19 : 9,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('part', new T.Float32BufferAttribute(parts, 2))
  geo.setAttribute('radial', new T.Float32BufferAttribute(radial, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
