// Chapter 6 · Request routing and parallel query execution (pp. 205–208, Figures 6-7, 6-8)
export default {
  id: 'c6-routing',
  chapter: 6,
  order: 5,
  title: 'Request Routing and Parallel Queries',
  summary: 'How a client finds the right node for a key, and how MPP databases parallelize complex analytic queries.',
  minutes: 13,
  level: 'intermediate',
  pages: '205–208',
  covers: ['Request routing', 'Parallel query execution'],
  legend: ['req', 'res'],
  metrics: [
    { id: 'hops', label: 'Network hops', icon: 'Route' },
    { id: 'coord', label: 'Coordination', icon: 'Crown' },
  ],
  goals: [
    { text: 'Service discovery: which node owns key "foo"?', step: 1 },
    { text: 'Three routing approaches (Figure 6-7)', step: 2 },
    { text: 'ZooKeeper as the source of truth (Figure 6-8)', step: 4 },
    { text: 'Cassandra/Riak: gossip instead of a coordinator', step: 6 },
    { text: 'MPP databases parallelize joins and aggregation', step: 8 },
  ],
  steps: [
    {
      short: 'The question',
      tag: 'problem',
      title: 'If I want key "foo", where do I connect?',
      body: [
        'Partitions get rebalanced, so the assignment of partitions to nodes keeps changing. Somebody must track it, to answer: for key <code>"foo"</code>, which IP and port do I connect to?',
        'This is an instance of <span class="term">service discovery</span>, a problem for any networked, highly-available service, not just databases.',
      ],
      metrics: { hops: null, coord: null },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'get("foo")' },
          n0: { kind: 'db', x: 0, y: 10, label: 'Node 0', sub: '?' },
          n1: { kind: 'db', x: 14, y: 10, label: 'Node 1', sub: '?' },
          n2: { kind: 'db', x: 28, y: 10, label: 'Node 2', sub: '"foo" here', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        notes: [{ x: 6, y: 16, w: 20, text: 'Which one does the client talk to?' }],
      },
    },
    {
      short: 'Approach 1',
      tag: 'technique',
      title: 'Approach 1: ask any node, let it forward',
      body: [
        'Clients contact any node — e.g. via a round-robin load balancer. If that node happens to own the partition, it handles the request directly; otherwise it <b>forwards</b> it to the right node.',
      ],
      metrics: { hops: 2, coord: 'none' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'get("foo")' },
          n0: { kind: 'db', x: 0, y: 10, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 10, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 10, label: 'Node 2', sub: '"foo" lives here', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        links: { a: { from: 'c', to: 'n0' }, b: { from: 'n0', to: 'n2', curve: 0.2 } },
        flows: [{ link: 'a', kind: 'req' }, { link: 'b', kind: 'req' }],
      },
    },
    {
      short: 'Approach 2',
      tag: 'technique',
      title: 'Approach 2: a routing tier',
      body: [
        'All client requests first hit a <span class="term">routing tier</span> that knows the partition assignment and forwards accordingly. The routing tier itself never handles data — it’s purely a partition-aware load balancer.',
      ],
      metrics: { hops: 2, coord: 'routing tier' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'get("foo")' },
          r: { kind: 'lb', x: 14, y: 7, label: 'Routing tier' },
          n0: { kind: 'db', x: 0, y: 14, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 14, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 14, label: 'Node 2', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        links: { a: { from: 'c', to: 'r' }, b: { from: 'r', to: 'n2' } },
        flows: [{ link: 'a', kind: 'req' }, { link: 'b', kind: 'req' }],
      },
    },
    {
      short: 'Approach 3',
      tag: 'technique',
      title: 'Approach 3: partition-aware clients',
      body: [
        'Clients themselves know the partitioning and node assignment, and connect <b>directly</b> to the right node — no intermediary at all.',
        'In every approach, the hard part is the same: how does whoever makes the routing decision (a node, the routing tier, or the client) <b>learn about changes</b> in partition-to-node assignment, and stay in agreement with everyone else?',
      ],
      metrics: { hops: 1, coord: 'client itself' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'knows routing' },
          n0: { kind: 'db', x: 0, y: 10, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 10, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 10, label: 'Node 2', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        links: { a: { from: 'c', to: 'n2' } },
        flows: [{ link: 'a', kind: 'req' }],
      },
    },
    {
      short: 'ZooKeeper',
      tag: 'case',
      title: 'A coordination service: ZooKeeper (Figure 6-8)',
      body: [
        'Many systems offload the agreement problem to an external coordination service like <span class="term">ZooKeeper</span>. Each node registers itself; ZooKeeper holds the <b>authoritative</b> mapping of partitions to nodes and notifies subscribers — a routing tier or partition-aware client — whenever ownership changes.',
        'Reaching agreement among distributed participants is itself a hard, well-studied problem (consensus protocols, Chapter 9) — which is exactly why many systems delegate it rather than reinvent it.',
      ],
      metrics: { hops: 2, coord: 'ZooKeeper' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'get("Danube")' },
          zk: { kind: 'coord', x: 14, y: 7, label: 'ZooKeeper', sub: 'authoritative mapping' },
          r: { kind: 'lb', x: 14, y: 14, label: 'Routing tier' },
          n0: { kind: 'db', x: 0, y: 21, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 21, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 21, label: 'Node 2' },
        },
        links: {
          sub: { from: 'zk', to: 'r', dash: true },
          q: { from: 'c', to: 'r' },
          fwd: { from: 'r', to: 'n1' },
        },
        flows: [{ link: 'q', kind: 'req' }, { link: 'fwd', kind: 'req' }],
      },
    },
    {
      short: 'Real users',
      tag: 'insight',
      title: 'Who uses this pattern',
      body: [
        'LinkedIn’s <b>Espresso</b> uses <b>Helix</b> (itself built on ZooKeeper) for a routing tier. <b>HBase, SolrCloud and Kafka</b> all track partition assignment via ZooKeeper directly. <b>MongoDB</b> has a similar architecture but uses its own <b>config servers</b> plus <code>mongos</code> routing daemons instead of ZooKeeper.',
      ],
      metrics: { hops: null, coord: 'ZooKeeper' },
      scene: {
        nodes: {
          esp: { kind: 'app', x: 0, y: 0, label: 'Espresso', sub: 'via Helix' },
          hbase: { kind: 'table', x: 12, y: 0, label: 'HBase' },
          solr: { kind: 'index', x: 24, y: 0, label: 'SolrCloud' },
          kafka: { kind: 'stream', x: 36, y: 0, label: 'Kafka' },
          zk: { kind: 'coord', x: 18, y: 10, label: 'ZooKeeper' },
          mongo: { kind: 'db', x: 36, y: 10, label: 'MongoDB', sub: 'own config servers' },
        },
        links: {
          a: { from: 'esp', to: 'zk', dash: true }, b: { from: 'hbase', to: 'zk', dash: true },
          c: { from: 'solr', to: 'zk', dash: true }, d: { from: 'kafka', to: 'zk', dash: true },
        },
      },
    },
    {
      short: 'Gossip',
      tag: 'case',
      title: 'No coordinator: Cassandra and Riak use gossip',
      body: [
        'Cassandra and Riak skip the external coordinator: nodes use a <span class="term">gossip protocol</span> to spread and agree on cluster state among themselves. A request can go to <b>any</b> node, which forwards it to the right owner — approach 1 from before.',
        'This puts more complexity into the database nodes, but avoids depending on an external service like ZooKeeper. <b>Couchbase</b> takes a third path: it doesn’t rebalance automatically, and is usually paired with a routing tier called <b>moxi</b> that learns about changes via a management connection to the cluster.',
      ],
      metrics: { hops: 2, coord: 'gossip' },
      scene: {
        nodes: {
          n0: { kind: 'db', x: 0, y: 6, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 6, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 6, label: 'Node 2' },
        },
        links: { a: { from: 'n0', to: 'n1' }, b: { from: 'n1', to: 'n2' }, c: { from: 'n0', to: 'n2', curve: 0.3 } },
        flows: [{ link: 'a', kind: 'ping' }, { link: 'b', kind: 'ping' }, { link: 'c', kind: 'ping' }],
        notes: [{ x: 4, y: 14, w: 26, text: 'DNS is usually enough for finding node IPs — those change far less often than partition assignment.' }],
      },
    },
    {
      short: 'MPP',
      tag: 'technique',
      title: 'Parallel query execution for analytics',
      body: [
        'So far, queries read or write a single key (plus scatter/gather) — about the level most NoSQL stores support. <span class="term">Massively parallel processing (MPP)</span> relational databases go much further, for complex data-warehouse queries with joins, filtering, grouping and aggregation.',
        'The MPP query optimizer breaks a complex query into execution <b>stages</b> and partitions, many run in <b>parallel</b> across the cluster — especially valuable for queries that scan large parts of the dataset. This is a specialized, commercially important topic; Chapter 10 touches on more techniques.',
      ],
      metrics: { hops: null, coord: null },
      scene: {
        nodes: { q: { kind: 'client', x: 16, y: 0, label: 'Complex query', sub: 'join + group by' } },
        groups: {
          stages: {
            x: 2, y: 8, label: 'Stages across partitions', dir: 'row', cw: 9, gap: 0.6,
            cells: [{ t: 'Scan' }, { t: 'Join' }, { t: 'Aggregate' }, { t: 'Merge' }],
          },
        },
        links: { a: { from: 'q', to: 'stages.0' } },
        flows: [{ link: 'a', kind: 'req' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: routing and parallel execution',
      body: ['Three routing approaches all need agreement on partition assignment — via ZooKeeper, gossip, or a dedicated config service. MPP databases go further, parallelizing whole analytic queries across the cluster.'],
      compare: {
        head: ['Approach', 'Who decides routing', 'Example'],
        rows: [
          ['1. Any node', 'The node itself forwards', 'Cassandra, Riak (gossip)'],
          ['2. Routing tier', 'Dedicated tier, backed by ZooKeeper', 'Espresso/Helix, SolrCloud, Kafka'],
          ['3. Smart client', 'The client itself', 'Partition-aware driver'],
        ],
      },
      quiz: {
        q: 'Why do Cassandra and Riak use a gossip protocol instead of ZooKeeper?',
        options: ['To avoid depending on an external coordination service, at the cost of more complexity in the database nodes', 'Gossip protocols are faster than any routing tier', 'ZooKeeper cannot track partition assignment'],
        answer: 0,
        explain: 'Gossip lets the nodes themselves agree on cluster state, trading added node complexity for independence from an external coordinator like ZooKeeper.',
      },
      metrics: { hops: 2, coord: 'gossip' },
      scene: {
        nodes: {
          n0: { kind: 'db', x: 0, y: 6, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 6, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 6, label: 'Node 2' },
        },
        links: { a: { from: 'n0', to: 'n1' }, b: { from: 'n1', to: 'n2' }, c: { from: 'n0', to: 'n2', curve: 0.3 } },
        flows: [{ link: 'a', kind: 'ping' }, { link: 'b', kind: 'ping' }, { link: 'c', kind: 'ping' }],
      },
    },
  ],
};
