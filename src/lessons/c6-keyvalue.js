// Chapter 6 · Partitioning of key-value data: key range and hash partitioning (pp. 193–198, Figures 6-2, 6-3)
const encyclopedia = {
  v: {
    x: 0, y: 0, label: 'Encyclopedia volumes', dir: 'row', cw: 7, ch: 4, gap: 0.6,
    cells: [
      { t: 'A-ak–Bayes', sub: 'vol 1' }, { t: 'Bayeu–Ceanothus', sub: 'vol 2' }, { t: 'Ceara–Deluc', sub: 'vol 3' },
      { t: 'Delusion–Frenssen', sub: 'vol 4' }, { t: '…', sub: '…' }, { t: 'Trudeau–Zywiec', sub: 'vol 12' },
    ],
  },
};

const hashFig = {
  h: {
    x: 0, y: 7, label: 'MD5 hash (first 2 bytes)', dir: 'row', cw: 9, gap: 0.4,
    cells: [
      { t: '"…17:08:10" → 7,372' }, { t: '"…17:08:11" → 18,805' }, { t: '"…17:08:12" → 50,537' },
    ],
  },
  p: {
    x: 0, y: 13, label: 'Partitions by hash range (0 – 65,535)', dir: 'row', cw: 8, gap: 0.3,
    cells: [
      { t: 'p0', sub: '0–8191' }, { t: 'p1', sub: '8192–16383' }, { t: 'p2', sub: '…', mark: 'hit' }, { t: 'p3' }, { t: 'p4' }, { t: 'p5' }, { t: 'p6' }, { t: 'p7', sub: '…–65535' },
    ],
  },
};

