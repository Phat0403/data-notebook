// Chapter 9 · The cost of linearizability (pp. 326–329, Figure 9-7, CAP theorem)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-cost-linearizability',
  chapter: 9,
  order: 3,
  title: 'The Cost of Linearizability',
  summary: 'Linearizability forces a choice during a network partition — and it is slow even when the network behaves.',
  minutes: 14,
  level: 'intermediate',
  pages: '326–329',
  covers: ['The cost of linearizability'],
  legend: ['write', 'read', 'repl', 'fail'],
  metrics: [
    { id: 'avail', label: 'Available?', icon: 'Activity' },
    { id: 'dcs', label: 'Datacenters that can write', icon: 'Globe' },
  ],
  goals: [
    { text: 'Figure 9-7: a network interruption between datacenters forces a trade-off', step: 2 },
    { text: 'The CAP theorem, precisely: consistent or available when partitioned', step: 4 },
    { text: 'Why "Consistency, Availability, Partition tolerance: pick 2" is misleading', step: 5 },
    { text: 'Linearizability is slow even without faults — even CPU caches give it up for speed', step: 6 },
  ],
  steps: [
    {
      short: 'Multi-DC',
      tag: 'setup',
      title: 'Figure 9-7: a network interruption between datacenters',
      body: [
        'Two datacenters, each running an application and a database, replicating to each other. Assume each datacenter\'s internal network works, clients can reach either datacenter, but the link <b>between</b> the datacenters breaks.',
        'With <span class="term">multi-leader</span> replication, each datacenter keeps working normally: writes queue up and exchange once the link is repaired.',
      ],
      metrics: { avail: '?', dcs: 2 },
      scene: {
        zones: [{ x: -2, y: -1, w: 17, h: 15, label: 'Datacenter 1', tone: 'blue' }, { x: 21, y: -1, w: 17, h: 15, label: 'Datacenter 2', tone: 'green' }],
        nodes: {
          c1: { kind: 'users', x: -4, y: 6, label: 'Clients' },
          app1: { kind: 'app', x: 6, y: 6, label: 'Application' },
          db1: { kind: 'db', x: 14, y: 6, label: 'DB' },
          db2: { kind: 'db', x: 28, y: 6, label: 'DB' },
          app2: { kind: 'app', x: 36, y: 6, label: 'Application' },
          c2: { kind: 'users', x: 46, y: 6, label: 'Clients' },
        },
        links: { a: { from: 'c1', to: 'app1' }, b: { from: 'app1', to: 'db1' }, r: { from: 'db1', to: 'db2', broken: true, label: 'interrupted' }, d: { from: 'app2', to: 'db2' }, e: { from: 'c2', to: 'app2' } },
        flows: [{ link: 'a', kind: 'req', bounce: true }, { link: 'b', kind: 'write', bounce: true, rate: 0.8 }, { link: 'd', kind: 'write', bounce: true, rate: 0.8 }, { link: 'e', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Single-leader',
      tag: 'problem',
      title: 'With single-leader, the follower datacenter blocks',
      body: [
        'If replication is single-leader, the leader lives in one datacenter. All writes, and all linearizable reads, must reach it. Clients connected to the <b>follower</b> datacenter now cannot write, or read linearizably — their requests would have to cross the broken link.',
        'They can still read the follower directly, but the result is stale (non-linearizable). If your application requires linearizable reads and writes, the follower datacenter becomes <b>unavailable</b> until the link is repaired.',
      ],
      metrics: { avail: 'Partial', dcs: 1 },
      bad: ['avail'],
      scene: {
        zones: [{ x: -2, y: -1, w: 17, h: 15, label: 'Leader DC', tone: 'blue' }, { x: 21, y: -1, w: 17, h: 15, label: 'Follower DC', tone: 'red' }],
        nodes: {
          ld: { kind: 'db', x: 10, y: 6, label: 'Leader', icon: 'Crown', tone: 'amber' },
          fo: { kind: 'db', x: 28, y: 6, label: 'Follower', tags: [{ text: 'stale reads only', tone: 'red' }] },
          c2: { kind: 'users', x: 40, y: 6, label: 'Clients', tags: [{ text: 'writes blocked', tone: 'red' }] },
        },
        links: { r: { from: 'ld', to: 'fo', broken: true }, e: { from: 'c2', to: 'fo' } },
        flows: [{ link: 'e', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'The trade-off',
      tag: 'insight',
      title: 'The trade-off, stated plainly',
      body: [
        'If your application requires linearizability and some replicas are disconnected, those replicas must wait or error out — they become unavailable. If your application does not require linearizability, each replica can keep processing independently (e.g. multi-leader), remaining available, at the cost of non-linearizable behavior.',
        'This applies to any linearizable database, implemented any way, and it isn\'t specific to multiple datacenters — the same thing can happen on any unreliable network, even within one.',
      ],
      metrics: { avail: 'Pick one' },
      scene: {
        groups: {
          choice: { x: 0, y: 2, dir: 'col', cw: 28, ch: 2.6, gap: 0.6, label: 'During a partition, choose:', cells: [
            { t: 'Linearizable → cut-off replicas wait/error', tone: 'blue' },
            { t: 'Available → every replica keeps serving, non-linearizable', tone: 'green' },
          ] },
        },
      },
    },
    {
      short: 'CAP',
      tag: 'technique',
      title: 'The CAP theorem',
      body: [
        'This insight is popularly known as the <span class="term">CAP theorem</span> (named by Eric Brewer, 2000), though database designers already knew the trade-off in the 1970s. CAP pushed engineers to explore shared-nothing designs better suited to large web services, fueling the NoSQL wave — a real contribution.',
        'Formally, CAP is <b>narrow</b>: it considers exactly one consistency model (linearizability) and one kind of fault (network partition — nodes alive but unable to reach each other). It says nothing about delays or dead nodes. CAP has since been superseded by more precise results and is mostly of historical interest.',
      ],
      callout: { kind: 'book', text: 'Network partition here means a broken link between live nodes — not the "partitioning" (sharding) used elsewhere in this book for splitting a dataset.' },
      metrics: { avail: 'Narrow scope' },
      scene: {
        groups: {
          cap: { x: 0, y: 2, cw: 9, ch: 5.5, gap: 0.6, label: 'C·A·P: pick 2 (the myth)', note: 'CAP only models one fault and one consistency model', cells: [
            { t: 'C', tone: 'blue' }, { t: 'A', tone: 'green' }, { t: 'P', tone: 'amber' },
          ] },
        },
      },
    },
    {
      short: 'Unhelpful',
      tag: 'tradeoff',
      title: 'Why "pick 2 of 3" is misleading',
      body: [
        'Network partitions are <b>faults</b>, not a design choice — either they happen or they don\'t, so you can\'t really "pick" P. When the network works, a system can be both consistent and available. Only <i>when</i> a partition occurs must you choose.',
        'A better phrasing: <span class="term">Consistent or Available when Partitioned</span>. There is also a lot of disagreement about what "availability" even means in CAP\'s formal sense — many systems people call highly available do not meet CAP\'s idiosyncratic definition. Best to avoid the slogan altogether.',
      ],
      callout: { kind: 'warn', text: 'The book titles this box "The Unhelpful CAP Theorem" — treat CAP as a historical talking point, not a design tool.' },
      metrics: { avail: 'Only during partition' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 30, ch: 2.4, gap: 0.5, label: 'Rephrased', cells: [
            { t: 'Normal operation: consistent AND available', tone: 'green' },
            { t: 'Network partition: consistent OR available', tone: 'amber', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'CPU caches',
      tag: 'case',
      title: 'Linearizability and network delays',
      body: [
        'Surprisingly few systems are actually linearizable — even <b>RAM on a multicore CPU</b> is not. A write on one core may not be visible to a thread reading the same address on another core shortly after, unless a memory barrier is used. Each core has its own cache and store buffer; changes propagate to main memory asynchronously because cache access is far faster.',
        'That trade-off has <b>nothing to do with CAP</b> — within one computer we assume reliable communication. The reason to drop linearizability here is pure <b>performance</b>, not fault tolerance. The same motivation drives many distributed databases that skip linearizability.',
      ],
      metrics: { avail: 'n/a (one machine)' },
      scene: {
        zones: [{ x: -1, y: -1, w: 34, h: 14, label: 'One CPU', tone: 'gray' }],
        nodes: {
          c1: { kind: 'cpu', x: 2, y: 2, label: 'Core 1', sub: 'own cache' },
          c2: { kind: 'cpu', x: 2, y: 9, label: 'Core 2', sub: 'own cache' },
          mem: { kind: 'memory', x: 22, y: 5.5, label: 'Main memory', size: 'lg' },
        },
        links: { a: { from: 'c1', to: 'mem', dash: true, label: 'async flush' }, b: { from: 'c2', to: 'mem', dash: true } },
        notes: [{ x: 2, y: 12.5, w: 20, text: 'Core 2 may not see Core 1\'s write without a memory barrier.', tone: 'red' }],
      },
    },
    {
      short: 'No shortcut',
      tag: 'insight',
      title: 'No faster linearizable algorithm exists',
      body: [
        'Attiya and Welch proved: if you want linearizability, a read or write\'s response time is <b>at least proportional to the uncertainty of network delay</b>. In a network with highly variable delays — most real ones — linearizable reads/writes are inevitably slow.',
        'There is no cleverer algorithm that escapes this; weaker consistency models can be much faster, which is exactly why latency-sensitive systems often give up linearizability on purpose.',
      ],
      metrics: { avail: 'n/a' },
      scene: {
        timeline: {
          w: 34, span: [0, 8],
          lanes: [L('c', 'Client'), L('d', 'Linearizable store', 'db')],
          items: [
            { msg: 'read x', lane: 'c', to: 'd', t: 0.5, t2: 2.2, tone: 'blue' },
            { msg: 'x = 7', lane: 'd', to: 'c', t: 4.8, t2: 6.6, tone: 'green' },
            { note: 'must wait out network uncertainty before replying', lane: 'd', t: 3 },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: what linearizability costs you',
      body: [
        'During a network partition, a linearizable system must sacrifice availability somewhere; a system that drops linearizability can stay fully available. CAP captures this but is otherwise narrow and easily misused.',
        'Even without faults, linearizability is inherently slow: its response time scales with network delay uncertainty, which is why CPU caches and many distributed databases abandon it purely for speed.',
      ],
      metrics: { avail: 'Trade-off', dcs: 1 },
      compare: {
        head: ['Situation', 'Linearizable choice', 'Non-linearizable choice'],
        rows: [
          ['Network partition', 'Cut-off replicas block/error', 'All replicas stay available'],
          ['Normal operation', 'Slower (waits out delay uncertainty)', 'Faster'],
          ['Multi-datacenter', 'Single-leader: followers may block', 'Multi-leader: always available'],
        ],
      },
      quiz: {
        q: 'Why is the "CAP: pick 2 of 3" slogan considered misleading by the book?',
        options: [
          'Because availability is always more important than consistency',
          'Because partition tolerance is not something you can choose to give up — the real choice is only between consistency and availability, and only while a partition is actually happening',
          'Because CAP does not apply to single-leader databases',
          'Because Brewer never actually proposed CAP',
        ],
        answer: 1,
        explain: 'Partitions are faults that happen or don\'t; a system can be both C and A when the network is healthy, and must choose only during an actual partition — "Consistent or Available when Partitioned".',
      },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 30, ch: 2.4, gap: 0.5, label: 'Two independent reasons to drop linearizability', cells: [
            { t: 'Fault tolerance — stay available during a partition', tone: 'blue' },
            { t: 'Performance — avoid waiting out network delay, always', tone: 'green' },
          ] },
        },
      },
    },
  ],
};
