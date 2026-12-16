// Chapter 9 · Total order broadcast (pp. 338–342)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-total-order-broadcast',
  chapter: 9,
  order: 6,
  title: 'Total Order Broadcast',
  summary: 'Knowing when a total order is finalized, not just what it is — the missing piece from the last lesson.',
  minutes: 16,
  level: 'advanced',
  pages: '338–342',
  covers: ['Total order broadcast'],
  legend: ['event', 'write', 'read'],
  metrics: [
    { id: 'reliable', label: 'Reliable delivery?', icon: 'Check' },
    { id: 'seq', label: 'Log position', icon: 'Hash' },
  ],
  goals: [
    { text: 'Total order broadcast: reliable delivery + the same order on every node', step: 1 },
    { text: 'Uses: state machine replication, serializable transactions, fencing tokens (zxid)', step: 2 },
    { text: 'Building a linearizable compare-and-set from a log (username claims)', step: 4 },
    { text: 'Sequencing reads to make them linearizable too', step: 6 },
    { text: 'Building total order broadcast from a linearizable increment-and-get register', step: 7 },
    { text: 'The deep equivalence: CAS register, TOB and consensus are all the same problem', step: 8 },
  ],
  steps: [
    {
      short: 'Definition',
      tag: 'setup',
      title: 'Total order broadcast: two guarantees',
      body: [
        'A single CPU core trivially orders operations — it\'s just execution order. Across a distributed system it is hard. <span class="term">Total order broadcast</span> (atomic broadcast) requires: <b>reliable delivery</b> — a message delivered to one node is delivered to all; and <b>totally ordered delivery</b> — every node sees messages in the <b>same order</b>.',
        'An algorithm must keep retrying during a network fault so messages eventually get through — still in the correct order. ZooKeeper and etcd actually implement total order broadcast internally.',
      ],
      metrics: { reliable: '?', seq: 1 },
      scene: {
        nodes: {
          src: { kind: 'app', x: 0, y: 5, label: 'Sender' },
          n1: { kind: 'db', x: 18, y: 0, label: 'Node 1' },
          n2: { kind: 'db', x: 18, y: 6, label: 'Node 2' },
          n3: { kind: 'db', x: 18, y: 12, label: 'Node 3' },
        },
        links: { a: { from: 'src', to: 'n1' }, b: { from: 'src', to: 'n2' }, c: { from: 'src', to: 'n3' } },
        flows: [{ link: 'a', kind: 'event', bounce: true }, { link: 'b', kind: 'event', bounce: true, rate: 1.1 }, { link: 'c', kind: 'event', bounce: true, rate: 0.9 }],
        groups: { log: { x: 30, y: 2, cw: 4, ch: 2.2, gap: 0.3, dir: 'col', label: 'Same order, every node', cells: [{ t: '#1' }, { t: '#2' }, { t: '#3' }] } },
      },
    },
    {
      short: 'Uses',
      tag: 'technique',
      title: 'What total order broadcast gives you',
      body: [
        'Think of it as building a <b>log</b>: delivering a message is appending to it, and all nodes read the same sequence. This is exactly <span class="term">state machine replication</span> — every replica applies the same writes in the same order and stays consistent (barring temporary lag).',
        'It also implements <b>serializable transactions</b>: if every message is a deterministic stored procedure, applying them in the same order on every node keeps partitions and replicas consistent. And it gives <b>fencing tokens</b> for free: every lock request becomes a log message with a monotonically increasing sequence number (ZooKeeper calls it <code>zxid</code>), used directly as the token.',
        'Crucially, the order is <b>fixed at delivery time</b> — a node can never retroactively insert a message earlier once later ones have been delivered. That makes total order broadcast stronger than timestamp ordering.',
      ],
      metrics: { reliable: 'Yes' },
      good: ['reliable'],
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: 'Built on total order broadcast', cells: [
            { t: 'State machine replication', tone: 'violet' },
            { t: 'Serializable transactions (stored procs)', tone: 'blue' },
            { t: 'Fencing tokens — ZooKeeper zxid', tone: 'teal' },
          ] },
        },
      },
    },
    {
      short: 'Per-partition',
      tag: 'tradeoff',
      title: 'Scope: usually per-partition',
      body: [
        'Partitioned databases with one leader per partition typically order writes only <b>within</b> each partition — so they cannot offer cross-partition guarantees like consistent snapshots or foreign-key checks without extra coordination.',
        'A global total order across all partitions is possible, but costs more coordination, which is why it is relatively rare in practice.',
      ],
      metrics: { reliable: 'Per partition' },
      scene: {
        zones: [{ x: -1, y: -1, w: 34, h: 15, label: 'Partitioned database', tone: 'gray' }],
        nodes: {
          p1: { kind: 'db', x: 2, y: 5, label: 'Partition 1', sub: 'own log' },
          p2: { kind: 'db', x: 16, y: 5, label: 'Partition 2', sub: 'own log' },
          p3: { kind: 'db', x: 30, y: 5, label: 'Partition 3', sub: 'own log' },
        },
        notes: [{ x: 2, y: 11, w: 28, text: 'No cross-partition order unless you add coordination.', tone: 'amber' }],
      },
    },
    {
      short: 'CAS from log',
      tag: 'technique',
      title: 'Building linearizable storage from a log',
      body: [
        'You can implement a linearizable <b>compare-and-set register</b> per username (initially <code>null</code>) using only a total-order-broadcast log: <b>(1)</b> append a message tentatively claiming the username; <b>(2)</b> read the log, wait until your own message comes back; <b>(3)</b> check all messages for that username — if yours is first, you win and commit; otherwise you abort.',
        'Because the log delivers in the same order everywhere, every node agrees on who claimed the name first — exactly like a linearizable CAS, built entirely from an append-only log.',
      ],
      metrics: { reliable: 'Yes', seq: 2 },
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('u1', 'User 1'), L('u2', 'User 2'), L('log', 'Log', 'queue')],
          items: [
            { msg: 'claim "alice"', lane: 'u1', to: 'log', t: 0.3, t2: 1.6, tone: 'blue' },
            { msg: 'claim "alice"', lane: 'u2', to: 'log', t: 0.6, t2: 2.2, tone: 'amber' },
            { op: '#1 u1:alice', lane: 'log', t: 2.6 },
            { op: '#2 u2:alice', lane: 'log', t: 4.8 },
            { msg: 'you won', lane: 'log', to: 'u1', t: 5.4, t2: 6.8, tone: 'green' },
            { msg: 'aborted', lane: 'log', to: 'u2', t: 5.4, t2: 6.8, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Writes not reads',
      tag: 'tradeoff',
      title: 'This gives linearizable writes — but not reads',
      body: [
        'If you simply read from a store that is asynchronously updated from the log, that read can be stale. Precisely, the procedure above gives <span class="term">sequential consistency</span> (timeline consistency), a guarantee slightly <b>weaker</b> than full linearizability.',
      ],
      metrics: { reliable: 'Writes only' },
      scene: {
        nodes: {
          log2: { kind: 'queue', x: 0, y: 5, label: 'Log' },
          store: { kind: 'db', x: 18, y: 5, label: 'Read store', tags: [{ text: 'async, may lag', tone: 'amber' }] },
        },
        links: { a: { from: 'log2', to: 'store', dash: true } },
        flows: [{ link: 'a', kind: 'repl', bounce: true }],
      },
    },
    {
      short: 'Linearizable reads',
      tag: 'solution',
      title: 'Three ways to make reads linearizable too',
      body: [
        'Sequence the read itself through the log: append a message, wait for it to be delivered, <i>then</i> read — the message\'s position fixes the read\'s moment in time (this is roughly how etcd\'s quorum reads work).',
        'Or query the log\'s latest position directly (if that query is itself linearizable), wait for everything up to it to be delivered, then read — this is ZooKeeper\'s <code>sync()</code>. Or read from a replica kept synchronously up to date (as in chain replication).',
      ],
      metrics: { reliable: 'Yes (with technique)' },
      good: ['reliable'],
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 28, ch: 2.4, gap: 0.5, label: 'Linearizable read techniques', cells: [
            { t: 'Append + wait for own message (etcd-style)', tone: 'blue' },
            { t: 'Query latest log position, wait, read (ZK sync())', tone: 'teal' },
            { t: 'Read a synchronously updated replica', tone: 'green' },
          ] },
        },
      },
    },
    {
      short: 'TOB from CAS',
      tag: 'technique',
      title: 'The other direction: build TOB from a linearizable register',
      body: [
        'Take a linearizable integer register with atomic <code>increment-and-get</code> (or compare-and-set). For every message, increment-and-get the register, attach the resulting value as a <b>sequence number</b>, then broadcast the message to all nodes (resending lost ones); recipients deliver strictly by sequence number.',
        'Unlike Lamport timestamps, these numbers have <b>no gaps</b>: a node that delivered message 4 and then sees message 6 knows it must wait for message 5. That gap-free property is the key difference from timestamp ordering.',
      ],
      metrics: { reliable: 'Yes', seq: 4 },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 4, ch: 2.2, gap: 0.3, dir: 'col', label: 'Gap-free sequence', cells: [{ t: '4' }, { t: '5', tone: 'amber', mark: 'hit' }, { t: '6' }] },
        },
        notes: [{ x: 10, y: 3, w: 16, text: 'Node must wait for #5 before delivering #6 — never happens with Lamport timestamps.' }],
      },
    },
    {
      short: 'Equivalence',
      tag: 'insight',
      title: 'All roads lead to consensus',
      body: [
        'Making that linearizable increment-and-get register fault-tolerant — surviving the node holding it crashing — turns out, if you think hard enough, to <b>require a consensus algorithm</b>.',
        'This is no coincidence: it is provable that a <b>linearizable compare-and-set (or increment-and-get) register</b> and <b>total order broadcast</b> are both <b>equivalent to consensus</b>. Solve one, and you can build the others from it.',
      ],
      metrics: { reliable: 'Needs consensus', seq: 4 },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 28, ch: 2.4, gap: 0.5, label: 'Provably equivalent', cells: [
            { t: 'Linearizable CAS / increment-and-get register', tone: 'violet' },
            { t: 'Total order broadcast', tone: 'blue' },
            { t: 'Consensus', tone: 'teal', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: total order broadcast',
      body: [
        'Total order broadcast delivers every message, in the same order, to every node — fixed at delivery time, never revised. It builds linearizable writes (via an append-and-check log) and, with extra technique, linearizable reads too. The reverse direction needs a linearizable register. Both are equivalent to consensus — which is where the chapter heads next.',
      ],
      metrics: { reliable: 'Yes', seq: 4 },
      compare: {
        head: ['Have', 'Can build'],
        rows: [['Total order broadcast', 'Linearizable CAS register (log-based)'], ['Linearizable increment-and-get', 'Total order broadcast (sequence numbers)'], ['Either one', 'Consensus — they are equivalent']],
      },
      quiz: {
        q: 'What is the key difference between sequence numbers from total order broadcast and Lamport timestamps?',
        options: [
          'Lamport timestamps are larger numbers',
          'Total-order-broadcast sequence numbers have no gaps, so a node can detect and wait for a missing earlier message; Lamport timestamps give no such guarantee',
          'Lamport timestamps require a leader, total order broadcast does not',
          'They are actually identical',
        ],
        answer: 1,
        explain: 'Gap-free delivery lets a node know it must wait for message 5 before delivering message 6 — Lamport timestamps provide a total order but can have gaps and no such delivery guarantee.',
      },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 4, ch: 2.2, gap: 0.3, dir: 'col', label: 'TOB: no gaps', cells: [{ t: '4' }, { t: '5' }, { t: '6' }] },
          g2: { x: 12, y: 2, cw: 4, ch: 2.2, gap: 0.3, dir: 'col', label: 'Lamport: gaps ok', cells: [{ t: '(3,1)' }, { t: '(6,2) ✗ gap', tone: 'amber', mark: 'hit' }] },
        },
      },
    },
  ],
};
