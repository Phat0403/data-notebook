// Chapter 3 · B-trees (pp. 77–82, Figures 3-6, 3-7)
export default {
  id: 'c3-btree',
  chapter: 3,
  order: 3,
  title: 'B-Trees: Update-in-place Indexes',
  summary: 'The most widely used index since 1970: fixed-size pages, a write-ahead log for crash safety, and a very different trade-off profile from LSM-trees.',
  minutes: 14,
  level: 'intermediate',
  pages: '77–82',
  covers: ['B-trees'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'height', label: 'Tree height', icon: 'ListTree' },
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
        'Introduced in 1970 and called “ubiquitous” within a decade, <span class="term">B-trees</span> remain the standard index in almost every relational database and many non-relational ones.',
        'Like SSTables, they keep key-value pairs sorted by key. But the design differs: a B-tree breaks the database into fixed-size <span class="term">pages</span>, traditionally <b>4 KB</b>, read or written one page at a time — matching how disks are organized into fixed-size blocks.',
      ],
      metrics: { height: null, branch: null, amp: null },
      scene: {
        groups: {
          log: { x: 0, y: 2, dir: 'row', cw: 5, label: 'LSM: variable-size segments', cells: ['2.1 MB', '640 KB', '3.4 MB'] },
          pg: { x: 0, y: 9, dir: 'row', cw: 2.6, label: 'B-tree: fixed 4 KB pages', cells: ['4 KB', '4 KB', '4 KB', '4 KB', '4 KB'] },
        },
      },
    },
    {
      short: 'Lookup',
      tag: 'technique',
      title: 'A page tree: looking up a key (Figure 3-6)',
      body: [
        'One page is the <b>root</b>; every lookup starts there. A page holds <i>k</i> keys and <i>k+1</i> references to child pages (textbook figures use k=5; real trees use <b>hundreds</b>). Each child owns a contiguous key range, bounded by the keys in its parent.',
        'Looking up <code>user_id = 251</code>: the root sends you to the child covering 200–300, which further splits into sub-ranges, until you reach a <b>leaf page</b> holding the value (or a reference to where it is stored).',
      ],
      metrics: { height: 3, branch: 5, amp: null },
      scene: {
        nodes: {
          root: { kind: 'index', x: 16, y: 0, label: 'Root', sub: '100 200 300 400 500' },
          c1: { kind: 'index', x: 4, y: 7, label: '200–300', state: 'focus' },
          c2: { kind: 'index', x: 16, y: 7, label: '300–400' },
          c3: { kind: 'index', x: 28, y: 7, label: '400–500' },
        },
        groups: { leaf: { x: 0, y: 13, dir: 'row', cw: 3, label: 'Leaf page', cells: ['250', { t: '251', tone: 'teal', mark: 'hit' }, '252', '253'] } },
        links: { a: { from: 'root', to: 'c1' }, b: { from: 'root', to: 'c2' }, c: { from: 'root', to: 'c3' }, d: { from: 'c1', to: 'leaf' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }, { link: 'd', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Splitting',
      tag: 'technique',
      title: 'Inserts and page splits (Figure 3-7)',
      body: [
        'To update a key, find its leaf page, change the value there, and write the page back — references to it stay valid. To add a new key, find the page whose range contains it and add it there.',
        'If a page has no free space, it <span class="term">splits</span> into two half-full pages, and the parent page is updated with the new subdivision of key ranges. This keeps the tree <b>balanced</b>: a B-tree with n keys always has height O(log n), similar to red-black or 2-3 trees but with a much larger branching factor.',
      ],
      metrics: { height: 3, branch: 5, amp: 3 },
      scene: {
        nodes: { ins: { kind: 'app', x: 0, y: 6, label: 'insert 334' } },
        groups: {
          before: { x: 9, y: 0, dir: 'row', cw: 3, label: 'Before: full page 333–345', cells: ['333', '335', '337', '340', '342'] },
          after1: { x: 9, y: 7, dir: 'row', cw: 3, label: 'After split: 333–337', cells: ['333', { t: '334', tone: 'orange', mark: 'new' }, '335'] },
          after2: { x: 24, y: 7, dir: 'row', cw: 3, label: 'After split: 337–345', cells: ['337', '340', '342'] },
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
        'A B-tree overwrites a page in place: the location does not change, so references to it remain valid. On a magnetic disk this means seeking, waiting for the platter, and overwriting a sector — SSDs are similarly slow for this.',
        'A page split touches <b>several pages at once</b> (the two new pages and their parent). If a crash hits mid-write, the index can be corrupted (an orphan page not referenced by any parent). The fix is a <span class="term">write-ahead log</span> (WAL, or redo log): every B-tree modification is appended there <i>before</i> it touches the tree, so the log can restore a consistent state after a crash.',
      ],
      callout: { kind: 'warn', text: 'A B-tree therefore writes every piece of data at least twice: once to the WAL, once to the page itself (and again if a page split touches the parent too).' },
      changes: ['+ Write-ahead log (append-only)'],
      metrics: { height: 3, branch: 5, amp: 3 },
      scene: {
        nodes: { w: { kind: 'app', x: 0, y: 5, label: 'Modify key' } },
        groups: {
          wal: { x: 9, y: 1, dir: 'row', cw: 3.2, label: 'WAL (append first)', cells: ['…', { t: 'op', mark: 'new', tone: 'orange' }] },
          pages: { x: 9, y: 8, dir: 'row', cw: 3, label: 'B-tree pages (overwrite in place)', cells: ['parent', 'left', 'right'] },
        },
        links: { a: { from: 'w', to: 'wal.1' }, b: { from: 'wal', to: 'pages' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'write', rate: 0.4 }],
        notes: [{ x: 9, y: 12, w: 18, text: 'After a crash, replay the WAL to restore any half-written pages.' }],
      },
    },
    {
      short: 'Latches',
      tag: 'technique',
      title: 'Concurrency control and optimizations',
      body: [
        'Updating pages in place needs careful <span class="term">latches</span> (lightweight locks) so concurrent threads never see an inconsistent tree. Log-structured engines avoid this: merging happens in the background without touching live query paths.',
        'Common optimizations: <b>copy-on-write</b> (LMDB) writes a modified page to a new location and a new parent chain, instead of a WAL — also useful for concurrency control. <b>Abbreviated keys</b> in interior pages raise the branching factor and reduce tree height. <b>Sibling pointers</b> on leaf pages allow scanning without returning to the parent. <b>Fractal trees</b> borrow log-structured ideas to cut disk seeks.',
      ],
      metrics: { height: 3, branch: '100s', amp: 3 },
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
        'With 4 KB pages and a branching factor in the <b>hundreds</b> (the book’s own figure for real trees), height grows only as <b>O(log n)</b>: a tree just a few levels deep comfortably indexes a huge dataset.',
        'That is the payoff of a large branching factor — the tree stays shallow, so few page references (and few disk seeks) are needed to reach any key.',
      ],
      metrics: { height: 4, branch: '100s', amp: 3 },
      scene: {
        groups: {
          l1: { x: 10, y: 0, dir: 'row', cw: 2.2, cells: ['root'] },
          l2: { x: 2, y: 4, dir: 'row', cw: 1.8, gap: 0.3, cells: Array.from({ length: 8 }, () => '·') },
          l3: { x: 0, y: 8, dir: 'row', cw: 1.4, gap: 0.2, cells: Array.from({ length: 14 }, () => '·') },
          l4: { x: 0, y: 12, dir: 'row', cw: 1.2, gap: 0.15, cells: Array.from({ length: 16 }, () => '·'), note: '4 levels drawn; real branching factors run in the hundreds, keeping the tree shallow' },
        },
      },
    },
    {
      short: 'B vs LSM',
      tag: 'tradeoff',
      title: 'Comparing B-trees to LSM-trees',
      body: [
        'LSM-trees sustain much higher <b>random-write</b> throughput, because they turn random writes into sequential ones. Rule of thumb: LSM-trees are often faster for writes, B-trees for reads — though real benchmarks are inconclusive and workload-sensitive.',
        'Log-structured compaction can <b>interfere</b> with ongoing reads/writes, hurting high-percentile response times even when average throughput is fine; B-trees are more predictable. But a B-tree key exists in exactly <b>one place</b>, which makes range locks for transaction isolation easy to attach directly to the tree — important for strong transactional guarantees (Chapter 7).',
      ],
      callout: { kind: 'book', text: 'One write to the database causing multiple writes to disk is called write amplification — a particular concern for SSDs, which can only be overwritten a limited number of times before wearing out. Both B-trees (WAL + page) and LSM-trees (repeated background merging) suffer from it.' },
      metrics: { height: 4, branch: '100s', amp: 3 },
      bad: ['amp'],
      scene: {
        groups: {
          bt: { x: 0, y: 1, dir: 'row', cw: 4.4, label: 'B-tree: 1 logical write', cells: [{ t: 'WAL', tone: 'orange' }, { t: 'page', tone: 'orange' }, { t: 'parent', tone: 'orange' }] },
          ls: { x: 0, y: 8, dir: 'row', cw: 4.4, label: 'LSM: 1 logical write', cells: [{ t: 'WAL', tone: 'teal' }, { t: 'flush', tone: 'teal' }, { t: 'merge', tone: 'teal' }, { t: 'merge', tone: 'teal' }] },
        },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: B-trees',
      body: ['B-trees update fixed-size pages in place, protected by a write-ahead log and latches — mature, predictable, and the default for transactional isolation.'],
      compare: {
        head: ['', 'B-tree', 'LSM-tree'],
        rows: [
          ['Storage unit', 'Fixed 4 KB page', 'Variable-size segment'],
          ['Writes', 'Overwrite in place + WAL', 'Append + background merge'],
          ['Random write throughput', 'Lower', 'Higher'],
          ['Read latency', 'Predictable', 'Can spike during compaction'],
          ['Key uniqueness', 'Exactly one copy', 'May exist in multiple segments'],
        ],
      },
      quiz: {
        q: 'Why does a B-tree need a write-ahead log if it already overwrites pages in place?',
        options: ['To allow range queries', 'Because a crash mid-split can corrupt several pages that were being updated together', 'To replace the need for page splits'],
        answer: 1,
        explain: 'A page split touches the two new pages and their parent; a crash partway through could leave an inconsistent tree (e.g. an orphan page). The WAL lets the tree be restored to a consistent state.',
      },
      metrics: { height: 4, branch: '100s', amp: 3 },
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
