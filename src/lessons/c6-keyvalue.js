// Chapter 6 · Partitioning of key-value data: key range and hash partitioning (pp. 193–198, Figures 6-2, 6-3)
const encyclopedia = {
  v: {
    x: 0, y: 0, label: 'Encyclopedia volumes', dir: 'row', cw: 7, ch: 4, gap: 0.6,
    cells: [
      { t: 'A-ak–Bayes', sub: 'vol 1' }, { t: 'Bayeu–Ceanothus', sub: 'vol 2' }, { t: 'Ceara–Deluc', sub: 'vol 3', mark: 'hit' },
      { t: 'Delusion–Frenssen', sub: 'vol 4' }, { t: '…', sub: '…' }, { t: 'Trudeau–Zywiec', sub: 'vol 12' },
    ],
  },
};

// Figure 6-3: first 2 bytes of MD5, eight even ranges across 0–65,535.
// 7,372 → p0, 18,805 → p2, 50,537 → p6.
const hashFig = {
  h: {
    x: 0, y: 1, label: 'Timestamp key → hash', dir: 'row', cw: 9, gap: 0.4,
    cells: [
      { t: '17:08:10', sub: '7,372 → p0' },
      { t: '17:08:11', sub: '18,805 → p2' },
      { t: '17:08:12', sub: '50,537 → p6' },
    ],
  },
  p: {
    x: 0, y: 8, label: 'Even hash ranges, 0–65,535', dir: 'row', cw: 8, gap: 0.3,
    cells: [
      { t: 'p0', sub: '0–8,191', mark: 'hit' },
      { t: 'p1', sub: '–16,383' },
      { t: 'p2', sub: '18,805', mark: 'hit' },
      { t: 'p3', sub: '–32,767' },
      { t: 'p4', sub: '…' },
      { t: 'p5', sub: '–49,151' },
      { t: 'p6', sub: '50,537', mark: 'hit' },
      { t: 'p7', sub: '–65,535' },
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
        'Give each partition a continuous range of keys, from some minimum to some maximum, like the volumes of a paper encyclopedia. If you know the boundaries, you know which partition holds a key. You can then ask that node directly.',
        'The ranges are not evenly spaced, because the data is not even. Volume 1 holds words starting with A and B, while volume 12 holds T, U, V, X, Y, and Z. Boundaries have to adapt to the data, or some volumes are much bigger than others.',
        'An administrator can choose the boundaries, or the database can. BigTable, HBase, RethinkDB, and MongoDB before version 2.4 use this. The key <b>Deluc</b> falls in volume 3, Ceara–Deluc.',
      ],
      metrics: { range: 'good', skew: 'low', hot: 12 },
      scene: {
        nodes: { k: { kind: 'doc', x: 16, y: 10, label: 'Deluc', sub: 'look up this key' } },
        groups: encyclopedia,
        links: { a: { from: 'k', to: 'v.2' } },
        flows: [{ link: 'a', kind: 'req' }],
        notes: [{ x: 22, y: 14, w: 12, text: 'Deluc lands in volume 3.' }],
      },
    },
    {
      short: 'Sorted keys',
      tag: 'technique',
      title: 'Sorted keys make range scans easy',
      body: [
        'Inside a partition, keep the keys sorted, as in an SSTable. A range scan is then a contiguous read. You can also treat the key as a concatenated index and fetch several related records in one query.',
        'A sensor network can use the timestamp as the key: year-month-day-hour-minute-second. One range scan then fetches every reading from a given month.',
      ],
      metrics: { range: 'good', skew: 'low', hot: null },
      scene: {
        groups: {
          sst: {
            x: 2, y: 2, label: 'Partition: sorted by timestamp', dir: 'col', cw: 20,
            cells: ['2014-04-19 17:08:10', '2014-04-19 17:08:11', '2014-04-19 17:08:12', { t: '… one month …', mark: 'hit' }, '2014-05-19 09:00:00'],
          },
        },
        notes: [{ x: 24, y: 6, w: 12, text: '“All readings in May” is one contiguous scan.' }],
      },
    },
    {
      short: 'Hot today',
      tag: 'problem',
      title: 'Hot spot: all writes go to “today”',
      body: [
        'Key-range partitioning can create hot spots. If the key is a timestamp and each partition is one day, every new reading is written as it happens.',
        'All of those writes land in <b>today’s</b> partition. That partition is overloaded. The other days sit idle.',
      ],
      callout: { kind: 'warn', text: 'Writes arrive as they happen, so every new timestamp falls in the partition for today.' },
      metrics: { range: 'good', skew: 'high', hot: 3 },
      bad: ['skew'],
      scene: {
        groups: {
          days: {
            x: 2, y: 2, label: 'Partitions by day', dir: 'row', cw: 7,
            cells: [{ t: 'Apr 17' }, { t: 'Apr 18' }, { t: 'Apr 19 (today)', mark: 'hit', tone: 'red' }],
          },
        },
        nodes: { s: { kind: 'stream', x: 12, y: 10, label: 'Key = now', sub: '2014-04-19…', state: 'hot' } },
        links: { w: { from: 's', to: 'days.2' } },
        flows: [{ link: 'w', kind: 'write', rate: 4 }],
      },
    },
    {
      short: 'Fix: prefix',
      tag: 'solution',
      title: 'Fix: prefix the key with the sensor name',
      body: [
        'Do not use the timestamp as the first element of the key. Put the sensor name first, then the time. Partitioning is then by sensor, and time only sorts inside that sensor.',
        'If many sensors are active at once, the writes spread across partitions. A query for several sensors in one time window is no longer one scan. It is a separate range query for each sensor name.',
      ],
      metrics: { range: 'per-sensor', skew: 'low', hot: null },
      good: ['skew'],
      scene: {
        groups: {
          p0: { x: 0, y: 2, label: 'sensor-A · time', dir: 'col', cw: 10, cells: [{ t: 'A · 17:08:10', mark: 'hit' }, 'A · 17:08:11'] },
          p1: { x: 12, y: 2, label: 'sensor-B · time', dir: 'col', cw: 10, cells: [{ t: 'B · 17:08:10', mark: 'hit' }, 'B · 17:08:11'] },
          p2: { x: 24, y: 2, label: 'sensor-C · time', dir: 'col', cw: 10, cells: [{ t: 'C · 17:08:10', mark: 'hit' }, 'C · 17:08:11'] },
        },
        notes: [{ x: 4, y: 9, w: 28, text: 'Key A·17:08:10 stays on A. All sensors this hour: one query per sensor.' }],
      },
    },
    {
      short: 'By hash',
      tag: 'technique',
      title: 'Partitioning by hash of key (Figure 6-3)',
      body: [
        'Many datastores pick the partition from a hash of the key, because key ranges can skew. A good hash spreads skewed input uniformly.',
        'A 32-bit hash returns a number from 0 to 2³²−1, and similar strings still land far apart. It does not need to be cryptographic.',
        'Each partition owns a range of <i>hashes</i>, not a range of keys. Figure 6-3 uses the first two bytes of MD5, so the numbers run from 0 to 65,535, in eight even partitions.',
        '17:08:10 hashes to 7,372 and lands in p0. 17:08:11 hashes to 18,805 and lands in p2. 17:08:12 hashes to 50,537 and lands in p6.',
        'Boundaries can be evenly spaced, or chosen pseudo-randomly. Pseudo-random boundaries are sometimes called <span class="term">consistent hashing</span>. That approach does not work very well for databases, and it is rarely used.',
        'Docs that still say consistent hashing are usually inaccurate. Call this hash partitioning.',
      ],
      callout: { kind: 'book', text: 'Cassandra and MongoDB use MD5. Voldemort uses Fowler–Noll–Vo.' },
      metrics: { range: 'lost', skew: 'low', hot: 8 },
      scene: {
        groups: hashFig,
        links: {
          a: { from: 'h.0', to: 'p.0' },
          b: { from: 'h.1', to: 'p.2' },
          c: { from: 'h.2', to: 'p.6' },
        },
        flows: [
          { link: 'a', kind: 'write' },
          { link: 'b', kind: 'write' },
          { link: 'c', kind: 'write' },
        ],
      },
    },
    {
      short: 'Lost order',
      tag: 'tradeoff',
      title: 'The cost: range queries are gone',
      body: [
        'Hashing scatters keys that used to sit next to each other. Their sort order is gone, so an efficient range query is gone too.',
        'In MongoDB hash-sharding mode, any range query is sent to all partitions. Riak, Couchbase, and Voldemort do not support range queries on the primary key at all.',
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
        notes: [{ x: 2, y: 14, w: 28, text: 'Adjacent keys are not on one partition, so every partition is asked.' }],
      },
    },
    {
      short: 'Cassandra',
      tag: 'case',
      title: 'Cassandra’s compromise: compound keys',
      body: [
        'Cassandra sits between the two strategies with a <b>compound primary key</b>. Only the first column is hashed, and that hash picks the partition. The other columns sort rows inside that partition’s SSTables.',
        'You cannot range-scan the first column. If the query fixes the first column, it can range-scan the others efficiently.',
        'On a social site, the key (user_id, update_timestamp) stores one user’s updates on one partition, ordered by time. Different users can sit on different partitions. “This user’s updates this week” is one scan.',
      ],
      metrics: { range: 'per-partition', skew: 'low', hot: null },
      scene: {
        groups: {
          part: {
            x: 2, y: 2, label: 'Partition for hash(user_id = 42)', dir: 'col', cw: 20,
            cells: [{ t: '(42, 09:00) update A' }, { t: '(42, 09:05) update B', mark: 'hit' }, { t: '(42, 09:10) update C', mark: 'hit' }],
          },
        },
        notes: [{ x: 24, y: 4, w: 12, text: 'user 42 stays on this partition, sorted by timestamp.' }],
      },
    },
    {
      short: 'Celebrity',
      tag: 'problem',
      title: 'Skew that hashing cannot fix: the celebrity problem',
      body: [
        'Hashing reduces hot spots. It cannot remove them: if every read and write uses the same key, every request still goes to one partition, because identical keys have the same hash.',
        'A celebrity with millions of followers can cause that storm, on their user id or on the id of one post. Most data systems cannot compensate automatically. The application has to reduce the skew.',
      ],
      metrics: { range: 'per-partition', skew: 'high', hot: 1 },
      bad: ['skew'],
      scene: {
        nodes: {
          c: { kind: 'users', x: 14, y: 0, label: 'Millions of fans', sub: 'one key' },
          p: { kind: 'db', x: 14, y: 10, label: 'One partition', sub: 'hash(celebrity_id)', state: 'hot', load: 1 },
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
        'If a key is known to be hot, add a random number at the beginning or the end. A two-digit decimal splits the writes across 100 keys, which can land on different partitions.',
        'Reads then have to fetch all 100 keys and combine them. Only the few hot keys should pay that cost, so the application has to track which keys are split.',
      ],
      callout: { kind: 'insight', text: 'Data systems may one day detect this skew and compensate. For now the application chooses the trade-off.' },
      metrics: { range: 'per-partition', skew: 'low', hot: '100 keys' },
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
        notes: [{ x: 4, y: 13, w: 26, text: 'A read fetches all 100 keys and combines them.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: key range vs. hash',
      body: [
        'Key range keeps nearby keys together, so a range scan is one read and a timestamp key can overload one partition. Hashing spreads those keys, so a primary-key range query no longer has one partition to ask.',
        'A compound key sorts rows inside one hashed partition. A random suffix is only for a key you already know is hot.',
      ],
      compare: {
        head: ['', 'Key range', 'Hash of key'],
        rows: [
          ['Range queries', 'Efficient, one contiguous scan', 'Lost: ask every partition, or unsupported'],
          ['Hot spot risk', 'Keys that are close, such as timestamps', 'A single very hot key still sticks'],
          ['Used by', 'BigTable, HBase, RethinkDB, MongoDB before 2.4', 'MongoDB hash mode; Riak, Couchbase, Voldemort'],
          ['Relief', 'Prefix the key, such as sensor name', 'Cassandra compound key, or 2 random digits'],
        ],
      },
      quiz: {
        q: 'In Cassandra’s compound key (user_id, update_timestamp), what determines the partition?',
        options: ['Only the hash of user_id', 'The hash of the full compound key', 'update_timestamp, range-partitioned'],
        answer: 0,
        explain: 'Only the first column is hashed to pick the partition. The other columns sort the rows inside that partition.',
      },
      metrics: { range: 'per-partition', skew: 'low', hot: 8 },
      scene: {
        groups: hashFig,
        links: {
          a: { from: 'h.0', to: 'p.0' },
          b: { from: 'h.1', to: 'p.2' },
          c: { from: 'h.2', to: 'p.6' },
        },
        flows: [
          { link: 'a', kind: 'write' },
          { link: 'b', kind: 'write' },
          { link: 'c', kind: 'write' },
        ],
      },
    },
  ],
};
