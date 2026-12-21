// Chapter 9 · The cost of linearizability (pp. 326–329, Figure 9-7, CAP theorem)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-cost-linearizability',
  chapter: 9,
  order: 3,
  title: 'The Cost of Linearizability',
  summary: 'When a link breaks, which requests can safely complete? Even on a healthy network, coordination can add latency.',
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
    { text: 'A broken link between datacenters: multi-leader keeps going, single-leader blocks the follower side.', step: 1 },
    { text: 'CAP is only linearizability versus availability while a network partition is happening.', step: 4 },
    { text: 'You cannot choose to skip partitions. The choice is consistent or available while partitioned.', step: 5 },
    { text: 'Linearizable reads and writes are slow even with no faults. CPU caches skip linearizability for speed.', step: 6 },
  ],
  steps: [
    {
      short: 'Multi-DC',
      tag: 'setup',
      title: 'Figure 9-7: a network interruption between datacenters',
      body: [
        'Each datacenter runs an app and a database, and they replicate to each other. Networks inside each datacenter work. Clients can reach either side. The link <b>between</b> them breaks.',
        'With <span class="term">multi-leader</span> replication, each side keeps taking writes. The writes queue, then exchange when the link returns.',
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
        'With single-leader replication the leader sits in one datacenter. Every write, and every linearizable read, must reach it. Clients on the <b>follower</b> side cannot cross the broken link.',
        'They can still read the local follower. That read can be stale, so it is not linearizable. If the app requires linearizable reads and writes, that datacenter is <b>unavailable</b> until the link returns.',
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
        'If the app needs linearizability, a replica cut off from the others must wait or return an error. It is unavailable. If the app does not need linearizability, each replica can keep serving, as multi-leader does. The results are then not linearizable.',
        'This is every linearizable database, not only two datacenters. The same break can happen inside one datacenter.',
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
        'This trade-off is the <span class="term">CAP theorem</span>, named by Eric Brewer in 2000. Database designers already knew it in the 1970s. CAP pushed shared-nothing designs for large web services, and that shift fed the NoSQL wave.',
        'The formal theorem is <b>narrow</b>. One consistency model: linearizability. One fault: a network partition, live nodes that cannot reach each other. It says nothing about delay or dead nodes. More precise results have replaced it. It is mostly history now.',
      ],
      callout: { kind: 'book', text: 'A network partition is a broken link between live nodes. It is not sharding, which this book calls partitioning.' },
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
        'Suppose a write succeeds in Paris during a network split. New York has no way to learn the new value. Should it answer the next read from its local copy or wait?',
        'Returning the old value can violate <span class="term">linearizability</span>. Waiting indefinitely or refusing the read gives up availability for that operation. An immediate error is not a successful read.',
        'CAP asks whether every request to a non-failing node can eventually complete during a partition. It does not set a response-time deadline or measure a monthly uptime percentage.',
      ],
      callout: { kind: 'warn', text: 'The section is titled "The Unhelpful CAP Theorem". Use it as history, not as a design tool.' },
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
        'Few real systems are linearizable. RAM on a multicore CPU is not. A write on one core can be invisible to a read of that address on another core, unless you use a memory barrier.',
        'Each core has its own cache and store buffer. Stores reach main memory later, because the cache is faster. Those copies are not one linearizable register.',
        'Inside one computer the cores can talk, so this is not CAP. The reason is speed. Many databases skip linearizability for the same reason.',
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
        'Attiya and Welch proved a lower bound. A linearizable read or write takes time <b>at least proportional to the uncertainty of network delay</b>. Most networks have highly variable delay, so those operations are slow.',
        'No faster linearizable algorithm exists. Weaker models can be much faster. That is why latency-sensitive systems drop linearizability on purpose.',
      ],
      metrics: { avail: 'n/a' },
      scene: {
        timeline: {
          w: 34, span: [0, 8],
          lanes: [L('c', 'Client'), L('d', 'Linearizable store', 'db')],
          items: [
            { msg: 'read x', lane: 'c', to: 'd', t: 0.5, t2: 2.2, tone: 'blue' },
            { msg: 'x = 7', lane: 'd', to: 'c', t: 4.8, t2: 6.6, tone: 'green' },
            { note: 'reply time grows with delay uncertainty', lane: 'd', t: 3.2 },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: what linearizability costs you',
      body: [
        'During a network partition, a replica that cannot reach the others must wait or return an error. It cannot serve linearizable reads and writes.',
        'An app that does not need linearizability can let each replica keep serving. It stays available. The behavior is not linearizable. CAP names that trade-off, and little else.',
        'With no faults, linearizability is still slow. Reply time tracks delay uncertainty. CPU caches and many databases drop it for speed.',
      ],
      metrics: { avail: 'Trade-off', dcs: 1 },
      compare: {
        head: ['Situation', 'Linearizable choice', 'Non-linearizable choice'],
        rows: [
          ['Network partition', 'Cut-off replicas wait or error', 'Each replica can keep serving'],
          ['Normal operation', 'Slower (tracks delay uncertainty)', 'Faster'],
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
