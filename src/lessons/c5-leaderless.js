// Chapter 5 · Leaderless replication, quorums, sloppy quorums (pp. 171–178)
export default {
  id: 'c5-leaderless',
  chapter: 5,
  order: 6,
  title: 'Leaderless Replication and Quorums',
  summary: 'No leader at all: clients write to and read from several replicas directly, and quorum arithmetic decides whether you can trust the result.',
  minutes: 16,
  level: 'advanced',
  pages: '171–178',
  covers: ['Writing to the database when a node is down', 'Limitations of quorum consistency', 'Sloppy quorums and hinted handoff'],
  legend: ['write', 'read', 'repl'],
  metrics: [
    { id: 'n', label: 'n replicas', icon: 'Database' },
    { id: 'w', label: 'w (write quorum)', icon: 'Check' },
    { id: 'r', label: 'r (read quorum)', icon: 'Eye' },
  ],
  goals: [
    { text: 'Dynamo-style: no leader, writes go to several nodes at once', step: 1 },
    { text: 'Read repair and anti-entropy keep replicas converging', step: 2 },
    { text: 'Quorums: w + r > n', step: 3 },
    { text: 'Why quorums don’t fully guarantee freshness', step: 5 },
    { text: 'Sloppy quorums, hinted handoff, multi-datacenter', step: 6 },
  ],
  steps: [
    {
      short: 'No leader',
      tag: 'setup',
      title: 'Leaderless: any replica can accept a write',
      body: [
        '<span class="term">Leaderless replication</span> drops the idea of a leader altogether: any replica can directly accept writes from clients (sometimes via a coordinator node that does not enforce any ordering). Some of the earliest replicated systems worked this way; it came back into fashion after Amazon’s in-house <b>Dynamo</b>. Riak, Cassandra and Voldemort are open-source "Dynamo-style" databases.',
        'A client writes a key to all <code>n</code> replicas in parallel — not through any single node.',
      ],
      metrics: { n: 3, w: null, r: null },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 6, label: 'Client' },
          r1: { kind: 'db', x: 18, y: 0, label: 'Replica 1' },
          r2: { kind: 'db', x: 18, y: 7, label: 'Replica 2' },
          r3: { kind: 'db', x: 18, y: 14, label: 'Replica 3' },
        },
        links: { a: { from: 'u', to: 'r1' }, b: { from: 'u', to: 'r2' }, c: { from: 'u', to: 'r3' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'write', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Node down',
      tag: 'problem',
      title: 'A replica is down during a write — no failover needed',
      body: [
        'With <code>n = 3</code> replicas, suppose one is offline (e.g. rebooting). The client writes to all three in parallel; the two reachable replicas accept it, and if it’s enough for <code>w = 2</code> acknowledgements to count as success, the client simply <b>ignores</b> the fact one replica missed it.',
        'There is no failover step at all — that’s the point of leaderless replication. But the offline replica now holds a <b>stale</b> value, which a later direct read from it would return.',
      ],
      metrics: { n: 3, w: 2, r: null },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 7, label: 'Client' },
          r1: { kind: 'db', x: 18, y: 0, label: 'Replica 1', sub: 'v7: me-new.jpg', tags: [{ text: 'ok', tone: 'green' }] },
          r2: { kind: 'db', x: 18, y: 7, label: 'Replica 2', sub: 'v7: me-new.jpg', tags: [{ text: 'ok', tone: 'green' }] },
          r3: { kind: 'db', x: 18, y: 14, label: 'Replica 3', state: 'down', sub: 'v6: me-old.jpg', tags: [{ text: 'offline', tone: 'red' }] },
        },
        links: { a: { from: 'u', to: 'r1' }, b: { from: 'u', to: 'r2' }, c: { from: 'u', to: 'r3', broken: true } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Read repair',
      tag: 'solution',
      title: 'Read repair and anti-entropy fix up stale replicas',
      body: [
        'Reads also go to several replicas in parallel; each value carries a version number so the client can tell which is newest. <span class="term">Read repair</span>: when a read sees a stale value from one replica alongside a fresh one from others, the client writes the fresh value back to the stale replica. This works well for frequently-read keys.',
        'An <span class="term">anti-entropy process</span> runs in the background, constantly looking for and copying missing data between replicas, with no particular ordering and possibly a long delay. Not every system has one — Voldemort, for instance, relies on read repair alone, so rarely-read keys can stay stale (and under-replicated) a long time.',
      ],
      metrics: { n: 3, w: 2, r: 2 },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 7, label: 'Client' },
          r1: { kind: 'db', x: 18, y: 0, label: 'Replica 1', sub: 'v7' },
          r2: { kind: 'db', x: 18, y: 7, label: 'Replica 2', sub: 'v7' },
          r3: { kind: 'db', x: 18, y: 14, label: 'Replica 3', sub: 'v6 → v7', tags: [{ text: 'repaired', tone: 'green' }] },
        },
        links: { a: { from: 'u', to: 'r1' }, b: { from: 'u', to: 'r2' }, c: { from: 'u', to: 'r3' }, fix: { from: 'r1', to: 'r3', dash: true, curve: 0.3 } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }, { link: 'c', kind: 'read', rate: 1 }, { link: 'fix', kind: 'repl', rate: 0.6 }],
      },
    },
    {
      short: 'w + r > n',
      tag: 'technique',
      title: 'Quorums: the arithmetic behind "good enough"',
      body: [
        'If every successful write is guaranteed on at least 2 of 3 replicas, at most 1 can be stale — so reading from at least 2 guarantees you hit at least one up-to-date copy. Generalized: with <code>n</code> replicas, every write needs <code>w</code> acknowledgements and every read queries <code>r</code> nodes. As long as <code>w + r &gt; n</code>, a read is guaranteed to overlap with at least one up-to-date write.',
        'A common choice: odd <code>n</code> (often 3 or 5), <code>w = r = ⌈(n+1)/2⌉</code>. With <code>n=3, w=2, r=2</code> you tolerate 1 unavailable node; with <code>n=5, w=3, r=3</code> you tolerate 2. If <code>w &lt; n</code>, writes survive a node being down; if <code>r &lt; n</code>, reads do too. Reads/writes are normally sent to all <code>n</code> nodes in parallel — <code>w</code>/<code>r</code> only say how many responses to wait for.',
      ],
      metrics: { n: 5, w: 3, r: 3 },
      good: ['n', 'w', 'r'],
      scene: {
        nodes: {
          r1: { kind: 'db', x: 0, y: 6, label: 'R1', size: 'sm' },
          r2: { kind: 'db', x: 9, y: 6, label: 'R2', size: 'sm' },
          r3: { kind: 'db', x: 18, y: 6, label: 'R3', size: 'sm', state: 'down' },
          r4: { kind: 'db', x: 27, y: 6, label: 'R4', size: 'sm', state: 'down' },
          r5: { kind: 'db', x: 36, y: 6, label: 'R5', size: 'sm' },
        },
        groups: {
          w: { x: 0, y: 0, label: 'w=3 writes needed', dir: 'row', cells: [{ t: 'R1', tone: 'green' }, { t: 'R2', tone: 'green' }, { t: 'R5', tone: 'green' }] },
          r: { x: 0, y: 13, label: 'r=3 reads needed (any 3, incl. 1 down)', dir: 'row', cells: [{ t: 'R1', tone: 'blue' }, { t: 'R2', tone: 'blue' }, { t: 'R5', tone: 'blue' }] },
        },
      },
    },
    {
      short: 'Not quite safe',
      tag: 'tradeoff',
      title: 'Even w + r > n has edge cases with stale reads',
      body: [
        'Choosing smaller <code>w</code> and <code>r</code> (so <code>w + r ≤ n</code>) trades correctness for lower latency and higher availability: you get stale reads more often, but requests only fail once reachable replicas drop below <code>w</code> or <code>r</code>.',
        'But even with <code>w + r &gt; n</code> satisfied, stale reads can still slip through: concurrent writes with no clear order (needing merge, not a winner-takes-all pick); a read racing a write so it’s undefined whether it sees old or new; a write that succeeded on fewer than <code>w</code> replicas (not rolled back, so later reads are inconsistent about it); or a node with the new value failing and being restored from an old-valued replica, dropping below <code>w</code> copies of the new value. Dynamo-style databases are tuned for workloads that can tolerate this — treat <code>w</code>/<code>r</code> as <b>probabilities</b>, not guarantees.',
      ],
      metrics: { n: 3, w: 2, r: 2 },
      bad: ['w', 'r'],
      scene: {
        nodes: {
          ca: { kind: 'user', x: 0, y: 0, label: 'Writer A' },
          cb: { kind: 'user', x: 0, y: 12, label: 'Writer B' },
          r: { kind: 'db', x: 20, y: 6, label: 'Replica', tags: [{ text: 'which wins?', tone: 'amber' }] },
        },
        links: { a: { from: 'ca', to: 'r' }, b: { from: 'cb', to: 'r' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8 }, { link: 'b', kind: 'write', rate: 0.8 }],
      },
    },
    {
      short: 'Sloppy',
      tag: 'solution',
      title: 'Sloppy quorums and hinted handoff',
      body: [
        'A network interruption can cut a client off from the <code>n</code> "home" nodes for a value, even though those nodes are alive and reachable to <i>other</i> clients. Rather than fail the request, a <span class="term">sloppy quorum</span> accepts the write on <code>w</code> reachable nodes <b>outside</b> the usual <code>n</code> — borrowing capacity, like knocking on a neighbor’s door when you’re locked out.',
        'When the network heals, those borrowed writes are forwarded to their rightful home nodes — <span class="term">hinted handoff</span> (your neighbor asks you to go home once you find your keys). Sloppy quorums boost write availability, but mean <code>w + r &gt; n</code> no longer guarantees a read sees the latest write, since it may be sitting outside the designated <code>n</code> nodes. It’s really a durability guarantee, not a consistency one. Riak enables it by default; Cassandra and Voldemort disable it by default.',
      ],
      metrics: { n: 3, w: 2, r: 2 },
      scene: {
        zones: [{ x: -2, y: -2, w: 24, h: 18, label: 'Home nodes (n=3)', tone: 'blue' }],
        nodes: {
          h1: { kind: 'db', x: 2, y: 2, label: 'Home 1', state: 'down' },
          h2: { kind: 'db', x: 12, y: 2, label: 'Home 2', state: 'down' },
          h3: { kind: 'db', x: 2, y: 12, label: 'Home 3' },
          neighbor: { kind: 'db', x: 26, y: 7, label: 'Neighbor node', tone: 'teal', tags: [{ text: 'holds hint', tone: 'amber' }] },
        },
        links: { w: { from: 'h3', to: 'neighbor', label: 'sloppy write', dash: true }, back: { from: 'neighbor', to: 'h1', curve: -0.4 } },
        flows: [{ link: 'w', kind: 'write', rate: 0.8 }, { link: 'back', kind: 'repl', rate: 0.4 }],
      },
    },
    {
      short: 'Multi-DC',
      tag: 'case',
      title: 'Leaderless across multiple datacenters',
      body: [
        'Leaderless replication suits multi-datacenter operation well, since it already tolerates conflicting concurrent writes and network interruptions. Cassandra and Voldemort count <code>n</code> across <b>all</b> datacenters and let you choose how many of the <code>n</code> replicas live in each; a client’s write goes to every replica everywhere, but it typically only waits for a quorum within its <b>local</b> datacenter, so cross-datacenter latency is hidden — the remote write happens asynchronously.',
        'Riak instead keeps <code>n</code> local to one datacenter and replicates between clusters asynchronously in a multi-leader-like style.',
      ],
      metrics: { n: 6, w: 2, r: 2 },
      scene: {
        zones: [{ x: -2, y: -2, w: 18, h: 14, label: 'Datacenter 1 (local quorum)', tone: 'blue' }, { x: 20, y: -2, w: 18, h: 14, label: 'Datacenter 2', tone: 'teal' }],
        nodes: {
          a1: { kind: 'db', x: 2, y: 6, label: 'R1', size: 'sm' }, a2: { kind: 'db', x: 10, y: 6, label: 'R2', size: 'sm' },
          b1: { kind: 'db', x: 22, y: 6, label: 'R3', size: 'sm' }, b2: { kind: 'db', x: 30, y: 6, label: 'R4', size: 'sm' },
        },
        links: { x: { from: 'a2', to: 'b1', label: 'async', dash: true } },
        flows: [{ link: 'x', kind: 'repl', rate: 0.5 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: leaderless, no failover, quorum arithmetic',
      body: [
        'Leaderless replication trades the clean total ordering of a leader for direct, parallel writes/reads and quorum math — appealing for high availability and low latency, but with weaker and more probabilistic guarantees than single-leader replication.',
      ],
      compare: {
        head: ['Concept', 'What it does', 'Risk'],
        rows: [
          ['Read repair', 'Fix a stale replica when it’s read', 'Rarely-read keys stay stale'],
          ['Anti-entropy', 'Background sync between all replicas', 'No ordering, can be slow'],
          ['w + r > n', 'Guarantee read overlaps a fresh write', 'Still has edge cases (concurrent writes, failed writes)'],
          ['Sloppy quorum + hinted handoff', 'Accept writes on non-home nodes during a partition', 'w+r>n no longer guarantees freshness'],
        ],
      },
      quiz: {
        q: 'With n = 5, w = 3, r = 3, how many simultaneously unavailable replicas can the system still tolerate for both reads and writes?',
        options: ['2', '3', '0 — any outage breaks quorum'],
        answer: 0,
        explain: 'w + r = 6 > n = 5. With 2 nodes down, 3 remain — exactly enough to satisfy either w=3 or r=3.',
      },
      metrics: { n: 5, w: 3, r: 3 },
      scene: {
        nodes: {
          r1: { kind: 'db', x: 0, y: 6, label: 'R1', size: 'sm' }, r2: { kind: 'db', x: 8, y: 6, label: 'R2', size: 'sm' }, r3: { kind: 'db', x: 16, y: 6, label: 'R3', size: 'sm', state: 'down' }, r4: { kind: 'db', x: 24, y: 6, label: 'R4', size: 'sm', state: 'down' }, r5: { kind: 'db', x: 32, y: 6, label: 'R5', size: 'sm' },
        },
      },
    },
  ],
};
