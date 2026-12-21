// Chapter 11 · Databases and streams: keeping systems in sync, change data capture (pp. 436–442, Figures 11-4, 11-5)
export default {
  id: 'c11-cdc',
  chapter: 11,
  order: 3,
  title: 'Change Data Capture',
  summary: 'Dual writes race each other and silently diverge; change data capture turns the database into a leader and derived systems into followers.',
  minutes: 13,
  level: 'intermediate',
  pages: '436–442',
  covers: ['Keeping systems in sync', 'Change data capture'],
  legend: ['write', 'event', 'fail'],
  metrics: [
    { id: 'db', label: 'Database version', icon: 'Database', unit: '' },
    { id: 'idx', label: 'Index version', icon: 'Search', unit: '' },
  ],
  goals: [
    { text: 'Why the same data needs to live in several systems', step: 1 },
    { text: 'Dual writes: the race condition that silently diverges state', step: 2 },
    { text: 'Change data capture: one leader, the rest become followers', step: 4 },
    { text: 'Implementations, initial snapshots, and log compaction', step: 6 },
    { text: 'Databases exposing change streams as a first-class API', step: 8 },
  ],
  steps: [
    {
      short: 'Many copies',
      tag: 'setup',
      title: 'The same data, many representations',
      body: [
        'No single store covers every access pattern. A typical application uses an OLTP database for user requests, a cache for common reads, a full-text index for search, and a data warehouse for analytics. Each keeps its own copy, in a form that suits its own queries.',
        'The copies have to stay in sync. Update an item in the database, and the cache, the search indexes, and the warehouse need that update too. Warehouses usually get it from an ETL batch job: take a full copy, transform it, and bulk-load it. If a periodic full dump is too slow, some teams use <span class="term">dual writes</span>. The application writes to the database, then updates the search index, then invalidates the cache.',
      ],
      metrics: { db: 1, idx: 1 },
      scene: {
        nodes: {
          app: { kind: 'app', x: 14, y: 0, label: 'Application' },
          db: { kind: 'db', x: 0, y: 9, label: 'OLTP database' },
          cache: { kind: 'cache', x: 10, y: 9, label: 'Cache' },
          idx: { kind: 'index', x: 20, y: 9, label: 'Search index' },
          wh: { kind: 'db', x: 30, y: 9, label: 'Data warehouse', tone: 'teal' },
        },
        links: { a: { from: 'app', to: 'db' }, b: { from: 'app', to: 'cache' }, c: { from: 'app', to: 'idx' }, d: { from: 'app', to: 'wh', dash: true } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'write', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Dual writes',
      tag: 'problem',
      title: 'Dual writes race each other',
      body: [
        'Figure 11-4: two clients update item X at the same time. Client 1 sets it to A. Client 2 sets it to B. Each client writes the database first, then the search index.',
        'The writes interleave. The database sees A, then B, so its final value is <b>B</b>. The search index sees B, then A, so its final value is <b>A</b>. The two systems are now permanently inconsistent, and no error was raised.',
        'Without an extra concurrency check, such as the version vectors in Chapter 5, you will not even notice. One value silently overwrites the other.',
      ],
      callout: { kind: 'warn', text: 'Figure 11-4: no single leader orders these writes, so the database and the index can each end up with a different “final” value.' },
      metrics: { db: 2, idx: 1 },
      bad: ['db', 'idx'],
      scene: {
        timeline: {
          w: 36, span: [0, 10], axis: 'time →',
          lanes: [{ id: 'c1', label: 'Client 1', kind: 'client' }, { id: 'c2', label: 'Client 2', kind: 'client', tone: 'violet' }, { id: 'db', label: 'Database', kind: 'db' }, { id: 'idx', label: 'Search index', kind: 'index' }],
          items: [
            { msg: 'set X=A', lane: 'c1', to: 'db', t: 0, t2: 1 },
            { msg: 'set X=B', lane: 'c2', to: 'db', t: 0.6, t2: 1.6 },
            { msg: 'set X=B', lane: 'c2', to: 'idx', t: 2, t2: 3 },
            { msg: 'set X=A', lane: 'c1', to: 'idx', t: 2.6, t2: 3.6 },
            { note: 'DB final: X=B', lane: 'db', t: 4.5 },
            { note: 'Index final: X=A', lane: 'idx', t: 4.5 },
          ],
        },
      },
    },
    {
      short: 'Also: failures',
      tag: 'problem',
      title: 'And one write can simply fail',
      body: [
        'Dual writes also fail halfway. One write succeeds and the other fails, and the systems disagree again. This is a fault, not a race. Making both succeed or both fail is the <span class="term">atomic commit</span> problem, and it is expensive to solve (two-phase commit, Chapter 9).',
        'One replicated database with a single leader can use state machine replication, because that leader orders every write. Figure 11-4 has no single leader. The database may have a leader and the search index may have a leader, but neither follows the other, so conflicts are possible (multi-leader replication, Chapter 5).',
        'It would be better if there really were one leader, for example the database, and the search index were a <b>follower</b> of it. Can you actually do that?',
      ],
      scene: {
        nodes: {
          app: { kind: 'app', x: 10, y: 1, label: 'Application' },
          db: { kind: 'db', x: 0, y: 9, label: 'Database', tags: [{ text: 'write ok', tone: 'green' }] },
          idx: { kind: 'index', x: 20, y: 9, label: 'Search index', state: 'down', tags: [{ text: 'write failed', tone: 'red' }] },
        },
        links: { a: { from: 'app', to: 'db' }, b: { from: 'app', to: 'idx', broken: true } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'b', kind: 'fail', rate: 1 }],
      },
    },
    {
      short: 'CDC',
      tag: 'solution',
      title: 'Change data capture: the database becomes the leader',
      body: [
        '<span class="term">Change data capture (CDC)</span> is the process of observing every change written to a database and extracting it in a form other systems can apply. It is most useful when those changes are available as a stream, immediately as they are written.',
        'Capture the database’s changes and apply that log to a search index in the same order. The index then matches the database. The search index, and any other derived system, is only a <b>consumer of the change stream</b>. It is no longer a second writer racing the database. CDC makes the captured database the leader and the other systems followers.',
        'A common misconception: CDC does not make the index’s reads <b>linearizable</b> with the database. A client can still read a stale index a moment after its write commits, because the consumer applies the change log asynchronously. What CDC fixes is the cross-system race in Figure 11-4 — every follower now applies writes in the same order the leader committed them.',
      ],
      callout: { kind: 'book', text: 'Figure 11-5: “Taking data in the order it was written to one database, and applying the changes to other systems in the same order.”' },
      metrics: { db: 2, idx: 2 },
      good: ['db', 'idx'],
      scene: {
        nodes: {
          c1: { kind: 'app', x: 0, y: 0, label: 'Client 1' },
          c2: { kind: 'app', x: 0, y: 8, label: 'Client 2' },
          db: { kind: 'db', x: 12, y: 4, label: 'System of record' },
          cdc: { kind: 'log', x: 24, y: 1, label: 'Change log', sub: 'X=A then X=B' },
        },
        groups: { derived: { x: 22, y: 8, label: 'Derived systems', cells: ['Search index', 'Data warehouse'], dir: 'col', tone: 'teal' } },
        links: { a: { from: 'c1', to: 'db' }, b: { from: 'c2', to: 'db' }, c: { from: 'db', to: 'cdc' }, d: { from: 'cdc', to: 'derived.0' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8 }, { link: 'b', kind: 'write', rate: 0.8 }, { link: 'c', kind: 'event', rate: 1.2 }, { link: 'd', kind: 'event', rate: 1.2 }],
      },
    },
    {
      short: 'Implementing CDC',
      tag: 'technique',
      title: 'Implementing change data capture',
      body: [
        'The derived systems are just another view of the system of record. CDC’s job is to make every change to that record show up in the views. A log-based broker is a good transport for the change events, because it keeps message order and avoids the reordering in Figure 11-2.',
        'Database <span class="term">triggers</span> can do the capture: on every change, write a row to a changelog table. Triggers tend to be fragile, and they add real overhead. Parsing the <b>replication log</b> is more robust, though schema changes are awkward.',
        'LinkedIn’s Databus, Facebook’s Wormhole, and Yahoo’s Sherpa do this at large scale. Bottled Water decodes PostgreSQL’s write-ahead log. Maxwell and Debezium parse the MySQL binlog. Mongoriver reads the MongoDB oplog, and GoldenGate does the same for Oracle.',
        'CDC is normally <b>asynchronous</b>, like a message broker. The system of record does not wait for consumers before it commits. A slow consumer does not slow the database down. You do inherit every replication-lag problem from Chapter 5.',
      ],
      scene: {
        nodes: {
          db: { kind: 'db', x: 0, y: 6, label: 'MySQL', sub: 'binlog' },
          tool: { kind: 'worker', x: 16, y: 6, label: 'Debezium / Maxwell', sub: 'parses the log' },
          kafka: { kind: 'log', x: 32, y: 6, label: 'Kafka topic' },
        },
        links: { a: { from: 'db', to: 'tool' }, b: { from: 'tool', to: 'kafka' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'event', rate: 1.2 }],
      },
    },
    {
      short: 'Initial snapshot',
      tag: 'technique',
      title: 'Initial snapshot',
      body: [
        'Replay the log of every change ever made and you rebuild the whole database. Keeping that log forever usually costs too much disk, and replaying it takes too long, so the log is truncated.',
        'A new full-text index needs the <b>whole</b> database. A log of only recent changes misses items that were not updated recently. Start from a <b>consistent snapshot</b>, as when you set up a new follower (Chapter 5).',
        'The snapshot must match a known position in the change log, so you know where to resume after it has been applied. Some CDC tools include that snapshot. Others leave it as a manual step.',
      ],
      scene: {
        nodes: {
          snap: { kind: 'db', x: 0, y: 6, label: 'Consistent snapshot', sub: 'tied to a log offset' },
          cl: { kind: 'log', x: 18, y: 6, label: 'Change log', sub: 'resume after the snapshot' },
          idx: { kind: 'index', x: 34, y: 6, label: 'New search index' },
        },
        links: { a: { from: 'snap', to: 'idx' }, b: { from: 'cl', to: 'idx' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Log compaction',
      tag: 'technique',
      title: 'Log compaction avoids re-snapshotting',
      body: [
        'If you can keep only a limited history, every new derived system needs another snapshot. <span class="term">Log compaction</span> is the alternative. The same idea as the hash indexes in Chapter 3: in the background, throw away duplicate records for a key and keep only the most recent update. A special null value means the key was deleted. A key that is never overwritten or deleted stays in the log forever.',
        'Disk space then depends only on the <b>current</b> contents of the database, not on how many writes have ever happened. The same rule works for a CDC stream when every change has a primary key and each update replaces the previous value for that key.',
        'Rebuild a search index by starting a consumer at offset 0 of the compacted topic and scanning in order. The log is guaranteed to contain the most recent value for every key, and maybe some older values. You do not need another snapshot of the source database. Apache Kafka supports this, so the broker can be durable storage, not only a transient messenger.',
      ],
      scene: {
        groups: {
          before: { x: 0, y: 1, label: 'Before compaction', cells: [{ t: 'k1=A' }, { t: 'k2=X' }, { t: 'k1=B' }, { t: 'k3=Y' }, { t: 'k1=C' }, { t: 'k2=Z' }], cw: 3.2, tone: 'orange' },
          after: { x: 0, y: 9, label: 'After compaction', cells: [{ t: 'k3=Y' }, { t: 'k1=C', mark: 'hit' }, { t: 'k2=Z', mark: 'hit' }], cw: 3.2, tone: 'orange' },
        },
        links: { a: { from: 'before', to: 'after' } },
      },
    },
    {
      short: 'API support',
      tag: 'insight',
      title: 'Change streams as a first-class API',
      body: [
        'Databases are starting to offer change streams as a real API, instead of leaving CDC to parse internal logs. <b>RethinkDB</b> lets a query subscribe to changes in its result. <b>Firebase</b> and <b>CouchDB</b> sync clients from a change feed that applications can also read. <b>Meteor</b> uses the MongoDB oplog to subscribe to changes and update the user interface.',
        '<b>Kafka Connect</b> wires CDC tools for a wide range of databases into Kafka. Once the change events are in Kafka, they can update derived systems such as search indexes, and they can feed stream processors.',
      ],
      scene: {
        nodes: {
          rdb: { kind: 'db', x: 0, y: 1, label: 'RethinkDB' },
          fb: { kind: 'db', x: 0, y: 9, label: 'Firebase / CouchDB' },
          kc: { kind: 'log', x: 20, y: 5, label: 'Kafka Connect' },
          app: { kind: 'app', x: 30, y: 5, label: 'Application UI' },
        },
        links: { a: { from: 'rdb', to: 'kc' }, b: { from: 'fb', to: 'kc' }, c: { from: 'kc', to: 'app' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1.2 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: from dual writes to change data capture',
      body: [
        'Dual writes can race, and one of the writes can fail. Either way the derived systems diverge, and no error tells you. CDC makes one database the leader. Every other system is a follower of its change stream, so the writes stay in one order.',
        'A new consumer starts from a consistent snapshot that matches a known log offset. With log compaction you can instead start at offset 0. The compacted log holds the latest value of every key, and maybe some older values, so you do not need another snapshot.',
      ],
      compare: {
        head: ['', 'Dual writes', 'Change data capture'],
        rows: [
          ['Ordering', 'No shared leader — can race', 'Single source orders every change'],
          ['Partial failure', 'Systems diverge silently', 'Consumer catches up from its offset'],
          ['Rebuilding a view', 'Needs a fresh export', 'Replay compacted log from offset 0'],
        ],
      },
      quiz: {
        q: 'Why did the database and the search index end up with different final values for X in Figure 11-4?',
        options: ['The two writes arrived in opposite order at each system, with no shared leader to order them', 'The search index silently dropped a write', 'Dual writes always use two-phase commit'],
        answer: 0,
        explain: 'The database saw A then B; the index saw B then A — a race with no error, because nothing ordered the writes consistently across both systems.',
      },
      metrics: { db: 2, idx: 2 },
      scene: {
        nodes: {
          db: { kind: 'db', x: 2, y: 6, label: 'Database', sub: 'leader' },
          log: { kind: 'log', x: 18, y: 6, label: 'Change log (compacted)' },
          idx: { kind: 'index', x: 34, y: 6, label: 'Search index', sub: 'follower' },
        },
        links: { a: { from: 'db', to: 'log' }, b: { from: 'log', to: 'idx' } },
        flows: [{ link: 'a', kind: 'event', rate: 1.2 }, { link: 'b', kind: 'event', rate: 1.2 }],
      },
    },
  ],
};
