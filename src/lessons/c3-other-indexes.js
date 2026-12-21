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
    { text: 'Secondary indexes: another way to find rows', step: 1 },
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
        'Order IDs identify individual orders. How do you find all three orders for user 42 without scanning the orders table?',
        'Add a <span class="term">secondary index</span> on <code>user_id</code>. Secondary means another access path besides the primary key. It can enforce uniqueness, but here several orders share a user ID.',
        'Two ways to handle the duplicates: make each index value a list of matching row identifiers, like a postings list in a full-text index, or append a row identifier so each key becomes unique. Either way, both B-trees and log-structured indexes can be secondary indexes.',
      ],
      metrics: { hop: null, dims: 1 },
      scene: {
        groups: { idx: { x: 0, y: 2, dir: 'col', label: 'Secondary index on user_id', cells: [{ t: '42 → [row7, row19, row31]' }, '43 → [row2]'] } },
        nodes: { rows: { kind: 'table', x: 18, y: 4, label: 'Orders' } },
        links: { a: { from: 'idx.0', to: 'rows' } },
      },
    },
    {
      short: 'Heap file',
      tag: 'technique',
      title: 'Heap files, clustered and covering indexes',
      body: [
        'The value in an index can be the row itself, or a reference to a row stored elsewhere. One common destination is a <span class="term">heap file</span>, which stores rows in no particular order.',
        'A heap may be append-only, or it may keep track of deleted rows so it can overwrite them later. Several secondary indexes can all point at one copy of the row, which is why the heap is common.',
        'If you update a value without changing the key, and the new value is not larger than the old one, the heap record can be overwritten in place. If the new value is larger, it usually moves. Then every index is updated, or a forwarding pointer is left in the old spot.',
        'When that extra hop is too slow, store the indexed row inside the index. That is a <span class="term">clustered index</span>.',
        'In MySQL’s InnoDB the primary key is always clustered, and secondary indexes refer to the primary key. SQL Server allows one clustered index per table.',
        'Coverage depends on the query. An index on SKU that includes name and price is a <span class="term">covering index</span> for “price of SKU 42”. Ask for stock too and the engine must fetch the row.',
      ],
      callout: { kind: 'warn', text: 'Clustered and covering indexes speed up reads. They also use extra storage, add overhead on writes, and force the database to do extra work so transactions do not show the duplicated data in an inconsistent state.' },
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
        'A single-column index can narrow candidates, leaving other conditions to check. The usual multi-column index is a <span class="term">concatenated index</span>, which appends one column to another in a chosen order.',
        'An old phone book maps (lastname, firstname) to a phone number. You can find one last name, or a last name plus a first name. For “Amy” alone there is no single contiguous range: an Amy could appear under every last name.',
        'Now consider a map search. A restaurant site stores latitude and longitude, and the map on screen is a rectangle, so the query bounds both axes at once.',
        'Sorting by (latitude, longitude) puts a latitude band together, but the longitude range repeats within it. A single scan of the band can include many points outside the rectangle. One option is a space-filling curve that turns the point into one number, then a normal B-tree.',
        'More often the index is an <span class="term">R-tree</span>. PostGIS implements them with PostgreSQL’s Generalized Search Tree.',
        'The same idea is not only for maps. A shop can index (red, green, blue). Weather data can index (date, temperature) and ask for 2013 readings between 25 and 30°C.',
        'A one-dimensional index would scan the whole year and then filter, or the other way around. HyperDex uses a multi-dimensional index so both bounds apply at once.',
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
        'The indexes so far assume exact data. They answer an exact key, or a range of keys in sort order. They do not find a similar key, such as a misspelled word.',
        'That search is a <span class="term">fuzzy</span> query. Lucene can find words within a given edit distance. An edit distance of 1 means one letter was added, removed, or replaced.',
        'Its term dictionary is an SSTable-like file, so a query needs a small in-memory index to learn the file offset of a key. In LevelDB that index is a sparse list of keys. In Lucene it is a finite state automaton over the characters, similar to a trie.',
        'A Levenshtein automaton tracks which spellings still fit the edit budget. Traverse the dictionary with it to skip prefixes that cannot match. For “kitten”, “kittens” costs one insertion.',
      ],
      metrics: { hop: null, dims: 1 },
      scene: {
        nodes: { q: { kind: 'user', x: 0, y: 5, label: 'search "kitten"' } },
        groups: { terms: { x: 10, y: 2, dir: 'col', label: 'Edit distance ≤ 1', cells: [{ t: 'kitten', tone: 'green', mark: 'hit' }, { t: 'kittens', tone: 'teal', mark: 'hit' }, { t: 'kitte', tone: 'teal', mark: 'hit' }] } },
        links: { a: { from: 'q', to: 'terms' } },
      },
    },
    {
      short: 'In-memory',
      tag: 'technique',
      title: 'Keeping everything in memory',
      body: [
        'Disks are awkward compared with RAM, both magnetic disks and SSDs. Data on disk has to be laid out carefully. We still use disks because they survive a power loss and cost less per gigabyte than RAM.',
        'As RAM gets cheaper, many datasets fit entirely in memory, possibly spread across several machines. That is an in-memory database.',
        'Some in-memory key-value stores, such as Memcached, are caches. Losing the data on restart is acceptable. Others aim for durability: battery-powered RAM (still unusual), a log of changes on disk, periodic snapshots, or replication to other machines.',
        'On restart the database reloads from disk or from a replica, unless it has that special hardware. In the design shown, reads use RAM and the disk log is for recovery.',
        'Check when writes are acknowledged. A reply before the log reaches durable storage can leave a window of lost updates after a power failure. A periodic snapshot alone loses changes since the last snapshot.',
        'The speedup is not mainly from skipping disk reads. A disk engine may never read the disk either, if the operating system already caches hot blocks in memory. In-memory engines can be faster because they skip the cost of encoding structures into a form that can be written to disk.',
        'They can also offer models that are hard to build on disk. Redis exposes priority queues and sets. Anti-caching evicts the least recently used records to disk when memory is short, and loads a record back when it is touched again.',
        'That is like virtual memory, but at record granularity rather than whole pages. The indexes still have to fit in memory, as they did for Bitcask.',
      ],
      metrics: { hop: '0 (RAM)', dims: 1 },
      good: ['hop'],
      scene: {
        nodes: {
          db: { kind: 'memory', x: 2, y: 5, label: 'In-memory store', sub: 'reads served from RAM' },
          log: { kind: 'log', x: 16, y: 5, label: 'Disk log', sub: 'durability only' },
        },
        links: { a: { from: 'db', to: 'log', label: 'append' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.4 }],
      },
    },
    {
      short: 'OLTP/OLAP',
      tag: 'solution',
      title: 'OLTP vs. OLAP (Table 3-1)',
      body: [
        '“Show order 42” and “How many orders shipped this year?” can both return one row. They differ in how much data the engine must examine.',
        'Transaction processing means low-latency reads and writes, as opposed to a batch job that runs only periodically. That interactive pattern is <span class="term">online transaction processing</span> (OLTP). The application looks up a small number of records by key and inserts or updates them from user input.',
        '<span class="term">Online analytic processing</span> (OLAP) is different. An analytic query scans a huge number of records and calculates aggregates such as count, sum, or average, rather than returning the raw rows. Business analysts write these queries for reports that help management decide.',
        'Classify the access pattern, not the database size, the job title of the caller or the number of result rows. The size ranges in Table 3-1 are examples, not thresholds.',
      ],
      callout: { kind: 'book', text: 'At first, the same databases served both patterns, and SQL works for both. In the late 1980s and early 1990s, companies started running analytics on a separate database, a data warehouse.' },
      metrics: { hop: null, dims: 1 },
      scene: {
        nodes: {
          user: { kind: 'user', x: 0, y: 1, label: 'End user' },
          oltp: { kind: 'db', x: 11, y: 1, label: 'OLTP', sub: 'few records by key', state: 'hot' },
          analyst: { kind: 'ops', x: 26, y: 9, label: 'Analyst' },
          olap: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 11, y: 9, label: 'OLAP', sub: 'aggregate over many records' },
        },
        links: { a: { from: 'user', to: 'oltp' }, b: { from: 'analyst', to: 'olap' } },
        flows: [{ link: 'a', kind: 'write', rate: 1.2 }, { link: 'b', kind: 'read', rate: 0.4 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: other indexes and OLTP vs. OLAP',
      body: [
        'Secondary indexes allow non-unique keys. A heap file stores the row once. A clustered index stores rows in key order. An index covers a query when it contains all the required columns.',
        'Concatenated, multi-dimensional, and fuzzy indexes answer queries a single sorted key cannot. OLTP looks up a few records by key. OLAP aggregates over a large history.',
      ],
      compare: {
        head: ['', 'OLTP', 'OLAP'],
        rows: [
          ['Main read', 'Small number of records, by key', 'Aggregate over a large number of records'],
          ['Main write', 'Random-access, low-latency, user input', 'Bulk import (ETL) or event stream'],
          ['Used by', 'End user / customer, via web app', 'Internal analyst, for decision support'],
          ['Data represents', 'Latest state (current point in time)', 'History of events over time'],
          ['Size', 'Gigabytes to terabytes', 'Terabytes to petabytes'],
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
          oltp: { kind: 'db', x: 16, y: 1, label: 'OLTP', sub: 'few records by key' },
          olap: { kind: 'db', icon: 'ChartColumn', tone: 'teal', x: 16, y: 9, label: 'OLAP', sub: 'aggregate over many rows' },
        },
      },
    },
  ],
};
