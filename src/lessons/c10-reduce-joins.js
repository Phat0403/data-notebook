// Chapter 10 · Reduce-side joins and grouping (pp. 391–396)
export default {
  id: 'c10-reduce-joins',
  chapter: 10,
  order: 3,
  title: 'Reduce-Side Joins and Grouping',
  summary: 'Bring all the data for a key together in one place: sort-merge joins, GROUP BY, sessionization, and skew.',
  minutes: 13,
  level: 'intermediate',
  pages: '391–396',
  covers: ['Reduce-side joins and grouping'],
  legend: ['read', 'event'],
  metrics: [
    { id: 'load', label: 'Records in reducer', icon: 'Gauge' },
  ],
  goals: [
    { text: 'Why MapReduce has no indexes — joins mean a full scan', step: 1 },
    { text: 'Activity events joined with a user-profile dimension table', step: 2 },
    { text: 'Sort-merge join: mappers key by user ID, reducer merges', step: 3 },
    { text: 'GROUP BY and sessionization use the same pattern', step: 5 },
    { text: 'Handling skew from linchpin objects (celebrities)', step: 6 },
  ],
  steps: [
    {
      short: 'No indexes',
      tag: 'problem',
      title: 'MapReduce has no concept of an index',
      body: [
        'A join resolves an association — a foreign key, a document reference, a graph edge — whenever code needs records on both sides of it. A database with few records of interest uses an index; MapReduce has none, so it reads every input file: a <span class="term">full table scan</span>.',
        'That is expensive for single-record lookups, but fine for analytic queries that already need to scan most of the dataset — especially if parallelized across many machines. In batch terms, a join means resolving an association across the whole dataset, not looking up one record.',
      ],
      scene: {
        nodes: {
          q: { kind: 'user', x: 0, y: 5, label: 'Point lookup', sub: 'one user' },
          idx: { kind: 'index', x: 12, y: 5, label: 'Index', sub: 'O(log n)', state: 'focus' },
          b: { kind: 'batch', x: 0, y: 13, label: 'Batch job', sub: 'all users' },
          scan: { kind: 'disk', x: 12, y: 13, label: 'Full scan', sub: 'every record', state: 'hot' },
        },
        links: { a: { from: 'q', to: 'idx' }, b: { from: 'b', to: 'scan' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 2 }],
      },
    },
    {
      short: 'Activity + users',
      tag: 'setup',
      title: 'Example: clickstream joined with a user table',
      body: [
        'A log of <span class="term">activity events</span> (clickstream) records only the user ID per event — embedding full profile data in every event would be wasteful. The user database holds email and date of birth. Joining them lets an analysis ask, e.g., which pages are popular with which age groups.',
        'Querying the user database remotely for every event would be far too slow (round-trip time dominates, caching is unpredictable, and parallel queries overload the database) — and it makes the job non-deterministic, since the remote data can change mid-run.',
        'Better: extract a copy of the user database (an ETL step) into the same HDFS as the activity log, and let MapReduce bring the related records together.',
      ],
      scene: {
        nodes: {
          log: { kind: 'log', x: 0, y: 0, label: 'Activity events', sub: 'user_id + action' },
          db: { kind: 'db', x: 0, y: 11, label: 'Users DB', sub: 'id, email, dob' },
          etl: { kind: 'worker', x: 14, y: 11, label: 'ETL extract' },
          hdfs: { kind: 'disk', x: 28, y: 5, label: 'HDFS', sub: 'both copies' },
        },
        links: { a: { from: 'log', to: 'hdfs' }, b: { from: 'db', to: 'etl' }, c: { from: 'etl', to: 'hdfs' } },
        flows: [{ link: 'a', kind: 'write', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Figure 10-3',
      tag: 'technique',
      title: 'Sort-merge join on user ID',
      body: [
        'One set of mappers reads activity events and emits <code>user_id → event</code>; another reads the user table and emits <code>user_id → date_of_birth</code>. Partitioning and sorting by key puts every event and the matching user record adjacent in the same reducer.',
        'A <span class="term">secondary sort</span> can guarantee the reducer sees the user-database record first, then the events in order. The reducer remembers the date of birth in a local variable and emits (url, age) pairs while iterating the rest.',
        'Because mapper output is sorted by key and reducers merge sorted lists from both sides, this is called a <span class="term">sort-merge join</span>. Each reducer only ever holds one user record in memory, and never makes a network request mid-join.',
      ],
      metrics: { load: 3 },
      scene: {
        nodes: {
          ma: { kind: 'worker', x: 0, y: 0, label: 'Activity mapper', sub: 'emit uid → event' },
          mu: { kind: 'worker', x: 0, y: 9, label: 'User mapper', sub: 'emit uid → dob' },
          r: { kind: 'worker', x: 20, y: 4, label: 'Reducer', sub: 'uid = 104' },
        },
        groups: {
          merged: { x: 32, y: 1, label: 'merged, sorted by uid', dir: 'col', cw: 18, cells: [{ t: '104 → dob: 1989', tone: 'violet', mark: 'hit' }, '104 → url: /x', '104 → url: /z'] },
        },
        links: { a: { from: 'ma', to: 'r' }, b: { from: 'mu', to: 'r' }, c: { from: 'r', to: 'merged' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Mappers address',
      tag: 'insight',
      title: 'Mappers “send messages” to reducers',
      body: [
        'Think of a mapper’s key as a destination address: all key-value pairs with the same key are delivered to the same reduce call, wherever it runs. This separates the <b>physical</b> concern (getting data to the right machine) from the <b>application</b> concern (processing it once it is there) — unlike typical database code, where a fetch is buried deep inside application logic.',
        'Because MapReduce owns all network communication, it also shields your code from partial failures: a crashed node’s tasks are simply retried, transparently.',
      ],
      scene: {
        nodes: {
          m: { kind: 'worker', x: 0, y: 5, label: 'Mapper', sub: 'emits key=104' },
          net: { kind: 'network', x: 11, y: 5, label: 'framework routes', state: 'dim' },
          r: { kind: 'worker', x: 22, y: 5, label: 'Reduce(104)', sub: 'app logic' },
        },
        links: { a: { from: 'm', to: 'net' }, b: { from: 'net', to: 'r' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'GROUP BY',
      tag: 'technique',
      title: 'GROUP BY and sessionization use the same pattern',
      body: [
        'SQL’s <code>GROUP BY</code> is the same idea: mappers emit the grouping key, partitioning and sorting bring every record in a group to one reducer, which then aggregates — <code>COUNT(*)</code>, <code>SUM(field)</code>, top-k, etc. Grouping and joining look almost identical on top of MapReduce.',
        '<span class="term">Sessionization</span> groups activity events by session cookie or user ID to reconstruct the sequence of actions a user took — scattered across many web servers’ log files — useful for A/B testing or evaluating a marketing campaign.',
      ],
      metrics: { load: 4 },
      scene: {
        nodes: {
          e1: { kind: 'log', x: 0, y: 0, label: 'server 1 log' }, e2: { kind: 'log', x: 0, y: 7, label: 'server 2 log' }, e3: { kind: 'log', x: 0, y: 14, label: 'server 3 log' },
          r: { kind: 'worker', x: 18, y: 7, label: 'Reducer', sub: 'group by session' },
        },
        groups: { sess: { x: 30, y: 4, label: 'session: user 104', dir: 'col', cw: 16, cells: ['login', 'view /x', 'view /z', 'logout'] } },
        links: { a: { from: 'e1', to: 'r' }, b: { from: 'e2', to: 'r' }, c: { from: 'e3', to: 'r' }, d: { from: 'r', to: 'sess' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'event', rate: 1 }],
      },
    },
    {
      short: 'Skew',
      tag: 'tradeoff',
      title: 'Handling skew: linchpin objects',
      body: [
        'Bringing everything for one key to one reducer breaks down when a key has a disproportionate amount of data — a <span class="term">linchpin object</span>, e.g. a celebrity with millions of followers. One overloaded reducer delays the whole job, since downstream jobs wait for every reducer to finish.',
        'Fix for joins: for the skewed input, route a linchpin’s records to a <i>random</i> reducer instead of a fixed hash; for the other join input, send that linchpin’s matching records to <i>all</i> reducers. Pig/Hive call this a <b>skew join</b>, Crunch a <b>sharded join</b>.',
        'Fix for grouping: do it in two MapReduce stages — stage 1 sends skewed-key records to random reducers and partially aggregates; stage 2 combines those partial aggregates into one final value per key.',
      ],
      scene: {
        nodes: {
          celeb: { kind: 'user', x: 0, y: 7, label: 'Celebrity', sub: 'linchpin', tags: [{ text: 'millions of replies', tone: 'red' }] },
          r1: { kind: 'worker', x: 18, y: 0, label: 'Reducer 1', state: 'hot', load: 0.95 },
          r2: { kind: 'worker', x: 18, y: 8, label: 'Reducer 2', load: 0.3 },
          r3: { kind: 'worker', x: 18, y: 16, label: 'Reducer 3', load: 0.3 },
        },
        links: { a: { from: 'celeb', to: 'r1', dash: true }, b: { from: 'celeb', to: 'r2' }, c: { from: 'celeb', to: 'r3' } },
        flows: [{ link: 'b', kind: 'event', rate: 2 }, { link: 'c', kind: 'event', rate: 2 }],
        notes: [{ x: 0, y: 20, w: 34, text: 'Skewed input → random reducer; the other input → broadcast to all reducers.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: reduce-side joins bring data together by key',
      body: ['Mappers extract keys, the shuffle brings matching records together, and the reducer does simple, single-threaded logic — joins and GROUP BY are the same mechanism, with skew handling needed when keys are unevenly popular.'],
      compare: {
        head: ['', 'Sort-merge join', 'GROUP BY / sessionization'],
        rows: [
          ['Mapper emits', 'join key → record', 'grouping key → record'],
          ['Reducer sees', 'merged records from both sides', 'all records in one group'],
          ['Breaks when', 'a linchpin key is huge (skew)', 'a linchpin key is huge (skew)'],
          ['Fix', 'random-route + broadcast', 'two-stage partial aggregation'],
        ],
      },
      quiz: {
        q: 'Why can the reducer in a sort-merge join hold just one user record in memory at a time?',
        options: ['Because the secondary sort guarantees the user record arrives before that user’s events, in order', 'Because reducers cache every user record from the whole job', 'Because MapReduce queries the user database directly'],
        answer: 0,
        explain: 'The framework’s sort (with an optional secondary sort) delivers the dimension record first, so the reducer remembers it in a variable while streaming through the matching events — no random-access network calls needed.',
      },
      scene: {
        nodes: {
          ma: { kind: 'worker', x: 0, y: 0, label: 'Mapper A' }, mu: { kind: 'worker', x: 0, y: 9, label: 'Mapper B' },
          r: { kind: 'worker', x: 20, y: 4, label: 'Reducer', sub: 'one key at a time' },
          out: { kind: 'file', x: 36, y: 4, label: 'Joined output' },
        },
        links: { a: { from: 'ma', to: 'r' }, b: { from: 'mu', to: 'r' }, c: { from: 'r', to: 'out' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'write', rate: 1 }],
      },
    },
  ],
};
