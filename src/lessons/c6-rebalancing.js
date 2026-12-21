// Chapter 6 · Rebalancing partitions: strategies and automatic vs. manual (pp. 201–205, Figure 6-6)
const before4 = {
  n0: { x: 0, y: 0, label: 'Node 0', dir: 'row', cw: 5, cells: ['p0', 'p4', 'p8', 'p12', 'p16'] },
  n1: { x: 0, y: 5, label: 'Node 1', dir: 'row', cw: 5, cells: ['p1', 'p5', 'p9', 'p13', 'p17'] },
  n2: { x: 0, y: 10, label: 'Node 2', dir: 'row', cw: 5, cells: ['p2', 'p6', 'p10', 'p14', 'p18'] },
  n3: { x: 0, y: 15, label: 'Node 3', dir: 'row', cw: 5, cells: ['p3', 'p7', 'p11', 'p15', 'p19'] },
};
const after5 = {
  n0: { x: 0, y: 0, label: 'Node 0', dir: 'row', cw: 5, cells: ['p0', 'p8', 'p12', 'p16'] },
  n1: { x: 0, y: 5, label: 'Node 1', dir: 'row', cw: 5, cells: ['p1', 'p5', 'p13', 'p17'] },
  n2: { x: 0, y: 10, label: 'Node 2', dir: 'row', cw: 5, cells: ['p2', 'p6', 'p10', 'p18'] },
  n3: { x: 0, y: 15, label: 'Node 3', dir: 'row', cw: 5, cells: ['p3', 'p7', 'p11', 'p15'] },
  n4: { x: 0, y: 20, label: 'Node 4 (new)', dir: 'row', cw: 5, cells: [{ t: 'p4', mark: 'new' }, { t: 'p9', mark: 'new' }, { t: 'p14', mark: 'new' }, { t: 'p19', mark: 'new' }] },
};

