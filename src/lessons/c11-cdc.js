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
        'Most non-trivial applications combine several storage technologies: an OLTP database for user requests, a cache for common reads, a full-text index for search, a data warehouse for analytics. Each keeps its own copy, optimized for its own purpose.',
        'Those copies must stay in sync: update the database, and the cache, the index and the warehouse all need the same update. Warehouses usually get it via batch ETL. If periodic dumps are too slow, teams reach for <span class="term">dual writes</span>: the application writes to the database, then explicitly writes to the search index, then invalidates the cache.',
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
        'Two clients concurrently update item X: client 1 wants to set it to A, client 2 to B. Both write to the database, then to the search index.',
        'Due to timing, the database sees A then B — final value <b>B</b>. The search index sees the writes arrive in the opposite order, B then A — final value <b>A</b>. The two systems are now permanently inconsistent, with <b>no error reported anywhere</b>.',
        'Unless you track concurrency explicitly (version vectors, Chapter 5), you won’t even notice: one value silently overwrites another.',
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
        'A second problem with dual writes is a fault, not a race: one write succeeds while the other fails, again leaving the systems inconsistent. Making both succeed or both fail is the <span class="term">atomic commit</span> problem, which is expensive to solve (Chapter 9, two-phase commit).',
        'With one replicated database and a single leader, state machine replication works because the leader orders every write. Here there isn’t a single leader — the database has one, the search index has another, and neither follows the other, so conflicts (multi-leader replication, Chapter 5) are possible.',
        'Things would improve if there really were only one leader — say the database — and the search index were made a <b>follower</b> of it. Is that possible?',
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
        '<span class="term">Change data capture (CDC)</span> observes every data change written to a database and extracts it as a stream, ideally immediately as it happens. Capture the changes once, then apply the same changes, in the same order, to a search index — and the index ends up matching the database.',
        'The search index and any other derived system become mere <b>consumers of the change stream</b>, no longer independent writers racing the database.',
      ],
      callout: { kind: 'book', text: 'Figure 11-5: “Taking data in the order it was written to one database, and applying the changes to other systems in the same order.”' },
      metrics: { db: 2, idx: 2 },
      good: ['db', 'idx'],
      scene: {
        nodes: {
          c1: { kind: 'app', x: 0, y: 0, label: 'Client 1' },
          c2: { kind: 'app', x: 0, y: 8, label: 'Client 2' },
          db: { kind: 'db', x: 14, y: 4, label: 'System of record' },
          cdc: { kind: 'log', x: 26, y: 4, label: 'Change log', sub: 'X=A, X=B, …' },
        },
        groups: { derived: { x: 36, y: 0, label: 'Derived systems', cells: ['Search index', 'Data warehouse'], dir: 'col', tone: 'teal' } },
        links: { a: { from: 'c1', to: 'db' }, b: { from: 'c2', to: 'db' }, c: { from: 'db', to: 'cdc' }, d: { from: 'cdc', to: 'derived.0' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.8 }, { link: 'b', kind: 'write', rate: 0.8 }, { link: 'c', kind: 'event', rate: 1.2 }, { link: 'd', kind: 'event', rate: 1.2 }],
      },
    },
    {
      short: 'Implementing CDC',
      tag: 'technique',
      title: 'Implementing change data capture',
      body: [
        'Database <span class="term">triggers</span> can implement CDC by observing changes and writing to a changelog table, but they are fragile and add real overhead. Parsing the database’s <b>replication log</b> directly is more robust, though it has its own challenges, such as handling schema changes.',
        'A log-based broker suits transporting change events well, since it preserves ordering — avoiding the Figure 11-2 reordering problem. CDC at scale: LinkedIn’s Databus, Facebook’s Wormhole, Yahoo’s Sherpa. Tool examples: Bottled Water decodes Postgres’ WAL; Maxwell and Debezium parse the MySQL binlog; Mongoriver reads the MongoDB oplog; GoldenGate does the same for Oracle.',
        'Like message brokers, CDC is normally <b>asynchronous</b>: the system of record doesn’t wait for consumers before committing, which keeps a slow consumer from slowing it down — at the price of every replication-lag issue from Chapter 5.',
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
        'If you have the whole log of changes, replaying it reconstructs the entire database. But keeping every change forever is usually too much disk, and replay would take too long — so logs get truncated.',
        'Building a new full-text index needs the <b>whole</b> database, not just recent changes, which would miss everything not recently updated. So you need to start from a <b>consistent snapshot</b> (Chapter 5’s “setting up new followers”), one that corresponds to a known offset in the change log, so you know where to resume applying changes afterward. Some CDC tools automate this; others leave it manual.',
      ],
      scene: {
        nodes: {
          snap: { kind: 'db', x: 0, y: 6, label: 'Snapshot @ offset 100' },
          cl: { kind: 'log', x: 18, y: 6, label: 'Change log', sub: 'from offset 100' },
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
        'Needing a fresh snapshot every time you add a new derived system is wasteful. <span class="term">Log compaction</span> (Chapter 3’s hash indexes) throws away duplicate updates for the same key in the background, keeping only the most recent value per key; a null value marks a deletion.',
        'Disk space then depends only on the <b>current</b> contents of the database, not the total number of writes ever made — and compaction works the same way for CDC streams, as long as every change carries a primary key.',
        'Now you can rebuild a derived system by starting a consumer at offset 0 of the compacted topic and scanning sequentially: it is guaranteed to reach the most recent value for every key, with no separate snapshot needed. Apache Kafka supports this, letting the broker double as durable storage, not just transient messaging.',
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
        'Databases increasingly expose change streams directly, rather than CDC being retrofitted by parsing internals: <b>RethinkDB</b> lets queries subscribe to result changes; <b>Firebase</b> and <b>CouchDB</b> provide sync based on a change feed available to applications; <b>Meteor</b> uses the MongoDB oplog to update the UI on data change.',
        '<b>Kafka Connect</b> integrates CDC tools for many databases with Kafka, so change events can both update derived systems and feed into stream processing, discussed later in this chapter.',
      ],
      scene: {
        nodes: {
          rdb: { kind: 'db', x: 0, y: 1, label: 'RethinkDB' },
          fb: { kind: 'db', x: 0, y: 9, label: 'Firebase / CouchDB' },
          kc: { kind: 'log', x: 20, y: 5, label: 'Kafka Connect' },
          app: { kind: 'app', x: 36, y: 5, label: 'Application UI' },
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
        'Dual writes race and can partially fail, silently diverging derived systems. CDC fixes this by making one database the leader and treating every other system as a follower of its change stream, preserving write order.',
        'Initial snapshots bootstrap new consumers; log compaction keeps the stream bounded to current state so you never need another snapshot to rebuild a derived system.',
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
