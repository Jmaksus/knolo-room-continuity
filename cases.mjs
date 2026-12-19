// SPDX-License-Identifier: Apache-2.0
const stay = (id, start, end, allow = ['A', 'B']) => ({id, start, end, allow})

export const cases = [
  {
    title: 'Stayover bottleneck',
    input: {rooms: {A: '...', B: 'X.X'}, stays: [stay('early', 0, 2), stay('late', 1, 3)]},
    answer: 'A works for either reservation alone. Both need A on night 1. A nightly reassignment hides the conflict. If operations can release B on night 0 or 2, one repair suffices. Recheck before confirming. A room switch needs separate guest consent.'
  },
  {
    title: 'Fragmented inventory',
    input: {rooms: {A: '.X', B: 'X.'}, stays: [stay('long', 0, 2)]},
    answer: 'Total supply equals demand. The intersection of open rooms over the whole stay is empty. Show the split to the agent and ask about different dates. Never describe two room segments as an uninterrupted stay.'
  },
  {
    title: 'Nightly shortage',
    input: {rooms: {A: '..', B: '..'}, stays: [stay('lift', 0, 2, ['A']), stay('stepfree', 1, 2, ['A'])]},
    answer: 'Only A meets both requests. An extra unrestricted room does not change eligibility. Night 1 already fails even if moves are permitted. Escalate for equivalent inventory without relaxing a hard requirement.'
  },
  {
    title: 'Greedy trap',
    input: {rooms: {A: '..', B: '..'}, stays: [stay('flex', 0, 2), stay('level', 1, 2, ['A'])]},
    answer: 'Allocating the first available room to flex blocks level. Backtrack on tentative allocations. Reserve A for level and B for flex, preserving the same room throughout each stay. Represent existing commitments as fixed restrictions.'
  },
  {
    title: 'Checkout boundary',
    input: {rooms: {A: '..'}, stays: [stay('left', 0, 1, ['A']), stay('right', 1, 2, ['A'])]},
    answer: 'The departure day is excluded. A room can be assigned again that afternoon if servicing permits. Model a full cleaning night explicitly as X. This simplified model has no hourly turnover times.'
  }
]
