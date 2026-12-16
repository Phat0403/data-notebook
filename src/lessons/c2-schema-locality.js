// Chapter 2 · Schema-on-read vs schema-on-write, data locality, and convergence (pp. 38–41)
export default {
  id: 'c2-schema-locality',
  chapter: 2,
  order: 4,
  title: 'Schema Flexibility and Locality',
  summary: 'Schema-on-read vs. schema-on-write, why documents load fast but can waste work, and how relational and document databases are converging.',
  minutes: 11,
  level: 'intermediate',
  pages: '38–41',
  covers: ['The object-relational mismatch'],
  legend: ['write', 'read'],
  metrics: [
    { id: 'migration', label: 'Migration time', icon: 'Clock' },
    { id: 'docsize', label: 'Fields in the document', icon: 'HardDrive', unit: ' fields' },
  ],
  goals: [
    { text: 'Schema-on-read vs. schema-on-write, and the static/dynamic typing analogy', step: 1 },
    { text: 'Changing a field: application code vs. ALTER TABLE', step: 2 },
    { text: 'When schema-on-read helps: heterogeneous or external-controlled data', step: 3 },
    { text: 'Data locality: fetch the whole document in one place, at a cost', step: 4 },
    { text: 'Relational and document databases are converging', step: 5 },
  ],
  steps: [
    {
      short: 'Two schools',
      tag: 'setup',
      title: 'Schema-on-read vs. schema-on-write',
      body: [
        'Most document databases, and JSON support in relational databases, enforce no schema: arbitrary keys and values can be added, and a reader has no guarantee what fields a document contains. Calling this <i>schemaless</i> is misleading — the reading code usually assumes some structure; it is just <b>implicit</b> and unenforced.',
        'A more accurate term is <span class="term">schema-on-read</span> (structure is implicit, interpreted when read) versus <span class="term">schema-on-write</span> (the traditional relational approach: an explicit schema the database enforces on every write). This parallels dynamic vs. static type-checking in programming languages — both camps have their advocates, and there is no universal right answer.',
      ],
      scene: {
        nodes: {
          write: { kind: 'db', x: 4, y: 6, label: 'Schema-on-write', sub: 'enforced at write', tone: 'blue' },
          read: { kind: 'doc', x: 24, y: 6, label: 'Schema-on-read', sub: 'implicit, checked by app', tone: 'green' },
        },
      },
    },
    {
      short: 'Rename a field',
      tag: 'case',
      title: 'Splitting "name" into first and last name',
      body: [
        'In a <b>document</b> database you simply start writing new documents with <code>first_name</code>/<code>last_name</code>, and add app code for the old shape: <code>if (user.name && !user.first_name) user.first_name = user.name.split(" ")[0]</code>.',
        'In a relational database you would migrate: <code>ALTER TABLE users ADD COLUMN first_name text; UPDATE users SET first_name = split_part(name, \' \', 1);</code>. Schema changes have a reputation for being slow — not entirely deserved: most databases run <code>ALTER TABLE</code> in a few milliseconds. <b>MySQL is the exception</b>: it copies the entire table on <code>ALTER TABLE</code>, which can mean minutes or hours of downtime on a large table.',
      ],
      callout: { kind: 'warn', text: 'The slow part is usually the UPDATE rewriting every row — on any database. If unacceptable, leave the new column NULL by default and fill it in at read time, just like the document approach.' },
      metrics: { migration: 'few ms' },
      good: ['migration'],
      scene: {
        nodes: {
          doc: { kind: 'doc', x: 2, y: 6, label: 'Document DB', sub: 'write new shape + read-time fixup', tone: 'green' },
          pg: { kind: 'db', x: 20, y: 1, label: 'PostgreSQL', sub: 'ALTER TABLE: ms', tone: 'blue' },
          mysql: { kind: 'db', x: 20, y: 11, label: 'MySQL', sub: 'ALTER TABLE: copies whole table', tone: 'red', tags: [{ text: 'hours on big tables', tone: 'red' }] },
        },
      },
    },
    {
      short: 'When it helps',
      tag: 'insight',
      title: 'Schema-on-read shines for heterogeneous data',
      body: [
        'It helps when data is <b>heterogeneous</b>: many different object types that are impractical to each have their own table, or the structure is dictated by an <b>external system</b> you don’t control and that may change anytime.',
        'Where all records share the same structure, an enforced schema is a useful mechanism for documenting and guaranteeing that structure — not purely a relic. Chapter 4 covers schema evolution in detail.',
      ],
      metrics: { migration: '0 ms' },
      good: ['migration'],
      scene: {
        groups: {
          mixed: { x: 2, y: 1, label: 'heterogeneous collection', dir: 'col', cw: 20, tone: 'green', cells: [{ t: '{type: "invoice", …}' }, { t: '{type: "sensor_reading", …}' }, { t: '{type: "social_post", …}' }] },
        },
      },
    },
    {
      short: 'Locality',
      tag: 'tradeoff',
      title: 'Data locality: fast to fetch, costly to touch',
      body: [
        'A document is usually one continuous string (JSON, XML, or a binary variant such as MongoDB’s BSON). If the app often needs the <b>whole document</b> at once (e.g. to render a page), this <span class="term">locality</span> saves the multiple index lookups and disk seeks a split-across-tables schema needs.',
        'The advantage only holds if you need large parts of the document together: the database typically loads the <b>entire document</b> even for a small access, wasteful for large documents, and on update usually <b>rewrites the whole document</b> — only size-preserving edits can be done in place. So keep documents small, and avoid writes that grow them.',
      ],
      callout: { kind: 'book', text: 'Locality isn’t unique to documents: Google Spanner lets a relational schema interleave child rows within a parent table; Oracle has multi-table index cluster tables; Bigtable’s column-family model (Cassandra, HBase) serves a similar purpose.' },
      metrics: { docsize: 4 },
      scene: {
        nodes: { app: { kind: 'app', x: 0, y: 7, label: 'Render page' } },
        groups: {
          doc: { x: 14, y: 1, label: 'whole document', dir: 'col', cw: 14, tone: 'green', cells: ['name', 'positions', 'education', 'contact_info'] },
        },
        links: { r: { from: 'app', to: 'doc', label: 'one fetch' } },
        flows: [{ link: 'r', kind: 'read', rate: 0.8 }],
        notes: [{ x: 32, y: 4, w: 10, text: 'Any edit → rewrite the whole blob (unless size unchanged)', tone: 'red' }],
      },
    },
    {
      short: 'Converging',
      tag: 'recap',
      title: 'Recap: relational and document databases are converging',
      body: [
        'Most relational systems (other than MySQL) support XML since the mid-2000s, with querying and indexing inside it. PostgreSQL (since 9.3) and IBM DB2 (since 10.5) added similar JSON support. On the other side, RethinkDB supports relational-like joins, and some MongoDB drivers resolve document references client-side (a slower, less-optimized join).',
        'Relational and document databases are becoming more similar — a good thing, since the models complement each other. Codd’s original 1970 relational paper even allowed nested, JSON-like "nonsimple domains". A <b>hybrid</b> of the two is a sensible route for databases to take.',
      ],
      metrics: { migration: 'hrs (MySQL)' },
      bad: ['migration'],
      compare: {
        head: ['', 'Schema-on-write', 'Schema-on-read'],
        rows: [
          ['Enforcement', 'Database rejects bad writes', 'App assumes structure'],
          ['Changing a field', 'ALTER TABLE (fast, except MySQL)', 'Write new shape + read-time fixup'],
          ['Best for', 'Uniform records', 'Heterogeneous or external-controlled data'],
        ],
      },
      quiz: {
        q: 'What is the one database the book calls out as slow on ALTER TABLE?',
        options: ['MySQL, because it copies the entire table', 'PostgreSQL, because of MVCC', 'MongoDB, because it has no schema at all'],
        answer: 0,
        explain: 'Most relational databases run ALTER TABLE in milliseconds; MySQL is the exception, copying the whole table, which can mean minutes or hours of downtime on a large one.',
      },
      scene: {
        nodes: {
          rel: { kind: 'db', x: 4, y: 6, label: 'Relational', sub: '+ XML, + JSON', tone: 'blue' },
          doc: { kind: 'doc', x: 24, y: 6, label: 'Document', sub: '+ joins, + refs', tone: 'green' },
        },
        links: { a: { from: 'rel', to: 'doc', label: 'converging', dash: true, heads: 'both' } },
      },
    },
  ],
};