export default {
  id: 'c6-keyvalue',
  chapter: 6,
  order: 2,
  title: 'Partitioning by Key Range and by Hash',
  summary: 'Two strategies for key-value partitioning, each with its own hot-spot risk and trade-off on range queries.',
  minutes: 14,
  level: 'intermediate',
  pages: '193–198',
  covers: ['Partitioning by key range', 'Partitioning by hash of key', 'Skewed workloads and relieving hot spots'],
  legend: ['write', 'req'],
  metrics: [
    { id: 'range', label: 'Range queries', icon: 'ListTree' },
    { id: 'skew', label: 'Skew risk', icon: 'Flame' },
    { id: 'hot', label: 'Partitions', icon: 'Boxes' },
  ],
  goals: [
    { text: 'Key range partitioning: sorted, like encyclopedia volumes', step: 1 },
    { text: 'Hot spot risk: a sensor time series writing to “today”', step: 3 },
    { text: 'Hash partitioning spreads load but loses range queries', step: 5 },
    { text: 'Cassandra’s compound key: hash + sorted range in one', step: 6 },
    { text: 'Relieving a single hot key with a random suffix', step: 8 },
  ],
  steps: [
    {
      short: 'Encyclopedia',
      tag: 'setup',
      title: 'Partitioning by key range (Figure 6-2)',
      body: [
        'Assign each partition a continuous range of keys, from some minimum to some maximum, like the volumes of a paper encyclopedia. If you know the boundaries, you can go directly to the right partition — or pick the right book off the shelf.',
        'Ranges are not evenly spaced: volume 1 covers A and B, but volume 12 covers T, U, V, X, Y, Z. Boundaries must <b>adapt to the data</b>, chosen manually or automatically. Used by <b>BigTable, HBase, RethinkDB, MongoDB</b> (before v2.4).',
      ],
      metrics: { range: 'good', skew: 'low', hot: 12 },
      scene: { groups: encyclopedia },
    },
    {
      short: 'Sorted keys',
      tag: 'technique',
      title: 'Sorted keys make range scans easy',
      body: [
        'Within a partition, keep keys in sorted order (SSTables). This makes range scans efficient, and lets you treat the key as a concatenated index to fetch several related records in one query.',
        'Example: a sensor network keyed by <code>year-month-day-hour-minute-second</code>. A range scan easily fetches all readings from a given month.',
      ],
      metrics: { range: 'good', skew: 'low', hot: null },
      scene: {
        groups: {
          sst: {
            x: 2, y: 2, label: 'Partition: sorted by timestamp', dir: 'col', cw: 20,
            cells: ['2014-04-19 17:08:10', '2014-04-19 17:08:11', '2014-04-19 17:08:12', { t: '… one month …', mark: 'hit' }, '2014-05-19 09:00:00'],
          },
        },
        notes: [{ x: 24, y: 6, w: 12, text: 'Range query: “all May readings” = one contiguous scan.' }],
      },
    },
    {
      short: 'Hot today',
      tag: 'problem',
      title: 'Hot spot: all writes go to “today”',
      body: [
        'If the key is a timestamp and partitions are per-day ranges, every new reading — written as it happens — lands in <b>today’s</b> partition. That partition is overloaded with writes while every other day sits idle.',
      ],
      callout: { kind: 'warn', text: 'The downside of key-range partitioning: certain access patterns create hot spots.' },
      metrics: { range: 'good', skew: 'high', hot: null },
      bad: ['skew'],
      scene: {
        groups: {
          days: {
            x: 2, y: 2, label: 'Partitions by day', dir: 'row', cw: 7,
            cells: [{ t: 'Apr 17' }, { t: 'Apr 18' }, { t: 'Apr 19 (today)', mark: 'hit', tone: 'red' }],
          },
        },
        nodes: { s: { kind: 'stream', x: 12, y: 10, label: 'Sensors writing now', state: 'hot' } },
        links: { w: { from: 's', to: 'days.2' } },
        flows: [{ link: 'w', kind: 'write', rate: 4 }],
      },
    },
    {
      short: 'Fix: prefix',
      tag: 'solution',
      title: 'Fix: prefix the key with the sensor name',
      body: [
        'Partition first by <b>sensor name</b>, then by time. With many sensors active at once, write load spreads evenly across partitions.',
        'Trade-off: fetching several sensors’ readings in a time range now needs a <b>separate range query per sensor name</b> instead of one scan.',
      ],
      metrics: { range: 'per-sensor', skew: 'low', hot: null },
      good: ['skew'],
      scene: {
        groups: {
          p0: { x: 0, y: 2, label: 'sensor-A · time', dir: 'col', cw: 10, cells: ['A · 17:08:10', 'A · 17:08:11'] },
          p1: { x: 12, y: 2, label: 'sensor-B · time', dir: 'col', cw: 10, cells: ['B · 17:08:10', 'B · 17:08:11'] },
          p2: { x: 24, y: 2, label: 'sensor-C · time', dir: 'col', cw: 10, cells: ['C · 17:08:10', 'C · 17:08:11'] },
        },
        notes: [{ x: 4, y: 9, w: 30, text: 'Writes spread across sensors. Reading "all sensors, this hour" now needs one query per sensor.' }],
      },
    },
    {
      short: 'By hash',
      tag: 'technique',
      title: 'Partitioning by hash of key (Figure 6-3)',
      body: [
        'Many stores hash each key instead. A good hash function takes skewed input and spreads it <b>uniformly</b> across a range, e.g. a 32-bit hash gives numbers 0 to 2³²−1, even for near-identical keys like consecutive timestamps.',
        'Assign each partition a range of <i>hashes</i> rather than a range of keys. Boundaries can be evenly spaced or pseudo-random — the pseudo-random case is sometimes called <span class="term">consistent hashing</span>, though the book recommends avoiding that confusing term (it is rarely used accurately for databases).',
      ],
      callout: { kind: 'book', text: 'Cassandra and MongoDB use MD5; Voldemort uses Fowler–Noll–Vo. The hash need not be cryptographically strong.' },
      metrics: { range: 'lost', skew: 'low', hot: 8 },
      scene: { groups: hashFig },
    },
    {
      short: 'Lost order',
      tag: 'tradeoff',
      title: 'The cost: range queries are gone',
      body: [
        'Hashing destroys key adjacency: keys that were next to each other are now scattered across all partitions. In MongoDB’s hash-sharding mode, a range query must go to <b>all</b> partitions. <b>Riak, Couchbase and Voldemort</b> don’t support primary-key range queries at all.',
      ],
      metrics: { range: 'lost', skew: 'low', hot: null },
      bad: ['range'],
      scene: {
        nodes: {
          q: { kind: 'client', x: 14, y: 0, label: 'Range query', sub: 'keys 100–200' },
          a: { kind: 'db', x: 0, y: 9, label: 'p0' }, b: { kind: 'db', x: 10, y: 9, label: 'p1' },
          c: { kind: 'db', x: 20, y: 9, label: 'p2' }, d: { kind: 'db', x: 30, y: 9, label: 'p3' },
        },
        links: { a1: { from: 'q', to: 'a' }, a2: { from: 'q', to: 'b' }, a3: { from: 'q', to: 'c' }, a4: { from: 'q', to: 'd' } },
        flows: [{ link: 'a1', kind: 'req' }, { link: 'a2', kind: 'req' }, { link: 'a3', kind: 'req' }, { link: 'a4', kind: 'req' }],
      },
    },
    {
      short: 'Cassandra',
      tag: 'case',
      title: 'Cassandra’s compromise: compound keys',
      body: [
        'A table can declare a <b>compound primary key</b> of several columns. Only the <b>first column</b> is hashed to pick the partition; the rest form a concatenated index that sorts the data <i>within</i> that partition’s SSTables.',
        'So you cannot range-scan the first column, but given a fixed value for it, you get an efficient range scan on the rest. Example: key <code>(user_id, update_timestamp)</code> — one user’s updates land on one partition, sorted by time, so “this user’s updates this week” is one efficient scan.',
      ],
      metrics: { range: 'per-partition', skew: 'low', hot: null },
      scene: {
        groups: {
          part: {
            x: 2, y: 2, label: 'Partition for hash(user_id = 42)', dir: 'col', cw: 20,
            cells: [{ t: '(42, 09:00) update A' }, { t: '(42, 09:05) update B', mark: 'hit' }, { t: '(42, 09:10) update C', mark: 'hit' }],
          },
        },
        notes: [{ x: 24, y: 4, w: 12, text: 'Different users land on different partitions; within a user, sorted by timestamp.' }],
      },
    },
    {
      short: 'Celebrity',
      tag: 'problem',
      title: 'Skew that hashing cannot fix: the celebrity problem',
      body: [
        'Hashing reduces hot spots but cannot remove them: if every read and write targets the <b>same key</b>, all requests still land on one partition — hashing an identical key always gives the identical hash.',
        'Example: a celebrity with millions of followers triggers a storm of writes to one key (their user ID, or the ID of a viral post). Most systems today cannot compensate automatically — it’s the application’s job.',
      ],
      metrics: { range: 'per-partition', skew: 'high', hot: null },
      bad: ['skew'],
      scene: {
        nodes: {
          c: { kind: 'users', x: 14, y: 0, label: 'Millions of fans', sub: 'writing to one key' },
          p: { kind: 'db', x: 14, y: 10, label: 'Partition', sub: 'key: celebrity_id', state: 'hot', load: 1 },
        },
        links: { w: { from: 'c', to: 'p' } },
        flows: [{ link: 'w', kind: 'write', rate: 6 }],
      },
    },
    {
      short: 'Random suffix',
      tag: 'solution',
      title: 'Relieving a hot key with a random suffix',
      body: [
        'Append a small random number to the start or end of a known-hot key. Just a <b>two-digit decimal</b> (00–99) splits writes evenly across 100 keys, landing on different partitions.',
        'Cost: reads must now fetch and combine <b>all 100</b> sub-keys. It also needs bookkeeping — only hot keys should pay this overhead, so you must track which keys are split.',
      ],
      callout: { kind: 'insight', text: 'Future systems may auto-detect and compensate for skew; today, it’s a trade-off you design by hand.' },
      metrics: { range: 'per-partition', skew: 'low', hot: 100 },
      good: ['skew'],
      scene: {
        nodes: { c: { kind: 'users', x: 14, y: 0, label: 'Millions of fans' } },
        groups: {
          keys: {
            x: 2, y: 8, label: 'celebrity_id split into 100 keys', dir: 'row', cw: 6,
            cells: [{ t: 'id-00' }, { t: 'id-01' }, { t: 'id-02' }, { t: '…', mark: 'ghost' }, { t: 'id-99' }],
          },
        },
        links: { w0: { from: 'c', to: 'keys.0' }, w1: { from: 'c', to: 'keys.1' }, w2: { from: 'c', to: 'keys.2' }, w4: { from: 'c', to: 'keys.4' } },
        flows: [{ link: 'w0', kind: 'write' }, { link: 'w1', kind: 'write' }, { link: 'w2', kind: 'write' }, { link: 'w4', kind: 'write' }],
        notes: [{ x: 4, y: 13, w: 26, text: 'A read must gather all 100 sub-keys and merge them.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: key range vs. hash',
      body: ['Key-range partitioning keeps order at the cost of hot ranges; hash partitioning spreads load at the cost of range queries. Cassandra’s compound key and the random-suffix trick are the two main escape hatches.'],
      compare: {
        head: ['', 'Key range', 'Hash of key'],
        rows: [
          ['Range queries', 'Efficient, contiguous scan', 'Lost (or per-partition only)'],
          ['Hot spot risk', 'Yes — sequential keys (e.g. timestamps)', 'Only for a single very hot key'],
          ['Used by', 'BigTable, HBase, RethinkDB', 'Cassandra, MongoDB (hash mode), Riak'],
          ['Escape hatch', 'Prefix key (e.g. sensor name)', 'Compound key (Cassandra) or random suffix'],
        ],
      },
      quiz: {
        q: 'In Cassandra’s compound key (user_id, update_timestamp), what determines the partition?',
        options: ['Only the hash of user_id', 'The hash of the full compound key', 'update_timestamp, range-partitioned'],
        answer: 0,
        explain: 'Only the first column is hashed to pick the partition; the remaining columns just sort the data within that partition.',
      },
      metrics: { range: 'per-partition', skew: 'low', hot: null },
      scene: { groups: hashFig },
    },
  ],
};
