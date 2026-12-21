// Chapter 5 · Leaderless replication, quorums, sloppy quorums (pp. 171–178)
export default {
  id: 'c5-leaderless',
  chapter: 5,
  order: 6,
  title: 'Leaderless Replication and Quorums',
  summary: 'For a fixed set of replicas, w + r > n guarantees overlap. Trace what the shared replica actually returns before claiming a fresh read.',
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
    { text: 'Read repair and background anti-entropy', step: 3 },
    { text: 'Quorums: w + r > n', step: 4 },
    { text: 'Why quorums don’t fully guarantee freshness', step: 5 },
    { text: 'Sloppy quorums, hinted handoff, multi-datacenter', step: 6 },
  ],
  steps: [
    {
      short: 'No leader',
      tag: 'setup',
      title: 'Leaderless: any replica can accept a write',
      body: [
        'Two replicas accept a new profile picture while a third is offline. Can the service confirm the save without electing a leader? What happens when the third replica serves a read?',
        'In <span class="term">leaderless replication</span>, the client or a coordinator sends a write to several replicas in parallel. A coordinator gathers replies for this request. Unlike a leader, it does not establish one order for everyone’s writes.',
        'Here each key has <b>n</b> designated replicas, called home nodes. They may be a small subset of a larger cluster. This model comes from Amazon’s original Dynamo design.',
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
        'Figure 5-10: three replicas, and one is unavailable, for example rebooting for a system update. In a leader-based system you might need a failover to keep accepting writes. Leaderless replication has no failover.',
        'The client (user 1234) sends the write to all three replicas in parallel. Two accept <code>picture_url = me-new.jpg</code> at version 7. The offline replica misses it and still has version 6, <code>me-old.jpg</code>.',
        'Say two acknowledgements out of three are enough. After two ok responses, the write is successful. The client ignores the replica that missed it.',
        'When that node comes back, a read sent only to it returns a stale value.',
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
        'Replica 3 returns v6 and the others return v7. Here v7 was written from v6, so it replaces v6. Do not count votes for a value: even two copies of v6 would be older than one v7.',
        '<span class="term">Read repair</span> writes v7 back to replica 3 after a read exposes the mismatch. A read that only contacts replicas 1 and 2 cannot repair replica 3.',
        '<span class="term">Anti-entropy</span> is a background comparison that copies missing changes even for keys nobody reads. Without it, an unpopular key can have fewer current copies indefinitely.',
        'How stale are those copies? A leader and follower can compare positions in one log. Here replicas apply writes in different orders. Sample versions across replicas, including rarely read keys, rather than subtracting unrelated counters.',
      ],
      metrics: { n: 3, w: 2, r: 2 },
      scene: {
        nodes: {
          u: { kind: 'user', x: 0, y: 7, label: 'Client' },
          r1: { kind: 'db', x: 18, y: 0, label: 'Replica 1', sub: 'v7' },
          r2: { kind: 'db', x: 18, y: 7, label: 'Replica 2', sub: 'v7' },
          r3: { kind: 'db', x: 18, y: 14, label: 'Replica 3', sub: 'v6 → v7', tags: [{ text: 'repaired', tone: 'green' }] },
        },
        links: {
          a: { from: 'u', to: 'r1' },
          b: { from: 'u', to: 'r2' },
          c: { from: 'u', to: 'r3', label: 'reads v6' },
          fix: { from: 'u', to: 'r3', label: 'writes v7 back', curve: 0.45 },
        },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }, { link: 'c', kind: 'read', rate: 1 }, { link: 'fix', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'w + r > n',
      tag: 'technique',
      title: 'A quorum counts replies, not matching values',
      body: [
        'Send each request to all five home replicas. A write needs <b>w</b> distinct acknowledgements; a read waits for <b>r</b> successful replies. These thresholds define the write and read <span class="term">quorums</span>.',
        'R1, R2 and R3 confirm v7. Later R3, R4 and R5 answer a read. Only R3 belongs to both sets. With three replies each from the same five replicas, you cannot avoid sharing at least one: <code>w + r &gt; n</code>. At equality the sets could be disjoint.',
        'Suppose no other writes intervene, all acknowledgers retain v7 and the reader compares versions correctly. R3’s v7 beats two stale v6 replies. The proof is about <b>overlap</b>; these extra conditions explain why it gives a fresh result here.',
        'Availability is a separate calculation. Both operations need three successes, so two nodes can be down. Setting w = 5 and r = 1 still guarantees overlap but makes one outage enough to block writes.',
      ],
      metrics: { n: 5, w: 3, r: 3 },
      good: ['n', 'w', 'r'],
      scene: {
        nodes: {
          r1: { kind: 'db', x: 0, y: 6, label: 'R1', size: 'sm' },
          r2: { kind: 'db', x: 9, y: 6, label: 'R2', size: 'sm' },
          r3: { kind: 'db', x: 18, y: 6, label: 'R3', size: 'sm', tags: [{ text: 'shared', tone: 'green' }] },
          r4: { kind: 'db', x: 27, y: 6, label: 'R4', size: 'sm' },
          r5: { kind: 'db', x: 36, y: 6, label: 'R5', size: 'sm' },
        },
        groups: {
          w: { x: 0, y: 0, label: 'One write: 3 acknowledgements', dir: 'row', cells: [{ t: 'R1: v7', tone: 'green' }, { t: 'R2: v7', tone: 'green' }, { t: 'R3: v7', tone: 'green' }] },
          r: { x: 18, y: 13, label: 'One read: 3 replies', dir: 'row', cells: [{ t: 'R3: v7', tone: 'green' }, { t: 'R4: v6', tone: 'blue' }, { t: 'R5: v6', tone: 'blue' }] },
        },
      },
    },
    {
      short: 'Not quite safe',
      tag: 'tradeoff',
      title: 'What w + r > n does not prove',
      body: [
        '<b>In flight:</b> with n = 3 and w = r = 2, only R1 has v8 so far. A read of R1 and R2 can return v8. Without repair, the next read of R2 and R3 can still return v7. No write quorum for v8 existed yet.',
        '<b>Partial failure:</b> if R2 and R3 reject v8, the writer gets an error. R1 may still return v8 because a failed quorum need not undo individual writes.',
        '<b>Lost copy:</b> suppose instead R1 and R2 confirmed v8, then R2 was rebuilt from stale R3. A read of R2 and R3 intersects the original write set at R2 but finds only v7.',
        '<b>Competing writes:</b> two writers can each reach a quorum without seeing each other’s edit. A shared node cannot decide which edit was intended to replace the other. Timestamp order may discard one.',
        'Overlap alone does not make operations look like one up-to-date copy (<b>linearizability</b>). Lower thresholds can reduce waiting, but if w + r ≤ n even the overlap is no longer guaranteed.',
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
        'The writer can reach only home node 3. A strict write needs two of the three home nodes and fails. A <span class="term">sloppy quorum</span> lets an outside node stand in for home node 1. Home 3 and the stand-in now confirm the save.',
        'Another client can still reach homes 1 and 2. Both return the old value. Two replies on each side did not force overlap because the requests drew from <b>four</b> nodes, not three.',
        'Once the link recovers, the stand-in forwards the change to home 1. This is <span class="term">hinted handoff</span>. It restores placement later; the original success proved only that two nodes stored the change somewhere.',
      ],
      metrics: { n: 3, w: 2, r: 2 },
      scene: {
        zones: [{ x: -2, y: -2, w: 24, h: 18, label: 'Home nodes (n=3)', tone: 'blue' }],
        nodes: {
          h1: { kind: 'db', x: 2, y: 2, label: 'Home 1', sub: 'reads old' },
          h2: { kind: 'db', x: 12, y: 2, label: 'Home 2', sub: 'reads old' },
          h3: { kind: 'db', x: 2, y: 12, label: 'Home 3', sub: 'stored new' },
          neighbor: { kind: 'db', x: 26, y: 7, label: 'Stand-in', tone: 'teal', tags: [{ text: 'stored new for 1', tone: 'amber' }] },
        },
        links: { w: { from: 'h3', to: 'neighbor', label: 'off-home copy', dash: true }, back: { from: 'neighbor', to: 'h1', curve: -0.4, label: 'later: handoff' } },
        flows: [{ link: 'w', kind: 'write', rate: 0.8 }, { link: 'back', kind: 'repl', rate: 0.4 }],
      },
    },
    {
      short: 'Multi-DC',
      tag: 'case',
      title: 'Leaderless across multiple datacenters',
      body: [
        'Suppose a key has four copies: R1 and R2 in one site, R3 and R4 in another. Each request waits for a majority <b>within its local site</b>. With two local replicas that means both must answer.',
        'A write confirmed by R1 and R2 need not have reached R3 or R4. A local read at the second site can miss it completely. Each operation met a local quorum, but they used disjoint sets.',
        'Local acknowledgement avoids waiting for the long link. If a user switches sites and must see the save, wait for the required version there or route the read back. Check which replicas your thresholds actually count.',
      ],
      metrics: { n: 4, w: '2 local', r: '2 local' },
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
        'First list the eligible replicas for this key. If both sets come from the same n, <code>w + r &gt; n</code> guarantees at least one shared responder.',
        'Then ask what the shared responder retained and how the reader resolves conflicting versions. Thresholds alone do not guarantee read-your-writes, monotonic reads or a consistent prefix.',
      ],
      compare: {
        head: ['Concept', 'What it does', 'Risk'],
        rows: [
          ['Read repair', 'Client writes a newer value back to a stale replica it just read', 'Rarely read keys stay missing; durability drops'],
          ['Anti-entropy', 'Compare and repair copies in the background', 'Can lag behind writes'],
          ['w + r > n', 'For fixed membership, the two sets must overlap', 'A shared replica may have lost the write'],
          ['Sloppy quorum + hinted handoff', 'Count stand-ins, then forward changes home', 'A home read can miss a confirmed write'],
        ],
      },
      quiz: {
        q: 'With five fixed replicas, no stand-ins and w = r = 3, how many replicas can be down at most while both operations still succeed?',
        options: ['2', '3', '0 — any outage breaks quorum'],
        answer: 0,
        explain: 'Both operations require three successful replies. Five minus three leaves two replicas that can be unavailable. The sum w + r answers a different question: must the sets overlap?',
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
