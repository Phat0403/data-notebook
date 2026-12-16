// Chapter 9 · Fault-tolerant consensus, membership and coordination services (pp. 354–365)
const L = (id, label, kind = 'client', tone) => ({ id, label, kind, ...(tone ? { tone } : {}) });

export default {
  id: 'c9-consensus',
  chapter: 9,
  order: 9,
  title: 'Fault-Tolerant Consensus and Coordination Services',
  summary: 'Agreement, integrity, validity, termination — and why ZooKeeper-style services exist to outsource this hard problem.',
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
    { text: 'The four formal properties of consensus: agreement, integrity, validity, termination', step: 1 },
    { text: 'Real algorithms (VSR, Paxos, Raft, Zab) implement total order broadcast directly', step: 3 },
    { text: 'Breaking the leader-election chicken-and-egg with epoch numbers and quorums', step: 5 },
    { text: 'Limitations: majorities, fixed membership, timeout sensitivity', step: 6 },
    { text: 'What ZooKeeper/etcd give you beyond consensus: locks, fencing tokens, failure detection, watches', step: 7 },
    { text: 'Using it for work allocation, service discovery and membership', step: 8 },
  ],
  steps: [
    {
      short: 'Properties',
      tag: 'setup',
      title: 'Consensus, formalized',
      body: [
        'Several customers race for the last airline seat, the same theater seat, or the same username: a <span class="term">consensus algorithm</span> decides which proposal wins. Formally, nodes <b>propose</b> values and the algorithm <b>decides</b> one, satisfying: <b>uniform agreement</b> (no two nodes decide differently), <b>integrity</b> (no node decides twice), <b>validity</b> (the decided value was actually proposed by someone), and <b>termination</b> (every non-crashed node eventually decides).',
        'Termination is the fault-tolerance property — a dictator node satisfies the first three trivially, but if it fails, the system stalls forever: not fault-tolerant, exactly what happened to 2PC\'s coordinator.',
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
        'Safety properties (agreement, integrity, validity) can always be guaranteed, even through a severe outage — a large failure can stop the system making progress, but it can\'t make it decide something invalid.',
        'Any consensus algorithm provably requires a <b>majority</b> of nodes functioning to guarantee termination: 3 nodes tolerate 1 failure, 5 tolerate 2. Most algorithms also assume no <span class="term">Byzantine faults</span> (nodes lying or sending contradictory messages) — Byzantine-tolerant consensus is possible below one-third faulty nodes, but it is rarely used in practice.',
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
        'The best-known fault-tolerant consensus algorithms are <span class="term">Viewstamped Replication (VSR)</span>, <span class="term">Paxos</span>, <span class="term">Raft</span>, and <span class="term">Zab</span>. They share high-level ideas but differ in detail — implementing one yourself is hard and best avoided.',
        'Most of them don\'t literally decide a single value once; instead they decide on a <b>sequence</b> of values, making them <b>total order broadcast</b> algorithms: each round of consensus corresponds to delivering one message. Agreement ⇒ same messages, same order everywhere; integrity ⇒ no duplicates; validity ⇒ no corrupted/fabricated messages; termination ⇒ no messages lost. VSR, Raft and Zab implement total order broadcast directly (more efficient than one-value-at-a-time); Paxos calls this optimization Multi-Paxos.',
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
        'Single-leader replication already orders writes — isn\'t that total order broadcast already? The catch is <b>how the leader is chosen</b>. A manually configured leader is a "dictatorial" consensus — it works, but fails termination since a human must intervene if it dies.',
        'Automatic failover gets closer to fault-tolerant total order broadcast — but risks split brain, which itself needs consensus to prevent. So: to elect a leader we seem to need consensus, and consensus-as-TOB seems to need a leader. How do these algorithms escape that loop?',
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
        'The trick: these protocols use a leader internally, but <b>don\'t guarantee it\'s unique</b> — only that within each <span class="term">epoch number</span> (ballot number in Paxos, view number in VSR, term number in Raft) the leader is unique. Whenever the current leader seems dead, a new election increments the epoch; a higher epoch always wins over a lower one.',
        'Before deciding anything, a leader must check no higher-epoch leader exists — using a <b>quorum vote</b>: a node votes for a proposal only if it knows of no higher epoch. Since both leader election and every decision need a majority, at least one voting node will have witnessed any more-recent election, so a majority-approved decision is provably safe. This resembles 2PC\'s prepare phase, but a consensus algorithm needs only a <b>majority</b>, not every participant, and defines an explicit recovery process after a leader change.',
      ],
      metrics: { quorum: '3 of 5', epoch: '1 → 2' },
      good: ['epoch'],
      scene: {
        timeline: {
          w: 36, span: [0, 10],
          lanes: [L('a', 'Node A'), L('b', 'Node B'), L('c', 'Node C')],
          items: [
            { op: 'epoch 1 leader', lane: 'a', t: 1 },
            { msg: 'vote request', lane: 'a', to: 'b', t: 1.6, t2: 2.8, tone: 'blue' },
            { note: 'also sent to every other node', lane: 'c', t: 1.8 },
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
        'Voting before deciding is a form of <b>synchronous replication</b> — slower than the asynchronous replication many systems choose for performance, accepting some data loss on failover instead. A strict majority is always required: 3 nodes to tolerate 1 failure, 5 for 2; if a network split leaves no majority reachable on either side, that side simply blocks.',
        'Most algorithms assume a <b>fixed node set</b> — dynamic membership extensions exist but are far less well understood. And they rely on <b>timeouts</b> to detect failure: in networks with variable delay, a node can falsely suspect a healthy leader, triggering frequent, costly re-elections. Raft specifically has a known pathological case: one unreliable link can make leadership bounce back and forth forever, stalling all progress even though the rest of the network is fine.',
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
        'ZooKeeper and etcd look like tiny, in-memory key-value stores (though they persist to disk) — not meant for your whole dataset. Modeled after Google\'s Chubby lock service, they bundle total order broadcast with features distributed systems need: <b>linearizable atomic operations</b> (compare-and-set for locks, usually as a self-expiring <span class="term">lease</span>); <b>total ordering</b>, giving every operation a monotonically increasing <code>zxid</code> usable as a <span class="term">fencing token</span>; <b>failure detection</b> via client sessions and heartbeats, with <span class="term">ephemeral nodes</span> deleted automatically when a session times out; and <b>event notifications</b> (watches), so clients learn about changes without polling.',
        'Only the atomic operations truly require consensus — but the <i>combination</i> is what makes these services so broadly useful for coordination.',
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
        'A common pattern: several process instances need exactly one chosen as leader/primary, with automatic takeover on failure — useful for databases and job schedulers alike. Or a partitioned resource must be assigned to nodes, rebalanced as nodes join or leave — done with atomic ops, ephemeral nodes and notifications (libraries like Apache Curator wrap the low-level recipes).',
        'ZooKeeper itself runs on just 3–5 nodes doing majority votes, while "outsourcing" coordination to potentially thousands of application nodes — it holds slow-changing facts ("node X leads partition 7"), not high-frequency application state. For <span class="term">service discovery</span> (finding an IP for a service name), consensus is not actually required — DNS\'s cached, non-linearizable lookups are usually fine, since availability matters more than freshness there. But because leader election already needs consensus, it\'s natural to also publish leader identity through the same system, often via read-only caching replicas that serve non-linearizable reads without voting.',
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
        'ZooKeeper-like systems continue a research line on <span class="term">membership services</span> going back to the 1980s, used in highly reliable systems like air traffic control. Due to unbounded network delay, no node can reliably detect another\'s failure alone — but pairing failure detection <b>with consensus</b> lets the cluster agree on exactly who is currently a live member.',
        'That agreement is genuinely useful even if occasionally a live node is wrongly declared dead: for example, choosing a leader can be as simple as "the lowest-numbered current member" — which only makes sense if every node shares the same view of the membership.',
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
        'A striking fact closes the chapter: linearizable compare-and-set, atomic transaction commit, total order broadcast, locks/leases, membership services, and uniqueness constraints are all <b>reducible to consensus</b> — solve one and you can build the rest.',
        'A single leader makes all of these easy, until it fails. Then you have three choices: wait for it (blocks forever if it never returns), fail over manually (consensus by human "act of God", slow), or run an automatic, proven consensus algorithm. Having a leader only "kicks the can down the road" — consensus is still needed, just less often, for leadership itself.',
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
