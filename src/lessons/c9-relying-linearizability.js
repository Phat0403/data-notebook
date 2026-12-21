// Chapter 9 · Relying on and implementing linearizability (pp. 320–326, Figures 9-5, 9-6)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-relying-linearizability',
  chapter: 9,
  order: 2,
  title: 'Relying on and Implementing Linearizability',
  summary: 'Locks, unique names, and two channels need linearizability. Most replication methods do not provide it.',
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
    { text: 'A lock or a unique name needs one current value that every node agrees on.', step: 2 },
    { text: 'A queue can outrun file-storage replication and resize the wrong image.', step: 4 },
    { text: 'Single-leader can be linearizable. Consensus is. Multi-leader is not. Leaderless usually is not.', step: 5 },
    { text: 'w+r>n can still let a later read see an older value than an earlier read.', step: 7 },
  ],
  steps: [
    {
      short: 'Why care',
      tag: 'setup',
      title: 'Where linearizability earns its keep',
      body: [
        'A stale score does little harm. Locks, leader election, unique names, and two channels between the same components <b>need</b> one copy.',
        'The next question is which Chapter 5 replication method can actually give that.',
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
        'Single-leader replication needs exactly one leader. Nodes race for a lock, and the winner leads. The lock <b>must be linearizable</b>, or nodes disagree about who holds it.',
        '<span class="term">ZooKeeper</span> and <span class="term">etcd</span> use consensus for that. Oracle RAC takes a linearizable lock <i>per disk page</i>, over a dedicated cluster network.',
        'A common mistake: holding the lock is not the same as being <b>safe to act</b>. A node can win the lock, then pause for a long GC, and lose its lease while frozen, still believing it leads. The fix is a <span class="term">fencing token</span>: a number that only increases, checked by whatever the leader writes to, so a late write from the ousted leader is rejected even though it still thinks it holds the lock.',
      ],
      callout: { kind: 'book', text: 'ZooKeeper and etcd linearize writes. Reads can be stale unless you ask etcd for a quorum read, or call ZooKeeper sync() first.' },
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
        'A username names one user. A seat has one occupant. Enforcing that <b>at write time</b>, so one of two races fails, needs linearizability. It is a lock on that key.',
        'You can skip the check and repair later. Double-book a seat, then email an apology. That repair is a <span class="term">compensating transaction</span>.',
        'Oversell stock, then reorder and apologize, the same path as a dropped pallet. Or allow an overdraft, charge a fee, and cap withdrawals per day.',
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
        'The web server stores the full photo, then enqueues a resize job. Photos are too big for most brokers. The resizer fetches the full image and writes a thumbnail.',
        'If storage is <b>not</b> linearizable, the queue (steps 3–4) can beat storage\'s replication. The resizer (step 5) fetches an <b>old or missing</b> image. The thumbnail then disagrees with the full photo forever. There are <b>two channels</b>: storage and the queue.',
      ],
      callout: { kind: 'insight', text: 'Same race as Alice and Bob. One channel is hidden: replication lag inside storage.' },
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
        'One copy with no replicas cannot survive a crash. Replication is how you add fault tolerance.',
        '<b>Single-leader</b> replication can be linearizable if you read the leader, or a follower updated synchronously.',
        'It is not linearizable if reads use a snapshot, or if a node only thinks it leads. Asynchronous failover can drop committed writes. That breaks durability and linearizability.',
        '<b>Consensus</b> looks like single-leader replication, and it blocks split brain and stale replicas. That is how ZooKeeper and etcd work.',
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
        notes: [{ x: 28, y: 9, w: 13, text: 'Consensus prevents split brain and stale replicas.', tone: 'violet' }],
      },
    },
    {
      short: 'Multi/leaderless',
      tag: 'tradeoff',
      title: 'Multi-leader and leaderless: usually not',
      body: [
        '<b>Multi-leader</b> replication is not linearizable. Several nodes accept writes at once and replicate them asynchronously. Those conflicts break the one-copy picture.',
        '<b>Leaderless</b> replication is probably not linearizable. People say w+r&gt;n is strong consistency. That is not quite true.',
        'Cassandra last-write-wins uses a time-of-day clock. Clock skew can disagree with the real order, so it is almost certainly not linearizable. Sloppy quorums remove any remaining chance.',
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
        'x starts at 0. The writer sends <code>set x=1</code> to all three replicas (n=3, w=3). Reader A reads two nodes (r=2) and sees 1 on one of them.',
        'Reader B, still overlapping the write, reads a <b>different</b> pair and gets 0 from both.',
        'w+r&gt;n holds. This is still <b>not linearizable</b>. B starts after A finishes, and B sees the old value.',
      ],
      metrics: { linear: 'Violated', quorum: 'w3+r2 > n3' },
      bad: ['linear'],
      good: ['quorum'],
      scene: {
        timeline: {
          w: 38, span: [0, 10],
          lanes: [L('w', 'Writer'), L('r1', 'Replica 1', 'db'), L('r2', 'Replica 2', 'db'), L('r3', 'Replica 3', 'db'), L('a', 'Reader A'), L('b', 'Reader B')],
          items: [
            { msg: 'set x=1', lane: 'w', to: 'r1', t: 0.2, t2: 1.2, tone: 'orange' },
            { msg: 'set x=1', lane: 'w', to: 'r2', t: 0.5, t2: 8.4, tone: 'orange' },
            { msg: 'set x=1', lane: 'w', to: 'r3', t: 0.8, t2: 9.2, tone: 'orange' },
            { msg: 'get x', lane: 'a', to: 'r1', t: 1.6, t2: 2.4, tone: 'blue' },
            { msg: 'x=1', lane: 'r1', to: 'a', t: 2.5, t2: 3.2, tone: 'green' },
            { msg: 'get x', lane: 'a', to: 'r2', t: 1.9, t2: 2.9, tone: 'blue' },
            { msg: 'x=0', lane: 'r2', to: 'a', t: 3.0, t2: 3.7, tone: 'red' },
            { msg: 'get x', lane: 'b', to: 'r2', t: 4.6, t2: 5.4, tone: 'blue' },
            { msg: 'x=0', lane: 'r2', to: 'b', t: 5.5, t2: 6.2, tone: 'red' },
            { msg: 'get x', lane: 'b', to: 'r3', t: 4.9, t2: 5.7, tone: 'blue' },
            { msg: 'x=0', lane: 'r3', to: 'b', t: 5.8, t2: 6.5, tone: 'red' },
          ],
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: relying on and implementing linearizability',
      body: [
        'Locks, unique keys, and two channels need recency. Single-leader can give it, if you are careful. Consensus can. Multi-leader cannot. A leaderless quorum does not give it by itself.',
        'Dynamo-style quorums can be made linearizable, more slowly. The reader finishes read repair before it replies. The writer reads the latest quorum state before it writes.',
        'Riak skips that work. Cassandra does read repair on quorum reads, and still loses linearizability when concurrent writes use last-write-wins. A linearizable compare-and-set needs consensus anyway.',
      ],
      metrics: { linear: 'Depends on method', quorum: 'Not enough alone' },
      compare: {
        head: ['Method', 'Linearizable?', 'Why'],
        rows: [
          ['Single-leader, sync reads', 'Potentially', 'Not if snapshot isolation, or the leader is uncertain'],
          ['Consensus (ZooKeeper, etcd)', 'Yes', 'Prevents split brain and stale replicas'],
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
