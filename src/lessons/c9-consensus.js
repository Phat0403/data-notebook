// Chapter 9 · Fault-tolerant consensus, membership and coordination services (pp. 354–365)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-consensus',
  chapter: 9,
  order: 9,
  title: 'Fault-Tolerant Consensus and Coordination Services',
  summary: 'Consensus decides one value with agreement, integrity, validity, and termination. ZooKeeper outsources that decision.',
  minutes: 18,
  level: 'advanced',
  pages: '354–365',
  covers: ['Fault-tolerant consensus', 'Membership and coordination services'],
  legend: ['req', 'res', 'event'],
  metrics: [
    { id: 'quorum', label: 'Quorum size', icon: 'Vote' },
    { id: 'epoch', label: 'Epoch', icon: 'Hash' },
  ],
  goals: [
    { text: 'Consensus: one agreed value, decided once, actually proposed, and a live node eventually decides.', step: 1 },
    { text: 'VSR, Raft, and Zab broadcast a sequence. Multi-Paxos is Paxos doing the same.', step: 3 },
    { text: 'Each epoch has one leader. A higher epoch wins, and a majority vote checks the leader is still current.', step: 5 },
    { text: 'Consensus needs a majority, usually a fixed voter set, and timeouts that can thrash on a bad link.', step: 6 },
    { text: 'ZooKeeper adds leases, zxid fencing tokens, ephemeral nodes, and watches on top of the log.', step: 7 },
    { text: 'Use it to pick a leader or assign partitions. Service discovery itself does not need consensus.', step: 8 },
  ],
  steps: [
    {
      short: 'Properties',
      tag: 'setup',
      title: 'Consensus, formalized',
      body: [
        'Several customers race for the last seat or the same username. A <span class="term">consensus algorithm</span> decides which proposal wins. Nodes <b>propose</b> values. The algorithm <b>decides</b> one.',
        '<b>Uniform agreement</b>: no two nodes decide differently. <b>Integrity</b>: no node decides twice. <b>Validity</b>: the decided value was proposed by some node. <b>Termination</b>: every node that has not crashed eventually decides.',
        'Agreement, integrity, and validity are safety. Termination is liveness. A dictator satisfies safety, then stalls forever if it crashes.',
        '2PC\'s coordinator is that dictator. In this model a crash is permanent: the node does not come back. Waiting for it does not count, so 2PC fails termination.',
        'Atomic commit is not literally this formal problem: plain consensus may decide <i>any</i> proposed value, but atomic commit must decide abort the instant one participant votes no, and may decide commit only if every participant agreed. The two problems can still be converted into each other, so 2PC is a consensus algorithm in spirit, just one that never fixes termination.',
      ],
      metrics: { quorum: '?', epoch: '?' },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: 'Four properties', cells: [
            { t: 'Agreement — no two decide differently', tone: 'blue' },
            { t: 'Integrity — no double deciding', tone: 'teal' },
            { t: 'Validity — decided value was proposed', tone: 'green' },
            { t: 'Termination — a live node eventually decides', tone: 'amber', mark: 'hit' },
          ] },
        },
      },
    },
    {
      short: 'Majority',
      tag: 'insight',
      title: 'Termination needs a majority alive',
      body: [
        'Most implementations keep agreement, integrity, and validity even if a majority fails or the network is badly broken. A large outage can stop progress. It cannot make the algorithm decide an invalid value.',
        'Termination needs a majority of nodes up and reachable. Three nodes tolerate one failure. Five tolerate two.',
        'Most algorithms assume no <span class="term">Byzantine faults</span>: a node does not lie or contradict itself. Byzantine consensus exists if fewer than one third of the nodes are faulty. It is rarely used.',
      ],
      metrics: { quorum: '3 of 5' },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 4, ch: 2.2, gap: 0.3, label: '5 nodes, tolerate 2 failures', cells: [
            { t: '✓', tone: 'green' }, { t: '✓', tone: 'green' }, { t: '✓', tone: 'green' }, { t: '✕', tone: 'red', mark: 'dead' }, { t: '✕', tone: 'red', mark: 'dead' },
          ] },
        },
        notes: [{ x: 0, y: 7, w: 18, text: '3 of 5 is still a majority — progress continues.' }],
      },
    },
    {
      short: 'Algorithms',
      tag: 'technique',
      title: 'VSR, Paxos, Raft, Zab',
      body: [
        'The best-known algorithms are <span class="term">Viewstamped Replication (VSR)</span>, <span class="term">Paxos</span>, <span class="term">Raft</span>, and <span class="term">Zab</span>. The ideas overlap. The details differ. Implementing one yourself is hard. Avoid it.',
        'Most of them decide a sequence, not one value. That is <span class="term">total order broadcast</span>: each round delivers one message.',
        'Agreement: same messages, same order, everywhere. Integrity: no duplicates. Validity: the message was proposed, not invented. Termination: messages are not lost.',
        'VSR, Raft, and Zab run that broadcast directly. One value at a time is slower. In Paxos that optimization is Multi-Paxos.',
      ],
      metrics: { quorum: '3 of 5' },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 8, ch: 2.2, gap: 0.3, label: 'Well-known algorithms', cells: [{ t: 'VSR' }, { t: 'Paxos' }, { t: 'Raft' }, { t: 'Zab' }] },
        },
        notes: [{ x: 0, y: 6.5, w: 24, text: 'All effectively implement total order broadcast, not one-shot consensus.' }],
      },
    },
    {
      short: 'Chicken-egg',
      tag: 'problem',
      title: 'To elect a leader, don\'t we need a leader?',
      body: [
        'Single-leader replication orders writes. That looks like total order broadcast. The difference is how the leader is chosen.',
        'A human-picked leader is the dictator form of consensus. It works until that node dies. Then a person must step in, so termination fails.',
        'Automatic failover is closer, and it can elect two leaders. Stopping that split brain is itself consensus. The algorithms seem to need a leader in order to elect a leader.',
      ],
      metrics: { quorum: '?', epoch: '?' },
      scene: {
        nodes: {
          a: { kind: 'server', x: 0, y: 6, label: 'Need a leader', icon: 'Crown', tone: 'amber' },
          b: { kind: 'server', x: 20, y: 6, label: 'Need consensus', icon: 'Vote', tone: 'violet' },
        },
        links: { ab: { from: 'a', to: 'b', curve: 0.3 }, ba: { from: 'b', to: 'a', curve: 0.3 } },
      },
    },
    {
      short: 'Epochs',
      tag: 'solution',
      title: 'Epoch numbering and quorums break the loop',
      body: [
        'These protocols use a leader, and they <b>do not promise it is the only one</b>. Inside one <span class="term">epoch</span> the leader is unique. Paxos calls the epoch a ballot, VSR a view, Raft a term. If the leader seems dead, an election increments the epoch. The higher epoch wins.',
        'Before a leader decides, it checks that no higher epoch exists. It asks for a <b>quorum vote</b>. A node votes yes only if it knows of no higher epoch.',
        'Election also needs a majority. If a newer election happened, at least one voter on this proposal has seen it. A majority yes means this leader still holds the epoch.',
        'The vote looks like 2PC prepare. Consensus needs a majority, not every node, and it recovers after a new leader is chosen.',
      ],
      metrics: { quorum: '3 of 5', epoch: '1 → 2' },
      good: ['epoch'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [L('a', 'Node A'), L('b', 'Node B')],
          items: [
            { op: 'epoch 1 leader', lane: 'a', t: 1 },
            { msg: 'vote request', lane: 'a', to: 'b', t: 1.6, t2: 2.8, tone: 'blue' },
            { mark: 'A suspected dead', t: 4.5, tone: 'red' },
            { op: 'epoch 2 leader', lane: 'b', t: 5.5, tone: 'violet' },
            { msg: 'higher epoch wins', lane: 'b', to: 'a', t: 6, t2: 7.4, tone: 'violet' },
          ],
        },
      },
    },
    {
      short: 'Limitations',
      tag: 'tradeoff',
      title: 'Limitations of consensus',
      body: [
        'Voting before a decision is synchronous replication. Many databases replicate asynchronously instead, and accept that failover can lose committed writes.',
        'Consensus always needs a strict majority. Three nodes tolerate one failure. Five tolerate two.',
        'If a network cut separates nodes, only the side that still has a majority makes progress. The rest is blocked.',
        'Most algorithms assume a fixed set of voters. Dynamic membership exists, and it is much less well understood.',
        'Failure detection uses timeouts. With variable delay, a node can call a healthy leader dead. Elections then crowd out useful work.',
        'Raft has a known edge case. If one link stays unreliable and the rest of the network is fine, leadership bounces between two nodes, or the leader is forced to resign again and again.',
        'The system then effectively never makes progress. Other consensus algorithms have similar problems.',
      ],
      metrics: { quorum: '2 of 3', epoch: 2 },
      bad: ['quorum'],
      compare: {
        head: ['Limitation', 'Consequence'],
        rows: [['Synchronous voting', 'Slower than async replication'], ['Needs strict majority', 'Minority partition blocks entirely'], ['Fixed membership (usually)', 'Hard to add/remove nodes live'], ['Timeout-based detection', 'Flaky networks cause thrashing elections']],
      },
      scene: {
        zones: [{ x: -1, y: -1, w: 26, h: 14, label: 'Minority partition', tone: 'red' }],
        nodes: {
          a: { kind: 'server', x: 2, y: 2, label: 'Node A', icon: 'Crown', tone: 'amber' },
          b: { kind: 'server', x: 2, y: 10, label: 'Node B' },
          c: { kind: 'server', x: 24, y: 6, label: 'Node C', state: 'dim', tags: [{ text: 'cut off, blocked', tone: 'red' }] },
        },
        links: { ab: { from: 'a', to: 'b' }, ac: { from: 'a', to: 'c', broken: true } },
      },
    },
    {
      short: 'ZooKeeper',
      tag: 'case',
      title: 'What ZooKeeper and etcd actually offer',
      body: [
        'ZooKeeper and etcd are small key-value stores. The data is meant to fit in memory, and they still write it to disk. Do not put the whole dataset there.',
        'They follow Google\'s Chubby lock service. They replicate with total order broadcast.',
        'Linearizable compare-and-set is usually a <span class="term">lease</span> that expires. Each operation gets a monotonic <code>zxid</code> and a <code>cversion</code>. That number is a <span class="term">fencing token</span>.',
        'Sessions and heartbeats detect failure. <span class="term">Ephemeral nodes</span> are deleted when a session times out. Watches tell a client about a change, so it does not poll.',
        'Only the atomic operations need consensus. The combination is what makes the service useful.',
      ],
      metrics: { quorum: '3 or 5 nodes', epoch: 2 },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 26, ch: 2.4, gap: 0.5, label: 'ZooKeeper / etcd features', cells: [
            { t: 'Linearizable atomic ops (locks, leases)', tone: 'violet' },
            { t: 'Total ordering → fencing tokens (zxid)', tone: 'blue' },
            { t: 'Failure detection (sessions, ephemeral nodes)', tone: 'teal' },
            { t: 'Event notifications (watches)', tone: 'green' },
          ] },
        },
      },
    },
    {
      short: 'Work & discovery',
      tag: 'technique',
      title: 'Allocating work and finding services',
      body: [
        'Several processes need exactly one leader, with automatic takeover. Databases and job schedulers both do this. A partitioned resource is assigned the same way, and rebalanced as nodes join or leave. Atomic ops, ephemeral nodes, and watches do the work. Apache Curator wraps those recipes.',
        'ZooKeeper usually runs on 3 or 5 nodes and votes among them. Clients can number in the thousands. It stores slow facts, such as which node leads partition 7, not state that changes thousands of times a second.',
        '<span class="term">Service discovery</span> finds which IP serves a name. It does not require consensus. DNS is cached and not linearizable. A slightly stale answer is usually fine. Availability matters more than freshness.',
        'Leader election does need consensus. If the cluster already knows the leader, it can publish that too. Read-only caching replicas follow the log, do not vote, and serve reads that need not be linearizable.',
      ],
      metrics: { quorum: '3–5 nodes', epoch: 2 },
      scene: {
        nodes: {
          zk: { kind: 'coord', x: 0, y: 5, label: 'ZK/etcd (3–5 nodes)', tone: 'violet', size: 'lg' },
          w1: { kind: 'worker', x: 18, y: 0, label: 'Worker 1', sub: 'partition 3' },
          w2: { kind: 'worker', x: 18, y: 10, label: 'Worker 2', sub: 'partition 7' },
          sd: { kind: 'app', x: 32, y: 5, label: 'Client', sub: 'service discovery' },
        },
        links: { a: { from: 'zk', to: 'w1', label: 'assign' }, b: { from: 'zk', to: 'w2', label: 'assign' }, c: { from: 'sd', to: 'zk', label: 'who is leader?', dash: true } },
        flows: [{ link: 'a', kind: 'event', bounce: true }, { link: 'b', kind: 'event', bounce: true, rate: 0.8 }],
      },
    },
    {
      short: 'Membership',
      tag: 'technique',
      title: 'Membership services',
      body: [
        'A <span class="term">membership service</span> says which nodes are live. The research goes back to the 1980s, including air-traffic control. Unbounded delay means one node cannot reliably detect another\'s failure alone. Failure detection <b>plus consensus</b> lets the cluster agree who is a member.',
        'The agreement is useful even if a live node is sometimes declared dead. The leader can be the lowest-numbered current member. That rule works only if every node shares the same membership.',
      ],
      metrics: { quorum: '2 of 3', epoch: 2 },
      scene: {
        groups: {
          g: { x: 0, y: 2, cw: 5, ch: 2.2, gap: 0.3, label: 'Agreed membership', cells: [{ t: '1 ✓', tone: 'green' }, { t: '2 ✓', tone: 'green' }, { t: '3 ✕', tone: 'red', mark: 'dead' }] },
        },
        notes: [{ x: 0, y: 7, w: 20, text: 'Leader = lowest-numbered agreed-live member (node 1).' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: consensus is everywhere, in disguise',
      body: [
        'Linearizable compare-and-set, atomic commit, total order broadcast, locks and leases, membership, and unique keys all <b>reduce to consensus</b>. Solve one, and you can build the rest.',
        'One leader makes all of these easy, until it fails. Then you wait for it, and you can wait forever. Or a human picks a new leader, which is slow. Or an automatic consensus algorithm picks one. A leader only moves the consensus problem to leadership changes, where it happens less often.',
      ],
      metrics: { quorum: '2 of 3', epoch: 2 },
      compare: {
        head: ['Problem', 'Reduces to consensus because…'],
        rows: [
          ['Linearizable CAS register', 'Must agree on the single current value'],
          ['Atomic commit (2PC)', 'Must agree: commit or abort, for everyone'],
          ['Total order broadcast', 'Must agree on message order'],
          ['Locks / leases', 'Must agree who holds the lock'],
          ['Membership service', 'Must agree who is alive'],
          ['Uniqueness constraint', 'Must agree which conflicting create wins'],
        ],
      },
      quiz: {
        q: 'Why do Paxos, Raft, Zab and VSR use an epoch number instead of just guaranteeing a single unique leader forever?',
        options: [
          'Because a unique-forever leader is impossible to implement at all',
          'Because they only guarantee uniqueness within an epoch, and let a higher epoch always override a lower one once a quorum confirms it — avoiding needing a leader to elect a leader',
          'Because epoch numbers replace the need for a majority vote',
          'Because epoch numbers are only used for logging, not safety',
        ],
        answer: 1,
        explain: 'Guaranteeing one leader forever would need consensus before you have consensus. Instead, each epoch has at most one leader, conflicts are resolved by comparing epoch numbers via quorum votes, and a majority ensures at least one voter has seen the latest election.',
      },
      scene: {
        groups: {
          g: { x: 0, y: 2, dir: 'col', cw: 28, ch: 2.4, gap: 0.5, label: 'Three ways to survive a leader failing', cells: [
            { t: 'Wait for recovery — blocks forever if it never returns', tone: 'red' },
            { t: 'Manual failover — human decides, slow but simple', tone: 'amber' },
            { t: 'Automatic consensus — fast, fault-tolerant', tone: 'green', mark: 'hit' },
          ] },
        },
      },
    },
  ],
};
