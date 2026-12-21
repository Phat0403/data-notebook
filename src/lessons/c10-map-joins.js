// Chapter 10 · Map-side joins (pp. 396–398)
export default {
  id: 'c10-map-joins',
  chapter: 10,
  order: 4,
  title: 'Map-Side Joins',
  summary: 'Skip the shuffle entirely: broadcast hash joins, partitioned hash joins, and map-side merge joins.',
  minutes: 12,
  level: 'intermediate',
  pages: '396–398',
  covers: ['Map-side joins'],
  legend: ['read'],
  metrics: [
    { id: 'partitions', label: 'Partitions per side', icon: 'Boxes' },
  ],
  goals: [
    { text: 'Reduce-side joins pay for sorting, copying and merging', step: 1 },
    { text: 'Broadcast hash join: small side fits in memory', step: 2 },
    { text: 'Partitioned hash join: same partitioning on both sides', step: 3 },
    { text: 'Map-side merge join: both sides partitioned and sorted', step: 4 },
    { text: 'Choice of join affects downstream output layout', step: 5 },
  ],
  steps: [
    {
      short: 'Cost of shuffle',
      tag: 'problem',
      title: 'Reduce-side joins are not free',
      body: [
        'If both datasets already put user 103 in partition 3, why send that user’s rows through another shuffle?',
        'A reduce-side join works even on unsorted, unrelated file layouts. It pays to partition and sort both sides, copy the partitions to reducers and merge them. Large sorts can spill to disk several times.',
        'A <span class="term">map-side join</span> skips that shuffle when the mapper can find every possible match itself. It must either read the entire other side or know which partition contains all matches. Reading those files may still cost network bandwidth.',
      ],
      scene: {
        nodes: {
          m: { kind: 'worker', x: 0, y: 0, label: 'Mapper', sub: 'prepares any input' },
          sh: { kind: 'network', x: 13, y: 7, label: 'Shuffle', sub: 'sort, copy, merge', state: 'hot' },
          r: { kind: 'worker', x: 26, y: 0, label: 'Reducer', sub: 'join happens here' },
        },
        links: { a: { from: 'm', to: 'sh' }, b: { from: 'sh', to: 'r' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'slow', rate: 1 }],
        notes: [{ x: 0, y: 13, w: 32, text: 'Map-side joins delete this path: no reducers, no sort.' }],
      },
    },
    {
      short: 'Broadcast hash',
      tag: 'technique',
      title: 'Broadcast hash join: small side fits in memory',
      body: [
        'Each mapper builds a hash table of the entire user snapshot, then probes it with the user ID of each event in its own block. This is a <b>broadcast hash join</b> (Pig replicated join, Hive MapJoin).',
        'Budget for the expanded hash table in <b>each mapper</b>, not the compressed file or the cluster’s total RAM. Many workers reading the same snapshot can cost more than shuffling a narrow projection of the data.',
        'If a key has several matches, store all of them and emit every matching pair. Overwriting an earlier entry silently drops rows.',
        'A local read-only index is an alternative when RAM is tight. Hot pages may stay in the OS cache, but cold lookups can incur disk I/O.',
      ],
      scene: {
        nodes: {
          small: { kind: 'table', x: 0, y: 4, label: 'Users DB', sub: 'small, entire copy', tags: [{ text: 'broadcast', tone: 'violet' }] },
          m1: { kind: 'worker', x: 16, y: 0, label: 'Mapper', sub: 'hash table of all users' },
          m2: { kind: 'worker', x: 16, y: 9, label: 'Mapper', sub: 'hash table of all users' },
          b1: { kind: 'log', x: 32, y: 0, label: 'Events block 1' },
          b2: { kind: 'log', x: 32, y: 9, label: 'Events block 2' },
        },
        links: {
          a: { from: 'small', to: 'm1', label: 'full copy' },
          b: { from: 'small', to: 'm2', label: 'full copy' },
          c: { from: 'b1', to: 'm1' },
          d: { from: 'b2', to: 'm2' },
        },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }, { link: 'c', kind: 'read', rate: 2 }, { link: 'd', kind: 'read', rate: 2 }],
        notes: [{ x: 0, y: 15, w: 34, text: 'Only the users table is copied to every mapper. Each mapper scans its own events block.' }],
      },
    },
    {
      short: 'Partitioned hash',
      tag: 'technique',
      title: 'Partitioned hash join: matching partitions',
      body: [
        'If both inputs are already partitioned the same way, the hash join can run on each partition by itself. The book’s example splits both the activity events and the user database by the last decimal digit of the user ID, so each side has ten partitions. Mapper 3 loads only the users whose ID ends in 3, then scans only the events whose user ID ends in 3.',
        'If the partitioning is right, every record that could match is in the same-numbered partition. Each mapper reads one partition from each input, so the hash table holds one partition, not the whole user table.',
        'For this one-to-one pairing, check the partition count, join key and partition function, including how keys are encoded. Two sets of ten files are not enough if one hashes text and the other hashes integers.',
        'Size the in-memory hash table for the largest user partition, not the average. An uneven split can exhaust one mapper’s memory even if nine others finish. Hive calls this a <b>bucketed map join</b>.',
      ],
      metrics: { partitions: 10 },
      scene: {
        nodes: {
          u3: { kind: 'table', x: 0, y: 0, label: 'Users ending 3', sub: '103, 113, …' },
          a3: { kind: 'log', x: 0, y: 9, label: 'Events ending 3', sub: 'user 103, user 113' },
          m3: { kind: 'worker', x: 18, y: 4, label: 'Mapper 3', sub: 'hash table of …3 only' },
        },
        links: { a: { from: 'u3', to: 'm3' }, b: { from: 'a3', to: 'm3' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }],
        notes: [{ x: 18, y: 12, w: 16, text: 'Digits 0–2 and 4–9 are other mappers. Key 104 does not meet here.' }],
      },
    },
    {
      short: 'Merge join',
      tag: 'technique',
      title: 'Map-side merge join: both sides sorted too',
      body: [
        'Use matching partitions and the <b>same ordering</b> on the join key within each partition. A numeric sort puts 2 before 10; a text sort can do the opposite. A merge that assumes both inputs are numeric could skip a match.',
        'Trace the inner join below: match 101 once, keep profile 104 for both events, then skip 173 because no event remains. Each side advances in key order.',
        'Neither whole partition must fit in RAM. With duplicates on both sides, however, emitting every pair may require buffering or spilling a group of equal keys.',
      ],
      scene: {
        nodes: {
          a: { kind: 'file', x: 0, y: 0, label: 'Users, sorted', sub: '101, then 104, then 173' },
          b: { kind: 'file', x: 0, y: 9, label: 'Events, sorted', sub: '101, then 104, then 104' },
          m: { kind: 'worker', x: 18, y: 4, label: 'Mapper', sub: 'match equal keys' },
          out: { kind: 'file', x: 32, y: 4, label: '3 matches', sub: '101, 104, 104' },
        },
        links: { x: { from: 'a', to: 'm' }, y: { from: 'b', to: 'm' }, z: { from: 'm', to: 'out' } },
        flows: [{ link: 'x', kind: 'read', rate: 1 }, { link: 'y', kind: 'read', rate: 1 }, { link: 'z', kind: 'write', rate: 1 }],
        notes: [{ x: 0, y: 15, w: 32, text: 'Both files are already in key order. The mapper walks them together.' }],
      },
    },
    {
      short: 'Downstream layout',
      tag: 'insight',
      title: 'The join choice shapes downstream output',
      body: [
        'Suppose clicks arrive in time order. Broadcasting profiles enriches the clicks but does not sort them by user. A downstream merge by user ID cannot rely on that output.',
        'If the join emits rows in input order and retains the keys, a map-side join can preserve the large input’s layout. A reduce-side join can preserve the shuffle’s partitioning and ordering by join key within each partition. Neither guarantees a globally sorted file.',
        'Check what the writer actually preserved: partition count, key, partition function and sort order. The file format and directory name alone do not establish the contract.',
        'In the Hadoop ecosystem, <b>HCatalog</b> and the <b>Hive metastore</b> keep that metadata.',
      ],
      scene: {
        nodes: {
          rj: { kind: 'file', x: 0, y: 0, label: 'Reduce-side output', sub: 'can retain shuffle order' },
          mj: { kind: 'file', x: 20, y: 0, label: 'Map-side output', sub: 'can retain input order' },
        },
        links: {},
        notes: [{ x: 0, y: 8, w: 34, text: 'The next job has to read whichever layout this join actually wrote.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: skip the shuffle when you can assume layout',
      body: ['Without a useful layout or a small input, shuffle both sides. Otherwise ask: can each mapper build the whole lookup table, build just its partition, or scan two ordered partitions together?'],
      compare: {
        head: ['', 'Broadcast hash', 'Partitioned hash', 'Map-side merge'],
        rows: [
          ['Assumption', 'Full table fits per mapper', 'Aligned partitions; build partition fits', 'Aligned partitions, same key order'],
          ['Hash table', 'The whole small input', 'One partition', 'None — scan in key order'],
          ['Also known as', 'Pig replicated join, Hive MapJoin', 'Hive bucketed map join', '—'],
        ],
      },
      quiz: {
        q: 'What do partitioned hash join and map-side merge join both require that broadcast hash join does not?',
        options: ['Matching partitions on the join key', 'The whole smaller input must fit in memory', 'A reduce phase'],
        answer: 0,
        explain: 'Broadcast sends every mapper the complete lookup table. For paired partitions, the same key must reach the same partition on each side. Hash join needs room for one build partition; merge join needs compatible ordering.',
      },
      scene: {
        nodes: {
          small: { kind: 'table', x: 0, y: 0, label: 'All users', sub: 'broadcast' },
          blk: { kind: 'log', x: 0, y: 8, label: 'One events block' },
          mb: { kind: 'worker', x: 14, y: 4, label: 'Broadcast join' },
          both: { kind: 'table', x: 28, y: 0, label: 'Both sides …3' },
          mp: { kind: 'worker', x: 28, y: 8, label: 'Mapper 3', sub: 'same hash' },
        },
        links: {
          a: { from: 'small', to: 'mb', label: 'full copy' },
          b: { from: 'blk', to: 'mb' },
          c: { from: 'both', to: 'mp' },
        },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 2 }],
        notes: [{ x: 0, y: 14, w: 34, text: 'Merge join is the …3 case with both files already sorted on the user ID.' }],
      },
    },
  ],
};
