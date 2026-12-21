// Chapter 4 · Encoding and Evolution — merits of schema-driven encodings, and data flow through databases: data outlives code, preserving unknown fields, archival storage (pp. 122–127, Figure 4-7)

export default {
  id: 'c4-schemas-dataflow',
  chapter: 4,
  order: 5,
  title: 'Why Bother with Schemas — and Data Outliving Code',
  summary: 'Schema-driven binary formats pay off beyond just size; then we trace what forward/backward compatibility buys you once data sits for years in a database.',
  minutes: 13,
  level: 'intermediate',
  pages: '122–127',
  covers: ['The merits of schemas', 'Data flow through databases'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'age', label: 'Record age in this example', icon: 'Clock', unit: 'yrs' },
  ],
  goals: [
    { text: 'The 4 practical merits of Thrift/Protobuf/Avro-style schemas', step: 2 },
    { text: 'Databases need both backward and forward compatibility', step: 3 },
    { text: 'Preserving unknown fields across read-modify-write cycles', step: 4 },
    { text: '“Data outlives code”, and how relational DBs add columns cheaply', step: 5 },
    { text: 'Archival dumps: rewrite once, consistently, with the newest schema', step: 6 },
  ],
  steps: [
    {
      short: 'Simpler, not weaker',
      tag: 'setup',
      title: 'Simpler schema languages, wide adoption',
      body: [
        'Thrift, Protocol Buffers, and Avro schemas are much simpler than XML Schema or JSON Schema. Those can require a string to match a regex, or an integer to be between 0 and 100. The simpler languages are easier to implement. They now run in a wide range of programming languages.',
        'The idea is old. <span class="term">ASN.1</span> was standardized in 1984. Its DER encoding is still used for SSL certificates. It evolves with tag numbers, like Protobuf and Thrift. It is complex and badly documented, so it is a poor choice for new work.',
      ],
      metrics: { age: null },
      scene: {
        nodes: {
          xml: { kind: 'app', x: 0, y: 5, label: 'XML / JSON Schema', sub: 'powerful validation', state: 'dim' },
          asn: { kind: 'file', x: 16, y: 5, label: 'ASN.1', sub: '1984, SSL certs', tone: 'gray' },
          pb: { kind: 'app', x: 32, y: 5, label: 'Thrift / Protobuf / Avro', sub: 'simple, widely ported', tone: 'green' },
        },
      },
    },
    {
      short: 'Four merits',
      tag: 'insight',
      title: 'What a schema buys you',
      body: [
        '<b>Compactness.</b> Field names can be left out of the bytes. <b>Documentation.</b> Decoding needs the schema, so the schema stays up to date. Hand-written docs drift. <b>Compatibility checks.</b> A database of schemas lets you check both directions before you deploy.',
        '<b>Compile-time checks.</b> In a statically typed language, generated code catches mistakes at compile time. Together, schema evolution gives you the same flexibility as a schema-on-read database, with stronger guarantees and better tools.',
      ],
      metrics: { age: null },
      scene: {
        groups: {
          merits: {
            x: 0, y: 1, label: 'Merits of a schema', dir: 'col', cw: 24, tone: 'teal',
            cells: ['Compact — no field names in the bytes', 'Documentation that can’t go stale', 'Pre-deploy compatibility checks', 'Compile-time type checking (static langs)'],
          },
        },
      },
    },
    {
      short: 'Who writes, who reads',
      tag: 'technique',
      title: 'Data flow through databases',
      body: [
        'In a database, the process that <b>writes</b> encodes the data. The process that <b>reads</b> decodes it. With one process, the reader is a later run of the same program. Storing a row is like <b>sending a message to your future self</b>. That needs backward compatibility: new code must read what old code wrote.',
        'Usually several processes use the database at once. They may be different services, or several copies of one service in a rolling upgrade. Some run newer code and some run older code. New code can write a value that old code then reads. That needs forward compatibility too.',
      ],
      metrics: { age: null },
      scene: {
        nodes: {
          v1: { kind: 'app', x: 0, y: 2, label: 'Older code', sub: 'still deployed' },
          v2: { kind: 'app', x: 0, y: 11, label: 'Newer code', sub: 'rolling upgrade', tone: 'green' },
          db: { kind: 'db', x: 18, y: 6, label: 'Database' },
        },
        links: {
          wOld: { from: 'v1', to: 'db' },
          wNew: { from: 'v2', to: 'db' },
          back: { from: 'db', to: 'v2', label: 'backward', curve: 0.35 },
          fwd: { from: 'db', to: 'v1', label: 'forward', curve: -0.35 },
        },
        flows: [{ link: 'wNew', kind: 'write', rate: 0.5 }, { link: 'fwd', kind: 'read', rate: 0.7 }],
        notes: [{ x: 24, y: 8, w: 10, text: 'New code must also read rows an older version wrote.', tone: 'green' }],
      },
    },
    {
      short: 'Lost field',
      tag: 'problem',
      title: 'The read-modify-write trap (Figure 4-7)',
      body: [
        'A v2 server saves a profile with <code>photoURL</code>. A v1 server reads just the fields it knows, changes the name and replaces the entire record. The name is correct, but the photo is gone.',
        'The old reader could decode the record. That did not guarantee a safe <b>round trip</b>. Update only the fields you own or preserve unknown fields through every conversion.',
        'Test this path with a v2 write → v1 edit → v2 read. Assert that the original photo URL survives.',
      ],
      callout: { kind: 'warn', text: 'The encoding can keep unknown fields. Decoding into model objects and writing them back can still drop a field the model has no slot for. You only have to be aware of it.' },
      metrics: { age: null },
      scene: {
        groups: {
          before: { x: 0, y: 1, label: 'written by new code', dir: 'col', cw: 20, tone: 'green', cells: ['userName: "Martin"', 'favoriteNumber: 1337', 'interests: ["hacking"]', { t: 'photoURL: "http://…"', mark: 'new' }] },
          after: { x: 24, y: 1, label: 'after old code updates it', dir: 'col', cw: 20, tone: 'red', cells: ['userName: "Martin"', 'favoriteNumber: 42', 'interests: ["hacking"]', { t: 'photoURL — gone', mark: 'dead' }] },
        },
        nodes: { oldApp: { kind: 'app', x: 10, y: 9, label: 'old code', sub: 'decode → model → re-encode' } },
        links: { a: { from: 'before', to: 'oldApp' }, b: { from: 'oldApp', to: 'after' } },
      },
    },
    {
      short: 'Outlives code',
      tag: 'insight',
      title: '“Data outlives code”',
      body: [
        'After a deployment, a reader may see a row written seconds ago next to one written years ago. Keep a way to interpret both. Rewriting all stored data can take much longer than replacing the application.',
        'Adding a column with a null default can be a metadata-only change. The reader supplies null for existing rows. A backfill that writes actual values is a separate operation.',
        'The book describes versions of MySQL that copied the table. Check the engine, version and operation before assuming a migration will be instant.',
      ],
      metrics: { age: 5 },
      scene: {
        groups: {
          table: {
            x: 0, y: 1, label: 'users table, mixed eras', dir: 'col', cw: 26, tone: 'violet',
            cells: ['written 5 years ago — original bytes', 'written 5 milliseconds ago — current schema'],
          },
        },
        notes: [{ x: 0, y: 7.5, w: 28, text: 'A new column with a null default is not rewritten onto the old row. A read fills in null.', tone: 'violet' }],
      },
    },
    {
      short: 'Archival dump',
      tag: 'technique',
      title: 'Archival storage: rewrite once, consistently',
      body: [
        'A snapshot for backup, or for a data warehouse, is usually encoded with the <b>latest</b> schema. The live database may still mix older versions. You are copying the data anyway, so the copy can be consistent.',
        'The dump is written once and then does not change. An Avro <b>object container file</b> fits that. It is also a good moment to store a column-oriented copy such as <span class="term">Parquet</span>. Chapter 10 goes further.',
      ],
      metrics: { age: 5 },
      scene: {
        nodes: {
          db: { kind: 'db', x: 0, y: 4, label: 'Live database', sub: 'mixed schema versions' },
          dump: { kind: 'batch', x: 18, y: 4, label: 'Snapshot job' },
          file: { kind: 'file', x: 34, y: 4, label: 'Archive file', sub: 'latest schema, Parquet/Avro', tone: 'green' },
        },
        links: { a: { from: 'db', to: 'dump' }, b: { from: 'dump', to: 'file' } },
        flows: [{ link: 'b', kind: 'write', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      tag: 'recap',
      title: 'Recap: schemas pay for themselves',
      body: [
        'Schema-driven binary encodings are compact. The schema documents the data, and static languages can check types at compile time. In a database, both directions matter because the data outlives any one version of the code. Unknown fields have to be kept. A later write must not drop them.',
      ],
      compare: {
        head: ['Compatibility need', 'Why'],
        rows: [
          ['Backward (new code reads old data)', 'Future-you must read what past-you wrote'],
          ['Forward (old code reads new data)', 'Rolling upgrades mean some nodes lag behind'],
          ['Preserve unknown fields', 'Read-modify-write by old code must not drop new fields'],
        ],
      },
      quiz: {
        q: 'Why do most relational databases avoid rewriting existing rows when you add a column with a null default?',
        options: ['Rewriting a large table is expensive, and a read fills the missing column with null', 'SQL forbids adding columns to populated tables', 'Because the new column must first be encoded as Avro'],
        answer: 0,
        explain: 'The engine can supply null on read without rewriting old rows. Whether it actually does so depends on the operation and database version.',
      },
      metrics: { age: 5 },
      scene: {
        groups: {
          before: { x: 0, y: 1, label: 'written by new code', dir: 'col', cw: 20, tone: 'green', cells: ['userName: "Martin"', 'photoURL: "http://…"'] },
        },
        nodes: { db: { kind: 'db', x: 24, y: 4, label: 'Database', sub: 'keeps unknown fields' } },
        links: { a: { from: 'before', to: 'db' } },
        flows: [{ link: 'a', kind: 'write', rate: 0.6 }],
      },
    },
  ],
};
