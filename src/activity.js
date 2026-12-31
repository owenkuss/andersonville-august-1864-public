// Staged actions for anonymous figures. Keep the existing grid and paths intact.
export function arrangeActivity(people, spacing, branch, blocked) {
  const grouped = new Set()
  for (const p of people) {
    if (p.profile) continue
    const delta = branch(p.x) - p.z
    if (p.pose === 2) {
      if (Math.abs(delta) < 73 && p.id % 3 === 1) p.task = 'carry'
      continue
    }
    if (p.pose === 1) {
      if (Math.abs(delta) < 6.8 && p.x < 30 && p.id % 4 === 0) {
        p.task = 'wash'
        p.angle = (delta > 0 ? 0 : Math.PI) + 0.42 * Math.sin(p.phase)
      }
      if (!p.task && p.id % 73 === 0) p.task = 'mend'
      // Keep outstretched feet out of the nearest shelter or person's torso.
      for (const offset of [0, 0.55, -0.55, 1.23, -1.23, 2.5, -2.5, Math.PI]) {
        const a = p.angle + offset
        const x = p.x + 0.71 * Math.sin(a),
          z = p.z + 0.71 * Math.cos(a)
        if (
          blocked(x, z, 0.225) ||
          spacing.near(x, z, 0.46, (q) => q !== p && Math.hypot(q.x - x, q.z - z) < 0.46)
        )
          continue
        p.angle = a
        break
      }
      continue
    }
    if (grouped.has(p.id) || p.id % 4 !== 0) continue
    let peer = null,
      best = 1.96
    spacing.near(p.x, p.z, 2, (q) => {
      if (q === p || q.profile || q.pose !== 0 || grouped.has(q.id)) return
      const d = Math.hypot(q.x - p.x, q.z - p.z)
      if (d < best && !blocked((q.x + p.x) * 0.5, (q.z + p.z) * 0.5, 0.16)) {
        peer = q
        best = d
      }
    })
    if (peer) {
      const direction = Math.atan2(peer.x - p.x, peer.z - p.z)
      // Positive local head rotation cancels the same amount of body yaw.
      p.peerTurn = 0.33 * Math.sin(p.phase)
      peer.peerTurn = 0.36 * Math.sin(peer.phase)
      p.angle = direction + p.peerTurn
      peer.angle = direction + Math.PI + peer.peerTurn
      const drop = p.y - peer.y + 1.59 * (p.scale - peer.scale)
      p.peerPitch = Math.min(0.22, Math.max(-0.22, Math.atan2(drop, best)))
      peer.peerPitch = -p.peerPitch
      p.peer = peer.id
      peer.peer = p.id
      grouped.add(p.id)
      grouped.add(peer.id)
    }
  }
}
