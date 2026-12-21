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
        'Your order history has grown to 6 TB. Can three machines with 4 TB each hold it if each keeps a full copy?',
        'No. Each needs 6 TB. Instead, divide the orders into three 2 TB <span class="term">partitions</span> and place one on each machine. That solves the space problem, but each order now has only one copy.',
      ],
      callout: { kind: 'warn', text: 'This is not a network partition (a netsplit). That fault is in Chapter 8. Here, partitioning means deliberately splitting one database into smaller ones.' },
      metrics: { parts: 1, nodes: 3, copies: 3 },
      scene: {
        nodes: {
          a: { kind: 'db', x: 0, y: 5, label: 'Replica 1', sub: 'all data', load: 0.95, state: 'hot' },
          b: { kind: 'db', x: 12, y: 5, label: 'Replica 2', sub: 'all data', load: 0.95, state: 'hot' },
          c: { kind: 'db', x: 24, y: 5, label: 'Replica 3', sub: 'all data', load: 0.95, state: 'hot' },
        },
        links: { ab: { from: 'a', to: 'b' }, bc: { from: 'b', to: 'c' } },
        flows: [{ link: 'ab', kind: 'repl', rate: 1 }, { link: 'bc', kind: 'repl', rate: 1 }],
        notes: [{ x: 4, y: 11, w: 18, text: 'Full copies would need 6 TB per node.', tone: 'red' }],
      },
    },
    {
      short: 'Many names',
      tag: 'setup',
      title: 'What does your database call a partition?',
      body: [
        'Each product has its own name for the same idea: one piece of the dataset.',
        'The book uses <b>partition</b>. That is the most established term.',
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
      metrics: { parts: null, nodes: null, copies: null },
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
        'Each record, row, or document belongs to <b>exactly one</b> partition. Each partition is a small database of its own.',
        'Put partitions on different nodes of a <span class="term">shared-nothing</span> cluster: each node uses its own CPUs, memory, and disks. Data then spreads across many disks, and query load spreads across many processors.',
        'Lookups for different orders can run independently if they hit different nodes. A revenue total across all orders needs work on every partition and a final sum. Adding nodes does not remove that coordination.',
      ],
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
        'Teradata and Tandem NonStop SQL partitioned databases in the 1980s. NoSQL databases and Hadoop data warehouses later picked the idea up again.',
        'Some of these systems are built for transactions, and others for analytics. Tuning differs. The partitioning basics are the same.',
      ],
      metrics: { parts: null, nodes: null, copies: null },
      scene: {
        nodes: {
          t: { kind: 'server', x: 0, y: 4, label: '1980s', sub: 'Teradata, Tandem' },
          n: { kind: 'db', x: 14, y: 4, label: 'NoSQL', sub: 'key-value, document' },
          h: { kind: 'batch', x: 28, y: 4, label: 'Hadoop DW', sub: 'analytics' },
        },
        links: { a: { from: 't', to: 'n', dash: true }, b: { from: 'n', to: 'h', dash: true } },
        notes: [{ x: 4, y: 10, w: 22, text: 'Next: key schemes, secondary indexes, rebalancing, then request routing.' }],
      },
    },
    {
      short: 'Plus replicas',
      tag: 'technique',
      title: 'Partitioning is combined with replication',
      body: [
        'Copies of each partition usually sit on several nodes, so a node failure does not lose the partition. The record still belongs to one partition. It may be stored on several nodes.',
        'One node can also store more than one partition.',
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
      title: 'Leadership belongs to a partition',
      body: [
        'Is node 4 a leader or a follower? Both. In this layout it leads P4 but follows P1 and P3. Other layouts may give a node several leaders or none.',
        'A write to partition 4 goes to its leader on node 4. Node 4 streams that write to the followers on nodes 2 and 3.',
        'Chapter 5 applies to each partition. The partitioning scheme and the replication scheme are mostly independent. The rest of this chapter ignores replication.',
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
        'Suppose each of three nodes holds 2 TB, but every lookup hits node B. Disk usage looks balanced. Requests still queue behind one busy processor.',
        'This imbalance is <span class="term">skew</span>. Compare bytes, requests per second and time spent serving them per partition. Equal request counts can hide expensive queries.',
        'A partition with a disproportionate share of the load is a <span class="term">hot spot</span>.',
      ],
      metrics: { parts: 3, nodes: 3, copies: 1 },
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
        'A fresh random choice for each new record tends to balance record counts. Without a directory of those choices, a lookup may have to search every node. A repeatable rule lets the reader work out the destination from the key.',
        'There is a better approach for a key-value store, where every access uses the primary key. A paper encyclopedia works the same way: you find an entry by its title, because the volumes are sorted.',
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
      body: ['Partitioning puts different data on different nodes so the load can spread. Replication stores copies of each partition for fault tolerance. You choose the two schemes mostly independently.'],
      compare: {
        head: ['', 'Replication', 'Partitioning'],
        rows: [
          ['What it does', 'Same data on many nodes', 'Different data on different nodes'],
          ['Main goal', 'Fault tolerance, and read scaling', 'Scale data and query load'],
          ['Combined', 'Each partition has replicas', 'A node leads some partitions and follows others'],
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
