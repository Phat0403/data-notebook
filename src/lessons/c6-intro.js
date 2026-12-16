// Chapter 6 · Partitioning: intro, terminology, partitioning + replication (pp. 191–193, Figure 6-1)
const P = (n, role) => ({ t: `P${n} ${role}`, tone: role === 'leader' ? 'violet' : 'gray' });

const fig61 = {
  n1: { x: 0, y: 0, label: 'Node 1', dir: 'col', cw: 6, cells: [P(1, 'leader'), P(2, 'follower'), P(3, 'follower')] },
  n2: { x: 12, y: 0, label: 'Node 2', dir: 'col', cw: 6, cells: [P(2, 'follower'), P(3, 'leader'), P(4, 'follower')] },
  n3: { x: 0, y: 10, label: 'Node 3', dir: 'col', cw: 6, cells: [P(1, 'follower'), P(2, 'leader'), P(4, 'follower')] },
  n4: { x: 12, y: 10, label: 'Node 4', dir: 'col', cw: 6, cells: [P(1, 'follower'), P(3, 'follower'), P(4, 'leader')] },
};

export default {
  id: 'c6-intro',
  chapter: 6,
  order: 1,
  title: 'Why Partition, and How It Meets Replication',
  summary: 'Split a dataset too big for one machine into partitions, each a small database, then replicate every partition.',
  minutes: 10,
  level: 'beginner',
  pages: '191–193',
  covers: ['Partitioning and replication'],
  legend: ['write', 'repl', 'req'],
  metrics: [
    { id: 'parts', label: 'Partitions', icon: 'Boxes' },
    { id: 'nodes', label: 'Nodes', icon: 'Server' },
    { id: 'copies', label: 'Copies per record', icon: 'Copy' },
  ],
  goals: [
    { text: 'Shard, region, tablet, vnode, vBucket: all names for a partition', step: 2 },
    { text: 'Why partition: scalability on shared-nothing nodes', step: 3 },
    { text: 'Each record lives in exactly one partition, but on several nodes', step: 5 },
    { text: 'Each node leads some partitions and follows others (Figure 6-1)', step: 6 },
    { text: 'Skew and hot spots: what partitioning tries to avoid', step: 7 },
  ],
  steps: [
    {
      short: 'Beyond copies',
      tag: 'problem',
      title: 'Replication alone is not enough',
      body: [
        'Chapter 5 kept <b>copies of the same data</b> on several nodes. Every replica still holds the whole dataset.',
        'For very large datasets or very high query throughput, we must also <b>break the data up</b> into pieces called <span class="term">partitions</span>.',
      ],
      callout: { kind: 'warn', text: 'Not to be confused with network partitions (netsplits), a kind of fault covered in Chapter 8. Here, partitioning means deliberately splitting a database into smaller ones.' },
      metrics: { parts: 1, nodes: 3, copies: 3 },
      scene: {
        nodes: {
          a: { kind: 'db', x: 0, y: 5, label: 'Replica 1', sub: 'all data', load: 0.95, state: 'hot' },
          b: { kind: 'db', x: 12, y: 5, label: 'Replica 2', sub: 'all data', load: 0.95, state: 'hot' },
          c: { kind: 'db', x: 24, y: 5, label: 'Replica 3', sub: 'all data', load: 0.95, state: 'hot' },
        },
        links: { ab: { from: 'a', to: 'b' }, bc: { from: 'b', to: 'c' } },
        flows: [{ link: 'ab', kind: 'repl', rate: 1 }, { link: 'bc', kind: 'repl', rate: 1 }],
        notes: [{ x: 4, y: 11, w: 18, text: 'Every replica must store and serve the whole dataset.', tone: 'red' }],
      },
    },
    {
      short: 'Many names',
      tag: 'setup',
      title: 'Terminological confusion',
      body: [
        'Every system has its own word for a partition. They all mean the same thing: a piece of the dataset.',
        'The book sticks with <b>partition</b>, the most established term.',
      ],
      compare: {
        head: ['System', 'Name for a partition'],
        rows: [
          ['MongoDB, Elasticsearch, SolrCloud', '<span class="term">Shard</span>'],
          ['HBase', '<span class="term">Region</span>'],
          ['BigTable', '<span class="term">Tablet</span>'],
          ['Cassandra, Riak', '<span class="term">Vnode</span>'],
          ['Couchbase', '<span class="term">vBucket</span>'],
        ],
      },
      metrics: { parts: 4, nodes: null, copies: null },
      scene: {
        nodes: {
          p: { kind: 'db', x: 14, y: 8, label: 'Partition', size: 'lg', icon: 'Box' },
          s: { kind: 'doc', x: 0, y: 1, label: 'shard', sub: 'MongoDB, ES, Solr' },
          r: { kind: 'table', x: 28, y: 1, label: 'region', sub: 'HBase' },
          t: { kind: 'table', x: 0, y: 15, label: 'tablet', sub: 'BigTable' },
          v: { kind: 'server', x: 28, y: 15, label: 'vnode', sub: 'Cassandra, Riak' },
          vb: { kind: 'cache', x: 14, y: 1, label: 'vBucket', sub: 'Couchbase' },
        },
        links: {
          a: { from: 's', to: 'p', dash: true }, b: { from: 'r', to: 'p', dash: true }, c: { from: 't', to: 'p', dash: true },
          d: { from: 'v', to: 'p', dash: true }, e: { from: 'vb', to: 'p', dash: true },
        },
      },
    },
    {
      short: 'Why partition',
      tag: 'solution',
      title: 'Partitioning buys scalability',
      body: [
        'Each record (row, document) belongs to <b>exactly one</b> partition, and each partition is effectively a small database of its own.',
        'Partitions can sit on different nodes of a <span class="term">shared-nothing</span> cluster, so data spreads across many disks and query load across many processors. Single-partition queries run independently on each node, so throughput grows with nodes.',
      ],
      callout: { kind: 'tip', text: 'Large, complex queries can also be parallelized across nodes, but that is significantly harder (see the last lesson).' },
      metrics: { parts: 3, nodes: 3, copies: 1 },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Queries' },
          a: { kind: 'db', x: 0, y: 10, label: 'Node A', sub: 'partition 0', load: 0.35 },
          b: { kind: 'db', x: 14, y: 10, label: 'Node B', sub: 'partition 1', load: 0.35 },
          d: { kind: 'db', x: 28, y: 10, label: 'Node C', sub: 'partition 2', load: 0.35 },
        },
        links: { ca: { from: 'c', to: 'a' }, cb: { from: 'c', to: 'b' }, cd: { from: 'c', to: 'd' } },
        flows: [{ link: 'ca', kind: 'req', rate: 1 }, { link: 'cb', kind: 'req', rate: 1 }, { link: 'cd', kind: 'req', rate: 1 }],
      },
    },
    {
      short: 'History',
      tag: 'insight',
      title: 'An old idea, rediscovered',
      body: [
        'Partitioned databases were pioneered in the 1980s by <b>Teradata</b> and <b>Tandem NonStop SQL</b>, then rediscovered by NoSQL databases and Hadoop-based data warehouses.',
        'Some systems serve transactional workloads, others analytics. That changes how they are tuned, but the fundamentals of partitioning are the same for both.',
      ],
      metrics: { parts: null, nodes: null, copies: null },
      scene: {
        nodes: {
          t: { kind: 'server', x: 0, y: 4, label: '1980s', sub: 'Teradata, Tandem' },
          n: { kind: 'db', x: 14, y: 4, label: 'NoSQL', sub: 'key-value, document' },
          h: { kind: 'batch', x: 28, y: 4, label: 'Hadoop DW', sub: 'analytics' },
        },
        links: { a: { from: 't', to: 'n', dash: true }, b: { from: 'n', to: 'h', dash: true } },
        notes: [{ x: 4, y: 10, w: 22, text: 'Roadmap: partitioning schemes → secondary indexes → rebalancing → request routing and query execution.' }],
      },
    },
    {
      short: 'Plus replicas',
      tag: 'technique',
      title: 'Partitioning is combined with replication',
      body: [
        'Usually, copies of every partition are stored on several nodes for fault tolerance. A record belongs to one partition, yet may be stored on several different nodes.',
        'A node may also hold more than one partition.',
      ],
      metrics: { parts: 4, nodes: 4, copies: 3 },
      scene: {
        groups: {
          n1: { ...fig61.n1, cells: [P(1, 'leader'), { t: '…', tone: 'paper' }, { t: '…', tone: 'paper' }] },
          n2: { ...fig61.n2, cells: [{ t: '…', tone: 'paper' }, { t: '…', tone: 'paper' }, { t: '…', tone: 'paper' }] },
          n3: { ...fig61.n3, cells: [{ ...P(1, 'follower'), mark: 'new' }, { t: '…', tone: 'paper' }, { t: '…', tone: 'paper' }] },
          n4: { ...fig61.n4, cells: [{ ...P(1, 'follower'), mark: 'new' }, { t: '…', tone: 'paper' }, { t: '…', tone: 'paper' }] },
        },
        links: { a: { from: 'n1.0', to: 'n3.0' }, b: { from: 'n1.0', to: 'n4.0', curve: 0.15 } },
        flows: [{ link: 'a', kind: 'repl', rate: 1 }, { link: 'b', kind: 'repl', rate: 1 }],
        notes: [{ x: 22, y: 6, w: 12, text: 'Partition 1: one leader, two followers on other nodes.' }],
      },
    },
    {
      short: 'Figure 6-1',
      tag: 'solution',
      title: 'Every node leads some partitions and follows others',
      body: [
        'With leader-based replication, each partition’s leader is assigned to one node and its followers to others. A write to partition 4 goes to Node 4, which streams it to the followers on Nodes 2 and 3.',
        'Everything from Chapter 5 applies equally to replicating partitions. The partitioning scheme is mostly independent of the replication scheme, so the rest of the chapter ignores replication.',
      ],
      metrics: { parts: 4, nodes: 4, copies: 3 },
      scene: {
        nodes: { w: { kind: 'client', x: 28, y: 17, label: 'Write P4' } },
        groups: fig61,
        links: {
          w: { from: 'w', to: 'n4.2' },
          r1: { from: 'n4.2', to: 'n2.2', curve: -0.2 },
          r2: { from: 'n4.2', to: 'n3.2' },
        },
        flows: [{ link: 'w', kind: 'write', rate: 1 }, { link: 'r1', kind: 'repl', rate: 1 }, { link: 'r2', kind: 'repl', rate: 1 }],
      },
    },
    {
      short: 'Skew',
      tag: 'problem',
      title: 'The goal: even spread, no hot spots',
      body: [
        'In theory, ten fairly loaded nodes handle ten times the data and throughput of one. If some partitions get more data or queries, the partitioning is <span class="term">skewed</span>.',
        'In the extreme, all load lands on one partition: nine of ten nodes sit idle. A partition with disproportionately high load is a <span class="term">hot spot</span>.',
      ],
      metrics: { parts: 3, nodes: 3, copies: 1 },
      bad: ['parts'],
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Queries' },
          a: { kind: 'db', x: 0, y: 10, label: 'Node A', sub: 'idle', load: 0.05, state: 'dim' },
          b: { kind: 'db', x: 14, y: 10, label: 'Node B', sub: 'hot spot', load: 1, state: 'hot', tags: [{ text: 'bottleneck', tone: 'red' }] },
          d: { kind: 'db', x: 28, y: 10, label: 'Node C', sub: 'idle', load: 0.05, state: 'dim' },
        },
        links: { cb: { from: 'c', to: 'b' } },
        flows: [{ link: 'cb', kind: 'req', rate: 4 }],
      },
    },
    {
      short: 'Random?',
      tag: 'tradeoff',
      title: 'Why not assign records randomly?',
      body: [
        'Random assignment spreads data evenly, but then you cannot know where a particular item lives: every read must query <b>all</b> nodes in parallel.',
        'We can do better. Assume a simple key-value model where records are always accessed by primary key, like looking up an encyclopedia entry by its title.',
      ],
      metrics: { parts: 3, nodes: 3, copies: 1 },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'get(key)', sub: 'where is it?' },
          a: { kind: 'db', x: 0, y: 10, label: 'Node A', sub: 'random keys', load: 0.4 },
          b: { kind: 'db', x: 14, y: 10, label: 'Node B', sub: 'random keys', load: 0.4 },
          d: { kind: 'db', x: 28, y: 10, label: 'Node C', sub: 'random keys', load: 0.4 },
        },
        links: { ca: { from: 'c', to: 'a' }, cb: { from: 'c', to: 'b' }, cd: { from: 'c', to: 'd' } },
        flows: [{ link: 'ca', kind: 'req', bounce: true }, { link: 'cb', kind: 'req', bounce: true }, { link: 'cd', kind: 'req', bounce: true }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: partitions and replicas',
      body: ['Partitioning splits data so that load spreads across nodes. Replication copies each partition for fault tolerance. The two choices are mostly independent.'],
      compare: {
        head: ['', 'Replication', 'Partitioning'],
        rows: [
          ['What it does', 'Same data on many nodes', 'Different data on different nodes'],
          ['Main goal', 'Fault tolerance, read scaling', 'Scalability of data and load'],
          ['Combined', 'Each partition has replicas', 'Node = leader for some, follower for others'],
        ],
      },
      quiz: {
        q: 'In Figure 6-1, how many partitions does each record belong to?',
        options: ['Exactly one, though it may be stored on several nodes', 'One per node that holds it', 'All four'],
        answer: 0,
        explain: 'A record belongs to exactly one partition. Replication then stores that partition on several nodes.',
      },
      metrics: { parts: 4, nodes: 4, copies: 3 },
      scene: { groups: fig61 },
    },
  ],
};
