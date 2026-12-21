// Chapter 3 · B-trees (pp. 77–82, Figures 3-6, 3-7)
export default {
  id: 'c3-btree',
  chapter: 3,
  order: 3,
  title: 'B-Trees: Update-in-place Indexes',
  summary: 'Trace a lookup and a page split, then compare the cost of rewriting pages with the cost of merging sorted files.',
  minutes: 14,
  level: 'intermediate',
  pages: '77–82',
  covers: ['B-trees'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'height', label: 'Levels incl. root', icon: 'ListTree' },
    { id: 'branch', label: 'Branching factor', icon: 'GitBranch' },
    { id: 'amp', label: 'Write amplification', icon: 'Copy' },
  ],
  goals: [
    { text: 'Fixed-size pages instead of variable-size segments', step: 1 },
    { text: 'Looking up and inserting a key; splitting a full page', step: 2 },
    { text: 'The write-ahead log (WAL) for crash resilience', step: 4 },
    { text: 'Latches, copy-on-write and other optimizations', step: 5 },
    { text: 'B-trees vs. LSM-trees: write amplification and read predictability', step: 7 },
  ],
  steps: [
    {
      short: 'Pages',
      tag: 'setup',
      title: 'Fixed-size pages, not variable-size segments',
      body: [
        'You change one field for user 251. Why might the database write a whole page? A <span class="term">B-tree</span> groups nearby keys into pages and routes each lookup to the page for that key.',
        'Like an SSTable, a B-tree keeps keys sorted for lookups and range scans. Unlike an immutable SSTable, a classic B-tree lets you update a page at its existing address.',
        'Log-structured storage breaks the database into variable-size segments, typically several megabytes or more, and always writes a segment sequentially. A B-tree breaks the database into fixed-size <span class="term">pages</span>, traditionally 4 kB, and reads or writes one page at a time. Disks are arranged in fixed-size blocks, so this matches the hardware.',
      ],
      metrics: { height: null, branch: null, amp: null },
      scene: {
        groups: {
          log: { x: 0, y: 2, dir: 'row', cw: 6.2, label: 'LSM: variable-size segments', cells: ['several MB', 'several MB', 'or more'] },
          pg: { x: 0, y: 9, dir: 'row', cw: 2.6, label: 'B-tree: fixed 4 kB pages', cells: ['4 kB', '4 kB', '4 kB', '4 kB', '4 kB'] },
        },
      },
    },
    {
      short: 'Lookup',
      tag: 'technique',
      title: 'A page tree: looking up a key (Figure 3-6)',
      body: [
        'Each page has an address, so one page can refer to another, like a pointer on disk. One page is the root, and every lookup starts there.',
        'An internal page contains <i>k</i> keys and <i>k+1</i> references to child pages. In Figure 3-6, five separators divide the keys into <b>six</b> child ranges. In a real tree, <i>k</i> is typically in the hundreds.',
        'Each child owns a continuous range of keys, and the keys on the parent are the boundaries. Figure 3-6 looks up key 251 by following the root reference between 200 and 300.',
        'That page breaks 200–300 into sub-ranges (210, 230, 250, 270, 290). The child for 250–270 is the leaf, holding 250, 251, 252, 253, and 254. A leaf stores each value inline, or a reference to the page where the value lives.',
      ],
      metrics: { height: 3, branch: 6, amp: null },
      scene: {
        nodes: {
          root: { kind: 'index', x: 14, y: 0, label: 'Root', sub: '100 200 300 400 500' },
          mid: { kind: 'index', x: 14, y: 6, label: '200–300', sub: '210 230 250 270 290', state: 'focus' },
        },
        groups: { leaf: { x: 4, y: 12, dir: 'row', cw: 2.8, label: 'Leaf: 250 ≤ key < 270', cells: ['250', { t: '251', tone: 'teal', mark: 'hit' }, '252', '253', '254'] } },
        links: { a: { from: 'root', to: 'mid' }, d: { from: 'mid', to: 'leaf' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }, { link: 'd', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Splitting',
      tag: 'technique',
      title: 'Inserts and page splits (Figure 3-7)',
      body: [
        'To update an existing key, search for the leaf that contains it, change the value on that page, and write the page back to disk. The overwrite does not move the page, so references to it stay valid. To add a new key, find the page whose range contains the new key and add it there.',
        'If the entry will not fit, the page splits into two roughly half-full pages, and the parent is updated for the new range boundaries. Figure 3-7 adds key 334 to a page holding 333, 335, 337, 340, and 342, under the range 333 ≤ key < 345. After the split the ranges are 333 ≤ key < 337 and 337 ≤ key < 345.',
        'This keeps the tree balanced: a B-tree with <i>n</i> keys always has height <b>O(log n)</b>. If the parent overflows, split it too. A root split adds one level above all leaves, so they stay at the same depth.',
      ],
      metrics: { height: null, branch: null, amp: null },
      scene: {
        nodes: { ins: { kind: 'app', x: 0, y: 6, label: 'insert 334' } },
        groups: {
          before: { x: 9, y: 0, dir: 'row', cw: 3, label: 'Before: 333 ≤ key < 345', cells: ['333', '335', '337', '340', '342'] },
          after1: { x: 9, y: 7, dir: 'row', cw: 3, label: '333 ≤ key < 337', cells: ['333', { t: '334', tone: 'orange', mark: 'new' }, '335'] },
          after2: { x: 24, y: 7, dir: 'row', cw: 3, label: '337 ≤ key < 345', cells: ['337', '340', '342'] },
        },
        links: { a: { from: 'ins', to: 'before' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'WAL',
      tag: 'solution',
      title: 'Crash safety: the write-ahead log',
      body: [
        'The basic B-tree write overwrites a page on disk with new data. The page stays at the same location, so references to it remain intact. An LSM-tree does the opposite: it only appends, and later deletes obsolete files.',
        'During the split, suppose the old leaf now holds only 333, 334 and 335. The other keys moved to a new right leaf, but the parent still points only to the old leaf.',
        'Crash here and a lookup for 340 follows the old route and misses. The bytes exist, but the right leaf is unreachable.',
        'The usual fix is a <span class="term">write-ahead log</span> (WAL, also called a redo log): the log records describing a change must be durable before the changed pages reach disk. Recovery can replay the split and restore the missing route.',
      ],
      callout: { kind: 'warn', text: 'The log and the page both use bandwidth. That does not imply a fixed 2× cost: multiple edits can share one page flush, and even a tiny change can dirty an entire page.' },
      changes: ['+ Write-ahead log (append-only)'],
      metrics: { height: null, branch: null, amp: 'varies' },
      scene: {
        nodes: { w: { kind: 'app', x: 0, y: 5, label: 'Modify key' } },
        groups: {
          wal: { x: 9, y: 1, dir: 'row', cw: 3.2, label: 'WAL (append first)', cells: ['…', { t: 'op', mark: 'new', tone: 'orange' }] },
          pages: { x: 9, y: 8, dir: 'row', cw: 3.4, label: 'Then overwrite the pages', cells: ['parent', 'left half', 'right half'] },
        },
        links: { a: { from: 'w', to: 'wal.1' }, b: { from: 'wal', to: 'pages' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'write', rate: 0.4 }],
        notes: [{ x: 9, y: 12, w: 20, text: 'After a crash, the log restores a consistent tree.' }],
      },
    },
    {
      short: 'Latches',
      tag: 'technique',
      title: 'Concurrency control and optimizations',
      body: [
        'Overwriting pages in place needs careful concurrency control, or one thread can see the tree in an inconsistent state. Implementations protect the tree with <span class="term">latches</span> (lightweight locks).',
        'Log-structured engines merge in the background and atomically swap old segments for new ones. Readers can keep using immutable files during a merge, though publishing the new file set still needs coordination.',
        'LMDB and some other databases skip the overwrite-plus-WAL pattern and use copy-on-write. A modified page is written to a new location, and a new version of the parent pages points at it. That scheme also helps concurrency control.',
        'Interior pages can store abbreviated keys, only enough to mark range boundaries, which raises the branching factor and cuts the number of levels. Leaf pages can point at their left and right siblings, so a scan does not jump back to the parent. Sibling links preserve key order, not physical proximity: adjacent leaves can still require separate seeks.',
      ],
      metrics: { height: 3, branch: '100s', amp: 'varies' },
      scene: {
        nodes: {
          t1: { kind: 'worker', x: 0, y: 2, label: 'Thread A', icon: 'Lock' },
          t2: { kind: 'worker', x: 0, y: 9, label: 'Thread B', icon: 'Lock' },
          pg: { kind: 'index', x: 12, y: 5.5, label: 'Page', state: 'focus' },
        },
        groups: { sib: { x: 22, y: 5.5, dir: 'row', cw: 3.4, label: 'Leaf pages with sibling pointers', cells: ['leaf', '↔ leaf', '↔ leaf'] } },
        links: { a: { from: 't1', to: 'pg', label: 'latch' }, b: { from: 't2', to: 'pg', broken: true } },
      },
    },
    {
      short: 'The math',
      tag: 'insight',
      title: 'How tall does a B-tree get?',
      body: [
        'Suppose each internal page has 100 children. With four levels including the root, there are three hops to a leaf: 100 × 100 × 100 = <b>one million leaf pages</b>.',
        'A lookup visits four pages, not necessarily four disk reads. If the top three levels are cached and the leaf is cold, an inline value needs just one page read. Longer keys and partially filled pages can reduce fan-out.',
      ],
      metrics: { height: 4, branch: 100, amp: null },
      scene: {
        groups: {
          l1: { x: 10, y: 0, dir: 'row', cw: 2.2, cells: ['root'], label: 'Four levels' },
          l2: { x: 2, y: 4, dir: 'row', cw: 1.8, gap: 0.3, cells: Array.from({ length: 8 }, () => '·') },
          l3: { x: 0, y: 8, dir: 'row', cw: 1.4, gap: 0.2, cells: Array.from({ length: 14 }, () => '·') },
          l4: { x: 0, y: 12, dir: 'row', cw: 1.2, gap: 0.15, cells: Array.from({ length: 16 }, () => '·'), note: 'Levels shown schematically: 1 → 100 → 10,000 → 1,000,000 pages.' },
        },
      },
    },
    {
      short: 'B vs LSM',
      tag: 'tradeoff',
      title: 'Comparing B-trees to LSM-trees',
      body: [
        'For random inserts, an LSM-tree can batch scattered keys into sequential file writes. A B-tree may dirty many unrelated pages, but repeated edits to a hot page can share a flush.',
        'A short ingest test can end before compaction starts. Run until merges keep pace with writes. Track the backlog and p99 read latency: a busy disk can delay the slowest requests even when average throughput looks good.',
        'In this B-tree a unique key has one home leaf. An LSM lookup may need several runs, although caches and filters can save reads.',
        'That single place is why many relational databases attach range locks for transaction isolation directly to the B-tree. Chapter 7 goes into that.',
      ],
      callout: { kind: 'tip', text: 'Suppose the app changes 10 MB and the engine writes 40 MB to disk in the same interval. Write amplification is 40 / 10 = 4×. Count bytes, not arrows in the diagram. More writes can wear out an SSD sooner. Measure both engines under the same workload.' },
      metrics: { height: 3, branch: '100s', amp: 'example: 4×' },
      scene: {
        groups: {
          bt: { x: 0, y: 1, dir: 'row', cw: 4.4, label: 'B-tree: one logical write', cells: [{ t: 'WAL', tone: 'orange' }, { t: 'page', tone: 'orange' }, { t: 'maybe parent', tone: 'orange' }] },
          ls: { x: 0, y: 8, dir: 'row', cw: 4.6, label: 'LSM: one logical write, rewritten by merges', cells: [{ t: 'WAL', tone: 'teal' }, { t: 'flush', tone: 'teal' }, { t: 'merge', tone: 'teal' }, { t: 'merge', tone: 'teal' }] },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: B-trees',
      body: ['Classic B-trees overwrite fixed-size pages in place. A write-ahead log restores a consistent tree after a crash, and latches stop concurrent threads from seeing a half-updated page. Each key lives in one place, so range locks for transactions can sit on the tree.'],
      compare: {
        head: ['', 'B-tree', 'LSM-tree'],
        rows: [
          ['Storage unit', 'Fixed page (e.g. 4 kB)', 'Variable-size segment'],
          ['Writes', 'Overwrite in place + WAL', 'Append + background merge'],
          ['Random write throughput', 'Often lower', 'Often higher'],
          ['Read latency', 'Often more predictable', 'Higher percentiles can spike in compaction'],
          ['Where to look', 'One home leaf', 'May exist in several segments'],
        ],
      },
      quiz: {
        q: 'Why use a write-ahead log for an in-place B-tree split?',
        options: ['To allow range queries', 'Because a crash mid-split can corrupt several pages that were being updated together', 'To replace the need for page splits'],
        answer: 1,
        explain: 'A page split changes both resulting leaves and their parent; a crash partway through could leave an inconsistent tree (e.g. an orphan page). The WAL lets the tree be restored to a consistent state.',
      },
      metrics: { height: 3, branch: '100s', amp: 'varies' },
      scene: {
        nodes: { root: { kind: 'index', x: 14, y: 0, label: 'Root' } },
        groups: {
          l2: { x: 4, y: 6, dir: 'row', cw: 2.6, gap: 0.4, cells: ['200–300', '300–400'] },
          wal: { x: 20, y: 6, dir: 'row', cw: 3, label: 'WAL', cells: ['op1', 'op2'] },
        },
        links: { a: { from: 'root', to: 'l2' } },
      },
    },
  ],
};
