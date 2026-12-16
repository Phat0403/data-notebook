// Chapter 9 · Sequence number ordering (pp. 334–338, Figure 9-8)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-sequence-numbers',
  chapter: 9,
  order: 5,
  title: 'Sequence Number Ordering',
  summary: 'Tracking every causal dependency is impractical. Compact sequence numbers can capture causality instead — but not quite everything.',
  minutes: 15,
  level: 'intermediate',
  pages: '334–338',
  covers: ['Sequence number ordering'],
  legend: ['write', 'event'],
  metrics: [
    { id: 'consistent', label: 'Causally consistent?', icon: 'Check' },
    { id: 'counter', label: 'Counter', icon: 'Hash' },
  ],
  goals: [
    { text: 'Why compact sequence numbers / logical clocks replace full causal tracking', step: 1 },
    { text: 'A single leader\'s log already gives a causally consistent total order', step: 2 },
    { text: 'Non-causal generators: odd/even, physical clocks, block allocation — all flawed', step: 3 },
    { text: 'Lamport timestamps: (counter, node ID), with the max-seen-so-far rule', step: 4 },
    { text: 'Why a total order still is not enough for a uniqueness constraint', step: 7 },
  ],
  steps: [
    {
      short: 'Logical clocks',
      tag: 'setup',
      title: 'Compact numbers instead of full causal tracking',
      body: [
        'Explicitly tracking every causal dependency does not scale: clients read lots of data before writing, and it is unclear which reads a write really depends on.',
        'Instead, use a <span class="term">sequence number</span> or <span class="term">timestamp</span> — not necessarily from a time-of-day clock, but from a <span class="term">logical clock</span>: an algorithm that hands out increasing numbers for operations. These are compact (a few bytes) and give a <b>total order</b>: any two can always be compared.',
      ],
      metrics: { consistent: '?', counter: 1 },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 10, ch: 2.4, gap: 0.4, label: 'Logical clock output', cells: [{ t: '1', tone: 'blue' }, { t: '2', tone: 'blue' }, { t: '3', tone: 'blue' }, { t: '4', tone: 'blue' }] },
        },
        notes: [{ x: 0, y: 7, w: 20, text: 'Compact, always comparable — unlike full causal dependency sets.' }],
      },
    },
    {
      short: 'Leader log',
      tag: 'technique',
      title: 'Single-leader replication already does this',
      body: [
        'In single-leader replication, the replication log <b>already defines a total order of writes consistent with causality</b>: the leader just increments a counter per operation, and every follower applies writes in that same order.',
        'The order is consistent with causality <i>by construction</i>: we promise that if A causally happened before B, A gets a lower number than B — concurrent operations can be numbered either way.',
      ],
      metrics: { consistent: 'Yes', counter: '1,2,3,…' },
      good: ['consistent'],
      scene: {
        nodes: {
          ld: { kind: 'db', x: 0, y: 4, label: 'Leader', icon: 'Crown', tone: 'amber' },
          f1: { kind: 'db', x: 18, y: 0, label: 'Follower 1' },
          f2: { kind: 'db', x: 18, y: 9, label: 'Follower 2' },
        },
        groups: { log: { x: 32, y: 2, cw: 4, ch: 2.2, gap: 0.3, label: 'Replication log', dir: 'col', cells: [{ t: '#1' }, { t: '#2' }, { t: '#3' }] } },
        links: { a: { from: 'ld', to: 'f1', dash: true }, b: { from: 'ld', to: 'f2', dash: true } },
        flows: [{ link: 'a', kind: 'repl', bounce: true }, { link: 'b', kind: 'repl', bounce: true, rate: 0.6 }],
      },
    },
    {
      short: 'No leader',
      tag: 'problem',
      title: 'Without a single leader, naive generators break causality',
      body: [
        'With multi-leader, leaderless, or partitioned databases, three common approaches fall short: <b>(1)</b> each node generates disjoint numbers (e.g. odd/even, or a node ID embedded in the bits) — but nodes may generate operations at different rates, so an odd number and an even number can\'t tell you which came first.',
        '<b>(2)</b> attach a physical time-of-day timestamp — but clock skew can assign a <b>lower</b> timestamp to an operation that actually happened causally later. <b>(3)</b> pre-allocate blocks of numbers (node A gets 1–1000, node B gets 1001–2000) — but a causally later operation can land in an earlier block.',
      ],
      metrics: { consistent: 'No', counter: 'Odd/even, clock, or block' },
      bad: ['consistent'],
      scene: {
        groups: {
          g1: { x: 0, y: 0, cw: 3, ch: 2.2, gap: 0.3, label: 'Odd / even per node', cells: [{ t: '1', tone: 'blue' }, { t: '2', tone: 'green' }, { t: '3', tone: 'blue' }, { t: '4', tone: 'green' }] },
          g2: { x: 0, y: 6, cw: 9, ch: 2.2, gap: 0.3, label: 'Physical clock', cells: [{ t: '09:01.3', tone: 'amber' }, { t: '09:01.1', tone: 'red', mark: 'dead' }] },
          g3: { x: 0, y: 12, cw: 9, ch: 2.2, gap: 0.3, label: 'Block allocation', cells: [{ t: '1–1000', tone: 'teal' }, { t: '1001–2000', tone: 'violet' }] },
        },
      },
    },
    {
      short: 'Lamport',
      tag: 'solution',
      title: 'Lamport timestamps: (counter, node ID)',
      body: [
        'Leslie Lamport\'s 1978 solution, now one of the most-cited papers in distributed systems: each node keeps a counter and its own unique ID; a <span class="term">Lamport timestamp</span> is the pair <code>(counter, node ID)</code>. Compare by counter first, then by node ID to break ties — this gives a total order.',
        'The crucial extra rule, which makes it <b>consistent with causality</b>: every node and client remembers the <b>maximum counter it has seen so far</b>, and attaches that maximum to every request. When a node receives a request with a higher maximum than its own counter, it <b>jumps its own counter forward</b> to match.',
      ],
      metrics: { consistent: 'Yes', counter: '(c, nodeId)' },
      good: ['consistent'],
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 10, ch: 2.2, gap: 0.3, label: 'Timestamp = (counter, node id)', cells: [{ t: '(3, 2)', tone: 'teal' }, { t: '<', tone: 'gray' }, { t: '(6, 1)', tone: 'violet' }] },
        },
      },
    },
    {
      short: 'Fig 9-8',
      tag: 'case',
      title: 'Figure 9-8: carrying the maximum forward',
      body: [
        'Client A writes through node 2, which has already reached counter 5. A then writes through node 1, whose counter was only 1 — but A carries the max value 5 along, so node 1 <b>jumps forward</b> to 6 before assigning its next timestamp.',
        'Node 1 and node 2 may independently reach the same counter value at times, but the node ID breaks the tie, keeping every timestamp unique and the whole order consistent with causality.',
      ],
      metrics: { consistent: 'Yes', counter: '1 → 6' },
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('a', 'Client A'), L('n1', 'Node 1', 'db'), L('n2', 'Node 2', 'db'), L('b', 'Client B')],
          items: [
            { msg: 'write, max=0', lane: 'a', to: 'n2', t: 0.4, t2: 1.6, tone: 'blue' },
            { msg: '(5, 2)', lane: 'n2', to: 'a', t: 1.8, t2: 3, tone: 'teal' },
            { msg: 'write, max=5', lane: 'a', to: 'n1', t: 3.4, t2: 4.8, tone: 'blue' },
            { msg: '(6, 1)', lane: 'n1', to: 'a', t: 5, t2: 6.4, tone: 'violet' },
            { op: 'c: 1→6', lane: 'n1', t: 4.9 },
            { op: 'c: 1..5', lane: 'n2', t: 1.5 },
            { bar: 'writes, max=0..4', lane: 'b', t: 0.2, t2: 7.6, tone: 'gray' },
          ],
        },
      },
    },
    {
      short: 'Not vectors',
      tag: 'insight',
      title: 'Lamport timestamps are not version vectors',
      body: [
        'They are often confused, but they serve different purposes. <span class="term">Version vectors</span> (Chapter 5) can tell whether two operations are <b>concurrent or causally dependent</b>. Lamport timestamps always impose a <b>total order</b> — from the order alone, you <b>cannot tell</b> whether two operations were actually concurrent or one depended on the other.',
      ],
      metrics: { consistent: 'Total order only', counter: '—' },
      compare: {
        head: ['', 'Lamport timestamp', 'Version vector'],
        rows: [['Tells total order?', 'Yes', 'No'], ['Tells concurrent vs dependent?', 'No', 'Yes']],
      },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 15, ch: 2.4, gap: 0.5, label: 'Different jobs', cells: [{ t: 'Lamport: total order', tone: 'violet' }, { t: 'Version vector: concurrency detection', tone: 'teal' }] },
        },
      },
    },
    {
      short: 'Not enough',
      tag: 'problem',
      title: 'Timestamp ordering is not sufficient',
      body: [
        'Take username uniqueness: two users race to register the same name; the book\'s rule-of-thumb is "pick the lower timestamp as winner, after the fact". That works once you have <b>collected every registration attempt</b> and can compare them.',
        'But a node handling one request <b>right now</b> cannot know if another node is concurrently registering the same name with a lower timestamp it hasn\'t heard about yet. To be sure, it would have to check with every other node — and if one is unreachable, the whole thing grinds to a halt. The total order only <b>emerges after the fact</b>; you also need to know <i>when it is finalized</i>.',
      ],
      callout: { kind: 'warn', text: 'A total order of operations alone cannot implement a uniqueness constraint — you additionally need to know your order will never be revised.' },
      metrics: { consistent: 'Total order ≠ enough', counter: '—' },
      bad: ['consistent'],
      scene: {
        nodes: {
          r1: { kind: 'client', x: 0, y: 1, label: 'Node 1', sub: 'claims "alice" @ t=5' },
          r2: { kind: 'client', x: 0, y: 9, label: 'Node 2', sub: 'claims "alice" @ t=3?', tags: [{ text: 'unknown to Node 1', tone: 'red' }] },
          q: { kind: 'users', x: 20, y: 5, label: '"alice"?', icon: 'Key', tone: 'amber' },
        },
        links: { a: { from: 'r1', to: 'q' }, b: { from: 'r2', to: 'q', dash: true } },
        notes: [{ x: 14, y: 11, w: 15, text: 'Node 1 can\'t decide now without checking every other node.', tone: 'red' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: sequence number ordering',
      body: [
        'Logical sequence numbers are compact and give a total order. A single leader\'s log gets causal consistency for free; naive multi-node generators (odd/even, physical clocks, blocks) do not. Lamport timestamps fix that with a max-seen-so-far rule — but a total order alone still cannot decide uniqueness constraints in real time, since the order is only final in hindsight.',
      ],
      metrics: { consistent: 'Needs finality too', counter: 'Lamport' },
      compare: {
        head: ['Generator', 'Causally consistent?', 'Finalized immediately?'],
        rows: [['Single-leader log counter', 'Yes', 'Yes'], ['Odd/even, clocks, blocks', 'No', 'n/a'], ['Lamport timestamp', 'Yes', 'No — needs total order broadcast']],
      },
      quiz: {
        q: 'Why can\'t Lamport timestamps alone enforce a uniqueness constraint in real time?',
        options: [
          'Because Lamport timestamps are too large to compare quickly',
          'Because the total order is only knowable in hindsight — a node deciding right now cannot be sure another node isn\'t concurrently claiming the same key with a timestamp it hasn\'t seen yet',
          'Because Lamport timestamps are not unique across nodes',
          'Because Lamport timestamps require a time-of-day clock',
        ],
        answer: 1,
        explain: 'The order only "finalizes" once every relevant operation has been collected; deciding a uniqueness claim immediately needs to also know the order is final, which points towards total order broadcast.',
      },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 28, ch: 2.4, gap: 0.5, label: 'What\'s missing', cells: [
            { t: 'Total order (Lamport gives this)', tone: 'green' },
            { t: 'Knowing the order is finalized (needs more)', tone: 'red', mark: 'hit' },
          ] },
        },
      },
    },
  ],
};
