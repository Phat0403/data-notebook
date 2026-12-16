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
    { id: 'moved', label: 'Data moved', icon: 'ArrowRight', unit: '%' },
    { id: 'avail', label: 'Reads/writes', icon: 'Check' },
    { id: 'ops', label: 'Nodes', icon: 'Server' },
  ],
  goals: [
    { text: 'Rebalancing requirements: fair load, stay available, move little', step: 1 },
    { text: 'Hash mod N: why it moves almost everything', step: 2 },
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
        'Over time: throughput grows (add CPUs), data grows (add disks/RAM), or a machine fails (others take over). All of this means moving data between nodes — <span class="term">rebalancing</span>.',
        'Three requirements, whatever scheme is used: after rebalancing, load should be shared <b>fairly</b>; <b>reads and writes keep working</b> while it happens; and it should move <b>no more data than necessary</b>, to avoid saturating the network.',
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
        'It’s tempting to assign <code>key</code> to node <code>hash(key) mod N</code>. The flaw: when <b>N changes</b>, almost every key must move.',
        'Example: <code>hash(key) = 123456</code>. With 10 nodes it’s on node 6 (123456 mod 10). Grow to 11 nodes: it moves to node 3. Grow to 12: it moves to node 0. Adding one node reshuffles almost everything.',
      ],
      callout: { kind: 'warn', text: 'That makes rebalancing excessively expensive — we need a scheme that doesn’t move more than necessary.' },
      metrics: { moved: 90, avail: 'ok', ops: null },
      bad: ['moved'],
      scene: {
        nodes: {
          k: { kind: 'doc', x: 14, y: 0, label: 'key', sub: 'hash=123456', icon: 'Hash' },
        },
        groups: {
          n10: { x: 0, y: 7, label: 'N=10 → node 6', dir: 'row', cw: 4, cells: ['0', '1', '…', { t: '6', mark: 'hit' }, '…', '9'] },
          n11: { x: 0, y: 12, label: 'N=11 → node 3', dir: 'row', cw: 4, cells: ['0', '1', '2', { t: '3', mark: 'new' }, '…', '10'] },
          n12: { x: 0, y: 17, label: 'N=12 → node 0', dir: 'row', cw: 4, cells: [{ t: '0', mark: 'new' }, '1', '…', '11'] },
        },
      },
    },
    {
      short: 'Fixed count',
      tag: 'solution',
      title: 'Fixed number of partitions (Figure 6-6)',
      body: [
        'Create many more partitions than nodes up front — e.g. a 10-node cluster split into <b>1,000 partitions</b>, ~100 per node — and only ever move <b>whole partitions</b> between nodes, never reassign keys to partitions.',
        'Adding a node lets it steal a few partitions from each existing node until things are fair again; removing one reverses the process. You can even give more partitions to more powerful hardware.',
      ],
      metrics: { moved: 20, avail: 'ok', ops: 4 },
      good: ['moved'],
      scene: { groups: before4 },
    },
    {
      short: 'After add',
      tag: 'solution',
      title: 'Adding node 4 steals a few partitions',
      body: [
        'Only entire partitions move — the keys-to-partition mapping never changes. The transfer takes time, so the <b>old assignment</b> keeps serving reads and writes until it completes.',
        'Used by <b>Riak, Cassandra (since 1.2), Elasticsearch, Couchbase, Voldemort</b>. The partition count is usually fixed at setup — splitting/merging is possible but operationally more complex, so it’s the max number of nodes you can grow to, chosen to balance future growth against per-partition overhead.',
      ],
      metrics: { moved: 20, avail: 'ok', ops: 5 },
      scene: { groups: after5 },
    },
    {
      short: 'Dynamic',
      tag: 'technique',
      title: 'Dynamic partitioning for key ranges',
      body: [
        'Fixed partitions suit hash partitioning well. But for <b>key-range</b> partitioning, fixed boundaries are risky: get them wrong and all data piles into one partition while the rest sit empty.',
        'So key-range databases like <b>HBase and RethinkDB</b> split dynamically: when a partition exceeds a configured size (HBase default: <b>10 GB</b>), it splits into two, each getting about half the data. Shrunk partitions can merge with a neighbor — similar to a B-tree’s top level.',
      ],
      metrics: { moved: 15, avail: 'ok', ops: null },
      scene: {
        groups: {
          before: { x: 0, y: 2, label: 'Partition grows past 10 GB', dir: 'row', cw: 14, cells: [{ t: 'A–M', sub: '12 GB', mark: 'hit' }] },
          after: { x: 0, y: 10, label: 'Split in two, ~half each', dir: 'row', cw: 14, gap: 0.6, cells: [{ t: 'A–G', sub: '~6 GB', mark: 'new' }, { t: 'H–M', sub: '~6 GB', mark: 'new' }] },
        },
      },
    },
    {
      short: 'Pre-split',
      tag: 'insight',
      title: 'Caveat: an empty database starts with one partition',
      body: [
        'With no data yet, there’s no basis for choosing boundaries — so an empty key-range store starts as a <b>single partition</b>, and one node takes <b>all</b> writes while the rest sit idle until the first split.',
        '<b>HBase and MongoDB</b> let you configure an initial set of partitions up front (<span class="term">pre-splitting</span>) — but for key ranges, that requires already knowing roughly what the key distribution will look like. Note: dynamic partitioning works for hash-partitioned data too — MongoDB (since 2.4) splits dynamically either way.',
      ],
      metrics: { moved: null, avail: 'risk', ops: 3 },
      bad: ['avail'],
      scene: {
        nodes: {
          n0: { kind: 'db', x: 0, y: 6, label: 'Node 0', sub: 'the only partition', load: 1, state: 'hot' },
          n1: { kind: 'server', x: 14, y: 6, label: 'Node 1', sub: 'idle', state: 'dim', load: 0 },
          n2: { kind: 'server', x: 28, y: 6, label: 'Node 2', sub: 'idle', state: 'dim', load: 0 },
        },
      },
    },
    {
      short: 'Old Cassandra',
      tag: 'case',
      title: 'Other strategies: Cassandra’s old consistent hashing',
      body: [
        'Before version 1.2, Cassandra used consistent hashing with pseudo-random boundaries and <b>one big partition per node</b>. Growing the cluster meant an existing node splitting its range to hand half to a new node — expensive, and hard to do without hurting query performance.',
        'Cassandra switched to the fixed-number-of-partitions approach. In practice the most widely used models remain: <b>hashing with a fixed partition count</b>, or <b>dynamic key-range partitioning</b> when range queries are needed.',
      ],
      metrics: { moved: 50, avail: 'risk', ops: 2 },
      scene: {
        nodes: {
          a: { kind: 'db', x: 0, y: 6, label: 'Node A', sub: 'splits its range', load: 0.9 },
          b: { kind: 'db', x: 20, y: 6, label: 'Node B (new)', sub: 'gets half', state: 'dim' },
        },
        links: { s: { from: 'a', to: 'b' } },
        flows: [{ link: 's', kind: 'repl', rate: 2 }],
      },
    },
    {
      short: 'Auto vs. hand',
      tag: 'tradeoff',
      title: 'Operations: automatic or manual rebalancing?',
      body: [
        'A gradient: fully <b>automatic</b> (the system decides and moves data with no human) to fully <b>manual</b> (an admin explicitly reconfigures assignment). <b>Couchbase, Riak and Voldemort</b> sit in between: they generate a suggested plan but require an admin to commit it.',
        'Full automation is convenient day-to-day, but rebalancing is expensive — re-routing requests and moving lots of data — and if mistimed can overload the network or nodes.',
      ],
      metrics: { moved: null, avail: 'ok', ops: null },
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
        'A node is temporarily slow; peers conclude it’s dead and auto-rebalance load away from it. That adds load to the <b>remaining</b> nodes and the network, potentially overloading more nodes — a <b>cascading failure</b>.',
        'For that reason, keeping a <b>human in the loop</b> for rebalancing is often safer, even though it is slower than full automation.',
      ],
      callout: { kind: 'warn', text: 'Fully automatic rebalancing can turn one slow node into a cluster-wide outage.' },
      metrics: { moved: null, avail: 'risk', ops: 3 },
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
      body: ['Move whole partitions, not individual keys. Fixed partition counts suit hashing; dynamic splitting suits key ranges. Keep a human in the loop to avoid cascading failures.'],
      compare: {
        head: ['Strategy', 'Moves', 'Good for'],
        rows: [
          ['hash mod N', 'Most keys on every resize', 'Nothing — avoid it'],
          ['Fixed # partitions', 'Whole partitions only', 'Hash partitioning'],
          ['Dynamic partitioning', 'Splits/merges by size', 'Key-range partitioning'],
        ],
      },
      quiz: {
        q: 'Why is hash mod N a poor rebalancing strategy?',
        options: ['Changing the node count N reassigns most keys to different nodes', 'It only works with string keys', 'It cannot be combined with replication'],
        answer: 0,
        explain: 'Because mod N depends on N itself, adding or removing even one node changes the mapping for almost every key, forcing a huge, unnecessary data transfer.',
      },
      metrics: { moved: 20, avail: 'ok', ops: 5 },
      scene: { groups: after5 },
    },
  ],
};
