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
        'Thrift, Protocol Buffers and Avro schemas are far simpler than XML Schema or JSON Schema, which support deep validation rules (“this string must match this regex”, “this integer must be 0–100”). That simplicity is why they are easy to implement, and why they now support a wide range of languages.',
        'This is not a new idea: it shares a lot with <span class="term">ASN.1</span>, a schema language standardized in 1984, still used today to encode SSL certificates via its DER binary format. ASN.1 evolves via tag numbers, much like Protobuf and Thrift — but it is notoriously complex and badly documented, so not a good pick for new work.',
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
        '<b>Compactness</b>: field names can be omitted entirely. <b>Documentation</b>: the schema stays accurate, because decoding depends on it — unlike hand-maintained docs that drift from reality. <b>Compatibility checking</b>: a schema registry lets you check forward/backward compatibility of a change <i>before</i> you deploy it. <b>Compile-time type checking</b>: in statically typed languages, generated code catches mistakes at compile time.',
        'Net effect: schema evolution gives you the flexibility people like about schema-on-read databases, plus stronger guarantees and better tooling.',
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
        'In a database, the process <b>writing</b> encodes the data, the process <b>reading</b> decodes it. With a single process, the “reader” may just be a later run of the same program — storing something in the database is like <b>sending a message to your future self</b>, so backward compatibility is clearly required.',
        'In practice several processes usually access the same database at once — multiple services, or several instances of one service during a rolling upgrade. So some instances run newer code, some older, and values written by new code will be read by old code: <b>forward</b> compatibility is needed too.',
      ],
      metrics: { age: 5 },
      scene: {
        nodes: {
          past: { kind: 'app', x: 0, y: 4, label: 'You, 5 years ago', sub: 'v1 code' },
          db: { kind: 'db', x: 16, y: 4, label: 'Database' },
          now: { kind: 'app', x: 32, y: 4, label: 'You, today', sub: 'v9 code', tone: 'green' },
        },
        links: { w: { from: 'past', to: 'db' }, r: { from: 'db', to: 'now' } },
        flows: [{ link: 'w', kind: 'write', rate: 0.6 }, { link: 'r', kind: 'read', rate: 0.6 }],
      },
    },
    {
      short: 'Lost field',
      tag: 'problem',
      title: 'The read-modify-write trap (Figure 4-7)',
      body: [
        'New code writes a record including a new field, <code>photoURL</code>. An <b>old</b> version of the code — which doesn’t know about <code>photoURL</code> — reads that record into a model object, changes one unrelated field, and writes it back. If the old code’s model object has no slot for <code>photoURL</code>, that field is silently <b>lost</b> on write-back.',
        'The encoding formats discussed earlier (Thrift, Protobuf, Avro) support preserving unknown fields at the <i>wire</i> level — but the application still has to be careful not to drop them when it decodes into model objects and later re-encodes.',
      ],
      callout: { kind: 'warn', text: 'Preserving unknown fields is an encoding-format feature, but losing them is usually an application-level bug — the model object just has nowhere to put what it doesn’t recognize.' },
      metrics: { age: 5 },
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
        'A single database can hold values written five milliseconds ago next to values written five years ago, in their <b>original</b> encoding — unless you explicitly rewrite them. A whole application can be redeployed in minutes; migrating a large dataset to a new schema is expensive, so most databases avoid it.',
        'Most relational databases let you add a nullable column without rewriting existing rows — missing values are filled with <code>null</code> at read time (MySQL is a notable exception: it often rewrites the whole table anyway). LinkedIn’s Espresso document database stores data as Avro specifically to lean on Avro’s schema-evolution rules for this.',
      ],
      metrics: { age: 5 },
      scene: {
        groups: {
          table: {
            x: 0, y: 1, label: 'users table, mixed eras', dir: 'col', cw: 26, tone: 'violet',
            cells: ['row from 2021 — no "bio" column at write time', 'row from 2024 — has "bio"', { t: 'row from today — has "bio" + "pronouns"', mark: 'new' }],
          },
        },
        notes: [{ x: 0, y: 7.5, w: 26, text: 'Reading the 2021 row fills bio (and pronouns) with null — no rewrite needed.', tone: 'violet' }],
      },
    },
    {
      short: 'Archival dump',
      tag: 'technique',
      title: 'Archival storage: rewrite once, consistently',
      body: [
        'A snapshot of the database — for backup, or for loading into a data warehouse — is typically encoded with the <b>latest</b> schema, even though the live database mixes many historical schema versions. Since you’re copying the data anyway, you might as well make the copy consistent.',
        'Because the dump is written once and then immutable, a format like an Avro <b>object container file</b> is a great fit; it’s also a natural point to switch to an analytics-friendly, column-oriented format such as <span class="term">Parquet</span> (Chapter 10 covers this in more depth).',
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
        'Schema-driven binary encodings are compact, self-documenting and compile-time-checkable. In databases, both compatibility directions matter because data persists far longer than any one version of your code — so unknown fields must be preserved, not silently dropped.',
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
        q: 'Why do most relational databases avoid rewriting existing rows when you add a new nullable column?',
        options: ['Rewriting a large table is expensive, and the schema evolution rules let old rows just read as null for the new column', 'SQL forbids adding columns to populated tables', 'Because the new column must first be encoded as Avro'],
        answer: 0,
        explain: 'Adding a nullable column is cheap specifically because old rows don’t need to be touched — they simply decode the missing column as null. MySQL is the noted exception that rewrites anyway.',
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
