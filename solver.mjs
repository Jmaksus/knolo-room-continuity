// SPDX-License-Identifier: Apache-2.0
// Choose a single room for each entire half-open interval [in, out).
// Deliberately bounded to small examples. Dots are open, X is out of service.
export function inspect({ rooms, stays }) {
  const ids = Object.keys(rooms).sort()
  const width = rooms[ids[0]]?.length
  if (!width || width > 31 || ids.length > 6 ||
      ids.some(id => !/^[A-Z]$/.test(id) || typeof rooms[id] !== 'string' ||
        rooms[id].length !== width || !/^[.X]+$/.test(rooms[id]))) {
    throw new RangeError('Expected 1-6 room calendars of equal length (1-31 nights)')
  }
  if (!Array.isArray(stays) || stays.length > 7 ||
      new Set(stays.map(s => s.id)).size !== stays.length) {
    throw new RangeError('At most seven distinct stays')
  }
  const rows = stays.map(({id, start, end, allow}) => {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || typeof id !== 'string' ||
        !Number.isInteger(start) || !Number.isInteger(end) ||
        start < 0 || end <= start || end > width ||
        !Array.isArray(allow) || allow.some(room => !ids.includes(room))) {
      throw new RangeError('Invalid stay interval, id or room list')
    }
    const nights = Array.from({length: end - start}, (_, i) => start + i)
    return {id, nights, allow: ids.filter(room => allow.includes(room))}
  })
  const available = (stay, nights) => stay.allow.filter(room =>
    nights.every(n => rooms[room][n] === '.'))

  function assign(plan) {
    const used = new Set()
    const chosen = new Map()
    function tryNext(index) {
      if (index === plan.length) return true
      const {id, candidates, nights} = plan[index]
      for (const room of candidates) {
        const keys = nights.map(n => room + n)
        if (keys.some(k => used.has(k))) continue
        keys.forEach(k => used.add(k))
        chosen.set(id, room)
        if (tryNext(index + 1)) return true
        chosen.delete(id)
        keys.forEach(k => used.delete(k))
      }
      return false
    }
    return tryNext(0) ? Object.fromEntries(chosen) : null
  }

  const nightly = Array.from({length: width}, (_, n) =>
    assign(rows.filter(s => s.nights.includes(n)).map(s => ({
      id: s.id, nights: [n], candidates: available(s, [n])
    }))))
  const plan = rows.map(s => ({...s, candidates: available(s, s.nights)}))
  const stable = assign(plan)
  const reason = stable ? 'feasible' : nightly.includes(null) ? 'nightly shortage'
    : plan.some(s => s.candidates.length === 0) ? 'fragmented inventory' : 'stayover bottleneck'
  return {reason, nightly, candidates: Object.fromEntries(plan.map(s => [s.id, s.candidates])), stable}
}

// Enumerate single repairs in a hypothetical calendar. Never change a real room's status.
export function oneNightRepairs(input) {
  if (inspect(input).stable) return []
  const fixes = []
  for (const [room, calendar] of Object.entries(input.rooms)) {
    for (let n = 0; n < calendar.length; n++) {
      if (calendar[n] !== 'X') continue
      const open = calendar.slice(0, n) + '.' + calendar.slice(n + 1)
      const {stable} = inspect({...input, rooms: {...input.rooms, [room]: open}})
      if (stable) fixes.push({room, night: n, stable})
    }
  }
  return fixes
}
