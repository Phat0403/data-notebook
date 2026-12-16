// Chapter 9 · Relying on and implementing linearizability (pp. 320–326, Figures 9-5, 9-6)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-relying-linearizability',
  chapter: 9,
  order: 2,
  title: 'Relying on and Implementing Linearizability',
  summary: 'Locks, uniqueness constraints and cross-channel races all need linearizability — but not every replication method can give it to you.',
  minutes: 16,
  level: 'intermediate',
  pages: '320–326',
  covers: ['Relying on linearizability', 'Implementing linearizable systems'],
  legend: ['write', 'read', 'repl', 'event'],
  metrics: [
    { id: 'linear', label: 'Linearizable?', icon: 'Shield' },
    { id: 'quorum', label: 'w+r>n?', icon: 'Vote' },
  ],
  goals: [
    { text: 'Locking, leader election and uniqueness constraints all need a recency guarantee', step: 2 },
    { text: 'Cross-channel timing dependencies can expose a non-linearizable store', step: 4 },
    { text: 'Which replication methods can be linearizable: single-leader, consensus, multi-leader, leaderless', step: 6 },
    { text: 'Why strict quorums (w+r>n) are still not automatically linearizable', step: 7 },
  ],
  steps: [
    {
      short: 'Why care',
      tag: 'setup',
      title: 'Where linearizability earns its keep',
      body: [
        'A stale football score is harmless. But some situations genuinely <b>need</b> the single-copy illusion: locks and leader election, uniqueness constraints, and systems with more than one communication channel between components.',
        'Then we ask: which replication method from Chapter 5 can actually deliver it?',
      ],
      metrics: { linear: '?', quorum: '?' },
      scene: {
        groups: {
          cases: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.6, label: 'Where it matters', cells: [
            { t: 'Locking & leader election', tone: 'violet' },
            { t: 'Uniqueness constraints', tone: 'blue' },
            { t: 'Cross-channel timing races', tone: 'teal' },
          ] },
        },
      },
    },
    {
      short: 'Leader lock',
      tag: 'problem',
      title: 'Locking and leader election',
      body: [
        'Single-leader replication needs exactly one leader. One way: every starting node races to acquire a lock, and the winner becomes leader. <b>No matter how the lock is implemented, it must be linearizable</b> — otherwise nodes can disagree about who holds it.',
        '<span class="term">ZooKeeper</span> and <span class="term">etcd</span> use consensus algorithms to offer linearizable operations for exactly this. Oracle RAC goes further: a linearizable lock <i>per disk page</i>, shared by nodes over a dedicated cluster interconnect.',
      ],
      callout: { kind: 'book', text: 'Strictly, ZooKeeper and etcd give linearizable writes; reads may be stale unless you ask for a quorum read (etcd) or call sync() first (ZooKeeper).' },
      metrics: { linear: 'Required', quorum: 'n = 3' },
      good: ['linear'],
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 1, label: 'Node A', tags: [{ text: 'tries lock', tone: 'amber' }] },
          b: { kind: 'server', x: 0, y: 8, label: 'Node B', tags: [{ text: 'tries lock', tone: 'amber' }] },
          c: { kind: 'server', x: 0, y: 15, label: 'Node C', tags: [{ text: 'tries lock', tone: 'amber' }] },
          zk: { kind: 'coord', x: 16, y: 8, label: 'ZooKeeper', sub: 'consensus-backed lock', icon: 'Lock', tone: 'violet', size: 'lg' },
          w: { kind: 'server', x: 32, y: 8, label: 'Node A', sub: 'new leader', icon: 'Crown', tone: 'green' },
        },
        links: { la: { from: 'a', to: 'zk' }, lb: { from: 'b', to: 'zk' }, lc: { from: 'c', to: 'zk' }, lw: { from: 'zk', to: 'w' } },
        flows: [{ link: 'la', kind: 'req', bounce: true }, { link: 'lb', kind: 'req', bounce: true, rate: 0.9 }, { link: 'lc', kind: 'req', bounce: true, rate: 0.8 }, { link: 'lw', kind: 'event', bounce: true }],
      },
    },
    {
      short: 'Uniqueness',
      tag: 'case',
      title: 'Uniqueness constraints: usernames, seats, stock',
      body: [
        'A username must identify one user; a theater seat must have one occupant; a warehouse must not oversell stock. Enforcing this <b>at write time</b> — one of two concurrent attempts fails — needs linearizability, because it is really a lock on the chosen key.',
        'But you can sometimes dodge it: double-book a seat and send an apology email (a <span class="term">compensating transaction</span>); oversell stock and restock with an apology — the same workflow a dropped pallet would need anyway; overdraw a bank account and charge an overdraft fee, bounding the bank\'s risk with a daily limit.',
      ],
      metrics: { linear: 'Needed, or apologize', quorum: '—' },
      scene: {
        groups: {
          users: { x: 0, y: -2, cw: 5, ch: 2.2, gap: 0.4, label: 'username register', cells: [
            { t: 'alice', tone: 'green', mark: 'hit' }, { t: 'null', tone: 'gray' }, { t: 'null', tone: 'gray' },
          ] },
        },
        nodes: {
          r1: { kind: 'client', x: 0, y: 6, label: 'Request: "alice"', size: 'sm' },
          r2: { kind: 'client', x: 0, y: 12, label: 'Request: "alice"', size: 'sm' },
          ok: { kind: 'users', x: 18, y: 6, label: 'Winner', icon: 'Check', tone: 'green' },
          err: { kind: 'users', x: 18, y: 12, label: 'Rejected', icon: 'X', tone: 'red' },
        },
        links: { a: { from: 'r1', to: 'ok' }, b: { from: 'r2', to: 'err' } },
        notes: [{ x: 0, y: 16, w: 26, text: 'Compensating transaction instead: let both through, apologize to the loser by email.', tone: 'amber' }],
      },
    },
    {
      short: 'Image resize',
      tag: 'case',
      title: 'Figure 9-5: cross-channel timing dependencies',
      body: [
        'A photo upload site: the web server stores the full image in file storage, then puts a resize job on a message queue (photos are too big for most brokers). The resizer fetches the full image and stores a thumbnail.',
        'If file storage is <b>not</b> linearizable, the queue message (steps 3–4) can outrun the storage\'s internal replication. The resizer (step 5) fetches an <b>old or missing</b> image, and the thumbnail becomes permanently inconsistent with the full-size photo — because there are <b>two channels</b> between web server and resizer: storage and queue.',
      ],
      callout: { kind: 'insight', text: 'Same shape as Alice and Bob: a race between two communication channels, one of them hidden (here, replication lag inside storage).' },
      metrics: { linear: 'Needed', quorum: '—' },
      bad: ['linear'],
      scene: {
        nodes: {
          web: { kind: 'server', x: 0, y: 6, label: 'Web server' },
          fs: { kind: 'file', x: 14, y: 0, label: 'File storage', sub: 'replicating…', tags: [{ text: 'lagging', tone: 'red' }] },
          mq: { kind: 'queue', x: 14, y: 12, label: 'Message queue' },
          rz: { kind: 'server', x: 28, y: 6, label: 'Image resizer' },
        },
        links: {
          a: { from: 'web', to: 'fs', label: '1,2 store', curve: 0.15 },
          b: { from: 'web', to: 'mq', label: '3 enqueue', curve: -0.15 },
          c: { from: 'mq', to: 'rz', label: '4 deliver', curve: -0.15 },
          d: { from: 'rz', to: 'fs', label: '5 fetch (stale!)', dash: true, curve: 0.15, tone: 'red' },
        },
        flows: [{ link: 'a', kind: 'write', bounce: true }, { link: 'b', kind: 'event', bounce: true, rate: 1.4 }, { link: 'c', kind: 'event', bounce: true, rate: 1.4 }, { link: 'd', kind: 'fail', bounce: true }],
      },
    },
    {
      short: 'Single-leader',
      tag: 'technique',
      title: 'Implementing it: single-leader and consensus',
      body: [
        'Real linearizability needs one up-to-date copy, but a single node with no replicas can\'t tolerate faults. So we look at Chapter 5\'s replication methods.',
        '<b>Single-leader</b> (potentially linearizable): reads from the leader, or from synchronously updated followers, can be linearizable — but only if you are <i>certain</i> who the leader is. A node can wrongly believe it leads (see "The truth is defined by the majority"), and asynchronous failover can lose committed data, breaking both durability and linearizability.',
        '<b>Consensus algorithms</b> (linearizable): resemble single-leader replication but add explicit protection against split-brain and stale replicas. This is how ZooKeeper and etcd actually work.',
      ],
      metrics: { linear: 'Leader-dependent', quorum: '—' },
      scene: {
        nodes: {
          ld: { kind: 'db', x: 0, y: 4, label: 'Leader', icon: 'Crown', tone: 'amber' },
          f1: { kind: 'db', x: 16, y: 0, label: 'Sync follower' },
          f2: { kind: 'db', x: 16, y: 9, label: 'Async follower', state: 'dim' },
          cs: { kind: 'coord', x: 32, y: 4, label: 'Consensus group', sub: 'ZooKeeper / etcd', tone: 'violet' },
        },
        links: { a: { from: 'ld', to: 'f1', dash: true }, b: { from: 'ld', to: 'f2', dash: true } },
        flows: [{ link: 'a', kind: 'repl', bounce: true }, { link: 'b', kind: 'repl', bounce: true, rate: 0.5 }],
        notes: [{ x: 28, y: 9, w: 13, text: 'Consensus prevents split-brain and stale reads — the key extra ingredient.', tone: 'violet' }],
      },
    },
    {
      short: 'Multi/leaderless',
      tag: 'tradeoff',
      title: 'Multi-leader and leaderless: usually not',
      body: [
        '<b>Multi-leader</b> (not linearizable): writes are accepted concurrently on several nodes and replicated asynchronously, producing conflicts that need resolving — incompatible with a single-copy illusion.',
        '<b>Leaderless</b> (probably not): people sometimes claim quorum reads/writes (w+r&gt;n) give "strong consistency", but this is not quite true. Last-write-wins using time-of-day clocks (e.g. Cassandra) is almost certainly non-linearizable because clock skew can disagree with real event order, and sloppy quorums ruin any chance of it outright.',
      ],
      metrics: { linear: 'No / probably not', quorum: 'n = 3' },
      bad: ['linear'],
      compare: {
        head: ['Replication method', 'Linearizable?'],
        rows: [
          ['Single-leader (leader/sync reads)', 'Potentially'],
          ['Consensus algorithm', 'Yes'],
          ['Multi-leader', 'No'],
          ['Leaderless (Dynamo-style)', 'Probably not'],
        ],
      },
      scene: {
        nodes: {
          m1: { kind: 'db', x: 0, y: 0, label: 'Leader A' }, m2: { kind: 'db', x: 0, y: 9, label: 'Leader B' },
          n1: { kind: 'db', x: 18, y: 0, label: 'Replica 1' }, n2: { kind: 'db', x: 18, y: 5, label: 'Replica 2' }, n3: { kind: 'db', x: 18, y: 10, label: 'Replica 3' },
        },
        links: { x1: { from: 'm1', to: 'm2', dash: true, label: 'async, conflicts' }, y1: { from: 'n1', to: 'n2' }, y2: { from: 'n2', to: 'n3' } },
        notes: [{ x: 14, y: 14, w: 16, text: 'Leaderless: client writes/reads a quorum directly, no coordinator decides order.', tone: 'gray' }],
      },
    },
    {
      short: 'Fig 9-6',
      tag: 'problem',
      title: 'Figure 9-6: quorums can still be non-linearizable',
      body: [
        'x starts at 0. A writer sends <code>set x=1</code> to all 3 replicas (n=3, w=3). Concurrently, reader A quorum-reads 2 nodes (r=2) and sees the new value 1 from one of them. Reader B, also concurrent with the write, quorum-reads a <b>different</b> pair of nodes and gets 0 from both.',
        'w+r&gt;n is satisfied, yet this is <b>not linearizable</b>: B\'s request starts after A\'s completes, but B returns the old value while A returned the new one.',
      ],
      metrics: { linear: 'Violated', quorum: 'w3+r2 > n3' },
      bad: ['linear'],
      good: ['quorum'],
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('w', 'Writer'), L('r1', 'Replica 1', 'db'), L('r2', 'Replica 2', 'db'), L('r3', 'Replica 3', 'db'), L('a', 'Reader A'), L('b', 'Reader B')],
          items: [
            { msg: 'set x=1', lane: 'w', to: 'r1', t: 0.4, t2: 1.6, tone: 'orange' },
            { msg: 'set x=1', lane: 'w', to: 'r2', t: 0.4, t2: 2.4, tone: 'orange' },
            { msg: 'set x=1', lane: 'w', to: 'r3', t: 0.4, t2: 6.8, tone: 'orange' },
            { msg: 'get x', lane: 'a', to: 'r3', t: 3, t2: 4, tone: 'blue' },
            { msg: 'x=1', lane: 'r3', to: 'a', t: 7, t2: 7.8, tone: 'green' },
            { msg: 'get x', lane: 'a', to: 'r2', t: 3, t2: 3.8, tone: 'blue' },
            { msg: 'x=1', lane: 'r2', to: 'a', t: 4, t2: 4.8, tone: 'green' },
            { msg: 'get x', lane: 'b', to: 'r1', t: 5.2, t2: 6, tone: 'blue' },
            { msg: 'x=0', lane: 'r1', to: 'b', t: 6.2, t2: 7, tone: 'red' },
            { msg: 'get x', lane: 'b', to: 'r2', t: 5.2, t2: 6, tone: 'blue' },
            { msg: 'x=0', lane: 'r2', to: 'b', t: 6.2, t2: 7, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: relying on and implementing linearizability',
      body: [
        'Locks, uniqueness constraints and cross-channel races need the recency guarantee. Of Chapter 5\'s replication methods, only single-leader (carefully) and consensus algorithms can give it; multi-leader cannot, and leaderless quorums do not automatically give it either.',
        'Fixing Dynamo-style quorums costs performance: synchronous read repair before replying, and reading the latest quorum state before writing. Riak skips this; Cassandra does read repair on quorum reads but still loses linearizability under concurrent writes with LWW. A linearizable <b>compare-and-set</b> needs a full consensus algorithm regardless.',
      ],
      metrics: { linear: 'Depends on method', quorum: 'Not enough alone' },
      compare: {
        head: ['Method', 'Linearizable?', 'Why'],
        rows: [
          ['Single-leader, sync reads', 'Potentially', 'One up-to-date copy, if leader is certain'],
          ['Consensus (ZooKeeper, etcd)', 'Yes', 'Protects against split-brain and stale reads'],
          ['Multi-leader', 'No', 'Concurrent writes on many nodes, async'],
          ['Leaderless quorum (w+r>n)', 'Probably not', 'Race conditions despite quorum (Fig 9-6)'],
        ],
      },
      quiz: {
        q: 'In Figure 9-6, why is the execution not linearizable even though w+r>n holds?',
        options: [
          'Because 3 replicas is too few for any quorum',
          'Because reader B\'s read starts after reader A\'s completes, but B still sees the old value while A saw the new one',
          'Because the writer only wrote to 2 of 3 replicas',
          'Because quorum reads always return the oldest value',
        ],
        answer: 1,
        explain: 'Quorum overlap alone does not fix the ordering problem: variable network delays let a later reader see an older value than an earlier reader, violating the recency guarantee.',
      },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 30, ch: 2.4, gap: 0.5, label: 'Linearizable replication, ranked', cells: [
            { t: 'Consensus algorithm', tone: 'green', mark: 'hit' },
            { t: 'Single-leader (sync reads, trusted leader)', tone: 'amber' },
            { t: 'Leaderless quorum', tone: 'red' },
            { t: 'Multi-leader', tone: 'red', mark: 'dead' },
          ] },
        },
      },
    },
  ],
};
