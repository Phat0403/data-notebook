// Chapter 9 · Total order broadcast (pp. 338–342)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-total-order-broadcast',
  chapter: 9,
  order: 6,
  title: 'Total Order Broadcast',
  summary: 'Total order broadcast fixes the order at delivery time. It is not linearizability, and it is equivalent to consensus.',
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
    { text: 'Total order broadcast: every node gets every message, in the same order.', step: 1 },
    { text: 'The same log replicates state, runs serializable transactions, and issues fencing tokens.', step: 2 },
    { text: 'Append a username claim, wait for it, and win only if yours is first in the log.', step: 4 },
    { text: 'A read is linearizable only if you sequence it, sync to the log, or read a synchronous replica.', step: 6 },
    { text: 'Increment a linearizable counter and deliver messages in that gap-free order.', step: 7 },
    { text: 'Compare-and-set, total order broadcast, and consensus are the same problem.', step: 8 },
  ],
  steps: [
    {
      short: 'Definition',
      tag: 'setup',
      title: 'Total order broadcast: two guarantees',
      body: [
        'One CPU orders operations by running them. A distributed system does not. <span class="term">Total order broadcast</span>, also called atomic broadcast, has two rules. <b>Reliable delivery</b>: if one node gets a message, every node does. <b>Totally ordered delivery</b>: every node sees the <b>same order</b>.',
        'During a network fault the algorithm keeps retrying. When the messages get through, the order is still the same. ZooKeeper and etcd implement this inside.',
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
        'Delivering a message is appending to a <b>log</b>. Every node reads the same sequence. That is <span class="term">state machine replication</span>: every replica applies the same writes in the same order. Lag is temporary.',
        'It can run serializable transactions. Each message is a deterministic stored procedure. Every node runs them in the same order, so partitions and replicas stay consistent.',
        'It issues fencing tokens. Each lock request is one log message. The increasing sequence number is the token. ZooKeeper calls it <code>zxid</code>.',
        'The order is <b>fixed when the message is delivered</b>. A node cannot insert an earlier message after a later one has been delivered. That is stronger than timestamp order.',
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
        'One leader per partition usually orders writes only <b>inside</b> that partition. Consistent snapshots and foreign keys across partitions need extra coordination.',
        'A total order across every partition is possible. It costs more coordination, so it is rare.',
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
        'Give each username a compare-and-set register that starts as <code>null</code>. Build it from the log. <b>(1)</b> Append a tentative claim. <b>(2)</b> Wait until your message is delivered back to you. <b>(3)</b> If yours is the first claim for that name, commit. Otherwise abort.',
        'Every node sees the same order, so every node agrees who was first. That decision is a linearizable compare-and-set. The broadcast itself is not linearizability: a node can still lag.',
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
            { msg: 'you won', lane: 'log', to: 'u1', t: 5.2, t2: 6.4, tone: 'green' },
            { msg: 'aborted', lane: 'log', to: 'u2', t: 6.6, t2: 7.8, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Writes not reads',
      tag: 'tradeoff',
      title: 'This gives linearizable writes — but not reads',
      body: [
        'Total order broadcast is not linearizability. Delivery is reliable and ordered, but a node can lag. Linearizability is recency: a read sees the latest write.',
        'The compare-and-set on the log is a linearizable write. A read of a store filled asynchronously from that log can be stale.',
        'Together that is <span class="term">sequential consistency</span>, also called timeline consistency. It is slightly weaker than linearizability.',
        'Concretely: you win a username claim, then immediately query a read replica fed from the log and get "not found". The claim did not fail — delivery order was never violated, only recency. That is a reads problem, not a broadcast-ordering bug.',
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
        'Put the read in the log. Append a message, wait until it is delivered, then read. The message\'s position is the read\'s moment. etcd quorum reads work roughly this way.',
        'Or read the latest log position, if that read is linearizable, wait until you have everything up to it, then read. That is ZooKeeper <code>sync()</code>. Or read a replica that is updated synchronously, as in chain replication.',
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
        'Start from a linearizable integer with atomic increment-and-get, or compare-and-set. For each message, take the next number and attach it.',
        'Send the message to every node. Resend any that are lost. Receivers deliver in number order.',
        'These numbers have <b>no gaps</b>. After message 4, message 6 means you must wait for 5. Lamport timestamps do not give you that. That is the difference from timestamp order.',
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
        'A counter in one variable is easy until that node crashes or becomes unreachable. A fault-tolerant linearizable increment-and-get is a consensus algorithm.',
        'A plain linearizable read/write register is weaker. It can be built in the asynchronous crash-stop model, where consensus has no deterministic solution.',
        'Compare-and-set or increment-and-get makes the register equivalent to consensus. Total order broadcast is equivalent to consensus too. Solve one, and you can build the other two.',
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
        'Total order broadcast delivers every message to every node, in one order, fixed at delivery. That is not recency, so it is not linearizability.',
        'The log can implement a linearizable compare-and-set. Extra steps make reads linearizable too. The other direction needs increment-and-get or compare-and-set, not a plain read/write register. Those three problems are equivalent to consensus.',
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