export default {
  id: 'c6-rebalancing',
  chapter: 6,
  order: 4,
  title: 'Rebalancing Partitions',
  summary: 'When nodes are added, removed, or fail, data must move — but a good strategy moves as little as possible.',
  minutes: 14,
  level: 'intermediate',
  pages: '201–205',
  covers: ['Strategies for rebalancing', 'Operations: automatic or manual rebalancing'],
  legend: ['write', 'repl'],
  metrics: [
    { id: 'moved', label: 'Data moved', icon: 'ArrowRight' },
    { id: 'avail', label: 'Reads/writes', icon: 'Check' },
    { id: 'ops', label: 'Nodes', icon: 'Server' },
  ],
  goals: [
    { text: 'Rebalancing requirements: fair load, stay available, move little', step: 1 },
    { text: 'Hash mod N: why most keys move', step: 2 },
    { text: 'Fixed number of partitions: Figure 6-6', step: 3 },
    { text: 'Dynamic partitioning for key-range databases', step: 5 },
    { text: 'Automatic vs. manual: the cascading-failure risk', step: 8 },
  ],
  steps: [
    {
      short: 'Why move',
      tag: 'setup',
      title: 'Rebalancing: the process of moving data',
      body: [
        'The cluster changes: more throughput needs more CPUs, more data needs more disks and RAM, or a failed machine must be replaced. Any of those moves data between nodes. That move is <span class="term">rebalancing</span>.',
        'Three things are expected, for any partitioning scheme. Afterward, storage and request load should be shared fairly, and during the move the database should keep accepting reads and writes. Do not move more data than necessary, or the network overloads.',
      ],
      metrics: { moved: null, avail: 'ok', ops: 3 },
      scene: {
        nodes: {
          a: { kind: 'db', x: 0, y: 6, label: 'Node A', load: 0.9 },
          b: { kind: 'db', x: 14, y: 6, label: 'Node B', load: 0.9 },
          c: { kind: 'server', x: 28, y: 6, label: 'New node', sub: 'added', state: 'dim', load: 0 },
        },
        links: { m1: { from: 'a', to: 'c', dash: true }, m2: { from: 'b', to: 'c', dash: true } },
        flows: [{ link: 'm1', kind: 'repl' }, { link: 'm2', kind: 'repl' }],
      },
    },
    {
      short: 'hash mod N',
      tag: 'problem',
      title: 'How not to do it: hash mod N',
      body: [
        'Hash partitioning already gives each partition a range of hashes, as in Figure 6-3. It is tempting to skip the ranges and use <code>hash(key) mod N</code>. With 10 nodes, that is a node number from 0 to 9.',
        'If N changes, most keys move. The book’s example is hash 123456: node 6 when N is 10 (123456 mod 10 = 6), node 3 when N is 11, and node 0 when N is 12.',
        'Rebalancing is then excessively expensive. What we need is a scheme that does not move more data than necessary.',
      ],
      callout: { kind: 'warn', text: 'The node number depends on N. Change N, and the same key is a different node.' },
      metrics: { moved: null, avail: 'ok', ops: null },
      scene: {
        nodes: {
          k: { kind: 'doc', x: 14, y: 0, label: 'key', sub: 'hash=123456', icon: 'Hash' },
        },
        groups: {
          n10: { x: 0, y: 6, label: 'N=10 → node 6', dir: 'row', cw: 4, cells: ['0', '1', '…', { t: '6', mark: 'hit' }, '…', '9'] },
          n11: { x: 0, y: 10, label: 'N=11 → node 3', dir: 'row', cw: 4, cells: ['0', '1', '2', { t: '3', mark: 'new' }, '…', '10'] },
          n12: { x: 0, y: 14, label: 'N=12 → node 0', dir: 'row', cw: 4, cells: [{ t: '0', mark: 'new' }, '1', '…', '11'] },
        },
        links: {
          a: { from: 'k', to: 'n10.3' },
          b: { from: 'k', to: 'n11.3', dash: true },
          c: { from: 'k', to: 'n12.0', dash: true },
        },
        flows: [{ link: 'a', kind: 'write' }],
      },
    },
    {
      short: 'Fixed count',
      tag: 'solution',
      title: 'Fixed number of partitions (Figure 6-6)',
      body: [
        'Create many more partitions than nodes, and give each node several partitions. A cluster of 10 nodes might start with 1,000 partitions, about 100 on each node.',
        'A new node steals a few whole partitions from each existing node, until the spread is fair again. Removing a node runs the same process in reverse. Only whole partitions move: the partition count stays fixed, keys stay in the same partition, and only the node assignment changes.',
        'A more powerful machine can be given more partitions, so it takes more of the load. Figure 6-6 has 4 nodes and 20 partitions. A fifth node takes p4, p9, p14, and p19 — 4 of the 20.',
      ],
      metrics: { moved: '4/20', avail: 'ok', ops: 4 },
      good: ['moved'],
      scene: { groups: before4 },
    },
    {
      short: 'After add',
      tag: 'solution',
      title: 'Adding node 4 steals a few partitions',
      body: [
        'Keys do not change partition. p4 was on node 0; after the move it is on node 4, with the same keys inside. The copy takes time, and until it finishes reads and writes still use the old node.',
        'Riak, Cassandra since 1.2, Elasticsearch, Couchbase, and Voldemort rebalance this way. The count is usually fixed at setup. Splitting and merging are possible, but many of these databases skip them because a fixed count is simpler to operate.',
        'That count is also the maximum number of nodes, so it must leave room to grow. Each partition has management overhead, so too many partitions is counterproductive.',
      ],
      metrics: { moved: '4/20', avail: 'ok', ops: 5 },
      scene: { groups: after5 },
    },
    {
      short: 'Dynamic',
      tag: 'technique',
      title: 'Dynamic partitioning for key ranges',
      body: [
        'A fixed partition count fits hashing, because hashes already spread across the whole range. Fixed boundaries are a poor fit for key ranges: guess wrong, and one partition holds everything while the others stay empty. Editing those boundaries by hand is tedious.',
        'HBase and RethinkDB create partitions dynamically. Past a configured size — 10 GB by default on HBase — a partition splits, with about half the data on each side. If deletes shrink it below some threshold, it can merge with a neighbor, like the top of a B-tree.',
        'Each partition still sits on one node, and a node can hold several. After a split, one half can move to another node. HBase copies those files through HDFS.',
      ],
      metrics: { moved: '~half', avail: 'ok', ops: null },
      scene: {
        groups: {
          before: { x: 0, y: 2, label: 'Partition exceeds the configured size', dir: 'row', cw: 16, cells: [{ t: 'A–M', sub: 'over 10 GB', mark: 'hit' }] },
          after: { x: 0, y: 10, label: 'Split, about half on each side', dir: 'row', cw: 14, gap: 0.6, cells: [{ t: 'A–G', sub: 'about half', mark: 'new' }, { t: 'H–M', sub: 'about half', mark: 'new' }] },
        },
        notes: [{ x: 18, y: 6, w: 14, text: 'One half can then move to another node.' }],
      },
    },
    {
      short: 'Pre-split',
      tag: 'insight',
      title: 'Caveat: an empty database starts with one partition',
      body: [
        'The number of partitions adapts to the data volume. A small dataset needs few partitions, so overhead stays small. A huge dataset keeps each partition under a configured maximum.',
        'An empty database has no basis for the boundaries, so it starts as a <b>single partition</b>. Until the first split, one node takes every write and the other nodes sit idle.',
        'HBase and MongoDB let you configure partitions on an empty database (<span class="term">pre-splitting</span>). For key ranges you must already know the key distribution. MongoDB since 2.4 also splits hash partitions dynamically, not only key ranges.',
      ],
      metrics: { moved: 0, avail: '1 node', ops: 3 },
      bad: ['avail'],
      scene: {
        nodes: {
          w: { kind: 'client', x: 0, y: 0, label: 'All writes' },
          n0: { kind: 'db', x: 0, y: 8, label: 'Node 0', sub: 'the only partition', load: 1, state: 'hot' },
          n1: { kind: 'server', x: 14, y: 8, label: 'Node 1', sub: 'idle', state: 'dim', load: 0 },
          n2: { kind: 'server', x: 28, y: 8, label: 'Node 2', sub: 'idle', state: 'dim', load: 0 },
        },
        links: { a: { from: 'w', to: 'n0' } },
        flows: [{ link: 'a', kind: 'write', rate: 3 }],
      },
    },
    {
      short: 'Old Cassandra',
      tag: 'case',
      title: 'Other strategies: Cassandra’s old consistent hashing',
      body: [
        'Before version 1.2, Cassandra used consistent hashing with pseudo-random boundaries, one big hash range per node. Load spread poorly.',
        'Adding a node meant splitting that range and handing about half the data to the new node. That was expensive, and hard to do in the background without hurting queries. Cassandra replaced it with a fixed number of partitions.',
        'A better hash function can avoid those problems. In practice the common models are still hashing with a fixed partition count, or dynamic partitioning by key range when range queries are required.',
      ],
      metrics: { moved: '~half', avail: 'slow', ops: 2 },
      scene: {
        nodes: {
          a: { kind: 'db', x: 0, y: 6, label: 'Node A', sub: 'one big hash range', load: 0.9 },
          b: { kind: 'db', x: 20, y: 6, label: 'Node B (new)', sub: 'receives half', state: 'dim' },
        },
        links: { s: { from: 'a', to: 'b' } },
        flows: [{ link: 's', kind: 'repl', rate: 2 }],
        notes: [{ x: 4, y: 12, w: 24, text: 'The node splits its range and moves about half its data.' }],
      },
    },
    {
      short: 'Auto vs. hand',
      tag: 'tradeoff',
      title: 'Operations: automatic or manual rebalancing?',
      body: [
        'Rebalancing can be fully automatic: the system moves partitions with no administrator. Or it can be fully manual: an administrator sets the assignment, and it changes only when they reconfigure it.',
        'Couchbase, Riak, and Voldemort sit in between. They generate a suggested assignment, and an administrator has to commit it before it takes effect.',
        'Full automation is less day-to-day work, and it can be unpredictable. Rebalancing re-routes requests and moves a lot of data. Done carelessly, it overloads the network or the nodes.',
      ],
      metrics: { moved: 'on commit', avail: 'ok', ops: null },
      scene: {
        nodes: {
          sys: { kind: 'coord', x: 4, y: 4, label: 'System', sub: 'suggests plan' },
          admin: { kind: 'ops', x: 24, y: 4, label: 'Admin', sub: 'commits it' },
        },
        links: { a: { from: 'sys', to: 'admin', label: 'approve?' } },
      },
    },
    {
      short: 'Cascade risk',
      tag: 'tradeoff',
      title: 'Danger: automatic rebalancing + automatic failure detection',
      body: [
        'Automatic rebalancing is dangerous next to automatic failure detection. One node is overloaded and slow to answer. The others decide it is dead, and they move its partitions away.',
        'That extra copying loads the remaining nodes and the network. More nodes can then look dead. The result is a cascading failure.',
        'A human in the loop is slower than full automation. It can prevent that surprise.',
      ],
      callout: { kind: 'warn', text: 'One slow node, plus automatic rebalancing, can overload the rest of the cluster.' },
      metrics: { moved: 'off 1 node', avail: 'risk', ops: 3 },
      bad: ['avail'],
      scene: {
        nodes: {
          slow: { kind: 'db', x: 0, y: 8, label: 'Node (slow)', state: 'hot', load: 0.8 },
          b: { kind: 'db', x: 16, y: 8, label: 'Node B', load: 0.6 },
          c: { kind: 'db', x: 32, y: 8, label: 'Node C', load: 1, state: 'hot', tags: [{ text: 'overloaded', tone: 'red' }] },
        },
        links: { r1: { from: 'slow', to: 'b' }, r2: { from: 'slow', to: 'c' } },
        flows: [{ link: 'r1', kind: 'repl', rate: 2 }, { link: 'r2', kind: 'repl', rate: 3 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: rebalancing strategies',
      body: ['Do not use hash mod N: changing the node count moves most keys. Keep a fixed number of partitions and move whole partitions, or split key ranges when a partition grows too big. Let a person commit the move if automatic failure detection could otherwise start a cascade.'],
      compare: {
        head: ['Strategy', 'Moves', 'Good for'],
        rows: [
          ['hash mod N', 'Most keys whenever N changes', 'Avoid it'],
          ['Fixed number of partitions', 'Whole partitions only; keys stay put', 'Hash partitioning'],
          ['Dynamic partitioning', 'Split past a size limit; merge if too small', 'Key-range partitioning'],
        ],
      },
      quiz: {
        q: 'Why is hash mod N a poor rebalancing strategy?',
        options: ['Changing the node count N reassigns most keys to different nodes', 'It only works with string keys', 'It cannot be combined with replication'],
        answer: 0,
        explain: 'The node is hash(key) mod N, so N is part of the formula. Add or remove one node, and most keys map to a different node. The book’s key 123456 moves from node 6 to node 3 to node 0.',
      },
      metrics: { moved: '4/20', avail: 'ok', ops: 5 },
      scene: { groups: after5 },
    },
  ],
};
