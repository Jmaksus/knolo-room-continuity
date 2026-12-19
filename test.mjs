// SPDX-License-Identifier: Apache-2.0
import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect, oneNightRepairs } from './solver.mjs'
import { cases } from './cases.mjs'

test('nightly and individual feasibility do not imply a stable assignment', () => {
  const x = cases[0].input
  const r = inspect(x)
  assert.ok(r.nightly.every(Boolean))
  assert.deepEqual(r.candidates, {early: ['A'], late: ['A']})
  assert.equal(r.stable, null)
  assert.deepEqual(oneNightRepairs(x), [
    {room: 'B', night: 0, stable: {early: 'B', late: 'A'}},
    {room: 'B', night: 2, stable: {early: 'A', late: 'B'}}
  ])
  assert.equal(x.rooms.B, 'X.X')
})
test('each failure mode has its own witness', () => {
  assert.deepEqual(cases.map(c => inspect(c.input).reason), [
    'stayover bottleneck', 'fragmented inventory', 'nightly shortage', 'feasible', 'feasible'
  ])
  assert.deepEqual(inspect(cases[3].input).stable, {flex:'B', level:'A'})
  assert.deepEqual(inspect(cases[4].input).stable, {left:'A', right:'A'})
  assert.deepEqual(oneNightRepairs(cases[2].input), [])
  assert.deepEqual(oneNightRepairs(cases[3].input), [])
})
test('reject malformed calendars, unknown rooms, empty stays and duplicate IDs', () => {
  const {rooms, stays} = cases[0].input
  for (const bad of [{A:'..',B:'...'}, {A:'*'}, {}, {A:'.'.repeat(32)}])
    assert.throws(() => inspect({rooms:bad,stays}), RangeError)
  for (const bad of [{end:0},{start:0.5},{start:-1},{end:4},{allow:['Z']},{id:'late'}])
    assert.throws(() => inspect({rooms,stays:[{...stays[0], ...bad},stays[1]]}), RangeError)
})
test('independent two-stay oracle across all 64 calendars and 36 interval pairs', () => {
  const intervals = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]
  const bits = n => [0,1,2].map(i => n & (1 << i) ? 'X' : '.').join('')
  for (let mask = 0; mask < 64; mask++) {
    const rooms = {A:bits(mask), B:bits(mask >> 3)}
    for (const [i,j] of intervals) for (const [k,l] of intervals) {
      const ok = ['AA','AB','BA','BB'].some(([p,q]) =>
        (p !== q || j <= k || l <= i) &&
        !rooms[p].slice(i,j).includes('X') && !rooms[q].slice(k,l).includes('X'))
      const stays = [[i,j],[k,l]].map(([start,end],n) =>
        ({id:'s'+n,start,end,allow:['A','B']}))
      assert.equal(Boolean(inspect({rooms,stays}).stable),ok)
    }
  }
})
