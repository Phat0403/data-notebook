// Chapter 3 · The simplest database and hash indexes (pp. 67–73, Figures 3-1, 3-2, 3-3)
const row = (x, y, label, cells, extra = {}) => ({ x, y, label, cells, cw: 4.4, ...extra });

const seg1 = ['mew: 1078', 'purr: 2103', 'purr: 2104', 'mew: 1079', 'mew: 1080', 'mew: 1081'];
const seg1b = ['purr: 2105', 'purr: 2106', 'purr: 2107', 'yawn: 511', 'purr: 2108', 'mew: 1082'];

export default {
  id: 'c3-log-hash',
  chapter: 3,
  order: 1,
  title: 'From an Append-only Log to Hash Indexes',
  summary: 'The world’s simplest database is a file you append to. Add an in-memory hash map and segment compaction, and you have Bitcask.',
  minutes: 14,
  level: 'beginner',
  pages: '67–73',
  covers: ['Hash indexes'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'write', label: 'Write cost', icon: 'Pencil' },
    { id: 'read', label: 'Lookup cost', icon: 'Search' },
    { id: 'disk', label: 'Disk used', icon: 'HardDrive' },
  ],
  goals: [
    { text: 'Why appending to a log is the fastest possible write', step: 1 },
    { text: 'Indexes: speed up reads, slow down writes', step: 2 },
    { text: 'A hash map of key → byte offset (Bitcask)', step: 3 },
    { text: 'Segments, compaction and merging reclaim disk space', step: 4 },
    { text: 'Tombstones, crash recovery, checksums and a single writer', step: 7 },
    { text: 'The limits: keys must fit in RAM, no range queries', step: 9 },
  ],
  steps: [
    {
      short: 'Simplest DB',
      tag: 'setup',
      title: 'The world’s simplest database: two Bash functions',
      body: [
        'A database must do two things: store data you give it, and give it back later. The simplest version: <code>db_set</code> runs <code>echo "$1,$2" &gt;&gt; database</code>, and <code>db_get</code> greps for the key and takes the <b>last</b> match (<code>tail -n 1</code>).',
        'Every <code>db_set</code> appends a line; old values are never overwritten. Updating key 42 twice leaves both lines in the file. This is a <span class="term">log</span>: an append-only sequence of records (not necessarily human-readable).',
      ],
      callout: { kind: 'insight', text: 'Appending to a file is very efficient — many real databases use an internal log just like this. They add concurrency control, space reclamation, error handling and partial-write detection.' },
      metrics: { write: 'O(1) append', read: null, disk: 'grows forever' },
      good: ['write'],
      scene: {
        nodes: { app: { kind: 'app', x: 2, y: 5, label: 'db_set 42 …' } },
        groups: {
          file: { x: 9, y: 2, dir: 'col', cw: 24, label: 'file: database', cells: [
            '123456,{"name":"London",…}',
            '42,{"name":"San Francisco",…Golden Gate}',
            { t: '42,{"name":"San Francisco",…Exploratorium}', mark: 'new', tone: 'orange' },
          ] },
        },
        links: { w: { from: 'app', to: 'file.2' } },
        flows: [{ link: 'w', kind: 'write', rate: 0.6 }],
        notes: [{ x: 9, y: 9, w: 16, text: 'Updates append; the latest line wins.' }],
      },
    },
    {
      short: 'O(n) reads',
      tag: 'problem',
      title: 'Reads scan the whole file',
      body: [
        '<code>db_get</code> must scan the entire file from start to end for every lookup: cost <b>O(n)</b>. Double the records and a lookup takes twice as long.',
        'The fix is an <span class="term">index</span>: extra metadata kept on the side as a signpost to the data. It is <i>derived</i> from the primary data — adding or removing it changes only query speed, not content.',
      ],
      callout: { kind: 'warn', text: 'The key trade-off: well-chosen indexes speed up reads, but every index slows down writes, since it must be updated on each write. So databases don’t index everything by default — you choose indexes from your query patterns.' },
      metrics: { write: 'O(1) append', read: 'O(n) scan', disk: 'grows forever' },
      bad: ['read'],
      scene: {
        nodes: { q: { kind: 'user', x: 2, y: 5, label: 'db_get 42' } },
        groups: {
          file: { x: 9, y: 2, dir: 'col', cw: 24, label: 'file: database (scanned top to bottom)', cells: [
            { t: '123456,{"name":"London",…}', mark: 'ghost' },
            { t: '42,{"name":"San Francisco",…Golden Gate}', mark: 'ghost' },
            { t: '42,{"name":"San Francisco",…Exploratorium}', mark: 'hit', tone: 'green' },
          ] },
        },
        links: { r: { from: 'q', to: 'file.0' } },
        flows: [{ link: 'r', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Hash index',
      tag: 'solution',
      title: 'Keep a hash map of key → byte offset',
      body: [
        'The simplest index for an append-only file: an in-memory <span class="term">hash map</span> where every key maps to the <b>byte offset</b> of its latest value. On write, append and update the map; on read, look up the offset, seek, read.',
        'In Figure 3-1, key <code>123456</code> is at offset 0 and key <code>42</code> at offset 64. This is essentially what <span class="term">Bitcask</span> (Riak’s default storage engine) does.',
      ],
      callout: { kind: 'book', text: 'Bitcask requires all keys to fit in RAM; values can be larger than memory, needing just one disk seek — or none if the data is already in the filesystem cache.' },
      changes: ['+ In-memory hash map', '~ Lookup = one seek'],
      metrics: { write: 'append + map', read: '1 seek', disk: 'grows forever' },
      good: ['read'],
      scene: {
        groups: {
          map: { x: 0, y: 2, dir: 'col', label: 'In-memory hash map', cells: ['123456 → 0', { t: '42 → 64', tone: 'teal', mark: 'hit' }], cw: 7 },
          log: { x: 13, y: 2, dir: 'row', cw: 12, label: 'Log-structured file on disk', cells: [
            { t: '123456,{London…}', sub: 'offset 0' }, { t: '42,{San Francisco…}', sub: 'offset 64', tone: 'green' },
          ] },
        },
        nodes: { q: { kind: 'user', x: 3, y: 11, label: 'db_get 42' } },
        links: { m: { from: 'map.1', to: 'log.1', label: 'seek 64', curve: 0.2 }, a: { from: 'q', to: 'map.1' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }, { link: 'm', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Cat videos',
      tag: 'case',
      title: 'Where Bitcask shines: many writes per key',
      body: [
        'Bitcask suits workloads where each key’s value is updated very often. Example: the key is the URL of a cat video and the value is its play count, incremented on every play.',
        'Lots of writes, but not too many distinct keys — so all keys fit in memory.',
      ],
      metrics: { write: 'append + map', read: '1 seek', disk: 'grows forever' },
      bad: ['disk'],
      scene: {
        nodes: { v: { kind: 'users', icon: 'Play', x: 2, y: 4, label: 'Viewers', sub: 'press play' } },
        groups: {
          seg: row(9, 2, 'Data file segment', seg1),
          seg2: row(9, 5, null, seg1b, { note: 'Same few keys, written over and over' }),
        },
        links: { w: { from: 'v', to: 'seg.0' } },
        flows: [{ link: 'w', kind: 'write', rate: 1.6 }],
      },
    },
    {
      short: 'Compaction',
      tag: 'technique',
      title: 'Segments and compaction (Figure 3-2)',
      body: [
        'To avoid running out of disk, break the log into <span class="term">segments</span> of a certain size: close a segment when it is full and start writing a new one.',
        'Then run <span class="term">compaction</span> on closed segments: throw away duplicate keys and keep only the most recent update for each key. Twelve records shrink to three.',
      ],
      changes: ['+ Segment files', '+ Compaction'],
      metrics: { write: 'append + map', read: '1 seek', disk: '12 → 3 records' },
      good: ['disk'],
      scene: {
        groups: {
          seg: row(0, 1.5, 'Data file segment', seg1.map((t) => ({ t, mark: t === 'mew: 1082' ? undefined : 'dead' }))),
          seg2: row(0, 4, null, seg1b.map((t) => ({ t, mark: ['yawn: 511', 'purr: 2108', 'mew: 1082'].includes(t) ? 'hit' : 'dead' }))),
          comp: row(8, 11, 'Compacted segment', [{ t: 'yawn: 511', tone: 'green' }, { t: 'mew: 1082', tone: 'green' }, { t: 'purr: 2108', tone: 'green' }]),
        },
        nodes: { c: { kind: 'worker', icon: 'Scissors', x: 4, y: 11.8, size: 'sm', label: 'compact' } },
        links: { a: { from: 'seg2', to: 'comp', curve: 0.1 } },
        flows: [{ link: 'a', kind: 'write', rate: 0.5 }],
      },
    },
    {
      short: 'Merging',
      tag: 'technique',
      title: 'Compact and merge segments together (Figure 3-3)',
      body: [
        'Compaction makes segments much smaller, so we can also <b>merge</b> several segments while compacting. Segments are never modified: the merged result goes to a <b>new file</b>.',
        'This runs in a background thread while reads and writes continue on the old segments. When done, reads switch to the merged segment and the old files are deleted.',
        'Each segment has its own hash map. A lookup checks the newest segment’s map first, then the next older one; merging keeps the number of segments small.',
      ],
      metrics: { write: 'append + map', read: 'few maps', disk: '24 → 4 records' },
      good: ['disk'],
      scene: {
        groups: {
          s1: row(0, 1.5, 'Segment 1 (compacted view)', ['yawn: 511', 'mew: 1082', 'purr: 2108']),
          s2: row(0, 6.5, 'Segment 2 (compacted view)', ['scratch: 252', 'mew: 1087', 'purr: 2114']),
          m: row(19, 4, 'Merged segments 1 and 2 (new file)', [{ t: 'yawn: 511', tone: 'green' }, { t: 'scratch: 252', tone: 'green' }, { t: 'mew: 1087', tone: 'green' }, { t: 'purr: 2114', tone: 'green' }], { cw: 4.6 }),
        },
        links: { a: { from: 's1', to: 'm', curve: 0.1 }, b: { from: 's2', to: 'm', curve: -0.1 } },
        flows: [{ link: 'a', kind: 'write', rate: 0.5 }, { link: 'b', kind: 'write', rate: 0.5 }],
        notes: [{ x: 19, y: 9, w: 15, text: 'Old segment files are deleted after reads switch over.' }],
      },
    },
    {
      short: 'Real details',
      tag: 'technique',
      title: 'Making it work: format, deletes, crashes, concurrency',
      body: [
        '<b>File format:</b> binary beats CSV — encode the string length in bytes, then the raw string, no escaping. <b>Deleting:</b> append a special deletion record, a <span class="term">tombstone</span>; merging then discards earlier values for that key.',
        '<b>Crash recovery:</b> in-memory hash maps are lost on restart. Re-reading every segment is slow, so Bitcask stores a snapshot of each segment’s map on disk. <b>Partially written records:</b> checksums let corrupted tails be detected and ignored.',
        '<b>Concurrency:</b> writes are strictly sequential, so typically there is <b>one writer thread</b>; immutable segments can be read by many threads at once.',
      ],
      metrics: { write: 'append + map', read: '1 seek', disk: 'compacted' },
      scene: {
        groups: {
          seg: row(0, 2, 'Active segment', ['mew: 1090', 'purr: 2120', { t: 'yawn: ✝', tone: 'red', mark: 'new', sub: 'tombstone' }, { t: 'mew: 10▒', tone: 'amber', mark: 'dead', sub: 'bad checksum' }]),
          snap: { x: 0, y: 9, dir: 'row', label: 'Hash-map snapshot on disk', cells: ['mew → 0', 'purr → 12'], cw: 5 },
        },
        nodes: {
          w: { kind: 'worker', x: 24, y: 2.8, label: 'One writer', icon: 'Pencil' },
          r: { kind: 'users', x: 24, y: 10, label: 'Many readers' },
          mem: { kind: 'memory', x: 14, y: 10, label: 'Rebuilt map' },
        },
        links: { a: { from: 'w', to: 'seg.3' }, b: { from: 'snap', to: 'mem' }, c: { from: 'r', to: 'mem' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.5 }, { link: 'b', kind: 'read', rate: 0.5 }],
      },
    },
    {
      short: 'Why append',
      tag: 'insight',
      title: 'Why not update in place?',
      body: [
        'Appending looks wasteful, but it wins: appending and merging are <b>sequential writes</b>, much faster than random writes on both spinning disks and SSDs.',
        'Concurrency and crash recovery are much simpler when segments are immutable: a crash can’t leave a value half old, half new. And merging old segments avoids fragmentation over time.',
      ],
      metrics: { write: 'sequential', read: '1 seek', disk: 'compacted' },
      good: ['write'],
      scene: {
        groups: {
          seq: { x: 0, y: 2, dir: 'row', cw: 2.4, label: 'Append: sequential writes', cells: ['1', '2', '3', '4', '5', '6', { t: '7', mark: 'new', tone: 'green' }] },
          rnd: { x: 21, y: 2, dir: 'row', cw: 2.4, label: 'In place: random writes', cells: [{ t: '3', tone: 'red' }, '·', { t: '1', tone: 'red' }, '·', '·', { t: '2', tone: 'red' }] },
          torn: { x: 21, y: 9, dir: 'row', cw: 6, label: 'Crash mid-overwrite', cells: [{ t: 'old½ + new½', tone: 'red', mark: 'dead' }] },
        },
        nodes: { ok: { kind: 'disk', icon: 'CircleCheck', tone: 'green', x: 8, y: 10, label: 'Immutable segments', sub: 'nothing torn' } },
      },
    },
    {
      short: 'Limits',
      tag: 'tradeoff',
      title: 'Limits of the hash table index',
      body: [
        'The hash table <b>must fit in memory</b>. An on-disk hash map is hard to make fast: lots of random I/O, expensive to grow when full, fiddly collision handling.',
        '<b>Range queries are inefficient</b>: to fetch all keys between <code>kitty00000</code> and <code>kitty99999</code> you must look up each key individually.',
      ],
      callout: { kind: 'tip', text: 'Next: an index structure without these limits — SSTables and LSM-trees.' },
      metrics: { write: 'sequential', read: 'no ranges', disk: 'compacted' },
      bad: ['read'],
      scene: {
        nodes: {
          ram: { kind: 'memory', x: 3, y: 4, label: 'RAM', sub: 'too many keys', state: 'hot', load: 1, tags: [{ text: 'out of memory', tone: 'red' }] },
          q: { kind: 'user', x: 3, y: 13, label: 'kitty00000…99999' },
        },
        groups: {
          h: { x: 12, y: 10, dir: 'row', cw: 4.6, label: 'Hash buckets: no order', cells: ['kitty73120', 'kitty00412', 'kitty98001', 'kitty21474'] },
        },
        links: { a: { from: 'q', to: 'h.0' } },
        flows: [{ link: 'a', kind: 'read', rate: 2 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: log + hash index',
      body: ['An append-only log gives the fastest writes; an in-memory hash index makes reads one seek; segments with compaction and merging keep disk use bounded.'],
      compare: {
        head: ['', 'Plain log (db_get)', 'Log + hash index (Bitcask)'],
        rows: [
          ['Write', 'Append', 'Append + update map'],
          ['Point lookup', 'O(n) scan', 'One seek'],
          ['Disk space', 'Grows forever', 'Compaction + merging'],
          ['Range queries', 'Scan', 'Not efficient'],
          ['Requirement', '—', 'All keys fit in RAM'],
        ],
      },
      quiz: {
        q: 'How does a log-structured hash store delete a key?',
        options: ['Overwrite the record in place with zeros', 'Append a tombstone; merging later discards older values', 'Remove the key from the hash map only'],
        answer: 1,
        explain: 'Segments are immutable, so deletion is itself an appended record — a tombstone. When segments are merged, it tells the merge to drop all previous values for that key.',
      },
      metrics: { write: 'sequential', read: '1 seek', disk: 'compacted' },
      scene: {
        groups: {
          map: { x: 0, y: 2, dir: 'col', label: 'Hash map (newest segment)', cells: ['mew → 0', 'purr → 12', 'yawn → ✝'], cw: 7 },
          s3: row(12, 2, 'Active segment', ['mew: 1090', 'purr: 2120', { t: 'yawn: ✝', tone: 'red' }]),
          m: row(12, 8, 'Merged older segment', ['yawn: 511', 'scratch: 252', 'mew: 1087', 'purr: 2114']),
        },
        links: { a: { from: 'map', to: 's3.0' } },
        flows: [{ link: 'a', kind: 'read', rate: 0.6 }],
      },
    },
  ],
};
