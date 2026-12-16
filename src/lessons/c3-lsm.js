// Chapter 3 · SSTables and LSM-trees (pp. 74–77, Figures 3-4, 3-5)
export default {
  id: 'c3-lsm',
  chapter: 3,
  order: 2,
  title: 'SSTables and LSM-Trees',
  summary: 'Sort each segment by key and merging, range queries and compact in-memory indexes all become cheap — the idea behind LevelDB, RocksDB and Cassandra.',
  minutes: 13,
  level: 'intermediate',
  pages: '74–77',
  covers: ['SSTables and LSM-trees'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'seg', label: 'On-disk segments', icon: 'Layers' },
    { id: 'miss', label: 'Disk reads / miss', icon: 'Search' },
  ],
  goals: [
    { text: 'Sorted segments: Sorted String Tables (SSTables)', step: 1 },
    { text: 'Merging sorted segments is cheap, like mergesort', step: 2 },
    { text: 'A sparse in-memory index is enough when data is sorted', step: 3 },
    { text: 'Memtable, WAL and background merging: the LSM-tree recipe', step: 5 },
    { text: 'Bloom filters avoid wasted disk reads for missing keys', step: 7 },
  ],
  steps: [
    {
      short: 'Sort it',
      tag: 'setup',
      title: 'One change: sort each segment by key',
      body: [
        'Require that key-value pairs within a segment file are <b>sorted by key</b>, and that each key appears once per merged segment. This format is a <span class="term">Sorted String Table</span>, or <b>SSTable</b>.',
        'It looks like it breaks sequential writes, but the trick is to sort in memory first and write sorted runs to disk — covered in a moment.',
      ],
      metrics: { seg: null, miss: null },
      scene: {
        groups: {
          unsorted: { x: 0, y: 2, dir: 'row', cw: 5.2, label: 'Hash-indexed segment: any order', cells: ['mew: 1078', 'purr: 2103', 'yawn: 511', 'mew: 1081'] },
          sorted: { x: 0, y: 9, dir: 'row', cw: 5.2, label: 'SSTable: sorted by key', cells: [{ t: 'mew: 1078', tone: 'green' }, { t: 'mew: 1081', tone: 'green' }, { t: 'purr: 2103', tone: 'green' }, { t: 'yawn: 511', tone: 'green' }] },
        },
      },
    },
    {
      short: 'Merge sort',
      tag: 'technique',
      title: 'Merging segments like mergesort (Figure 3-4)',
      body: [
        'Merging sorted segments is simple and efficient even when files are bigger than memory: read inputs side-by-side, repeatedly copy the lowest key to the output.',
        'If a key appears in several segments, all values in one segment are necessarily more recent than another (merging adjacent segments) — so keep the value from the <b>most recent</b> segment and discard the rest.',
      ],
      metrics: { seg: 3, miss: 3 },
      scene: {
        groups: {
          s1: { x: 0, y: 1, dir: 'row', label: 'Segment 1', cells: ['handbag: 8786', 'handful: 40308', 'handicap: 65995', 'handkerchief: 16324'] },
          s2: { x: 0, y: 5.5, dir: 'row', label: 'Segment 2', cells: ['handful: 44662', 'handicap: 70836', { t: 'handiwork: 45521', tone: 'teal' }, 'handlebars: 3869'] },
          s3: { x: 0, y: 10, dir: 'row', label: 'Segment 3', cells: ['handcuffs: 2729', 'handful: 42307', { t: 'handiwork: 16912', mark: 'dead' }, 'handkerchief: 20952'] },
          m: { x: 0, y: 16, dir: 'row', label: 'Merged (newest value per key wins)', cells: ['handbag: 8786', 'handcuffs: 2729', { t: 'handful: 44662', tone: 'green' }, { t: 'handiwork: 45521', tone: 'green' }, '…'] },
        },
        links: { a: { from: 's1', to: 'm' }, b: { from: 's2', to: 'm' }, c: { from: 's3', to: 'm' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.5 }, { link: 'b', kind: 'write', rate: 0.5 }, { link: 'c', kind: 'write', rate: 0.5 }],
      },
    },
    {
      short: 'Sparse index',
      tag: 'technique',
      title: 'A sparse in-memory index is enough (Figure 3-5)',
      body: [
        'Finding a key no longer needs every key in memory. To look up <code>handiwork</code>, if you know the offsets of <code>handbag</code> (before it) and <code>hand</code> (after), you can jump to <code>handbag</code>’s offset and scan a short distance.',
        'One key for every few kilobytes is enough — a few KB scans fast. Variable-length keys/values rule out plain binary search, so this sparse index substitutes for it.',
      ],
      callout: { kind: 'tip', text: 'Since reads already scan a range anyway, group records into a compressed block per sparse-index entry — saves disk bandwidth, usually the bigger bottleneck than CPU.' },
      metrics: { seg: 1, miss: 1 },
      scene: {
        groups: {
          idx: { x: 0, y: 2, dir: 'col', label: 'Sparse index (in memory)', cells: ['hand → 91541', { t: 'handbag → 102134', tone: 'teal', mark: 'hit' }, 'handsome → 104667', 'hangout → 106812'], cw: 7.4 },
          file: { x: 12, y: 2, dir: 'row', label: 'SSTable on disk (compressed blocks)', cells: ['handbag', 'handcuffs', 'handful', '…', { t: 'handiwork', tone: 'green', mark: 'hit' }, 'handkerchief'] },
        },
        links: { j: { from: 'idx.1', to: 'file.0', label: 'jump', curve: 0.2 } },
        flows: [{ link: 'j', kind: 'read', rate: 0.6 }],
        notes: [{ x: 0, y: 9, w: 20, text: 'Scan forward from handbag until handiwork is found (or not).' }],
      },
    },
    {
      short: 'Memtable',
      tag: 'technique',
      title: 'Sorting in memory first: the memtable',
      body: [
        'Writes arrive in any order, but sorting is easy <b>in memory</b> using a balanced tree (e.g. red-black tree) — this in-memory tree is the <span class="term">memtable</span>.',
        'Recipe: 1) write goes to the memtable. 2) When the memtable exceeds a threshold (typically a few MB), write it to disk as a new SSTable — cheap, since it is already sorted. 3) Reads check the memtable, then newest segment, then next-older, etc. 4) Merge and compact segments in the background.',
      ],
      metrics: { seg: 2, miss: 2 },
      scene: {
        nodes: {
          w: { kind: 'app', x: 0, y: 5, label: 'Writes' },
          mt: { kind: 'memory', x: 10, y: 5, label: 'Memtable', sub: 'red-black tree', state: 'hot', load: 0.8 },
        },
        groups: {
          s1: { x: 20, y: 1, dir: 'row', cw: 4.2, label: 'Segment (older)', cells: ['hand…', 'purr…'] },
          s2: { x: 20, y: 9, dir: 'row', cw: 4.2, label: 'Segment (newest)', cells: [{ t: 'flushed', tone: 'green', mark: 'new' }, 'sorted'] },
        },
        links: { a: { from: 'w', to: 'mt' }, b: { from: 'mt', to: 's2' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'write', rate: 0.3 }],
      },
    },
    {
      short: 'WAL',
      tag: 'solution',
      title: 'Crash safety: a write-ahead log for the memtable',
      body: [
        'Problem: if the database crashes, the memtable (not yet flushed) is lost. Fix: keep a separate, unsorted append-only log on disk, written to on every write, purely to restore the memtable after a crash.',
        'Once a memtable is flushed to an SSTable, its corresponding log segment can be discarded. This is essentially what <b>LevelDB</b> and <b>RocksDB</b> do; <b>Cassandra</b> and <b>HBase</b> use similar engines inspired by Google’s <span class="term">Bigtable</span> paper, which coined “SSTable” and “memtable”. The technique was first described as the <span class="term">Log-Structured Merge-Tree</span> (LSM-tree).',
      ],
      callout: { kind: 'book', text: 'Lucene (used by Elasticsearch and Solr) keeps its term dictionary — word → list of document IDs — in SSTable-like sorted, merged files too.' },
      metrics: { seg: null, miss: null },
      changes: ['+ Append-only WAL (unsorted)', '~ Memtable rebuilt from WAL on crash'],
      scene: {
        nodes: {
          w: { kind: 'app', x: 0, y: 5, label: 'Write' },
          mt: { kind: 'memory', x: 18, y: 5, label: 'Memtable' },
        },
        groups: { wal: { x: 9, y: 1, dir: 'row', cw: 3.4, label: 'WAL (unsorted, append-only)', cells: ['w1', 'w2', { t: 'w3', mark: 'new', tone: 'orange' }] } },
        links: { a: { from: 'w', to: 'wal.2' }, b: { from: 'w', to: 'mt' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'write', rate: 0.6 }],
        notes: [{ x: 9, y: 8, w: 18, text: 'After a crash, replay the WAL to rebuild the memtable.' }],
      },
    },
    {
      short: 'Compression',
      tag: 'solution',
      title: 'LSM-trees: a cascade of merged SSTables',
      body: [
        'Put it together: writes hit the memtable and WAL; the memtable periodically flushes to a new SSTable segment; a background process merges and compacts segments, discarding overwritten or deleted values.',
        'Because segments are sorted, <b>range queries</b> are efficient (scan from a minimum to a maximum key), and because disk writes are sequential, an LSM-tree can sustain remarkably high <b>write throughput</b> even when the dataset is far bigger than memory.',
      ],
      metrics: { seg: 4, miss: 4 },
      scene: {
        nodes: { mt: { kind: 'memory', x: 0, y: 7, label: 'Memtable' } },
        groups: {
          c0: { x: 10, y: 1, dir: 'row', cw: 3.2, label: 'newest', cells: ['a', 'm'] },
          c1: { x: 10, y: 5, dir: 'row', cw: 3.2, cells: ['b', 'q', 'z'] },
          c2: { x: 10, y: 9, dir: 'row', cw: 3.2, cells: ['a', 'c', 'f', 'k'] },
          c3: { x: 10, y: 13, dir: 'row', cw: 3.2, label: 'oldest', cells: ['b', 'g', 'x'] },
        },
        nodes2: {},
        links: { f: { from: 'mt', to: 'c0' } },
        flows: [{ link: 'f', kind: 'write', rate: 0.6 }],
        notes: [{ x: 10, y: 17, w: 20, text: 'Lookup checks memtable, then c0, c1, … oldest — background merge keeps segment count low.' }],
      },
    },
    {
      short: 'Bloom filter',
      tag: 'tradeoff',
      title: 'The slow case: looking up a key that doesn’t exist',
      body: [
        'If a key is absent, an LSM-tree must check the memtable, then every segment back to the oldest — possibly a disk read each time — before it can conclude the key is missing.',
        '<b>LevelDB</b> optimizes this with <span class="term">Bloom filters</span>: a memory-efficient structure that approximates set membership. It can say “definitely not in the database”, saving most unnecessary disk reads for non-existent keys (it never gives a false negative, only occasional false positives).',
      ],
      metrics: { seg: 4, miss: 4 },
      bad: ['miss'],
      scene: {
        nodes: {
          q: { kind: 'user', x: 0, y: 7, label: 'get("zzz")' },
          bf: { kind: 'index', icon: 'Filter', x: 10, y: 7, label: 'Bloom filter', sub: 'maybe / definitely not' },
        },
        groups: {
          c0: { x: 21, y: 1, dir: 'row', cw: 3, cells: ['a', 'm'] },
          c1: { x: 21, y: 5, dir: 'row', cw: 3, cells: ['b', 'q', 'z'] },
          c2: { x: 21, y: 9, dir: 'row', cw: 3, cells: ['a', 'c', 'f', 'k'] },
          c3: { x: 21, y: 13, dir: 'row', cw: 3, cells: ['b', 'g', 'x'] },
        },
        links: { a: { from: 'q', to: 'bf' }, b: { from: 'bf', to: 'c0', broken: true, label: 'skip' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: SSTables and LSM-trees',
      body: ['Sorting segments turns merging into mergesort, makes the in-memory index sparse, and enables range queries — at the cost of needing a memtable, a WAL and background merging.'],
      compare: {
        head: ['', 'Hash index (Bitcask)', 'SSTable / LSM-tree'],
        rows: [
          ['In-memory index', 'Every key', 'Sparse (one per few KB)'],
          ['Range queries', 'Not efficient', 'Efficient (sorted)'],
          ['Merging', 'Discard duplicates', 'Mergesort-like, streaming'],
          ['Write path', 'Append to log', 'Memtable → WAL → flush → merge'],
          ['Missing-key lookup', 'One hash check', 'Can touch many segments (Bloom filter helps)'],
        ],
      },
      quiz: {
        q: 'Why can the in-memory index for an SSTable be sparse (one entry per few KB) instead of holding every key?',
        options: ['Because SSTables are small enough to fit fully in RAM', 'Because the file is sorted, so you can jump to a nearby key and scan a short distance', 'Because Bloom filters replace the index entirely'],
        answer: 1,
        explain: 'Sorting means any two known offsets bound where an unknown key must fall; scanning a few KB from the nearest known offset is fast, so only sparse entries are needed.',
      },
      metrics: { seg: 4, miss: 1 },
      scene: {
        nodes: { mt: { kind: 'memory', x: 0, y: 6, label: 'Memtable' } },
        groups: {
          idx: { x: 10, y: 1, dir: 'col', label: 'Sparse index', cells: ['hand → 91541', 'handbag → 102134'] },
          file: { x: 10, y: 8, dir: 'row', cw: 3.4, label: 'SSTable segments', cells: ['a', 'b', { t: 'c', tone: 'teal', mark: 'hit' }, 'd'] },
        },
        links: { a: { from: 'mt', to: 'idx' }, b: { from: 'idx.1', to: 'file.2', curve: 0.2 } },
        flows: [{ link: 'b', kind: 'read', rate: 0.6 }],
      },
    },
  ],
};
