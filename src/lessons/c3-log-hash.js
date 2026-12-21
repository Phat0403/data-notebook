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
    { text: 'Why a cheap append can mean an expensive read', step: 1 },
    { text: 'Indexes: speed up reads, slow down writes', step: 2 },
    { text: 'A hash map of key → byte offset (Bitcask)', step: 3 },
    { text: 'Segments, compaction and merging reclaim disk space', step: 5 },
    { text: 'Tombstones, crash recovery, checksums and a single writer', step: 7 },
    { text: 'The limits: the index must fit in RAM, ranges are slow', step: 9 },
  ],
  steps: [
    {
      short: 'Simplest DB',
      tag: 'setup',
      title: 'The world’s simplest database: two Bash functions',
      body: [
        'You changed the attraction listed for city 42. Why does the file still show both attractions, and which one should a reader see? Try a store built from two Bash functions.',
        '<code>db_set</code> appends one line with <code>echo "$1,$2" &gt;&gt; database</code>. <code>db_get</code> keeps the last matching line, using <code>tail -n 1</code>.',
        'Every <code>db_set</code> only appends. Old values stay in the file. Update key 42 twice and both lines are still there.',
        'The latest line wins. This file is a <span class="term">log</span>: an append-only sequence of records. The records do not have to be human-readable.',
      ],
      callout: { kind: 'insight', text: 'Appending to a file is very efficient. Many databases use an internal log like this one. They also handle concurrency, reclaim disk space so the log does not grow forever, catch errors, and detect a record that was only partly written.' },
      metrics: { write: 'append', read: null, disk: 'grows forever' },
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
        notes: [{ x: 9, y: 9, w: 16, text: 'Updates append. The last line for a key wins.' }],
      },
    },
    {
      short: 'O(n) reads',
      tag: 'problem',
      title: 'Reads scan the whole file',
      body: [
        '<code>db_get</code> scans the file from the start to the end on every lookup. The cost is <b>O(n)</b>. Even if the first record matches, a later one could replace it. Doubling the record count doubles the number of records examined.',
        'An <span class="term">index</span> is extra metadata kept beside the data. It works as a signpost to the record you want. The index is derived from the primary data.',
        'You can rebuild this lookup index from the log. It costs memory and maintenance work but does not change which value wins.',
      ],
      callout: { kind: 'warn', text: 'A well-chosen index speeds up reads, but writes that affect an index must maintain it too. Databases do not index everything by default. You choose indexes from the queries your application actually runs.' },
      metrics: { write: 'append', read: 'O(n) scan', disk: 'grows forever' },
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
        'The simplest index on an append-only file is an in-memory <span class="term">hash map</span>. Each key maps to the <b>byte offset</b> where its latest record starts.',
        'A write appends the record and updates the map. A read looks up the offset, seeks to that byte, and reads the value.',
        'Rewind to before the update. In Figure 3-1, key <code>123456</code> sits at offset 0 and key <code>42</code> sits at offset 64. The next write to 42 moves its pointer to the new record. This is the idea behind <span class="term">Bitcask</span>.',
      ],
      callout: { kind: 'book', text: 'The hash map stays entirely in RAM, so every key must fit in memory. Values may be larger than memory. A read takes one disk seek, or no disk I/O if that part of the file is already in the filesystem cache.' },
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
        'Bitcask fits a workload where the value for each key is updated very often. The book’s example: the key is the URL of a cat video, and the value is the play count, incremented every time someone hits play.',
        'There are many writes, but not many distinct keys, so the keys fit in memory. You get a large number of writes per key.',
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
        'Appending forever fills the disk. Break the log into <span class="term">segments</span> of a certain size. When a segment is full, close it and write new records to the next segment.',
        '<span class="term">Compaction</span> throws away duplicate keys in a closed segment and keeps only the most recent value for each key. In Figure 3-2, twelve records become three: <code>yawn: 511</code>, <code>mew: 1082</code>, <code>purr: 2108</code>.',
      ],
      changes: ['+ Segment files', '+ Compaction'],
      metrics: { write: 'append + map', read: '1 seek', disk: '12 → 3 records' },
      good: ['disk'],
      scene: {
        groups: {
          seg: row(0, 1.5, 'Data file segment', seg1.map((t) => ({ t, mark: 'dead' }))),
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
        'Compaction often makes a segment much smaller, because a key is overwritten several times inside one segment. Several segments can be merged in the same pass.',
        'Segments are never modified after they are written. The merged segment is a <b>new file</b>.',
        'Merging runs in a background thread. Readers still use the closed files while writes go to a separate active segment. Publish the new file and its index together. Retire the inputs once existing readers finish.',
        'Each segment has its own in-memory hash map, from key to file offset. A lookup checks the newest segment’s map first, then the next older one. Merging keeps the number of segments small, so a lookup does not consult many maps.',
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
        'CSV is a poor log format. A binary format is faster and simpler: write the length of the string in bytes, then the raw bytes, with no escaping.',
        'To delete a key, append a special deletion record, a <span class="term">tombstone</span>. A lookup stops there: “deleted” is not a miss. Keep the marker if an older value could survive elsewhere, or the next lookup could bring it back.',
        'A restart loses the in-memory hash maps. You can rebuild a map by reading the whole segment, but large segments make restart slow.',
        'Load a saved map, then scan records after its checkpoint. Here the delete of <code>yawn</code> is valid, but the final <code>mew</code> fails its checksum. Ignore that torn append and keep 1090.',
        'Writes are appended in a strictly sequential order, so a common choice is <b>one writer thread</b>. Segment files are append-only and otherwise immutable, so many threads can read them at the same time.',
      ],
      metrics: { write: 'append + map', read: '1 seek', disk: 'compacted' },
      scene: {
        groups: {
          seg: row(0, 2, 'Active segment', ['mew: 1090', 'purr: 2120', { t: 'yawn: ✝', tone: 'red', mark: 'new', sub: 'tombstone' }, { t: 'mew: 10▒', tone: 'amber', mark: 'dead', sub: 'bad checksum' }]),
          snap: { x: 0, y: 9, dir: 'row', label: 'Map before delete', cells: ['mew → 0', 'purr → 12'], cw: 5 },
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
        'An append-only log looks wasteful. Appending and merging are <b>sequential writes</b>, often faster than scattered overwrites, especially on spinning disks. On SSDs, compare sustained bandwidth as well as total bytes written.',
        'Concurrency and crash recovery are simpler when segment files are immutable. A crash cannot leave a value that is part old bytes and part new bytes. Merging old segments also avoids data files that fragment over time.',
      ],
      metrics: { write: 'sequential', read: '1 seek', disk: 'compacted' },
      good: ['write'],
      scene: {
        groups: {
          seq: { x: 0, y: 2, dir: 'row', cw: 2.4, label: 'Append: sequential writes', cells: ['1', '2', '3', '4', '5', '6', { t: '7', mark: 'new', tone: 'green' }] },
          rnd: { x: 21, y: 2, dir: 'row', cw: 2.4, label: 'In place: random writes', cells: [{ t: '3', tone: 'red' }, '·', { t: '1', tone: 'red' }, '·', '·', { t: '2', tone: 'red' }] },
          torn: { x: 21, y: 9, dir: 'row', cw: 6, label: 'Crash mid-overwrite', cells: [{ t: 'old½ + new½', tone: 'red', mark: 'dead' }] },
        },
        nodes: { ok: { kind: 'disk', icon: 'CircleCheck', tone: 'green', x: 8, y: 10, label: 'Immutable segments', sub: 'old value intact' } },
      },
    },
    {
      short: 'Limits',
      tag: 'tradeoff',
      title: 'Limits of the hash table index',
      body: [
        'The hash table must fit in memory. A very large number of keys does not fit, and then this index does not work.',
        'An on-disk hash map is hard to make fast. It needs a lot of random I/O, growing it when full is expensive, and hash collisions need fiddly logic.',
        '<b>Range queries are not efficient.</b> You cannot easily fetch every key from <code>kitty00000</code> to <code>kitty99999</code>. You would look up each key on its own in the hash maps.',
      ],
      callout: { kind: 'tip', text: 'Next: an index that does not have these two limits — SSTables and LSM-trees.' },
      metrics: { write: 'sequential', read: 'slow ranges', disk: 'compacted' },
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
      body: ['Check maps newest first. A hit locates the record directly; a cached record needs no disk read. Compaction reclaims space from old versions, not from live data.'],
      compare: {
        head: ['', 'Plain log (db_get)', 'Log + hash index (Bitcask)'],
        rows: [
          ['Write', 'Append', 'Append + update map'],
          ['Point lookup', 'O(n) scan', 'One seek on a cold hit'],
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
