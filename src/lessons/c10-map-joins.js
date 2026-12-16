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
        'Reduce-side joins make no assumptions about the input — the mappers prepare whatever is thrown at them. The price is the full shuffle: partitioning, sorting, copying across the network, and merging on the reducer side, possibly spilling to disk more than once.',
        'If you <i>can</i> assume something about your input’s size, partitioning or sort order, a <span class="term">map-side join</span> skips reducers and sorting entirely: each mapper just reads one input block and writes one output — like a cut-down MapReduce job with no reduce phase.',
      ],
      scene: {
        nodes: {
          m: { kind: 'worker', x: 0, y: 0, label: 'Mapper' },
          sh: { kind: 'network', x: 13, y: 7, label: 'Shuffle', sub: 'sort + copy', state: 'hot' },
          r: { kind: 'worker', x: 26, y: 0, label: 'Reducer' },
        },
        links: { a: { from: 'm', to: 'sh' }, b: { from: 'sh', to: 'r' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'slow', rate: 1 }],
      },
    },
    {
      short: 'Broadcast hash',
      tag: 'technique',
      title: 'Broadcast hash join: small side fits in memory',
      body: [
        'When one input (e.g. the user database) is small enough to fit entirely in memory, each mapper loads it into a local hash table on startup, then streams the large input (activity events), looking up each record’s key directly.',
        'The small input is effectively <b>broadcast</b> to every mapper of the large side — hence the name. Supported as “replicated join” in Pig, “MapJoin” in Hive, and used in Impala. A variant stores the small side as a read-only on-disk index instead, relying on the OS page cache for near-memory speed without needing the whole thing to fit in RAM.',
      ],
      metrics: { partitions: 1 },
      scene: {
        nodes: {
          small: { kind: 'table', x: 0, y: 0, label: 'Users DB', sub: 'small, fits in RAM' },
          m1: { kind: 'worker', x: 16, y: 0, label: 'Mapper 1', sub: 'hash table loaded' },
          m2: { kind: 'worker', x: 16, y: 9, label: 'Mapper 2', sub: 'hash table loaded' },
          big: { kind: 'log', x: 32, y: 4, label: 'Activity events', sub: 'large, partitioned' },
        },
        links: { a: { from: 'small', to: 'm1' }, b: { from: 'small', to: 'm2' }, c: { from: 'big', to: 'm1' }, d: { from: 'big', to: 'm2' } },
        flows: [{ link: 'a', kind: 'event', rate: 1 }, { link: 'b', kind: 'event', rate: 1 }, { link: 'c', kind: 'read', rate: 2 }, { link: 'd', kind: 'read', rate: 2 }],
      },
    },
    {
      short: 'Partitioned hash',
      tag: 'technique',
      title: 'Partitioned hash join: matching partitions',
      body: [
        'If both inputs are partitioned the same way — e.g. both split by the last decimal digit of user ID into 10 partitions — the hash join can run per partition independently. Mapper 3 loads only the users whose ID ends in 3, then scans only the activity events for IDs ending in 3.',
        'Each mapper now loads a much smaller hash table, since it only needs one partition, not the whole small input. This requires both inputs to have the <b>same number of partitions</b>, keyed and hashed the same way — realistic when both came from prior MapReduce jobs that already grouped data this way. Hive calls this a <b>bucketed map join</b>.',
      ],
      metrics: { partitions: 10 },
      scene: {
        nodes: {
          u3: { kind: 'table', x: 0, y: 0, label: 'Users: id%10=3' },
          m3: { kind: 'worker', x: 16, y: 4, label: 'Mapper (partition 3)' },
          a3: { kind: 'log', x: 0, y: 9, label: 'Events: id%10=3' },
        },
        groups: { others: { x: 30, y: 2, label: 'partitions 0,1,2,…9', dir: 'col', cw: 14, cells: ['partition 0', 'partition 1', '…', 'partition 9'] } },
        links: { a: { from: 'u3', to: 'm3' }, b: { from: 'a3', to: 'm3' } },
        flows: [{ link: 'a', kind: 'read', rate: 1 }, { link: 'b', kind: 'read', rate: 1 }],
      },
    },
    {
      short: 'Merge join',
      tag: 'technique',
      title: 'Map-side merge join: both sides sorted too',
      body: [
        'If, in addition to matching partitions, both inputs are <b>sorted</b> on the join key, a mapper can perform the merge that a reducer would normally do: read both files incrementally in ascending key order, matching records as it goes — no need for either side to fit in memory.',
        'This usually means a prior job already left the data partitioned and sorted this way; the merge join could have lived in that job’s reduce stage, but it may still be run as its own map-only job — for instance if the sorted, partitioned data is also needed elsewhere.',
      ],
      scene: {
        nodes: {
          a: { kind: 'file', x: 0, y: 0, label: 'Sorted partition A' },
          b: { kind: 'file', x: 0, y: 9, label: 'Sorted partition B' },
          m: { kind: 'worker', x: 18, y: 4, label: 'Mapper', sub: 'incremental merge' },
          out: { kind: 'file', x: 34, y: 4, label: 'Joined output' },
        },
        links: { x: { from: 'a', to: 'm' }, y: { from: 'b', to: 'm' }, z: { from: 'm', to: 'out' } },
        flows: [{ link: 'x', kind: 'read', rate: 1 }, { link: 'y', kind: 'read', rate: 1 }, { link: 'z', kind: 'write', rate: 1 }],
      },
    },
    {
      short: 'Downstream layout',
      tag: 'insight',
      title: 'The join choice shapes downstream output',
      body: [
        'A reduce-side join’s output is partitioned and sorted by the join key. A map-side join’s output is partitioned the same way as its large input — one map task per file block of the large side, whether broadcast or partitioned hash join was used.',
        'That makes a map-side join’s physical layout matter beyond just this job: knowing the number of partitions and the sort/partition keys of a dataset is needed to pick the right join strategy. In the Hadoop ecosystem, <b>HCatalog</b> and the <b>Hive metastore</b> track this metadata.',
      ],
      scene: {
        nodes: {
          rj: { kind: 'file', x: 0, y: 0, label: 'Reduce-side output', sub: 'sorted by join key' },
          mj: { kind: 'file', x: 20, y: 0, label: 'Map-side output', sub: 'layout = large input' },
        },
        links: {},
        notes: [{ x: 0, y: 8, w: 40, text: 'Choice of join algorithm is not just a performance knob — it determines how the next job must read this output.' }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: skip the shuffle when you can assume layout',
      body: ['Map-side joins trade generality for speed: they need assumptions about size, partitioning or sort order, but then avoid sorting, copying and merging entirely.'],
      compare: {
        head: ['', 'Broadcast hash', 'Partitioned hash', 'Map-side merge'],
        rows: [
          ['Assumption', 'One side fits in RAM', 'Both same # partitions', 'Both partitioned + sorted'],
          ['Hash table size', 'Whole small input', 'One partition', 'None needed'],
          ['Also known as', 'Replicated join (Pig), MapJoin (Hive)', 'Bucketed map join (Hive)', '—'],
        ],
      },
      quiz: {
        q: 'What do partitioned hash join and map-side merge join both require that broadcast hash join does not?',
        options: ['Both inputs partitioned the same way, by the same key and hash function', 'The small input must fit in memory', 'A reduce phase'],
        answer: 0,
        explain: 'Broadcast only needs one side to be small. Partitioned and merge map-side joins instead require both inputs to already share the same number of partitions and partitioning key (merge join additionally needs sort order).',
      },
      scene: {
        nodes: {
          b: { kind: 'worker', x: 0, y: 0, label: 'Broadcast', sub: 'small fits in RAM' },
          p: { kind: 'worker', x: 15, y: 0, label: 'Partitioned', sub: 'matching partitions' },
          mm: { kind: 'worker', x: 30, y: 0, label: 'Merge', sub: 'partitioned + sorted' },
        },
        links: {},
      },
    },
  ],
};
