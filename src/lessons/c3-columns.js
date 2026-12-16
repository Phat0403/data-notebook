// Chapter 3 · Column-oriented storage, compression, sort order, writes, data cubes (pp. 93–100, Figures 3-10, 3-11, 3-12)
export default {
  id: 'c3-columns',
  chapter: 3,
  order: 6,
  title: 'Column-Oriented Storage and Data Cubes',
  summary: 'Store each column separately to read only what a query needs, compress it with bitmaps, choose a sort order, and pre-aggregate with data cubes.',
  minutes: 15,
  level: 'intermediate',
  pages: '93–100',
  covers: ['Column compression', 'Sort order in column storage', 'Writing to column-oriented storage', 'Data cubes and materialized views'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'cols', label: 'Columns read', icon: 'Columns3' },
    { id: 'size', label: 'Column size on disk', icon: 'HardDrive' },
  ],
  goals: [
    { text: 'Column-oriented storage: one file per column (Figure 3-10)', step: 1 },
    { text: 'Bitmap and run-length encoding compress repetitive columns', step: 3 },
    { text: 'Vectorized processing exploits compressed, cache-sized chunks', step: 4 },
    { text: 'Sorting rows (not columns) helps compression and range scans', step: 5 },
    { text: 'LSM-style writes make column stores practical to update', step: 7 },
    { text: 'Data cubes pre-compute aggregates across dimensions', step: 8 },
  ],
  steps: [
    {
      short: 'Wide, narrow',
      tag: 'setup',
      title: 'Wide fact tables, narrow queries',
      body: [
        'A fact table may have 100+ columns, but a typical warehouse query touches only <b>4 or 5</b> of them — <code>SELECT *</code> is rarely needed for analytics. Example: a query grouping sales of fruit and candy by weekday only needs <code>date_key</code>, <code>product_sk</code> and <code>quantity</code> out of the whole row.',
        'In a row-oriented store (the layout used so far, and in most OLTP databases and document databases), the engine still has to load every column of every matching row from disk before it can discard the ones the query ignores. That wastes a lot of I/O.',
      ],
      metrics: { cols: '100+', size: null },
      bad: ['cols'],
      scene: {
        groups: {
          row: { x: 0, y: 1, dir: 'row', cw: 4, label: 'Row-oriented: full row loaded', cells: ['date', 'product', 'store', 'promo', 'customer', { t: 'qty', tone: 'teal' }, 'net $', 'disc $'] },
        },
        notes: [{ x: 0, y: 7, w: 24, text: 'Query only needs date, product and qty — but the whole row is read.' }],
      },
    },
    {
      short: 'By column',
      tag: 'solution',
      title: 'Store each column in its own file (Figure 3-10)',
      body: [
        '<span class="term">Column-oriented storage</span>: instead of keeping a row’s values together, keep <b>all values of one column</b> together, one file per column. A query now reads and parses only the columns it needs.',
        'This relies on every column file holding rows in the <b>same order</b>: to reconstruct row 23, take the 23rd entry from every column file. (The technique isn’t limited to relational data — Parquet applies it to document models too, based on Google’s Dremel.)',
      ],
      metrics: { cols: 3, size: null },
      good: ['cols'],
      scene: {
        groups: {
          c1: { x: 0, y: 1, dir: 'row', cw: 4.4, label: 'date_key file', cells: ['140102', '140102', '140103'] },
          c2: { x: 0, y: 5, dir: 'row', cw: 4.4, label: 'product_sk file', cells: ['69', '31', '31'] },
          c3: { x: 0, y: 9, dir: 'row', cw: 4.4, label: 'quantity file', cells: ['1', '3', '1'] },
          ign: { x: 0, y: 14, dir: 'row', cw: 4.4, label: 'store_sk, promo, customer, prices — untouched', cells: [{ t: '…', mark: 'ghost' }, { t: '…', mark: 'ghost' }] },
        },
      },
    },
    {
      short: 'Bitmaps',
      tag: 'technique',
      title: 'Bitmap and run-length encoding (Figure 3-11)',
      body: [
        'Columns in a warehouse are often <b>repetitive</b> — good for compression. A popular technique: <span class="term">bitmap encoding</span>. For a column with n distinct values, build n bitmaps (one per value), one bit per row, set to 1 where that row has that value.',
        'If n is small (e.g. ~200 countries), store bitmaps directly, one bit per row. If n is bigger, bitmaps get <b>sparse</b> (mostly zeros) — compress them further with <span class="term">run-length encoding</span>: e.g. <code>product_sk = 31</code> becomes <code>5 zeros, 4 ones, 3 zeros, 3 ones, …</code> instead of 15 raw bits.',
      ],
      metrics: { cols: 1, size: 'few bits/row' },
      good: ['size'],
      scene: {
        groups: {
          vals: { x: 0, y: 0, dir: 'row', cw: 2.2, label: 'product_sk column', cells: ['69', '69', '74', '31', '31'] },
          b69: { x: 0, y: 5, dir: 'row', cw: 2.2, label: 'bitmap: =69', cells: [{ t: '1', tone: 'teal' }, { t: '1', tone: 'teal' }, '0', '0', '0'] },
          b74: { x: 0, y: 9, dir: 'row', cw: 2.2, label: 'bitmap: =74', cells: ['0', '0', { t: '1', tone: 'amber' }, '0', '0'] },
          b31: { x: 0, y: 13, dir: 'row', cw: 2.2, label: 'bitmap: =31', cells: ['0', '0', '0', { t: '1', tone: 'green' }, { t: '1', tone: 'green' }] },
          rle: { x: 14, y: 13, dir: 'row', cw: 3.6, label: 'run-length encoded', cells: ['3 zeros', '2 ones'] },
        },
      },
    },
    {
      short: 'Queries & SIMD',
      tag: 'technique',
      title: 'Bitwise queries and vectorized processing',
      body: [
        'Bitmap columns answer common warehouse filters directly: <code>WHERE product_sk IN (30,68,69)</code> is a bitwise <b>OR</b> of three bitmaps; <code>WHERE product_sk=31 AND store_sk=3</code> is a bitwise <b>AND</b> of two bitmaps — fast, because the k-th bit of every column refers to the same row.',
        'Beyond disk bandwidth, analytic engines also optimize CPU use: loading a chunk of compressed column data that fits in the <b>L1 cache</b> and iterating in a tight loop, using SIMD instructions and avoiding branch mispredictions. This is <span class="term">vectorized processing</span> — column compression lets more rows fit per cache load, which is why columnar layout helps CPU efficiency as well as I/O.',
      ],
      metrics: { cols: 2, size: 'few bits/row' },
      scene: {
        nodes: {
          b1: { kind: 'index', x: 0, y: 4, label: 'bitmap A', size: 'sm' },
          b2: { kind: 'index', x: 0, y: 11, label: 'bitmap B', size: 'sm' },
          cpu: { kind: 'cpu', x: 14, y: 7, label: 'CPU: AND/OR', sub: 'SIMD, L1 cache', state: 'hot' },
        },
        links: { a: { from: 'b1', to: 'cpu' }, b: { from: 'b2', to: 'cpu' } },
        flows: [{ link: 'a', kind: 'read', rate: 1.2 }, { link: 'b', kind: 'read', rate: 1.2 }],
      },
    },
    {
      short: 'Sort order',
      tag: 'technique',
      title: 'Choosing a sort order',
      body: [
        'Row order within a column store doesn’t matter structurally — insertion order (append to each column) is simplest. But, like SSTables, you can <b>impose an order</b> and use it as an index. Sorting must happen <b>a whole row at a time</b> (choosing which row goes where), even though storage is by column — sorting each column independently would scramble which values belong together.',
        'Pick a first sort key from common queries — e.g. <code>date_key</code>, so scans over “last month” skip everything else. A <b>second</b> sort key orders rows that tie on the first (e.g. <code>product_sk</code>, grouping same-product sales on the same day).',
      ],
      callout: { kind: 'tip', text: 'Sorting also helps compression: if the primary sort column has few distinct values, sorting creates long runs of the same value — cheap to run-length-encode, even over billions of rows. Later sort keys are more jumbled and compress less well, but the first few columns still win overall.' },
      metrics: { cols: 2, size: 'tiny (RLE)' },
      scene: {
        groups: {
          unsorted: { x: 0, y: 1, dir: 'row', cw: 2.6, label: 'Insertion order: date_key', cells: ['140103', '140101', '140102', '140101'] },
          sorted: { x: 0, y: 7, dir: 'row', cw: 2.6, label: 'Sorted by date_key, then product_sk', cells: [{ t: '140101', tone: 'green' }, { t: '140101', tone: 'green' }, { t: '140102', tone: 'teal' }, { t: '140103', tone: 'amber' }] },
        },
      },
    },
    {
      short: 'Multiple sorts',
      tag: 'insight',
      title: 'Several different sort orders at once',
      body: [
        'Different queries favor different sort orders — so why pick just one? <b>C-Store</b> (and its commercial descendant <b>Vertica</b>) store the <b>same data sorted several ways</b> across replicas. Data is replicated anyway for fault tolerance, so replicate it sorted differently and route each query to whichever copy fits best.',
        'This resembles having multiple secondary indexes in a row store — but a row store keeps one canonical copy of each row (heap file or clustered index) with pointers from indexes to it. A column store with multiple sort orders has <b>no pointers at all</b>, just columns of values, each replica fully self-contained.',
      ],
      metrics: { cols: 2, size: 'tiny (RLE)' },
      scene: {
        groups: {
          r1: { x: 0, y: 1, dir: 'row', cw: 3.6, label: 'Replica A: sorted by date', cells: ['140101', '140101', '140102'] },
          r2: { x: 0, y: 7, dir: 'row', cw: 3.6, label: 'Replica B: sorted by product_sk', cells: ['sku 31', 'sku 31', 'sku 69'] },
        },
        nodes: { q1: { kind: 'app', x: 14, y: 1, label: 'Date-range query' }, q2: { kind: 'app', x: 14, y: 7, label: 'Product query' } },
        links: { a: { from: 'r1', to: 'q1' }, b: { from: 'r2', to: 'q2' } },
      },
    },
    {
      short: 'Writing',
      tag: 'tradeoff',
      title: 'Writing to column-oriented storage',
      body: [
        'Compression, sorting and column layout all speed up <b>reads</b> — at the cost of making <b>writes harder</b>. You cannot update-in-place a compressed, sorted column store the way a B-tree does: inserting a row in the middle would require rewriting every column file, since rows are identified only by their position.',
        'The fix borrows from earlier in the chapter: <b>LSM-trees</b>. All writes first land in an in-memory sorted store (row- or column-oriented, it doesn’t matter); once enough accumulate, they are merged in bulk with the on-disk column files into new files. Queries transparently combine on-disk data with recent in-memory writes — this is essentially what Vertica does.',
      ],
      metrics: { cols: 2, size: 'tiny (RLE)' },
      bad: ['cols'],
      scene: {
        nodes: { w: { kind: 'app', x: 0, y: 5, label: 'Writes' }, mem: { kind: 'memory', x: 11, y: 5, label: 'In-memory sorted store' } },
        groups: { cols: { x: 24, y: 2, dir: 'col', cw: 10, label: 'Column files on disk', cells: ['date_key', 'product_sk', '…'] } },
        links: { a: { from: 'w', to: 'mem' }, b: { from: 'mem', to: 'cols', label: 'bulk merge' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }, { link: 'b', kind: 'write', rate: 0.3 }],
      },
    },
    {
      short: 'Data cubes',
      tag: 'insight',
      title: 'Data cubes and materialized views (Figure 3-12)',
      body: [
        'If many queries repeat the same aggregate (SUM, COUNT, AVG…), it’s wasteful to recompute it from raw data every time. A <span class="term">materialized view</span> caches the result as an actual table on disk — unlike a virtual view, which is just a shortcut expanded into its underlying query at read time.',
        'A common special case is the <span class="term">data cube</span> (OLAP cube): a grid of aggregates grouped by combinations of dimensions. With two dimensions (date, product), cell (date, product) holds e.g. SUM(net_price) for that date-product pair; summing a row or column gives totals with one dimension removed. With five dimensions (date, product, store, promotion, customer) the same idea becomes a five-dimensional hypercube.',
      ],
      callout: { kind: 'warn', text: 'Materialized views make writes more expensive — every update must refresh the cached aggregate — so they are uncommon in OLTP but can pay off in read-heavy warehouses. A cube’s downside: it lacks the flexibility of raw data — e.g. you can’t filter by “price over $100” if price isn’t one of the cube’s dimensions. Most warehouses keep raw data and use cubes only as a targeted performance boost.' },
      metrics: { cols: 2, size: 'precomputed' },
      scene: {
        groups: {
          cube: { x: 0, y: 0, dir: 'row', cw: 4.2, label: 'SUM(net_price) by date × product', cells: [{ t: '149.60', sub: '2014-01-01 · sku 32' }, { t: '82.91', sub: '…33' }, { t: '31.01', sub: '…34' }] },
          totalCol: { x: 0, y: 6, dir: 'row', cw: 4.2, label: 'Row total (all products, that date)', cells: [{ t: '40,710.53', tone: 'teal' }] },
        },
        nodes: { raw: { kind: 'table', x: 18, y: 3, label: 'fact_sales', sub: 'raw rows, still kept' } },
        links: { a: { from: 'raw', to: 'cube' } },
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: column storage and data cubes',
      body: ['Column-oriented storage reads only needed columns, compresses them with bitmaps and run-length encoding, benefits from a chosen (even multiple) sort order, uses LSM-style writes, and data cubes pre-compute common aggregates.'],
      compare: {
        head: ['', 'Row-oriented', 'Column-oriented'],
        rows: [
          ['Query reads', 'Whole row', 'Only needed columns'],
          ['Compression', 'Modest', 'Strong (bitmap, RLE)'],
          ['Sort orders', 'One (via indexes)', 'Can replicate several'],
          ['Writes', 'Update in place', 'LSM-style buffered merge'],
          ['Aggregates', 'Computed per query', 'Can be pre-computed (cubes)'],
        ],
      },
      quiz: {
        q: 'Why must sorting in a column store happen a whole row at a time, not column by column?',
        options: ['Column files must all stay the same length', 'Sorting each column independently would break the row-reconstruction correspondence between columns', 'Row-at-a-time sorting is required by SQL'],
        answer: 1,
        explain: 'A row is reconstructed by taking the k-th entry from every column file. If columns were sorted independently, the k-th entries would no longer belong to the same original row.',
      },
      metrics: { cols: 3, size: 'tiny (RLE)' },
      scene: {
        groups: {
          c1: { x: 0, y: 0, dir: 'row', cw: 3.6, label: 'date_key (sorted)', cells: ['140101', '140101', '140102'] },
          c2: { x: 0, y: 5, dir: 'row', cw: 3.6, label: 'product_sk', cells: ['31', '69', '31'] },
          cube: { x: 0, y: 10, dir: 'row', cw: 6.6, label: 'Materialized cube', cells: [{ t: 'date × product', tone: 'teal' }] },
        },
      },
    },
  ],
};
