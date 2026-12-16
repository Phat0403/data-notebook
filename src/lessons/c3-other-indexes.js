// Chapter 3 · Other indexing structures, in-memory databases, OLTP vs OLAP (pp. 82–89, Table 3-1)
export default {
  id: 'c3-other-indexes',
  chapter: 3,
  order: 4,
  title: 'Secondary Indexes, Multi-column, Fuzzy, and In-memory',
  summary: 'Beyond primary-key lookups: secondary indexes, clustered/covering indexes, multi-column and fuzzy search, in-memory databases, and where OLTP diverges from OLAP.',
  minutes: 14,
  level: 'intermediate',
  pages: '82–89',
  covers: ['Other indexing structures', 'Keeping everything in memory', 'Transaction Processing or Analytics?'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'hop', label: 'Index → row hop', icon: 'ArrowRight' },
    { id: 'dims', label: 'Indexed dimensions', icon: 'Boxes' },
  ],
  goals: [
    { text: 'Secondary indexes: non-unique keys that point to rows', step: 1 },
    { text: 'Heap files vs. clustered vs. covering indexes', step: 2 },
    { text: 'Concatenated, multi-dimensional and fuzzy indexes', step: 3 },
    { text: 'In-memory databases: durability without disk reads on the hot path', step: 5 },
    { text: 'OLTP vs. OLAP: different access patterns, Table 3-1', step: 6 },
  ],
  steps: [
    {
      short: 'Secondary',
      tag: 'setup',
      title: 'Secondary indexes',
      body: [
        'So far, every index has been a <b>primary key</b> index: one value per key. A <span class="term">secondary index</span> is built the same way but keys are <b>not unique</b> — many rows can share one key, e.g. an index on <code>user_id</code> to find all of a user’s rows across tables for joins.',
        'Two ways to handle duplicate keys: make the index value a <b>list</b> of matching row IDs (like a posting list), or make each key unique by <b>appending a row ID</b> to it. Either way, both B-trees and log-structured indexes work as secondary indexes.',
      ],
      metrics: { hop: null, dims: 1 },
      scene: {
        groups: { idx: { x: 0, y: 2, dir: 'col', label: 'Secondary index on user_id', cells: [{ t: '42 → [row7, row19, row31]' }, '43 → [row2]'] } },
        nodes: { rows: { kind: 'table', x: 18, y: 4, label: 'rows table' } },
        links: { a: { from: 'idx.0', to: 'rows' } },
      },
    },
    {
      short: 'Heap file',
      tag: 'technique',
      title: 'Heap files, clustered and covering indexes',
      body: [
        'An index’s value can be the row itself, or a <b>reference</b> to it stored elsewhere — that separate store is a <span class="term">heap file</span> (no particular order, possibly append-only). This avoids duplicating data when several secondary indexes exist: each just points into the one heap.',
        'When the extra hop hurts reads too much, store the row <b>directly inside the index</b>: a <span class="term">clustered index</span> (e.g. MySQL InnoDB’s primary key). A middle ground, a <span class="term">covering index</span>, stores just some columns inside the index so common queries can be answered from the index alone.',
      ],
      callout: { kind: 'warn', text: 'Clustered and covering indexes speed up reads but add storage and write overhead, and the database must work harder to keep the duplicated data consistent under transactions.' },
      metrics: { hop: '1 (heap)', dims: 1 },
      scene: {
        groups: {
          idxA: { x: 0, y: 1, dir: 'col', cw: 7, label: 'Nonclustered index', cells: ['42 → heap#7'] },
          heap: { x: 10, y: 1, dir: 'row', cw: 4, label: 'Heap file', cells: ['row', { t: 'row 42', tone: 'teal' }, 'row'] },
          idxB: { x: 0, y: 7, dir: 'col', cw: 7, label: 'Clustered index', cells: [{ t: '42 → {full row}', tone: 'green' }] },
          idxC: { x: 0, y: 11, dir: 'col', cw: 7, label: 'Covering index', cells: [{ t: '42 → {name, price}', tone: 'amber' }] },
        },
        links: { a: { from: 'idxA.0', to: 'heap.1' } },
      },
    },
    {
      short: 'Multi-column',
      tag: 'technique',
      title: 'Concatenated and multi-dimensional indexes',
      body: [
        'A <span class="term">concatenated index</span> combines several fields into one key by appending one column to another — like a phone book’s (lastname, firstname) → number. It can find all people with a given last name, or a given last+first name — but not first name alone.',
        'For queries over several dimensions at once (e.g. latitude <b>and</b> longitude in a bounding-box search), a B-tree on one column cannot help. One option: map 2D coordinates to a single number with a <b>space-filling curve</b>, then use a regular B-tree. More commonly, specialized <span class="term">R-trees</span> are used (e.g. PostGIS). The same idea applies beyond geography — a 3D index on (red, green, blue), or a 2D index on (date, temperature) — anywhere two dimensions should be narrowed down together, as used in HyperDex.',
      ],
      metrics: { hop: '1 (heap)', dims: 2 },
      scene: {
        groups: {
          phone: { x: 0, y: 1, dir: 'col', label: '(lastname, firstname) → phone', cells: ['Smith, Amy → …', 'Smith, Bob → …', 'Stone, Cat → …'] },
        },
        nodes: {
          map: { kind: 'graph', icon: 'MapPin', x: 24, y: 3, label: 'R-tree', sub: '(lat, lon) bounding box' },
        },
      },
    },
    {
      short: 'Fuzzy',
      tag: 'technique',
      title: 'Fuzzy indexes',
      body: [
        'Every index so far assumes exact keys or sorted ranges. <span class="term">Fuzzy</span> queries need something else — finding misspelled or similar words. <b>Lucene</b> can search within a given <span class="term">edit distance</span> (1 = one letter added, removed or replaced).',
        'Lucene’s term dictionary is SSTable-like, but its in-memory index is a <b>finite state automaton</b> over characters — similar to a trie — rather than a sparse offset list. That automaton can become a <span class="term">Levenshtein automaton</span> for efficient edit-distance search. Beyond this, fuzzy techniques shade into document classification and machine learning.',
      ],
      metrics: { hop: null, dims: 1 },
      scene: {
        nodes: { q: { kind: 'user', x: 0, y: 5, label: 'search "kitten"' } },
        groups: { terms: { x: 10, y: 2, dir: 'col', label: 'Edit distance ≤ 1', cells: [{ t: 'kitten', tone: 'green', mark: 'hit' }, { t: 'sitten', tone: 'teal', mark: 'hit' }, { t: 'kitten\'s', tone: 'teal', mark: 'hit' }] } },
        links: { a: { from: 'q', to: 'terms' } },
      },
    },
    {
      short: 'In-memory',
      tag: 'technique',
      title: 'Keeping everything in memory',
      body: [
        'Disks are durable and cheap per GB, which is why so much indexing machinery exists to work around their slowness. As RAM gets cheaper and many datasets are small enough to fit entirely in memory, <span class="term">in-memory databases</span> have emerged — potentially distributed across machines.',
        '<b>Memcached</b> is cache-only (fine to lose on restart). Others aim for durability: battery-backed RAM (rare), an append-only log, periodic snapshots, or replication. <b>VoltDB</b>, <b>MemSQL</b> and <b>Oracle TimesTen</b> are relational in-memory stores; <b>RAMCloud</b> is a durable in-memory key-value store; <b>Redis</b> and <b>Couchbase</b> offer weaker, asynchronous durability.',
        'Counter-intuitively, the speedup isn’t mainly from <i>avoiding disk reads</i> — the OS caches hot disk blocks in memory anyway. It’s from avoiding the overhead of <b>encoding</b> data structures into a form that can be written to disk. In-memory stores can also offer data models hard to do on disk, like Redis’s priority queues and sets. Recent <span class="term">anti-caching</span> research evicts least-recently-used data to disk (like OS virtual memory, but at record granularity) to go beyond RAM size while keeping indexes in memory.',
      ],
      metrics: { hop: '0 (RAM)', dims: 1 },
      good: ['hop'],
      scene: {
        nodes: {
          db: { kind: 'memory', x: 2, y: 5, label: 'In-memory store', sub: 'Redis, VoltDB, RAMCloud' },
          log: { kind: 'log', x: 16, y: 5, label: 'Append log', sub: 'for durability' },
        },
        links: { a: { from: 'db', to: 'log', label: 'async' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.4 }],
      },
    },
    {
      short: 'OLTP/OLAP',
      tag: 'solution',
      title: 'OLTP vs. OLAP (Table 3-1)',
      body: [
        '<span class="term">Transaction processing (OLTP)</span>: an application looks up a small number of records by key and inserts or updates based on user input — low-latency, user-facing, random access. <span class="term">Analytic processing (OLAP)</span>: a query scans huge numbers of records to compute aggregates (count, sum, average) for business intelligence, not raw rows.',
        'Table 3-1 contrasts them: OLTP reads a <b>small number of records fetched by key</b>; OLAP <b>aggregates over a large number of records</b>. OLTP writes are <b>random-access, low-latency</b> from user input; OLAP writes are <b>bulk import (ETL) or event streams</b>. OLTP is used by the <b>end user</b> via a web app; OLAP by an <b>internal analyst</b> for decision support. OLTP holds the <b>latest state</b>; OLAP holds a <b>history of events over time</b>. OLTP datasets run gigabytes–terabytes; OLAP terabytes–petabytes.',
      ],
      callout: { kind: 'book', text: 'A transaction needn’t have ACID properties — it just means low-latency reads/writes, as opposed to periodic batch jobs. OLTP and OLAP both used the same relational databases at first; SQL fits both. By the late 1980s/early 90s, companies started running analytics on a separate database instead.' },
      metrics: { hop: null, dims: 1 },
      scene: {
        nodes: {
          user: { kind: 'user', x: 0, y: 1, label: 'End user' },
          oltp: { kind: 'db', x: 11, y: 1, label: 'OLTP', sub: 'small reads by key', state: 'hot' },
          analyst: { kind: 'ops', x: 26, y: 9, label: 'Analyst' },
          olap: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 11, y: 9, label: 'OLAP', sub: 'aggregate over millions' },
        },
        links: { a: { from: 'user', to: 'oltp' }, b: { from: 'analyst', to: 'olap' } },
        flows: [{ link: 'a', kind: 'write', rate: 1.2 }, { link: 'b', kind: 'read', rate: 0.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: other indexes and OLTP vs. OLAP',
      body: ['Secondary, clustered, covering, multi-column and fuzzy indexes extend the primary-key idea; in-memory databases skip disk-encoding overhead; OLTP and OLAP have fundamentally different access patterns.'],
      compare: {
        head: ['', 'OLTP', 'OLAP'],
        rows: [
          ['Main read', 'Few records by key', 'Aggregate over many records'],
          ['Main write', 'Random, low-latency, user input', 'Bulk ETL or event stream'],
          ['Used by', 'End user / customer', 'Internal analyst'],
          ['Data represents', 'Latest state', 'History of events'],
          ['Size', 'GB–TB', 'TB–PB'],
        ],
      },
      quiz: {
        q: 'Why is a covering index a trade-off rather than a free win?',
        options: ['It only works with hash indexes', 'Storing extra columns in the index speeds some reads but adds storage and write overhead', 'It removes the need for a heap file entirely'],
        answer: 1,
        explain: 'A covering index duplicates some column data inside the index so queries can be answered without a second hop to the heap file — but that duplication costs storage and must be kept consistent on every write.',
      },
      metrics: { hop: '0–1', dims: 2 },
      scene: {
        groups: {
          cov: { x: 0, y: 1, dir: 'col', cw: 10, label: 'Covering index', cells: [{ t: 'sku 42 → {name, price}', tone: 'amber' }] },
        },
        nodes: {
          oltp: { kind: 'db', x: 16, y: 1, label: 'OLTP', sub: 'row store' },
          olap: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 16, y: 9, label: 'OLAP', sub: 'column store next' },
        },
      },
    },
  ],
};
