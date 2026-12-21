// Chapter 9 · Ordering and causality (pp. 329–334)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-causality',
  chapter: 9,
  order: 4,
  title: 'Ordering and Causality',
  summary: 'Causality is cause before effect, a partial order. Linearizability is stronger and is not the same guarantee.',
  minutes: 15,
  level: 'intermediate',
  pages: '329–334',
  covers: ['Ordering and causality'],
  legend: ['write', 'read', 'event'],
  metrics: [
    { id: 'order', label: 'Order kind', icon: 'ListTree' },
    { id: 'writers', label: 'Concurrent writers', icon: 'GitBranch' },
  ],
  goals: [
    { text: 'The leader log, serializability, and clocks are all ways of ordering events.', step: 1 },
    { text: 'Cause before effect: the question before the answer, the insert before the update.', step: 2 },
    { text: 'Numbers are a total order. Causality is a partial order, like sets.', step: 3 },
    { text: 'Linearizability implies causality. Causal consistency does not imply linearizability.', step: 5 },
    { text: 'Causal consistency is the strongest model that stays available and does not slow down for network delay.', step: 6 },
  ],
  steps: [
    {
      short: 'Recurring theme',
      tag: 'setup',
      title: 'Ordering keeps coming back',
      body: [
        'Three earlier ideas are about order. The <b>leader\'s log</b> is the order followers apply writes. <b>Serializability</b> is some serial order of transactions. <span class="term">Timestamps</span> try to say which write happened later.',
        'That order is tied to linearizability and consensus. Start with causality.',
      ],
      metrics: { order: '?' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.6, label: 'Ordering shows up in…', cells: [
            { t: 'Leader\'s replication log order', tone: 'violet' },
            { t: 'Serializable transaction order', tone: 'blue' },
            { t: 'Clock timestamps for "which is later"', tone: 'teal' },
          ] },
        },
      },
    },
    {
      short: 'Cause→effect',
      tag: 'case',
      title: 'Causality: cause before effect',
      body: [
        '<span class="term">Causality</span> means cause before effect. A consistent prefix read must not show an answer before the question. A replica must not update a row that does not exist yet.',
        'Two writes are ordered if one <b>happened before</b> the other. Otherwise they are <span class="term">concurrent</span>: neither knew about the other.',
        'A consistent snapshot obeys causality. If it shows an answer, it shows the question.',
        'Write skew is a transaction acting on a fact another transaction is changing. Alice\'s shout depended on the score, so Bob\'s later read should have seen it.',
        'A common way to break this by accident: shard a log for throughput, so "post created" and "comment created" land in different partitions. A consumer that reads partition 2 ahead of partition 1 can emit a comment before its post exists, even though nothing else is wrong. Partitioning for scale can silently discard causal order unless related events share a partition key.',
      ],
      metrics: { order: 'Causal' },
      scene: {
        timeline: {
          w: 36, span: [0, 8],
          lanes: [L('p1', 'Observer 1'), L('p2', 'Observer 2')],
          items: [
            { op: 'question', lane: 'p1', t: 1 },
            { op: 'answer', lane: 'p1', t: 3 },
            { op: 'answer', lane: 'p2', t: 1.5, tone: 'red' },
            { op: 'question', lane: 'p2', t: 4, tone: 'red' },
            { note: 'wrong order: answer before question', lane: 'p2', t: 5.6 },
          ],
        },
      },
    },
    {
      short: 'Partial order',
      tag: 'insight',
      title: 'The causal order is not a total order',
      body: [
        'A <span class="term">total order</span> compares any two items. 13 is greater than 5. The natural numbers are totally ordered.',
        'Sets are not. <code>{a,b}</code> does not contain <code>{b,c}</code>, and the reverse is also false, so they are <b>incomparable</b>. Sets are only <span class="term">partially ordered</span>. Causality is the same: ordered if one happened before the other, otherwise concurrent.',
      ],
      metrics: { order: 'Partial', writers: 2 },
      scene: {
        groups: {
          nums: { x: 0, y: 2, cw: 5, ch: 2.6, gap: 0.5, label: 'Numbers: total order', cells: [{ t: '5', tone: 'green' }, { t: '<', tone: 'gray' }, { t: '13', tone: 'green' }] },
          sets: { x: 22, y: 2, cw: 8, ch: 2.6, gap: 0.5, label: 'Sets: partial order', cells: [{ t: '{a,b}', tone: 'amber' }, { t: '?', tone: 'red', mark: 'hit' }, { t: '{b,c}', tone: 'amber' }] },
        },
        notes: [{ x: 22, y: 7, w: 14, text: 'Incomparable — neither contains the other.', tone: 'red' }],
      },
    },
    {
      short: 'Branch & merge',
      tag: 'technique',
      title: 'Linearizable = single timeline, causal = branches and merges',
      body: [
        '<span class="term">Linearizability</span> is a total order. It is not <span class="term">causal consistency</span>. For any two operations, one happened first.',
        'Several requests may be in flight. The register still applies each one at one point on one timeline. None are left incomparable.',
        '<span class="term">Causal consistency</span> is a partial order. Operations are ordered only when one happened before the other. Concurrent operations are incomparable.',
        'The history can branch and merge, like a git commit graph.',
      ],
      metrics: { order: 'Branching', writers: 2 },
      compare: {
        head: ['Model', 'Shape', 'Concurrency?'],
        rows: [          ['Linearizability', 'One straight timeline', 'Total order; no incomparable ops'], ['Causal consistency', 'Branching / merging graph', 'Concurrent ops are incomparable']],
      },
      scene: {
        nodes: {
          a: { kind: 'doc', x: 0, y: 6, label: 'v1', size: 'sm' },
          b: { kind: 'doc', x: 10, y: 2, label: 'v2a', size: 'sm' },
          c: { kind: 'doc', x: 10, y: 10, label: 'v2b', size: 'sm' },
          d: { kind: 'doc', x: 20, y: 6, label: 'merged', size: 'sm', tone: 'violet' },
        },
        links: { ab: { from: 'a', to: 'b' }, ac: { from: 'a', to: 'c' }, bd: { from: 'b', to: 'd' }, cd: { from: 'c', to: 'd' } },
      },
    },
    {
      short: 'Stronger',
      tag: 'insight',
      title: 'Linearizability implies causality',
      body: [
        'Linearizability is stronger than causal consistency. Any linearizable system preserves causality. Across a queue and file storage, it keeps cause before effect with no extra timestamps.',
        'That is why linearizable systems are easy to reason about. The cost is performance and availability, especially when network delay is large.',
      ],
      metrics: { order: 'Linearizable ⊃ Causal', writers: 1 },
      scene: {
        zones: [{ x: -1, y: -1, w: 30, h: 14, label: 'Linearizable', tone: 'violet' }],
        nodes: { c: { kind: 'doc', x: 14, y: 6, label: 'Causally consistent', tone: 'blue', size: 'lg' } },
      },
    },
    {
      short: 'Not the same',
      tag: 'solution',
      title: 'Causal consistency is not linearizability',
      body: [
        'Linearizability is not the only way to keep cause before effect. A system can be causally consistent and skip linearizability\'s cost.',
        'CAP does not apply here. CAP is only about linearizability.',
        'Causal consistency is the strongest model that does not slow down for network delay and that stays available during a network failure. Many systems that seem to need linearizability only need this. Making it fast in production is still early research.',
      ],
      metrics: { order: 'Causal' },
      scene: {
        groups: {
          spectrum: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: 'Strength vs. network cost', cells: [
            { t: 'Linearizable — slow, blocks on partition', tone: 'red' },
            { t: 'Causally consistent — fast, available', tone: 'green', mark: 'hit' },
            { t: 'Eventually consistent — fast, but weak', tone: 'amber' },
          ] },
        },
      },
    },
    {
      short: 'Tracking it',
      tag: 'technique',
      title: 'Tracking causal relationships',
      body: [
        'A replica applies every earlier operation before this one. If a predecessor is missing, this operation waits. Concurrent operations may run in either order.',
        'The database must know what the writer had already seen. Version vectors do that for one key. Causal consistency needs the same idea for the whole database.',
        'The app sends back the version it read, as in Figure 5-13. The database then knows whether the new write depends on that read.',
      ],
      metrics: { order: 'Version vectors', writers: 3 },
      scene: {
        groups: {
          vv: { x: 0, y: -2, cw: 7, ch: 2.4, gap: 0.4, label: 'Version vector carried with write', cells: [
            { t: 'n1:4', tone: 'blue' }, { t: 'n2:2', tone: 'green' }, { t: 'n3:7', tone: 'teal' },
          ] },
        },
        nodes: { c: { kind: 'client', x: 2, y: 9, label: 'Client' }, db: { kind: 'db', x: 20, y: 9, label: 'Database' } },
        links: { a: { from: 'c', to: 'db', label: 'write + read-version' } },
        flows: [{ link: 'a', kind: 'write', bounce: true }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: ordering and causality',
      body: [
        'Causality is cause before effect. It is a partial order: some operations are ordered, and concurrent ones are incomparable.',
        'Linearizability is one total timeline. It implies causality, and it is a different guarantee. Causal consistency keeps the partial order without that delay and availability cost.',
      ],
      metrics: { order: 'Partial (causal)', writers: 2 },
      compare: {
        head: ['Model', 'Order type', 'Survives network delay?'],
        rows: [['Linearizability', 'Total', 'No — must block/slow down'], ['Causal consistency', 'Partial', 'Yes'], ['Eventual consistency', 'None guaranteed', 'Yes, but weak']],
      },
      quiz: {
        q: 'Why does causal consistency avoid the CAP trade-off that linearizability faces?',
        options: [
          'Because it ignores concurrent writes entirely',
          'Because CAP is only about linearizability. Causal consistency is a weaker, partial order: it stays available during a network failure, and it is the strongest model that does not slow down because of network delay',
          'Because causal consistency always uses a single leader',
          'Because it is only used on a single machine',
        ],
        answer: 1,
        explain: 'A replica still waits if a causally earlier operation has not arrived yet. It does not have to place every operation on one global timeline. CAP\'s choice, linearizability or availability during a partition, does not apply. The book calls causal consistency the strongest model that does not slow down due to network delays and that remains available when the network fails.',
      },
      scene: {
        nodes: {
          a: { kind: 'doc', x: 0, y: 6, label: 'base', size: 'sm' },
          b: { kind: 'doc', x: 10, y: 2, label: 'causal A', size: 'sm', tone: 'green' },
          c: { kind: 'doc', x: 10, y: 10, label: 'causal B', size: 'sm', tone: 'green' },
          d: { kind: 'doc', x: 20, y: 6, label: 'merged', size: 'sm', tone: 'violet' },
        },
        links: { ab: { from: 'a', to: 'b' }, ac: { from: 'a', to: 'c' }, bd: { from: 'b', to: 'd' }, cd: { from: 'c', to: 'd' } },
      },
    },
  ],
};
