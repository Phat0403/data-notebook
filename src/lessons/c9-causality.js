// Chapter 9 · Ordering and causality (pp. 329–334)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-causality',
  chapter: 9,
  order: 4,
  title: 'Ordering and Causality',
  summary: 'Cause comes before effect. Causality gives a partial order — weaker than linearizability, but it still has to be preserved.',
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
    { text: 'Ordering keeps reappearing: replication logs, serializability, clocks', step: 1 },
    { text: 'Causality everywhere: question/answer, row creation before update, write skew', step: 2 },
    { text: 'The causal order is a partial order, not a total order, like sets vs numbers', step: 3 },
    { text: 'Linearizability implies causality and is strictly stronger', step: 5 },
    { text: 'Causal consistency: the strongest model that survives network delay', step: 6 },
  ],
  steps: [
    {
      short: 'Recurring theme',
      tag: 'setup',
      title: 'Ordering keeps coming back',
      body: [
        'Three earlier ideas all turn out to be about ordering: the <b>leader\'s replication log</b> fixes the order followers apply writes; <b>serializability</b> means transactions behave as if run in some sequential order; <span class="term">clock timestamps</span> try to say which of two writes happened later.',
        'These connect deeply to linearizability and consensus — this section digs into <i>why</i>, starting with causality.',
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
        '<span class="term">Causality</span> appears throughout the book: a <span class="term">consistent prefix read</span> should never show an answer before its question; a replica should never see a row <i>updated</i> before it was <i>created</i>; two writes are either ordered (one <b>happened before</b> the other) or <span class="term">concurrent</span> (neither knew about the other).',
        'A consistent snapshot (Chapter 7) means consistent with causality: if it shows an answer, it must show the question too. Write skew happens exactly when a transaction acts on an observation that a concurrent transaction is also changing — a causal dependency gone wrong. Alice and Bob\'s football score was a causality violation too: Alice\'s exclamation causally depended on the score being announced.',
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
        'A <span class="term">total order</span> lets you compare any two elements: given 5 and 13, you can always say which is bigger. Natural numbers are totally ordered.',
        'Sets are not: is <code>{a,b}</code> greater than <code>{b,c}</code>? Neither contains the other, so they are <b>incomparable</b> — sets are only <span class="term">partially ordered</span>. Causality works the same way: two operations are either ordered (one happened before the other) or concurrent (incomparable).',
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
        'In a <b>linearizable</b> system there must be a single timeline: every operation is comparable to every other, acting atomically on a single copy, with no concurrency at all. Two operations can\'t both be "in progress" in an incomparable way.',
        'A <b>causally consistent</b> system allows the version history to branch (concurrent operations happening on different nodes) and merge (once they are reconciled) — just like a <span class="term">git</span> commit graph, where concurrent work on a feature branch merges back in.',
      ],
      metrics: { order: 'Branching', writers: 2 },
      compare: {
        head: ['Model', 'Shape', 'Concurrency?'],
        rows: [['Linearizability', 'One straight timeline', 'None — total order'], ['Causality', 'Branching / merging graph', 'Concurrent ops are incomparable']],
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
        'Here is the key relationship: <b>any system that is linearizable automatically preserves causality</b>. If a system has several communication channels (like the message queue and file storage from the previous lesson), linearizability keeps them causally consistent for free, with no extra bookkeeping.',
        'This is what makes linearizable systems simple to reason about. But we already saw the cost: linearizability can hurt performance and availability, especially with large network delays.',
      ],
      metrics: { order: 'Linearizable ⊃ Causal', writers: 1 },
      scene: {
        zones: [{ x: -1, y: -1, w: 30, h: 14, label: 'Linearizable', tone: 'violet' }],
        nodes: { c: { kind: 'doc', x: 14, y: 6, label: 'Causally consistent', tone: 'blue', size: 'lg' } },
      },
    },
    {
      short: 'Middle ground',
      tag: 'solution',
      title: 'Causal consistency: the best of both',
      body: [
        'Linearizability is not the only way to preserve causality. A system can be <span class="term">causally consistent</span> without the full performance hit of linearizability — the CAP theorem simply <b>does not apply</b> to it. In fact, causal consistency is the <b>strongest model that doesn\'t slow down due to network delays</b>, and stays available during a network failure.',
        'Many systems that seem to require linearizability actually only need causal consistency, which can be implemented more efficiently — an active (if still early) research direction.',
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
        'To preserve causality, a node must know every operation that <b>causally preceded</b> an operation before applying it; concurrent operations can apply in any order, but preceding ones must come first. This needs a description of what a node "knew" when it wrote — version vectors from Chapter 5\'s "detecting concurrent writes" can be generalized across the entire database, not just one key.',
        'In practice, the version read by the application is passed back to the database on the next write, the same way Figure 5-13\'s version number flowed back — so the database can tell whether the new write depends on what was read.',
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
        'Causality — cause before effect — gives a partial order: some operations are ordered, concurrent ones are incomparable. Linearizability gives a total order and implies causality, but costs more. Causal consistency preserves causality without that cost.',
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
          'Because it only orders operations that are causally related, leaving concurrent operations free to apply in any order on each replica — so no replica ever has to block waiting for another',
          'Because causal consistency always uses a single leader',
          'Because it is only used on a single machine',
        ],
        answer: 1,
        explain: 'Causal consistency is a partial order: concurrent, unrelated operations don\'t need to be sequenced globally, so replicas can stay available and fast, unlike linearizability\'s single total order.',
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
