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
        'Rebalancing changes which node owns which partition. Someone has to track that, or a client cannot find the key “foo”.',
        'The question is which IP address and port to open. This is <span class="term">service discovery</span>, and any highly available networked service has it, not only databases. Many in-house tools for it are now open source.',
      ],
      metrics: { hops: null, coord: null },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'get("foo")' },
          n0: { kind: 'db', x: 0, y: 10, label: 'Node 0', sub: '?' },
          n1: { kind: 'db', x: 14, y: 10, label: 'Node 1', sub: '?' },
          n2: { kind: 'db', x: 28, y: 10, label: 'Node 2', sub: '"foo" here', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        notes: [{ x: 6, y: 16, w: 20, text: 'foo is on node 2. The client does not know that yet.' }],
      },
    },
    {
      short: 'Approach 1',
      tag: 'technique',
      title: 'Approach 1: ask any node, let it forward',
      body: [
        'Clients may contact any node, for example through a round-robin load balancer. If that node owns the partition, it handles the request. If not, it forwards the request to the node that does.',
        'In Figure 6-7 the client picks node 0 at random. The key “foo” lives on node 2, so node 0 forwards the request there.',
      ],
      metrics: { hops: 2, coord: 'none' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'get("foo")' },
          n0: { kind: 'db', x: 0, y: 10, label: 'Node 0', sub: 'picked at random' },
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
        'Every client request goes first to a <span class="term">routing tier</span>. That tier knows which node should handle the request, and it forwards there.',
        'The routing tier does not handle the request itself. It is only a partition-aware load balancer. In the figure, “foo” still lives on node 2, and the tier sends the request straight there.',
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
        'The client itself knows which node holds which partition, and connects to that node with no intermediary. For “foo”, that is node 2.',
        'All three approaches share one hard problem: whoever routes must learn when the assignment changes, and everyone must agree. Disagreement sends requests to the wrong node. Consensus protocols do this, and they are hard to get right (Chapter 9).',
      ],
      metrics: { hops: 1, coord: 'client' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Client', sub: 'knows foo → node 2' },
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
        'Many systems keep this cluster metadata in a separate coordination service such as <span class="term">ZooKeeper</span>. Each node registers itself. ZooKeeper holds the authoritative map from partitions to nodes.',
        'A routing tier, or a partition-aware client, subscribes to that map. When a partition changes owner, or a node is added or removed, ZooKeeper notifies the subscriber so its routing stays current.',
        'Figure 6-8 looks up “Danube”. That key is in Ceara–Deluc, so it is partition 2 on node 2. The routing tier sends the read to 10.20.30.102.',
      ],
      metrics: { hops: 2, coord: 'ZooKeeper' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 4, y: 0, label: 'Client', sub: 'get("Danube")' },
          zk: { kind: 'coord', x: 22, y: 0, label: 'ZooKeeper', sub: 'partition → node' },
          r: { kind: 'lb', x: 4, y: 8, label: 'Routing tier' },
          n0: { kind: 'db', x: 0, y: 16, label: 'Node 0', sub: '10.20.30.100' },
          n1: { kind: 'db', x: 14, y: 16, label: 'Node 1', sub: '10.20.30.101' },
          n2: { kind: 'db', x: 28, y: 16, label: 'Node 2', sub: '10.20.30.102', tags: [{ text: 'Danube', tone: 'violet' }] },
        },
        groups: {
          map: {
            x: 16, y: 6, label: 'Ceara–Deluc', dir: 'row', cw: 6,
            cells: [{ t: 'p2', mark: 'hit' }, { t: 'node 2', mark: 'hit' }],
          },
        },
        links: {
          sub: { from: 'zk', to: 'r', dash: true },
          q: { from: 'c', to: 'r' },
          fwd: { from: 'r', to: 'n2' },
          look: { from: 'r', to: 'map.0', dash: true },
        },
        flows: [{ link: 'q', kind: 'req' }, { link: 'fwd', kind: 'req' }],
      },
    },
    {
      short: 'Real users',
      tag: 'insight',
      title: 'Who uses this pattern',
      body: [
        'LinkedIn’s Espresso uses Helix for cluster management, and Helix uses ZooKeeper. That deployment is a routing tier, as in Figure 6-8. HBase, SolrCloud, and Kafka also use ZooKeeper to track which node owns which partition.',
        'MongoDB’s shape is similar, but it does not use ZooKeeper. It has its own config servers, and mongos daemons are the routing tier.',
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
        'Cassandra and Riak do not use an external coordinator. Nodes <span class="term">gossip</span> cluster changes and agree among themselves.',
        'A request can go to any node, which forwards it to the owner (approach 1). That puts more complexity in the database nodes and drops the ZooKeeper dependency.',
        'Couchbase does not rebalance automatically, which makes agreement between nodes simpler. It is usually configured with a routing tier called moxi. Moxi learns routing changes from a management connection to the cluster.',
        'With a routing tier, or when clients pick a random node, they still need the machines’ IP addresses. Those addresses change much less often than the partition assignment. DNS is often enough for that.',
      ],
      metrics: { hops: 2, coord: 'gossip' },
      scene: {
        nodes: {
          c: { kind: 'client', x: 14, y: 0, label: 'Any node', sub: 'get("foo")' },
          n0: { kind: 'db', x: 0, y: 8, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 8, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 8, label: 'Node 2', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        links: { q: { from: 'c', to: 'n0' }, f: { from: 'n0', to: 'n2' }, a: { from: 'n0', to: 'n1' }, b: { from: 'n1', to: 'n2', curve: 0.25 } },
        flows: [{ link: 'q', kind: 'req' }, { link: 'f', kind: 'req' }, { link: 'a', kind: 'ping' }, { link: 'b', kind: 'ping' }],
        notes: [{ x: 2, y: 14, w: 30, text: 'Gossip agrees the map. foo is still forwarded to node 2. DNS finds the IPs.' }],
      },
    },
    {
      short: 'MPP',
      tag: 'technique',
      title: 'Parallel query execution for analytics',
      body: [
        'So far, a query reads or writes one key, plus scatter/gather for a document-partitioned secondary index. That is about as far as most NoSQL distributed stores go.',
        '<span class="term">MPP</span> (massively parallel processing) relational databases, often used for analytics, go further. A typical warehouse query joins, filters, groups, and aggregates. The optimizer splits that into stages and partitions, and many of those run in parallel.',
        'Large scans benefit the most. Fast parallel warehouse execution is its own field, and a commercial one. Chapter 10 touches some of the techniques.',
      ],
      metrics: { hops: null, coord: null },
      scene: {
        nodes: { q: { kind: 'client', x: 16, y: 0, label: 'Warehouse query', sub: 'join, filter, group' } },
        groups: {
          stages: {
            x: 2, y: 8, label: 'Stages across nodes', dir: 'row', cw: 9, gap: 0.6,
            cells: [{ t: 'Scan' }, { t: 'Join' }, { t: 'Aggregate' }, { t: 'Merge' }],
          },
        },
        links: { a: { from: 'q', to: 'stages.0' }, b: { from: 'q', to: 'stages.1' }, c: { from: 'q', to: 'stages.2' } },
        flows: [{ link: 'a', kind: 'req' }, { link: 'b', kind: 'req' }, { link: 'c', kind: 'req' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: routing and parallel execution',
      body: ['Any node, a routing tier, or the client can choose the node for a key. They all need an agreed map of partitions to nodes: ZooKeeper, a database’s own config service, or gossip. MPP databases go past single-key access and run analytic queries as parallel stages.'],
      compare: {
        head: ['Approach', 'Who decides routing', 'Example'],
        rows: [
          ['1. Any node', 'The contacted node forwards', 'Cassandra and Riak (gossip)'],
          ['2. Routing tier', 'A tier that stores no data', 'Espresso (Helix), mongos, Couchbase moxi'],
          ['3. Aware client', 'The client connects directly', 'Client that knows the assignment'],
        ],
      },
      quiz: {
        q: 'Why do Cassandra and Riak use a gossip protocol instead of ZooKeeper?',
        options: ['To avoid depending on an external coordination service, at the cost of more complexity in the database nodes', 'Gossip protocols are faster than any routing tier', 'ZooKeeper cannot track partition assignment'],
        answer: 0,
        explain: 'Gossip lets the nodes agree on cluster state themselves. The nodes are more complex, and the cluster does not depend on an external service such as ZooKeeper.',
      },
      metrics: { hops: 2, coord: 'gossip' },
      scene: {
        nodes: {
          n0: { kind: 'db', x: 0, y: 6, label: 'Node 0' },
          n1: { kind: 'db', x: 14, y: 6, label: 'Node 1' },
          n2: { kind: 'db', x: 28, y: 6, label: 'Node 2', tags: [{ text: 'foo', tone: 'violet' }] },
        },
        links: { a: { from: 'n0', to: 'n1' }, b: { from: 'n1', to: 'n2' }, c: { from: 'n0', to: 'n2', curve: 0.3 } },
        flows: [{ link: 'a', kind: 'ping' }, { link: 'b', kind: 'ping' }, { link: 'c', kind: 'ping' }],
      },
    },
  ],
};
