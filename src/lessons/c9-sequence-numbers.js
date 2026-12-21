// Chapter 9 · Sequence number ordering (pp. 334–338, Figure 9-8)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-sequence-numbers',
  chapter: 9,
  order: 5,
  title: 'Sequence Number Ordering',
  summary: 'Sequence numbers are a small total order that can respect causality. They still cannot decide a unique name in real time.',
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
    { text: 'A sequence number is a few bytes and totally ordered. Tracking every read is not.', step: 1 },
    { text: 'The leader log already numbers writes so an earlier cause gets a lower number.', step: 2 },
    { text: 'Odd/even counters, wall clocks, and number blocks can put a later operation first.', step: 3 },
    { text: 'A Lamport timestamp is (counter, node id). Carry the max counter you have seen.', step: 4 },
    { text: 'A total order of timestamps is not final until you have collected every operation.', step: 7 },
  ],
  steps: [
    {
      short: 'Logical clocks',
      tag: 'setup',
      title: 'Compact numbers instead of full causal tracking',
      body: [
        'Tracking every causal dependency does not scale. Clients read a lot before they write, and it is unclear which reads the write depends on.',
        'Use a <span class="term">sequence number</span> or <span class="term">timestamp</span> from a <span class="term">logical clock</span>, not necessarily a wall clock. A logical clock hands out increasing numbers. A few bytes give a <b>total order</b>: any two numbers compare.',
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
        'Single-leader replication already has this order. The leader increments a counter for each write. Followers apply the log in that order. The log is a total order of writes consistent with causality.',
        'If A happened before B, A gets the lower number. Concurrent operations may be numbered either way.',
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
        'Without one leader, three common generators break causality. One node can issue odds and another evens, or put a node id in the high bits. The nodes run at different rates, so the numbers do not say which operation happened first.',
        'A wall-clock timestamp can give a later operation a lower number, because of clock skew. Blocks do the same: node A takes 1–1000, node B takes 1001–2000, and a later operation can still land in the earlier block.',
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
        'Leslie Lamport\'s 1978 timestamps are a pair <code>(counter, node ID)</code>. Each node has its own counter and a unique id. Compare the counter first, then the node id. That is a total order.',
        'Every node and every client remembers the maximum counter it has seen, and sends that maximum with every request. If the request\'s maximum is higher, the node moves its counter up to that maximum. That rule keeps the order consistent with causality.',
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
        'Client A gets counter 5 from node 2, then sends that maximum to node 1. Node 1\'s counter is 1, so it moves up to 5. The next operation on node 1 is 6.',
        'Both nodes can reach the same counter. The node id breaks the tie, so every timestamp is unique, and the order stays consistent with causality.',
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
        'Do not confuse them. A <span class="term">version vector</span> says whether two operations are concurrent or one depends on the other. A Lamport timestamp always imposes a <b>total order</b>. From that order alone you <b>cannot tell</b> which case it was.',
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
        'Two users race for the same username. The later rule is: the lower timestamp wins. That works only after you have <b>collected every registration</b>.',
        'The node answering <b>now</b> does not know if another node is claiming the same name with a lower timestamp. Checking every node stops the system if one node is unreachable. The total order <b>appears only after the fact</b>. You also need to know when it is final.',
        'Asking a majority instead of every node does not fix it either: the one node you skipped could be the one holding a lower, still-unseen timestamp for the same name. Unlike a quorum read of a register, a uniqueness check has no "overlap" argument to fall back on, because any absent node might hold the deciding claim.',
      ],
      callout: { kind: 'warn', text: 'A total order is not enough for a unique name. You also need to know the order will not change.' },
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
        'Sequence numbers are a few bytes and totally ordered. A follower that applies the leader\'s log in order stays causally consistent, even while it lags. Odd/even counters, wall clocks, and number blocks do not.',
        'Lamport timestamps respect causality by carrying the max counter seen so far. The order is final only after every operation is collected. It cannot decide a unique name at the moment the request arrives.',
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
