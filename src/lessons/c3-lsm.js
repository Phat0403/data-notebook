// Chapter 3 · SSTables and LSM-trees (pp. 74–77, Figures 3-4, 3-5)
export default {
  id: 'c3-lsm',
  chapter: 3,
  order: 2,
  title: 'SSTables and LSM-Trees',
  summary: 'See how sorted files support range scans, why merging costs bandwidth and when a Bloom filter can rule out a read.',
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
        'How do you scan all keys from <code>mew</code> to <code>purr</code> without indexing every key in RAM? Instead of keeping records in arrival order, write each segment <b>sorted by key</b>.',
        'This format is a <span class="term">Sorted String Table</span>, or <b>SSTable</b>. In this latest-value model, each key appears at most once per file. Different files can still hold different versions.',
        'Sorting looks like it breaks sequential writes. The trick is to sort in memory, then write a sorted run to disk.',
      ],
      metrics: { seg: null, miss: null },
      scene: {
        groups: {
          unsorted: { x: 0, y: 2, dir: 'row', cw: 5.2, label: 'Hash-indexed segment: write order', cells: ['mew: 1078', 'purr: 2103', 'yawn: 511', 'mew: 1081'] },
          sorted: { x: 0, y: 9, dir: 'row', cw: 5.2, label: 'SSTable: sorted, one value per key', cells: [{ t: 'mew: 1081', tone: 'green' }, { t: 'purr: 2103', tone: 'green' }, { t: 'yawn: 511', tone: 'green' }] },
        },
      },
    },
    {
      short: 'Merge sort',
      tag: 'technique',
      title: 'Merge sorted runs (adapted from Figure 3-4)',
      body: [
        'Merging sorted segments is simple and efficient, even when the files are bigger than memory. The method is the one mergesort uses.',
        'Read the inputs side by side, copy the lowest key to the output, and repeat. The output is sorted too.',
        'Here the segments cover consecutive time windows. At <code>handful</code>, advance all three inputs but emit only 44662, the newest value. Comparing the counts instead of the write order would fail if a count decreased.',
      ],
      metrics: { seg: 3, miss: null },
      scene: {
        groups: {
          s1: { x: 0, y: 0.5, dir: 'row', label: 'Segment 1 (older)', cells: ['handbag: 8786', { t: 'handful: 40308', mark: 'dead' }, { t: 'handicap: 65995', mark: 'dead' }, { t: 'handkerchief: 16324', mark: 'dead' }] },
          s2: { x: 0, y: 4.5, dir: 'row', label: 'Segment 2', cells: ['handcuffs: 2729', { t: 'handful: 42307', mark: 'dead' }, { t: 'handiwork: 16912', mark: 'dead' }, 'handkerchief: 20952'] },
          s3: { x: 0, y: 8.5, dir: 'row', label: 'Segment 3 (newest)', cells: [{ t: 'handful: 44662', tone: 'teal' }, { t: 'handicap: 70836', tone: 'teal' }, { t: 'handiwork: 45521', tone: 'teal' }] },
          m: { x: 0, y: 12.5, dir: 'row', label: 'Merged 1, 2, 3', cw: 6, cells: ['handbag: 8786', 'handcuffs: 2729', { t: 'handful: 44662', tone: 'green' }, { t: 'handicap: 70836', tone: 'green' }, { t: 'handiwork: 45521', tone: 'green' }, 'handkerchief: 20952'] },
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
        'You no longer need an index entry for every key. Say you want <code>handiwork</code>, and you know the offsets of <code>handbag</code> and <code>handsome</code>. Sorting puts <code>handiwork</code> between those two.',
        'Choose the greatest indexed key at or below the target: <code>handbag</code>. Search its block, starting at byte 102134. Byte 104667 starts the next block, so stop before it.',
        'The in-memory index can be sparse: one key for every few kilobytes of segment file is enough, because a few kilobytes scan very quickly. If every key and value had a fixed size, you could binary-search the file and skip the index. With variable-length records, jumping to the middle may land inside a value.',
      ],
      callout: { kind: 'tip', text: 'A read already scans several records in a range, so group them into a block and compress it. Each sparse-index entry then points at the start of a compressed block. Disk bandwidth is usually tighter than CPU, so a few extra CPU cycles are worth the smaller read and write.' },
      metrics: { seg: 1, miss: null },
      scene: {
        groups: {
          idx: { x: 0, y: 2, dir: 'col', label: 'Sparse index (in memory)', cells: ['hammock → 100491', { t: 'handbag → 102134', tone: 'teal', mark: 'hit' }, 'handsome → 104667', 'hangout → 106812'], cw: 8 },
          file: { x: 12, y: 2, dir: 'row', label: 'SSTable block on disk', cells: ['handbag', 'handcuffs', 'handful', { t: 'handiwork', tone: 'green', mark: 'hit' }, 'handkerchief', '…'] },
        },
        links: { j: { from: 'idx.1', to: 'file.0', label: 'jump', curve: 0.2 } },
        flows: [{ link: 'j', kind: 'read', rate: 0.6 }],
        notes: [{ x: 0, y: 11, w: 22, text: 'Scan from handbag toward handsome until handiwork is found, or not.' }],
      },
    },
    {
      short: 'Memtable',
      tag: 'technique',
      title: 'Sorting in memory first: the memtable',
      body: [
        'Incoming writes arrive in any order. Keeping a sorted structure in memory is much easier than keeping one on disk.',
        'A balanced tree, such as a red-black tree or an AVL tree, accepts keys in any order and returns them sorted. That in-memory tree is sometimes called a <span class="term">memtable</span>.',
        'A write is added to the memtable. When the memtable grows past a threshold, typically a few megabytes, write it to disk as an SSTable. That write is cheap because the tree is already sorted by key.',
        'The new file becomes the newest segment, and the memtable is emptied.',
        'A read looks in the memtable first, then the newest on-disk segment, then the next-older segment, and so on. From time to time a background process merges segment files and discards overwritten or deleted values.',
      ],
      metrics: { seg: 2, miss: null },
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
        'A crash loses writes that are still only in the memtable. Avoid that with a separate log on disk. Every write is appended to this log immediately, as in the hash-index log.',
        'The log is not sorted. Its only job is to restore the memtable after a crash. For durable acknowledgments, sync the log before replying. Retire a log only once all its writes are covered by durable SSTables that recovery can locate.',
        'This is what LevelDB and RocksDB do. They are key-value libraries meant to be embedded in other applications. Cassandra and HBase use similar engines, inspired by Google’s Bigtable paper, which introduced the names SSTable and memtable.',
        'Patrick O’Neil and colleagues first described the structure as the <span class="term">Log-Structured Merge-Tree</span> (LSM-tree).',
      ],
      callout: { kind: 'book', text: 'Lucene, the full-text index used by Elasticsearch and Solr, stores its term dictionary the same way. The key is a word (a term), and the value is the list of document IDs that contain that word (the postings list). Those mappings live in SSTable-like sorted files, merged in the background.' },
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
      short: 'Cascade',
      tag: 'solution',
      title: 'LSM-trees: a cascade of merged SSTables',
      body: [
        'The engine keeps a cascade of SSTables that are merged in the background. Writes go to the memtable and to the log.',
        'The memtable is flushed to a new SSTable when it is large enough. Merging discards values that were overwritten or deleted.',
        'For a range scan, seek to the lower bound in each overlapping run, then merge in key order. Return the newest version of each key, skipping deletes. Compaction reduces the number of runs to read but rewrites data, consuming disk bandwidth.',
      ],
      metrics: { seg: 4, miss: 'up to 4' },
      scene: {
        nodes: { mt: { kind: 'memory', x: 0, y: 7, label: 'Memtable' } },
        groups: {
          c0: { x: 10, y: 1, dir: 'row', cw: 3.2, label: 'newest', cells: ['a', 'm'] },
          c1: { x: 10, y: 5, dir: 'row', cw: 3.2, cells: ['b', 'q', 'z'] },
          c2: { x: 10, y: 9, dir: 'row', cw: 3.2, cells: ['a', 'c', 'f', 'k'] },
          c3: { x: 10, y: 13, dir: 'row', cw: 3.2, label: 'oldest', cells: ['b', 'g', 'x'] },
        },
        links: { f: { from: 'mt', to: 'c0' } },
        flows: [{ link: 'f', kind: 'write', rate: 0.6 }],
        notes: [{ x: 20, y: 6, w: 13, text: 'A read checks the memtable, then newest segment, then older.' }],
      },
    },
    {
      short: 'Bloom filter',
      tag: 'tradeoff',
      title: 'The slow case: looking up a key that doesn’t exist',
      body: [
        'Look up <code>h</code>. It misses in memory but falls inside all four files’ key ranges. Without filters, even a missing key could cost four block reads here.',
        'A <span class="term">Bloom filter</span> is a compact membership test. Build one per file from all its keys, including deletion markers. A “no” rules out that file, not the entire database.',
        'A “maybe” can be a false positive: check the actual block. If it has no match, keep looking in older files. Here all four filters say “no”, so the lookup needs no data blocks. This exact-key test cannot rule out a whole range.',
      ],
      metrics: { seg: 4, miss: 0 },
      good: ['miss'],
      scene: {
        nodes: {
          q: { kind: 'user', x: 0, y: 7, label: 'get("h")' },
          bf: { kind: 'index', icon: 'Filter', x: 10, y: 7, label: '4 Bloom filters', sub: 'all say no' },
        },
        groups: {
          c0: { x: 21, y: 1, dir: 'row', cw: 3, cells: ['a', 'm'] },
          c1: { x: 21, y: 5, dir: 'row', cw: 3, cells: ['b', 'q', 'z'] },
          c2: { x: 21, y: 9, dir: 'row', cw: 3, cells: ['a', 'c', 'f', 'k'] },
          c3: { x: 21, y: 13, dir: 'row', cw: 3, cells: ['b', 'g', 'x'] },
        },
        links: { a: { from: 'q', to: 'bf' }, b: { from: 'bf', to: 'c0', broken: true, label: 'skip' }, c: { from: 'bf', to: 'c1', broken: true }, d: { from: 'bf', to: 'c2', broken: true }, e: { from: 'bf', to: 'c3', broken: true } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: SSTables and LSM-trees',
      body: ['Sorting a segment makes merging work like mergesort, lets the in-memory index stay sparse, and makes range scans cheap. The cost is a memtable, an unsorted write-ahead log, and background merging.'],
      compare: {
        head: ['', 'Hash index (Bitcask)', 'SSTable / LSM-tree'],
        rows: [
          ['In-memory index', 'Every key', 'Sparse (one per few KB)'],
          ['Range queries', 'Not efficient', 'Efficient (sorted)'],
          ['Merging', 'Discard duplicates', 'Mergesort-like, streaming'],
          ['Write path', 'Append to log', 'Memtable + WAL, flush, merge'],
          ['Missing-key lookup', 'Check each segment map', 'May read every segment (a Bloom filter helps)'],
        ],
      },
      quiz: {
        q: 'Why can the in-memory index for an SSTable be sparse (one entry per few KB) instead of holding every key?',
        options: ['Because SSTables are small enough to fit fully in RAM', 'Because the file is sorted, so you can jump to a nearby key and scan a short distance', 'Because Bloom filters replace the index entirely'],
        answer: 1,
        explain: 'Sorting means any two known offsets bound where an unknown key must fall; scanning a few KB from the preceding indexed offset is fast, so only sparse entries are needed.',
      },
      metrics: { seg: 4, miss: 'up to 4' },
      scene: {
        groups: {
          idx: { x: 0, y: 2, dir: 'col', label: 'Sparse index', cells: ['hammock → 100491', { t: 'handbag → 102134', tone: 'teal', mark: 'hit' }], cw: 8 },
          file: { x: 14, y: 2, dir: 'row', cw: 4.2, label: 'SSTable', cells: ['handbag', 'handcuffs', { t: 'handiwork', tone: 'teal', mark: 'hit' }, 'handsome'] },
        },
        links: { b: { from: 'idx.1', to: 'file.0', curve: 0.2 } },
        flows: [{ link: 'b', kind: 'read', rate: 0.6 }],
      },
    },
  ],
};
